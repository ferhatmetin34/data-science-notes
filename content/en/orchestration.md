## Why does this topic matter?

In a data platform, dozens or even hundreds of jobs run every night: pulling data from sources, running dbt models, updating feature tables, retraining models, sending reports. These jobs must run in a certain **order**: transformation must not start before extraction finishes. If a job fails it should be retried, and if it still fails, someone should be told.

The first solution that comes to mind is **cron** (see [Linux](#linux)): "run extract at 02:00 and transform at 03:00 every night." But cron has serious gaps:

- **It doesn't know about dependencies.** If extract runs from 02:00 to 03:30 one night, transform runs at 03:00 on incomplete data.
- **It doesn't retry.** A transient network error wastes the whole night.
- **It doesn't tell anyone.** The job fails silently; in the morning the dashboard opens empty.
- **It has no history.** There's no answer to "which jobs ran last Tuesday, and how long did they take?"
- **It can't rerun the past.** "Rerun this job for every day of last year" means writing a script by hand.

**Workflow orchestrators** solve these problems. The most common is **Apache Airflow**. Dagster, Prefect and Kestra are also widely used.

> **In real life:** Think of organising a wedding. The florist, the baker, the band and the caterer each do their job well. But someone has to manage the **order**: tables aren't set before the hall is decorated, serving doesn't start before the food arrives. If the baker is late, someone calls them (a retry); if they still don't show up, the couple is told (an alert). An orchestrator is the wedding planner for data jobs. It doesn't bake the cake itself; it starts and tracks the jobs in the right order, at the right time.

## 1. The DAG: a dependency graph of jobs

In orchestrators, a workflow is defined as a **DAG** (directed acyclic graph):

- **Nodes (tasks):** the individual jobs. `extract_db`, `transform`, `train_model`.
- **Arrows:** dependencies. `extract_db >> transform` means "transform runs after extract_db finishes".
- **No cycles:** if A waits for B and B waits for A, neither can start. A DAG forbids this.

In Airflow, a DAG is written in Python:

```python
from datetime import datetime, timedelta
from airflow.decorators import dag, task          # in Airflow 3: from airflow.sdk import dag, task

@dag(schedule="@daily", start_date=datetime(2026, 1, 1), catchup=False,
     default_args={"retries": 2, "retry_delay": timedelta(minutes=3)})
def daily_sales():

    @task
    def extract_db(): ...

    @task
    def extract_api(): ...

    @task
    def transform(db, api): ...

    @task
    def train_model(table): ...

    train_model(transform(extract_db(), extract_api()))

daily_sales()
```

This code processes no data; it only defines **what runs, in what order and when**. Airflow reads the file and shows the DAG in its UI.

## 2. The parts of Airflow

| part | job |
|---|---|
| scheduler | reads DAG files, creates runs when they're due, queues tasks whose dependencies are done |
| executor and workers | actually run the tasks (on the same machine, on Celery workers, or in a separate Kubernetes pod per task) |
| metadata database | stores the state, duration and attempt count of every DAG run and task |
| web UI | shows DAGs, runs and logs; lets you trigger and rerun by hand |
| triggerer | handles long waits (deferrable operators) without holding a worker |

**Important rule:** Airflow is an **orchestrator**, not a data processing engine. Processing 50 GB with pandas inside an Airflow task will crash the worker. Heavy work goes to Spark, the warehouse or dbt; Airflow starts it and watches it finish.

## 3. Scheduling: schedule, data interval and catchup

- `schedule="@daily"` (or a cron expression `"0 2 * * *"`): how often the DAG runs.
- `start_date`: the date from which runs start being computed.
- `catchup`: if there are missed runs between `start_date` and today, should they all run?

**The confusing part: which day's data is processed?** A daily DAG's run that starts at 00:00 on 22 December usually processes **21 December's** data, because 21 December's data is only complete once the day is over. Airflow calls this the **data interval**: this run's interval is 21 December 00:00 – 22 December 00:00. Depending on the Airflow version and schedule settings, this run's "logical date" may show in the UI as either 21 or 22 December. It's one of the most common sources of confusion.

**Advice:** never compute dates in queries with `datetime.now()`. Always take the interval to process from the run's own variables (`data_interval_start`, `data_interval_end`), and check once which day a new DAG actually processes.

```sql
-- with Airflow's template variables: each run processes its own day
DELETE FROM daily_revenue WHERE day = '{{ data_interval_start | ds }}';
INSERT INTO daily_revenue
SELECT DATE(ts), SUM(amount) FROM orders
WHERE ts >= '{{ data_interval_start }}' AND ts < '{{ data_interval_end }}'
GROUP BY 1;
```

This is both **idempotent** (running the same run twice doesn't change the result; see [ETL vs ELT](#etl-elt)) and suitable for **backfills**.

### Backfill: rerunning the past

A bug was found in a transformation, and the last year of data needs to be recomputed. In Airflow, that means running the same DAG for each of the past 365 days. Since each run processes its own `data_interval`, the code works unchanged.

**By hand:** each run takes 20 minutes. Running 365 runs one at a time takes 365 × 20 = 7,300 minutes ≈ **5 days**. With `max_active_runs=4`, 4 runs at a time take 7,300 / 4 = 1,825 minutes ≈ **30 hours**. But concurrent runs also put 4 times the load on the warehouse; choose parallelism your resources can handle.

## 4. Coping with failures: retries, timeouts, trigger rules

### Retries

For transient errors (a network drop, an API returning 503, a momentary warehouse overload), the task is retried automatically: `retries=2`, `retry_delay=timedelta(minutes=3)`. With `retry_exponential_backoff=True` the wait doubles on each try (see [CAP and fault tolerance](#cap)).

**By hand:** a task has a 5% chance of a transient error on each try.

- With no retries, the task fails **5%** of the time. A DAG with 20 such tasks finishes cleanly with probability $0.95^{20} \approx$ **36%**. So the DAG breaks most nights.
- With 2 retries, a task fails completely with probability $0.05^3 = 0.000125$. The DAG finishes cleanly with probability $(1 - 0.000125)^{20} \approx$ **99.75%**.

**Careful:** retries are only safe for **idempotent** tasks. If a "send emails to customers" task runs twice because of a retry, customers get two emails.

### Timeouts

`execution_timeout=timedelta(hours=1)`: if a task hangs, it isn't waited on forever; it's marked failed after 1 hour. Without this, a frozen task can hold up every later run too.

### Trigger rules

The default rule is `all_success`: a task runs if all its upstream tasks succeeded. Other rules:

- `all_done`: run once all upstreams are finished, whether they succeeded or failed. For clean-up and notification tasks.
- `one_failed`: run if any upstream failed. For failure alerts.
- `none_failed`: run if none failed (skipped ones are fine).

In the simulation below, change the number of retries, the wait and the sensor mode to see how a DAG run unfolds.

<!-- sim:airflowlab -->

## 5. Sensors: waiting for something

Sometimes a task must wait for something to happen in the outside world: has the partner's file landed in S3? Has another DAG's job finished? Was the source table updated today? **Sensors** are used for this.

- **poke mode:** the sensor holds a worker slot and checks at intervals. While it waits, that slot can't run anything else.
- **reschedule mode:** the sensor checks; if the condition isn't met, it releases the slot and is scheduled again after a while.
- **deferrable operators:** hand the waiting off to a lightweight process called the **triggerer**; no worker is held at all.

**By hand:** 20 sensors each wait about 6 hours for a file every night. In poke mode that's 20 × 6 = **120 slot-hours**; on a 16-slot cluster every slot is busy for 6 hours and nothing else can run. In reschedule mode each sensor runs for about 2 seconds every 5 minutes: 72 checks in 6 hours × 2 seconds = 144 seconds. For 20 sensors that's about **48 minutes** of slot time in total.

## 6. Other important concepts

- **XCom:** for sharing **small** bits of information between tasks (a file path, a row count). Moving big data through XCom bloats the metadata database. Data is written to object storage or the warehouse, and only its path goes through XCom.
- **Pools:** limit tasks that use the same resource. For example, "at most 3 tasks connect to the source database at once."
- **Dynamic task mapping:** create a number of tasks decided at run time. For example, as many parallel processing tasks as there are files that arrived today.
- **Asset / dataset-based scheduling:** trigger a DAG not by the clock but when some data is updated. "Retrain the churn model when the `fct_orders` table is updated."
- **Alerts:** with `on_failure_callback`, send a message to Slack or email when a task fails; with an SLA, check "this DAG must be finished by 06:00".

## 7. Alternatives to Airflow

| tool | approach | strength |
|---|---|---|
| Apache Airflow | task-centred; DAGs in Python | most widely used, many ready-made operators, big community |
| Dagster | **asset**-centred: "produce this table" | data assets and lineage are first-class; easy local development and testing |
| Prefect | turns ordinary Python functions into flows | simple start, dynamic flows |
| Kestra | flows defined in YAML | no code needed, language-agnostic |
| managed cloud | AWS Step Functions, Google Cloud Composer (managed Airflow), Azure Data Factory | no infrastructure to manage |
| dbt Cloud, Databricks Workflows | jobs within their own platforms | easy for in-platform work |

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| DAG | the order of feature building → training → evaluation → registration → deployment |
| schedule and data interval | retraining a model every week on the last 90 days of data |
| backfill | computing a new feature for the past 2 years |
| sensors / asset triggers | evaluating a model when labels arrive (e.g. fraud reports) |
| trigger rules | sending a "model not updated" notice even if training failed |
| retries | against errors such as the GPU cluster being temporarily full |
| dynamic mapping | training a separate forecasting model for each product category |

## Problems: how to detect them and how to fix them

**1. Processing the wrong day's data.**
- *Detect:* daily tables are shifted by a day; Sunday is missing from Monday's report.
- *Fix:* take dates from `data_interval_start` / `data_interval_end`, not `datetime.now()`; run a new DAG for a past day and check which interval it processes.
- *Example:* a task used `date.today()`; during a backfill, all 365 runs processed today's data.

**2. Retries causing double processing.**
- *Detect:* when a task failed and was retried, the data was inserted twice.
- *Fix:* make tasks idempotent: `DELETE + INSERT` or `MERGE`; rewrite the partition from scratch.
- *Example:* a task using `INSERT INTO` had finished writing on the first try but timed out before replying; the retry doubled that day's rows.

**3. Worker slots filling up.**
- *Detect:* tasks sit in "queued" for a long time; most running tasks are sensors.
- *Fix:* switch sensors to reschedule mode or their deferrable versions; limit them with pools; give sensors a timeout.
- *Example:* 40 file sensors in poke mode held every worker; the nightly jobs couldn't start until morning.

**4. Airflow itself slowing down.**
- *Detect:* DAGs show up late in the UI; the scheduler's CPU is high.
- *Fix:* don't do heavy work at the top level of a DAG file (database queries, API calls); the scheduler runs that code every few seconds. Move heavy work inside tasks.
- *Example:* a DAG file fetched configuration from an API at the top level; the scheduler made dozens of API calls a minute and hit the rate limit.

**5. Silent failure.**
- *Detect:* the DAG is "successful" but the table is empty or incomplete.
- *Fix:* a data quality check after each important task (row counts, freshness; see [Data quality](#data-quality)); SLA and finish-time alerts.
- *Example:* the source API returned an empty list and the extract task succeeded with "0 rows written". After a row count > 0 check was added, this case raised an alert.

## In Python

**A DAG with retries, timeouts, a sensor and a trigger rule:**

```python
from datetime import datetime, timedelta
from airflow.decorators import dag, task
from airflow.providers.amazon.aws.sensors.s3 import S3KeySensor

@dag(schedule="0 2 * * *", start_date=datetime(2026, 1, 1), catchup=False, max_active_runs=1,
     default_args={"retries": 2, "retry_delay": timedelta(minutes=3),
                   "retry_exponential_backoff": True,
                   "execution_timeout": timedelta(hours=1),
                   "on_failure_callback": notify_slack})
def daily_sales():

    file = S3KeySensor(task_id="wait_for_file", bucket_name="partner",
                       bucket_key="sales/{{ data_interval_start | ds }}/_SUCCESS",
                       mode="reschedule", poke_interval=300, timeout=6 * 3600)

    @task
    def extract_api(data_interval_start=None, data_interval_end=None):
        return pull_api(data_interval_start, data_interval_end)   # return the file path

    @task
    def transform(api_path): ...

    @task(trigger_rule="all_done")
    def notify(): ...

    t = transform(extract_api())
    file >> t >> notify()

daily_sales()
```

**Backfill from the command line:**

```bash
# Airflow 2
airflow dags backfill daily_sales --start-date 2025-12-01 --end-date 2026-11-30
# Airflow 3
airflow backfill create --dag-id daily_sales --from-date 2025-12-01 --to-date 2026-11-30
```

## Common mistakes

- **Processing big data inside Airflow.** Leave heavy work to external systems.
- **Computing dates with `datetime.now()`.** It breaks backfills and retries.
- **Giving retries to non-idempotent tasks.**
- **Leaving `catchup=True` and enabling a DAG with an old `start_date`.** Hundreds of past runs start the moment it's switched on.
- **Putting everything into one giant DAG.** A failure in one part stops the whole flow; split it into sensible pieces and link them with asset triggers.
- **Not setting up alerts.** A DAG that fails without anyone knowing is more dangerous than no DAG at all.

## Test yourself

<details><summary><b>1. A task hits a transient error with probability 10% on each try. How many retries bring the chance of complete failure below 0.01%?</b></summary>

We need $0.1^{k+1} < 0.0001$. $0.1^4 = 0.0001$ (equal, not enough); $0.1^5 = 0.00001$. So $k + 1 = 5$: **4 retries**.
</details>

<details><summary><b>2. A DAG run takes 45 minutes. How long does a 2-year (730-day) backfill take with `max_active_runs=5`?</b></summary>

730 × 45 = 32,850 minutes. With 5 parallel runs: 32,850 / 5 = 6,570 minutes ≈ **109.5 hours** (about 4.6 days).
</details>

<details><summary><b>3. A `cleanup` task must always run, even if earlier tasks failed. Which trigger rule do you use? And for an `alert` task that should run only when something failed?</b></summary>

For `cleanup`, **`all_done`**: it runs once all upstreams are finished, whatever their outcome. For `alert`, **`one_failed`**: it runs when at least one upstream has failed.
</details>

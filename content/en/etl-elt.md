## Why this topic exists

An online grocery app keeps its orders in a PostgreSQL database, its payments in a payment provider's API, in-app clicks in an event stream and campaign lists in the marketing team's tables. Answering "which campaign raised basket size in which neighbourhood?" requires bringing this data together, cleaning it, linking it and shaping it for analysis. Doing this by hand every day is not possible. A **data pipeline** is the process that takes data from its sources, transforms it and moves it to a target system, regularly, automatically and repeatably.

A pipeline has three basic steps. **Extract** reads data from the source. **Transform** cleans, joins and computes data and shapes it the way the target needs. **Load** writes data to the target system, usually a data warehouse or data lake. This page explains the order in which these steps happen (ETL and ELT), how often they run (batch and streaming), how much data each run moves (full and incremental load) and the patterns that make a pipeline reliable (idempotency, late data, retries), then compares tools and which to choose when.

```mermaid
flowchart LR
    S1["Orders database"] --> E["Extract"]
    S2["Payment API"] --> E
    S3["Click events"] --> E
    E --> T["Transform: clean, join, compute"]
    T --> Lo["Load"]
    Lo --> D["Data warehouse / data lake"]
    D --> R["Reports, dashboards, ML models"]
```

**In short:** a data pipeline extracts data from sources, transforms it and moves it to a target system regularly and automatically; its basic steps are extract, transform and load.

## ETL and ELT: where does transformation happen?

**ETL (extract, transform, load)** means extracting data from the source and transforming it on a separate server or tool before writing it to the target; only cleaned, ready data reaches the target. **ELT (extract, load, transform)** means loading raw data into the target as it is and transforming it inside the target system, usually with SQL.

ETL is the approach of the era when data warehouses were expensive and limited in capacity: to avoid spending the warehouse's precious processing power on raw data, transformation was done beforehand on separate ETL servers such as Informatica, SSIS or Talend. When cloud data warehouses and data lakes made storage cheap and separated compute from storage, the balance changed. A columnar warehouse can run large transformations much faster than an ETL server, and storing raw data is cheap. So ELT became common in modern data stacks, and the transformation step began to be written as SQL models inside the warehouse with tools such as dbt.

| Property | ETL | ELT |
|---|---|---|
| Where is the transformation? | Before the target, in a separate tool | Inside the target, with SQL |
| What is loaded into the target? | Only cleaned data | Raw data, then transformed tables |
| Is raw data kept? | Usually not | Yes; transformations can be rerun |
| Strength | Sensitive data can be masked before it ever reaches the target; light load on the target | Flexible, fast, transformations can be changed and rerun from scratch |
| Weakness | When transformation logic changes, data must be extracted again; separate servers to maintain | Raw and sensitive data sits in the target; warehouse cost can grow |
| Typical tools | Informatica, SSIS, Talend, Oracle Data Integrator | Loading with Fivetran or Airbyte, transforming with dbt |

There is no sharp line between the two. In practice most pipelines load data after light preprocessing (masking personal data, fixing formats) and do the main transformations in the target; this is sometimes called ETLT. **Reverse ETL** is the flow in the opposite direction: customer scores or segments computed in the warehouse are sent back to CRM and marketing tools.

**In short:** ETL transforms data in a separate tool before writing it to the target, ELT loads raw data and transforms it inside the target. The cheap storage and strong compute of cloud warehouses made ELT common; ETL is still preferred when sensitive data must never reach the target.

## Batch and streaming: how often?

**Batch processing** means processing data at set intervals, for example every night or every hour, as an accumulated batch. **Stream processing** means processing each event as it arrives or within seconds. In between sits **micro-batch**: data is processed in small batches of a few seconds or minutes.

The key to the choice is **data freshness**, how old the newest data is when we run a query. Consider a batch job that runs every $\Delta$ minutes and takes $p$ minutes to process. If a query arrives at a random moment between two runs, the age of the data it sees is on average half the interval plus the processing time, and at worst the whole interval plus the processing time:

$$
\bar{a} \approx \frac{\Delta}{2} + p, \qquad a_{\max} \approx \Delta + p
$$

Terms:
- $\Delta$: the time between two runs (the schedule interval).
- $p$: the processing time of one run.
- $\bar{a}$: the average age of the data; the query is assumed to arrive at a uniformly distributed moment between two runs.
- $a_{\max}$: the worst-case age of the data, the moment just before a run starts.

| Schedule | $\Delta$ | $p$ | Average age | Worst age |
|---|---|---|---|---|
| Daily | 1440 min | 60 min | 780 min (13 hours) | 1500 min (25 hours) |
| Hourly | 60 min | 10 min | 40 min | 70 min |
| Every 15 minutes | 15 min | 5 min | 12.5 min | 20 min |
| Streaming | none | seconds | seconds | seconds |

Freshness is not free. Streaming systems run continuously and must handle out-of-order events, duplicate messages and state management; they are much harder to build, monitor and debug than batch jobs. So the right question is not "how fast can it be?" but "how fast must the decision that relies on this data be made?". A monthly campaign report is fine with a daily batch; catching card fraud at the moment of the transaction or showing a courier's location live needs streaming.

**In short:** batch processes data in bulk at intervals, streaming as it arrives. In a batch job the average age of data is about half the interval plus the processing time; streaming brings freshness down to seconds but is much more complex and expensive, so the speed the decision needs drives the choice.

## Full load and incremental load: how much data is moved?

A **full load** copies the whole source table again on every run. An **incremental load** copies only rows added or changed since the last run. A full load is simple and always correct, but becomes expensive as the table grows. If the source table has $N$ rows and a share $c$ of them changes each day, the rows moved per day and the gain ratio are:

$$
V_{\text{full}} = N, \qquad V_{\text{inc}} = c\,N, \qquad \frac{V_{\text{full}}}{V_{\text{inc}}} = \frac{1}{c}
$$

Terms:
- $N$: the number of rows in the source table.
- $c$: the share of rows added or changed in a day.
- $V_{\text{full}}$, $V_{\text{inc}}$: rows moved per run by the two approaches.

**Worked example.** The grocery app's orders table has 200 million rows and 0.5% of rows are new or updated each day.

| Strategy | Rows moved per day | Rows moved in 30 days |
|---|---|---|
| Full load | 200,000,000 | 6,000,000,000 |
| Incremental load | 1,000,000 | 30,000,000 |

The incremental load moves 200 times less data. It needs a way to recognise changed rows. The most common is a **high-water mark**: if the table has an `updated_at` column updated on every change, the pipeline stores the largest value it saw in the last run and next time pulls only larger values. This method has two weak points. Rows physically deleted at the source can no longer be queried and go unnoticed; the fix is to mark deletes with a flag (soft delete) or to use **Change Data Capture (CDC)**, which reads the database's change log. Second, if the `updated_at` column is not reliably updated on every change, changes slip through silently.

**In short:** a full load is simple but expensive, an incremental load moves $1/c$ times less, where $c$ is the share of changed rows. Incremental loads recognise changes through a high-water mark or CDC; deleted rows and unreliable timestamps are the most common sources of error.

## Idempotency: what if the same job runs twice?

Pipelines fail, get retried and get rerun for past days (backfill). So the most important design principle is **idempotency**: running a job once or many times must give the same result. Mathematically, for an operation $f$ applied to the target table, $f(f(T)) = f(T)$ must hold.

What decides the result is how data is written to the target. **Append** adds new rows to the end of the table. **Upsert** (MERGE in SQL) looks each row up by a key; it updates it if present and inserts it if not. **Partition overwrite** deletes the relevant partition of the target table (for example that day's data) and rewrites it.

**Worked example.** The target table holds three orders from 20 December (amounts 100, 250 and 80). The 21 December load brings three rows: order 3's amount has been updated to 90, and orders 4 and 5 are new (40 and 300). The correct result is five orders with a total of 780. If the load accidentally runs twice:

| Write mode | Rows after run 1 | Rows after run 2 | Duplicate ids | Total amount | Idempotent? |
|---|---|---|---|---|---|
| Append | 6 | 9 | 4 | 1290 | No |
| Upsert (MERGE) | 5 | 5 | 0 | 780 | Yes, and correct |
| Partition overwrite | 6 | 6 | 1 | 860 | Yes, but misses the update |

Append duplicates data on every rerun; the total becomes 1290 instead of 780. Upsert is both idempotent and handles the updated order correctly. Partition overwrite is idempotent, because it deletes and rewrites the same day's partition every time; but order 3 stays in both the 20 and 21 December partitions, leaving one duplicate. So partition overwrite is the right choice for event data whose rows never change (clicks, logs), and upsert for records that get updated (orders, customers).

**In short:** an idempotent job gives the same result however many times it runs. Append is not idempotent; upsert is safe for updated records because it updates by key, and partition overwrite is safe for unchanging event data because it rewrites the partition.

## Late data: event time and processing time

An event has two times. **Event time** is when the event actually happened, for example the second the customer pressed the pay button. **Processing time**, or ingestion time, is when the event reached the pipeline. Because mobile apps queue events while offline and send them later, and source systems pass them on with delays, the two can differ by hours.

A job building the daily report by event time misses events that belong to 21 December but have not yet arrived when it runs at midnight. The common fix is a **lookback window**: each run re-scans the last $L$ hours of data and rewrites it idempotently. If delays follow an exponential distribution with mean $\mu$, the share of events missed because their delay exceeds the window is:

$$
P(\text{missed}) = P(D > L) = e^{-L/\mu}
$$

Terms:
- $D$: an event's delay, the gap between its event time and processing time.
- $\mu$: the mean delay.
- $L$: the length of the lookback window.

| Lookback window, $L$ | Theoretical share missed ($\mu = 6$ hours) | Measured in simulation |
|---|---|---|
| 6 hours | 36.8% | 36.9% |
| 12 hours | 13.5% | 13.6% |
| 24 hours | 1.8% | 1.9% |
| 48 hours | 0.03% | 0.03% |

Lengthening the window cuts missed data exponentially but means reprocessing more data on every run. Real delays often have longer tails than an exponential distribution, so the window should be chosen from the actual delay distribution. Another route is to run the incremental extract by the time data reaches the target (ingestion time) rather than by event time; then no event is missed, but reports for past days may change afterwards. Streaming systems handle the same problem with the concept of a **watermark**: the moment at which the system accepts that "all events before this time have arrived".

**In short:** the time an event happens and the time it reaches the pipeline differ. Jobs extracting by event time miss late data; a lookback window that re-scans the last $L$ hours cuts the missed share to $e^{-L/\mu}$.

## Pipeline reliability

A pipeline usually consists of many dependent steps: extract, validate, transform, load, refresh report tables. If each step succeeds independently with probability $s$, a $k$-step pipeline succeeds as a whole with probability $s^k$. If each step can be retried once, a step fails only if it fails twice in a row, and the probability rises to $(1-(1-s)^2)^k$.

| Steps, $k$ | Without retries ($s = 0.99$) | One retry per step |
|---|---|---|
| 5 | 0.9510 | 0.9995 |
| 20 | 0.8179 | 0.9980 |
| 50 | 0.6050 | 0.9950 |

Without retries a 50-step pipeline breaks somewhere on about 40% of days; a single retry cuts that to one day in two hundred. But retrying is safe only if the steps are idempotent; otherwise each attempt corrupts the data. Tools that manage the order, dependencies, scheduling and retries of steps are called **orchestrators**; Airflow is the most common, and it defines steps as a **DAG (directed acyclic graph)**, a directed dependency graph without cycles. Validating data after each step (is the row count in the expected range, are there nulls in key columns) keeps errors from silently reaching reports.

**In short:** as the number of steps grows, the chance that a pipeline breaks rises quickly; idempotent steps and automatic retries cut it sharply. Orchestrators manage steps as a DAG, and data checks keep errors from leaking into reports.

## Tools and how they differ

Each layer of a pipeline has its own tools. The table below groups common ones by what they do:

| Layer | Tools | What it does | Strength | Weakness |
|---|---|---|---|---|
| Ingestion | Fivetran, Airbyte, Debezium | Moves data from sources to the target; Debezium reads changes via CDC | Ready-made connectors, loading without code | Fivetran charges per row; limited for custom sources |
| Transformation (SQL) | dbt | Organises SQL transformations in the warehouse as models, tests and documentation | Version control, tests, dependency graph; the standard for ELT | SQL only; the warehouse runs the transformation |
| Transformation (distributed) | Apache Spark, Databricks | Transforms big data across many machines; Python and SQL | Very large volumes, complex logic, together with ML | Cluster management and cost |
| Orchestration | Apache Airflow, Dagster, Prefect | Manages the order, scheduling and retries of steps | Dependency management, monitoring, backfill | Does not process data itself; needs setup and upkeep |
| Streaming | Apache Kafka, Apache Flink, Spark Structured Streaming | Kafka carries and stores events, Flink and Spark process them continuously | Freshness of seconds, high volume | Complex; state, ordering and duplicate problems |
| Classic ETL | Informatica, SSIS, Talend, Oracle Data Integrator | Builds ETL flows with a visual interface | Mature in enterprises, visual design | Licence cost, weak fit with version control, less flexible than ELT |
| Cloud managed | AWS Glue, Azure Data Factory, Google Dataflow | The cloud provider's ready pipeline services | No servers to manage, integrated with cloud services | Provider lock-in; hard-to-predict cost |

These tools are usually not rivals but complements. In a modern ELT stack Airbyte loads data into the warehouse, dbt transforms it inside the warehouse and Airflow runs the two in order. In a real-time branch Debezium writes database changes to Kafka and Flink processes them. The patterns on this page (idempotency, incremental load, lookback window) hold whatever tool is used.

**In short:** there are separate tools for ingestion, transformation, orchestration and streaming, and they are usually used together. Classic ETL tools are visual and mature; the modern ELT stack (Airbyte or Fivetran, dbt, Airflow) is flexible and fits version control.

## Which one when?

| Situation | Choice | Why? |
|---|---|---|
| A cloud data warehouse exists and transformations change often | ELT (with dbt) | Raw data is kept, transformations can be changed and rerun |
| Personal or sensitive data must not reach the target raw | ETL, or masking before load (ETLT) | Data is transformed before it reaches the target |
| Daily or weekly reports | Batch | Simple, cheap, easy to debug |
| Decisions at the moment of a transaction (fraud, live tracking) | Streaming | Freshness of seconds is needed |
| Small tables (up to a few million rows) | Full load | Simple and always correct; cost is negligible |
| Large tables that change little | Incremental load or CDC | Data moved drops $1/c$-fold |
| Records that get updated (orders, customers) | Upsert (MERGE) | Idempotent and handles updates correctly |
| Unchanging event data (clicks, logs) | Partition overwrite | Idempotent and simple |

**In short:** ELT is chosen for flexibility, ETL for control over sensitive data, batch for simplicity and streaming for freshness; full load for small tables, incremental load for large ones, upsert for updated records and partition overwrite for event data are the right defaults.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Is ETL dead? | Modern data stack articles say ELT has replaced ETL; the Kimball tradition and practice in regulated industries stress that transformation should come first so that sensitive data never reaches the target raw. | Use ELT by default, with masking before load for sensitive fields. |
| Batch or streaming? | Kreps (2014, the Kappa architecture) argues everything can be processed as a stream; Marz (the Lambda architecture) recommends batch and streaming branches together; many practitioners say streaming adds needless complexity for most jobs. | Derive the freshness need from the decision; build streaming only when it is truly needed. |
| Exactly-once | Kafka and Flink documentation offer exactly-once processing guarantees; sources such as Kleppmann stress that end-to-end exactly-once is real only when writes to the target are also idempotent or transactional. | Design target writes to be idempotent rather than relying on the guarantee. |
| When is a full load enough? | Some guides always recommend incremental loads; others argue full loads cause fewer errors on small tables. | If the table is small and loading is cheap, prefer the simplicity of a full load. |

**In short:** sources disagree on whether ETL is still needed, how widely streaming should be used, how far exactly-once guarantees can be trusted and when a full load is enough.

Sources: Kleppmann, *Designing Data-Intensive Applications* (2017), chapters 10 and 11; Reis and Housley, *Fundamentals of Data Engineering* (O'Reilly, 2022); Kimball and Caserta, *The Data Warehouse ETL Toolkit* (2004); Akidau, Chernyak and Lax, *Streaming Systems* (O'Reilly, 2018); Kreps, "Questioning the Lambda Architecture" (2014); Marz and Warren, *Big Data* (2015); Apache Airflow, dbt and Debezium documentation.

## Simulation: three pipeline decisions

In the simulation you can change the size and daily change rate of the source table, the mean delay of events, the lookback window and the write mode, and see how much data full and incremental loads move, what share of late events is missed and what happens to the target table when the load runs twice.

<!-- sim -->

A few things worth trying:

- With the default settings (200 million rows, 0.5% change per day) the incremental load moves 1 million rows a day and the full load 200 million; the gain is 200-fold. Raising the change rate to 20% drops the gain to 5-fold: if most of the table changes every day, the incremental advantage shrinks.
- With a mean delay of 6 hours, a 24-hour lookback window misses 1.83% of late events. Shrinking the window to 6 hours raises the missed share to 36.79%; stretching it to 48 hours drops it to 0.03%.
- With append, running the load twice leaves 9 rows and a total of 1290 in the target; the correct answer is 5 rows and 780. With upsert the result is correct after both runs. Partition overwrite is idempotent (both runs give the same result), but the updated order stays in the old partition, so the total is 860.

**In short:** the incremental gain grows as the change rate shrinks; the lookback window cuts missed late data exponentially; append duplicates data on reruns, and upsert is the only safe choice for updated records.

## With Python

The code below only verifies the numbers on the page: it computes full and incremental load volumes, compares the three write modes by running the same load twice, measures the share of late events missed by simulation against the theoretical value, and computes the freshness and reliability tables.

```python
import numpy as np, pandas as pd

rng = np.random.default_rng(11)

# 1) Full load vs incremental load: 0.5% of a 200-million-row orders table changes each day
N, c = 200_000_000, 0.005
print(pd.DataFrame([{"strategy": "full load", "rows_per_day": N, "30_days": 30 * N},
                    {"strategy": "incremental load", "rows_per_day": int(c * N), "30_days": int(30 * c * N)}]).to_string(index=False))

# 2) Idempotency: what happens to the target table if the same load runs twice?
target = pd.DataFrame({"order_id": [1, 2, 3], "amount": [100, 250, 80], "day": ["12-20"] * 3})
new = pd.DataFrame({"order_id": [3, 4, 5], "amount": [90, 40, 300], "day": ["12-21"] * 3})   # 3 updated, 4 and 5 are new
def append(t, y): return pd.concat([t, y], ignore_index=True)
def upsert(t, y): return pd.concat([t[~t.order_id.isin(y.order_id)], y], ignore_index=True)
def partition_write(t, y): return pd.concat([t[t.day != y.day.iloc[0]], y], ignore_index=True)       # delete that day's partition and rewrite it
rows = []
for name, f in [("append", append), ("upsert (MERGE)", upsert), ("partition overwrite", partition_write)]:
    one = f(target, new); two = f(one, new)
    rows.append({"write_mode": name, "rows_after_run1": len(one), "rows_after_run2": len(two),
                     "duplicate_ids": int(two.order_id.duplicated().sum()), "total_amount": int(two.amount.sum())})
print(pd.DataFrame(rows).to_string(index=False))

# 3) Late data: events arrive with a mean delay of 6 hours; the load re-scans the last L hours
delay = rng.exponential(6, 200_000)
print(pd.DataFrame([{"lookback_hours": L, "missed_share_measured": round((delay > L).mean(), 4),
                     "missed_share_theory": round(np.exp(-L / 6), 4)} for L in [6, 12, 24, 48]]).to_string(index=False))

# 4) Freshness: in a scheduled job the average age of data ≈ interval/2 + processing time
print(pd.DataFrame([{"schedule": a, "interval_min": i, "processing_min": p, "avg_age_min": i / 2 + p, "worst_age_min": i + p}
                    for a, i, p in [("daily", 1440, 60), ("hourly", 60, 10), ("every 15 minutes", 15, 5)]]).to_string(index=False))

# 5) Number of steps and reliability: each step succeeds 99% of the time, a k-step pipeline, r retries per step
print(pd.DataFrame([{"steps": k, "no_retry": round(0.99**k, 4), "one_retry": round((1 - 0.01**2)**k, 6)}
                    for k in [5, 20, 50]]).to_string(index=False))
```

Output:

```
        strategy  rows_per_day    30_days
       full load     200000000 6000000000
incremental load       1000000   30000000
         write_mode  rows_after_run1  rows_after_run2  duplicate_ids  total_amount
             append                6                9              4          1290
     upsert (MERGE)                5                5              0           780
partition overwrite                6                6              1           860
 lookback_hours  missed_share_measured  missed_share_theory
              6                 0.3688               0.3679
             12                 0.1358               0.1353
             24                 0.0186               0.0183
             48                 0.0003               0.0003
        schedule  interval_min  processing_min  avg_age_min  worst_age_min
           daily          1440              60        780.0           1500
          hourly            60              10         40.0             70
every 15 minutes            15               5         12.5             20
 steps  no_retry  one_retry
     5    0.9510   0.999500
    20    0.8179   0.998002
    50    0.6050   0.995012
```

The output confirms the tables on the page. The write mode table shows the essence of idempotency: append rises to 9 rows and a total of 1290 on the second run, while upsert stays at 5 rows and 780 after both runs. In the late-data simulation the measured missed shares (36.88%, 13.58%, 1.86%, 0.03%) match the exponential distribution's $e^{-L/6}$ values.

**In short:** the code verifies with numbers how the write mode affects reruns and how the lookback window reduces late data.

## Common problems and how to fix them

- **Numbers in reports doubled after a job was rerun.** The target is written with append and the job is not idempotent. Use upsert (MERGE) for updated records and partition overwrite for event data; test that running a job twice does not change the result.
- **Records deleted at the source are still there on the analytical side.** The incremental load uses `updated_at`, and physical deletes are invisible. Use soft deletes at the source, switch to CDC, or periodically run a full reconciliation that compares keys.
- **Yesterday's numbers change today or stay incomplete.** Late data misses a window extracted by event time. Add a lookback window and rewrite the last days idempotently; state in reports that the last days are provisional.
- **The pipeline breaks somewhere every night and is fixed by hand in the morning.** There are many steps and no retries. Turn on automatic retries in the orchestrator, make steps idempotent and send alerts on failure.
- **A new column or a changed type in the source table broke the pipeline.** A schema change arrived unchecked. Validate the schema at load time, use a flexible schema in the raw layer and agree a data contract with source teams.
- **A streaming pipeline was built but nobody uses second-level data.** The freshness need was not derived from the speed of the decision. Move back to micro-batch or hourly batch to cut complexity and cost.
- **The full load takes hours every night.** The table has grown. Switch to an incremental load or CDC; partition large tables by date and rewrite only the partitions that changed.

**In short:** idempotent writes, soft deletes or CDC for deletes, a lookback window, automatic retries, schema validation, deriving freshness from the decision and incremental loads for large tables fix the common pipeline problems.

## Test yourself

<details><summary>1. What is the key difference between ETL and ELT? If customers' national ID numbers must never reach a bank's analytical store raw, which fits better?</summary>

ETL transforms data before writing it to the target, ELT loads raw data and transforms it inside the target. If ID numbers must not reach the target raw, either ETL or a step that masks only those fields before loading (ETLT) is needed.
</details>

<details><summary>2. For a batch job that runs every 4 hours and takes 20 minutes to process, what are the average and worst-case ages of the data?</summary>

The average age is $240/2 + 20 = 140$ minutes and the worst age $240 + 20 = 260$ minutes.
</details>

<details><summary>3. In a 50-million-row customer table, 2% changes each day. How many rows does an incremental load move per day, and how many times less than a full load is that?</summary>

$0.02 \cdot 5 \cdot 10^7 = 1$ million rows; $1/0.02 = 50$ times less.
</details>

<details><summary>4. What does it mean for a job to be idempotent? Why does it matter?</summary>

Running it once or many times gives the same result. Pipelines fail and get retried and rerun for past days; a non-idempotent job duplicates or corrupts data on every repeat. Automatic retries and backfills are safe only with idempotent jobs.
</details>

<details><summary>5. Event delays are exponential with a mean of 4 hours. How long must the lookback window be to miss at most 1% of late events?</summary>

$e^{-L/4} \le 0.01$, so $L \ge 4 \ln 100 \approx 18.4$ hours. Since real delays can have longer tails, a somewhat longer window is chosen in practice.
</details>

<details><summary>6. A pipeline has 30 steps and each succeeds with probability 98%. What is the probability that the whole pipeline succeeds? What if each step could be retried once?</summary>

$0.98^{30} \approx 0.545$. With one retry a step fails with probability $0.02^2 = 0.0004$, and the pipeline's success rises to $(1 - 0.0004)^{30} \approx 0.988$.
</details>

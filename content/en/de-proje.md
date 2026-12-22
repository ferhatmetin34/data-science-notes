# End-to-end project: an e-commerce real-time data platform

This page brings together, in one realistic project, the pieces you learned one by one in the data engineering parts. We build a data platform from scratch for an e-commerce company: from clicks on the website to the revenue screen the CEO checks in the morning and the features used by ML models.

> **In real life:** Think of building a house. Bricks, plumbing, wiring and paint can each be learned on their own; but building a house means knowing which comes first, where they connect, and where to shut things off when something breaks. This project is building that house.

## 1. Requirements: questions first, tools later

A good platform doesn't start by picking tools; it starts by writing down **business questions**:

| who | question | how fresh |
|---|---|---|
| CEO | What was yesterday's revenue, and how does it compare with last week? | every morning at 08:00 |
| marketing | What share of visitors buy (funnel)? | daily |
| operations | Which product is about to run out of stock? | minutes |
| data science | Customer features for recommendation and churn models | daily + some live |

This table shows right away that there are two separate paths: most needs are solved with **batch** (daily), and only a few, such as stock and fraud, need **streaming**. Making everything streaming is needless complexity and cost.

### Estimating volume by hand

- 6 million clickstream events a day, about 1 KB each → **6 GB** a day, about **2.2 TB** of raw data a year. With Parquet compression about a fifth of that remains.
- On average 6,000,000 / 86,400 ≈ **69 events** a second. Let the evening peak be 5 times the average: ≈ **350 events/second**.
- 120,000 orders a day, average basket 250 TL → daily revenue **30 million TL**.

These numbers say something important: this is not a "big data" problem. Even a single Kafka partition can carry 350 events a second; 6 partitions are still chosen for parallel reads and room to grow. Processing 6 GB a day doesn't need a giant cluster. Sizing tools to the need keeps the bill from the [FinOps](#finops) page small from the start.

## 2. Architecture

<!-- fig:deproarch -->

Data passes through **medallion** layers (see [Lakehouse](#lakehouse)):

- **bronze:** raw events from Kafka, unchanged. If something goes wrong, everything can be rebuilt from here.
- **silver:** cleaned tables, duplicates removed, types fixed.
- **gold:** tables that answer business questions: daily revenue, funnel, customer features.

## 3. Building it step by step

### Step 1: Defining events

Every event has a **schema**, and the schema is a contract (data contract). The app team tells the data team before changing a field.

```json
{
  "event_id": "e-9f1c",
  "event_type": "add_to_cart",
  "event_time": "2026-12-22T19:41:07Z",
  "user_id": "u-48213",
  "session_id": "s-771",
  "product_id": "p-1204",
  "price": 349.90,
  "app_version": "5.12.0"
}
```

There are two times: **event_time** (the moment it happened on the phone) and the moment it reached Kafka. Reports always use event_time; see [Streaming basics](#streaming-temel).

### Step 2: Ingestion (Kafka + CDC)

- Web and app events are written to the `clicks` topic, keyed by `user_id` (so one user's events keep their order). See [Kafka](#kafka).
- Orders live in PostgreSQL. Instead of running heavy queries against the app's database every night, **CDC** (Debezium) streams every change to the `orders` topic. See [Ingestion](#ingestion).

### Step 3: Bronze

A connector writes events from Kafka into Iceberg tables every few minutes, partitioned by `event_date`. Nothing in bronze is deleted or corrected.

### Step 4: Silver and gold (dbt)

The most important job in silver is **removing duplicates**. Producers may send the same event again after a network error (at-least-once):

```sql
-- models/silver/stg_orders.sql
with ranked as (
  select *,
         row_number() over (partition by order_id order by ingested_at desc) as rn
  from {{ source('bronze', 'orders') }}
  where event_date >= current_date - interval '3 day'      -- look back 3 days for late arrivals
)
select order_id, user_id, cast(total_amount as decimal(12,2)) as total_amount,
       event_time, event_date
from ranked
where rn = 1
```

Business tables in gold:

```sql
-- models/gold/fct_daily_revenue.sql
select event_date, count(*) as orders, sum(total_amount) as revenue
from {{ ref('stg_orders') }}
group by event_date
```

### Step 5: Quality tests and quarantine

Tests are written in dbt and run on every build. See [Data quality](#data-quality).

```yaml
# models/silver/schema.yml
models:
  - name: stg_orders
    columns:
      - name: order_id
        tests: [unique, not_null]
      - name: total_amount
        tests:
          - not_null
          - dbt_utils.accepted_range: {min_value: 0, max_value: 500000}
```

When a test fails there are three options: only warn, move the bad rows to a **quarantine** table and carry on with the rest, or stop the pipeline. The right choice depends on the size of the problem; you can try all three in the simulation below.

### Step 6: Orchestration (Airflow)

```python
with DAG("daily_platform", schedule="0 2 * * *", catchup=False,
         default_args={"retries": 3, "retry_delay": timedelta(minutes=15)},
         sla_miss_callback=notify_oncall) as dag:
    wait = ExternalTaskSensor(task_id="wait_bronze", external_dag_id="bronze_ingest",
                              mode="reschedule")
    silver = BashOperator(task_id="dbt_silver", bash_command="dbt build --select silver")
    gold = BashOperator(task_id="dbt_gold", bash_command="dbt build --select gold")
    refresh = PythonOperator(task_id="refresh_dashboard", python_callable=refresh_bi)
    wait >> silver >> gold >> refresh
```

The job starts at 02:00 and normally takes 40 minutes. That leaves about 5 hours of slack before 08:00: time for retries and the on-call engineer if it fails. See [Orchestration](#orchestration).

### Step 7: The streaming branch

For stock alerts, Flink reads the `orders` topic and computes each product's sales over the last 10 minutes. If stock will run out in under 1 hour at the last 10 minutes' sales rate, operations get an alert. See [Stream processing engines](#stream-engine).

**Worked example:** A product has 180 units in stock. 40 units sold in the last 10 minutes: 4 a minute. 180 / 4 = stock runs out in **45 minutes**; that is under the 60-minute threshold, so an alert goes out.

### Step 8: Infrastructure and deployment (Terraform + CI/CD)

All infrastructure is defined in code: the Kafka cluster, buckets, warehouse, IAM roles. See [Terraform](#terraform).

```hcl
resource "aws_s3_bucket" "lake" {
  bucket = "shop-lake-prod"
  tags   = { team = "data", env = "prod", project = "platform" }   # for FinOps
}
```

On every pull request, CI runs SQL lint, `dbt build` on a small sample dataset, and `terraform plan`. After merge, CD ships first to staging, then to production. See [CI/CD](#ci-cd).

### Step 9: Governance, cost and monitoring

- **Governance:** personal data (email, phone) is masked in silver; analysts only see masked views. See [Governance](#governance).
- **Cost:** bronze moves to infrequent access after 30 days and to archive after 1 year; dashboard queries hit partitioned tables. See [FinOps](#finops).
- **Monitoring:** a freshness alert for each gold table ("page someone if yesterday's data isn't there by 08:00"), row count anomaly alerts, Kafka consumer lag alerts.

## 4. An example from gold: the funnel

Marketing's funnel table is computed from the clickstream. Numbers for one day:

| step | sessions | vs previous step |
|---|---|---|
| visit the site | 100,000 | |
| view a product page | 60,000 | 60% |
| add to cart | 12,000 | 20% |
| checkout page | 4,800 | 40% |
| purchase | 3,000 | 62.5% |

Overall conversion is 3,000 / 100,000 = **3%**. The biggest loss is from product page to cart (80% drop off); marketing and product focus there. This table is also the basis of the A/B test when a new "buy now" button is added to the site (see [A/B testing](#ab-testi)).

## 5. Simulation: when something breaks

<!-- sim:platformlab -->

The lesson from the simulation: **a wrong number is more dangerous than a late number.** Wrong numbers that look like good news (10% extra revenue from duplicates) especially go unquestioned. But stopping the whole pipeline at every small problem means no report at all. Quarantine is the balanced answer in most cases.

## 6. Problems: how to detect and fix them

**1. The app team changed the schema without warning.**
- *Detect:* after a new release, the `price` field arrives empty or has been renamed `unit_price`; the not_null test fails.
- *Fix:* data contracts and a schema registry; reject incompatible schemas at Kafka; track error rates by app_version.
- *Example:* in release 5.12.0, price was empty on 5% of orders; quarantine plus a breakdown by app_version showed within 10 minutes that only one release was affected.

**2. Duplicate events.**
- *Detect:* a unique test on `order_id`; the row count gap between bronze and silver is larger than expected (0.5%).
- *Fix:* dedup in silver with `row_number()`; idempotence in the producer.
- *Example:* the dedup step had been lost in a refactor; revenue looked 10% higher.

**3. Late data.**
- *Detect:* yesterday's row count goes up when counted again today.
- *Fix:* partition by event_time, recompute the last 3 days every night; a "last day not final yet" note on the report.
- *Example:* 3% of orders from offline phones arrived the next day; with a 3-day lookback the numbers were final by day 2.

**4. The nightly job is late.**
- *Detect:* Airflow SLA alert; a freshness check on the gold table.
- *Fix:* retries, enough slack, splitting the job into smaller steps, an on-call rota.
- *Example:* on the November sale day data grew 4-fold and the Spark job ran out of memory; executor memory was raised and autoscaling was added for special days.

**5. Kafka consumer lag keeps growing.**
- *Detect:* lag alert: the consumer falls behind what is written.
- *Fix:* add partitions and consumers, find the slow step.
- *Example:* on a campaign evening the event rate went from 350 to 1,500 a second; raising consumers from 2 to 6 cleared the lag.

## 7. Common mistakes

- **Starting with tools.** Before saying "let's set up Kafka, Spark and Kubernetes", write down which question needs answering and how fresh.
- **Making everything real-time.** Nobody needs daily revenue updated every second; cost and error risk go up.
- **Skipping bronze.** If raw data isn't kept, recomputing history after finding a bug becomes impossible.
- **A pipeline without tests.** The first person to notice a wrong number is the CEO.
- **Building infrastructure by hand.** The day the same environment has to be rebuilt in staging, nobody remembers what was done.
- **Alerts without owners.** An alert that goes to everyone goes to no one; every alert needs an owner.

## Test yourself

<details><summary>1. There are 6 million events a day and the evening peak is 5 times the average. At most how many events arrive per second?</summary>

Average: 6,000,000 / 86,400 ≈ 69 events/second. At 5 times that during the peak: ≈ 347, about 350 events/second. Even a single Kafka partition can carry this rate easily.
</details>

<details><summary>2. Bronze has 120,600 orders and silver has 120,000. Is the gap of 600 a bug?</summary>

It is expected. Producers resend the same event after a network error (at-least-once); bronze keeps them as they are, and the dedup step in silver removes them. As long as the gap stays around 0.5% it is normal; if it suddenly jumps to 10%, something is wrong with dedup or the producer.
</details>

<details><summary>3. A product has 90 units in stock and 30 units sold in the last 10 minutes. The alert threshold is 60 minutes. Does an alert go out?</summary>

The sales rate is 3 units a minute. 90 / 3 = stock runs out in 30 minutes. 30 minutes is under the 60-minute threshold, so the alert goes out.
</details>

## Why does this topic matter?

On the [Stream processing concepts](#streaming-temel) page we covered event time, windows, watermarks, state and delivery guarantees. On the [Kafka](#kafka) page we saw how events are carried. This page answers two questions:

1. **Which engine** processes streaming data, and how do the engines differ? (Flink, Spark Structured Streaming, Kafka Streams and others)
2. How do users query fresh, processed data **in under a second**? (real-time OLAP: Pinot, Druid, ClickHouse)

> **In real life:** Think of a food delivery app. A restaurant owner sees on their dashboard "how many orders did I get in the last 15 minutes, and what's the average preparation time?". This number updates every few seconds, and tens of thousands of restaurants open their dashboards at the same time. Behind it, a stream engine reads orders from Kafka and computes window aggregates for every restaurant, then writes the results to a real-time OLAP database that can answer tens of thousands of concurrent queries within milliseconds.

## 1. Two approaches: micro-batch and record at a time

| | micro-batch | record at a time |
|---|---|---|
| how it works | processes incoming events as a small batch at short intervals (say every 1 second) | processes each event the moment it arrives |
| typical latency | hundreds of milliseconds to seconds | milliseconds |
| example | Spark Structured Streaming | Apache Flink, Kafka Streams |
| strength | same API as batch code, high throughput, simple recovery | very low latency, rich control over state and time |

**By hand: the stability limit of micro-batching.** 20,000 events arrive per second, the engine can process 50,000 events per second, and each batch has a fixed start-up cost of 0.2 seconds.

- **1-second trigger:** 20,000 events pile up in a batch; processing takes 0.2 + 20,000 / 50,000 = **0.6 seconds**. That's under 1 second, so the system keeps up. An event waits at most 1 second for its batch to close, then 0.6 seconds to be processed: at most **1.6 seconds** of delay.
- **0.5-second trigger:** 10,000 events, processed in 0.2 + 0.2 = 0.4 seconds. It keeps up, with at most **0.9 seconds** of delay.
- **0.3-second trigger:** 6,000 events, processed in 0.2 + 0.12 = **0.32 seconds**. That's longer than 0.3 seconds! Each batch delays the next; the delay keeps growing.

The limit: T × (1 − 20,000 / 50,000) > 0.2, so **T > 0.33 seconds**. A shorter interval lowers the delay, but because of the fixed cost, past a point it leaves the system behind. An engine that processes record by record doesn't have this fixed cost, so its delay can stay at the millisecond level.

<!-- sim:latencylab -->

## 2. Apache Flink

Flink is an engine designed for streams from the start. It treats batch as "a stream that has an end".

- **Real event-time support:** watermarks, out-of-order events, a separate output (side output) for late events.
- **Large state:** state can be kept on each machine's local disk (RocksDB); hundreds of GB of state is possible.
- **Exactly-once through checkpoints:** at intervals, Flink sends special markers (**barriers**) through the stream. When an operator has received the same barrier from all its inputs, it writes a snapshot of its current state to durable storage. After a crash, all operators go back to the same consistent point and resume reading Kafka from the offsets at that point.
- **Savepoints:** checkpoints taken by hand. Used to update code, move a job to another cluster, or reprocess history after fixing a bug.
- **Exactly-once writes to targets:** writes to transactional targets like Kafka with a **two-phase commit**: results are "confirmed" once the checkpoint completes.
- **Flink SQL:** streaming jobs can be written in SQL.

**By hand: the checkpoint interval.** A checkpoint is taken every 60 seconds and the job crashes at second 45. Flink goes back to the last checkpoint and reprocesses the last 45 seconds of events from Kafka. At 20,000 events per second that's **900,000 events**; if the engine can process 50,000 events per second, reprocessing takes about 18 seconds. Cutting the interval to 10 seconds speeds up recovery, but frequent checkpoints have a cost too.

## 3. Spark Structured Streaming

Spark Structured Streaming treats a stream as **a table that keeps growing**. The same DataFrame and SQL code runs in batch and in streaming (see [Apache Spark](#spark)).

- **Trigger:** how often batches run: `processingTime="1 second"`; or `availableNow=True`, which processes the accumulated data once and stops, ideal for "streaming" jobs that run hourly.
- **Output mode:** `append` (new rows only), `update` (changed rows), `complete` (the whole result table).
- **Exactly-once:** writes source offsets and state to a checkpoint; together with an idempotent or transactional target (such as Delta Lake) it gives end-to-end exactly-once.
- **Strength:** if the team already uses Spark, it can write streaming jobs without learning a new system.

## 4. Other options

| tool | when |
|---|---|
| **Kafka Streams** | a lightweight library embedded in a Java/Kotlin application, no separate cluster; input and output are Kafka |
| **ksqlDB** | streaming jobs on Kafka in SQL |
| **Apache Beam / Google Dataflow** | running the same code on different engines; Dataflow is a managed, autoscaling service |
| **AWS Managed Service for Apache Flink** | Flink without managing servers |
| **Materialize, RisingWave** | streaming databases: materialized views defined in SQL and kept constantly up to date |

**Which one when?** Millisecond latency, complex event-time logic and large state → **Flink**. The team knows Spark and a few seconds of delay is fine → **Spark Structured Streaming**. Simple transformations and everything already in Kafka → **Kafka Streams** or **ksqlDB**.

## 5. Joins in streams

- **Stream–table join (enrichment):** adding the customer's segment to every order event. If the customer table is small, it's kept in memory or updated continuously from a CDC stream.
- **Stream–stream join:** joining two streams, for example ad impressions and clicks. A click can arrive hours after the impression; since you can't wait forever, the join gets a **time limit**: "a click must arrive within 1 hour of the impression". Together with the watermark, this lets old state be deleted.

**By hand:** 5,000 impressions arrive per second and we wait 1 hour. State holds 5,000 × 3,600 = **18 million** impressions. At 200 bytes per impression that's about **3.6 GB** of state. With a 24-hour limit the state would be 24 times bigger, about 86 GB.

## 6. Real-time OLAP: querying fresh data fast

A stream engine has to write its results somewhere. A classic data warehouse is loaded with a delay of minutes or hours, and isn't designed for thousands of small concurrent queries. **Real-time OLAP** databases fill this gap:

- They take in data directly from Kafka within seconds (**ingest**).
- They answer queries in **under a second** thanks to columnar storage, indexes and pre-aggregation.
- They handle thousands of **concurrent** queries: for user-facing dashboards and in-app analytics.

| tool | stands out for |
|---|---|
| **Apache Pinot** | user-facing analytics, very high concurrency; features like LinkedIn's "who viewed my profile" |
| **Apache Druid** | time series and event data, rollup at ingest |
| **ClickHouse** | a very fast columnar SQL database with wide use |

**Rollup (pre-aggregation):** queries usually care about summaries, not individual events: "orders per minute by country and device type". Aggregating the data to that level at ingest cuts the row count dramatically.

**By hand:** 1 billion events a day. Aggregated at the minute × country (200) × device type (3) level, at most 1,440 × 200 × 3 = **864,000 rows** remain. That's a reduction of about **1,157 times**. The price: individual events can no longer be looked at; the raw data should be kept in the lakehouse.

<!-- fig:rtarch -->

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| window aggregates in Flink | producing a fraud model's features such as "transactions in the last 5 minutes" live |
| online feature store | the model reading fresh features written by the stream engine within milliseconds |
| stream–table join | enriching each event with the user profile before sending it to the model |
| stream–stream join | matching ad impressions with clicks to produce labels for a click prediction model |
| savepoints and replay | recomputing a new feature definition over past events |
| real-time OLAP | monitoring a model's live performance (prediction distribution, approval rate) minute by minute |

## Problems: how to detect them and how to fix them

**1. Backpressure: the engine can't keep up.**
- *Detect:* operators show as "backpressured" in the Flink UI; the Kafka lag grows.
- *Fix:* find the bottleneck operator (usually a slow external call or skew); raise parallelism; make external calls asynchronous (Flink async I/O).
- *Example:* an enrichment step calling a REST API synchronously for each event waited 20 ms per event: a single parallel task could handle at most 50 events per second. With async I/O sending 100 requests at once, throughput went up 100-fold.

**2. Checkpoints getting slow or failing.**
- *Detect:* checkpoint duration approaches the checkpoint interval; there are timeout errors.
- *Fix:* shrink state (TTL, watermarks); use incremental checkpoints; fix backpressure, because barriers wait in the queue too.
- *Example:* all 400 GB of state was being written every 60 seconds. After switching to incremental checkpoints, only the roughly 3 GB that had changed was written each time.

**3. Micro-batches falling behind.**
- *Detect:* in the Spark UI the batch duration is longer than the trigger interval; a "falling behind" warning.
- *Fix:* lengthen the trigger interval, add resources, or cap how much data each batch reads (`maxOffsetsPerTrigger`).
- *Example:* in the worked example above, a 0.3-second trigger left the system behind; raising it to 1 second made it stable.

**4. Duplicate records in the target.**
- *Detect:* after a crash and restart, the same event appears twice in the target table.
- *Fix:* a transactional target (Kafka transactions, Delta Lake) or idempotent writes (`MERGE`, upsert); a unique id for every event.
- *Example:* a job writing to PostgreSQL with `INSERT` rewrote the 900,000 rows written since the last checkpoint after a crash. With `ON CONFLICT (event_id) DO NOTHING`, the rewrites had no effect.

**5. Streaming and batch results disagreeing.**
- *Detect:* the real-time dashboard and the next day's batch report show different numbers for the same metric.
- *Fix:* use the same definition in both places (event time, the same window, the same filters); where possible run the same code (Spark or Flink SQL) in both modes; monitor late events.
- *Example:* the dashboard used processing time and the report used event time; orders near midnight landed on different days. After switching the dashboard to event time, the gap fell below 0.1%.

## In Python

**SQL with PyFlink: read from Kafka and count per one-minute window:**

```python
from pyflink.table import EnvironmentSettings, TableEnvironment

t = TableEnvironment.create(EnvironmentSettings.in_streaming_mode())

t.execute_sql("""
CREATE TABLE orders (
    restaurant_id STRING,
    amount        DOUBLE,
    event_time    TIMESTAMP(3),
    WATERMARK FOR event_time AS event_time - INTERVAL '30' SECOND
) WITH ('connector' = 'kafka', 'topic' = 'orders',
        'properties.bootstrap.servers' = 'broker:9092',
        'scan.startup.mode' = 'latest-offset', 'format' = 'json')
""")

t.execute_sql("""
SELECT restaurant_id, window_start, COUNT(*) AS orders, SUM(amount) AS revenue
FROM TABLE(TUMBLE(TABLE orders, DESCRIPTOR(event_time), INTERVAL '1' MINUTE))
GROUP BY restaurant_id, window_start, window_end
""").print()
```

**Spark Structured Streaming: trigger and source limit:**

```python
query = (spark.readStream.format("kafka")
         .option("kafka.bootstrap.servers", "broker:9092")
         .option("subscribe", "orders")
         .option("maxOffsetsPerTrigger", 200_000)        # at most 200k events per batch
         .load()
         .selectExpr("CAST(value AS STRING) AS json")
         .writeStream
         .trigger(processingTime="1 second")             # one micro-batch per second
         .option("checkpointLocation", "s3://lake/chk/orders")
         .format("delta").start("s3://lake/bronze/orders"))
```

## Common mistakes

- **Setting up Flink for low latency nobody actually needs.** If a few minutes is enough, a frequently run batch or an `availableNow` trigger is much simpler.
- **Not bounding state.** Without watermarks and TTL, state eventually fills memory and disk.
- **Turning off or never testing checkpoints.** Check that recovery really works by crashing the job on purpose.
- **Forgetting the target's delivery guarantee.** Even if the engine is exactly-once, a non-idempotent target ends up with duplicates.
- **Using real-time OLAP in place of a data warehouse.** Real-time OLAP is for fresh data and known queries; for complex, exploratory analysis a warehouse or lakehouse fits better.

## Test yourself

<details><summary><b>1. 30,000 events arrive per second, the engine processes 60,000 per second, and each micro-batch has a fixed cost of 0.5 seconds. What's the shortest stable trigger interval?</b></summary>

A batch takes 0.5 + 30,000 T / 60,000 = 0.5 + 0.5 T. This must be shorter than T: 0.5 + 0.5 T < T → 0.5 < 0.5 T → **T > 1 second**.
</details>

<details><summary><b>2. A Flink job takes a checkpoint every 30 seconds. 8,000 events arrive per second. If the job crashes at the worst moment, at most how many events are reprocessed?</b></summary>

The worst case is a crash just before the next checkpoint: about 30 seconds of events are reprocessed, so 8,000 × 30 = **240,000 events**. As long as the target is idempotent or transactional, this doesn't corrupt the result.
</details>

<details><summary><b>3. There are 500 million click events a day. With a rollup at the hour × country (150) × campaign (40) level, at most how many rows remain per day? How big is the reduction?</b></summary>

24 × 150 × 40 = **144,000 rows**. 500,000,000 / 144,000 ≈ **3,472 times** fewer.
</details>

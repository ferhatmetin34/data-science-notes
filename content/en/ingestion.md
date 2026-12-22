## Why does this topic matter?

Everything in a data platform starts with one question: **how does the data get here from the source?** This is called **data ingestion**. If ingestion is broken, all the cleaning, modelling and analysis that follow are built on wrong data.

Sources vary widely:

- **Application databases:** PostgreSQL, MySQL, Oracle, SQL Server. Orders, customers, stock.
- **APIs:** the payment provider, ad platforms, the CRM, a weather service.
- **Files:** CSVs that partners drop on SFTP every night, Excel reports, log files.
- **Events:** thousands of clicks and actions per second from the mobile app and the website.
- **SaaS tools:** Salesforce, HubSpot, Google Analytics, Zendesk.

On this page we'll look at common ingestion methods for each kind of source, especially **Change Data Capture (CDC)**, the most powerful way to capture changes from databases.

Full vs incremental loads, high-water marks, idempotent writes and late data are covered on the [ETL vs ELT](#etl-elt) page; pulling from APIs with pagination and rate limits is on the [Python for data engineering](#python-de) page. We won't repeat them here.

> **In real life:** Think of a parcel warehouse. Some suppliers bring goods themselves (push); for others you have to go and collect them (pull). Some make one big delivery a day (batch); others send small parcels all day (streaming). The warehouse clerk's job is to take everything in without losing anything, without counting anything twice, and recording what came from where. Ingestion is the data platform's warehouse clerk.

## 1. Push and pull

**Pull:** the data platform goes to the source and asks for data. "Check the orders table every hour", "pull yesterday's data from the API every night".
- *Upside:* you control the timing and speed.
- *Downside:* it puts load on the source; you can miss what happens between polls.

**Push:** the source sends data itself when it changes. A **webhook** (an HTTP request to our address when "payment completed" happens), messages written to an event stream, or a partner dropping files into our bucket.
- *Upside:* data arrives at once, and you don't burden the source with queries.
- *Downside:* if your system is down at that moment, the message can be lost. So on the receiving side, incoming data is first written somewhere durable (a queue, object storage) and acknowledged immediately; processing happens later.

## 2. Ingesting from databases, and CDC

There are three ways to get data out of an application database.

**1. Full load:** copy the whole table every time. The simplest and most reliable option for small tables. Expensive for big ones.

**2. Query-based CDC:** if the table has an `updated_at` column, each run takes only the rows changed since the last read:

```sql
SELECT * FROM products WHERE updated_at > '2026-12-22 10:00:00';
```

This is the "high-water mark" approach from the [ETL vs ELT](#etl-elt) page. It's simple but has three weaknesses:

- **It can't see deletes.** A `DELETE`d row is no longer in the table; no query returns it.
- **It misses intermediate states.** If a row changes three times between two queries, only the last state is seen.
- **It loads the source and must trust `updated_at`.** If the application forgets to set `updated_at` on an update, that change is never seen.

**3. Log-based CDC:** every database writes each change to a log, for crash recovery and replication: the **WAL** (write-ahead log) in PostgreSQL, the **binlog** in MySQL, the transaction log in SQL Server. Log-based CDC reads this log and exports every `INSERT`, `UPDATE` and `DELETE` as a separate event.

- **Every change**, deletes included, is captured **in the order** it happened.
- It doesn't query the table, so it puts very little load on the source.
- Changes can reach the target within seconds.

Try capturing the same 60 minutes of changes with both methods in the simulation below.

<!-- sim:cdclab -->

### What does a CDC event look like?

**Debezium** is the most widely used open-source log-based CDC tool. When a product's price goes from 110 to 120, it produces an event like this:

```json
{
  "op": "u",
  "before": {"id": 1, "name": "Latte", "price": 110},
  "after":  {"id": 1, "name": "Latte", "price": 120},
  "source": {"db": "shop", "table": "products", "lsn": 24023128},
  "ts_ms": 1797933600000
}
```

- `op`: the kind of operation. `c` (create, insert), `u` (update), `d` (delete), `r` (a row read during the snapshot).
- `before` and `after`: the row before and after the change. For a delete, `after` is empty.
- `lsn`: the position in the log. Used to order events and to avoid processing the same event twice.

These events are usually written to **Kafka** and from there fanned out to the lakehouse, the warehouse, a search engine or a cache. At the target they're applied with `MERGE`: if `op = d`, the row is deleted; otherwise the `after` state is written (upsert).

### How does log-based CDC start? Snapshot + stream

The log only holds recent changes, not the table's full history. So CDC starts in two steps:

1. **Initial snapshot:** the table's current state is read once, from start to end.
2. **Streaming:** changes are read from the log position where the snapshot started. That way changes that happen during the snapshot aren't missed.

**By hand:** reading a 200-million-row table at 50,000 rows per second takes 200,000,000 / 50,000 = 4,000 seconds ≈ **67 minutes**. Changes made in the source during that time wait in the log and are processed in order once the snapshot finishes.

### The cost of log-based CDC

- **Setup and permissions:** the database must expose its log (in PostgreSQL, `wal_level = logical` and a **replication slot**). This needs the database administrator's approval.
- **Log build-up:** PostgreSQL doesn't delete WAL files until the consumer reading the replication slot has acknowledged the changes.
  - *By hand:* the database produces 2 GB of WAL an hour. The CDC consumer was down for 10 hours because of a fault: **20 GB** of WAL piled up on the source's disk. If the disk has 50 GB free and the consumer stays down for 25 hours, the disk fills and **the production database stops**. So replication slot lag must be monitored, with alerts.
- **Schema changes:** if a column is added, dropped or retyped in the source, the shape of the events changes too. The target must be ready for this (schema registry, schema evolution).

## 3. Ingesting files

Partners, banks and legacy systems still send files very often: CSV, Excel, fixed-width text files, XML.

The most common problems in file ingestion, and their fixes:

- **Reading a half-written file.** If you start reading while the sender is still writing a 2 GB file, you get half of it.
  - *Fix:* ask the sender to drop an empty marker file when the file is complete (`_SUCCESS`, `orders_20261222.done`), or to write under a temporary name and rename it when done. Only read files that have a marker.
- **Processing the same file twice.** The sender uploaded a file again by mistake.
  - *Fix:* record each processed file's name, size and **checksum** (e.g. MD5) in a table. If the same checksum arrives again, skip it.
- **Missing or corrupt rows.**
  - *Fix:* agree on a **manifest** with the sender: "this file has 1,284,553 rows, total amount 48,211,904.50 TL". After loading, compare with your own counts.
- **Character encoding and format differences.** Turkish characters arrive garbled (`ÅŸ`), the decimal separator is a comma, dates look like `22.12.2026`.
  - *Fix:* state the encoding (UTF-8, Windows-1254) and the format explicitly; put the file in the raw zone as is and transform it in a later step.

## 4. Ingesting events

Web and mobile apps send user behaviour as **events**: `page_viewed`, `added_to_basket`, `payment_completed`. These usually:

1. are sent from the app to a **collector** (e.g. an HTTP endpoint, Snowplow, Segment),
2. are written to a message queue (Kafka, Kinesis, Pub/Sub),
3. and from there are fanned out to the data lake and real-time systems.

Things to watch in event ingestion:

- **Duplicates:** a mobile app may resend the same event after a network drop. Every event should have a unique `event_id`, and duplicates should be dropped at the target using it.
- **Late events:** events created while the phone was in airplane mode arrive hours later. Store the time the event **happened** (event time) and the time it **arrived** (ingestion time) separately.
- **Schema:** the expected fields of each event type should be defined in a **schema registry**; events that don't fit should go somewhere separate (a dead letter queue).

Details are on the [Stream processing concepts](#streaming-temel) and [Kafka](#kafka) pages.

## 5. Ingestion tools

| kind of tool | examples | when |
|---|---|---|
| managed ELT services | Fivetran, Airbyte Cloud, Stitch | many SaaS sources, a small team, ready-made connectors wanted |
| open-source ELT | Airbyte, Meltano, dlt | cost control, running on your own infrastructure |
| log-based CDC | Debezium, AWS DMS, Fivetran HVR, Striim | low-latency change streams from databases, deletes included |
| your own code | Python + Airflow, Spark | a niche API, very specific rules, no ready-made connector |
| cloud-native | AWS Glue, Azure Data Factory, Google Datastream | when you already use that cloud |

**Ready-made tool or your own code?** Writing and maintaining your own connector for each of 50 SaaS sources (APIs change, fields get added) can take a whole team's time. Ready-made tools take that load off you but charge per row or volume. With few sources and many special rules, your own code makes more sense.

## 6. Data contracts: agreeing with the source

Most ingestion problems aren't technical; they're **communication** problems: the source team renames a column and the data team finds its pipeline broken in the morning.

A **data contract** is a written agreement between the team producing data and the team using it:

- which fields will arrive, their types, which can't be empty,
- how often the data arrives and the latest time it will arrive,
- how, and how far in advance, changes will be announced,
- whom to contact when something goes wrong.

**Example:** the `orders` contract: `order_id` (text, not null, unique), `amount` (decimal, ≥ 0), `status` (one of 5 values). Adding a new field is free; removing a field or changing its type is announced 30 days in advance. The contract is tested automatically in the source team's CI: a change that breaks it can't be deployed.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| log-based CDC | keeping an online feature store within seconds of the source database |
| `before`/`after` in CDC | building features such as "price change" straight from the event |
| capturing deletes | removing deleted or GDPR-erased records from training data too |
| event ingestion | building features for recommendation models from click and session data |
| file ingestion | adding labelled data from a partner (e.g. fraud reports) to the training set |
| data contracts | catching unexpected changes in fields the model uses before they hit production |

## Problems: how to detect them and how to fix them

**1. Deleted records remaining in the target.**
- *Detect:* the target table always has more rows than the source; ids that don't exist in the source are in the target.
- *Fix:* switch to log-based CDC; if that's impossible, use soft deletes in the source (`deleted = true`) or periodically compare full id lists.
- *Example:* cancelled orders were physically deleted in the source; in the warehouse using query-based CDC, revenue looked 3% too high every month.

**2. The source disk filling because of a replication slot.**
- *Detect:* the source database's disk usage keeps growing; in `pg_replication_slots`, one slot's lag is hours.
- *Fix:* alert on slot lag; define a procedure for removing slots that haven't been read for a long time; cap it with `max_slot_wal_keep_size`.
- *Example:* a slot opened for a CDC test was forgotten; 3 weeks later the production database's disk was full.

**3. Half-read or double-processed files.**
- *Detect:* some days' row counts are below the manifest; some days' data is doubled.
- *Fix:* marker files, checksum records, manifest checks, idempotent loads.
- *Example:* a partner resent the same file under a different name; the checksum check stopped the second load.

**4. A pipeline broken by a schema change.**
- *Detect:* the pipeline stopped in the morning with "column not found"; or worse, a column silently started arriving as NULL.
- *Fix:* data contracts, a schema registry, a flexible schema in the raw layer and explicit validation in the clean layer; alerts on schema changes.
- *Example:* the source team renamed `musteri_id` to `customer_id`; the contract test caught the change before it was deployed.

**5. Ingestion slowing down the source system.**
- *Detect:* the application slows down every hour on the hour; a big `SELECT` runs at that time.
- *Fix:* run queries against a read replica; index `updated_at`; switch to log-based CDC.
- *Example:* with no index on `updated_at`, every incremental query scanned the whole 300-million-row table.

## In Python

**Query-based CDC (high-water mark):**

```python
import pandas as pd, sqlalchemy as sa

source = sa.create_engine("postgresql://reader@replica/shop")
last = last_read_time()                          # e.g. from a state table
df = pd.read_sql(sa.text("SELECT * FROM products WHERE updated_at > :last ORDER BY updated_at"),
                 source, params={"last": last})
if len(df):
    upsert_to_target(df)                         # with MERGE
    save_last_time(df["updated_at"].max())
```

**Reading Debezium events from Kafka and applying them to the target:**

```python
import json
from confluent_kafka import Consumer

c = Consumer({"bootstrap.servers": "kafka:9092", "group.id": "cdc-products",
              "enable.auto.commit": False, "auto.offset.reset": "earliest"})
c.subscribe(["shop.public.products"])

while True:
    msg = c.poll(1.0)
    if msg is None or msg.error():
        continue
    ev = json.loads(msg.value())["payload"]
    if ev["op"] == "d":
        delete(ev["before"]["id"])
    else:                                        # c, u, r
        upsert(ev["after"])
    c.commit(msg)                                # acknowledge only after processing
```

**Processing a file exactly once using a checksum:**

```python
import hashlib, pathlib

def md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

for file in pathlib.Path("/incoming").glob("*.csv"):
    if not file.with_suffix(".done").exists():
        continue                                 # the sender hasn't finished writing
    digest = md5(file)
    if already_processed(digest):
        continue                                 # the same file arrived again
    load(file)
    mark_processed(file.name, digest)
```

## Common mistakes

- **Blindly trusting `updated_at`.** Make sure the application changes it on every update; bulk update scripts often forget.
- **Forgetting deletes.** Ask every pipeline that says "we only take new and changed rows": "what about deleted ones?"
- **Sending heavy queries straight to the production database.** Use a read replica or log-based CDC.
- **Not monitoring CDC slots.**
- **Not keeping raw data.** If you transform during ingestion and throw away the raw form, you can't go back when a bug is found.

## Test yourself

<details><summary><b>1. Query-based CDC runs every 15 minutes. A product was added at 10:02, its price changed at 10:07, and it was deleted at 10:11. What does the 10:15 query see?</b></summary>

**Nothing.** At 10:15 the product is no longer in the table, so the query can't return it. The insert, the update and the delete were all missed. Log-based CDC would have captured all three events in order.
</details>

<details><summary><b>2. The source produces 3 GB of WAL an hour and has 60 GB free on disk. If the CDC consumer stops, how long until the disk is full?</b></summary>

60 / 3 = **20 hours**. That's why the slot lag alert should fire much earlier (e.g. at 2 hours).
</details>

<details><summary><b>3. The initial snapshot of a 450-million-row table runs at 75,000 rows per second. How long does it take, and what happens to changes made in the source meanwhile?</b></summary>

450,000,000 / 75,000 = 6,000 seconds = **100 minutes**. Changes made during that time wait in the log; when the snapshot finishes, CDC processes them in order from the log position where the snapshot started. None are lost.
</details>

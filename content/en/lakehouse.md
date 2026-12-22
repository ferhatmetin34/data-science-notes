## Why does this topic matter?

On the previous two pages we saw two worlds:

- **The data warehouse:** reliable, fast, supports `UPDATE` and `DELETE`; but expensive and suited only to tabular data.
- **The data lake:** cheap, accepts every kind of data; but files can't be changed, two jobs writing at once can corrupt each other, and it easily turns into a swamp.

For years companies used both: data first went into the lake, then was cleaned and copied into the warehouse. That means storing the same data twice, keeping two systems in sync, and paying two bills.

A **lakehouse** is the idea of bringing warehouse reliability to the data lake's cheap storage. The technology that makes it possible is **open table formats**: **Delta Lake, Apache Iceberg, Apache Hudi**. These formats add a small "register" next to ordinary Parquet files, so that files in object storage behave like a database table.

For a data scientist, the most concrete benefit is this: the answer to "which data was this model trained on?" can be found with `VERSION AS OF 42`. For a data engineer, `MERGE`, `UPDATE`, `DELETE` and safe concurrent writes become possible in the lake too.

> **In real life:** A library's shelves (object storage) are huge and cheap, but nobody writes down who added or removed which book and when. An open table format puts a **register** at the door: "3 December: these 5 books added, these 2 removed." Thanks to the register you always know what the shelves look like; by reading it backwards you can even answer "what was on the shelves last month?"

## 1. What a data lake is missing

A pipeline writes 50 Parquet files into a folder in object storage. At that very moment an analyst queries the same folder. What happens?

- The analyst sees only 23 of the 50 files: they read **half-written data**. (no atomicity)
- The pipeline crashes at file 30. Thirty files are left in the folder; nobody knows which are valid. (no rollback)
- Two pipelines write to the same folder at once and overwrite each other's files. (no concurrency control)
- A customer asks for their data to be deleted under GDPR. Their rows are spread over 4,000 files. Finding which files to rewrite, and doing it safely, is very hard. (no reliable `DELETE`)
- The source system changed a column's type; new files are incompatible with old ones. (no schema control)

Open table formats solve all of these with the same idea: **a log that keeps the list of files.**

## 2. How does an open table format work?

Look inside the folder of a Delta table and you see:

```
orders/
  _delta_log/
    00000000000000000000.json
    00000000000000000001.json
    00000000000000000002.json
  part-000.parquet
  part-001.parquet
  part-002.parquet
```

The data still lives in ordinary **Parquet** files. The difference is the `_delta_log` folder. Each JSON file is a **commit** and says: "In this version, these files were **added** to the table and these files were **removed** from it."

An engine that wants to read the table (Spark, Trino, DuckDB...) reads the log first and works out **the list of files valid right now**. The folder may hold other files too (from a half-finished write or from old versions), but since they aren't valid in the log, they aren't read.

Iceberg applies the same idea with a slightly different structure: a tree of **metadata file → snapshot → manifest list → manifest → data files**. Hudi calls it a **timeline**. The details differ; the core idea is the same.

### What does this simple idea make possible?

**1. Atomic writes (ACID).** The pipeline first writes all 50 files, then adds **a single** commit file to the log. Until the commit file is written, readers don't see the new files; the moment it's written, they see all 50 at once. If the pipeline crashes at file 30, no commit is ever written and the half data never appears.

**2. Concurrent writes (optimistic concurrency).** Two jobs both read version 5 and try to write version 6. Whoever creates `00006.json` **first** wins (object storage makes "write only if this name doesn't exist" atomic). The second job fails and reads the new state: if the two jobs touched different partitions there is no conflict, and the second retries as version 7. If they touched the same files, it raises an error.

**3. UPDATE, DELETE, MERGE.** Parquet files can't be changed, but thanks to the log, "remove the old file and add a new one in its place" becomes a single atomic commit.

**4. Time travel.** Old files aren't deleted right away. Read the log up to version 42 and you find the files valid at that point, so you can query the table as it was then.

**5. Schema enforcement and evolution.** The table's schema is written in the log. Data that doesn't fit is rejected. Adding a new column is a deliberate operation (`ALTER TABLE ADD COLUMN` or `mergeSchema`).

Try out how this log grows in the simulation below.

<!-- sim:txlog -->

## 3. How are updates done? Copy-on-write vs merge-on-read

There are two ways to change a few rows in a file.

**Copy-on-write (CoW):** the whole file containing the row is rewritten with the change.
- Reads are fast: files are always "clean".
- Writes are expensive: a whole file is rewritten for one row.

**Merge-on-read (MoR):** the file is left alone. The change (or "these rows were deleted") is written to a small separate file. When reading, the main file and these small files are merged. **Deletion vectors** in Delta Lake and **delete files** in Iceberg use this approach.
- Writes are fast.
- Reads slow down a bit: every read does the merge. So regular **compaction** folds the small files into the main files.

**By hand.** A table has 100 files of 128 MB each. An update changes 1,000 rows spread over 40 different files.

- **CoW:** 40 files are rewritten: 40 × 128 MB = **5.12 GB** written.
- **MoR:** only the 1,000 changed rows are written: at about 200 bytes per row, 1,000 × 200 bytes = **0.2 MB**. But every later read does an extra merge for 40 files.

Which to choose?

| workload | suggestion | why |
|---|---|---|
| one big batch load a day, many reads | CoW | reads stay fast, writes are rare anyway |
| small updates every minute (CDC, streaming upserts) | MoR | rewriting GBs for every small change isn't acceptable |
| GDPR deletion requests | MoR + regular compaction | the delete shows up at once, physical clean-up happens later |

## 4. Time travel, schema evolution and maintenance

### Time travel

```sql
SELECT * FROM orders VERSION AS OF 42;
SELECT * FROM orders TIMESTAMP AS OF '2026-12-01 00:00:00';
```

What is it good for?

- **Reproducibility in ML:** record the table's version number when training a model. Six months later, when someone asks "why does this model predict like this?", you can pull exactly the same data again.
- **Undoing mistakes:** if a wrong `UPDATE` ran, `RESTORE TABLE orders TO VERSION AS OF 41` takes you back to the previous state.
- **Auditing:** "which data was last month's report built from?"

**The limit:** time travel doesn't last forever. Old files take up space, and **VACUUM** deletes them (in Delta, by default, files no longer used that are older than 7 days). Versions that need deleted files can no longer be reached. If a model's training data must be kept for years, copy that version into a separate table.

### Schema evolution

- **Adding a column:** usually safe; old files read that column as NULL.
- **Renaming or dropping a column:** Iceberg tracks columns by **id**, not by name, so it can do this without rewriting files. Delta needs the "column mapping" feature turned on.
- **Widening a type** (e.g. `int` → `long`): usually supported. **Narrowing a type** (e.g. `string` → `int`): not supported, since old data may not fit the new type.

### Partition evolution and hidden partitioning

In Iceberg the partition column can be hidden from users (**hidden partitioning**): the table is partitioned by `days(order_ts)`, but users simply write `WHERE order_ts >= '2026-12-01'` and Iceberg finds the right partitions itself. The partition scheme can also be changed later (from monthly to daily) without rewriting old data.

### Maintenance jobs

| operation | what it does | when |
|---|---|---|
| OPTIMIZE / compaction | merges small files into big ones | after many small writes, e.g. nightly |
| Z-ORDER / clustering | brings together data by frequently filtered columns | when filtered queries are slow |
| VACUUM / expire snapshots | deletes old files no longer used | regularly, keeping time travel needs in mind |

## 5. Medallion architecture: bronze, silver, gold

In lakehouses, data usually moves through three layers. It's the same idea as staging → core → mart on the [Data warehouse](#dwh) page and raw → clean → curated on the [Data lake](#data-lake) page, just with different names.

- **Bronze:** raw data from the source, as it is. Duplicates, broken values and inconsistent spellings stay here. The goal: nothing is lost, and everything can be recomputed if needed.
- **Silver:** cleaned data, with duplicates removed, types fixed and different sources joined. "The company's one true orders table."
- **Gold:** summary tables prepared for a specific business question: daily revenue, customer segments, ML feature tables.

<!-- fig:medallion -->

**Worked example (the figure above):** bronze has 5 records. Moving to silver:

- id 2 arrived twice: **1 duplicate** is removed.
- id 3's amount is `"abc"`: it can't be turned into a number, so the record goes to a **quarantine** table.
- `istanbul` and `ISTANBUL` are corrected to `İstanbul`.

Silver ends up with 3 records. In gold these are summed per day and city: on 21 December Istanbul 120 and Ankara 85.5; on 22 December Istanbul 40.

> **In real life:** Medallion is like a mining operation. Bronze is the mix of rock and soil that comes out of the mine. Silver is the ore after washing and sorting. Gold is the bar ready to sell to a jeweller. No stage is skipped, and the raw material from the mine is always kept: if a mistake is found in the sorting method, it can be processed again from the start.

## 6. Delta Lake, Iceberg and Hudi

| | Delta Lake | Apache Iceberg | Apache Hudi |
|---|---|---|---|
| first built by | Databricks | Netflix | Uber |
| metadata structure | `_delta_log` (JSON commits + checkpoints) | metadata → snapshot → manifest tree | timeline |
| strength | very tight integration with Spark and Databricks | engine independence, hidden partitioning, partition evolution | designed for frequent upserts and CDC |
| common engines | Spark, Databricks, Trino, DuckDB | Spark, Trino, Flink, Snowflake, BigQuery, Athena, DuckDB | Spark, Flink, Trino |

All three solve the same problem, and the differences keep shrinking. Projects such as Delta UniForm and Apache XTable make a table written in one format readable in the others. The choice usually follows the company's platform: Databricks users tend to pick Delta; teams working with many different engines tend to pick Iceberg.

**Catalog:** a lakehouse also needs a catalog holding the list of tables, their schemas and access permissions: Unity Catalog, AWS Glue, Polaris, Nessie, Hive Metastore. For Iceberg there's also a shared standard called the "REST catalog".

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| time travel | logging the training data's version number in MLflow; reproducing a model with the same data |
| MERGE / upsert | applying CDC changes to a silver table; updating feature tables |
| ACID | streaming and batch jobs writing at the same time without corrupting each other |
| DELETE | deleting a person's data from every table under GDPR |
| schema enforcement | stopping an unexpected change in a source system from silently breaking a feature table |
| medallion | keeping features in gold and raw events in bronze |
| change data feed | passing a table's changes on to the next step (e.g. an online feature store) |

## Problems: how to detect them and how to fix them

**1. Lots of small files.**
- *Detect:* the table details (`DESCRIBE DETAIL`) show a very high file count and an average file size of a few MB.
- *Fix:* regular `OPTIMIZE`/compaction; auto-compaction or a longer trigger interval for streaming writes.
- *Example:* a stream writing every 10 seconds produced 8,640 commits and 8,640 small files a day. A nightly `OPTIMIZE` brought them down to 20 files and queries got 15 times faster.

**2. Time travel unexpectedly fails.**
- *Detect:* a `VERSION AS OF 30` query fails with "file not found".
- *Fix:* set the VACUUM retention period to match your time travel needs; copy versions that must be kept long-term into a separate table.
- *Example:* to free space, a team cut retention to 0 hours and ran VACUUM; a week-old audit query stopped working.

**3. Concurrent write conflicts.**
- *Detect:* jobs fail with errors such as `ConcurrentModificationException`.
- *Fix:* make jobs writing to the same table touch different partitions; add partition filters to MERGE conditions; queue the jobs.
- *Example:* two MERGE jobs scanned the whole table and conflicted every time. Adding `AND date = today` to the condition ended the conflicts.

**4. MERGE is very slow.**
- *Detect:* a small update takes minutes; almost every file is rewritten.
- *Fix:* add a partition filter to the MERGE condition; Z-ORDER/cluster by the match column; for frequent small updates switch to merge-on-read (deletion vectors).
- *Example:* a 1,000-row update rewrote 900 files of a 2 TB table. After clustering by `customer_id`, only 12 files were affected.

**5. Bad bronze data flowing all the way to gold.**
- *Detect:* impossible values on the dashboard (negative revenue, dates in the future).
- *Fix:* data quality rules and a quarantine table when moving to silver; `CHECK` constraints in Delta.
- *Example:* after `ALTER TABLE orders ADD CONSTRAINT positive_amount CHECK (amount >= 0)` was added, records with negative amounts could no longer be written.

## In Python

**Writing, updating and time travelling a Delta table (PySpark + delta-spark):**

```python
from delta.tables import DeltaTable

df.write.format("delta").mode("append").save("s3://lake/silver/orders")

table = DeltaTable.forPath(spark, "s3://lake/silver/orders")

# MERGE: apply incoming changes (upsert)
(table.alias("t")
   .merge(changes.alias("c"), "t.id = c.id")
   .whenMatchedUpdateAll()
   .whenNotMatchedInsertAll()
   .execute())

# the table's history: which operation ran in which version?
table.history().select("version", "timestamp", "operation").show()

# time travel: the version we trained the model on
train = spark.read.format("delta").option("versionAsOf", 42).load("s3://lake/silver/orders")
```

**Pure Python, no Spark (the deltalake package):**

```python
from deltalake import DeltaTable, write_deltalake
import pandas as pd

write_deltalake("data/orders", pd.DataFrame({"id": [1, 2], "amount": [120.0, 85.5]}))
dt = DeltaTable("data/orders")
print(dt.version())                         # 0
print(dt.files())                           # the valid Parquet files
old = DeltaTable("data/orders", version=0).to_pandas()
```

**Reading an Iceberg table (pyiceberg):**

```python
from pyiceberg.catalog import load_catalog

catalog = load_catalog("default")
table = catalog.load_table("sales.orders")
df = table.scan(row_filter="date >= '2026-12-01'").to_pandas()
for s in table.snapshots():
    print(s.snapshot_id, s.timestamp_ms)
```

## Common mistakes

- **Thinking a lakehouse is "just Parquet".** Skipping the log and reading the Parquet files directly means reading deleted or half-written data too. Always read the table with an engine that understands the table format.
- **Deleting or moving files in a Delta/Iceberg folder by hand.** The log and the files fall out of step and the table may become unreadable.
- **Never running VACUUM.** Old files pile up and the storage bill keeps growing.
- **Making the VACUUM retention period too short.** Time travel and long-running reads break.
- **Skipping bronze.** Cleaning source data and writing it straight to silver makes it impossible to rebuild history when a bug is found in a cleaning rule.

## Test yourself

<details><summary><b>1. A table has 200 files of 256 MB each. An update changes rows in 25 files. How many GB are rewritten with copy-on-write?</b></summary>

25 × 256 MB = 6,400 MB = **6.4 GB**. With merge-on-read only the changed rows are written, usually a few MB.
</details>

<details><summary><b>2. Two jobs both read version 7 of a Delta table and try to write version 8. One appends to the 2026-12-21 partition, the other to 2026-12-22. What happens?</b></summary>

Whoever writes `00008.json` first wins. The other job sees its commit failed, reads version 8, and finds that the two jobs touched different partitions, so there is no conflict. It retries its commit as **version 9** and succeeds.
</details>

<details><summary><b>3. A model was trained 3 months ago on version 120 of the `orders` table. Today you want to read the same data, but the query fails. What's the likely cause, and how do you prevent it in future?</b></summary>

The files version 120 needs were probably deleted by **VACUUM** (the retention period is shorter than 3 months). To prevent it, copy the training data into a separate table or snapshot at training time (or extend that table's retention), and record the version together with the model.
</details>

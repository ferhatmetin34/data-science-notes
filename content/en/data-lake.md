## Why does this topic matter?

A data warehouse is great for orderly, clean data, but not all data fits that mould:

- Website click logs with billions of rows a day
- JSON events from applications whose fields change often
- Images, audio recordings, PDFs, sensor data
- Data nobody knows a use for yet, kept because "we might need it one day"

Loading all of this into a warehouse is expensive, and loading some of it is impossible. A **data lake** is the idea of storing every kind of data **in its raw form** in very cheap storage. That storage is almost always **object storage**: Amazon S3, Google Cloud Storage, Azure Data Lake Storage (ADLS).

For a data scientist, the data lake is often where training data, raw logs and unstructured data such as images live. For a data engineer, it is where pipelines both start and end.

On this page we will see how object storage works, how a data lake is organised, what schema-on-read means, and why a data lake so easily turns into a **data swamp**.

The details of file formats (CSV, JSON, Avro, Parquet) are on the [Data formats](#veri-formatlari) page, and the small files problem and query engines on the [Trino and MPP](#trino-mpp) page.

> **In real life:** A data warehouse is a supermarket where every product is labelled and placed on the right shelf. A data lake is a big storeroom: every box that arrives is taken in as it is. The storeroom is cheap and accepts everything. But if nobody writes on the boxes what's inside, where it came from and who is responsible, before long nobody can find anything. That's when the storeroom becomes a swamp.

## 1. How does object storage work?

Object storage is a storage service that keeps files (**objects**) under a name (**key**) and can grow almost without limit.

- **Bucket:** the top-level container. For example `company-lake`.
- **Key:** the object's full name. For example `raw/orders/2026/12/21/part-0001.parquet`.
- **Object:** the file itself plus a little information attached to it (size, creation time, content type).

It differs from the file system on your computer in important ways:

**1. There are no real folders.** `raw/orders/2026/` looks like a folder, but it's just part of the key (a **prefix**). Interfaces show it as a folder for convenience.
- *Consequence:* renaming a "folder" isn't a single operation. If it holds 100,000 files, each one is copied and the old one deleted: **200,000 operations**. So folder names in a data lake should be chosen well from the start.

**2. Objects can't be changed.** You can't add a line in the middle of a file or update one row. The whole file is rewritten.
- *Consequence:* operations like "delete one customer's records" are hard in a data lake. Table formats that solve this (Delta Lake, Iceberg) are covered on the [Lakehouse](#lakehouse) page.

**3. It is very durable.** Big cloud providers copy each object to several data centres and aim for 99.999999999% (eleven 9s) durability per year.
- *By hand:* if the yearly chance of losing an object is $10^{-11}$, a company storing 10 million objects loses on average $10^7 \times 10^{-11} = 10^{-4}$ objects a year. That is about **one object every 10,000 years**.
- *But note:* this protects against hardware failure. It doesn't protect against someone deleting a folder by mistake. For that, turn on **versioning** (keeping old versions).

**4. Every request goes over the network.** Opening a file takes much longer than on a local disk (tens of milliseconds). So reading lots of small files is slow.
- *By hand:* 10 GB of data. As 10 KB files that's 1,000,000 files; as 128 MB files only **80**. If opening each file takes 20 ms, the opening time alone is 1,000,000 × 20 ms = **20,000 seconds** (5.5 hours) versus 80 × 20 ms = **1.6 seconds**. Parallel reads shorten this, but the gap stays huge.

### Storage classes and lifecycle rules

In object storage the same data can be stored at different prices:

| class | when | storage price | reads |
|---|---|---|---|
| standard | frequently read data | most expensive | fast, no extra charge |
| infrequent access | data read about once a month | about half | fast, extra charge per read |
| archive | data read once a year or never | very cheap | can take hours, extra charge |

A **lifecycle rule** automatically moves files to a cheaper class, or deletes them, by age. For example: "move logs older than 30 days to infrequent access, older than 180 days to archive, and delete them after 7 years." See the effect on the bill in the simulation below.

<!-- sim:lifecyclelab -->

## 2. How is a data lake organised?

### Zones

A data lake is usually split into a few zones:

- **Raw (landing):** data from the sources, untouched. Even the file format isn't changed (if JSON arrives, it stays JSON).
- **Clean (standardized):** data with a fixed format (usually Parquet), correct types and duplicates removed.
- **Curated (consumption):** tables prepared for a specific purpose, joined and summarised: reports, ML features.

This is the data lake version of staging → core → marts in a warehouse. On the [Lakehouse](#lakehouse) page we'll see the same idea called **bronze, silver, gold**.

### Folder layout and Hive-style partitions

In a data lake, files usually sit at a path like this:

```
s3://company-lake/clean/orders/year=2026/month=12/day=21/part-0001.parquet
```

The `year=2026/month=12/day=21` part is called a **Hive-style partition**. Engines such as Spark, Trino and Athena read this path and behave as if there were columns named `year`, `month` and `day`. When a `WHERE year = 2026 AND month = 12` filter arrives, only the files in those folders are read (partition pruning). This is the data lake version of the cost savings we saw on the [Data warehouse](#dwh) page.

A few rules for a good folder layout:

- Order: **zone / source / table / partition**: `clean/crm/customers/...`
- Lowercase names, no spaces, no special characters: `orders`, not `Orders 2026`.
- Partition on the column filtered most often (usually a date). Splitting too finely (hour × city × product) produces lots of small files.

### Catalog: which files make up which table?

Object storage only knows about files. The information "the Parquet files in this folder are the `orders` table, with these columns, split into these partitions" is kept somewhere else: the **catalog** (metastore). Hive Metastore, AWS Glue Data Catalog, Unity Catalog and Polaris are examples. When Spark or Trino queries a table, it asks the catalog first, then reads the files.

## 3. Schema-on-write vs schema-on-read

The most basic difference between a warehouse and a data lake is **when** the schema is checked.

- **Schema-on-write (warehouse):** data is checked against the schema before it is written. Records that don't fit are rejected.
- **Schema-on-read (data lake):** data is written as it is. The schema is applied when the data is read.

In the example below, four records arrive. See what each approach does to each record.

<!-- fig:schemaread -->

| | schema-on-write | schema-on-read |
|---|---|---|
| writing | slower, checked | fast, unchecked |
| bad data | stopped at the door | gets in, causes trouble when read |
| schema changes | the table must be changed first | new fields are stored right away |
| exploration and flexibility | low | high |
| reliability | high | low, unless you're careful |

Which is better? Neither on its own. In practice both are used together: schema-on-read in the **raw** zone (so nothing is lost), and strict checks similar to schema-on-write in the **clean** and **curated** zones (data quality tests, schema validation).

> **In real life:** Schema-on-write is a government office that only accepts fully completed forms: every file inside is in order, but someone arriving with an incomplete form is sent away and their application is lost. Schema-on-read is a secretary who accepts every piece of paper and drops it in a box: nothing is lost, but whoever wants something from the box has to read and make sense of every paper.

## 4. Data swamp: why does a data lake turn into a swamp?

Setting up a data lake is easy: create a bucket and drop files into it. The hard part is keeping it usable a few years later. These signs show a data lake turning into a **data swamp**:

- Nobody knows what's in which folder, who uploaded it, or whether it's still being updated.
- There are five copies of the same data and nobody knows which is right: `orders`, `orders_new`, `orders_v2_final`, `ayse_orders_test`...
- File schemas changed over time but nobody wrote it down.
- Personal data (names, phone numbers, ID numbers) sits in folders where nobody knows who has access.

**Safeguards:**

- **Catalog and metadata:** every table has a written owner, description and update frequency.
- **Folder rules:** follow the zone and naming rules above; keep personal experiments in a separate "sandbox" area.
- **Access control:** restrict access to folders holding personal data; log access.
- **Data quality tests:** every piece of data moving into the clean zone is checked.
- **Lifecycle and deletion rules:** archive or delete data that's no longer used.

The details of these topics are on the [Data governance](#governance) page.

## 5. Data lake or data warehouse?

| | data lake | data warehouse |
|---|---|---|
| kind of data | everything: tables, JSON, logs, images, audio | mostly tables |
| schema | schema-on-read | schema-on-write |
| storage cost | very low | higher |
| query performance | depends on file layout, usually lower | high and consistent |
| updates and deletes | hard (files can't be changed) | easy (`UPDATE`, `DELETE`) |
| typical user | data engineers, data scientists | analysts, BI users |
| for ML | the natural home for images, text, big training sets | good for tabular features |

For a long time companies used both: raw data in the lake, cleaned and report-ready data in the warehouse. That means storing the data twice and keeping two systems in sync. The **lakehouse** idea tries to combine the two in one system; that's the subject of the next page.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| object storage | training data, model files (`model.pkl`, weights), experiment outputs, MLflow artifacts |
| raw zone | recomputing history when a bug is found in a feature computation |
| Hive-style partitions | reading training data by date range: `spark.read.parquet(".../year=2026/month=1*")` |
| schema-on-read | storing new event fields right away and deciding later whether to use them as features |
| unstructured data | images for image classification, audio for speech recognition, documents for LLMs |
| lifecycle | moving old model versions and experiment outputs to the archive |
| versioning | recording exactly which version of the data a model was trained on |

## Problems: how to detect them and how to fix them

**1. Data swamp.**
- *Detect:* nobody can answer "what's in this folder?"; the same data has several copies.
- *Fix:* a catalog, ownership, naming rules, a sandbox area, regular clean-ups.
- *Example:* after 3 years, the owners of 900 of the lake's 2,400 folders were unknown. Moving data with no owner that hadn't been read for a year to the archive cut the storage bill by 35%.

**2. Lots of small files.**
- *Detect:* queries are slow even on small data; the average file size is a few KB or MB.
- *Fix:* merge files when writing (`coalesce`/`repartition` in Spark); run a regular compaction job; aim for file sizes of 128 MB–1 GB.
- *Example:* a stream writing a small JSON file every minute produced 1,440 files a day. Hourly merging brought this down to 24 Parquet files a day.

**3. Data silently breaking on read (schema drift).**
- *Detect:* a column's NULL rate suddenly rises; averages change unexpectedly.
- *Fix:* validate the schema when moving from raw to clean; write records that don't fit to a separate "quarantine" area and raise an alert.
- *Example:* the source system started sending the price as `"42,5"` (text) instead of `42.5`. It became NULL on read and the daily revenue report came out 18% low.

**4. Data deleted or overwritten by mistake.**
- *Detect:* a folder is empty; a pipeline ran with the wrong date parameter and overwrote old data.
- *Fix:* turn on bucket versioning; restrict delete permissions; keep a copy of critical data in another account or region.
- *Example:* a job running in `overwrite` mode rewrote the whole table instead of just today's partition. Versioning was on, so the previous version was restored.

**5. Personal data spreading out of control.**
- *Detect:* fields like ID numbers and phone numbers have been copied from the raw zone into dozens of folders.
- *Fix:* mask or hash personal data when it moves to the clean zone; restrict raw zone access to very few people; tag sensitive columns in the catalog.
- *Example:* an analyst had copied the whole customer table into a sandbox everyone could access, for a test.

## In Python

**Writing to and reading from S3 (boto3):**

```python
import boto3

s3 = boto3.client("s3")
s3.upload_file("orders.parquet", "company-lake",
               "raw/orders/year=2026/month=12/day=21/part-0001.parquet")

# listing the files in a "folder" (really: filtering by prefix)
resp = s3.list_objects_v2(Bucket="company-lake", Prefix="raw/orders/year=2026/month=12/")
for obj in resp.get("Contents", []):
    print(obj["Key"], obj["Size"])
```

**Writing partitioned Parquet and reading only one partition (pandas + pyarrow):**

```python
import pandas as pd

df = pd.read_json("orders.jsonl", lines=True)
df["year"] = df["date"].dt.year
df["month"] = df["date"].dt.month

df.to_parquet("s3://company-lake/clean/orders/", partition_cols=["year", "month"])

# only December 2026 is read; other folders aren't touched
december = pd.read_parquet("s3://company-lake/clean/orders/",
                           filters=[("year", "=", 2026), ("month", "=", 12)])
```

**Defining a lifecycle rule:**

```python
s3.put_bucket_lifecycle_configuration(
    Bucket="company-lake",
    LifecycleConfiguration={"Rules": [{
        "ID": "old-logs",
        "Filter": {"Prefix": "raw/weblog/"},
        "Status": "Enabled",
        "Transitions": [
            {"Days": 30, "StorageClass": "STANDARD_IA"},   # infrequent access
            {"Days": 180, "StorageClass": "GLACIER"},      # archive
        ],
        "Expiration": {"Days": 2555},                      # delete after 7 years
    }]},
)
```

## Common mistakes

- **"Let's dump everything into the lake and think later."** Data without an owner and a description becomes data nobody trusts within months.
- **Changing raw data.** The raw zone is "the record of truth"; transformations should always be written to a new zone.
- **Using object storage like a file system.** Frequent renames, appending to files and lots of small files are slow and expensive on object storage.
- **Leaving versioning off.** One `rm -r` or bad `overwrite` becomes irreversible.
- **Making a bucket public.** A wrong access setting exposing company data to the internet is one of the most common causes of data leaks.

## Test yourself

<details><summary><b>1. How many files is 20 GB in 64 MB files? In 50 KB files? If opening each file takes 25 ms, what is the total opening time in each case?</b></summary>

20,000 MB / 64 MB ≈ **313** files → 313 × 25 ms ≈ **7.8 seconds**. 20,000,000 KB / 50 KB = **400,000** files → 400,000 × 25 ms = **10,000 seconds** (about 2.8 hours).
</details>

<details><summary><b>2. A "folder" holds 30,000 files and its name is misspelled. How many operations does fixing the name take in object storage?</b></summary>

There are no real folders, so each file is copied under the new name and the old one deleted: 30,000 copies + 30,000 deletes = **60,000 operations**.
</details>

<details><summary><b>3. The app team adds new fields to events every week, and it's not yet clear which fields will be needed. Should the raw zone use schema-on-write or schema-on-read? Why?</b></summary>

**Schema-on-read.** In the raw zone nothing should be lost and new fields should be stored right away. Which fields to use can be decided later. But schema validation and quality tests should run when data moves to the clean zone.
</details>

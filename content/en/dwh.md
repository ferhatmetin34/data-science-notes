## Why does this topic matter?

In a company, data is born in dozens of places: the orders database, the customer relationship system (CRM), website logs, the accounting program, marketing tools, Excel files. When a manager asks "last month, which city's customers from which campaign spent the most?", no single system has the answer.

A **data warehouse** is a central database built for analysis, where data from the company's different sources is cleaned and brought together. Dashboards, reports, analysts' SQL queries and the training data for ML models are mostly fed from here.

On this page we will look at:

- What sets a data warehouse apart from an ordinary database
- The layers of a data warehouse (staging, core, data marts)
- The architecture of cloud data warehouses: separating storage from compute
- Partitioning, clustering and cost: why does one query cost &#36;5 and another &#36;0.01?

Related topics live on other pages: row vs columnar storage on the [OLTP vs OLAP](#oltp-olap) page, star schemas and the details of the Kimball and Inmon approaches on the [Dimensional modeling](#boyutsal-model) page, and distributed query engines on the [Trino and MPP](#trino-mpp) page.

> **In real life:** Think of a company's data sources as ledgers kept in different languages: a sales ledger, a customer ledger, a warehouse ledger. Each does its own job well, but they can't be read together. A data warehouse is all those ledgers translated into one common language and arranged by subject in one big library. New pages are added to the library, but old pages are never thrown away: the past can always be read.

## 1. What makes a data warehouse different?

The people who first defined the data warehouse described it with four properties:

**Subject-oriented:** data is organised by business subject, not by application: customer, product, sales.
- *Example:* the 60 tables of the ordering application become a few tables under the "sales" subject in the warehouse.

**Integrated:** the same thing coming from different sources is represented in one way.
- *Example:* Ayşe Yılmaz is customer `C-17` in the CRM and customer `9912` in the orders database. One system stores gender as `F/M`, another as `0/1`. Amounts are in TL in one place and in kuruş in another. In the warehouse, Ayşe has one customer key, one gender code, one currency.

**Time-variant:** history is kept.
- *Example:* Ayşe lived in Ankara in 2025 and in Istanbul in 2026. The orders database keeps only her current city (Istanbul). The warehouse also keeps the old one, so that "which city did 2025 sales come from?" can be answered correctly. The techniques for this are in the SCD section of the [Dimensional modeling](#boyutsal-model) page.

**Non-volatile:** once loaded, data is usually not changed or deleted; new data is added.
- *Example:* if an order is cancelled, the order row isn't deleted; a new "cancelled" record or status is added.

### Why separate it from the application database?

| | application database (OLTP) | data warehouse (OLAP) |
|---|---|---|
| typical question | "where is order 8812?" | "what was monthly revenue per city over the last 2 years?" |
| rows read | a few | millions or billions |
| writes | constant, small writes | mostly bulk loads |
| history | mostly the current state only | years of history |
| users | the application, customers | analysts, managers, data scientists, BI tools |

Running analysis directly on the application database is slow and also slows down the system serving customers. Nobody wants the payment page to slow down because of a heavy report query.

## 2. The layers of a data warehouse

On its way from the sources to the user, data usually passes through several layers:

<!-- fig:dwhlayers -->

- **Staging:** a raw, untouched copy of the data from the sources. If something goes wrong, everything can be recomputed from here.
- **Core (or integration, warehouse):** the layer where data is cleaned, types are fixed and the same entities from different sources are joined together. History is kept here.
- **Data marts:** easy-to-use tables prepared for a specific team or subject, such as the sales team's mart or the finance team's mart. Usually shaped as star schemas.
- **Use:** BI tools (Power BI, Tableau, Looker), analysts' SQL, ML features.

In the modern world these layers also go by other names: **bronze, silver, gold** (we'll see this on the [Lakehouse](#lakehouse) page), or **staging, intermediate, marts** in dbt projects. The idea is the same: move step by step from raw data to usable data.

### Kimball or Inmon? (a short summary)

There are two classic approaches. The details are on the [Dimensional modeling](#boyutsal-model) page; here is just the difference:

- **Inmon (top-down):** first gather the whole company's data in a normalised (3NF) central warehouse, then derive data marts for each team from it. Consistent, but slow to build.
- **Kimball (bottom-up):** build star schemas directly for each business process and link them with shared dimensions (customer, product, date). Delivers value faster.

Today most companies use a mix: the raw and cleaned layers look like Inmon, and the layer served to users is made of Kimball-style star schemas.

## 3. Cloud data warehouses

A data warehouse used to be an expensive system running on the company's own servers (Teradata, Oracle Exadata). Today the most common ones are cloud services: **Snowflake, Google BigQuery, Amazon Redshift, Azure Synapse, Databricks SQL**.

### Separating storage from compute

The most important idea in cloud data warehouses is separating where data is **stored** from the machines where queries **run**.

- **Storage:** data sits in cheap, practically unlimited object storage (such as S3) as columnar, compressed files.
- **Compute:** when a query arrives, machines (a "virtual warehouse" in Snowflake, "slots" in BigQuery) start up, read the data, process it, and can be shut down when done.

This brings two big benefits.

**1. You pay only for what you use.**
- *By hand:* the nightly ETL job needs 64 machines for 1 hour. During the day, 8 machines for 10 hours are enough for reports. An always-on cluster sized for the night job uses 64 × 24 = **1,536 machine-hours** a day. An elastic system uses 64 × 1 + 8 × 10 = **144 machine-hours**: about **10 times** less.

**2. Workloads don't slow each other down.**
- *Example:* at 9 a.m. 200 analysts open dashboards while the ETL job is reloading a big table. On the same cluster, the dashboards would slow down. In the cloud, one compute group is opened for ETL and a separate one for BI; both read the same data but don't share CPU.

### Pricing models

| model | what you pay for | example |
|---|---|---|
| by data read | the TB a query scans | BigQuery on-demand |
| by compute time | the seconds a compute group stays on | Snowflake, Databricks SQL |
| fixed cluster | a set number of machines per month | Redshift provisioned, BigQuery capacity reservations |
| storage | the TB stored (usually cheap) | all of them |

In systems that charge by data read, **how much data a query reads is money, directly**. In systems that charge by compute time, a query that reads less data also finishes sooner, so it's cheaper too. That's why the next section matters so much.

## 4. Partitioning, clustering and cost

### Partitioning

The table is split into separate pieces by the value of one column (usually a date). If the query filters on that column, the system **doesn't read** the irrelevant partitions at all. This is called **partition pruning**.

- *Example:* the orders table is partitioned by month. A query for "December 2026 orders" reads only 1 of the 24 months.

### Clustering

Inside each partition, data is kept **sorted** by one or more columns. The system knows the smallest and largest value of that column in each block, and skips blocks that can't match the filter.

- *Example:* the table is clustered by country. Turkey's rows gather in a few blocks in each partition. A `WHERE country = 'TR'` query skips the other blocks.

### By hand: same question, different cost

The orders table is 1 TB, 20 columns, 24 months. Example price: &#36;5 per TB read. The question: "Get the date, amount and city of orders in Turkey in December." (3 columns, 1 month, 1 country)

| setup | data read | per query | 100 times a day, per month |
|---|---|---|---|
| `SELECT *`, no partitions | 1,000 GB | &#36;5.00 | **&#36;15,000** |
| 3 columns, no partitions | 1,000 × 3/20 = 150 GB | &#36;0.75 | &#36;2,250 |
| 3 columns, monthly partitions | 150 × 1/24 = 6.25 GB | &#36;0.031 | &#36;94 |
| 3 columns, partitions + clustering by country (Turkey ≈ 12% of blocks) | 6.25 × 0.12 = 0.75 GB | &#36;0.004 | **&#36;11** |

Same question, same answer: the monthly cost drops from &#36;15,000 to &#36;11. The difference comes entirely from how the table is organised and how the query is written. Try it yourself in the simulation below.

<!-- sim:scanlab -->

### Which column to partition on?

- **The column filtered on most often**, usually a date.
- **Avoid lots of tiny partitions.** If partitions are very small (a few MB each), the system has to manage each one separately and slows down. Splitting 10 years of data by day × 81 cities gives 3,650 × 81 = **295,650** partitions. Partitioning by day and clustering by city is much better.
- For **clustering**, choose columns inside the partition that are often filtered or joined on (customer, country, product).

### Other speed and cost tools

- **Materialized view:** the result of a frequently run summary query is computed ahead of time, stored, and updated as the source table changes.
  - *Example:* a "revenue per day and city" summary of a 1-billion-row orders table has 730 days × 81 cities = **59,130** rows. The dashboard reads 59 thousand rows instead of 1 billion.
- **Result cache:** if the same query runs again shortly and the data hasn't changed, the result comes from the cache at no charge.
- **Auto-suspend for compute groups:** if no query arrives for 5 minutes, the machines shut down. A group left running overnight burns money while doing nothing.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| data warehouse | building feature tables for model training; reporting on prediction results |
| time-variant data | building training data from values "known at that date" (no leaking the future); point-in-time joins with SCDs |
| layers | staging → intermediate → marts in dbt projects; keeping features in the gold layer |
| separating storage and compute | scaling a compute group up for a few hours for a big feature computation, then back down |
| partitioning | pulling training data by date range; partitioning daily prediction tables by date |
| cost | training data pulled from a notebook with `SELECT *` producing a surprise bill |
| BigQuery ML, Snowflake Cortex, Databricks | training models with SQL without moving data out of the warehouse |

## Problems: how to detect them and how to fix them

**1. The bill is far higher than expected.**
- *Detect:* sort the query history by data read. Usually a handful of queries make up most of the bill.
- *Fix:* select the columns you need instead of `SELECT *`; add a partition filter; build materialized views for frequent queries; set "partition filter required" on the table.
- *Example:* a dashboard refreshing every 5 minutes scanned the whole 2 TB table: 288 × 2 TB = 576 TB a day. After adding a partition filter, each refresh read 10 GB.

**2. Partition pruning isn't working.**
- *Detect:* the query asks for one month, but the query plan shows every partition being read.
- *Fix:* filter on the partition column itself; don't wrap the column in a function.
- *Example:* `WHERE CAST(order_date AS STRING) LIKE '2026-12%'` scanned the whole table. `WHERE order_date BETWEEN '2026-12-01' AND '2026-12-31'` read only 1 partition.

**3. Many small partitions or files.**
- *Detect:* queries are slow even though they're small; the system spends a lot of time listing and opening files.
- *Fix:* choose a coarser partition (month instead of day, or day + clustering); merge small files regularly (compaction).
- *Example:* a pipeline writing a separate file every hour for each of 81 cities produced over 700 thousand small files in a year.

**4. ETL and reports slow each other down.**
- *Detect:* dashboards are very slow in the morning; a big load runs at the same time.
- *Fix:* use separate compute groups for ETL and BI; run heavy jobs at night.
- *Example:* ETL and 200 BI users shared one warehouse; after opening a separate warehouse for ETL, average dashboard time fell from 40 seconds to 4.

**5. The same metric differs between reports.**
- *Detect:* the sales team's "revenue" doesn't match the finance team's.
- *Fix:* define metrics in one place, in the core or a semantic layer; marts use that definition.
- *Example:* one team subtracted returns and the other didn't. Writing a single `net_revenue` definition removed the difference.

## In Python and SQL

**Creating a partitioned, clustered table in BigQuery:**

```sql
CREATE TABLE sales.orders
PARTITION BY DATE(order_ts)
CLUSTER BY country, city
OPTIONS (require_partition_filter = TRUE)   -- rejects queries without a partition filter
AS SELECT * FROM staging.orders_raw;
```

**Seeing how much data a query will read before running it (dry run):**

```python
from google.cloud import bigquery

client = bigquery.Client()
query = """
SELECT order_ts, amount, city
FROM sales.orders
WHERE DATE(order_ts) BETWEEN '2026-12-01' AND '2026-12-31'
  AND country = 'TR'
"""
config = bigquery.QueryJobConfig(dry_run=True, use_query_cache=False)
job = client.query(query, job_config=config)
gb = job.total_bytes_processed / 1e9
print(f"Data to read: {gb:.2f} GB, estimated cost: ${gb / 1000 * 5:.3f} (at $5 per TB)")
```

**Materialized view:**

```sql
CREATE MATERIALIZED VIEW sales.daily_revenue AS
SELECT DATE(order_ts) AS day, city, SUM(amount) AS revenue, COUNT(*) AS n_orders
FROM sales.orders
GROUP BY day, city;
```

## Common mistakes

- **Thinking `LIMIT 10` lowers the cost.** In systems that charge by data read, `SELECT * ... LIMIT 10` still scans every column. Use the preview feature to glance at data.
- **Using the warehouse like an application database.** Updating rows one by one and making frequent small writes is slow and expensive in cloud warehouses.
- **Partitioning everything.** Small tables (a few GB) gain nothing from partitions.
- **Leaving a compute group running.** Always turn on auto-suspend.
- **Skipping the raw layer.** If you don't keep raw data, you can't recompute history when a transformation bug is found.

## Test yourself

<details><summary><b>1. A query on a 2 TB, 40-column, 10-year table (partitioned by month) uses 4 columns and the last 3 months. Roughly how many GB are read? What does it cost at &#36;5 per TB?</b></summary>

2,000 GB × 4/40 × 3/120 = 2,000 × 0.1 × 0.025 = **5 GB**. Cost: 5/1,000 × &#36;5 = **&#36;0.025**.
</details>

<details><summary><b>2. The nightly ETL needs 32 machines for 2 hours; daytime reports need 4 machines for 12 hours. What is the daily machine-hour difference between an always-on 32-machine cluster and an elastic system?</b></summary>

Always on: 32 × 24 = **768** machine-hours. Elastic: 32 × 2 + 4 × 12 = 64 + 48 = **112** machine-hours. The elastic system uses about **6.9 times** less.
</details>

<details><summary><b>3. Can every system use partition pruning with the filter `WHERE EXTRACT(YEAR FROM order_date) = 2026`? What is a safer way to write it?</b></summary>

Some systems understand such expressions and can still prune, but wrapping the partition column in a function can break pruning. The safer way is to give a range on the column itself: `WHERE order_date >= '2026-01-01' AND order_date < '2027-01-01'`.
</details>

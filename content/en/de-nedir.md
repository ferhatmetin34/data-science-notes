## Why does this topic exist?

Imagine a data scientist is told "build a model that predicts last month's customer churn". They start and notice:

- Orders live in one database, app clicks in another system, payments in an outside company's API.
- None of these systems talk to each other.
- The same customer is "customer_id" in one place and "user_id" in another.
- Part of yesterday's data hasn't arrived yet.

Weeks go by finding, collecting and cleaning this data before any model is written. **Data engineering** is doing this work once, properly and automatically: building and running the systems that take data from its sources and make it reliable, on time and usable.

> **In real life:** Think of a restaurant kitchen. Suppliers bring ingredients (data sources). Ingredients go into the storeroom and fridge (storage). Cooks wash, chop and make sauces (transformation). Waiters carry plates to tables (serving). The chef (data scientist) creates new recipes. But someone has to make sure the kitchen works every morning, ingredients arrive on time and spoiled ones are thrown out. That person is the data engineer.

## The data lifecycle: five steps of data

The path data takes from the moment it is created to the moment it is used is called the **data lifecycle**. Throughout this page we'll use an online coffee shop as the example.

### 1. Generation: where is data born?

Data engineers don't create data; other systems do. The data engineer's job is to know these sources.

| Source | Example at the coffee shop | Watch out for |
|---|---|---|
| Application database | The orders table | Must be read without slowing down the live system |
| Events | "Added to cart", "opened checkout" clicks | They arrive fast and in large numbers |
| External APIs | Payment details from the payment provider | Query limits and format changes |
| Files | The supplier's weekly Excel price list | The format may differ slightly each time |
| IoT and sensors | Temperature data from the roasting machine | Gaps and faulty readings |

### 2. Ingestion: collecting the data

Data is taken from the sources and moved to a shared place. The key question: **how often?**

- **Batch:** moving data in bulk at intervals. Example: collect all of yesterday's orders every night at 02:00.
- **Streaming:** moving data continuously, as soon as it is created. Example: each click reaches the centre within a few seconds.

**By hand: how fresh is the data?** Orders are collected every night at 02:00. If a customer orders at 02:05, that order is collected the next night at 02:00. The manager sees it on the dashboard the next day at the earliest: the data can be **up to 24 hours** old. Collected hourly, at most 1 hour; with streaming, a few seconds. Fresher data usually means a more complex and more expensive system.

### 3. Storage: keeping the data

Collected data is stored somewhere. The choice depends on how it will be used:

| Place | Good for | At the coffee shop |
|---|---|---|
| **Data lake** (object storage) | Storing any raw data cheaply | Raw JSON files of click events |
| **Data warehouse** | Querying cleaned, tabular data fast | "Which product sells best in which city?" |
| **Operational database** | Reading and writing single records fast | The app's own orders table |

**By hand: how much space is needed?** 50,000 people open the app every day. Each person produces 30 events on average and each event is about 500 bytes.

- Daily: 50,000 × 30 × 500 = 750,000,000 bytes ≈ **750 MB**
- Yearly: 750 MB × 365 ≈ **274 GB**

That fits on a laptop's disk. But if the number of users grows 100 times, it becomes about 27 TB a year. Then one machine isn't enough and distributed systems are needed (Big data part).

### 4. Transformation: making data usable

Raw data isn't used directly. It is cleaned, joined and summarized.

**Hand-worked example.** Raw order data:

| order_id | customer | product | amount | time |
|---|---|---|---|---|
| 101 | Ayşe | Filter coffee | 120 | 2026-12-21 09:14 |
| 102 | Mehmet | Espresso beans | 250 | 2026-12-21 11:02 |
| 102 | Mehmet | Espresso beans | 250 | 2026-12-21 11:02 |
| 103 | Zeynep | Filter coffee | −120 | 2026-12-21 15:40 |
| 104 | Ayşe | French press | 480 | 2026-12-22 08:30 |

This table has two problems:

- **Order 102 arrived twice.** The duplicate record is removed.
- **103 has a negative amount.** It is a refund. It is moved to a separate refunds table or flagged.

After cleaning, the daily sales table:

| day | order_count | revenue |
|---|---|---|
| 2026-12-21 | 2 | 120 + 250 = **370** |
| 2026-12-22 | 1 | **480** |

Without cleaning, revenue for 21 December would show 120 + 250 + 250 − 120 = **500**. The manager would make decisions looking at a wrong number.

### 5. Serving: getting data to the people who use it

Transformed data reaches its end users:

- **Analytics:** the management dashboard, reports.
- **Machine learning:** the customer feature table for the churn model.
- **Reverse ETL:** sending model results back to operational systems. Example: the list of customers at high risk of churning is written to the CRM system so a discount email can be sent.

<!-- sim:delife -->

## Undercurrents: topics that apply at every step

Some topics don't belong to one step; they affect the whole lifecycle:

| Topic | What it means | Example |
|---|---|---|
| **Security** | Everyone sees only the data they need (least privilege) | The marketing team sees the customer's name but not the card number |
| **Data management** | What data is where, what does it mean, where does it come from? | The definition of "active customer" is written in one place; every team uses the same definition |
| **DataOps** | Applying software engineering habits of testing, automation and monitoring to data | Every night a "revenue can't be negative" test runs; if it fails, an alarm goes off |
| **Orchestration** | Steps run in the right order at the right time | The daily sales table isn't computed before the orders are loaded |
| **Data architecture** | The plan for how all the pieces fit together | Lake, warehouse, or both? |
| **Software engineering** | Code is readable, tested and versioned | Pipeline code lives in Git and changes go through code review |

## Roles: who does what?

These roles vary from company to company and often overlap. Still, a general picture:

| Role | Main question | Typical task at the coffee shop | Common tools |
|---|---|---|---|
| **Data engineer** | Is data flowing reliably and on time? | Building the pipeline that pulls data from the payment API every night | Python, SQL, Airflow, Spark, Kafka, cloud |
| **Analytics engineer** | Has data become tables the business understands? | Defining and testing the "daily sales" and "active customer" tables | SQL, dbt |
| **Data analyst** | What is the data telling us? | Answering "why did sales drop at the weekend?" | SQL, Excel, BI tools |
| **Data scientist** | What will happen, and what happens if we change something? | Building a churn model, analysing an A/B test | Python, statistics, ML libraries |
| **ML engineer** | Does the model run reliably in production? | Running the churn model automatically every day and writing results to the CRM | Docker, MLflow, Kubernetes, cloud |
| **Data architect** | How should the whole system be designed? | Deciding the company's lake and warehouse structure and standards | Architecture diagrams, cloud services |

> **In real life:** In a small startup one person may take on all of these roles. In a large bank each role has its own team. That's why "data engineer" job ads can be very different. Looking at the tools listed in the ad is the best way to understand the role.

## What does a data engineer's day look like?

At 08:30 an alarm arrives: the nightly orders pipeline failed. The data engineer follows these steps:

1. **What broke?** Checks the logs: the `amount` field from the payment provider's API now comes as text instead of a number (`"120.00"`).
2. **Who is affected?** Checks the lineage: the daily sales table and the management dashboard. The churn model doesn't use this data, so it isn't affected.
3. **Tell people.** Tells the team that uses the dashboard "yesterday's numbers will be late until noon".
4. **Fix it.** Adds a step that converts text to a number, and writes a schema test that will catch similar changes in future.
5. **Rerun.** Reprocesses yesterday's data (backfill) and checks the results.

The rest of the day goes to adding a new data source, speeding up a slow query, or trying to lower the cloud bill.

## In Python: a tiny five-step pipeline

```python
import pandas as pd, duckdb, datetime as dt, os

# 1. Generation + 2. Ingestion: read from the source (in reality an API or a database)
raw = pd.DataFrame({
    "order_id": [101, 102, 102, 103, 104],
    "customer": ["Ayşe", "Mehmet", "Mehmet", "Zeynep", "Ayşe"],
    "amount":   [120, 250, 250, -120, 480],
    "time":     pd.to_datetime(["2026-12-21 09:14", "2026-12-21 11:02", "2026-12-21 11:02",
                                "2026-12-21 15:40", "2026-12-22 08:30"]),
})
raw["_loaded_at"] = dt.datetime.now()          # record when it was loaded

# 3. Storage: keep raw data unchanged (lake), also write it somewhere queryable (warehouse)
os.makedirs("lake", exist_ok=True)
raw.to_parquet("lake/orders_2026-12-22.parquet")
con = duckdb.connect("warehouse.duckdb")
con.execute("CREATE OR REPLACE TABLE raw_orders AS SELECT * FROM raw")

# 4. Transformation: clean and summarize
con.execute("""
CREATE OR REPLACE TABLE daily_sales AS
SELECT CAST(time AS DATE) AS day, COUNT(*) AS order_count, SUM(amount) AS revenue
FROM (SELECT DISTINCT order_id, customer, amount, time FROM raw_orders)   -- drop duplicates
WHERE amount > 0                                                          -- set refunds aside
GROUP BY 1 ORDER BY 1
""")

# A simple quality test (DataOps)
assert con.execute("SELECT MIN(revenue) FROM daily_sales").fetchone()[0] >= 0, "negative revenue!"

# 5. Serving: a dashboard or a model reads this table
print(con.execute("SELECT * FROM daily_sales").df())
#          day  order_count  revenue
# 0 2026-12-21            2      370
# 1 2026-12-22            1      480
```

## Problems and fixes

**1. Data silos.**
- *Detect:* every team keeps its own Excel or database; different teams give different answers to the same question.
- *Fix:* gather data in a shared warehouse or lake; write shared definitions.
- *Example:* marketing says "12,000 active customers last month", finance says "9,500". One counts people who opened the app in the last 30 days, the other people who ordered in the last 30 days.

**2. The pipeline breaks silently when a source changes.**
- *Detect:* schema tests (are column names and types as expected?) and row count checks.
- *Fix:* agree a data contract with the source team; set up a process to hear about changes in advance.
- *Example:* when the `amount` field changed from a number to text, the total revenue calculation failed. A worse scenario: it computed the wrong number without failing.

**3. Data is stale and nobody notices.**
- *Detect:* a "when was it last updated?" (freshness) check for every table.
- *Fix:* an alarm when the expected time passes; add "last updated" information to the dashboard.
- *Example:* the nightly job hasn't run for 3 days, but because the dashboard shows no error, the manager is looking at numbers from 3 days ago.

**4. Duplicate and missing records.**
- *Detect:* count keys that should be unique (order_id); compare row counts between source and target.
- *Fix:* make the pipeline idempotent: loading the same data twice shouldn't change the result.
- *Example:* in the table above, order 102 arrived twice, so revenue looked 250 higher than it was.

**5. Personal data spreads to the wrong places.**
- *Detect:* a catalog that shows which tables hold personal data (name, phone, national ID).
- *Fix:* mask or separate personal data during ingestion; give access by role.
- *Example:* an analyst downloads a customer table to their laptop and attaches it to an email. It contains phone numbers too.

## Common mistakes

- **Thinking data engineering is "just moving data".** Reliability, testing, monitoring and cost are a big part of the job.
- **Wanting to make everything streaming.** For most reports, daily or hourly batch is enough; streaming is more expensive and more complex.
- **Throwing away raw data.** If a bug is found in a transformation, history can't be recomputed without the raw data.
- **Not writing down definitions.** If terms like "active customer" or "revenue" aren't written and shared, every team produces a different number.

## Test yourself

<details><summary><b>1. A pipeline runs every 6 hours (00:00, 06:00, 12:00, 18:00). When does an order placed at 06:01 appear on the dashboard at the latest, and how old can the data be at most?</b></summary>

The order is collected in the 12:00 run. It appears on the dashboard at 12:00 (plus the pipeline's run time). The data can be up to about **6 hours** old.
</details>

<details><summary><b>2. 200,000 users a day, 50 events per user and 400 bytes per event. Roughly how much data per day and per year?</b></summary>

Daily: 200,000 × 50 × 400 = 4,000,000,000 bytes ≈ **4 GB**. Yearly: 4 × 365 ≈ **1.46 TB**.
</details>

<details><summary><b>3. Which lifecycle step does "writing the list of high churn-risk customers to the CRM system" belong to, and what is this called?</b></summary>

It belongs to **serving**. Sending an analytical result back to an operational system is called **reverse ETL**.
</details>

## Why does this topic matter?

On the previous pages we saw **storage** options: data warehouses, data lakes and lakehouses. But a company's data system isn't only about where data is stored. These questions also need answers:

- How **fresh** must the data be? Is yesterday's report enough, or do we need to know within seconds?
- How do batch processing and streaming **live together**?
- **Who is responsible** for the data? One central team, or each business unit for its own data?
- Which tools bring all these pieces together?

On this page we'll look at the common answers to these questions, the **data architecture patterns**: **Lambda, Kappa, data mesh, data fabric** and the **modern data stack**.

These aren't products but **ways of thinking**. Real companies often use a mix of them. The goal is to understand what problem each one answers and what it costs.

> **In real life:** Think of managing a city's traffic. Some decisions only need yesterday's summary: "At which junction should the green light be longer?" Others need an instant decision: "There's an accident on the bridge right now, divert traffic." Lambda and Kappa are about meeting both needs together. Data mesh answers a different question: should one central team manage the traffic of every district, or should each district be responsible for its own?

## 1. The Lambda architecture

The Lambda architecture builds two separate paths to get a **correct** result and a **fast** result at the same time:

- **Batch layer:** reprocesses all the data at regular intervals (usually every night). Slow but correct: late events and corrections are included.
- **Speed layer:** processes new events immediately. Fast but approximate: it can miss late events.
- **Serving layer:** merges the two. "Everything up to yesterday from batch, today from the speed layer."

<!-- fig:lambdakappa -->

**Worked example.** The coffee shop's dashboard shows "total orders this month". Today is the 22nd, 3 p.m.

- Batch view: 1–21 December, computed last night, exact count **10,000**.
- Real-time view: **420** counted by the speed layer since midnight today.
- Dashboard: 10,000 + 420 = **10,420**.

Tonight the batch job will process 22 December too. It will find 8 late orders the speed layer missed, and the exact count for 22 December will be **428**. Tomorrow the dashboard will show 10,428 + (23 December's live count).

**Upside:** both freshness and correctness. Even if the speed layer has a bug, batch fixes it every night.

**Downside:** **the same business logic is written twice.** The definition of "revenue" lives both in the Spark batch code and in the Flink streaming code. If one changes and the other is forgotten, the two paths produce different numbers.
- *Example:* the batch code started subtracting returns from revenue, but the streaming code wasn't updated. Every afternoon the dashboard showed revenue 2% too high, then dropped it suddenly overnight. Nobody could work out why.

## 2. The Kappa architecture

The Kappa architecture gives a simple answer to Lambda's double-code problem: **send everything through a single streaming path.**

- All events are written to a **log** (usually Kafka) that keeps them for a long time and can be re-read from the start.
- A single stream processing codebase reads this log and produces the results.
- If the business logic changes (or a bug is found), the new code **replays the log from the beginning** and recomputes the results. When the new results are ready, they replace the old ones.

**By hand: how long does a replay take?** Kafka keeps 30 days of events. Normally 1,000 events arrive per second. Over 30 days that's 1,000 × 86,400 × 30 = **2.59 billion** events. If the stream processor can handle 20,000 events per second during a replay, the whole history is reprocessed in 2,592,000,000 / 20,000 = 129,600 seconds ≈ **36 hours**.

**Upside:** one codebase, one logic, one result. Less maintenance.

**Downside:**
- Keeping a very long history (say 5 years) in the log and replaying it is expensive and slow.
- Some computations (e.g. complex joins over the whole history, or ML training) don't suit streaming.
- Stream processing needs harder skills than batch: event time, watermarks, state management. We'll see these on the [Stream processing concepts](#streaming-temel) page.

### What is used today?

Pure Lambda and pure Kappa are both becoming rarer. Lakehouses and modern stream engines (Flink, Spark Structured Streaming) can run batch and streaming **with the same code**, so the wall between the two paths is getting thinner. For example, a streaming job keeps writing to a Delta Lake table while the same table is queried in batch. A practical rule:

| need | suitable approach |
|---|---|
| daily or hourly reports are enough | batch only (simplest, cheapest) |
| a few minutes' delay is fine | micro-batch (e.g. a small batch every 5 minutes) |
| decisions within seconds (fraud, recommendations) | streaming; replay or periodic batch to correct history |

## 3. Data mesh

Lambda and Kappa answer a **technical** question. Data mesh answers an **organisational** one: **who is responsible for the data?**

In the classic setup, all of the company's data goes to a single **central data team**. Sales, marketing, logistics, finance... whenever one of them needs a new table or report, it opens a request with the central team. As the company grows, two problems appear:

1. **Bottleneck:** the central team can't keep up, and requests wait for weeks.
2. **Lost context:** the central team doesn't know the quirks of logistics data as well as the logistics team does. The person who knows when the "delivered" status is wrong works in logistics.

**The maths of the bottleneck.** In a queue, the time to finish a job grows **not linearly but explosively** as utilisation nears 100%. In a simple queue model (M/M/1), the average time is $1/(\mu - \lambda)$: $\mu$ is the team's weekly capacity and $\lambda$ the number of requests per week.

- *By hand:* the central team finishes 10 jobs a week. Each of 6 domain teams opens 1.5 requests a week: $\lambda = 9$. The average time is $1/(10-9) =$ **1 week**. With one more team, $\lambda = 10.5 > 10$: the queue grows every week and **never clears**. With only 4 teams ($\lambda = 6$), the time is $1/4 =$ 0.25 weeks, or 1.25 working days.

You can see this in the simulation below by changing the number of teams and the capacity.

<!-- sim:meshlab -->

### The four principles of data mesh

**1. Domain ownership:** data is the responsibility of the business unit that produces it and knows it best. The logistics team prepares, cleans and serves its own delivery data.

**2. Data as a product:** each domain offers its data as a **product** for others to use. A good data product:
- is easy to find (it's registered in the catalog),
- is understandable (it has a description and column definitions),
- is reliable (it has quality tests and a freshness guarantee, i.e. an SLA),
- has an owner (it's clear who to ask when something goes wrong).
- *Example:* the logistics team's `deliveries` data product: updated every day by 06:00, contains no duplicates, the meaning of the 5 values of the `delivery_status` column is documented, and its owner is Zeynep, the logistics data lead.

**3. Self-serve data platform:** having every domain build its own infrastructure from scratch would be wasteful. A central **platform team** provides tools everyone can use: storage, pipeline templates, a catalog, access management, monitoring. Domains build their own data products with these tools.

**4. Federated computational governance:** each domain is free, but some rules are shared by everyone and enforced **automatically**: masking personal data, a shared customer ID, naming standards, access rules.

### Is data mesh for everyone?

No. Data mesh is a problem of **large companies with many business units**. In a company with a 3-person data team, handing data responsibility to every domain just adds complexity. As the simulation shows, for the same total capacity one shared queue is actually more efficient: an idle person can pick up another team's job (pooling). Data mesh's real gain is that capacity grows with the company, and the work is done by the people who know the data's context best. And if the domain teams have no data skills, "everyone owns their data" can end up meaning "nobody does".

> **In real life:** A central data team is like a single municipal kitchen in a city: the meals for every school, hospital and care home are cooked there. It works well while the city is small. As the city grows, the kitchen can't keep up, and the cooks don't know the hospital's dietary needs as well as the hospital does. Data mesh is each institution setting up its own kitchen. But the municipality still provides shared food safety rules (governance) and a shared supply system (the self-serve platform).

## 4. Data fabric

Data fabric also answers "our data is scattered everywhere, how do we manage it?", but from a different angle: it puts **technology, not organisation**, at the centre.

- The **metadata** of every data source (what exists, where, what it means, who uses it) is gathered in one layer.
- This layer makes it possible to query different sources together without moving data (**data virtualization**), to discover and tag data automatically, and to apply access rules everywhere.
- The idea: users shouldn't need to know which system the data is in; the data fabric finds it and brings it.

| | data mesh | data fabric |
|---|---|---|
| core idea | spread responsibility across domains | connect everything through metadata |
| focus | organisation and people | technology and automation |
| where does data live? | in each domain's own products | where it is; combined virtually |
| biggest risk | lack of skills and discipline in domains | complex, expensive tools; vendor lock-in |

The two aren't rivals. A company can spread responsibility to domains (mesh) while using data fabric tools for a shared catalog and access layer.

## 5. The modern data stack

The **modern data stack** is the name for a setup centred on a cloud data warehouse, where each job is done by a separate managed tool:

| step | what it does | example tools |
|---|---|---|
| ingestion | copies data from sources into the warehouse | Fivetran, Airbyte, dlt |
| storage and compute | stores data and runs queries | Snowflake, BigQuery, Databricks |
| transformation | staging → mart models in SQL | dbt |
| orchestration | runs jobs in order and on time | Airflow, Dagster, Prefect |
| BI | dashboards and reports | Looker, Power BI, Tableau, Metabase |
| reverse ETL | sends results from the warehouse back to business tools | Census, Hightouch |
| quality and observability | tests, freshness and anomaly monitoring | dbt tests, Great Expectations, Monte Carlo |

At the heart of this approach is **ELT**: data is first loaded raw into the warehouse, and transformation happens inside the warehouse with SQL (details on the [ETL vs ELT](#etl-elt) page).

**Reverse ETL example:** a data scientist computed a "churn risk" score for every customer in the warehouse. Reverse ETL writes the score into the CRM every night. The sales team sees at-risk customers on the screen they already use, and calls them. The model's output doesn't stay on a dashboard; it enters the business process.

**Upside:** quick to set up, each tool does its job well, a small team can do a lot.

**Downside:** the number of tools and bills grows fast; the connections between tools need upkeep. In some companies, "a SaaS for everything" has turned into a cost problem.

## Which one, when?

| situation | suggestion |
|---|---|
| small team, daily reports are enough | modern data stack + batch |
| data must be current within minutes | micro-batch or streaming, together with a lakehouse |
| decisions within seconds (fraud) | streaming (Kappa-like) + periodic batch to correct history |
| many business units, central team is a bottleneck | data mesh principles + a self-serve platform |
| data scattered across many systems, hard to move | a data fabric approach, a shared catalog |

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| Lambda | computing features both in a nightly batch and in real-time streaming; the same feature computed differently in two codebases (training-serving skew) |
| Kappa | replaying events from Kafka to rebuild a feature table when the feature logic changes |
| data mesh | each domain offering its own features as a data product; the ML team combining those products |
| data as a product | training data with an SLA: "every day by 06:00, 99.5% complete" |
| reverse ETL | writing model scores back to the CRM, marketing tools, support system |
| modern data stack | building feature tables with dbt; scheduling the training pipeline with Airflow |

## Problems: how to detect them and how to fix them

**1. The two Lambda paths produce different results.**
- *Detect:* the value shown during the day and the value batch computes the next morning differ systematically.
- *Fix:* define the business logic in one place (a shared library, or a single engine that runs both batch and streaming); write a test that compares the two paths' results daily.
- *Example:* the streaming code used UTC and the batch code Istanbul time. Orders between 00:00 and 03:00 landed on different days.

**2. A Kappa replay is impossible.**
- *Detect:* a bug was found, but the log keeps only 7 days; there's no way to fix data from 2 months ago.
- *Fix:* also archive the log to object storage (e.g. a continuous copy from Kafka to S3, or tiered storage); replay from the archive when needed.
- *Example:* Kafka retention had been cut to 3 days to save money; when a feature bug was spotted, 3 weeks of history couldn't be rebuilt.

**3. The central team bottleneck.**
- *Detect:* wait times for data requests keep rising; business units have started building their own hidden Excel files and "shadow" databases.
- *Fix:* turn repeated work into self-serve tools; give mature domains ownership of data products; turn the central team into a platform team.
- *Example:* 60% of report requests wanted the same 5 tables with different filters. Once those 5 tables became well-documented data products, the number of requests halved.

**4. Data mesh turning into "nobody owns it".**
- *Detect:* every domain built its own tables but the definitions don't match; the same customer has different IDs in different domains.
- *Fix:* federated governance: a shared customer ID, shared naming, automatic checks; every data product has a named owner.
- *Example:* sales and support defined "active customer" differently (last 30 days vs last 90 days). A shared definition and two separate, clearly named metrics (`active_30d`, `active_90d`) were agreed.

**5. Tool sprawl (modern data stack).**
- *Detect:* there are 15 different SaaS tools, some barely used; the bills approach the data team's salaries.
- *Fix:* review tool usage and cost regularly; merge tools that do similar jobs; consider simpler options (DuckDB, open-source tools) for small data.
- *Example:* the ingestion tool billed by row count; a setting that re-copied tables that never change every day had quadrupled the bill.

## In Python

**Defining the same business logic once for batch and streaming (PySpark):**

```python
from pyspark.sql import functions as F

def net_revenue(df):                                 # one definition, two uses
    return (df.filter(F.col("status") != "cancelled")
              .withColumn("net", F.col("amount") - F.coalesce(F.col("refund"), F.lit(0)))
              .groupBy(F.to_date("ts").alias("day"))
              .agg(F.sum("net").alias("net_revenue")))

# batch: the whole history
net_revenue(spark.read.format("delta").load("s3://lake/silver/orders")) \
    .write.format("delta").mode("overwrite").save("s3://lake/gold/daily_revenue")

# streaming: the same function on continuously arriving data
(net_revenue(spark.readStream.format("delta").load("s3://lake/silver/orders"))
    .writeStream.format("delta").outputMode("complete")
    .option("checkpointLocation", "s3://lake/_chk/daily_revenue_rt")
    .start("s3://lake/gold/daily_revenue_rt"))
```

**Queue maths (the central team bottleneck):**

```python
def avg_time(n_teams, requests_per_week, capacity):
    lam = n_teams * requests_per_week
    if lam >= capacity:
        return float("inf")              # the queue never clears
    return 1 / (capacity - lam)          # weeks (M/M/1)

for n in range(4, 8):
    print(n, "teams:", round(avg_time(n, 1.5, 10), 2), "weeks")
# 4 teams: 0.25, 5 teams: 0.4, 6 teams: 1.0, 7 teams: inf
```

## Common mistakes

- **Building streaming without a need.** Streaming for a daily report multiplies cost and complexity.
- **Leaving Lambda's two codebases to separate teams.** The definitions drift apart quickly.
- **Thinking data mesh is a tool.** Data mesh isn't a product you buy; it's an organisational change.
- **Thinking a data product is "a table".** A table without an owner, a description, quality guarantees and an SLA isn't a data product.
- **Buying a new tool for every need in the modern data stack.**

## Test yourself

<details><summary><b>1. In a Lambda architecture the batch view shows 52,000 orders for 1–14 March and the speed layer shows 3,100 for today (15 March). What does the dashboard show? If tonight's batch finds 3,140 for 15 March, what happens the next day?</b></summary>

Today: 52,000 + 3,100 = **55,100**. The next day the batch view for 1–15 March is 52,000 + 3,140 = **55,140**; the 40 late orders the speed layer missed are corrected, and 16 March's live count is added on top.
</details>

<details><summary><b>2. Kafka holds 14 days of data at a normal rate of 500 events per second. If a replay runs at 10,000 events per second, how long does reprocessing take?</b></summary>

Total events: 500 × 86,400 × 14 = 604,800,000. Time: 604,800,000 / 10,000 = 60,480 seconds ≈ **16.8 hours**.
</details>

<details><summary><b>3. The central data team finishes 12 jobs a week. Each of 8 domain teams opens 1.25 requests a week. What is the average time? What happens if one domain team starts doing its own work?</b></summary>

λ = 8 × 1.25 = 10. Time = 1 / (12 − 10) = **0.5 weeks**. When one team leaves, λ = 8.75 and the time is 1 / (12 − 8.75) ≈ **0.31 weeks**. Utilisation drops from 83% to 73% and the time falls by about 38%: one team leaving noticeably relieves the queue.
</details>

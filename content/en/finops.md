# Cost optimization (FinOps)

In the cloud everything starts with a few clicks, and that is great. But the same ease shows up on the bill: a GPU machine left running over a weekend, a dashboard query that scans the whole table every day, or years of log files nobody reads all arrive as a big surprise at the end of the month.

**FinOps** (Financial Operations) means engineering, finance and business teams managing cloud cost together. The goal is not "the cheapest", it is **getting value for every dollar spent**. Sometimes a more expensive machine is cheaper overall because it finishes the job 4 times faster.

> **In real life:** Think of a home electricity bill. To cut it you don't switch off the fridge. But you turn off lights in empty rooms (idle machines), run the washing machine on the night tariff (spot and night jobs), and move things you don't use to the basement (cold storage). FinOps is building these habits in the company's cloud house.

<!-- fig:finopscycle -->

## 1. Where does the bill come from?

A data platform's bill mostly has three items:

| item | paid by | typical waste |
|---|---|---|
| **storage** | per GB/TB per month | old data nobody reads sits in the most expensive tier |
| **queries / scans** | per TB scanned, or per hour the warehouse is up | every query reads the whole table |
| **compute** | per machine hour (node-hour) | cluster idling at night, machines bigger than needed |

On top of these, **network egress** (moving data out of the cloud or to another region) is often an overlooked but expensive item.

### First step: visibility

You cannot improve what you do not measure. Every resource gets **tags**: `team=fraud`, `project=churn-model`, `env=dev`. Then the bill no longer arrives as one line saying "cloud: &#36;40,000"; it reads "fraud team: &#36;12,000, of which &#36;7,000 is the dev environment". In many companies the first saving comes simply from forgotten dev environments showing up in this table.

Even more useful is **unit economics**: "&#36;0.40 per 1,000 predictions" or "&#36;0.02 per GB processed". If the bill doubled but traffic tripled, the unit cost went down; that is not bad news.

## 2. Storage tiers: cold data on a cold shelf

Cloud storage has several tiers. Fast-access tiers are expensive, slow-access tiers are cheap:

| tier | per TB per month (example) | access | for what |
|---|---|---|---|
| hot (standard) | &#36;23 | instant | data from recent weeks, frequently read tables |
| infrequent access | &#36;12.5 | instant, but a fee per read | data read a few times a month |
| archive | &#36;1 | hours, retrieval fee | legal retention, old logs |

**Worked example:** There is 100 TB of data spanning 3 years (1,095 days), arriving in equal amounts every day. If all of it sits in hot: 100 × &#36;23 = **&#36;2,300/month**.

Let's write a **lifecycle policy**: data older than 30 days moves to infrequent, data older than 180 days moves to archive.

- Last 30 days: 100 × 30 / 1,095 ≈ 2.7 TB → 2.7 × &#36;23 ≈ &#36;63
- Between 30 and 180 days: 100 × 150 / 1,095 ≈ 13.7 TB → 13.7 × &#36;12.5 ≈ &#36;171
- Older than 180 days: ≈ 83.6 TB → 83.6 × &#36;1 ≈ &#36;84

Total ≈ **&#36;318/month**. Same data, same security, about one seventh of the bill. The price: if an old file in archive is urgently needed, you wait hours and pay a retrieval fee. See [Data lake](#data-lake).

## 3. Partition pruning and column selection: scan less

Many warehouses and query engines charge by the amount of data scanned. How much a query reads depends on how the table is laid out.

- **Partitioning:** the table is split into folders by a column such as date (`date=2026-12-01/`, `date=2026-12-02/`…). If the query says `WHERE date >= '2026-12-15'`, the engine reads only the matching folders. This is called **partition pruning**.
- **Columnar format:** formats such as Parquet read only the requested columns. Asking for 3 columns out of 30 cuts the data read to roughly a tenth. See [Data formats](#veri-formatlari) and [OLTP vs OLAP](#oltp-olap).

**Worked example:** A 2 TB event table holds 3 years of data. A dashboard always shows the last 7 days and is refreshed 300 times a month. Price: &#36;5 per TB scanned.

| case | scanned per query | per month |
|---|---|---|
| no partitions, `SELECT *` | 2 TB | 300 × 2 × &#36;5 = **&#36;3,000** |
| partitioned by date | 2 TB × 7 / 1,095 ≈ 12.8 GB | 300 × 0.0128 × &#36;5 ≈ **&#36;19** |
| partition + 3 of 30 columns | ≈ 1.3 GB | ≈ **&#36;1.9** |

The query returns the same result; the only difference is the table layout and how the query is written. That is why `SELECT *` is the most expensive habit in a warehouse.

Other techniques:
- **Clustering / sorting:** sorting inside a partition by a frequently filtered column; the engine skips files using min/max statistics.
- **Materialized view / aggregate table:** computing a daily summary table once instead of summing billions of rows every time.
- **Result cache:** not recomputing a result when the same query comes again.
- **Small files problem:** millions of small files are both slow and expensive; they need to be merged (compaction). See [Trino and MPP](#trino-mpp).

## 4. Compute: autoscaling, rightsizing, spot and reserved

### Autoscaling and switching off

A Spark cluster is busy for 8 hours during the day and almost empty at night. Fixed 10 nodes, &#36;0.5 per node-hour:

- **Fixed:** 10 nodes × 730 hours × &#36;0.5 = **&#36;3,650/month**
- **Autoscaling** (10 nodes for 8 hours by day, 2 nodes for the other 16 hours): (10 × 8 + 2 × 16) × 30 days × &#36;0.5 = 112 × 30 × 0.5 = **&#36;1,680/month**

More than half saved, just by shrinking at night. For dev and test environments an even simpler rule works: switch them off completely outside working hours. See [Kubernetes](#kubernetes) (HPA and cluster autoscaler).

### Rightsizing

The machine type should fit the job. A 32-core machine whose CPU always sits at 10% does the same work on 8 cores, for about a quarter of the price. Looking at the last 2–4 weeks of CPU and memory usage in monitoring is enough.

### Spot instances

The cloud provider sells its idle capacity at a big discount (often 60–90%). The price: the provider can take the machine back with a few minutes' notice.

**Worked example:** In the autoscaling cluster above, move 60% of node-hours to spot. Spot is 70% off, but because of interruptions 10% of the work on the spot part is redone:

$$\text{cost} = 1{,}680 \times \big(0.4 + 0.6 \times 0.3 \times 1.1\big) = 1{,}680 \times 0.598 \approx \$1{,}005$$

What spot suits and what it doesn't:

| suitable | not suitable |
|---|---|
| Spark executors (lost work is recomputed) | the Spark driver (if it goes, the whole job fails) |
| batch training, deep learning training with checkpoints | stateful services such as databases or Kafka brokers |
| CI jobs, hyperparameter trials | a low-latency live prediction API (it should not be all spot) |

### Reserved instances and savings plans

For load that will certainly run 24/7, you commit for 1 or 3 years and usually get 30–60% off in return. The rule is simple: **reserved for the baseline, autoscaling for the swings, spot for interruption-tolerant work.**

<!-- sim:billlab -->

In the simulation, turning on every setting brings the bill from about &#36;8,950 down to &#36;1,325 (about 85%). In reality such a big drop only happens on a platform that was never optimized; but 30–50% savings in the first round are very common.

## 5. Cost on the ML side

| situation | way to save |
|---|---|
| GPU training | spot + checkpoints; shut the machine down automatically when done; try on a small sample first |
| hyperparameter search | random / Bayesian search instead of grid; early stopping |
| notebook machines | automatic shutdown after some idle time (idle shutdown) |
| live prediction | right-sized instances, autoscaling; batch inference is cheaper when possible |
| LLM API usage | short prompts, caching, a smaller model that fits the task |
| feature store / table copies | one source instead of 5 copies of the same data, tracked with lineage |

**Worked example (GPU):** A &#36;3/hour GPU machine was left running on Friday evening after an experiment ended and switched off on Monday morning: about 62 hours × &#36;3 = **&#36;186** spent for nothing. If that happens twice a month for a year, ≈ &#36;4,500. A 30-minute idle shutdown rule brings this close to zero.

## 6. Problems: how to detect and fix them

**1. A sudden jump in the bill.**
- *Detect:* daily cost more than 3 standard deviations above the last 30-day average (see the z-score idea in [Data quality](#data-quality)); budget alerts.
- *Fix:* budget and anomaly alerts; use tags to find which team and resource it is.
- *Example:* a &#36;900 jump overnight; a job retrying in an endless loop scanned the whole table on every attempt. The retry count was capped.

**2. Untagged resources.**
- *Detect:* a big share of the bill shows up as "untagged".
- *Fix:* a policy that makes tags mandatory; make tags the default in [Terraform](#terraform) modules.
- *Example:* 35% of the bill had no owner; once tags were mandatory, 14 forgotten test clusters were found.

**3. Queries scanning whole tables.**
- *Detect:* sort the query history by "TB scanned"; the 10 most expensive queries are often half the bill.
- *Fix:* partitions, clustering, a column list instead of `SELECT *`, aggregate tables; make a partition filter mandatory.
- *Example:* a dashboard scanned &#36;3,000 a month; after date partitioning, &#36;19.

**4. Cross-region and egress cost.**
- *Detect:* the "data transfer" item on the bill keeps growing.
- *Fix:* put compute in the same region as the data; avoid needless copies.
- *Example:* the Spark cluster was in Frankfurt and the data in Ireland; every job moved data between regions. The cluster was moved to the data's region.

**5. The "cheap" choice turns out expensive.**
- *Detect:* look at unit cost (&#36; per job), not the hourly price.
- *Fix:* compare by measuring the total cost.
- *Example:* on a &#36;1/hour machine the job takes 8 hours (&#36;8); on a &#36;3/hour machine it takes 2 hours (&#36;6). The expensive machine is cheaper.

## 7. In Python

A lifecycle policy (AWS S3, boto3) and a cost anomaly check:

```python
import boto3, statistics

s3 = boto3.client("s3")
s3.put_bucket_lifecycle_configuration(
    Bucket="company-datalake",
    LifecycleConfiguration={"Rules": [{
        "ID": "raw-events-tiering",
        "Filter": {"Prefix": "raw/events/"},
        "Status": "Enabled",
        "Transitions": [
            {"Days": 30, "StorageClass": "STANDARD_IA"},
            {"Days": 180, "StorageClass": "DEEP_ARCHIVE"},
        ],
        "Expiration": {"Days": 1095},          # delete after 3 years (retention policy)
    }]},
)

def storage_cost(total_tb, days=1095, ia_after=30, arc_after=180, p=(23, 12.5, 1)):
    hot = total_tb * ia_after / days
    ia = total_tb * (arc_after - ia_after) / days
    arc = total_tb - hot - ia
    return hot * p[0] + ia * p[1] + arc * p[2]

print(round(storage_cost(100)))                # 318

def cost_anomaly(daily_costs, today, z=3):
    m, s = statistics.mean(daily_costs), statistics.stdev(daily_costs)
    return (today - m) / s > z

history = [410, 395, 430, 405, 420, 400, 415]
print(cost_anomaly(history, 1310))             # True: alert
```

Writing partitioned data in PySpark and benefiting from partition pruning:

```python
(events.write.mode("overwrite")
       .partitionBy("event_date")
       .parquet("s3://company-datalake/curated/events/"))

recent = (spark.read.parquet("s3://company-datalake/curated/events/")
               .where("event_date >= date_sub(current_date(), 7)")   # only 7 folders read
               .select("user_id", "event_type", "amount"))           # only 3 columns
```

## 8. Common mistakes

- **Treating savings as a one-off project.** The bill grows again every month; the loop has to keep running.
- **Looking only at the hourly price.** What matters is the cost per job or per prediction.
- **Throwing everything into archive.** If frequently read data goes to archive, retrieval fees can exceed the savings.
- **Putting a critical service entirely on spot.** When spot is taken back, the live service goes down.
- **Choosing the wrong partition column.** Partitioning by a column with millions of values such as `user_id` creates millions of tiny folders; date is the usual choice.
- **Treating cost as only the platform team's job.** The analyst writing the query and the data scientist training the model should also be able to see the cost.

## Test yourself

<details><summary>1. On a 2 TB table holding 3 years of data, how many GB does a query reading the last 1 day scan without partitions and with date partitions?</summary>

Without partitions, the whole table: 2 TB = 2,000 GB. With daily partitions, only the folder for 1 day: 2,000 / 1,095 ≈ 1.8 GB. About 1,000 times less.
</details>

<details><summary>2. A 10-node cluster runs full for 10 hours by day and with 3 nodes for 14 hours at night. Compared with a fixed 10 nodes, how many node-hours a month are saved? (30 days)</summary>

Fixed: 10 × 24 × 30 = 7,200 node-hours. Autoscaling: (10 × 10 + 3 × 14) × 30 = 142 × 30 = 4,260 node-hours. Saving: 2,940 node-hours, about 41%.
</details>

<details><summary>3. You want to put a Spark job's driver and executors on spot machines. Why is it better to keep the driver on-demand?</summary>

If an executor is lost, Spark reruns that executor's tasks on another machine; the job takes a bit longer but carries on. The driver holds the job's plan and state; if the driver's machine is taken back, the whole job starts over. So the driver goes on-demand and the executors on spot.
</details>

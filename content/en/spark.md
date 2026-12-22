## Why does this topic matter?

[MapReduce](#mapreduce) made it possible to process big data by splitting it across many machines, but it had two big problems: every step wrote its result to disk, and writing everything as map and reduce functions was hard. **Apache Spark** solved both:

- **It works in memory.** Intermediate results are kept in memory where possible. Jobs that read the same data many times (machine learning, iterative analyses) are much faster as a result.
- **It's easy to use.** You write it in Python (PySpark), SQL, Scala, Java or R. It has familiar operations like `filter`, `groupBy` and `join`, and offers a pandas-like DataFrame API.
- **One engine, many jobs:** batch processing, SQL, stream processing (Structured Streaming) and machine learning (MLlib).

Today Spark is the most widely used engine for processing big data. It sits at the heart of platforms such as Databricks, AWS EMR, Google Dataproc and Azure Synapse.

> **In real life:** Think of a big restaurant kitchen. The **head chef (driver)** takes the order, breaks the recipe into steps and hands out the work; the chef doesn't cook. The **cooks (executors)** do the work at their stations; each cook has a few hands (**cores**), and each hand does one job at a time. 100 kilos of potatoes (**data**) are split into 50 crates (**partitions**), and each crate becomes one job (**task**). Some jobs are independent from crate to crate: peeling, chopping (**narrow**). But a job like "sort all the potatoes by size" means mixing the contents of the crates together (**shuffle**). That's the slowest and most complicated job in the kitchen.

## 1. Spark's architecture

| part | job |
|---|---|
| **driver** | runs your program, builds the plan, splits the work into tasks and hands them to executors |
| **cluster manager** | provides machines and resources: YARN, Kubernetes, or Spark's own standalone manager |
| **executor** | processes running on worker machines; they run tasks and keep data in memory |
| **core** | the number of tasks an executor can run at the same time |
| **partition** | a piece of the data; each partition is processed by one task |

**By hand:** 4 executors with 4 cores each → **16 tasks** can run at once. Data with 200 partitions is processed in 200 / 16 = 12.5, so **13 waves**. If the partition count were an exact multiple of 16, the last wave wouldn't be half empty.

## 2. DataFrames, transformations and actions

In Spark, data is usually held as a **DataFrame**: a table with columns and types, spread over many machines. (The older RDD API still exists but is rarely used in new code.)

DataFrame operations come in two kinds:

- **Transformation:** produces a recipe for a new DataFrame. `filter`, `select`, `withColumn`, `groupBy`, `join`. **It doesn't run right away.**
- **Action:** asks for a result and starts the work. `count`, `show`, `collect`, `write`, `toPandas`.

This is called **lazy evaluation**. Spark only builds a plan until it sees an action. That has a big advantage: because Spark sees the whole plan together, it can **optimise** it. Spark's **Catalyst** optimiser, for example:

- reads only the columns it needs (**column pruning**),
- pushes filters down into the file read (**predicate pushdown**), so irrelevant parts of Parquet files are never read (see [Data formats](#veri-formatlari)),
- picks the join order and join strategy.

### Narrow and wide transformations

- **Narrow:** each output partition depends on only one input partition. `filter`, `select`, `withColumn`. No data moves between machines.
- **Wide:** an output partition needs data from many input partitions. `groupBy`, `join`, `distinct`, `orderBy`. The data is redistributed over the network: this is called a **shuffle**.

Spark splits the plan into **stages** at the shuffle points. An action launches a **job**; a job is made of stages, and stages of tasks.

<!-- fig:sparkstages -->

You can see the plan with `df.explain()`. Every line that says `Exchange` in the plan is a shuffle.

## 3. Partitions: how big, and how many?

Parallelism is set by the number of partitions. Too few is bad, and so is too many.

**By hand:** 100 GB of data, 16 cores. A core processes 50 MB per second, and starting each task costs 0.3 seconds.

| partitions | partition size | one task | waves | total |
|---|---|---|---|---|
| 8 | 12.8 GB | 256 + 0.3 ≈ 256 s | 1 (8 cores idle) | **≈ 256 s** |
| 200 | 512 MB | 10.24 + 0.3 ≈ 10.5 s | 13 | **≈ 137 s** |
| 2,000 | 51 MB | 1.02 + 0.3 ≈ 1.3 s | 125 | **≈ 165 s** |

- **8 partitions:** half the cores sit idle.
- **2,000 partitions:** the fixed start-up cost of every task adds up.
- The middle is best. A rule of thumb: **100–200 MB** per partition, and **2–4 times** as many partitions as cores.

To change partitions:

- `repartition(n)`: spreads the data evenly over n partitions **with a shuffle**. For raising the count or distributing by a column.
- `coalesce(n)`: merges partitions **without** a shuffle. Only for lowering the count, for example so that writing doesn't create lots of small files.
- `spark.sql.shuffle.partitions`: the number of partitions after a shuffle, **200** by default. That can be too many for small data and too few for very big data.
- **AQE (Adaptive Query Execution):** on by default since Spark 3. After a shuffle it looks at the real data sizes, merges small partitions, splits skewed ones and can change the join strategy.

<!-- sim:sparklab -->

## 4. Shuffle, skew and broadcast joins

The **shuffle** is the most expensive operation in Spark: data is written to disk, sent over the network and read on the other side. The first way to speed up a Spark job is usually to cut down on shuffles.

### Skew and salting

In a `groupBy` or `join`, all rows with the same key go to the same partition. If one key is very common (say `customer_id = 'guest'` is 20% of the rows), the task processing that partition takes much longer than the others.

**By hand:** 100 GB of data, 100 partitions. With an even spread each task handles 1 GB: 1,024 / 50 ≈ **20 seconds**. But if the "guest" key is 20 GB, a single task takes 20,480 / 50 ≈ **410 seconds**. The whole stage waits for that one task.

**Salting:** add a random suffix to the hot key: `guest_0`, `guest_1`, … `guest_9`. Now the 20 GB is split into 10 partitions of 2 GB each, and each takes about **41 seconds**. In a join, the "guest" row in the other table must be copied 10 times so that each piece finds its match. In Spark 3, AQE's **skew join** feature does something similar automatically.

### Broadcast joins

When joining a big table with a small one, instead of shuffling both tables, the whole small table is copied to every executor. The big table doesn't move at all. Spark automatically broadcasts tables smaller than `spark.sql.autoBroadcastJoinThreshold` (**10 MB** by default); for larger tables that still fit in memory, you can give a `broadcast()` hint.

**By hand:** a 200 GB orders table, a 5 MB cities table, 20 executors. Broadcast: 5 MB × 20 = **100 MB** of network traffic. In a shuffle join almost all of the 200 GB crosses the network. For a detailed cost comparison of the two strategies, see [Trino and MPP](#trino-mpp).

## 5. Cache and persist

If you'll use the same DataFrame more than once, you can keep it in memory with `cache()`. Otherwise Spark reruns the whole plan from scratch for every action.

**By hand:** a model is trained for 20 iterations on 100 GB of training data. Without a cache, every iteration reads the data from S3: 20 × 100 GB = **2 TB of reads**. With `cache()`, the first iteration reads it and the next 19 run from memory: **100 GB of reads**.

Careful: a cache uses memory. Only cache DataFrames that are reused and expensive to compute, and release them with `unpersist()` when you're done.

## 6. PySpark and Spark SQL

You can write the same job with the DataFrame API or with SQL; both go through the same optimiser and run equally fast.

```python
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("revenue").getOrCreate()
orders = spark.read.parquet("s3://lake/orders")

# DataFrame API
revenue = (orders
           .filter(F.col("status") == "paid")
           .groupBy("city")
           .agg(F.sum("amount").alias("revenue"), F.countDistinct("customer_id").alias("customers")))

# The same job in Spark SQL
orders.createOrReplaceTempView("orders")
revenue_sql = spark.sql("""
    SELECT city, SUM(amount) AS revenue, COUNT(DISTINCT customer_id) AS customers
    FROM orders WHERE status = 'paid' GROUP BY city
""")

revenue.write.mode("overwrite").parquet("s3://lake/revenue_by_city")
```

**A word on UDFs:** using an ordinary Python function as a `udf` is slow: every row is sent from the JVM to Python and back, and the optimiser can't see inside the function. Try the built-in functions in `pyspark.sql.functions` first. If you really need Python, use **pandas UDFs**, which move data in batches with Arrow; they're usually many times faster than a row-by-row UDF.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| DataFrames and Spark SQL | building feature tables from billions of rows |
| window functions | each customer's spend over the last 30 days, moving averages |
| broadcast join | enriching a big transactions table with small product and city tables |
| cache | trying many models on the same training data, hyperparameter search |
| MLlib | distributed logistic regression, random forests, recommendations with ALS |
| pandas UDF | training a separate small model for each customer group in parallel |
| Structured Streaming | running the same DataFrame code on streaming data (see [Stream processing engines](#stream-engine)) |

## Problems: how to detect them and how to fix them

**1. The driver running out of memory.**
- *Detect:* an `OutOfMemoryError` happens on the driver, at a `collect()` or `toPandas()` line.
- *Fix:* don't pull big data to the driver; filter or aggregate first, and pull only if the result is small; write results to files.
- *Example:* `toPandas()` was called on a 50 GB DataFrame and the 8 GB driver crashed. After a `groupBy` cut it down to 10,000 rows first, `toPandas()` worked fine.

**2. Skew.**
- *Detect:* the task times of a stage in the Spark UI: median 20 seconds, longest 7 minutes; the shuffle data that task read is dozens of times the others'.
- *Fix:* turn on AQE's skew join feature; split the hot key with salting; handle the hot key separately where possible.
- *Example:* the "guest" key above was split into 10 pieces; the stage went from 410 seconds to about 45.

**3. Spill: partitions that don't fit in memory.**
- *Detect:* "Spill (Memory)" and "Spill (Disk)" are high in the Spark UI; tasks are slower than expected.
- *Fix:* raise the number of partitions (`spark.sql.shuffle.partitions`), raise executor memory, fix skew if there is any.
- *Example:* a 500 GB shuffle ran with the default 200 partitions: 2.5 GB per partition. Raising the count to 2,500 brought it down to 200 MB per partition and the spill disappeared.

**4. Lots of small output files.**
- *Detect:* a write job produced tens of thousands of small files; later reads are slow.
- *Fix:* set the file count with `coalesce` or `repartition` before writing; use the table format's compaction feature.
- *Example:* 200 shuffle partitions × 365 date partitions = 73,000 files. After `repartition("date")` by the date column, each date got one file: 365 files in total.

**5. Slow Python UDFs.**
- *Detect:* a `BatchEvalPython` or `PythonUDF` step takes most of the time in the Spark UI.
- *Fix:* use built-in Spark functions; switch to a pandas UDF if needed.
- *Example:* a row-by-row UDF that cleaned phone numbers was replaced with `regexp_replace`; the job went from 40 minutes to 3.

## In Python

**Partitions, broadcast, cache and looking at the plan:**

```python
from pyspark.sql import functions as F
from pyspark.sql.functions import broadcast

spark.conf.set("spark.sql.adaptive.enabled", "true")          # AQE (default in Spark 3)
spark.conf.set("spark.sql.shuffle.partitions", "400")

orders = spark.read.parquet("s3://lake/orders")
cities = spark.read.parquet("s3://lake/cities")                # small table

print(orders.rdd.getNumPartitions())                           # how many partitions were read?

enriched = orders.join(broadcast(cities), "city_id")           # broadcast join
enriched.cache()                                               # will be used several times
enriched.count()                                               # action: fills the cache

enriched.groupBy("region").agg(F.sum("amount")).explain()      # Exchange in the plan = shuffle

# Salting: split the hot key into 10 pieces
N = 10
left = enriched.withColumn("salt", (F.rand() * N).cast("int"))
right = (spark.read.parquet("s3://lake/customers")
         .withColumn("salt", F.explode(F.array([F.lit(i) for i in range(N)]))))
joined = left.join(right, ["customer_id", "salt"])

(enriched.repartition("date")                                  # one file per date
         .write.partitionBy("date").mode("overwrite").parquet("s3://lake/enriched"))
```

## Common mistakes

- **Pulling big data to the driver with `collect()` and `toPandas()`.**
- **Using a DataFrame many times without caching it**, or caching everything and filling up memory.
- **Writing row-by-row Python UDFs.** Look for a built-in function first.
- **Never thinking about the number of partitions.** The default of 200 is the same for 5 GB and for 5 TB.
- **Calling `count()` inside a loop.** Every `count()` is an action and reruns the whole plan.
- **Using Spark on small data.** For a few GB, pandas or Polars on one machine is often faster; distributed work has its own overhead.

## Test yourself

<details><summary><b>1. There are 6 executors with 5 cores each. In how many waves does a 400-partition stage run? If a task takes 8 seconds, how long does the stage take?</b></summary>

6 × 5 = 30 tasks run at once. 400 / 30 = 13.3, so **14 waves**. 14 × 8 = **112 seconds**. The last wave has only 10 tasks, so 20 cores sit idle; 420 partitions (a multiple of 30) would make better use of the same time.
</details>

<details><summary><b>2. How many actions are in this code, and how many times is the data read? `df = spark.read.parquet(p).filter(...)`, then `df.count()`, then `df.write.parquet(q)`.</b></summary>

There are **2 actions**: `count()` and `write`. With no cache, each action reruns the plan from scratch, so the data is read **twice**. If you add `df.cache()`, the first action reads the data into memory and the second runs from memory.
</details>

<details><summary><b>3. You're joining a 300 GB transactions table with a 50 MB products table. Will Spark broadcast automatically? What would you do?</b></summary>

The default threshold is 10 MB, so it **won't broadcast automatically** (although AQE may still switch strategy at run time after seeing the real size). 50 MB fits easily in executor memory, so a `broadcast(products)` hint or a higher threshold makes sense. That way the 300 GB table isn't shuffled.
</details>

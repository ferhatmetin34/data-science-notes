## Why this topic exists

A company's data rarely lives in one place. Years of transaction records sit in a data lake as Parquet files, customer details in an Oracle database, live events in Kafka and logs in Elasticsearch. We want to query all of this with a single SQL statement within seconds or minutes, while scanning terabytes on a single machine would take hours. **Trino** is a distributed SQL query engine that stores no data itself: it reads data where it lives and runs each query by splitting it across many machines. It was built at Facebook in 2012 under the name Presto; in 2020 the project's founders renamed their fork from PrestoSQL to Trino, while the branch maintained by Facebook continues as PrestoDB. Starburst is a commercial distribution of Trino, and Amazon Athena is also based on Presto and Trino.

The idea behind Trino is **MPP (massively parallel processing)**: a query is broken into small pieces, each piece runs at the same time on a different machine, and intermediate results are combined over the network. This page first derives why and by how much parallelism speeds things up, then explains how Trino splits a query (coordinator, worker, stage, split, exchange), the network cost of joins and aggregations, data skew, pruning on the storage side (partition pruning, predicate pushdown) and federated queries over different sources. The last part compares Trino with Spark and data warehouses.

**In short:** Trino stores no data; it is a distributed SQL engine that reads data in place, from a data lake, a relational database or other systems, and splits each query across many machines. Underneath lies MPP, the idea of breaking work into pieces and running them at the same time.

## MPP and the limit of parallelism

**Parallel processing** means splitting a job into independent pieces and running those pieces at the same time on different processors or machines. MPP systems are built on a **shared-nothing** architecture: each machine has its own processor, memory and disk, and machines communicate only over the network. In this design adding machines can increase capacity linearly, because no shared resource (a single disk or a common memory) becomes a bottleneck.

Parallelism has a limit, because part of every job cannot be split: planning the query, combining results in one place and the final sort run serially. **Amdahl's law** measures this limit. Let a job take $T_1$ on one machine, with a share $s$ that is serial and a share $1-s$ that is perfectly parallel. On $N$ machines the serial part takes the same time and the parallel part is divided by $N$:

$$
T_N = s\,T_1 + \frac{(1-s)\,T_1}{N}, \qquad S(N) = \frac{T_1}{T_N} = \frac{1}{s + \dfrac{1-s}{N}}
$$

Terms:
- $T_1$: the job's time on a single machine.
- $T_N$: the job's time on $N$ machines.
- $s$: the share of the job that is serial (cannot be split), between 0 and 1.
- $N$: the number of worker machines.
- $S(N)$: the speedup, how many times faster than a single machine.

As $N$ goes to infinity, $(1-s)/N$ goes to zero and the speedup approaches $1/s$. If only 5% of the job is serial, no number of machines can make it more than 20 times faster. The table below gives these values:

| $N$ | $S(N)$ for $s = 0.05$ | $S(N)$ for $s = 0.01$ |
|---|---|---|
| 1 | 1.00 | 1.00 |
| 8 | 5.93 | 7.48 |
| 64 | 15.42 | 39.26 |
| 1000 | 19.63 | 90.99 |

The table shows that going from 8 to 64 machines with $s = 0.05$ multiplies the cost by 8 but the speed by only 2.6. Real systems have another limit: the data moved between machines. How well a query scales depends heavily on how many bytes cross the network, which is why most cost calculations in the rest of this page are about network traffic.

**In short:** MPP systems split work across machines that each have their own disk and memory; by Amdahl's law the unsplittable share $s$ caps the speedup at $1/s$, and in practice network traffic is the second big limit.

## Trino's architecture: coordinator and workers

A Trino cluster has two kinds of servers. The **coordinator** is the server that receives the SQL query from the client, parses it, checks its meaning and that the tables exist (analyze), builds an execution plan, optimises it and distributes its pieces to the workers. A **worker** is a server that runs the plan pieces it is given, reads data from its source and exchanges intermediate results with other workers. A cluster may have a single coordinator and tens or hundreds of workers.

Trino reaches data through **connectors**. A connector is a plugin that presents a particular data source (Hive or Iceberg tables, Oracle, PostgreSQL, Kafka, Elasticsearch) to Trino as tables: it says which tables and columns the source has, divides the data into readable pieces and reads those pieces. Each connector is configured as a **catalog**, and a table is addressed by a three-part name `catalog.schema.table`. For example `hive.sales.orders` is a table in the data lake, while `oracle.crm.customers` is a table in Oracle. The place where table definitions are kept (which files belong to which table, partitions, column types) is called the **metastore**; Hive Metastore or AWS Glue does this job.

A query's journey on the coordinator has four steps. First the SQL text is turned into a syntax tree, then tables and columns are validated with information from the connectors. Next a logical plan is built and optimised: filters are pushed as close to the data as possible, unneeded columns are dropped, and if table statistics exist the join order and distribution are chosen by cost (cost-based optimizer). Finally the plan is cut into pieces at the points where data has to be exchanged between them, and becomes a distributed plan.

**In short:** the coordinator parses, plans, optimises and distributes the query; workers run its pieces. Connectors present each data source as tables named `catalog.schema.table`.

## How a query is split: stage, task, split and exchange

Each piece of the distributed plan is called a **stage**. A stage is a sequence of operations that can run from start to finish on one machine without sending intermediate results elsewhere. Stages form a tree, and the links between them are called **exchanges**: one stage's output is moved over the network to the next stage. A stage runs on many workers at once, and its instance on each worker is called a **task**. In stages that read data, each task is given **splits**; a split is the smallest independently readable piece of a table, such as part of a Parquet file or a range of a database table. Inside tasks, data flows from operator to operator (scan, filter, join, aggregation) as **pages**, which are columnar blocks in memory.

The hierarchy can be summed up as follows: a query consists of stages, each stage of tasks, each task of operator pipelines, and data is read as splits and flows as pages. An important property of Trino is that it passes intermediate results from one stage to the next in memory and as a stream (pipelined), without writing them to disk; the first rows can reach the next stage before the last rows are read. This is the source of its lower latency compared with systems like MapReduce that write each step's result to disk, and its price is that intermediate results are lost when a task fails.

**Worked example.** Consider this query at an online retailer, computing December revenue by city:

```sql
SELECT s.city, sum(o.amount) AS revenue
FROM hive.sales.orders o
JOIN hive.sales.stores s ON o.store_id = s.id
WHERE o.order_date >= DATE '2026-12-01'
GROUP BY s.city
```

The orders table is large and the stores table is small. Trino builds four stages for this query (the stage numbers match the fragment numbers in the `EXPLAIN` output):

```mermaid
flowchart BT
    S3["Stage 3: scan stores"] -- "broadcast exchange: full copy to every worker" --> S2
    S2["Stage 2: scan orders (filter, splits), join probe, partial aggregation"] -- "hash exchange: by city" --> S1
    S1["Stage 1: final aggregation"] -- "gather exchange" --> S0
    S0["Stage 0: result, through the coordinator to the client"]
```

The table below shows what happens in each stage, in order:

| Step | Stage | What happens? | What crosses the network? |
|---|---|---|---|
| 1 | 3 | The stores table is read and its rows are prepared for building a hash table for the join. | All store rows are copied to every worker (broadcast). |
| 2 | 2 | The splits of the orders table are shared among the workers; the date filter is applied while reading. | Nothing; order rows stay on the worker that read them. |
| 3 | 2 | Each order row is matched with its store in the local hash table (join probe). | Nothing. |
| 4 | 2 | Each worker pre-aggregates its own rows by city (partial aggregation). | One partial sum per city from each worker, distributed by hash of city. |
| 5 | 1 | The partial sums of each city are combined on one worker (final aggregation). | 81 rows for 81 cities are gathered at the coordinator. |

**In short:** a query is split into a tree of stages with exchanges between them; each stage runs as tasks on many workers, reads data as splits and streams its results in memory to the next stage.

## Aggregation: partial and final

In a `GROUP BY` query the rows of each group must end up in the same place. The simplest way is to hash every row by its group key and send it to the matching worker, but this moves every row across the network. **Partial aggregation** means each worker first summarises the rows it read by group, sends only these summaries over the network, and the summaries are combined in a **final aggregation** step. Functions such as sum, count, minimum and maximum can be split into parts: the sum of the sums of two parts is the sum of the whole. Even the average can be split by carrying the sum and the count separately.

How much partial aggregation saves depends on the number of groups. Let $n$ rows be spread evenly over $N$ workers and let there be $G$ distinct groups. The number of rows each worker sends is the number of distinct groups it sees in its own data. When groups are spread evenly, the probability that a given group does not appear at all on a worker that sees $n/N$ rows is $(1 - 1/G)^{n/N} \approx e^{-n/(NG)}$. This gives the expected total number of rows sent:

$$
E[\text{sent}] = N \cdot G \left(1 - e^{-n/(N G)}\right)
$$

Terms:
- $n$: the total number of rows.
- $N$: the number of workers; each worker reads about $n/N$ rows.
- $G$: the number of distinct groups.
- $e^{-n/(NG)}$: the probability that a given group is absent from one worker's data.
- $E[\text{sent}]$: the expected number of intermediate rows sent over the network after partial aggregation; without partial aggregation this is $n$.

When $G$ is small, $e^{-n/(NG)}$ is close to zero and the number of rows sent is $N \cdot G$: each worker sends one row per group. When $G$ is large compared with $n/N$, the approximation $1 - e^{-x} \approx x$ shows that the rows sent approach $n$ and partial aggregation saves almost nothing.

**Worked example.** At a ride-hailing company, 2 million trips are spread over 10 workers. Consider two queries: one groups the trips by city (81 cities), the other by rider (about 1.5 million distinct riders).

| Step | By city (G = 81) | By rider (G = 1.5 million) |
|---|---|---|
| Rows per worker, $n/N$ | 200,000 | 200,000 |
| $x = n/(NG)$ | 2,469 | 0.133 |
| Probability a group appears on a worker, $1 - e^{-x}$ | 1.000 | 0.125 |
| Rows sent, $N G (1 - e^{-x})$ | 810 | 1,872,400 |
| Sent without partial aggregation | 2,000,000 | 2,000,000 |
| Reduction | 99.96% | 6.4% |

In a simulation run with code, grouping by city sent exactly 810 rows and grouping by rider sent 1,872,806 rows; the formula predicted 1,872,400. When grouping by city, network traffic drops almost to zero. When grouping by rider, partial aggregation pays the memory and processor cost of putting every row into a hash table but cuts traffic by only 6.4%. Trino can notice this at run time and switch partial aggregation off by itself (adaptive partial aggregation).

**In short:** partial aggregation first summarises on each worker and sends only the summaries over the network; with few groups it cuts traffic almost to zero, and when the number of groups approaches the rows per worker it saves almost nothing.

## Joins: broadcast and partitioned

To join two tables Trino uses a **hash join**: one table (the build side) is loaded into memory as a hash table, and each row of the other (the probe side) is looked up in it. In a distributed setting, a row can only find its match if both are on the same worker. There are two ways to arrange this. In a **broadcast join** the whole build-side table is copied to every worker, and the large probe-side table does not move. In a **partitioned join** (distributed hash join) the rows of both tables are distributed to workers by the hash of the join key, so rows with the same key meet on the same worker.

Let us derive which creates less network traffic. Let the large table have size $A$ and the small table size $B$, with data spread evenly over $N$ workers. With broadcast each worker sends its $B/N$ share of $B$ to the other $N-1$ workers, for a total of $N \cdot (B/N)(N-1) = B(N-1)$. In a partitioned join each row's target worker is set by its hash, and a row is already on the right worker with probability $1/N$; the remaining $(N-1)/N$ crosses the network:

$$
C_{\text{broadcast}} = B\,(N-1), \qquad C_{\text{partitioned}} = (A+B)\,\frac{N-1}{N}
$$

Setting the two equal and solving for $B$ gives the break-even point:

$$
B\,(N-1) = (A+B)\,\frac{N-1}{N} \;\Longrightarrow\; N B = A + B \;\Longrightarrow\; B^{*} = \frac{A}{N-1}
$$

Terms:
- $A$: the size of the large (probe) table, for example in GB.
- $B$: the size of the small (build) table.
- $N$: the number of workers.
- $C_{\text{broadcast}}$, $C_{\text{partitioned}}$: the total data moved between machines under the two strategies.
- $B^{*}$: the small-table size at which both strategies create the same traffic; if $B < B^{*}$, broadcast creates less traffic.

Besides traffic, memory matters. With broadcast each worker holds the whole build table, $B$, in memory; in a partitioned join each worker holds only a $B/N$ piece. So even when $B$ is below the break-even point, broadcast is not possible if it does not fit in worker memory. Trino's `join_distribution_type` setting defaults to `AUTOMATIC`: when table statistics exist it compares the cost of the two strategies and chooses broadcast only if the build table is below a certain size (`join_max_broadcast_table_size`, 100 MB by default).

**Worked example.** On a 20-worker cluster a 200 GB orders table is joined with tables of different sizes. The break-even point is $B^{*} = 200/19 = 10.53$ GB.

| Small table, $B$ | Broadcast traffic, $19B$ | Partitioned traffic, $(200+B) \cdot 19/20$ | Memory per worker (broadcast / partitioned) | Less traffic |
|---|---|---|---|---|
| 0.05 GB (stores) | 0.95 GB | 190.05 GB | 0.05 / 0.0025 GB | broadcast |
| 1 GB (products) | 19 GB | 190.95 GB | 1 / 0.05 GB | broadcast |
| 10 GB (customers) | 190 GB | 199.50 GB | 10 / 0.5 GB | broadcast, narrowly |
| 10.53 GB | 200 GB | 200 GB | 10.53 / 0.53 GB | equal |
| 20 GB (campaign history) | 380 GB | 209 GB | 20 / 1 GB | partitioned |

For the stores table, broadcast cuts traffic 200-fold. For the customers table the two strategies create almost the same traffic, but broadcast needs 10 GB of memory on every worker, so in practice a partitioned join is chosen.

**In short:** a broadcast join copies the small table to every worker and creates $B(N-1)$ of traffic; a partitioned join hash-distributes both tables and creates $(A+B)(N-1)/N$. If the small table is below $A/(N-1)$, broadcast creates less traffic, but it must also fit in each worker's memory.

### Join order and dynamic filtering

In a query that joins three or more tables, the order of the joins sets the size of the intermediate results. If table statistics exist (row count, number of distinct values per column, null fraction), Trino's cost-based optimizer estimates the intermediate sizes of different orders and picks the cheapest. Without statistics, joins run in the order written in the query and the table on the right becomes the build side; writing the large table on the right can lead to memory errors. Statistics are collected on Hive and Iceberg tables with the `ANALYZE` command.

**Dynamic filtering** is the technique of collecting, at run time, which key values are present on the build side of a join and passing this to the probe side's scan as a filter. For example, if the orders table is partitioned by a date key and only the last 7 days are selected from the date table, Trino passes these 7 date keys to the orders scan and the files of the other days are never read. Pruning happens even though the query has no direct date filter on the orders table.

**In short:** with statistics collected, Trino chooses join order by cost; dynamic filtering passes the build side's keys to the probe scan and eliminates unneeded data without reading it.

## Data skew

Hash distribution works well when load is balanced across keys. **Data skew** is when some key values own a very large share of the rows. Since all rows with the same key go to the same worker, that worker's job takes much longer than the others; the other workers finish and wait for it. Because the query lasts as long as its slowest worker, this one worker is called a **straggler**.

Let us compute the effect of skew on speedup. Let a share $h$ of the rows belong to a single hot key and the rest be spread evenly over many keys. The worker receiving the hot key gets all hot rows plus a $1/N$ share of the others. The busiest worker's share and the resulting maximum speedup are:

$$
p_{\max} \ge h + \frac{1-h}{N}, \qquad S \le \frac{1}{p_{\max}}
$$

Terms:
- $h$: the hot key's share of the rows.
- $N$: the number of workers.
- $p_{\max}$: the share of all rows that falls on the busiest worker.
- $S$: the speedup; if all the work were done on one worker the time would be 1, on $N$ workers it is $p_{\max}$.

This formula has the same form as Amdahl's law: the hot key's share behaves like the unsplittable serial part.

**Salting** is the technique of artificially splitting the hot key into $k$ sub-keys. Each row of the large table with the hot key gets a random salt between 0 and $k-1$, and the matching row in the small table is duplicated $k$ times, once for each salt value. With the pair (key, salt) as the join key, the hot key's rows can spread over $k$ different workers. If the salts land on different workers, the busiest share is expected to drop to $h/k + (1-h)/N$.

**Worked example.** At a payment company, 30% of 1 million payments belong to a large marketplace and the rest to 20,000 small merchants, distributed to 16 workers by merchant key. The results measured with code are:

| Salts, $k$ | Theoretical busiest share, $0.30/k + 0.70/16$ | Measured busiest share | Measured speedup (best is 16) |
|---|---|---|---|
| 1 (no salt) | 0.3438 | 0.3445 | 2.90 |
| 4 | 0.1188 | 0.1192 | 8.39 |
| 8 | 0.0813 | 0.1193 | 8.38 |
| 16 | 0.0625 | 0.0816 | 12.25 |
| 64 | 0.0484 | 0.0718 | 13.93 |

Without salt, 16 workers make the query only 2.9 times faster. Four salts reach the theoretical value, but 8 salts bring no improvement at all. The reason is that the salted keys are also distributed by hash: the probability that 8 sub-keys land on 16 workers without any collision is $\frac{16 \cdot 15 \cdots 9}{16^8} = 0.121$, so most of the time two sub-keys land on the same worker and that worker gets $2/8$ of the hot rows ($0.075 + 0.044 = 0.119$). Raising the number of salts to several times the number of workers gives each worker roughly the same number of sub-keys and reduces the effect of these collisions.

**In short:** a hot key behaves like the serial part in Amdahl's law and caps the speedup at $1/(h + (1-h)/N)$. Salting splits the hot key into sub-keys; since the sub-keys are also hash-distributed, the number of salts should be larger than the number of workers.

## Storage: columnar files, partition pruning and predicate pushdown

Trino's fastest query is the one that uses data it never reads. Tables in a data lake are usually stored in columnar file formats such as **Parquet** or **ORC**. In a columnar format all values of a column sit next to each other on disk; if a query needs 3 of 40 columns, the bytes of the other 37 columns are never read. This is called **projection pushdown** (column pruning). Because values of the same type sit together, compression also works much better than in row-based formats.

A Parquet file is divided into blocks of rows called **row groups**, and each row group stores the minimum and maximum value of each column (min/max statistics). **Predicate pushdown** means passing the `WHERE` condition to the layer that reads the data, so that blocks whose statistics show they cannot satisfy the condition are not read. For example, if the largest `user_id` in a row group is 400,000, the condition `user_id BETWEEN 500000 AND 509999` skips that block.

**Partition pruning** relies on splitting the table into separate folders by the values of a column. In a table partitioned by day each day is its own folder; the condition `event_date >= DATE '2026-12-15'` is applied to the list of partitions in the metastore and the files of other days are eliminated during planning. The amount of data scanned is roughly estimated as the product of these prunings:

$$
V_{\text{scanned}} \approx V \cdot \frac{P_{\text{read}}}{P} \cdot \frac{c_{\text{read}}}{c} \cdot r
$$

Terms:
- $V$: the total size of the table.
- $P$, $P_{\text{read}}$: the total number of partitions and the number read after filtering.
- $c$, $c_{\text{read}}$: the total number of columns and the number the query uses; here columns are assumed to be of roughly equal size.
- $r$: the share of the remaining row groups that cannot be skipped with min/max statistics and are read.

**Worked example.** A website's click log for 3 years is 10 TB, partitioned by day (1095 partitions), with 40 columns. A query using 3 columns of the last 7 days:

| Step | Calculation | Result |
|---|---|---|
| Whole table | | 10,000 GB |
| Partition pruning | $10{,}000 \cdot 7/1095$ | 63.93 GB |
| Projection pushdown | $63.93 \cdot 3/40$ | 4.79 GB |
| Total reduction | $1095/7 \cdot 40/3$ | about 2086-fold |

Min/max statistics only help if the values in the file have some order. With code we wrote a 1-million-row log to a Parquet file with 20 row groups twice: once unsorted by user number and once sorted. A query asking for a 1% range of users had to read all 20 of 20 row groups in the unsorted file and only 1 in the sorted file. In the unsorted file each row group holds 50,000 random users, and the probability that a row group contains no user from this narrow range is $0.99^{50000} \approx e^{-500}$, which is effectively zero; every row group's min and max cover the whole range. This is why writing data sorted or clustered by a frequently filtered column (sort order in Iceberg, Z-order in Delta) greatly increases the effect of pruning.

In the same experiment, reading 2 of 4 columns read not 50% of the bytes but 59.8% in the unsorted file and 51.6% in the sorted file. Columns compress at different rates: the URL column with five distinct values takes very little space with dictionary encoding, and the user column compresses better once sorted. The equal column size assumption in the formula gives only a rough estimate.

**In short:** columnar files skip unneeded columns, partition pruning skips unneeded partitions, and min/max statistics skip row groups that cannot satisfy the condition, all without reading them. For statistics to help, the data must be sorted or clustered by the frequently filtered column.

## Table formats and the small files problem

A table format defines which files in a data lake belong to a table and which partitions the table has. In the older **Hive** format a table is a folder, each partition is a subfolder and the list of partitions is kept in the metastore; the list of files is found by listing folders at each query. Newer formats such as **Apache Iceberg**, **Delta Lake** and **Apache Hudi** keep the table's file list, each file's column statistics and the table's past versions (snapshots) in separate metadata files. This removes folder listing, allows row-level deletes and updates, lets you query a table as of a past moment (time travel) and, in Iceberg, lets partitioning be defined as a transform of a column, such as the day of a timestamp (hidden partitioning). With hidden partitioning, pruning happens even if the user writes `ts >= TIMESTAMP '2026-12-15 00:00'`; in the Hive format you must filter on a separate `event_date` partition column.

The **small files problem** is a table consisting of a large number of small files. Each file means at least one split, and each split carries a fixed cost of opening the file, reading its metadata and assigning it to a task. If a table of size $V$ consists of files of average size $f$, there are $V/f$ files, and the total of this fixed cost grows in inverse proportion to file size. Jobs that continuously write small pieces in a stream create this problem. The fix is to merge files periodically (compaction); in Trino's Iceberg connector this is done with `ALTER TABLE ... EXECUTE optimize`. The target file size is usually chosen between 128 MB and 1 GB.

**In short:** table formats such as Iceberg and Delta keep the file list and statistics in metadata, which removes folder listing and enables row-level updates and time travel. Many small files make every split pay a fixed cost and are fixed with compaction.

## Federated queries

A **federated query** joins tables whose data lives in different systems in a single SQL query. In Trino each system is a separate catalog, so this is written like an ordinary join:

```sql
SELECT c.segment, count(*) AS txns, sum(t.amount) AS volume
FROM hive.payments.transactions t
JOIN oracle.crm.customers c ON t.customer_id = c.customer_id
WHERE c.segment = 'VIP' AND t.txn_date >= DATE '2026-12-01'
GROUP BY c.segment
```

In this query Trino pulls data from both sources and performs the join on its own workers. Speed depends on how much data is moved from the source. Relational database connectors (Oracle, PostgreSQL, MySQL, SQL Server) work over JDBC, and Trino passes conditions to the source wherever it can: the filter `segment = 'VIP'` is sent to Oracle as SQL and only matching rows come back. Some connectors can also push down aggregations, `LIMIT` and even a join of two tables in the same source. The `EXPLAIN` output shows what was pushed to the source; every condition that is not pushed down means the rows are first moved to Trino and eliminated there.

**Worked example.** The customers table in Oracle has 50 million rows, and the VIP segment is 1% of them.

| Case | Rows moved from Oracle to Trino | Note |
|---|---|---|
| Filter pushed to the source | 500,000 | Oracle applies the filter with its own indexes. |
| Filter not pushed | 50,000,000 | The whole table is pulled row by row over JDBC and eliminated in Trino. |

In JDBC connectors a table is usually read as a single split, so all the data flows through one connection and does not benefit from Trino's parallelism. This makes federated queries very handy for exploration, joining sources and one-off reports; for large jobs that run regularly, copying the source table into the data lake beforehand is faster and puts less load on the source.

**In short:** a federated query joins tables in different systems in one SQL statement; its speed depends on pushing filters and aggregations to the source, and for large, regular jobs copying the data into the lake beforehand is often better.

## Memory, approximate counts and fault tolerance

Because Trino keeps intermediate results in memory, a query's memory use is limited: `query.max-memory-per-node` sets how much memory a query may use on one worker, and `query.max-memory` across the whole cluster. When the limit is exceeded the query stops with "Query exceeded per-node memory limit". The operations that use the most memory are hash tables on the build side of joins, aggregations with many groups, `count(DISTINCT ...)` and large sorts. Spilling to disk can be enabled for some operations, but it slows the query down.

An exact distinct count requires keeping every distinct value in memory. **HyperLogLog** is an algorithm that estimates the number of distinct values with a small, fixed amount of memory, and Trino's `approx_distinct` function uses it. The idea is this: each value is turned into an evenly distributed hash; the first bits of the hash assign the value to one of $m$ buckets, and the remaining bits are inspected for the number of leading zeros. Seeing $k$ leading zeros is an event that happens about once in $2^{k+1}$ distinct values, so the longest run of zeros seen in each bucket estimates the logarithm of the number of distinct values in that bucket. The buckets are combined with a harmonic mean to estimate the total, and the estimate's relative standard error is:

$$
\sigma_{\text{rel}} \approx \frac{1.04}{\sqrt{m}}
$$

Terms:
- $m$: the number of buckets (registers); memory use is proportional to $m$ and does not depend on the number of distinct values.
- $\sigma_{\text{rel}}$: the standard deviation of the estimate divided by the true value.

In Trino the default standard error of `approx_distinct` is 0.023; since $m = (1.04/0.023)^2 \approx 2045$, it uses $2^{11} = 2048$ buckets. With code we estimated the number of distinct listeners of a music app with a 2048-bucket HyperLogLog: 1,000 true values gave 974 (−2.6%), 50,000 gave 49,126 (−1.75%) and 400,000 gave 404,119 (+1.03%). The errors are within one or two standard errors, and the memory used is a few kilobytes regardless of how many values are counted.

**Fault tolerance** is the ability of a query to continue without restarting when a machine or task fails. Because intermediate results flow in memory, in classic Trino a task failure meant the whole query ended with an error. Let us compute how often this happens: let the query have $T$ tasks, each failing independently with probability $p$. For the query to succeed every task must succeed:

$$
P(\text{query fails}) = 1 - (1-p)^{T}, \qquad P_r(\text{query fails}) = 1 - \left(1 - p^{\,r+1}\right)^{T}
$$

Terms:
- $T$: the number of tasks in the query.
- $p$: the probability that a task fails.
- $r$: the number of times a failed task is retried; the second formula is the case where every task can be retried $r$ times.

With $p = 10^{-4}$ a short query (50 tasks) fails with probability 0.5%. A 2,000-task ETL job fails with probability 18.1%, and a 20,000-task job with 86.5%. If each task can be retried once, this probability drops to $2 \cdot 10^{-5}$ for the 2,000-task job. Trino's fault-tolerant execution does exactly this: with `retry-policy=TASK`, intermediate results are written through an exchange manager to S3, HDFS or local disk, and a failed task is rerun on another worker. The price is the extra latency of writing intermediate results to disk; for short interactive queries, retrying the whole query with `retry-policy=QUERY` is enough.

**In short:** Trino keeps intermediate results in memory, so there are per-query memory limits. `approx_distinct` counts with HyperLogLog using 2048 buckets and a 2.3% standard error. In long jobs the probability of failure grows quickly with the number of tasks, and fault-tolerant execution solves this by retrying tasks.

## Comparing Trino, Spark and a data warehouse

Trino, Apache Spark and cloud data warehouses (Snowflake, BigQuery, Redshift) all run SQL on big data, but they are designed for different needs. The table below sums up the differences:

| Property | Trino | Spark | Data warehouse (Snowflake, BigQuery) |
|---|---|---|---|
| Who stores the data? | Nobody; it reads the data lake and other sources in place. | Nobody; it reads and writes files and tables. | The warehouse stores and manages it (Iceberg support is growing). |
| Intermediate results | In memory, streamed; written to disk in fault-tolerant mode. | Written to disk between stages (shuffle files). | Engine-specific; invisible to the user. |
| Latency | Seconds to minutes; good for interactive analysis. | Higher start-up cost; good for hourly batch jobs. | Seconds; good for many concurrent users. |
| Resilience on long jobs | Good when fault-tolerant execution is on. | Good by nature; failed stages are recomputed. | Good; managed by the provider. |
| Joining different sources | Its strongest side; dozens of connectors. | Possible but needs code and configuration. | Limited; data is usually loaded first. |
| Work beyond SQL | None; SQL only. | Python, Scala, machine learning libraries, stream processing. | Limited (UDFs, some ML functions). |

In short, Trino suits interactive SQL analysis over a data lake and different sources, Spark suits large transformations and machine learning jobs that go beyond SQL, and a data warehouse suits cases where data sits in one managed place and many users run reports at the same time. Many companies use them together: Spark writes data into the lake and Trino queries the same tables.

**In short:** Trino offers fast, federated SQL without storing data and by streaming in memory; Spark is resilient on long, complex jobs thanks to stages written to disk; a data warehouse manages the data itself and is strong at concurrent reporting.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| The limit of parallelism | Amdahl (1967) says that with a fixed job size the speedup is capped at $1/s$; Gustafson (1988) argues that when the job grows with the number of machines, the parallel share grows and the speedup stays nearly linear. | Think Amdahl if you want the same query faster, Gustafson if you want to process more data in the same time. |
| Fault tolerance | The Presto paper (Sethi et al., 2019) and Kleppmann (2017) describe MPP engines as choosing low latency over fault tolerance; since 2022 Trino offers optional fault-tolerant execution. | Use the default mode for short queries and `retry-policy=TASK` for long ETL jobs. |
| Broadcast cost | Some sources give the traffic as $B \cdot N$, others as $B \cdot (N-1)$; the difference is whether the small table's share on its own worker is counted. | The difference matters with few workers; on large clusters the two formulas give the same result. |
| Partial aggregation | Older texts treat partial aggregation as always beneficial; current Trino documentation describes an adaptive mechanism that switches it off when there are many groups. | Measure the gain on many-group aggregations with `EXPLAIN ANALYZE`. |
| Is Trino a database? | Trino's documentation stresses that it is not a database, only a query engine; some vendors market Trino-based products as "lakehouse platforms". | Design the data and table format as a separate layer and see Trino as the engine on top of it. |
| The names Presto and Trino | Articles from before 2020 describe them as one product; now PrestoDB and Trino are separate projects whose configuration names and features have diverged. | When reading an article, check which project and version it describes. |

**In short:** sources disagree on how to view the limit of parallelism, on the fault tolerance of MPP engines, on how broadcast cost is counted, on whether partial aggregation always pays off and on whether Trino counts as a database.

Sources: Sethi et al., "Presto: SQL on Everything" (ICDE 2019); Fuller, Moser and Traverso, *Trino: The Definitive Guide*, 2nd edition (O'Reilly, 2022); Trino documentation (Concepts, Cost-based optimizer, Dynamic filtering, Fault-tolerant execution); DeWitt and Gray, "Parallel Database Systems" (Communications of the ACM, 1992); Amdahl (1967) and Gustafson (1988); Kleppmann, *Designing Data-Intensive Applications* (2017), chapter 10; Flajolet et al., "HyperLogLog" (2007); Apache Parquet and Apache Iceberg documentation.

## Simulation: broadcast and partitioned joins, memory and skew

In the simulation you can change the join of a large and a small table: choose the number of workers, the sizes of the two tables, worker memory, the share of a hot key in the large table, the number of salts for salting and the join strategy. The top chart shows how much data each worker processes, and the bottom chart shows the network traffic of the two strategies.

<!-- sim -->

A few things worth trying:

- With the default settings (20 workers, tables of 200 GB and 1 GB) the cost-based choice is broadcast: traffic is 19 GB, a tenth of the partitioned join's 190.95 GB. The speedup is 18.27× rather than 20×, because every worker processes the whole 1 GB small table.
- Raising the small table to 10 GB, broadcast still creates slightly less traffic (190 GB against 199.50 GB), but the speedup drops to 10.50×. At 20 GB the break-even point of 10.53 GB is exceeded and the choice switches to a partitioned join.
- Fixing the strategy to broadcast and making the small table 50 GB, each worker needs a 50 GB hash table; 16 GB of memory is not enough and the query stops with a memory error. The same table takes 2.50 GB per worker in a partitioned join.
- Choosing partitioned with 16 workers and a 30% hot key, the busiest worker does 34.2% of the work and the speedup drops to 2.92×. Switching to broadcast removes the effect of skew, because the large table is not redistributed.
- With 4 salts the busiest share drops to 11.8%. Eight salts gain nothing, because two sub-keys land on the same worker; with 64 salts the share drops to 8.6%. The measurement in the Python section shows the same picture for 4 and 8 salts.

**In short:** if the small table is below the break-even point and fits in worker memory, broadcast creates less traffic and is not affected by skew; otherwise a partitioned join is needed, and hot keys are spread with salting, choosing more salts than workers.

## With Python

The code below needs no running Trino cluster. It reproduces the costs and mechanisms inside Trino with pandas, NumPy and PyArrow: Amdahl speedup, how partial aggregation cuts network traffic, the traffic of the two join strategies and their break-even point, the load of a hot key and the effect of salting, skipping row groups in a Parquet file with min/max statistics, the partition pruning calculation, the effect of pushdown in a federated query, approximate counting with HyperLogLog and how retrying tasks changes the probability of failure.

```python
import hashlib, math, os, tempfile
import numpy as np, pandas as pd
import pyarrow as pa, pyarrow.parquet as pq

pd.set_option("display.width", 120)
rng = np.random.default_rng(7)

# 1) Amdahl's law: a share s of the work is serial (cannot be parallelised), the rest is split over N workers
def amdahl(s, n):
    return 1 / (s + (1 - s) / n)
print(pd.DataFrame({"N": [1, 8, 64, 1000]}).assign(
    speedup_s_005=lambda d: d.N.map(lambda n: round(amdahl(0.05, n), 2)),
    speedup_s_001=lambda d: d.N.map(lambda n: round(amdahl(0.01, n), 2))).to_string(index=False))

# 2) Partial aggregation: each worker first summarises its own data, then sends only the summaries
n_rows, N = 2_000_000, 10
city = rng.zipf(1.3, n_rows) % 81                    # 81 cities, a few large ones dominate
rider = rng.integers(0, 1_500_000, n_rows)           # 1.5 million distinct riders
worker = rng.integers(0, N, n_rows)                  # each row sits in a random split
def shuffled(key):
    return len(pd.DataFrame({"w": worker, "k": key}).drop_duplicates())
expected = N * 1_500_000 * (1 - math.exp(-n_rows / (N * 1_500_000)))   # expected distinct riders per worker × N
print("expected rows sent for rider:", round(expected))
print(pd.DataFrame({
    "grouping": ["city (81 groups)", "rider (~1.5 million groups)"],
    "sent_without_partial": [n_rows, n_rows],
    "sent_with_partial": [shuffled(city), shuffled(rider)]}).assign(
    reduction=lambda d: (1 - d.sent_with_partial / d.sent_without_partial).round(4)).to_string(index=False))

# 3) Join distribution: network traffic (GB) of broadcast vs partitioned, counting only cross-node bytes
def net_broadcast(A, B, N):   return B * (N - 1)
def net_partitioned(A, B, N): return (A + B) * (N - 1) / N
A, N = 200, 20
table = pd.DataFrame({"B_GB": [0.05, 1, 10, A / (N - 1), 20]})
table["broadcast_net"] = table.B_GB.map(lambda b: round(net_broadcast(A, b, N), 2))
table["partitioned_net"] = table.B_GB.map(lambda b: round(net_partitioned(A, b, N), 2))
table["worker_mem_broadcast"] = table.B_GB.round(3)
table["worker_mem_partitioned"] = (table.B_GB / N).round(4)
print(table.round(3).to_string(index=False))
print("break-even point B* = A/(N-1) =", round(A / (N - 1), 3), "GB")

# 4) Skew: hash distribution when 30% of payments belong to a single merchant
n_pay, N = 1_000_000, 16
merchant = np.where(rng.random(n_pay) < 0.30, 0, rng.integers(1, 20_001, n_pay))
def mix(x):                                           # stable integer hash
    x = (x * 0x9E3779B1) & 0xFFFFFFFF
    return x ^ (x >> 16)
def load(key):
    share = np.bincount(mix(key) % N, minlength=N) / len(key)
    return share.max(), 1 / share.max()
result = []
for k in [1, 4, 8, 16, 64]:                           # salting: the hot key is split into k sub-keys
    salt = rng.integers(0, k, n_pay)
    key = np.where(merchant == 0, merchant * 1000 + salt + 1_000_000, merchant)
    top, speed = load(key)
    result.append({"salts_k": k, "busiest_worker_share": round(top, 4), "speedup": round(speed, 2),
                   "theoretical_share": round(0.30 / k + 0.70 / N, 4)})
print(pd.DataFrame(result).to_string(index=False))
print("probability that k=8 salts land on 16 workers without collision:", round(math.prod((N - i) / N for i in range(8)), 4))

# 5) Skipping row groups with Parquet statistics: the same table written unsorted and sorted
n = 1_000_000
log = pd.DataFrame({"user_id": rng.integers(0, 1_000_000, n), "duration_ms": rng.integers(5, 3000, n),
                    "url": rng.choice(["/", "/cart", "/pay", "/item", "/search"], n),
                    "bytes": rng.integers(200, 90_000, n)})
folder = tempfile.mkdtemp()
def groups_read(df, name):
    path = os.path.join(folder, name)
    pq.write_table(pa.Table.from_pandas(df, preserve_index=False), path, row_group_size=50_000)
    md = pq.ParquetFile(path).metadata
    count = 0
    for g in range(md.num_row_groups):
        st = md.row_group(g).column(0).statistics
        if st.max >= 500_000 and st.min <= 509_999:     # WHERE user_id BETWEEN 500000 AND 509999
            count += 1
    total = sum(md.row_group(g).column(c).total_compressed_size for g in range(md.num_row_groups) for c in range(4))
    cols = sum(md.row_group(g).column(c).total_compressed_size for g in range(md.num_row_groups) for c in [0, 1])
    return md.num_row_groups, count, round(cols / total, 3)
r1, r2 = groups_read(log, "unsorted.parquet"), groups_read(log.sort_values("user_id"), "sorted.parquet")
print(pd.DataFrame([("unsorted", *r1), ("sorted by user", *r2)],
      columns=["layout", "row_groups", "row_groups_read", "byte_share_of_two_columns"]).to_string(index=False))

# 6) Partition pruning and column selection: 10 TB, 3 years of daily partitions, 3 of 40 columns, last 7 days
print("GB scanned:", round(10_000 * (7 / 1095) * (3 / 40), 2), "| reduction factor:", round(1095 / 7 * 40 / 3))
# Federated query: a 1% segment of a 50-million-row customer table in Oracle
print("rows moved with pushdown:", int(50_000_000 * 0.01), "| without pushdown:", 50_000_000)

# 7) approx_distinct: HyperLogLog with m = 2048 buckets (Trino default, standard error 1.04/sqrt(m))
def hll(values, p=11):
    m = 1 << p; M = np.zeros(m, dtype=np.int64)
    for v in values:
        h = int.from_bytes(hashlib.blake2b(str(v).encode(), digest_size=8).digest(), "big")
        j, w = h >> (64 - p), h & ((1 << (64 - p)) - 1)
        M[j] = max(M[j], (64 - p) - w.bit_length() + 1)
    alpha = 0.7213 / (1 + 1.079 / m)
    E = alpha * m * m / np.sum(2.0 ** -M)
    zeros = np.sum(M == 0)
    return m * math.log(m / zeros) if E <= 2.5 * m and zeros else E
print("theoretical standard error:", round(1.04 / math.sqrt(2048), 4))
print(pd.DataFrame([{"true": c, "estimate": round(hll(range(c * 7, c * 8)))} for c in [1_000, 50_000, 400_000]]).assign(
    relative_error=lambda d: ((d.estimate - d.true) / d.true).round(4)).to_string(index=False))

# 8) Fault tolerance: in a query with T tasks, each task fails independently with probability p
p = 1e-4
print(pd.DataFrame([{"tasks": T, "no_retry": round(1 - (1 - p) ** T, 4),
                     "one_retry_per_task": f"{1 - (1 - p ** 2) ** T:.1e}"} for T in [50, 2_000, 20_000]]).to_string(index=False))
```

Output:

```
   N  speedup_s_005  speedup_s_001
   1           1.00           1.00
   8           5.93           7.48
  64          15.42          39.26
1000          19.63          90.99
expected rows sent for rider: 1872400
                   grouping  sent_without_partial  sent_with_partial  reduction
           city (81 groups)               2000000                810     0.9996
rider (~1.5 million groups)               2000000            1872806     0.0636
  B_GB  broadcast_net  partitioned_net  worker_mem_broadcast  worker_mem_partitioned
 0.050           0.95           190.05                 0.050                   0.002
 1.000          19.00           190.95                 1.000                   0.050
10.000         190.00           199.50                10.000                   0.500
10.526         200.00           200.00                10.526                   0.526
20.000         380.00           209.00                20.000                   1.000
break-even point B* = A/(N-1) = 10.526 GB
 salts_k  busiest_worker_share  speedup  theoretical_share
       1                0.3445     2.90             0.3438
       4                0.1192     8.39             0.1187
       8                0.1193     8.38             0.0812
      16                0.0816    12.25             0.0625
      64                0.0718    13.93             0.0484
probability that k=8 salts land on 16 workers without collision: 0.1208
        layout  row_groups  row_groups_read  byte_share_of_two_columns
      unsorted          20               20                      0.598
sorted by user          20                1                      0.516
GB scanned: 4.79 | reduction factor: 2086
rows moved with pushdown: 500000 | without pushdown: 50000000
theoretical standard error: 0.023
  true  estimate  relative_error
  1000       974         -0.0260
 50000     49126         -0.0175
400000    404119          0.0103
 tasks  no_retry one_retry_per_task
    50    0.0050            5.0e-07
  2000    0.1813            2.0e-05
 20000    0.8647            2.0e-04
```

The output confirms the hand calculations on the page. In partial aggregation, grouping by city reduces 2 million rows to 810; grouping by rider sends 1,872,806 rows, matching the formula's 1,872,400, and the reduction is only 6.4%. In the join table both strategies create exactly 200 GB of traffic at the break-even point of 10.526 GB. The salting rows are the most instructive: 4 salts reach the theoretical value, while 8 salts are no better than 4, because the probability that 8 sub-keys land on 16 workers without collision is only 0.1208. In the Parquet experiment, writing the same data sorted reduces the number of row groups that must be read from 20 to 1. The HyperLogLog estimates are within one or two times the theoretical 2.3% standard error.

**In short:** the code measures the network, memory and read costs that set Trino's speed without a running cluster, and shows in particular how hash collisions eat into the theoretical gain of salting.

## Common problems and how to fix them

- **The query stops with "Query exceeded per-node memory limit".** Usually a large table is on the build side of a join, or there is an aggregation with many groups. Run `ANALYZE` on the tables so the optimizer picks the right side, write the small table on the right of the join when there are no statistics, set `join_distribution_type` to `PARTITIONED`, remove unneeded columns from the query and enable spill to disk if needed.
- **One task takes much longer than the others.** The data is skewed. Look at rows per task in the `EXPLAIN ANALYZE` output. Split the hot key with salting, or process it in a separate query and combine the results with `UNION ALL`; if the small table can be broadcast, a broadcast join is not affected by skew.
- **The whole table is scanned despite a date filter.** The filter is written on an expression derived from the partition column (for example `date(ts)` or a `CAST`) rather than on the partition column itself, or the query filters a different time column. Write the filter directly on the partition column; Iceberg's hidden partitioning largely removes this problem. Check the scanned partitions in the `EXPLAIN` output.
- **A federated query with Oracle or PostgreSQL is very slow.** Filters are not pushed to the source, or the table is read over a single JDBC connection. Check pushdown with `EXPLAIN`, avoid functions in filters that the source cannot understand, and copy large tables and regular jobs into the data lake beforehand.
- **Even querying a small table is slow.** The table consists of thousands of small files and a separate split is opened for each. Merge the files with `ALTER TABLE ... EXECUTE optimize` in Iceberg and raise the target file size in the writing jobs.
- **`count(DISTINCT ...)` is slow and uses a lot of memory.** An exact count keeps every distinct value in memory. If an approximate result is enough, use `approx_distinct`; its default standard error is 2.3% and its memory use is fixed.
- **A long ETL query fails after hours because a worker crashed.** As the number of tasks grows, the probability that at least one fails rises quickly. Enable fault-tolerant execution with `retry-policy=TASK` and an exchange manager, or break the job into `CREATE TABLE AS` steps.
- **Returning a large result with `ORDER BY` is very slow.** The final sort happens in one place and all rows flow there. If only the first rows are needed, add `LIMIT`; Trino turns this into a TopN operation that keeps the first $n$ rows on each worker. If the result is written to another table, drop the sort altogether.
- **The row count explodes unexpectedly.** The join condition is missing or wrong and has turned into a cross join or a many-to-many match. Check whether the join keys are unique in both tables and look for a `CrossJoin` in the `EXPLAIN` output.

**In short:** collecting statistics, the right join distribution, salting, filtering directly on the partition column, checking pushdown, compaction, `approx_distinct`, fault-tolerant execution, `LIMIT` and checking join keys fix the common problems in Trino.

## Test yourself

<details><summary>1. 2% of a job runs serially. What is the speedup on 50 workers, and what value can it never exceed however many workers are added?</summary>

$S(50) = 1/(0.02 + 0.98/50) = 1/0.0396 \approx 25.25\times$. The limit is $1/s = 1/0.02 = 50\times$; 50 workers reach only half of this limit.
</details>

<details><summary>2. On 8 workers a 400 GB table is joined with a 30 GB table. What is the network traffic of a broadcast and a partitioned join? Where is the break-even point?</summary>

Broadcast: $30 \cdot 7 = 210$ GB. Partitioned: $(400 + 30) \cdot 7/8 = 376.25$ GB. Since the break-even point is $B^{*} = 400/7 \approx 57.1$ GB, broadcast creates less traffic, but it needs a 30 GB hash table on every worker. If worker memory is not enough for that, a partitioned join should be chosen.
</details>

<details><summary>3. On 10 workers 5 million rows are grouped into 100 groups. About how many rows are sent over the network with partial aggregation? What if there were 10 million groups?</summary>

There are 500,000 rows per worker, and since $x = 500{,}000/100 = 5000$ is very large, every worker sees every group: $10 \cdot 100 = 1000$ rows. With 10 million groups $x = 500{,}000/10{,}000{,}000 = 0.05$ and the rows sent are $10 \cdot 10^7 (1 - e^{-0.05}) \approx 4.88$ million; only 2.5% of the 5 million rows of traffic is saved.
</details>

<details><summary>4. 40% of the rows belong to a single key and a partitioned join runs on 20 workers. What is the best possible speedup? With 4 salts, what happens if the salts land on separate workers?</summary>

Without salt the busiest share is $0.40 + 0.60/20 = 0.43$ and the speedup is $1/0.43 \approx 2.33\times$. With 4 salts the share becomes $0.40/4 + 0.03 = 0.13$ and the speedup rises to about 7.7×. Because the salts are also hash-distributed, if two of them land on the same worker the share is $0.20 + 0.03 = 0.23$; this is why choosing more salts than workers is safer.
</details>

<details><summary>5. A 30 TB table is partitioned by hour, covers 2 years and has 60 columns. About how much data does a query reading 5 columns of the last 24 hours scan?</summary>

Two years have $2 \cdot 365 \cdot 24 = 17{,}520$ partitions. $30{,}000 \cdot 24/17{,}520 \cdot 5/60 \approx 3.42$ GB is scanned. This is a rough estimate based on the assumption that columns are of equal size; row groups skipped with min/max statistics can reduce it further.
</details>

<details><summary>6. A Parquet file has 100,000 rows per row group and a query asks for a range covering 0.1% of the values. If the file is written unsorted by this column, what is the probability that a row group is skipped? What should be done?</summary>

The probability that a row group contains no row from the range is $0.999^{100{,}000} \approx e^{-100}$, which is effectively zero; every row group is read. If the file is written sorted or clustered by this column, the rows in the range gather in one or two row groups and the others are skipped with min/max statistics.
</details>

<details><summary>7. In a 5,000-task query each task fails with probability $2 \cdot 10^{-5}$. What is the probability that the query fails? What if each task could be retried once?</summary>

$1 - (1 - 2 \cdot 10^{-5})^{5000} \approx 1 - e^{-0.1} \approx 0.095$, about 9.5%. With one retry the probability that a task fails twice in a row is $4 \cdot 10^{-10}$, and the probability that the query fails drops to about $5000 \cdot 4 \cdot 10^{-10} = 2 \cdot 10^{-6}$.
</details>

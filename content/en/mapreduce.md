## Why does this topic matter?

A computer's disk can read about 200 MB per second. Just **reading** a 10 TB log file takes 10,000,000 MB / 200 MB/s = 50,000 seconds, or about **14 hours**. Buying a faster computer (scaling up) helps up to a point; after that it becomes very expensive, and then impossible.

The other way is to **split the work across many ordinary computers** (scaling out). Spread the same 10 TB evenly over 100 machines and each one reads 100 GB: 100,000 MB / 200 MB/s = 500 seconds, about **8 minutes**. The maths is simple, but hard questions sit behind it:

- How do you spread data across machines, and doesn't data get lost when a machine breaks?
- How do you split the computation, and how do you combine the results?
- What happens if one of the 100 machines crashes halfway through?

In the mid-2000s Google answered these questions with two ideas: a distributed file system and the **MapReduce** programming model. The open-source version of these ideas became **Apache Hadoop**. Today Hadoop itself has largely given way to Spark and cloud storage, but the ideas it brought (splitting data into blocks, copying them, moving code to data, map and reduce) sit at the foundation of every modern data system.

> **In real life:** Think of an election night. One person counting every ballot in the country in a single hall is impossible. Instead, officials at each ballot box count their own box (**map**), the results are sent to the regional election board and the votes for the same party are brought together (**shuffle**), then each party's votes are added up (**reduce**). If one box was counted wrongly, only that box is recounted, not the whole country. That is exactly the idea behind MapReduce.

## 1. The parts of Hadoop

| part | job |
|---|---|
| **HDFS** (Hadoop Distributed File System) | stores big files by splitting them into blocks spread over many machines |
| **YARN** | the resource manager that hands out the cluster's CPU and memory to jobs |
| **MapReduce** | the programming model that splits computation into map and reduce steps |
| Hive | a layer that turns SQL queries into MapReduce (later Tez and Spark) jobs |
| HBase | a NoSQL database on top of HDFS for fast row-level reads and writes |

## 2. HDFS: blocks and replication

HDFS splits a big file into fixed-size **blocks** (**128 MB** by default). Each block is written to different machines in the cluster (**DataNodes**). A master server called the **NameNode** keeps track of which block lives on which machine.

**By hand:** a 1 GB file: 1,024 MB / 128 MB = **8 blocks**. The default **replication factor is 3**: each block has 3 copies on different machines. Disk use is 8 × 3 × 128 MB = 3,072 MB, **3 times** the file. That's the price of safety.

**Why 3 copies?** In a cluster of hundreds of machines, a disk fails every day. When a machine fails, the blocks on it still have 2 more copies; the NameNode notices the missing copies and re-copies them to other machines.

**Rack awareness:** machines sit in cabinets (racks), and if a rack loses power or its network switch, all its machines go at once. So HDFS places a block's 3 copies like this: one in one rack, the other two in a different rack. Even if a whole rack goes down, at least one copy of every block survives.

**HDFS design choices:**

- **Write once, read many times.** Files aren't changed after they're written; you can only append to the end. Ideal for big analysis jobs, not suited to data that's updated often.
- **Built for big files.** The NameNode keeps about 150 bytes in memory for every file and block. 100 million small files (each one file object and one block object) means 200 million objects × 150 bytes ≈ **30 GB** of NameNode memory. This is the **small files problem** (see [Trino and MPP](#trino-mpp)).

<!-- fig:hdfsrep -->

## 3. Data locality: move the code to the data

When data is big, moving it over the network is expensive. The code, on the other hand, is a few kilobytes. So Hadoop's main idea is: **don't move the data to the computation; move the computation to the data.**

When YARN schedules a map task, it prefers the machine that holds the block the task will read. If there's no free slot there, it picks a machine in the same rack, and failing that, any machine.

**By hand:** 1 TB of input, a 10 Gbit/s network (about 1.25 GB/s). If all the data had to pass through a single network link, 1,000 GB / 1.25 GB/s = **800 seconds** would go on transport alone. With data locality, the input is read from each machine's own disk and this traffic is close to zero.

## 4. MapReduce: map, shuffle, reduce

A MapReduce job has three stages. The programmer writes only two functions: `map` and `reduce`. The framework handles the rest.

1. **Map:** each map task reads one block and emits `(key, value)` pairs for each record.
2. **Shuffle and sort:** all pairs with the same key are sent over the network to the same reducer and sorted by key. The **partitioner** decides which key goes to which reducer: usually `hash(key) mod number_of_reducers`.
3. **Reduce:** each reducer gets all the values for a key and boils them down to one result.

### Worked example 1: counting words

The input is split into three blocks:

| block | text | map output |
|---|---|---|
| 1 | apple pear apple cherry | (apple,1) (pear,1) (apple,1) (cherry,1) |
| 2 | pear cherry apple grape | (pear,1) (cherry,1) (apple,1) (grape,1) |
| 3 | cherry cherry pear apple cherry | (cherry,1) (cherry,1) (pear,1) (apple,1) (cherry,1) |

Map emitted 13 pairs. After the shuffle:

- apple → [1, 1, 1, 1] → reduce: **4**
- pear → [1, 1, 1] → **3**
- cherry → [1, 1, 1, 1, 1] → **5**
- grape → [1] → **1**

**Combiner:** instead of sending the two `(apple, 1)` pairs from block 1 over the network separately, we can add them up on the map side and send `(apple, 2)`. This is called a **combiner**, a "small reduce on the map side". In the example the shuffle drops from 13 records to 10. In real text, words like "the" and "and" appear millions of times, so a combiner often shrinks the shuffle hundreds of times over.

<!-- sim:mrlab -->

### Worked example 2: average order amount per city

The orders are split into two blocks:

| block | orders (city, amount) |
|---|---|
| 1 | (Istanbul, 100), (Ankara, 40), (Istanbul, 200) |
| 2 | (Istanbul, 30), (Ankara, 80) |

The right answer: Istanbul = (100 + 200 + 30) / 3 = **110**, Ankara = (40 + 80) / 2 = **60**.

**A wrong combiner:** if each block sends its own average, Istanbul gets 150 from block 1 and 30 from block 2. If the reducer averages those, it gets (150 + 30) / 2 = **90**. Wrong! "The average of averages" isn't the overall average.

**The right combiner:** each block sends `(sum, count)`. Istanbul: (300, 2) from block 1, (30, 1) from block 2. The reducer adds up the sums and counts: (330, 3) → 330 / 3 = **110**. Correct.

The lesson: a combiner is only safe for operations where **the order of combining doesn't change the result**: sum, count, max, min. For things like the average or the median, either carry intermediate values (sum and count) or don't use a combiner.

## 5. Fault tolerance

In a job that runs for hours on hundreds of machines, something breaking is inevitable.

- **If a task fails**, only that task is rerun on another machine. Because the map input sits in HDFS as 3 copies, it can be read from another copy.
- **Stragglers (slow tasks):** 999 of 1,000 map tasks finished in 2 minutes; one has been running for 30 minutes because of a bad disk. The whole job waits for that single task. The fix is **speculative execution**: a copy of the slow task is started on another machine too, and whichever finishes first wins.
- **Intermediate results are written to disk.** Map output goes to the local disk and reduce output to HDFS. That makes recovery easy but slows the job down.

## 6. MapReduce's limits, and today

MapReduce's biggest weakness is that **every step writes to disk**. That's fine for single-pass jobs but very slow for **iterative** work such as machine learning.

**By hand:** a logistic regression model is trained with gradient descent for 20 iterations. Each iteration reads 100 GB of data. In MapReduce each iteration is a separate job that reads the data from disk again: 20 × 100 GB = **2 TB of disk reads**. Spark can read the data once and keep it in the cluster's memory: only **100 GB** from disk, and the next 19 iterations come from memory. That's why Spark is many times faster than MapReduce for iterative work (see [Apache Spark](#spark)).

**Where did the Hadoop world go?**

| then | usually today |
|---|---|
| HDFS | object storage: S3, GCS, Azure Blob (see [Data lake](#data-lake)) |
| MapReduce | Spark, Flink, SQL engines (Trino, data warehouses) |
| YARN | Kubernetes, managed cloud services |
| Hive tables | Iceberg, Delta Lake, Hudi (see [Lakehouse](#lakehouse)) |

Still, the map-shuffle-reduce idea lives on everywhere: Spark's `groupBy`, a warehouse's `GROUP BY` query and a distributed join all run on the same three steps.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| thinking in map and reduce | computing features on big data: total spend per customer, number of transactions in the last 30 days |
| the combiner idea | carrying intermediate results (sum, count, sum of squares) for distributed mean, variance and counts |
| shuffle cost | understanding why `groupBy` and joins are expensive in Spark |
| data locality | keeping training data close to the GPUs; the cost of moving data between regions |
| replication | making sure model artifacts and feature store data aren't lost |
| speculative execution | one slow machine holding up a whole distributed training job |

## Problems: how to detect them and how to fix them

**1. Data skew.**
- *Detect:* most reducers finish in a few minutes, one has been running for hours.
- *Fix:* handle the very frequent key separately; add a random suffix (salt) to the key and aggregate in two stages; use a combiner where it fits.
- *Example:* when grouping web logs by country, 70% of records came from a single country. That country's key was split 10 ways as `TR_0` … `TR_9`, these were aggregated separately first, then the 10 partial results were combined.

**2. The small files problem.**
- *Detect:* NameNode memory is filling up; a job starts thousands of short map tasks and task start-up takes longer than the work.
- *Fix:* merge small files regularly (compaction); write data in larger files to begin with.
- *Example:* a stream writing a 1 MB file every minute produced 525,600 files in a year. Hourly merging cut that to 8,760.

**3. Straggler tasks.**
- *Detect:* the last 1% of a job takes as long as the first 99%.
- *Fix:* turn on speculative execution; remove faulty machines from the cluster; fix skew if there is any (a straggler is often skew in disguise).
- *Example:* a disk that was starting to fail made map tasks on that machine 10 times slower. Speculative execution finished copies on other machines.

**4. A wrong combiner.**
- *Detect:* the result differs with the combiner on and off.
- *Fix:* use a combiner only for operations where the order of combining doesn't matter; carry (sum, count) for averages.
- *Example:* the city average above: 90 with the combiner, 110 in reality.

**5. Slow iterative jobs.**
- *Detect:* jobs that read the same data many times, such as ML training, take hours, and most of the time goes on disk reads.
- *Fix:* switch to an engine that can keep data in memory, such as Spark.
- *Example:* a 20-iteration training job read 2 TB in MapReduce and 100 GB in Spark.

## In Python

**Imitating MapReduce's three steps in plain Python:**

```python
from collections import defaultdict

blocks = ["apple pear apple cherry",
          "pear cherry apple grape",
          "cherry cherry pear apple cherry"]

def map_fn(text):
    for word in text.split():
        yield (word, 1)

def combiner(pairs):                   # pre-aggregate on the map side
    acc = defaultdict(int)
    for k, v in pairs:
        acc[k] += v
    return acc.items()

R = 2                                  # number of reducers
reducer_bins = [defaultdict(list) for _ in range(R)]
for block in blocks:                   # map (+ combiner) and shuffle
    for k, v in combiner(map_fn(block)):
        reducer_bins[hash(k) % R][k].append(v)

for i, bin_ in enumerate(reducer_bins):   # reduce
    for k in sorted(bin_):
        print(i, k, sum(bin_[k]))
```

**The right combiner for an average:**

```python
orders = [[("Istanbul", 100), ("Ankara", 40), ("Istanbul", 200)],
          [("Istanbul", 30), ("Ankara", 80)]]

acc = defaultdict(lambda: [0, 0])      # city → [sum, count]
for block in orders:
    local = defaultdict(lambda: [0, 0])
    for city, amount in block:         # combiner: (sum, count)
        local[city][0] += amount
        local[city][1] += 1
    for city, (s, n) in local.items():    # reduce
        acc[city][0] += s
        acc[city][1] += n

print({c: s / n for c, (s, n) in acc.items()})   # {'Istanbul': 110.0, 'Ankara': 60.0}
```

## Common mistakes

- **Trying to solve every job with MapReduce.** Today Spark or a SQL engine is faster and easier for most work.
- **Taking an average with a combiner.** The average of averages isn't the overall average.
- **Picking the number of reducers without thinking.** Too few reducers overload each one; too many produce lots of small output files.
- **Mistaking replication for backup.** 3 copies protect against hardware failure; a file deleted by mistake is deleted along with all 3 copies.
- **Writing lots of small files.** It slows down the NameNode and every later read.

## Test yourself

<details><summary><b>1. A 3 GB file is written to HDFS with 128 MB blocks and a replication factor of 3. How many blocks are created, and how much disk do they take in total?</b></summary>

3,072 MB / 128 MB = **24 blocks**. Each block has 3 copies, so 24 × 3 = 72 block copies, 72 × 128 MB = 9,216 MB ≈ **9 GB** of disk.
</details>

<details><summary><b>2. A map task processes the text "the the the a the". How many records go to the shuffle without and with a combiner?</b></summary>

Without a combiner, every word is one record: **5 records** (`(the,1)` four times, `(a,1)` once). With a combiner: `(the,4)` and `(a,1)`, so **2 records**.
</details>

<details><summary><b>3. You want the highest sale price for each product. Is a combiner safe? What about the median price?</b></summary>

**Safe for the maximum:** finding the highest value in each block and then the highest of those gives the right result; the order of combining doesn't matter. **Not safe for the median:** the median of the blocks' medians isn't the overall median. For the median you need to carry all values (or a summary structure that gives an approximate answer).
</details>

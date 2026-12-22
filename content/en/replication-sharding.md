## Why does this topic matter?

As long as a database runs on a single machine, it carries two big risks:

- **If that machine breaks**, the whole system stops, and data may even be lost.
- **If the data or traffic grows too big for that machine**, the system slows down and eventually can't keep up.

There are two basic answers to these problems:

- **Replication:** keep **copies** of the same data on several machines. If one machine breaks, another carries on; reads can be spread across the copies.
- **Sharding (partitioning):** split the data into **pieces** and put each piece on a different machine. Each machine holds only part of the data.

Real systems use both: the data is split into pieces, and each piece has several copies.

Data engineers meet these ideas every day. Partitions and the replication factor in Kafka, partitions in Spark, and the internals of Cassandra, MongoDB, Elasticsearch, BigQuery and Snowflake all rest on them. To understand why a query is slow, or why it sees "old" data, you need to know them.

> **In real life:** Think of a library. **Replication** is having 3 copies of the most popular book: if one is lost the others remain, and 3 people can read it at once. **Sharding** is spreading books over floors by subject: history on the 1st floor, science on the 2nd. No floor has to hold every book.

## 1. Replication

### Leader-follower (primary-replica)

This is the most common approach. One copy is the **leader**. All **writes** go to the leader. The leader writes every change to a log and sends that log to the **followers**. The followers apply the changes to their own copies in the same order. **Reads** can go to the leader or to the followers.

Replication gives us two things:

**1. Durability and availability.** If the leader breaks, a follower becomes the new leader (**failover**).
- *By hand:* say each machine has a 1% chance of being down at any given moment, independently of the others. With one copy, the data is unreachable **1%** of the time. With 3 copies, the chance that all three are down at once is $0.01^3 = 0.000001$: **one in a million**.

**2. Read scaling.** Reads are spread over the followers.
- *By hand:* one machine can handle 4,000 reads per second. The coffee shop's site gets 10,000 reads and 500 writes per second. One machine isn't enough. With 1 leader and 2 followers, read capacity is 3 × 4,000 = **12,000**, which is enough. Writes still all go to the single leader: replication does **not** increase write capacity. That needs sharding.

### Synchronous vs asynchronous replication

When the leader receives a write, does it wait for the followers before telling the user "done"?

| | synchronous | asynchronous |
|---|---|---|
| what the leader waits for | the follower has written it too | only its own write |
| write time | longer (as slow as the slowest follower) | short |
| data loss if the leader breaks | none | the last few writes may be lost |
| if a follower breaks | writes may stop | writes continue |

In practice most systems take a middle road: **one** follower is synchronous, the rest are asynchronous (**semi-synchronous**). That guarantees the data is on at least two machines, without letting one slow follower stall the whole system.

### Replication lag: why am I seeing old data?

With asynchronous replication, a follower runs a little behind the leader. This delay is called **replication lag**. It is usually milliseconds, but at busy moments it can grow to seconds or even minutes.

**Worked example.** Ayşe changes her profile photo at 12:00:00.0. The write goes to the leader. Replication lag is 2 seconds right now. Ayşe refreshes the page at 12:00:00.5 and the read goes to a follower. The follower will only get the change at 12:00:02.0. Ayşe sees the **old photo** and wonders whether it saved at all.

Known fixes for this kind of problem:

- **Read-your-writes:** a user always reads data they changed themselves from the leader. For example, for 1 minute after a change, that user's profile reads go to the leader.
- **Monotonic reads:** a user always reads from the same follower. Otherwise they might first see new data (from an up-to-date follower) and then old data (from a lagging one), as if time went backwards.

> **In real life:** Replication lag is like news reaching branch offices late. Head office changed a price, but one branch read the email 10 minutes later. A customer who visits that branch during those 10 minutes hears the old price.

### Other kinds of replication

**Multi-leader:** more than one leader accepts writes, usually one per data centre. The upside: users in each region write to a nearby leader. The hard part: if two leaders change the same data differently at the same time, there is a **conflict**.
- *Example:* Ayşe sets a product's price to 40 TL in Istanbul while Mehmet sets it to 45 TL in Frankfurt at the same moment. Which one wins? A common but crude rule is **last write wins**; it silently throws one of the writes away.

**Leaderless (quorum):** there is no leader. The client sends a write to many copies at once, and reads by asking many copies. Cassandra and DynamoDB work this way. Three numbers matter:

- **N:** the number of copies
- **W:** how many copies must say "written" for a write to count as successful
- **R:** how many copies a read asks

The rule: if **W + R > N**, the copies read and the copies written must overlap in at least one place, so a read always sees the newest value.

- *By hand:* N = 3, W = 2, R = 2. W + R = 4 > 3. The write reached copies 1 and 2; in the worst case the read asked copies 2 and 3. Copy 2 is shared: the read sees the new value.
- *Counter-example:* N = 3, W = 1, R = 1. W + R = 2 ≤ 3. The write went to copy 1 and the read asked copy 3: the **old value** comes back. But writes and reads are very fast.

<!-- fig:quorum -->

## 2. Sharding (partitioning)

If the data or the write traffic doesn't fit on one machine, the data must be split into pieces. Each piece is called a **shard** or **partition**.

**By hand: how many shards?** The orders table is 12 TB. A machine has a 2 TB disk, but we want to keep half of it free for growth and maintenance. So each shard should hold at most 1 TB: we need **12 shards**. If the data grows 50% a year, it will be 18 TB a year from now, needing 18 shards.

The real question is: **which row goes to which shard?** The column that decides this is the **partition key** (shard key). There are two basic methods.

### Range partitioning

Each shard holds a range of values.

- *Example:* by customer surname: A–F on shard 1, G–M on shard 2, N–S on shard 3, T–Z on shard 4.
- **Upside:** range queries are fast. "Customers whose surname starts with K" goes only to shard 2.
- **Downside:** data can be spread unevenly and **hot partitions** can form.
- *Hot partition example:* orders are split by date, one shard per month. All of today's orders are written to the **same shard**. With 12 shards, the entire write load lands on 1 shard while the other 11 just hold old data.

### Hash partitioning

Take the hash of the partition key and pick the shard from it.

- *Example:* 4 shards and `shard = hash(user_id) mod 4`. Each user goes to a shard that looks random but is the same every time. The data is spread evenly.
- **Upside:** data and load are spread evenly.
- **Downside:** range queries have to visit every shard. "Orders from the last week" asks all 4 shards and merges the results.

**Compound keys:** the two can be combined. In Cassandra, for example, `PRIMARY KEY ((user_id), order_date)`: the user is hashed to a shard, and that user's orders are kept sorted by date inside the shard. "Ayşe's last 10 orders" hits a single shard and is fast.

### Hot keys: when one key is very popular

Even hash partitioning can't fix one problem: if a single key is very popular, that key lives on a single shard.

- *Example:* in a social media app, a celebrity with 10 million followers posts something. Every like is written to the key `post_id = 42`, and all of them go to the same shard.
- *Fix:* add a random number from 0 to 9 to the end of the key: `42#0`, `42#1`, ..., `42#9`. Writes spread over 10 different shards, each taking about **1/10** of the load. The cost: reads must fetch all 10 pieces and add them up. So this trick is used only for truly hot keys.

### Rebalancing and consistent hashing

As data grows, new shards are added, and some data must move to them. Ideally we move **only as much as needed**.

The `hash mod N` rule is bad at this. Going from 3 shards to 4 moves about **3/4** of the keys (we worked this out by hand with 12 products in the previous topic). That means moving terabytes of data across the network.

There are two common fixes:

**1. A fixed, large number of partitions.** Create far more partitions than machines from the start: for example 1,000 partitions for 10 machines. Each machine holds about 100 partitions. When a machine is added, a few **whole** partitions move to it from the others. A key's partition never changes; only the partition's machine does. Kafka, Elasticsearch and Couchbase do something similar.

**2. Consistent hashing.** Think of the hash values as a ring. Servers sit on the ring at points given by their hash. Each key moves clockwise around the ring and goes to the first server it meets. When a server is added, only the keys in the arc it "cuts into" move: going from N servers to N + 1, about **1/(N + 1)** of them.

But there is a catch: with a single point per server, the points land in random places and the arcs are unequal. One server can get twice as many keys as another. The fix is **virtual nodes**: each server sits at 100 or 200 different points on the ring. Many small arcs balance each other and the load evens out. Try it in the simulation below.

<!-- sim:ringlab -->

> **In real life:** Imagine splitting a school playground into supervision zones for teachers. If you cut it into one big piece per teacher, by chance one may get a huge zone and another a tiny one. If you cut the playground into 200 small squares and hand them out to the teachers in a mixed-up way, everyone's total area ends up very close. Virtual nodes are those small squares.

## 3. How is data stored on disk? B-trees and LSM-trees

Replication and sharding decide **which machine** holds the data. But inside a machine, how is the data laid out on disk? There are two big families.

### B-tree

The indexes of classic databases such as PostgreSQL and MySQL are B-trees. Data is kept sorted in a tree made of fixed-size **pages** (usually 4–16 KB). Each page holds hundreds of keys and the addresses of child pages.

- **Read:** start at the root and go down the right branch to the key.
- **Write:** find the right page and update it **in place**.

**By hand: how many steps for a billion rows?** Say each page holds 500 keys. 1 level covers 500 keys, 2 levels 500² = 250,000, 3 levels 500³ = 125 million, 4 levels 500⁴ = 62.5 billion. For 1 billion rows, **4 levels** are enough. So finding one row among a billion reads only 4 pages. The upper levels usually sit in memory, so even fewer pages come from disk.

### LSM-tree (Log-Structured Merge-tree)

Cassandra, RocksDB, HBase and many newer systems use LSM-trees. The idea: updating something in place on disk is slow, while appending to the end of a file is fast.

1. Writes first go to a sorted table in memory (the **memtable**). For safety, they are also appended to a log file.
2. When the memtable is full, it is written to disk as a sorted, **immutable** file (an **SSTable**).
3. Over time many SSTables pile up. In the background they are merged, and old versions and deleted records are dropped (**compaction**).

- **Read:** check the memtable first, then the SSTables from newest to oldest. Checking many files would be slow, so each SSTable has a **Bloom filter** that can say "this key is definitely not in this file".
- *By hand:* there are 5 levels of SSTables, and each Bloom filter has a 1% false alarm rate. When looking for a key that doesn't exist, the average number of files opened for nothing is 5 × 0.01 = **0.05**. Without Bloom filters, all 5 files would be opened.

| | B-tree | LSM-tree |
|---|---|---|
| writes | in-place updates, random disk access | appends, very fast |
| reads | fast and predictable | may check several files, a bit slower |
| best for | read-heavy, mixed workloads (OLTP) | write-heavy (logs, events, sensor data) |
| background work | little | compaction uses disk and CPU |
| examples | PostgreSQL, MySQL (InnoDB) | Cassandra, RocksDB, HBase, ScyllaDB |

> **In real life:** A B-tree is a tidy filing cabinet: when a new document arrives, you find the right folder and file it there. Finding things is easy, but each filing takes a moment. An LSM-tree is the "in tray" on your desk: you drop each new document on top, which is very fast. In the evening you sort the tray into the cabinet (compaction). When looking for a document, you check the tray first, then the cabinet.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| replication | `replication.factor=3` in Kafka; several copies of every block in HDFS and S3; running analytics queries on a production database's follower (read replica) |
| replication lag | an ETL job reading from a read replica missing the last few minutes; CDC (change data capture) delay |
| partitioning | Kafka topic partitions; Spark partitions; `PARTITION BY date` in Hive/Delta/Iceberg tables; partitioning and clustering in BigQuery |
| choosing a partition key | using `key = user_id` in Kafka to keep each user's events in order |
| hot partitions / skew | one Spark task taking 50 times longer than the others (data skew); one Kafka partition falling behind |
| quorum | the `consistency level` setting in Cassandra (ONE, QUORUM, ALL) |
| LSM-tree | most feature stores and time-series databases use LSM for high write throughput |

## Problems: how to detect them and how to fix them

**1. Old data because of replication lag.**
- *Detect:* users say "I saved it but it doesn't show"; the replication lag metric on the followers is rising.
- *Fix:* read a user's own writes from the leader (read-your-writes); monitor lag and remove any follower above a threshold from the read pool.
- *Example:* a big batch update ran overnight and lag rose to 5 minutes. Reports read from the follower during that time came out incomplete.

**2. Data loss or two leaders (split brain) during failover.**
- *Detect:* after a leader change, orders from the last few seconds are missing; or two machines both think they are the leader.
- *Fix:* make at least one follower synchronous; elect the leader with a consensus algorithm such as Raft; block the old leader from writing (**fencing**).
- *Example:* the network dropped briefly, a follower assumed the leader was dead and declared itself leader. When the network came back, both leaders were accepting writes and the data conflicted.

**3. Hot partition.**
- *Detect:* one shard's CPU and disk use is many times higher than the rest; queries to that shard are slow.
- *Fix:* change the partition key (hash instead of date); add a random suffix to hot keys; use a compound key.
- *Example:* sensor data was partitioned by `date`, so all of today's writes went to one shard. Partitioning by `hash(sensor_id)` spread the load evenly over 12 shards.

**4. Queries that hit every shard (scatter-gather).**
- *Detect:* even a simple query fetching one user's data is slow; the query plan shows it visiting every shard.
- *Fix:* make the filter of your most frequent query the partition key; if needed, also write the data to a second table with a different key.
- *Example:* orders were hashed by `order_id`, so "Ayşe's orders" went to all 32 shards. Partitioning by `user_id` brought that query down to a single shard.

**5. Adding a shard causes a storm of data movement.**
- *Detect:* when a new machine is added, network traffic maxes out and the system is slow for hours.
- *Fix:* use a fixed, large number of partitions or consistent hashing instead of `hash mod N`; move data slowly and under control.
- *Example:* going from 8 shards to 9 with `mod N` forced about 89% of the data to move.

**6. Read copies don't overlap (wrong quorum settings).**
- *Detect:* reading the same data twice in a row sometimes gives the new value and sometimes the old one.
- *Fix:* for operations that need consistency, choose W + R > N (for example W = 2, R = 2 when N = 3).
- *Example:* for speed, all reads and writes used `ONE` (W = 1, R = 1); stock counts sometimes looked out of date.

## In Python

**Hash partitioning:**

```python
import hashlib

def find_shard(key, n_shards):
    h = int(hashlib.md5(str(key).encode()).hexdigest(), 16)
    return h % n_shards

for user in ["ayse", "mehmet", "zeynep"]:
    print(user, "->", find_shard(user, 4))
```

**Consistent hashing with virtual nodes:**

```python
import bisect, hashlib

def h(s):
    return int(hashlib.md5(s.encode()).hexdigest(), 16)

class Ring:
    def __init__(self, servers, vnodes=100):
        self.points = sorted((h(f"{s}#{i}"), s) for s in servers for i in range(vnodes))
        self.hashes = [p for p, _ in self.points]

    def server(self, key):
        i = bisect.bisect(self.hashes, h(key)) % len(self.points)
        return self.points[i][1]

old = Ring(["s1", "s2", "s3"])
new = Ring(["s1", "s2", "s3", "s4"])
keys = [f"user-{i}" for i in range(10_000)]
moved = sum(old.server(k) != new.server(k) for k in keys)
print(moved / len(keys))   # about 0.25
```

**Quorum check:**

```python
def fresh_read_guaranteed(N, W, R):
    return W + R > N

print(fresh_read_guaranteed(3, 2, 2))   # True
print(fresh_read_guaranteed(3, 1, 1))   # False
```

## Common mistakes

- **Treating replication as a backup.** If someone drops a table by mistake, the drop is replicated to every copy instantly. Replication protects against hardware failure, not human error. You still need backups.
- **Assuming data from a read replica is always current.**
- **Choosing the partition key without thinking.** The partition key is one of the hardest decisions to change later; choose it by looking at your most frequent queries and how the data is spread.
- **Sharding too early.** One machine plus a few read replicas is enough for most companies for years. Sharding makes the application much more complex.
- **Partitions that are too small.** Partitioning a Spark or Delta table by day × city × product produces millions of tiny files and slows queries down.

## Test yourself

<details><summary><b>1. There are N = 5 copies. W = 3 was chosen so that reads always see the newest value. What is the smallest R?</b></summary>

We need W + R > N: 3 + R > 5, so **R ≥ 3**.
</details>

<details><summary><b>2. The orders table is range partitioned by `order_date`. How is the day's write load spread? What would you suggest?</b></summary>

Every new order has today's date, so **all of them are written to the same shard**: a hot partition. Using `hash(order_id)` or `hash(user_id)` as the partition key balances the writes. If date range queries are also needed, the date can be used as the sort key inside each shard (clustering key).
</details>

<details><summary><b>3. A B-tree with 200 keys per page holds 1 million rows. How many levels are needed to find a row?</b></summary>

200² = 40,000 isn't enough; 200³ = 8,000,000 ≥ 1,000,000. So **3 levels**.
</details>

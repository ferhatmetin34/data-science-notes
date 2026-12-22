## Why this topic exists

Picture a food delivery app. Orders, payments and restaurant accounts must be consistent; the tables, keys and transactions described on the [relational modeling](#iliskisel-model) page are a perfect fit for them. But the same app has other needs too: millions of users' carts and sessions must be read within milliseconds, every restaurant's menu has different fields, couriers send their location every few seconds and hundreds of millions of records pile up a day, and the suggestion "people who liked this restaurant also liked these" comes from the connections between users and restaurants. Every one of these jobs can be given to a single relational database, but some of them have databases designed better for them.

**NoSQL** is the shared name for these databases outside the relational model. This page does not go into syntax or code. The aim is to understand the differences between SQL and NoSQL, which kinds NoSQL consists of, how each kind stores data and what it is good at, which tool to choose when, and which decisions these databases require when they spread over several servers. The internals of relational databases are on the [Relational modeling](#iliskisel-model) and [SQL](#sql) pages, and the general rules of distributed systems on the [CAP theorem](#cap) and [Replication, sharding](#replication-sharding) pages.

## What does NoSQL mean?

The name "NoSQL" is misleading: these databases are not against SQL, and many of them now offer SQL-like query languages. The name spread from the label of a 2009 meetup held to discuss distributed, non-relational databases and came to be read as "not only SQL". The two forerunners of this family are the **Bigtable** paper Google published in 2006 and the **Dynamo** paper Amazon published in 2007; most of today's tools build on one or both of these designs.

The needs that produced NoSQL databases fall under four headings:

- **Horizontal scaling (scale-out):** When data and traffic no longer fit on one server, spreading them over many ordinary servers instead of buying a bigger one.
- **Flexible schema:** Letting each record carry different fields; adding a new field without altering the whole table.
- **Very high speed for a specific access pattern:** Answering one question, such as "give me this key's value" or "this courier's locations in the last hour", in under a millisecond, hundreds of thousands of times a second.
- **Uninterrupted operation:** Keeping reads and writes going even when a server, or a whole data centre, fails; accepting brief inconsistency for this if needed.

**In short:** NoSQL is not one technology but the shared name for databases outside the relational model, usually designed for scale, flexibility or a specific access pattern.

## The core differences between SQL and NoSQL

The table below compares the two worlds in broad strokes. The word "usually" matters: today PostgreSQL can store JSON documents, MongoDB supports transactions, and distributed SQL databases scale horizontally. The lines are not as sharp as they were.

| Dimension | Relational (SQL) | NoSQL |
|---|---|---|
| **Data model** | Tables of rows and columns, links between tables through keys | Depends on the kind: key–value pairs, JSON documents, rows grouped by partition, nodes and edges |
| **Schema** | **Schema-on-write:** the schema is defined in advance, non-conforming data is rejected | Usually **schema-on-read:** the database does not enforce structure, the application reading it interprets it |
| **Design approach** | Model the data first (normalization), then you can ask any question | List the questions first (access patterns), shape the data around them (query-first) |
| **Joins** | Powerful and general | Absent or limited in most; related data is either stored together or joined in the application |
| **Repetition** | Avoided (3NF) | Done on purpose to speed up reads (denormalization) |
| **Transactions** | Multi-row, multi-table ACID | In most, atomic at the single-record level; multi-record transactions exist in some but are limited and expensive |
| **Consistency** | Strong by default (strong consistency) | Often tunable; the default is mostly **eventual consistency** |
| **Scaling** | Traditionally vertical (a bigger server), replicas for reads | Horizontal (more servers), data split into partitions |
| **Querying** | SQL, largely the same in every database | Each tool's own API or query language |
| **Where it is strong** | Data where consistency is critical, relationships are dense and questions are not known in advance | Very high volume, flexible structure, narrow access patterns known in advance |

The main idea behind these differences is this: a relational database stores data in a general, neutral form and puts the ability to ask any question, and consistency, first; NoSQL databases give up that generality to answer a specific question fastest at a specific scale. A NoSQL design usually struggles when a question no one thought of arrives; a relational design struggles at very large scale.

**ACID and BASE.** The relational world's guarantees are summed up as ACID. For the NoSQL world the acronym **BASE** is sometimes used: **B**asically **A**vailable (the system nearly always answers), **S**oft state (copies may differ from each other for a while), **E**ventual consistency (if no new writes arrive, all copies eventually reach the same value). BASE describes a design philosophy more than a precise definition: gaining availability and scale by loosening consistency a little.

**In short:** SQL models the data first and keeps it open to any question; NoSQL settles the questions first and shapes the data around them. Where one is strong is where the other struggles.

## The four main kinds of NoSQL

```mermaid
flowchart TB
    N["NoSQL"] --> KV["Key-value<br/>key → value<br/>Redis, DynamoDB"]
    N --> DOC["Document<br/>key → JSON document<br/>MongoDB, Couchbase"]
    N --> WC["Wide-column<br/>partition key → sorted rows<br/>Cassandra, HBase, Bigtable"]
    N --> GR["Graph<br/>nodes and edges<br/>Neo4j, Neptune"]
    N --> OT["Special purpose<br/>time-series, search, vector"]
```

**How to read the chart:** Each box is a kind; the second line says how that kind organizes data, the third line names common tools. Moving left to right the data model gets richer: a key-value database does not look inside the value, a document database knows the document's fields, a wide-column database keeps rows sorted within a partition, and a graph database stores the connections between records more than the records themselves.

### Key-value

**What?** A **key-value** database works like a giant dictionary: each record is a key and a value. The database does not care what is inside the value; all it knows is "give me this key's value", "write this value to this key" and "delete this key". Because a hash function maps the key straight to a location, these operations take constant time however large the data grows.

**In the food delivery app:** The user's cart (`cart:84213 → {items, total}`), session data, a restaurant's "open right now" status, a counter of how many requests a user sends per minute (rate limiting), and a cache of frequently asked results.

**Tools:** **Redis** keeps data in memory and answers in under a millisecond; as values it can hold not just text but data structures such as lists, sets, sorted sets and counters, and it provides durability by writing to disk periodically. **Amazon DynamoDB** is a managed (its servers run by the cloud provider) key-value and document database that scales almost without limit; a record is limited to 400 KB. **Memcached** is for caching only and has no durability. **etcd** and similar tools keep small but critical configuration data consistent across several servers.

**Strength:** The simplest and fastest model; scaling horizontally is easy because every key is independent. **Weakness:** You cannot search by what is inside the value (the question "carts with a total above 500 TL" means scanning all the data), and there are no relationships between keys. In an in-memory database without durability settings, data can be lost when the server restarts.

### Document

**What?** A **document** database stores each record as a JSON-like document that can carry nested fields. The difference from key-value is that the database knows the inside of the document: you can query and index by any of its fields. Documents in the same collection need not carry the same fields.

**In the food delivery app:** A restaurant menu is a natural document. A pizza place's menu has size and crust options, a kebab place's has portion and spiciness, a dessert shop's has weight. Keeping this in a relational model needs either many empty columns or a complex "options" table; in the document model each menu is a single document with its own structure:

```json
{
  "restaurant_id": 412,
  "name": "Corner Pizza",
  "categories": [
    { "name": "Pizzas",
      "items": [
        { "name": "Margherita", "price": 240, "sizes": ["small", "medium", "large"], "crust": ["thin", "thick"] }
      ] }
  ],
  "opening_hours": { "weekdays": "11:00-23:00", "weekend": "12:00-01:00" }
}
```

This document arrives with a single read, without joins, when the restaurant page opens. The nested structure also matches the object in the application's code one to one.

**Embedding or referencing?** The main decision in document modeling is whether related data is embedded in the document (**embedding**) or kept in a separate document and pointed to by its id (**referencing**). Embedding speeds up reads but can make the document grow without limit. Suppose we embed all of a customer's orders in the customer document (400 bytes per order, 3 lines of 180 bytes each; computed in the Python section):

| Orders per year | Document size after one year | Document size after 5 years |
|---|---|---|
| 50 (ordinary customer) | 46 KB | 0.22 MB |
| 500 (frequent customer) | 459 KB | 2.24 MB |
| 5,000 (a company's bulk account) | 4,590 KB | 22.41 MB |

While an ordinary customer is no problem, the bulk account passes MongoDB's 16 MB document limit within five years, and the frequent customer hits DynamoDB's 400 KB limit in the first year. Even before the limit, every new order means rewriting a large document. The general rule: data that is read together and bounded in number is embedded (an order's lines); data that grows without limit or is read separately is referenced (a customer's orders).

**Tools:** **MongoDB** is the most widespread document database; it has a rich query language, secondary indexes and, since version 4.0, multi-document transactions. **Couchbase** combines a cache with a document database. **Google Firestore** offers real-time sync for mobile and web apps. **Azure Cosmos DB** is a managed database offering several models in one service.

**Strength:** Flexible schema, natural match with the application object, the whole document in one read. **Weakness:** Relationships between documents are weak; in many-to-many relationships (one product in many orders) data is either copied or joined in the application. Since the database does not enforce the schema, it becomes easy to write the same field under different names or types in different documents; schema validation rules reduce this.

### Wide-column

**What?** In a **wide-column** database each row is assigned to a partition by a **partition key**; rows in the same partition are stored together, sorted by a **clustering key**. A query looks like "give me the rows in this range within this partition". Rows can carry different columns and one partition can hold millions of rows; that is where the name "wide column" comes from.

**In the food delivery app:** Couriers' location records. The partition key is (`courier_id`, `date`) and the clustering key is the timestamp. The question "courier 517's locations in the last 30 minutes today" is answered by reading a sorted range in a single partition. Even with hundreds of millions of locations written a day, each write touches only its own partition.

| Partition key (courier_id, date) | Clustering key (time) | latitude | longitude | speed |
|---|---|---|---|---|
| (517, 22.12) | 19:42:05 | 41.0431 | 29.0062 | 18 |
| (517, 22.12) | 19:42:10 | 41.0436 | 29.0071 | 21 |
| (517, 22.12) | 19:42:15 | 41.0440 | 29.0083 | 19 |
| (902, 22.12) | 19:42:07 | 40.9902 | 29.0288 | 0 |

**How to read the table:** The first two columns together are the row's address: the first three rows are in the same partition and sit sorted by time, the fourth row is in another courier's partition and most likely on another server. The question "courier 517's locations" does one sorted read from one server; the question "all couriers with speed above 20" requires scanning every partition, and that is where this model is weak.

This design is the clearest example of the **query-first** approach. First you decide "which question will we ask", then you build the table for that question. If the same data will be accessed with two different questions (by courier and by region), two separate tables are usually built and the data is written to both.

Wide-column databases use the **LSM-tree** structure, which makes writes very fast: new writes are first collected in memory, then written to disk as sorted, immutable files, and those files are merged in the background (compaction). With no random disk updates, write speed is very high; the price is that a read may have to look in several files, plus the background merge work.

Despite the similar names, wide-column databases are not the same thing as the columnar analytical stores described on the [OLTP vs OLAP](#oltp-olap) page. Columnar stores are designed to scan and summarize a few columns over millions of rows; wide-column databases to read and write a partition fast.

**Tools:** **Apache Cassandra** combines Dynamo's distribution idea with Bigtable's data model; it has no leader server, every server accepts writes, and it spreads easily over several data centres. **ScyllaDB** is a faster, Cassandra-compatible alternative written in C++. **Apache HBase** offers the same model in the Hadoop ecosystem, and **Google Bigtable** as a managed service.

**Strength:** Very high write volume, linear horizontal scaling, spreading over several data centres, efficient range reads over time-ordered data. **Weakness:** Queries on fields other than the partition key are weak, there are no joins, and each new question may need a new table. A badly chosen partition key piles the load onto a few servers; we look at this separately below.

### Graph

**What?** A **graph** database stores data as **nodes** (user, restaurant, device) and **edges** ("ordered from", "liked", "uses the same device"); both can carry properties. Its real strength is questions that follow connections: "accounts that share a device or phone with this account, and the ones they share with". Because a graph database keeps direct pointers from every node to its neighbours, moving one step is work proportional to the number of neighbours; in a relational database the same question means joining a large table with itself at every step.

**In the food delivery app:** Fake account rings (accounts sharing the same device, phone or address are used for coupon abuse) and recommendations ("other restaurants often ordered from by people who ordered from this one").

Let us see in numbers why connection questions get hard. In a random network of 20,000 accounts with 4 connections each on average, starting from one account and moving step by step, the number of newly reached accounts at each step (mean over 200 starting accounts):

| Step | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Newly reached accounts | 3.9 | 16.0 | 65.0 | 257.3 |

The number roughly quadruples at every step. A graph database answers by walking these 342 accounts; a relational database has to join the link table with itself four times for a four-step question, and if the number of steps is not known in advance ("two accounts at most 6 steps apart") even writing the question becomes hard.

**Tools:** **Neo4j** is the most widespread graph database and uses the Cypher query language. **Amazon Neptune** is a managed graph service. **TigerGraph** is designed for large-scale analytical graph queries. Multi-model databases such as **ArangoDB** offer graphs alongside the document model.

**Strength:** Multi-step connection questions, path finding, community detection, fraud rings, recommendations, knowledge graphs. **Weakness:** No advantage in bulk analyses that scan all the data or in simple table work; splitting very large graphs across several servers is hard, because connections cross between the pieces.

### Special-purpose databases

Alongside the four main kinds, databases designed for a particular data shape are also mentioned under the NoSQL heading:

- **Time-series:** Timestamped measurements (sensors, server metrics, courier speeds). Good at reading by time range, automatic downsampling and deleting old data. Examples: **InfluxDB**, **TimescaleDB** (a PostgreSQL extension), **Prometheus**.
- **Search:** Full-text search, relevance ranking and filtering. Example: **Elasticsearch**, detailed on the [Elasticsearch](#arama-motorlari) page.
- **Vector:** Stores embedding vectors of text, images or products and quickly answers "bring me the most similar ones"; used for retrieval in LLM applications. Examples: **Pinecone**, **Milvus**, **Weaviate** and the PostgreSQL extension **pgvector**.
- **Multi-model:** Offers several models in one system (Cosmos DB, ArangoDB). Trades the ease of running a single tool against not being the best at each model.

**In short:** Key-value is for the fastest access by a single key, document for flexible and nested records, wide-column for huge write volume and sorted reads within a partition, graph for connection questions. Time-series, search and vector databases specialize in particular data shapes.

## One app, several databases

In real systems the question is usually not "SQL or NoSQL" but "which data goes where". A possible layout for the food delivery app:

| Data | Access pattern | Fitting model | Example tool | Why? |
|---|---|---|---|---|
| Orders, payments, restaurant accounts | Consistent writes, multi-table reporting | Relational | PostgreSQL | ACID for money and stock |
| Cart, session, counters | Sub-millisecond reads/writes by key | Key-value | Redis | In-memory speed, short-lived data |
| Restaurant menus | The whole menu in one read on the restaurant page | Document | MongoDB | Each restaurant's different structure |
| Courier locations | Tens of thousands of writes per second, reads by courier and time | Wide-column or time-series | Cassandra, TimescaleDB | Write volume, time-ordered data |
| Fake account rings, recommendations | Multi-step connection questions | Graph | Neo4j | Following connections directly |
| Restaurant and dish search | Text search, typo tolerance | Search | Elasticsearch | Relevance ranking |

```mermaid
flowchart LR
    APP["Food delivery app"] --> PG[("PostgreSQL<br/>orders, payments")]
    APP --> RD[("Redis<br/>cart, session")]
    APP --> MG[("MongoDB<br/>menus")]
    APP --> CS[("Cassandra<br/>courier locations")]
    PG -->|"changes (CDC)"| ES[("Elasticsearch<br/>search")]
    PG -->|"changes (CDC)"| NJ[("Neo4j<br/>recommendations, fraud")]
```

**How to read the chart:** The app writes each piece of data to the database that fits it best. The main system of record (source of truth) is PostgreSQL; Elasticsearch and Neo4j build their own copies by receiving its changes as a stream (Change Data Capture, CDC). This arrangement is called **polyglot persistence**. Its price is that every new database brings its own operations, backup, monitoring and knowledge load, and that delays arise between copies. For a small team, starting with PostgreSQL's JSONB, pgvector and full-text search features is often wiser; a separate database is added when a measured need appears.

## Two decisions in distributed NoSQL: partitioning and replication

Most NoSQL databases are designed from the start to spread over several servers. That raises two decisions in every design: how the data will be split across servers (**partitioning**, sharding) and how many copies of each piece will be kept (**replication**).

### Partitioning and the partition key

Data is split into partitions by each record's **partition key**. There are two common methods: **hash partitioning** distributes by the key's hash value and spreads load evenly but makes range queries hard; **range partitioning** splits keys into sorted ranges and makes range queries easy, but if new keys always fall into the last range the load piles up there.

Choosing the partition key is perhaps the most important decision in a NoSQL design. In the food delivery app, let 120,000 orders a day be spread over 12 partitions. Restaurants' order shares are skewed: the largest chain takes 17% of orders. Lunch (11–13) and dinner (19–22) are busy. The results for five different partition keys (computed in the Python section):

| Partition key | Whole day: busiest / mean | Busiest hour: busiest / mean | Interpretation |
|---|---|---|---|
| order id | 1.00 | 1.07 | Even load, but the question "a restaurant's orders" goes to every partition |
| restaurant id | 2.40 | 2.36 | A restaurant's orders in one place, but the big chain's partition carries 2.4 times the average load |
| restaurant id + salt (0–7) | 1.23 | 1.25 | The big restaurant is split into 8 pieces; reading it means asking 8 partitions |
| order hour | 1.47 | 12.00 | Looks reasonable over the day, but at any moment all writes go to one partition |
| date | 12.00 | 12.00 | One partition all day; the worst choice |

**How to read the table:** The closer the "busiest / mean" ratio is to 1, the more even the load; with 12 partitions, 12 means everything goes to one partition. The busiest partition sets the system's capacity: with a ratio of 2.4, when that partition's server is full the others are still half empty. The order hour row shows why the time window of the measurement matters: the daily total makes this key look innocent, but in the busy hour all writes go to that hour's partition (**hot partition**). A good partition key both spreads the load and lets the most frequent question be answered in a single partition; these two goals often conflict, and techniques like salting strike a balance between them.

### Replication and quorum

Each partition is copied to several servers to survive server failures. There are two basic arrangements. In **leader-based replication** (MongoDB, HBase, most relational databases) writes go to a leader copy, which passes the changes to the others. In **leaderless replication** (the arrangement from Dynamo: Cassandra, ScyllaDB, DynamoDB's internals) the client sends the write to several copies at once and waits for a certain number of acknowledgements.

In the leaderless arrangement three numbers decide everything: **N** the number of copies, **W** the number of acknowledgements needed for a write to count as successful, **R** the number of copies a read asks. When a write reaches W copies the client is told "done", and the remaining copies get the value a little later. Someone reading right after the write sees the old value if all R copies they ask are picked from those not yet updated:

$$P(\text{stale read}) = \frac{\binom{N-W}{R}}{\binom{N}{R}}$$

**Terms:**
- $N$: how many servers a record is copied to.
- $W$: the number of copies that must have the new value for the write to be acknowledged.
- $R$: the number of copies the read waits for; the read picks the newest of them.
- $\binom{a}{b}$: the number of ways to choose $b$ things out of $a$. The numerator counts the ways of choosing all R copies from the $N-W$ copies not yet updated; the denominator counts all ways of choosing R copies.

| N | W | R | R + W > N? | Stale read chance | Write failures tolerated | Read failures tolerated |
|---|---|---|---|---|---|---|
| 3 | 1 | 1 | no | 0.667 | 2 | 2 |
| 3 | 2 | 1 | no | 0.333 | 1 | 2 |
| 3 | 1 | 2 | no | 0.333 | 2 | 1 |
| 3 | 2 | 2 | yes | 0 | 1 | 1 |
| 3 | 3 | 1 | yes | 0 | 0 | 2 |
| 5 | 2 | 2 | no | 0.300 | 3 | 3 |
| 5 | 3 | 3 | yes | 0 | 2 | 2 |

**How to read the table:** When $R + W > N$, the read set and the write set must overlap in at least one copy and the stale read chance drops to zero; this is called a **quorum**. For N = 3 the common setting is W = 2, R = 2: even if one server fails, both reads and writes continue and the read sees the latest write. W = 1, R = 1 is the fastest and most fault-tolerant setting, but two thirds of reads right after a write can see the old value. The last two columns show the price of consistency: as W or R grows, that operation survives fewer server losses.

The stale read chance also falls over time, because the remaining copies get the value quickly. In a system where propagation to copies takes 50 ms on average, for N = 3, W = 1, R = 1, by time since the write:

| Time since the write | 0 ms | 10 ms | 50 ms | 100 ms | 200 ms |
|---|---|---|---|---|---|
| Stale read chance | 0.667 | 0.546 | 0.245 | 0.090 | 0.012 |

The formula is $\frac{2}{3} e^{-t/50}$: the chance of asking a copy not yet updated (2/3) times the chance that copy is still not updated after $t$ milliseconds. The simulation in the Python section gives the same values. That is exactly what "eventual consistency" means: the inconsistency window is real but short. Where users must see their own write immediately (posting a comment and refreshing the page), a **read-your-writes** guarantee or a quorum read is used; where a like count a few seconds old does not matter, W = 1, R = 1 gains speed and fault tolerance. Cassandra lets this be set separately for each query (tunable consistency).

### CAP and PACELC

The general name for this trade-off is the **CAP theorem**: during a network partition (P), a distributed system preserves either consistency (C) or availability (A), not both. **PACELC**, which also accounts for normal times outside a partition, is more useful: if there is a partition (P), the choice is between availability and consistency (A or C); else (E), between latency and consistency (L or C). With default settings Cassandra and DynamoDB are PA/EL (availability and low latency), while distributed SQL databases and HBase are PC/EC (consistency). Details are on the [CAP theorem](#cap) page.

**In short:** The partition key decides how load spreads and which question gets answered in one place; the replication setting (N, W, R) balances consistency against speed and fault tolerance. R + W > N guarantees that a read sees the latest write.

## B-tree and LSM-tree: how data is written to disk

Most databases use one of two basic storage structures, and the choice sets the balance between reads and writes.

| | B-tree | LSM-tree |
|---|---|---|
| How it works | Data in sorted pages on disk; an update changes the page in place | Writes collected in memory, written to disk as sorted immutable files, merged in the background |
| Writes | Random disk access, relatively slow | Sequential writes, very fast |
| Reads | One place to look, fast and predictable | May need to look in several files; sped up with Bloom filters |
| Background work | Little | Compaction uses disk and CPU continuously |
| Who uses it? | PostgreSQL, MySQL, Oracle, SQL Server, MongoDB (WiredTiger default) | Cassandra, ScyllaDB, HBase, Bigtable, RocksDB-based systems |

If write volume far exceeds reads (logs, sensors, locations) LSM-tree has the edge; if reads must have predictable speed, B-tree does.

## Modeling in NoSQL: questions first

In the relational model, entities and relationships are modeled first and queries are written later. In NoSQL, especially in wide-column and key-value databases, the order reverses:

1. **List the access patterns:** Which questions will the application ask, how often and with what speed expectation? For example "a restaurant's orders today, newest first", "a courier's locations in the last 30 minutes", "a user's open cart".
2. **Pick the partition key and sort order for each question:** Each question should be answerable in a single partition with a single sorted read.
3. **Duplicate data if needed:** If the same data will be read through two different questions, it is written in two different shapes. Keeping the repetition current is the application's responsibility.
4. **Check partition size and load:** A single partition should not grow without limit or pile up load; split it by date or salt if needed.

**Single-table design**, common in the DynamoDB community, aims to read related records in one query by keeping all of an application's entities in one table with composite keys. It is effective, but the design becomes harder to read and change; a new access pattern often means a new index or rewriting the data.

The hidden assumption of this approach is that the questions are known in advance and change little. NoSQL alone does not fit data on which analysts ask new questions every day; that is why operational data kept in NoSQL is usually also exported to a data warehouse or data lake for analysis.

## Transactions and consistency in NoSQL today

The common belief that NoSQL "has no transactions" is no longer quite right. Since 4.0 MongoDB supports multi-document ACID transactions; DynamoDB offers a transaction API covering several records; Cassandra provides **lightweight transactions** (Paxos based) for conditional updates within a single partition. In these systems, however, these features are usually slower, come with limits, and should not sit at the centre of the design. If multi-record consistency is central to the application, a relational or distributed SQL database is the more natural choice.

The reverse holds too: relational databases have taken on NoSQL's strengths. PostgreSQL offers document-like data with JSONB, vector search with pgvector, and time-series and graph queries through extensions. **Distributed SQL** databases such as CockroachDB, YugabyteDB and Spanner combine horizontal scaling with ACID and SQL. So today the choice is usually a choice of data model and access pattern, not "SQL or NoSQL".

## Which tool when?

| Situation | First thing to consider | Why? |
|---|---|---|
| Money, stock, reservations; several records being right together | Relational (PostgreSQL, MySQL) | ACID, constraints, joins |
| Cache, session, cart, counters, leaderboards | Key-value (Redis) | In-memory speed, ready-made data structures |
| Simple access that scales without limit with predictable latency, managed | Key-value/document (DynamoDB) | No servers to run, single-digit milliseconds by key |
| Nested data whose structure varies from record to record (catalog, menu, profile, content) | Document (MongoDB) or PostgreSQL JSONB | Flexible schema, the whole object in one read |
| Very high write volume, time-ordered events and measurements, multiple data centres | Wide-column (Cassandra, ScyllaDB) or time-series (TimescaleDB, InfluxDB) | LSM-tree, leaderless replication, range reads within a partition |
| Multi-step connection questions (fraud, recommendations, network analysis) | Graph (Neo4j, Neptune) | Following connections directly |
| Text search, relevance ranking | Search (Elasticsearch) | Inverted index |
| Embedding similarity search | Vector (pgvector, Milvus, Pinecone) | Approximate nearest neighbour indexes |
| Analysis summarizing millions of rows | Columnar data warehouse (BigQuery, Snowflake), Trino | NoSQL is not designed for analysis |

A good default in practice: with no clear reason otherwise, start with a relational database, and add the specialized database that solves a problem once you have measured that problem. The most common price of moving to NoSQL early is having to remodel the data when an unplanned question arrives, and having to enforce consistency by hand in application code.

## Pros and cons

| Kind | Pros | Cons | Typical use |
|---|---|---|---|
| **Key-value** | Fastest and simplest, easy horizontal scaling | No queries by value contents, no relationships | Cache, session, cart, counters |
| **Document** | Flexible schema, natural match with objects, indexes on fields | Weak relationships between documents, unbounded documents, schema discipline left to the application | Catalog, menu, content management, user profiles |
| **Wide-column** | Huge write volume, multiple data centres, sorted reads within a partition | Low query flexibility, query-first design required, hot partition risk | Event logs, IoT, messaging history, locations |
| **Graph** | Multi-step connection questions, path and community analysis | No advantage in bulk scans, hard to split large graphs | Fraud, recommendations, knowledge graphs, network management |
| **NoSQL in general** | Horizontal scale, availability, high speed for specific access, flexible schema | Limited joins and multi-record transactions, eventual consistency managed by the application, each tool's own language | Known and narrow access patterns, very large volume |

## Where do sources differ?

| Topic | One view | The other view | On this page |
|---|---|---|---|
| What does "NoSQL" mean? | Some sources define it as databases that do not use SQL | Most current sources read it as "not only SQL" and take the non-relational model as the defining trait; many NoSQL tools now offer SQL-like languages | The non-relational data model taken as the basis |
| Is NoSQL needed for scale? | Early writing presents NoSQL as the only path to large scale | Kleppmann and the rise of distributed SQL show that scale is independent of the model and relational systems can scale horizontally too | Choose by data model and access pattern |
| How useful is CAP? | Textbooks classify systems as CP or AP | Kleppmann and Abadi say CAP only talks about network partitions and that the latency–consistency trade-off in normal times (PACELC) matters more | Both given, with weight on PACELC |
| The name wide-column | Some sources call Cassandra "columnar" | Others stress it must not be confused with columnar analytical stores, since Cassandra is a partition-based row store | The distinction made explicitly |
| When to choose MongoDB? | Community sources count the flexible schema as a strong reason for new projects | Relational advocates say most data is actually relational and JSONB offers the flexibility inside a relational database | Relational suggested first unless the variable structure is clear |
| Single-table design | DynamoDB experts recommend one table as the best route for performance | Others argue for a table per entity for readability and openness to change | Both sides described, with the trade-off |

<!-- sim -->

## With Python

The code below verifies the page's four numerical examples: the stale read chance under quorum settings (formula and Monte Carlo, including the time-dependent version), the load spread for five partition keys, the growth of the customer document when orders are embedded, and the number of accounts reached step by step in a graph.

```python
import numpy as np
import pandas as pd
from math import comb
pd.set_option("display.width", 200)

# 1) Quorum: N replicas, a write is acknowledged once W replicas have it, a read asks R replicas.
#    Chance of seeing old data when reading right after a write (before the other replicas are updated):
#    The read is stale if all R replicas are picked from the N - W replicas not yet updated.
def stale_read(N, W, R):
    return comb(N - W, R) / comb(N, R) if R <= N - W else 0.0

rows = []
for N, W, R in [(3, 1, 1), (3, 2, 1), (3, 1, 2), (3, 2, 2), (3, 3, 1), (5, 1, 1), (5, 2, 2), (5, 3, 3)]:
    rows.append({"N": N, "W": W, "R": R, "R+W>N": R + W > N,
                     "stale read chance": round(stale_read(N, W, R), 3),
                     "write failures tolerated": N - W, "read failures tolerated": N - R})
print(pd.DataFrame(rows).to_string(index=False))

# Check with Monte Carlo: N=3, W=1, R=1
rng = np.random.default_rng(1)
N, W, R, trials = 3, 1, 1, 100_000
stale = 0
for _ in range(trials):
    fresh = set(rng.choice(N, W, replace=False))       # replicas that acknowledged the write
    asked = set(rng.choice(N, R, replace=False))       # replicas the read asks
    stale += len(fresh & asked) == 0
print("Monte Carlo N=3, W=1, R=1:", round(stale / trials, 3))

# Time dimension: propagation to the other replicas is exponentially distributed, mean 50 ms.
# Chance that a client reading t ms after the write sees old data (W=1, R=1, N=3)
def stale_at(t, N=3, W=1, R=1, mean=50, n=200_000):
    delay = rng.exponential(mean, size=(n, N - W))      # when the not-yet-updated replicas get the value
    is_fresh = np.concatenate([np.ones((n, W), bool), delay <= t], axis=1)
    pick = np.argsort(rng.random((n, N)), axis=1)[:, :R]
    return round(float(1 - np.take_along_axis(is_fresh, pick, axis=1).any(axis=1).mean()), 3)
for t in [0, 10, 50, 100, 200]:
    # formula: chance of asking a not-yet-updated replica (2/3) x chance it is still not updated, e^(-t/50)
    print(f"{t:>3} ms after the write: simulation {stale_at(t):.3f}, formula {2 / 3 * np.exp(-t / 50):.3f}")

# 2) Choosing the partition key: food delivery app, 120,000 orders a day, 12 partitions
n_part, n_ord, n_rest = 12, 120_000, 2_000
share = 1 / np.arange(1, n_rest + 1) ** 1.1             # a few chain restaurants take most of the orders
restaurant = rng.choice(n_rest, n_ord, p=share / share.sum())
hour = rng.choice(24, n_ord, p=(w := np.r_[np.full(11, 1), np.full(3, 8), np.full(5, 2), np.full(4, 9), [1]]) / w.sum())
order_id = np.arange(n_ord)
def h(x):                                                # simple hash: spread the value over partitions
    return (np.asarray(x, dtype=np.int64) * 2654435761 % 2**32) % n_part
options = {
    "order id": h(order_id),
    "restaurant id": h(restaurant),
    "restaurant id + salt (0-7)": h(restaurant * 8 + rng.integers(0, 8, n_ord)),   # write sharding
    "order hour": hour % n_part,                        # 24 hours -> 12 partitions: two hours per partition
    "date (one day)": np.zeros(n_ord, int),             # the same key all day
}
print("Order share of the largest restaurant:", round(float((restaurant == 0).mean()), 3))
load = pd.DataFrame({k: np.bincount(v, minlength=n_part) for k, v in options.items()})
peak = hour == np.bincount(hour).argmax()               # orders in the busiest hour
load_peak = pd.DataFrame({k: np.bincount(v[peak], minlength=n_part) for k, v in options.items()})
summary = pd.DataFrame({"whole day: busiest / mean": (load.max() / load.mean()).round(2),
                        "busiest hour: busiest / mean": (load_peak.max() / load_peak.mean()).round(2)})
print(summary)

# 3) Document modeling: embed the order lines or keep them in a separate collection (referencing)?
#    If all orders are embedded in a customer document, the document grows without limit.
line_bytes, order_bytes = 180, 400
for orders_per_year in [50, 500, 5000]:
    size = orders_per_year * (order_bytes + 3 * line_bytes)
    print(f"{orders_per_year} orders a year, 3 lines each: customer document {size / 1024:.0f} KB, after 5 years {5 * size / 1024**2:.2f} MB")

# 4) Graph query: "accounts sharing a device or phone with this account, and the ones they share with"
#    In a network with mean degree d, the number of nodes reached in k steps grows roughly like d^k.
G = {}
n_acc, d = 20_000, 4
edges = rng.integers(0, n_acc, size=(n_acc * d // 2, 2))
for a, b in edges:
    if a != b:
        G.setdefault(a, set()).add(b); G.setdefault(b, set()).add(a)
def neighbours(start, k):
    seen, frontier = {start}, {start}
    counts = []
    for _ in range(k):
        frontier = {y for x in frontier for y in G.get(x, ())} - seen
        seen |= frontier
        counts.append(len(frontier))
    return counts
sample = [neighbours(int(s), 4) for s in rng.choice(n_acc, 200, replace=False)]
print("New accounts reached per step (mean over 200 starts):", np.mean(sample, axis=0).round(1))
```

Output:

```
 N  W  R  R+W>N  stale read chance  write failures tolerated  read failures tolerated
 3  1  1  False              0.667                         2                        2
 3  2  1  False              0.333                         1                        2
 3  1  2  False              0.333                         2                        1
 3  2  2   True              0.000                         1                        1
 3  3  1   True              0.000                         0                        2
 5  1  1  False              0.800                         4                        4
 5  2  2  False              0.300                         3                        3
 5  3  3   True              0.000                         2                        2
Monte Carlo N=3, W=1, R=1: 0.666
  0 ms after the write: simulation 0.666, formula 0.667
 10 ms after the write: simulation 0.545, formula 0.546
 50 ms after the write: simulation 0.244, formula 0.245
100 ms after the write: simulation 0.091, formula 0.090
200 ms after the write: simulation 0.012, formula 0.012
Order share of the largest restaurant: 0.17
                            whole day: busiest / mean  busiest hour: busiest / mean
order id                                         1.00                          1.07
restaurant id                                    2.40                          2.36
restaurant id + salt (0-7)                       1.23                          1.25
order hour                                       1.47                         12.00
date (one day)                                  12.00                         12.00
50 orders a year, 3 lines each: customer document 46 KB, after 5 years 0.22 MB
500 orders a year, 3 lines each: customer document 459 KB, after 5 years 2.24 MB
5000 orders a year, 3 lines each: customer document 4590 KB, after 5 years 22.41 MB
New accounts reached per step (mean over 200 starts): [  4.   16.2  64.7 254.3]
```

How to read the output: the first table is the source of the table in the quorum section; the Monte Carlo result (0.666) agrees with the formula's 0.667, and in the time-dependent lines the simulation and the formula $\frac{2}{3}e^{-t/50}$ match to the third decimal. In the partition table, the gap between the two columns of the order hour row (1.47 against 12.00) stands out: the same key looks innocent or disastrous depending on the measurement window. The document size lines show the limits of the embedding decision, and the last line shows that the number of accounts reached in the graph roughly quadruples at each step.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Hot partition | One server constantly full, others idle; timeouts at busy hours | Re-pick the partition key (a high-cardinality, evenly spread field), add salts to big keys, split time-based keys into buckets |
| Documents or partitions that grow without limit | Writes slow down, the size limit is hit | Move unbounded lists to a separate document/table (referencing), split the partition by adding a date to the key |
| A question no one planned for | The query scans all the data and takes hours | Build a new table or secondary index for the new access pattern; export data to a warehouse for analytical questions |
| Eventual consistency surprises | Users cannot see their own write right away, counters do not add up | Quorum or a strong consistency level for critical reads, routing reads to the leader copy for read-your-writes |
| Denormalized copies drifting apart | The same restaurant's name differs between two tables | Update copies from one place via an event stream (CDC, message queue); settle the system of record |
| Mess in schemaless data | The same field under different names and types in different documents | Document validation rules, a schema in the application layer (e.g. data classes), a version field |
| NoSQL for money and stock | Double sales, lost updates | Move this data to a relational/distributed SQL database, or use the NoSQL tool's transaction features deliberately |
| Too many databases | A different tool per team; operations and monitoring load | Start with PostgreSQL features like JSONB, full-text search and pgvector; let a separate tool come with a measured need |
| Data loss in an in-memory database | Carts vanished when Redis restarted | Durability settings (snapshots and append-only log), replicas, or use it only for data whose loss is tolerable |

## Test yourself

<details><summary>1. On a news site every article carries different fields (some have video, some a gallery, some a poll) and the article page must open with one read. Which model fits and what should you watch for?</summary>

The document model: each article is a single document with its own structure and arrives in one read. What to watch for is not embedding comments, which can grow without limit, in the article document; comments should be kept in a separate collection with the article's id. PostgreSQL's JSONB column provides the same flexibility inside a relational table.
</details>

<details><summary>2. A Cassandra cluster with N = 3 replicas uses W = 1, R = 1. A user changes their profile photo and immediately refreshes the page. What can they see? Which setting prevents it, and at what cost?</summary>

If the read goes to one of the two copies that did not acknowledge the write, they see the old photo; right after the write this chance is 2/3. With W = 2, R = 2 (quorum), R + W > N and the read always sees the latest write. The cost is that every operation waits for two copies (higher latency) and that when two servers fail both reads and writes stop; with W = 1, R = 1, two failures are tolerated.
</details>

<details><summary>3. In an IoT system "date" was chosen as the partition key for sensor readings. What is the problem and how is it fixed?</summary>

All of the day's writes go to a single partition (hot partition); the other servers sit idle and the system's write capacity is capped at one server. The partition key becomes (sensor_id, date): load spreads across sensors and the question "a sensor's readings today" is still answered in one partition. For questions that scan all sensors together, the data is also exported to an analytical store.
</details>

<details><summary>4. Why is writing the same data to two different tables considered normal in a wide-column database but avoided in the relational model?</summary>

A wide-column database has no joins, and efficient reads are only possible by partition key; if data will be accessed two ways (say by courier and by region), each way needs its own table. The price of repetition (storage, keeping copies current) is paid for read speed. In the relational model, joins and indexes give access to the same data in different ways, so repetition is unnecessary and leads to anomalies.
</details>

<details><summary>5. Why does the question "find suspicious accounts at most 3 steps apart" get hard in a relational database?</summary>

Each step is a join of the link table with itself, and the number of accounts reached multiplies by about the mean degree at each step (4, 16, 65, 257 in the example). When the number of steps varies, the query must be written recursively and becomes expensive on large tables. A graph database keeps each node's neighbours directly, so it does only as much work as the nodes it reaches.
</details>

<details><summary>6. A startup wants to put all its data into a NoSQL database from day one "so it scales". What would you suggest?</summary>

Look first at the access patterns and the consistency needs. For data where consistency is critical, such as payments and orders, and for questions that are still unclear, a relational database (often PostgreSQL) is a safer start, and a single server is enough for most applications for longer than expected. When a specific need is measured (Redis for caching, Cassandra for high-volume events, Elasticsearch for search), the fitting tool is added.
</details>

<details><summary>7. In DynamoDB a record is limited to 400 KB. Why is embedding all of a customer's orders in the customer record a bad idea?</summary>

The number of orders grows without limit; with the example's assumptions, a customer placing 500 orders a year passes 400 KB within the first year. Even before the limit, every new order means rewriting a large record and reads get costlier. Orders should be kept as separate records in a layout that uses the customer id as the partition key and the order time as the sort key.
</details>

## Sources

- F. Chang et al., "Bigtable: A Distributed Storage System for Structured Data", OSDI 2006.
- G. DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007.
- M. Kleppmann, *Designing Data-Intensive Applications*, Chapters 2 (data models), 3 (storage), 5 (replication) and 6 (partitioning).
- P. J. Sadalage, M. Fowler, *NoSQL Distilled*.
- E. Brewer, "CAP Twelve Years Later: How the Rules Have Changed", IEEE Computer, 2012; D. Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design", IEEE Computer, 2012.
- Apache Cassandra, MongoDB, Amazon DynamoDB, Redis and Neo4j documentation (data models, consistency levels, size limits).

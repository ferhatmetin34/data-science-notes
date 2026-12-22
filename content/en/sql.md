## Why this topic?

A bank's customer, account and card transaction records, an e-commerce site's orders, a hospital's appointments: an organisation's most valuable data mostly lives in a **relational database**, in tables of rows and columns. **SQL** (Structured Query Language) is the common language for talking to this data and has been supported by nearly every database since the 1970s. This page does not teach SQL syntax; it focuses on the ideas behind it: why SQL works as "say what you want and let the system find how", how a query runs inside the database, why an index sometimes helps and sometimes does not, why NULL gives unexpected results, what each database tool is designed for, and what the core difference between SQL and NoSQL is.

**In short:** SQL is a declarative language that describes what is wanted from the data in tables; the database turns that description into the cheapest execution plan. Different databases speak the same language but are designed for different workloads.

## A declarative language: say what you want

In languages like Python we tell the computer what to do step by step: loop over this list, check this condition, append here. This is **imperative** programming. SQL is a **declarative** language: we only describe what the result should be ("the average spending of customers in Istanbul over the last three months"), and the database decides how to get there. Which table to read first, whether to use an index, which algorithm joins two tables: these are the job of the database's **query optimizer**, not of the person writing the query.

The theoretical root of this split is the **relational model** Codd proposed in 1970. In this model a table is a mathematical **relation**, a set of rows; rows have no order. Queries are compositions of **relational algebra** operations: choosing rows (selection), choosing columns (projection), combining tables (join), grouping (aggregation). These operations obey algebraic rules; for example, applying a filter before or after a join gives the same result. The optimizer uses these rules to compare thousands of plans that give the same result and picks the cheapest.

The order in which a query is written differs from the order in which it is logically processed, and much confusion in SQL comes from this:

<svg viewBox="0 0 460 150" width="100%" style="max-width:600px" role="img" aria-label="Logical processing order of a SQL query: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT">
<g font-size="12" text-anchor="middle" fill="currentColor">
<rect x="5" y="40" width="58" height="34" rx="6" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="34" y="62">FROM</text>
<rect x="70" y="40" width="58" height="34" rx="6" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="99" y="62">WHERE</text>
<rect x="135" y="40" width="64" height="34" rx="6" fill="#2f9e44" fill-opacity=".15" stroke="#2f9e44"/><text x="167" y="62">GROUP BY</text>
<rect x="206" y="40" width="60" height="34" rx="6" fill="#2f9e44" fill-opacity=".15" stroke="#2f9e44"/><text x="236" y="62">HAVING</text>
<rect x="273" y="40" width="58" height="34" rx="6" fill="#f08c00" fill-opacity=".15" stroke="#f08c00"/><text x="302" y="62">SELECT</text>
<rect x="338" y="40" width="64" height="34" rx="6" fill="#f08c00" fill-opacity=".15" stroke="#f08c00"/><text x="370" y="62">ORDER BY</text>
<rect x="409" y="40" width="46" height="34" rx="6" fill="#f08c00" fill-opacity=".15" stroke="#f08c00"/><text x="432" y="62">LIMIT</text>
<text x="66" y="100">take and filter rows</text><text x="201" y="100">group and filter groups</text><text x="370" y="100">compute columns, sort, cut</text>
<text x="230" y="25">logical order →</text>
<text x="230" y="135" font-size="11">This is why an alias given in SELECT cannot be used in WHERE: the column does not exist yet when WHERE runs.</text>
</g>
</svg>

This order is **logical**; the database may physically run the operations in any order and form as long as the result does not change.

**In short:** In SQL we describe the result and the optimizer chooses the route. Its root is the relational model, which sees a table as a set and a query as relational algebra operations; the logical processing order of a query differs from its written order.

## A query's journey: parser, optimizer, executor

When a query reaches the database it goes through three stages. The **parser** checks the text and turns it into a tree; it checks that the table and column names exist. The **optimizer** generates possible execution plans for that tree and estimates the cost of each. To do this it uses **statistics** such as table row counts, the number of distinct values in columns and value distributions. The **executor** runs the chosen plan.

The plan the optimizer chose can be seen as an **execution plan**: with `EXPLAIN` in PostgreSQL and SQLite, `EXPLAIN PLAN` in Oracle, `EXPLAIN` in Trino. A plan is a tree of operations: reading a table from start to end (**full table scan**) or through an index (**index scan**), a join algorithm to combine two tables, grouping and sorting.

Join algorithms are the invisible part of SQL that most determines performance. A **nested loop join** looks up matching rows in the second table for every row of the first; it is ideal when a small table is joined to a large table that has an index. A **hash join** builds an in-memory hash table from the small table and matches by reading the large table once; it is usually the best for joining two large tables on an equality condition. A **sort-merge join** sorts both tables by the join key and walks them side by side; it pays off if the tables are already sorted or the result is wanted sorted. The optimizer chooses between these using statistics; if the statistics are stale it chooses wrongly and the query suddenly slows down.

**In short:** A query passes through parser, optimizer and executor. The optimizer uses table statistics to choose the read method and the join algorithm (nested loop, hash, sort-merge); the execution plan shows these choices.

## Indexes: like a phone book

Without an index, finding a given customer in a table means reading every row. An **index** is a separate data structure that keeps a column's values sorted and points to where each value is in the table, like the alphabetical order of a phone book. The most common index in relational databases is the **B-tree** (in practice usually a B+ tree): each node is a disk page holding hundreds of keys, so the tree is very shallow. With 200 keys per node, a 3-level tree can address $200^3 = 8$ million rows.

**Worked example.** In a table of 1 million card transactions we look for one customer's 12 transactions. A disk page holds 100 rows, so the table is 10,000 pages. There is a 200-way B-tree index on the customer number.

<svg viewBox="0 0 460 190" width="100%" style="max-width:580px" role="img" aria-label="A three-level B-tree: walking down from the root to a leaf and on to the matching rows">
<g font-size="11" text-anchor="middle" fill="currentColor">
<rect x="180" y="10" width="100" height="30" rx="4" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="230" y="29">root: 0 … 50,000 …</text>
<rect x="40" y="70" width="110" height="30" rx="4" fill="none" stroke="currentColor" stroke-opacity=".5"/><text x="95" y="89">0 … 4,000 … 4,500</text>
<rect x="175" y="70" width="110" height="30" rx="4" fill="none" stroke="currentColor" stroke-opacity=".4"/><text x="230" y="89">…</text>
<rect x="310" y="70" width="110" height="30" rx="4" fill="none" stroke="currentColor" stroke-opacity=".4"/><text x="365" y="89">…</text>
<rect x="10" y="130" width="130" height="30" rx="4" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="75" y="149">leaf: 4,240 … 4,242 …</text>
<rect x="160" y="130" width="290" height="30" rx="4" fill="#2f9e44" fill-opacity=".12" stroke="#2f9e44"/><text x="305" y="149">table pages: the 12 rows of 4,242</text>
<line x1="210" y1="40" x2="110" y2="70" stroke="#1c7ed6" stroke-width="2"/><line x1="230" y1="40" x2="230" y2="70" stroke="currentColor" stroke-opacity=".3"/><line x1="250" y1="40" x2="350" y2="70" stroke="currentColor" stroke-opacity=".3"/>
<line x1="95" y1="100" x2="75" y2="130" stroke="#1c7ed6" stroke-width="2"/><line x1="140" y1="145" x2="160" y2="145" stroke="#2f9e44" stroke-width="2"/>
<text x="230" y="182">3 index pages + at most 12 table pages = at most 15 pages; full table scan: 10,000 pages</text>
</g>
</svg>

| step | what happens? | pages read |
|---|---|---|
| 1 | At the root, find which range 4,242 falls into | 1 |
| 2 | At the inner node, narrow the range | 1 |
| 3 | At the leaf, find the addresses of 4,242's 12 rows | 1 |
| 4 | For each address, read the table page | at most 12 |
| **total** | | **at most 15** (full table scan: 10,000) |

In the SQLite experiment in the Python section this query takes tens of milliseconds without an index and about a hundredth of a millisecond with one: more than a thousand-fold speed-up.

An index is not always good. Its cost grows with the number of matching rows, because one table page is read per matching row, often from a random place on disk. If the query selects a large part of the table (for example the POS channel, 60% of transactions), reading the whole table in order is cheaper. In the experiment this query runs about 15% slower with the index than without it; the index slows things down here. Whether a column suits an index is decided by its **selectivity** (the share of rows a value selects). An index also has a write cost: every INSERT and UPDATE updates all the indexes as well as the table. So in write-heavy systems, indexing every column slows writes.

**In short:** A B-tree index finds rows by reading few pages through a sorted, shallow tree; it gives large gains for queries that select few rows, can be more expensive than a full table scan for queries that select much of the table, and raises the cost of every write.

## NULL and three-valued logic

In SQL, **NULL** means "no value" or "unknown", and it is not zero or an empty string. Any comparison with an unknown is itself unknown: `gelir = NULL` is neither true nor false but **UNKNOWN**. SQL therefore uses **three-valued logic** (TRUE, FALSE, UNKNOWN), and WHERE returns only rows whose condition is TRUE.

| expression | result | reading |
|---|---|---|
| `NULL = NULL` | UNKNOWN | Whether two unknowns are equal cannot be known; use `IS NULL` to look for NULL |
| `TRUE AND UNKNOWN` | UNKNOWN | One unknown leaves the result undetermined |
| `FALSE AND UNKNOWN` | FALSE | If one is false the result is false whatever the other is |
| `TRUE OR UNKNOWN` | TRUE | If one is true the result is true |
| `NOT UNKNOWN` | UNKNOWN | The opposite of unknown is unknown |

These rules have three important practical consequences. First, aggregate functions skip NULLs: `AVG(gelir)` is the average over customers whose income is known, not counting unknown incomes as zero. Three of the five customers in the experiment have a known income; `AVG` gives 55, while dividing the sum by the number of all customers gives 33. Which is right depends on the question, and this difference is a common mistake in reports. Second, the condition `sehir <> 'İstanbul'` does not return the customer whose city is NULL; "outside Istanbul" and "known not to be in Istanbul" are not the same. Third, the sneakiest trap is `NOT IN`: if the subquery result contains a single NULL, `x NOT IN (...)` can never be TRUE for any row and the query returns nothing. In the experiment, since the blacklist contains a NULL, `NOT IN` returns 0 rows while `NOT EXISTS`, expressing the same logic, returns 4.

**In short:** NULL means unknown and comparisons with it give UNKNOWN; aggregate functions skip NULLs, inequality conditions leave NULL rows out, and a single NULL in a subquery empties `NOT IN`.

### Searching text with LIKE

When you want to search a column for a **pattern** rather than an exact match, use `LIKE`. There are two wildcards: `%` means "any number of characters (including none)" and `_` means "exactly one character". `LIKE` always goes inside `WHERE`, together with a column.

Example table `Customers`, column `name`: Ali, Ayşe, Selin, Fatma, Deniz, Burak, Arda.

| Query | Meaning | Result |
|---|---|---|
| `WHERE name LIKE 'A%'` | starts with A | Ali, Ayşe, Arda |
| `WHERE name LIKE '%a'` | ends with a | Fatma, Arda |
| `WHERE name LIKE '%e%'` | contains e | Ayşe, Selin, Deniz |
| `WHERE name LIKE '_e%'` | second letter is e | Selin, Deniz |
| `WHERE name LIKE '[ASF]%'` | starts with A, S or F (SQL Server) | Ali, Ayşe, Arda, Selin, Fatma |
| `WHERE name LIKE '[A-F]%'` | starts with a letter from A to F (SQL Server) | Ali, Ayşe, Arda, Fatma, Deniz, Burak |

```sql
SELECT name FROM Customers WHERE name LIKE 'A%';     -- correct
-- SELECT name FROM Customers LIKE 'A%';             -- wrong: WHERE and the column name are missing
```

Three things to watch:

- **Square brackets don't work everywhere.** `[ASF]` and `[A-F]` are specific to SQL Server. In PostgreSQL the same job is done with `name ~ '^[ASF]'` (a regular expression) or `name SIMILAR TO '[ASF]%'`.
- **Upper and lower case:** in PostgreSQL `LIKE` is case-sensitive and `ILIKE` is not. In MySQL and SQL Server the result depends on the column's collation.
- **Speed:** a pattern with a fixed start such as `'A%'` can use an index, because the place of the names starting with A in the phone book is known. A pattern starting with a wildcard such as `'%a'` or `'%e%'` reads every row one by one (full table scan). On large tables, full-text search is used for such searches.

## GROUP BY and window functions

Two constructs solve most analytical questions in SQL. **GROUP BY** splits rows into groups and returns **one row** per group: number of transactions and average amount per channel, for instance. A **window function** computes over a group (a window) but **keeps the rows**: writing next to each transaction that customer's average spending, or the transaction's rank among the customer's transactions. The clause `OVER (PARTITION BY ... ORDER BY ...)` defines the window: `PARTITION BY` sets which rows are considered together, `ORDER BY` the order within the window.

This difference matters in analytical work. "Each customer's 3 largest transactions", "change from the previous month" (LAG), "running total" and "how far a customer's spending deviates from their own average" are written in a single query with window functions; with GROUP BY you must join the result back to the original table. In the experiment GROUP BY reduces 1 million rows to 3; the window function keeps every transaction of the customer and adds the customer average (283.0) and the rank next to it.

**In short:** GROUP BY collapses groups to one row; a window function does the same computation while keeping the rows, and solves ranking, comparisons with the previous period and running totals in a single query.

## Which database tool for what?

Although they all speak SQL, databases are designed for two main workloads. **OLTP** (online transaction processing) systems handle many small reads and writes at once, safely: recording a card transaction, updating a balance. **OLAP** (online analytical processing) systems run few but very large queries fast: a summary of all transactions of the last two years by channel and city. The storage side of this split, row-based versus column-based storage, is covered on the [OLTP and OLAP](#oltp-olap) page.

| tool | type | strength | limit | typical use |
|---|---|---|---|---|
| Oracle Database | Commercial OLTP (with analytical features) | Maturity, strong transactions and recovery, PL/SQL, widespread in banking | Licence cost, vertical scaling | Core banking, ERP |
| PostgreSQL | Open-source OLTP | Standards compliance, rich types (JSON, geographic data), extensions | Limited for very large analytical queries | Web applications, general purpose |
| MySQL, MariaDB | Open-source OLTP | Simple, fast reads, widely hosted | Advanced SQL features arrived later | Websites, e-commerce |
| Microsoft SQL Server | Commercial OLTP | Integration with Windows and the Microsoft ecosystem, T-SQL | Licence cost | Enterprise applications |
| SQLite | Embedded (serverless) | A single file, no installation | One writer at a time | Mobile apps, tests, local analysis |
| Trino, Presto | Distributed SQL query engine | Queries across sources (S3, Hive, Oracle) without moving data, MPP | No storage of its own, not for transactions | Analytics on a data lake ([Trino](#trino-mpp)) |
| Snowflake, BigQuery, Redshift | Cloud data warehouse | Columnar storage, automatic scaling, separation of storage and compute | Cost per query, not for OLTP | Enterprise reporting and analytics |
| ClickHouse | Columnar OLAP | Very fast aggregation, real-time analytics | Limited for row updates and joins | Log and event analytics |
| DuckDB | Embedded columnar OLAP | No installation, queries Parquet and CSV directly, fast on a laptop | One machine | Local data analysis, notebooks |

The same SQL standard (ANSI SQL) underlies all these tools, but each speaks a **dialect**. The differences show up especially when moving queries from one database to another:

| topic | Oracle | Trino, Presto | PostgreSQL | watch out |
|---|---|---|---|---|
| First N rows | `FETCH FIRST n ROWS ONLY` (formerly `ROWNUM`) | `LIMIT n` | `LIMIT n` | `ROWNUM` is assigned before sorting, so using it with ORDER BY is misleading |
| Empty string | `''` counts as NULL | `''` is not NULL | `''` is not NULL | Migrated filters can return different row counts |
| Value in place of NULL | `NVL`, `COALESCE` | `COALESCE` | `COALESCE` | `COALESCE` is the portable one |
| Adding to dates | `ADD_MONTHS`, date + number | `date_add('month', 1, d)` | `d + INTERVAL '1 month'` | Month-end behaviour can differ |
| Integer division | `5/2 = 2.5` | `5/2 = 2` | `5/2 = 2` | Ratio calculations change silently |
| String concatenation | `\|\|`, `CONCAT` (2 arguments) | `\|\|`, `concat` | `\|\|`, `concat` | In Oracle `NULL \|\| 'a' = 'a'`, in the standard NULL |

**In short:** OLTP databases (Oracle, PostgreSQL, MySQL, SQL Server) are designed for many small, safe transactions; OLAP tools (Snowflake, BigQuery, ClickHouse, DuckDB) and query engines (Trino) for large analytical queries. They all speak SQL, but dialect differences, especially in NULL, division and date handling, can silently change results when queries are migrated.

## SQL and NoSQL: the core difference

**NoSQL** databases ("not only SQL") spread in the 2000s in response to two limits of relational databases: the need to fix the schema in advance and the difficulty of scaling horizontally beyond one server. NoSQL is not one technology but a family: **key-value** (Redis, DynamoDB), **document** (MongoDB), **wide-column** (Cassandra, HBase) and **graph** (Neo4j) databases. The details are on the [NoSQL](#nosql) page; here we summarise the core differences.

| dimension | Relational (SQL) | NoSQL |
|---|---|---|
| Data model | Tables, rows, columns; relationships through foreign keys and joins | Key-value pairs, JSON documents, wide columns or graphs |
| Schema | **Schema-on-write**: structure is defined in advance, non-conforming data is rejected | Mostly **schema-on-read**: each record can carry different fields |
| Querying | Standard, powerful SQL; joins, aggregation, complex queries | Product-specific APIs; joins usually weak or absent |
| Consistency | **ACID** transactions ([relational modeling](#iliskisel-model)) | Often relaxed consistency for scale (eventual consistency); some offer ACID |
| Scaling | Traditionally vertical (a stronger server) | Designed for horizontal scaling (more servers, sharding) |
| Best fit | Structured data with many relationships where consistency is critical (money, stock) | Very high volume, flexible structure, simple access patterns (sessions, catalogues, social networks) |

Today this split is not as sharp as it was. PostgreSQL can store and index JSON documents; MongoDB supports transactions; **NewSQL** databases such as Google Spanner and CockroachDB combine the relational model with horizontal scaling. The choice is usually not "which technology is better" but "what are the data's structure, access pattern and consistency needs".

**In short:** Relational databases offer a fixed schema, powerful SQL and ACID consistency; NoSQL databases give up some of these for a flexible schema and horizontal scaling. Relational databases stand out for data where consistency is critical, such as money and stock; NoSQL for very high-volume, flexibly structured data.

## Limitations and how to address them

- **The optimizer can choose a wrong plan.** Stale statistics or skewed value distributions lead to a wrong join or read method. *How to address:* Keep statistics up to date (`ANALYZE`, `DBMS_STATS` in Oracle), read the execution plan, rewrite the query if needed; use hints as a last resort.
- **The limit of vertical scaling.** A single server cannot go beyond a certain volume. *How to address:* Replication for reads, a separate data warehouse for analytics, sharding or distributed SQL databases if needed.
- **An inflexible schema.** Schema changes are painful for data whose structure changes often. *How to address:* JSON columns, schema migration tools, or document databases where suitable.
- **Dialect differences.** The same query can give different results in two databases. *How to address:* Portable functions (`COALESCE`, `CASE`), and comparing row counts and totals after migration.
- **NULL-related errors.** *How to address:* `NOT EXISTS` instead of `NOT IN`, handling NULLs explicitly in reports (`COALESCE`, `IS NULL` checks), documenting the difference between "unknown" and "zero".

## Where do the sources differ?

| Topic | Relational theory | Database textbooks | Books on data-intensive systems | Product documentation (Oracle, PostgreSQL, Trino) |
|---|---|---|---|---|
| What is a table? | A set; no row order, no duplicate rows | Theory and practice together; stresses that SQL allows duplicate rows (bags) | One data model option among others | A physical object: pages, segments |
| NULL | Date criticises NULL and three-valued logic | Explains three-valued logic with its rules | Briefly | Product-specific behaviour (empty strings in Oracle) |
| Focus | Logical model and consistency | Query processing and optimisation algorithms | Scale, replication, comparing SQL and NoSQL | Syntax, execution plans, settings |
| View of NoSQL | A defence of the relational model | A short chapter | A balanced discussion of which model suits which job | Their own product's features |

## Simulation: index or full table scan?

<!-- sim -->

A few things worth trying:

- With the defaults (1 million rows, 0.01% selected, table not ordered like the index) 100 rows match; the index costs 416 pages, the full table scan 10,000 pages. The optimizer picks the index.
- Raise the selected share to 1%: 10,000 rows match and the index cost rises to 40,212 pages; now the full table scan (10,000) is cheaper. With these settings the index loses its advantage beyond about 0.3%.
- Make the table ordered like the index (clustered): since matching rows sit next to each other, the crossover moves to 35.5%; even a query selecting 10% finishes in 3,012 pages with the index.
- Lower the cost of a random read to 1 (like an SSD): the crossover moves to 1%. The type of disk changes the optimizer's decision.

## In Python

We ran three experiments in SQLite: the execution plans and times of a selective and a non-selective query on a table of 1 million card transactions (`islem`), without and with an index; the effect of NULL and three-valued logic on aggregate functions, inequality conditions and `NOT IN` in a small customer table (`musteri`, with a blacklist table `kara_liste`); and the difference between GROUP BY and a window function. The aim of the code is not to teach syntax but to interpret the results.

```python
import sqlite3, time
import numpy as np, pandas as pd
pd.set_option("display.width", 120)
db = sqlite3.connect(":memory:"); rng = np.random.default_rng(16)

# 1) A table of 1 million card transactions: the same query without and with an index
n = 1_000_000
islem = pd.DataFrame({"islem_id": np.arange(n), "musteri_id": rng.integers(0, 100_000, n),
                      "tutar": np.round(rng.lognormal(5, 1, n), 2), "kanal": rng.choice(["POS", "ECOM", "ATM"], n, p=[.6, .3, .1])})
islem.to_sql("islem", db, index=False)
def measure(sql, repeat=5):
    plan = " | ".join(r[3] for r in db.execute("EXPLAIN QUERY PLAN " + sql))
    t = time.perf_counter()
    for _ in range(repeat): res = db.execute(sql).fetchall()
    return plan, round((time.perf_counter() - t) / repeat * 1000, 2), len(res)
queries = {"one customer (selective)": "SELECT * FROM islem WHERE musteri_id = 4242",
            "one channel (not selective)": "SELECT tutar FROM islem WHERE kanal = 'POS'"}
rows = []
for name, sql in queries.items(): rows.append([name, "no index", *measure(sql)])
db.execute("CREATE INDEX ix_musteri ON islem(musteri_id)"); db.execute("CREATE INDEX ix_kanal ON islem(kanal)"); db.execute("ANALYZE")
for name, sql in queries.items(): rows.append([name, "with index", *measure(sql)])
print(pd.DataFrame(rows, columns=["query", "state", "execution plan", "time (ms)", "rows returned"]).to_string(index=False))

# 2) NULL and three-valued logic: a small customer table
db.executescript("""
CREATE TABLE musteri(id INTEGER, sehir TEXT, gelir REAL);
INSERT INTO musteri VALUES (1,'İstanbul',40),(2,'Ankara',NULL),(3,NULL,55),(4,'İzmir',NULL),(5,'İstanbul',70);
CREATE TABLE kara_liste(sehir TEXT); INSERT INTO kara_liste VALUES ('Ankara'),(NULL);
""")
checks = {
    "COUNT(*)": "SELECT COUNT(*) FROM musteri",
    "COUNT(gelir)": "SELECT COUNT(gelir) FROM musteri",
    "AVG(gelir)": "SELECT AVG(gelir) FROM musteri",
    "SUM(gelir) / COUNT(*)": "SELECT SUM(gelir) * 1.0 / COUNT(*) FROM musteri",
    "rows with sehir = NULL": "SELECT COUNT(*) FROM musteri WHERE sehir = NULL",
    "rows with sehir IS NULL": "SELECT COUNT(*) FROM musteri WHERE sehir IS NULL",
    "rows with sehir <> 'İstanbul'": "SELECT COUNT(*) FROM musteri WHERE sehir <> 'İstanbul'",
    "rows NOT IN (blacklist)": "SELECT COUNT(*) FROM musteri WHERE sehir NOT IN (SELECT sehir FROM kara_liste)",
    "rows NOT EXISTS (blacklist)": "SELECT COUNT(*) FROM musteri m WHERE NOT EXISTS (SELECT 1 FROM kara_liste k WHERE k.sehir = m.sehir)"}
print(pd.DataFrame([[k, str(db.execute(v).fetchone()[0])] for k, v in checks.items()], columns=["expression", "result"]).to_string(index=False))

# 3) GROUP BY collapses rows, a window function keeps them
grouped = pd.read_sql("SELECT kanal, COUNT(*) AS adet, ROUND(AVG(tutar), 1) AS ort_tutar FROM islem GROUP BY kanal ORDER BY kanal", db)
windowed = pd.read_sql("""SELECT islem_id, musteri_id, tutar,
       ROUND(AVG(tutar) OVER (PARTITION BY musteri_id), 1) AS musteri_ort,
       RANK() OVER (PARTITION BY musteri_id ORDER BY tutar DESC) AS musteri_sira
FROM islem WHERE musteri_id = 4242 ORDER BY musteri_sira LIMIT 5""", db)
print(grouped.to_string(index=False)); print(windowed.to_string(index=False))
```

```text
                      query      state                                     execution plan  time (ms)  rows returned
   one customer (selective)   no index                                         SCAN islem      40.54             12
one channel (not selective)   no index                                         SCAN islem     315.52         600507
   one customer (selective) with index SEARCH islem USING INDEX ix_musteri (musteri_id=?)       0.03             12
one channel (not selective) with index        SEARCH islem USING INDEX ix_kanal (kanal=?)     364.99         600507
                   expression result
                     COUNT(*)      5
                 COUNT(gelir)      3
                   AVG(gelir)   55.0
        SUM(gelir) / COUNT(*)   33.0
       rows with sehir = NULL      0
      rows with sehir IS NULL      1
rows with sehir <> 'İstanbul'      2
      rows NOT IN (blacklist)      0
  rows NOT EXISTS (blacklist)      4
kanal   adet  ort_tutar
  ATM  99674      244.7
 ECOM 299819      244.7
  POS 600507      244.5
 islem_id  musteri_id  tutar  musteri_ort  musteri_sira
   853120        4242 799.76        283.0             1
   267420        4242 699.92        283.0             2
    86756        4242 620.24        283.0             3
   872822        4242 543.25        283.0             4
   630265        4242 296.77        283.0             5
```

What the results show (times vary by machine):

- **For a selective query the index is decisive.** Finding one customer's 12 transactions scans the whole table without an index (plan: SCAN) and takes tens of milliseconds; with the index the plan becomes SEARCH USING INDEX and the time drops well below a millisecond, a speed-up of more than a thousand-fold.
- **For a non-selective query the index does not help.** The POS channel makes up 60% of rows; with the index the query is slower than without it. SQLite's optimizer picks the index here, but the choice does not pay; an example that cost estimates are not always right.
- **NULL changes results.** `COUNT(*)` is 5, `COUNT(gelir)` 3; `AVG(gelir)` is 55, the sum divided by the customer count 33. `sehir = NULL` finds no rows, `IS NULL` finds one. `sehir <> 'İstanbul'` does not count the unknown city (2). Since the blacklist contains a NULL, `NOT IN` returns 0 rows and `NOT EXISTS` 4.
- **GROUP BY summarises, a window function enriches.** GROUP BY reduces 1 million rows to 3 channels; the window function keeps the customer's transactions and adds the customer average and rank next to them.

## Common problems and how to fix them

**The query was fast yesterday and is very slow today.** The data grew and the statistics went stale; the optimizer now picks a wrong plan. *Fix:* Compare execution plans and update statistics.

**There is an index but it is not used.** A function is applied to the column (`UPPER(ad) = ...`, `TRUNC(tarih) = ...`), there is a type conversion, or the query selects much of the table. *Fix:* Write the condition so the column stays bare, use a function-based index, or accept that the index does not suit that query.

**The row count exploded after a join.** The join key is not unique on one side and rows were multiplied. *Fix:* Check key uniqueness before the join and compare row counts before and after.

**An average or ratio differs from what was expected.** NULLs were silently skipped or integer division was used. *Fix:* Decide explicitly how NULLs are handled and convert to a decimal type before dividing.

**A query moved from Oracle to Trino gives a different result.** This is a dialect difference in empty strings, integer division or date functions. *Fix:* After migration, compare row counts, totals and NULL counts in both systems; scan for differences with a checklist like the table above.

## Test yourself

<details><summary>1. What does it mean in practice that SQL is declarative?</summary>

In the query we describe what the result is; decisions such as which table to read first, whether to use an index and which join algorithm to pick are made by the database's optimizer. The same query can run with different plans as the data grows or the statistics change.
</details>

<details><summary>2. Why can adding an index on a column slow some queries down?</summary>

With an index, one table page is read per matching row, often from a random location. If the query selects a large part of the table, these random reads cost more than reading the whole table in order. Every index also slows INSERT and UPDATE operations.
</details>

<details><summary>3. Why does `NOT IN` return no rows when the blacklist table contains a NULL?</summary>

`x NOT IN (a, NULL)` means `x <> a AND x <> NULL`. Since `x <> NULL` is always UNKNOWN, the condition is at best UNKNOWN and never TRUE; WHERE returns only TRUE rows. `NOT EXISTS` does not propagate the NULL this way.
</details>

<details><summary>4. We want each customer's total spending and each transaction's share of that total. GROUP BY or a window function?</summary>

A window function. GROUP BY returns one row per customer and loses the transactions; computing the share would require joining the result back to the transaction table. `SUM(tutar) OVER (PARTITION BY musteri_id)` writes the customer's total next to each transaction, and the share is computed on the same row.
</details>

<details><summary>5. A relational database is recommended for a bank's account balances and a key-value database for user session data. Why?</summary>

Balance updates need strict consistency: when two transactions change the same account at once, no money may be lost, which means ACID transactions. Session data is high-volume, short-lived data accessed by a simple key; no joins or complex queries are needed, and speed and horizontal scaling matter more.
</details>

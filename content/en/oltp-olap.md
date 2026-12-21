## Why this topic exists

A bank does two very different jobs on the same day. When a customer taps a card on a POS terminal, the system must read that card's balance, check the limit and record the transaction within a few milliseconds, while thousands of customers do the same at once. In the evening an analyst sums up all card transactions of the past year by city, channel and customer segment to prepare a campaign report. The first job consists of many small reads and writes, the second of a few but very large reads. These two workloads are so different that databases are designed differently for each.

**OLTP (online transaction processing)** is the workload that records applications' day-to-day transactions (card payments, orders, money transfers, record updates): each query touches a few rows, reads and writes are interleaved and consistency is critical. **OLAP (online analytical processing)** is the workload that analyses historical data: queries scan millions of rows but usually use only a few columns, data is mostly loaded in bulk and rarely updated. This page explains the difference between the two workloads, how it relates to whether data is stored on disk row by row or column by column, which database tools are designed for which job and which to choose when.

**In short:** OLTP records many small, consistent transactions, OLAP analyses large amounts of historical data; the workloads are so different that databases are designed differently for each.

## OLTP and OLAP: how the workloads differ

The table below compares the two workloads by their properties:

| Property | OLTP | OLAP |
|---|---|---|
| Typical question | "What is this card's balance, record the payment" | "What was total spending by channel last year?" |
| Rows touched per query | One to a few hundred | Millions to billions |
| Columns used | Almost every column of a record | A few out of hundreds |
| Reads and writes | Interleaved; many small writes every second | Mostly reads; data loaded in bulk |
| Concurrent users | Thousands of application requests | A few analysts and reports |
| Key measure | Latency (milliseconds) and consistency | Scan speed (GB per second) |
| Data | Current state | History accumulated over time |
| Schema design | Normalised, minimising repetition | Shaped for analysis, usually a star schema |

The most basic difference between the workloads is which "slice" of the data a query needs. OLTP wants a whole row: all of a customer's details, all fields of an order. OLAP wants a whole column: the amount of every transaction, the channel of every transaction. How data is laid out on disk decides which of these two slices can be read cheaply.

**In short:** OLTP wants all columns of a few rows, OLAP wants a few columns of many rows; this difference explains why laying data out on disk by row or by column matters.

## Row storage and the B-tree index

In **row-oriented storage** all columns of a row sit next to each other on disk and rows follow one another. The database reads the disk in fixed-size **pages** (usually 8 KB); a page holds dozens of rows. Oracle, PostgreSQL, MySQL and SQL Server use this layout by default.

To find a record without scanning the whole table, a **B-tree index** is used. A B-tree is a balanced tree in which keys are kept sorted, each node is a page and each node branches into hundreds of children. Finding a key means walking from the root down to a leaf, and the number of pages read is the height of the tree:

$$
h \approx \lceil \log_f N \rceil
$$

Terms:
- $N$: the number of rows (keys) in the table.
- $f$: the fan-out, how many children a node points to; since hundreds of keys fit in an 8 KB page, it is usually a few hundred.
- $h$: the height of the tree, the number of index pages read to find a record.

Because the base of the logarithm is large, the tree grows very slowly. With a fan-out of 500 a table of 1 million rows has 3 levels and a table of 1 billion rows only 4. Since the root and upper levels usually sit in memory, finding one record among a billion rows takes one or two disk reads. Once the record is found, all its columns are on the same page and come in a single read. Writes are cheap by the same logic: a new card transaction is added to a single page.

The weak side of this layout is analytical queries. The query "sum of all transaction amounts" needs only the amount column, but the amounts are scattered on disk among the other columns; reading the amounts means reading every page, and so every column.

**In short:** row storage keeps a row as a whole; with a B-tree index a record is found among billions of rows by reading a few pages and writes are cheap, but analytical queries scanning a few columns are forced to read all of them.

## Column storage

In **column-oriented storage** the values of each column sit separately and one after another on disk: first all amounts, then all channels, then all dates. A query reads only the columns it uses. Snowflake, BigQuery, Redshift, ClickHouse, DuckDB and Parquet and ORC files in data lakes use this layout. The strength of column storage comes from four mechanisms.

**Reading only the needed columns.** A query using 2 columns of a 200-column table reads about 1% of the data.

**Compression.** Values in the same column are of the same type and often similar. **Dictionary encoding** stores each value of a column with few distinct values as a small integer code: in a column with four channels (mobile, internet, branch, ATM) each value drops to 2 bits. **Run-length encoding (RLE)** stores repeated consecutive values as "value and repeat count"; in a sorted date column millions of rows shrink to a few thousand pairs. **Delta encoding** stores each value of a sorted number sequence as its difference from the previous one.

**Vectorised execution.** The query engine processes values not one by one but in blocks of thousands; the processor's cache and SIMD instructions are used much more efficiently.

**Skipping blocks.** The minimum and maximum value of each column block is stored; blocks that clearly cannot satisfy the condition are never read. This mechanism is explained with row groups on the [Trino and MPP](#trino-mpp) page.

The weak side of this layout is single-record operations. Fetching all of a customer's details means reading one value from a separate file or block for each column; adding a row means writing to each column file separately. Updating a single value in the middle of a compressed block can require rewriting the block. This is why columnar systems prefer bulk loading; they first collect writes arriving one by one in memory or in a row-based buffer and then convert them into column blocks in bulk.

**In short:** column storage keeps each column separately; it reads only the needed columns, compresses values of the same type very well, processes values in blocks and skips unneeded blocks. The price is that reading and writing a single record is expensive.

### Worked example: two queries, two layouts

Take a card transactions table with 10 million rows and 20 columns; each column is 8 bytes, so a row is 160 bytes and 51 rows fit in an 8 KB page. Assume the smallest unit read in the column store is a block of about 1 MB of one column. Let us compare two queries: fetching one transaction of a customer (OLTP) and summing two columns over all transactions (OLAP).

| Step | Row store | Column store (uncompressed) |
|---|---|---|
| Fetch one transaction: what is read? | 3 levels of the B-tree and the record's page | One block of each requested column |
| Fetch one transaction: amount | $4 \cdot 8 = 32$ KB | if 20 columns are requested, $20 \cdot 1$ MB $= 20$ MB |
| Sum of two columns: what is read? | Every page, every column | Only the two columns |
| Sum of two columns: amount | $\lceil 10^7 / 51 \rceil \cdot 8192$ bytes $\approx 1.6$ GB | $2 \cdot 10^7 \cdot 8$ bytes $= 160$ MB |

For a single record the row store reads about 640 times less; for the analytical query the column store reads 10 times less even without compression. With compression the gap grows further.

With code we wrote a transactions table of 1 million rows and 20 columns as a row-based text file (CSV) and as a columnar Parquet file. The CSV took 148.1 MB and the Parquet 86.7 MB. The two columns needed by the query "total amount by channel" take only 2.84 MB in Parquet, 1.92% of the CSV. How the columns compressed also matched the theory:

| Column | Content | Size in Parquet | Why? |
|---|---|---|---|
| date | Written sorted, consecutive repeated values | 0.01 MB | RLE and delta shrink millions of values to a few thousand entries |
| channel | 4 distinct values | 0.26 MB | Dictionary at 2 bits per value: $10^6 \cdot 2 / 8 = 0.25$ MB |
| branch | 200 distinct values | 1.01 MB | Dictionary at 8 bits per value: $10^6 \cdot 8 / 8 = 1$ MB |
| random number | Random between zero and one million | 5.18 MB | No pattern; compression gains little |

**In short:** the row store can read hundreds of times less when fetching a single record, the column store when scanning a few columns. How well a column compresses depends on its content: columns with few distinct values or sorted values compress very well, random ones poorly.

## How does data move from OLTP to OLAP?

In most organisations the two worlds live in separate systems. Applications write to the OLTP database; data is moved to the analytical system at regular intervals or continuously. Running analysis on the live OLTP database is both slow and slows down the system serving customers.

```mermaid
flowchart LR
    A["Applications: card, mobile, branch"] --> B["OLTP database (row-based): Oracle, PostgreSQL"]
    B -- "CDC or nightly batch load (ETL/ELT)" --> C["Analytical store (columnar): data warehouse or data lake"]
    C --> D["Reports, dashboards, ML models"]
```

Data is moved in two ways. In a **batch load (ETL/ELT)** data is copied at set intervals such as nightly; it is simple, but analytical data is always a few hours behind. **Change Data Capture (CDC)** reads the OLTP database's change log and moves each change to the analytical system almost immediately. Both routes will be covered in detail on the ETL and ingestion pages.

**HTAP (hybrid transactional/analytical processing)** aims to run both workloads in a single system. Most HTAP systems keep the same data in both row and column form: writes go to the row part, analytical queries read from the columnar copy, and the system keeps the two in sync. Oracle Database In-Memory, SQL Server's columnstore indexes, SingleStore and TiDB's TiFlash component use this approach. The benefit is that no separate pipeline is needed and analysis runs on current data; the price is extra memory and the complexity of keeping two formats in sync.

**In short:** OLTP data is usually moved by batch loads or CDC into a separate columnar analytical system; HTAP systems try to combine both in one system by keeping the same data in two formats.

## Tools and how they differ

The table below groups common tools by type. SQL is the shared query language of almost all of them; their differences lie not in how a query is written but in how data is stored, where it runs and which workload it is designed for.

| Type | Examples | Storage layout | Strength | Weakness | Typical use |
|---|---|---|---|---|---|
| Relational OLTP database | Oracle, PostgreSQL, MySQL, SQL Server | Row-based, B-tree index | Consistency (ACID), fast single-record reads and writes, mature tooling | Slow on large scans; scales on a single machine | Core banking systems, e-commerce orders, application databases |
| Cloud data warehouse | Snowflake, BigQuery, Amazon Redshift, Azure Synapse | Columnar, storage and compute separated | Managed service, large scans, many concurrent report users | Single-row updates are expensive; cost per query or per compute | Enterprise reporting, BI, analytical modelling |
| Real-time OLAP | ClickHouse, Apache Druid, Apache Pinot | Columnar, continuous ingestion | Sub-second analytical queries, high ingestion rates | Limited joins and updates | Live dashboards, log and event analysis, product analytics |
| Embedded analytical engine | DuckDB | Columnar, inside a single process | No setup; fast analysis on Parquet and CSV on a laptop | Single machine; not a multi-user server | A data scientist's local analysis, small and medium pipelines |
| Query engine over a data lake | Trino, Spark SQL, Amazon Athena | Stores no data; reads Parquet and ORC files | Cheap object storage, joining different sources | Performance depends on file layout and table format | Data lake analysis, federated queries |
| HTAP | Oracle In-Memory, SQL Server columnstore, SingleStore, TiDB | Row and column together | Transactions and analysis in one system, current data | Extra memory and complexity | Operational reporting, analysis on current data |
| NoSQL databases | MongoDB, Cassandra, Redis | Document, wide-column or key-value | Flexible schema, horizontal scaling, very high write rates | Limited joins and complex analysis | Covered on a separate page |

Watch out for the shared word "column". **Wide-column** NoSQL databases such as Cassandra and HBase are not columnar analytical stores: they group data by row key and are designed for single-record access. Columnar analytical storage and the wide-column data model are different things.

**In short:** row-based relational databases are used for OLTP; columnar data warehouses, real-time OLAP engines, DuckDB and data lake engines for analysis; HTAP combines the two. The tools differ not in how SQL is written but in storage layout and the workload they are designed for.

## Which one when?

The questions of the workload decide the right choice:

| Need | Choice | Why? |
|---|---|---|
| Thousands of small reads and writes per second, consistency required | Relational OLTP database | Row layout, B-tree index and transaction support |
| Reports summing millions of rows over a year of data | Columnar data warehouse or data lake | Only the needed columns are read and compressed |
| A live dashboard updated within seconds | Real-time OLAP (ClickHouse, Druid, Pinot) | Continuous ingestion and very fast aggregation |
| Analysing a few GB of files on a laptop | DuckDB | No setup, columnar and fast |
| Analysis that must be seconds rather than hours fresh | HTAP, or an analytical store fed by CDC | Transfer delay disappears or becomes very short |
| An occasional small report on the OLTP database | The same database, with a read replica if needed | Not worth the cost of a separate system |

As a rule, running analytical queries on the live OLTP database both slows the report and makes customer-facing transactions wait. Conversely, using a columnar data warehouse as an application's main database brings high latency and cost for single-record operations.

**In short:** choose row-based OLTP for small, consistent transactions, columnar analytical systems for large scans, and real-time OLAP or HTAP for live analysis; using one system for the other's job slows both down.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| "One size does not fit all" | Stonebraker and Çetintemel (2005) argued that separate engines for separate workloads are inevitable; HTAP systems and large database vendors argue both workloads can be combined in one system. | If data volume and latency needs are small, one system may be enough; at large scale, separate systems are often more predictable. |
| OLAP cubes or column stores? | Older sources describe OLAP with precomputed multidimensional cubes (MOLAP); modern sources say column stores have made cubes largely unnecessary. | Use precomputation only for very frequent, heavy aggregations (materialized views). |
| Normalisation | OLTP sources recommend a normalised schema minimising repetition; analytical sources recommend star schemas that reduce joins, or fully flattened wide tables. | Choose the schema for the workload; it is normal for the same data to have different schemas on the OLTP and OLAP sides. |
| Updates in column stores | Some sources consider columnar systems fit only for appends; Iceberg, Delta and modern data warehouses support row-level updates and deletes. | Look at how often updates happen; frequent single-row updates are still OLTP's job. |

**In short:** sources disagree on whether one system can carry both workloads, whether OLAP cubes are needed, schema design and how practical updates are in column stores.

Sources: Kleppmann, *Designing Data-Intensive Applications* (2017), chapter 3; Abadi, Boncz and Harizopoulos, "The Design and Implementation of Modern Column-Oriented Database Systems" (Foundations and Trends in Databases, 2013); Stonebraker and Çetintemel, "One Size Fits All: An Idea Whose Time Has Come and Gone" (ICDE 2005); Stonebraker et al., "C-Store: A Column-oriented DBMS" (VLDB 2005); Comer, "The Ubiquitous B-Tree" (ACM Computing Surveys, 1979); Kimball and Ross, *The Data Warehouse Toolkit*, 3rd edition (2013); Özcan et al., "Hybrid Transactional/Analytical Processing: A Survey" (SIGMOD 2017); Apache Parquet, DuckDB and ClickHouse documentation.

## Simulation: how much data does a query read?

In the simulation you can change the query type (single record or aggregation over all rows), the number of columns in the table and in the query, the number of rows and the columnar compression ratio, and see how much data each layout reads. The grids at the top show which cells are read, and the bars below show the amount read over the whole table.

<!-- sim -->

A few things worth trying:

- With the default settings (10 million rows, 20 columns, the query sums 2 columns, 3× compression) the row store reads 1.61 GB and the column store 53.3 MB; the gap is 30-fold. Dropping compression to 1 makes the column store read 160 MB and the gap falls to 10-fold; two thirds of the gap comes from compression.
- Raising the number of table columns to 200, the row store reads 16.38 GB while the column store still reads 53.3 MB; the gap rises to 307-fold. On wide tables the columnar advantage grows.
- When the query uses all 20 columns, the gap drops to 3-fold, just the compression gain.
- Switching the query type to a single record turns the table around: the row store reads 4 pages from the B-tree (about 33 KB), the column store reads 699 KB for 2 columns and falls 21-fold behind. If the query asks for 10 columns, the gap rises to 107-fold.

**In short:** the columnar gain grows as the share of columns the query uses shrinks and as compression rises; for single-record access the row layout wins, and the gap grows with the number of requested columns.

## With Python

The code below only verifies the numbers on the page. It computes B-tree depth, writes the same table as row-based (CSV) and columnar (Parquet) files and measures their sizes and the share a two-column query reads, compares how the columns compress and does the page calculation of the worked example.

```python
import io, math
import numpy as np, pandas as pd
import pyarrow as pa, pyarrow.parquet as pq, pyarrow.csv as pcsv

rng = np.random.default_rng(5)

# 1) B-tree depth: pages read to find one record among N rows ≈ log_f(N)
for N in [1e6, 1e9]:
    print(f"N={N:.0e}: levels with fan-out 500: {math.ceil(math.log(N, 500))}")

# 2) A transactions table with 20 columns and 1 million rows: row-based (CSV) and columnar (Parquet)
n = 1_000_000
table = pd.DataFrame({f"s{i}": rng.integers(0, 1_000_000, n) for i in range(16)})
table["branch"] = rng.choice([f"branch_{i:03d}" for i in range(200)], n)          # 200 distinct branches
table["channel"] = rng.choice(["mobile", "internet", "branch", "atm"], n, p=[.6, .2, .1, .1])
table["amount"] = rng.gamma(2, 150, n).round(2)
table["date"] = np.sort(rng.integers(20260101, 20261231, n))                 # written in time order
t = pa.Table.from_pandas(table, preserve_index=False)
csv = io.BytesIO(); pcsv.write_csv(t, csv)
pqb = io.BytesIO(); pq.write_table(t, pqb, compression="snappy"); pqb.seek(0)
md = pq.ParquetFile(pqb).metadata
size = {md.schema.column(c).name: sum(md.row_group(g).column(c).total_compressed_size for g in range(md.num_row_groups))
         for c in range(md.num_columns)}
print("CSV (row-based) total MB:", round(csv.tell() / 1e6, 1), "| Parquet total MB:", round(sum(size.values()) / 1e6, 1))
# "total amount by channel" reads only 2 columns
two = size["channel"] + size["amount"]
print("channel + amount columns MB:", round(two / 1e6, 2), "| share read compared with CSV:", round(two / csv.tell(), 4))
print(pd.DataFrame({"column": ["s0 (random number)", "branch (200 values)", "channel (4 values)", "date (sorted)"],
                    "MB": [round(size[c] / 1e6, 2) for c in ["s0", "branch", "channel", "date"]]}).to_string(index=False))

# 3) Two query types with the page model (8 KB page, row of 20 columns x 8 bytes = 160 bytes)
page, row_bytes, col_bytes = 8192, 160, 8
rows_per_page = page // row_bytes
N = 10_000_000
print(pd.DataFrame([
    {"query": "one customer's record", "row_store_KB": (3 + 1) * 8, "column_store_KB": 20 * 1024},
    {"query": "sum of 2 columns (all rows)", "row_store_KB": round(N / rows_per_page * 8),
     "column_store_KB": round(2 * N * col_bytes / 1024)}]).to_string(index=False))
```

Output:

```
N=1e+06: levels with fan-out 500: 3
N=1e+09: levels with fan-out 500: 4
CSV (row-based) total MB: 148.1 | Parquet total MB: 86.7
channel + amount columns MB: 2.84 | share read compared with CSV: 0.0192
             column   MB
 s0 (random number) 5.18
branch (200 values) 1.01
 channel (4 values) 0.26
      date (sorted) 0.01
                      query  row_store_KB  column_store_KB
      one customer's record            32            20480
sum of 2 columns (all rows)       1568627           156250
```

The output confirms the numbers on the page: the B-tree has 3 levels for 1 million rows and 4 for 1 billion. The Parquet file is about 59% of the CSV, and the two-column query reads only 1.92% of the data. The column sizes match the theoretical values of dictionary encoding: the 4-value channel column takes 0.26 MB (theory 0.25 MB), the 200-value branch column 1.01 MB (theory 1 MB), and the sorted date column only 0.01 MB.

**In short:** the code shows with numbers why a columnar file reads only a few percent of the data for a query on a few columns, and which columns compress well and why.

## Common problems and how to fix them

- **The live application slows down when reports run.** Analytical queries run on the OLTP database and share resources with customer transactions. Move reports to a read replica or a separate analytical system, fed by CDC or batch loads.
- **Updating single rows in the data warehouse is very slow and expensive.** Columnar systems are not designed for single-row updates. Collect changes and apply them in bulk (MERGE); do single, frequent updates on the OLTP side.
- **A query on a column store still scans a lot of data.** The query asks for every column with `SELECT *`, or blocks cannot be skipped because data is not sorted by the filter column. Ask only for the columns you need, and partition and cluster the table by the frequently filtered column.
- **An analytical report shows data that is hours old.** Data is moved by a nightly batch load. If freshness is truly needed, consider continuous transfer with CDC or HTAP features; if not, state clearly in the report which moment the data reflects.
- **Compression gains less than expected.** Columns are random or high-cardinality and written unsorted. Write data sorted by frequently filtered or low-cardinality columns; leave low-cardinality text to dictionary encoding.
- **Analytical queries are slow on a wide-column NoSQL database.** Despite the name, wide-column databases are not columnar analytical stores; they are designed for single-key access. Move the data to a columnar system or Parquet for analysis.

**In short:** separating analytics from OLTP, bulk updates, asking only for needed columns, partitioning and clustering, CDC or HTAP depending on freshness needs, and the right sort order fix the common problems.

## Test yourself

<details><summary>1. Which workload do an online shop's "save the order" and "last year's sales by category" belong to? Which storage layout suits each?</summary>

Saving the order is OLTP: it touches a single record and must be fast and consistent; a row-based relational database suits it. Last year's sales by category is OLAP: it scans a few columns of millions of rows; a columnar data warehouse or data lake suits it.
</details>

<details><summary>2. In a B-tree with fan-out 300, how many levels are walked to find a record in a 50-million-row table?</summary>

$\lceil \log_{300}(5 \cdot 10^7) \rceil$: since $300^3 = 2.7 \cdot 10^7$ and $300^4 = 8.1 \cdot 10^9$, 4 levels. Because the upper levels sit in memory, usually one or two pages are read from disk.
</details>

<details><summary>3. In a 100-column table a query uses 4 columns and the column store compresses 4-fold. About what share of the data does the column store read compared with the row store?</summary>

If columns are equal in size, $4/100 = 4\%$, and with 4-fold compression $4\%/4 = 1\%$; about 100 times less.
</details>

<details><summary>4. About how much space does a "channel" column with four distinct values take for 10 million rows with dictionary encoding?</summary>

Four values are coded with 2 bits: $10^7 \cdot 2 / 8 = 2.5 \cdot 10^6$ bytes, about 2.5 MB. Stored as text, the same column would take a few bytes per value, tens of MB. The dictionary itself (four words) is negligible.
</details>

<details><summary>5. A team wants to use Cassandra for analytical queries because they heard it is "column-oriented". What do you say?</summary>

Cassandra is a wide-column database; it groups data by row key and is designed for single-key access and high write rates. Columnar analytical storage is something else. For large scans and aggregations the data should be moved to a data warehouse, an OLAP engine such as ClickHouse, or Parquet files.
</details>

<details><summary>6. A bank's risk team wants to analyse intraday transactions with at most a few minutes of delay. What are the options?</summary>

Continuously reading the OLTP database's change log with CDC and moving it to an analytical system (a data warehouse or a real-time OLAP engine such as ClickHouse), or using HTAP features such as Oracle In-Memory or SQL Server columnstore. A nightly batch load cannot meet this delay, and running the analysis directly on the live OLTP database would slow down customer transactions.
</details>

## Why this topic exists

In a data pipeline, data constantly moves from one place to another: an application writes events to a message queue, a job reads them and dumps them into files, a query engine scans those files, and model training loads them into memory. At every step data is written and read in some **format**. The choice of format decides far more than it seems: how much space the file takes, how much a query reads from disk, whether numbers stay numbers and dates stay dates, and whether old programs keep working when a column is added tomorrow.

This page compares the four most common formats (CSV, JSON, Avro, Parquet) and their close relatives (Protobuf, ORC). It explains what is inside each format, how compression works, how Parquet reads only the data it needs, and what breaks and what does not when the schema changes. The examples were measured on 200,000 trip records from a bike sharing system. The general logic of row and column storage is on the [OLTP vs OLAP](#oltp-olap) page, and table formats such as Iceberg and Delta Lake, which turn Parquet files into tables, are on the [Lakehouse](#lakehouse) page.

## Four questions that separate formats

Each format can be described with four questions:

- **Text or binary?** Text formats (CSV, JSON) can be opened and read in an editor but store numbers and dates as strings of characters; they take space and must be parsed again when read. Binary formats (Avro, Parquet, Protobuf) store numbers in the form the machine uses, tightly packed.
- **Row or column?** Row-based formats (CSV, JSON, Avro) write all fields of a record side by side; writing and reading a record as a whole is easy. Column-based formats (Parquet, ORC) write all values of a column side by side; reading a few columns over millions of rows and compressing values of the same type is easy.
- **Where is the schema?** CSV has no schema (at most a header row); JSON repeats field names in every record but types are vague. Avro and Parquet carry the schema inside the file; the reading program knows every column's name and type.
- **Splittable?** Whether a large file can be read in pieces by several processors. Plain CSV and JSON Lines can be split at line boundaries, but a gzip-compressed CSV has to be read from start to end as one piece. Avro and Parquet can be split even when compressed, thanks to the blocks inside them.

| Format | Text/binary | Layout | Schema | Splittable when compressed | Typical use |
|---|---|---|---|---|---|
| **CSV** | text | row | none | no (with gzip) | Small files opened by hand, simple transfer between systems, Excel |
| **JSON / JSON Lines** | text | row | implicit (field names in every record) | no (with gzip) | APIs, logs, nested events |
| **Avro** | binary | row | at the start of the file, required | yes | Kafka messages, streaming data, raw data layer, records whose schema changes |
| **Protobuf** | binary | row (single message) | in a separate `.proto` file | (not a file format) | Communication between services (gRPC), messages |
| **Parquet** | binary | column | at the end of the file (footer) | yes | Data lake, analytical queries, ML training data |
| **ORC** | binary | column | at the end of the file | yes | The Hive and Hadoop ecosystem |

**In short:** Text formats are readable but large and untyped; row-based binary formats (Avro) suit record-by-record writing and streaming, column-based binary formats (Parquet) suit analysis.

## Comparing by measurement: the same data, nine ways

200,000 bike trips (trip id, start time, station, duration, user type, electric or not, fare) were written in nine different ways. Sizes (measured in the Python section):

| Format | Size (MB) | vs CSV |
|---|---|---|
| CSV | 12.30 | 1.000 |
| CSV + gzip | 2.59 | 0.211 |
| JSON Lines | 29.30 | 2.382 |
| JSON Lines + gzip | 2.97 | 0.241 |
| Avro | 9.00 | 0.732 |
| Avro + deflate | 3.16 | 0.257 |
| Parquet (uncompressed) | 5.05 | 0.411 |
| Parquet + snappy | 3.91 | 0.318 |
| Parquet + zstd | 2.74 | 0.223 |

**How to read the table:** JSON Lines is the largest (2.4 times CSV), because it rewrites seven field names on every line and stores the time as a long string. Avro keeps the field names only once, in the schema, and writes numbers in binary, so it is smaller than CSV. Even uncompressed Parquet is 41% of CSV, because it puts a column's values side by side and applies encodings suited to their type (below). The row that looks surprising is CSV + gzip: it is slightly smaller than even Parquet + zstd. But size is not the only measure: compressed CSV has no types, cannot be split, and must be opened and parsed from start to end even when a single column is wanted. Parquet, as we will see below, can read only a small part of the file.

## CSV: the format everyone speaks that guarantees nothing

**CSV** (comma-separated values) writes each line as a record and each comma-separated value as a field. Because every tool can read it, it is the common language between systems. But "CSV" is not a single standard; it is a habit: the separator may be a comma, semicolon or tab, a value containing the separator needs quotes, and line endings and character encoding (UTF-8 or Windows-1254?) change from file to file.

Its biggest problem is that types are not in the file; the reading program guesses what each value is. Writing two rows and reading them back with pandas:

| Column | Written | Read back | What happened? |
|---|---|---|---|
| postal_code | "06100" | 6100 (int) | The leading zero is gone; the Ankara postal code is now invalid |
| phone | "05321112233" | 5321112233 (int) | The leading zero is gone, the phone turned into a number |
| amount | "1.250,50" | "1.250,50" (text) | The Turkish decimal format was not recognized as a number |
| date | "03/04/2026" | "03/04/2026" (text) | 3 April or 4 March? The file does not say |

Each of these problems can be solved by specifying types when reading, but that knowledge lives in the reader's head, not in the file. Identifiers, postal codes and phones should be written as text; amounts with a decimal point; dates in ISO 8601 form (2026-04-03).

**Strength:** Universal, human-readable, opens in Excel. **Weakness:** No schema or types, large, slow to parse, no column selection, cannot hold nested structure.

## JSON and JSON Lines

**JSON** writes each record as field name–value pairs and carries nested structures (lists, objects) naturally. It is the common language of APIs and web applications. Data files usually use **JSON Lines** (NDJSON): one independent JSON object per line. This way the file can be read line by line and new records appended at the end; one big JSON array cannot be processed without loading it whole into memory.

JSON's type system is limited: string, number, true/false, null, list and object. There is no date type (dates are written as strings), integers and decimals are not distinguished, and very large integers lose precision in some languages. Because field names repeat in every record it is large; in the measurement it came out 2.4 times CSV.

**Strength:** Nested data, flexibility, support in every language, readability. **Weakness:** Large, weak types, no schema; slow for analytical queries.

## Avro: schema'd, row-based, ready for change

**Avro** is a row-based binary format that came out of the Apache Hadoop project. Each file carries its schema, written in JSON, at the start; then records follow in binary, in blocks. Field names do not repeat in records; values are written in the order of the schema. So the reader must know the schema, and the schema is right there in the file.

```json
{"type": "record", "name": "Trip", "fields": [
  {"name": "trip_id", "type": "long"},
  {"name": "start", "type": {"type": "long", "logicalType": "timestamp-millis"}},
  {"name": "station", "type": "string"},
  {"name": "electric", "type": "boolean"},
  {"name": "helmet", "type": "boolean", "default": false}
]}
```

Avro's real strength is **schema evolution**: the writing program's schema and the reading program's schema may differ, and Avro matches them by defined rules (schema resolution). This is very valuable in streaming systems such as Kafka: when one service updates its message schema, the other services do not have to update at the same moment. In these systems schemas are usually kept in a central **schema registry**; each message carries a short id of the schema instead of the schema itself, and the registry checks whether a new schema version follows the compatibility rules.

**Protobuf** (Protocol Buffers) serves a similar purpose: the schema is defined in a separate `.proto` file, every field has a number, and messages are very small and fast. It is used mostly for communication between services (gRPC); it is more a message format than a file format.

**Strength:** Small and fast writes, suited to record-by-record streaming, clear schema evolution rules, splittable. **Weakness:** Not human-readable; being row-based, it reads the whole record in analytical queries.

## Parquet: a columnar format for analysis

**Parquet** is a column-based format designed for analytical workloads, and today it is the common language of data lakes, Spark, Trino, DuckDB and cloud data warehouses. A Parquet file's internal structure is layered:

```mermaid
flowchart TB
    F["Parquet file"] --> RG1["Row group 1<br/>50,000 rows"]
    F --> RG2["Row group 2"]
    F --> RGn["..."]
    F --> FT["Footer<br/>schema, min/max and null count<br/>for each row group and column"]
    RG1 --> C1["Column chunk: start"]
    RG1 --> C2["Column chunk: station"]
    RG1 --> C3["Column chunk: fare"]
    C2 --> P1["Pages<br/>dictionary + encoded values"]
```

**How to read the chart:** The file is first split into **row groups**; inside each row group, each column's values sit side by side in their own piece (**column chunk**); column chunks are split into small **pages**. The **footer** at the end of the file holds the schema and the **statistics** of every column in every row group (minimum and maximum value, null count). A reader first reads the footer and decides from there what it needs to read.

### Encoding and compression

Because a column's values sit side by side, Parquet applies **encodings** suited to their type, then adds a general-purpose compression (codec):

- **Dictionary encoding:** In columns with few distinct values, each value is written once to a dictionary and rows hold only its small number. The `station` column in the example has 150 distinct station names; the 200,000-row column takes only 0.20 MB with snappy.
- **Run-length encoding (RLE):** Consecutive repeated values are written as "value, how many times"; very effective in sorted or low-cardinality columns.
- **Delta encoding:** The differences between consecutive values are written; suited to increasing ids and timestamps.

General-purpose codecs trade speed against size:

| Codec | Compression ratio | Speed | Typical use |
|---|---|---|---|
| **snappy** | medium | very fast | Parquet's default in most tools; frequently read data |
| **zstd** | high | fast, adjustable level | Where storage cost matters; increasingly the new default |
| **gzip / deflate** | high | slow | Compatibility with old systems, archives |
| **lz4** | low–medium | fastest | Streams where latency is critical |

In the measurement Parquet + zstd came out 30% smaller than Parquet + snappy (2.74 MB against 3.91 MB).

### Reading only what is needed: projection and predicate pushdown

Parquet's big advantage is that it never reads data the query does not need. There are two ways.

**Projection (column selection):** If the query wants only the `station` and `fare` columns, the reader reads only those columns' chunks. In the example file all columns take 3.91 MB and these two columns 0.68 MB: less than a fifth of the file.

**Predicate pushdown (row group skipping):** If the query has a filter ("25 June onwards"), the reader looks at the min/max statistics in the footer and skips row groups with no values in that range. For this to work, data must be written sorted or clustered by the filter column:

| Row order in the file | Row groups to read |
|---|---|
| Sorted by time | 1 of 4 |
| Shuffled | 4 of 4 |

In the sorted file each row group covers about a week, and all but the last week are skipped. In the shuffled file every row group contains rows from every day of the month, so its min/max range always overlaps the filter and no row group can be skipped. That is why sorting Parquet files by the most frequently filtered column when writing them (or splitting files into folders by that column, **partitioning**) pays off a lot. The simulation's first mode shows how these two effects work together.

**Row group size** is a trade-off: large row groups compress better and need less footer information; small row groups allow finer skipping. In tools like Spark the typical target is around 128 MB. Many small files, on the other hand, bring the cost of opening each one and reading its footer, and are one of the most common performance problems (**small files problem**).

**ORC** is a column-based format from the Hive ecosystem, very similar to Parquet (stripes, indexes, statistics). Today Parquet is more widespread in new projects.

**Strength:** Small, very fast for analytical queries, schema and types in the file, broad tool support. **Weakness:** Not suited to appending records (a file is written once and cannot be changed), and updating a single row means rewriting the file; table formats such as Iceberg and Delta Lake solve these problems.

**In short:** Parquet organizes data into row groups, column chunks and pages, skips unneeded row groups with the statistics in the footer and reads only the requested columns. Most of the gain comes from the query needing few columns and from data being written sorted by the filter column.

## Schema evolution: what breaks when the schema changes?

Data lives for years while its schema changes: a new field is added, a field removed, a number's type widened. Whether a schema change is safe is measured by two questions:

- **Backward compatibility:** Can a reader using the new schema read data written with the old schema? Needed so that an updated reporting job can read past files.
- **Forward compatibility:** Can a reader using the old schema read data written with the new schema? Needed so that consumers not yet updated keep working when the producing service is updated.
- **Full compatibility:** Both hold.

With Avro each change was tried in both directions (with fastavro in the Python section):

| Change | Backward (new reads old) | Forward (old reads new) | Full |
|---|---|---|---|
| Add field with default | yes | yes | yes |
| Add field without default | no | yes | no |
| Remove field with default | yes | yes | yes |
| Remove field without default | yes | no | no |
| Rename field (with alias) | yes | no | no |
| int → long | yes | no | no |
| int → string | no | no | no |
| Add enum value | yes | no | no |

**How to read the table:** One rule explains most of the table: a reader needs a default value for every field it expects but cannot find in the data, and it ignores fields that are in the data but that it does not expect. That is why **adding and removing fields that have defaults** is safe in both directions, and giving every new field a default is a good habit in schema design. For type changes only lossless widenings (int → long, float → double) are allowed, in one direction; conversions that change meaning (int → string) are automatic in neither direction. Renaming a field is really remove-and-add; an alias in the new schema recognizes the old name and keeps backward compatibility.

Other formats behave differently. CSV columns are matched by position or header, so adding a column in the middle can silently break old readers. In JSON, missing fields are left to the application's own checks. Parquet carries its own schema in every file; when files with different schemas are read together, tools can merge the schemas (schema merging), but changing a column's type or renaming it causes trouble with old files. Table formats such as Iceberg and Delta Lake track columns by id, making add, drop and rename safe without rewriting files.

**In short:** Give every new field a default, make sure a field has a default before removing it, and only ever widen types. Which direction you need (backward, forward) is decided by who gets updated first.

## Which format when?

| Situation | Fitting format | Why? |
|---|---|---|
| A small list from a business unit, output to open in Excel | CSV (UTF-8, ISO dates, decimal point) | Universal and readable |
| API responses, application logs, nested events | JSON / JSON Lines | Flexible structure, support in every language |
| Kafka messages, event streams between services, records whose schema changes | Avro (with a schema registry) or Protobuf | Small, fast, schema evolution rules |
| Analytical tables in a data lake, ML training data | Parquet (snappy or zstd) | Column selection, row group skipping, good compression |
| Data lake tables that are updated, deleted, and queried back in time | Parquet + Iceberg / Delta Lake | Transactions, schema evolution, time travel |
| Raw data layer (to keep the source as it arrived) | Avro or the source's own format + compression | Record-by-record writes, resilience to change |

## Pros and cons

| Format | Pros | Cons |
|---|---|---|
| **CSV** | Universal, readable, simple | No types or schema, locale problems, large, no column selection |
| **JSON Lines** | Nested structure, flexible, readable | The largest format, weak type system, slow for analysis |
| **Avro** | Schema in the file, clear evolution rules, record-by-record writes, splittable | Not readable, reads the whole row in analysis |
| **Parquet** | Small, column selection and row group skipping, types in the file | Not suited to appends and updates, small files problem |

## Where do sources differ?

| Topic | One view | The other view | On this page |
|---|---|---|---|
| Default codec | Many tools and sources recommend snappy for Parquet (speed) | Recent sources and some tools recommend zstd, noting better compression at similar speed | In the measurement zstd is 30% smaller; both described |
| Row group size | Spark and Parquet documentation recommend large row groups, 128 MB–1 GB | DuckDB and some query engines work well with smaller groups for finer skipping and parallelism | Described as a trade-off; choose by the reading engine |
| Avro or Protobuf? | Data engineering sources favour Avro (Kafka and Hadoop fit, schema in the file) | Service-oriented sources favour Protobuf (speed, gRPC, code generation) | Avro for data pipelines, Protobuf for service communication |
| Compatibility mode | Confluent schema registry uses backward mode by default | Some teams make full compatibility the default so producers and consumers can be updated independently | Choose by who gets updated first |
| The place of CSV | Some sources recommend removing CSV from pipelines entirely | Practical sources say it is unavoidable for exchange with outside systems and recommend using it with rules | Use at the edges, convert to a typed format inside |

<!-- sim -->

## With Python

The code below produces the page's measurements: the size of the same 200,000 rows in nine formats, how types are lost in CSV, column selection and row group skipping in Parquet, how old and new readers behave in Avro when a field is added, and the compatibility of eight schema changes in both directions. File sizes may vary slightly with library versions.

```python
import io, gzip, json, time, os, tempfile
import numpy as np
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq
import fastavro
pd.set_option("display.width", 200)

# Trip records of a bike sharing system: 200,000 rows
rng = np.random.default_rng(3)
n = 200_000
stations = np.array([f"Station {i:03d}" for i in range(150)])
df = pd.DataFrame({
    "trip_id": np.arange(n, dtype=np.int64),
    "start": pd.Timestamp("2026-06-01") + pd.to_timedelta(np.sort(rng.integers(0, 30 * 86400, n)), unit="s"),
    "station": stations[rng.integers(0, 150, n)],
    "duration_min": np.round(rng.gamma(2.0, 9.0, n), 1),
    "user_type": rng.choice(["member", "casual"], n, p=[0.7, 0.3]),
    "electric": rng.random(n) < 0.35,
    "fare": np.round(rng.gamma(2.0, 9.0, n) * 1.5, 2),
})

d = tempfile.mkdtemp()
def write_csv(p, gz=False):
    df.to_csv(p, index=False, compression="gzip" if gz else None)
def write_jsonl(p, gz=False):
    df.to_json(p, orient="records", lines=True, date_format="iso", force_ascii=False, compression="gzip" if gz else None)
schema = {"type": "record", "name": "Trip", "fields": [
    {"name": "trip_id", "type": "long"}, {"name": "start", "type": {"type": "long", "logicalType": "timestamp-millis"}},
    {"name": "station", "type": "string"}, {"name": "duration_min", "type": "double"}, {"name": "user_type", "type": "string"},
    {"name": "electric", "type": "boolean"}, {"name": "fare", "type": "double"}]}
records = df.to_dict("records")
def write_avro(p, codec="null"):
    with open(p, "wb") as f:
        fastavro.writer(f, fastavro.parse_schema(schema), records, codec=codec)
table = pa.Table.from_pandas(df, preserve_index=False)
def write_parquet(p, codec):
    pq.write_table(table, p, compression=codec, row_group_size=50_000)

formats = [("CSV", "a.csv", lambda p: write_csv(p)), ("CSV + gzip", "a.csv.gz", lambda p: write_csv(p, True)),
           ("JSON Lines", "a.jsonl", lambda p: write_jsonl(p)), ("JSON Lines + gzip", "a.jsonl.gz", lambda p: write_jsonl(p, True)),
           ("Avro", "a.avro", lambda p: write_avro(p)), ("Avro + deflate", "b.avro", lambda p: write_avro(p, "deflate")),
           ("Parquet (uncompressed)", "a.parquet", lambda p: write_parquet(p, "none")),
           ("Parquet + snappy", "b.parquet", lambda p: write_parquet(p, "snappy")), ("Parquet + zstd", "c.parquet", lambda p: write_parquet(p, "zstd"))]
size = {}
for name, fname, f in formats:
    f(os.path.join(d, fname)); size[name] = os.path.getsize(os.path.join(d, fname)) / 1e6
res = pd.DataFrame({"size (MB)": size}).round(2)
res["vs CSV"] = (res["size (MB)"] / res.loc["CSV", "size (MB)"]).round(3)
print(res)

# 2) CSV's type problem: what is lost when the same rows are written and read back?
raw = pd.DataFrame({"postal_code": ["06100", "35220"], "phone": ["05321112233", "05332223344"],
                    "amount": ["1.250,50", "980,00"], "date": ["03/04/2026", "12/05/2026"]})
buf = io.StringIO(); raw.to_csv(buf, index=False); buf.seek(0)
back = pd.read_csv(buf)
print(back.dtypes.to_dict())
print(back.to_dict("records"))

# 3) Reading only what is needed from Parquet: column selection and row group skipping
pf = pq.ParquetFile(os.path.join(d, "b.parquet"))
print("row groups:", pf.num_row_groups, "| rows per row group:", pf.metadata.row_group(0).num_rows)
def column_bytes(cols):
    return sum(pf.metadata.row_group(i).column(j).total_compressed_size
               for i in range(pf.num_row_groups) for j in range(pf.metadata.num_columns)
               if pf.metadata.row_group(i).column(j).path_in_schema in cols) / 1e6
print(f"all columns {column_bytes(df.columns):.2f} MB | only station and fare {column_bytes(['station', 'fare']):.2f} MB")
# Filter: 25 June onwards. Because data was written sorted by time, the row groups' min/max statistics help
def groups_to_read(fname, col, threshold):
    m = pq.ParquetFile(fname).metadata; j = [m.schema.column(k).name for k in range(m.num_columns)].index(col)
    return sum(m.row_group(i).column(j).statistics.max >= threshold for i in range(m.num_row_groups)), m.num_row_groups
threshold = pd.Timestamp("2026-06-25")
shuffled = os.path.join(d, "shuffled.parquet")
pq.write_table(pa.Table.from_pandas(df.sample(frac=1, random_state=1), preserve_index=False), shuffled, row_group_size=50_000)
print("row groups to read in the sorted file:", groups_to_read(os.path.join(d, "b.parquet"), "start", threshold),
      "| in the shuffled file:", groups_to_read(shuffled, "start", threshold))

# 4) Schema evolution (Avro): the new schema version adds a field
old = {"type": "record", "name": "Trip", "fields": [{"name": "trip_id", "type": "long"}, {"name": "duration_min", "type": "double"}]}
new_with_default = {"type": "record", "name": "Trip", "fields": old["fields"] + [{"name": "helmet", "type": "boolean", "default": False}]}
new_no_default = {"type": "record", "name": "Trip", "fields": old["fields"] + [{"name": "helmet", "type": "boolean"}]}
old_data = io.BytesIO(); fastavro.writer(old_data, fastavro.parse_schema(old), [{"trip_id": 1, "duration_min": 12.5}])
def read(data, reader):
    data.seek(0)
    try:
        return list(fastavro.reader(data, reader_schema=fastavro.parse_schema(reader)))
    except Exception as e:
        return f"error: {type(e).__name__}"
print("old data, new schema (with default):", read(old_data, new_with_default))
print("old data, new schema (no default):", read(old_data, new_no_default))
new_data = io.BytesIO(); fastavro.writer(new_data, fastavro.parse_schema(new_with_default), [{"trip_id": 2, "duration_min": 8.0, "helmet": True}])
print("new data, old schema:", read(new_data, old))

# 5) Which schema change is compatible in which direction? Both directions are tried for each change:
#    backward = reading old data with the new schema, forward = reading new data with the old schema
def rec(fields): return {"type": "record", "name": "Y", "fields": fields}
enum3 = {"type": "enum", "name": "Kind", "symbols": ["member", "casual"]}
enum4 = {"type": "enum", "name": "Kind", "symbols": ["member", "casual", "corporate"]}
changes = {
    "add field with default": (rec([{"name": "a", "type": "int"}]), rec([{"name": "a", "type": "int"}, {"name": "b", "type": "int", "default": 0}]), {"a": 1}, {"a": 1, "b": 2}),
    "add field without default": (rec([{"name": "a", "type": "int"}]), rec([{"name": "a", "type": "int"}, {"name": "b", "type": "int"}]), {"a": 1}, {"a": 1, "b": 2}),
    "remove field with default": (rec([{"name": "a", "type": "int"}, {"name": "b", "type": "int", "default": 0}]), rec([{"name": "a", "type": "int"}]), {"a": 1, "b": 2}, {"a": 1}),
    "remove field without default": (rec([{"name": "a", "type": "int"}, {"name": "b", "type": "int"}]), rec([{"name": "a", "type": "int"}]), {"a": 1, "b": 2}, {"a": 1}),
    "rename field (with alias)": (rec([{"name": "a", "type": "int"}]), rec([{"name": "c", "type": "int", "aliases": ["a"]}]), {"a": 1}, {"c": 1}),
    "int -> long": (rec([{"name": "a", "type": "int"}]), rec([{"name": "a", "type": "long"}]), {"a": 1}, {"a": 1}),
    "int -> string": (rec([{"name": "a", "type": "int"}]), rec([{"name": "a", "type": "string"}]), {"a": 1}, {"a": "1"}),
    "add enum value": (rec([{"name": "a", "type": enum3}]), rec([{"name": "a", "type": enum4}]), {"a": "casual"}, {"a": "corporate"}),
}
def attempt(writer, reader, example):
    b = io.BytesIO(); fastavro.writer(b, fastavro.parse_schema(writer), [example]); b.seek(0)
    try:
        list(fastavro.reader(b, reader_schema=fastavro.parse_schema(reader))); return "yes"
    except Exception:
        return "no"
compat = {name: {"backward (new reads old)": attempt(o, n, eo), "forward (old reads new)": attempt(n, o, en)}
          for name, (o, n, eo, en) in changes.items()}
print(pd.DataFrame(compat).T)
```

Output:

```
                        size (MB)  vs CSV
CSV                         12.30   1.000
CSV + gzip                   2.59   0.211
JSON Lines                  29.30   2.382
JSON Lines + gzip            2.97   0.241
Avro                         9.00   0.732
Avro + deflate               3.16   0.257
Parquet (uncompressed)       5.05   0.411
Parquet + snappy             3.91   0.318
Parquet + zstd               2.74   0.223
{'postal_code': dtype('int64'), 'phone': dtype('int64'), 'amount': dtype('O'), 'date': dtype('O')}
[{'postal_code': 6100, 'phone': 5321112233, 'amount': '1.250,50', 'date': '03/04/2026'}, {'postal_code': 35220, 'phone': 5332223344, 'amount': '980,00', 'date': '12/05/2026'}]
row groups: 4 | rows per row group: 50000
all columns 3.91 MB | only station and fare 0.68 MB
row groups to read in the sorted file: (1, 4) | in the shuffled file: (4, 4)
old data, new schema (with default): [{'trip_id': 1, 'duration_min': 12.5, 'helmet': False}]
old data, new schema (no default): error: SchemaResolutionError
new data, old schema: [{'trip_id': 2, 'duration_min': 8.0}]
                             backward (new reads old) forward (old reads new)
add field with default                            yes                     yes
add field without default                          no                     yes
remove field with default                         yes                     yes
remove field without default                      yes                      no
rename field (with alias)                         yes                      no
int -> long                                       yes                      no
int -> string                                      no                      no
add enum value                                    yes                      no
```

How to read the output: the first table is the source of the size comparison. The second block shows the types read back from CSV: postal code and phone have turned into integers and their leading zeros are gone. The Parquet lines confirm that the file consists of 4 row groups, that two columns take less than a fifth of the whole file, and that only 1 row group is read for the filter in the sorted file. The Avro lines show that the new field with a default is filled with `False` in old data while the field without a default raises an error; the last table is the same as the one in the compatibility section.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Leading zeros lost in CSV | Postal codes, phones, customer numbers broken | Specify these columns as text when reading; move to a typed format where possible |
| Broken Turkish characters | "Ä°stasyon" instead of "İstasyon" | Write and read files as UTF-8; state the source's encoding (e.g. Windows-1254) explicitly |
| Decimal and date format confusion | "1.250,50" stays text, day and month swap | Use a decimal point and ISO 8601 dates; give the format explicitly when reading |
| One giant gzip CSV | The Spark job runs as a single task, no parallelism | Split the file into pieces or convert to a splittable format (Parquet, Avro) |
| Many small Parquet files | Most query time goes to opening files | Merge files (compaction), set a target file size when writing, use table formats' maintenance jobs |
| The whole file is read despite a filter | Row group skipping does not work | Sort data by the filter column or partition by it; make sure statistics are written |
| A schema change broke consumers | Old services cannot read new messages | Schema registry and compatibility checks; give new fields defaults, add a default before removing a field |
| Large integers corrupted in JSON | 19-digit ids change in the last digits | Write these fields as text or use a typed format |
| Updating one row in Parquet | The whole file has to be rewritten | Use a table format such as Iceberg, Delta Lake or Hudi |

## Test yourself

<details><summary>1. A team writes 50 GB of daily event data to the data lake as gzipped CSV, and analysts usually use 3 of the 40 columns. What would you suggest, and why?</summary>

Convert the data to Parquet (snappy or zstd). The analysts' queries then read only the chunks of 3 columns; with gzipped CSV every query has to open the file from start to end and parse every row. Parquet is also splittable, so it is read in parallel, and since types are in the file, type-guessing errors disappear. Adding partitioning and sorting by the most frequently filtered column (often the date) also brings row group skipping into play.
</details>

<details><summary>2. A field is to be added to an Avro schema, with consumers (readers) updated first and producers later. Which compatibility is needed, and how should the field be added?</summary>

Since readers are updated first, readers with the new schema will read data with the old schema for a while; that is backward compatibility. The new field should be added with a default value, otherwise the new reader cannot find the field in old data and fails. A field added with a default is also safe in the forward direction, so it does not matter in which order producers are updated.
</details>

<details><summary>3. Why might a "city = İzmir" filter not help row group skipping at all in a Parquet file?</summary>

If rows were not written sorted or clustered by city, every row group contains rows from many cities and the min/max range (e.g. "Adana"–"Zonguldak") always covers İzmir; no row group can be skipped. Sorting the data by city, partitioning by city, or using the Bloom filters some engines support can solve it.
</details>

<details><summary>4. Why did JSON Lines come out 2.4 times as large as CSV in the measurement, and why did the gap nearly vanish after gzip?</summary>

JSON Lines rewrites all field names and quotes on every line and stores the timestamp as a long string. These repetitions are exactly the patterns general-purpose compression catches best; gzip replaces the repeated field names with short back-references, so the compressed sizes come close (2.59 MB against 2.97 MB).
</details>

<details><summary>5. In which direction is changing a field's type from int to long safe? And from long to int?</summary>

When going from int to long, a reader with the new schema can read old int values as long (backward yes), but a reader with the old schema cannot read new long values because they may not fit in an int (forward no). Going from long to int reverses this: the old reader (expecting long) can read new int data by widening it, but the new reader cannot read old long data.
</details>

<details><summary>6. Name three benefits of using Avro and a schema registry instead of JSON for Kafka messages.</summary>

Messages are much smaller (field names do not repeat, values are written in binary); schemas are managed centrally and each new version is checked against compatibility rules before release, so breaking changes are caught before production; consumers know types and fields exactly, so date and number types are not left to guesswork.
</details>

## Sources

- Apache Parquet documentation, "File Format" (row group, column chunk, page, encodings, statistics).
- Apache Avro documentation, "Specification" (schema, schema resolution rules, logical types).
- M. Kleppmann, *Designing Data-Intensive Applications*, Chapter 4 (encoding and evolution) and Chapter 3 (column-oriented storage).
- J. Reis, M. Housley, *Fundamentals of Data Engineering*, chapters on serialization and storage formats.
- Confluent documentation, "Schema Evolution and Compatibility" (backward, forward, full modes).
- RFC 4180 (CSV) and ISO 8601 (date and time representation).

## Why does this matter?

Data scientists and data engineers both write Python. But the environment their code lives in is different:

| | Data science code | Data engineering code |
|---|---|---|
| Where does it run? | In a notebook, once, in front of you | On a server, every night, while nobody watches |
| Data size | Usually fits in memory | Often doesn't fit in memory |
| When it fails | You see the error and rerun the cell | If nobody sees it, missing data quietly piles up |
| Outside world | A CSV you have | APIs, databases, file systems, network outages |

So when writing Python for data engineering, these questions matter: **What happens if an outside system doesn't answer? What if the data doesn't fit in memory? What if the script is cut off halfway? If something breaks at 03:00, how will I know in the morning?**

> **In real life:** It's like the difference between cooking at home and running a restaurant kitchen. At home you make a dish once and taste it. In a restaurant the same dish must come out hundreds of times a day, made by different cooks, at the same quality, even when ingredients arrive late. That takes recipes, checklists and backup plans.

## 1. Pulling data from an API

Many data sources provide data through a **REST API**: payment providers, CRM systems, exchange rate services, weather services. In Python the most common tool is the `requests` library.

```python
import requests
r = requests.get("https://api.example.com/v1/payments",
                 params={"date": "2026-12-21"},
                 headers={"Authorization": "Bearer <token>"},
                 timeout=30)                 # without a timeout it can wait forever!
r.raise_for_status()                          # raise an error on 4xx/5xx
data = r.json()
```

### Pagination: data arrives page by page

APIs don't return thousands of records at once; they split them into pages. Three common methods:

| Method | How you ask | Plus | Minus |
|---|---|---|---|
| **Page number** | `?page=3&size=100` | Very simple | Records can be skipped or repeated while data changes |
| **Offset / limit** | `?offset=200&limit=100` | Simple | Same problem; slow at large offsets |
| **Cursor** | `?cursor=abc123` (comes in the previous answer) | Consistent even when data changes | You can't jump between pages |

**Hand-worked example.** The API has 2,350 payment records and returns 100 per page.

- How many requests? $\lceil 2{,}350 / 100 \rceil = \lceil 23.5 \rceil = $ **24 requests**. The last page has only 50 records.
- Offset of page 3: $(3 - 1) \times 100 = 200$. So records 201 to 300.
- If the API allows at most 60 requests a minute, 24 requests take at least about 23 seconds. 1 million records need 10,000 requests: at 60 a minute, about **167 minutes**. That's why, instead of pulling all data every night, only new and changed records are pulled (`?updated_since=2026-12-21`).

**Why does offset lose records?** Suppose records are sorted "newest first". You fetched page 1 (records 1-100). Right then, 5 new payments arrived and were added at the top of the list. Now when you ask for page 2 (offset 100), the 5 records that used to be at positions 96-100 have shifted to 101-105. You get those 5 records **twice**. If there had been deletions, you would get some records **never**. A cursor solves this: it says "give me what comes after the last record I saw".

### Rate limits and retries

APIs usually return two kinds of errors:

| Code | Meaning | Should you retry? |
|---|---|---|
| **429** Too Many Requests | You sent requests too fast | Yes, but wait (check the `Retry-After` header) |
| **500, 502, 503, 504** | Temporary problem on the server | Yes, with waiting |
| **400** Bad Request | Your request is wrong | No, fix the code |
| **401 / 403** | Authentication or permission problem | No, check the token or permissions |
| **404** Not Found | No such resource | No |

**Exponential backoff:** double the wait after each failed try. That way you don't wear out a struggling server even more.

**Hand-worked example.** First wait 1 second, at most 5 tries:

| Try | Result | Next wait |
|---|---|---|
| 1 | 503 | 1 s |
| 2 | 503 | 2 s |
| 3 | 503 | 4 s |
| 4 | 503 | 8 s |
| 5 | 200 ✓ | — |

Total waiting 1 + 2 + 4 + 8 = **15 seconds**. Hundreds of clients that all wait exactly the same time hit the server again in the same second as soon as it recovers. To avoid that, a little randomness (**jitter**) is added: for example a random time between 2 and 4 seconds instead of 4.

<!-- sim:apilab -->

## 2. Data that doesn't fit in memory: generators and chunks

**By hand: how much memory does a table take?** 50 million rows, 10 numeric columns, every number `float64` (8 bytes):

$$50{,}000{,}000 \times 10 \times 8 = 4{,}000{,}000{,}000 \text{ bytes} \approx 4 \text{ GB}$$

Text columns take much more space: in pandas each string is a separate Python object. Temporary copies are also made while reading. So it's normal for pandas to use several times the file size in memory when reading a CSV.

The fix is to process data **in pieces** (chunks):

```python
import pandas as pd

totals = {}
for chunk in pd.read_csv("payments_2026.csv", chunksize=500_000,
                         usecols=["city", "amount"],              # only the needed columns
                         dtype={"city": "category", "amount": "float32"}):
    for city, t in chunk.groupby("city", observed=True)["amount"].sum().items():
        totals[city] = totals.get(city, 0) + t
```

Three techniques are used together here:

- **`chunksize`**: the file is read in pieces of 500,000 rows; only one piece is in memory at a time.
- **`usecols`**: only 2 columns are read from a 40-column file.
- **`dtype`**: `float32` halves memory use; `category` takes far less space for repeated city names.

<!-- fig:chunkmem -->

**Generators:** Python functions that use `yield` produce values **one at a time** instead of putting the whole result in a list. They are ideal for reading API pages:

```python
def all_payments(session, url):
    cursor = None
    while True:
        answer = session.get(url, params={"cursor": cursor, "limit": 100}, timeout=30).json()
        yield from answer["data"]              # hand out records one by one
        cursor = answer.get("next_cursor")
        if not cursor:
            break

for payment in all_payments(session, URL):     # only one page is in memory at a time
    process(payment)
```

## 3. Logging instead of print

Nobody sees the `print` output of a script that runs at night. The `logging` module writes messages with a time and a level, to a file or a central system.

| Level | When? | Example |
|---|---|---|
| `DEBUG` | Detailed internals | "Requesting page 7, cursor=abc" |
| `INFO` | Normal flow | "Fetched 2,350 records, 24 requests, 31 seconds" |
| `WARNING` | Unexpected but can continue | "Got 503, retrying in 4 seconds" |
| `ERROR` | A job failed | "Page 12 could not be fetched in five tries" |
| `CRITICAL` | The system can't work | "Cannot connect to the database" |

```python
import logging
logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
                    handlers=[logging.FileHandler("pipeline.log"), logging.StreamHandler()])
log = logging.getLogger("payment_pipeline")
log.info("Started: date=%s", "2026-12-21")
```

Numbers should always go into the log: how many records arrived, how many were rejected, how long it took. If 2,350 records arrived yesterday and 12 today, that's a warning even if nothing failed.

## 4. Other parts of a robust pipeline

**Passwords in environment variables, not in code:**

```python
import os
TOKEN = os.environ["PAYMENT_API_TOKEN"]          # fails immediately and clearly if missing
```

**Idempotent writes:** if the script is cut off and rerun, the result must not be corrupted. Two simple rules:

- Write each day's data to its own file or partition (`payments/date=2026-12-21/`). A rerun only overwrites that day.
- Write to a temporary file first, rename it when done. A half-written file never looks "complete".

```python
import os, pandas as pd
tmp = "payments/date=2026-12-21/part.parquet.tmp"
df.to_parquet(tmp)
os.replace(tmp, tmp.removesuffix(".tmp"))        # one step: either fully happens or not at all
```

**Tests:** test transformation functions with small examples.

```python
def clean(df):
    return df.drop_duplicates("order_id").query("amount > 0")

def test_clean():
    df = pd.DataFrame({"order_id": [1, 1, 2], "amount": [100, 100, -50]})
    assert len(clean(df)) == 1                    # duplicate and refund are gone
```

## 5. pandas, Polars and DuckDB

There are three popular tools for processing tables on one machine:

| | pandas | Polars | DuckDB |
|---|---|---|---|
| Interface | Python DataFrame | Python DataFrame (a different API) | SQL (usable from Python too) |
| Speed | Medium; mostly a single core | Fast; uses all cores | Fast; uses all cores |
| Memory | Data must fit in memory | Bigger data with lazy mode and streaming | Can process data larger than memory by reading from disk |
| Ecosystem | The largest; every library supports it | Growing fast | Anyone who knows SQL can use it |
| Best at | Exploration, small and medium data, fitting with ML libraries | DataFrame work on big data | SQL analysis over Parquet and CSV files |

The same question with all three: **"total payments per city in 2026"**

```python
# pandas
import pandas as pd
df = pd.read_parquet("payments.parquet", columns=["city", "amount", "date"])
s1 = df[df.date.dt.year == 2026].groupby("city")["amount"].sum()

# Polars (lazy: builds a plan first, reads only the needed columns and rows)
import polars as pl
s2 = (pl.scan_parquet("payments.parquet")
        .filter(pl.col("date").dt.year() == 2026)
        .group_by("city").agg(pl.col("amount").sum())
        .collect())

# DuckDB (queries the file directly with SQL)
import duckdb
s3 = duckdb.sql("""
    SELECT city, SUM(amount) AS total
    FROM 'payments.parquet'
    WHERE year(date) = 2026
    GROUP BY city
""").df()
```

Which to choose? It depends on the team and the data size. For small and medium data, pandas is enough and the most familiar. Once data passes a few GB and pandas starts to slow down or fill memory, moving to Polars or DuckDB often brings a big gain with little code change. If the data doesn't fit on one machine at all, distributed systems like Spark are needed (Big data part).

## All together: a robust API fetch function

```python
import logging, os, random, time, requests

log = logging.getLogger("payment_pipeline")
RETRYABLE = {429, 500, 502, 503, 504}

def safe_get(session, url, params, max_tries=5):
    for attempt in range(1, max_tries + 1):
        try:
            r = session.get(url, params=params, timeout=30)
        except requests.ConnectionError as e:
            code, reason = None, str(e)
        else:
            if r.status_code == 200:
                return r.json()
            if r.status_code not in RETRYABLE:
                r.raise_for_status()                      # 400, 401, 404: don't retry, stop
            code, reason = r.status_code, r.text[:100]
        wait = float(r.headers.get("Retry-After", 0)) if code == 429 else 0
        wait = max(wait, 2 ** (attempt - 1) * random.uniform(0.5, 1.0))   # backoff + jitter
        log.warning("Attempt %d failed (%s), waiting %.1f s", attempt, code, wait)
        time.sleep(wait)
    raise RuntimeError(f"Could not fetch after {max_tries} tries: {url} {params}")

session = requests.Session()
session.headers["Authorization"] = f"Bearer {os.environ['PAYMENT_API_TOKEN']}"
```

## Problems and fixes

**1. The script hangs forever.**
- *Detect:* the job has been running for hours but no new lines reach the log.
- *Fix:* give every network request a `timeout`; also put a time limit on the whole job.
- *Example:* `requests.get(url)` was called without a timeout; the server kept the connection open without answering and the nightly job waited until morning.

**2. Silent data loss.**
- *Detect:* compare expected and received record counts (APIs often return `total_count`); monitor daily record counts.
- *Fix:* don't swallow errors (don't write `except: pass`); retry retryable errors, stop and alert on the rest.
- *Example:* 3 of 24 pages returned 503, the code caught the error and moved on; that day's report was 300 records short and nobody noticed.

**3. Memory overflows.**
- *Detect:* `MemoryError`, or the server killing the process ("Killed"); measure real usage with `df.info(memory_usage="deep")`.
- *Fix:* read in chunks, take only the needed columns, use suitable dtypes; switch to DuckDB or Polars if needed.
- *Example:* reading a 6 GB CSV with pandas went past 20 GB. With `usecols` and `category` it dropped to 3 GB.

**4. The API blocks you because of the rate limit.**
- *Detect:* lots of 429 answers; some APIs temporarily disable a key after repeated violations.
- *Fix:* space requests to the limit, respect the `Retry-After` header, increase the page size, fetch only changed data.
- *Example:* a script sending requests from 20 parallel threads exceeded the 60-per-minute limit in the first second and was blocked for an hour.

**5. The same data is loaded twice.**
- *Detect:* duplicates in a key that should be unique in the target.
- *Fix:* idempotent writes (rewrite the whole partition, or upsert on `order_id`); cursor pagination instead of offset.
- *Example:* the job was cut off and restarted, and added the first 10 pages to the table a second time.

## Common mistakes

- **Writing `except Exception: pass`.** The error disappears and missing data piles up.
- **Putting passwords in code.** The moment it reaches Git, consider it leaked.
- **Retrying every error.** Retrying a 401 or 400 doesn't help; it only makes the run longer.
- **Moving notebook code to production as is.** Split it into functions, write tests, add logging.

## Test yourself

<details><summary><b>1. There are 12,800 records and the API returns 250 per page. How many requests are needed? How many records are on the last page?</b></summary>

12,800 / 250 = 51.2, rounded up: **52 requests**. The first 51 pages hold 51 × 250 = 12,750 records; the last page has **50 records**.
</details>

<details><summary><b>2. With exponential backoff the first wait is 2 seconds. After 4 failed tries, how long has been spent waiting in total (no jitter)?</b></summary>

Waits are 2, 4, 8, 16 seconds. Total 2 + 4 + 8 + 16 = **30 seconds**.
</details>

<details><summary><b>3. A table has 20 million rows and 5 columns, all float64. How much memory do you save by making them all float32?</b></summary>

float64: 20,000,000 × 5 × 8 = 800 MB. float32: 20,000,000 × 5 × 4 = 400 MB. Memory is **halved**, from 800 MB to 400 MB. (The price: about 7 digits of precision; take care with money.)
</details>

## Why does this topic matter?

Once data lands raw in the warehouse or lakehouse, it has to be turned into usable tables: cleaned, joined, summarised. This work is usually done with **SQL**. But as hundreds of SQL files pile up, questions arise:

- Which query feeds from which table? If I change a table, what breaks?
- In what order should the queries run?
- How can I trust the numbers in this table? Does anyone test them?
- What exactly does the "revenue" column mean? Where is it documented?
- How do I try out a change before it reaches production?

Software engineers solved these problems years ago with version control, tests, code review and automated deployment. **Analytics engineering** brings those habits to data transformations written in SQL. **dbt (data build tool)** is the most widely used tool for the job.

> **In real life:** In a restaurant kitchen every dish has a recipe, and recipes build on each other: "tomato sauce" is used in many dishes. If the recipes aren't written down, nobody knows which dishes will taste wrong when the cook changes the sauce recipe. dbt is a written, interlinked recipe book for data transformations: each table is a recipe, it's clear which recipe builds on which, and every recipe has a taste check (a test).

## 1. What dbt is, and what it isn't

- dbt doesn't **move** data. Ingestion is other tools' job (see [Data ingestion](#ingestion)).
- dbt doesn't **run** queries itself. It compiles SQL and sends it to the warehouse (Snowflake, BigQuery, Databricks, Postgres, DuckDB...). The warehouse does the computing.
- dbt's job is the **T in ELT**: transforming data inside the warehouse with SQL, in an organised, tested and documented way.

A dbt project is made of SQL and YAML files in a git repository.

## 2. Models and ref(): dbt works out the dependencies

A dbt **model** is a `.sql` file containing a single `SELECT` query. The file name is the name of the table or view that will be created in the warehouse.

```sql
-- models/staging/stg_orders.sql
select
    id            as order_id,
    customer_id,
    cast(amount as numeric) / 100 as amount_tl,   -- kuruş to TL
    lower(status) as status,
    created_at
from {{ source('shop', 'orders') }}
```

```sql
-- models/marts/fct_orders.sql
select o.order_id, o.customer_id, c.city, o.amount_tl, o.created_at
from {{ ref('stg_orders') }} o
join {{ ref('stg_customers') }} c using (customer_id)
where o.status != 'cancelled'
```

The two key functions here:

- `source('shop', 'orders')`: points at a raw table. The list of sources is defined in a YAML file.
- `ref('stg_orders')`: points at another model.

By reading every `ref()` call, dbt works out the dependency graph between models itself: the **DAG** (directed acyclic graph). You don't write the order: since `fct_orders` refs `stg_orders`, dbt runs `stg_orders` first. `ref()` also picks the right schema for the environment: `dev_ayse.stg_orders` in development, `analytics.stg_orders` in production.

<!-- sim:dbtdag -->

**By hand (the project in the simulation):** the 8 models' run times add up to 2 + 1 + 1 + 3 + 4 + 2 + 1 + 3 = **17 minutes**. With one thread they all run in turn: 17 minutes. With 2 threads, models that don't depend on each other run at the same time and the time drops to **12 minutes**. That's the longest dependency chain (the critical path): `stg_orders` (2) → `int_order_payments` (3) → `fct_orders` (4) → `ml_churn_features` (3) = 2 + 3 + 4 + 3 = 12. Going up to 4 threads doesn't shorten it any further.

## 3. Layers: staging, intermediate, marts

dbt projects are usually organised in three layers. It's the same idea as the layers on the [Data warehouse](#dwh) page and bronze/silver/gold on the [Lakehouse](#lakehouse) page.

| layer | what it does | rule | example |
|---|---|---|---|
| staging (`stg_`) | one model per source table: renames, type casts, simple clean-up | one-to-one with a source; no joins | `stg_orders`: kuruş → TL, statuses lowercased |
| intermediate (`int_`) | in-between calculations, joins | only for other models to use | `int_order_payments`: orders and payments joined |
| marts (`fct_`, `dim_`) | tables served to users | named in business language, documented, tested | `fct_orders`, `dim_customers`, `mart_daily_revenue` |

**Why staging?** The raw table's `amount` is in kuruş. Convert it to TL once in staging, and the next 40 models always use the right unit. Do the conversion separately in each model, and someone will certainly forget.

## 4. Materializations: how will a model live in the warehouse?

A model's result can be stored in the warehouse in different ways:

| materialization | what happens | when |
|---|---|---|
| `view` | only the query is stored; recomputed on every read | light transformations, staging models |
| `table` | the table is rebuilt from scratch on every run | frequently read, medium-sized tables |
| `incremental` | the table is built the first time; afterwards only new/changed rows are added | big, ever-growing tables (events, orders) |
| `ephemeral` | never created in the warehouse; inlined as a CTE into models that use it | very small intermediate steps |

### Incremental models

```sql
-- models/marts/fct_events.sql
{{ config(materialized='incremental', unique_key='event_id') }}

select event_id, user_id, event_type, event_time
from {{ ref('stg_events') }}
{% if is_incremental() %}
  -- take only data after the last run, with a 3-day safety margin
  where event_time > (select max(event_time) - interval '3 days' from {{ this }})
{% endif %}
```

- On the first run, `is_incremental()` is false: all the data is processed.
- On later runs, only new events (plus a 3-day lookback window) are processed.
- Thanks to `unique_key`, rows that come back in the lookback window aren't duplicated; the existing row is updated (merge).

**By hand.** The `fct_events` table has 500 million rows, and 1 million rows are added per day.

- `table` materialization: 500 million rows are reprocessed every night.
- `incremental` (with a 3-day lookback): about 3 million rows are processed every night. That's **about 167 times** less data.

The cost: incremental models are more complex. If the logic changes, the table must be rebuilt with `dbt run --full-refresh` to fix history. Data arriving later than the lookback window is missed (late data is covered on the [ETL vs ELT](#etl-elt) page).

## 5. Tests: why should I trust the numbers?

In dbt, tests are queries that **return the problem rows**. A test passes if it returns zero rows.

**Generic tests** are declared in YAML in a single line:

```yaml
# models/marts/_marts.yml
models:
  - name: fct_orders
    columns:
      - name: order_id
        tests: [unique, not_null]
      - name: status
        tests:
          - accepted_values:
              values: ['paid', 'shipped', 'delivered', 'refunded']
      - name: customer_id
        tests:
          - relationships:
              to: ref('dim_customers')
              field: customer_id
```

What does each test catch?

- `unique`: does an `order_id` appear twice? (e.g. a join duplicated rows)
- `not_null`: is there an empty `order_id`?
- `accepted_values`: did `status` get an unexpected value? (e.g. a new status `'on_hold'` was added to the source system)
- `relationships`: does every order's customer exist in `dim_customers`? (e.g. the customer table was loaded incompletely)

**Worked example:** in the join between `fct_orders` and `stg_payments`, one order had two payment records (instalments). After the join, that order became two rows and its revenue was counted twice. The `unique` test returned 2 rows for `order_id = 8812` and caught the bug before it reached the dashboard.

**Singular tests** are custom SQL queries written in the `tests/` folder:

```sql
-- tests/revenue_cannot_be_negative.sql
select order_date, sum(amount_tl) as revenue
from {{ ref('fct_orders') }}
group by order_date
having sum(amount_tl) < 0
```

The `dbt build` command runs models in DAG order and runs each model's tests right after it. If a test fails, the models that depend on it (downstream) are **not run**. That way bad data doesn't spread upwards.

## 6. Documentation and lineage

Each model's and column's description is written in YAML:

```yaml
models:
  - name: fct_orders
    description: "One row per non-cancelled order. Amounts in TL, VAT included."
    columns:
      - name: amount_tl
        description: "Order amount (TL). Refunds are not subtracted; for net amounts use mart_net_revenue."
```

The `dbt docs generate` command builds a website from all the models, descriptions and tests. On this site, every table's **lineage** graph is visible: which sources feed it and which tables it feeds. The answer to "what breaks if I drop this column?" is there.

## 7. Other important pieces

- **Seeds:** small, hand-maintained CSVs (e.g. a city → region mapping). Loaded into the warehouse with `dbt seed` and used with `ref()`.
- **Snapshots:** keep the history of changes in a source table (SCD Type 2). When a customer's city changes, the old city is kept too, with `dbt_valid_from` and `dbt_valid_to` columns. SCDs are covered on the [Dimensional modeling](#boyutsal-model) page.
- **Macros and Jinja:** writing repeated SQL snippets like functions. Example: `{{ kurus_to_tl('amount') }}`.
- **Packages:** ready-made macros and tests written by others, such as `dbt_utils` and `dbt_expectations`.
- **Semantic layer:** defining metrics like "revenue" and "active customer" once and using them the same way in every BI tool.

## 8. The development flow: software engineering with dbt

1. An analyst opens a git branch and works in their own development schema (`dev_ayse`).
2. They change a model and run it and everything it affects in their own schema with `dbt build --select fct_orders+`.
3. They open a pull request. A colleague reviews the SQL.
4. **CI** runs automatically. It runs and tests only the changed models and their downstream: `dbt build --select state:modified+` (**slim CI**). Running the 12 affected models instead of all 300 saves both time and money.
5. After merging, the production job (Airflow, Dagster or dbt Cloud) runs the new code.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| dbt models | building feature tables in SQL (`ml_churn_features`) |
| tests | catching duplicates, nulls and unexpected categories in training data before the model is trained |
| incremental | computing features from event tables that grow every day |
| snapshots | point-in-time correct features: "which city was the customer in on that date?" |
| lineage | seeing which model's features are affected when a source table changes |
| dbt Python models | running pandas or PySpark code inside the dbt DAG on Snowflake/Databricks |

## Problems: how to detect them and how to fix them

**1. Rows multiplying because of a join (fan-out).**
- *Detect:* the `unique` test fails; totals are bigger than expected.
- *Fix:* aggregate the "many" side before joining; always put `unique` and `not_null` tests on the primary key of marts.
- *Example:* with instalment payments, each order matched several payment rows and revenue looked 14% too high.

**2. An incremental model missing late data.**
- *Detect:* old days in the incremental table are lower than after a full refresh.
- *Fix:* add a lookback window (`max(event_time) - interval 'N days'`), merge on `unique_key`; full-refresh periodically (e.g. weekly).
- *Example:* 2% of mobile events arrived more than a day late; a 3-day window cut the loss to 0.05%.

**3. `dbt run` takes far too long.**
- *Detect:* the nightly job gets a little longer every day; a few models take most of the time.
- *Fix:* find the slowest models in `run_results.json`; make big tables incremental; turn heavy views into tables; raise the thread count (up to the critical path).
- *Example:* a chain of 6 views made the top table run 6 queries every time it was read. Turning two models in the middle into tables cut the time from 40 minutes to 9.

**4. Models silently breaking when a source changes.**
- *Detect:* a column is suddenly NULL; an `accepted_values` test caught a new value.
- *Fix:* test sources too; check how old source data is with `source freshness`; data contracts (see [Data ingestion](#ingestion)).
- *Example:* `dbt source freshness` showed the orders table hadn't been updated for 26 hours; the ingestion job had stopped.

**5. A "spaghetti" DAG.**
- *Detect:* mart models use `source()` directly, models are cross-linked, and the same logic is written in 5 places.
- *Fix:* follow the layer rules: `source()` only in staging; shared logic in intermediate models or macros.
- *Example:* the "amount excluding VAT" calculation was written separately in 7 models; when the VAT rate changed, 2 models were never updated.

## dbt on the command line

```bash
dbt deps                                  # install packages
dbt build                                 # run + test every model (in DAG order)
dbt build --select fct_orders+            # fct_orders and everything it affects
dbt build --select +fct_orders            # fct_orders and everything it depends on
dbt test --select stg_orders              # tests only
dbt run --select fct_events --full-refresh   # rebuild an incremental table from scratch
dbt source freshness                      # how current are the sources?
dbt docs generate && dbt docs serve       # docs site and lineage
```

**Running dbt from Python (e.g. inside an Airflow task):**

```python
from dbt.cli.main import dbtRunner

res = dbtRunner().invoke(["build", "--select", "tag:daily", "--threads", "4"])
if not res.success:
    raise RuntimeError("dbt build failed")
for r in res.result:
    print(r.node.name, r.status, round(r.execution_time, 1), "s")
```

## Common mistakes

- **Hard-coding table names.** Always `{{ ref('stg_orders') }}` instead of `from analytics.stg_orders`; otherwise the DAG and environments break.
- **Writing no tests, or only a handful.** At the very least, every mart's primary key should be `unique` + `not_null`.
- **Making everything a `table`.** Unnecessary cost. A `view` is usually enough for staging.
- **Making everything a `view`.** Long chains of views are recomputed on every read and get slow.
- **Leaving documentation for last.** Nobody can safely use a mart with no description.

## Test yourself

<details><summary><b>1. A project has the chains A (3 min) → B (5 min) → D (2 min) and A → C (4 min) → D. D depends on both B and C. What is the total time with 1 thread and with 2 threads?</b></summary>

1 thread: 3 + 5 + 4 + 2 = **14 minutes**. 2 threads: A (0–3), then B (3–8) and C (3–7) at the same time; D waits for the slower one: 8–10. Total **10 minutes**. The critical path A → B → D = 3 + 5 + 2 = 10.
</details>

<details><summary><b>2. A 2-billion-row table gets 4 million new rows a day. The incremental model uses a 2-day lookback window. Roughly how many times fewer rows are processed each night compared with a full rebuild?</b></summary>

Incremental: 2 × 4 million = 8 million rows. Full: 2 billion. 2,000 / 8 = **250 times** fewer.
</details>

<details><summary><b>3. A `relationships` test on `fct_orders` failed: 1,240 orders have customers missing from `dim_customers`. What are two likely causes?</b></summary>

(1) The customer table was loaded incompletely or late; orders come from new customers whose records aren't in the warehouse yet. (2) The keys don't match: e.g. on one side `customer_id` is text with leading zeros (`"00123"`), on the other a number (`123`). To check, look at those 1,240 orders' customer ids and at when the customer table was last loaded.
</details>

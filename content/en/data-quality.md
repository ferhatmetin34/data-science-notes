## Why does this topic matter?

"Garbage in, garbage out" is one of the oldest sayings in the data world. Even the best model, the nicest dashboard and the fastest pipeline produce wrong results from bad data. And bad data is usually **silent**: the pipeline doesn't fail, the table looks full, but the numbers in it are wrong. The problem only surfaces when a manager asks "why is revenue half of last week's?"

This page answers three questions:

1. **Data quality:** what does "good data" mean, and how do you measure and test it?
2. **Data observability:** how do you keep watching data systems and notice problems before users do?
3. **Data contracts:** how do the team that produces data and the team that uses it agree "the data will look like this"?

> **In real life:** Think of a restaurant kitchen. Tomatoes from the supplier are checked at the door: are they rotten, is the count right, do they match the order? A rotten crate is either sent back (fail), set aside to be inspected later (quarantine), or noted as "a bit soft but usable" (warn). A kitchen that skips this check only finds out when a customer complains. Data quality tests are the data platform's check at the door. A data contract is the agreement with the supplier: "by 08:00 every morning, at least 20 kg, tomatoes of this size."

## 1. The dimensions of data quality

"Is the data good?" isn't one question. Quality is measured along several separate **dimensions**. Each has its own example and its own test.

| dimension | question | example problem | example test |
|---|---|---|---|
| completeness | is the value that should be there actually there? | `customer_id` is empty in 8% of orders | `not_null`, empty share < 1% |
| uniqueness | does everything appear exactly once? | the same order was written twice | `unique(order_id)` |
| validity | is the value in the allowed format and range? | `status = 'shipd'`, `amount = -50` | `accepted_values`, range check |
| accuracy | does the value reflect reality? | birth date 1900-01-01 (a default value), order date in the future | comparison with the source, logic rules |
| consistency | is the same fact the same everywhere? | the customer is in Istanbul in the CRM but in Ankara in billing | cross-table comparison, `relationships` |
| timeliness / freshness | did the data arrive on time? | the dashboard shows data from three days ago, not yesterday | `max(updated_at)` at most 2 hours behind |

**By hand: quality scores.** In a 1,000-row customer table:

- `email` is empty in 40 rows → completeness = 960 / 1,000 = **96%**.
- The `customer_id` column has 985 distinct values → uniqueness = 985 / 1,000 = **98.5%**. So 15 rows are duplicates.
- 24 of the 960 filled emails contain no `@` → validity = 936 / 960 = **97.5%**.
- The table was last updated 6 hours ago and the agreed limit is 2 hours → the freshness test **fails**.

None of these numbers is "good" or "bad" on its own. What matters is deciding the acceptable threshold for each table in advance. 96% filled emails may be enough for marketing; for invoices a 100% filled `customer_id` is a must.

For how to handle missing and extreme values in analysis, see [Missing data](#eksik-veri) and [Outlier handling](#aykiri-deger). This page is about **catching these problems automatically inside the pipeline**.

## 2. Data quality tests

Just as unit tests protect code, data tests protect tables. A test is a query that runs on the data: **if it finds problem rows, the test fails.**

```sql
-- not_null test: if this query returns rows, the test fails
SELECT * FROM stg_orders WHERE customer_id IS NULL;

-- unique test
SELECT order_id, COUNT(*) FROM stg_orders GROUP BY order_id HAVING COUNT(*) > 1;
```

In [dbt](#dbt) these tests take a few lines of YAML:

```yaml
models:
  - name: stg_orders
    columns:
      - name: order_id
        tests: [unique, not_null]
      - name: status
        tests:
          - accepted_values:
              values: ['paid', 'shipped', 'cancelled']
      - name: customer_id
        tests:
          - not_null:
              config: {severity: warn}          # just warn, don't stop
          - relationships: {to: ref('dim_customers'), field: customer_id}
```

Common tools: **dbt tests** (SQL-based, the most common), **Great Expectations** ("expectations" in Python), **Soda** (checks in YAML), and the built-in quality features of cloud platforms.

### Where do tests go?

- **At the source / after ingestion:** is the incoming data in the expected schema, is it empty? This is where you catch problems earliest (see [Data ingestion](#ingestion)).
- **After transformation:** did joins multiply rows, do the totals add up?
- **Before publishing:** a final check on the tables users see.

The **write-audit-publish (WAP)** pattern: new data is first written somewhere invisible (write), the tests run (audit), and if they pass the data is moved to the table users see (publish). That way bad data is never visible to users. Branch and snapshot features in [lakehouse](#lakehouse) table formats make this easier.

### What happens when a test fails?

There are three options, and each table should get one on purpose:

| option | what happens | when it fits |
|---|---|---|
| **fail (stop)** | the whole batch isn't loaded, the pipeline stops, an alert goes out | invoicing, accounting, regulatory reports: wrong data is worse than missing data |
| **quarantine** | bad rows go to a separate table, good rows carry on | event data, orders: a few bad rows shouldn't stop the whole flow |
| **warn** | everything is loaded, only a warning goes out | low-risk fields, newly added tests whose threshold isn't settled yet |

A **quarantine table** usually keeps the original row, which test it failed, and when:

| order_id | customer_id | amount | failed_test | loaded_at |
|---|---|---|---|---|
| 1004 | NULL | 310 | not_null(customer_id) | 2026-12-22 02:10 |
| 1009 | C30 | 75 | accepted_values(status) | 2026-12-22 02:10 |

Someone must review quarantined rows regularly; otherwise the quarantine table turns into a "data graveyard". The quarantine rate is monitored too: if a rate that's normally 0.1% jumps to 15% one day, something big is wrong at the source.

In the simulation below, switch tests on and off and compare the three options.

<!-- sim:dqlab -->

## 3. Data observability: watching data continuously

Tests catch the problems you **know about**: you know which values `status` can take, so you write a test. But across hundreds of tables you can't foresee every problem. **Data observability** means watching data systems continuously, the way applications are monitored, to catch **unexpected** changes. It's usually grouped into five areas:

| area | what is watched | example |
|---|---|---|
| freshness | when was the table last updated? | a table updated hourly hasn't changed in 5 hours |
| volume | how many rows arrived? | ~10,000 rows arrive every day, today only 6,100 |
| schema | did the columns change? | the source team renamed `price` to `unit_price` |
| distribution | did the distribution of values change? | the NULL share in `country` rose from 1% to 30% |
| lineage | what does this table depend on, and what does it feed? | the broken table feeds 14 dashboards and 2 models |

**By hand: a volume anomaly.** Row counts for the last 7 days: 10,200, 9,800, 10,100, 9,900, 10,300, 9,700, 10,000.

- Mean: total 70,000 / 7 = **10,000**.
- Deviations from the mean: +200, −200, +100, −100, +300, −300, 0. The sum of their squares is 280,000. Sample standard deviation $\sqrt{280{,}000 / 6} \approx$ **216**.
- Normal band (mean ± 3 standard deviations): 10,000 ± 648 → **9,352 – 10,648**.
- Today 6,100 rows arrived: z = (6,100 − 10,000) / 216 ≈ **−18**. Far outside the band: alert.

The pipeline didn't fail at all that day; a source just stopped sending part of its data. Monitoring caught it, not a test. Real systems also account for the day of the week (fewer orders come in on Sundays), so the mean is computed from similar days, such as "the last 4 Mondays".

<!-- fig:rowband -->

Why does **lineage** matter? When a table has a problem, two questions come up: "where did it come from?" (upstream) and "who is affected?" (downstream). Without a lineage graph, answering them takes hours. dbt's DAG and standards like OpenLineage collect this information automatically.

For how distribution changes affect ML models and how to measure them with PSI, see [Testing, monitoring and drift](#izleme).

## 4. Data contracts: an agreement between producer and consumer

Most tables in a warehouse actually come from another team's application database. One day the application team switches the `price` column from cents to whole currency units, or drops a column. Their own application keeps working, but analytics pipelines and ML models break silently. The root of the problem is this: **the team that produces the data doesn't know who depends on it.**

A **data contract** is a written, machine-readable agreement between the producer of data and its consumer. It usually covers:

- **Schema:** the columns, their types, which ones can't be empty.
- **Meaning:** does `amount` include VAT, and in which currency? Which time zone is `created_at` in?
- **Quality rules:** `order_id` is unique, `status` is one of these values.
- **SLA:** the data is ready by 06:00 every day; at most 2 hours late.
- **Owner:** who to contact when something goes wrong.
- **Version:** a new version number when the contract changes.

```yaml
# orders.contract.yaml
dataset: orders
owner: checkout-team
version: 2.1.0
sla: {freshness: 2h}
schema:
  - {name: order_id,   type: bigint,        required: true, unique: true}
  - {name: amount,     type: decimal(12,2), required: true, description: "TRY, VAT included"}
  - {name: status,     type: string,        enum: [paid, shipped, cancelled]}
  - {name: created_at, type: timestamp,     description: "UTC"}
```

### Breaking and non-breaking changes

| change | kind | why |
|---|---|---|
| adding a new column | non-breaking | old queries keep working |
| dropping or renaming a column | **breaking** | every query that reads it fails |
| changing a type (`int` → `string`) | **breaking** | calculations break |
| changing the meaning (cents → whole units) | **breaking**, and the most dangerous | nothing fails, the numbers silently change 100-fold |
| adding a new value to `status` | usually breaking | `accepted_values` tests and `CASE` expressions break |

**How is a contract enforced?** The most effective way is to put the check in the producer's CI: when the application team pushes code containing a schema change, an automatic check compares it with the contract. If it's a breaking change, the merge is blocked; the team either opens a new contract version and plans a migration with the consumers, or makes the change backwards compatible (for example, keeping the old column for a while and adding the new one next to it).

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| completeness and validity tests | keeping empty or impossible values out of the training data |
| uniqueness | the same customer in both train and test sets (data leakage) |
| freshness | keeping features in the feature store from going stale |
| volume anomaly | model scores shifting because a source was cut off |
| distribution monitoring | spotting feature drift early (see [monitoring](#izleme)) |
| data contract | stopping the meaning of a model's features from changing silently |
| quarantine | separating faulty records in label data from training |

> **In real life:** A credit scoring model uses a "debt-to-income ratio" feature. One day the source team switched income from monthly to yearly. No pipeline failed, but the ratio shrank 12-fold and the model saw everyone as "low risk". A data contract (`income: monthly, TRY`) and a distribution check (the average ratio dropped 12-fold in a day) would have caught it on day one.

## Problems: how to detect them and how to fix them

**1. A join multiplying rows (fan-out).**
- *Detect:* the row count grew after a join; total revenue is above reality.
- *Fix:* a test comparing row counts before and after the join; test that the join key is `unique` in the other table.
- *Example:* `orders` has 1,000 rows, and some customers appear twice in `customers` (an address change). After the join: 1,087 rows and revenue inflated by 8.7%.

**2. Alert fatigue.**
- *Detect:* dozens of alerts a day, and the team has stopped looking.
- *Fix:* split tests by severity (`error` / `warn`); instant alerts only for important tables; tune thresholds on real data; give every alert an owner.
- *Example:* all 300 tests posted to Slack. The 20 critical tests moved to their own channel; the rest became a daily summary.

**3. Tests that only check the "happy path".**
- *Detect:* tests always pass, but users keep finding errors.
- *Fix:* after every past data incident, add a test that would have caught it; test business rules (total payments = total orders − refunds).
- *Example:* refunded orders were subtracted twice; a "net revenue ≥ 0" test caught it.

**4. A silent change of meaning.**
- *Detect:* same schema, tests pass, but a metric's level jumped in one day.
- *Fix:* write the meaning in the data contract; add distribution monitoring (mean, median, percentiles).
- *Example:* `amount` switched from cents to whole units; the average daily order amount fell from 12,000 to 120. The distribution check raised an alert.

**5. A forgotten quarantine.**
- *Detect:* the quarantine table holds thousands of rows from months ago.
- *Fix:* give the quarantine an owner and a review deadline; monitor the quarantine rate; add a step that reprocesses fixed rows.
- *Example:* a new `status` value from the payment provider (`partially_refunded`) landed in quarantine for three months, and those orders never showed up in reports.

## In Python

**Simple quality checks and a quarantine with pandas:**

```python
import pandas as pd

df = pd.read_parquet("orders_batch.parquet")

rules = {
    "not_null(customer_id)":   df["customer_id"].isna(),
    "unique(order_id)":        df["order_id"].duplicated(keep="first"),
    "accepted_values(status)": ~df["status"].isin(["paid", "shipped", "cancelled"]),
    "amount_range":            ~df["amount"].between(0, 100_000),
    "future_date":             df["created_at"] > pd.Timestamp.now(tz="UTC"),
}

bad = pd.Series(False, index=df.index)
reason = pd.Series("", index=df.index)
for name, mask in rules.items():
    reason[mask & ~bad] = name          # name of the first test that caught it
    bad |= mask

quarantine = df[bad].assign(failed_test=reason[bad], loaded_at=pd.Timestamp.now(tz="UTC"))
clean = df[~bad]

print(f"completeness(customer_id) = {df['customer_id'].notna().mean():.1%}")
print(f"quarantine rate = {bad.mean():.1%}")
if bad.mean() > 0.05:                   # more than 5% bad means a serious problem at the source
    raise ValueError("Quarantine rate too high, batch stopped")
```

**A volume anomaly check:**

```python
history = [10200, 9800, 10100, 9900, 10300, 9700, 10000]
today = 6100
mean, sd = pd.Series(history).mean(), pd.Series(history).std()   # std: sample standard deviation
z = (today - mean) / sd
print(f"z = {z:.1f}")                  # z = -18.1
if abs(z) > 3:
    print("Volume anomaly: send an alert")
```

## Common mistakes

- **Writing no tests because "the pipeline doesn't fail".** Most bad data doesn't cause failures.
- **Giving every test the same weight.** If every test is `error`, the pipeline stops all the time; if every test is `warn`, nobody looks.
- **Testing only the final table.** Catching a problem close to its source makes the root cause easier to find.
- **Treating quarantine as a rubbish bin.** Quarantine is there to be reviewed.
- **Leaving the data contract as just a document.** A contract that isn't checked automatically in CI soon drifts away from reality.
- **Not writing down meaning.** A `decimal` type says nothing about the currency or whether VAT is included.

## Test yourself

<details><summary><b>1. In a 2,000-row table, 150 values of the `phone` column are empty, and 37 of the filled ones are shorter than 10 digits. What are completeness and validity?</b></summary>

Completeness = (2,000 − 150) / 2,000 = 1,850 / 2,000 = **92.5%**. Validity is computed over the filled values: (1,850 − 37) / 1,850 = 1,813 / 1,850 ≈ **98.0%**.
</details>

<details><summary><b>2. Row counts for the last 5 days are 4,000, 4,100, 3,900, 4,050, 3,950. Today 3,600 rows arrived. Does the 3-standard-deviation rule raise an alert?</b></summary>

Mean = 20,000 / 5 = 4,000. Deviations: 0, +100, −100, +50, −50; sum of squares 25,000; sample variance 25,000 / 4 = 6,250; standard deviation ≈ 79. Band: 4,000 ± 237 → 3,763 – 4,237. z = (3,600 − 4,000) / 79 ≈ −5.1. **Yes, it raises an alert.**
</details>

<details><summary><b>3. The payments team wants to switch the `amount` column from cents to whole currency units. What kind of change is this, and how should it be done?</b></summary>

It's a **breaking** change, and the most dangerous kind, because no query will fail. The right way: open a new contract version, publish the new value in a separate column (`amount_units`) alongside the old one for a while, give consumers time to migrate, then remove the old column.
</details>

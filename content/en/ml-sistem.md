# ML system architecture: feature stores, batch vs online serving, vector databases

There is a big gap between a model that works well in a notebook and an ML system that answers millions of requests every day. In a real system the model code is a small part; around it sit many components that collect data, compute features, train the model, put it live and monitor it. This page explains how these components fit together. Everything from the data engineering parts (Kafka, data lake, Spark, Airflow, dbt) meets data science here.

> **In real life:** Think of a credit card fraud system. A customer's average spend over the last 30 days is computed every night (batch). How many transactions they made in the last 5 minutes is computed live (streaming). When the card is swiped at the till, the model combines both and says "approve", "decline" or "verify by SMS" in under 100 milliseconds. The person at the till doesn't even notice.

## 1. Two separate pipelines: training and inference

Every ML system has two main paths:

| | training pipeline | inference (serving) pipeline |
|---|---|---|
| what it does | builds a model from past data | applies the model to new data |
| how often | daily, weekly or when drift appears | every request or every batch |
| input | past features + labels | current features (no label) |
| output | model file, metrics (to the registry) | predictions |
| priority | accuracy, reproducibility | latency, availability, cost |

The two paths must use **the same feature definitions**. If they don't, the training-serving skew described below appears.

## 2. Batch, online and streaming inference

Depending on when and how predictions are produced, there are three paths:

| type | how | latency | example |
|---|---|---|---|
| **batch** | predictions for all customers are computed at night and written to a table | hours | churn score, tomorrow's email campaign |
| **online (real-time)** | the model runs when a request arrives and answers right away | milliseconds | fraud, search ranking, price quotes |
| **streaming** | continuous predictions over an event stream | seconds | sensor failure, live anomaly alerts |

A simple question decides it: **"When do I need the prediction, and when are the inputs known?"** If the churn score is needed tomorrow morning, batch is enough and much cheaper. A fraud prediction has to be online because the transaction amount is only known at the moment of the transaction.

**Worked example (cost):** The churn scores of 2 million customers are computed in batch by a 20-minute Spark job at night. Serving the same scores through an online API needs machines running 24/7; but if customer pages are opened only 50,000 times a day, 97.5% of the scores are never asked for on any given day. Here batch is both cheap and simple. The other way round, batch is useless for fraud because the amount and place of a transaction are not known in advance.

## 3. The latency budget

In an online system the total time is a **budget**; every component takes a share of it. In the fraud example, let the budget be 100 ms:

| step | time |
|---|---|
| network + API gateway | 20 ms |
| reading features from the online store | 4 ms |
| features computed at request time (such as amount / average) | 8 ms |
| model inference (gradient boosting) | 12 ms |
| rules + logging | 6 ms |
| **total** | **50 ms** |

What happens if the budget is exceeded? The bank cannot keep the transaction waiting; it either approves it with a default rule (fraud slips through) or declines it (the customer gets angry). That is why a model that scores a bit better offline but is 10 times slower is a worse choice live.

<!-- sim:fraudarch -->

## 4. Training-serving skew

**Training-serving skew** means the data the model sees in training differs from the data it sees live. The model itself is fine, but it gets the wrong input, so it makes wrong decisions. The three most common causes:

1. **Different code:** the feature was written separately in SQL for training and in Java for serving, with a small difference.
2. **Different data:** in training, features come from a cleaned table; live, they come from raw events.
3. **Time leakage:** in training, the feature contains information learned after the moment of prediction.

**Worked example (different code):** the feature "average spend over the last 30 days":

- In training, SQL `AVG(amount)` includes today's transaction. The customer's 9 transactions in the last 30 days total 900 TL, and today's transaction is 3,100 TL. Average (900 + 3,100) / 10 = **400 TL**.
- Live, the Java code excludes today's transaction: 900 / 9 = **100 TL**.

In training the model got used to seeing the "amount / average" ratio as 3,100 / 400 ≈ 7.8. Live, the same transaction gives 3,100 / 100 = 31. The model almost never saw such large ratios in training, so it starts flagging normal customers as fraud too.

- *Detect:* compare feature values logged live with the values computed offline for the same customers. They should match exactly.
- *Fix:* write the feature definition **in one place** and run the same code in training and in serving. This is exactly what feature stores provide.

### Point-in-time correctness

When building training data, each labelled row must get the feature value **as of the event time**, not today's value. This is the production-system version of the leakage on the [Data leakage](#leakage) page.

<!-- fig:pitjoin -->

## 5. Feature store

A **feature store** lets you define features once and use them the same way in training and live. It has three parts:

| part | what it holds | for what | example technology |
|---|---|---|---|
| **registry** | feature definitions, owner, description | discovery, reuse | Feast, Tecton, Databricks, Vertex AI |
| **offline store** | all past values, with timestamps | training, point-in-time joins | Parquet, BigQuery, Snowflake |
| **online store** | the latest value for each key | live prediction, millisecond reads | Redis, DynamoDB, Cassandra |

The flow: batch and stream jobs compute features and write the result **both** to the offline store (for history) **and** to the online store (for live use). So training and serving are fed by the same computation.

> **In real life:** Like a restaurant's central kitchen. Sauces are made once, from one recipe (the feature definition); some are kept in dated containers in the cold room (offline store), some wait on the serving counter ready to use (online store). If every cook made their own sauce, the same dish would taste different at every table (skew).

A feature store isn't always needed. With a single model, a single team and only batch predictions, well-organized dbt tables are enough. When several models share the same features and there is online prediction, a feature store pays for itself quickly.

## 6. Model registry and the model's journey

A trained model is not copied straight to production. It is first saved in a **model registry**: version number, metrics, training data and code version. Then it moves through stages: `staging` (tried in a test environment) → `production` (goes live) → `archived`. If something goes wrong live, going back to the previous version is a single step. Details are on the [MLOps](#mlops) and [Deployment](#deployment) pages.

## 7. Vector databases and the RAG architecture

In LLM applications, a **vector database** often takes the place of the feature store. Documents are split into chunks, each chunk is turned into a vector of numbers by an **embedding** model, and written to the vector database. When a question arrives, the question is also turned into a vector, the closest chunks are found and handed to the LLM. How the search is sped up (IVF, HNSW) is covered on the [RAG](#rag) page; here we look at the system side.

The **embedding pipeline** is a data pipeline and follows the same rules:

| step | watch out for |
|---|---|
| collecting documents | when a source changes (CDC), reprocess only the changed document |
| chunking | chunk size and overlap directly affect results |
| computing embeddings | GPU cost; cache by hash so the same chunk isn't computed twice |
| writing to the vector DB (upsert) | together with metadata (document id, date, access rights) |
| at query time | first a metadata filter (only documents the user may see), then similarity search |

**Worked example (re-embedding cost):** There are 2 million chunks of about 300 tokens each. If the embedding model changes, **all** vectors must be recomputed, because vectors from different models cannot be compared with each other. 2,000,000 × 300 = 600 million tokens. For a model priced at 0.02 dollars per million tokens, that is about 12 dollars; for a model on your own GPU processing 2,000 chunks a second, it takes 1,000 seconds, about 17 minutes. The hard part isn't the cost; it is keeping the old and new index side by side during the switch and then flipping over at once (blue-green index).

Vector database options: pgvector (a PostgreSQL extension), Elasticsearch / OpenSearch, Qdrant, Weaviate, Milvus, Pinecone. Up to a few million vectors, pgvector is often enough and spares you running a separate system.

## 8. End to end: where does each part come from?

| component | its page on this site |
|---|---|
| event collection | [Kafka](#kafka), [Ingestion](#ingestion) |
| raw data and history | [Data lake](#data-lake), [Lakehouse](#lakehouse) |
| batch feature computation | [Spark](#spark), [dbt](#dbt), [Orchestration](#orchestration) |
| stream feature computation | [Stream processing engines](#stream-engine) |
| data quality | [Data quality](#data-quality) |
| model serving | [Docker](#docker), [Kubernetes](#kubernetes), [Deployment](#deployment) |
| monitoring | [Model monitoring](#izleme) |

## 9. Problems: how to detect and fix them

**1. Great offline, bad live.**
- *Detect:* offline AUC 0.95, live AUC in the first week 0.70.
- *Fix:* look for training-serving skew and point-in-time leakage first: compare features logged live with offline values.
- *Example:* the "chargebacks in the last 7 days" feature above had been filled with the latest value in training; after fixing it with a point-in-time join, offline AUC dropped to 0.82 but matched live performance.

**2. The latency budget is exceeded.**
- *Detect:* p99 latency (the slowest 1% of requests) is above budget; track p99, not the average.
- *Fix:* write features to the online store ahead of time, shrink the model, run the heavy model only on suspicious transactions (a two-stage system).
- *Example:* the average was 45 ms but p99 was 180 ms; the cause was summing more than 10,000 transactions at request time for some customers. That feature was moved to the stream job.

**3. Stale features.**
- *Detect:* the timestamp of a value in the online store is older than expected; the batch job failed.
- *Fix:* a freshness limit per feature (e.g. 26 hours) with an alert when it is exceeded; a fallback value.
- *Example:* the nightly job had failed silently for 3 days; the model ran on 3-day-old averages. A freshness alert was added.

**4. Online and offline values disagree.**
- *Detect:* for the same customer and the same moment, the two stores return different values.
- *Fix:* feed both stores from the same job; run regular consistency checks.
- *Example:* the online store was written by the stream job and the offline store by a separate batch job; a time zone difference had shifted the days.

**5. The vector DB returns a document the user may not see.**
- *Detect:* a user gets a chunk of a document they have no access to as an answer.
- *Fix:* store access metadata on every chunk and filter before searching; don't rely on telling the LLM "don't show it".
- *Example:* HR documents had gone into the shared index; a `department` filter was added.

## 10. In Python

A point-in-time join with pandas (`merge_asof`) and a simple skew check:

```python
import pandas as pd

features = pd.DataFrame({
    "customer_id": [42, 42, 42],
    "ts": pd.to_datetime(["2026-03-01", "2026-03-10", "2026-03-20"]),
    "chargebacks_7d": [0, 1, 3],
})
labels = pd.DataFrame({
    "customer_id": [42, 42, 42],
    "ts": pd.to_datetime(["2026-03-05", "2026-03-12", "2026-03-22"]),
    "is_fraud": [0, 1, 1],
})

# for each label, the latest feature value BEFORE that moment
train = pd.merge_asof(labels.sort_values("ts"), features.sort_values("ts"),
                      on="ts", by="customer_id", direction="backward")
print(train[["ts", "is_fraud", "chargebacks_7d"]])
#           ts  is_fraud  chargebacks_7d
# 0 2026-03-05         0               0
# 1 2026-03-12         1               1
# 2 2026-03-22         1               3

def skew_report(online_log: pd.DataFrame, offline: pd.DataFrame, key, cols, tol=1e-6):
    m = online_log.merge(offline, on=key, suffixes=("_on", "_off"))
    return {c: float(((m[c + "_on"] - m[c + "_off"]).abs() > tol).mean()) for c in cols}
```

The same idea with Feast: the feature definition is written once; training calls `get_historical_features`, serving calls `get_online_features`.

```python
from feast import FeatureStore

store = FeatureStore(repo_path=".")
train_df = store.get_historical_features(           # Feast does the point-in-time join
    entity_df=labels.rename(columns={"ts": "event_timestamp"}),
    features=["customer_stats:avg_amount_30d", "customer_stats:chargebacks_7d"],
).to_df()

online = store.get_online_features(                 # a live request, milliseconds
    features=["customer_stats:avg_amount_30d", "customer_stats:chargebacks_7d"],
    entity_rows=[{"customer_id": 42}],
).to_dict()
```

## 11. Common mistakes

- **Writing a feature twice.** Once in SQL for training, once in application code for serving. The most common cause of skew.
- **Making everything online.** Running a 24/7 API for a prediction that is needed tomorrow morning is needless cost.
- **Watching average latency.** Users are annoyed by the slowest requests; track p95 and p99.
- **Changing the embedding model but keeping old vectors.** Vectors from different models don't live in the same space; the whole index must be recomputed.
- **Setting up a feature store too early.** With one model and only batch predictions, tidy tables and good naming are enough at first.

## Test yourself

<details><summary>1. A customer has 4 transactions in the last 30 days totalling 400 TL; today's transaction is 1,600 TL. In training the average includes today's transaction, live it doesn't. What is the "amount / average" ratio in training and live?</summary>

Training: average (400 + 1,600) / 5 = 400 TL, ratio 1,600 / 400 = 4. Live: average 400 / 4 = 100 TL, ratio 1,600 / 100 = 16. For the same transaction the model sees a ratio 4 times larger; this is training-serving skew.
</details>

<details><summary>2. An e-commerce site sends users a "products picked for you" email every morning. Batch or online inference?</summary>

Batch. The prediction is only needed when the email is sent, and the inputs (past behaviour) are known in advance. Computing recommendations for all users at night and writing them to a table is far cheaper and simpler than running a 24/7 API.
</details>

<details><summary>3. The latency budget is 100 ms. Network 20 ms, feature read 4 ms, request-time features 8 ms, rules 6 ms. At most how many ms can the model take? And why look at p99 rather than the average?</summary>

100 − (20 + 4 + 8 + 6) = 62 ms. But this has to hold for the slowest requests too, not just on average: even with an average of 50 ms, if 1% of requests take 180 ms, one in every 100 customers is kept waiting at the till. That is why the budget is checked against p99 latency.
</details>

## Why this topic exists

**Data leakage** is when a model uses, during training, information it **would not actually have** at prediction time. The result is always the same: great validation scores, disappointing production performance. The most dangerous part is that it gives no error message: the code runs, the metrics look good, the model ships.

The symptom: a score that is **"too good to be true"**. AUC 0.99 for a churn model, 98% recall for a fraud model, 1% error on a sales forecast: when you see these, the first question should be "which feature knows the future?"

> **In real life:** In a classic study of a model predicting the risk of death for pneumonia patients in hospital (Caruana et al.), the model learned that "patients with asthma have lower risk". The reason: asthmatic pneumonia patients were admitted straight to intensive care, and that aggressive treatment lowered their risk. The data contained the **result** of the treatment, and the model took it for a property of the patient. Had the model been used for triage, asthmatic patients could have been sent home as "low risk" when they were among the riskiest.

## Kinds of leakage

### 1. Target leakage: a feature that is a consequence of the target

The feature comes into being **after** the target event (or as part of the target).

**Example:** candidate features for a model that predicts loan default at application time. For each, ask: "Did this information exist when the credit decision was made?"

| Feature | When is it known? | Usable? |
|---|---|---|
| Income on the application | At application | Yes |
| Late payments in the 12 months before applying | At application | Yes |
| "Sent to collections" flag | After default | **No**: it is the target itself |
| Number of calls from the collections team | After arrears begin | **No** |
| Account closure reason | After the account closes | **No** |
| Latest updated income (the current value in the table) | Today; may have changed after the application | **Careful**: use the value at application time |

The last row is the sneakiest: if the database keeps the customer's **current** value and that value is used when building a historical training set, the model learns from customers "whose income was updated after they defaulted".

### 2. Train-test contamination: preprocessing on all the data

Any step that uses the target or the test data, if done on all the data before splitting:

| Step | Size of the leak |
|---|---|
| Scaling (mean, standard deviation) | Usually small |
| Imputation (median, kNN) | Small-medium |
| Feature selection (looking at the target) | **Very large** (see [Feature selection](#ozellik-secimi): 90% accuracy from noise) |
| Target encoding | **Very large** (see [Encoding](#kodlama)) |
| SMOTE / oversampling | Large (see [Imbalanced data](#dengesiz-veri)) |
| PCA, clustering features | Small-medium |
| Hyperparameter tuning on the test set | Medium-large: the test set is no longer independent |

### 3. Temporal leakage: information from the future

- **Random split on a time series:** predicting 15 March with 14 and 16 March in train. In reality you can't know 16 March.
- **Aggregation window:** for a churn prediction made on 1 January, a "complaints from December to February" feature includes January and February.
- **Backward fill:** filling a missing value with the next value.
- **The target definition overlapping the feature window:** for a "churn in the next 30 days" target, features must not include days after the prediction date.

**The right time layout:**

```
|--- feature window ---|  prediction time  |--- target window ---|
   (e.g. last 90 days)          (t)            (e.g. next 30 days)
```

Features are computed only from data before $t$, the target only from data after $t$. The whole training set is built following this rule for different values of $t$ (point-in-time correct). Evaluation is by time too: train on past months, test on later months.

### 4. Group leakage: the same entity in train and test

A customer's 12 monthly snapshots, a patient's 30 X-rays, thousands of sensor readings from one device. If you split rows at random, some of a customer's records end up in train and some in test. The model learns to **recognize the customer** (from stable attributes), not to predict the target. In production new customers arrive and that knowledge is useless.

Fix: **GroupKFold** / `GroupShuffleSplit`: all of a customer's records go to the same fold.

<!-- sim -->

### 5. Other sources

- **Duplicates:** the same record in train and test (data merge errors, repeated transactions).
- **IDs and ordering:** a row number or ID can correlate with the target depending on how the data was collected (all frauds loaded first, then the normals).
- **The data collection process:** if in an image dataset all the diseased images come from one hospital and all the healthy ones from another, the model learns to recognize the hospital (scanner brand, markings on the image).

## How to catch leakage

1. **Be sceptical:** a better-than-expected score is treated as leakage first.
2. **Look at feature importance:** if a single feature carries almost all of the model's power, investigate where it comes from.
3. **Build a "when is it known?" table for every feature:** like the default table above.
4. **Evaluate by time:** train on the past, test on the future. If the score drops sharply compared with a random split, there is either temporal leakage or a shifting distribution; both are worth knowing.
5. **Adversarial validation:** build a model that tells train rows from test rows. If it can easily (AUC ≫ 0.5), look at which features separate them: a timestamp, an ID, a changed definition.
6. **Simulate production:** re-score the model with the data as it was at prediction time (that day's copy of the data warehouse or a point-in-time join) and compare.

## The fix: pipelines

Transformations are learned **only on the training part** of each fold. sklearn's `Pipeline` fits every step on the training data during `fit` and applies the learned parameters during `predict`; in cross-validation it redoes this for every fold.

```python
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV

pipe = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
    ("clf", LogisticRegression(max_iter=1000)),
])
grid = GridSearchCV(pipe, {"clf__C": [0.01, 0.1, 1, 10]}, cv=5, scoring="roc_auc")
grid.fit(X_train, y_train)
```

And a **holdout** test set: set it aside at the very start and use it **once**, after all experiments are done. Every time you look at the test set and change the model, the test set turns a little more into a validation set.

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| A feature that is a consequence of the target | One feature with huge importance, AUC ~0.99 | A "when is it known?" table; drop the feature or use its value at prediction time |
| Preprocessing before the split | CV better than production | Pipeline |
| Random split on a time series | Performance drops in production | TimeSeriesSplit, time-based holdout |
| The same customer's records on both sides | Random CV much better than GroupKFold | GroupKFold |
| A historical training set built from current values | Some features distributed differently in production | Point-in-time joins, snapshot tables, a feature store |
| Looking at the test set again and again | The test score "improves" over time | A single-use holdout; tune only with CV |
| The data source correlates with the target | The model recognizes the source (hospital, device) | Split by source; inspect source-related features |

## Where it shows up in ML

- **Churn and credit:** features that are consequences of the target (closure reason, collections), historical tables built from current values.
- **Fraud:** chargeback and investigation-outcome features, information that appears after a transaction is flagged as fraud.
- **Time series and demand forecasting:** random splits, future price or campaign information.
- **Medical imaging and healthcare:** several images of the same patient, variables that contain the result of treatment.
- **Kaggle competitions:** leaks are so common that "leak" became a competition term of its own; but they have no place in a model meant to work in production.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.model_selection import (GroupKFold, TimeSeriesSplit, cross_val_score,
                                     StratifiedKFold, cross_val_predict)
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

model = HistGradientBoostingClassifier()

# Checking for group leakage: compare random CV with GroupKFold
rand = cross_val_score(model, X, y, cv=StratifiedKFold(5, shuffle=True, random_state=0), scoring="roc_auc")
grp = cross_val_score(model, X, y, cv=GroupKFold(5), groups=df["customer_id"], scoring="roc_auc")
rand.mean(), grp.mean()          # a big gap = the same customer on both sides

# Time-based evaluation (rows must be sorted by time)
order = np.argsort(df["date"].to_numpy())
tscv = TimeSeriesSplit(n_splits=5)
cross_val_score(model, X.iloc[order], y.iloc[order], cv=tscv, scoring="roc_auc")

# A point-in-time correct feature: only transactions before the prediction time
def features_at(tx, customer_ids, t, days=90):
    w = tx[(tx["date"] < t) & (tx["date"] >= t - pd.Timedelta(days=days))]
    return w.groupby("customer_id")["amount"].agg(["count", "sum"]).reindex(customer_ids).fillna(0)

# Adversarial validation: can train be told apart from test?
Xa = pd.concat([X_train, X_test]); ya = np.r_[np.zeros(len(X_train)), np.ones(len(X_test))]
p = cross_val_predict(RandomForestClassifier(n_estimators=200, random_state=0), Xa, ya, cv=5,
                      method="predict_proba")[:, 1]
roc_auc_score(ya, p)              # ~0.5 is good; at 0.8+ look at which feature separates them
rf = RandomForestClassifier(n_estimators=200, random_state=0).fit(Xa, ya)
sorted(zip(rf.feature_importances_, Xa.columns), reverse=True)[:10]

# A suspicious single feature: its AUC on its own
{c: roc_auc_score(y, X[c].fillna(X[c].median())) for c in X.columns}
```

## Common mistakes

- **Saying "the score is high, so the model is good".** Look for leakage first.
- **Doing preprocessing (scaling, encoding, selection, resampling) before the split.**
- **Random splits on time series or time-dependent problems.**
- **Ignoring repeated entities (customers, patients, devices).**
- **Building a historical training set from the database as it is today.**
- **Using the test set for tuning.**

## Test yourself

<details><summary><b>1. A churn model has the feature "calls to customer service in the last 30 days". The target is "closed the account in the next 30 days". Is there leakage?</b></summary>

It depends on the feature window. If "the last 30 days" means the 30 days **before** the prediction date, there is no leakage; it is even a strong, legitimate feature. But if the table was pulled from the data warehouse as it is today and "the last 30 days" was computed relative to today, then for past prediction dates it **overlaps the target window**: the call to close the account gets counted too. Compute the window relative to each prediction date.
</details>

<details><summary><b>2. A team trained a model on 50,000 X-rays from 5,000 patients; with a random split the test AUC is 0.97. At another hospital it is 0.78. Two likely reasons?</b></summary>

(1) **Group leakage:** the same patient's X-rays are in both train and test; the model recognizes the patient. Re-evaluate with a patient-level split (GroupKFold). (2) **Source / distribution difference:** different scanners, imaging protocols and patient profiles; the model may have learned the first hospital's characteristics. Evaluation by hospital (or on external data) is needed.
</details>

<details><summary><b>3. An analyst fitted StandardScaler on all the data, then ran 5-fold CV. Is this leakage? How much does it matter?</b></summary>

Yes, technically it is leakage: the mean and standard deviation of the test folds went into the training transformation. But because it doesn't use the target, and with large data the statistics are almost the same, the effect is usually **small**. Making the same mistake with feature selection or target encoding has a far bigger effect. Still, the right habit is always to use a pipeline.
</details>

<details><summary><b>4. Adversarial validation gives an AUC of 0.95, and the top feature is "record_no". What do you conclude?</b></summary>

Train and test can be separated almost perfectly by record number: the test set was probably split off by time (later records) or comes from a different source. If "record_no" is used as a feature in the model, it carries **leakage or drift** standing in for time or source, and becomes meaningless in production with new (larger) numbers. Drop it from the model, and check whether the other features shift over time too.
</details>

<details><summary><b>5. For daily sales forecasting, random 5-fold CV gives a MAPE of 3%; holding out the last 3 months as test gives 11%. Which do you trust?</b></summary>

**11%.** The random split puts each test day's neighbouring days (the day before and after) into train; the model "sees" the trend and season by interpolation. In production you will forecast the future; a time-based holdout (or TimeSeriesSplit) reflects the real situation.
</details>

## Why this topic exists

At a bank, 20 out of 10,000 card transactions are fraud: 0.2%. A model that calls every transaction "normal" has **99.8%** accuracy and catches not a single fraud. This **accuracy paradox** is the first trap of imbalanced data. Fraud, churn, loan default, rare disease, machine failure, ad clicks: most of the events we care about are rare.

Three separate problems get mixed up in imbalanced data, and all of them get called "imbalance":

1. **The wrong metric:** accuracy hardly counts the minority class.
2. **The wrong threshold:** the model may estimate probabilities well, but the 0.5 threshold is almost never crossed for the rare class.
3. **Too few examples:** learning a pattern from 20 frauds is hard. The real problem is not the ratio but the **absolute** number of minority examples.

This page separates the fix for each. The short version: choose the right metric and threshold first; resampling is often the second step, and sometimes not needed at all.

> **In real life:** A widely used public card-fraud dataset (two days of transactions by European cardholders) contains 492 frauds in about 285,000 transactions: 0.17%. On this dataset any model evaluated by accuracy looks above 99.8%. That is why the dataset's providers recommend reporting results with the area under the precision-recall curve (PR-AUC).

## The right metric

| Metric | What it measures | On imbalanced data |
|---|---|---|
| Accuracy | Share of correct predictions | Misleading: predicting the majority is enough |
| **Recall** | What share of real frauds were caught | Critical: the cost of missed fraud |
| **Precision** | What share of alarms are really fraud | Critical: the cost of false alarms |
| F1 | Harmonic mean of precision and recall | If you need a single number |
| ROC-AUC | Does a random positive score higher than a random negative | Can be optimistic: the many negatives make the FPR look small |
| **PR-AUC** (average precision) | Area under the precision-recall curve | Usually the most informative single number on imbalanced data |

Details: [Confusion matrix metrics](#confusion) and [ROC and PR curves](#roc-pr).

## The right threshold

A model outputs a probability; the "fraud" decision is whether the probability crosses a threshold. On imbalanced data even a well-calibrated model rarely gives frauds a probability above 0.5, because the probability of fraud usually really is low.

**Worked example:** 10,000 transactions, 20 frauds. The same model, two thresholds:

| Threshold | TP | FN | FP | Precision | Recall |
|---|---|---|---|---|---|
| 0.5 | 8 | 12 | 4 | 8 / 12 = **67%** | 8 / 20 = **40%** |
| 0.1 | 16 | 4 | 60 | 16 / 76 = **21%** | 16 / 20 = **80%** |

Which is better? It depends on the costs. Say a missed fraud costs **2,000 TL** on average and reviewing a false alarm costs **20 TL**:

- Threshold 0.5: $12 \times 2{,}000 + 4 \times 20 = $ **24,080 TL**
- Threshold 0.1: $4 \times 2{,}000 + 60 \times 20 = $ **9,200 TL**

With these costs the low threshold is 2.6 times cheaper. If the probabilities are well calibrated, the threshold that minimizes expected cost can be computed directly:

$$t^* = \frac{C_{FP}}{C_{FP} + C_{FN}} = \frac{20}{20 + 2{,}000} \approx 0.0099$$

- $C_{FP}$: the cost of a false positive (reviewing a normal transaction for nothing, e.g. 20).
- $C_{FN}$: the cost of a false negative (missing a fraud, e.g. 2,000).
- $t^*$: the cheapest threshold; a transaction is flagged as fraud once the model's probability passes it.

So every transaction with a probability above about 1% should be reviewed. Details: [Cost-sensitive learning](#cost-sensitive). If capacity is limited (200 transactions can be reviewed a day), pick the top 200 by score instead of a threshold; the right metric is then **precision@200**.

**Important:** the threshold is chosen on a separate validation set (or with CV), not on the test set.

## Class weights

Give the minority class's errors more weight in the loss function. sklearn's `class_weight="balanced"`:

$$w_c = \frac{n}{k \cdot n_c}$$

$n$ is the total number of examples, $k$ the number of classes, $n_c$ the number in class $c$. In the example $w_{\text{fraud}} = 10{,}000 / (2 \times 20) = $ **250**, $w_{\text{normal}} = 10{,}000 / (2 \times 9{,}980) = $ **0.50**. Each fraud weighs about as much as 500 normal transactions in the loss.

It doesn't change the data, it's fast, and almost every model has it (`class_weight`, `scale_pos_weight` in LightGBM). In models like logistic regression its effect is largely equivalent to **shifting the threshold**. The price: the probabilities no longer reflect the true rate (see below).

## Resampling

### Random undersampling

Throw away random examples from the majority class. Keep 20 of the 9,980 normal transactions: 20 fraud + 20 normal. Fast, and it cuts training cost on big data. The price: **lost information**. The 9,960 normal transactions held information that would teach the model the variety of normal behaviour. Usually you undersample to 1:5 or 1:10 rather than all the way to 1:1.

### Random oversampling

Multiply the minority class with copies. It throws nothing away, but adds nothing new either: copying an example 500 times is the same as giving it 500× weight. Flexible models (deep trees, kNN) **memorize** the copies.

### SMOTE

Instead of copying, generate **synthetic** minority examples. Pick a fraud example $x_i$, take one of its $k$ nearest fraud neighbours ($x_{nn}$) at random, and create a random point on the line between them:

$$x_{\text{new}} = x_i + u \cdot (x_{nn} - x_i), \qquad u \sim \text{Uniform}(0, 1)$$

**Example:** $x_i = (2, 3)$, $x_{nn} = (4, 7)$, $u = 0.25$ → $x_{\text{new}} = (2 + 0.25 \times 2,\ 3 + 0.25 \times 4) = $ **(2.5, 4)**.

- Advantage: more varied than copying; it fills in the minority region.
- Weaknesses: if the minority class consists of several separate clusters, it can put synthetic fraud into the gaps between them (where the normal transactions really are); it also multiplies noisy or mislabelled frauds; in high dimensions and with categorical features, distances lose their meaning.
- Variants: **Borderline-SMOTE** (generate only from examples near the class boundary), **ADASYN** (generate more from hard examples), **SMOTE + Tomek links / ENN** (clean up overlapping examples at the boundary).

### Resample only on train, inside CV

Resampling is a **training step**, like imputation and scaling. If you apply SMOTE before the split, synthetic examples generated from the neighbours of test-set frauds enter the training set: test information leaks and the score comes out optimistic. In cross-validation only the training part of each fold is resampled; **test and validation sets are never resampled**, because production data will arrive imbalanced. `imblearn.pipeline.Pipeline` does this automatically.

## Correcting the probabilities

A model trained with class weights or resampling learns the fraud rate of its training data. With a true rate of 0.2%, a model trained on 1:1 balanced data produces probabilities averaging near 50%. The ranking (ROC-AUC) is usually unaffected, but the **probabilities** no longer show the real risk. Anything that needs probabilities breaks: expected loss, pricing, computing the threshold from costs.

The correction for undersampling: if you kept a fraction $\beta$ of the majority class,

$$p = \frac{\beta \, p_s}{\beta \, p_s - p_s + 1}$$

- $p_s$: the probability the model gives on the undersampled data; $p$: the corrected, real-world probability.
- $\beta$: the share of the majority class that was kept (e.g. 0.01 if 1% was kept).

**Example:** 1% of the normal transactions were kept ($\beta = 0.01$). On the sampled data the model says $p_s = 0.5$ for a transaction. The true probability: $0.005 / (0.005 - 0.5 + 1) = 0.005 / 0.505 = $ **0.99%**. The model says "fifty-fifty"; the real risk is 1%. (On the odds scale: sampled odds 1, true odds $1 \times \beta = 0.01$.)

The general fix: **recalibrate** the model's probabilities on an untouched validation set (Platt scaling or isotonic regression, see [Calibration](#kalibrasyon)).

## Simulation

Leave the fraud rate at 3% and compare the methods. Notice: class weights, undersampling, oversampling and SMOTE give almost **the same boundary** for logistic regression; just moving the threshold reaches a similar recall, and it is the only method that doesn't distort the probabilities.

<!-- sim -->

## Subsampling large data

Independently of imbalance, on very large data you can run experiments (feature engineering, hyperparameter search) on a sample and train the best model on all the data. To check whether the sample is big enough, score on different samples: if the results are close, the sample is consistent.

```python
idx = np.random.default_rng(0).permutation(len(X_train))[:3000]
X_sub, y_sub = X_train.iloc[idx], y_train.iloc[idx]
```

In a random forest the number of rows each tree sees is set with `max_samples`. On imbalanced data take a **stratified** sample (keep the fraud rate), or keep all the frauds and sample only the normals; in the second case don't forget the probability correction.

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| Evaluating with accuracy | 99.8% accuracy, zero frauds caught | Recall, precision, PR-AUC, cost |
| 0.5 threshold | Very low recall | Choose the threshold on validation by cost or F1 |
| Resampling before the split | CV score far better than production | Resample only the training folds (imblearn Pipeline) |
| Balancing the test set | Precision looks higher than it is | The test set stays in the real distribution |
| Inflated probabilities after resampling | Exaggerated expected-loss estimates | Prior correction or recalibration |
| Very few minority examples (< 50) | No method works | More data (a longer period), simple models, anomaly detection |
| The minority share varies across random folds | Very different scores between folds | Stratified split / StratifiedKFold |

## Where it shows up in ML

- **Fraud and AML:** 0.01-1% positives; precision@k and review capacity.
- **Churn:** 1-5% a month; threshold choice together with the targeting budget (see [Uplift](#uplift)).
- **Loan default:** the probabilities feed pricing and provisioning, so calibration is critical; usually class weights + calibration, or nothing, rather than resampling.
- **Medicine:** rare-disease screening; a missed case is very costly, recall comes first.
- **Ad clicks:** billions of impressions, 0.1% clicks; undersampling the negatives + probability correction is standard.

## Python

```python
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.metrics import average_precision_score, precision_recall_curve, classification_report
from imblearn.pipeline import Pipeline            # not sklearn's Pipeline
from imblearn.over_sampling import SMOTE
from imblearn.under_sampling import RandomUnderSampler

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)
cv = StratifiedKFold(5, shuffle=True, random_state=0)

# 1) Nothing + threshold selection (often enough)
clf = LogisticRegression(max_iter=1000)
p_oof = cross_val_predict(clf, X_tr, y_tr, cv=cv, method="predict_proba")[:, 1]
c_fp, c_fn = 20, 2000
thr_cost = c_fp / (c_fp + c_fn)                           # cost-optimal threshold for calibrated probabilities
prec, rec, thr = precision_recall_curve(y_tr, p_oof)
thr_f1 = thr[np.argmax(2 * prec[:-1] * rec[:-1] / (prec[:-1] + rec[:-1] + 1e-12))]
clf.fit(X_tr, y_tr)
p_te = clf.predict_proba(X_te)[:, 1]
average_precision_score(y_te, p_te)                       # PR-AUC
print(classification_report(y_te, p_te >= thr_f1))

# 2) Class weights
LogisticRegression(class_weight="balanced", max_iter=1000)
# LightGBM: LGBMClassifier(scale_pos_weight=n_neg / n_pos)

# 3) Resampling: only in the training folds (the imblearn Pipeline guarantees it)
pipe = Pipeline([("under", RandomUnderSampler(sampling_strategy=0.1, random_state=0)),  # 1:10
                 ("smote", SMOTE(sampling_strategy=0.5, k_neighbors=5, random_state=0)),
                 ("clf", LogisticRegression(max_iter=1000))])
p_oof_rs = cross_val_predict(pipe, X_tr, y_tr, cv=cv, method="predict_proba")[:, 1]

# 4) Probability correction after undersampling
def correct(p_s, beta):                                   # beta: share of the majority class kept
    return beta * p_s / (beta * p_s - p_s + 1)
correct(0.5, 0.01)                                        # 0.0099
```

## Common mistakes

- **Reporting accuracy.**
- **Leaving the threshold at 0.5 and concluding "the model can't find fraud".**
- **Applying SMOTE before the split or before CV:** leakage.
- **Balancing the test set:** the metrics no longer reflect the real distribution in production.
- **Taking the probabilities of a model trained on balanced data as real risk.**
- **Using SMOTE automatically on every imbalanced problem:** threshold selection or class weights often give the same result more simply; strong gradient boosting models usually don't need resampling.

## Test yourself

<details><summary><b>1. 500 of 50,000 customers churned. What are the accuracy, precision and recall of a model that says "won't churn" to everyone?</b></summary>

Accuracy $= 49{,}500 / 50{,}000 = $ **99%**. Recall = 0 / 500 = **0%**. Precision is undefined (no positive predictions; sklearn reports 0). The simplest example of why accuracy misleads.
</details>

<details><summary><b>2. A missed default costs 10,000 TL, and refusing a good customer (lost profit) costs 500 TL. What is the cost-optimal threshold for calibrated probabilities?</b></summary>

Here "positive" is default. FP: refusing a good customer (500 TL), FN: approving a defaulter (10,000 TL). $t^* = 500 / (500 + 10{,}000) = $ **0.048**. Applications with a default probability above about 4.8% are refused.
</details>

<details><summary><b>3. A model was trained keeping 5% of the normal transactions (β = 0.05). For one transaction the sampled probability is 0.8. What is the true probability?</b></summary>

$p = 0.05 \times 0.8 / (0.05 \times 0.8 - 0.8 + 1) = 0.04 / 0.24 = $ **0.167**. Check with odds: sampled odds $0.8 / 0.2 = 4$, true odds $4 \times 0.05 = 0.2$, $p = 0.2 / 1.2 = 0.167$. The model says "80%"; the real risk is about 17%.
</details>

<details><summary><b>4. An analyst applied SMOTE to all the data, then split into train/test; test F1 was 0.92. In production F1 is 0.45. What happened?</b></summary>

Two mistakes at once: (1) SMOTE was applied before the split: synthetic frauds in the test set were generated between real frauds in the training set (and vice versa), so train and test share very similar points; (2) the test set was balanced too: at the real rate in production (very few frauds) precision is much lower. The right way: split first, SMOTE only on train (in CV, on the training part of each fold), test set in the real distribution.
</details>

<details><summary><b>5. SMOTE: $x_i = (1, 5)$, nearest neighbour $x_{nn} = (3, 1)$, $u = 0.5$. What is the new example?</b></summary>

$x_{\text{new}} = (1 + 0.5 \times 2,\ 5 + 0.5 \times (-4)) = $ **(2, 3)**: exactly halfway between the two points.
</details>

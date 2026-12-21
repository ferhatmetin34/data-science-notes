## Why does this topic exist?

On the [confusion matrix page](#confusion) we computed every metric for a single threshold. But a model's output is usually not a decision, it is a **score**: "this machine's chance of failing this week is 0.27". The decision appears when the score is compared with a threshold, and as the threshold changes, the whole confusion matrix changes. Judging a model at one threshold is like testing a camera in one lighting condition: in another light it may behave very differently.

The **ROC curve** and the **precision-recall (PR) curve** show a model's behaviour **at every threshold** in a single chart. This lets us separate two questions: "how well does the model rank positives above negatives?" (independent of the threshold) and "which threshold should I work at?" (a business decision).

The name ROC (receiver operating characteristic) comes from Second World War radar operators. A bright dot on the radar screen could be a plane or a flock of birds. The higher the operator turned the sensitivity, the more planes were caught, but the more bird flocks were taken for planes too. The ROC curve draws this trade-off for every setting.

> **In real life:** a wind farm operator uses a model that predicts each turbine's risk of failing next week. The maintenance crew can inspect at most 20 turbines a week. The model is chosen by ROC-AUC, but the threshold is set by maintenance capacity: the 20 riskiest turbines each week. So the team also tracks "how many of the top 20 actually failed?", the precision at that point.

**In short:** a model's scores give a different confusion matrix at every threshold; ROC and PR curves show all those thresholds in one chart and separate ranking quality from the choice of threshold.

## How is a ROC curve drawn?

On the ROC curve, the horizontal axis is the **FPR** (false positive rate, $FP/(FP+TN)$) and the vertical axis the **TPR** (true positive rate, or recall, $TP/(TP+FN)$). We start the threshold at the top and lower it step by step; each step gives one (FPR, TPR) point.

**Hand example: ten machines.** In a factory, the failure scores of 10 machines for next week and what actually happened (1: failed):

| Machine | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Score | 0.95 | 0.85 | 0.80 | 0.70 | 0.60 | 0.55 | 0.40 | 0.30 | 0.20 | 0.10 |
| Failed | 1 | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 |

4 machines failed (positive), 6 stayed healthy (negative). Lower the threshold to each machine's score in turn:

- Threshold 0.95: only machine 1 is "risky". TP 1, FP 0: TPR $1/4 = 0.25$, FPR $0/6 = 0$.
- Threshold 0.85: machine 2 joins. TPR 0.50, FPR 0.
- Threshold 0.80: machine 3 was healthy, an FP. TPR 0.50, FPR $1/6 = 0.167$.
- Threshold 0.70: TPR 0.75, FPR 0.167.
- Thresholds 0.60 and 0.55: two more healthy machines join: FPR 0.333, then 0.50; TPR 0.75.
- Threshold 0.40: the last failed machine joins: TPR 1, FPR 0.50.
- Thresholds 0.30, 0.20, 0.10: the remaining healthy machines: FPR 0.667, 0.833, 1.

Joining these points in order gives a staircase: each positive is a step up, each negative a step right. A perfect model ranks all positives before all negatives: the curve first climbs the left edge to the top, then runs right along the top. A random model moves along the diagonal.

**In short:** the ROC curve shows how TPR and FPR rise together as the threshold falls; each positive moves the curve up, each negative to the right.

## AUC: reading it as a probability

The area under the ROC curve is called the **AUC** (area under the curve). The definition in the notes is its most intuitive reading: **the probability that a randomly chosen positive scores higher than a randomly chosen negative**.

$$\text{AUC} = P\big(s(x^{+}) > s(x^{-})\big) = \frac{1}{n_+ \, n_-}\sum_{i \in +}\sum_{j \in -}\Big(\mathbb{1}[s_i > s_j] + \tfrac12\,\mathbb{1}[s_i = s_j]\Big)$$

**Terms:**
- $s(x)$: the score the model gives observation $x$; it needn't be a probability, only the ranking matters.
- $x^{+}$, $x^{-}$: a randomly chosen positive and negative observation.
- $n_+$, $n_-$: the numbers of positive and negative observations; 4 and 6 in the example, so $4 \times 6 = 24$ pairs.
- $\mathbb{1}[s_i > s_j]$: 1 if the pair's positive scores higher than its negative; ties earn half a point.

**In the hand example:** in 20 of the 24 positive-negative pairs the failed machine scores higher than the healthy one. The pairs that break the ranking: a healthy machine at 0.80 sits above the failed machine at 0.70 (1 pair), and three healthy machines at 0.80, 0.60 and 0.55 sit above the failed machine at 0.40 (3 pairs). AUC $= 20/24 = 0.833$; scikit-learn's `roc_auc_score` gives 0.833 too. This definition is a scaled version of the statistic of the **Mann-Whitney U** test.

An AUC of 0.5 is random ranking, 1 perfect ranking. An AUC below 0.5 means the model ranks backwards; flipping the scores lifts it above 0.5, but such a result is usually a sign of a bug in the labels or the code.

**What AUC doesn't say:** AUC is a **ranking** measure, unaware of the threshold and of whether the probabilities are right. A model whose scores are all halved gets the same AUC, but its probabilities are now wrong; that is the topic of [calibration](#kalibrasyon). AUC also weighs every threshold equally, while in practice we usually care only about a small slice with the highest scores (20 turbines a week, say).

**In short:** AUC is the probability that a random positive scores higher than a random negative; it measures ranking quality, not whether the probabilities are right or how well the model does at a given threshold.

## The precision-recall curve

On the PR curve the horizontal axis is **recall** (the same as TPR) and the vertical axis **precision**. The difference from ROC: both ROC axes are rates **within** the true classes (TPR within the positives, FPR within the negatives), whereas precision is a rate within the model's positive calls and so depends directly on the share of positives.

**In the hand example**, the (recall, precision) points as the threshold falls are: (0.25, 1), (0.50, 1), (0.50, 0.667), (0.75, 0.75), (0.75, 0.60), (0.75, 0.50), (1, 0.571), (1, 0.50), (1, 0.444), (1, 0.40). While the ROC curve always moves up and right, the PR curve zigzags: each new negative lowers precision, each new positive raises it.

The area under the PR curve is usually summarized by **average precision** (AP): at each step where recall increases, multiply the precision at that step by the recall increase, and add them up.

$$\text{AP} = \sum_{n} (R_n - R_{n-1})\, P_n$$

**Terms:**
- $n$: the $n$th threshold value; thresholds are sorted from high to low.
- $R_n$, $P_n$: recall and precision at the $n$th threshold. $R_n - R_{n-1}$ is above zero only when a new positive is caught.
- In the example recall rises by 0.25 four times, and the precision at those moments is 1, 1, 0.75 and 0.571: AP $= 0.25 \times (1 + 1 + 0.75 + 0.571) = 0.830$.

**Sources can give different numbers here.** You can also compute the area under the PR curve by joining the points with straight lines (the trapezoidal rule); in the hand example that gives 0.811. Davis and Goadrich (2006) showed that interpolating linearly between points in PR space is wrong, because the intermediate thresholds between two real points don't lie on that line; that's why scikit-learn's `average_precision_score` computes AP without interpolation. When reading a report that says "PR-AUC", ask which one it is.

**Where is a random model on the PR chart?** On ROC a random model is always the diagonal with AUC 0.5. On PR a random model's precision equals the share of positives at every threshold; so the "random line" is horizontal and its height depends on the data. On data with 2% positives, AP = 0.20 is a very good result (10 times better than random); on data with 50% positives it is poor.

**In short:** the PR curve shows how recall and precision change as the threshold falls; average precision reduces it to one number; a random model's PR value equals the positive share, so AP must always be read together with that base rate.

## Why look at PR on imbalanced data?

The example in the notes shows this with two numbers: with 10 positives and 100,000 negatives, model A flags 900 people and model B 90; both catch 9 positives. TPR is 0.9 for both. FPR is $891/100{,}000 = 0.0089$ for A and $81/100{,}000 = 0.0008$ for B: both very close to zero, and on the ROC chart they appear at almost the same point. But precision is $9/900 = 0.01$ for A and $9/90 = 0.10$ for B: B is ten times better. FPR's denominator is the 100,000 negatives, and that large number makes hundreds of false alarms look like "a small rate"; precision compares false alarms directly with what the model flagged.

The experiment in the Python section shows the same effect within one model. I randomly removed negatives from a boosting model's test set to change the positive share. At 5% positives, ROC-AUC 0.895 and AP 0.683; at 20%, ROC-AUC 0.896 and AP 0.823; at 50%, ROC-AUC 0.888 and AP 0.914. The model never changed; ROC-AUC stayed put, while AP rose from 0.68 to 0.91 with the base rate.

This doesn't make one metric better than the other; they answer different questions. ROC-AUC measures ranking quality independently of the base rate, so it suits comparing models across datasets or periods. AP answers "at this base rate, how much can I trust my alarms?" and is more informative in work where we hunt for rare events (fraud, failures, rare diseases). Saito and Rehmsmeier (2015) show that the PR plot is more informative than ROC on imbalanced data; the notes give the same advice.

**In short:** ROC-AUC doesn't depend on the base rate and suits comparing models; precision and AP do depend on it and show the real value of alarms for rare events; on imbalanced data report both.

## Simulation: one model, two curves

<!-- sim -->

**How to read the chart:** on the left ROC chart, the horizontal axis is the FPR (the share of negatives wrongly called positive) and the vertical axis the TPR (the share of positives caught). The blue curve is the model's behaviour at every threshold and the light blue area under it is the AUC; the dashed grey diagonal is a random model. On the right PR chart, the horizontal axis is recall and the vertical axis precision; the green curve is the model, and the dashed grey horizontal line is a random model's precision, whose height equals the positive share. The orange dot on both charts is the chosen threshold. The tiles show the ROC-AUC, the AP (with a random model's AP next to it), the TPR and FPR at the chosen threshold, and the precision.

With the defaults (separating power 1.5, positives 5%) the ROC-AUC looks good at 0.856, but the AP is only 0.331. Raising the positive share to 50% leaves the ROC-AUC at 0.856 and lifts the AP to 0.852. Lowering it to 0.5% drops the AP to 0.065, still 13 times better than a random model's 0.005. Lowering the threshold from 60 to 40 moves the orange dot right and up on ROC, right and down on PR.

## Choosing the threshold

A curve evaluates a model; a threshold sets a decision. There are four common ways to choose a threshold, and in the failure prediction experiment in the Python section three of them gave very different results (20,000 machine-days and 453 failures in the test set).

**1. Youden's J statistic:** the threshold that maximizes $J = \text{TPR} - \text{FPR}$; the point of the ROC curve farthest from the diagonal. It weighs positive and negative errors equally and ignores the base rate. In the experiment the threshold came out at 0.022: 1,842 machines were flagged and 349 of the 453 failures were caught (recall 0.770), but precision was only 0.189.

**2. The threshold that maximizes F1:** it balances precision and recall. In the experiment the threshold was 0.088: 443 machines flagged, recall 0.581, precision 0.594.

**3. Threshold by capacity (top-k):** if the crew can inspect 200 machines a week, the 200 highest-scoring machines are picked. In the experiment 173 of those 200 really failed (precision 0.865), but only 38% of the failures were caught.

**4. Threshold by cost:** if the costs of a false alarm and of a missed failure are known, pick the threshold that minimizes expected cost; with calibrated probabilities this threshold is $C_{FP}/(C_{FP}+C_{FN})$. Details are on the [cost-sensitive learning](#cost-sensitive) page.

Murphy's book gives a fifth summary too: the **equal error rate** (EER), the point where the FPR equals the FNR ($1 - \text{TPR}$); a common way to report results in biometric verification (fingerprints, face recognition).

Which one is right isn't a statistical question. Youden's J raises too many alarms for rare events; F1 doesn't know the costs; top-k fits capacity but doesn't see missed cases. Choose the method that best reflects the business decision, and set the threshold on **validation** data and measure it on test data.

**In short:** a threshold can be chosen by Youden's J, F1, capacity or cost; these give very different thresholds on the same model, and the right one depends on the business decision.

## In Python

The code generates synthetic predictive maintenance data: 40,000 machine-days, about 2% ending in a failure within a week. It compares two models' ROC-AUC and AP, shows how the same model looks when the base rate changes, computes a bootstrap confidence interval for the AUC difference, and compares three ways of choosing a threshold.

```python
import numpy as np, pandas as pd
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score, roc_curve, precision_recall_curve

# Predictive maintenance: 40,000 machine-days, about 2% end in a failure within a week
X, y = make_classification(n_samples=40000, n_features=15, n_informative=8, n_redundant=2, weights=[0.98],
                           class_sep=0.8, flip_y=0.005, random_state=11)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.5, stratify=y, random_state=0)
models = {"logistic": LogisticRegression(max_iter=2000), "boosting": HistGradientBoostingClassifier(random_state=0)}
scores = {n: m.fit(X_tr, y_tr).predict_proba(X_te)[:, 1] for n, m in models.items()}
print("failure share:", round(y_te.mean(), 4))
for n, s in scores.items():
    print(f"{n:9s} ROC-AUC {roc_auc_score(y_te, s):.3f}  PR-AUC (AP) {average_precision_score(y_te, s):.3f}")

# 1) Same model, different base rates: drop negatives to raise the failure share
r = np.random.default_rng(0); s = scores["boosting"]
pos, neg = np.where(y_te == 1)[0], np.where(y_te == 0)[0]
for share in [0.05, 0.20, 0.50]:
    keep = np.r_[pos, r.choice(neg, int(len(pos) * (1 - share) / share), replace=False)]
    print(f"failure share {share:.2f}: ROC-AUC {roc_auc_score(y_te[keep], s[keep]):.3f}  AP {average_precision_score(y_te[keep], s[keep]):.3f}")

# 2) Bootstrap confidence interval for the AUC difference
diffs = []
for _ in range(1000):
    i = r.integers(0, len(y_te), len(y_te))
    diffs.append(roc_auc_score(y_te[i], scores["boosting"][i]) - roc_auc_score(y_te[i], scores["logistic"][i]))
print("AUC difference (boosting - logistic) 95% CI:", np.percentile(diffs, [2.5, 97.5]).round(3))

# 3) Three ways to pick a threshold for the boosting model
fpr, tpr, th = roc_curve(y_te, s)
j = np.argmax(tpr - fpr)
prec, rec, th2 = precision_recall_curve(y_te, s)
f1 = 2 * prec[:-1] * rec[:-1] / (prec[:-1] + rec[:-1] + 1e-12); k = np.argmax(f1)
top = np.sort(s)[::-1][199]                                     # capacity: 200 inspections
rows = []
for name, t in [("Youden J (max TPR - FPR)", th[j]), ("max F1", th2[k]), ("top 200 machines", top)]:
    pred = s >= t
    tp = (pred & (y_te == 1)).sum(); fp = (pred & (y_te == 0)).sum()
    rows.append(dict(rule=name, threshold=t, flagged=pred.sum(), caught=tp, recall=tp / y_te.sum(), precision=tp / pred.sum()))
print(pd.DataFrame(rows).round(3).to_string(index=False))
```

Output:

```
failure share: 0.0226
logistic  ROC-AUC 0.727  PR-AUC (AP) 0.353
boosting  ROC-AUC 0.897  PR-AUC (AP) 0.599
failure share 0.05: ROC-AUC 0.895  AP 0.683
failure share 0.20: ROC-AUC 0.896  AP 0.823
failure share 0.50: ROC-AUC 0.888  AP 0.914
AUC difference (boosting - logistic) 95% CI: [0.143 0.198]
                    rule  threshold  flagged  caught  recall  precision
Youden J (max TPR - FPR)      0.022     1842     349   0.770      0.189
                  max F1      0.088      443     263   0.581      0.594
        top 200 machines      0.263      200     173   0.382      0.865
```

How to read the output: in the test set, 2.26% of the 20,000 machine-days, or 453, end in a failure. The boosting model is clearly better than logistic regression on both ROC-AUC (0.897 versus 0.727) and AP (0.599 versus 0.353); the bootstrap confidence interval (0.143 to 0.198) excludes zero, so the difference can't be explained by luck. Don't forget the base rate when reading AP: a random model's AP would be 0.023. In the threshold table, Youden's J flags 1,842 machines and catches 349 of the 453 failures, but only 19% of the alarms are right; the max-F1 threshold flags 443 machines with 59% of alarms right; 86.5% of the top 200 machines chosen by capacity really fail.

## Common problems and how to fix them

**Reporting only ROC-AUC on imbalanced data.** ROC-AUC can look high while most alarms are wrong. *Fix:* report AP together with a random model's AP (the positive share); also give the precision at the threshold you'll use.

**Taking AUC for the correctness of the probabilities.** AUC looks only at ranking; even if the probabilities are systematically high or low, AUC doesn't change. *Fix:* if the probabilities will be used, look at the [calibration](#kalibrasyon) curve and the Brier score.

**Treating small AUC differences as meaningful.** An AUC difference of 0.005 may vanish with another test set. *Fix:* compute a confidence interval with the bootstrap or DeLong's test; compare the two models' predictions on the same test set ([comparing two models](#model-karsilastirma)).

**Choosing the threshold on the test data.** If the F1-maximizing threshold is chosen on the test data, the F1 measured on that same data is optimistic. *Fix:* choose the threshold on validation data or with cross-validation, then measure it once on the test data.

**Computing PR-AUC with the trapezoidal rule.** Linear interpolation shows the PR area differently than it is (0.811 versus 0.830 in the hand example). *Fix:* use `average_precision_score` and state in the report which method was used.

**Summarizing the whole curve and missing the region of interest.** If we only care about the riskiest 1%, the rest of the curve distorts the comparison. *Fix:* use partial AUC (for example FPR between 0 and 0.05; `max_fpr` in scikit-learn), precision@k or recall@k; details are on the [ranking metrics](#ranking-metrics) page.

**Expecting a single curve for multiclass problems.** ROC and PR are defined for two classes. *Fix:* draw one-vs-rest curves for each class and take a macro or weighted average ([multiclass classification](#multiclass)).

**In short:** the common mistakes with ROC and PR are looking only at ROC-AUC on imbalanced data, taking AUC for calibration, treating small differences as meaningful, choosing the threshold on test data, computing the PR area wrongly, and missing the region of interest.

## Test yourself

<details><summary>1. Scores for 3 positives and 3 negatives: positives 0.9, 0.6, 0.3; negatives 0.8, 0.4, 0.1. What is the AUC?</summary>

There are 9 pairs. 0.9 beats all three negatives (3), 0.6 beats two (0.4 and 0.1; 2), 0.3 beats one (0.1; 1). AUC $= 6/9 = 0.667$.
</details>

<details><summary>2. A model's AUC came out at 0.30. What should you think?</summary>

The model ranks largely backwards. Flipping the scores would give AUC 0.70, but first check that labels and scores are matched correctly and the positive class is chosen correctly; this is usually a bug.
</details>

<details><summary>3. On data with 1% positives, a model's AP is 0.15. Is that good?</summary>

A random model's AP would be 0.01; the model is 15 times better. The same 0.15 on data with 50% positives would be worse than random. AP must always be read with the base rate.
</details>

<details><summary>4. Two models have the same ROC-AUC (0.85), but one has AP 0.40 and the other 0.25. How can that be?</summary>

AUC summarizes the whole ranking. The first model's top-scored part is cleaner (fewer negatives in the first ranks), while the second does better in the middle of the ranking. AP weighs the top scores more, so it shows this difference.
</details>

<details><summary>5. A hospital can send at most 50 patients a day for extra tests. Which threshold method fits?</summary>

Choosing by capacity (top-k): the 50 highest-scoring patients each day. The metrics to track are precision@50 and the share of ill patients those 50 catch (recall@50).
</details>

<details><summary>6. If we halve all of a model's scores, how do ROC-AUC and AP change?</summary>

Neither changes, because the ranking stays the same. What changes is the probabilities themselves: the model is no longer calibrated. The Brier score and the calibration curve show this.
</details>

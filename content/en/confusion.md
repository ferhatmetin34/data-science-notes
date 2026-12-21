## Why does this topic exist?

A classification model says "yes" or "no": is this email spam, is this transaction fraud, is this patient ill? It is tempting to sum up how good the model is with a single number, say "95% correct". But that number hides two important things. First, the **type** of the errors: calling a sick patient healthy and calling a healthy person sick have very different consequences. Second, the **share** of each class: if 1 in 100 transactions is fraud, a lazy model that says "none of them is fraud" is also 99% correct.

The **confusion matrix** is a simple table that compares the model's predictions with the true values and sorts them into four boxes. Every classification metric (accuracy, precision, recall, F1, MCC and others) is computed from the numbers in these four boxes. This page first explains the four boxes, then which question each metric answers and when it misleads.

> **In real life:** a bank's credit card fraud model scores 200,000 transactions a day, blocks those above the threshold and calls the customer. The call centre can make at most 400 calls a day. So the team tracks the model not by accuracy but by "how many of the transactions we block are really fraud?" (precision) and "how many of the frauds did we catch?" (recall), and sets the threshold by the call capacity.

**In short:** the confusion matrix sorts predictions into four boxes, right and wrong, positive and negative; every classification metric comes from these four numbers, and each answers a different question.

## Four boxes: TP, FP, TN, FN

In a two-class problem we call the class we care about (disease, spam, fraud) **positive** and the other **negative**. "Positive" doesn't mean "good"; it only marks the class we are looking for. Combining each observation's true value and prediction gives four cases.

**A way to remember:** the **second letter** of each abbreviation is **the model's prediction** (P: it said positive, N: it said negative), and the **first letter says whether that prediction was right** (T: right, F: wrong).

- **TP** (true positive): the model said "positive" and was right. A sick person was called "sick".
- **FP** (false positive): the model said "positive" and was wrong. A healthy person was called "sick". A **false alarm**; in statistics a **Type I error**.
- **TN** (true negative): the model said "negative" and was right. A healthy person was called "healthy".
- **FN** (false negative): the model said "negative" and was wrong. A sick person was called "healthy". A **missed case**; in statistics a **Type II error**.

The example table in the course notes:

| | Predicted: yes | Predicted: no |
|---|---|---|
| **Actual: yes** | TP = 200 | FN = 10 |
| **Actual: no** | FP = 20 | TN = 100 |

The row totals give the actual counts: 210 actual "yes", 120 actual "no"; 330 in total. The column totals give what the model said: "yes" 220 times, "no" 110 times.

**Sources draw the table in different orientations.** In the table above and in scikit-learn, rows are the truth and columns the prediction. In Murphy's book it is the other way round: rows are the prediction, columns the truth. Moreover, scikit-learn's `confusion_matrix` sorts labels from small to large, so with labels 0 and 1 the top-left corner is TN and the bottom-right is TP; the positive class sits in the second row. The first thing to do when looking at a confusion matrix is to read what the rows and columns show. In the Python example I passed `labels=[1, 0]` to put the positive class in the first row.

**In short:** TP and TN are correct predictions, FP a false alarm (Type I), FN a missed case (Type II); an abbreviation's second letter gives the prediction, the first says whether it was right; the table's orientation varies between sources.

## Metrics: which question does each answer?

The table from the notes, with the example's values:

| Metric | Formula | Example | Question |
|---|---|---|---|
| Accuracy | $(TP+TN)/N$ | 0.91 | Overall hit rate |
| Precision | $TP/(TP+FP)$ | 0.91 | How many of my "yes" calls are right? |
| Recall (TPR) | $TP/(TP+FN)$ | 0.95 | How many actual "yes" did I catch? |
| Specificity | $TN/(TN+FP)$ | 0.83 | How many actual "no" did I call "no"? |
| FPR | $FP/(FP+TN)$ | 0.17 | False alarm rate |
| F1 | $2PR/(P+R)$ | 0.93 | Balance of precision and recall |
| MCC | below | 0.80 | Uses all four cells at once |
| Prevalence | $(TP+FN)/N$ | 0.64 | Share of "yes" |

Let's open the metrics one by one. Watching each one's denominator is the easiest way to see what it measures.

**Accuracy** is the share of all predictions that are right: $(200 + 100)/330 = 0.909$. Its denominator is everyone, so the larger class decides the result.

**Precision** is the share of the model's "positive" calls that are really positive: $200/220 = 0.909$. Its denominator is the model's positive calls (the table's first column). Its question: "when the alarm goes off, can I trust it?" It matters in a spam filter, because an important work email landing in the spam folder is an expensive error.

**Recall** (sensitivity, TPR) is the share of actual positives that were caught: $200/210 = 0.952$. Its denominator is the actual positives (the table's first row). Its question: "did I miss any?" It matters in cancer screening.

**Specificity** (TNR) is the share of actual negatives correctly called "negative": $100/120 = 0.833$. Its complement, the **FPR** (false positive rate), is $1 - 0.833 = 0.167$ and is the horizontal axis of the [ROC curve](#roc-pr).

**F1** is the **harmonic mean** of precision and recall:

$$F_1 = \frac{2 \cdot P \cdot R}{P + R}, \qquad F_\beta = \frac{(1 + \beta^2) \cdot P \cdot R}{\beta^2 \cdot P + R}$$

**Terms:**
- $P$: precision; 0.909 in the example. $R$: recall; 0.952 in the example. Both are between 0 and 1.
- $F_1$: between 0 and 1; in the example $2 \times 0.909 \times 0.952 / 1.861 = 0.930$.
- $\beta$: a weight saying how many times more important recall is than precision. With $\beta = 1$, $F_\beta = F_1$; $\beta = 2$ favours recall, $\beta = 0.5$ favours precision. In the example $F_2 = 0.943$ (larger than F1 because recall is higher) and $F_{0.5} = 0.917$.

Why the harmonic rather than the arithmetic mean? Because the harmonic mean stays close to the smaller value. For a model with precision 1 and recall 0.02 the arithmetic mean is 0.51, while F1 is 0.039. If one is very bad, F1 is bad too; you can't raise F1 by sacrificing one of the two.

**In short:** accuracy looks at everyone, precision at the model's positive calls, recall at the actual positives, specificity at the actual negatives; F1 is a balance that stays close to the smaller of precision and recall.

## Which error is more costly? Six scenarios

Choosing a metric is really deciding which error is more costly. The two examples in the course notes (cancer screening and spam filter) appear here with four new scenarios.

| Scenario | Positive | What an FP means | What an FN means | Costlier error | Metric to watch |
|---|---|---|---|---|---|
| Cancer screening | Ill | A healthy person gets extra tests | An ill person is sent home | FN | Recall, $F_2$ |
| Spam filter | Spam | A work email lands in spam | A spam lands in the inbox | FP | Precision, $F_{0.5}$ |
| Card fraud alarm | Fraud | The customer's card is blocked unfairly, cost of a call | Money lost | Both; depends on the amount | Precision and recall together, cost |
| Airport security scan | Dangerous item | A passenger's bag is searched by hand | A dangerous item gets on the plane | FN (badly) | Recall |
| Court verdict | Guilty | An innocent person is convicted | A guilty person goes free | By legal tradition, FP | Precision ("benefit of the doubt") |
| Smoke alarm | Fire | It beeps while cooking | It stays silent in a fire | FN | Recall |

The smoke alarm and airport examples are cases where a false alarm is cheap and a missed case is a disaster; so these systems are deliberately set "too sensitive" and give frequent false alarms. The court example is the reverse: legal systems treat convicting an innocent person (FP) as the heavier error. Putting numbers on the costs of errors and choosing the threshold accordingly is the topic of the [cost-sensitive learning](#cost-sensitive) page.

**In short:** which metric matters depends on the costs of FP and FN; where a false alarm is cheap, recall comes first, where it is expensive, precision does.

## Simulation: move the threshold

<!-- sim -->

**How to read the chart:** on the left, the horizontal axis is the score the model gives (0 to 100) and the vertical axis the number of people around that score. The orange curve is the score distribution of the actual positives, the blue curve that of the actual negatives; the area under each curve is proportional to the number of people, so when the positive share is small the orange curve is very flat. The dashed black line is the threshold. The coloured areas are the four boxes: green TP, yellow FN, red FP, light blue TN. On the right, the horizontal axis is the threshold and the vertical axis the metric value: dashed grey accuracy, purple precision, orange recall, green F1, pink MCC. The table below shows the confusion matrix for 10,000 people, and the tiles the metrics at the chosen threshold.

With the defaults (threshold 50, positive share 10%, separating power 2) recall is 0.841 but precision 0.371: among 10,000 people the model catches 841 positives while giving 1,428 false alarms. Its accuracy is 0.841, **lower** than the 90% of a lazy model that calls everyone "negative"; yet this model is far more useful than the lazy one (MCC 0.489 versus 0). Set the positive share to 1%: recall stays the same but precision falls to 0.051. Raise the separating power to 4: F1 rises to 0.896 and MCC to 0.887.

## The accuracy paradox

The example from the notes: of 1,300 emails, 150 are spam. A model that calls all of them "not spam" is 88.5% correct, yet useless. The Akbank course slides take the same example one step further: a model that correctly labels 100 spam and 1,000 normal emails gets 84.6% accuracy and looks "worse" than the lazy model. Yet this model catches 100 of the 150 spam (recall 0.667), the lazy model none.

In the card fraud example in the Python section the paradox is even sharper: only 1.1% of test transactions are fraud. The rule "everything is legit" scores 0.989 accuracy; a real logistic regression at threshold 0.5 scores 0.992. The difference is in the third decimal, but the second model catches 32 of 113 frauds, and 32 of the 34 transactions it flags really are fraud.

**What to do?** On imbalanced data use precision, recall, F1, MCC or **balanced accuracy** (the average of recall and specificity; always 0.5 for the lazy model) instead of accuracy; always put the "predict the majority class for everyone" model in the table as a baseline; for the details, see the [imbalanced data](#dengesiz-veri) page.

**In short:** with imbalanced classes, accuracy rewards a useless model that predicts the majority class; on imbalanced data track MCC, F1, balanced accuracy, or precision and recall together.

## Precision depends on the base rate

Recall and specificity are properties of a model: they measure how well it does within the positives and within the negatives, and don't depend on the share of positives. Precision, however, depends heavily on the **base rate** (prevalence). The book *Probability and Statistics for Computer Science* explains this with a blood test for a rare disease, concluding that when the disease is very rare, even a positive test is most likely a false alarm.

With my own numbers: 100 of 100,000 people (1 in 1,000) have a disease. The test catches 99% of the ill (recall 0.99) and wrongly calls only 2% of the healthy positive (specificity 0.98). Results: TP 99, FN 1, FP 1,998, TN 97,902. Of the 2,097 people who test positive, only 99 are ill: precision 0.047. So someone who tests positive has less than a 5% chance of really being ill. Accuracy, meanwhile, looks like 0.98. This is a direct consequence of [Bayes' theorem](#olasilik-bayes): when the prior probability is very small, even a good test lifts the posterior only a little.

**What to do?** When reporting precision, also state the base rate it was measured at; precision measured on data balanced for training (half and half, say) comes out much lower in real life. Screening programmes use two-stage tests (a cheap, sensitive first test, then an expensive, precise second test for the positives).

**In short:** recall and specificity don't depend on the base rate, precision does; when searching for rare events, even a very good model can give low precision.

## MCC: the metric that uses all four cells

The **Matthews correlation coefficient** (MCC) uses all four cells of the confusion matrix and doesn't mislead even when the classes are imbalanced:

$$MCC = \frac{TP \cdot TN - FP \cdot FN}{\sqrt{(TP+FP)(TP+FN)(TN+FP)(TN+FN)}}$$

**Terms:**
- $TP \cdot TN$: the product of the correct predictions; $FP \cdot FN$: the product of the errors. The numerator asks "how much do the right calls dominate the errors?".
- The four factors in the denominator: the model's positive calls ($TP+FP$), actual positives ($TP+FN$), actual negatives ($TN+FP$), the model's negative calls ($TN+FN$). They scale the numerator and bring the result between −1 and 1.
- Result: 1 is a perfect prediction, 0 no better than a coin toss, −1 getting everything backwards. If one of the denominator's factors is zero (for instance the model never says positive), MCC is undefined and taken as 0.
- In the notes' example: $(200 \times 100 - 20 \times 10) / \sqrt{220 \times 210 \times 120 \times 110} = 19{,}800 / 24{,}695 = 0.802$.

**MCC is really a correlation.** If we write the true labels and the predictions as two columns of 0s and 1s and compute their Pearson correlation, we get MCC. This correlation between two binary variables is called the **phi coefficient** ($\phi$) in statistics; it also appears in the context of [relationships between categorical variables](#kategorik-ozet). I checked this numerically in the Python section too: in the example below both are 0.1352.

**An example where accuracy and F1 mislead and MCC doesn't.** An electricity company predicts which customers will pay their bill on time; here "pays on time" is the positive class and the majority. Of 100 customers, 95 pay and 5 don't. The model says "pays" for 94: TP 90, FN 5, FP 4, TN 1. So it spots only 1 of the 5 customers who won't pay.

- Accuracy 0.91 and F1 0.952: both make the model look great.
- Specificity 0.2: it misses 80% of the non-payers.
- MCC $= (90 \times 1 - 4 \times 5)/\sqrt{94 \times 95 \times 5 \times 6} = 70/517.6 = 0.135$: the model can barely tell payers from non-payers.

A lazy model that says "pays" for everyone would get accuracy 0.95 and F1 0.974, better than the real model on these two metrics. MCC gives the lazy model 0. F1's problem is that it never uses the true negatives (TN): when the positive class is the majority, F1 comes out high easily. Chicco and Jurman (2020) argue with examples like this that MCC is a more reliable summary than F1 and accuracy in binary classification.

**MCC has limits too.** It is a single number and doesn't know which error is costly; it treats FP and FN symmetrically. When costs differ a lot, a cost calculation is needed alongside MCC.

**In short:** MCC uses all four cells, is the correlation between the true label and the prediction, and catches cases where accuracy and F1 mislead on imbalanced data; but it doesn't know the costs of errors.

## In Python

```python
import numpy as np, pandas as pd
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (confusion_matrix, accuracy_score, precision_score, recall_score,
                             f1_score, fbeta_score, matthews_corrcoef, balanced_accuracy_score)

# 1) The notes' example: build label vectors from the four cells and let sklearn count them
TP, FN, FP, TN = 200, 10, 20, 100
y_true = np.r_[np.ones(TP + FN), np.zeros(FP + TN)].astype(int)
y_pred = np.r_[np.ones(TP), np.zeros(FN), np.ones(FP), np.zeros(TN)].astype(int)
print(confusion_matrix(y_true, y_pred, labels=[1, 0]))        # rows = truth, columns = prediction; positive first
print(f"acc {accuracy_score(y_true, y_pred):.3f}  precision {precision_score(y_true, y_pred):.3f}  "
      f"recall {recall_score(y_true, y_pred):.3f}  F1 {f1_score(y_true, y_pred):.3f}  "
      f"F2 {fbeta_score(y_true, y_pred, beta=2):.3f}  MCC {matthews_corrcoef(y_true, y_pred):.3f}")

# 2) MCC = Pearson correlation between true label and prediction (phi)
y = np.r_[np.ones(95), np.zeros(5)]                            # 95 pay, 5 don't
yh = np.r_[np.ones(90), np.zeros(5), np.ones(4), np.zeros(1)]   # TP 90, FN 5, FP 4, TN 1
print("MCC", round(matthews_corrcoef(y, yh), 4), "| Pearson", round(np.corrcoef(y, yh)[0, 1], 4),
      "| accuracy", accuracy_score(y, yh), "| F1", round(f1_score(y, yh), 3))

# 3) Card fraud: 20,000 transactions, about 1% fraud
X, y = make_classification(n_samples=20000, n_features=12, n_informative=6, weights=[0.99], class_sep=1.0,
                           flip_y=0.002, random_state=4)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.5, stratify=y, random_state=0)
p = LogisticRegression(max_iter=1000).fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
print("fraud share in test:", round(y_te.mean(), 4), "| frauds:", y_te.sum())
rows = []
for name, pred in [("everything legit", np.zeros_like(y_te)), ("threshold 0.5", p >= 0.5),
                   ("threshold 0.1", p >= 0.1), ("threshold 0.02", p >= 0.02)]:
    tn, fp, fn, tp = confusion_matrix(y_te, pred, labels=[0, 1]).ravel()
    rows.append(dict(rule=name, TP=tp, FP=fp, FN=fn, TN=tn,
                     accuracy=accuracy_score(y_te, pred), precision=precision_score(y_te, pred, zero_division=0),
                     recall=recall_score(y_te, pred), F1=f1_score(y_te, pred, zero_division=0),
                     MCC=matthews_corrcoef(y_te, pred), balanced_acc=balanced_accuracy_score(y_te, pred)))
print(pd.DataFrame(rows).round(3).to_string(index=False))
```

Output:

```
[[200  10]
 [ 20 100]]
acc 0.909  precision 0.909  recall 0.952  F1 0.930  F2 0.943  MCC 0.802
MCC 0.1352 | Pearson 0.1352 | accuracy 0.91 | F1 0.952
fraud share in test: 0.0113 | frauds: 113
            rule  TP  FP  FN   TN  accuracy  precision  recall    F1   MCC  balanced_acc
everything legit   0   0 113 9887     0.989      0.000   0.000 0.000 0.000         0.500
   threshold 0.5  32   2  81 9885     0.992      0.941   0.283 0.435 0.514         0.641
   threshold 0.1  65  99  48 9788     0.985      0.396   0.575 0.469 0.470         0.783
  threshold 0.02  78 879  35 9008     0.909      0.082   0.690 0.146 0.216         0.801
```

How to read the table: each row is a decision rule. At threshold 0.5 the model is very cautious: 32 of its 34 alarms are right (precision 0.941) but it catches only 32 of 113 frauds (recall 0.283). Lowering the threshold to 0.1 raises the frauds caught to 65 and the false alarms to 99. At 0.02, 78 frauds are caught at the price of 879 false alarms. MCC peaks at 0.5, balanced accuracy at 0.02: the two metrics recommend different thresholds, because balanced accuracy weighs recall and specificity equally, and 879 false alarms among 9,887 clean transactions lower specificity very little. Which threshold is right is decided not by a metric but by the cost of a false alarm and of a missed fraud. That is the topic of the [ROC and PR curves](#roc-pr) and [cost-sensitive learning](#cost-sensitive) pages.

## Common problems and how to fix them

**Trusting accuracy on imbalanced data.** A model that predicts the majority class gets high accuracy. *Fix:* report MCC, F1, balanced accuracy, or precision and recall together; always put the lazy model in the table as a baseline.

**Mixing up the table's orientation.** One source puts the truth in the rows, another the prediction; scikit-learn puts the positive class in the second row. *Fix:* pass the `labels` parameter explicitly and print row and column headers (`ConfusionMatrixDisplay` or pandas `crosstab`).

**Choosing the wrong positive class.** Precision, recall and F1 depend on which class counts as "positive"; in the electricity bill example, choosing "doesn't pay" as positive would have given a very low F1. *Fix:* choose the class of interest, usually the rare one, as positive (`pos_label`); if unsure, look at a symmetric metric like MCC.

**Not questioning the default 0.5 threshold.** The threshold is part of a decision, not of a model; 0.5 only makes sense when classes are balanced and error costs equal. *Fix:* choose the threshold on validation data by cost or capacity (400 calls a day, say); if the probabilities aren't calibrated, [calibrate](#kalibrasyon) first.

**Carrying precision measured on balanced data into real life.** If the training data was oversampled or undersampled, precision is much lower at the real base rate. *Fix:* measure metrics on a test set that keeps the real class shares.

**Trusting a single test split.** In a rare class, a few observations changing moves recall a lot; with 113 frauds a single case shifts recall by 0.009. *Fix:* stratified [cross-validation](#capraz-dogrulama), confidence intervals for metrics (bootstrap), and [McNemar's test](#model-karsilastirma) when comparing two models.

**In short:** the common mistakes with confusion matrix metrics are accuracy on imbalanced data, mixing up the table's orientation and the positive class, an unquestioned 0.5 threshold, precision measured on balanced data, and trusting a single split.

## Test yourself: TP, FP, TN or FN?

<details><summary>1. A COVID test said "positive" for a healthy person. (Positive class: ill)</summary>

**FP.** The model said "positive" (second letter P) and was wrong (first letter F).
</details>

<details><summary>2. A spam filter let a real spam into the inbox. (Positive class: spam)</summary>

**FN.** The model said "negative" (not spam) and was wrong.
</details>

<details><summary>3. A fraud model left a normal purchase alone. (Positive class: fraud)</summary>

**TN.** The model said "negative" and was right.
</details>

<details><summary>4. A smoke alarm went off in a real fire. (Positive class: fire)</summary>

**TP.**
</details>

<details><summary>5. A model has TP = 30, FP = 10, FN = 20, TN = 940. What are precision, recall, F1 and accuracy?</summary>

Precision $30/40 = 0.75$; recall $30/50 = 0.60$; F1 $= 2 \times 0.75 \times 0.60/1.35 = 0.667$; accuracy $970/1000 = 0.97$. Accuracy looks high, but 40% of the positives are missed.
</details>

<details><summary>6. A disease affects 1 in 1,000 people. What is roughly the precision of a test with recall 0.99 and specificity 0.99?</summary>

Among 100,000 people there are 100 ill: TP 99, FP $0.01 \times 99{,}900 \approx 999$. Precision $99/1{,}098 \approx 0.09$. Only 9% of those who test positive are ill.
</details>

<details><summary>7. On data where the positive class is 95%, F1 = 0.97. Can we say the model is good?</summary>

Not on its own. A model that calls everyone "positive" also gets F1 = 0.974. Look at specificity and MCC, and compare with the baseline.
</details>

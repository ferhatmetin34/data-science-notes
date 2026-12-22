## Why this topic exists

If you evaluate a model on the data you trained it with, the score comes out **optimistic**, because the model has partly memorized that data ([Bias-variance](#bias-varyans)). The only way to estimate real performance is to measure on data the model has **never seen**. But data are limited: how much should go to training and how much to measuring? What if the held-out part turns out lucky or unlucky? How does looking at the same data again and again while choosing hyperparameters spoil the score?

This page answers those questions: splitting the data into **train / dev (validation) / test**, and getting a reliable estimate from limited data with **cross-validation**.

> **In real life:** a hospital builds a model that diagnoses pneumonia from X-rays. The same patient has several X-rays taken on different days. When images are split at random, one X-ray of a patient lands in training and another in testing; the model recognizes patient-specific details (bone structure, device marks) and scores high. At a new hospital, performance collapses. The split should have been **by patient**: Group K-Fold.

## Train, dev and test

- **Train:** fit the model. **Validation:** choose the model and its hyperparameters. **Test:** measure once at the very end.

Why three parts? When you try 50 different settings on a validation set, the best-looking setting's validation score is partly luck; the validation set is now "seen" data ([Learning theory](#ogrenme-teorisi)). The test set never took part in that selection, so it gives an honest final measurement. If you change something after looking at the test set, the test set turns into a validation set.

**How big?**
- Small data (thousands of rows): the classic 60 / 20 / 20, or set aside a test set and cross-validate on the rest.
- Big data (millions of rows): 98 / 1 / 1 is enough. 1% of 1 million rows is 10,000 rows; at that size an 80%-accurate model's score is measured to within $\pm 1.96\sqrt{0.8 \cdot 0.2 / 10{,}000} = \pm 0.8$ points.

**Dev and test should come from the same distribution, and that distribution should be the data you'll actually face.** Say you're building a cat recognizer for an app: the training data are 200,000 professional photos gathered from the web, but users will take blurry, badly lit phone photos. Build the dev and test sets from **user photos** (the training set can differ). Otherwise you'll optimize for nice photos and fail in reality. If the training and dev distributions differ, set aside a small "train-dev" set from the training distribution to measure the gap between them ([Error analysis](#hata-analizi)).

## K-fold cross-validation

![K-fold](gorseller/08_kfold.png)

Split the data into $k$ equal parts. In each round use one part for validation and the remaining $k - 1$ for training; average the $k$ rounds' scores. Every example is used for validation exactly once, so all the data contribute to both training and measuring.

- $k$ is usually 5 or 10. Larger $k$ lowers bias but costs more.

**Worked example:** 5-fold, fold accuracies 0.80, 0.85, 0.78, 0.90, 0.82.

- Mean: $4.15 / 5 = $ **0.830**.
- Standard deviation (across folds): deviations −0.03, 0.02, −0.05, 0.07, −0.01; sum of squares 0.0088; $\sqrt{0.0088 / 4} = $ **0.047**.
- The standard error of the mean, roughly $0.047 / \sqrt 5 = $ **0.021**. Report: "5-fold CV accuracy 83% ± 2". (Because the folds share data, this standard error is a little optimistic.)

**Why not a single split?** In a single 80%/20% split, the score comes only from the 20% part and depends on the luck of the split. On a 200-row dataset a single split's score can swing ±12 points by chance; a 5-fold average ±5.5 points. The lower part of the simulation shows this.

**Which k?** Small $k$ (e.g. 3): each model's training set is smaller, so the score is a bit pessimistic (high bias). Large $k$ (e.g. LOOCV, $k = n$): the training sets are almost all the data, but because the folds are so alike the estimate can have high variance, and it costs $n$ times as much. 5 and 10 are a good balance in practice.

<!-- sim -->

## Which splitting strategy?

| Method | When |
|---|---|
| K-Fold | General purpose |
| Stratified | Imbalanced classes |
| Group | When the same customer has several rows |
| TimeSeriesSplit | When time order matters; don't predict the past with the future |
| Repeated | To measure how stable the score is |
| LOOCV | Very small data |
| Nested | Both tuning and an unbiased performance estimate |
| Single split | Millions of rows |

- **Stratified:** 100 rows with 5% positives (5 of them) and $k = 5$: a random split may leave one fold with no positives, where recall or AUC can't be computed. Stratified puts 1 positive in each fold. It should be the default for classification ([Imbalanced data](#dengesiz-veri)).
- **Group:** rows of the same customer, patient, device or session stay in the same fold. Otherwise the model cheats with "I know this person" ([Leakage](#leakage): there, random CV gave 83% and group CV 55%; real performance was 56%).
- **TimeSeriesSplit:** 12 months of data, 3 splits: train on months 1-6, predict 7-8; train on 1-8, predict 9-10; train on 1-10, predict 11-12. The future never enters training ([Time series backtesting](#ts-backtest)).
- **Repeated K-Fold:** repeats K-fold several times with different shuffles; it reduces how much the estimate depends on the split, especially on small data.

### LOOCV, leave-one-group-out and leave-p-out

**Leave-one-out (LOOCV)** leaves out a single observation in each round. With 20 observations, 20 models are trained. For errors like MSE or MAE this is fine: each round gives one error and the 20 errors are averaged.

But classification metrics can't be computed on a single observation. On a one-observation fold, accuracy is either 0 or 1. If the model called that observation "negative", there is no positive prediction at all and precision is undefined. ROC-AUC needs at least one positive and one negative.

- **Fix:** don't compute the metric per fold. Collect the predictions of all rounds (out-of-fold predictions, `cross_val_predict` in scikit-learn), then compute precision, recall or AUC once over all 20 predictions.

**Leave-one-group-out** leaves out a whole group in each round. With data from 8 hospitals there are 8 rounds: in each, all patients of one hospital are the test set and the other 7 hospitals are the training set. If the question is "how good is the model in a hospital it has never seen?", this is the right split.

**Leave-p-out** tries **every** possible test set of $p$ observations. The numbers explode fast: with 20 observations, $p = 2$ needs $\binom{20}{2} = 190$ models and $p = 5$ needs 15,504; with 100 observations, $p = 5$ needs about 75 million. So it is used only on very small data; in practice repeated k-fold is preferred.

## Nested cross-validation

If you choose hyperparameters with CV and report **the same** CV score, the score is optimistic: you chose the best setting by looking at those folds. **Nested CV** uses two loops:

- **Inner loop:** inside each outer training part, runs CV and picks the best hyperparameters.
- **Outer loop:** measures the model trained with the chosen setting on the outer validation part, which the inner loop never saw.

The cost: 5 outer × 3 inner folds × 20 hyperparameter combinations = 300 fits (+ 5 refits). Expensive, but on small data it is the right way to both tune and get an honest performance estimate. On big data, keeping a separate test set is more practical.

**It is normal for each outer round to pick different hyperparameters.** Over 5 outer rounds, the inner loop might pick 4, 6, 4, 5, 4 for `max_depth`. This isn't a bug: nested CV measures not one fixed model but **the whole "tune and train" procedure**. The score you report estimates what to expect if you apply that procedure to new data.

- **How is the final model built?** Run the inner tuning search once more on all the training data and train the final model with the chosen setting.
- **Warning sign:** if the chosen values differ a lot from round to round (2, 15, 4, 30) and the scores also swing, either the data is small or the result isn't very sensitive to this hyperparameter. In the second case, picking the simplest (smallest) value makes sense.

## Practical rules

1. **Preprocessing inside the fold:** scaling, imputation, target encoding and feature selection must be fitted in each fold on that fold's training part only. The easiest way is a `Pipeline` ([Leakage](#leakage), [Feature selection](#ozellik-secimi)).
2. **CV is for choosing a model, not for the final model:** after finding the best setting, retrain the model on **all** the training data.
3. **Compare models on the same folds:** evaluate two models with the same splits and look at the per-fold difference; more reliable than comparing separate averages.
4. **Report the spread across folds:** "83% ± 2" says far more than a bare "83%".
5. **Look at the test set once.**

## Python

```python
import numpy as np
from sklearn.model_selection import (KFold, StratifiedKFold, GroupKFold, TimeSeriesSplit,
                                     StratifiedGroupKFold, cross_val_score, GridSearchCV, train_test_split)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.datasets import make_classification

X, y = make_classification(n_samples=1000, weights=[0.9], random_state=0)
groups = np.repeat(np.arange(250), 4)                       # 4 rows per customer

# Set the test set aside first, then don't touch it
X_tr, X_te, y_tr, y_te, g_tr, g_te = train_test_split(X, y, groups, test_size=0.2, stratify=y, random_state=0)

model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))   # preprocessing inside the fold
for cv in [StratifiedKFold(5, shuffle=True, random_state=0), StratifiedGroupKFold(5)]:
    s = cross_val_score(model, X_tr, y_tr, cv=cv, groups=g_tr, scoring='roc_auc')
    print(type(cv).__name__, s.mean().round(3), '±', s.std().round(3))

# Nested CV: the inner loop tunes, the outer loop measures
inner = GridSearchCV(model, {'logisticregression__C': [0.01, 0.1, 1, 10]}, cv=3, scoring='roc_auc')
outer = cross_val_score(inner, X_tr, y_tr, cv=StratifiedKFold(5, shuffle=True, random_state=1), scoring='roc_auc')
outer.mean()

# The final model: on all training data, then test once at the end
final = inner.fit(X_tr, y_tr).best_estimator_
final.score(X_te, y_te)

# Time series
for tr_idx, va_idx in TimeSeriesSplit(n_splits=3, test_size=2).split(np.arange(12)):
    print(tr_idx + 1, va_idx + 1)
```

## Common mistakes

- **Applying scaling or feature selection to all data before CV:** validation information leaks into training.
- **Spreading one person's rows across folds:** the score inflates and collapses in production.
- **Splitting a time series with shuffling:** the model sees the future.
- **Reporting the CV score used for tuning as final performance:** use nested CV or a separate test set.
- **Changing the model after looking at the test set:** the test set is no longer a test set.
- **Picking dev and test sets from a different distribution than real use:** you optimize for the wrong target.

## Test yourself

<details><summary><b>1. In 10-fold CV the fold scores average 0.76 with a standard deviation of 0.06. What is the approximate standard error of the mean?</b></summary>

$0.06 / \sqrt{10} \approx$ **0.019**. Report: about 76% ± 2 (a slightly optimistic margin, since the folds share data).
</details>

<details><summary><b>2. On an e-commerce site each user has several sessions, and a model for "will this session end in a purchase?" is being built. Which CV?</b></summary>

**Group K-Fold** (by user), or **StratifiedGroupKFold** if the classes are imbalanced. If sessions span time and the model will predict the future, splitting by time (training on earlier user-periods and measuring on later ones) is more realistic.
</details>

<details><summary><b>3. With 2 million rows, what do you do instead of 10-fold CV?</b></summary>

A single train / dev / test split (e.g. 98 / 1 / 1) is enough: the dev and test sets each have 20,000 rows, and the score is measured very stably at that size. 10-fold CV costs 10 times the training and adds almost no information.
</details>

<details><summary><b>4. How many models does nested CV train with 5 outer folds, 4 inner folds and 30 hyperparameter combinations?</b></summary>

$5 \times 4 \times 30 = $ **600** models, plus 1 refit with the best setting per outer fold: 605.
</details>

<details><summary><b>5. CV found the best setting C = 1. How do you train the final model?</b></summary>

Retrain with C = 1 on **all the training data** (all the folds used in CV together); don't pick one of the fold models. Then measure once on the held-out test set.
</details>

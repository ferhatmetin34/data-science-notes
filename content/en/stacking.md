## Why does this topic exist?

A hospital asks three specialists about a hard case: a radiologist, a pathologist and an internist. Each examines the patient with their own tools and sees different clues; one notices a shadow on the scan, one the tissue sample, one the blood values. A decision that combines all three opinions is usually sturdier than any one of them alone. But only if the specialists really look at different things: if all three study the same scan and misread the same shadow, three opinions are no more than one.

Machine learning uses the same idea: combine the predictions of different models. [Bagging](#bagging) and [boosting](#boosting) combine copies of the same kind of model (usually trees). The methods on this page combine **different kinds** of models: a logistic regression, a random forest and a k-nearest-neighbours model, for example. There are three routes:

- **Voting:** the models' predictions are combined by a fixed rule: a majority vote, or the average of probabilities (or regression predictions).
- **Stacking:** a second model, a **meta-model**, decides how much to trust each model; it is trained on the base models' predictions on data they didn't see.
- **Blending:** a simpler kind of stacking; the meta-model is trained on a single piece (holdout) set aside from the training data.

Chollet's *Deep Learning with Python* tells this idea with the parable of the blind men and the elephant and stresses the same point: what makes an ensemble strong isn't how good the best model is but how **different** the models are. The book recounts a Kaggle competition where a much weaker but very different model entered the ensemble with a small weight and improved the result markedly.

> **In real life:** a credit card fraud team uses three models: a gradient boosting model on numeric features such as amount and hour, a distance-based model that measures departures from the cardholder's past spending, and a logistic regression containing rule-based alerts. Each transaction's fraud score comes from a small logistic regression (the meta-model) that combines the three models' probabilities. The meta-model's weights are relearned every month on data the base models haven't seen.

**In short:** voting, stacking and blending combine the predictions of different kinds of models; the combination works when the models are good and make different errors.

## Voting: hard and soft

**Hard voting** counts each model's predicted class as one vote and picks the class with the most votes. **Soft voting** averages the models' probabilities and picks the class with the highest average probability. For a two-class problem:

$$\hat y_{\text{hard}} = \mathbb{1}\Big[\sum_{m=1}^{M} \mathbb{1}\big[p_m(x) \ge 0.5\big] > \tfrac{M}{2}\Big], \qquad \hat p_{\text{soft}}(x) = \frac{\sum_{m=1}^{M} w_m\, p_m(x)}{\sum_{m=1}^{M} w_m}$$

**Terms:**
- $M$: number of models in the ensemble; 3 in the example.
- $p_m(x)$: model $m$'s probability that observation $x$ belongs to the positive class ("spam" in the example); between 0 and 1.
- $\mathbb{1}[\cdot]$: an indicator that is 1 if the condition inside holds and 0 otherwise. The inner one counts each model's vote, the outer one asks "are more than half the votes positive?".
- $w_m$: model $m$'s weight; all 1 in equal-weight soft voting. In the weighted version of the example, logistic regression gets 2 and the others 1.
- $\hat p_{\text{soft}}(x)$: the ensemble's probability; 0.5 or more means the positive class.

**Hand example: four emails, three models.** In a spam filter, a logistic regression, a random forest and a k-NN give these spam probabilities for four emails. Only the third email is really spam.

| Email | Logistic | Forest | k-NN | Truth |
|---|---|---|---|---|
| 1 | 0.55 | 0.52 | 0.10 | not spam |
| 2 | 0.80 | 0.30 | 0.35 | not spam |
| 3 | 0.40 | 0.45 | 0.95 | spam |
| 4 | 0.20 | 0.60 | 0.15 | not spam |

**Hard voting:** on the first email, logistic and forest say "spam" (0.55 and 0.52, both above 0.5), k-NN says "not"; the majority says "spam" and the decision is wrong. On the third email only k-NN says "spam", and the majority says "not"; wrong again. Hard voting gets two of the four emails right.

**Soft voting:** the average probabilities are 0.39, 0.483, 0.60 and 0.317. On the first email the two "spam" votes were weak (0.55 and 0.52, almost undecided) while k-NN's "not" was strong (0.10); the average accounts for that and says "not" at 0.39. On the third email k-NN's very confident "spam" (0.95) outweighs the other two's undecided "not" (0.40 and 0.45). Soft voting gets all four right. The difference: hard voting counts "0.52" and "0.99" as the same vote, while soft voting also weighs how sure each model is.

**Weighted soft voting:** give logistic regression weight 2 and the others 1. The probabilities become 0.43, 0.5625, 0.55 and 0.2875, and three of the four emails are right: on the second email, logistic's wrong and confident prediction (0.80) counted twice and pushed the result above 0.5. A weight can hurt when the weighted model is wrong on that observation; weights should be chosen from data, not by eye. The method that does this is stacking.

The k-nearest-neighbours section of the Akbank course slides makes the same distinction for neighbours: a majority vote is like "a democracy where every vote is equal", while a distance-weighted vote is like "shareholders who vote in proportion to their stake". The choice between equal and weighted votes in ensembles rests on the same logic.

**When does hard voting help?** The calculation on the [bagging page](#bagging) shows that the majority vote of **independent** models with accuracy 0.7 rises to 0.784 with 3 models and 0.922 with 11 (Condorcet's jury theorem). But that rests on "independent"; if the models are wrong on the same observations, the gain fades fast. The next section shows this with numbers.

**Soft voting has a requirement:** the probabilities must be **calibrated**, meaning a model that says "0.8" is right about 80% of the time. A model like Naive Bayes, which piles its probabilities at 0 and 1, has an outsized effect on the average. Exactly that happened in the experiment in the Python section: Naive Bayes had a log loss of 0.5952, and equal-weight soft voting's accuracy (95.84%) fell below even the best single model's (97.54%). *Fix:* [calibrate](#kalibrasyon) the probabilities first, give the poorly calibrated model a small weight, or let stacking learn the weights.

**In regression** there is no vote; `VotingRegressor` takes the (weighted) average of the predictions. The idea is the same as soft voting.

**In short:** hard voting counts class votes, soft voting averages probabilities and also accounts for how sure each model is; soft voting is usually better but needs calibrated probabilities.

## Why averaging works, and when it doesn't

Consider the errors of two models. Model A's error (prediction minus truth) averages zero with standard deviation $\sigma_A$; model B's has $\sigma_B$. The correlation of the two errors is $\rho$. If the ensemble predicts $w \cdot A + (1 - w) \cdot B$, its error combines with the same weights:

$$\text{MSE}(w) = w^2\sigma_A^2 + (1 - w)^2\sigma_B^2 + 2w(1 - w)\rho\,\sigma_A\sigma_B, \qquad w^{*} = \frac{\sigma_B^2 - \rho\,\sigma_A\sigma_B}{\sigma_A^2 + \sigma_B^2 - 2\rho\,\sigma_A\sigma_B}$$

**Terms:**
- $\sigma_A$, $\sigma_B$: standard deviations of the two models' errors, in the same unit as the predicted value. In the example $\sigma_A = 2$, $\sigma_B = 3$ (say, thousands of units of daily sales). Since the errors average zero, $\sigma^2$ is that model's MSE: 4 for A, 9 for B.
- $\rho$: the correlation of the two models' errors, between −1 and 1. $\rho = 1$ means both models err in the same direction and proportionally on every observation; $\rho = 0$ means one model's error says nothing about the other's.
- $w$: model A's weight; B's weight is $1 - w$.
- $2w(1 - w)\rho\sigma_A\sigma_B$: the term that comes from errors moving together. As $\rho$ grows, this term grows and the gain from averaging shrinks.
- $w^{*}$: the weight that minimizes the MSE.

**Hand example.** Let $\sigma_A = 2$, $\sigma_B = 3$. If the errors are independent ($\rho = 0$), the equal average has MSE $0.25 \times 4 + 0.25 \times 9 = 3.25$: lower even than the 4 of A, the better model alone. The best weight is $w^{*} = 9/13 \approx 0.692$ with MSE $36/13 \approx 2.77$. Adding the weaker B still cut the error by 31%. With correlation $\rho = 0.5$, the equal average's MSE rises to $3.25 + 2 \times 0.25 \times 0.5 \times 6 = 4.75$, **worse** than A's 4 alone; but the best weight $w^{*} = 6/7 \approx 0.857$ brings the MSE down to 3.86. With correlation 0.9 the formula gives $w^{*} = 1.64$, asking for a negative weight on B: the two models err in nearly the same place, so B brings no new information. Keeping weights between 0 and 1, the best choice is A alone.

This formula is the two-model, weighted version of the bagging formula in the VM 532 lecture notes: the variance of the average of $B$ models with equal variance and pairwise correlation $\rho$ is $\rho\sigma^2 + (1 - \rho)\sigma^2/B$. As the number of models grows the second term shrinks, but the first term, the shared error, never does.

Three lessons follow. First, combining models that make different errors can make even a weak model valuable. Second, combining a good and a bad model with equal weights can be worse than the good model alone. Chollet makes the same warning: a plain average works when the models are about equally good. Third, the weights should be learned from data; that is stacking's job.

**In short:** the gain from averaging depends on the correlation of the errors; with low correlation even a weak model improves the ensemble, with high correlation the gain disappears, and bad weights can make the ensemble worse than the best single model.

## Simulation: averaging two models

<!-- sim -->

**How to read the chart:** on the left, the horizontal axis is model A's weight $w$: 0 means "B only", 1 means "A only". The vertical axis is the ensemble's MSE (error variance, in squared prediction units). The thick blue curve is the MSE at your chosen correlation; the light blue and light red dashed curves are the $\rho = 0$ and $\rho = 0.9$ cases for comparison. The grey dotted horizontal line is the better single model's MSE: where the blue curve dips below it, the ensemble beats the best single model. The yellow dot is the equal weight, the green dot the best weight, the pink ring your chosen weight. On the right, each dot is an observation: the horizontal axis is A's error and the vertical axis B's error on it; the closer the dots lie to the dashed diagonal, the more the two models err in the same place. The tiles give the better single model's and the equal average's MSE, the MSE at the best weight, and how many percent your weight's MSE differs from the better single model.

With the defaults ($\sigma_A = 2$, $\sigma_B = 3$, $\rho = 0.5$), the equal average at 4.75 is worse than A (by 19%); moving the weight to 0.86 brings the MSE to 3.86, beating A by 4%. Move the correlation to 0: even the equal average falls to 3.25, and the best weight reaches 2.77. Raise the correlation to 0.9: the best weight becomes 1, meaning B contributes nothing. Then make the two standard deviations equal (both 2): now the best weight is 0.5 at every correlation, and the equal average is always best.

## Stacking: teaching the weights to a model

Instead of choosing weights by hand we can learn them from data: make the base models' predictions the columns of a new table and train a model that predicts the target from those columns. This second model is called the **meta-model**, and the method is called **stacking** or **stacked generalization** (Wolpert, 1992).

There is a trap here. Murphy's book states it plainly: if we learn the weights from the base models' predictions **on the training data**, the most complex model gets the largest weight, because it memorized the training data best. A 1-nearest-neighbour model, for instance, makes no error on the training data, since every training observation's nearest neighbour is itself. The meta-model sees this and gives it all the weight; on new data it is the worst model.

The fix is to train the meta-model on the base models' predictions on data they **didn't see**. Murphy writes this with leave-one-out (LOOCV) predictions; in practice k-fold cross-validation is used, and these predictions are called **out-of-fold** (OOF) predictions:

1. Split the training data into k parts (say 5).
2. For each part, train the base models on the other 4 parts and predict this part. In the end every training observation has a prediction from a model that never saw it.
3. Train the meta-model on these OOF predictions.
4. Retrain the base models once on all the training data; on new data they predict first, then the meta-model combines their predictions.

```mermaid
flowchart LR
  T[Training data] --> F[5-fold split]
  F --> O[Out-of-fold predictions for each model]
  O --> M[Meta-model learns the target from OOF predictions]
  T --> B[Base models retrained on all training data]
  N[New data] --> B
  B --> P[Base predictions]
  P --> M
  M --> S[Final prediction]
```

Stacking's goal is to choose the base models' weights to minimize:

$$\hat w = \arg\min_{w} \sum_{i=1}^{N} L\Big(y_i,\; \sum_{m=1}^{M} w_m\, \hat f_m^{(-k(i))}(x_i)\Big)$$

**Terms:**
- $N$: number of training observations; $y_i$: the true value of observation $i$.
- $L$: the loss function; squared error in regression, log loss in classification.
- $\hat f_m^{(-k(i))}(x_i)$: the prediction for $x_i$ from a version of model $m$ trained **leaving out** the fold $k(i)$ that contains observation $i$. The superscript $-k(i)$ means "the model making this prediction never saw $i$". In Murphy's LOOCV version every fold is a single observation.
- $w_m$: model $m$'s weight in the meta-model. When the meta-model is linear these weights can be read directly; an intercept may be added too.

**How to choose the meta-model?** It is usually kept simple: Ridge or a linear regression with non-negative weights for regression, logistic regression for classification. Breiman (1996) showed that constraining the weights to be non-negative makes stacking more stable; the request for a negative weight in the $\rho = 0.9$ example above shows how an unconstrained meta-model can become unstable. A complex meta-model (a deep boosting model, say) easily overfits an OOF table with a handful of columns. Murphy also notes that stacking is more robust than Bayesian model averaging (BMA) when the true model isn't among the candidates, and that in the Netflix competition the team "The Ensemble" used it to tie the winning team's score.

**Leakage experiment.** On the diabetes data (a one-year disease progression score, 442 patients) I built three base models: Ridge, random forest and 1-nearest-neighbour. The meta-model is a linear regression with non-negative weights. Trained on the base models' predictions **on the training data**, the meta-model's weights were [0, 0, 1]: all weight went to 1-NN, which makes no training error, and the test RMSE was 73.12. Trained on **OOF** predictions, the weights were [0.88, 0.48, 0]: it learned that 1-NN is useless on new data and gave it zero weight; the test RMSE fell to 56.60.

**In short:** stacking teaches the base models' weights to a meta-model; the meta-model must be trained on the base models' predictions on data they didn't see (out-of-fold), otherwise it gives all the weight to the memorizing model.

## Blending: stacking with a single held-out piece

**Blending** is a term popularized around the Netflix competition and Kaggle. A part of the training data (say 30%) is set aside; the base models are trained on the remaining 70%, predict the held-out 30%, and the meta-model is trained on those predictions. It is much simpler than out-of-fold predictions: each base model is trained once and there is no leakage risk, since the held-out piece never enters the base models' training. The price: the base models see only 70% of the data and the meta-model is trained on just the 30% piece.

The sources don't always use these two terms the same way. Some writers and libraries use "blending" for a weighted average whose weights are picked on validation data by hand or with a simple optimizer; the suggestion in Chollet's book to "find the weights on validation data with random search or Nelder-Mead" is close to that meaning. On this page, blending means stacking with the meta-model trained on a single holdout piece.

In the experiment, blending's RMSE on the diabetes data was 56.21: worse than stacking (55.29) and even the plain average (55.92). On a small dataset of 442 patients, withholding 30% of the data from the base models and training the meta-model on about 100 observations was costly. On breast cancer classification, blending's accuracy was 96.90% and its log loss 0.1091, against 97.60% and 0.0799 for stacking. Blending makes sense on large data (hundreds of thousands of rows) where training the base models is very expensive and repeating it k times isn't affordable.

**In short:** blending trains the meta-model on a single held-out piece; it is simple and fast but spends data by splitting it, so on small data it is usually worse than stacking.

## Experiment: single models, voting, stacking and blending

**Classification: breast tumour diagnosis** (569 patients, 30 numeric features). Four base models: logistic regression, random forest, k-NN (15 neighbours) and Gaussian Naive Bayes. All numbers are means over 5-fold cross-validation repeated 3 times.

| Model | Accuracy | Log loss |
|---|---|---|
| Logistic regression | 0.9754 | 0.0755 |
| Random forest | 0.9602 | 0.1355 |
| k-NN | 0.9631 | 0.1878 |
| Naive Bayes | 0.9373 | 0.5952 |
| Hard voting | 0.9678 | |
| Soft voting (equal) | 0.9584 | 0.0995 |
| Soft voting (weight 2 on logistic) | 0.9660 | 0.0922 |
| Stacking (logistic meta-model) | 0.9760 | 0.0799 |
| Blending (70/30) | 0.9690 | 0.1091 |

How to read the table: higher accuracy and lower log loss are better. Hard voting gives no log loss because it produces no probabilities. On this data logistic regression alone is very strong; stacking matches it on accuracy (0.9760 versus 0.9754) and trails slightly on log loss (0.0799 versus 0.0755). Equal soft voting fell below the best single model because of Naive Bayes's overconfident probabilities. The base models' OOF errors had correlations between 0.61 and 0.87: the models go wrong on similar observations, which limits the ensemble's gain. That is an honest result: when one model is already very good and the others are clearly worse and make similar errors, combining gains little.

**Regression: diabetes progression score** (442 patients, 10 features). Three base models: Ridge, random forest and k-NN (20 neighbours).

| Model | RMSE |
|---|---|
| Ridge | 58.39 |
| Random forest | 56.46 |
| k-NN | 56.85 |
| VotingRegressor (equal average) | 55.92 |
| StackingRegressor (RidgeCV meta-model) | 55.29 |
| Blending (70/30) | 56.21 |

Here the three models are of similar quality and all of different kinds; even the equal average beats the best single model (55.92 versus 56.46), and stacking is a little better still (55.29). The meta-model's learned weights are Ridge 0.458, forest 0.251, k-NN 0.592. Don't be surprised that they sum to more than 1: the meta-model was trained with an intercept, and the weights aren't required to sum to 1.

**In short:** the ensembles beat the best single model when the base models were of similar quality and different kinds (the regression example); when one model was much better than the rest (the classification example), stacking only matched it.

## Which to use when?

| Situation | Suggestion |
|---|---|
| Models of similar quality, a quick gain wanted | Soft voting or VotingRegressor |
| One model clearly better | Try that model alone first; for an ensemble, stacking or a weighted average with weights learned on validation data |
| Probabilities not calibrated (Naive Bayes, SVM, trees) | Calibrate first; then soft voting or stacking with a logistic meta-model |
| Small data (a few thousand rows or fewer) | Stacking with out-of-fold predictions; avoid blending |
| Very large data, training base models k times is expensive | Blending |
| Interpretability and production maintenance matter | Few models, a simple meta-model; report the weights |

Keep in mind that an ensemble always adds complexity. In production every base model must be monitored and retrained separately, and all of them must produce predictions at the same time. If the gain is small (as in the classification example), a single model is usually the better choice.

## In Python

The code below reproduces the two experiments above and the leakage experiment. scikit-learn's `StackingClassifier` and `StackingRegressor` produce the out-of-fold predictions themselves (`cv=5`); blending is written by hand.

```python
import numpy as np
import pandas as pd
from sklearn.datasets import load_breast_cancer, load_diabetes
from sklearn.model_selection import (RepeatedStratifiedKFold, RepeatedKFold, cross_validate,
                                     cross_val_predict, KFold, train_test_split)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression, Ridge, RidgeCV
from sklearn.ensemble import (RandomForestClassifier, RandomForestRegressor, VotingClassifier,
                              VotingRegressor, StackingClassifier, StackingRegressor)
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.naive_bayes import GaussianNB
from sklearn.base import clone

# 1) Classification: breast tumour diagnosis, four different base models
X, y = load_breast_cancer(return_X_y=True)
base = [("logistic", make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))),
        ("forest", RandomForestClassifier(n_estimators=300, random_state=0)),
        ("knn", make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=15))),
        ("bayes", GaussianNB())]
models = dict(base)
models["hard voting"] = VotingClassifier(base, voting="hard")
models["soft voting"] = VotingClassifier(base, voting="soft")
models["weighted soft"] = VotingClassifier(base, voting="soft", weights=[2, 1, 1, 1])
models["stacking"] = StackingClassifier(base, final_estimator=LogisticRegression(max_iter=1000), cv=5)
cv = RepeatedStratifiedKFold(n_splits=5, n_repeats=3, random_state=0)
rows = []
for name, m in models.items():
    scoring = ["accuracy"] if name == "hard voting" else ["accuracy", "neg_log_loss"]
    r = cross_validate(m, X, y, cv=cv, scoring=scoring)
    rows.append((name, r["test_accuracy"].mean(),
                 -r["test_neg_log_loss"].mean() if "test_neg_log_loss" in r else np.nan))
print(pd.DataFrame(rows, columns=["model", "accuracy", "log loss"]).round(4).to_string(index=False))

# 2) How different are the base models? Correlation of out-of-fold errors (probability - truth)
oof = pd.DataFrame({n: cross_val_predict(m, X, y, cv=5, method="predict_proba")[:, 1] - y for n, m in base})
print(oof.corr().round(2))

# 3) Regression: diabetes progression score, VotingRegressor and StackingRegressor
Xd, yd = load_diabetes(return_X_y=True)
reg = [("ridge", Ridge(alpha=1.0)),
       ("forest", RandomForestRegressor(n_estimators=300, min_samples_leaf=5, random_state=0)),
       ("knn", make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=20)))]
rmodels = dict(reg)
rmodels["voting (mean)"] = VotingRegressor(reg)
rmodels["stacking (RidgeCV)"] = StackingRegressor(reg, final_estimator=RidgeCV(), cv=5)
rcv = RepeatedKFold(n_splits=5, n_repeats=3, random_state=0)
for name, m in rmodels.items():
    s = cross_validate(m, Xd, yd, cv=rcv, scoring="neg_root_mean_squared_error")["test_score"]
    print(f"{name:20s} RMSE {-s.mean():.2f}")
st = StackingRegressor(reg, final_estimator=RidgeCV(), cv=5).fit(Xd, yd)
print("meta-model weights:", {n: round(float(c), 3) for (n, _), c in zip(reg, st.final_estimator_.coef_)})

# 4) Blending: base models on 70% of the training part, meta-model on the remaining 30%
def blend_predict(Xtr, ytr, Xte):
    Xa, Xb, ya, yb = train_test_split(Xtr, ytr, test_size=0.3, random_state=0)
    fitted = [clone(m).fit(Xa, ya) for _, m in reg]
    meta = RidgeCV().fit(np.column_stack([m.predict(Xb) for m in fitted]), yb)
    return meta.predict(np.column_stack([m.predict(Xte) for m in fitted]))
b = [np.sqrt(np.mean((blend_predict(Xd[tr], yd[tr], Xd[te]) - yd[te]) ** 2)) for tr, te in rcv.split(Xd)]
print(f"{'blending (70/30)':20s} RMSE {np.mean(b):.2f}")

# 5) The leakage trap: a meta-model trained on in-sample predictions instead of out-of-fold ones
X_tr, X_te, y_tr, y_te = train_test_split(Xd, yd, test_size=0.3, random_state=1)
deep = [("ridge", Ridge(alpha=1.0)), ("forest", RandomForestRegressor(n_estimators=300, random_state=0)),
        ("knn1", KNeighborsRegressor(n_neighbors=1))]                  # 1-NN memorizes the training set
fitted = [m.fit(X_tr, y_tr) for _, m in deep]
P_in = np.column_stack([m.predict(X_tr) for m in fitted])           # in-sample: knn1 looks perfect
P_oof = np.column_stack([cross_val_predict(m, X_tr, y_tr, cv=KFold(5, shuffle=True, random_state=0))
                         for _, m in deep])
P_te = np.column_stack([m.predict(X_te) for m in fitted])
for label, P in [("in-sample predictions", P_in), ("out-of-fold predictions", P_oof)]:
    meta = Ridge(alpha=1e-3, positive=True).fit(P, y_tr)              # non-negative weights
    rmse = np.sqrt(np.mean((meta.predict(P_te) - y_te) ** 2))
    print(f"meta-model on {label:24s} weights {meta.coef_.round(2)}  test RMSE {rmse:.2f}")
```

Output:

```
        model  accuracy  log loss
     logistic    0.9754    0.0755
       forest    0.9602    0.1355
          knn    0.9631    0.1878
        bayes    0.9373    0.5952
  hard voting    0.9678       NaN
  soft voting    0.9584    0.0995
weighted soft    0.9660    0.0922
     stacking    0.9760    0.0799
          logistic  forest   knn  bayes
logistic      1.00    0.74  0.75   0.61
forest        0.74    1.00  0.87   0.78
knn           0.75    0.87  1.00   0.76
bayes         0.61    0.78  0.76   1.00
ridge                RMSE 58.39
forest               RMSE 56.46
knn                  RMSE 56.85
voting (mean)        RMSE 55.92
stacking (RidgeCV)   RMSE 55.29
meta-model weights: {'ridge': 0.458, 'forest': 0.251, 'knn': 0.592}
blending (70/30)     RMSE 56.21
meta-model on in-sample predictions    weights [0. 0. 1.]  test RMSE 73.12
meta-model on out-of-fold predictions  weights [0.88 0.48 0.  ]  test RMSE 56.60
```

Key points of the code. Scale-sensitive models (logistic, k-NN) were packaged with a scaler via `make_pipeline`, so the scaling is computed in each fold from that fold's training data only. `StackingClassifier` passes class probabilities to the meta-model by default (`stack_method="auto"`); `passthrough=True` also adds the original features to the meta-model, but that raises the meta-model's risk of overfitting. When measuring the ensemble's own performance, the whole stacking procedure (OOF generation included) runs inside the outer cross-validation; this is the same idea as nested CV on the [hyperparameter page](#hiperparametre).

## Common problems and how to fix them

**A meta-model trained with leakage.** If the meta-model gets the base models' predictions on their own training data, the memorizing model takes all the weight. In the experiment the test RMSE rose from 56.60 to 73.12. *Fix:* train the meta-model on out-of-fold predictions or a separate holdout piece; use scikit-learn's stacking classes with the `cv` parameter.

**Combining similar models.** Copies of the same algorithm trained with different seeds, or models whose errors correlate at 0.9, add almost nothing; Chollet too says that ensembling copies of the same network trained from different initializations isn't worth it. *Fix:* look at the correlation matrix of OOF errors and choose different kinds of models (linear, tree-based, distance-based, neural network); models trained on different feature sets also bring diversity.

**A bad model spoiling the ensemble with equal weight.** In the experiment, equal soft voting fell below the best single model because of Naive Bayes. *Fix:* learn the weights with stacking, drop the weak model, or calibrate its probabilities first.

**A complex meta-model overfitting.** A deep tree model trained on an OOF table with a few columns learns the noise. *Fix:* a regularized linear meta-model (RidgeCV, LogisticRegression); constrain the weights to be non-negative (`positive=True`).

**Measuring the ensemble optimistically.** If the weights or the choice of models are made by looking at the test data, the measurement is optimistic. *Fix:* run the whole procedure (training base models, generating OOF predictions, training the meta-model) inside an outer cross-validation or against a test set that took no part in the search.

**Random folds on time series.** If OOF predictions are produced with random folds, the base models predict while seeing the future and the meta-model learns wrong weights. *Fix:* produce OOF predictions with time-ordered splits (`TimeSeriesSplit`); train the meta-model only on OOF predictions from the past ([time series backtesting](#ts-backtest)).

**Maintenance burden and latency in production.** A five-model ensemble means monitoring five models separately and running all of them for every prediction. *Fix:* weigh the gain against the complexity; choose the single model if the gain is small; if needed, teach the ensemble's predictions to a single model (**distillation**), so only one model runs in production.

**In short:** stacking's main dangers are leakage, models that resemble each other, a bad model joining with equal weight, a complex meta-model and optimistic measurement; OOF predictions, diverse models, learned and constrained weights, a simple meta-model and outer validation fix them.

## Test yourself

<details><summary>1. For one observation, three models give positive-class probabilities 0.51, 0.51 and 0.05. What do hard and soft voting say?</summary>

Hard voting: two models are above 0.5, so the majority says positive. Soft voting: the average is $(0.51 + 0.51 + 0.05)/3 = 0.357$, negative. Two undecided votes beat one confident vote in hard voting and lose to it in soft voting.
</details>

<details><summary>2. Two models have equal error standard deviations (σ) and independent errors. What is the equal average's MSE?</summary>

$0.25\sigma^2 + 0.25\sigma^2 = 0.5\sigma^2$: the MSE halves. With correlation $\rho$ it would be $0.5\sigma^2(1 + \rho)$; at $\rho = 1$ there is no gain at all.
</details>

<details><summary>3. In a stacking model the meta-model gives all its weight to the most complex base model, and the test result is poor. What is the most likely cause?</summary>

The meta-model was trained on the base models' in-sample predictions on the training data. The complex model memorized the training data, so it looks perfect. Train on out-of-fold predictions instead.
</details>

<details><summary>4. On a 2,000-row dataset, would you prefer blending or stacking, and why?</summary>

Stacking. Blending withholds part of the data from the base models and trains the meta-model on a small piece; on small data that loss is noticeable. In stacking every observation contributes to both the base models' training and the meta-model's.
</details>

<details><summary>5. Adding Naive Bayes to soft voting lowered the accuracy. What may have happened, and what should you do?</summary>

Naive Bayes's probabilities pile up at 0 and 1 (not calibrated); it is very sure even where it is wrong and drags the average the wrong way. Calibrate its probabilities, lower its weight, or let stacking learn the weights.
</details>

<details><summary>6. Two models have an OOF error correlation of 0.95. How much does combining them help?</summary>

Very little. The errors fall in nearly the same places, so averaging barely shrinks them; if their standard deviations differ, the best weight gives the weaker one zero or even a negative weight. Diversity needs a different kind of model or different features.
</details>

## Why does this topic exist?

In 1906, at a country fair in England, visitors were asked to guess the weight of an ox once it had been slaughtered and dressed. About 800 people made a guess; among them were butchers and townspeople who had never seen an ox in their lives. When the statistician Francis Galton examined the guesses, he found that most individual guesses were quite wrong but their **average** was within one percent of the true weight. Each person's error went in a different direction; some guessed too high, some too low, and on average the errors cancelled out. This is called the wisdom of crowds.

**Ensemble** methods apply this idea to models: they train many models and combine their predictions. **Bagging**, the subject of this page, and its most famous application, the **random forest**, fix the biggest weakness of [decision trees](#karar-agaci). A single deep tree is very **unstable**: changing just a few observations in the training data changes the tree's shape and predictions. In other words, it is a high-variance model. Averaging hundreds of trees trained on different samples of the data largely cancels the random errors of individual trees and produces a much more stable and accurate model.

> **In real life:** the random forest is one of the most dependable starting models for tabular data, working well with almost no tuning. A hospital builds a random forest with a few dozen features (season, day of the week, admissions in recent weeks, outbreak indicators) to predict demand for intensive care beds; it gets a reasonable model without scaling features or specifying interactions by hand, and compares more complex models against this baseline.

**In short:** bagging trains many models of the same kind on different samples of the data and averages their predictions; because the random errors of individual models cancel out, the result is far more stable.

## The power and the limit of averaging

Let's see with numbers why averaging works. Imagine three models predicting a target, each with an error variance of $\sigma^2 = 9$ (a typical error of 3 units). If their errors are **completely independent**, the variance of the average of the three predictions drops to $9 / 3 = 3$. But because the models learn from the same data, their errors are usually similar; if one model overshoots somewhere, the others tend to lean that way too. We measure this similarity with the **correlation** $\rho$, and the variance of the average becomes:

$$Var(\bar{T}) = \rho\sigma^2+\frac{1-\rho}{B}\sigma^2$$

**Terms:**
- $\bar T$: the average of the predictions of $B$ models (here, trees).
- $\sigma^2$: the prediction variance of a single model; how "shaky" a single tree is.
- $\rho$ (rho): the correlation between the errors of two models, between 0 and 1. At 0 the models make completely independent errors; at 1 they all make the same error.
- $B$: the number of models averaged.

The formula's two terms say two separate things. The second term goes to zero as $B$ grows: adding models shrinks this part. The first term doesn't depend on $B$: however many models we add, we can't get below $\rho\sigma^2$. In our example, with $\rho = 0.5$ the variance of the average of three models is $0.5 \cdot 9 + 0.5 \cdot 9 / 3 = 4.5 + 1.5 = 6$; twice the 3 of the independent case. Even with infinitely many models the variance wouldn't drop below 4.5. So there are two levers: **adding models** shrinks the second term, and **diversifying the models** (lowering the correlation) shrinks the first. The whole design of the random forest rests on these two levers.

The same idea appears in classification as **majority voting**. Take 3 models, each correct 70% of the time, with independent errors. For the majority to be right, at least two must be right; the probability is $0.7^3 + 3 \cdot 0.7^2 \cdot 0.3 = 0.343 + 0.441 = 0.784$. With 11 independent models it rises to 92%, and with 101 to almost 100%. But this calculation rests on the assumption of independent errors; in reality models resemble each other, so the gain is far more modest.

**In short:** the average of independent errors shrinks quickly; but if the models' errors are correlated, the error doesn't drop below a floor set by the correlation, however many models are added.

## Bootstrap: making different datasets from the same data

For bagging we need models that make different errors, but we have only one dataset. The solution is the **bootstrap** sample: from a dataset of $n$ observations we draw $n$ observations again, **with replacement**. Because we draw with replacement, some observations are chosen more than once and some aren't chosen at all. Each bootstrap sample is a slightly different version of the original data.

**Hand example.** Suppose we have five observations: A, B, C, D, E. One bootstrap sample might be B, B, D, E, E: B and E chosen twice, A and C not at all. The next sample might be A, C, C, D, E. Each tree is trained on its own sample, so each tree sees a different "view" of the data and makes different errors in different places.

The probability that a given observation is **never chosen** in a particular bootstrap sample is the probability of not being chosen in one draw, multiplied $n$ times:

$$P(\text{not chosen}) = \left(1 - \frac{1}{n}\right)^n \;\xrightarrow{\;n \to \infty\;}\; e^{-1} \approx 0.368$$

**Terms:**
- $1 - \frac{1}{n}$: the probability that a given observation is not chosen in a single draw.
- $n$: the number of observations in the dataset, which is also the number of draws.
- $e^{-1}$: the limit this probability approaches as $n$ grows, about 0.368.

With five observations this probability is $0.8^5 = 0.328$, with 100 it's 0.366, with 1,000 it's 0.368. So each tree sees about 63% of the data; the remaining roughly 37% are **out-of-bag** (OOB) observations for that tree.

**In short:** the bootstrap draws samples of the same size from the data with replacement; each sample contains about 63% of the data, and this difference is what makes the trees make different errors.

## The bagging algorithm

**Bagging** is short for "bootstrap aggregating" and has three steps:

1. Draw $B$ bootstrap samples.
2. Train a model (usually an unpruned, deep decision tree) on each sample.
3. Combine the predictions: the average for regression, a vote or the average of probabilities for classification.

For classification, in the usual notation, if the probability the $b$-th tree gives for class $k$ is $\hat p_k^{(b)}(x)$, the ensemble's probability and prediction are:

$$\hat p_k(x) = \frac{1}{B}\sum_{b=1}^{B} \hat p_k^{(b)}(x), \qquad \hat y(x) = \arg\max_k \hat p_k(x)$$

**Terms:**
- $\hat p_k^{(b)}(x)$: the share of class $k$ in the leaf of tree $b$ that observation $x$ falls into.
- $\hat p_k(x)$: the average of these probabilities over all trees; the probability the ensemble gives for class $k$.
- $\arg\max_k$: the class with the largest probability; the ensemble's prediction.

Why deep trees? Bagging reduces variance but not bias (the model's systematic error). Deep trees have low bias but high variance; bagging solves exactly that second problem. Shallow trees are already stable but coarse; their problem is bias, and averaging can't fix it. Reducing the bias of shallow trees is the job of [boosting](#boosting) methods.

**How bootstrap, bagging and boosting differ.** The three names sound alike but they are different things. Bootstrap is a **sampling method**; bagging and boosting are **ensemble methods** that combine many models. Bagging uses bootstrap inside it; boosting does not have to.

| | Bootstrap | Bagging | Boosting |
|---|---|---|---|
| What does it do? | Draws new samples of the same size from the data, putting each drawn row back | Trains a separate model on each bootstrap sample and averages the predictions (or takes a vote) | Trains models one after another; each new model tries to fix the errors of the previous ones |
| Does it need a model? | No, it can just compute a statistic (mean, median, AUC) | Yes, many models | Yes, many models |
| How the models relate | – | Independent of each other, can be trained in parallel | Depend on each other, trained in sequence |
| Goal | Measure how uncertain a result is (SE, confidence interval) | Reduce variance | Mainly reduce bias (variance can drop too) |
| Typical base model | – | Deep tree | Shallow tree (a stump or depth 3-6) |
| Too many repeats or trees | A more precise interval; no harm, only slower | Low risk of overfitting | Can overfit, needs early stopping |
| Example | 95% confidence interval for a mean | Random Forest | AdaBoost, GBM, XGBoost, LightGBM |

**An analogy:** bagging is asking 100 people the same question without letting them talk to each other and averaging their answers. In boosting the people answer one after another, and each focuses on fixing the previous ones' mistakes. Bootstrap is the way to give each of those people a slightly different copy of our single data set, drawn with replacement.

**End-to-end hand example.** Let six weeks of ad budget ($x$, thousand TL) and sales ($y$, hundreds of units) be: with budgets 1, 2, 3, 4, 5, 6 sales were 3, 5, 4, 8, 7, 11. Real bagging uses deep trees and hundreds of them. Here we use 3 trees with a single split each (stumps) so every step can be followed by hand. Each tree picks the one split point that reduces the error in its own sample the most; each leaf predicts the mean of the sales that fall into it.

**Step 1: draw three bootstrap samples and fit a tree to each.**

| Tree | Budgets in the sample | Never drawn (OOB) | Split point | Left leaf | Right leaf |
|---|---|---|---|---|---|
| 1 | 1, 4, 4, 5, 6, 6 | 2, 3 | 2.5 | $3$ | $(8 + 8 + 7 + 11 + 11)/5 = 9$ |
| 2 | 1, 2, 3, 3, 6, 6 | 4, 5 | 4.5 | $(3 + 5 + 4 + 4)/4 = 4$ | $11$ |
| 3 | 1, 2, 5, 5, 6, 6 | 3, 4 | 5.5 | $(3 + 5 + 7 + 7)/4 = 5.5$ | $11$ |

Although the three trees come from the same data, they split in three different places, because each saw a different part of it. Tree 1, for example, never saw the weeks with budgets 2 and 3.

**Step 2: predict every week with each tree and take the average.**

| Budget $x$ | Actual sales $y$ | Tree 1 | Tree 2 | Tree 3 | Bagging (average) |
|---|---|---|---|---|---|
| 1 | 3 | 3 | 4 | 5.5 | $12.5/3 = 4.17$ |
| 2 | 5 | 3 | 4 | 5.5 | 4.17 |
| 3 | 4 | 9 | 4 | 5.5 | $18.5/3 = 6.17$ |
| 4 | 8 | 9 | 4 | 5.5 | 6.17 |
| 5 | 7 | 9 | 11 | 5.5 | $25.5/3 = 8.5$ |
| 6 | 11 | 9 | 11 | 11 | $31/3 = 10.33$ |
| **SSE** | | 38 | 34 | 17.25 | **12.81** |

**What happened?** Each tree on its own draws a rough "two-step staircase" with a large error (SSE 38, 34 and 17.25). The average is a smoother four-step staircase: the prediction rises step by step with the budget, and the error drops to 12.81. That is lower than even the best of the three trees. Because the trees make their errors in different places, averaging partly cancels them out. That is the whole idea of bagging.

**In short:** bagging trains deep trees on bootstrap samples and averages their predictions; it reduces the high variance of deep trees, but not their bias.

## Simulation: stack the trees

<!-- sim -->

**How to read the chart.** The horizontal axis is the hour of the day, the vertical axis is the number of taxi calls per hour. The grey dots are 120 observations; the dashed black line is the true relationship behind the data (two peaks, morning and evening). The thin blue lines are deep regression trees, each trained on a different bootstrap sample (at most 40 are drawn). The thick red line is the average of the chosen number of trees. The boxes show the average error of a single tree, the error of the ensemble, how similar the trees are ($\rho$, as the ratio of the floor error reached with infinitely many trees to a single tree's error) and the prediction of the formula above.

First drop the number of trees to 1: a single deep tree zigzags as it follows the noise. Then raise it to 5, 25 and 100 and watch the red line smooth out and approach the true curve; the error falls quickly over the first few trees and barely changes after 25. Notice how close the formula's prediction is to the error actually achieved. Then switch to "all of the data": every tree sees the same data, so they're identical, $\rho = 1$, and averaging gains nothing. Finally drop the depth to 2: shallow trees' error comes from bias, so bagging helps very little.

## Random forest: pushing the trees apart

Bagging has a problem: if the data has one very strong feature, then however different the bootstrap samples are, almost every tree puts that feature at the root and the trees look very similar in their first few splits. Because the trees are similar, their errors are correlated, so $\rho$ in the formula is high and the gain from averaging stays limited.

**Random forest** adds a second source of randomness: at each split the tree considers not all features but a randomly chosen subset (**random subspace**). The size of this subset is set by `max_features`; the classic advice is $\sqrt{p}$ features for classification and $p/3$ for regression ($p$ being the total number of features). For example, with 16 features and $\sqrt{16} = 4$ considered at each split, the strongest feature is in the candidate list in only 25% of splits; in the other 75% the tree has to split on other features. The trees learn different structures, "move apart" from each other, and $\rho$ falls.

This makes individual trees slightly worse (they can't use the best feature at every split), but by lowering the correlation between trees it usually improves the ensemble. How much depends on the data: with many similar useful features, random forest gains clearly; if a single feature clearly dominates and seeing it at every split matters, a large `max_features` (closer to bagging) may be better. That's why `max_features` is a hyperparameter to be tuned with cross-validation.

In brief, the random forest works like this:

- Observations are chosen by **bootstrap**, candidate variables at each node by **random subspace**.
- Classic advice: $\sqrt{p}$ variables for classification, $p/3$ for regression.
- Each tree sees about 63% of the data. The remaining **out-of-bag** (~37%) part is a free validation set.
- Result: a vote (or average of probabilities) for classification, an average for regression.

**In short:** random forest adds to bagging a step that picks a random subset of features at each split; this keeps strong features from dominating every tree, diversifies the trees and usually lowers the ensemble's error.

## The OOB error: free validation

Each observation was left out of the training of about a third of the trees. If we predict that observation using only the trees that **didn't see** it, we get an honest estimate similar to cross-validation; this is called the **OOB prediction**. Computing OOB predictions for all observations and measuring the error gives a test-error estimate without setting aside a validation set or retraining the model.

**Hand example.** Let five houses cost (million TL) A: 10, B: 14, C: 18, D: 22, E: 26, and build a small forest of four trees. Which tree didn't see which house, and what it predicted for that house:

| Tree | Houses it didn't see | Its predictions for them |
|---|---|---|
| 1 | C | C: 16 |
| 2 | A, E | A: 12, E: 22 |
| 3 | B, D | B: 13, D: 25 |
| 4 | D | D: 23 |

Each house's OOB prediction is the average of the trees that didn't see it: 12 for A (tree 2 only), 13 for B, 16 for C, $(25 + 23)/2 = 24$ for D, 22 for E. The errors are −2, −1, −2, +2 and −4. The OOB mean squared error is $(4 + 1 + 4 + 4 + 16) / 5 = 5.8$, with a square root of about 2.4 million TL. This error isn't optimistic, because for no house does it use a prediction from a tree that saw it.

In practice, with enough trees the OOB error comes out very close to 5-fold cross-validation, and it's much cheaper because the model only needs to be trained once. In the Python example below the OOB $R^2$ is 0.589 and the 5-fold cross-validation $R^2$ is 0.584.

**In short:** the OOB prediction predicts each observation only with the trees that didn't see it in training, giving an honest error estimate without a separate validation set.

## Things to watch out for

**The extrapolation problem.** Trees can't go beyond the range they saw in training, and since a random forest is an average of trees, it has the same limit. Because this is an important limit, we cover it and its solutions in a separate section below.

**Feature importance.** The random forest's `feature_importances_` is based on the total impurity reduced in the trees; it can be misleading for features with many values and for groups of correlated features. For a reliable importance ranking, prefer [permutation importance](#feature-importance) or [SHAP](#shap-lime).

**Number of trees.** In bagging, adding trees doesn't cause overfitting; it only raises the computational cost, and after some point the gain stops. A few hundred trees are usually enough. The settings that actually control overfitting are the trees' depth, the minimum number of observations per leaf, and `max_features`.

**Which columns are a problem? (adversarial validation)** A practical use of the random forest is checking whether the training and test data resemble each other. Training rows get the label 0, test rows the label 1, the two are combined, and a model is built to predict this label. If the AUC is close to 0.5, the two datasets have similar distributions; the model can't tell them apart. If the AUC is high, the distributions differ, and the variables the model finds most important are the source of the shift. In the example below we shifted a single column (x5) in the test data; the AUC rises to 0.73 and the most important variable is clearly x5.

**In short:** a random forest can't go beyond the training range, its own importance values can mislead, adding trees doesn't overfit; and it can also be used to find differences between training and test data.

## The extrapolation problem and how to solve it

**The problem.** Each leaf of a tree predicts the average of the observations that fell into it during training. So a tree's prediction, and therefore a random forest's, can never go above the largest target value in the training data. A concrete example: a shop sells its products at 1.6 times their cost. The most expensive product in the training data cost 12,500 TL and sold for 20,000 TL. When a new product with a cost of 15,625 TL arrives, the right price is $1.6 \times 15{,}625 = 25{,}000$ TL. The random forest sends this product to the leaves where the most expensive products fell and predicts at most around 20,000 TL. The same thing happens with anything that grows over time: if sales rise every year, the model gets stuck at the past's highest level when predicting next year.

There's no single solution to this problem; depending on the situation, one or more of the following routes is used.

**1. Transform the target: predict a ratio, a difference or a change instead of the level.** What trees struggle with is the magnitude itself; ratios and differences usually stay within a narrow range. In the shop example, if we predict the **price / cost** ratio instead of the price, the ratio is around 1.6 both in training and for the new product. The tree learns the ratio easily, and multiplying the prediction by the cost gives $1.6 \times 15{,}625 = 25{,}000$ TL. In time series the same idea is to predict the **difference** or the **growth rate** from the previous period instead of the level: if monthly sales go 100, 110, 120, the tree learns the difference "up 10 each month" and adds it to the last value to get 130. Removing the trend first (detrending) and modelling what's left works on the same logic. Pros: simple and often very effective. Cons: finding the right transformation needs domain knowledge, and if the ratio or difference itself moves into a range never seen in training, the problem returns.

**2. A hybrid model: leave the trend to a linear model and the rest to trees.** First a simple model that can extrapolate (linear regression or a [GLM](#glm)) is built, and it learns the large, smooth trend. Then a random forest or [gradient boosting](#boosting) model is fitted to that model's residuals (actual − linear prediction); the trees learn the curvature and interactions the linear model can't capture. The final prediction is the sum of the two. In spatial data, [regression kriging](#geo-interpolasyon) works on the same logic. Pros: thanks to the linear part it can go beyond the training range, while the tree part keeps the flexibility. Cons: the quality of predictions outside the range depends entirely on the linear part being right; if the real trend isn't linear, it extrapolates in the wrong direction.

**3. Trees with linear models in their leaves.** A classic tree predicts a constant number in each leaf. **Model trees** (the M5 algorithm) and LightGBM's `linear_tree=True` option instead fit a small linear regression in each leaf. The linear slope in the outermost leaf then carries on beyond the training range. Pros: a single model has both the tree's flexibility and linear extrapolation. Cons: with more parameters per leaf it is more prone to overfitting, harder to interpret, and if the slope in an edge leaf was estimated from little data, it can give exaggerated results at distant points.

**4. Use relative features.** Besides the target, the features can be transformed too: unit price instead of a total amount, spending/income instead of income, per-person values instead of population. Relative features are more stable over time and across scales, so new observations are more likely to fall within the training range. Pros: makes the model robust to scale changes such as inflation and growth. Cons: not every problem has a meaningful ratio, and some information can be lost in the ratio.

**5. Switch to a model that can extrapolate, or add one to the ensemble.** Linear models, GLMs and neural networks can go beyond the training range (with no guarantee those predictions are right, but at least they continue a trend). Combining the tree model's prediction with a linear model's through [stacking](#stacking) or a simple weighted average is another option. Pros: the model isn't completely blind on out-of-range inputs. Cons: some of the trees' accuracy inside the range may be sacrificed.

**6. Detect out-of-range inputs and update the model often.** Sometimes the most honest solution is to notice that the model is in a region it doesn't know. For each new input the features are compared with the smallest and largest training values; if they're outside the range, the prediction is flagged as "unreliable", sent to a person, or replaced by a rule. For a finer check, the adversarial validation logic described above can measure how different new data is from the training data. For data that changes over time, retraining the model regularly on new data keeps the range current. Pros: makes the risk visible instead of silently giving a wrong prediction. Cons: it doesn't solve the problem, it only manages it; flagged cases need a separate process.

The code below compares these methods on data where the price depends on the cost and on a nonlinear demand effect. The highest price in training is 21,721 TL; two new products, each costing 15,000 TL, one with low and one with high demand, have true prices of 19,856 and 26,644 TL.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
import lightgbm as lgb

rng = np.random.default_rng(0)
n = 600
cost = rng.uniform(1000, 12000, n)                        # TL
demand = rng.uniform(0, 10, n)                            # demand score from 0 to 10
markup = 1.3 + 0.5 / (1 + np.exp(-(demand - 5)))          # the margin rises with demand (nonlinearly)
price = cost * markup * rng.normal(1, 0.03, n)
X = pd.DataFrame({"cost": cost, "demand": demand})
print("highest price in training:", round(price.max()))

new = pd.DataFrame({"cost": [15000, 15000], "demand": [2, 8]})
true = new.cost * (1.3 + 0.5 / (1 + np.exp(-(new.demand - 5))))
print("true price:", true.round().tolist())

# 0) Plain random forest
rf = RandomForestRegressor(n_estimators=300, random_state=0).fit(X, price)
print("0) random forest:", rf.predict(new).round().tolist())

# 1) Transform the target: predict price/cost instead of price
rf_ratio = RandomForestRegressor(n_estimators=300, random_state=0).fit(X, price / cost)
print("1) ratio target:", (rf_ratio.predict(new) * new.cost).round().tolist())

# 2) Hybrid: a linear model learns the trend, trees learn the residuals
lin = LinearRegression().fit(X, price)
rf_res = RandomForestRegressor(n_estimators=300, random_state=0).fit(X, price - lin.predict(X))
print("2) linear + trees:", (lin.predict(new) + rf_res.predict(new)).round().tolist())

# 3) Trees with linear models in their leaves (LightGBM linear_tree)
lt = lgb.LGBMRegressor(linear_tree=True, n_estimators=300, learning_rate=0.05, num_leaves=8,
                       verbose=-1, random_state=0).fit(X, price)
print("3) linear_tree:", lt.predict(new).round().tolist())

# 4) Flag inputs outside the training range
low, high = X.min(), X.max()
outside = ((new < low) | (new > high)).any(axis=1)
print("4) out of range?:", outside.tolist())
```

The results show the problem and the solutions clearly. The plain random forest predicts 15,738 and 20,839 TL for the two products; for the high-demand product it falls about 5,800 TL short of the truth, because it is stuck at the training ceiling. The ratio target comes very close to the truth, with 19,595 and 26,583 TL. The linear + trees hybrid predicts 20,673 and 25,946 TL, and LightGBM's `linear_tree` option 20,516 and 26,984 TL; both break through the ceiling, but because the linear part can't fully capture demand's nonlinear effect, they're a little further off than the ratio target. The last line flags both products as outside the training range; in a real system these predictions would be set aside for extra checks.

**In short:** trees can't go beyond the target range they saw in training; this is managed by turning the target into a ratio or difference, by hybrid models that leave the trend to a linear model, by trees with linear models in their leaves, by relative features, by bringing in models that can extrapolate, and by detecting out-of-range inputs and updating the model regularly.

## In Python

The code below compares a single tree, bagging and random forests with different `max_features` values on data containing groups of similar features; it then compares the OOB error with cross-validation and applies adversarial validation.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.tree import DecisionTreeRegressor
from sklearn.model_selection import cross_val_score, cross_val_predict
from sklearn.metrics import roc_auc_score

rng = np.random.default_rng(0)
n, p = 1500, 16
latent = rng.normal(size=(n, 4))                                  # 4 hidden factors
X = np.repeat(latent, 4, axis=1) + 0.7 * rng.normal(size=(n, p))  # 4 similar, noisy measurements of each
y = 2 * latent[:, 0] + np.sin(2 * latent[:, 1]) + latent[:, 2] * latent[:, 3] + rng.normal(0, 1, n)
X = pd.DataFrame(X, columns=[f"x{j}" for j in range(p)])

# 1) A single tree, bagging, and random forests with different max_features
print("single deep tree CV MSE:", round(-cross_val_score(DecisionTreeRegressor(random_state=0), X, y, cv=5,
                                  scoring="neg_mean_squared_error").mean(), 2))
for mf in [1.0, 0.5, "sqrt", 0.1]:
    m = RandomForestRegressor(n_estimators=300, max_features=mf, random_state=0, n_jobs=-1)
    mse = -cross_val_score(m, X, y, cv=5, scoring="neg_mean_squared_error").mean()
    print(f"max_features={str(mf):5s} CV MSE: {mse:.2f}")

# 2) OOB estimate compared with cross-validation
rf = RandomForestRegressor(n_estimators=300, max_features="sqrt", oob_score=True,
                           random_state=0, n_jobs=-1).fit(X, y)
cv_r2 = cross_val_score(RandomForestRegressor(n_estimators=300, max_features="sqrt", random_state=0, n_jobs=-1),
                        X, y, cv=5).mean()
print("OOB R2:", round(rf.oob_score_, 3), "  5-fold CV R2:", round(cv_r2, 3))

# 3) Adversarial validation: x5 shifted in the test data
train, test = X.iloc[:1000].copy(), X.iloc[1000:].copy()
test["x5"] += 0.8
Z = pd.concat([train, test])
which = np.r_[np.zeros(len(train)), np.ones(len(test))]           # 0 = train, 1 = test
clf = RandomForestClassifier(n_estimators=200, random_state=0, n_jobs=-1)
proba = cross_val_predict(clf, Z, which, cv=5, method="predict_proba")[:, 1]
print("adversarial AUC:", round(roc_auc_score(which, proba), 3))
print(pd.Series(clf.fit(Z, which).feature_importances_, index=Z.columns)
      .sort_values(ascending=False).head(3).round(3))
```

On this data a single deep tree has a cross-validation error of 5.66. Bagging (`max_features=1.0`) brings it down to 2.76, and a random forest with `max_features="sqrt"` to 2.65. A very small subset (`0.1`) climbs back to 2.72, because the trees can no longer find a useful feature at most splits. This U shape shows why `max_features` is a hyperparameter that needs tuning. The OOB $R^2$ (0.589) and the 5-fold cross-validation $R^2$ (0.584) are almost the same. In adversarial validation the AUC comes out at 0.729, and the most important variable is x5 (0.168); the second has an importance of 0.071.

## Test yourself

<details><summary>1. Four models each have an error variance of 16, and the correlation between their errors is 0.25. What is the variance of their average? What happens as the number of models goes to infinity?</summary>

$0.25 \cdot 16 + 0.75 \cdot 16 / 4 = 4 + 3 = 7$. As the number of models goes to infinity the second term vanishes and the variance falls to $\rho\sigma^2 = 4$; it can't go below that.
</details>

<details><summary>2. In a dataset of 10 observations, what is the probability that a given observation is never chosen in a particular bootstrap sample?</summary>

$(1 - 1/10)^{10} = 0.9^{10} \approx 0.349$. About 35%; for large datasets the share approaches 36.8%.
</details>

<details><summary>3. Why does bagging use deep rather than shallow trees?</summary>

Bagging reduces variance, not bias. Deep trees have low bias but high variance; averaging solves their real problem. Shallow trees' problem is bias, and their average stays just as coarse.
</details>

<details><summary>4. In a classification problem with 25 features, how many features does the random forest's default max_features consider at each split? What is the probability that the strongest feature is in the candidate list at a split?</summary>

$\sqrt{25} = 5$ features are considered. The probability that the strongest feature is among the 5 candidates is $5/25 = 0.2$; in 80% of splits the tree has to split on other features.
</details>

<details><summary>5. Does growing a random forest to 2,000 trees instead of 500 cause overfitting?</summary>

No. Adding trees only reduces the variance of the average and after some point barely changes the result; the cost rises but overfitting doesn't. The settings that actually control overfitting are tree depth, the minimum number of observations per leaf and max_features.
</details>

<details><summary>6. In adversarial validation the AUC came out at 0.95 and the most important variable is "registration date". What does this mean and what should be done?</summary>

The model can tell training and test rows apart almost perfectly; the two datasets have very different distributions, and the main source of the difference is the registration date. The training and test data probably come from different periods. The date should be removed from the model or the date-dependent features reviewed, and validation should be done over time ([time-based cross-validation](#capraz-dogrulama)).
</details>

<details><summary>7. A random forest predicts an e-commerce site's daily order count, and the site grows 30% a year. Why do next year's predictions come out too low, and how can this be fixed?</summary>

Trees can't go above the highest order count seen in training; in a growing series they get stuck at the past's ceiling when predicting next year. Predicting the growth rate versus the same day last year, or the difference from the previous day, instead of the order count itself; leaving the trend to a linear model and teaching the trees only the residuals; or using trees with linear models in their leaves (for example LightGBM `linear_tree`) fixes this problem.
</details>

## Why does this topic exist?

Picture a student preparing for an exam. After the first practice test, instead of studying every topic from scratch, they focus only on the questions they got wrong. In the second practice test they work on what they still get wrong, and in the third on the stubborn mistakes left over. Each round closes the gaps the previous one left. **Boosting** works the same way: it trains models one after another, each one fixing the mistakes of the previous ones, and finally adds them all up.

This is a very different idea from [bagging](#bagging) and random forest. In bagging, trees are trained in parallel, unaware of each other, and averaged; the aim is to reduce the random errors (variance) of individual trees. In boosting, each tree knows what the others did and removes systematic errors (bias) step by step. That's why boosting usually starts from very shallow trees that are weak on their own (**weak learners**) and turns them into a strong model.

| | Bagging | Boosting |
|---|---|---|
| Trees | Parallel, independent | Sequential, each fixes the previous one's errors |
| Reduces | Variance | Bias (and variance) |
| Base learner | Deep tree | Shallow tree |
| Too many trees | Low overfitting risk | Can overfit, needs early stopping |
| Example | Random Forest | AdaBoost, GBM, XGBoost, LightGBM |

![Boosting](gorseller/12_boosting.png)

> **In real life:** gradient boosting is one of the strongest methods on tabular data (customer records, transaction data, sensor summaries); a boosting model sits behind many production systems, from credit risk scoring to demand forecasting, from click prediction to insurance claim prediction. In competitions such as Kaggle, most winning solutions on tabular data use XGBoost, LightGBM or CatBoost.

**In short:** boosting trains weak models one after another, each fixing the errors of the previous ones, and adds them up into a strong model; bagging mainly reduces variance, boosting mainly reduces bias.

## Gradient boosting step by step: fitting trees to residuals

The idea is easiest to see in regression with squared error. The model starts with an initial prediction; then at each step it builds a small tree that predicts the **residuals** (actual value minus prediction) of the model so far, and adds a small part of that tree's prediction to the model. In the notation of this page:

$$r_i = y_i - F_{m-1}(x_i), \qquad F_m(x) = F_{m-1}(x) + \eta\, h_m(x)$$

**Terms:**
- $F_{m-1}(x)$: the prediction, after $m-1$ trees, for an observation with features $x$. $F_0$ is the initial prediction; with squared error, the mean of all targets.
- $r_i$: the **residual** of observation $i$: the difference between the actual value $y_i$ and the current prediction. Positive means the model predicts too low, negative too high.
- $h_m(x)$: the small regression tree built at step $m$ to predict the residuals. Each leaf's value is the mean of the residuals falling into that leaf.
- $\eta$ (eta): the **learning rate**, between 0 and 1. It sets how much of each tree's correction is added to the model; with 0.1, one tenth of the correction is added.
- $m$: the number of trees, that is the step number; the total number of trees $M$ is a hyperparameter.

**Hand example: house prices.** Let six houses have these floor areas and prices (thousand TL): 90 m² 480, 160 m² 1,090, 70 m² 350, 180 m² 1,310, 80 m² 400, 100 m² 500.

Let's sort the six houses by floor area and follow each step in a table. The initial prediction is the mean of all prices: $F_0 = (350 + 400 + 480 + 500 + 1090 + 1310)/6 \approx 688.3$. Its sum of squared errors (SSE) is 824,283.

**First tree.** First each house's residual is computed ($r_1 = y - F_0$). A tree of depth 2 is fitted to these residuals: it splits first at 130 m², then at 85 m² among the small houses and at 170 m² among the big ones. Each leaf's value is the mean of the residuals in that leaf; for example, up to 85 m² it is $(-338.3 - 288.3)/2 = -313.3$. Then one tenth of the tree's value is added to each house ($\eta = 0.1$).

| m² | Price $y$ | $F_0$ | Residual $r_1$ | Leaf | Tree value $h_1$ | $F_1 = F_0 + 0.1 \cdot h_1$ | New residual $r_2$ |
|---|---|---|---|---|---|---|---|
| 70 | 350 | 688.3 | −338.3 | ≤ 85 | −313.3 | 657.0 | −307.0 |
| 80 | 400 | 688.3 | −288.3 | ≤ 85 | −313.3 | 657.0 | −257.0 |
| 90 | 480 | 688.3 | −208.3 | 85–130 | −198.3 | 668.5 | −188.5 |
| 100 | 500 | 688.3 | −188.3 | 85–130 | −198.3 | 668.5 | −168.5 |
| 160 | 1,090 | 688.3 | 401.7 | 130–170 | 401.7 | 728.5 | 361.5 |
| 180 | 1,310 | 688.3 | 621.7 | > 170 | 621.7 | 750.5 | 559.5 |

All residuals shrank toward zero: the 70 m² house's residual went from −338.3 to −307.0. SSE fell from 824,283 to 667,945. (A rounded hand calculation may give 656.7 instead of 657.0; the gap comes from rounding $F_0$ to 688.)

**Three trees.** The same step is repeated with the new residuals. The trees keep the same split points; only the leaf values shrink. Each column is the model with one more tree:

| m² | Price $y$ | $F_0$ | $F_1$ (1 tree) | $F_2$ (2 trees) | $F_3$ (3 trees) |
|---|---|---|---|---|---|
| 70 | 350 | 688.3 | 657.0 | 628.8 | 603.4 |
| 80 | 400 | 688.3 | 657.0 | 628.8 | 603.4 |
| 90 | 480 | 688.3 | 668.5 | 650.6 | 634.6 |
| 100 | 500 | 688.3 | 668.5 | 650.6 | 634.6 |
| 160 | 1,090 | 688.3 | 728.5 | 764.6 | 797.2 |
| 180 | 1,310 | 688.3 | 750.5 | 806.4 | 856.8 |
| **SSE** | | 824,283 | 667,945 | 541,311 | 438,737 |

The predictions move a little closer to the real prices with every tree, and SSE falls steadily. The predictions after three trees match scikit-learn's `GradientBoostingRegressor` exactly.

**Why small steps?** Had we used $\eta = 1$ in the same example, after the first tree the predictions would be 490, 1,090, 375, 1,310, 375, 490 and SSE would fall to 1,450: the model would almost memorise the training data in one step. That's the road to overfitting, which can give poor results on new houses. A small learning rate makes each tree correct only a little; more trees are needed, but the model learns the general structure in the data rather than the noise. Friedman called this technique **shrinkage**.

**In short:** gradient boosting starts from the mean, fits a small tree to the current model's residuals at each step, and adds η times that tree's prediction; a small η needs more trees but reduces overfitting.

## Why "gradient"? Generalising to any loss function

For squared error, "fitting a tree to the residuals" is intuitive. But what is the residual for other loss functions, like absolute error or log-loss for classification? The answer: at each step we compute the **negative gradient** of the loss with respect to the current prediction and fit the tree to that. These values are called **pseudo-residuals**:

$$r_i = -\left[\frac{\partial L(y_i, F(x_i))}{\partial F(x_i)}\right]_{F = F_{m-1}}$$

**Terms:**
- $L(y, F)$: the loss function; the penalty for predicting $F$ when the actual value is $y$.
- $\partial L / \partial F$: how much the loss changes if the prediction is raised a little (the slope). Its negative gives the direction that lowers the loss fastest; this is the same logic as in [gradient descent](#optimizasyon), except that the predictions themselves are updated instead of parameters.
- $r_i$: the pseudo-residual of observation $i$; the tree is built to predict these.

For common losses the pseudo-residuals are:

| Loss | Formula | Pseudo-residual $r_i$ | Leaf value | Use |
|---|---|---|---|---|
| Squared error | $\frac12 (y - F)^2$ | $y - F$ (ordinary residual) | mean of residuals | regression |
| Absolute error | $\lvert y - F\rvert$ | $\text{sign}(y - F)$ | median of residuals | regression with outliers |
| Log-loss | $-[y\log p + (1-y)\log(1-p)]$ | $y - p$ | Newton step | binary classification |

In statistical learning textbooks this method is described as **forward stagewise additive modelling**: at each step a new term is added and earlier terms are never changed again. Notation differs between sources: some books use $\nu$ for the learning rate and $\phi$ for the basis functions, while this page uses $\eta$ and $h_m$; the meaning is the same.

**A small classification example.** With log-loss the model predicts **log-odds** instead of a probability; the probability is found with $p = 1/(1 + e^{-F})$. Say 3 of 10 customers have left. The start is $F_0 = \log(3/7) \approx -0.847$, so $p = 0.3$ for everyone. The pseudo-residual of those who left is $1 - 0.3 = 0.7$, of those who stayed $0 - 0.3 = -0.3$. Say a leaf gets 2 leavers and 1 stayer. With log-loss the leaf value isn't the mean of the residuals but a Newton step: $\sum r_i / \sum p_i(1-p_i) = (0.7 + 0.7 - 0.3)/(3 \times 0.21) \approx 1.746$. With $\eta = 0.1$ these customers' log-odds become $-0.847 + 0.175 = -0.673$, and their probability rises from 0.30 to 0.338. In a two-person leaf of stayers only, the probability falls to 0.271.

**In short:** gradient boosting fits a tree at each step to the negative gradient of the loss (the pseudo-residuals); with squared error this is the ordinary residual, with log-loss it's $y - p$, so the same method works for regression and classification.

## AdaBoost: more weight on the misclassified

The first successful example of boosting is **AdaBoost** (Adaptive Boosting), proposed by Freund and Schapire in the mid-1990s. Where gradient boosting fits trees to residuals, AdaBoost changes the **weights of observations**: in each round the weight of misclassified observations grows, so the next weak learner pays more attention to them. In the end each learner votes with a weight based on its success.

$$\text{err}_m = \sum_{i:\ h_m(x_i) \neq y_i} w_i, \qquad \alpha_m = \log\frac{1 - \text{err}_m}{\text{err}_m}, \qquad w_i \leftarrow w_i\, e^{\alpha_m \cdot \mathbb{1}[h_m(x_i) \neq y_i]}$$

**Terms:**
- $w_i$: the weight of observation $i$; $1/N$ for everyone at the start, rescaled after each round so they sum to 1.
- $h_m$: the weak learner of round $m$; usually a single-split tree (a **stump**). It predicts classes as $-1$ and $+1$.
- $\text{err}_m$: the weighted error, the sum of the weights of misclassified observations.
- $\alpha_m$: the learner's voting weight. Large when the error is small, near zero as the error approaches 0.5 (a coin toss).
- $\mathbb{1}[\cdot]$: the indicator function; 1 if the condition inside is true, 0 otherwise. Only the weights of misclassified observations are multiplied by $e^{\alpha_m}$.
- Final prediction: $\text{sign}\left(\sum_m \alpha_m h_m(x)\right)$, the sign of the sum of weighted votes.

**Hand example.** Six points on an axis from 1 to 6 with labels $+, +, -, -, +, -$. No single threshold can separate them (point 5, a $+$, sits among the $-$s).

| Round | Weights (1–6) | Chosen stump | Weighted error | $\alpha$ | Misclassified |
|---|---|---|---|---|---|
| 1 | all 0.167 | $+$ if $x < 2.5$ | 0.167 | 1.609 | 5 |
| 2 | 0.1, 0.1, 0.1, 0.1, **0.5**, 0.1 | $+$ if $x < 5.5$ | 0.200 | 1.386 | 3, 4 |
| 3 | 0.0625, 0.0625, **0.25**, **0.25**, **0.3125**, 0.0625 | $-$ if $x < 4.5$ | 0.1875 | 1.466 | 1, 2, 6 |

The first stump gets point 5 wrong; in the second round that point's weight rises to 0.5, as much as the other five together. The second stump moves its threshold to the right to get 5 right, but gets 3 and 4 wrong; their weights grow too. After three rounds the sign of the weighted votes classifies all six points correctly, even though no stump can do this alone. These numbers match scikit-learn's `AdaBoostClassifier`.

**A difference between sources.** In common textbooks and in scikit-learn the voting weight is $\alpha = \log\frac{1-\text{err}}{\text{err}}$ as above. The derivation that minimises the exponential loss step by step gives $\frac12 \log\frac{1-\text{err}}{\text{err}}$; since the two definitions multiply all votes by the same constant, they give the same classification. The multiclass SAMME algorithm adds $\log(K-1)$ to this value; with two classes that term is zero.

**The link between AdaBoost and gradient boosting.** In 2000 Friedman, Hastie and Tibshirani showed that AdaBoost is really stagewise additive modelling with the **exponential loss** $e^{-y F(x)}$. The optimal solution of this loss is, as with log-loss, half the log-odds. The difference: the exponential loss punishes badly misclassified observations exponentially. That's why AdaBoost is **sensitive to wrong labels and outliers**: a mislabelled observation is misclassified every round, its weight grows multiplicatively, and it pulls the following learners towards itself. *Solution:* where labels are noisy, use gradient boosting with log-loss (which punishes badly misclassified observations linearly rather than exponentially), shrink the learning rate, and limit the number of trees with early stopping.

**In short:** AdaBoost raises the weight of misclassified observations each round and lets learners vote according to their success; because it uses the exponential loss it's sensitive to wrong labels, in which case log-loss gradient boosting is more robust.

### The base learner doesn't have to be a tree

The small model fitted to the residuals at each boosting step is called the **base learner**. In practice it is almost always a small tree, but the method works with other models too:

- **Linear model:** at each step a line is fitted to the residuals. Example: $x = 1, 2, 3$ and $y = 2, 4, 6$. The starting prediction is the mean, 4; the residuals are $-2, 0, 2$. The line fitting the residuals is $h_1(x) = 2x - 4$. With learning rate 0.5 the new model is $F_1(x) = 4 + 0.5(2x - 4) = x + 2$, and the residuals drop to $-1, 0, 1$. One more step: $F_2(x) = 1.5x + 1$, residuals $-0.5, 0, 0.5$. The residuals halve at each step and the model approaches $y = 2x$. Since a sum of linear models is still linear, the end result is an ordinary linear regression; with early stopping the coefficients are shrunk towards zero (regularized). In XGBoost this option is `booster='gblinear'`.
- **Single-variable (componentwise) base learner:** at each step only the **one variable** that best explains the residual is chosen. Variables never chosen keep a coefficient of zero, so boosting also does variable selection; the result is very similar to the lasso.
- **Spline:** at each step a flexible curve (spline) is fitted to a single variable. The result is an interpretable additive model (GAM) that shows each variable's effect with its own curve.

Trees are usually the best choice because they pick up interactions between variables and threshold effects on their own. If interpretability comes first, a linear or spline base learner is worth considering.

## Hyperparameters and overfitting

In bagging, adding trees hardly ever hurts; in boosting each tree fits the training data a bit more, and beyond some point starts learning the noise. That's why boosting's settings matter.

- **`n_estimators` ($M$) and `learning_rate` ($\eta$):** tuned together. A small $\eta$ needs more trees but usually generalises better. The practical route: keep $\eta$ small (0.05 to 0.1) and set the number of trees with early stopping.
- **`max_depth`:** the depth of each tree. A tree of depth $d$ can capture interactions among at most $d$ features; stumps (depth 1) learn only additive effects. 3 to 6 is typical.
- **`subsample`:** training each tree on a random part of the data (**stochastic gradient boosting**, Friedman 2002). Values like 0.5 to 0.8 both speed things up and, as in bagging, reduce variance.
- **`min_samples_leaf`:** the minimum number of observations in a leaf; prevents overfitting to small groups.
- **Early stopping:** part of the data is held out for validation, and training stops if the validation error doesn't improve for a given number of rounds.

In the Python example below, on a synthetic regression problem with noise variance 1 (so the lowest achievable test MSE is about 1), with trees of depth 3:

| Learning rate | Best test MSE | Best number of trees | Test MSE after 1,500 trees |
|---|---|---|---|
| 1.0 | 3.481 | 17 | 4.288 |
| 0.3 | 1.925 | 112 | 1.999 |
| 0.1 | 1.576 | 487 | 1.636 |
| 0.03 | 1.549 | 1,500 | 1.549 |

$\eta = 1$ reaches its best point fast and then gets worse; as $\eta$ shrinks the best result improves but the number of trees needed grows. Early stopping ($\eta = 0.1$, `subsample=0.8`) stops at 250 trees with a test MSE of 1.601; on the same data a 500-tree random forest stays at 3.103. Boosting's advantage on this problem comes from shallow trees being able to capture the data's smooth additive structure step by step.

**In short:** boosting can overfit as trees are added; a small learning rate, shallow trees, subsampling and early stopping control this risk.

## Simulation: how do the residuals shrink?

<!-- sim -->

**How to read the charts.** We learn a car's fuel consumption as a function of speed from 80 measurements; the true relationship is curved (consumption is lowest at medium speeds) and the measurements are noisy (the noise variance is 0.25, so no model can reach a test MSE below that).

*In the model and residuals view*, in the top chart the horizontal axis is speed (km/h) and the vertical axis consumption (L/100 km); grey dots are measurements, the dashed line is the true relationship, the red line the model after $m$ trees. The bottom chart shows the current model's residuals (grey dots) and the step function the next tree fits to these residuals (blue). Start the number of trees at 0 and raise it: the model bends step by step from a flat line (the mean) into the curve, and the residuals gather around zero.

*In the training and test error view*, the horizontal axis is the number of trees and the vertical axis mean squared error; blue is training error, red test error; the green vertical line marks the number of trees with the lowest test error, and the dashed green horizontal line the noise floor (0.25). Training error always falls; test error falls first, then rises. The boxes show the two errors for the chosen $m$, the best test error and the number of trees at which it's reached. With $\eta = 1$ the best test MSE is 0.340 at 8 trees and then worsens quickly; with $\eta = 0.1$ it's 0.320 at 50 trees; with $\eta = 0.05$ and stumps 0.315 at 296 trees. Set the depth to 4 and see training error approach zero very quickly and test error rise early.

## Common problems and how to solve them

**Overfitting.** Many trees and a large learning rate lead to learning the noise. *Solution:* early stopping with a small $\eta$; limiting the model with `subsample`, `min_samples_leaf` and shallow trees; tracking test error against the number of trees (`staged_predict`).

**Outliers.** Squared error magnifies large residuals by squaring them; a few outliers make most of the following trees spend their effort fixing them. In the Python example, adding 40 units to 3% of the training targets gives the squared-loss model a test MAE of 2.117; with the **Huber loss** (squared for small errors, linear for large ones) it falls to 1.130, and with the **absolute error** loss to 1.017. *Solution:* if outliers are suspected, use `loss="huber"` or `"absolute_error"`, or compress the target with transformations such as the logarithm.

**Extrapolation.** Because boosting is also made of trees, it can't go beyond the target range seen in training; predictions flatten beyond the most extreme training values. *Solution:* the methods described on the [bagging page](#bagging) apply here too: define the target as a ratio or difference, separate the trend with a linear model and apply boosting to the residuals, or use trees whose leaves are linear models (LightGBM `linear_tree`).

**Slow training.** Because trees are built one after another, classic gradient boosting is slow on large data; every split scans all values. *Solution:* [histogram-based boosting](#hist-boosting), which speeds things up a lot by binning features, or optimised libraries such as [XGBoost, LightGBM, CatBoost](#xgboost).

**Many hyperparameters.** *Solution:* start with sensible defaults ($\eta = 0.1$, depth 3 to 6, `subsample` 0.8, early stopping), first leave the number of trees to early stopping and then tune depth and leaf size, finally shrink $\eta$ and raise the number of trees ([hyperparameter tuning](#hiperparametre)).

**Probabilities in classification.** The probabilities of boosting models can drift towards the extremes, especially with many trees. *Solution:* if the probabilities will be used for decisions, [calibrate](#kalibrasyon) with a separate validation set.

**In short:** boosting's main problems are overfitting, sensitivity to outliers, inability to extrapolate and slowness; early stopping, Huber or absolute loss, target transformations and histogram-based libraries solve them.

## In Python

The code below first checks the two hand examples with scikit-learn, then compares learning rates, early stopping and random forest on a synthetic regression problem, and finally shows different loss functions when there are outliers.

```python
import numpy as np
from sklearn.datasets import make_friedman1
from sklearn.model_selection import train_test_split
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor, AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import mean_squared_error, mean_absolute_error

# 1) The hand example: 6 houses, 3 trees of depth 2, learning rate 0.1
X_h = np.array([[90], [160], [70], [180], [80], [100]]); y_h = np.array([480, 1090, 350, 1310, 400, 500])
gb_h = GradientBoostingRegressor(n_estimators=3, learning_rate=0.1, max_depth=2).fit(X_h, y_h)
print("houses after 3 trees:", gb_h.predict(X_h).round(1))

# 2) AdaBoost by hand vs scikit-learn (SAMME, stumps)
x_a = np.arange(1, 7).reshape(-1, 1); y_a = np.array([1, 1, -1, -1, 1, -1])
ada = AdaBoostClassifier(DecisionTreeClassifier(max_depth=1), n_estimators=3).fit(x_a, y_a)  # SAMME
print("AdaBoost alphas:", ada.estimator_weights_.round(3), " training accuracy:", ada.score(x_a, y_a))

# 3) A larger problem: learning rate, number of trees and early stopping
X, y = make_friedman1(n_samples=3000, noise=1.0, random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0)
for eta in [1.0, 0.3, 0.1, 0.03]:
    gb = GradientBoostingRegressor(n_estimators=1500, learning_rate=eta, max_depth=3, random_state=0).fit(X_tr, y_tr)
    errs = [mean_squared_error(y_te, p) for p in gb.staged_predict(X_te)]
    print(f"eta={eta:<4} best test MSE {min(errs):.3f} at {int(np.argmin(errs)) + 1:4d} trees, after 1500 trees {errs[-1]:.3f}")

es = GradientBoostingRegressor(n_estimators=5000, learning_rate=0.1, max_depth=3, subsample=0.8,
                               validation_fraction=0.15, n_iter_no_change=30, random_state=0).fit(X_tr, y_tr)
print("early stopping: trees used", es.n_estimators_, " test MSE", round(mean_squared_error(y_te, es.predict(X_te)), 3))
rf = RandomForestRegressor(n_estimators=500, random_state=0, n_jobs=-1).fit(X_tr, y_tr)
print("random forest test MSE", round(mean_squared_error(y_te, rf.predict(X_te)), 3))

# 4) Outliers in the training target: squared loss vs Huber loss vs absolute loss
y_bad = y_tr.copy(); idx = np.random.default_rng(1).choice(len(y_bad), 60, replace=False); y_bad[idx] += 40
for loss in ["squared_error", "huber", "absolute_error"]:
    m = GradientBoostingRegressor(loss=loss, n_estimators=400, learning_rate=0.1, max_depth=3, random_state=0).fit(X_tr, y_bad)
    print(f"{loss:14s} test MAE {mean_absolute_error(y_te, m.predict(X_te)):.3f}")
```

The first two lines of output confirm the hand examples: the houses' predictions after three trees are 634.6, 797.2, 603.4, 856.8, 603.4, 634.6, and AdaBoost's voting weights are 1.609, 1.386, 1.466 with a training accuracy of 1.0. The learning rate table and early stopping results are as in the "Hyperparameters" section above. In the outlier experiment the test MAEs are 2.117 for squared loss, 1.130 for Huber and 1.017 for absolute error.

## Test yourself

<details><summary>1. The targets are 10, 20, 30 and F₀ is the mean. If η = 0.5 and the first tree predicts the residuals perfectly, what are the predictions after the first step?</summary>

$F_0 = 20$; the residuals are −10, 0, 10. The tree predicts them exactly; the update is $20 + 0.5 \times (-10, 0, 10)$ = 15, 20, 25. Because of the learning rate, the model goes halfway.
</details>

<details><summary>2. Why are trees usually kept shallow (depth 1 to 6) in boosting but deep in bagging?</summary>

Boosting reduces bias step by step; each tree only needs to make a small correction, and shallow trees limit overfitting. Bagging reduces variance by averaging; averaging deep trees with low bias but high variance gives the best result.
</details>

<details><summary>3. In gradient boosting with log-loss, a customer's current probability is 0.2 and they actually left (y = 1). What is their pseudo-residual?</summary>

$y - p = 1 - 0.2 = 0.8$. Since it's positive and large, the next tree tries to raise this customer's log-odds.
</details>

<details><summary>4. In AdaBoost a stump's weighted error came out as 0.5. What is its voting weight, and what does this mean?</summary>

$\alpha = \log(0.5/0.5) = 0$. The learner is as good as a coin toss, its vote counts for nothing and doesn't affect the result.
</details>

<details><summary>5. The training data contains a few wrong labels. Which is affected more, AdaBoost or gradient boosting with log-loss, and why?</summary>

AdaBoost. Because it uses the exponential loss, mislabelled observations are misclassified every round and their weights grow multiplicatively; the following learners focus on them. Log-loss punishes badly misclassified observations more mildly.
</details>

<details><summary>6. In a boosting model, training error keeps falling while test error rises after the 200th tree. What should you do?</summary>

The model is overfitting after the 200th tree. Set the number of trees by validation error with early stopping; also shrink the learning rate, limit the model with `subsample` and `min_samples_leaf`, or reduce tree depth.
</details>

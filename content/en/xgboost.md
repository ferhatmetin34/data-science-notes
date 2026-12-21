## Why does this topic exist?

The idea of [gradient boosting](#boosting) has been known since 2001, but in the mid-2010s three libraries made it almost unbeatable on tabular data. **XGBoost** (Chen and Guestrin, 2016) put regularisation and second derivatives at the centre of the objective function and suddenly became the method that won the most Kaggle competitions. **LightGBM** (Microsoft, Ke et al., 2017) multiplied the speed with histograms, leaf-wise growth and sampling tricks. **CatBoost** (Yandex, Prokhorenkova et al., 2018) focused on encoding categorical variables without target leakage and on working well with default settings.

All three use the same engine: add trees one after another and fit each to the gradient of the loss. Their differences lie in which part of the engine they improved. Think of three car makers using the same engine: one invested in road holding (regularisation), one in speed, and one in rough road conditions (categorical data).

> **In real life:** at a bank, the team predicting default risk on credit card applications first runs quick experiments with LightGBM, then compares CatBoost on the final model, where there are many categorical features (occupation, city, branch); for the live scoring service it picks the model with the lowest latency. The three libraries give results close to each other; the choice is driven by the structure of the data, speed and ease of maintenance.

**In short:** XGBoost, LightGBM and CatBoost are optimised implementations of the same gradient boosting idea; XGBoost stands out for regularisation and second derivatives, LightGBM for speed, CatBoost for categorical variables and robust defaults.

## XGBoost: second derivatives and regularisation

Classic gradient boosting fits a tree to the gradients at each step and computes the leaf values separately. XGBoost instead looks, at each step, for the tree that minimises an explicit **objective function**. The objective is the sum of the training loss and a penalty on the tree's complexity:

$$\text{Objective} = \sum_{i=1}^{N} L\big(y_i, \hat y_i\big) + \sum_{k} \Omega(f_k), \qquad \Omega(f) = \gamma T + \frac12 \lambda \sum_{j=1}^{T} w_j^2$$

**Terms:**
- $L(y_i, \hat y_i)$: the loss of observation $i$; squared error in regression, log-loss in classification, etc.
- $f_k$: the $k$-th tree; $\Omega(f_k)$ that tree's complexity penalty.
- $T$: the number of leaves in the tree; $\gamma$ (gamma) the penalty paid for each leaf. Since a split adds a leaf, the split's gain must be at least $\gamma$.
- $w_j$: the weight of leaf $j$, the value added to the prediction for the observations falling in that leaf.
- $\lambda$ (lambda, `reg_lambda`): an L2 penalty on the squares of the leaf weights; it shrinks large weights, especially in leaves with few observations.

Taking a second-order Taylor expansion of the loss around the current prediction gives the best weight for each leaf and the gain of each split in closed form:

$$w_j^{*} = -\frac{G_j}{H_j + \lambda}, \qquad \text{Gain} = \frac12\left[\frac{G_L^2}{H_L + \lambda} + \frac{G_R^2}{H_R + \lambda} - \frac{(G_L + G_R)^2}{H_L + H_R + \lambda}\right] - \gamma$$

**Terms:**
- $g_i$, $h_i$: the first and second derivatives of the loss with respect to the current prediction at observation $i$. For squared error $g_i = \hat y_i - y_i$, $h_i = 1$; for log-loss $g_i = p_i - y_i$, $h_i = p_i(1 - p_i)$.
- $G_j$, $H_j$: the sums of $g$ and $h$ over the observations falling in leaf $j$; $G_L, H_L, G_R, H_R$ the same sums for the left and right children of a split.
- $w_j^{*}$: a Newton step; with $\lambda = 0$ and squared error it's the mean of the residuals in the leaf. With $\lambda > 0$ it's pulled towards zero.
- If the gain is negative, that is, if the improvement is smaller than $\gamma$, the split isn't made; this is a kind of pruning.

**Hand example 1: λ shrinks leaves.** In the churn example on the [boosting page](#boosting), a leaf had 2 leavers and 1 stayer; everyone's current probability was 0.3. With XGBoost's sign convention the gradients $p - y$ are −0.7, −0.7, +0.3; $G = -1.1$, $H = 3 \times 0.21 = 0.63$. The leaf weight is $1.1/0.63 \approx 1.746$ with $\lambda = 0$ (the same Newton step as on the boosting page), $1.1/1.63 \approx 0.675$ with $\lambda = 1$, and 0.195 with $\lambda = 5$. If we don't want to trust a three-observation leaf too much, λ does that.

**Hand example 2: how do λ and γ affect splits?** In the 10-delivery example on the [histogram boosting page](#hist-boosting), the best split (6.75 km) gave a gain of 392.4 with $\lambda = 0$; the leaf weights were −7.23 minutes on the left and +10.85 on the right. With $\lambda = 10$ the gain falls to 126.1 and the weights to −2.71 and +3.10. Had $\gamma = 150$ been chosen, this split would be made with $\lambda = 0$ ($392.4 > 150$) but not with $\lambda = 10$ ($126.1 < 150$).

**Why is min_child_weight a "weight"?** In XGBoost the minimum amount of data in a leaf isn't measured by the number of observations but by the sum of hessians ($H$). With squared error this is the number of observations. With log-loss, though, $h_i = p_i(1 - p_i)$, so observations whose probability is very close to 0 or 1, which the model already finds "certain", carry very little weight: 100 customers with probability 0.99 have an $H$ of only $100 \times 0.0099 \approx 1$. So `min_child_weight=1` can require far more observations in classification than you'd think.

**In short:** XGBoost builds each tree by minimising a regularised objective with a second-order approximation; λ pulls leaf weights towards zero, γ prunes splits with small gains, and min_child_weight puts a lower bound on the sum of hessians.

## How is the tree grown: level by level or leaf by leaf?

**Level by level (depth-wise, level-wise):** the tree tries to split all nodes at a level, then moves on to the next level. With a depth limit of 3 you get a balanced tree with at most 8 leaves. This is XGBoost's default (`grow_policy="depthwise"`).

**Leaf by leaf (leaf-wise, best-first):** at each step, the leaf that lowers the loss **the most** among all current leaves is split. With the same number of leaves, the tree goes deep in hard regions and stays shallow in easy ones; with the same leaf budget the loss falls further. This is LightGBM's approach; scikit-learn's histogram classes and XGBoost's `grow_policy="lossguide"` option also grow this way.

From the LightGBM section of the notes:

- It grows **leaf-wise**: it splits the leaf that brings the most gain. It converges fast but is prone to overfitting. XGBoost grows depth-wise by default.
- Use it with care below roughly 10,000 rows.

Since in leaf-wise growth the tree can go very deep along one branch, on small data very deep leaves of a few observations can form. That's why in LightGBM the main complexity setting is `num_leaves`, accompanied by `min_data_in_leaf` and `max_depth`.

**In short:** level-by-level growth produces balanced trees; leaf-by-leaf growth lowers the loss more with the same number of leaves but is more prone to overfitting on small data and should be limited with `num_leaves` and `min_data_in_leaf`.

## LightGBM's speed tricks: histograms, GOSS and EFB

LightGBM uses [histogram-based split search](#hist-boosting) and the histogram subtraction trick. On top of these it brings two ideas.

**GOSS (Gradient-based One-Side Sampling).** Observations with large gradients are the ones the model hasn't learned well yet, and they contribute most to the gain calculation. At each step GOSS keeps the share $a$ of observations with the largest absolute gradients, randomly samples a share $b$ from the rest, and weights the sampled ones by $(1-a)/b$; that way the expected value of the gradient sums isn't distorted.

*Hand example.* The gradients of ten observations: −9.0, 7.5, 2.0, −1.5, 1.0, −0.8, 0.6, −0.5, 0.3, −0.2; the true sum is −0.6. With $a = b = 0.2$ the two largest gradients (−9.0 and 7.5) are kept, two of the remaining eight are chosen at random and get weight $(1 - 0.2)/0.2 = 4$. If, say, 2.0 and −0.5 are chosen, the estimated sum is $-9.0 + 7.5 + 4 \times (2.0 - 0.5) = 4.5$; quite far from the true value in this single sample. But the average over all 28 possible ways of choosing two of the eight is exactly −0.6: the estimate is unbiased, it only has variance. As the data grows this variance shrinks, and GOSS gives a big speed-up on large data with very little loss of accuracy.

**EFB (Exclusive Feature Bundling).** In sparse data, many columns are never non-zero at the same time: of the one-hot "payment type" columns (card, cash, transfer), only one is 1 in any row. LightGBM merges such mutually exclusive columns into a single column by shifting their value ranges (say card 1, cash 2, transfer 3). The number of histograms falls and the search speeds up.

**A difference between sources.** In the notes, GOSS appears as a boosting type alongside gbdt and dart:

- **gbdt:** classic. **dart:** applies dropout to trees. **goss:** keeps observations with large gradients, samples the small ones.

From LightGBM 4 on, GOSS is defined not as a boosting type but as a **sampling strategy**: the correct setting is `data_sample_strategy="goss"`. The old spelling (`boosting="goss"`) is still accepted, but the library warns that it interprets it as "gbdt + goss sampling".

**In short:** on top of histograms, LightGBM samples small-gradient observations with GOSS and merges mutually exclusive sparse columns with EFB; GOSS is unbiased but can add noise on small data.

## CatBoost: ordered target statistics for categories

A powerful way to turn categorical variables into numbers is **target encoding**: replacing each category with the mean of the target within that category. But if this mean is computed from the same rows' targets, **target leakage** occurs. An extreme example: the code of a city seen only once in the data is the label of that single row; the model "sees" the answer by looking at this column, looks great in training and bad in testing.

CatBoost solves this problem with **ordered target statistics**: it puts the data in a random order and computes each row's code **only from the rows of the same category that come before it**:

$$\text{TS}_i = \frac{\sum_{j < i,\ c_j = c_i} y_j + a \cdot P}{\#\{j < i : c_j = c_i\} + a}$$

**Terms:**
- $c_i$: row $i$'s category (say the city); $y_j$: the targets of earlier rows.
- $j < i$: the rows that come before $i$ in the random permutation. The row's own target never enters the calculation.
- $P$: a prior value, usually the overall mean of the target; $a$: the weight given to the prior (like a number of pseudo-observations). Codes of rarely seen categories stay close to $P$.

*Hand example.* 6 rows in random order, with the target "high-value basket?" (1 = yes): İzmir 1, Ankara 0, İzmir 1, İzmir 0, Ankara 1, Bursa 1. With $a = 1$, $P = 0.5$:

| Order | City | $y$ | Earlier targets of the same city | Ordered TS | Plain mean code |
|---|---|---|---|---|---|
| 1 | İzmir | 1 | none | $(0 + 0.5)/(0 + 1) = 0.5$ | 0.667 |
| 2 | Ankara | 0 | none | 0.5 | 0.5 |
| 3 | İzmir | 1 | 1 | $(1 + 0.5)/(1 + 1) = 0.75$ | 0.667 |
| 4 | İzmir | 0 | 1, 1 | $(2 + 0.5)/(2 + 1) \approx 0.833$ | 0.667 |
| 5 | Ankara | 1 | 0 | $(0 + 0.5)/(1 + 1) = 0.25$ | 0.5 |
| 6 | Bursa | 1 | none | 0.5 | **1.0** |

With the plain mean, the code of Bursa's single row is 1.0: the same as its own label. With ordered TS it's 0.5, because no Bursa row comes before it. CatBoost reduces the noise in these codes by using several permutations.

CatBoost applies the same idea to the model itself: with **ordered boosting**, a row's residual is computed with a model that hasn't seen that row in training; this removes a small bias in classic boosting (prediction shift). CatBoost also builds **symmetric trees** (oblivious trees) by default: all nodes at the same level are split by the same condition. These trees are weaker individually but resistant to overfitting, and prediction is very fast.

**In short:** CatBoost encodes categorical variables with ordered target statistics that use only earlier rows for each row, preventing target leakage; ordered boosting and symmetric trees also protect against overfitting.

## Simulation: λ, γ, min_child_weight and the growth policy

<!-- sim -->

**How to read the chart.** The horizontal axis is the number of different products in the basket, the vertical axis each basket's residual (basket amount minus the mean, TL). Grey dots are baskets, dashed grey vertical lines the tree's split boundaries (thicker ones are higher-level splits). The thick blue horizontal lines are each leaf's weight ($w = -G/(H+\lambda)$), the dashed orange lines the value the same leaf would give if λ = 0; above the leaves is H, the number of observations in the leaf. The boxes show the number of leaves and the level of the deepest leaf, the reduction in squared error achieved by the tree, and the shrinkage in the leaf most shrunk by λ.

With the default settings (level by level, at most 8 leaves, λ = 1) the tree has 7 leaves and reduces the error by 82%. Raise λ to 20: the weights of leaves with few observations are pulled towards zero and the error reduction drops to 55%. Raise γ to 2,000: splits with small gains disappear and 4 leaves remain; at 5,000 a single split remains. Switch the growth policy to "leaf by leaf": all 8 leaves are used and the deepest leaf goes down to level 4.

## Hyperparameters: the same concepts in three libraries

| Concept | XGBoost (default) | LightGBM (default) | CatBoost (default) |
|---|---|---|---|
| Number of trees | `n_estimators` (100) | `n_estimators` / `num_iterations` (100) | `iterations` (1000) |
| Learning rate | `learning_rate` / `eta` (0.3) | `learning_rate` (0.1) | `learning_rate` (chosen automatically) |
| Tree size | `max_depth` (6) | `num_leaves` (31), `max_depth` (−1) | `depth` (6) |
| Minimum data in a leaf | `min_child_weight` (1, sum of H) | `min_data_in_leaf` (20) | `min_data_in_leaf` (non-symmetric trees only) |
| L2 penalty | `reg_lambda` (1) | `lambda_l2` (0) | `l2_leaf_reg` (3) |
| Minimum split gain | `gamma` (0) | `min_split_gain` (0) | none |
| Row sampling | `subsample` (1) | `bagging_fraction` + `bagging_freq` | `subsample` (depends on bootstrap type) |
| Column sampling | `colsample_bytree` (1) | `feature_fraction` (1) | `rsm` (1) |

The LightGBM settings table from the notes:

| Parameter | Default | Effect |
|---|---|---|
| `num_leaves` | 31 | Main complexity setting. Keep below $2^{max\_depth}$ |
| `max_depth` | −1 | Depth limit |
| `learning_rate` | 0.1 | Shrink + increase the number of trees |
| `num_iterations` | 100 | Set with early stopping |
| `min_data_in_leaf` | 20 | Increase: less overfitting |
| `feature_fraction` | 1.0 | 0.6 means 60% of features per tree |
| `bagging_fraction` + `bagging_freq` | 1.0 / 0 | Must be set together |
| `lambda_l1`, `lambda_l2` | 0 | Regularization |
| `max_bin` | 255 | Small: fast. Large: more precise |

- **`categorical_feature`:** Splits categories after sorting them by gradient statistics (Fisher's method). Usually better than one-hot.
- **Imbalanced data:** `is_unbalance=True` **or** `scale_pos_weight = negative / positive`. Don't use both together. These settings shift the probabilities; calibrate if you need the probabilities themselves.

A practical tuning order is similar in all three libraries: fix the learning rate between 0.05 and 0.1 and leave the number of trees to early stopping; then tune tree size (`max_depth`, `num_leaves`, `depth`) and minimum data per leaf; then row and column sampling; finally the L1 and L2 penalties. When done, shrinking the learning rate and raising the number of trees usually brings one last small improvement ([hyperparameter tuning](#hiperparametre)).

**In short:** the three libraries give the same concepts different names and different defaults; comparisons need equivalent settings and early stopping.

## Common problems and how to solve them

**Overfitting from leaf-wise growth on small data.** LightGBM's defaults can create very deep leaves on data of a few thousand rows. *Solution:* shrink `num_leaves` (say to 15), raise `min_data_in_leaf`, set `max_depth`, or try depth-wise XGBoost or CatBoost with symmetric trees.

**Target leakage with categorical variables.** Computing target encoding with the whole training set makes the model look falsely good in training. In the Python example, with such an encoding LightGBM's training RMSE was 15.41 and its test RMSE 17.91; models using native categorical support stayed between 16.35 and 16.92. *Solution:* CatBoost's ordered statistics, the libraries' native categorical support, or target encoding computed **out-of-fold** ([encoding](#kodlama), [leakage](#leakage)).

**Imbalance settings distort probabilities.** `scale_pos_weight`, `is_unbalance` or `class_weight` barely change the ranking but shift the probabilities. *Solution:* if the probabilities will be used for decisions, [calibration](#kalibrasyon) or the odds correction shown on the [churn page](#churn).

**Unfair comparison.** A comparison with different defaults (learning rate 0.3 in XGBoost, 0.1 in LightGBM) misleads. *Solution:* compare with the same learning rate, early stopping and the same validation set; use [cross-validation](#capraz-dogrulama) instead of a single data split.

**Parameter names and results that change by version.** As in the GOSS example, parameters move around between versions; multi-core training and GPUs can produce small numeric differences. *Solution:* pin the library version, set `random_state` and the number of threads ([reproducibility](#reproducibility)).

**Extrapolation and business logic.** These libraries are tree-based too: they can't go beyond the training range and may learn relationships that contradict business logic on noisy data. *Solution:* the extrapolation fixes on the [bagging page](#bagging), LightGBM `linear_tree`, and the **monotonic constraints** (`monotone_constraints`) available in all three libraries.

**In short:** the most common problems with these libraries are overfitting on small data, leakage in category encoding, imbalance settings that distort probabilities, and unfair comparisons; suitable regularisation, ordered or out-of-fold encoding, calibration and comparisons with equivalent settings solve them.

## In Python

The code below generates synthetic data predicting basket amounts at a marketplace: number of items, discount rate, hour, membership age with 15% missing, and a seller id with 5,000 possible values. Most sellers appear in very few rows. The three libraries are trained with native categorical support and early stopping; then the leakage created by plain target encoding computed on the whole training set is shown.

```python
import time, warnings
import numpy as np
import pandas as pd
import xgboost as xgb
import lightgbm as lgb
from catboost import CatBoostRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error
warnings.filterwarnings("ignore")

# 1) Synthetic basket values at an online marketplace: numeric features, a 5,000-level seller id, missing values
rng = np.random.default_rng(0)
n, n_sellers = 60000, 5000
seller_effect = rng.normal(0, 40, n_sellers)
seller_pop = rng.zipf(1.6, n_sellers).astype(float); seller_pop /= seller_pop.sum()
seller = rng.choice(n_sellers, n, p=seller_pop)
items = rng.poisson(3, n) + 1
discount = rng.uniform(0, 0.4, n)
hour = rng.integers(0, 24, n)
member_days = rng.exponential(300, n)
y = 40 + 18 * items - 60 * discount + 8 * np.sin(hour / 24 * 2 * np.pi) + 0.02 * np.minimum(member_days, 600) \
    + seller_effect[seller] + rng.normal(0, 15, n)
member_days[rng.random(n) < 0.15] = np.nan                                   # 15% unknown membership age
X = pd.DataFrame({"items": items, "discount": discount, "hour": hour, "member_days": member_days,
                  "seller": pd.Categorical(seller)})
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=0)
X_fit, X_val, y_fit, y_val = train_test_split(X_tr, y_tr, test_size=0.15, random_state=0)
vc = X_tr.seller.value_counts(); vc = vc[vc > 0]
print("sellers in training:", len(vc), " median rows per seller:", int(vc.median()), " sellers with a single row:", int((vc == 1).sum()))

def report(name, model, Xte, t):
    print(f"{name:28s} fit {t:5.1f} s   test RMSE {mean_squared_error(y_te, model.predict(Xte)) ** 0.5:.2f}")

# 2) The three libraries with native categorical support and early stopping on a validation set
t = time.perf_counter()
m_xgb = xgb.XGBRegressor(n_estimators=3000, learning_rate=0.05, max_depth=6, tree_method="hist", enable_categorical=True,
                         max_cat_to_onehot=1, reg_lambda=1.0, early_stopping_rounds=100)
m_xgb.fit(X_fit, y_fit, eval_set=[(X_val, y_val)], verbose=False); report("XGBoost (depth-wise)", m_xgb, X_te, time.perf_counter() - t)

t = time.perf_counter()
m_lgb = lgb.LGBMRegressor(n_estimators=3000, learning_rate=0.05, num_leaves=31, min_child_samples=20, verbose=-1)
m_lgb.fit(X_fit, y_fit, eval_set=[(X_val, y_val)], callbacks=[lgb.early_stopping(100, verbose=False)])
report("LightGBM (leaf-wise)", m_lgb, X_te, time.perf_counter() - t)

t = time.perf_counter()
cat_cols = ["seller"]
to_str = lambda d: d.assign(seller=d.seller.astype(str))
m_cat = CatBoostRegressor(iterations=3000, learning_rate=0.05, depth=6, verbose=0, random_seed=0, od_type="Iter", od_wait=100)
m_cat.fit(to_str(X_fit), y_fit, cat_features=cat_cols, eval_set=(to_str(X_val), y_val))
report("CatBoost (ordered TS)", m_cat, to_str(X_te), time.perf_counter() - t)

# 3) Target leakage: naive mean-target encoding computed on the full training set
means = pd.Series(y_fit).groupby(X_fit.seller.values, observed=True).mean()
enc = lambda d: d.assign(seller=d.seller.map(means).astype(float))
t = time.perf_counter()
m_naive = lgb.LGBMRegressor(n_estimators=3000, learning_rate=0.05, num_leaves=31, verbose=-1)
m_naive.fit(enc(X_fit), y_fit, eval_set=[(enc(X_val), y_val)], callbacks=[lgb.early_stopping(100, verbose=False)])
print(f"naive target encoding: train RMSE {mean_squared_error(y_fit, m_naive.predict(enc(X_fit))) ** 0.5:.2f}", end="  ")
report("| LightGBM + naive encoding", m_naive, enc(X_te), time.perf_counter() - t)
print("trees used: XGBoost", m_xgb.best_iteration + 1, " LightGBM", m_lgb.best_iteration_, " CatBoost", m_cat.get_best_iteration() + 1)
```

666 different sellers appear in training; the median number of rows per seller is 1, and 356 sellers have a single row. Since the noise standard deviation is 15, no model can get an RMSE below 15. Test RMSEs: XGBoost 16.35, CatBoost 16.44, LightGBM 16.92. On this data XGBoost and CatBoost are slightly ahead; but the differences are small and the ranking may change on other data. With plain target encoding, LightGBM's training RMSE drops to 15.41 while its test RMSE rises to 17.91: the model saw its own answer in the codes of single-row sellers. The numbers of trees chosen by early stopping are XGBoost 148, LightGBM 135, CatBoost 567; training times were between 0.3 and 3 seconds on the machine I prepared this page on.

## Test yourself

<details><summary>1. With squared error, 4 observations fall into a leaf and their residuals sum to 40 (so G = −40). What is the leaf weight for λ = 0 and λ = 4?</summary>

$w = -G/(H + \lambda)$. With $\lambda = 0$ it's $40/4 = 10$, with $\lambda = 4$ it's $40/8 = 5$. λ halved the weight.
</details>

<details><summary>2. A split's gain without γ is 80. If γ = 100, is the split made?</summary>

No. In XGBoost the gain becomes $80 - 100 = -20$; splits with negative gain aren't made.
</details>

<details><summary>3. In a model trained with log-loss, min_child_weight = 1. Can a group of 30 observations with probability 0.98 be a leaf on its own?</summary>

Each observation has $h = 0.98 \times 0.02 = 0.0196$; the total $H \approx 0.59 < 1$. This group can't be a leaf on its own. min_child_weight limits the sum of hessians, not the number of observations.
</details>

<details><summary>4. On data of 3,000 rows, LightGBM does very well in training and badly in testing. Which settings should you look at first?</summary>

Leaf-wise growth is prone to overfitting on small data: shrink `num_leaves`, raise `min_data_in_leaf`, set `max_depth`, add sampling with `feature_fraction` and `bagging_fraction`, give `lambda_l2`, and use early stopping.
</details>

<details><summary>5. Why is plain target encoding of a city seen only once dangerous, and how does CatBoost prevent it?</summary>

That city's code equals the single row's own target; the model reads the answer from this column and gets false success in training. CatBoost computes each row's code in a random order using only earlier rows; the code of a city seen once stays equal to the prior.
</details>

<details><summary>6. In GOSS, a = 0.1 and b = 0.1 are chosen. What is the weight of the sampled small-gradient observations, and why?</summary>

$(1 - a)/b = 0.9/0.1 = 9$. Since only a 10% sample is taken from the 90% of observations with small gradients, each sampled observation stands for roughly 9 observations; this weight preserves the expected value of the gradient sums.
</details>

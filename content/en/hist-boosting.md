## Why does this topic exist?

Picture the heights of 2,000 students at a school. The question "is the best split point 152.3 cm or 152.4 cm?" hardly matters in practice; grouping heights into 5-cm bands and counting how many students are in each band is usually enough to look for a split point. Trying about 30 band edges instead of 2,000 different values one by one is much faster, and the result is almost the same.

[Gradient boosting](#boosting) asks, at every node of every tree and for every feature, "where is the best split point?" The classic implementation sorts all distinct values of each feature and tries every gap between two neighbouring values. With hundreds of thousands of rows and dozens of features, this search gets very slow over hundreds of trees. **Histogram-based gradient boosting** solves this with a simple idea: before training, it bins each feature's values into at most 255 bins, and when looking for splits it only tries the bin edges. LightGBM popularised this approach; scikit-learn's `HistGradientBoostingRegressor` and `HistGradientBoostingClassifier` classes are also inspired by LightGBM.

> **In real life:** an e-commerce company retrains its delivery-time model every night on 5 million rows of orders. Classic gradient boosting takes hours for this, while a histogram-based implementation trains a model of the same accuracy in minutes; so the model is ready with fresh data every morning.

**In short:** histogram-based boosting bins features up front and tries only bin edges when searching for splits; it trains much faster with almost the same accuracy.

## Binning: why is it so fast?

Binning is done once at the start of training. scikit-learn chooses bin edges for each feature by **quantiles**: the data is split so that each bin holds about the same number of observations. The default `max_bins` is 255; an extra bin is set aside for missing values. From then on, each feature of each observation is represented by a **bin number** between 0 and 254 instead of its real value; this fits in a single byte and also saves a lot of memory.

When searching for splits, a **histogram** is built at each node for each feature: two sums are kept per bin. Modern implementations of gradient boosting compute the split gain from sums of gradients and hessians:

$$\text{Gain} = \frac12\left[\frac{G_L^2}{H_L + \lambda} + \frac{G_R^2}{H_R + \lambda} - \frac{(G_L + G_R)^2}{H_L + H_R + \lambda}\right]$$

**Terms:**
- $g_i$: the gradient of the loss with respect to the current prediction for observation $i$. For squared error $\frac12(y - F)^2$, $g_i = F_{m-1}(x_i) - y_i$, that is the residual with a minus sign.
- $h_i$: the second derivative of the loss (the hessian). For squared error it's 1 for every observation; for log-loss it's $p_i(1-p_i)$.
- $G_L, H_L$: the sums of gradients and hessians of the observations going to the left child; $G_R, H_R$ those of the right child. With squared error $H$ is just the number of observations.
- $\lambda$: L2 regularisation (`l2_regularization` in scikit-learn); large values stop small leaves from making extreme predictions. 0 in the example below.
- The larger the gain, the more the split lowers the loss. With squared error and $\lambda = 0$, the gain is exactly half of the reduction the split makes in the sum of squared errors (SSE).

Since computing the gain needs only the $G$ and $H$ sums, once the histogram is built it's enough to walk through the bins from left to right, accumulating the sums and computing the gain at each bin edge. The classic method needs a scan over $n$ values at every node. Because the number of bins is much smaller than $n$, the search drops to a few hundred operations.

**Hand example.** 10 orders from a delivery company: distances (km) 1.2, 2.5, 3.1, 4.0, 4.8, 6.0, 7.5, 9.0, 11.0, 14.0; delivery times (min) 18, 22, 21, 27, 26, 31, 35, 38, 44, 52. The model starts from the mean: $F_0 = 31.4$. The gradients $g_i = 31.4 - y_i$: 13.4, 9.4, 10.4, 4.4, 5.4, 0.4, −3.6, −6.6, −12.6, −20.6. With squared error every $h_i = 1$.

*The exact search* tries every gap between two neighbouring values: nine thresholds. The best is 6.75 km: 6 orders on the left ($G_L = 43.4$), 4 on the right ($G_R = -43.4$), gain $\frac12(43.4^2/6 + 43.4^2/4 - 0) \approx 392.4$. This is half of the 784.8 min² reduction in SSE.

*The histogram search* splits distance into 4 bins by quantiles (edges 3.325, 5.4 and 8.625 km):

| Bin | Orders (km) | $H$ (count) | $G$ (sum of gradients) |
|---|---|---|---|
| 0 | 1.2, 2.5, 3.1 | 3 | 33.2 |
| 1 | 4.0, 4.8 | 2 | 9.8 |
| 2 | 6.0, 7.5 | 2 | −3.2 |
| 3 | 9.0, 11.0, 14.0 | 3 | −39.8 |

Only three bin edges are tried: after bin 0 the gain is 262.4, after bin 1 369.8, after bin 2 377.2. The best histogram split is after bin 2 (8.625 km) and reaches about 96% of the exact search's best gain. The 6.75 km threshold the exact search found sits in the middle of bin 2, so it wasn't tried; that's the small price of binning. With 255 bins each of these 10 orders would fall into its own bin and the result would be the same as the exact search.

**In short:** in the histogram method only the sums of gradients and hessians are kept per bin, and the gain is computed from these sums; the number of thresholds searched drops from the number of observations to the number of bins, and the accuracy lost is usually very small.

## The histogram subtraction trick

When a node is split, new histograms are needed for both children. But since each observation goes either left or right, the parent histogram is the sum of the two children's histograms. So it's enough to compute only the **smaller child's** histogram from the data and find the larger child's by subtracting from the parent:

$$G_{\text{larger}}[b] = G_{\text{parent}}[b] - G_{\text{smaller}}[b], \qquad H_{\text{larger}}[b] = H_{\text{parent}}[b] - H_{\text{smaller}}[b]$$

**Terms:**
- $b$: the bin number; the subtraction is done separately for each bin.
- Smaller child: the child with fewer observations. Only its observations are scanned to build its histogram.
- The larger child's histogram is found with as many subtractions as there are bins, without touching a single observation.

In the example the root has $G = 0$, $H = 10$. After splitting after bin 2, the left child has 7 orders ($G = 39.8$) and the right 3 ($G = -39.8$). Since the right child is smaller, its histogram is computed and the left one is found by subtraction. This trick is described in the LightGBM paper (Ke et al., 2017) and roughly halves the work of building a tree.

**In short:** since the parent histogram is the sum of the two children, only the smaller child's histogram is computed and the larger child's is found by subtraction.

## Missing values and categorical features

**Missing values.** Classic gradient boosting doesn't accept missing values; they must be filled first. In histogram-based implementations, missing values go into their own bin and at every split are tried **both on the left and on the right**; the direction with the higher gain is learned for that split. XGBoost calls this idea "sparsity-aware split finding" and the learned direction the **default direction**.

Add two more orders with an unknown distance to the delivery example; let their gradients be −10 and −12 (so these were long deliveries). At the split after bin 2, sending these two orders to the left gives a gain of 261.4; sending them to the right gives 474.9. The model learns to send orders with a missing distance to the far side; that makes sense, because at this company the distance is mostly missing for far deliveries. Filling with the median, by contrast, destroys this information and mixes the missing orders with middle distances. According to the scikit-learn documentation, if no missing values were seen for a feature during training, missing values arriving at prediction time are sent to the child with the most samples.

**Categorical features.** Turning a categorical feature (say 30 districts) into numbers (district 1, district 2, ...) and feeding it like an ordinary number imposes a meaningless order on the tree: the question "is the district number less than 14?" means nothing. One-hot encoding opens a separate column for each district, and the tree can only separate one district at a time. Histogram-based implementations support categories natively: at each split the categories are sorted by their mean gradient ($G/H$) and the best split is searched along this order; so groups like "these 12 districts on one side, the other 18 on the other" can be formed in a single split. The idea rests on a 1958 result by Fisher and is also used in LightGBM. In scikit-learn, `categorical_features="from_dtype"` automatically recognises pandas columns of type `category`.

**In short:** histogram-based boosting learns the best direction for missing values at every split and handles categorical features natively by sorting and grouping them; it keeps information that filling in or converting to numbers would lose.

## Using it in scikit-learn, and early stopping

`HistGradientBoostingRegressor` and `HistGradientBoostingClassifier` use parameters similar to the classic classes, but with slightly different names: the number of trees is `max_iter`, the limit on the number of leaves `max_leaf_nodes` (default 31), the minimum observations per leaf `min_samples_leaf` (default 20), regularisation `l2_regularization`. An important difference is how trees are grown: a limit on the number of leaves is the default rather than a depth limit, and the tree grows by splitting the leaf that gains the most.

**Early stopping may be on by default.** The default `early_stopping="auto"` switches early stopping on if the training data has more than 10,000 rows: 10% of the data is held out for validation, and training stops if the validation score doesn't improve for 10 rounds. This is handy, but it has two consequences: your model is trained on 10% less data, and since the held-out part is chosen at random, results change from run to run unless `random_state` is given. In the Python example, with 15,000 rows of training data the default setting switched early stopping on and the model stopped at 45 trees instead of 100. For reproducible results, give `random_state` or set `early_stopping` explicitly.

**In short:** scikit-learn's histogram classes use trees that grow by number of leaves and switch on early stopping by themselves above 10,000 rows; `random_state` should be given for reproducibility.

## Simulation: how much does the number of bins matter?

<!-- sim -->

**How to read the charts.** In the top chart the horizontal axis is distance (km) and the vertical axis each order's residual (actual time minus the mean, in minutes). Grey dots are orders, thin blue vertical lines are bin edges, thick blue horizontal segments are each bin's mean residual. The short red line (at the right edge) shows the mean residual of orders with a missing distance. The dashed grey vertical line is the best threshold found by the exact search, the orange vertical line the best one found by the histogram search.

In the bottom chart the horizontal axis is the threshold tried and the vertical axis the split gain. The grey line is the gain of every threshold in the exact search, the blue dots the gains computed only at bin edges; the orange ring is the histogram's best, the grey dot the exact search's best. The boxes show the ratio of the histogram gain to the exact search, the two best thresholds, the numbers of thresholds tried and the learned direction for missing orders.

With the default settings (400 orders, 8 bins) the histogram tries only 7 thresholds instead of 387 and reaches 99.4% of the best gain. Lower the number of bins to 4: the ratio drops to 89.8%. Raise it to 255: the ratio becomes 100%. Increase the chance of missing values and see the missing orders sent to the right, to the far side.

## Common problems and how to solve them

**Too few bins.** If the number of bins is kept too low, important thresholds stay inside bins. In the Python example the test MSE was 3.855 with `max_bins=4`, 1.283 with 16, 1.133 with 64, 1.158 with 255. *Solution:* the default 255 is almost always enough; for features where very precise thresholds matter (say a pass mark of 50 on an exam score), transform the feature separately or add the threshold itself as a feature.

**High-cardinality categories.** For a feature with hundreds of categories, native categorical support can overfit to categories with few observations; scikit-learn also accepts at most `max_bins` categories per feature. *Solution:* limit the model with `min_samples_leaf` and `l2_regularization`, gather rare categories under "other", or use [target encoding](#kodlama) computed inside cross-validation.

**Predictions that contradict business logic.** On noisy data the model may learn, for example, that demand rises with price over some ranges. *Solution:* force a feature's effect to be increasing or decreasing with the `monotonic_cst` parameter; limit which features may interact with `interaction_cst`.

**Non-reproducible results.** Automatic early stopping and subsampling bring randomness. *Solution:* give `random_state`, and choose the validation set deliberately if early stopping is used.

**Extrapolation and outliers.** Histogram-based boosting is also made of trees; it can't go beyond the training range and is sensitive to outliers with squared loss. *Solution:* the fixes on the [boosting](#boosting) and [bagging](#bagging) pages apply here too (target transformation, separating the trend, `loss="absolute_error"` or `"quantile"`).

**In short:** histogram boosting's problems usually come from too few bins, rare categories, relationships that contradict business logic, and randomness; the default number of bins, regularisation, monotonic constraints and a fixed `random_state` solve them.

## In Python

The code below shows three things: the speed and accuracy of classic and histogram-based gradient boosting with the same number of trees, the effect of the number of bins, and, on delivery-time data with missing distances and a categorical district, a comparison of native support, converting the district to a number, and filling missing values with the median.

```python
import time
import numpy as np
import pandas as pd
from sklearn.datasets import make_friedman1
from sklearn.model_selection import train_test_split
from sklearn.ensemble import GradientBoostingRegressor, HistGradientBoostingRegressor
from sklearn.metrics import mean_squared_error

# 1) Speed: exact-split gradient boosting vs histogram-based, same trees
X, y = make_friedman1(n_samples=60000, n_features=10, noise=1.0, random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=0)
for name, mdl in [("GradientBoosting", GradientBoostingRegressor(n_estimators=200, max_depth=3, learning_rate=0.1, random_state=0)),
                  ("HistGradientBoosting", HistGradientBoostingRegressor(max_iter=200, max_depth=3, learning_rate=0.1,
                                                                         early_stopping=False, random_state=0))]:
    t = time.perf_counter(); mdl.fit(X_tr, y_tr); sec = time.perf_counter() - t
    print(f"{name:21s} fit {sec:6.1f} s   test MSE {mean_squared_error(y_te, mdl.predict(X_te)):.3f}")

# 2) How coarse can the bins be?
for b in [4, 16, 64, 255]:
    m = HistGradientBoostingRegressor(max_iter=200, max_depth=3, max_bins=b, early_stopping=False, random_state=0).fit(X_tr, y_tr)
    print(f"max_bins={b:3d}  test MSE {mean_squared_error(y_te, m.predict(X_te)):.3f}")

# 3) Delivery times: missing distances and a categorical district, handled natively
rng = np.random.default_rng(3)
n = 20000
district = rng.choice([f"D{k:02d}" for k in range(30)], n)
d_effect = dict(zip([f"D{k:02d}" for k in range(30)], rng.normal(0, 6, 30)))
dist = rng.gamma(2, 2.5, n)
minutes = 12 + 3 * dist + np.array([d_effect[d] for d in district]) + rng.normal(0, 4, n)
dist_obs = dist.copy(); dist_obs[(dist > 8) & (rng.random(n) < 0.6)] = np.nan          # far orders often lack a distance
df = pd.DataFrame({"distance": dist_obs, "district": pd.Categorical(district), "hour": rng.integers(10, 23, n)})
D_tr, D_te, m_tr, m_te = train_test_split(df, minutes, test_size=0.25, random_state=0)
print("share of missing distance:", round(df.distance.isna().mean(), 3))

opts = dict(max_iter=100, max_depth=3, early_stopping=False, random_state=0)
native = HistGradientBoostingRegressor(categorical_features="from_dtype", **opts).fit(D_tr, m_tr)
as_number = HistGradientBoostingRegressor(**opts).fit(D_tr.assign(district=D_tr.district.cat.codes), m_tr)
filled = HistGradientBoostingRegressor(categorical_features="from_dtype", **opts).fit(
    D_tr.assign(distance=D_tr.distance.fillna(D_tr.distance.median())), m_tr)
print("native NaN + native categorical  MSE", round(mean_squared_error(m_te, native.predict(D_te)), 2))
print("district as arbitrary number     MSE", round(mean_squared_error(m_te, as_number.predict(D_te.assign(district=D_te.district.cat.codes))), 2))
print("NaN filled with the median       MSE", round(mean_squared_error(m_te, filled.predict(D_te.assign(distance=D_te.distance.fillna(D_tr.distance.median())))), 2))
auto = HistGradientBoostingRegressor(categorical_features="from_dtype", random_state=0).fit(D_tr, m_tr)
print("default early_stopping='auto' with", len(D_tr), "rows: on =", auto.do_early_stopping_, " trees used:", auto.n_iter_)
```

On the machine I prepared this page on, with 45,000 rows and 200 trees, the classic `GradientBoostingRegressor` trained in about 23 seconds and `HistGradientBoostingRegressor` in 0.2 to 0.3 seconds; test MSEs were 1.137 and 1.158. So a speed-up of 75 to 100 times comes with a negligible difference in accuracy (times vary by machine, the ratio stays similar). With 4 bins the test MSE is 3.855, with 16 1.283, with 64 1.133, with 255 1.158. In the delivery data 10.2% of distances are missing. With native missing-value and category support the test MSE is 25.67; feeding the district as an ordinary number gives 27.35; filling missing distances with the median gives 26.31. (Since the noise variance is 16, no model can go below that; the missing distances are an information loss that can't be recovered.) The last line shows that with 15,000 rows of training data the default setting switched early stopping on and the model stopped at 45 trees.

## Test yourself

<details><summary>1. There are 1 million rows and 50 features. With max_bins = 255, at most how many thresholds are tried at a node? What does this number depend on in the classic method?</summary>

At most 254 bin edges per feature, about $50 \times 254 = 12{,}700$ thresholds in total. In the classic method, as many thresholds are tried as each feature has distinct values at the node; this grows with the number of rows and can reach millions.
</details>

<details><summary>2. A node has 1,000 observations; 150 go to the left child, 850 to the right. Whose histogram is computed from the data, and how is the other found?</summary>

The left child's, which is smaller (150 observations). The right child's histogram is found by subtracting the left child's from the parent's in each bin; there's no need to scan the 850 observations.
</details>

<details><summary>3. With squared error, a split has 4 observations with G = 20 on the left and 6 observations with G = −20 on the right (λ = 0). What is the gain?</summary>

$\frac12(20^2/4 + (-20)^2/6 - 0^2/10) = \frac12(100 + 66.7) \approx 83.3$. This is half of the 166.7 reduction in SSE.
</details>

<details><summary>4. A feature has no missing values in the training data, but missing values arrive in the live system. What does HistGradientBoosting do, and why can this be risky?</summary>

It sends missing values to the child that received the most observations at each split. If missingness itself carries information (for example, it's missing only for certain customers), this default can be wrong. The solution is to represent realistic missingness in the training data too, and to [monitor](#izleme) the missing rate in production.
</details>

<details><summary>5. Why is coding 30 districts as the numbers 1 to 30 and feeding them as a numeric feature a bad idea?</summary>

The tree has to ask meaningless ordered questions like "is the district number below 14?"; many splits are needed to bring similar districts together. Native categorical support can sort categories by their relationship with the target and group them in a single split.
</details>

<details><summary>6. You ran the same code twice and the test results came out slightly different. What is a possible cause?</summary>

If the training data has more than 10,000 rows, the default `early_stopping="auto"` holds out a random 10% for validation; without `random_state` this split changes on every run. The solution is to give `random_state` or set early stopping explicitly.
</details>

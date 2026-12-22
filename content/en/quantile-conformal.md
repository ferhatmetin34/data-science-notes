## Why this topic exists

"We'll sell 120 units tomorrow" is a forecast; "with 90% probability we'll sell between 95 and 150 tomorrow" is a forecast you can make decisions with. Inventory, capacity, risk and budget decisions usually look not at the mean but at the **interval** and the **tails**. This page covers two approaches:
- **Quantile regression:** predicts a percentile (10%, 90%) directly instead of the mean.
- **Conformal prediction:** draws an interval with a coverage guarantee around any model, with no distributional assumptions.

> **In real life:** a hospital emergency department forecasts hourly patient numbers. Planning staff on the mean forecast means being understaffed in half of the busy hours. Planning on the 90th percentile means capacity is exceeded in only 1 hour in 10. Which percentile to choose follows from the ratio of the cost of understaffing to that of overstaffing.

## Quantile regression: the pinball loss

OLS minimizes squared error and finds the conditional **mean**. Quantile regression minimizes the **pinball loss** and finds the conditional $\tau$-**percentile**:

$$\rho_\tau(y - \hat y) = \begin{cases} \tau \cdot (y - \hat y) & y \ge \hat y \text{ (under-forecast)} \\ (1 - \tau)(\hat y - y) & y < \hat y \text{ (over-forecast)} \end{cases}$$

- $y$: the true value; $\hat y$: the prediction; $\tau$: the target quantile (e.g. 0.8 = the 80th percentile).
- $\rho_\tau$: the pinball loss, a loss that punishes under- and over-forecasts differently.

With $\tau = 0.8$, an under-forecast is penalized by 0.8 and an over-forecast by 0.2: falling short is 4 times as expensive, so the model moves up.

**By hand:** the values are 10, 12, 15, 20, 40. We'll tell everyone a single constant $c$, with $\tau = 0.8$:

| $c$ | Calculation | Mean pinball |
|---|---|---|
| 15 | under: $0.8 \cdot (5 + 25) = 24$; over: $0.2 \cdot (5 + 3) = 1.6$ | $25.6 / 5 = 5.12$ |
| 20 | under: $0.8 \cdot 20 = 16$; over: $0.2 \cdot (10 + 8 + 5) = 4.6$ | $20.6 / 5 = $ **4.12** |
| 40 | under: 0; over: $0.2 \cdot (30 + 28 + 25 + 20) = 20.6$ | **4.12** |

The smallest loss is the same for every value between 20 and 40 (4.12): 80% of the values (4 of 5) are below these numbers. So the constant that minimizes the pinball loss is the **80th percentile** of the data. With little data, a percentile can be a range rather than a single number.

**Real data: the Engel data** (1857, 235 Belgian households, income and food expenditure):

| | Intercept | Slope on income |
|---|---|---|
| 10th percentile | 110.1 | 0.40 |
| Median (50%) | 81.5 | 0.56 |
| 90th percentile | 67.4 | 0.69 |
| OLS (mean) | 147.5 | 0.49 |

The slopes differ: as income rises, the **spread** of food expenditure rises too. For a household with income 500 the 10%-90% range is [311, 411] (width 100); for income 2,000 it's [914, 1,440] (width 526). A single OLS line with a band of constant width can't see this.

**Careful:**
- Percentile lines fitted separately can **cross** at some $x$ (the 90% prediction drops below the 10%). It happens with little data and at the edges; it's fixed by sorting or by fitting them jointly.
- Quantile regression also works with trees: `loss='quantile'` in gradient boosting.

## Conformal prediction: a guaranteed interval

You have some model (linear, boosting, a neural network). Without touching it, you want an interval that contains at least 90% of new observations. **Split conformal**:

1. Split the data in two: **training** and **calibration**.
2. Fit the model on training.
3. On the calibration set, compute each observation's **nonconformity score**: $s_i = |y_i - \hat y_i|$.
4. Take the $\lceil (n+1)(1-\alpha) \rceil$-th smallest of the $n$ calibration scores: $\hat q$.
5. For a new $x$, the interval is $[\hat y(x) - \hat q,\ \hat y(x) + \hat q]$.

**By hand:** the absolute residuals of 9 calibration observations are 1, 2, 2, 3, 4, 5, 6, 8, 12. We want 80% coverage ($\alpha = 0.2$): $\lceil 10 \cdot 0.8 \rceil = 8$, so the 8th element of the sorted list is **$\hat q = 8$**. If the model predicts 50 for a new observation, the interval is **[42, 58]**.

**The guarantee:** if the calibration data and the new data come from the same process (exchangeable), then whatever the distribution,

$$1 - \alpha \le P(y_{\text{new}} \in \text{interval}) \le 1 - \alpha + \frac{1}{n + 1}$$

- $\alpha$: the allowed miss rate ($\alpha = 0.1$ means a 90% coverage target); $n$: the number of examples in the calibration set.
- $P(y_{\text{new}} \in \text{interval})$: the probability that a new true value falls inside the given interval.

No normality and no assumption that the model is correct. A poor model still covers 90%; its interval is just wide.

**Why $n+1$?** The new observation is one of $n + 1$ values together with the $n$ calibration observations. Its score is equally likely to be in any rank among these $n+1$ values, so the probability that it falls below rank $\lceil (n+1)(1-\alpha) \rceil$ is at least $1 - \alpha$.

## The limit of the guarantee, and CQR

Conformal's guarantee is **marginal**: 90% on average over all $x$. If the spread changes with $x$, an interval of constant width can be wider than needed in the calm region (99% coverage) and too narrow in the volatile one (82%), while still averaging 90%.

**Conformalized Quantile Regression (CQR)** fixes this: first estimate the 5th and 95th percentiles with quantile regression (an adaptive width), then define the score as

$$s_i = \max\big(\hat q_{lo}(x_i) - y_i,\ y_i - \hat q_{hi}(x_i)\big)$$

- $\hat q_{lo}(x_i)$, $\hat q_{hi}(x_i)$: the lower and upper bounds quantile regression gives for $x_i$; $y_i$: the true value.
- $s_i$: how far the true value spills outside the interval. Positive means outside, negative means inside.

and correct it with the same conformal step. Example: with $\hat q_{lo} = 40$ and $\hat q_{hi} = 60$, $y = 65$ gives a score of $\max(-25, 5) = 5$ (the interval is 5 short); $y = 50$ gives $\max(-10, -10) = -10$ (comfortably inside). The result: the width adapts to the local spread, and the coverage guarantee is kept.

<!-- sim -->

## Time series and classification

- **Time series:** observations aren't exchangeable; yesterday's error affects today's and the distribution drifts. Take the calibration set from the most recent period, update it regularly, or use rolling methods such as **adaptive conformal** ([Time series backtesting](#ts-backtest)).
- **Classification:** instead of a single label, conformal gives a **set of labels** ("cat or dog"). If the model is confident the set has one element; if not, it's larger. The score is usually $1 - \hat p(\text{true class})$.

## Python

```python
import numpy as np, statsmodels.api as sm, statsmodels.formula.api as smf

# Quantile regression: the Engel data
d = sm.datasets.engel.load_pandas().data
for q in [0.1, 0.5, 0.9]:
    print(q, smf.quantreg('foodexp ~ income', d).fit(q=q).params.round(3).to_dict())

# Quantiles with boosting
from sklearn.ensemble import HistGradientBoostingRegressor
lo = HistGradientBoostingRegressor(loss='quantile', quantile=0.05)
hi = HistGradientBoostingRegressor(loss='quantile', quantile=0.95)

# Split conformal: works with any model
def split_conformal(model, X_tr, y_tr, X_cal, y_cal, X_new, alpha=0.1):
    model.fit(X_tr, y_tr)
    s = np.abs(y_cal - model.predict(X_cal))                # nonconformity scores
    k = int(np.ceil((len(s) + 1) * (1 - alpha)))
    q = np.sort(s)[min(k, len(s)) - 1]
    p = model.predict(X_new)
    return p - q, p + q

# By hand: 9 scores, alpha = 0.2
s = np.array([1, 2, 2, 3, 4, 5, 6, 8, 12])
np.sort(s)[int(np.ceil(10 * 0.8)) - 1]                      # 8
```

Ready-made libraries: `mapie` (scikit-learn compatible conformal), `crepes`.

## Common mistakes

- **Calibrating on the training data:** training residuals are too small, the interval comes out narrow, and the guarantee is lost.
- **Taking the marginal guarantee to hold for every $x$:** check coverage in subgroups separately; if needed, use CQR or calibrate per group.
- **A random calibration set for a time series:** exchangeability is broken; use the most recent period.
- **Missing crossing percentile models:** the 95% prediction can drop below the 5%.
- **Confusing a confidence interval with a prediction interval:** this is the range for a single new observation, not the uncertainty of the mean ([OLS output](#regresyon-varsayimlari)).

## Test yourself

<details><summary><b>1. With τ = 0.9, one observation has actual 100 and forecast 80. What is the pinball loss? What if the forecast were 120?</b></summary>

Under-forecast: $0.9 \cdot 20 = $ **18**. Over-forecast: $0.1 \cdot 20 = $ **2**. Falling short is 9 times as expensive.
</details>

<details><summary><b>2. There are 19 calibration scores and 90% coverage is wanted. Which smallest score becomes $\hat q$?</b></summary>

The $\lceil 20 \cdot 0.9 \rceil = $ **18th** smallest score.
</details>

<details><summary><b>3. A 95% conformal interval was built with 99 calibration observations. In what range does the true coverage fall?</b></summary>

$0.95 \le P \le 0.95 + 1/100$: **between 95% and 96%**.
</details>

<details><summary><b>4. A conformal interval has 90% coverage overall but 75% for large customers. Why, and what do you do?</b></summary>

The guarantee is **marginal**: 90% on average. Large customers have a bigger error spread, and a constant width isn't enough. Use **CQR** or calibrate separately by customer size.
</details>

<details><summary><b>5. Being out of stock is 3 times as expensive as overstock. Which percentile do you forecast?</b></summary>

$\tau = 3/(3+1) = $ **0.75**: the 75th percentile.
</details>

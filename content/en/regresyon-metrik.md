## Why this topic exists

"How good is the model?" has no single answer. The same forecasts can look excellent by one metric and terrible by another. Each metric measures a different face of the error: its average size, the big misses, the percentage error, its direction. Choosing the right metric means knowing what is expensive in your business.

> **In real life:** a supermarket chain forecasts product demand. The model report shows a MAPE of 35% and management is alarmed. A closer look shows most of the error comes from products that sell 1-2 units a day: forecasting 2 instead of 1 is a 100% error. WAPE, which divides total error by total sales, is 9%. What matters for inventory cost is the high sellers, and the model does well on them.

## Formulas

$$MAE = \frac{1}{n}\sum|y_i-\hat{y}_i| \qquad RMSE = \sqrt{\frac{1}{n}\sum(y_i-\hat{y}_i)^2} \qquad RMSLE = \sqrt{\frac{1}{n}\sum\big(\ln(\hat{y}_i+1)-\ln(y_i+1)\big)^2}$$

- $y_i$: the $i$-th true value; $\hat y_i$: the model's prediction; $n$: the number of predictions.
- $|y_i - \hat y_i|$: the size of the error; the $+1$ in RMSLE keeps the log defined when a value is zero.

| Metric | When |
|---|---|
| MAE | Robust to outliers, easy to interpret |
| RMSE | When big errors are very costly |
| RMSLE | When relative error matters and the target spans a wide range |

**RMSLE looks at the percentage of the gap, not the gap itself.** Take two forecasts; both are 10% below the actual value:

| | Actual | Forecast | Gap | Gap as a percentage | Error as RMSE sees it | Error as RMSLE sees it |
|---|---|---|---|---|---|---|
| Small store | 100 | 90 | 10 | 10% | 10 | 0.104 |
| Big store | 10,000 | 9,000 | 1,000 | 10% | 1,000 | 0.105 |

For RMSE the big store's error is 100 times larger, because the gap is 1,000. RMSLE penalizes both forecasts almost equally (0.104 and 0.105), because both missed the actual value by the same share, 10%. The calculation: $\ln(100 + 1) - \ln(90 + 1) = 0.104$ and $\ln(10{,}001) - \ln(9{,}001) = 0.105$. That is why, in data with both slow-selling and fast-selling products, RMSLE stops a few fast sellers from deciding the whole error.

**It penalizes an under-forecast a little more than an over-forecast of the same size:** with actual 100, saying 90 (10 too low) costs 0.104, saying 110 (10 too high) costs 0.094. That makes it a good fit where falling short is more expensive. For example, a pharmacy that under-forecasts demand for a medicine and runs out is worse off than one that over-forecasts and keeps a few extra boxes.

Percentage metrics:

$$MAPE = \frac{100}{n}\sum\frac{|y_i-\hat y_i|}{|y_i|} \qquad WAPE = 100 \cdot \frac{\sum|y_i-\hat y_i|}{\sum|y_i|}$$

## The same forecasts, nine numbers

Daily sales and forecasts for 5 stores:

| Store | Actual | Forecast | Error ($y - \hat y$) |
|---|---|---|---|
| A | 100 | 110 | −10 |
| B | 80 | 70 | 10 |
| C | 120 | 125 | −5 |
| D | 50 | 60 | −10 |
| E | 150 | 130 | 20 |

| Metric | Calculation | Value | Reading |
|---|---|---|---|
| MAE | $(10+10+5+10+20)/5$ | **11** | We're off by 11 units on average |
| MSE | $(100+100+25+100+400)/5$ | 145 | In "units²", hard to interpret |
| RMSE | $\sqrt{145}$ | **12.04** | An average that weights big errors more |
| MedAE | median of the errors | 10 | The error at a typical store |
| MAPE | $(10\% + 12.5\% + 4.2\% + 20\% + 13.3\%)/5$ | 12.0% | Average percentage error |
| WAPE | $55 / 500$ | 11.0% | Total error as a share of total sales |
| RMSLE | | 0.127 | Roughly a 12-13% relative error |
| R² | $1 - 725 / 5{,}800$ | 0.875 | 87.5% better than saying the mean |
| Mean error | $\sum(\hat y - y)/5$ | 0 | Errors are balanced, no direction |

**RMSLE step by step.** Add 1 to each value, take the natural logarithm, then treat the difference of the two logarithms like RMSE. Adding 1 makes sure $\ln 0$ isn't undefined on zero-sales days.

| Store | $\ln(y+1)$ | $\ln(\hat y+1)$ | Difference | Squared difference |
|---|---|---|---|---|
| A | $\ln 101 = 4.615$ | $\ln 111 = 4.710$ | 0.094 | 0.0089 |
| B | $\ln 81 = 4.394$ | $\ln 71 = 4.263$ | −0.132 | 0.0174 |
| C | $\ln 121 = 4.796$ | $\ln 126 = 4.836$ | 0.040 | 0.0016 |
| D | $\ln 51 = 3.932$ | $\ln 61 = 4.111$ | 0.179 | 0.0321 |
| E | $\ln 151 = 5.017$ | $\ln 131 = 4.875$ | −0.142 | 0.0202 |

- Sum of squares: $0.0802$. Mean: $0.0802 / 5 = 0.0160$.
- Square root: $\sqrt{0.0160} = $ **0.127**.

**How to read it?** The difference of two logarithms is the logarithm of the ratio: $\ln(\hat y + 1) - \ln(y + 1) = \ln\frac{\hat y + 1}{y + 1}$. For store A, $111/101 = 1.099$, so the forecast is 9.9% too high. RMSLE is the quadratic mean of these relative errors: $e^{0.127} = 1.135$, so forecasts are typically about 13% above or below the truth.

**One big miss:** let store E's forecast be 80 instead of 130 (error 70). MAE 11 → **21**, RMSE 12.0 → **32.3**, MedAE 10 → **10**, R² 0.875 → **0.10**. RMSE nearly triples while MedAE doesn't move at all. Which one is "right" depends on how expensive that single big miss is for you.

## MAE looks for the median, RMSE for the mean

Picture a model that tells everyone the same constant. If sales are 1, 2, 3, 4, 100:
- the constant that minimizes MAE is the **median: 3**;
- the constant that minimizes RMSE is the **mean: 22**.

That's why a model trained with MSE tries to predict the conditional **mean**, and one trained with MAE the conditional **median**. On data with outliers the two give very different answers. Choose a training loss that matches the evaluation metric.

**The RMSE / MAE ratio:** always ≥ 1 and at most $\sqrt{n}$. If errors are normally distributed it's about **1.25** ($\sqrt{\pi/2}$). A very high ratio means the error is concentrated in a few big misses: look at those observations one by one ([Error analysis](#hata-analizi)).

<!-- sim -->

## MAPE's traps

- **Actuals near zero:** actual 2, forecast 12 is a 500% error. In the table above, if D's sales were 2 instead of 50 (forecast 12), MAE stays the same but MAPE jumps from 12% to **108%**; WAPE is 12.2%. If an actual is 0, MAPE is undefined.
- **Asymmetry:** actual 100, forecast 150: 50% error. Actual 50, forecast 100: 100% error. An under-forecast's error is capped at 100%, an over-forecast's is unbounded. A model that minimizes MAPE drifts toward systematically **low** forecasts.
- **Alternatives:** WAPE (on totals, the most used on the business side), sMAPE (the average of actual and forecast in the denominator; ranges 0-200), and for time series MASE (divides the error by the error of the "say yesterday's value" forecast).

## R² is not an error metric

R² compares the error with the target's own variability ([Model selection](#model-secimi)). On a highly variable target even a poor model can score a high R²; on a target with little variability a good model can score a low one. Base decisions on the error in business units (units, TL, days), and use R² to compare models on the same data.

## When direction matters: bias and asymmetric losses

MAE and RMSE don't see the **direction** of the error. In inventory forecasting an under-forecast means lost sales, an over-forecast means holding cost; they have different prices.
- **Mean error (bias):** $\frac{1}{n}\sum(\hat y_i - y_i)$. If it's far from zero, the model systematically leans up or down.
- **Pinball (quantile) loss:** multiplies under-forecasts by $\tau$ and over-forecasts by $1 - \tau$. With $\tau = 0.9$ an under-forecast is 9 times more expensive, and the model learns to forecast the 90th percentile. For the 5 stores above, the pinball loss ($\tau = 0.9$) is **5.9**: the under-forecasts at B and E bring most of the penalty ([Quantile regression](#quantile-conformal)).
- **Huber loss:** behaves like MSE for small errors and like MAE for big ones; a training loss that is robust to outliers.

## Which one to choose?

| Situation | Metric |
|---|---|
| Talking in the error's units, with outliers | MAE, MedAE |
| Big errors disproportionately expensive | RMSE |
| Series on different scales (products, stores) | WAPE, RMSLE, MASE |
| Zero or near-zero values | WAPE, MAE (not MAPE) |
| Under- and over-forecasts cost differently | Pinball loss, bias |
| Comparing models on the same data | R², RMSE |

In practice, don't report a single metric: report one main metric (closest to the business cost), plus the bias and a robust metric (MedAE).

## Python

```python
import numpy as np, pandas as pd
from sklearn.metrics import (mean_absolute_error, root_mean_squared_error,
    median_absolute_error, mean_absolute_percentage_error,
    root_mean_squared_log_error, r2_score, mean_pinball_loss)

y = np.array([100, 80, 120, 50, 150]); p = np.array([110, 70, 125, 60, 130])

pd.Series({
    'MAE':   mean_absolute_error(y, p),                 # 11.0
    'RMSE':  root_mean_squared_error(y, p),             # 12.04
    'MedAE': median_absolute_error(y, p),               # 10.0
    'MAPE':  mean_absolute_percentage_error(y, p),      # 0.12 (a ratio, not %)
    'WAPE':  np.abs(y - p).sum() / np.abs(y).sum(),     # 0.11
    'RMSLE': root_mean_squared_log_error(y, p),         # 0.127
    'R2':    r2_score(y, p),                            # 0.875
    'bias':  (p - y).mean(),                            # 0.0
    'pinball_0.9': mean_pinball_loss(y, p, alpha=0.9),  # 5.9
}).round(3)
```

`root_mean_squared_error` arrived in scikit-learn 1.4; in older versions use `mean_squared_error(y, p, squared=False)`. In cross-validation the names are negated: `scoring='neg_root_mean_squared_error'`.

## Common mistakes

- **Reporting MAPE on a target with zeros:** you get infinite or meaninglessly large values.
- **Training with MSE and evaluating with MAE (or the reverse):** the model optimizes a different target; the gap grows with outliers.
- **Comparing RMSEs across different datasets:** RMSE depends on the target's scale.
- **Looking only at the overall metric:** split by segment; the average can be good while one segment is a disaster.
- **Reporting the metric on the log scale for a log-transformed target:** the business wants TL; transform the forecast back and measure that.

## Test yourself

<details><summary><b>1. Errors are (2, −2, 2, −2, 12). What are MAE and RMSE? What does the ratio say?</b></summary>

MAE = $(2+2+2+2+12)/5 =$ **4**. RMSE = $\sqrt{(4+4+4+4+144)/5} = \sqrt{32} \approx$ **5.66**. The ratio is 1.41: above the 1.25 of normal errors; most of the error comes from a single observation.
</details>

<details><summary><b>2. Sales are (10, 10, 10, 10, 60). You'll tell everyone one number. What's the best number for MAE, and for RMSE?</b></summary>

For MAE, the **median: 10**. For RMSE, the **mean: 20**.
</details>

<details><summary><b>3. Forecast 100 when the actual is 200, and forecast 200 when the actual is 100. Which has the larger MAPE?</b></summary>

The first: $100/200 =$ 50%. The second: $100/100 =$ **100%**. The same 100-unit miss gets twice the penalty as an over-forecast.
</details>

<details><summary><b>4. In a product group, many products sell 0-1 units a day. Which percentage metric do you report?</b></summary>

**WAPE.** It divides total error by total sales, isn't undefined on zero-sales days, and low sellers can't dominate it.
</details>

<details><summary><b>5. When the model under-forecasts, sales are lost, and that's 4 times as expensive as over-forecasting. What loss do you train with?</b></summary>

**Pinball loss**, with $\tau = 4/(4+1) = 0.8$. The model learns to forecast the 80th percentile: a bit above the mean, with a low risk of falling short.
</details>

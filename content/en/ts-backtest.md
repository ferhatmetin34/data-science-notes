## Why does this topic exist?

We find out how good a forecasting model is by testing it under the conditions in which we will really use it: forecasting the future with the data we have today. The random k-fold cross-validation used in ordinary machine learning breaks this condition. When the observations are shuffled, in some folds the model is trained on data from **after** the period it has to forecast; because neighbouring observations in a time series are very similar, the test error comes out much smaller than it will really be.

**Backtesting** solves this problem by "stopping" the model at many dates in the past, training it on the data up to that date and having it forecast the next period. This page explains correct evaluation schemes, the common forms of **leakage**, what each forecast error metric rewards, and how to test whether the difference between two models is significant. On earlier pages ([Prophet](#prophet), [Kalman](#kalman), [hidden Markov models](#hmm)) we noted several times that evaluation must follow these principles.

**In short:** a time series model is evaluated by stopping in the past and forecasting the future; random shuffling and features that contain the future make performance look better than it is.

## Evaluation schemes

**Single split (holdout).** The last part of the series is held out as the test set and the model is trained on what comes before. It is simple, but the result depends on the features of a single period; if the test period is unusual, it misleads.

**Walk-forward evaluation (rolling origin).** The forecast origin is moved forward step by step. For each origin $\tau$ the model is trained on $y_1, \dots, y_\tau$ and forecasts $y_{\tau+1}, \dots, y_{\tau+h}$. The errors of all origins are combined:

$$\text{MAE}(h) = \frac{1}{|\mathcal T|}\sum_{\tau \in \mathcal T}\bigl|\,y_{\tau+h} - \hat y_{\tau+h|\tau}\,\bigr|$$

**Terms:**
- $\tau$: the forecast origin; the last moment the model sees as "today".
- $\mathcal T$: the set of origins used in the evaluation.
- $\hat y_{\tau+h|\tau}$: the $h$-step-ahead forecast made with information up to time $\tau$.
- $h$: the forecast horizon; because the error usually grows with the horizon, each horizon is reported separately.

There are two kinds. In an **expanding window**, training always starts at the beginning of the series and grows; it suits little data or a stable process. In a **sliding window**, training has a fixed length and its start also moves forward; if the process changes over time, it limits the influence of old data. scikit-learn's `TimeSeriesSplit` implements the expanding window, and the sliding window when `max_train_size` is given.

**Gap (embargo).** This means leaving an interval of a few periods between the end of training and the start of the test. It is needed in two cases: if data arrive with a delay (this month's data are only final in the middle of next month), and if features or the target span several periods (for example when forecasting 7-day total sales, consecutive targets overlap). The gap imitates the information delay of real use.

**In short:** walk-forward evaluation stops the model at many points in the past and has it forecast the next $h$ periods; an expanding or sliding window can be used, with a gap between training and test when needed.

## Where does leakage come from?

**Leakage** is the model using, in training or evaluation, information it could not have at the moment of real use. In time series its most common forms are:

- **Random shuffling.** k-fold cross-validation puts both the past and the future of the test observations into training. The model forecasts the test day knowing the day before and the day after.
- **Features that contain the future.** A centred moving average (from $t-3$ to $t+3$), scaling or target encoding computed over the whole series, data revised later.
- **Explanatory variables that must themselves be forecast.** Realised air temperature or realised exchange rates are not known for the future; if they are used with their true values in the test, the model looks too good.
- **Smoothed estimates.** The [Kalman](#kalman) smoother and the smoothed probabilities of [hidden Markov models](#hmm) use later observations; in a backtest only filtered values should be used.
- **Hyperparameter selection.** If the model is tuned on the test period and reported on the same period, the test is no longer independent.

The insidious part of leakage is that the evaluation scheme cannot catch some kinds. A time-respecting split fixes random shuffling; but if the feature itself contains the future, time-respecting evaluation repeats the same error. In the Python experiment, adding a centred moving average as a feature lowers the linear model's error in every scheme (from 1.009 to 0.687 in time-respecting CV, from 1.069 to 0.721 in the test); yet in real use this feature cannot be computed, because it needs the next three days.

**In short:** leakage is information that will not exist in real use entering the model; it can come from shuffling, from features containing the future, from realised explanatory variables and from smoothing. A correct split prevents only the first.

## Error metrics

Let a forecast error be $e_t = y_t - \hat y_t$. The metrics summarize these errors in different ways, and each considers a different forecast "best".

$$\text{MAE} = \frac1n\sum|e_t|, \qquad \text{RMSE} = \sqrt{\frac1n\sum e_t^2}$$

**Terms:**
- MAE (mean absolute error): the average size of the errors; interpreted in the units of the series.
- RMSE (root mean squared error): gives more weight to large errors; RMSE ≥ MAE always holds, and the gap between them shows how irregular the errors are.

An important theoretical result: the constant forecast that minimizes MAE is the **median** of the distribution, and the one that minimizes RMSE is the **mean**. In right-skewed series such as demand, these two differ clearly; the metric we choose determines the forecast we produce. In inventory planning, whether the forecast should target the mean or the median must be decided before the metric is chosen.

$$\text{MAPE} = \frac{100}{n}\sum\left|\frac{e_t}{y_t}\right|, \qquad \text{sMAPE} = \frac{100}{n}\sum\frac{2\,|e_t|}{|y_t| + |\hat y_t|}$$

**Terms:**
- MAPE (mean absolute percentage error): unit-free, so series on different scales can be compared.
- sMAPE (symmetric MAPE): uses the average of the actual and forecast values in the denominator; takes values between 0 and 200.

MAPE has two serious problems. First, it goes to infinity when $y_t$ is near zero; it cannot be used on a series with days of zero sales. Second, it favours low forecasts: if the forecast is 0 the error is at most 100%, but there is no limit upwards. So the forecast that minimizes MAPE lies even below the median. In the skewed demand data of the Python experiment, the median is 20.2 and the mean 24.2, while the constant forecast that minimizes MAPE is 14.1. In this experiment sMAPE rewards a forecast very close to the median, but it too is asymmetric and unstable near zero.

$$\text{MASE} = \frac{\text{MAE}}{\dfrac{1}{T - m}\displaystyle\sum_{t=m+1}^{T}|y_t - y_{t-m}|}$$

**Terms:**
- Numerator: the forecast error (MAE) of the model being evaluated.
- Denominator: the one-step mean absolute error of the seasonal naive method ($\hat y_t = y_{t-m}$) on the **training** data; $m$ is the season length ($m = 1$ without seasonality, i.e. the naive method).
- MASE < 1: the model is as good as or better than the naive benchmark on the training data; MASE > 1: worse.

MASE, proposed by Hyndman and Koehler (2006), is unit-free, defined at zero values and has an intuitive interpretation: "what fraction of the naive method's error". So it is recommended as the most reliable metric when comparing different series.

**Worked example.** A bakery's sales over four weeks are 120, 135, 128, 150; the forecasts are 110, 140, 130, 135. The errors are 10, $-5$, $-2$, 15.

- MAE $= (10 + 5 + 2 + 15)/4 = 8.0$.
- RMSE $= \sqrt{(100 + 25 + 4 + 225)/4} = \sqrt{88.5} = 9.41$.
- MAPE $= (10/120 + 5/135 + 2/128 + 15/150)/4 \times 100 = 5.90\%$.
- If the training data are 100, 112, 105, 118, 121, the naive method's one-step errors are 12, 7, 13, 3 with mean 8.75; MASE $= 8.0/8.75 = 0.914$. The model is slightly better than the naive method on the training data.

**In short:** MAE targets the median and RMSE the mean; MAPE is undefined at zero and favours low forecasts; MASE divides the error by the naive method's error on the training data and is the most reliable metric for comparisons across series.

## Is the difference between two models significant?

When two models' test errors differ, we need to ask whether the difference is due to chance. The **Diebold-Mariano test** tests this. Let the loss difference of the two models be $d_t = L(e_{1t}) - L(e_{2t})$ (for example the squared error difference). The null hypothesis is that the expected difference is zero:

$$\text{DM} = \frac{\bar d}{\sqrt{\hat V(\bar d)}}$$

**Terms:**
- $\bar d$: the mean of the loss differences.
- $\hat V(\bar d)$: the variance estimate of the mean. For $h > 1$-step forecasts the errors are autocorrelated up to lag $h - 1$, so this variance is computed including the autocovariances (Newey-West type); for one-step forecasts the ordinary sample variance is enough.
- Under the null hypothesis DM approximately follows a standard normal distribution; for small samples the t-distribution correction of Harvey, Leybourne and Newbold is recommended.

This test matters because in backtests the difference is often small and the test period is short. A result like "model A's RMSE is 4% lower than model B's" may be the work of a few unusual periods.

**In short:** the error difference of two models is tested with the Diebold-Mariano test, which divides the mean of the loss differences by its own standard error; in multi-step forecasting the autocorrelation of the errors must be taken into account.

## Limitations and how to fix them

- **Few origins.** If the series is short, only a few folds can be formed and the results are volatile. *How to fix it:* move the origin by one period at a time (treat every period as an origin), report results per horizon, evaluate several similar series together.
- **Cost of retraining.** Retraining the model at every origin is expensive. *How to fix it:* re-estimate the parameters at intervals and only update the state in between (run the filter with new data in state space models); this should match the retraining frequency of real use.
- **The past may not represent the future.** After a structural break, past folds mislead. *How to fix it:* use a sliding window, break down results by period, give more weight to recent folds.
- **A point forecast is not enough.** If the decision depends on uncertainty (inventory, risk), point error alone is misleading. *How to fix it:* report the coverage and width of forecast intervals, the quantile (pinball) loss or the continuous ranked probability score (CRPS).

## Where do the sources differ?

| Topic | Hyndman and Athanasopoulos (FPP) | scikit-learn documentation | Bergmeir, Hyndman and Koo (2018) | Finance literature (López de Prado) |
|---|---|---|---|---|
| Cross-validation | Recommends walk-forward evaluation (tsCV) | `TimeSeriesSplit`; expanding window, gap and maximum training length | Shows that for purely autoregressive models with uncorrelated residuals, standard k-fold CV is also valid | Recommends "purging" and an "embargo" for overlapping labels |
| Error metric | Recommends MASE, stresses the problems of MAPE | General regression metrics | Metric-agnostic | Return and risk-adjusted metrics |
| Model comparison | Diebold-Mariano | None | None | Multiple testing and the probability of an overfitted backtest |

The result of Bergmeir and colleagues seems to contradict the warning on this page, but its condition is narrow: if the model uses only lagged values and the residuals are white noise, shuffled folds also give a consistent error estimate. The linear model in our Python experiment is in this situation (random CV 0.983, time-respecting CV 1.009); the random forest is not, because the test period reaches values not seen in training.

## Simulation: evaluation schemes

<!-- sim -->

A few things worth trying:

- With the default settings (expanding window, 5 folds, $h = 12$) the MASE of the naive method is 1.40, of the seasonal naive 0.96 and of the seasonal naive with drift 0.62.
- Set the scheme to "random k-fold": the naive method's MAE drops from 10.96 to 6.72 and the naive method looks better than the seasonal naive (6.72 against 9.77). Under the correct scheme the ranking is the reverse.
- Raise the horizon to 24 months: the seasonal naive's MASE rises to 1.35 while the drift version stays at 0.65. When the horizon changes, the ranking of the methods can change.

## In Python

We ran four experiments: verifying the metrics of the bakery example; comparing random k-fold cross-validation, time-respecting cross-validation and a real future test on a random-walk series (together with a feature that contains the future); finding the constant forecast that minimizes each metric for a skewed demand distribution; and finally comparing walk-forward one-step forecasts over the last 48 months of the CO₂ series with MASE and the Diebold-Mariano test.

```python
import warnings
import numpy as np, pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.statespace.sarimax import SARIMAX
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, TimeSeriesSplit, cross_val_score
from scipy import stats
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Hand-worked example: a bakery's sales over 4 weeks and their forecasts
y = np.array([120, 135, 128, 150]); f = np.array([110, 140, 130, 135]); e = y - f
train = np.array([100, 112, 105, 118, 121]); scale = np.abs(np.diff(train)).mean()   # MAE of the naive forecast on training data
print("1) MAE", np.abs(e).mean(), " RMSE", round(np.sqrt((e ** 2).mean()), 3), " MAPE %", round(100 * np.mean(np.abs(e) / y), 3),
      " sMAPE %", round(100 * np.mean(2 * np.abs(e) / (np.abs(y) + np.abs(f))), 3), " scale", scale, " MASE", round(np.abs(e).mean() / scale, 3))

# 2) Leakage: random walk, 5 lag features; random k-fold, time-respecting CV and the real future
rng = np.random.default_rng(12); n = 1200
df = pd.DataFrame({"y": 100 + np.cumsum(rng.normal(0, 1, n))})
for k in range(1, 6): df[f"g{k}"] = df.y.shift(k)
df["centred_mean"] = df.y.rolling(7, center=True).mean()   # leaking feature: contains the future up to t+3
df = df.dropna().reset_index(drop=True); G = [f"g{k}" for k in range(1, 6)]; Y = df.y.values; cut = 900
rmse = lambda a, b: round(float(np.sqrt(np.mean((a - b) ** 2))), 3)
cv = lambda mdl, X, s: round(-cross_val_score(mdl, X[:cut], Y[:cut], cv=s, scoring="neg_root_mean_squared_error").mean(), 3)
rf = lambda: RandomForestRegressor(200, min_samples_leaf=3, random_state=0, n_jobs=-1)
rows = []
for name, mdl, cols in [("random forest, lags", rf(), G), ("linear regression, lags", LinearRegression(), G),
                      ("linear regression, lags + centred mean", LinearRegression(), G + ["centred_mean"])]:
    X = df[cols].values; m = mdl.fit(X[:cut], Y[:cut])
    rows.append([name, cv(mdl, X, KFold(5, shuffle=True, random_state=0)), cv(mdl, X, TimeSeriesSplit(5)), rmse(m.predict(X[cut:]), Y[cut:])])
print("\n2) RMSE: random 5-fold CV, time-respecting 5-fold CV and a real test on the last 295 days (naive forecast:", rmse(df.g1.values[cut:], Y[cut:]), ")")
print(pd.DataFrame(rows, columns=["model", "random CV", "time-respecting CV", "real future"]).to_string(index=False))
print("   training range:", round(Y[:cut].min(), 1), "-", round(Y[:cut].max(), 1), "  test range:", round(Y[cut:].min(), 1), "-", round(Y[cut:].max(), 1))

# 3) Which metric rewards which forecast? Right-skewed demand (lognormal), best constant forecast
d = rng.lognormal(3, 0.6, 20000); grid = np.linspace(5, 60, 1101)
metrics = {"MAE": lambda c: np.abs(d - c).mean(), "RMSE": lambda c: np.sqrt(((d - c) ** 2).mean()),
            "MAPE": lambda c: np.mean(np.abs(d - c) / d), "sMAPE": lambda c: np.mean(2 * np.abs(d - c) / (d + c))}
print("\n3) Median", round(np.median(d), 2), " mean", round(d.mean(), 2), "  constant forecast minimizing each metric:",
      {k: round(float(grid[np.argmin([fn(c) for c in grid])]), 2) for k, fn in metrics.items()})

# 4) CO2: walk-forward one-step forecasts over the last 48 months (parameters from training only), MASE and Diebold-Mariano
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()["1975":"2001"]
tr, te = co2[:-48], co2[-48:]
sc = np.abs(tr.values[12:] - tr.values[:-12]).mean()                      # MAE of the seasonal naive on training data
err = {}
for name, kw in [("SARIMA(0,1,1)(0,1,1)12", dict(order=(0, 1, 1), seasonal_order=(0, 1, 1, 12))),
               ("SARIMA(1,1,0)(0,1,1)12", dict(order=(1, 1, 0), seasonal_order=(0, 1, 1, 12)))]:
    r = SARIMAX(tr, **kw).fit(disp=False).apply(co2)                     # filter the whole series with the same parameters
    err[name] = te.values - r.predict(start=len(tr), end=len(co2) - 1).values
err["seasonal naive"] = te.values - co2.values[len(tr) - 12:len(co2) - 12]
print("\n4) CO2 one-step forecasts, last 48 months (MASE scale: MAE of the seasonal naive on training =", round(sc, 3), ")")
print(pd.DataFrame({name: [round(np.abs(h).mean(), 3), round(np.sqrt((h ** 2).mean()), 3), round(np.abs(h).mean() / sc, 3)] for name, h in err.items()},
                   index=["MAE", "RMSE", "MASE"]).T.to_string())
def dm(e1, e2):                               # Diebold-Mariano, h = 1, squared error loss
    dd = e1 ** 2 - e2 ** 2; t = dd.mean() / np.sqrt(dd.var(ddof=1) / len(dd)); return round(float(t), 3), round(float(2 * stats.t.sf(abs(t), len(dd) - 1)), 4)
a, b, c = err.values()
print("   DM (airline model vs model with AR): t, p =", dm(a, b), "   DM (airline vs seasonal naive): t, p =", dm(a, c))
```

Output:

```
1) MAE 8.0  RMSE 9.407  MAPE % 5.9  sMAPE % 6.102  scale 8.75  MASE 0.914

2) RMSE: random 5-fold CV, time-respecting 5-fold CV and a real test on the last 295 days (naive forecast: 1.059 )
                                 model  random CV  time-respecting CV  real future
                   random forest, lags      1.047               1.838        4.672
               linear regression, lags      0.983               1.009        1.069
linear regression, lags + centred mean      0.675               0.687        0.721
   training range: 95.8 - 125.3   test range: 109.0 - 137.0

3) Median 20.23  mean 24.22   constant forecast minimizing each metric: {'MAE': 20.25, 'RMSE': 24.2, 'MAPE': 14.1, 'sMAPE': 20.25}

4) CO2 one-step forecasts, last 48 months (MASE scale: MAE of the seasonal naive on training = 1.483 )
                          MAE   RMSE   MASE
SARIMA(0,1,1)(0,1,1)12  0.210  0.269  0.142
SARIMA(1,1,0)(0,1,1)12  0.201  0.263  0.136
seasonal naive          1.788  1.977  1.206
   DM (airline model vs model with AR): t, p = (0.835, 0.4079)    DM (airline vs seasonal naive): t, p = (-7.437, 0.0)
```

What the results show:

- **The hand calculations are confirmed.** MAE 8.0, RMSE 9.407, MAPE 5.9%, MASE 0.914.
- **Random CV makes the random forest look four times better than it is.** In random 5-fold CV the RMSE is 1.047, as good as the naive forecast (1.059); time-respecting CV warns with 1.838; in the real future the error is 4.672. The reason is that the test period's values (109-137) move into a range not seen in training (95.8-125.3), and tree models cannot forecast outside the training range. With random shuffling each test day's neighbours are in training, so this problem stays invisible.
- **For the linear model the schemes agree, but none catches feature leakage.** For the linear model that uses only lags, the three results are close (0.983, 1.009, 1.069); the condition of Bergmeir and colleagues holds here. When the centred moving average is added, the error drops in all three columns (0.675, 0.687, 0.721), because the feature contains the future and is computed the same way in the test data.
- **The metric decides which forecast we produce.** For skewed demand MAE rewards the median (20.25) and RMSE the mean (24.2); MAPE rewards a forecast far below both (14.1).
- **On CO₂ the airline model and the model with AR cannot be told apart.** The MASE values of the two SARIMA models are 0.142 and 0.136; the Diebold-Mariano test says the difference is not significant ($p = 0.41$). The seasonal naive is clearly worse (MASE 1.206, $p < 0.0001$). The seasonal naive's MASE being above 1 on this series comes from the trend being faster in the test period than in training: the yearly increase averages 1.48 ppm in training and 1.79 ppm in the test.

## Common problems and how to fix them

**The cross-validation result is much better than live performance.** Most likely there is leakage. *How to fix it:* make the split time-respecting; ask for each feature whether it would really be known at forecast time; learn transformations such as scaling and encoding only on the training fold and apply them to the test fold (scikit-learn's `Pipeline` does this automatically).

**The model is very good in one test period and very bad in another.** A single split is misleading. *How to fix it:* run walk-forward evaluation with many origins and report the distribution of errors.

**MAPE comes out infinite or very large.** The series has zero or near-zero values. *How to fix it:* use MASE or weighted MAPE (total absolute error divided by total actual value, WAPE).

**The model systematically under-forecasts.** It may have been tuned with MAPE, which rewards low forecasts. *How to fix it:* choose the metric that fits the business need: RMSE for the mean, MAE for the median, quantile loss for a specific quantile.

**Model comparison is unreliable for multi-step forecasts.** The $h$-step errors of consecutive origins overlap and are autocorrelated. *How to fix it:* compute the variance in the Diebold-Mariano test with autocovariances, or choose origins $h$ periods apart.

**Hyperparameters were chosen on the test period.** *How to fix it:* nested evaluation: do the tuning with a separate walk-forward split inside the training fold, and use the test fold only for final reporting.

## Test yourself

<details><summary>1. Why does random k-fold cross-validation usually give optimistic results on a time series?</summary>

Shuffling puts both the past and the future of each test observation into training. Because neighbouring observations in a time series are very similar, the model forecasts the test day by almost copying the day before and the day after. In real use the future is unknown, so this information does not exist. In our experiment the random CV error of the random forest was 1.05 and the error in the real future was 4.67.
</details>

<details><summary>2. A model's MASE is 0.8. What does this mean?</summary>

The model's mean absolute error is 80% of the one-step mean absolute error of the (seasonal) naive method on the training data. That is, the model makes 20% smaller errors than the benchmark "repeat the last observation (or the same period last year)".
</details>

<details><summary>3. What happens if demand is very skewed and the model is tuned with MAPE?</summary>

MAPE gives at most 100% error for low forecasts but is unbounded for high forecasts; so the forecast minimizing MAPE lies even below the median. In our experiment the median was 20.2 while the forecast minimizing MAPE was 14.1. Such a model systematically under-forecasts and leads to stock shortages.
</details>

<details><summary>4. Why does a time-respecting split not catch the leakage created by a centred moving average feature?</summary>

Because the leakage comes not from the split but from the definition of the feature: the feature on day $t$ contains the values of days $t+1$, $t+2$ and $t+3$. Since this feature can be computed the same way in the test fold, the model "sees" the future in the test fold too. Only asking whether the feature can be computed at forecast time reveals this leakage.
</details>

<details><summary>5. Two models have test RMSE values of 0.269 and 0.263. Can we say which one is better?</summary>

Not from this difference alone. The Diebold-Mariano test compares the mean of the loss differences with its own standard error; in the CO₂ experiment it gave $p = 0.41$ for these two models, so the difference can be explained by chance. In that case the simpler or more interpretable model can be preferred.
</details>

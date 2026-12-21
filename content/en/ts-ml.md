## Why this topic?

Models such as ARIMA and ETS learn a specific structure (linear dependence, trend, seasonality) from a series' own past. When you forecast thousands of products in a retail chain, hundreds of transformers in an energy company or the cash needs of a bank's branches, two more needs appear: using many external variables such as holidays, promotions and weather in a nonlinear way, and learning shared patterns from thousands of series. **Machine learning** (gradient boosting, random forests) and **deep learning** (RNN, LSTM) methods answer these needs. But a time series is not an ordinary table: observations are ordered, the future is learned from the past, and test data can fall outside the training range. This page explains how a forecasting problem is turned into a **supervised learning** problem, what assumptions that translation brings, and where it departs from statistical models.

**In short:** Forecasting with ML is a regression problem that predicts the future from features built from the past (lags, rolling statistics, calendar); its strength is using external variables and many series together, its weakness is that it cannot learn the trend or the region outside the training range on its own.

## Turning forecasting into supervised learning

A regression model learns a function from input features ($x$) to a target ($y$). In a time series we use the series' own past as input: for every time $t$ we build a feature vector from values before $t$ and put $y_t$ as the target. This is called a **sliding window** or **lag embedding**. The model learns the relation

$$y_t = f\big(y_{t-1}, y_{t-2}, \dots, y_{t-p},\; z_t\big) + \varepsilon_t$$

**Terms:**
- $y_t$: the target value at time $t$ (for example one day's sales).
- $y_{t-1}, \dots, y_{t-p}$: **lag features**, the values of the series $1, \dots, p$ steps earlier. $p$ sets how far back the model looks.
- $z_t$: external variables known at forecast time (**exogenous features**): calendar (month, day of week, holidays), promotion plans, weather forecasts.
- $f$: the learned function. With linear regression the model becomes an AR($p$) model; with gradient boosting $f$ is a nonlinear function that includes interactions.
- $\varepsilon_t$: the error the model cannot explain.

An important link follows: **using lag features with a linear $f$ is the same as estimating an AR model by least squares.** The ML approach is an AR model with a more flexible $f$. That is why the questions from ARIMA still apply: is the series stationary, which lags matter, how many steps is the season?

Besides lags, common features are the following. **Rolling features** are the mean, standard deviation or maximum of the last few observations; they summarise the recent level and volatility. **Calendar features** are information known exactly at forecast time, such as month, day of week, day of month and holiday flags. **Fourier features** are terms $\sin(2\pi k t/m)$ and $\cos(2\pi k t/m)$ that represent long or fractional seasons (for example a yearly cycle in daily data, $m \approx 365.25$) with a few columns; this is the same idea as the Fourier analysis on the [signal transforms](#sinyal) page.

All these features share one rule: **a feature must be computed from information available at forecast time.** If a rolling mean also contains $y_t$, the model sees the target inside its input; validation error shrinks artificially, but at real forecast time the feature cannot be computed. That is why rolling features are always computed after shifting by one step (`shift(1)` in pandas). This is a kind of **leakage** and belongs to the same family as the leaks on the [backtesting](#ts-backtest) page.

**Worked example.** A café's sales over six months (hundreds of units) are $y = (12, 15, 14, 18, 20, 19)$. First we build $\text{lag}_1$, $\text{lag}_2$ and the mean of the previous two months ($\text{mean}_2$) for each month. $\text{lag}_2$ cannot be computed in the first two months, so the training table starts at month 3.

| $t$ | $y_t$ (target) | $\text{lag}_1 = y_{t-1}$ | $\text{lag}_2 = y_{t-2}$ | $\text{mean}_2 = (y_{t-1} + y_{t-2})/2$ | in training? |
|---|---|---|---|---|---|
| 1 | 12 | – | – | – | no |
| 2 | 15 | 12 | – | – | no |
| 3 | 14 | 15 | 12 | 13.5 | yes |
| 4 | 18 | 14 | 15 | 14.5 | yes |
| 5 | 20 | 18 | 14 | 16 | yes |
| 6 | 19 | 20 | 18 | 19 | yes |

Now we fit a one-split **regression tree** (a decision stump) using only $\text{lag}_1$. The tree computes the sum of squared errors (SSE) of the targets on both sides for every possible threshold and picks the smallest. Without a split the mean is 17.75 and the SSE is 20.75.

| threshold ($\text{lag}_1 \le$) | targets on the left | targets on the right | left mean | right mean | total SSE |
|---|---|---|---|---|---|
| 14.5 | 18 | 14, 20, 19 | 18 | 17.67 | 20.67 |
| 16.5 | 18, 14 | 20, 19 | 16 | 19.5 | **8.5** |
| 19 | 18, 14, 20 | 19 | 17.33 | 19 | 18.67 |

The best threshold is 16.5: if $\text{lag}_1 \le 16.5$ the forecast is 16, otherwise 19.5. To forecast month 7 we use $\text{lag}_1 = y_6 = 19$ and get 19.5. For month 8 there is no actual value yet, so we feed our own forecast back as the lag ($\text{lag}_1 = 19.5$). This is called **recursive forecasting**. The tree again returns 19.5, and the forecast stays at 19.5 forever.

| $t$ | $\text{lag}_1$ used | tree forecast (level target) | forecast with mean difference |
|---|---|---|---|
| 7 | 19 (actual) | 19.5 | $19 + 1.4 = 20.4$ |
| 8 | 19.5 (forecast) | 19.5 | 21.8 |
| 9 | 19.5 (forecast) | 19.5 | 23.2 |
| 10 | 19.5 (forecast) | 19.5 | 24.6 |

<svg viewBox="0 0 440 180" width="100%" style="max-width:540px" role="img" aria-label="Six months of sales, the tree's flat forecast and the rising forecast from the mean difference">
<line x1="40" y1="150" x2="420" y2="150" stroke="currentColor" stroke-opacity=".4"/>
<line x1="40" y1="62.5" x2="420" y2="62.5" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="4 4"/>
<text x="44" y="56" font-size="11" fill="currentColor">largest training target (20)</text>
<polyline points="50,132.5 90,106.25 130,115 170,80 210,62.5 250,71.25" fill="none" stroke="#1c7ed6" stroke-width="2"/>
<circle cx="50" cy="132.5" r="4" fill="#1c7ed6"/><circle cx="90" cy="106.25" r="4" fill="#1c7ed6"/><circle cx="130" cy="115" r="4" fill="#1c7ed6"/><circle cx="170" cy="80" r="4" fill="#1c7ed6"/><circle cx="210" cy="62.5" r="4" fill="#1c7ed6"/><circle cx="250" cy="71.25" r="4" fill="#1c7ed6"/>
<polyline points="250,71.25 290,66.9 330,66.9 370,66.9 410,66.9" fill="none" stroke="#e03131" stroke-width="2"/>
<polyline points="250,71.25 290,59 330,46.75 370,34.5 410,22.25" fill="none" stroke="#2f9e44" stroke-width="2" stroke-dasharray="6 3"/>
<text x="345" y="84" font-size="11" fill="#e03131">tree: 19.5</text>
<text x="300" y="22" font-size="11" fill="#2f9e44">mean difference: +1.4/month</text>
<text x="50" y="168" font-size="11" fill="currentColor" text-anchor="middle">1</text><text x="250" y="168" font-size="11" fill="currentColor" text-anchor="middle">6</text><text x="410" y="168" font-size="11" fill="currentColor" text-anchor="middle">10</text>
<text x="230" y="178" font-size="11" fill="currentColor" text-anchor="middle">month</text>
</svg>

The two observations in this example are the two main themes of the page. First, the tree's forecast is a mean of training targets and can never exceed the largest target (20); even if the series keeps rising, the forecast stays flat. Second, in recursive forecasting each step's forecast becomes the next step's input, so errors can accumulate. The right-hand column shows one way out: make the target the **monthly change** ($\Delta y_t = y_t - y_{t-1}$) instead of the level. The mean change is $(19 - 12)/5 = 1.4$; adding it to the last value keeps the forecast rising.

**In short:** Lag, rolling and calendar features turn a time series into a regression table; with a linear model this is exactly an AR model. Every feature must be computed from information available at forecast time.

## Why can tree models not continue a trend?

A regression tree splits the feature space into regions and in each region (leaf) predicts the mean of the training targets:

$$\hat f(x) = \frac{1}{|R_m|}\sum_{i\,:\,x_i \in R_m} y_i \qquad \text{if } x \in R_m$$

**Terms:**
- $R_m$: the feature region that falls into leaf $m$ of the tree.
- $|R_m|$: the number of training observations in that leaf.
- $y_i$: the training targets in that leaf.
- $\hat f(x)$: the forecast for a new $x$; it is the mean of whichever leaf $x$ falls into.

A mean lies between the smallest and largest of the values it averages. So $\min_i y_i \le \hat f(x) \le \max_i y_i$ holds for every $x$: a single tree can never forecast a level it has not seen in training. A random forest is an average of trees and carries the same bound. Gradient boosting is a sum of shrunken leaf values; that sum can slightly exceed the training range, but in practice it stays right at its edge. This is the inability to **extrapolate**. In a trending series the test period almost always lies above the largest training value, so the problem is an everyday one, not a theoretical one.

In the experiment in the Python section, on a series rising 0.8 units per month with a 12-month season, LightGBM's largest forecast is 283.0; the largest training value is 281.6 and the largest test value is 306.5. The model learns the season correctly but its level hits a ceiling.

The fixes remove the problem before or after the model:

- **Differencing.** Make the target $\Delta y_t$. Changes lie in the same range in training and test; the forecast changes are added to the last value to rebuild the level. This is the tree-model counterpart of the $d$ parameter in ARIMA. In the experiment MAE drops from 8.78 to 5.32.
- **Detrending.** Estimate a linear or local trend first, train the tree on the residuals and add the trend back at forecast time. This is the same idea as the hybrid models on the [Prophet](#prophet) page.
- **Ratios or logs.** For series like sales whose volatility grows with the level, $\log y_t$ or dividing by the series' own level balances both trend and variance.
- **Linear leaves.** LightGBM's `linear_tree` option puts a small linear model in each leaf and can extrapolate within a leaf.

**In short:** A tree leaf predicts the mean of training targets, so tree models cannot leave the training range. In trending series the target should be differenced, detrended or turned into a ratio before it reaches the model.

## Multi-step forecasting: recursive, direct and MIMO

Forecasting next month is easy because all lags are actual values. When forecasting 12 months ahead, however, from month 2 onwards some lags have not been observed yet. There are three basic strategies.

The **recursive** (iterated) strategy trains a single one-step model $f$ and feeds its own forecasts back as lags:

$$\hat y_{T+h} = f\big(\hat y_{T+h-1}, \dots, \hat y_{T+1}, y_T, \dots\big)$$

The **direct** strategy trains a separate model for each horizon; model $h$ forecasts $y_{T+h}$ directly from the information at time $T$:

$$\hat y_{T+h} = f_h\big(y_T, y_{T-1}, \dots, y_{T-p+1}\big), \qquad h = 1, \dots, H$$

**Terms:**
- $T$: the last observed time when the forecast is made (forecast origin).
- $h$: the horizon, how many steps ahead is forecast; $H$ is the furthest horizon.
- $\hat y$: a forecast value; $y$ without a hat is an actual observation.
- $f$: the single one-step model in the recursive strategy.
- $f_h$: the model trained separately for horizon $h$ in the direct strategy.

The two strategies are exposed to different errors. In the recursive model errors **accumulate**: if the model is slightly misspecified (for example a lag is missing), a small deviation in the first step becomes the input of the second and grows. The model also runs on inputs it never saw in training, its own forecasts. The direct model has no such accumulation, but it needs $H$ separate models, has fewer training rows for distant horizons (as $h$ grows the last $h - 1$ rows are lost), and does not guarantee consistency across horizons; the month-3 forecast can jump unrelated to month 2. The theoretical result is that recursive is more efficient when the model is correctly specified (it uses all the data in one model), and direct is more robust when it is misspecified (Chevillon, 2007; Ben Taieb et al., 2012). This is a **bias-variance** trade-off: recursive gives lower variance and possible bias, direct gives lower bias and higher variance.

Intermediate solutions exist too. **DirRec** trains a separate model per horizon but also adds the forecasts of earlier horizons as inputs. **MIMO** (multi-input multi-output) means a single model returns all horizons together as a vector; neural networks naturally work this way, and the dependence between horizons is preserved.

In the experiment, on a model that is truly AR(2) and sees all 12 lags, the two strategies are nearly the same: mean MAE 1.221 for recursive and 1.193 for direct. When the model is correctly specified the gap is small; it grows in favour of direct as the model becomes misspecified.

**In short:** The recursive strategy feeds back its own forecasts with one model and can accumulate errors; the direct strategy builds a model per horizon and avoids accumulation but needs more models and less data per model. If the model is right, recursive is safer; if it is doubtful, direct is.

## Global and local models

In the classical approach a separate model is built for each series; this is a **local model**. ARIMA and ETS are usually used this way. In the ML approach the rows of many series can be stacked into one table and a single model trained; this is a **global model**. Monthly sales of 40 stores with 60 training months each are 40 separate tables of 48 rows in the local approach and one table of 1920 rows in the global approach.

The strength of a global model is that, when series share a pattern (the same seasonality, the same holiday effect), it learns it from far more data. With short and noisy series this is a large advantage. Montero-Manso and Hyndman (2021) show that a global model can be flexible enough to produce the forecasts local models produce; moreover, the number of parameters of a global model does not grow with the number of series, while in the local approach each new series adds new parameters. In the M5 competition (Walmart sales, 2020) most of the top solutions were global LightGBM models trained on thousands of series.

A global model has one requirement: if the **scales** of the series differ a lot, the model learns the pattern of the large series. So each series is scaled by its own mean or recent values, and the forecast is scaled back with the same factor. Features such as series identity, category or store let the model also differ across series.

In the experiment, on 40 series with different levels and seasonal amplitudes, the global model gives MAE 2.798, one model per series 3.098 and seasonal naive 3.323. Each local model must learn from only 48 rows, while the global model learns the shared seasonal pattern from 1920 rows.

**In short:** A global model combines the data of many series in one model; when series share a pattern and are individually short, it is usually better than local models. Series must be scaled first.

## Deep learning: RNN and LSTM

With lag features we cut the past with a fixed window. A **recurrent neural network** (RNN) instead reads the series step by step and summarises the past in a **hidden state** vector:

$$h_t = \tanh\big(W h_{t-1} + U x_t + b\big), \qquad \hat y_{t+1} = V h_t + c$$

**Terms:**
- $x_t$: the input at time $t$ (the series value and any external variables).
- $h_t$: the hidden state, a compressed summary of the past the network has seen so far.
- $W, U, V$: learned weight matrices; $W$ maps the previous state to the new state, $U$ the input to the new state, $V$ the state to the forecast.
- $b, c$: bias terms.
- $\tanh$: a nonlinear function that squeezes its output between $-1$ and $1$.

This equation is a nonlinear counterpart of the **state space** model on the [Kalman filter](#kalman) page: there the hidden state evolves as $\alpha_t = T\alpha_{t-1} + \eta_t$ and observations are generated from it. In an RNN the state transition is a learned nonlinear function and there is no probability model; the weights are trained to minimise forecast error directly with **backpropagation through time**.

The known problem of the plain RNN is the **vanishing gradient**. The effect of the state at time $t$ on the error $k$ steps later is computed by multiplying by a Jacobian matrix at every step:

$$\frac{\partial h_{t+k}}{\partial h_t} = \prod_{j=1}^{k} \operatorname{diag}\big(1 - h_{t+j}^2\big)\, W$$

**Terms:**
- $\partial h_{t+k} / \partial h_t$: how much the state at time $t$ affects the state $k$ steps later; the learning signal from the distant past travels through it during training.
- $\operatorname{diag}(1 - h^2)$: the derivative of $\tanh$; each entry is between 0 and 1.
- $W$: the state transition matrix.

A product of $k$ matrices goes exponentially to zero if the size of $W$ is below 1 and exponentially to infinity if it is above 1. If it goes to zero the network cannot learn from the distant past (vanishing gradient); if it goes to infinity training blows up (exploding gradient, fixed by gradient clipping). Learning a 12-month season needs a signal carried 12 steps back, and the plain RNN struggles with that.

The **LSTM** (long short-term memory) solves this with a separate **cell state** $c_t$ and three gates that control it:

$$\begin{aligned} f_t &= \sigma(W_f [h_{t-1}, x_t] + b_f), \quad i_t = \sigma(W_i [h_{t-1}, x_t] + b_i), \quad o_t = \sigma(W_o [h_{t-1}, x_t] + b_o) \\ \tilde c_t &= \tanh(W_c [h_{t-1}, x_t] + b_c), \qquad c_t = f_t \odot c_{t-1} + i_t \odot \tilde c_t, \qquad h_t = o_t \odot \tanh(c_t) \end{aligned}$$

**Terms:**
- $f_t$: the **forget gate**; how much of the old memory ($c_{t-1}$) is kept.
- $i_t$: the **input gate**; how much of the new information ($\tilde c_t$) is written to memory.
- $o_t$: the **output gate**; how much of the memory is passed out ($h_t$).
- $\tilde c_t$: the new information that is a candidate to be written at this step.
- $c_t$: the cell state, the long-term memory.
- $\sigma$: the sigmoid function; it gives a 0-to-1 "how open" ratio.
- $\odot$: element-wise product; $[h_{t-1}, x_t]$ is the concatenation of the two vectors.

The key line is $c_t = f_t \odot c_{t-1} + i_t \odot \tilde c_t$. Memory is updated by addition rather than multiplication by a matrix, and $\partial c_t / \partial c_{t-1}$ is approximately equal to $f_t$. If the network keeps the forget gate near 1, the learning signal travels across many steps without fading. The **GRU** is a version of the same idea with two gates and fewer parameters.

Competitions give a clear picture of when deep learning helps for time series. In the M4 competition (2018, 100,000 series) pure ML and DL methods fell behind simple statistical methods; the winner was the hybrid ES-RNN model that combined exponential smoothing with an LSTM. Later N-BEATS (2019) beat the M4 results with a pure deep learning model. In M5 (2020) the winners were global LightGBM models. The shared lesson: deep learning models are strong when they learn globally from many series and data is plentiful; on a single short series the AR, ETS or gradient boosting models on this page are usually better and much cheaper. For long-context and multivariate problems, attention-based models such as the **Temporal Fusion Transformer** are also used.

**In short:** An RNN is a nonlinear state space model that summarises the past in a hidden state; the plain RNN cannot learn from the distant past (vanishing gradient), and the LSTM solves this with an additive cell state and gates. Deep learning can beat statistical models when trained globally on many series, and usually cannot on a single short series.

## Limitations and how to address them

- **Inability to extrapolate.** Tree models cannot leave the training range. *How to address:* Difference the target, remove the trend, use a log or ratio transform, or use `linear_tree`.
- **Differencing amplifies noise.** Differences are noisier than levels, and in recursive forecasting each step's error is added to the next. *How to address:* Try detrending instead of differencing, use a direct strategy, derive the target from a smoothed series, and choose with walk-forward validation.
- **No uncertainty estimate.** Gradient boosting gives a single point forecast. *How to address:* Train a separate model for each quantile with quantile loss, build **conformal prediction** intervals from walk-forward residuals, or use probabilistic deep learning models (DeepAR).
- **Too many features and overfitting.** Hundreds of lags and rolling features overfit a short series. *How to address:* Choose meaningful lags with the ACF and PACF, apply regularization, and enlarge the data with a global model.
- **Leakage.** Unshifted rolling features or external variables that will not be known in the future inflate validation results. *How to address:* Compute every feature from information known at forecast time, use past forecasts of external variables (not their realised values), and evaluate [walk-forward](#ts-backtest).
- **The data and tuning cost of deep learning.** An LSTM on a single short series is unstable. *How to address:* First build strong statistical and gradient boosting benchmarks, and try deep learning only when there are many series or long context.

## Where do the sources differ?

| Topic | Hyndman and Athanasopoulos (FPP3) | Géron; Chollet (deep learning books) | Makridakis et al. (M4, M5 competitions) | Ben Taieb, Bontempi; Chevillon (multi-step strategy) |
|---|---|---|---|---|
| View of ML | Cautious; statistical benchmark first, briefly covers neural networks as NNAR | Sees neural networks as the natural tool, recommends a naive benchmark | Reports pure ML behind statistics in M4 and LightGBM winning M5 | Independent of model type, focuses on strategy |
| Multi-step forecasting | Uses recursive for NNAR | Sequence-to-sequence and an output layer that returns the whole horizon (MIMO) | Both appear in winning solutions | Compares recursive, direct, DirRec and MIMO theoretically and empirically |
| Trend and scale | Stresses Box-Cox and differencing as preprocessing | Stresses normalisation, says little about the extrapolation problem | Highlights scaling and global models | Not covered |
| Uncertainty | Treats prediction intervals as essential | Mostly point forecasts | Assesses it separately in the M5 Uncertainty track | Point forecasts |

## Simulation: a tree model and trend

<!-- sim -->

A few things worth trying:

- With the defaults (slope 1, level target, depth 4, noise 2) the tree's largest forecast is 196.4, below the largest training value (204.0); MAE is 12.39. A linear AR model with the same lags gives 2.73, because a linear function can continue the trend.
- Switch the target to the difference: the tree's MAE drops to 3.28 and the forecast reaches 227.9; the tree now learns the monthly increase.
- Set the slope to 0: the future stays inside the training range and the tree works well on levels too (MAE 2.48, seasonal naive 2.42). Here differencing is unnecessary and raises MAE to 3.28.
- Raise the slope to 2: the level tree reaches 28.55, close to seasonal naive (34.87); the difference tree stays at 3.28.
- Raise the noise to 6 and set new data to 2: on this series the difference tree (27.87) is worse than the level tree (23.52). The noise in the differences accumulates in recursive forecasting; differencing does not always pay.

## In Python

We ran five experiments: checking the lag table, tree split and recursive forecast of the café example; comparing LightGBM with level and difference targets on a trending series; comparing recursive and direct strategies over nine forecast origins; comparing global and local models on 40 series; and the effect of forgetting shift in a rolling feature on validation error.

```python
import warnings
import numpy as np, pandas as pd, lightgbm as lgb
from sklearn.tree import DecisionTreeRegressor
from sklearn.linear_model import LinearRegression
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)
P = dict(n_estimators=300, learning_rate=0.05, num_leaves=15, min_child_samples=5, verbose=-1)

# 1) Hand-worked example: a café's monthly sales (hundreds of units), lag features and a one-split tree
y = np.array([12, 15, 14, 18, 20, 19.])
tab = pd.DataFrame({"t": range(1, 7), "y": y, "lag1": pd.Series(y).shift(1), "lag2": pd.Series(y).shift(2),
                    "mean2": pd.Series(y).shift(1).rolling(2).mean()})
print(tab.to_string(index=False))
d = tab.dropna(subset=["lag2"]); X, Y = d[["lag1"]].values, d["y"].values
stump = DecisionTreeRegressor(max_depth=1).fit(X, Y)
thr = stump.tree_.threshold[0]; leaves = [round(float(v), 2) for v in stump.tree_.value[1:, 0, 0]]
s = list(y)
for h in range(4): s.append(float(stump.predict([[s[-1]]])[0]))
dm = float(np.mean(np.diff(y))); mdiff = [round(y[-1] + dm * h, 2) for h in range(1, 5)]
print(pd.DataFrame({"tree threshold": [thr], "left leaf": [leaves[0]], "right leaf": [leaves[1]]}).to_string(index=False))
print(pd.DataFrame({"t": range(7, 11), "tree (level)": np.round(s[6:], 2), "with mean difference": mdiff}).to_string(index=False))

# 2) Trending series: the tree model cannot leave the training range
rng = np.random.default_rng(11); n, H = 240, 24; t = np.arange(n)
y = 100 + 0.8 * t + 15 * np.sin(2 * np.pi * t / 12) + rng.normal(0, 4, n)
tr, te = y[:-H], y[-H:]; L = [1, 2, 12]
feat = lambda s, i: [s[i - l] for l in L] + [i % 12]
def recursive_fc(m, s0, diff=False):
    s = list(s0)
    for h in range(H):
        i = len(s)
        if diff: d = np.diff(s); s.append(s[-1] + m.predict([[d[i - 1 - l] for l in L] + [i % 12]])[0])
        else: s.append(m.predict([feat(s, i)])[0])
    return np.array(s[-H:])
X = [feat(tr, i) for i in range(13, len(tr))]; Y = tr[13:]
d = np.diff(tr); Xd = [[d[i - 1 - l] for l in L] + [i % 12] for i in range(14, len(tr))]; Yd = [d[i - 1] for i in range(14, len(tr))]
f_lvl = recursive_fc(lgb.LGBMRegressor(**P).fit(X, Y), tr)
f_dif = recursive_fc(lgb.LGBMRegressor(**P).fit(Xd, Yd), tr, diff=True)
f_lin = recursive_fc(LinearRegression().fit(X, Y), tr)
mae = lambda f: round(float(np.mean(np.abs(te - f))), 2)
print(pd.DataFrame({"model": ["LightGBM, level target", "LightGBM, difference target", "linear regression", "seasonal naive"],
                    "MAE": [mae(f_lvl), mae(f_dif), mae(f_lin), mae(np.tile(tr[-12:], 2))],
                    "largest forecast": [round(float(f.max()), 1) for f in (f_lvl, f_dif, f_lin, np.tile(tr[-12:], 2))]}).to_string(index=False))
print("largest training value", round(float(tr.max()), 1), "| largest test value", round(float(te.max()), 1))

# 3) Recursive and direct strategies: AR(2) + seasonality, 9 origins, horizon 12
P2 = dict(n_estimators=200, learning_rate=0.05, num_leaves=15, min_child_samples=10, verbose=-1)
rng = np.random.default_rng(21); n = 600; e = rng.normal(0, 1, n); y = np.zeros(n)
for k in range(2, n): y[k] = 0.6 * y[k - 1] + 0.25 * y[k - 2] + e[k]
y = y + 3 * np.sin(2 * np.pi * np.arange(n) / 12)
mk = lambda s, i: [s[i - l] for l in range(1, 13)] + [i % 12]
err = {"recursive": np.zeros(12), "direct": np.zeros(12)}; cnt = 0
for o in range(480, 588, 12):
    tr = y[:o]; X = np.array([mk(tr, i) for i in range(12, o)])
    m1 = lgb.LGBMRegressor(**P2).fit(X, tr[12:o]); s = list(tr)
    for h in range(12): s.append(m1.predict([mk(s, len(s))])[0])
    dr = [lgb.LGBMRegressor(**P2).fit(X[:o - 12 - h + 1], tr[12 + h - 1:o]).predict([mk(tr, o)])[0] for h in range(1, 13)]
    err["recursive"] += np.abs(y[o:o + 12] - np.array(s[o:])); err["direct"] += np.abs(y[o:o + 12] - np.array(dr)); cnt += 1
print(pd.DataFrame({k: list(np.round(v / cnt, 2)[[0, 2, 5, 11]]) + [round(float((v / cnt).mean()), 3)] for k, v in err.items()},
                   index=["h=1", "h=3", "h=6", "h=12", "mean"]).T.to_string())

# 4) Global and local models: monthly sales of 40 stores, 72 months, last 12 months as test
K, T = 40, 72; tt = np.arange(T); season = 10 * np.sin(2 * np.pi * tt / 12)
S = np.array([rng.uniform(50, 150) + rng.uniform(0.5, 1.5) * season + rng.normal(0, 3, T) for _ in range(K)])
rows = lambda s, lv: ([[s[i - l] / lv for l in (1, 2, 12)] + [i % 12] for i in range(12, len(s))], [s[i] / lv for i in range(12, len(s))])
def forecast(m, tr, lv):
    s = list(tr)
    for h in range(12): i = len(s); s.append(m.predict([[s[i - l] / lv for l in (1, 2, 12)] + [i % 12]])[0] * lv)
    return np.array(s[-12:])
Xg, Yg = [], []
for s in S: a, b = rows(s[:-12], s[:-12].mean()); Xg += a; Yg += b
mg = lgb.LGBMRegressor(**P2).fit(np.array(Xg), np.array(Yg)); eL = eG = eN = 0
for s in S:
    tr, te = s[:-12], s[-12:]; lv = tr.mean(); a, b = rows(tr, lv)
    eL += np.mean(np.abs(te - forecast(lgb.LGBMRegressor(**P2).fit(np.array(a), np.array(b)), tr, lv)))
    eG += np.mean(np.abs(te - forecast(mg, tr, lv))); eN += np.mean(np.abs(te - tr[-12:]))
print(pd.DataFrame({"model": ["local (one model per series)", "global (one model)", "seasonal naive"],
                    "MAE": [round(eL / K, 3), round(eG / K, 3), round(eN / K, 3)],
                    "training rows": [len(a), len(Xg), "-"]}).to_string(index=False))

# 5) Forgetting shift in a rolling feature: leakage in validation
rng = np.random.default_rng(5); y = np.cumsum(rng.normal(0, 1, 400)) + 50; s = pd.Series(y)
df = pd.DataFrame({"y": s, "lag1": s.shift(1), "mean3_leaky": s.rolling(3).mean(), "mean3_ok": s.shift(1).rolling(3).mean()}).dropna()
trn, val = df.iloc[:300], df.iloc[300:]; res = []
for name, cols in [("mean3 (includes y_t, leakage)", ["lag1", "mean3_leaky"]), ("mean3 (with shift(1))", ["lag1", "mean3_ok"])]:
    m = LinearRegression().fit(trn[cols], trn["y"]); res.append([name, round(float(np.mean(np.abs(val["y"] - m.predict(val[cols])))), 3)])
print(pd.DataFrame(res, columns=["feature", "validation MAE"]).to_string(index=False))
```

```text
 t    y  lag1  lag2  mean2
 1 12.0   NaN   NaN    NaN
 2 15.0  12.0   NaN    NaN
 3 14.0  15.0  12.0   13.5
 4 18.0  14.0  15.0   14.5
 5 20.0  18.0  14.0   16.0
 6 19.0  20.0  18.0   19.0
 tree threshold  left leaf  right leaf
           16.5       16.0        19.5
 t  tree (level)  with mean difference
 7          19.5                  20.4
 8          19.5                  21.8
 9          19.5                  23.2
10          19.5                  24.6
                      model   MAE  largest forecast
     LightGBM, level target  8.78             283.0
LightGBM, difference target  5.32             303.8
          linear regression  3.97             300.3
             seasonal naive 13.37             281.6
largest training value 281.6 | largest test value 306.5
            h=1   h=3   h=6  h=12   mean
recursive  0.77  1.29  0.99  1.44  1.221
direct     0.77  1.18  0.99  1.45  1.193
                       model   MAE training rows
local (one model per series) 3.098            48
          global (one model) 2.798          1920
              seasonal naive 3.323             -
                      feature  validation MAE
mean3 (includes y_t, leakage)           0.635
        mean3 (with shift(1))           0.787
```

What the results show:

- **The hand calculations check out.** The lag table and the best threshold (16.5) match the table; the leaves are 16 and 19.5, and the recursive forecast stays at 19.5 for four months.
- **The tree hits the trend's ceiling.** With the level target LightGBM's largest forecast is 283.0; the largest training value is 281.6 and the largest test value 306.5. Boosting slightly exceeds the range but cannot carry the trend, and MAE is 8.78. With the difference target MAE drops to 5.32. Linear regression is best at 3.97, because this series' trend really is linear; seasonal naive gives 13.37.
- **With a correctly specified model the strategy gap is small.** Recursive mean MAE is 1.221 and direct 1.193; the gap is largest three steps ahead (1.29 vs 1.18) and zero at steps 1 and 6.
- **The global model wins on short series.** Global LightGBM gives 2.798, one model per series 3.098, seasonal naive 3.323. Local models learn from 48 rows each, the global model from 1920.
- **Leakage shrinks validation error.** With a rolling mean that includes $y_t$ validation MAE is 0.635, with `shift(1)` it is 0.787. The first number cannot be achieved in practice, because $y_t$ is not known at forecast time.

## Common problems and how to fix them

**The model fits the past very well but forecasts a flat line.** The target is the level and the series trends; the tree has hit the ceiling of the training range. *Fix:* Define the target as a difference or ratio, or remove the trend and train on the residuals.

**The validation score is excellent, but the model is very poor in production.** A feature carries information from the future: an unshifted rolling feature, data revised after the fact, or a realised external variable unknown at forecast time. *Fix:* Check when each feature becomes known, and recompute features at each origin in walk-forward validation.

**The model chosen with random k-fold cross validation performs badly in time order.** Random folds put future observations into training. *Fix:* Use time-respecting splits (expanding or sliding window); the [backtesting](#ts-backtest) page shows how large the difference is.

**Forecasts explode or die out at distant horizons.** Errors are accumulating in recursive forecasting. *Fix:* Try a direct or MIMO strategy and look at the error table by horizon.

**The global model forecasts small series badly.** The series were not scaled and the model learned the pattern of the large ones. *Fix:* Divide each series by its own mean or recent values, and add series identity and category features.

**The LSTM converges to a constant.** There is little data, the input is not scaled, or the learning rate is wrong. *Fix:* Standardise the input, work with differences, compare with a simpler model, and drop deep learning if data is scarce.

## Test yourself

<details><summary>1. A model built with lag features and linear regression corresponds to which model of the ARIMA family?</summary>

Regressing $y_t$ linearly on $y_{t-1}, \dots, y_{t-p}$ is estimating an AR($p$) model by least squares. The ML approach replaces this $f$ with a nonlinear model.
</details>

<details><summary>2. We forecast the next two years of a trending series with a random forest and the forecast came out flat. Why, and what should we do?</summary>

Each tree's forecast is the mean of the training targets in its leaf; a mean cannot exceed the largest training value, and a random forest is an average of such trees. The future of a trending series lies outside the training range. Difference or ratio the target, remove the trend and train on residuals, or use a model with linear leaves.
</details>

<details><summary>3. We built a 7-day rolling mean with `df.y.rolling(7).mean()` and used it as a feature. What is wrong?</summary>

This mean also contains $y_t$; the model sees the target inside its input. Validation error shrinks artificially, but since $y_t$ is unknown at forecast time the feature cannot be computed. The correct form is `df.y.shift(1).rolling(7).mean()`.
</details>

<details><summary>4. What question should guide the choice between recursive and direct strategies?</summary>

Whether the model is correctly specified. If it is, the recursive strategy is more efficient because it uses all the data in one model; if it is misspecified, errors accumulate in recursive forecasting and the direct strategy is more robust. In practice the two are compared horizon by horizon in walk-forward validation.
</details>

<details><summary>5. What lets an LSTM learn from the distant past, unlike a plain RNN?</summary>

The cell state is updated additively: $c_t = f_t \odot c_{t-1} + i_t \odot \tilde c_t$. So $\partial c_t / \partial c_{t-1}$ is approximately the forget gate, and while the forget gate is near 1 the learning signal travels back without fading. In a plain RNN the signal is multiplied at each step by a matrix and the derivative of $\tanh$, and shrinks exponentially.
</details>

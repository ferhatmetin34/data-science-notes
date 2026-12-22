## Why this topic?

A grocer deciding how much bread to order tomorrow, an energy company planning next hour's load, or a warehouse manager working out next month's stock need all require fast, reasonably accurate forecasts for thousands of series every day. **Exponential smoothing** is a family of forecasting methods that use a weighted average of past observations as the forecast, with weights that decrease exponentially as we go further into the past. Developed in the 1950s by Brown, Holt and Winters for inventory control, these methods are still among the most widely used forecasting tools, because they work with little data, compute very quickly, and in large forecasting competitions (M3, M4) they held their own against complex methods.

On this page we start from the simplest forecasting methods and move on to simple exponential smoothing (SES), Holt's method, which adds a trend, Holt-Winters, which adds a season, and finally the **ETS (Error, Trend, Seasonal)** framework, which turns all these methods into a statistical model. Thanks to ETS these methods produce not only point forecasts but also probability-based forecast intervals and information criteria for model selection.

**In short:** exponential smoothing forecasts with weighted averages that give more weight to the recent past; SES tracks the level, Holt the trend, Holt-Winters the season, and ETS turns them into a probability model.

## Simple forecasting methods

To see why exponential smoothing is needed, consider two extreme methods first.

The **naive forecast** uses the last observed value as the forecast for all future periods: $\hat y_{T+h} = y_T$. This method trusts only the latest information and ignores the rest of the past. It is the best forecast for a [random walk](#duraganlik) and is surprisingly hard to beat for series such as stock prices.

The **mean forecast** uses the average of the whole past: $\hat y_{T+h} = \bar y$. This method gives equal weight to all observations; if the series moves around a constant level it is the best forecast, but it reacts very slowly when the level shifts.

The **moving average forecast** uses the average of the last $k$ observations and sits between the two: $\hat y_{T+1} = (y_T + y_{T-1} + \dots + y_{T-k+1})/k$. A note of caution: the centred moving average on the [decomposition](#ts-bilesenler) page used the future too in order to find the trend; for forecasting only the past can be used, so the window ends at the last observation. The moving average has two weaknesses: it gives equal weight to every observation in the window, and it drops the influence of an observation leaving the window all at once. An observation nine days old gets full weight while one ten days old gets none; this sharp cut runs against intuition.

**In short:** the naive forecast trusts only the last observation, the mean forecast trusts the whole past equally; the moving average sits in between but cuts its weights sharply.

## Simple exponential smoothing (SES)

**Simple exponential smoothing (SES)** is the method developed for series with no trend and no season, where only the level can change slowly; with every new observation it updates the level estimate as a weighted average of the previous level estimate and that observation:

$$\ell_t = \alpha\,y_t + (1-\alpha)\,\ell_{t-1}, \qquad \hat y_{t+h} = \ell_t$$

**Terms:**
- $\ell_t$: the level estimate at time $t$; our best judgement about the "current true level" of the series.
- $y_t$: the value observed at time $t$.
- $\alpha$: the smoothing parameter, $0 < \alpha \le 1$. It shows how much we trust the new observation. $\alpha = 1$ is the naive forecast; as $\alpha$ approaches zero the method approaches the long-run average.
- $\hat y_{t+h}$: the forecast $h$ steps ahead. In SES the forecast is the same for all horizons: a flat line.

### Why are the weights "exponential"?

Substitute the update equation into itself again and again. Since $\ell_{t-1} = \alpha y_{t-1} + (1-\alpha)\ell_{t-2}$:

$$\ell_t = \alpha y_t + \alpha(1-\alpha) y_{t-1} + \alpha(1-\alpha)^2 y_{t-2} + \dots + \alpha(1-\alpha)^{t-1} y_1 + (1-\alpha)^t \ell_0$$

**Terms:**
- $\alpha(1-\alpha)^j$: the weight of the observation $j$ periods ago. At every step back the weight is multiplied by $(1-\alpha)$, so it falls exponentially.
- $(1-\alpha)^t \ell_0$: the remaining influence of the starting level; it shrinks to zero as the series grows longer.
- All the weights (including the starting term) sum to 1; so $\ell_t$ really is a weighted average.

For $\alpha = 0.3$ the weights fall as 0.3, 0.21, 0.147, 0.103, 0.072. Instead of the sharp cut of the moving average there is gentle forgetting: old information is never thrown away completely, but its influence keeps shrinking. The mean lag of these weights, that is, the **mean age** of the data behind the forecast, is $\sum_j j\,\alpha(1-\alpha)^j = (1-\alpha)/\alpha$. At $\alpha = 0.3$ the forecast relies on information 2.3 periods old on average; at $\alpha = 0.05$, on information 19 periods old.

Writing the same equation in another form is very instructive too. If $e_t = y_t - \ell_{t-1}$ is the error of the forecast made at the previous step:

$$\ell_t = \ell_{t-1} + \alpha\,e_t$$

This is the **error-correction form**: the new level is the old level plus $\alpha$ times the last error. If our forecast was too low, we pull the level up a little; if too high, down a little. This structure is the same as the update step of the [Kalman filter](#kalman); in fact SES is the long-run form of the Kalman filter for a particular state space model.

### Worked example: a bakery's croissant sales

Suppose a bakery's croissant sales over six days are 40, 44, 38, 46, 42, 48. Take $\alpha = 0.3$ and a starting level $\ell_0 = 40$.

The day 1 forecast is 40 and 40 is observed; the error is 0 and the level stays at 40.
The day 2 forecast is 40 and 44 is observed; the error is 4. The new level is $40 + 0.3 \cdot 4 = 41.2$.
The day 3 forecast is 41.2 and 38 is observed; the error is −3.2. The new level is $41.2 - 0.96 = 40.24$.
The day 4 forecast is 40.24 and 46 is observed; the error is 5.76. The new level is $40.24 + 1.728 = 41.97$.
The day 5 forecast is 41.97 and 42 is observed; the error is about 0. The level is 41.98.
The day 6 forecast is 41.98 and 48 is observed; the error is 6.02. The new level is $41.98 + 1.81 = 43.78$.

The forecast for day seven onwards is 43.78. The level estimate rose from 40 to 43.8, following the ups and downs at a rate of about 30%. We checked these numbers with statsmodels' `SimpleExpSmoothing` class.

### How is α chosen?

$\alpha$ is chosen to minimise the **sum of squared one-step-ahead forecast errors** on the training data: $\text{SSE}(\alpha) = \sum_t (y_t - \ell_{t-1})^2$. This is a one-dimensional optimisation solved numerically. The result reflects the nature of the data: if the level is constant a small $\alpha$ (long memory) is chosen, if the level shifts often a large $\alpha$ (short memory). In the simulation the optimum is $\alpha = 0.05$ for data with a constant level and $\alpha = 0.6$ for data with a sudden level shift.

### For which model is SES the best?

The theoretical basis of SES can be stated in two equivalent ways. The first is the **local level model**, where the observation is the sum of a randomly walking level and noise: $y_t = \mu_t + \eta_t$, $\mu_t = \mu_{t-1} + \zeta_t$. In this model the best forecast is exactly SES, and the optimal $\alpha$ is set by the ratio of the level shocks to the noise; if the level is very volatile, $\alpha$ grows.

The second is the equivalence of SES and the **ARIMA(0,1,1)** model. From the error-correction form we can write $y_t = \ell_{t-1} + e_t$ and $\ell_t = \ell_{t-1} + \alpha e_t$. Taking the difference of the first equation and using the second:

$$y_t - y_{t-1} = e_t + (\ell_{t-1} - \ell_{t-2}) - e_{t-1} = e_t - (1-\alpha)\,e_{t-1}$$

This is exactly an MA(1) process differenced once; the MA coefficient is $\theta = -(1-\alpha) = \alpha - 1$. In the experiment in the Python section we fitted SES and ARIMA(0,1,1) to the same series: SES found $\alpha = 0.419$, ARIMA found $1 + \theta = 0.421$, and the next-step forecasts of the two methods came out the same. This equivalence links two worlds: the intuitive formulas of exponential smoothing are in fact the optimal forecasts of a particular statistical model.

**In short:** SES updates the level by $\alpha$ times the last error; this is an average with exponentially decreasing weights, the mean age of the data is $(1-\alpha)/\alpha$, and the method is optimal for the local level model and ARIMA(0,1,1).

## Holt's method: adding a trend

SES lags systematically behind in a trending series: because the level rises every period, the forecast always shows the previous level and the long-range forecast is a flat line. **Holt's linear trend method** tracks not only the level but also the **slope** (trend) with exponential smoothing, and extends the forecast along this slope:

$$\ell_t = \alpha\,y_t + (1-\alpha)(\ell_{t-1} + b_{t-1}), \qquad b_t = \beta\,(\ell_t - \ell_{t-1}) + (1-\beta)\,b_{t-1}, \qquad \hat y_{t+h} = \ell_t + h\,b_t$$

**Terms:**
- $\ell_t$: the level. It is a weighted average of the new observation and the forecast made by adding one period's slope to the previous level ($\ell_{t-1} + b_{t-1}$).
- $b_t$: the slope (increase per period). It is a weighted average of the latest change in the level ($\ell_t - \ell_{t-1}$) and the old slope.
- $\beta$: the smoothing parameter of the slope, $0 \le \beta \le 1$. It sets how quickly the slope adapts to new information.
- $h\,b_t$: the forecast $h$ steps ahead is extended linearly from the last level with the last slope.

**Worked example.** Suppose e-bike rentals in a city (thousands) over the first five months are 20, 24, 27, 31, 36. Take $\alpha = 0.5$ and $\beta = 0.4$; from the first month assume a starting level $\ell_1 = 20$ and slope $b_1 = 4$.

- Month 2: forecast $20 + 4 = 24$, observed 24. Level $0.5 \cdot 24 + 0.5 \cdot 24 = 24$, slope $0.4 \cdot 4 + 0.6 \cdot 4 = 4$.
- Month 3: forecast 28, observed 27. Level $0.5 \cdot 27 + 0.5 \cdot 28 = 27.5$; slope $0.4 \cdot 3.5 + 0.6 \cdot 4 = 3.8$.
- Month 4: forecast 31.3, observed 31. Level 31.15; slope $0.4 \cdot 3.65 + 0.6 \cdot 3.8 = 3.74$.
- Month 5: forecast 34.89, observed 36. Level 35.45; slope 3.96.

The forecasts for the next three months are $35.45 + 3.96h$: 39.41, 43.37, 47.33. The model learned that growth is about 4 thousand rentals a month and carried it forward.

### Damped trend

One problem of Holt's method is that it extends the last slope forever. Over long horizons this is often unrealistic: no growth lasts forever at the same pace. The **damped trend** proposed by Gardner and McKenzie (1985) shrinks the slope at every step by a factor $0 < \phi < 1$:

$$\hat y_{t+h} = \ell_t + (\phi + \phi^2 + \dots + \phi^h)\,b_t$$

**Terms:**
- $\phi$: the damping parameter. $\phi = 1$ is ordinary Holt; the smaller $\phi$, the faster the slope dies out. In practice it is usually chosen between 0.8 and 0.98, because below 0.8 the damping is very fast and above 0.98 it cannot be told apart from ordinary Holt.
- $\phi + \dots + \phi^h$: the total slope accumulated over the horizon; as $h \to \infty$ it converges to $\phi/(1-\phi)$, so the forecast approaches a ceiling.

In the bike example with $\phi = 0.8$, the forecasts for 1, 2, 3 and 10 months ahead are 38.62, 41.15, 43.18 and 49.59, and the long-run ceiling is $35.45 + 4 \cdot 3.96 = 51.29$. The damped trend turned out to be one of the most stable methods in large forecasting competitions; if the trend really continues it behaves close to the linear trend in the short run, and if the trend slows it avoids over-forecasting in the long run. In the simulation, on data with a slowing trend the test error of damped Holt is 2.13 and that of ordinary Holt 3.33; when the trend is truly linear it is the other way round, and ordinary Holt with 2.79 is much better than damped Holt with 7.04.

**In short:** Holt tracks the slope along with the level using exponential smoothing and extends the forecast with this slope; the damped trend shrinks the slope by $\phi$ at every step, bringing long-range forecasts towards a ceiling.

## Holt-Winters: adding a season

The **Holt-Winters method** adds a separate seasonal effect for each season to Holt's level and slope and updates all three with exponential smoothing. As in [decomposition](#ts-bilesenler), the seasonal effect can be additive (a constant amount) or multiplicative (a constant ratio). The additive version:

$$\ell_t = \alpha(y_t-s_{t-m})+(1-\alpha)(\ell_{t-1}+b_{t-1})$$

$$b_t = \beta(\ell_t-\ell_{t-1})+(1-\beta)b_{t-1} \qquad s_t = \gamma(y_t-\ell_{t-1}-b_{t-1})+(1-\gamma)s_{t-m}$$

$$\hat{y}_{t+h} = \ell_t+h\,b_t+s_{t+h-m} \quad (h\le m)$$

**Terms:**
- $s_t$: the seasonal effect at time $t$; the previous value of the same season is $s_{t-m}$ (the same month a year earlier in monthly data).
- $y_t - s_{t-m}$: the seasonally adjusted observation; the level is updated with this adjusted value.
- $y_t - \ell_{t-1} - b_{t-1}$: the deviation of the observation from what the level and slope predicted; this deviation is a new measurement of this season's effect.
- $\gamma$: the smoothing parameter of the seasonal effect. The larger it is, the faster the seasonal pattern adapts to new years.
- $m$: the seasonal period (12 for monthly data, 4 for quarterly).
- $s_{t+h-m}$: the seasonal effect of the forecast period; if $h > m$, the latest estimated value of the same season is used.

In the multiplicative version the seasonal effect is a ratio: the level is updated with $\alpha(y_t / s_{t-m}) + (1-\alpha)(\ell_{t-1} + b_{t-1})$, the season with $\gamma\,y_t/(\ell_{t-1} + b_{t-1}) + (1-\gamma)s_{t-m}$, and the forecast is $(\ell_t + h b_t)\,s_{t+h-m}$. If the seasonal wave grows with the level, the multiplicative version fits; in the simulation, on data with a growing wave the test error of multiplicative Holt-Winters is 4.97 and that of the additive one 9.0.

**One update step.** In an ice cream shop's weekly sales, let the last level be $\ell = 100$, the slope $b = 2$ and this week's (start of winter) seasonal effect from a year ago $s = -10$. This week 95 were sold, with $\alpha = 0.4$, $\beta = 0.2$, $\gamma = 0.3$. Expected sales were $100 + 2 - 10 = 92$; actual sales were 3 units higher. The new level is $0.4 \cdot (95 + 10) + 0.6 \cdot 102 = 103.2$, the new slope $0.2 \cdot 3.2 + 0.8 \cdot 2 = 2.24$ and this week's new seasonal effect $0.3 \cdot (95 - 102) + 0.7 \cdot (-10) = -9.1$. The extra sales were shared among the three components: the level rose a little, the slope grew a little and the start-of-winter seasonal effect shrank a little.

**In short:** Holt-Winters consists of three equations that update the level, slope and seasonal effect with separate parameters; the additive version is for seasonal waves of constant size, the multiplicative version for waves that grow with the level.

## ETS: turning exponential smoothing into a statistical model

The methods so far are **calculation rules**; they produce point forecasts but say nothing about how uncertain the forecast is, and they offer no common criterion for comparing different methods. Hyndman, Koehler, Snyder and Grose (2002) showed that every exponential smoothing method corresponds to a **state space model**. This framework is called **ETS (Error, Trend, Seasonal)**.

A **state space model** is a kind of model that uses two equations to describe how an unobservable "state" vector (here the level, slope and seasonal effects) changes over time and how the observations are generated from this state. The special feature of ETS is that **the same error term** is used in both equations (a single source of error). The simplest model is ETS(A,N,N), that is, additive error, no trend, no season:

$$y_t = \ell_{t-1} + \varepsilon_t, \qquad \ell_t = \ell_{t-1} + \alpha\,\varepsilon_t, \qquad \varepsilon_t \sim N(0, \sigma^2)$$

**Terms:**
- First equation (the **observation equation**): the observation is the previous level plus a random error.
- Second equation (the **state equation**): the level is updated by $\alpha$ times the same error.
- $\varepsilon_t$: an independent, normally distributed error; the model's only source of randomness.

These two equations are identical to the error-correction form of SES; the only difference is that the error now has a probability distribution. This has three important consequences.

**Likelihood and parameter estimation.** If the errors are normal, the likelihood of the data can be written; $\alpha$, $\beta$, $\gamma$, $\phi$ and the initial states are estimated by maximum likelihood.

**Model selection.** Thanks to the likelihood, AIC, AICc and BIC can be computed and different ETS models compared on the same data. The error (A or M), trend (N, A or Ad) and season (N, A or M) options together give 18 models; some of them (for example additive error with multiplicative season) are numerically unstable and are usually left out.

| | No season (N) | Additive season (A) | Multiplicative season (M) |
|---|---|---|---|
| **No trend (N)** | SES | | |
| **Additive trend (A)** | Holt | Additive Holt-Winters | Multiplicative Holt-Winters |
| **Damped trend (Ad)** | Damped Holt | Damped additive HW | Damped multiplicative HW |

Every cell can be built with additive (A) or multiplicative (M) error. Both give the same point forecasts but different forecast intervals: with multiplicative error the uncertainty grows in proportion to the level.

**Forecast intervals.** For ETS(A,N,N) the variance of the $h$-step-ahead forecast error can be derived. Since $y_{T+h} = \ell_T + \alpha(\varepsilon_{T+1} + \dots + \varepsilon_{T+h-1}) + \varepsilon_{T+h}$:

$$\text{Var}(y_{T+h} - \hat y_{T+h}) = \sigma^2\,\big[1 + (h-1)\,\alpha^2\big]$$

**Terms:**
- $\sigma^2$: the variance of the one-step-ahead error.
- $(h-1)\,\alpha^2$: the uncertainty that the shocks of the $h-1$ periods in between add to the level; each shifts the level by $\alpha\varepsilon$.
- The larger $\alpha$, the faster the uncertainty grows with the horizon; for $\alpha = 0.3$ the variance factor is 1.09 at $h = 2$ and 1.81 at $h = 10$.

The 95% forecast interval is $\hat y_{T+h} \pm 1.96\,\sigma\sqrt{1 + (h-1)\alpha^2}$. In the simulation in the Python section, the actual coverage of this interval came out at 94.8% and 95% at steps 1 and 6: if the model is right, the interval is as reliable as it claims.

**In short:** ETS turns each exponential smoothing method into a state space model with a single source of error; this lets the parameters be estimated by maximum likelihood, models be selected with information criteria, and forecast intervals be computed.

## Limitations and how to fix them

**Initial values affect the result.** In short series the initial values of the level, slope and seasonal effects can change the forecasts noticeably. Fix: estimate the initial values together with the parameters by maximum likelihood (`initialization_method="estimated"` in statsmodels); if a quick approach is needed, start from a classical decomposition of the first few seasons.

**A single seasonal period.** Holt-Winters and ETS can model only one seasonal period. They fall short when hourly data has both daily and weekly patterns. Fix: methods such as TBATS, which model several seasons with Fourier terms; decomposing with [MSTL](#ts-bilesenler) and applying ETS to the seasonally adjusted series; or [Prophet](#prophet).

**They cannot use external variables.** Known drivers such as promotions, price or weather do not enter the model. Fix: [ARIMAX](#arima) or a model used together with a regression, or remove the driver first with a regression and apply ETS to the residual.

**Zero and negative values with a multiplicative season.** The multiplicative model produces division by zero or meaningless ratios. Fix: an additive model after a log or Box-Cox transformation, or Croston's method for intermittent demand.

**Sudden structural breaks.** With small $\alpha$ values the model adapts to the new level far too late; a large $\alpha$ overreacts to noise. Fix: if the break is known, restart the series from the break or use a model with an intervention variable; if not, notice the break with a tracking signal that monitors the forecast errors and retrain the model.

**Forecast intervals do not include model uncertainty.** The intervals assume that the chosen model and the estimated parameters are correct. In the Python experiment, on the tourist series the best model was ETS(M,A,M), yet its 95% interval covered only 83% of the actual values. Fix: measure the coverage of the intervals with [backtesting](#ts-backtest), average several models if needed, or produce intervals by simulation (bootstrap).

**In short:** estimate the initial values, use TBATS or MSTL for multiple seasons, model external drivers separately, use a transformation or Croston for data with zeros, monitor for breaks, and check the coverage of the intervals with backtesting.

## Where do the sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Holt-Winters seasonal update | The formula in common forecasting books uses $\gamma(y_t - \ell_{t-1} - b_{t-1})$; Winters' original paper and some textbooks use $\gamma(y_t - \ell_t)$ | The two forms correspond to different $\gamma$ values (via $\gamma^* = \gamma/(1-\alpha)$); check which form the software uses |
| The sign linking SES and ARIMA(0,1,1) | Classical time series books write the MA term with a minus sign ($e_t - \theta e_{t-1}$) and get $\alpha = 1 - \theta$; statsmodels and forecasting textbooks write it with a plus sign ($e_t + \theta e_{t-1}$) and get $\alpha = 1 + \theta$ | It is the same relation; check the source's MA sign convention before applying the formula |
| "Holt-Winters" versus "ETS" | Some sources treat them as the same; forecasting textbooks separate Holt-Winters as a method that produces only point forecasts and ETS as a probability model | In statsmodels `ExponentialSmoothing` gives no intervals while `ETSModel` does; use ETS if you need intervals |
| Initial values | Older sources suggest rules of thumb such as the average of the first year; modern software estimates initial values by likelihood | In short series the two approaches can give different forecasts; prefer estimated initial values |
| Range of the damping parameter | The original definition of the damped trend says $0 < \phi < 1$; forecasting textbooks recommend restricting it to $0.8 \le \phi \le 0.98$ in practice | Bound the optimisation to this range; a very small $\phi$ removes the trend almost at once |

**In short:** the sources differ on Holt-Winters' seasonal update, the MA sign convention, whether Holt-Winters and ETS are the same thing, and how to choose initial values.

## Simulation: which method for which data?

The simulation generates a ten-year monthly series; the first eight years are training and the last two the test period. You choose the type of data and the method; you can set the parameters by hand with the sliders or leave them to a grid search with the "minimise training error" option. The tiles show the one-step error in the training period, the 1–24-month-ahead error in the test period, and the mean age of the data according to the SES weights.

<!-- sim -->

A few things worth trying (all with the "minimise training error" option):

- **Trend data, SES:** the optimum is $\alpha = 0.45$ and the forecast lags one step behind every month; the test error is 12.5. Switch the method to Holt: the test error drops to 2.79.
- **Slowing trend:** Holt's test error is 3.33 and damped Holt's 2.13. Make the same comparison on data with a straight trend: this time Holt (2.79) is much better than damped Holt (7.04). Damping is insurance; it has a cost when the trend really continues.
- **Trend + multiplicative season:** the test error of additive Holt-Winters is 9.0 and that of multiplicative Holt-Winters 4.97. The methods that do not model the season at all stay between 37 and 49.
- **Constant level + noise, SES:** the optimum is $\alpha = 0.05$ and the mean age of the data is 19 months; the method almost uses the long-run average.
- **Sudden level shift, SES:** the optimum comes out at $\alpha = 0.6$ and the mean age falls to 0.7 months. Pull $\alpha$ down to 0.1 by hand: after the shift the model takes months to reach the new level.
- **Drifting level (random walk), Holt:** the training error is slightly smaller than SES's (3.21 versus 3.30), but the test error is more than twice as large (18.9 versus 8.8). Holt mistakes a random drift for a lasting slope and extends it; this is the danger of choosing a model by its training error.

**In short:** each method is clearly the best on its own type of data; damping pays off for a slowing trend and costs on a truly linear trend, and the training error can reward a model that mistakes random drift for a trend.

## In Python

We ran five experiments: checking the SES and Holt calculations done by hand, showing that SES and ARIMA(0,1,1) give the same forecast, comparing five ETS models on the Mauna Loa CO₂ series, comparing additive and multiplicative models on a tourist series with a multiplicative season, and measuring the actual coverage of ETS(A,N,N) forecast intervals by simulation.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
import statsmodels.api as sm
from statsmodels.tsa.holtwinters import SimpleExpSmoothing, Holt
from statsmodels.tsa.exponential_smoothing.ets import ETSModel
from statsmodels.tsa.arima.model import ARIMA

# 0) Checking the hand-worked examples
croissant = pd.Series([40, 44, 38, 46, 42, 48], dtype=float)
ses = SimpleExpSmoothing(croissant, initialization_method="known", initial_level=40).fit(smoothing_level=0.3, optimized=False)
print("0) SES (α=0.3) forecasts:", ses.fittedvalues.round(3).tolist(), " next day:", round(ses.forecast(1).iloc[0], 3))
bikes = pd.Series([20, 24, 27, 31, 36], dtype=float)
# statsmodels places the initial state one period before the first month: ℓ0 = 16, b0 = 4 gives a first-month level of 20
h = Holt(bikes, initialization_method="known", initial_level=16, initial_trend=4).fit(smoothing_level=0.5, smoothing_trend=0.4, optimized=False)
print("   Holt (α=0.5, β=0.4) level:", h.level.round(3).tolist(), " slope:", h.trend.round(3).tolist(), " 1-3 steps:", h.forecast(3).round(3).tolist())

# 1) Are SES and ARIMA(0,1,1) the same model?
rng = np.random.default_rng(7)
level = 50 + np.cumsum(rng.normal(0, 1, 300)); y = pd.Series(level + rng.normal(0, 2, 300))
s = SimpleExpSmoothing(y, initialization_method="estimated").fit()
a = ARIMA(y, order=(0, 1, 1)).fit()
print("\n1) SES α =", round(s.params["smoothing_level"], 3), "  ARIMA(0,1,1) 1+θ =", round(1 + a.params["ma.L1"], 3),
      "  next-step forecasts:", round(s.forecast(1).iloc[0], 2), round(a.forecast(1).iloc[0], 2))

# 2) CO2 (monthly, 1975-2001): comparing ETS models, last 24 months as test
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()["1975":"2001"]
tr, te = co2[:-24], co2[-24:]
def try_ets(series, tr, te, names):
    rows = []
    for name, kw in names:
        m = ETSModel(tr, seasonal_periods=12, **kw).fit(disp=False)
        f = m.forecast(len(te))
        pi = m.get_prediction(start=len(tr), end=len(tr) + len(te) - 1).summary_frame(alpha=0.05)
        cov = ((te.values >= pi["pi_lower"].values) & (te.values <= pi["pi_upper"].values)).mean()
        rows.append([name, round(m.aic, 1), round(np.sqrt(np.mean((te.values - f.values) ** 2)), 3), f"{100 * cov:.0f}%"])
    return pd.DataFrame(rows, columns=["model", "AIC", "test RMSE", "95% interval coverage"])
names = [("ETS(A,N,N)", dict(error="add")), ("ETS(A,A,N)", dict(error="add", trend="add")),
         ("ETS(A,Ad,N)", dict(error="add", trend="add", damped_trend=True)),
         ("ETS(A,A,A)", dict(error="add", trend="add", seasonal="add")),
         ("ETS(A,Ad,A)", dict(error="add", trend="add", damped_trend=True, seasonal="add"))]
print("\n2) CO2, last 24 months as test")
print(try_ets(co2, tr, te, names).to_string(index=False))

# 3) Tourist numbers: the seasonal wave grows with the level (multiplicative)
t = np.arange(120)
tourists = pd.Series((200 + 3 * t) * (1 + 0.35 * np.sin(2 * np.pi * t / 12)) * np.exp(rng.normal(0, 0.04, 120)),
                   index=pd.date_range("2015-01-01", periods=120, freq="MS"))
tr, te = tourists[:-24], tourists[-24:]
names = [("ETS(A,A,A)", dict(error="add", trend="add", seasonal="add")),
         ("ETS(M,A,M)", dict(error="mul", trend="add", seasonal="mul")),
         ("ETS(M,Ad,M)", dict(error="mul", trend="add", damped_trend=True, seasonal="mul"))]
print("\n3) Tourist numbers, last 24 months as test")
print(try_ets(tourists, tr, te, names).to_string(index=False))

# 4) Coverage of the ETS(A,N,N) forecast interval (1000 simulations)
cov = {1: 0, 6: 0}
for _ in range(1000):
    e = rng.normal(0, 1, 206); l = 10.0; series = []
    for i in range(206):
        series.append(l + e[i]); l = l + 0.3 * e[i]
    m = ETSModel(pd.Series(series[:200]), error="add").fit(disp=False)
    pi = m.get_prediction(start=200, end=205).summary_frame(alpha=0.05)
    for hh in cov:
        cov[hh] += pi["pi_lower"].iloc[hh - 1] <= series[199 + hh] <= pi["pi_upper"].iloc[hh - 1]
print("\n4) Actual coverage of the ETS(A,N,N) 95% interval: h=1:", cov[1] / 1000, " h=6:", cov[6] / 1000)
```

Output:

```
0) SES (α=0.3) forecasts: [40.0, 40.0, 41.2, 40.24, 41.968, 41.978]  next day: 43.784
   Holt (α=0.5, β=0.4) level: [20.0, 24.0, 27.5, 31.15, 35.445]  slope: [4.0, 4.0, 3.8, 3.74, 3.962]  1-3 steps: [39.407, 43.369, 47.331]

1) SES α = 0.419   ARIMA(0,1,1) 1+θ = 0.421   next-step forecasts: 9.9 9.9

2) CO2, last 24 months as test
      model   AIC  test RMSE 95% interval coverage
 ETS(A,N,N) 989.1      2.929                  100%
 ETS(A,A,N) 990.1      2.123                  100%
ETS(A,Ad,N) 780.5      2.894                  100%
 ETS(A,A,A)  95.2      0.400                   96%
ETS(A,Ad,A) 114.7      0.459                  100%

3) Tourist numbers, last 24 months as test
      model   AIC  test RMSE 95% interval coverage
 ETS(A,A,A) 898.6     32.782                   92%
 ETS(M,A,M) 788.1     24.315                   88%
ETS(M,Ad,M) 803.5     28.297                   92%

4) Actual coverage of the ETS(A,N,N) 95% interval: h=1: 0.948  h=6: 0.95
```

What the results show:

- **Hand calculations:** the forecasts in the croissant example (40, 40, 41.2, 40.24, 41.97, 41.98; next day 43.78) and the level, slope and 1–3-month-ahead forecasts in the bike example (39.41, 43.37, 47.33) match the library. The reason we write `initial_level=16` for Holt is that statsmodels places the initial value in the period before the first observation: $16 + 4 = 20$ gives the level of the first month.
- **SES and ARIMA(0,1,1):** SES found $\alpha = 0.419$ and ARIMA $1 + \theta = 0.421$, and the next-step forecasts are the same (9.9). The two methods estimate the same model in two different languages.
- **CO₂:** the three models that do not model the season give a test error of 2.1–2.9 ppm; ETS(A,A,A) is clearly the best at 0.40 ppm and also has the smallest AIC (95.2). The damped version ETS(A,Ad,A) is slightly worse (0.46), because the rise in CO₂ is not slowing.
- **Tourist series:** because the seasonal wave grows with the level, ETS(M,A,M) beats the additive model both on AIC (788.1 versus 898.6) and on test error (24.3 versus 32.8). But its interval coverage stays at 83%: model uncertainty and parameter uncertainty are not reflected in the interval.
- **Interval coverage:** when the model generating the data is ETS(A,N,N), the 95% interval really covers 94.8–95%. If the model is right, the interval is right; the problem is that on real data the model is never exactly right.

**In short:** the hand calculations match the library, SES and ARIMA(0,1,1) give the same forecast, ETS with an additive season wins on CO₂ and with a multiplicative season on the tourist series, and forecast intervals deliver their promised coverage only when the model is right.

## Common problems and how to fix them

**The forecast is a flat line but the data has a trend.** The method may be SES, or the trend component may not have been chosen. Fix: try Holt or ETS(A,A,N) / ETS(A,Ad,N) and compare with information criteria.

**Long-horizon forecasts explode.** A linear trend extends the last slope forever, and the slope may have been influenced by a short period. Fix: use a damped trend; if the trend has a physical limit (market saturation), add it to the model.

**The optimisation gives boundary values such as $\alpha \approx 1$ or $\beta \approx 0$.** $\alpha \approx 1$ may show that the data is close to a random walk, or that the model is misspecified (for example the season was forgotten). Fix: check the model's components; if there is a season switch to Holt-Winters, otherwise compare with the naive forecast.

**The multiplicative model raises an error.** The series has zero or negative values. Fix: use an additive model with a $\log(y + c)$ or Box-Cox transformation; for intermittent demand try Croston or SBA.

**The forecast intervals are too narrow.** The intervals do not include model and parameter uncertainty. Fix: measure the coverage of the intervals over past windows ([backtesting](#ts-backtest)), produce intervals by simulation, or use [conformal prediction](#quantile-conformal) for calibrated intervals.

**The selected model changes with every retraining.** If the AIC differences are small, the choice is unstable. Fix: average the forecasts of several good models; in forecasting competitions simple averages usually beat single models.

**In short:** add a trend if missing, damp exploding forecasts, question the model structure at boundary parameters, transform data with zeros, calibrate intervals with backtesting, and combine models when the choice is unstable.

## Test yourself

<details><summary>1. In SES with $\alpha = 0.2$, what are the weights of the last three observations? What is the mean age of the data behind the forecast?</summary>

The weights are 0.2, 0.16 and 0.128. The mean age is $(1 - 0.2)/0.2 = 4$ periods.
</details>

<details><summary>2. If the level is 50, $\alpha = 0.4$ and the new observation is 45, what is the new level? Show it with the error-correction form.</summary>

The error is $45 - 50 = -5$. The new level is $50 + 0.4 \cdot (-5) = 48$.
</details>

<details><summary>3. In Holt the last level is 200 and the last slope 5. What is the forecast 4 steps ahead? What is the damped trend forecast with $\phi = 0.9$ in the same case?</summary>

Holt: $200 + 4 \cdot 5 = 220$. Damped: $200 + (0.9 + 0.81 + 0.729 + 0.6561) \cdot 5 = 200 + 3.0951 \cdot 5 \approx 215.5$. The long-run ceiling is $200 + 9 \cdot 5 = 245$.
</details>

<details><summary>4. SES finds the optimal $\alpha$ to be 0.95. What does this say about the series?</summary>

The series behaves almost like a random walk; the last observation is the best forecast of the future. Or something is missing from the model: for example, if there is a trend or a season, SES tries to follow them by copying the last observation and $\alpha$ approaches 1. You need to try models with a trend and a season and compare with the naive forecast.
</details>

<details><summary>5. In an ETS(A,N,N) model $\sigma = 10$ and $\alpha = 0.5$. What is the half-width of the 95% forecast interval 5 steps ahead?</summary>

The variance factor is $1 + 4 \cdot 0.25 = 2$. The half-width is $1.96 \cdot 10 \cdot \sqrt 2 \approx 27.7$.
</details>

<details><summary>6. A product's summer sales are 40% above the level and sales grow 20% every year. Would you choose additive or multiplicative Holt-Winters? Why?</summary>

Multiplicative. The seasonal effect is constant as a percentage, so as an amount it grows with the level. The additive model assumes a wave of constant size and underestimates the summer peak in later years. Alternatively, an additive model after a log transformation can be used.
</details>

<details><summary>7. In the equivalence of SES and ARIMA(0,1,1), if $\alpha = 0.3$, what is the MA coefficient under statsmodels' sign convention? Under the minus-sign convention ($e_t - \theta e_{t-1}$)?</summary>

statsmodels ($e_t + \theta e_{t-1}$): $\theta = \alpha - 1 = -0.7$. Minus-sign convention ($e_t - \theta e_{t-1}$): $\theta = 1 - \alpha = 0.7$. Both describe the same model.
</details>

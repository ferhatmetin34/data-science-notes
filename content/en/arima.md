## Why this topic?

On the previous pages we measured a series' relation with its own past using the [ACF and PACF](#acf-pacf), saw why [stationarity](#duraganlik) is needed, and built the intuitive formulas of [exponential smoothing](#smoothing). **ARIMA** brings these pieces together in a single family of statistical models: a linear model based on the series' past values (AR), its past shocks (MA) and, if needed, its difference (I). Systematised by Box and Jenkins in 1970, this approach has been one of the core methods of time series forecasting for fifty years and is widely used in econometrics, engineering and business.

ARIMA's strength comes from three places. First, it represents a wide family of dynamic behaviours with few parameters. Second, because it is a probability model, forecast intervals, hypothesis tests and information criteria come naturally. Third, we can add seasonal structure (SARIMA) and external variables (ARIMAX, SARIMAX) within the same framework. This page explains the structure of the model, how forecasts and forecast intervals are derived, the Box-Jenkins method, and the two different ways of adding external variables.

**In short:** ARIMA is a linear probability model that combines a series' past values, past shocks and differencing; SARIMA adds the season, and ARIMAX and SARIMAX add external variables.

## Building blocks: the lag operator and ARMA

The **lag operator** $B$ is the operation that shifts a series one step back: $B\,y_t = y_{t-1}$, $B^k y_t = y_{t-k}$. This notation lets us write long equations as polynomials and do algebra with them. Differencing is a polynomial too: $\Delta y_t = (1 - B)\,y_t$.

The **ARMA(p, q) model** writes today's value as a linear combination of the last $p$ values and the last $q$ shocks:

$$y_t = c+\underbrace{\phi_1y_{t-1}+\dots+\phi_py_{t-p}}_{AR(p)}+\underbrace{\theta_1\varepsilon_{t-1}+\dots+\theta_q\varepsilon_{t-q}}_{MA(q)}+\varepsilon_t$$

**Terms:**
- $c$: the constant term. In a stationary ARMA the mean of the process is $\mu = c/(1 - \phi_1 - \dots - \phi_p)$.
- $\phi_i$: the autoregressive coefficients; the effect on today of the **value** $i$ periods ago.
- $\theta_j$: the moving average coefficients; the effect on today of the **shock** (unexpected deviation) $j$ periods ago.
- $\varepsilon_t$: today's shock; white noise with mean zero and variance $\sigma^2$. From the forecasting point of view it is "the new information learned today".

In polynomial notation the model is simply $\phi(B)\,y_t = c + \theta(B)\,\varepsilon_t$, where $\phi(B) = 1 - \phi_1 B - \dots - \phi_p B^p$ and $\theta(B) = 1 + \theta_1 B + \dots + \theta_q B^q$.

Let us think about the difference between AR and MA terms with an example. In a café's daily customer count, an AR term expresses the persistence of the level, such as "if it was busy yesterday it tends to be busy today too". An MA term expresses the short-lived echo of a shock, such as "if an unexpected bus group came yesterday, some of them will drop by again today". In AR the effect is passed along a chain and dies out geometrically; in MA the effect ends completely after $q$ days.

### Stationarity and invertibility

Two conditions are needed for an ARMA model to be well defined.

The **stationarity condition** is that all roots of the AR polynomial lie outside the unit circle: every root $z$ of $\phi(z) = 0$ has $|z| > 1$. When this holds, the model has an **MA(∞)** representation:

$$y_t = \mu + \sum_{j=0}^{\infty} \psi_j\,\varepsilon_{t-j}, \qquad \psi(B) = \frac{\theta(B)}{\phi(B)}$$

**Terms:**
- $\psi_j$: the **ψ weights**; the effect on today's value of the shock $j$ periods ago. $\psi_0 = 1$.
- $\psi(B) = \theta(B)/\phi(B)$: the ratio of the two polynomials; the coefficients follow from the recursion $\psi_j = \theta_j + \sum_{i=1}^{\min(j,p)} \phi_i \psi_{j-i}$ (with $\theta_j = 0$ for $j > q$).
- Under stationarity $\sum \psi_j^2$ is finite; the influence of old shocks dies out.

The **invertibility condition** is that all roots of the MA polynomial lie outside the unit circle. When this holds, the model has an **AR(∞)** representation and the shocks can be recovered backwards from past observations: $\varepsilon_t = y_t - \pi_1 y_{t-1} - \pi_2 y_{t-2} - \dots$. Why does this matter? Two MA(1) models produce the same ACF: $\theta$ and $1/\theta$ (for example 0.5 and 2). Requiring only one of them to be invertible makes the model unique and lets the forecast be computed from past data.

**In short:** ARMA writes today's value as a linear combination of past values and past shocks; if the AR roots lie outside the unit circle the model is stationary and can be written as MA(∞) with ψ weights, and if the MA roots lie outside it the model is invertible and can be written as AR(∞).

## ARIMA: building differencing into the model

If a non-stationary series becomes stationary after $d$ differences, we build an ARMA model on the differenced series. The **ARIMA(p, d, q)** model writes this in a single equation:

$$\phi(B)\,(1 - B)^d\,y_t = c + \theta(B)\,\varepsilon_t$$

- $y_t$: the value of the series at time $t$; $\varepsilon_t$: the random shock at that time (white noise); $c$: the constant.
- $B$: the backshift operator, $B\,y_t = y_{t-1}$; $(1 - B)^d$: differencing the series $d$ times ($d = 1$ gives $y_t - y_{t-1}$).
- $\phi(B)$: the polynomial holding the coefficients of past values (AR), $\theta(B)$: the one holding the coefficients of past errors (MA).

- **p:** how many past values, **d:** how many differences, **q:** how many past errors.

The letter "I" stands for **integrated**: the differenced series is modelled, then the forecasts are added up (integrated) to return to the original scale.

The meaning of the constant depends on $d$, which is a point often confused:

| $d$ | Long-run behaviour of the forecasts when $c \neq 0$ |
|---|---|
| 0 | Approaches the process mean: $c/(1 - \sum\phi_i)$ |
| 1 | Drifts along a straight line (slope about $c/(1 - \sum\phi_i)$): similar to a random walk with drift |
| 2 | Follows a quadratic curve; rarely wanted in practice |

Many familiar models are special cases of ARIMA. ARIMA(0,0,0) is white noise; ARIMA(0,1,0) is the random walk and its forecast is the naive forecast; ARIMA(0,1,0) with a constant is the random walk with drift; ARIMA(0,1,1) gives the same forecast as simple exponential smoothing, as shown on the [SES page](#smoothing); and ARIMA(0,2,2) corresponds to Holt's linear trend method.

**In short:** ARIMA applies ARMA to a series differenced $d$ times; the meaning of the constant depends on $d$, and familiar methods such as the random walk, SES and Holt are special cases of ARIMA.

## How is the forecast made?

In ARIMA the forecast $h$ steps ahead is the **conditional expected value** given all information so far: $\hat y_{T+h} = E[y_{T+h} \mid y_T, y_{T-1}, \dots]$. In practice it is computed from the model equation with three simple rules: future $y$ values are replaced by their forecasts, future shocks are taken as zero ($E[\varepsilon_{T+h}] = 0$), and past shocks are replaced by the model's residuals.

### Worked example: ARMA(1,1)

**ARMA(1,1) example:** $c = 1$, $\phi = 0.9$, $\theta = 0.5$. Today's value is 13 and today's forecast error is 2: $1+0.9\cdot13+0.5\cdot2 = 13.7$

Suppose this model holds for a city's daily water consumption (thousand m³). Tomorrow's forecast is 13.7: 90% of today's high consumption persists and half of today's unexpected +2 deviation carries over to tomorrow. For two days ahead the MA term is no longer active, because we do not know tomorrow's shock and take it as zero: $\hat y_{T+2} = 1 + 0.9 \cdot 13.7 = 13.33$. Three days ahead it is $1 + 0.9 \cdot 13.33 = 13.0$. Each day the forecast closes 10% of the gap and approaches the long-run mean, $1/(1 - 0.9) = 10$.

### Forecast intervals

The forecast error can be written explicitly in terms of the ψ weights. In the MA(∞) representation of $y_{T+h}$, the shocks after $T$ are not yet known; the forecast error is exactly their contribution:

$$y_{T+h} - \hat y_{T+h} = \sum_{j=0}^{h-1} \psi_j\,\varepsilon_{T+h-j}, \qquad \text{Var}(y_{T+h} - \hat y_{T+h}) = \sigma^2 \sum_{j=0}^{h-1} \psi_j^2$$

**Terms:**
- $\varepsilon_{T+1}, \dots, \varepsilon_{T+h}$: shocks that have not yet happened at forecast time; they are the source of the uncertainty.
- $\psi_j$: how much each future shock carries into step $h$.
- $\sigma^2 \sum \psi_j^2$: because the shocks are independent, their variances add up.

In the ARMA(1,1) example the ψ weights are $\psi_0 = 1$, $\psi_1 = \phi + \theta = 1.4$ and then $\psi_j = 0.9\,\psi_{j-1}$: 1.26, 1.134, … The error variance is $\sigma^2$ at 1 step, $(1 + 1.96)\sigma^2 = 2.96\sigma^2$ at 2 steps and $4.55\sigma^2$ at 3 steps. In a stationary model this sum converges to a finite value ($(1 + 2\phi\theta + \theta^2)/(1 - \phi^2) = 11.3$); the interval for the distant future is bounded by the process's own variance. In a differenced model, however, the ψ weights do not die out and the interval widens without bound with the horizon. You can see this difference directly in the simulation: at $d = 0$ the half-width of the 95% interval is the same 12 and 36 months ahead (2.95 for σ = 1), at $d = 1$ it rises from 19.4 to 36.8.

The 95% forecast interval is computed as $\hat y_{T+h} \pm 1.96\,\hat\sigma\sqrt{\sum_{j<h}\psi_j^2}$. This interval assumes two things: that the model is right and that the parameters are known exactly. In reality the parameters are estimated, so the intervals come out a little too narrow; this effect is noticeable in small samples.

**In short:** the ARIMA forecast is the conditional expected value and is computed recursively with future shocks set to zero; the variance of the forecast error is the sum of the squared ψ weights, bounded for a stationary model and unbounded for a differenced one.

## Parameter estimation and model selection

ARIMA parameters are estimated in two ways. **Conditional least squares** treats the first few observations as given and minimises the squared one-step-ahead errors of the remaining periods; it is fast but can be biased in short series. **Exact maximum likelihood** computes the joint probability of all observations; the efficient way to do this is to write the model in [state space](#kalman) form and compute the likelihood with the Kalman filter. statsmodels' `ARIMA` and `SARIMAX` classes follow this second path.

For model selection, models of different orders fitted to the same data are compared with **information criteria**:

$$\text{AIC} = -2\log L + 2k, \qquad \text{AICc} = \text{AIC} + \frac{2k(k+1)}{n - k - 1}, \qquad \text{BIC} = -2\log L + k\log n$$

**Terms:**
- $\log L$: the logarithm of the model's maximised likelihood; it shows how well the model fits the data.
- $k$: the number of estimated parameters ($p + q$, plus the constant and $\sigma^2$); the complexity penalty.
- AICc: a small-sample correction; it approaches AIC as $n$ grows.
- BIC: because its penalty grows with $\log n$, it selects simpler models than AIC.

Information criteria can compare only models built **with the same $d$**; differencing changes the data, so the likelihoods belong to different series. This is why $d$ is chosen first with unit root tests (KPSS or ADF), and then $p$ and $q$ are searched with information criteria. The `auto.arima` algorithm of Hyndman and Khandakar (2008) follows exactly this order: it sets $d$ with successive KPSS tests and the seasonal difference with a seasonal strength test, and runs a stepwise search over $p$ and $q$.

**In short:** the parameters are estimated by maximum likelihood with a state space form and the Kalman filter; the orders are chosen with AIC, AICc or BIC among models with the same $d$.

## The Box-Jenkins method

The method of Box and Jenkins describes model building as a cycle of **identification, estimation and diagnostic checking**. The aim is to find the simplest model that explains the data well enough (the **principle of parsimony**).

**Box-Jenkins steps:**

```mermaid
flowchart LR
    A[Plot the series] --> B{Stationary?}
    B -- No --> C[Difference / log]
    C --> B
    B -- Yes --> D[p, q from ACF and PACF]
    D --> E[Fit the model]
    E --> F{Residuals white noise?}
    F -- No --> D
    F -- Yes --> G[Forecast]
```

- Practical rules: at least 50, preferably 100 observations; start with $p+q \le 3$; compare candidates with AIC.
- No autocorrelation should remain in the residuals (Ljung-Box test).

In diagnostic checking, three things are expected of the residuals. First, no significant bar should remain in the residuals' [ACF](#acf-pacf), and the Ljung-Box test should not reject the white noise hypothesis; if it does, some dynamics remain uncaptured. Second, the variance of the residuals should be constant over time; if not, a log transform or a volatility model is needed. Third, the residuals should be roughly normal; if not, the forecast intervals are unreliable. In addition, an **overfitting** check is recommended: adding one AR and one MA term to the chosen model and seeing that the new coefficients are insignificant and the old ones do not change confirms that the model is adequate.

**In short:** the Box-Jenkins method applies the steps of making the series stationary, identifying with the ACF and PACF, estimating and checking the residuals, in a cycle guided by the principle of parsimony.

## SARIMA: seasonal ARIMA

For seasonal series we apply the same structure to lags that look back by the seasonal period $m$.

- **SARIMA(p,d,q)(P,D,Q)m:** applies the same structure to lags of period $m$ as well.

The model is written as the **product** of non-seasonal and seasonal polynomials:

$$\phi(B)\,\Phi(B^m)\,(1-B)^d\,(1-B^m)^D\,y_t = \theta(B)\,\Theta(B^m)\,\varepsilon_t$$

**Terms:**
- $\Phi(B^m) = 1 - \Phi_1 B^m - \dots - \Phi_P B^{Pm}$: the seasonal AR polynomial; it ties today to the same period last year.
- $\Theta(B^m) = 1 + \Theta_1 B^m + \dots + \Theta_Q B^{Qm}$: the seasonal MA polynomial; the echo today of the shock in the same period last year.
- $(1 - B^m)^D$: the seasonal difference; $D$ is usually 0 or 1.
- Product structure: because two polynomials are multiplied, **cross lags** appear in the model automatically.

The most famous example is SARIMA(0,1,1)(0,1,1)₁₂, which Box and Jenkins fitted to airline passenger data and which is therefore called the **airline model**. Expanding the polynomials:

$$(1-B)(1-B^{12})\,y_t = (1 + \theta B)(1 + \Theta B^{12})\,\varepsilon_t = \varepsilon_t + \theta\varepsilon_{t-1} + \Theta\varepsilon_{t-12} + \theta\Theta\,\varepsilon_{t-13}$$

- $\theta$: the effect of last month's shock on today (the monthly MA coefficient); $\Theta$: the effect of the shock in the same month last year (the seasonal MA coefficient).
- $(1 - B^{12})$: differencing against the same month last year.

The left side takes both the one-month and the twelve-month difference of the series. On the right there are MA terms at lags 1, 12 and 13; the coefficient of lag 13 is not a separate parameter but the product $\theta\Theta$. With only two parameters a structure spanning thirteen lags is built. For $\theta = -0.4$ and $\Theta = -0.6$, the ACF of the differenced series is $\theta/(1 + \theta^2) = -0.345$ at lag 1, $\Theta/(1+\Theta^2) = -0.441$ at lag 12, $0.152$ at lags 11 and 13, and zero at all other lags. This pattern in the ACF, negative bars at 1 and 12 and small positive bars at 11 and 13, is the fingerprint of the airline model.

**In short:** SARIMA multiplies seasonal and non-seasonal polynomials; the airline model covers lags 1, 12 and 13 with two MA parameters, and the coefficient of lag 13 is their product.

## External variables: ARIMAX and SARIMAX

To add known drivers to the model, such as promotions affecting sales, temperature affecting electricity use or the flu season affecting a hospital's admissions, ARIMA is extended. There are two different models here, and knowing the difference between them is essential for interpreting the coefficients correctly.

The **ARMAX model** adds the external variable directly to the ARMA equation: $y_t = c + \beta x_t + \phi y_{t-1} + \varepsilon_t + \theta\varepsilon_{t-1}$. In this model $\beta$ is the **extra effect of $x$ in the current period**; but because $y_{t-1}$ is also in the model, the effect of a permanent increase in $x$ accumulates over time. The long-run effect is $\beta / (1 - \phi)$. So if $\beta = 2$ and $\phi = 0.5$, a permanent one-degree rise in temperature raises consumption by 4 units in the long run.

**Regression with ARIMA errors**, on the other hand, first builds an ordinary regression and then models the regression error as an ARIMA process:

$$y_t = c + \beta x_t + u_t, \qquad \phi(B)\,(1-B)^d\,u_t = \theta(B)\,\varepsilon_t$$

**Terms:**
- $\beta$: the effect on $y$ of a one-unit change in $x$; it is interpreted directly, as in an ordinary regression.
- $u_t$: the regression error; it can be autocorrelated and is modelled with ARIMA.
- $\varepsilon_t$: the white noise shock of the ARIMA.

When an external variable is given, statsmodels' `SARIMAX` class builds this second model by default. Practical forecasting texts also recommend this form, because the meaning of $\beta$ is clear. The ARMAX coefficients, by contrast, have to be interpreted together with the lags of $y$ itself.

Why is ordinary regression not enough? When the errors are autocorrelated, least squares may estimate the coefficient without bias, but it finds **far too small a standard error**, because it does not know that consecutive errors resemble each other and counts every observation as independent information. In the experiment in the Python section we regressed electricity load on temperature, with errors following an AR(1) process with $\phi = 0.8$. The 95% confidence interval of ordinary regression covered the true coefficient in only **53%** of 200 series; the interval of regression with ARIMA errors covered it in **94%**. This is a milder form of the spurious regression on the [stationarity](#duraganlik) page.

Using external variables has a practical cost: **to forecast, we need the future values of $x$.** A promotion calendar is known in advance, but tomorrow's temperature is known only as a forecast. Using the actual temperature in training and the temperature forecast when forecasting makes the model's test performance look better than it will really be; in evaluation, too, the values that would have been known at the time should be used.

**In short:** in ARMAX the coefficient of the external variable is a short-run effect and the long-run effect is $\beta/(1-\phi)$; in regression with ARIMA errors the coefficient is interpreted directly and the standard errors are corrected for autocorrelation; both models need the future values of $x$.

## Limitations and how to fix them

**Linearity assumption.** ARIMA assumes that the effect of a shock does not depend on its size or direction. In economics recessions behave differently from expansions; such asymmetries are not captured by ARIMA. Fix: threshold AR models, regime-switching models, or [ML-based methods](#ts-ml).

**Constant variance assumption.** In financial returns volatility clusters: calm and stormy periods follow each other. ARIMA does not model this, and the forecast intervals are too narrow in stormy periods and too wide in calm ones. Fix: a GARCH model on ARIMA's residuals, or a log transform.

**Long seasons and multiple seasons.** A yearly season in daily data ($m = 365$) or a weekly season in hourly data ($m = 168$) makes SARIMA very slow and numerically unstable. Fix: model the season with Fourier terms as external variables and fit a short ARMA to the error (dynamic harmonic regression), decompose with [MSTL](#ts-bilesenler), or use [Prophet](#prophet).

**Structural breaks and outliers.** A single outlier distorts both the parameters and the residuals' ACF. Fix: add known events to the model with dummy variables (intervention analysis), and find large values in the residuals and add outlier dummies.

**Uncertainty in order selection.** Models of different orders can give similar AIC values and the choice can be very sensitive to the data. Fix: treat models with AIC differences below 2 as close, compare their forecasts and average them if needed, and choose with [backtesting](#ts-backtest).

**In short:** threshold and regime models for non-linear dynamics, GARCH for changing volatility, Fourier terms for long seasons, intervention dummies for events, and model comparison with backtesting for uncertain orders.

## Where do the sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Sign of the MA term | Classical time series books write the MA polynomial as $1 - \theta_1 B - \dots$; statsmodels, R's `arima` function and forecasting textbooks write $1 + \theta_1 B + \dots$ | Check the sign convention when comparing coefficients; the same model can appear with $\theta$ of opposite sign in two sources |
| Constant or mean? | Textbooks write the $c$ in the equation; statsmodels' `ARIMA` class with `trend="c"` estimates the mean $\mu$ and calls it `const` | In the Python experiment `const` came out at 10.02, that is, the mean; the constant in the equation is $c = \mu(1-\phi) \approx 1.39$ |
| Model with external variables | Some sources define ARIMAX as the ARMAX equation; statsmodels SARIMAX and forecasting textbooks use regression with ARIMA errors | Check which model was built before interpreting the coefficient |
| Choosing $d$ | The Box-Jenkins tradition decides from the plot and the ACF; `auto.arima` uses KPSS; many courses recommend ADF | Read KPSS and ADF together; if in doubt, compare the two models with backtesting |
| Manual identification or automatic search? | Classical time series books stress manual identification, the EACF and overfitting checks; modern practice favours automatic search | Treat automatic search as a starting point and verify the result with residual checks and domain knowledge |

**In short:** the sources differ on the MA sign convention, on whether the constant or the mean is estimated, on how the external variable is added, and on which test chooses $d$.

## Simulation: the forecast fan

The simulation generates a 120-month history from the ARIMA model you choose and forecasts 36 months ahead with the true parameters. The red line is the conditional expected value, the bands are the 80% and 95% forecast intervals, and the grey lines are 20 possible futures the same model could produce. The bottom chart shows the ψ weights, that is, the effect of today's shock on the value $j$ steps later.

<!-- sim -->

A few things worth trying:

- **$\phi = 0.6$, $\theta = 0.3$, $d = 0$:** the ψ weights die out quickly, the forecast returns to zero (the process mean) within a few months, and the half-width of the 95% interval stays at 2.95 both 12 and 36 months ahead.
- **Set $d$ to 1:** the ψ weights no longer die out; they converge to $(1+\theta)/(1-\phi) = 3.25$. The half-width of the interval rises to 19.4 at month 12 and 36.8 at month 36; the uncertainty grows without bound with the horizon.
- **With $d = 1$, set the constant $c$ to 0.3:** the forecast drifts upwards along a straight line. In a differenced model a constant means a trend.
- **$d = 2$:** the ψ weights grow linearly and the half-width of the 36-month interval exceeds 750. It is plain to see why twice-differenced models are useless in the long run.
- **$\phi = 0.9$, $\theta = 0.5$, $c = 1$, $d = 0$:** the model of the hand-worked example. The forecast approaches 10 and the half-width of the 95% interval settles at $1.96\sqrt{11.3} = 6.6$.
- **Seasonal part "(0,1,1)₁₂":** a clear jump appears in the ψ weights at step 12 and the forecast repeats last year's pattern. With "(1,0,0)₁₂" the yearly wave fades from year to year in the forecast.
- **Look at the grey paths:** 19 or 20 of the 20 possible futures stay inside the 95% interval at month 36. The red line is smooth, but no real future will be as smooth as it.

**In short:** in a stationary model the forecast returns to the mean and the interval stays bounded; in a differenced model the ψ weights do not die out and the interval grows with the horizon; a seasonal difference carries last year's pattern into the forecast.

## In Python

We ran four experiments: checking the hand-worked ARMA(1,1) forecast example and its ψ weights, showing how statsmodels reports the constant term, comparing the airline model with ETS on the Mauna Loa CO₂ series, and estimating the relation between electricity load and temperature with autocorrelated errors using ordinary regression, regression with ARIMA errors and the ARMAX form.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
import statsmodels.api as sm
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.statespace.sarimax import SARIMAX
from statsmodels.tsa.arima_process import ArmaProcess
from statsmodels.tsa.exponential_smoothing.ets import ETSModel
def fit(model):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        return model.fit()

# 0) The hand-worked ARMA(1,1) example: c=1, φ=0.9, θ=0.5, y_T=13, e_T=2
c, phi, th = 1, 0.9, 0.5
f = [c + phi * 13 + th * 2]
for h in range(2, 4): f.append(c + phi * f[-1])
psi = ArmaProcess([1, -phi], [1, th]).arma2ma(4)
print("0) Forecasts h=1..3:", np.round(f, 3), " long-run mean:", c / (1 - phi))
print("   ψ weights:", psi.round(3), " h-step error variance / σ²:", np.round(np.cumsum(psi ** 2)[:3], 3))

# 1) 600 observations from the same process: statsmodels' 'const' gives the mean, not the constant c
rng = np.random.default_rng(11)
y = ArmaProcess([1, -phi], [1, th]).generate_sample(600, distrvs=rng.standard_normal, burnin=200) + c / (1 - phi)
m = fit(ARIMA(y, order=(1, 0, 1), trend="c"))
print("\n1) ARIMA(1,0,1) estimates: const =", round(m.params[0], 2), " φ =", round(m.params[1], 3), " θ =", round(m.params[2], 3),
      "  → c = const·(1−φ) =", round(m.params[0] * (1 - m.params[1]), 3))

# 2) CO2: airline model SARIMA(0,1,1)(0,1,1)12 versus ETS(A,A,A), last 24 months as test
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()["1975":"2001"]
tr, te = co2[:-24], co2[-24:]
sar = fit(SARIMAX(tr, order=(0, 1, 1), seasonal_order=(0, 1, 1, 12)))
pi = sar.get_forecast(24).summary_frame(alpha=0.05)
ets = ETSModel(tr, error="add", trend="add", seasonal="add", seasonal_periods=12).fit(disp=False)
rmse = lambda f: round(float(np.sqrt(np.mean((te.values - np.asarray(f)) ** 2))), 3)
cov = ((te.values >= pi["mean_ci_lower"].values) & (te.values <= pi["mean_ci_upper"].values)).mean()
print("\n2) CO2 airline model: θ =", round(sar.params["ma.L1"], 3), " Θ =", round(sar.params["ma.S.L12"], 3),
      " AIC =", round(sar.aic, 1))
print("   test RMSE: SARIMA", rmse(pi["mean"]), "  ETS(A,A,A)", rmse(ets.forecast(24)), "  SARIMA 95% interval coverage (%):", round(100 * cov))
lb = sm.stats.acorr_ljungbox(sar.resid[13:], lags=[24], model_df=2)
print("   Ljung-Box Q(24) on residuals, p =", round(float(lb.lb_pvalue.iloc[0]), 3))

# 3) ARIMAX: electricity load and temperature, AR(1) errors
def data(n, r):
    temp = 20 + 8 * np.sin(2 * np.pi * np.arange(n) / 365) + r.normal(0, 3, n)
    u = np.zeros(n); e = r.normal(0, 4, n)
    for t in range(1, n): u[t] = 0.8 * u[t - 1] + e[t]
    return temp, 100 + 2.0 * temp + u
ols_cov = arx_cov = 0; R = 200
for _ in range(R):
    temp, load = data(300, rng)
    o = sm.OLS(load, sm.add_constant(temp)).fit()
    lo, hi = o.conf_int()[1]; ols_cov += lo <= 2 <= hi
    s = fit(SARIMAX(load, exog=temp, order=(1, 0, 0), trend="c"))
    lo, hi = s.conf_int()[1]; arx_cov += lo <= 2 <= hi
temp, load = data(300, rng)
o = sm.OLS(load, sm.add_constant(temp)).fit(); s = fit(SARIMAX(load, exog=temp, order=(1, 0, 0), trend="c"))
X = sm.add_constant(np.column_stack([temp[1:], temp[:-1], load[:-1]])); a = sm.OLS(load[1:], X).fit()
print("\n3) Effect of temperature (true β = 2)")
print("   OLS: β =", round(o.params[1], 3), " SE =", round(o.bse[1], 3), "  regression with ARIMA errors: β =", round(s.params[1], 3), " SE =", round(s.bse[1], 3))
print("   share of 95% CIs covering the true β (200 series): OLS (%)", round(100 * ols_cov / R), "  regression with ARIMA errors (%)", round(100 * arx_cov / R))
print("   ARMAX form: coefficient of x_t =", round(a.params[1], 3), " of x_{t-1} =", round(a.params[2], 3), " of y_{t-1} =", round(a.params[3], 3),
      " long-run effect =", round((a.params[1] + a.params[2]) / (1 - a.params[3]), 3))
```

Output:

```
0) Forecasts h=1..3: [13.7   13.33  12.997]  long-run mean: 10.000000000000002
   ψ weights: [1.    1.4   1.26  1.134]  h-step error variance / σ²: [1.    2.96  4.548]

1) ARIMA(1,0,1) estimates: const = 10.02  φ = 0.861  θ = 0.532   → c = const·(1−φ) = 1.388

2) CO2 airline model: θ = -0.379  Θ = -0.863  AIC = 108.5
   test RMSE: SARIMA 0.438   ETS(A,A,A) 0.4   SARIMA 95% interval coverage (%): 100
   Ljung-Box Q(24) on residuals, p = 0.794

3) Effect of temperature (true β = 2)
   OLS: β = 2.246  SE = 0.052   regression with ARIMA errors: β = 2.049  SE = 0.064
   share of 95% CIs covering the true β (200 series): OLS (%) 53   regression with ARIMA errors (%) 94
   ARMAX form: coefficient of x_t = 2.038  of x_{t-1} = -1.352  of y_{t-1} = 0.701  long-run effect = 2.292
```

What the results show:

- **The hand-worked example:** the forecasts are 13.7, 13.33, 13.0 and the long-run mean is 10. The ψ weights are 1, 1.4, 1.26, 1.134 and the error variance at 1, 2 and 3 steps is 1, 2.96 and 4.55 times $\sigma^2$. These match the values found by hand.
- **Constant versus mean:** fitting ARIMA(1,0,1) to 600 observations from the same process, statsmodels reports `const = 10.02`. This is the process mean; the constant in the equation is $c = 10.02 \cdot (1 - 0.861) = 1.39$ (the true value is 1; the gap comes from the estimation error in $\phi$).
- **CO₂ airline model:** $\theta = -0.38$, $\Theta = -0.86$. The test error is 0.44 ppm, very close to the 0.40 ppm of ETS(A,A,A); the 95% interval covers all 24 months and the residuals pass the Ljung-Box test ($p = 0.79$). Two different model families give almost the same performance on the same series.
- **Regression with ARIMA errors:** the coefficient of ordinary regression is 2.25 and that of regression with ARIMA errors 2.05 (true value 2). The real difference is in the standard error: over 200 series the 95% confidence interval of ordinary regression covers the true value only 53% of the time, that of regression with ARIMA errors 94%. Because ordinary regression does not know about the autocorrelation of the errors, its standard error shows less than half of the true uncertainty.
- **ARMAX form:** on the same data, using today's and yesterday's temperature and yesterday's load as regressors gives coefficients of 2.04, −1.35 and 0.70. The 2.04 on its own is not "the effect of temperature"; the long-run effect is $(2.04 - 1.35)/(1 - 0.70) = 2.29$, close to the true value (2). In ARMAX the coefficients must be interpreted together.

**In short:** the hand calculations match the library; statsmodels reports the mean instead of the constant; on CO₂ the airline model is as good as ETS; with autocorrelated errors the confidence intervals of ordinary regression mislead while regression with ARIMA errors gives the right coverage, and ARMAX coefficients must be read together.

## Common problems and how to fix them

**The model does not converge or the coefficients come out at the boundary.** If the AR coefficient is close to 1 or the MA coefficient close to −1, the series has probably been differenced wrongly: AR ≈ 1 points to a missing difference, MA ≈ −1 to an extra one. Fix: increase or decrease $d$ by one and refit the model.

**The AR and MA coefficients cancel each other out.** If $\phi \approx -\theta$ in an ARMA(1,1), the polynomials share a root and the model is really white noise; the coefficients' standard errors also come out very large. Fix: build a simpler model; this is the typical sign of **overparameterisation**.

**SARIMA with a long season is very slow.** For periods such as $m = 52$ or $m = 168$ the state vector becomes very large. Fix: add the season as a few pairs of Fourier terms as external variables and fit a short ARIMA to the error.

**The forecasts quickly turn into a flat line.** In a stationary ARMA this is natural: the best forecast of the distant future is the mean. Fix: if there really is a trend, model it with $d = 1$ and a constant or with a trend variable; otherwise accept this result, as making the model more complex does not improve distant forecasts.

**The test performance of a model with external variables is too good to be true.** The actual future values of $x$ may have been used in the evaluation. Fix: use the values that would have been known at the time (for example weather forecasts) in the evaluation, or forecast $x$ with a model too and evaluate the chain.

**statsmodels prints many warnings.** "Non-stationary starting parameters" and convergence warnings can show that the starting values were poor. Fix: check the result (`mle_retvals`), try different starting values or `method="innovations_mle"`; if the warnings persist, the model is too complex.

**In short:** fix the differencing when coefficients hit the boundary, simplify the model when coefficients cancel, use Fourier terms for long seasons, accept a flat forecast as the nature of a stationary model, and do not use the actual future values of external variables in evaluation.

## Test yourself

<details><summary>1. In an AR(1) model $c = 4$, $\phi = 0.6$ and the last observation is 15. What are the one- and two-step-ahead forecasts? What is the long-run forecast?</summary>

$\hat y_{T+1} = 4 + 0.6 \cdot 15 = 13$, $\hat y_{T+2} = 4 + 0.6 \cdot 13 = 11.8$. The long-run forecast is the mean: $4 / 0.4 = 10$.
</details>

<details><summary>2. In an MA(1) model $\theta = 0.5$, the constant is 20 and the last residual is 4. What are the one-, two- and three-step-ahead forecasts?</summary>

$\hat y_{T+1} = 20 + 0.5 \cdot 4 = 22$. For two and three steps the future shocks are unknown and taken as zero, so the forecast returns to the mean, 20. The forecasts of an MA($q$) model equal the mean after $q$ steps.
</details>

<details><summary>3. In an ARMA(1,1) $\phi = 0.5$ and $\theta = 0.3$. What are the first four ψ weights? The 3-step-ahead error variance is how many times $\sigma^2$?</summary>

$\psi_0 = 1$, $\psi_1 = 0.5 + 0.3 = 0.8$, $\psi_2 = 0.4$, $\psi_3 = 0.2$. The 3-step-ahead error variance is $(1 + 0.64 + 0.16)\sigma^2 = 1.8\sigma^2$.
</details>

<details><summary>4. For a random walk (ARIMA(0,1,0)), what is the half-width of the 95% forecast interval 1, 4 and 9 steps ahead ($\sigma = 2$)?</summary>

All ψ weights are 1; the $h$-step-ahead variance is $h\sigma^2$. The half-widths are $1.96 \cdot 2 \cdot \sqrt h$: 3.92, 7.84, 11.76. The uncertainty grows with $\sqrt h$.
</details>

<details><summary>5. In a SARIMA(0,0,1)(0,0,1)₁₂ model $\theta = 0.4$ and $\Theta = 0.5$. At which lags are there non-zero MA terms and what are their coefficients?</summary>

$(1 + 0.4B)(1 + 0.5B^{12}) = 1 + 0.4B + 0.5B^{12} + 0.2B^{13}$. There are terms at lags 1, 12 and 13; the coefficient of lag 13 is $0.4 \cdot 0.5 = 0.2$.
</details>

<details><summary>6. In an ARMAX model $y_t = 10 + 3x_t + 0.4y_{t-1} + \varepsilon_t$. If $x$ rises permanently by 1 unit, by how much does $y$ rise in the long run?</summary>

The long-run effect is $3/(1 - 0.4) = 5$ units. In the first period it is 3 units, then each period an extra rise of 40% of the previous one follows: 3 + 1.2 + 0.48 + … = 5.
</details>

<details><summary>7. Can the AIC values of an ARIMA(2,1,1) and an ARIMA(1,0,1) model be compared? Why?</summary>

No. One is fitted to the differenced series and the other to the original series; the likelihoods belong to different data. First $d$ is chosen with unit root tests, then models with the same $d$ are compared with AIC. To choose between different values of $d$, use backtesting.
</details>

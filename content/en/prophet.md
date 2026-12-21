## Why does this topic exist?

Imagine a company that holds hundreds of daily series: the sales of each store, the visitors of each app screen, the orders of each region. Choosing ARIMA orders and inspecting residuals one by one for each of these series is hard for an analyst who is not a time series specialist. Business series also often contain structures that ARIMA does not handle directly: weekly and yearly seasonality at the same time, holidays that fall on a different date every year, missing days, and a growth rate that changes after a campaign.

**Prophet** is a model published in 2017 by Sean Taylor and Benjamin Letham at Facebook (now Meta), designed to forecast such series "at scale". Its core idea is to treat the series as a **curve-fitting** problem: it explains the observations as a function of time, written as the sum of trend, seasonality and holiday effects. Because the meaning of each part is clear, an analyst can add knowledge such as "growth may slow down on this date" or "treat Eid days separately" without going into statistical details.

This page explains the mathematical definition of each Prophet component, the prior distributions with which the parameters are estimated, how forecast intervals are produced, and in which assumptions the model differs from [ARIMA](#arima) and [exponential smoothing](#smoothing). This difference also explains on which series Prophet works well and on which it works badly.

**In short:** Prophet is an interpretable and tunable curve-fitting model that explains a series as a function of time through the sum of trend, seasonal and holiday effects.

## The overall structure of the model

Prophet's basic equation writes an observation as the sum of three components and an error term:

$$y(t) = g(t) + s(t) + h(t) + \varepsilon_t$$

**Terms:**
- $y(t)$: the observation at time $t$, for example the number of orders on a day.
- $g(t)$: the **trend** component; the long-term, non-periodic change of the series.
- $s(t)$: the **seasonality** component; regularly repeating patterns such as weekly or yearly ones.
- $h(t)$: the **holiday (special day) effect**; deviations tied to specific calendar days that arrive at irregular intervals.
- $\varepsilon_t$: the part the model cannot explain. Prophet assumes it is a normally distributed error with mean zero and variance $\sigma^2$, **independent** from day to day.

This structure belongs to the family known in statistics as the **generalized additive model** (GAM): the response is modelled as the sum of separate flexible functions of the explanatory variables. In Prophet the only explanatory variable is time, but time passes through three different functions.

The most important point that separates Prophet from ARIMA is that **the past values of the series do not appear on the right-hand side of the equation**. ARIMA explains today's value with yesterday's value and past shocks; Prophet produces today's value only from the calendar, that is, from the answers to "what is the date today, which day of the week, is it a holiday". This choice gives the model two advantages: missing days cause no trouble, because each observation enters the model on its own with its own date; and the components can be plotted and interpreted separately. The price is this: if the series has short-term persistence (a high value today tends to be followed by a high value tomorrow), Prophet cannot use that information. In the experiments at the end of this page we will measure how large this price is.

For series whose seasonal effect grows with the level, the **multiplicative** form can be used:

$$y(t) = g(t)\,\bigl(1 + s(t) + h(t)\bigr) + \varepsilon_t$$

**Terms:**
- $g(t)$: the trend again; here it also sets the scale of the seasonal and holiday effects.
- $s(t)$, $h(t)$: no longer absolute but interpreted as a **proportion** of the trend. For example $s(t) = 0.1$ means the value is 10% above the trend on that day.

In Prophet's Stan code the two forms are combined in one equation: each component is marked as either additive or multiplicative, and the prediction is computed as $g(t)\,(1 + X_m\beta) + X_a\beta$, where $X_m$ and $X_a$ are the feature columns of the multiplicative and additive components.

**In short:** Prophet is an additive regression model; its only input is the calendar and it does not use the past values of the series. This gives it flexibility and interpretability, but it prevents it from seeing short-term persistence.

## Trend: piecewise linear growth

The growth rate of a business series changes over time: it speeds up when the company enters a new market and slows down when a competitor appears. Prophet models this behaviour with a **piecewise linear** trend. The trend consists of a series of line segments whose slope changes on certain dates; the dates where the slope changes are called **changepoints**.

Let the changepoints be $s_1 < s_2 < \dots < s_S$. For each $t$, an indicator vector is defined that shows which changepoints have occurred before $t$: $a_j(t) = 1$ if $t \ge s_j$, otherwise $0$. The trend is written as:

$$g(t) = \bigl(k + \mathbf{a}(t)^\top \boldsymbol{\delta}\bigr)\,t + \bigl(m + \mathbf{a}(t)^\top \boldsymbol{\gamma}\bigr)$$

**Terms:**
- $k$: the initial growth rate, that is, the slope of the first line segment.
- $m$: the initial offset, that is, the value of the first line at $t = 0$.
- $\delta_j$: the **change in slope** at the $j$-th changepoint. The slope at time $t$ is the sum of all changes up to that moment: $k + \sum_{j:\,s_j \le t} \delta_j$.
- $\gamma_j$: the correction to the offset; it is needed so that the line does not break when the slope changes.
- $\mathbf{a}(t)$: the 0/1 vector showing which changepoints have been passed by time $t$.

Why is $\gamma_j$ needed and what does it equal? When the slope changes by $\delta_j$ at $s_j$ and the offset stays the same, the line jumps by $\delta_j s_j$ at $s_j$. For the trend to be continuous, this jump must be undone by the offset term: at $s_j$ the new and old lines must give the same value, that is, $(k + \delta_j)s_j + (m + \gamma_j) = k s_j + m$. This equality gives:

$$\gamma_j = -s_j\,\delta_j$$

**Terms:**
- $s_j$: the time of the $j$-th changepoint.
- $\delta_j$: the slope change at that point; $\gamma_j$ is the equal and opposite correction to the offset.

Placing this expression in the trend formula gives a simpler form:

$$g(t) = k\,t + m + \sum_{j=1}^{S} \delta_j\,(t - s_j)_+$$

**Terms:**
- $(t - s_j)_+ = \max(0,\; t - s_j)$: the **hinge function**; zero before $s_j$, increasing linearly after it.
- $\delta_j$: the coefficient of each hinge; a hinge can be pictured as the elbow of a bent rod.

This form shows that Prophet's trend is in fact an ordinary linear regression: the explanatory variables are $1$, $t$ and one hinge column for each changepoint. It is the same idea as the piecewise (spline) regression used in [nonparametric regression](#nonparametrik-regresyon).

**Worked example.** Consider the weekly number of new members of a language learning app. At the start there is an increase of $k = 40$ members per week and $m = 500$ members join in the first week. In week 6 the free trial campaign ends and the growth rate falls by $\delta = -25$. So $\gamma = -6 \times (-25) = 150$.

- Week 4 (before the change): $g(4) = 40 \times 4 + 500 = 660$.
- Week 6 (moment of change): $g(6) = (40 - 25) \times 6 + (500 + 150) = 90 + 650 = 740$. The old line gives the same value: $40 \times 6 + 500 = 740$; the trend has not broken.
- Week 9: $g(9) = 15 \times 9 + 650 = 785$. The hinge form gives the same result: $40 \times 9 + 500 - 25 \times (9 - 6) = 860 - 75 = 785$.

How are the changepoint locations set? The analyst can supply known dates (a price change, a regulation). Otherwise Prophet places 25 candidates (`n_changepoints = 25`) at equal intervals in the first 80% of the history (`changepoint_range = 0.8`). No candidates are placed in the last 20% because estimating a slope change at the very end of the series from very little data makes the slope carried into the future unstable. This choice also has a cost: a break that happens in the last part of the series is not seen. We will measure this cost on the CO₂ series in the Python experiment.

The growth of some series approaches a natural upper limit; for example, the number of internet users in a country cannot exceed the population. For such cases Prophet offers **saturating (logistic) growth**:

$$g(t) = \frac{C(t)}{1 + \exp\!\Bigl(-\bigl(k + \mathbf{a}(t)^\top\boldsymbol\delta\bigr)\bigl(t - (m + \mathbf{a}(t)^\top\boldsymbol\gamma)\bigr)\Bigr)}$$

**Terms:**
- $C(t)$: the **carrying capacity** (`cap`); the upper limit the series can approach. It may change over time and is supplied by the analyst.
- $k + \mathbf{a}(t)^\top\boldsymbol\delta$: the growth rate; it changes at changepoints as in the linear trend.
- $m + \mathbf{a}(t)^\top\boldsymbol\gamma$: the time of the midpoint of the curve (the moment of fastest growth). In the logistic case $\gamma_j$ is found from the continuity condition with a more complicated formula.

**In short:** Prophet's linear trend is a continuous bent line whose slope changes on certain dates; mathematically it is a linear regression built from $1$, $t$ and hinge columns.

## The Laplace prior: why do most changepoints stay at zero?

If we give a free slope change to all 25 candidate changepoints, the trend starts to follow the noise and overfitting appears. Prophet prevents this by putting a **Laplace prior** on each $\delta_j$:

$$\delta_j \sim \text{Laplace}(0,\, \tau), \qquad p(\delta_j) = \frac{1}{2\tau}\,\exp\!\left(-\frac{|\delta_j|}{\tau}\right)$$

**Terms:**
- $\tau$: **changepoint_prior_scale**; the scale of the prior. A small $\tau$ is a strong belief that the slope changes should be close to zero. Its default value is $0.05$.
- $|\delta_j|$: the absolute value of the slope change; the density has a sharp peak at zero and decreases exponentially on both sides.

The effect of this prior is clearest when the parameters are estimated by maximum a posteriori (MAP). If the observation error is normal, the negative logarithm of the posterior takes the following form once constants are dropped:

$$-\log p(\boldsymbol\beta, \boldsymbol\delta \mid \mathbf y) = \frac{1}{2\sigma^2}\sum_{t}\bigl(y_t - \hat y_t\bigr)^2 + \frac{1}{\tau}\sum_{j}|\delta_j| + \dots$$

**Terms:**
- $\hat y_t$: the model's fit at time $t$ (trend + season + holiday).
- $\sigma$: the standard deviation of the observation error.
- "$\dots$": terms from the priors of the other parameters (seasonal coefficients, $k$, $m$, $\sigma$).

Multiplying this expression by $\sigma^2$, we see that a penalty of the form $\lambda \sum |\delta_j|$ has been added to the sum of squared errors, with $\lambda = \sigma^2 / \tau$. This is exactly the [lasso](#regularization) penalty. The known property of the lasso is that it sets some coefficients exactly to zero; in Prophet this means that most of the 25 candidates do not change the slope and only the few that are really needed stay active.

We can see why the Laplace prior produces sparsity by comparing it with a normal (Gaussian) prior. Let us set the scales so that the two penalties are equal at $\delta = 0.1$ ($\tau = 0.05$):

| $\delta$ | Laplace penalty $\lvert\delta\rvert/\tau$ | Gaussian penalty $\delta^2/(2\tau^2)$ |
|---|---|---|
| 0.1 | 2.0 | 2.0 |
| 0.01 | 0.2 | 0.02 |
| 0.001 | 0.02 | 0.0002 |

The Gaussian penalty is almost zero for small values; it therefore leaves a small slope change "for free", and all candidates take small but non-zero values. The Laplace penalty keeps growing at the same rate (with slope $1/\tau$) even close to zero. For a $\delta_j$ to be non-zero, the gain the data provides in squared error must exceed this constant slope; candidates that cannot exceed it stay at zero.

One detail: $\tau$ has no unit, because Prophet scales the series before estimation. With the default `scaling = "absmax"` the $y$ values are divided by the largest absolute value in the training data and the time axis is compressed into $[0, 1]$. So the same $\tau$ means similar flexibility whether the orders are in the hundreds or in the millions. Prophet's default optimizer (L-BFGS) does not produce exact zeros as the lasso does; unnecessary candidates take values very close to, but not exactly, zero. The sparsity effect is still the same.

**In short:** The Laplace prior on the slope changes turns into a lasso penalty in MAP estimation; as a result most candidates stay at zero and the trend bends only where the data really requires it. `changepoint_prior_scale` is the inverse of this penalty.

## Seasonality: Fourier series

A seasonal pattern is a function that repeats with a given period $P$ ($P = 7$ days for weekly, $P = 365.25$ days for yearly). Prophet approximates this function as a sum of sines and cosines, that is, with a **Fourier series**:

$$s(t) = \sum_{n=1}^{N}\left[a_n \cos\!\left(\frac{2\pi n t}{P}\right) + b_n \sin\!\left(\frac{2\pi n t}{P}\right)\right]$$

**Terms:**
- $P$: the period, in days.
- $N$: the **Fourier order**; how many harmonics are used. The $n = 1$ term is the fundamental wave that oscillates once per period, $n = 2$ oscillates twice and $n = 3$ three times.
- $a_n$, $b_n$: the cosine and sine coefficients of each harmonic. They are estimated by regression and get the prior $\boldsymbol\beta \sim \mathcal N(0, \sigma_s^2)$, where $\sigma_s$ is the **seasonality_prior_scale** parameter (default 10).

Why sine and cosine together? The amplitude and phase (the location of the peak) of a single harmonic are unknown. The form $A\cos(2\pi n t/P - \varphi)$ contains these two unknowns non-linearly; but written as $a_n \cos(\cdot) + b_n\sin(\cdot)$ through a trigonometric identity, the coefficients become linear. The amplitude is recovered as $A = \sqrt{a_n^2 + b_n^2}$ and the phase as $\varphi = \operatorname{atan2}(b_n, a_n)$. Cryer and Chan present this approach under the name **cosine trends**.

**Worked example.** Let the daily entries of a gym have a weekly pattern, and suppose $N = 1$, $a_1 = 30$, $b_1 = 40$ have been estimated. The amplitude is $\sqrt{30^2 + 40^2} = 50$ people; the busiest day is about 50 people above the average and the quietest about 50 below. The values are:

- $t = 0$: $s(0) = 30 \times 1 + 40 \times 0 = 30$.
- $t = 1$: $s(1) = 30 \cos(2\pi/7) + 40 \sin(2\pi/7) = 30 \times 0.623 + 40 \times 0.782 = 49.98$.
- $t = 4$: $s(4) = 30 \times (-0.901) + 40 \times (-0.434) = -44.38$.

The peak is at $t = 7 \times \operatorname{atan2}(40, 30) / 2\pi \approx 1.03$ days, and the average over the seven days is exactly zero. This shows that the seasonal component does not change the level; it only redistributes it between the days.

How is $N$ chosen? As $N$ grows, the pattern can make sharper turns, but $2N$ parameters are estimated and the risk of overfitting grows. Prophet's defaults are $N = 10$ for yearly seasonality (20 parameters) and $N = 3$ for weekly seasonality (6 parameters).

The weekly choice $N = 3$ has an interesting theoretical consequence. In daily data the weekly period is observed at only 7 distinct points, and a 7-point pattern can contain at most 3 distinct harmonics (the $n = 4$ harmonic sampled at 7 points gives the same values as the $n = 3$ harmonic; this is called **aliasing**). Therefore $N = 3$ Fourier terms (6 columns) give exactly the same fit as 6 day-of-week dummy variables. In the Python experiment we will see that the largest difference between the two fits is of order $10^{-13}$, i.e. rounding error. The real advantage of the Fourier form appears for long periods such as the year: instead of 365 dummies, a smooth pattern is estimated with 20 parameters. We will return to the theory of Fourier analysis on the [signal processing](#sinyal) page.

**In short:** Prophet models seasonality as a linear combination of sines and cosines; the order $N$ sets the flexibility. Weekly $N = 3$ is equivalent to day dummies; for yearly seasonality it gives a smooth curve with few parameters.

## Holidays and special days

The effect of some days is not periodic. Eid al-Fitr and Eid al-Adha follow the Hijri calendar, so they move about 11 days earlier every year; yearly Fourier seasonality cannot capture this shift. Black Friday, election days or a match day are similarly irregular. Prophet models these effects with the **holiday component**:

$$h(t) = \mathbf Z(t)\,\boldsymbol\kappa, \qquad \kappa_i \sim \mathcal N(0,\, \nu^2)$$

**Terms:**
- $Z_i(t)$: an indicator that is 1 if day $t$ falls on the $i$-th holiday (or on a specific day in the holiday's window), 0 otherwise.
- $\kappa_i$: the effect of that holiday; for example $-60$ means orders drop by 60 on that day.
- $\nu$: **holidays_prior_scale** (default 10); the prior on how large the holiday effects can be.

Holidays are supplied as a table: the holiday name, its dates and an optional window (`lower_window`, `upper_window`). The window says that the days before and after the holiday are affected too; for example `lower_window = -1` adds the eve of the holiday. Prophet opens a separate column for each day in the window, so the eve and the first day of the holiday can get different coefficients. The days of a multi-day holiday that share the same name (for example the three days of Eid al-Fitr) share a single coefficient. For national holidays, `add_country_holidays("TR")` adds the ready-made list.

A holiday effect is estimated from little data, because each holiday appears only a few times a year. The prior matters here: it pulls the coefficient of a holiday with little data towards zero and prevents the effect of a single unusual day from being exaggerated.

**In short:** The holiday component models irregular effects tied to specific dates with indicator variables; for days that shift every year, such as the Eid holidays in Turkey, it does what yearly seasonality cannot.

## Extra regressors

Variables that affect the series and cannot be known from the calendar can also be added to the model: campaign days, air temperature, price. Each variable added with `add_regressor` enters the model as a linear term:

$$y(t) = g(t) + s(t) + h(t) + \sum_{r} \beta_r\, x_r(t) + \varepsilon_t$$

**Terms:**
- $x_r(t)$: the value of the $r$-th extra variable at time $t$.
- $\beta_r$: the effect of that variable; it is estimated with a normal prior (set with `prior_scale`).
- Non-binary (not 0/1) variables are standardized by default, so the prior scale is not affected by the unit of the variable.

Extra regressors have an important condition: **their values must also be known for the period to be forecast**. Which days next week will have a campaign is known because it is planned; but next week's temperature is not known, it can only be forecast. A model evaluated with realised temperatures is measured with information it will not have in real use, and its performance looks better than it is. This is a type of leakage that we will discuss on the [backtesting](#ts-backtest) page.

An extra regressor is similar to the "regression with ARIMA errors" idea on the [ARIMA page](#arima), with one difference: in Prophet the residuals are assumed independent. If the residuals are autocorrelated, the standard error of the coefficient comes out too small; on the ARIMA page we saw that in ordinary regression the 95% confidence interval covered the true value only 53% of the time.

**In short:** Extra regressors add known external effects as linear terms; but their future values must also be known, otherwise the evaluation is misleading.

## How are the parameters estimated?

Prophet writes the model in the probabilistic programming language **Stan**. All parameters get prior distributions:

| Parameter | Prior | Meaning |
|---|---|---|
| $k$, $m$ | $\mathcal N(0, 5)$ | initial slope and offset (very wide on scaled data) |
| $\delta_j$ | $\text{Laplace}(0, \tau)$ | slope changes |
| $\boldsymbol\beta$ | $\mathcal N(0, \sigma_s^2)$ | seasonal, holiday and extra regressor coefficients |
| $\sigma$ | half-normal, scale 0.5 | standard deviation of the observation error |

By default Prophet finds the **mode** of the posterior (MAP) with the L-BFGS algorithm. This is the same as solving a penalized regression and takes seconds. If the `mcmc_samples` parameter is set above zero, Stan draws samples from the posterior with Hamiltonian Monte Carlo; this is slow, but it also adds the uncertainty of the seasonal coefficients to the forecast intervals.

**In short:** Prophet is a Bayesian regression; by default it finds the most probable parameters penalized by the priors, and on request it samples from the full posterior.

## Where do the forecast intervals come from?

The uncertainty about the future has two sources: the observation noise $\sigma$ and how the trend will change in the future. For the second, Prophet makes a simple assumption: **in the future there will be slope changes with the same frequency and size as in the past.**

This assumption is applied as follows. In the history (in scaled time, on $[0, 1]$) there were $S$ candidate changepoints. In the forecast period $(1, T]$, the number of new changepoints is drawn from a Poisson distribution with mean $S(T - 1)$ and their locations are spread randomly over this interval. The slope change of each new point comes from a $\text{Laplace}(0, \hat\lambda)$ distribution, where $\hat\lambda$ is the mean absolute value of the slope changes estimated in the history:

$$\hat\lambda = \frac{1}{S}\sum_{j=1}^{S} |\delta_j|$$

**Terms:**
- $S$: the number of candidate changepoints (default 25).
- $T$: the end of the forecast horizon in scaled time; $T - 1$ is the length of the forecast period relative to the history.
- $\hat\lambda$: the maximum likelihood estimate of the Laplace scale, that is, the mean of the absolute values.

This is repeated 1000 times (`uncertainty_samples`), observation noise is added to each path, and the 10th and 90th percentiles of the paths give the default 80% interval (`interval_width = 0.8`). For example, when forecasting 92 days ahead from a history of 1003 days, each path gets on average $25 \times 92/1003 \approx 2.3$ new changepoints.

This method has two consequences. First, if the trend changed often and strongly in the past, the interval widens quickly; this is why intervals also widen when `changepoint_prior_scale` is increased. Second, the interval assumes that observation errors are independent. If the series has short-term autocorrelation, the errors accumulate and real values fall outside the interval more often than expected.

**In short:** Prophet's intervals come from a simulation that adds random slope changes to the future at the past rate; it assumes that past trend changes represent the future and that the errors are independent.

## When does Prophet work and when does it not?

There is a picture that follows directly from the model's structure. Prophet is strong on these series: daily or hourly business series, more than one seasonality (weekly and yearly together), holidays and campaigns with known effects, missing days and occasional outliers, and situations where the growth rate changes a few times and interpreting those changes matters. Because the components can be plotted separately, it is also easy to explain to business units.

The situations where it is weak, and their fixes, are the following:

- **Short-term persistence.** In series where today strongly follows yesterday, such as air pollution, stock levels or demand, Prophet cannot use yesterday's value. The residuals carry strong autocorrelation, and the one-day forecast is clearly worse than a simple AR model that uses yesterday's value. *How to fix it:* fit an AR or ARIMA model to Prophet's residuals and add its forecast at short horizons; or choose a model that uses lagged values of the series ([ARIMA](#arima), [machine learning for time series](#ts-ml), or NeuralProphet, a descendant of Prophet that adds lagged terms).
- **Random walk.** For series such as exchange rates and stock prices, the best forecast is often the last value. Prophet treats past random swings as trend and carries them into the future. *How to fix it:* first understand the structure of the series with [stationarity tests](#duraganlik); if it looks like a random walk, use the naive forecast as a benchmark and do not use a model that cannot beat it.
- **A break in the last part of the history.** Because of the default `changepoint_range = 0.8`, a slope change in the last 20% is not seen and the old slope is carried into the future. *How to fix it:* raise `changepoint_range` to between 0.9 and 0.95, or give the known break date with `changepoints`; validate the choice with [backtesting](#ts-backtest).
- **Short series.** In a daily series shorter than two years, yearly seasonality and trend cannot be separated; the model may take the yearly wave for a trend break. *How to fix it:* turn off yearly seasonality or lower the Fourier order, and if possible use information from similar series.
- **Wrong intervals.** If the residuals are autocorrelated, the intervals are too narrow. *How to fix it:* look at the residual ACF and the [Ljung-Box test](#acf-pacf); measure the real coverage of the intervals with backtesting.

Hyndman and Athanasopoulos's textbook presents Prophet as a nonlinear regression with changepoints and notes that it is usually not more accurate than exponential smoothing or ARIMA. The theoretical reason is the first point above: ETS and ARIMA are **dynamic** models that use states or lags and keep learning from the latest observations; Prophet is a **deterministic** function of time and can react to the latest observations only through trend breaks.

**In short:** Prophet is a good and interpretable model for business series with strong calendar structure; if the series depends strongly on its own past or looks like a random walk, it falls behind dynamic models.

## Where do the sources differ?

| Topic | Taylor and Letham (2018) | Prophet documentation | Hyndman and Athanasopoulos (FPP3) | Cryer and Chan; Murphy |
|---|---|---|---|---|
| Positioning of the model | A "curve-fitting" approach to forecasting at scale with the analyst in the loop | Usage-focused: defaults and tuning parameters | A nonlinear regression with changepoints and Fourier terms | Cryer and Chan present deterministic trend and cosine trend models; Murphy frames the same structure as a generalized additive model |
| Accuracy claim | Shows it can compete with automatic ARIMA and ETS on Facebook event data | Recommends measuring accuracy with cross-validation | Notes that it is usually not more accurate than ETS or ARIMA | Stresses that residual autocorrelation must always be checked in deterministic trend models |
| Sparsity | Presents the Laplace prior as changepoint selection | Describes it as the `changepoint_prior_scale` setting | Does not go into detail | Murphy derives that MAP estimation with a Laplace prior is the same as the lasso |
| Uncertainty | Simulates future changepoints at the past rate | States that intervals by default include only trend and noise uncertainty, and that seasonal uncertainty needs MCMC | Shows that the intervals are often narrow | In ARIMA, intervals are derived analytically from the model |

The experiments on this page support both sides: on the order series with strong calendar structure, Prophet recovers the components almost exactly; on the CO₂, air pollution and exchange rate series it falls behind dynamic models or the naive forecast.

## Simulation: changepoints and the Laplace prior

<!-- sim -->

A few things worth trying:

- With the default settings (one break, $\tau = 0.05$), 7 of the 25 candidates change the slope and the coloured lines gather around day 150. The MAE of the 56-day forecast is 3.4; the naive forecast that repeats last week has 23.2, because the naive forecast does not know the trend.
- Pull $\tau$ to the smallest value (0.001): no candidate changes the slope, the trend becomes a single line, the forecast error rises to 27.1 and the lag-1 autocorrelation of the residuals rises to 0.85. This high residual autocorrelation is a sign that the model has missed a structure.
- Raise $\tau$ to the largest value (1): 22 of the 25 candidates become active and the trend starts to wiggle. On this series the forecast error is still 3.4, but the interval widens.
- Choose the "late break" scenario: the break is at day 250, outside the first 80% where the candidates are. The forecast MAE is 21.5 and only 3.6% of the real future falls inside the interval. Raising `changepoint_range` to 0.95 brings the MAE down to 7.6; also raising $\tau$ to 0.32 ($\log_{10}\tau = -0.5$) brings the MAE to 3.7 and the coverage to 75%.
- In the "strong autocorrelation" scenario there is no trend, but today's value depends on yesterday's. Prophet tries to explain this dependence with trend breaks, the residual autocorrelation stays at 0.84, and the 56-day forecast is even worse than repeating last week (11.0 against 8.8).
- Lower the weekly Fourier order to 0: the weekly pattern moves into the residuals and the MAE rises from 3.4 to 6.0.

## In Python

We ran five experiments. The first confirms that $N = 3$ Fourier terms for weekly seasonality give the same fit as day dummies. In the second we generate a three-year food order series with known components and measure how accurately Prophet recovers the trend, the weekly pattern, the Eid effects and the promotion regressor, and how `changepoint_prior_scale` affects the forecast. The third and fourth experiments forecast two series on which Prophet is weak (air pollution with strong autocorrelation and an exchange rate following a random walk) from several origins. The last one compares Prophet with SARIMA and ETS on the CO₂ series used on earlier pages, with the same split.

```python
import warnings, logging
import numpy as np, pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.statespace.sarimax import SARIMAX
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from statsmodels.stats.diagnostic import acorr_ljungbox
from prophet import Prophet
import holidays
warnings.filterwarnings("ignore"); logging.getLogger("cmdstanpy").disabled = True
pd.set_option("display.width", 120)

# 1) For weekly seasonality, N = 3 Fourier terms give the same fit as day-of-week dummies
rng = np.random.default_rng(0); t = np.arange(70)
y = np.array([5, 1, -3, 2, 8, 9, -4])[t % 7] + rng.normal(0, 1, 70)
F = np.column_stack([np.ones(70)] + [f(2 * np.pi * n * t / 7) for n in (1, 2, 3) for f in (np.cos, np.sin)])
D = np.column_stack([np.ones(70)] + [(t % 7 == j).astype(float) for j in range(1, 7)])
diff = np.abs(F @ np.linalg.lstsq(F, y, rcond=None)[0] - D @ np.linalg.lstsq(D, y, rcond=None)[0]).max()
print("1) Largest difference between the Fourier (N = 3) and day-dummy fits:", f"{diff:.1e}")

# 2) Food delivery app: a 3-year daily series generated from known components
rng = np.random.default_rng(6)
ds = pd.date_range("2022-01-01", "2024-12-31", freq="D"); n = len(ds); g = np.arange(n)
brk = g[ds == "2023-06-01"][0]
trend = 200 + 0.15 * g + 0.25 * np.maximum(0, g - brk)               # slope rises from 0.15 to 0.40
week = np.array([-20, -10, -5, 0, 25, 40, -30])[ds.dayofweek]        # Mon ... Sun
year = 25 * np.cos(2 * np.pi * (ds.dayofyear - 15) / 365.25)
tr_hol = holidays.TR(years=[2022, 2023, 2024])
eid = np.array([any(b in tr_hol.get(d, "") for b in ("Ramazan", "Kurban")) for d in ds.date])   # Eid al-Fitr and Eid al-Adha
promo = (rng.random(n) < 0.05).astype(float)
y = trend + week + year - 60 * eid + 80 * promo + rng.normal(0, 15, n)
df = pd.DataFrame({"ds": ds, "y": y, "promo": promo})
train, test = df[df.ds < "2024-10-01"], df[df.ds >= "2024-10-01"]

rows = []
for tau in [0.001, 0.01, 0.05, 0.5]:
    m = Prophet(changepoint_prior_scale=tau)
    m.add_country_holidays("TR"); m.add_regressor("promo"); m.fit(train)
    np.random.seed(1); f = m.predict(test); fa = m.predict(train)   # intervals come from sampling
    slope = lambda a, b: (fa.trend.values[b] - fa.trend.values[a]) / (b - a)
    cov = np.mean((test.y.values >= f.yhat_lower.values) & (test.y.values <= f.yhat_upper.values))
    rows.append([tau, round(slope(0, 180), 3), round(slope(len(fa) - 181, len(fa) - 1), 3),
                  round(np.mean(np.abs(test.y.values - f.yhat.values)), 2), round(100 * cov, 1)])
    if tau == 0.05: m05, fa05 = m, fa
print("\n2) Trend and forecast by changepoint_prior_scale (τ) (true slope: 0.15 then 0.40; noise σ = 15)")
print(pd.DataFrame(rows, columns=["τ", "slope early 2022", "slope 2024", "test MAE", "80% interval coverage"]).to_string(index=False))

d = m05.params["delta"][0]; j = np.argmax(np.abs(d))
print("\n   largest slope change at τ = 0.05:", m05.changepoints.iloc[j].date(), " (true break 2023-06-01)")
days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
wk = fa05.groupby(fa05.ds.dt.dayofweek).weekly.mean().round(1)
print(pd.DataFrame({"day": days, "true": [-20, -10, -5, 0, 25, 40, -30], "Prophet": wk.values}).set_index("day").T.to_string())
eff = {"Eid al-Fitr": fa05["Eid al-Fitr"].min(), "Eid al-Adha": fa05["Eid al-Adha"].min(),
        "Republic Day": fa05["Republic Day"].min(), "promo day": fa05.loc[train.promo.values == 1, "promo"].mean()}
print(pd.DataFrame({"true": [-60, -60, 0, 80], "Prophet": [round(v, 1) for v in eff.values()]}, index=list(eff)).to_string())
print("   σ estimate:", round(m05.params["sigma_obs"][0, 0] * m05.y_scale, 2), " (true 15)   y scale (max|y|):", round(m05.y_scale, 1))
print("   expected number of new changepoints in the future: 25 × 92/1003 =", round(25 * 92 / 1003, 2))

# 3) PM10 pollution: strong autocorrelation (φ = 0.9) and a weekly pattern, no trend
rng = np.random.default_rng(16); n = 900
ds = pd.date_range("2022-01-01", periods=n, freq="D"); e = np.zeros(n)
for i in range(1, n): e[i] = 0.9 * e[i - 1] + rng.normal(0, 6)
y = 45 + np.array([4, 3, 2, 1, 0, -4, -6])[ds.dayofweek] + e
pm = pd.DataFrame({"ds": ds, "y": y})
X = pd.get_dummies(ds.dayofweek, drop_first=True).astype(float).values
m = Prophet(yearly_seasonality=False).fit(pm[:800]); r = pm.y[:800].values - m.predict(pm[:800]).yhat.values
print("\n3) PM10: lag-1 autocorrelation of Prophet residuals", round(np.corrcoef(r[1:], r[:-1])[0, 1], 3),
      " Ljung-Box Q(10) p =", f"{acorr_ljungbox(r, [10]).lb_pvalue.iloc[0]:.1e}")
err = {h: [[], [], [], []] for h in (1, 7, 30)}
for o in range(600, 870, 30):                       # 9 forecast origins, 30 days ahead from each
    mp = Prophet(yearly_seasonality=False).fit(pm[:o]); fp = mp.predict(pm[o:o + 30]).yhat.values
    res = pm.y.values[:o] - mp.predict(pm[:o]).yhat.values                  # fix: AR(1) on the residuals
    fk = fp + SARIMAX(res, order=(1, 0, 0)).fit(disp=False).forecast(30)
    fa_ = SARIMAX(pm.y.values[:o], exog=X[:o], order=(1, 0, 0), trend="c").fit(disp=False).forecast(30, exog=X[o:o + 30])
    for h in err:
        actual = pm.y[o + h - 1]
        for k, tah in enumerate((fp[h - 1], fk[h - 1], fa_[h - 1], pm.y[o - 1])): err[h][k].append(abs(actual - tah))
print(pd.DataFrame([[h] + [round(np.mean(v), 2) for v in err[h]] for h in err],
                   columns=["horizon (days)", "Prophet", "Prophet + AR(1) on residuals", "AR(1) + day dummies", "yesterday's value"]).to_string(index=False))

# 4) Exchange rate: random walk, 30-day forecasts from 9 origins
rng = np.random.default_rng(26); n = 700
fx = pd.DataFrame({"ds": pd.date_range("2023-01-01", periods=n, freq="D"), "y": 30 + np.cumsum(rng.normal(0, 0.25, n))})
pe, ne = [], []
for o in range(400, 670, 30):
    fp = Prophet(yearly_seasonality=False, weekly_seasonality=False).fit(fx[:o]).predict(fx[o:o + 30]).yhat.values
    pe.append(np.mean(np.abs(fx.y[o:o + 30].values - fp))); ne.append(np.mean(np.abs(fx.y[o:o + 30].values - fx.y[o - 1])))
print("\n4) Exchange rate, 30-day MAE: Prophet", round(np.mean(pe), 3), " naive (last value)", round(np.mean(ne), 3),
      f"  Prophet worse at {sum(np.array(pe) > np.array(ne))}/9 origins")

# 5) CO2 (monthly, 1975-2001, last 24 months as test): same split as the models on earlier pages
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()["1975":"2001"]
tr, te = co2[:-24], co2[-24:]
rmse = lambda f: round(float(np.sqrt(np.mean((te.values - np.asarray(f)) ** 2))), 3)
covr = lambda a, b: round(100 * float(np.mean((te.values >= np.asarray(a)) & (te.values <= np.asarray(b)))), 1)
sar = SARIMAX(tr, order=(0, 1, 1), seasonal_order=(0, 1, 1, 12)).fit(disp=False); ci = sar.get_forecast(24).conf_int(alpha=0.2)
ets = ExponentialSmoothing(tr, trend="add", seasonal="add", seasonal_periods=12).fit()
d = pd.DataFrame({"ds": tr.index, "y": tr.values})
out = {}
for name, kw in [("Prophet", {}), ("Prophet, changepoint_range = 0.95", {"changepoint_range": 0.95})]:
    mp = Prophet(yearly_seasonality=True, weekly_seasonality=False, daily_seasonality=False, **kw).fit(d)
    np.random.seed(1); fp = mp.predict(pd.DataFrame({"ds": te.index})); res = tr.values - mp.predict(d).yhat.values
    out[name] = [name, rmse(fp.yhat), covr(fp.yhat_lower, fp.yhat_upper), round(float(np.mean(te.values - fp.yhat.values)), 3)]
    if not kw: r1 = np.corrcoef(res[1:], res[:-1])[0, 1]
sf = sar.forecast(24)
table = pd.DataFrame([["SARIMA(0,1,1)(0,1,1)12", rmse(sf), covr(ci.iloc[:, 0], ci.iloc[:, 1]), round(float(np.mean(te.values - sf)), 3)],
                      ["ETS(A,A,A)", rmse(ets.forecast(24)), "—", round(float(np.mean(te.values - ets.forecast(24))), 3)]] + list(out.values()),
                     columns=["model", "test RMSE", "80% interval coverage", "mean error (actual − forecast)"])
print("\n5) CO2, last 24 months as test   (lag-1 autocorrelation of Prophet residuals:", round(r1, 3), ")")
print(table.to_string(index=False))
```

Output:

```
1) Largest difference between the Fourier (N = 3) and day-dummy fits: 8.1e-14

2) Trend and forecast by changepoint_prior_scale (τ) (true slope: 0.15 then 0.40; noise σ = 15)
    τ  slope early 2022  slope 2024  test MAE  80% interval coverage
0.001             0.198       0.338     20.63                   62.0
0.010             0.160       0.406     11.80                   78.3
0.050             0.165       0.407     11.83                   79.3
0.500             0.197       0.431     13.02                   77.2

   largest slope change at τ = 0.05: 2023-05-29  (true break 2023-06-01)
day       Mon   Tue  Wed  Thu   Fri   Sat   Sun
true    -20.0 -10.0 -5.0  0.0  25.0  40.0 -30.0
Prophet -17.7 -11.7 -4.5  0.1  25.4  38.3 -29.9
              true  Prophet
Eid al-Fitr    -60    -62.3
Eid al-Adha    -60    -59.0
Republic Day     0      0.0
promo day       80     82.6
   σ estimate: 14.66  (true 15)   y scale (max|y|): 541.8
   expected number of new changepoints in the future: 25 × 92/1003 = 2.29

3) PM10: lag-1 autocorrelation of Prophet residuals 0.893  Ljung-Box Q(10) p = 0.0e+00
 horizon (days)  Prophet  Prophet + AR(1) on residuals  AR(1) + day dummies  yesterday's value
              1    11.13                          3.58                 3.55               4.56
              7     7.93                          9.07                 7.80              10.60
             30     9.96                          9.99                12.32              13.20

4) Exchange rate, 30-day MAE: Prophet 1.153  naive (last value) 0.706   Prophet worse at 5/9 origins

5) CO2, last 24 months as test   (lag-1 autocorrelation of Prophet residuals: 0.564 )
                            model  test RMSE 80% interval coverage  mean error (actual − forecast)
           SARIMA(0,1,1)(0,1,1)12      0.438                  91.7                          -0.365
                       ETS(A,A,A)      0.400                     —                          -0.315
                          Prophet      0.880                  29.2                          -0.827
Prophet, changepoint_range = 0.95      0.667                  75.0                           0.507
```

What the results show:

- **The components are recovered correctly.** On the order series with strong calendar structure, Prophet places the break that raises the slope from 0.15 to 0.40 three days before the true date (29 May 2023); the estimated slopes are 0.165 and 0.407. The weekly effects deviate from the true values by at most 2.3 units, the Eid effects by 2.3 units and the promotion effect by 2.6 units; the coefficient of Republic Day, which has no effect, is zero. The standard deviation of the noise is estimated as 14.66 instead of 15.
- **The prior scale matters.** With $\tau = 0.001$ the trend cannot follow the break well enough (2024 slope 0.338 instead of 0.40), the test error rises to 20.63 and the 80% interval covers only 62% of the real values. Between $\tau = 0.01$ and $0.05$ the result is almost the same; $\tau = 0.5$ pulls the initial slope to 0.197 and starts following the noise. So the default value works well on this series, but very small values cause a large loss.
- **Short horizons are weak on an autocorrelated series.** On the PM10 series the lag-1 autocorrelation of the Prophet residuals is 0.89 and the one-day forecast error is 11.13; the AR(1) model that uses yesterday's value has 3.55, and even just repeating yesterday's value gives 4.56. Adding an AR(1) model on Prophet's residuals brings the one-day error down to 3.58; at the 7-day horizon this addition does not help (7.93 against 9.07), because the residual forecast dies out within a few days. At the 30-day horizon the AR model's forecast has also returned to the mean, so Prophet's disadvantage disappears.
- **On a random walk the naive forecast is better.** On the exchange rate, Prophet's mean 30-day error is 1.153 and repeating the last value gives 0.706. Prophet carries past random drifts into the future.
- **On CO₂ the trend in the last part is missed.** Prophet's test RMSE is 0.880; SARIMA has 0.438 and ETS 0.400. Prophet over-forecasts by 0.83 ppm on average, its 80% interval covers only 29% of the real values and the residual autocorrelation is 0.56. Spreading the changepoints up to the last 5% brings the RMSE to 0.667 and the coverage to 75%, but it still cannot catch up with the dynamic models.

## Common problems and how to fix them

**The forecast ignores the slope of recent months.** If growth slowed down or sped up in the last part of the series, this change does not enter the model because of the default `changepoint_range = 0.8`. *How to fix it:* increase `changepoint_range` or give the known date with the `changepoints` parameter; compare the result with backtesting.

**The trend follows the noise and the forecast interval is very wide.** If `changepoint_prior_scale` is too large, many candidates become active, the mean $|\delta|$ grows and large slope changes are simulated into the future. *How to fix it:* choose $\tau$ by cross-validation on a grid between 0.001 and 0.5; Prophet's `cross_validation` and `performance_metrics` functions are written for this.

**The Eid effect leaks into yearly seasonality.** Because Eid al-Fitr and Eid al-Adha shift every year, without a holiday component these drops distort the yearly Fourier seasonality and leave traces in the residuals. *How to fix it:* add `add_country_holidays("TR")`; use `lower_window` and `upper_window` for the effects of the eve and the days after.

**Excellent test results with an extra regressor, poor results in production.** If a variable whose future value is unknown (for example realised air temperature) was used with its true values in the test, the model was evaluated with information it will not have. *How to fix it:* use forecast values of the regressor in the test too, or add only variables known in advance (planned campaigns, public holidays).

**The seasonal effect grows with the level but the model keeps it constant.** Additive seasonality understates the seasonal amplitude in later years of a growing series. *How to fix it:* use `seasonality_mode = "multiplicative"` or transform the series with a logarithm.

**The residuals are autocorrelated and the intervals are narrow.** Because Prophet assumes independent errors, this makes the intervals look more reliable than they are. *How to fix it:* apply the ACF and Ljung-Box test to the residuals; for short horizons add an AR or ARIMA model on the residuals; measure the coverage of the intervals with backtesting and increase `interval_width` if needed.

## Test yourself

<details><summary>1. Why is the condition $\gamma_j = -s_j\delta_j$ needed in Prophet's trend?</summary>

When the slope changes by $\delta_j$ at $s_j$ and the offset term stays the same, the trend jumps by $\delta_j s_j$ at that point. $\gamma_j = -s_j\delta_j$ undoes this jump and makes the old and new lines give the same value at $s_j$; the trend becomes a continuous bent line and can be written as $g(t) = kt + m + \sum_j \delta_j (t - s_j)_+$.
</details>

<details><summary>2. What is the practical consequence of putting a Laplace prior instead of a Gaussian prior on the slope changes?</summary>

In MAP estimation the Laplace prior turns into a lasso penalty ($\lambda\sum|\delta_j|$, $\lambda = \sigma^2/\tau$). Because this penalty grows at a constant slope even near zero, most candidates stay exactly or almost at zero and the trend bends at only a few points. A Gaussian prior leaves small changes almost unpenalized and spreads small changes over all candidates.
</details>

<details><summary>3. In daily data, does raising the Fourier order of the weekly seasonality from 3 to 5 add anything to the model?</summary>

No. Because the weekly pattern is observed at only 7 points, it can carry at most 3 distinct harmonics; the 4th and 5th harmonics give the same values at 7 points as the 3rd and 2nd (aliasing). Since $N = 3$ already gives exactly the same fit as 6 day dummies, a higher order adds no new information, only linearly dependent columns.
</details>

<details><summary>4. On an air pollution series, Prophet's one-day forecast error was worse than even repeating yesterday's value. What is the theoretical reason and how is it fixed?</summary>

Prophet produces today's value only from the calendar and does not use the past values of the series. In the pollution series the best explanatory variable for today is yesterday's value; this information stays in Prophet's residuals (lag-1 autocorrelation 0.89). Fitting an AR model to Prophet's residuals and adding its forecast at short horizons, or choosing a dynamic model such as ARIMA that uses lagged values directly, solves the problem; in the experiment this addition reduced the error from 11.13 to 3.58.
</details>

<details><summary>5. Why is Prophet's forecast interval wider for a series whose trend changed often in the past?</summary>

Prophet assumes there will be changepoints in the future at the same frequency as in the past and draws the new slope changes from a $\text{Laplace}(0, \hat\lambda)$ distribution, where $\hat\lambda$ is the mean of the past $|\delta_j|$ values. If large and many changes were estimated in the past, $\hat\lambda$ grows, the simulated future paths move apart quickly and the interval widens.
</details>

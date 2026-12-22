## Why this topic?

Forecasting with a time series means assuming that the regularity seen in the past will continue in the future. If we know that a café has sold about 300 coffees a day on average over the last two years, we forecast around 300 for tomorrow too. This forecast only makes sense if the series "stays like itself": its average does not drift, the size of its fluctuations does not change, and the relation between today and yesterday is the same as the relation between a day and its previous day a year ago. **Stationarity** is the mathematical definition of this "staying like itself" property.

Most classical time series models ([ARMA](#arima), model identification with [ACF and PACF](#acf-pacf), [VAR](#var-granger)) assume that the series is stationary. Applying these models as they are to a non-stationary series leads to two kinds of error. First, the estimated parameters lose their meaning over time, because the "average" or "correlation" being estimated is not actually constant. Second, strong and "significant" looking relations are found between two trending series that have nothing to do with each other. This page explains what stationarity is, the two basic kinds of non-stationary series, how tests tell them apart, and how to make a series stationary.

**In short:** stationarity means that a series' statistical properties do not change over time; most classical models rely on it, and non-stationary series lead to wrong parameters and spurious relations.

## Stochastic processes and the definition of stationarity

When we think about a time series, we see the single sequence of observations we have as a sample drawn from many possible sequences. A **stochastic process** is a sequence of random variables, one for each time $t$, defined by the joint distribution of these variables: $\{Y_t\}$. The series we observe, $y_1, y_2, \dots, y_n$, is one **realization** of this process. A city's daily temperature series, for example, is the record of just one of countless different years that could have happened under the same climate.

There is a basic difficulty here. In ordinary statistics, to estimate a mean we collect many independent observations from the same distribution. In a time series we have only **one** observation at each time $t$: a single number from the distribution of the temperature on 15 March 2024. If every day's distribution were different, learning that day's mean from a single observation would be impossible. Stationarity solves this problem: if the distribution is the same at all times, observations at different times can be used as samples from the same distribution, and the average over time estimates the mean of the process. The property that the time average converges to the process mean in this way is called **ergodicity**; stationarity is the first step needed for ergodicity.

**Strict stationarity** means that the joint distribution of the process over any stretch of time does not change when that stretch is shifted in time: for every $k$ and every $t_1, \dots, t_r$, $(Y_{t_1}, \dots, Y_{t_r})$ and $(Y_{t_1+k}, \dots, Y_{t_r+k})$ have the same distribution. This is a very strong condition and cannot be checked from data, because it speaks about all distributions.

**Weak (covariance, second-order) stationarity** asks only that the first two moments do not change over time:

$$E[Y_t] = \mu, \qquad \text{Var}(Y_t) = \sigma^2, \qquad \text{Cov}(Y_t, Y_{t-k}) = \gamma_k \quad \text{(for every } t\text{)}$$

**Terms:**
- $E[Y_t] = \mu$: the expected value (mean) of the process is the same at all times; the series moves around a constant level.
- $\text{Var}(Y_t) = \sigma^2$: the size of the fluctuations is the same at all times; the series is not calm in one period and very volatile in another.
- $\gamma_k$: the **autocovariance**, the covariance of two observations $k$ steps (lags) apart. Under stationarity it depends only on $k$, not on $t$: the relation between Monday and Tuesday is the same this week as it was a year ago.
- $\gamma_0 = \sigma^2$: the autocovariance at lag zero is the variance itself. Dividing the autocovariance by the variance gives the **autocorrelation** $\rho_k = \gamma_k / \gamma_0$, the subject of the [ACF and PACF](#acf-pacf) page.

In practice "stationary" almost always means weak stationarity. For normally distributed processes the first two moments determine the whole distribution, so the two definitions coincide.

The simplest stationary process is **white noise**: a sequence $\varepsilon_t$ with zero mean, constant variance and values at different times uncorrelated with each other. In white noise the past does not help predict the future at all; the goal of time series models is usually to extract the predictable structure from a series and leave white noise as the residual.

**In short:** the observed series is a single realization of a stochastic process; weak stationarity means that the mean, variance and autocovariances do not change over time, and it makes learning from a single realization through time averages possible.

## The AR(1) process: where does stationarity begin and end?

The model that best shows the boundary of stationarity is the **first-order autoregressive process**, AR(1). This model writes today's value as a multiple of yesterday's value plus a new shock:

$$Y_t = c + \phi\,Y_{t-1} + \varepsilon_t$$

**Terms:**
- $c$: the constant term; it helps set the long-run level of the series.
- $\phi$: the dependence-on-the-past coefficient. It shows how much of yesterday's value carries over to today. If $\phi = 0.8$, 80% of yesterday's deviation remains today.
- $\varepsilon_t$: the new shock at time $t$; white noise with mean zero and variance $\sigma^2$.

Let us assume the process is stationary and find its mean. Under stationarity $E[Y_t] = E[Y_{t-1}] = \mu$, so the expected value of both sides gives $\mu = c + \phi\mu$, and so:

$$\mu = \frac{c}{1-\phi}$$

For the variance we follow the same path. $Y_{t-1}$ depends only on past shocks and is uncorrelated with the new shock $\varepsilon_t$; so $\text{Var}(Y_t) = \phi^2 \text{Var}(Y_{t-1}) + \sigma^2$. Under stationarity the two variances are equal, so $\gamma_0 = \phi^2\gamma_0 + \sigma^2$ and:

$$\gamma_0 = \frac{\sigma^2}{1-\phi^2}, \qquad \gamma_k = \phi^k\,\gamma_0, \qquad \rho_k = \phi^k$$

**Terms:**
- $\gamma_0$: the variance of the process. The denominator $1-\phi^2$ must be positive; otherwise the variance comes out negative or infinite.
- $\gamma_k$: the autocovariance at lag $k$. Expanding $Y_t$ back $k$ steps leaves the term $\phi^k Y_{t-k}$; so the relation shrinks by a factor $\phi$ at every step.
- $\rho_k$: the autocorrelation at lag $k$; when $|\phi| < 1$ it decays geometrically to zero.

This derivation gives the stationarity condition explicitly: **$|\phi| < 1$**. As $\phi$ approaches 1 the variance grows (5.3 times the shock variance at $\phi = 0.9$, 50 times at $\phi = 0.99$) and the autocorrelation decays slowly. At $\phi = 1$ the denominator becomes zero; there is no stationary solution.

**Worked example.** Let us model a warehouse's weekly stock deviation with an AR(1) where $c = 2$, $\phi = 0.6$ and $\sigma = 1$. The long-run mean is $2/(1-0.6) = 5$ units. The variance is $1/(1 - 0.36) = 1.5625$ and the standard deviation 1.25. The one-week autocorrelation is 0.6, two-week 0.36, three-week 0.216. If stock deviated by 9 units this week (4 above the mean), next week's expected value is $2 + 0.6 \cdot 9 = 7.4$, so the gap shrinks to 2.4; two weeks later to 1.44, three weeks later to 0.86. The effect of the shock dies out by 40% each week and the series returns to its mean. This behaviour is called **mean reversion**.

**In short:** the AR(1) process is stationary when $|\phi| < 1$; its mean is $c/(1-\phi)$, its variance $\sigma^2/(1-\phi^2)$ and shocks die out geometrically; at $\phi = 1$ these formulas break down.

## The random walk and the unit root

Setting $\phi = 1$ and $c = 0$ gives the **random walk**: $Y_t = Y_{t-1} + \varepsilon_t$. Unrolling this equation backwards, each value is the starting value plus all the shocks up to that day:

$$Y_t = Y_0 + \sum_{s=1}^{t} \varepsilon_s, \qquad \text{Var}(Y_t) = t\,\sigma^2, \qquad \text{Corr}(Y_t, Y_{t+k}) = \sqrt{\frac{t}{t+k}}$$

**Terms:**
- $Y_0$: the starting value; taken as fixed.
- $\sum_{s=1}^{t} \varepsilon_s$: the sum of all shocks from 1 to $t$. No shock dies out; each leaves a permanent mark on the series.
- $t\,\sigma^2$: the variance grows linearly with time; the longer the series walks, the further it can drift from the start.
- $\sqrt{t/(t+k)}$: the correlation between two times. For $t = 100$, $k = 10$ it is $\sqrt{100/110} = 0.95$; even distant points look strongly related.

The random walk is not stationary: its variance depends on time, and the correlation between two points depends not only on the distance between them but also on when they are. It has no tendency to return to a mean; wherever the series is today is also the best forecast for tomorrow. The classic image for this model is a drunk walking down a street: every step is random and there is no "home" he tries to return to.

Adding a constant to the random walk gives the **random walk with drift**: $Y_t = \delta + Y_{t-1} + \varepsilon_t$. On average this series rises by $\delta$ every step, so it has a trend: $E[Y_t] = Y_0 + \delta t$. But this trend is not deterministic; it is a **stochastic trend** built from accumulated shocks, and the series moves not around this line but in a way that can drift further and further away from it.

The name **unit root** comes from the process's **characteristic equation**. The lag operator $B$ shifts a series back one step: $B\,Y_t = Y_{t-1}$. With this notation the AR(1) is written $(1 - \phi B)\,Y_t = c + \varepsilon_t$. The root of $1 - \phi z = 0$ is $z = 1/\phi$. If $|\phi| < 1$, the root lies outside the unit circle ($|z| > 1$) and the process is stationary; if $\phi = 1$, the root is exactly $z = 1$, a "unit" root. For a general AR($p$) process the condition is the same: if all roots of $1 - \phi_1 z - \dots - \phi_p z^p = 0$ lie outside the unit circle, the process is stationary; if one of the roots equals 1, the process carries a unit root and needs to be differenced once.

**In short:** in a random walk shocks do not die out, the variance grows over time and the series does not return to a mean; in the characteristic equation this corresponds to the root $z = 1$, called a unit root.

## Trend-stationary and difference-stationary series

There are two basic kinds of non-stationary series, and the two can look very similar on a short plot.

A **trend-stationary series** is the sum of a deterministic trend and a stationary deviation: $Y_t = \beta_0 + \beta_1 t + u_t$, where $u_t$ is stationary. Once the trend is removed, a stationary series remains. A shock creates a temporary deviation from the trend that dies out over time; in the long run the series always returns to the same line.

A **difference-stationary series** is a series that becomes stationary once differenced; the random walk with drift is its typical example. Shocks are permanent: if a crisis pulled the economy down once, the series does not return to the old trend line but continues from the new level. Such a series is also called **integrated**; a series that becomes stationary after $d$ differences is written **I($d$)**. White noise is I(0), the random walk I(1).

This distinction is not only theoretical; each kind needs a different transformation, and the wrong one creates new problems:

- If a trend-stationary series is **differenced**, an unnecessary negative correlation appears. Differencing a series that already has a stationary deviation produces, as we will see below, an MA structure that cannot be inverted.
- If a difference-stationary series is **detrended with a regression**, the residual is not stationary; it still contains accumulated shocks, and long fluctuations that do not really exist ("spurious cycles") appear in the residual. Nelson and Kang (1981) showed this in detail.

The two cases also differ greatly in forecasting. In a trend-stationary series the long-run forecast approaches the trend line and the forecast uncertainty stays at a fixed level. In a difference-stationary series the forecast uncertainty grows over time; the forecast interval for ten years ahead is much wider than for one year ahead.

**In short:** in a trend-stationary series shocks die out and removing the trend gives stationarity; in a difference-stationary series shocks are permanent and differencing is needed; the wrong method produces misleading structures in both the residual and the forecast.

## Why stationarity matters: spurious regression

The most dangerous consequence of non-stationary series is **spurious regression**: finding a high $R^2$ and a statistically "significant" slope between two completely independent trending series. This phenomenon, shown by Granger and Newbold (1974), appears even when one of two independent random walks is regressed on the other.

The reason is this: ordinary least squares standard errors assume that the errors are stationary and independent. The residual of a regression between two random walks also behaves like a random walk; consecutive residuals are almost the same. While there are really only a few independent pieces of information, the regression counts every observation as independent; the standard error comes out far too small and the $t$ statistic is inflated. A larger sample does not fix this; it makes it worse: the $t$ statistic grows at the rate $\sqrt{n}$.

In the experiment in the Python section we generated two independent random walks (100 observations each) 1000 times and regressed one on the other. The slope was "significant" at the 5% level in **77%** of trials, the mean $R^2$ was 0.24 and in 17% of trials $R^2$ exceeded 0.5. In the regression of the same series' differences, the share of significant results fell to 4.6%, that is, near the expected 5%. Most "significant" models that explain a company's sales with another country's population or ice cream sales with a share price are products of this fallacy.

There is one exception: if two series are each I(1) but a particular linear combination of them is stationary, there is a real long-run equilibrium relation between them. This is called **cointegration**; a country's consumption and income, or the prices of the same good on two different exchanges, are examples. Cointegration is covered on the [VAR and Granger](#var-granger) page.

**In short:** a regression between two independent random walks comes out "significant" in three out of four trials; taking differences removes this fallacy, and cointegration is the special case of a real long-run relation.

## Differencing and transformations

**Differencing** turns a series into a series of changes by subtracting the previous observation from each observation: $\Delta Y_t = Y_t - Y_{t-1} = (1 - B)\,Y_t$. The difference of a random walk is the shocks themselves: $\Delta Y_t = \varepsilon_t$, that is, white noise. The difference of a random walk with drift is $\delta + \varepsilon_t$; it is stationary and its mean equals the drift.

**Seasonal differencing** subtracts from each observation the observation one seasonal period earlier: $\Delta_m Y_t = Y_t - Y_{t-m}$. In monthly data this means comparing January with the previous January and February with the previous February, and it removes a fixed seasonal pattern completely. If there is both a trend and a season, the two differences can be applied one after the other: $(1-B)(1-B^{m})\,Y_t$.

The **log difference** expresses the change as a percentage. $\log Y_t - \log Y_{t-1} = \log(Y_t / Y_{t-1})$, and because $\log(1 + x) \approx x$ for small changes:

$$\Delta \log Y_t \approx \frac{Y_t - Y_{t-1}}{Y_{t-1}}$$

**Terms:**
- $\Delta \log Y_t$: the difference of logarithms; also called the **log return** or continuous growth rate.
- Right-hand side: the percentage change on the previous period (it becomes a percentage when multiplied by 100).
- The approximation is good when the change is small: for a 5% rise the log difference is 0.0488, for a 50% rise 0.405.

For series such as prices, GDP or user counts, whose fluctuations grow as the level grows, logs are taken first and then differences. The log stabilises the variance and the difference removes the stochastic trend.

### Overdifferencing

Differencing is not free. If an already stationary series is differenced, that is, **overdifferenced**, an artificial structure is added. Consider the difference of white noise: $W_t = \varepsilon_t - \varepsilon_{t-1}$. The variance of this series is $\text{Var}(\varepsilon_t) + \text{Var}(\varepsilon_{t-1}) = 2\sigma^2$, so the noise doubles. The covariance of two consecutive values is:

$$\text{Cov}(W_t, W_{t-1}) = \text{Cov}(\varepsilon_t - \varepsilon_{t-1},\; \varepsilon_{t-1} - \varepsilon_{t-2}) = -\text{Var}(\varepsilon_{t-1}) = -\sigma^2$$

**Terms:**
- $W_t$: the differenced series.
- The common term $\varepsilon_{t-1}$: it appears both in $W_t$ (with a minus sign) and in $W_{t-1}$ (with a plus sign); only this common term contributes to the covariance.
- All other pairs of terms are independent, so their covariances are zero.

This gives a lag-one autocorrelation of $-\sigma^2 / 2\sigma^2 = -0.5$; in Python we measured $-0.496$ with 2000 observations. An overdifferenced series is an MA(1) process with $\theta = -1$, and this process is **non-invertible**: the shocks cannot be recovered backwards from the observed values and model estimation becomes unstable. This is why it is recommended to examine the series and its ACF carefully after every difference and not differencing more than necessary. An autocorrelation near $-0.5$ at lag one is the typical sign of overdifferencing.

**In short:** differencing removes a stochastic trend, seasonal differencing removes a fixed seasonal pattern and the log removes growing variance; unnecessary differencing doubles the noise and creates an artificial correlation of −0.5 at lag one.

## Before the test: three simple visual checks

Looking at the series before running a test often gives half the answer. These checks are quick and make it easier to understand why the test says what it says.

1. **Plot the series against time (run-sequence plot).** Time on the horizontal axis, value on the vertical. A stationary series always moves around the same level, with waves of similar width. A level drifting up or down (trend), waves widening over time (growing variance) or repeating patterns (seasonality) are signs that it isn't stationary.
2. **Split the series into parts and compare mean and variance.** Example: 12 weeks of sales 10, 12, 11, 14, 15, 17 | 18, 21, 20, 23, 25, 24. The first half has mean 13.2, the second 21.8. The variances are about 7.0 in both. The variance is the same but the mean has clearly shifted: the series isn't stationary in its mean. In a stationary series, the parts have similar means and variances.
3. **Look at the histogram.** The histogram of a stationary series is usually single-peaked and compact. A two-peaked histogram can show that the series moved from one level to another (a break).

These checks don't replace the test, but they come before it. If your eye sees a trend and ADF says "stationary", first check the test's settings (trend term, number of lags).

## The Dickey-Fuller test

Telling from a plot whether a series has a unit root is hard; an AR(1) with $\phi = 0.95$ and a random walk look almost the same over 100 observations. The **Dickey-Fuller (DF) test** answers this question with a hypothesis test whose null hypothesis is "the series has a unit root".

### Derivation

Subtract $Y_{t-1}$ from both sides of the AR(1) equation:

$$\Delta Y_t = c + (\phi - 1)\,Y_{t-1} + \varepsilon_t = c + \gamma\,Y_{t-1} + \varepsilon_t, \qquad \gamma = \phi - 1$$

**Terms:**
- $\Delta Y_t$: the change in the series; the dependent variable of the regression.
- $\gamma$: the coefficient being tested. If $\phi = 1$ (unit root), $\gamma = 0$; if $\phi < 1$ (stationary), $\gamma < 0$.
- $c$: the constant term; under the alternative hypothesis it allows the series to have a non-zero mean.

This transformation turns the unit root question into the question of whether an ordinary regression coefficient equals zero: $H_0: \gamma = 0$ (unit root), $H_1: \gamma < 0$ (stationary). The intuition is clear too: if the series is stationary, it tends to fall when above its mean and rise when below it, so the change ($\Delta Y_t$) is negatively related to the level ($Y_{t-1}$). In a random walk the change is independent of the level.

The test statistic is the $t$ statistic of $\hat\gamma$: $\tau = \hat\gamma / \text{SE}(\hat\gamma)$. But there is an important subtlety: **under $H_0$ this statistic does not follow a $t$ distribution.** Ordinary regression theory assumes that the explanatory variable is stationary; under $H_0$, however, $Y_{t-1}$ is a random walk whose variance grows with time. Dickey and Fuller (1979) showed that in this case the limiting distribution of $\tau$ is a non-standard, left-skewed distribution expressed through functionals of Brownian motion. Its critical values are clearly more negative than those of the normal distribution:

| Deterministic terms in the regression | 5% critical value (large sample) | Alternative hypothesis |
|---|---|---|
| None | −1.95 | Stationary series with zero mean |
| Constant ($c$) | −2.86 | Stationary series with non-zero mean |
| Constant + trend ($c + \beta t$) | −3.41 | Trend-stationary series |

For comparison, the 5% critical value of a one-sided normal test is −1.645. As you will see in the simulation, under a true unit root the normal table would wrongly reject the unit root in roughly one series out of two. Which row to choose depends on how the data would look under the alternative hypothesis: for a trending series, if "constant + trend" is not chosen, the test mistakes the trend for a unit root and almost never rejects.

### Augmented Dickey-Fuller (ADF)

The simple DF test assumes that the errors ($\varepsilon_t$) are white noise. If the series has a richer structure than AR(1), the errors are autocorrelated and the test's distribution is distorted. The **Augmented Dickey-Fuller (ADF) test** absorbs this autocorrelation by adding lags of the difference to the regression:

$$\Delta Y_t = c + \beta t + \gamma\,Y_{t-1} + \sum_{i=1}^{p} \delta_i\,\Delta Y_{t-i} + \varepsilon_t$$

**Terms:**
- $\beta t$: the optional linear trend term.
- $\gamma$: again the coefficient being tested; $H_0: \gamma = 0$.
- $\delta_i\,\Delta Y_{t-i}$: the effect of past changes. These capture the short-run dynamics of the series and bring the errors closer to white noise.
- $p$: the number of lags added. Too few lags distort the test's size (more false rejections), too many lower its power. It is usually chosen with AIC or BIC; Schwert's rule suggests $12\,(n/100)^{1/4}$ as an upper bound.

This equation comes from the following: if the series has a stationary AR($k$) component, one can write $Y_t = \alpha Y_{t-1} + X_t$, and expressing $X_t$ in terms of past differences produces the regression above. Said and Dickey (1984) showed that if the number of lags grows with the sample, ADF has the same limiting distribution even when the true structure of the series is not exactly known; this is the theoretical basis for applying ADF to a wide family of series in practice.

### Worked example: weekly hazelnut prices

Suppose a wholesaler's price per kilo of hazelnuts (lira) over eight weeks is 100, 103, 101, 106, 104, 108, 107, 111. Let us apply the simple DF test with a constant by hand.

First, write the changes next to the previous week's price. The changes $\Delta Y_t$: 3, −2, 5, −2, 4, −1, 4. The previous week's prices $Y_{t-1}$: 100, 103, 101, 106, 104, 108, 107. We have seven pairs.

The mean of $Y_{t-1}$ is 104.14 and the mean of the changes 1.57. As in an ordinary regression, the slope is the sum of cross products divided by the sum of squares of $Y_{t-1}$: $S_{xy} = \sum (Y_{t-1} - 104.14)(\Delta Y_t - 1.57) = -22.57$ and $S_{xx} = \sum (Y_{t-1} - 104.14)^2 = 54.86$. This gives $\hat\gamma = -22.57 / 54.86 = -0.411$. The residual variance (with $n - 2 = 5$ degrees of freedom) is $s^2 = 9.69$ and the standard error of the slope $\sqrt{9.69 / 54.86} = 0.420$. The test statistic is $\tau = -0.411 / 0.420 = -0.98$.

For seven observations the 5% critical value of the DF test with a constant is about −3.48 (with MacKinnon's small-sample adjustment). Since −0.98 is larger than this value, we cannot reject the unit root. This does not mean "the price is a random walk"; it only means that seven changes do not provide enough evidence to show stationarity. For comparison, the zigzag series 100, 106, 98, 104, 99, 105, 97, 103 gives $\hat\gamma = -1.86$ and $\tau = -8.2$ with the same calculation: because the series jumps back to its mean every week, the unit root is clearly rejected. We checked these numbers with `statsmodels` in Python.

**In short:** the DF test regresses $\Delta Y_t$ on $Y_{t-1}$ and tests whether the coefficient is zero (unit root); the statistic does not follow a $t$ distribution and needs more negative critical values; ADF adds lags of the difference to absorb autocorrelated errors.

## The KPSS test: reversing the hypothesis

The null hypothesis of ADF is a unit root; the test concludes "stationary" only with strong evidence. As a result, for stationary series with $\phi$ close to 1 the test mostly says "I cannot reject the unit root". The **KPSS test** (Kwiatkowski, Phillips, Schmidt and Shin, 1992) is a complementary test whose null hypothesis is "the series is stationary".

KPSS models the series as the sum of three parts:

$$Y_t = \xi t + r_t + \varepsilon_t, \qquad r_t = r_{t-1} + u_t, \qquad H_0: \sigma_u^2 = 0$$

**Terms:**
- $\xi t$: a deterministic trend (in the trend-stationarity test; the level-stationarity test has no such term).
- $r_t$: a random walk; its shocks are $u_t$ with variance $\sigma_u^2$.
- $\varepsilon_t$: a stationary error.
- $H_0: \sigma_u^2 = 0$: if the random walk has no shocks, $r_t$ is constant and the series is stationary (or trend-stationary).

The test statistic is based on the **cumulative sums** of the residuals left after removing the mean (or trend) from the series:

$$\eta = \frac{1}{n^2\,\hat\sigma^2_{LR}} \sum_{t=1}^{n} S_t^2, \qquad S_t = \sum_{s=1}^{t} e_s$$

**Terms:**
- $e_s$: the $s$-th value of the series with its mean (or trend) removed.
- $S_t$: the sum of the first $t$ residuals (partial sum).
- $\hat\sigma^2_{LR}$: the **long-run variance** estimate. If the residuals are autocorrelated, the ordinary variance is not enough; it is computed with the Newey-West method as $\hat\gamma_0 + 2\sum_{j=1}^{l} (1 - \tfrac{j}{l+1})\,\hat\gamma_j$. Here $l$ is the bandwidth and the weights reduce the influence of distant lags.
- $n^2$: a scale correction; because partial sums grow with $n$ and their squares with $n^2$, it makes the statistic independent of the sample size.

The intuition is this: if the series is stationary, the residuals swing back and forth around zero and their partial sums stay near zero too. If the series has a random walk component, the residuals keep the same sign for long stretches and the partial sums move far from zero; $\eta$ grows. Let us see it with a small example. Suppose four values with the mean removed are $1.5,\ -1.5,\ 0.5,\ -0.5$. The partial sums are 1.5, 0, 0.5, 0, the sum of their squares 2.5, the variance 1.25 and $\eta = 2.5 / (16 \cdot 1.25) = 0.125$. Now arrange the same four values in a slowly rising order: $-1.5,\ -0.5,\ 0.5,\ 1.5$. The partial sums are −1.5, −2, −1.5, 0, the sum of their squares 8.5 and $\eta = 0.425$. The values are the same, only their order differs; but because the second order resembles a drift, the statistic grows more than threefold.

The 5% critical values are 0.463 for level stationarity and 0.146 for trend stationarity; if $\eta$ is larger, stationarity is rejected.

**In short:** the null hypothesis of KPSS is stationarity; the further the partial sums of the demeaned series wander from zero, the larger the statistic and the more stationarity is rejected.

## Reading the two tests together

Because the null hypotheses of ADF and KPSS are opposite, there are four possible outcomes when they are used together:

| ADF | KPSS | Interpretation | What to do |
|---|---|---|---|
| Rejects the unit root | Does not reject stationarity | Both tests say stationary | Model the series as it is |
| Does not reject the unit root | Rejects stationarity | Both tests say unit root | Difference and repeat the tests |
| Does not reject | Does not reject | The data is not enough to decide | Collect a longer time span; it may be a stationary series with $\phi$ close to 1 |
| Rejects | Rejects | Contradiction | There may be a structural break, changing variance or fractional integration; examine the series, try tests with breaks |

In the experiment in the Python section we measured the decision rates of the two tests over 200 series each. For white noise, ADF rejected the unit root every time and KPSS rejected stationarity 5–7% of the time (close to the nominal level). For the random walk, ADF made only 6% false rejections and KPSS correctly rejected stationarity 80–84% of the time. For the trend-stationary series the choice of deterministic terms decided everything: ADF with a constant only never rejected and KPSS rejected stationarity every time; with constant + trend, ADF rejected the unit root every time and KPSS with a trend rejected 7% of the time. So in a trending series, if "constant + trend" is not chosen, both tests wrongly conclude a unit root.

**In short:** reading ADF and KPSS together gives evidence from both sides; if the two disagree, either the data is insufficient or the series has another problem such as a break, and adding a trend term is essential for a trending series.

## Limitations of the tests and their fixes

**Low power.** Stationary series with $\phi$ close to 1 look very much like series with a unit root. In the Python experiment, for a stationary series with $\phi = 0.9$ ADF decided correctly only 9% of the time with 50 observations and 23% with 100; with 250 observations the rate rose to 87%. At $\phi = 0.99$ it stayed at 34% even with 1000 observations. Fix: collect more observations, but in the right way. As Shiller and Perron (1985) showed, what determines power is not the number of observations but the **time span** of the data; turning 10 years of monthly data into daily data barely raises power, while collecting 30 years of data does. There are also more powerful tests: the DF-GLS test of Elliott, Rothenberg and Stock removes the trend first with generalised least squares and is more powerful than ADF, especially in small samples.

**Structural breaks.** A stationary series with a sudden break in level or trend (a crisis, a policy change) looks like a unit root series to ADF, because after the break the series does not return to the old mean. Fix: the Zivot-Andrews test, which searches for the break point endogenously, or the Perron test if the break date is known.

**Seasonal unit roots.** If the seasonal pattern drifts randomly over time, the series has a seasonal unit root and needs seasonal differencing. Ordinary ADF does not test this. Fix: the HEGY test, or the OCSB and Canova-Hansen tests that decide whether a seasonal difference is needed (`pmdarima.arima.nsdiffs` implements these).

**Changing variance.** ADF assumes errors with constant variance. For series whose volatility changes from period to period, such as financial series, the Phillips-Perron test handles autocorrelation and changing variance by correcting the standard error instead of adding lags to the regression.

**"I could not reject" is not evidence.** A test failing to reject the unit root does not prove that the unit root exists; it only says that the data is not strong enough to show otherwise. Fix: interpret the result together with KPSS, the plot, the ACF and knowledge of the subject. Interest rates cannot drift forever in theory but may look like a unit root over 20 years of data; the modelling decision should take this knowledge into account too.

**In short:** unit root tests have low power that grows with the time span; there are special tests for breaks, seasonal unit roots and changing variance, and an "I could not reject" result should always be read together with other evidence.

## Where do the sources differ?

| Topic | Difference | What to do |
|---|---|---|
| The meaning of not rejecting in ADF | Some trainings say "if $p < 0.05$ the series is taken as stationary"; some classical books, in one example, read a $p > 0.1$ result as "strong evidence supporting the unit-root hypothesis"; most of the statistics literature stresses that not rejecting is not evidence | Read a non-rejection as "stationarity could not be shown", not "the unit root is proven", and back it up with KPSS |
| Definition of stationarity | Classical time series books define strict stationarity first, then weak stationarity; applied sources often just say "constant mean and variance" and skip the autocovariance condition | Do not forget the condition that the autocovariance depends only on the lag; a series with constant mean and variance but seasonally changing correlation is not stationary |
| Dealing with trends | The Box-Jenkins tradition removes every trend by differencing; the econometrics tradition first tests whether the series is trend-stationary or difference-stationary | Apply the test; if trend-stationary, put the trend in the model as a variable; if difference-stationary, difference |
| KPSS bandwidth | The original paper suggests $l = \lfloor 4(n/100)^{1/4} \rfloor$ or $12(n/100)^{1/4}$; statsmodels uses the data-driven method of Hobijn and colleagues by default | KPSS tends to over-reject for persistent ($\phi$ large) stationary series; check the result's sensitivity to the bandwidth |
| p-values | statsmodels gives KPSS p-values only in the range 0.01–0.10 and clips the rest at the boundary; ADF p-values come from MacKinnon's approximate response surfaces | Read "p = 0.10" as "at least 0.10"; for results near the boundary compare with the critical values |

**In short:** the sources differ on how to interpret a non-rejection, on whether to remove a trend by differencing or by regression, and on the details of KPSS; the safe path is to read the two tests together with knowledge of the subject.

## Simulation: when do the tests decide correctly?

The simulation generates 200 AR(1) series with the same settings and applies the ADF (with one lag) and KPSS tests to each. You choose $\phi$, the number of observations, whether the data has a trend, and the deterministic terms of the tests. The tiles show how often the tests reject at the 5% level. In the bottom chart the grey bars are the distribution of the ADF statistic under a true unit root and the blue bars the distribution for series generated with your $\phi$.

<!-- sim -->

A few things worth trying:

- **$\phi = 1$, $n = 100$:** ADF (wrongly) rejects the unit root only 6% of the time, close to the nominal 5%. But the grey distribution sits clearly to the left of the standard normal: with the normal table's −1.645, the false rejection rate would be 44–48%. KPSS correctly rejects stationarity 84–86% of the time.
- **$\phi = 0.95$, $n = 100$:** the series is stationary but ADF sees this in only 9–12% of the 200 series. The blue distribution sits almost on top of the grey one. Raise $n$ to 500: the power climbs to 96%.
- **$\phi = 0.8$, $n = 100$:** ADF decides correctly 77% of the time. With the same setting at $n = 50$ and $\phi = 0.9$, the power falls to 11%.
- **Turn the trend on, deterministic terms "constant only", $\phi = 0.8$, $n = 200$:** the series is trend-stationary, but ADF rejects only 3% of the time and KPSS rejects stationarity every time; both tests wrongly say unit root. Switch the terms to "constant + trend": ADF rejects 100% of the time. Choosing the right deterministic terms matters as much as the test itself.
- **See that KPSS struggles too:** at $\phi = 0.95$ and $n = 500$, KPSS rejects stationarity 73% of the time although the series is stationary. For persistent but stationary series both tests can be wrong; this is why reading them together and interpreting the results with knowledge of the subject is recommended.

**In short:** under a true unit root the DF critical values keep false rejections at 5%, while the normal table misclassifies one series in two; when $\phi$ is close to 1 both tests have low power, and if the trend term is left out for trending data the tests decide wrongly.

## In Python

We ran five experiments: the decision rates of ADF and KPSS on four kinds of series, spurious regression, the power of ADF by $\phi$ and $n$, the effect of overdifferencing, and both tests on the US real GDP series.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
from statsmodels.tools.sm_exceptions import InterpolationWarning
warnings.simplefilter("ignore", InterpolationWarning)
import statsmodels.api as sm
from statsmodels.tsa.stattools import adfuller, kpss, acf

rng = np.random.default_rng(42)
def ar1(phi, n, c=0.0, trend=0.0, r=rng):
    e = r.normal(0, 1, n + 100); y = np.zeros(n + 100)
    for t in range(1, n + 100): y[t] = c + phi * y[t-1] + e[t]
    return y[100:] + trend * np.arange(n)

# 1) four kinds of series, two tests: rejection rate at 5% over 200 trials
n = 200
gen = {
    "white noise": lambda: rng.normal(0, 1, n),
    "AR(1) φ=0.8": lambda: ar1(0.8, n),
    "random walk": lambda: np.cumsum(rng.normal(0, 1, n)),
    "trend-stationary": lambda: 0.05 * np.arange(n) + ar1(0.5, n),
}
rows = []
for name, f in gen.items():
    res = np.array([[adfuller(y, regression="c", autolag="AIC")[1] < .05, adfuller(y, regression="ct", autolag="AIC")[1] < .05,
                       kpss(y, regression="c", nlags="auto")[1] < .05, kpss(y, regression="ct", nlags="auto")[1] < .05]
                      for y in (f() for _ in range(200))])
    rows.append([name, *np.round(res.mean(0), 2)])
print("1) Rejection rate of H0 at 5% (ADF H0: unit root; KPSS H0: stationary)")
print(pd.DataFrame(rows, columns=["series", "ADF c", "ADF ct", "KPSS c", "KPSS ct"]).to_string(index=False))

# 2) spurious regression: two independent random walks
red = 0; r2 = []
for _ in range(1000):
    x = np.cumsum(rng.normal(size=100)); y = np.cumsum(rng.normal(size=100))
    m = sm.OLS(y, sm.add_constant(x)).fit()
    red += m.pvalues[1] < 0.05; r2.append(m.rsquared)
dx = []
for _ in range(1000):
    x = np.cumsum(rng.normal(size=100)); y = np.cumsum(rng.normal(size=100))
    m = sm.OLS(np.diff(y), sm.add_constant(np.diff(x))).fit(); dx.append(m.pvalues[1] < 0.05)
print("\n2) Spurious regression (1000 trials, n=100)")
print("   share of 'significant' slopes in levels:", red / 1000, " mean R²:", round(np.mean(r2), 3), " share with R²>0.5:", round(np.mean(np.array(r2) > .5), 3))
print("   share of 'significant' slopes in differences:", round(np.mean(dx), 3))

# 3) power of ADF: rate of rejecting the unit root by φ and n
print("\n3) ADF (with constant) rejection rate at 5%, 300 trials")
tab = {}
for phi in (1.0, 0.99, 0.95, 0.9, 0.8):
    tab[phi] = [round(np.mean([adfuller(ar1(phi, n), regression="c", maxlag=4, autolag=None)[1] < .05 for _ in range(300)]), 2) for n in (50, 100, 250, 1000)]
print(pd.DataFrame(tab, index=["n=50", "n=100", "n=250", "n=1000"]).T.rename_axis("φ").to_string())

# 4) overdifferencing
w = rng.normal(0, 1, 2000)
print("\n4) ACF of differenced white noise (lag 1, 2):", np.round(acf(np.diff(w), nlags=2)[1:], 3))
print("   variance: original", round(w.var(), 2), " difference", round(np.diff(w).var(), 2))

# 5) real data: US real GDP (quarterly, 1959-2009)
gdp = sm.datasets.macrodata.load_pandas().data["realgdp"]
lg = np.log(gdp.values)
for name, y, reg in [("log GDP", lg, "ct"), ("difference of log GDP (growth)", np.diff(lg), "c")]:
    print(f"\n5) {name}: ADF p={adfuller(y, regression=reg, autolag='AIC')[1]:.3f}  KPSS p={kpss(y, regression=reg, nlags='auto')[1]:.3f}")
print("   mean quarterly growth (%):", round(100 * np.diff(lg).mean(), 2))
```

Output:

```
1) Rejection rate of H0 at 5% (ADF H0: unit root; KPSS H0: stationary)
          series  ADF c  ADF ct  KPSS c  KPSS ct
     white noise   1.00    1.00    0.07     0.05
     AR(1) φ=0.8   0.97    0.96    0.13     0.22
     random walk   0.06    0.06    0.80     0.84
trend-stationary   0.00    1.00    1.00     0.07

2) Spurious regression (1000 trials, n=100)
   share of 'significant' slopes in levels: 0.765  mean R²: 0.24  share with R²>0.5: 0.173
   share of 'significant' slopes in differences: 0.046

3) ADF (with constant) rejection rate at 5%, 300 trials
      n=50  n=100  n=250  n=1000
φ                               
1.00  0.05   0.07   0.04    0.05
0.99  0.04   0.05   0.05    0.34
0.95  0.08   0.10   0.42    1.00
0.90  0.09   0.23   0.87    1.00
0.80  0.16   0.46   0.99    1.00

4) ACF of differenced white noise (lag 1, 2): [-0.496 -0.01 ]
   variance: original 1.04  difference 2.14

5) log GDP: ADF p=0.389  KPSS p=0.013

5) difference of log GDP (growth): ADF p=0.000  KPSS p=0.100
   mean quarterly growth (%): 0.78
```

What the results show:

- **Four kinds of series:** for white noise and an AR(1) with $\phi = 0.8$, ADF rejects the unit root 96–100% of the time. KPSS makes false rejections at the nominal level (5–7%) for white noise, but the rate rises to 13–22% for the AR(1); as persistence grows, KPSS tends to over-reject. For the random walk ADF makes only 6% false rejections and KPSS 80–84% correct rejections. For the trend-stationary series the result depends entirely on the deterministic terms: ADF with a constant rejects 0%, ADF with constant + trend 100%.
- **Spurious regression:** in the regression of two independent random walks the slope is "significant" in 77% of trials, the mean $R^2$ is 0.24 and 17% of trials have $R^2 > 0.5$. With differences, the share of significant results falls to 4.6%.
- **Power of ADF:** in the $\phi = 1$ row the rejection rates are 4–7%, so the test keeps its size. At $\phi = 0.95$ the power is 10% with 100 observations, 42% with 250 and 100% with 1000. At $\phi = 0.99$ it is 34% even with 1000 observations. What determines power is the product of $\phi$'s distance from 1 and the length of the series.
- **Overdifferencing:** in the difference of white noise the lag-one autocorrelation is −0.496 (theory −0.5) and the lag-two autocorrelation −0.01 (theory 0); the variance rises from 1.04 to 2.14 (theory: double).
- **US real GDP:** for log GDP, ADF (constant + trend) cannot reject the unit root ($p = 0.39$) and KPSS rejects trend stationarity ($p = 0.013$): both tests say difference-stationary. For the log difference, that is, the quarterly growth rate, ADF rejects the unit root ($p < 0.001$) and KPSS does not reject stationarity ($p \ge 0.10$). The mean quarterly growth is 0.78%, about 3.2% a year. This is consistent with the macroeconomic view that "shocks to GDP are permanent".

**In short:** the tests keep their size under a true unit root but have low power when $\phi$ is close to 1; a regression between independent trending series misleads three times out of four; overdifferencing creates an artificial correlation of −0.5, and GDP is difference-stationary in log levels and stationary as a growth rate.

## Common problems and how to fix them

**In a trending series the tests always say unit root.** The trend term may be missing from the regression. Fix: if the plot shows a clear trend, run ADF with `regression="ct"` and KPSS with `regression="ct"`.

**The ADF result changes with the number of lags.** Too few lags do not absorb the autocorrelation, too many lower the power. Fix: choose the lags with AIC or BIC (`autolag="AIC"`), check whether the result changes over a few lag values, and if the decision is borderline compare with DF-GLS and KPSS.

**After differencing there is a strong negative autocorrelation at lag one.** The series has probably been overdifferenced. Fix: drop one difference and try modelling the series as trend-stationary; a lag-one ACF near −0.5 is the sign of this situation.

**The variance grows over time but the mean looks constant.** Differencing does not solve a variance problem. Fix: first apply a log or Box-Cox transformation, then repeat the stationarity test.

**The tests contradict each other: both ADF and KPSS reject.** The series may have a structural break or changing variance. Fix: plot the series, try the Zivot-Andrews test when searching for a break date, model the break with a dummy variable, or examine the series separately before and after the break.

**In a seasonal series it is unclear whether a seasonal difference is needed.** A fixed seasonal pattern is deterministic and can be modelled with seasonal dummies or Fourier terms; a drifting pattern needs a seasonal difference. Fix: decide with the OCSB or Canova-Hansen test (`pmdarima.arima.nsdiffs`); an unnecessary seasonal difference creates artificial correlation just like overdifferencing.

**Tests are run on the whole series while training a model.** If a stationarity test or a differencing transform is chosen using all the data, future information can leak into the model. Fix: make transformation decisions using only the training period, and apply the same rule in every window during [backtesting](#ts-backtest).

**In short:** add the trend term for trending series, check sensitivity to the lag choice, recognise the sign of overdifferencing, use logs for variance, look for breaks when results conflict, and make transformation decisions using only the training data.

## Test yourself

<details><summary>1. In an AR(1) process $c = 3$, $\phi = 0.7$ and the shock variance is 2. What are the mean, the variance and the lag-two autocorrelation of the process?</summary>

The mean is $3/(1-0.7) = 10$, the variance $2/(1-0.49) \approx 3.92$ and the lag-two autocorrelation $0.7^2 = 0.49$.
</details>

<details><summary>2. In a random walk the shock variance is 4. What is the variance of the values at steps 25 and 100? What is the correlation between steps 100 and 125?</summary>

The variances are $25 \cdot 4 = 100$ and $100 \cdot 4 = 400$. The correlation is $\sqrt{100/125} \approx 0.894$. Although they are 25 steps apart, the two values are strongly related.
</details>

<details><summary>3. In an ADF test $\hat\gamma = -0.12$ with standard error 0.05; the regression has a constant and the sample is large. What do you conclude with the normal table and with the DF table?</summary>

$\tau = -0.12/0.05 = -2.4$. With the normal table, since it is below −1.645, the unit root would be rejected. In the DF table the critical value with a constant is −2.86; since −2.4 is larger, the unit root cannot be rejected at the 5% level. The normal table would lead to a wrong "stationary" decision.
</details>

<details><summary>4. If white noise is differenced twice, what is the lag-one autocorrelation?</summary>

The twice-differenced series is $\varepsilon_t - 2\varepsilon_{t-1} + \varepsilon_{t-2}$. Its variance is $(1 + 4 + 1)\sigma^2 = 6\sigma^2$ and its lag-one covariance $(1\cdot(-2) + (-2)\cdot 1)\sigma^2 = -4\sigma^2$. The autocorrelation is $-4/6 \approx -0.67$; the more differences, the stronger the artificial negative correlation.
</details>

<details><summary>5. Let four demeaned values be 2, 1, −1, −2. What is the sum of the squared partial sums in the numerator of the KPSS statistic? What if the same values came in the order 2, −2, 1, −1?</summary>

In the first order the partial sums are 2, 3, 2, 0; the sum of their squares is $4 + 9 + 4 + 0 = 17$. In the second order the partial sums are 2, 0, 1, 0; the sum of their squares is 5. The variance is 2.5 in both cases; the statistic is $17/(16 \cdot 2.5) = 0.425$ in the first and $5/40 = 0.125$ in the second. With the same values, the order that keeps the same sign for long stretches makes the statistic about 3.4 times larger.
</details>

<details><summary>6. ADF does not reject the unit root and KPSS does not reject stationarity. What does this mean and what do you do?</summary>

The data does not carry enough information to decide between the two hypotheses; the series may be stationary with $\phi$ close to 1. You need data over a longer time span, a more powerful test such as DF-GLS, and knowledge of the subject (for example whether the variable can drift forever). For forecasting, a practical solution is to build both models and compare them with [backtesting](#ts-backtest).
</details>

<details><summary>7. A product's monthly sales rose from 1000 units in 2020 to 4000 in 2025, and the seasonal wave grew with sales. Which transformations would you apply to make it stationary, and in what order?</summary>

First take logs; this brings the growing wave and growing variance down to a constant size. Then, if the seasonal pattern is fixed, apply a seasonal difference ($\Delta_{12}$), and if needed an ordinary difference for the trend. After each step check ADF, KPSS and the ACF; an autocorrelation near −0.5 at lag one means the series has been overdifferenced.
</details>

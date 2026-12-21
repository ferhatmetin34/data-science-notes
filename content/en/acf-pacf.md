## Why this topic?

What makes a time series predictable is that today's value is related to past values. A product that sold well yesterday selling well again today, or this hour's traffic density signalling the next hour's, are examples of this relation. **Autocorrelation** is the measure of the linear relation of a time series with its own past values; the function that shows how strong this relation is at each lag is called the **autocorrelation function (ACF)**.

The ACF and its sibling, the **partial autocorrelation function (PACF)**, are the two most widely used diagnostic tools in time series analysis. They help answer three basic questions. First, does the series have structure to learn from the past, or is it white noise? Second, is the series [stationary](#duraganlik), or does it need differencing? Third, if the series is to be described by an [ARMA](#arima) model, how many AR and MA terms are needed? After a model is built, we also use the ACF and the Ljung-Box test to check whether an uncaptured relation remains in the residuals.

**In short:** the ACF measures a series' relation with its own past at each lag, the PACF shows the part of this relation that is independent of the lags in between; together they help judge whether there is structure, whether the series is stationary, and what the ARMA orders are.

## Autocovariance and autocorrelation

A **lag** is the number of time steps between the two observations being compared. In a daily series, lag 1 means "yesterday and today", lag 7 "the same day last week and today".

For a stationary process the lag-$k$ **autocovariance** is $\gamma_k = \text{Cov}(Y_t, Y_{t-k})$ and the **autocorrelation** is its ratio to the variance: $\rho_k = \gamma_k / \gamma_0$. Like an ordinary correlation, the autocorrelation lies between −1 and 1; the only difference is that it compares not two different variables but the values of the same series at two different times. $\rho_0$ is always 1.

The **sample autocorrelation** computed from the data is:

$$r_k = \frac{\sum_{t=k+1}^{n} (y_t - \bar y)(y_{t-k} - \bar y)}{\sum_{t=1}^{n} (y_t - \bar y)^2}$$

**Terms:**
- $r_k$: the sample autocorrelation at lag $k$; an estimate of $\rho_k$.
- $\bar y$: the mean of the whole series. The same mean is used in both brackets; this follows from the stationarity assumption.
- Numerator: the sum of the products of deviations from the mean over all pairs of observations $k$ steps apart. It is positive if the pairs deviate in the same direction, negative if in opposite directions.
- Denominator: the sum of squared deviations. All $n$ observations appear in the denominator, while the numerator has only $n - k$ pairs.

Dividing both by $n$ (implicitly), even though the numerator has $n - k$ terms, is a deliberate choice. Dividing by $n - k$ makes each $r_k$ less biased, but it does not guarantee that the resulting sequence of autocorrelations forms a valid correlation structure (that the matrix built from them is positive definite). Dividing by $n$ pulls the values at large lags slightly towards zero, but always produces a consistent structure. This is why most textbooks and software use $n$.

### Worked example: library visitors

Suppose a neighbourhood library's visitor counts over ten days (in hundreds) are 5, 7, 6, 8, 9, 7, 10, 9, 11, 10. The mean is 8.2. The deviations from the mean are −3.2, −1.2, −2.2, −0.2, 0.8, −1.2, 1.8, 0.8, 2.8, 1.8 and the sum of their squares is 33.6.

For lag 1 we add up the products of deviations over the nine consecutive pairs: $(-3.2)(-1.2) + (-1.2)(-2.2) + \dots + (2.8)(1.8) = 12.36$. This gives $r_1 = 12.36 / 33.6 = 0.368$. At lag 2 the sum over eight pairs is 12.72 and $r_2 = 0.379$; at lag 3 the sum is 2.48 and $r_3 = 0.074$.

The positive $r_1$ and $r_2$ say that a busy day tends to be followed within a day or two by busy days again. But to decide whether these values are significant we need a criterion; a correlation computed from ten observations can come out as 0.37 by chance. The next section gives this criterion.

**In short:** the sample autocorrelation measures how much the deviations from the mean of observations $k$ steps apart move together; in the library series $r_1 = 0.37$ and $r_2 = 0.38$.

## How much does the sample ACF wobble? Bartlett's formula

Even if the true autocorrelation is zero, the $r_k$ computed from a sample is not exactly zero. Knowing how much it wobbles is needed to separate the bars that show a real relation from those that show noise. Bartlett (1946) showed that in large samples $r_k$ is approximately normal with variance:

$$\text{Var}(r_k) \approx \frac{1}{n}\left(1 + 2\sum_{j=1}^{k-1} \rho_j^2\right)$$

**Terms:**
- $\text{Var}(r_k)$: how much the lag-$k$ sample autocorrelation changes from sample to sample.
- $n$: the number of observations; the variance is inversely proportional to $n$.
- $\sum_{j=1}^{k-1} \rho_j^2$: the sum of the squares of the true autocorrelations at lags below $k$. The formula holds for lag $k$ under the assumption that the process's true correlation is zero beyond lag $k - 1$ (MA($k-1$)).

Two special cases are used a lot in practice. If the series is **white noise**, all $\rho_j$ are zero and $\text{Var}(r_k) \approx 1/n$. This gives the $\pm 1.96/\sqrt{n}$ band we see in plots: for white noise each $r_k$ lies inside this band with about 95% probability. In the library example, for $n = 10$ the band is $\pm 0.62$; $r_1 = 0.37$ and $r_2 = 0.38$ stay inside it, so with ten days of data we cannot speak of a significant autocorrelation.

If the series is an **MA($q$) process**, the true autocorrelation is zero beyond lag $q$, but the band is wider: $\pm 1.96\sqrt{(1 + 2\sum_{j=1}^{q}\rho_j^2)/n}$. Using the fixed $\pm 1.96/\sqrt n$ band in this case produces too many false alarms. In the experiment in the Python section, for an MA(1) process with $\theta = 0.8$, 9.8% of lags 2–10 crossed the fixed band; with the Bartlett band the rate fell to 4.3%, close to the expected 5%.

Another trap is **multiple testing**. When we look at 24 lags at once, we expect on average 1.2 bars to cross the band even if the series is pure white noise. A single bar outside the band, especially if not at a meaningful lag (for example 12 in monthly data), is not enough evidence to build a model.

**In short:** for white noise the sample autocorrelations stay roughly inside the $\pm 1.96/\sqrt n$ band; for an MA process the band widens according to Bartlett's formula, and when many lags are examined together it must be remembered that a few bars will cross by chance.

## Theoretical ACF: MA processes cut off, AR processes decay

The reason we can use the ACF for model identification is that different processes produce different, recognisable ACF shapes.

### MA($q$): cut-off after $q$ lags

A **moving average process MA($q$)** writes today's value as a weighted sum of today's shock and the shocks of the last $q$ periods: $Y_t = \varepsilon_t + \theta_1\varepsilon_{t-1} + \dots + \theta_q\varepsilon_{t-q}$. Let us compute the autocovariances for MA(1):

$$\gamma_0 = (1 + \theta^2)\,\sigma^2, \qquad \gamma_1 = \text{Cov}(\varepsilon_t + \theta\varepsilon_{t-1},\ \varepsilon_{t-1} + \theta\varepsilon_{t-2}) = \theta\,\sigma^2, \qquad \gamma_k = 0 \ (k \ge 2)$$

**Terms:**
- $\theta$: the share of the previous period's shock carried into today.
- $\gamma_1$: the only common component of two consecutive values is $\varepsilon_{t-1}$; only it contributes to the covariance, and its contribution is $\theta \cdot 1 \cdot \sigma^2$.
- $\gamma_k = 0$: values two or more steps apart share no shock at all.

This gives $\rho_1 = \theta / (1 + \theta^2)$ and $\rho_k = 0$ for $k \ge 2$. So the ACF of an MA(1) **cuts off sharply** after lag one. The general rule follows from the same logic: in an MA($q$) process values more than $q$ steps apart share no shock, so the ACF is zero after lag $q$. For $\theta = 0.6$, $\rho_1 = 0.6/1.36 = 0.441$. An interesting consequence is that $\theta/(1 + \theta^2)$ reaches its maximum of 0.5 at $\theta = 1$; so the lag-one autocorrelation of an MA(1) process can never exceed 0.5. If we see an $r_1$ of 0.8 in the sample, MA(1) is not a good candidate.

### AR($p$): geometric or wave-like decay

An **autoregressive process AR($p$)** writes today's value as a weighted sum of the last $p$ values plus a new shock: $Y_t = \phi_1 Y_{t-1} + \dots + \phi_p Y_{t-p} + \varepsilon_t$. Multiplying both sides of the equation by $Y_{t-k}$ and taking expectations (for $k \ge 1$, $\varepsilon_t$ is uncorrelated with the past) gives the **Yule-Walker equations**:

$$\rho_k = \phi_1\,\rho_{k-1} + \phi_2\,\rho_{k-2} + \dots + \phi_p\,\rho_{k-p}, \qquad k \ge 1$$

**Terms:**
- $\rho_k$: the theoretical autocorrelation at lag $k$.
- Right-hand side: the sum of the previous $p$ autocorrelations weighted by the process's own coefficients. So the autocorrelations follow the same recursion as the process itself.
- $\rho_0 = 1$ and $\rho_{-k} = \rho_k$ are used.

These equations show that the ACF never cuts off exactly: each $\rho_k$ is derived from the previous ones and approaches zero only geometrically (or as a damped sine wave if there are complex roots). For AR(1) this directly means $\rho_k = \phi^k$.

**Worked example.** Consider an AR(2) process with $\phi_1 = 0.5$ and $\phi_2 = 0.3$; it could be the deviation of a factory's daily energy use from its mean. For $k = 1$ the Yule-Walker equation gives $\rho_1 = \phi_1 + \phi_2\rho_1$ (because $\rho_{-1} = \rho_1$), so $\rho_1 = \phi_1/(1 - \phi_2) = 0.5/0.7 = 0.714$. Then $\rho_2 = 0.5 \cdot 0.714 + 0.3 \cdot 1 = 0.657$ and $\rho_3 = 0.5 \cdot 0.657 + 0.3 \cdot 0.714 = 0.543$. The ACF decays slowly and gives no sign of where it would cut off; to see the order we need the PACF.

**In short:** in an MA($q$) process values more than $q$ steps apart share no shock, so the ACF cuts off after $q$; in an AR($p$) process the autocorrelations follow the Yule-Walker recursion, so the ACF does not cut off but decays.

## PACF: the relation left after removing the lags in between

The reason the ACF decays in an AR process is that the relation is passed along a chain. In an AR(1) there is no direct link between $Y_t$ and $Y_{t-2}$; but because $Y_{t-2}$ affects $Y_{t-1}$ and $Y_{t-1}$ affects $Y_t$, the two are indirectly related and $\rho_2 = \phi^2$. It is like the similarity in height between a grandparent and a grandchild: once the parent in between is taken into account, no extra similarity between grandparent and grandchild may remain.

The **partial autocorrelation** is the part of the correlation between $Y_t$ and $Y_{t-k}$ left after removing the linear effect of the values in between, $Y_{t-1}, \dots, Y_{t-k+1}$, from both. An equivalent and more useful definition uses a regression: if we regress $Y_t$ on its last $k$ values,

$$Y_t = \phi_{k1}\,Y_{t-1} + \phi_{k2}\,Y_{t-2} + \dots + \phi_{kk}\,Y_{t-k} + e_t$$

the **last coefficient** $\phi_{kk}$ in this equation is the partial autocorrelation at lag $k$.

**Terms:**
- $\phi_{kj}$: the $j$-th coefficient of the regression with $k$ lags; the first index shows the size of the model, the second the lag.
- $\phi_{kk}$: the extra contribution of lag $k$ when the $k-1$ lags before it are already in the model.
- $e_t$: the regression error.

This definition explains directly why the PACF cuts off in an AR process. If the true process is AR($p$), in a regression with more than $p$ lags the true coefficients of the extra lags are zero; so $\phi_{kk} = 0$ for $k > p$. In our AR(2) example $\phi_{11} = \rho_1 = 0.714$, $\phi_{22} = 0.3$ (exactly $\phi_2$) and $\phi_{33} = 0$.

For an MA process the picture is reversed. An invertible MA(1) process can be written as an AR process of infinite order: $\varepsilon_t = Y_t - \theta Y_{t-1} + \theta^2 Y_{t-2} - \dots$. Since every lag has a non-zero coefficient, the PACF never cuts off; it decays. For $\theta = 0.6$ the PACF values decrease with alternating signs: 0.441, −0.242, 0.141, −0.083.

### How the PACF is computed: Durbin-Levinson

There is no need to fit a separate regression for each lag. The partial autocorrelations are computed from the autocorrelations with the **Durbin-Levinson recursion**:

$$\phi_{kk} = \frac{\rho_k - \sum_{j=1}^{k-1} \phi_{k-1,j}\,\rho_{k-j}}{1 - \sum_{j=1}^{k-1} \phi_{k-1,j}\,\rho_j}, \qquad \phi_{k,j} = \phi_{k-1,j} - \phi_{kk}\,\phi_{k-1,k-j}$$

**Terms:**
- Numerator: from the autocorrelation at lag $k$, the part already explained by the previous model (with $k-1$ lags) is subtracted. What remains is the "new" relation.
- Denominator: the share of variance the previous model cannot explain; used to scale the new relation.
- Second equation: how the earlier coefficients are updated when the new lag is added.

For $k = 2$ the formula becomes simple: $\phi_{22} = (\rho_2 - \rho_1^2)/(1 - \rho_1^2)$. The numerator subtracts from $\rho_2$ the correlation "expected only through the lag-one chain" ($\rho_1^2$). In the library example $\phi_{22} = (0.379 - 0.368^2)/(1 - 0.368^2) = 0.281$: the visitor count two days ago carries some extra information even when yesterday's count is known (though still inside the band at $n = 10$). In the AR(2) example the same formula gives $(0.657 - 0.714^2)/(1 - 0.714^2) = 0.3$.

**In short:** the PACF is the last coefficient of a regression with $k$ lags; it cuts off after $p$ for AR($p$), decays for MA because of its infinite AR representation, and is computed from the autocorrelations with the Durbin-Levinson recursion.

## Identifying a model with the ACF and PACF

The results of the previous two sections are summarised in the following table, which forms the core of Box and Jenkins' model identification method:

| | ACF | PACF |
|---|---|---|
| **AR(p)** | Decays slowly | Cuts off after $p$ |
| **MA(q)** | Cuts off after $q$ | Decays slowly |
| **ARMA** | Decays | Decays |

![ACF and PACF](gorseller/20_acf_pacf.png)

Two more important rows should be added to the table. In a **non-stationary series** the ACF starts near 1 and decreases very slowly, almost linearly; in the PACF only lag one is near 1. When such a picture appears, the series should be [differenced](#duraganlik) first; ARMA orders cannot be read from the ACF of the raw series. In a **seasonal series** the ACF peaks at seasonal multiples (12, 24, 36 in monthly data). For a seasonal AR these peaks decay slowly, for a seasonal MA they cut off after the first seasonal lag; the same reading rules are applied to the seasonal lags, which determines the seasonal orders of a [SARIMA](#arima) model.

The weakest row of the table is ARMA. When both functions decay, identifying the order by eye is very hard: ARMA(1,1), AR(2) and MA(2) can look alike. In the experiment in the Python section, a simple rule that looks at where the ACF and PACF cut off identified AR(1) correctly 88% of the time and MA(1) 75%, but ARMA(1,1) only 18%. Selection by BIC on the same series found ARMA(1,1) correctly 90% of the time. But BIC is not perfect either: it found AR(2) only 70% of the time, because it sometimes judged the small second coefficient unnecessary and chose a simpler model.

**In short:** for AR the PACF cuts off, for MA the ACF; for ARMA both decay and reading by eye becomes hard; for a non-stationary series difference first, and for a seasonal series apply the same rules to the seasonal lags.

## Are the residuals white noise? The Ljung-Box test

After building a model, we check whether any autocorrelation remains in the residuals not by looking at the bars one by one but with a test that assesses many lags together. The **Ljung-Box test** tests the hypothesis that all autocorrelations at the first $h$ lags are zero:

$$Q = n(n+2)\sum_{k=1}^{h} \frac{r_k^2}{n - k} \;\sim\; \chi^2_{h - m}$$

**Terms:**
- $Q$: the test statistic; a weighted sum of the squared autocorrelations. If all $r_k$ are small, $Q$ is small too.
- $h$: the number of lags tested. Usually about 10 for non-seasonal data and around $2m$ for seasonal data.
- $n(n+2)/(n-k)$: a small-sample correction. The statistic $Q^* = n\sum r_k^2$ first proposed by Box and Pierce fits the chi-square distribution poorly in small samples; Ljung and Box improved the fit with this weight.
- $m$: the number of estimated ARMA parameters ($p + q$). When the test is applied to a model's residuals, the degrees of freedom are reduced by this amount, because the model coefficients were already chosen in a way that pushes the correlations at the first few lags towards zero.
- $\chi^2_{h-m}$: the approximate distribution of $Q$ under the null hypothesis.

In the library example, for $h = 2$, $Q = 10 \cdot 12 \cdot (0.368^2/9 + 0.379^2/8) = 3.95$ and $p = 0.138$ in a chi-square distribution with 2 degrees of freedom. With ten days of data the series cannot be told apart from white noise.

The strength of the Ljung-Box test is that it catches correlations that are individually small but jointly significant. Its weakness is that it looks only at linear relations: even when the residuals are uncorrelated, a relation can remain in their squares (volatility clustering). This is very common in financial returns and is checked with the Ljung-Box test applied to the squared residuals (the McLeod-Li test) or with an ARCH test.

**In short:** the Ljung-Box test tests the autocorrelations at the first $h$ lags jointly; when applied to model residuals the number of parameters is subtracted from the degrees of freedom, and for non-linear dependence the squared residuals should be checked too.

## Limitations and how to fix them

**For mixed ARMA models the ACF and PACF are not enough.** When both functions decay, the order cannot be identified by eye. Fix: compare a few candidate models with AIC or BIC, use the **extended autocorrelation function (EACF)** recommended by Cryer and Chan (the EACF suggests $p$ and $q$ together by looking at the corner of a triangle of zeros in a table), or run an automatic search such as `pmdarima.auto_arima`. The residuals of the chosen model should again be checked with Ljung-Box.

**Trend and season produce artificial autocorrelation.** The ACF of a trending series shows large, slowly decaying values; these come from the trend, not from real dynamics. Fix: make the series [stationary](#duraganlik) before examining the ACF: difference, seasonally difference, or look at the residuals with trend and season removed.

**Outliers distort the autocorrelation.** A single large value both inflates the denominator and affects the products at two separate lags; all $r_k$ values are pulled towards zero or artificial peaks appear. Fix: find and model the outliers first (dummy variables, robust decomposition), and if needed use rank-based or robust autocorrelation estimators.

**In short series the band is very wide.** At $n = 30$ the band is $\pm 0.36$; moderate relations are not seen. Fix: collect longer data, use domain knowledge (for example, it is already known that daily sales have a weekly effect), and prefer simple models.

**The ACF measures only linear relations.** If a series has a non-linear structure such as $Y_t = \varepsilon_t + \varepsilon_{t-1}^2$, the ACF can come out near zero. Fix: look at the ACF of the squared or absolute values of the series, and use non-linear dependence measures such as mutual information.

**In short:** use information criteria and the EACF for mixed models, stationarity transforms against artificial correlations, robust methods against outliers, and squares and mutual information for non-linear dependence.

## Where do the sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Confidence band | R's `acf` plot and many textbooks draw the fixed $\pm 1.96/\sqrt n$ band; statsmodels' `plot_acf` by default draws a band that widens at each lag according to Bartlett's formula | The fixed band suits testing for white noise, the Bartlett band suits identifying an MA order; check which band is drawn |
| Divisor in the denominator | Most sources and software divide by $n$; some course notes and `pandas.Series.autocorr` compute a separate Pearson correlation for each lag | The two methods give different results at large lags; use the definition that divides by $n$ for model identification |
| Estimating the PACF | statsmodels offers several methods such as Yule-Walker, OLS and Levinson-Durbin, and results differ in short series; Cryer and Chan build on Durbin-Levinson | In short series check the difference between methods; for consistency always use the same method |
| Box-Pierce and Ljung-Box | Early editions of Box and Jenkins use $Q^*$; Cryer and Chan and modern software recommend Ljung-Box | Use Ljung-Box in small samples; do not forget to reduce the degrees of freedom by $p + q$ for model residuals |
| The role of identification | The Box-Jenkins tradition puts identification by eye with the ACF and PACF at the centre; modern sources such as Hyndman and Athanasopoulos recommend automatic search with information criteria and see the ACF more as a checking tool | Narrow the candidate range with the ACF and PACF, choose with information criteria, and verify the residuals with the ACF and Ljung-Box |

**In short:** the sources differ on how to draw the confidence band, on which method estimates the PACF, and on whether the ACF and PACF are the main identification tool or a checking tool.

## Simulation: read the model's fingerprint

In the simulation you choose a process and a series is generated from it. The charts show the series itself, its sample ACF and its PACF; the black dots are the theoretical values and the orange bars are lags outside the band. In "guessing game" mode the process and its parameters are hidden; you try to find which model it is by looking only at the charts.

<!-- sim -->

A few things worth trying:

- **AR(1), $\phi_1 = 0.7$, $n = 200$:** the ACF decays geometrically and 9 of the 24 lags are outside the band; in the PACF only lag one is large. Make $\phi_1$ negative: the ACF decays with alternating signs, and the PACF still cuts off at lag one.
- **MA(1), $\theta_1 = 0.6$:** the ACF cuts off after lag one; the PACF decays with alternating signs. Raise $\theta_1$ to 0.9: the theoretical $\rho_1$ rises only to 0.497 and never exceeds 0.5.
- **AR(2), $\phi_1 = 0.5$, $\phi_2 = 0.3$:** the ACF decays slowly (10 lags cross the band) and the PACF cuts off after two lags. Set $\phi_2$ to −0.5: the ACF takes the shape of a damped wave, because the roots of the characteristic equation become complex numbers.
- **White noise:** across seeds you see one or two of the 24 lags cross the band, but the Ljung-Box $p$ value stays between 0.2 and 0.9. A single bar outside the band is not enough to build a model.
- **Random walk:** all 24 ACF bars are outside the band and decrease almost linearly. This picture means "difference first".
- **Guessing game:** play a few rounds. ARMA(1,1) and AR(2) are the most often confused models; this is where you feel the limits of reading by eye.

**In short:** you can see directly in the charts that the PACF cuts off for AR and the ACF for MA, that the ACF does not decay for a random walk, and that even in white noise a few bars cross the band by chance.

## In Python

We ran four experiments: checking the library example and the theoretical ACF and PACF of two processes; the rate at which an ACF/PACF cut-off rule and BIC find the right order for five different processes; comparing the fixed band with the Bartlett band for an MA(1) process; and model identification on the yearly sunspot numbers from 1700 to 2008.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
import statsmodels.api as sm
from statsmodels.tsa.stattools import acf, pacf
from statsmodels.tsa.arima_process import ArmaProcess
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.stats.diagnostic import acorr_ljungbox

# 0) Library example: values computed by hand
y = np.array([5, 7, 6, 8, 9, 7, 10, 9, 11, 10], dtype=float)
print("0) ACF lag 1-3:", acf(y, nlags=3)[1:].round(3), " PACF lag 1-2:", pacf(y, nlags=2, method="ldb")[1:].round(3))
print("   Ljung-Box Q(2):", acorr_ljungbox(y, lags=[2]).round(3).values.tolist(), " band ±", round(1.96 / np.sqrt(len(y)), 3))

# 1) theoretical ACF/PACF (statsmodels sign rule: ar=[1, -φ1, -φ2], ma=[1, θ1])
for name, ar, ma in [("AR(2) φ=(0.5, 0.3)", [1, -.5, -.3], [1]), ("MA(1) θ=0.6", [1], [1, .6])]:
    p = ArmaProcess(ar, ma)
    print(f"\n1) {name}: ACF", p.acf(5)[1:].round(3), " PACF", p.pacf(5)[1:].round(3))

# 2) order identification: cut-off rule or BIC?
rng = np.random.default_rng(3)
def rule(x, n):
    b = 1.96 / np.sqrt(n); r = acf(x, nlags=10)[1:]; pr = pacf(x, nlags=10, method="ldb")[1:]
    ia = np.abs(r) > b; ip = np.abs(pr) > b
    # AR if the PACF cuts off after the first few lags and the ACF decays; MA for the reverse
    p_cut = next((k for k in range(1, 4) if ip[:k].all() and not ip[k:6].any()), None)
    q_cut = next((k for k in range(1, 4) if ia[:k].all() and not ia[k:6].any()), None)
    if p_cut and not q_cut: return (p_cut, 0)
    if q_cut and not p_cut: return (0, q_cut)
    if p_cut and q_cut: return (p_cut, 0) if p_cut <= q_cut else (0, q_cut)
    return (1, 1)
models = {"AR(1)": ([1, -.6], [1], (1, 0)), "AR(2)": ([1, -.5, -.3], [1], (2, 0)), "MA(1)": ([1], [1, .6], (0, 1)),
            "MA(2)": ([1], [1, .5, .4], (0, 2)), "ARMA(1,1)": ([1, -.6], [1, .5], (1, 1))}
rows = []
for name, (ar, ma, true) in models.items():
    dk = db = 0; R = 40
    for _ in range(R):
        x = ArmaProcess(ar, ma).generate_sample(200, distrvs=rng.standard_normal, burnin=100)
        dk += rule(x, 200) == true
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            bic = {(p, q): ARIMA(x, order=(p, 0, q)).fit().bic for p in range(3) for q in range(3)}
        db += min(bic, key=bic.get) == true
    rows.append([name, f"{100 * dk / R:.0f}%", f"{100 * db / R:.0f}%"])
print("\n2) Rate of finding the right order (n=200, 40 series)")
print(pd.DataFrame(rows, columns=["true model", "ACF/PACF cut-off rule", "BIC (p,q ≤ 2)"]).to_string(index=False))

# 3) Bartlett band: MA(1) θ=0.8, false alarms at lags 2-10
th = .8; r1 = th / (1 + th ** 2); n = 100; fa_n = fa_b = 0; total = 0
for _ in range(1000):
    x = ArmaProcess([1], [1, th]).generate_sample(n, distrvs=rng.standard_normal)
    r = acf(x, nlags=10)[2:]
    fa_n += np.sum(np.abs(r) > 1.96 / np.sqrt(n)); fa_b += np.sum(np.abs(r) > 1.96 * np.sqrt((1 + 2 * r1 ** 2) / n)); total += len(r)
print(f"\n3) MA(1) θ=0.8, n=100: share outside the band at lags 2-10  ±1.96/√n: {100 * fa_n / total:.1f}%   Bartlett band: {100 * fa_b / total:.1f}%")

# 4) real data: yearly sunspot numbers (1700-2008)
ss = sm.datasets.sunspots.load_pandas().data["SUNACTIVITY"].values
r = acf(ss, nlags=12); pr = pacf(ss, nlags=12, method="ldb")
print("\n4) Sunspots: ACF lag 1, 5, 11:", r[[1, 5, 11]].round(2), " PACF lag 1-4:", pr[1:5].round(2), " band ±", round(1.96 / np.sqrt(len(ss)), 3))
for p in (2, 9):
    m = ARIMA(ss, order=(p, 0, 0)).fit()
    lb = acorr_ljungbox(m.resid, lags=[20], model_df=p)
    print(f"   AR({p}): BIC {m.bic:.1f}  Ljung-Box on residuals Q(20)={lb.lb_stat.iloc[0]:.1f}, p={lb.lb_pvalue.iloc[0]:.3f}")
```

Output:

```
0) ACF lag 1-3: [0.368 0.379 0.074]  PACF lag 1-2: [0.368 0.281]
   Ljung-Box Q(2): [[3.954, 0.138]]  band ± 0.62

1) AR(2) φ=(0.5, 0.3): ACF [0.714 0.657 0.543 0.469]  PACF [ 0.714  0.3    0.    -0.   ]

1) MA(1) θ=0.6: ACF [0.441 0.    0.    0.   ]  PACF [ 0.441 -0.242  0.141 -0.083]

2) Rate of finding the right order (n=200, 40 series)
true model ACF/PACF cut-off rule BIC (p,q ≤ 2)
     AR(1)                   88%           95%
     AR(2)                   88%           70%
     MA(1)                   75%           95%
     MA(2)                   52%           80%
 ARMA(1,1)                   18%           90%

3) MA(1) θ=0.8, n=100: share outside the band at lags 2-10  ±1.96/√n: 9.8%   Bartlett band: 4.3%

4) Sunspots: ACF lag 1, 5, 11: [ 0.82 -0.43  0.65]  PACF lag 1-4: [ 0.82 -0.68 -0.15  0.05]  band ± 0.112
   AR(2): BIC 2637.6  Ljung-Box on residuals Q(20)=55.0, p=0.000
   AR(9): BIC 2611.7  Ljung-Box on residuals Q(20)=18.3, p=0.074
```

What the results show:

- **Library example:** the values found by hand, $r_1 = 0.368$, $r_2 = 0.379$, $\phi_{22} = 0.281$ and $Q(2) = 3.95$ ($p = 0.138$), match the library's results. The band is $\pm 0.62$, so with ten days of data no correlation is significant.
- **Theoretical values:** the AR(2)'s ACF decays as 0.714, 0.657, 0.543, 0.469, and its PACF is exactly zero after 0.714 and 0.3. For MA(1) the situation is reversed: the ACF is zero after 0.441 and the PACF decays with alternating signs. statsmodels' `ArmaProcess` class expects the AR coefficients with reversed signs ($[1, -\phi_1, -\phi_2]$); this is a frequent mistake.
- **Order identification:** the simple cut-off rule succeeds 52–88% of the time for pure AR and MA processes, but only 18% for ARMA(1,1). BIC reaches 90% for ARMA(1,1) and 95% for MA(1), but stays at 70% for AR(2), because it sometimes judges a small coefficient such as $\phi_2 = 0.3$ unnecessary. The two methods complement each other.
- **Bartlett band:** for the MA(1) process the fixed band gives 9.8% false alarms at lags 2–10; the Bartlett band lowers this to 4.3%.
- **Sunspots:** the ACF rises again at lag 11 (0.65); this is the roughly 11-year solar cycle. The PACF is very large at the first two lags (0.82 and −0.68) and then shrinks quickly; this suggests an AR(2) candidate. But the residuals of the AR(2) give a Ljung-Box $Q(20) = 55.0$ with $p < 0.001$: the model does not capture the cycle fully. AR(9) has a lower BIC (2611.7 versus 2637.6) and its residuals cannot be told apart from white noise ($p = 0.074$). The model the PACF suggested at first sight was corrected by the residual check.

**In short:** the hand calculations match the library; the cut-off rule works for pure AR and MA but fails for a mixed model, while BIC can miss small coefficients; MA needs the Bartlett band, and for sunspots the AR(2) suggested by the PACF fails the residual check.

## Common problems and how to fix them

**The ACF decays very slowly and no model fits well.** The series is probably not stationary. Fix: test [stationarity](#duraganlik) with ADF and KPSS, difference if needed, and examine the ACF again on the differenced series.

**After differencing, the lag-one ACF is around −0.5.** The series may have been overdifferenced. Fix: drop one difference and try modelling the trend with a variable.

**Seasonal peaks make reading the orders hard.** A large value at lag 12 confuses the reading of the pattern at short lags. Fix: determine the seasonal structure first (seasonal difference or seasonal terms), then look at the remaining short-lag pattern; interpret seasonal lags and short lags separately.

**A few bars in the model residuals are outside the band, but Ljung-Box is not significant.** This can be a natural result of multiple testing. Fix: check whether the bars outside the band are at meaningful lags (for example 7, 12, 24); if not, and Ljung-Box is not significant, there is no need to change the model.

**Ljung-Box is significant but there is no clear peak in the ACF.** Small correlations may be spread over many lags. Fix: add an AR or MA term to the model and test the residuals again; also check sensitivity to the choice of the number of lags $h$.

**The signs of the coefficients come out reversed in statsmodels.** `ArmaProcess` wants the AR coefficients as $[1, -\phi_1, \dots]$, that is, as the coefficients of the polynomial. Fix: use `ArmaProcess.from_coeffs(arcoefs=[φ1, φ2], macoefs=[θ1])` or flip the signs carefully.

**In short:** for a slowly decaying ACF make the series stationary first, think of overdifferencing at a lag-one value of −0.5, read seasonal and short lags separately, rely on Ljung-Box and meaningful lags rather than a single bar outside the band, and watch the sign convention in statsmodels.

## Test yourself

<details><summary>1. In a series of 400 observations $r_1 = 0.12$. Under the white noise hypothesis, is this value outside the band?</summary>

The band is $\pm 1.96/\sqrt{400} = \pm 0.098$. Since $0.12 > 0.098$, it is outside the band; at the 5% level there is a non-zero autocorrelation at lag one.
</details>

<details><summary>2. In an MA(1) process $\theta = -0.5$. What are the theoretical $\rho_1$ and $\rho_2$?</summary>

$\rho_1 = -0.5/(1 + 0.25) = -0.4$ and $\rho_2 = 0$.
</details>

<details><summary>3. In an AR(1) process $\phi = 0.8$. What are the first three autocorrelations and the first three partial autocorrelations?</summary>

ACF: 0.8, 0.64, 0.512. PACF: 0.8, 0, 0. In an AR(1), lags two and beyond add nothing once lag one is known.
</details>

<details><summary>4. In a series $r_1 = 0.6$ and $r_2 = 0.5$. What is the second partial autocorrelation and what does it mean?</summary>

$\phi_{22} = (0.5 - 0.36)/(1 - 0.36) = 0.21875 \approx 0.22$. The value two periods ago carries extra information even when the previous value is known; the series may have a richer structure than AR(1) (for example AR(2)).
</details>

<details><summary>5. The sample ACF is 0.85 at lag one and then drops quickly to zero. Is MA(1) a suitable candidate?</summary>

No. In an MA(1) process the theoretical $\rho_1$ can never exceed 0.5. Such a high lag-one autocorrelation most likely points to an AR component; the PACF should be checked.
</details>

<details><summary>6. The residuals of an ARMA(1,1) model with 100 observations give a Ljung-Box $Q(10) = 16.2$. With how many degrees of freedom is it tested, and what is the result?</summary>

The degrees of freedom are $10 - 2 = 8$. The 5% critical value of $\chi^2_8$ is 15.51; since $16.2 > 15.51$, the residuals are not white noise at the 5% level ($p \approx 0.04$). Some structure may remain uncaptured by the model.
</details>

<details><summary>7. In a monthly series the ACF is large at lags 12, 24 and 36 and decays slowly, while the PACF is large only at lag 12. What do you suggest for the seasonal part?</summary>

At the seasonal lags the ACF decays and the PACF cuts off after the first seasonal lag: this points to a seasonal AR(1) structure, that is, $P = 1$ in SARIMA. If the ACF decays very slowly at the seasonal lags (values close to 1), a seasonal difference should also be considered.
</details>

## Why does this topic exist?

So far we have explained a single series with its own past. Yet in economics and business, series affect each other: the interest rate affects the exchange rate and inflation, ad spending affects sales, air temperature affects electricity consumption. Moreover, the effect often runs both ways; when sales rise, the company may also raise its ad budget. Studying such systems with a single-equation model requires deciding in advance which variable is the "input" and which is the "output".

The **vector autoregression (VAR)** model works without making this decision: it explains each variable with the past values of all the variables. In 1980 Christopher Sims proposed VAR as an alternative to the large structural models common in macroeconomics; today it is used in many areas, from central banks to marketing analytics. The VAR framework lets us answer three questions: does the past of one variable help forecast another (**Granger causality**), how does a shock to one variable affect the others over time (**impulse response function**), and is there a long-run equilibrium between series that are individually non-stationary (**cointegration**).

**In short:** a VAR is a system that models several mutually influencing series together and explains each variable with the past of all variables; the Granger test, impulse response analysis and cointegration are built on this framework.

## The VAR model

Let us collect $k$ variables in a vector: $\mathbf y_t = (y_{1t}, \dots, y_{kt})^\top$. A **VAR(p) model** writes the current value of this vector as a linear combination of the values of the last $p$ periods:

$$\mathbf y_t = \mathbf c + A_1\mathbf y_{t-1} + A_2\mathbf y_{t-2} + \dots + A_p\mathbf y_{t-p} + \boldsymbol\varepsilon_t, \qquad \boldsymbol\varepsilon_t \sim (\mathbf 0,\, \Sigma)$$

**Terms:**
- $\mathbf y_t$: the vector of the values of the $k$ variables at time $t$.
- $\mathbf c$: a constant vector with $k$ elements.
- $A_i$: a $k \times k$ coefficient matrix. The $(j, m)$ element of $A_i$ is the effect of the value of variable $m$ from $i$ periods ago on the current value of variable $j$.
- $\boldsymbol\varepsilon_t$: a shock vector with $k$ elements; uncorrelated over time, but shocks in the same period may be correlated with each other.
- $\Sigma$: the covariance matrix of the shocks; its off-diagonal elements show how shocks in the same period move together.

Writing out a bivariate VAR(1) makes the structure clearer:

$$\begin{aligned} y_{1t} &= c_1 + a_{11}\,y_{1,t-1} + a_{12}\,y_{2,t-1} + \varepsilon_{1t} \\ y_{2t} &= c_2 + a_{21}\,y_{1,t-1} + a_{22}\,y_{2,t-1} + \varepsilon_{2t} \end{aligned}$$

**Terms:**
- $a_{11}$, $a_{22}$: the dependence of each variable on its own past.
- $a_{12}$: the effect of the second variable's past on the first; $a_{21}$ is the reverse.
- $\varepsilon_{1t}$, $\varepsilon_{2t}$: the shocks of the two equations; their correlation comes from $\Sigma$.

Each equation is an ordinary regression with the same explanatory variables on the right-hand side (the $p$ lags of all variables). This is why a VAR is estimated by ordinary least squares (OLS) separately for each equation. The reason this is efficient is Zellner's seemingly unrelated regressions (SUR) result: if all equations have the same explanatory variables, generalized least squares, which accounts for the correlation between the shocks, gives the same estimate as equation-by-equation OLS.

The price of a VAR is the number of parameters: each equation has $1 + pk$ coefficients, for a total of $k + pk^2$. With 3 variables and 4 lags this is 39, with 6 variables and 4 lags it is 150. As the number of variables grows, the number of parameters grows quadratically, and with limited data the estimates quickly become unreliable.

**In short:** VAR(p) is a system of equations that explains each variable with the last $p$ values of all variables; each equation is estimated separately by OLS, but the number of parameters grows with the square of the number of variables.

### Worked example: rent and house prices

Suppose we model monthly rent growth ($y_1$, %) and house price growth ($y_2$, %) in a city with this VAR(1):

$$\mathbf c = \begin{pmatrix} 1 \\ 2 \end{pmatrix}, \qquad A = \begin{pmatrix} 0.5 & 0.2 \\ 0.1 & 0.6 \end{pmatrix}$$

**Terms:**
- $a_{12} = 0.2$: the effect of last month's house price growth on this month's rent growth. If house prices rose 1 point more, rent growth rises by 0.2 points.
- $a_{21} = 0.1$: the effect of last month's rent growth on this month's house price growth.

If last month rents rose 4% and house prices 7%, the forecast for next month is:

- $\hat y_{1} = 1 + 0.5 \times 4 + 0.2 \times 7 = 4.4$
- $\hat y_{2} = 2 + 0.1 \times 4 + 0.6 \times 7 = 6.6$

The forecast two months ahead is found by putting the previous forecast into the same formula: $1 + 0.5 \times 4.4 + 0.2 \times 6.6 = 4.52$ and $2 + 0.1 \times 4.4 + 0.6 \times 6.6 = 6.40$. In the long run the forecasts approach the mean of the process. The mean is found from $\boldsymbol\mu = \mathbf c + A\boldsymbol\mu$ as $\boldsymbol\mu = (I - A)^{-1}\mathbf c = (4.44,\ 6.11)$.

**In short:** a VAR forecast is just multiplying the last observations by the coefficient matrix and adding the constant; for further steps the previous forecasts are plugged in, and the forecast approaches the mean.

## Stationarity: eigenvalues

In a univariate AR(1) the stationarity condition was $|\phi| < 1$. Its counterpart in a VAR(1) is that **all eigenvalues of the matrix $A$ have absolute value less than 1**. The reason becomes clear when the model is unrolled backwards:

$$\mathbf y_t = \boldsymbol\mu + \sum_{i=0}^{\infty} A^i\,\boldsymbol\varepsilon_{t-i}$$

**Terms:**
- $A^i$: the $i$-th power of the matrix $A$; it carries the effect of a shock from $i$ periods ago on today.
- $\boldsymbol\mu$: the mean of the process.

For this sum to be finite, $A^i$ must go to zero. If $A$ can be diagonalized as $A = V\Lambda V^{-1}$, then $A^i = V\Lambda^iV^{-1}$, and $\Lambda^i$ dies out only if all eigenvalues satisfy $|\lambda| < 1$. In our example the eigenvalues are 0.7 and 0.4; the process is stationary and the slowest-dying component shrinks by 30% each month.

For a VAR(p) the same condition is checked through the eigenvalues of the **companion matrix**, which writes the model as a $kp$-dimensional VAR(1). Equivalently, all roots of $\det(I - A_1z - \dots - A_pz^p) = 0$ must lie outside the unit circle; this is the matrix counterpart of the AR polynomial condition on the [ARIMA page](#arima).

**In short:** for a VAR to be stationary, all eigenvalues of the coefficient matrix (the companion matrix for VAR(p)) must lie inside the unit circle; otherwise the effect of shocks does not die out.

## Choosing the number of lags

The number of lags $p$ is usually chosen with information criteria. In the multivariate case the criteria use the determinant of the residual covariance matrix:

$$\text{AIC}(p) = \ln\det\hat\Sigma_p + \frac{2\,pk^2}{T}, \qquad \text{BIC}(p) = \ln\det\hat\Sigma_p + \frac{\ln T\;pk^2}{T}$$

**Terms:**
- $\hat\Sigma_p$: the estimated covariance matrix of the residuals of the model with $p$ lags; its determinant is a measure of the total unexplained variability of the system.
- $pk^2$: the number of lag coefficients; the penalty term grows with it.
- $T$: the number of observations.

For $T > 7$ the BIC penalty is larger than the AIC penalty, so BIC chooses shorter models. When the true lag is finite and within the candidates, BIC is consistent, meaning the probability of finding the correct $p$ goes to 1 as the sample grows. AIC targets the model that minimizes forecast error and tends to overselect lags. In our Python experiment, on a system whose true lag is 2, AIC chose 2 and BIC chose 1; the effect of the second lag (0.3) was not large enough to cover BIC's penalty.

**In short:** in a VAR the number of lags is chosen with AIC or BIC based on $\ln\det\hat\Sigma$; BIC chooses shorter models and can skip weak lags.

## Granger causality

In 1969 Clive Granger proposed this definition: **$x$ Granger-causes $y$ if the past of $x$ helps forecast the future value of $y$ in addition to $y$'s own past.** The definition is based on forecasting: it does not say "x causes y", it says "knowing x lets us forecast y better".

In the VAR framework this means testing whether the coefficients of all lags of $x$ in $y$'s equation are zero. For a bivariate VAR(p) the null hypothesis is $H_0: a_{21}^{(1)} = \dots = a_{21}^{(p)} = 0$, tested with an F test:

$$F = \frac{(\text{RSS}_r - \text{RSS}_u)\,/\,q}{\text{RSS}_u\,/\,(T - m)}$$

**Terms:**
- $\text{RSS}_r$: the residual sum of squares of the **restricted** model (only $y$'s own lags).
- $\text{RSS}_u$: the residual sum of squares of the **unrestricted** model (with the lags of $x$ added).
- $q$: the number of restrictions tested, i.e. the number of lags of $x$.
- $T$: the number of observations used to estimate the equation; $m$ is the number of coefficients in the unrestricted model.
- Under $H_0$, $F$ follows an F distribution with $(q,\, T - m)$ degrees of freedom.

The logic of the formula is this: if the lags of $x$ really add nothing, adding them lowers the residual sum of squares only a little, by chance. If the drop is large relative to the error variance of the unrestricted model, the contribution of $x$ cannot be explained by chance.

**Worked example.** Using 40 weeks of data from a café, let us test whether the number of Instagram posts ($x$) helps forecast next week's number of customers ($y$). The model that explains $y$ with only its own first lag has a residual sum of squares of $\text{RSS}_r = 59.80$; adding the first lag of $x$ gives $\text{RSS}_u = 47.17$. The unrestricted model has $m = 3$ coefficients (constant, $y_{t-1}$, $x_{t-1}$) and there is $q = 1$ restriction:

$$F = \frac{(59.80 - 47.17)/1}{47.17/(40 - 3)} = \frac{12.63}{1.275} = 9.91$$

The 5% critical value of $F(1, 37)$ is 4.11; $p = 0.003$. The number of posts Granger-causes the number of customers.

Granger causality is not real causality. The test saying "x → y" can be misleading in these cases:

- **Common cause.** If a third variable $z$ affects $x$ one period later and $y$ two periods later, $x$ moves before $y$ and passes the test. In our experiment with such a system, without $z$ in the model the test said "x → y" in every run (100%); with $z$ added the rate dropped to 6%, i.e. the nominal level.
- **Expectations.** When people anticipate the future and act today, the effect appears before the cause. In the US data in the Python experiment, consumption growth Granger-causes GDP growth ($p < 0.0001$) but not the reverse ($p = 0.36$). This need not mean that consumption "creates" GDP; according to the permanent income hypothesis, households spend according to their expected future income, and this expectation shows up in consumption before the income is realized.
- **Measurement frequency.** If the effect happens within a day but the data are monthly, the two variables move together in the same month and the Granger test cannot see it; the relationship then stays in the correlation of the shocks ($\Sigma$).
- **Non-linearity.** The test measures only the linear forecasting contribution.

**In short:** the Granger test measures with an F test the contribution of one variable's lags to the other variable's equation; it means "comes first and helps forecast", and can differ from real causality because of common causes, expectations and measurement frequency.

### Cross-correlation and prewhitening

Granger causality can also be approached in a simpler way: by looking at the **cross-correlation** $r_k(X, Y)$ between two series, i.e. the correlation between $X_t$ and $Y_{t+k}$ for different values of $k$. Cryer and Chan show the trap of this approach clearly. If $X$ and $Y$ are independent of each other but each is autocorrelated, the variance of the cross-correlation is approximately

$$\operatorname{Var}\bigl[r_k(X, Y)\bigr] \approx \frac{1}{n}\left(1 + 2\sum_{j=1}^{\infty}\rho_j(X)\,\rho_j(Y)\right)$$

**Terms:**
- $\rho_j(X)$, $\rho_j(Y)$: the autocorrelations of the two series.
- $n$: the number of observations.

If both series have strong positive autocorrelation, the term in parentheses becomes large, the $\pm 1.96/\sqrt n$ band understates the real variance, and "significant" cross-correlations appear between independent series. The fix is **prewhitening**: an ARIMA model is fitted to $X$, the same filter is applied to both $X$ and $Y$, and the cross-correlation is computed between the filtered series. The sum in the formula vanishes when one of the series is white noise. The Granger test does the same job with regression: by putting $y$'s own lags in the equation, it first explains $y$'s autocorrelation and then looks at the additional contribution of $x$.

**In short:** the raw cross-correlation between autocorrelated series is misleading; prewhitening, or controlling for the series' own lags as in the Granger test, removes this error.

## The Granger test on non-stationary series

On the [stationarity page](#duraganlik) we saw that a regression between two independent random walks often comes out "significant". The Granger test suffers from the same problem on non-stationary series: the F statistic does not follow the standard F distribution. In our experiment, between two independent random walks, a test with a VAR(2) in levels said "x → y" 11.2% of the time instead of 5%.

There are two fixes. The first is to difference the series and test on stationary series; in our experiment the rate fell to 5.4%. But if the series are cointegrated, differencing throws away the long-run relationship. The second is the **Toda-Yamamoto method**: if the series need at most $d_{\max}$ differences, a VAR$(p + d_{\max})$ is fitted in levels, but only the coefficients of the first $p$ lags are tested. The extra lags prevent the non-stationary component from distorting the distribution of the test, and the Wald statistic again follows a standard chi-square distribution. The method does not require knowing whether the series are cointegrated. In our experiment the rejection rate was 5.6%.

**In short:** on non-stationary series a Granger test in levels over-rejects; differencing or the Toda-Yamamoto method (adding $d_{\max}$ extra lags and testing only the first $p$) restores the correct size.

## Impulse responses and variance decomposition

Looking at the coefficient matrices one by one makes it hard to understand the dynamics of the system, because the effect of one variable comes back after circulating through the others. The **impulse response function** (IRF) summarizes this circulation: it shows how all variables respond in later periods when one variable receives a one-off shock. In a stationary VAR(1), the effect of a one-unit shock to variable $j$ on variable $i$ after $h$ periods is the $(i, j)$ element of the matrix $A^h$. In the rent example $A^2 = \begin{pmatrix} 0.27 & 0.22 \\ 0.11 & 0.38 \end{pmatrix}$, so an unexpected one-point rise in rents raises house price growth by 0.11 points two months later.

The problem is this: if the shocks are correlated within the same period ($\Sigma$ not diagonal), a "shock to $x$ only" is not actually observed; when $x$ is shocked, $y$ is usually shocked at the same time. The shocks are therefore **orthogonalized**. The most common method is the **Cholesky decomposition** of $\Sigma$:

$$\Sigma = PP^\top, \qquad \boldsymbol\varepsilon_t = P\,\mathbf u_t, \qquad \operatorname{Var}(\mathbf u_t) = I$$

**Terms:**
- $P$: a lower triangular matrix with a positive diagonal.
- $\mathbf u_t$: mutually independent "structural" shocks with variance 1.
- Orthogonal impulse response: $\Theta_h = A^h P$; its $(i, j)$ element is the response of variable $i$ after $h$ periods to the $j$-th structural shock.

Because $P$ is lower triangular, a variable placed earlier in the ordering is not affected by later ones within the same period, but it affects them. This is an **assumption**, and the results depend on the ordering. In the US data, when GDP is placed first, the response of GDP to a consumption shock in the same quarter is zero by construction; when consumption is placed before GDP, the same response becomes 0.39 points. If the correlation of the shocks is small, the ordering hardly matters; as the correlation grows (0.76 between the GDP and investment residuals in these data), the ordering becomes a choice that determines the result.

The **forecast error variance decomposition** (FEVD) shows how much of the variance of a variable's $h$-step forecast error comes from each structural shock:

$$\omega_{ij}(h) = \frac{\sum_{s=0}^{h-1}\theta_{ij,s}^2}{\sum_{s=0}^{h-1}\sum_{m=1}^{k}\theta_{im,s}^2}$$

**Terms:**
- $\theta_{ij,s}$: the $(i, j)$ element of $\Theta_s$, i.e. the orthogonal response of variable $i$ to shock $j$ after $s$ steps.
- Numerator: the contribution of shock $j$ to the forecast error of variable $i$; denominator: the total contribution of all shocks.

In the US data, 85% of the variance of GDP's 8-quarter forecast error comes from its own shock, 13% from the consumption shock and 2.5% from the investment shock; these shares also depend on the Cholesky ordering.

**In short:** the impulse response function shows how a shock spreads through the system over time, and the variance decomposition shows the sources of forecast uncertainty; if the shocks are correlated, both depend on the ordering assumption made in the orthogonalization.

## Cointegration and VECM

On the [stationarity page](#duraganlik) we noted an exception: if two series are each $I(1)$ (stationary after one difference) but a certain linear combination of them is stationary, the series are **cointegrated**. The price of the same product in two cities is a good example: both prices wander randomly, but the gap stays around the transport cost, because when the gap widens traders buy in the cheap place and sell in the expensive one, closing the gap.

Formally, if the components of $\mathbf y_t$ are $I(1)$ and $\boldsymbol\beta^\top\mathbf y_t$ is stationary, $\boldsymbol\beta$ is a **cointegrating vector**. Engle and Granger's representation theorem shows that a cointegrated system can be written in **error correction** form. This form is called the vector error correction model (VECM):

$$\Delta\mathbf y_t = \boldsymbol\alpha\,\boldsymbol\beta^\top\mathbf y_{t-1} + \Gamma_1\,\Delta\mathbf y_{t-1} + \dots + \Gamma_{p-1}\,\Delta\mathbf y_{t-p+1} + \mathbf c + \boldsymbol\varepsilon_t$$

**Terms:**
- $\Delta\mathbf y_t = \mathbf y_t - \mathbf y_{t-1}$: the change of the variables in this period.
- $\boldsymbol\beta^\top\mathbf y_{t-1}$: last period's **deviation from equilibrium** (the error correction term). In the price example it is an expression like $p_{\text{Ist}} - p_{\text{Izm}} - 2$.
- $\boldsymbol\alpha$: the **adjustment speeds**; how much of the deviation from equilibrium each variable closes in one period. A negative sign shows that the variable moves in the direction that reduces the deviation.
- $\Gamma_i$: coefficient matrices that carry the short-run dynamics.
- $\Pi = \boldsymbol\alpha\boldsymbol\beta^\top$: the coefficient matrix of the level terms; its **rank** equals the number of cointegrating relationships.

This structure also explains why a VAR should not be fitted only in differences for cointegrated series: a VAR in differences drops the term $\boldsymbol\alpha\boldsymbol\beta^\top\mathbf y_{t-1}$, i.e. it loses the information that "if the gap widens, it will close".

Cointegration is tested with two common methods:

- **The Engle-Granger two-step method:** first one series is regressed on the other by OLS, then a unit root test is applied to the residuals. If the residuals are stationary, the series are cointegrated. Because the residuals come from an estimated relationship, the usual ADF critical values cannot be used; special, more negative critical values are needed. The method looks for only one relationship and is sensitive to which variable is chosen as dependent.
- **The Johansen method:** estimates the VECM by maximum likelihood and tests the rank of the matrix $\Pi$ step by step. The **trace statistic** $\lambda_{\text{trace}}(r) = -T\sum_{i=r+1}^{k}\ln(1 - \hat\lambda_i)$ tests the hypothesis "the rank is at most $r$", where $\hat\lambda_i$ are the estimated squared canonical correlations. It can find several cointegrating relationships at the same time.

**Worked example.** If the deviation of the gap between the Istanbul and Izmir prices from equilibrium shrinks by only 20% each day, i.e. $u_t = 0.8\,u_{t-1} + e_t$, the time needed for a deviation to halve (the half-life) is $\ln 0.5 / \ln 0.8 = 3.11$ days. In the Python experiment, on data generated from this system, the VECM estimated Istanbul's adjustment speed as 0.183 (true value 0.2) and Izmir's as 0.004; only the Istanbul price closes the gap.

**In short:** cointegrated series each wander randomly but the gap between them returns to equilibrium; the VECM models this return with adjustment speeds, and the Engle-Granger and Johansen tests test whether the relationship exists.

## Limitations and how to fix them

- **Parameter explosion.** $k + pk^2$ coefficients exceed the available data after a few variables, and the estimates become unstable. *How to fix it:* shrink the coefficients with prior distributions in a Bayesian VAR (BVAR) (the Minnesota prior assumes each variable is close to its own first lag and the other coefficients are close to zero); or use penalized estimation such as the lasso.
- **Results that depend on the ordering.** Cholesky orthogonalization assumes the direction of same-period effects. *How to fix it:* justify the ordering with economic knowledge and report whether results change under different orderings; use ordering-invariant **generalized impulse responses** (Pesaran and Shin) or build a structural VAR with sign restrictions.
- **Confusing Granger causality with real causality.** *How to fix it:* add possible common causes to the model, interpret the result as "forecasting contribution", and use experiments or [causal inference](#nedensellik) methods for real effect questions.
- **Structural breaks.** Events such as a policy change or a crisis change the coefficients, and a constant-coefficient VAR estimates the average of two regimes. *How to fix it:* test for break dates, split the sample, or move to models with time-varying coefficients (state space models estimated with the [Kalman filter](#kalman)).
- **Uncertainty about non-stationarity and cointegration.** The tests are weak in small samples and can contradict each other; on US consumption and income data the Engle-Granger test cannot reject no cointegration ($p = 0.26$), while the Johansen test rejects it at the margin (trace statistic 15.53, critical value 15.49). *How to fix it:* weigh the economic reasoning together with the test result, compare models in levels and in differences by forecasting performance, and use the Toda-Yamamoto method for the Granger test.

## Where do the sources differ?

| Topic | Sims (1980), Lütkepohl (2005) | Hyndman and Athanasopoulos (FPP) | Cryer and Chan | Engle-Granger (1987), Johansen (1991), Toda-Yamamoto (1995) |
|---|---|---|---|---|
| Purpose of the VAR | System dynamics and policy analysis with few assumptions; impulse responses at the centre | Mainly a forecasting tool; recommended for a few variables | Gives limited space to multivariate models; studies the relationship between two series with regression and cross-correlation | Focus on long-run equilibrium relationships |
| Non-stationary series | Sims, Stock and Watson (1990): estimation in levels is consistent, but some tests have non-standard distributions | Recommends differencing non-stationary series and using a VECM if they are cointegrated | Recommends differencing and prewhitening | Differencing loses information if the series are cointegrated; Toda-Yamamoto allows a Granger test in levels without knowing about cointegration |
| Causality | Interprets the Granger test and impulse responses together with ordering assumptions | Mentions the Granger test briefly | Warns through spurious correlation and prewhitening | Defines long-run causality through the error correction term |
| Lag selection | Compares the properties of AIC, BIC and HQ; favours AIC for forecasting and BIC for consistency | Recommends AIC and BIC, noting that VARs tend to be over-parameterized | AIC and BIC for univariate models | Notes that the lag choice affects the result of the Johansen test |

## Simulation: VAR(1), the Granger test and ordering

<!-- sim -->

A few things worth trying:

- With the default settings ($a_{21} = 0.3$, $a_{12} = 0$, $T = 150$) the x → y test gives $F = 15.02$, $p < 0.001$, with an estimated coefficient of 0.33; the test in the reverse direction is not significant with $p = 0.355$.
- Set the ordering to "y first": the Granger tests and the dashed line do not change at all, but the same-period orthogonal response of y to an x shock drops from 0.50 to 0.00. This difference comes entirely from the correlation of the shocks ($\rho = 0.5$) and the ordering assumption.
- Set $a_{21}$ to 0: x no longer affects y and the test sees this correctly ($p = 0.526$). But with the first ordering the orthogonal response at h = 0 is still 0.50; moving together in the same period is not Granger causality.
- Choose $a_{21} = 0.1$ and lower $T$ to 50: the real but weak effect is not detected ($p = 0.100$). At $T = 500$ the same effect is clearly detected ($F = 11.70$, $p < 0.001$).
- Set $a_{11} = a_{22} = 0.9$ and $a_{12} = a_{21} = 0.4$: the largest eigenvalue becomes 1.30, the series explode and the test loses its meaning. Even though every single coefficient is below 1, the system is not stationary.

## In Python

We ran seven experiments: verifying the hand-worked VAR(1) and Granger F examples; lag selection, the Granger test and impulse responses on an ad-and-sales system whose true model is known; the common-cause trap; comparing Granger tests in levels, in differences and with the Toda-Yamamoto method on independent random walks; Granger tests, the effect of the Cholesky ordering and variance decomposition on US macro data; and finally cointegration for prices in two cities and for US consumption and income data.

```python
import warnings
import numpy as np, pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.api import VAR
from statsmodels.tsa.stattools import coint
from statsmodels.tsa.vector_ar.vecm import coint_johansen, VECM
from scipy import stats
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Hand-worked VAR(1) example: rent growth and house price growth (monthly, %)
A = np.array([[0.5, 0.2], [0.1, 0.6]]); c = np.array([1.0, 2.0]); last = np.array([4.0, 7.0])
f1 = c + A @ last; f2 = c + A @ f1
print("1) Eigenvalues:", np.linalg.eigvals(A).round(3), " mean μ = (I − A)⁻¹c:", np.linalg.solve(np.eye(2) - A, c).round(3))
print("   1-step forecast:", f1.round(3), " 2-step forecast:", f2.round(3))
print("   A² =", A @ A, "→ effect of a rent shock on house prices 2 months later:", (A @ A)[1, 0])

# 2) Hand-worked Granger F test: Instagram posts (x) → weekly customers (y), 40 weeks
rng = np.random.default_rng(3); n = 41; x = np.zeros(n); y = np.zeros(n)
for t in range(1, n):
    x[t] = 0.5 * x[t - 1] + rng.normal(); y[t] = 0.4 * y[t - 1] + 0.5 * x[t - 1] + rng.normal()
restr = sm.OLS(y[1:], sm.add_constant(y[:-1])).fit()
full = sm.OLS(y[1:], np.column_stack([np.ones(40), y[:-1], x[:-1]])).fit()
F = (restr.ssr - full.ssr) / (full.ssr / (40 - 3))
print("\n2) RSS restricted:", round(restr.ssr, 2), " RSS unrestricted:", round(full.ssr, 2), " F =", round(F, 2),
      " p =", round(stats.f.sf(F, 1, 37), 4), " critical F(1, 37) =", round(stats.f.ppf(0.95, 1, 37), 2))

# 3) Ad spend → sales: true model is VAR(2), sales do not affect ad spend
rng = np.random.default_rng(7); n = 400; r_ = np.zeros(n); s = np.zeros(n)
for t in range(2, n):
    r_[t] = 2 + 0.6 * r_[t - 1] + rng.normal()
    s[t] = 5 + 0.5 * s[t - 1] + 0.8 * r_[t - 1] + 0.3 * r_[t - 2] + rng.normal()
d = pd.DataFrame({"ads": r_, "sales": s})[10:]
sel = VAR(d).select_order(8).selected_orders
print("\n3) Lag selection:", {k: int(v) for k, v in sel.items()}, " (true lag 2)")
v2 = VAR(d).fit(2)
print(v2.params.round(3).to_string())
print("   Granger p: ads → sales", f"{v2.test_causality('sales', ['ads'], kind='f').pvalue:.1e}",
      "  sales → ads", round(v2.test_causality("ads", ["sales"], kind="f").pvalue, 3))
irf = v2.irf(20).irfs[:, 1, 0]
print("   response of sales to a 1-unit ad shock, h = 0..5:", irf[:6].round(3), " total over 20 steps:", round(irf.sum(), 2))
print("   long-run multiplier (true): (0.8 + 0.3) / ((1 − 0.5)(1 − 0.6)) =", round(1.1 / (0.5 * 0.4), 2))

# 4) Common-cause trap: z affects x (lag 1) and y (lag 2), x does not affect y
def common(r, n=200):
    z = np.zeros(n); x = np.zeros(n); y = np.zeros(n)
    for t in range(2, n):
        z[t] = 0.7 * z[t - 1] + r.normal(); x[t] = 0.8 * z[t - 1] + r.normal(); y[t] = 0.8 * z[t - 2] + r.normal()
    return pd.DataFrame({"x": x, "y": y, "z": z})[10:]
two = three = 0
for k in range(300):
    D = common(np.random.default_rng(1000 + k))
    two += VAR(D[["x", "y"]]).fit(2).test_causality("y", ["x"], kind="f").pvalue < 0.05
    three += VAR(D).fit(2).test_causality("y", ["x"], kind="f").pvalue < 0.05
print("\n4) Rejection rate of 'x → y' (300 runs): without z", f"{100 * two / 300:.1f}%", "  with z", f"{100 * three / 300:.1f}%")

# 5) Two independent random walks: test in levels, in differences, Toda-Yamamoto
def lags(v, p): return np.column_stack([v[p - i - 1:len(v) - i - 1] for i in range(p)])
lev = dif = ty = 0
for k in range(500):
    r = np.random.default_rng(5000 + k); n = 200
    X = pd.DataFrame({"x": np.cumsum(r.normal(size=n)), "y": np.cumsum(r.normal(size=n))})
    lev += VAR(X).fit(2).test_causality("y", ["x"], kind="f").pvalue < 0.05
    dif += VAR(X.diff().dropna()).fit(1).test_causality("y", ["x"], kind="f").pvalue < 0.05
    p, dmax = 2, 1; L = p + dmax            # Toda-Yamamoto: fit VAR(p + d_max), test only the first p lags
    Z = np.column_stack([np.ones(n - L), lags(X.y.values, L), lags(X.x.values, L)])
    o = sm.OLS(X.y.values[L:], Z).fit(); R = np.zeros((p, Z.shape[1])); R[0, 1 + L] = R[1, 2 + L] = 1
    ty += o.wald_test(R, scalar=True).pvalue < 0.05
print("\n5) Rejection rate of 'x → y' for independent random walks (500 runs, nominal 5%):")
print("   VAR(2) in levels", f"{100 * lev / 500:.1f}%", "  VAR(1) in differences", f"{100 * dif / 500:.1f}%", "  Toda-Yamamoto", f"{100 * ty / 500:.1f}%")

# 6) US macro data (1959-2009, quarterly): growth rates of GDP, consumption and investment
md = sm.datasets.macrodata.load_pandas().data
g = np.log(md[["realgdp", "realcons", "realinv"]]).diff().dropna() * 100
g.columns = ["gdp", "cons", "inv"]
vm = VAR(g).fit(maxlags=8, ic="aic")
print("\n6) Lag chosen by AIC:", vm.k_ar, "  stable:", vm.is_stable())
rows = [[a, b, round(vm.test_causality(b, [a], kind="f").pvalue, 4)] for a in g.columns for b in g.columns if a != b]
print(pd.DataFrame(rows, columns=["cause (?)", "effect", "Granger p"]).to_string(index=False))
print("   residual correlations:\n", pd.DataFrame(np.corrcoef(vm.resid.T), index=g.columns, columns=g.columns).round(2).to_string())
o1 = vm.irf(8).orth_irfs[:4, 0, 1]
o2 = VAR(g[["inv", "cons", "gdp"]]).fit(vm.k_ar).irf(8).orth_irfs[:4, 2, 1]
print("   orthogonal response of GDP to a consumption shock, h = 0..3")
print("     ordering gdp, cons, inv:", o1.round(3), "   ordering inv, cons, gdp:", o2.round(3))
print("   shares of GDP's 8-quarter forecast error variance (gdp, cons, inv):", vm.fevd(8).decomp[0, 7].round(3))

# 7) Cointegration: the price of the same product in two cities; the Istanbul price is tied to Izmir with a 2 TL gap
rng = np.random.default_rng(11); n = 500
izmir = 100 + np.cumsum(rng.normal(0, 1, n)); u = np.zeros(n)
for t in range(1, n): u[t] = 0.8 * u[t - 1] + rng.normal(0, 0.8)
P = pd.DataFrame({"izmir": izmir, "istanbul": 2 + izmir + u})
t_eg, p_eg, _ = coint(P.istanbul, P.izmir)
j = coint_johansen(P, 0, 1)
print("\n7) Engle-Granger: t =", round(t_eg, 2), " p =", f"{p_eg:.1e}", "  Johansen trace statistics:", j.lr1.round(2), " 5% critical:", j.cvt[:, 1].round(2))
ve = VECM(P, k_ar_diff=1, coint_rank=1, deterministic="ci").fit()
print("   β (cointegrating vector):", ve.beta.ravel().round(3), " constant:", ve.det_coef_coint.ravel().round(3), "  α (adjustment speeds):", ve.alpha.ravel().round(3))
print("   half-life of the gap (with the true AR coefficient 0.8):", round(np.log(0.5) / np.log(0.8), 2), "days")
lc = np.log(md[["realcons", "realdpi"]])
t2, p2, _ = coint(lc.realcons, lc.realdpi); j2 = coint_johansen(lc, 0, 2)
print("   US log consumption and log income: Engle-Granger p =", round(p2, 3), "  Johansen trace (r = 0):", round(j2.lr1[0], 2), " 5% critical:", round(j2.cvt[0, 1], 2))
```

Output:

```
1) Eigenvalues: [0.4+0.j 0.7+0.j]  mean μ = (I − A)⁻¹c: [4.444 6.111]
   1-step forecast: [4.4 6.6]  2-step forecast: [4.52 6.4 ]
   A² = [[0.27 0.22]
 [0.11 0.38]] → effect of a rent shock on house prices 2 months later: 0.11

2) RSS restricted: 59.8  RSS unrestricted: 47.17  F = 9.91  p = 0.0032  critical F(1, 37) = 4.11

3) Lag selection: {'aic': 2, 'bic': 1, 'hqic': 2, 'fpe': 2}  (true lag 2)
            ads  sales
const     2.470  4.345
L1.ads    0.576  0.841
L1.sales  0.044  0.505
L2.ads    0.025  0.270
L2.sales -0.069  0.017
   Granger p: ads → sales 2.5e-70   sales → ads 0.12
   response of sales to a 1-unit ad shock, h = 0..5: [0.    0.841 1.179 1.096 0.877 0.619]  total over 20 steps: 5.08
   long-run multiplier (true): (0.8 + 0.3) / ((1 − 0.5)(1 − 0.6)) = 5.5

4) Rejection rate of 'x → y' (300 runs): without z 100.0%   with z 6.0%

5) Rejection rate of 'x → y' for independent random walks (500 runs, nominal 5%):
   VAR(2) in levels 11.2%   VAR(1) in differences 5.4%   Toda-Yamamoto 5.6%

6) Lag chosen by AIC: 1   stable: True
cause (?) effect  Granger p
      gdp   cons     0.3598
      gdp    inv     0.0137
     cons    gdp     0.0000
     cons    inv     0.0000
      inv    gdp     0.0226
      inv   cons     0.0489
   residual correlations:
        gdp  cons   inv
gdp   1.00  0.61  0.76
cons  0.61  1.00  0.14
inv   0.76  0.14  1.00
   orthogonal response of GDP to a consumption shock, h = 0..3
     ordering gdp, cons, inv: [0.    0.296 0.087 0.049]    ordering inv, cons, gdp: [0.39  0.353 0.123 0.064]
   shares of GDP's 8-quarter forecast error variance (gdp, cons, inv): [0.849 0.127 0.025]

7) Engle-Granger: t = -6.97  p = 1.0e-08   Johansen trace statistics: [44.1   2.21]  5% critical: [15.49  3.84]
   β (cointegrating vector): [ 1.    -0.991]  constant: [1.022]   α (adjustment speeds): [0.004 0.183]
   half-life of the gap (with the true AR coefficient 0.8): 3.11 days
   US log consumption and log income: Engle-Granger p = 0.262   Johansen trace (r = 0): 15.53  5% critical: 15.49
```

What the results show:

- **The hand calculations are confirmed.** The eigenvalues of the rent example are 0.7 and 0.4, its mean is (4.44, 6.11), and its forecasts are (4.4, 6.6) and (4.52, 6.40); in the Granger example $F = 9.91$, $p = 0.003$.
- **The model finds the right structure, BIC skips a lag.** In the ad-and-sales system AIC, HQ and FPE choose the true lag (2) while BIC chooses 1. The estimated coefficients are close to the true values (0.841 and 0.270 against 0.8 and 0.3); sales have no effect on ads ($p = 0.12$). The total effect of a one-off ad shock on sales over 20 steps is 5.08; the long-run multiplier of the true model is $(0.8 + 0.3)/((1 - 0.5)(1 - 0.6)) = 5.5$.
- **A common cause completely misleads the test.** Without $z$ in the model, the hypothesis x → y is rejected in all 300 runs; with $z$ added, the rejection rate falls to 6%.
- **Non-stationary series break the test, Toda-Yamamoto fixes it.** On independent random walks the test in levels gives a false alarm 11.2% of the time; in differences 5.4%, with Toda-Yamamoto 5.6%.
- **On real data the Granger result tells an expectations story.** In the US data, consumption growth leads GDP growth ($p < 0.0001$), not the reverse ($p = 0.36$). The correlation between the GDP and investment residuals is 0.76; changing the ordering raises GDP's first-quarter response to a consumption shock from 0 to 0.39.
- **Cointegration tests do not always say the same thing.** On the simulated prices both tests clearly find the relationship, and the VECM shows that it is the Istanbul price that closes the gap (adjustment speeds 0.183 and 0.004). For US consumption and income, however, Engle-Granger finds no cointegration ($p = 0.262$) while Johansen finds it at the margin (15.53 against 15.49).

## Common problems and how to fix them

**The Granger test is significant in every direction.** If the series are not stationary or carry a strong common trend, the test over-rejects. *How to fix it:* run unit root tests first; if the series are not stationary, test in differences or with the Toda-Yamamoto method; add common drivers to the model.

**The results change with the number of lags.** The Granger test is sensitive to the chosen $p$: too few lags miss a real effect, too many reduce the power of the test. *How to fix it:* choose $p$ with information criteria, check with a portmanteau test that no autocorrelation remains in the residuals, and report the result for several values of $p$.

**The impulse response chart changes completely with the ordering.** If the residuals are strongly correlated, the Cholesky ordering gives all same-period effects to the variable that comes first. *How to fix it:* justify the ordering, report alternative orderings and generalized impulse responses, and interpret them together with confidence intervals (bootstrap).

**Forecasts get worse as variables are added.** Each new variable adds $p$ coefficients to every equation and the estimation variance grows. *How to fix it:* limit the number of variables, use Bayesian shrinkage or penalized estimation, and compare forecasting performance with [backtesting](#ts-backtest).

**A VAR in differences drifts in the long run for cointegrated series.** Differencing drops the error correction term; the model does not know the gap will close. *How to fix it:* determine the cointegration rank with the Johansen test and fit a VECM.

**The Engle-Granger test gives different results depending on the choice of dependent variable.** The two-step method runs a regression in only one direction, and in small samples the direction matters. *How to fix it:* try both directions, or use the symmetric Johansen test.

## Test yourself

<details><summary>1. All elements of a VAR(1)'s coefficient matrix are below 1. Is the process certainly stationary?</summary>

No. What determines stationarity is not the individual coefficients but the eigenvalues of the matrix. For example, the matrix with $a_{11} = a_{22} = 0.9$ and $a_{12} = a_{21} = 0.4$ has eigenvalues 1.3 and 0.5; because the largest eigenvalue exceeds 1, shocks do not die out and the series explode.
</details>

<details><summary>2. In the Granger test, what do the numerator and denominator of the F statistic measure?</summary>

The numerator divides the drop in the residual sum of squares when the lags of $x$ are added by the number of restrictions; it is the explanatory power $x$ provides per restriction. The denominator is the estimate of the error variance of the unrestricted model. If the ratio is large, the contribution of $x$ is too large to be explained by a chance drop.
</details>

<details><summary>3. An analyst finds that ice cream sales Granger-cause drowning incidents. How would you interpret this result?</summary>

Most likely there is a common cause: air temperature. Heat raises both ice cream sales and the number of people swimming in the sea; if ice cream sales react a little earlier, they pass the Granger test. Adding temperature to the model should largely remove the relationship. Granger causality means "comes first and helps forecast", not real causality.
</details>

<details><summary>4. If two series are cointegrated, what does a VAR fitted on their differences lose?</summary>

It loses the error correction term, $\boldsymbol\alpha\boldsymbol\beta^\top\mathbf y_{t-1}$. This term says that when the gap between the two series deviates from equilibrium, the deviation will close. Because a VAR in differences cannot use this information, it allows the two series to drift apart in long-horizon forecasts.
</details>

<details><summary>5. In the Toda-Yamamoto method, why are extra lags added but not tested?</summary>

If the series are not stationary, the unit root in a VAR in levels makes the distribution of the tested coefficients non-standard. Adding $d_{\max}$ extra lags "absorbs" this non-stationary component; the Wald statistic of the first $p$ lags that are tested again follows a standard chi-square distribution. The extra lags are there only for this correction; testing them too would bring back the non-standard distribution problem.
</details>

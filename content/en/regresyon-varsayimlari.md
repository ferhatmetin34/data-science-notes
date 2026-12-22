## Why this topic exists

OLS fits a line to any data; it never errors out with "these data don't suit me". But coefficients, standard errors, p-values and confidence intervals are correct only under certain **assumptions**. When assumptions break, some numbers become biased and others merely too optimistic. Knowing which is which tells you how far you can trust a regression output.

This page brings two things together: the assumptions and ways to check them (especially **residual plots**), and reading an **OLS output** line by line.

> **In real life:** a company builds a regression explaining monthly revenue by store size and reports "very precise" forecasts for large stores. A look at the residual plot shows a funnel: large stores' revenue is far more volatile than small ones'. The model had seriously understated the uncertainty for large stores. With robust standard errors the confidence intervals almost double, and the investment decision changes.

## Assumptions, and what happens when they break

| Assumption | Check | If violated |
|---|---|---|
| Linearity | Residual vs fitted plot | Transform ($\log$, square) |
| Independent residuals | Durbin-Watson ≈ 2 | Add lags, time series model |
| Constant variance | Funnel shape, Breusch-Pagan | $\log y$, weighted least squares, robust SE |
| Normal residuals | Q-Q, Jarque-Bera | Matters less with large $n$ |
| No multicollinearity | VIF | Drop/combine features, Ridge, PCA/PLS |

The normality assumption is about the **residuals**, not the variables themselves.

Not all violations are equally serious:

| Violation | Coefficients | Standard errors, p, confidence intervals | Prediction intervals |
|---|---|---|---|
| Not linear | **Biased** | Wrong | Wrong |
| Not independent (autocorrelation) | Unbiased | **Too optimistic** | Wrong |
| Non-constant variance (heteroscedasticity) | Unbiased | **Wrong** (usually optimistic) | Wrong width |
| Not normal | Unbiased | About right with large $n$ | Wrong with small $n$ |
| Multicollinearity | Unbiased but **very unstable** | Inflated | Usually fine |

When the first four assumptions (other than normality) hold, the **Gauss-Markov theorem** says that OLS has the smallest variance among all linear unbiased estimators (**BLUE**: Best Linear Unbiased Estimator).

## Residual plots: look first

Tests give a single number and miss some problems entirely; plots show the **shape** of the problem. Four standard plots:

1. **Residuals vs fitted ($e$ vs $\hat y$):** should be a patternless cloud of even width around zero. A **curved** pattern (U, inverted U) → linearity is broken. A **funnel** → variance isn't constant.
2. **Q-Q plot:** the sorted standardized residuals against the theoretical values of a normal distribution. They should lie on the line. Bending at the ends → heavy tails or skew.
3. **Scale-location:** $\sqrt{|e_{std}|}$ vs $\hat y$. A rising trend → variance is increasing.
4. **Residuals vs leverage:** shows which points pull the line toward themselves (**Cook's distance**).

<!-- sim -->

## Tests

**Breusch-Pagan (constant variance):** regress the squared residuals on the $x$s. If the $x$s explain the squared residuals, the variance depends on $x$. The test statistic $LM = n \cdot R^2_{\text{auxiliary}}$ is chi-square with as many degrees of freedom as variables. $H_0$: constant variance.

**Durbin-Watson (independence):**

$$DW = \frac{\sum_{t=2}^n (e_t - e_{t-1})^2}{\sum_{t=1}^n e_t^2} \approx 2(1 - \hat\rho)$$

- $e_t$: the residual of observation $t$ (actual − predicted); $e_{t-1}$: the one before it; $n$: the number of observations.

If the correlation $\hat\rho$ between consecutive residuals is 0, $DW \approx 2$; it moves toward 0 with positive autocorrelation and toward 4 with negative autocorrelation. It only makes sense when the data have a meaningful **order** (time).

**Jarque-Bera (normality):** how far are the residuals' skewness $S$ and kurtosis $K$ from their normal values (0 and 3)?

$$JB = \frac{n}{6}\left(S^2 + \frac{(K - 3)^2}{4}\right)$$

- $n$: the number of observations. Under a normal distribution $S = 0$ and $K = 3$, so the bracket is 0; the bigger the departure, the bigger JB.

$H_0$: the residuals are normal; chi-square with 2 degrees of freedom.

**Cook's distance (influential points):** how much would all predictions change if a point were removed? It takes both a large residual and high **leverage** (being far from the others in $x$). Investigate $D_i > 4/n$; $D_i > 1$ is very influential.

**Caution:** with large $n$, tests flag harmless deviations as "significant"; with small $n$ they miss serious problems. Interpret tests together with plots.

## Reading the OLS output

| Field | What it tells you |
|---|---|
| R-squared / Adj. | Share of variance explained |
| F-statistic, Prob(F) | Whether the model as a whole is significant |
| coef | The effect with the others held fixed |
| std err | Uncertainty of the coefficient estimate |
| t, P>\|t\| | $H_0$: coefficient = 0 |
| [0.025, 0.975] | 95% confidence interval. Not significant if it contains 0 |
| AIC / BIC | Model comparison, lower is better |
| Omnibus, Jarque-Bera | $H_0$: residuals are normal |
| Skew / Kurtosis | 0 / 3 under a normal distribution |
| Durbin-Watson | Between 0 and 4; 2 = no autocorrelation |
| Cond. No. | If high, suspect multicollinearity |

**Example output:** $\text{sales} = 7.03 + 0.0475 \cdot TV$, $R^2 = 0.612$. Because Prob(JB) = 1.44e-33, the hypothesis that the residuals are normal is **rejected**.

**Worked reading: the advertising-sales example** ([Linear regression](#dogrusal-regresyon), 7 years):

| Field | Value | Reading |
|---|---|---|
| coef (ads) | 4.814 | 1 unit of advertising → 4.81 units of sales on average |
| std err | 0.588 | The coefficient's uncertainty |
| t | $4.814 / 0.588 = $ 8.19 | The coefficient is 8 times its standard error |
| P>\|t\| | 0.00044 | If the true slope were 0, a t this large would be very unlikely |
| [0.025, 0.975] | [3.30, 6.33] | $4.814 \pm t_{0.975;\,5} \times 0.588 = 4.814 \pm 2.571 \times 0.588$ |
| R² / Adj. R² | 0.931 / 0.917 | Adjusted R² is penalized for 1 variable and 7 observations |
| F, Prob(F) | 67.0; 0.00044 | In a one-variable model $F = t^2$ |
| Durbin-Watson | 1.54 | A bit below 2; says nothing definite with 7 observations |
| Prob(JB) | 0.72 | Normality isn't rejected |
| Breusch-Pagan p | 0.053 | Borderline; power is very low with 7 observations |

**An influential point:** the first year (x = 7) has leverage 0.48 and residual 17.6; its Cook's distance is **1.60**, above both the threshold (4/7 = 0.57) and 1. This single point noticeably affects the slope: removing it, refitting, and reporting both results would be the honest approach.

**Confidence interval vs prediction interval:** for $x = 20$:
- The 95% confidence interval of **mean sales**: [255.2, 280.8]. "What are average sales in years with ad spend 20?"
- The 95% prediction interval of **a single year's sales**: [231.9, 304.1]. "If ad spend is 20 next year, what will sales be?" A single observation adds its own scatter to the uncertainty of the mean, so the prediction interval is always wider.

## The statsmodels OLS summary: reading it line by line

The short table above is a reminder of what each field is; this section opens every field up for someone seeing it for the first time. For each field we follow the same order: **what it is**, **which hypothesis it tests** if any, **its formula and terms**, **how to read the number**, **what to do if it signals a problem** and **a common misreading**.

### Example: a cafe's daily sales

We explain a fictional cafe's units sold over 120 days with three variables: that day's **temperature** (°C), whether it is a **weekend** (1/0) and whether there is a **promotion** that day (1/0). Because we generated the data, we know the true effects: each degree adds 6 units, a weekend 80 and a promotion 45. We fit two models for the same cafe:

- **Good model:** errors are independent and normal; the model has the right variables.
- **Problematic model:** sales carry over from day to day (today's deviation persists into tomorrow), a few festival days create extreme sales, and the model also includes **feels-like temperature**, which is nearly identical to temperature.

The figure below splits the good model's summary into three blocks. Reading always goes from top to bottom in this order: first, how good the model is as a whole; then, what each variable's effect is; last, whether the assumptions needed to trust those numbers hold.

![The three blocks of the statsmodels OLS summary](gorseller/ols_bloklar_en.png)

### Top block: the model as a whole

**Dep. Variable, Model, Method, No. Observations.** The variable being explained (sales), the method used (OLS, least squares) and the number of observations (120). The number of observations matters for checking whether rows with missing values were silently dropped: if it differs from the number of rows in your data, some rows were dropped.

**Df Model and Df Residuals.** **Degrees of freedom** are the amount of independent information left after the estimated parameters are accounted for. Df Model is the number of variables excluding the intercept ($p = 3$). Df Residuals is $n - p - 1 = 120 - 3 - 1 = 116$. As this number shrinks (many variables, few observations), standard errors grow and tests lose power; roughly at least 10–20 observations per variable are wanted.

**Covariance Type: nonrobust.** This says the standard errors were computed assuming errors are independent with constant variance. If that assumption is doubtful, the same model is fitted with `cov_type="HC3"` (robust to non-constant variance) or `cov_type="HAC"` (also robust to autocorrelation); the coefficients do not change, only the standard errors, t and p values.

**R-squared.** The **coefficient of determination** is the share of the total variation in sales explained by the model:

$$R^2 = 1 - \frac{\text{SSR}}{\text{SST}} = 1 - \frac{\sum_i (y_i - \hat y_i)^2}{\sum_i (y_i - \bar y)^2}$$

Terms: $y_i$ is actual sales, $\hat y_i$ the model's prediction, $\bar y$ average sales; **SSR** (sum of squared residuals) is the sum of squares the model cannot explain, and **SST** (total sum of squares) is the squared error we would make predicting with the mean alone, without any variable.

*Reading:* 0.811 in the good model: 81% of the day-to-day differences in sales are explained by temperature, weekend and promotion. *Misreading 1:* "R² is high, so the model is right." The problematic model's R² is 0.689 too, yet, as we will see below, its coefficients are misleading; R² says nothing about the assumptions. *Misreading 2:* "R² is low, so the model is useless." In data involving human behaviour (customer spending, clicks) even R² = 0.2 can be valuable; what matters is that the coefficients are reliable and the model serves its purpose.

**Adj. R-squared.** R² rises or stays the same every time a variable is added to the model, even a meaningless one. **Adjusted R²** penalises the number of variables:

$$R^2_{\text{adj}} = 1 - (1 - R^2)\,\frac{n - 1}{n - p - 1}$$

Terms: $n$ is the number of observations, $p$ the number of variables (excluding the intercept). In the good model, $1 - (1 - 0.8106) \times 119/116 = 0.806$. A large gap between R² and Adj. R² means the model contains useless variables. When comparing models with different numbers of variables, use Adj. R² (or AIC/BIC), not R².

**F-statistic and Prob (F-statistic).** The **F test** asks "are all the variables' coefficients zero at once?", i.e. whether the model is better than predicting with the mean alone.

$$H_0: \beta_1 = \beta_2 = \dots = \beta_p = 0, \qquad F = \frac{(\text{SST} - \text{SSR})/p}{\text{SSR}/(n - p - 1)}$$

Terms: the numerator is the variation explained by the model per variable; the denominator is the unexplained variation per degree of freedom. If $H_0$ is true, F comes out around 1. Prob (F-statistic) is the probability of seeing an F this large if $H_0$ were true. In the good model F = 165.5 with probability $9.5 \times 10^{-42}$: the model is clearly better than the mean. *Misreading:* "F is significant, so every variable matters." The F test only says at least one is non-zero; in the problematic model F is significant (63.7), yet temperature and feels-like temperature are each non-significant on their own.

**Log-Likelihood.** The log of the probability that the model, under normally distributed errors, generates the observed data. For OLS it has the closed form

$$\ell = -\frac{n}{2}\left[\ln(2\pi) + \ln\frac{\text{SSR}}{n} + 1\right]$$

It is not interpreted on its own (it has no unit and shrinks as the data grow); its size only matters when comparing models fitted on **the same data**: the larger (closer to zero) fits better. In the good model it is $-574.48$.

**AIC and BIC.** Two information criteria balance fit against complexity:

$$\text{AIC} = -2\ell + 2k, \qquad \text{BIC} = -2\ell + k \ln n$$

Terms: $\ell$ is the log-likelihood, $k$ the number of estimated coefficients (including the intercept; here 4), $n$ the number of observations. In the good model $\text{AIC} = 1148.97 + 8 = 1157.0$ and $\text{BIC} = 1148.97 + 4 \times \ln 120 = 1168.1$. Smaller is preferred. When $\ln n > 2$ ($n \ge 8$), BIC penalises an extra variable more heavily than AIC, so it leans towards simpler models. *Misreading:* comparing the AIC of models with different dependent variables (for example sales and log sales); that comparison is meaningless.

### Middle block: the coefficients

| Field | What it says | Temperature row in the good model |
|---|---|---|
| coef | How much the prediction changes when this variable rises by 1 unit, holding the others fixed | 6.128: on the same kind of day, 1 °C warmer weather means 6.1 more units sold on average |
| std err | The uncertainty of the coefficient estimate; how much it would move with a new 120-day sample from the same process | 0.454 |
| t | coef / std err: how many standard errors the coefficient is from zero | $6.128 / 0.454 = 13.50$ |
| P>\|t\| | The probability of a \|t\| this large if $H_0: \beta = 0$ were true | 0.000 (very small) |
| [0.025, 0.975] | The 95% confidence interval | [5.23, 7.03] |

**coef.** A coefficient is always interpreted **with its unit** and with the phrase **"holding the others fixed"**. The weekend coefficient is 87.2: with temperature and promotion the same, weekend days sell 87 units more than weekdays on average. For 0/1 variables the coefficient is the average difference between the two groups. **const** (the intercept, 192.95) is the prediction when all variables are zero: a 0 °C weekday without a promotion. If the variables' zero values are meaningless, the intercept is not interpreted on its own.

**std err.** The standard error is computed as

$$\text{se}(\hat\beta_j) = \sqrt{\hat\sigma^2\, \big[(X^\top X)^{-1}\big]_{jj}}, \qquad \hat\sigma^2 = \frac{\text{SSR}}{n - p - 1}$$

Terms: $\hat\sigma^2$ is the estimated error variance, $(X^\top X)^{-1}$ the inverse of the matrix carrying the relationships among the variables, and $jj$ its $j$-th diagonal element. The standard error grows with three things: more error noise, fewer observations, and a variable strongly related to the other variables (collinearity; VIF below).

**t and P>|t|.** $t = \hat\beta_j / \text{se}(\hat\beta_j)$; if $H_0$ is true it follows a t distribution with $n - p - 1$ degrees of freedom. Roughly, $|t| > 2$ means significant at 5%. *Misreading 1:* "p = 0.000, so the effect is huge." A p-value measures how distinguishable the effect is from zero, not its size; the size is in coef and the confidence interval. *Misreading 2:* "p > 0.05, so there is no effect." In the problematic model temperature has p = 0.131, while the true effect is 6; the non-significance comes from a standard error inflated by collinearity.

**[0.025, 0.975].** The 95% confidence interval is $\hat\beta_j \pm t_{0.975;\,n-p-1} \times \text{se}$: $6.128 \pm 1.981 \times 0.454 = [5.23,\ 7.03]$. It means: "if we applied the same method to many new samples, 95% of the intervals built this way would contain the true value." If the interval excludes zero, the coefficient is significant at 5%. The **width** of the interval is more informative than the p-value: for temperature, [5.2, 7.0] in the good model is narrow and useful; [−4.4, 33.6] in the problematic model says "temperature might reduce sales, or multiply them by five".

![Coefficients and confidence intervals: good and problematic model](gorseller/ols_katsayi_en.png)

### Bottom block: residual diagnostics

The bottom block checks the assumptions on which the middle block's standard errors, t and p values rest. A problem here does not always distort the coefficients themselves, but it changes how much we can trust them.

**Skew.** Measures the symmetry of the residual distribution:

$$S = \frac{\frac{1}{n}\sum_i e_i^3}{\left(\frac{1}{n}\sum_i e_i^2\right)^{3/2}}$$

Terms: $e_i$ is the residual of observation $i$ (actual − predicted). It is 0 for a normal distribution. A positive value means a long right tail (the model badly underpredicts some days), a negative value a long left tail. Roughly, |S| < 0.5 is small, 0.5–1 moderate and above 1 marked skewness. 0.44 in the good model, 2.13 in the problematic one: the model badly underpredicts festival days.

**Kurtosis.** Measures how heavy the tails are:

$$K = \frac{\frac{1}{n}\sum_i e_i^4}{\left(\frac{1}{n}\sum_i e_i^2\right)^{2}}$$

The value statsmodels reports is **not excess** kurtosis but raw kurtosis: it is **3** for a normal distribution (some libraries subtract 3 and report 0; do not mix them up). Well above 3 means residuals far from the mean occur more often than a normal distribution would suggest. 2.88 in the good model, 11.97 in the problematic one.

![Residual distributions: good and problematic model](gorseller/ols_artik_dagilim_en.png)

**Jarque-Bera (JB) and Prob(JB).** A normality test that combines skewness and kurtosis:

$$H_0: \text{residuals are normal}, \qquad \text{JB} = \frac{n}{6}\left(S^2 + \frac{(K - 3)^2}{4}\right) \sim \chi^2_2$$

- $\sim \chi^2_2$: if $H_0$ is true, JB follows a chi-square distribution with 2 degrees of freedom; the p-value is read from it.

In the good model $\text{JB} = \frac{120}{6}(0.437^2 + (2.883 - 3)^2/4) = 3.90$ with p = 0.143: normality is not rejected. In the problematic model JB = 493 and p ≈ 0: clearly rejected.

**Omnibus and Prob(Omnibus).** The D'Agostino–Pearson test asks the same question; it first transforms skewness and kurtosis into standard normal z values and sums their squares: $K^2 = Z_S^2 + Z_K^2 \sim \chi^2_2$. It usually agrees with JB; JB is less reliable in small samples, while Omnibus's transformations account for small samples better. 3.96 (p = 0.138) in the good model, 76.9 (p < 0.001) in the problematic one.

*Reading normality tests:* normal residuals are not needed for the coefficients themselves (the OLS estimate is unbiased without normality); they are needed for the exactness of t and F tests in small samples. In large samples the Central Limit Theorem already makes the coefficients approximately normal. *Misreading:* "Prob(JB) is small, the model is garbage." Look for the cause first: in the problematic model, normality fails because of just three festival days; removing them raises the JB p-value to 0.82. *How to fix it:* try to understand the extreme days (a festival indicator can enter the model), try a log transform for a skewed target, do not get hung up on the test's sensitivity in large samples, and look at a Q-Q plot.

**Durbin-Watson.** Measures the correlation between successive residuals (autocorrelation):

$$\text{DW} = \frac{\sum_{t=2}^{n}(e_t - e_{t-1})^2}{\sum_{t=1}^{n} e_t^2} \approx 2(1 - \hat\rho)$$

Terms: $e_t$ is day $t$'s residual, and $\hat\rho$ the correlation between today's residual and yesterday's. The value lies between 0 and 4: **2** means no autocorrelation, **below 2** positive autocorrelation (a cafe that sells more than expected today also does tomorrow), **above 2** negative autocorrelation. A practical rule accepts 1.5–2.5; for a firm decision there are critical value tables (lower and upper bounds $d_L$, $d_U$) that depend on the number of observations and variables. 2.04 in the good model. 1.26 in the problematic model: the lag-1 residual correlation is 0.37, and indeed $2(1 - 0.37) = 1.26$.

![Residuals over time: good and problematic model](gorseller/ols_artik_zaman_en.png)

*Why it matters:* with autocorrelation the coefficients stay unbiased but the standard errors come out **too small**, because similar successive observations are counted as if they were independent information. Result: confidence intervals too narrow, p-values smaller than they should be. *How to fix it:* HAC (Newey-West) standard errors (`cov_type="HAC"`), adding a missing time variable (trend, season, lagged dependent variable), or [time series models](#arima). *Misreading:* interpreting DW for data whose order is meaningless. For data sorted by customer ID, DW has no meaning; the test only makes sense when the observations have a natural order (time, space).

**Cond. No. (condition number).** The ratio of the largest to the smallest singular value of the variable matrix (including the intercept). It measures how "sensitive" inverting the matrix is, i.e. how much a small change in the data could move the coefficients. statsmodels adds a "strong multicollinearity" warning when it exceeds 1,000.

This is the most misread field, because it **depends on units**. If we give temperature in Kelvin instead of Celsius (adding 273.15 to every value), the model stays exactly the same: R², coefficients and p-values do not change. But Cond. No. jumps from 62.6 to 14,262, because Kelvin temperature points almost in the same direction as the intercept. Conversely, in the problematic model, which has a real collinearity problem, Cond. No. is only 103. The **VIF** (variance inflation factor), on the other hand, does not depend on units and shows the right problem:

$$\text{VIF}_j = \frac{1}{1 - R_j^2}$$

Terms: $R_j^2$ is the R² of a regression of variable $j$ on the other variables. VIF says by how many times the coefficient's variance is inflated by collinearity; above 5–10 is problematic. In the problematic model temperature and feels-like temperature have a VIF of 258: the standard error is inflated about $\sqrt{258} \approx 16$ times. In the Kelvin model VIF is 1.

![Cond. No. versus VIF: a change of unit and real collinearity](gorseller/ols_condno_vif_en.png)

*How to fix it:* when you see a high Cond. No., compute VIF first. If VIF is low, the problem is scale; centring or standardising the variables lowers the number without changing the model. If VIF is high, drop one of the variables carrying the same information, combine them (for example average them), or use [Ridge regression](#regularization).

**Notes.** The notes under the summary should be read too. [1] always appears and reminds you that the standard errors assume the error covariance is correctly specified. If [2] appears, it says Cond. No. is large; check it with VIF as above.

### Two summaries side by side: reading step by step

The problematic model's summary:

```text
                 coef    std err          t      P>|t|      [0.025      0.975]
------------------------------------------------------------------------------
const        223.4109     11.597     19.264      0.000     200.439     246.383
temperature   14.6111      9.608      1.521      0.131      -4.420      33.642
feels_like    -9.0088      9.536     -0.945      0.347     -27.898       9.881
weekend       86.5161      7.949     10.883      0.000      70.770     102.262
promo         38.5776      8.099      4.763      0.000      22.534      54.621
==============================================================================
Omnibus:                       76.945   Durbin-Watson:                   1.259
Prob(Omnibus):                  0.000   Jarque-Bera (JB):              493.048
Skew:                           2.128   Prob(JB):                    8.63e-108
Kurtosis:                      11.972   Cond. No.                         103.
```

| Step | Where to look | Good model | Problematic model | What it means | What to do |
|---|---|---|---|---|---|
| 1 | R², Adj. R², Prob(F) | 0.811 / 0.806 / ≈0 | 0.689 / 0.678 / ≈0 | Both beat the mean; R² does not reveal problems | Do not decide before reading the bottom block |
| 2 | Signs and sizes of coefficients | Temperature 6.1; all sensible | Temperature 14.6, feels-like −9.0 | Two near-identical variables split the effect arbitrarily; each non-significant alone | Compute VIF |
| 3 | Confidence intervals | Narrow | Temperature [−4.4, 33.6] | Almost nothing is known about the effect | Remove the collinearity |
| 4 | Skew, Kurtosis, Omnibus, JB | 0.44 / 2.88 / p 0.14 / p 0.14 | 2.13 / 11.97 / p ≈ 0 / p ≈ 0 | Extreme days in the right tail | Plot residuals over time, find the extreme days |
| 5 | Durbin-Watson | 2.04 | 1.26 | Successive days' residuals are related (ρ ≈ 0.37); standard errors too optimistic | HAC standard errors, a time variable |
| 6 | Cond. No. (and VIF) | 62.6 (VIF 1) | 103 (VIF 258) | Cond. No. looks low but there is real collinearity | Drop feels-like temperature |

The effect of the fix: dropping feels-like temperature lowers temperature's standard error from 9.61 to 0.60; with autocorrelation-robust HAC standard errors it becomes 1.00. The HAC error is 67% larger than the classical one: ignoring the autocorrelation would understate the uncertainty by 40%.

### Code for this section

The code below generates both data sets, prints both summaries and recomputes the summary's numbers by hand from the formulas; the "by_hand" and "statsmodels" columns being equal checks the formulas. It then shows the Durbin-Watson–autocorrelation relationship, the difference between VIF and Cond. No., and the effect of the fix on the standard errors. The output below is the part after the two summaries.

```python
import numpy as np, pandas as pd, statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor
from statsmodels.stats.stattools import durbin_watson, jarque_bera, omni_normtest
rng = np.random.default_rng(8)

# Fictional data: a cafe's daily sales (units) over 120 days. Temperature, weekend, promotion
n = 120
day = np.arange(n)
temperature = 18 + 8 * np.sin(2 * np.pi * day / 120) + rng.normal(0, 2, n)
weekend = (day % 7 >= 5).astype(float)
promo = (rng.random(n) < 0.25).astype(float)
X = pd.DataFrame(dict(temperature=temperature, weekend=weekend, promo=promo))

# A) "Good" data: independent, normal errors
y_good = pd.Series(200 + 6 * temperature + 80 * weekend + 45 * promo + rng.normal(0, 30, n), name="sales")
m_good = sm.OLS(y_good, sm.add_constant(X)).fit()
print(m_good.summary())

# B) "Problematic" data: errors follow each other (AR(1), rho = 0.75), a few extreme days
#    and the model also has "feels-like temperature", nearly identical to temperature
e = np.zeros(n); u = rng.normal(0, 22, n)
for t in range(1, n): e[t] = 0.75 * e[t - 1] + u[t]
e[[20, 55, 90]] += [160, 190, 150]                          # festival days
y_prob = pd.Series(200 + 6 * temperature + 80 * weekend + 45 * promo + e, name="sales")
Xb = X.copy(); Xb.insert(1, "feels_like", temperature + rng.normal(0, 0.4, n))
m_prob = sm.OLS(y_prob, sm.add_constant(Xb)).fit()
print(m_prob.summary())

# Recomputing the summary's numbers by hand (good model)
m = m_good; e_i = m.resid.values; k = m.df_model + 1
SSR, SST = np.sum(e_i ** 2), np.sum((y_good.values - y_good.mean()) ** 2)
ll = -n / 2 * (np.log(2 * np.pi) + np.log(SSR / n) + 1)
S = np.mean(e_i ** 3) / np.mean(e_i ** 2) ** 1.5; Kt = np.mean(e_i ** 4) / np.mean(e_i ** 2) ** 2
check = pd.DataFrame([
    ("R-squared", 1 - SSR / SST, m.rsquared), ("Adj. R-squared", 1 - (1 - m.rsquared) * (n - 1) / (n - k), m.rsquared_adj),
    ("F-statistic", ((SST - SSR) / m.df_model) / (SSR / m.df_resid), m.fvalue), ("Log-Likelihood", ll, m.llf),
    ("AIC", -2 * ll + 2 * k, m.aic), ("BIC", -2 * ll + k * np.log(n), m.bic),
    ("t (temperature)", m.params["temperature"] / m.bse["temperature"], m.tvalues["temperature"]),
    ("Skew", S, jarque_bera(e_i)[2]), ("Kurtosis", Kt, jarque_bera(e_i)[3]),
    ("Jarque-Bera", n / 6 * (S ** 2 + (Kt - 3) ** 2 / 4), jarque_bera(e_i)[0]),
    ("Durbin-Watson", np.sum(np.diff(e_i) ** 2) / SSR, durbin_watson(e_i)),
    ("Cond. No.", np.linalg.cond(m.model.exog), m.condition_number)], columns=["field", "by_hand", "statsmodels"])
print("\n", check.round(4).to_string(index=False))

# Durbin-Watson and autocorrelation: DW ≈ 2(1 - rho)
e_p = m_prob.resid.values; rho_hat = np.corrcoef(e_p[1:], e_p[:-1])[0, 1]
print(f"\nProblematic model: lag-1 residual correlation {rho_hat:.3f}, 2(1 - rho) = {2*(1-rho_hat):.3f}, DW = {durbin_watson(e_p):.3f}")

# VIF and Cond. No.: collinearity or scale?
def vif(D):
    A = sm.add_constant(D); return {c: round(float(variance_inflation_factor(A.values, i)), 1) for i, c in enumerate(A.columns) if c != "const"}
print("VIF, problematic model:", vif(Xb))
Xk = X.copy(); Xk["temperature"] = Xk["temperature"] + 273.15                       # same temperature, in Kelvin
mk = sm.OLS(y_good, sm.add_constant(Xk)).fit()
print(f"Cond. No. with Celsius {m_good.condition_number:.1f}, with Kelvin {mk.condition_number:.1f}; VIF Kelvin {vif(Xk)}; same R²: {np.isclose(mk.rsquared, m_good.rsquared)}; temperature coefficient {m_good.params['temperature']:.4f} / {mk.params['temperature']:.4f}")

# Fixed problematic model: drop feels-like, HAC (Newey-West) standard errors
m_fix = sm.OLS(y_prob, sm.add_constant(X)).fit(cov_type="HAC", cov_kwds={"maxlags": 5})
m_naive = sm.OLS(y_prob, sm.add_constant(X)).fit()
tab = pd.DataFrame({"problematic: coef": m_prob.params, "problematic: std err": m_prob.bse,
                    "without feels_like: std err": m_naive.bse, "without feels_like + HAC: std err": m_fix.bse}).round(2)
print("\n", tab.to_string())
print(f"Omnibus p {omni_normtest(e_p)[1]:.2e}; Jarque-Bera p without the extreme days:",
      f"{jarque_bera(np.delete(m_naive.resid.values, [20, 55, 90]))[1]:.3f}")
```

```text
          field   by_hand  statsmodels
      R-squared    0.8106       0.8106
 Adj. R-squared    0.8057       0.8057
    F-statistic  165.5208     165.5208
 Log-Likelihood -574.4842    -574.4842
            AIC 1156.9683    1156.9683
            BIC 1168.1183    1168.1183
t (temperature)   13.5015      13.5015
           Skew    0.4374       0.4374
       Kurtosis    2.8832       2.8832
    Jarque-Bera    3.8951       3.8951
  Durbin-Watson    2.0353       2.0353
      Cond. No.   62.5878      62.5878

Problematic model: lag-1 residual correlation 0.370, 2(1 - rho) = 1.261, DW = 1.259
VIF, problematic model: {'temperature': 257.9, 'feels_like': 257.8, 'weekend': 1.0, 'promo': 1.0}
Cond. No. with Celsius 62.6, with Kelvin 14261.7; VIF Kelvin {'temperature': 1.0, 'weekend': 1.0, 'promo': 1.0}; same R²: True; temperature coefficient 6.1276 / 6.1276

              problematic: coef  problematic: std err  without feels_like: std err  without feels_like + HAC: std err
const                   223.41                 11.60                        11.56                              14.71
feels_like               -9.01                  9.54                          NaN                                NaN
promo                    38.58                  8.10                         8.08                               8.67
temperature              14.61                  9.61                         0.60                               1.00
weekend                  86.52                  7.95                         7.94                               8.72
Omnibus p 1.96e-17; Jarque-Bera p without the extreme days: 0.821
```

**In short:** an OLS summary is read from top to bottom. The top block shows the model's overall fit, the middle block each variable's effect and uncertainty, and the bottom block the assumptions on which that uncertainty calculation rests. R² and p-values alone are not enough; look together at the coefficients' signs and the width of their confidence intervals, the warnings in the bottom block and, where needed, VIF and residual plots.

## Python

```python
import numpy as np, pandas as pd
import statsmodels.formula.api as smf
import statsmodels.stats.api as sms
from statsmodels.stats.stattools import durbin_watson, jarque_bera
import statsmodels.api as sm

df = pd.DataFrame({'ads': [7, 11, 15, 22, 26, 28, 31],
                   'sales': [223, 215, 233, 264, 305, 316, 320]})
m = smf.ols('sales ~ ads', data=df).fit()
print(m.summary())

e = m.resid
sms.het_breuschpagan(e, m.model.exog)          # (LM, p, F, p_F): p = 0.053
durbin_watson(e)                              # 1.54
jarque_bera(e)                                # (JB, p = 0.72, skew, kurtosis)

infl = m.get_influence()
infl.hat_matrix_diag.round(3)                 # leverage: first point 0.481
infl.cooks_distance[0].round(2)               # first point 1.60

# Robust (heteroscedasticity-consistent) standard errors
m.get_robustcov_results(cov_type='HC3').summary()
# Robust to autocorrelation in time series: cov_type='HAC', cov_kwds={'maxlags': 2}

# Confidence and prediction intervals
m.get_prediction(pd.DataFrame({'ads': [20]})).summary_frame(alpha=0.05)

# Plots
# sm.qqplot(e, line='45', fit=True); sm.graphics.influence_plot(m)
```

## Common mistakes

- **Expecting the variables to be normal:** the normality assumption is about the residuals.
- **Looking only at tests:** most tests can't see a linearity problem; look at the residual plot.
- **Calling things "significant" with classic standard errors under heteroscedasticity:** use robust SEs.
- **Ignoring Durbin-Watson in a time series:** autocorrelation inflates p-values badly.
- **Silently deleting an influential point:** first check the data are correct; if you delete it, report both versions.
- **Mistaking the confidence interval for a single observation's range:** a single prediction needs a prediction interval.

## Test yourself

<details><summary><b>1. On the residual vs fitted plot, residuals form a funnel: narrow for small fitted values, wide for large ones. Which assumption is broken, and are the coefficients biased?</b></summary>

**Constant variance** (heteroscedasticity). The coefficients are **unbiased**, but standard errors and p-values aren't trustworthy. Use robust (HC3) standard errors, $\log y$ or weighted least squares.
</details>

<details><summary><b>2. In a time series regression, Durbin-Watson = 0.6. What does it mean, and what is the approximate autocorrelation?</b></summary>

Strong **positive autocorrelation**: consecutive residuals are alike. $DW \approx 2(1 - \hat\rho)$ → $\hat\rho \approx 1 - 0.6/2 = $ **0.7**. Standard errors are too small; you need lag variables, a time series model or HAC standard errors.
</details>

<details><summary><b>3. A coefficient is 2.5 with standard error 1.0; there are 30 observations and 2 variables. What are the t value and the approximate 95% confidence interval?</b></summary>

$t = 2.5 / 1.0 = $ **2.5**. Degrees of freedom $30 - 3 = 27$, $t_{0.975} \approx 2.05$. The confidence interval is $2.5 \pm 2.05 = $ **[0.45, 4.55]**: it excludes 0, so significant at the 5% level.
</details>

<details><summary><b>4. With 50,000 observations, Jarque-Bera gives p < 0.001 for the residuals but the Q-Q plot is nearly straight. Should you worry?</b></summary>

Most likely **no**. With very large $n$ the test also catches deviations that don't matter in practice; thanks to the central limit theorem the coefficients' confidence intervals are still right. For prediction intervals, looking at the shape of the tails is enough.
</details>

<details><summary><b>5. Why is a prediction interval always wider than a confidence interval?</b></summary>

The confidence interval contains only the uncertainty of the **mean** (the regression line) and shrinks toward zero as $n$ grows. The prediction interval also contains **a single observation's** own noise ($\sigma^2$); that part doesn't go away however large the data.
</details>

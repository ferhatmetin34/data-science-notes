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

If the correlation $\hat\rho$ between consecutive residuals is 0, $DW \approx 2$; it moves toward 0 with positive autocorrelation and toward 4 with negative autocorrelation. It only makes sense when the data have a meaningful **order** (time).

**Jarque-Bera (normality):** how far are the residuals' skewness $S$ and kurtosis $K$ from their normal values (0 and 3)?

$$JB = \frac{n}{6}\left(S^2 + \frac{(K - 3)^2}{4}\right)$$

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

**The output from the notes:** $\text{sales} = 7.03 + 0.0475 \cdot TV$, $R^2 = 0.612$. Because Prob(JB) = 1.44e-33, the hypothesis that the residuals are normal is **rejected**.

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

## Why this topic exists

Once you've built a regression, two questions follow: **How good is the model?** and **Which variables should stay in it?** $R^2$ tries to answer the first, AIC and BIC the second. VIF measures a sneaky problem: when variables are very similar to each other, the model predicts well and yet the coefficients become meaningless.

> **In real life:** a property site builds a model explaining house price by floor area and number of rooms. The model predicts prices very well ($R^2 = 0.99$), but the report says "the effect of the number of rooms is not significant". The next month a few houses are added and the rooms coefficient drops to a quarter. The problem isn't that rooms don't matter; floor area and number of rooms carry almost the same information (**multicollinearity**).

## R² and adjusted R²

$$R^2 = 1 - \frac{\sum (y_i-\hat{y}_i)^2}{\sum (y_i-\bar{y})^2} \qquad R^2_{adj} = 1-(1-R^2)\frac{n-1}{n-p-1}$$

It compares your model with a model that "always predicts the mean":

- $R^2 = 0$: as good as the mean model
- $R^2 < 0$: worse than the mean model
- $R^2 = 1$: perfect

The range is $(-\infty, 1]$. Adding variables never lowers $R^2$, even useless ones. That's why you look at adjusted $R^2$. A high $R^2$ alone doesn't mean a good model; check the residual plot too.

**Intuition:** $\sum (y - \bar y)^2$ (SST) answers "if I built no model and told everyone the mean, how wrong would I be?". $\sum (y - \hat y)^2$ (SSE) is the error left after the model. $R^2$ says how much of the error the model removed.

**Example:** in the ad-sales data on the [Linear regression](#dogrusal-regresyon) page, SST = 12,452 and SSE = 864.7: $R^2 = 1 - 864.7 / 12{,}452 = 0.931$. With $n = 7$ and $p = 1$:

$$R^2_{adj} = 1 - (1 - 0.931) \cdot \frac{6}{5} = 0.917$$

**Adding a meaningless column:** add the column $z = (2, 5, 3, 1, 4, 4, 2)$, which has nothing to do with sales.

| | Ads only | Ads + z |
|---|---|---|
| SSE | 864.7 | 858.1 |
| $R^2$ | 0.9306 | 0.9311 (a little **higher**) |
| Adjusted $R^2$ | 0.9167 | 0.8966 (**lower**) |
| p-value of z | | 0.87 |

$R^2$ went up because least squares could use $z$ to explain a tiny part of the noise. Adjusted $R^2$ went down because the factor $\frac{n-1}{n-p-1}$ rose from $6/5$ to $6/4$: you spent a parameter and got almost nothing for it.

**Careful:** another random column, $(4, 1, 3, 2, 5, 3, 4)$, **raises** adjusted $R^2$ to 0.951 on the same data (p = 0.10). With 7 observations it's easy to find columns that look useful by chance. Adjusted $R^2$ is a correction, not a guarantee; the real test is data the model hasn't seen ([Cross-validation](#capraz-dogrulama)).

**When is $R^2$ negative?** Not on training data for OLS (with an intercept). On test data it can be: let the true values be $(10, 20, 30)$ and the predictions $(30, 10, 20)$. SSE $= 400 + 100 + 100 = 600$, SST $= 100 + 0 + 100 = 200$, $R^2 = 1 - 600/200 = -2$. Saying 20 to everyone would beat this model.

<!-- sim:r2lab -->

## AIC and BIC

$$AIC = 2k - 2\ln(\hat{L}) \qquad BIC = k\ln(n) - 2\ln(\hat{L})$$

- $k$: the number of parameters in the model; $n$: the number of observations.
- $\hat L$: the likelihood the model reaches with its best parameters (how well it explains the data). The smaller $-2\ln\hat L$, the better the fit.
- $2k$ and $k\ln(n)$: the complexity penalty. A smaller AIC/BIC means a better model.

For regression with normal errors: $AIC = n\ln(SSE/n) + 2k$ (up to constants).

Both reward fit and penalize the number of parameters. **Pick the lower one.** BIC penalizes more heavily once $n \ge 8$ and prefers simpler models. Values are only compared between models fitted to the same data.

**Intuition:** $-2\ln\hat L$ is the "how well the model explains the data" part; you pay a **price** for each parameter. In AIC the price is 2, in BIC $\ln n$ (4.6 for n = 100). A new variable earns its place only if it improves the fit by more than its price.

**Example (same data, $k$ = number of parameters including the intercept):**

| | Ads only ($k = 2$) | Ads + z ($k = 3$) |
|---|---|---|
| $n \ln(SSE/n)$ | $7 \ln(864.7/7) = 33.72$ | $7 \ln(858.1/7) = 33.66$ |
| AIC (+ 2k) | **37.72** | 39.66 |
| BIC (+ k ln 7) | **37.61** | 39.50 |

$z$ improved the fit by only 0.05 but costs 2 (AIC) or 1.95 (BIC): both pick the ads-only model. statsmodels' `m.aic` includes the constants, so it shows different numbers such as 57.58 and 59.53; **the differences are the same** (1.94).

**How to read the difference?** The absolute value means nothing; the difference ($\Delta$) from the best model matters. A common rule: $\Delta < 2$ the models are practically equivalent, $4$-$7$ clearly weaker, $> 10$ essentially no support.

**AICc for small samples:** when the number of parameters approaches $n$, AIC's penalty is too weak. The corrected version:

$$AICc = AIC + \frac{2k(k+1)}{n - k - 1}$$

- $k$: the number of parameters; $n$: the number of observations. As $n$ grows the extra term goes to zero and AICc equals AIC.

In the example with $n = 7$, AICc is 40.72 vs 47.66: the difference grows from 1.94 to 6.95. Roughly, use AICc when $n / k < 40$.

**AIC or BIC?** AIC targets prediction performance and is willing to take a few extra variables. BIC aims to find "the true model" and picks simpler models at large $n$. If they pick different models, the variables in between are borderline; decide with cross-validation.

## Multicollinearity

Two people push a car together and it moves. You can easily measure the total pushing force, but if they always pushed **side by side**, there's no way to tell who pushed how much. Regression likewise learns coefficients from the moments when the variables change **independently** of each other. If two variables always move together, there's little to learn from.

**Example: 8 houses**

| m² | Rooms | Age | Price (million TL) |
|---|---|---|---|
| 60 | 2 | 30 | 2.1 |
| 75 | 3 | 5 | 3.4 |
| 80 | 3 | 22 | 2.9 |
| 95 | 3 | 12 | 3.6 |
| 110 | 4 | 8 | 4.6 |
| 120 | 4 | 25 | 4.2 |
| 140 | 5 | 3 | 6.0 |
| 160 | 6 | 15 | 6.3 |

The correlation between m² and rooms is **0.98**. The three-variable model:

| | Coefficient | Std error | p |
|---|---|---|---|
| m² | 0.0243 | 0.0091 | 0.055 |
| Rooms | 0.376 | 0.247 | 0.203 |
| Age | −0.0319 | 0.0069 | 0.010 |

$R^2 = 0.993$ and the F test for the whole model has p = 0.00008. **Symptom:** the model as a whole is very strong, yet m² and rooms are individually "not significant". With m² alone (plus age) in the model, its coefficient is 0.0378 with standard error 0.0021: 18 standard errors, extremely precise.

**Second symptom, instability:** drop the 95 m² house and refit. The rooms coefficient goes **0.376 → 0.094** (a quarter), and m² goes 0.0243 → 0.0339. One house changes the answer to "how much does one room add to the price?" fourfold.

Multicollinearity:
- **doesn't bias** the coefficients, but inflates their variance;
- doesn't hurt predictions (as long as the variables keep moving together);
- can **flip the sign** of coefficients: absurd results like "more rooms, lower price".

## VIF

$$VIF_k = \frac{1}{1-R_k^2}$$

$R_k^2$: the $R^2$ from regressing variable $k$ on the other variables. VIF = 1.9 means the coefficient's variance is 90% larger than it would be without collinearity.

| VIF | Interpretation |
|---|---|
| 1 | No relationship |
| 1 – 5 | Moderate |
| 5 – 10 | High |
| > 10 | Serious problem |

A high VIF isn't always a problem: with $x$ and $x^2$ together, with dummies for 3+ levels, or when you only care about prediction, it can usually be ignored.

**By hand (house data):** regress m² on rooms and age. $R^2_{m^2} = 0.963$:

$$VIF_{m^2} = \frac{1}{1 - 0.963} = \frac{1}{0.037} = 27.1$$

| Variable | $R_k^2$ | VIF | Interpretation |
|---|---|---|---|
| m² | 0.963 | 27.1 | Serious |
| Rooms | 0.965 | 28.5 | Serious |
| Age | 0.226 | 1.29 | Fine |

**Effect on the standard error:** VIF multiplies the variance, so the standard error grows by its square root. $\sqrt{27.1} = 5.2$: the standard error of m² is about 5 times what it would be without rooms in the model. The confidence interval is 5 times wider.

**The $x$ and $x^2$ example:** for $x = 1, 2, \dots, 10$, the correlation between $x$ and $x^2$ is 0.975, VIF about 20. But if you first subtract the mean from $x$ ($x - 5.5$), the correlation drops to 0 and VIF to 1. The model gives the same predictions; only the interpretation of the coefficients changes. That's why a high VIF on polynomial terms is usually no worry.

<!-- sim -->

## Fixes

| Fix | What it does | In the house example |
|---|---|---|
| Drop one | Leaves the information to a single variable | m² + age: m² coefficient 0.0378, std error 0.0021, $R^2$ = 0.990 |
| Combine | Makes one "size" score from two variables | Mean of standardized m² and rooms: coefficient 1.23, std error 0.056, $R^2$ = 0.993 |
| Ridge | Penalizes coefficients, pulls them toward each other | Standardized coefficients at α = 0: m² 0.78 / rooms 0.45; at α = 1: 0.60 / 0.56 |
| PCA | Turns variables into uncorrelated components | The general form of "combine" ([PCA](#pca)) |
| More data | Adds observations where the variables differ | The more small houses with many rooms, the better |
| Do nothing | If the goal is prediction only | Predictions are already good |

**The cost of dropping one:** the dropped variable's effect is loaded onto the one that stays. The m² coefficient rose from 0.0243 to 0.0378, because it now carries "m² plus the extra rooms that come with it". Fine for prediction; interpreting it as "the pure effect of one square metre" would be wrong ([Causal inference](#nedensellik)).

## Python

```python
import pandas as pd, statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor

d = pd.DataFrame({'m2':    [60, 75, 80, 95, 110, 120, 140, 160],
                  'rooms': [2, 3, 3, 3, 4, 4, 5, 6],
                  'age':   [30, 5, 22, 12, 8, 25, 3, 15],
                  'price': [2.1, 3.4, 2.9, 3.6, 4.6, 4.2, 6.0, 6.3]})

X = sm.add_constant(d[['m2', 'rooms', 'age']])
pd.Series([variance_inflation_factor(X.values, i) for i in range(1, X.shape[1])],
          index=X.columns[1:]).round(2)       # m2 27.1, rooms 28.5, age 1.29

m = sm.OLS(d.price, X).fit()
m.rsquared, m.rsquared_adj, m.aic, m.bic     # statsmodels aic/bic include constants

# Compare two models: lower AIC/BIC
m2 = sm.OLS(d.price, sm.add_constant(d[['m2', 'age']])).fit()
pd.DataFrame({'AIC': [m.aic, m2.aic], 'BIC': [m.bic, m2.bic],
              'adjR2': [m.rsquared_adj, m2.rsquared_adj]}, index=['m2+rooms+age', 'm2+age'])

# Ridge (standardize first)
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge
Z = StandardScaler().fit_transform(d[['m2', 'rooms', 'age']])
Ridge(alpha=1).fit(Z, d.price).coef_          # [0.60, 0.56, -0.28]
```

## Common mistakes

- **Taking a high $R^2$ for a good model:** the residual plot may be curved, and it may collapse on test data.
- **Comparing $R^2$ or AIC of models with different $y$:** the AICs of a $y$ model and a $\log y$ model can't be compared directly; neither can AICs on different data.
- **Dropping a variable right away because its p-value is large:** with multicollinearity, look at VIF first; two variables may matter a lot together.
- **Always trying to fix a high VIF:** not needed for polynomials, dummies or pure prediction.
- **Reading VIF only from pairwise correlations:** three variables jointly explaining a fourth (for example spending categories and total spending) may not show in pairwise correlations; VIF catches it.

## Test yourself

<details><summary><b>1. A model with n = 50, p = 4 has R² = 0.80. What is adjusted R²?</b></summary>

$R^2_{adj} = 1 - 0.20 \cdot \frac{49}{45} = 1 - 0.2178 = $ **0.782**.
</details>

<details><summary><b>2. Regressing one variable on the others gives R² = 0.90. What is its VIF, and how many times larger is its standard error?</b></summary>

$VIF = 1 / (1 - 0.90) = $ **10**. The standard error is $\sqrt{10} \approx$ **3.2 times** larger.
</details>

<details><summary><b>3. Model A: AIC = 1,204, BIC = 1,230. Model B (2 more variables): AIC = 1,199, BIC = 1,234. Which is chosen?</b></summary>

AIC picks B (5 lower), BIC picks A (4 lower). The two added variables are borderline: they improve the fit a little but don't cover BIC's heavier penalty. If the goal is prediction, decide with cross-validation; if the goal is a simple, interpretable model, A.
</details>

<details><summary><b>4. A model's F test gives p < 0.001 but no coefficient is significant on its own. Most likely explanation?</b></summary>

**Multicollinearity.** The variables explain y together, but they're so similar that the model can't split the credit between them; each standard error inflates. Look at the VIFs.
</details>

<details><summary><b>5. The test set gives R² = −0.3. What does it mean?</b></summary>

On test data the model is **worse** than the simple prediction of telling everyone the test mean: its error is 30% larger than the mean model's. It usually signals serious overfitting or a distribution shift between training and test.
</details>

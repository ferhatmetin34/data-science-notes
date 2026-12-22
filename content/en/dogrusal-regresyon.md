## Why this topic exists

Linear regression is the most basic way to explain and predict a number (sales, a price, a duration) from other numbers. Being simple doesn't make it unimportant; quite the opposite:

- **Interpretable:** each coefficient answers "when this variable rises by 1 unit, with the others held fixed, how much does the target change on average?"
- **Foundational:** logistic regression, GLMs, Ridge/Lasso, even the last layer of a neural network are extensions of the same idea.
- **A good baseline:** seeing how well linear regression does before building a complex model tells you whether the complexity really gains anything.

> **In real life:** for many years, the "estimated value of this home" figures on real estate sites rested largely on multiple linear regression (hedonic price models): square meters, number of rooms, building age, neighborhood, floor. Each coefficient has a meaning: "all else equal, one more room raises the price by this much on average". That's why banks, insurers and public agencies still use regression wherever regulation demands an explainable model.

## Simple linear regression

$$y = \beta_0 + \beta_1 x + \varepsilon$$

- $y$: the value being predicted (e.g. sales); $x$: the explanatory variable (e.g. ad budget).
- $\beta_0$: the intercept, the value of $y$ when $x = 0$; $\beta_1$: the slope, the average change in $y$ when $x$ grows by 1 unit.
- $\varepsilon$: the error term, the random part the line cannot explain.

Ordinary least squares (OLS) minimizes the sum of squared residuals:

$$\min \sum (y_i - b_0 - b_1 x_i)^2 \;\Rightarrow\; b_1 = \frac{\sum (x_i-\bar{x})(y_i-\bar{y})}{\sum (x_i-\bar{x})^2} \qquad b_0 = \bar{y}-b_1\bar{x}$$

- $b_0$, $b_1$: the intercept and slope computed from the data (estimates of $\beta_0$, $\beta_1$).
- $x_i$, $y_i$: the $i$-th observation; $\bar x$, $\bar y$: the means. The numerator of $b_1$ is how $x$ and $y$ move together, the denominator is how much $x$ varies on its own.

Matrix form: $\hat{\beta} = (X^TX)^{-1}X^Ty$

**Why squares and not absolute values?** $|y-\hat{y}|$ isn't differentiable at zero; the square is, and it gives a closed-form solution. (The price: squares are very sensitive to outliers. See [Learning paradigms and loss](#ogrenme-turleri).)

**Example – advertising and sales (2001-2007):**

| Ad spend (x) | 7 | 11 | 15 | 22 | 26 | 28 | 31 |
|---|---|---|---|---|---|---|---|
| Sales (y) | 223 | 215 | 233 | 264 | 305 | 316 | 320 |

![Regression](gorseller/09_regresyon.png)

**By hand:**

1. Means: $\bar x = 140 / 7 = 20$, $\bar y = 1876 / 7 = 268$.
2. Deviations and products:

| $x - \bar x$ | −13 | −9 | −5 | 2 | 6 | 8 | 11 | Total |
|---|---|---|---|---|---|---|---|---|
| $y - \bar y$ | −45 | −53 | −35 | −4 | 37 | 48 | 52 | |
| $(x - \bar x)(y - \bar y)$ | 585 | 477 | 175 | −8 | 222 | 384 | 572 | **2,407** |
| $(x - \bar x)^2$ | 169 | 81 | 25 | 4 | 36 | 64 | 121 | **500** |

3. $b_1 = 2407 / 500 = $ **4.814**, $b_0 = 268 - 4.814 \times 20 = $ **171.72**.

$$\hat y = 171.72 + 4.814\, x$$

When ad spend rises by 1 unit, sales rise by 4.81 units on average. Carrying the result outside the observed range (7-31) is risky: for $x = 60$ the model says 460.6, but there is no data there and the relationship may have saturated.

**How good is it?** The residuals are 17.6, −9.7, −10.9, −13.6, 8.1, 9.5, −1.0. The sum of their squares is SSE = 864.7; the total variability is SST = $\sum (y - \bar y)^2$ = 12,452. $R^2 = 1 - 864.7 / 12{,}452 = $ **0.931**: 93% of the variability in sales is explained by advertising ([R² and model selection](#model-secimi)).

**Two handy facts:**
- The OLS line always passes through $(\bar x, \bar y)$: for $x = 20$ the prediction is exactly 268.
- The slope is tied to correlation: $b_1 = r \cdot s_y / s_x$. Here $r = 0.965$. Correlation is symmetric, the slope is not: the line predicting $x$ from $y$ is a different line.

<!-- sim -->

## Multiple regression: the newspaper example

$$y = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \dots + \beta_p x_p + \varepsilon$$

- $x_1, \dots, x_p$: the $p$ explanatory variables (e.g. TV, radio, newspaper budget).
- $\beta_j$: the average change in $y$ when $x_j$ grows by 1 unit and the other variables stay fixed; $\varepsilon$: the error term.

Sales against how the ad budget is split between TV, radio and newspapers:

| | Coefficient | Std. error | t | p |
|---|---|---|---|---|
| Intercept | 2.939 | 0.3119 | 9.42 | < 0.0001 |
| TV | 0.046 | 0.0014 | 32.81 | < 0.0001 |
| Radio | 0.189 | 0.0086 | 21.89 | < 0.0001 |
| Newspaper | −0.001 | 0.0059 | −0.18 | **0.8599** |

On its own, newspaper looks related to sales ($r = 0.23$), but once radio and TV enter the model its effect disappears. That is because newspaper is correlated with radio ($r = 0.35$) and has borrowed radio's effect. **A coefficient is the effect with the other variables held fixed.**

This is an example of **omitted variable bias**: had we left radio out of the model, newspaper's coefficient would have come out positive and "significant", and budget would have been shifted to newspapers for nothing. The reverse holds too: another variable missing from the model may be misleading the current coefficients the same way. A regression coefficient can be read causally only if every important confounder is in the model ([Causal inference](#nedensellik)).

## Interpreting coefficients

| Model | Meaning of the coefficient | Example |
|---|---|---|
| $y = \dots + \beta x$ | When $x$ rises by 1 unit, $y$ changes by $\beta$ units on average | One more room → price +$\beta$ |
| $\log y = \dots + \beta x$ | When $x$ rises by 1 unit, $y$ changes by about $100\beta$% | $\beta = 0.05$: $e^{0.05} - 1 = $ **5.1%** increase |
| $\log y = \dots + \beta \log x$ | When $x$ rises by 1%, $y$ changes by about $\beta$% (an **elasticity**) | $\beta = 0.8$: $x$ up 10% → $y$ up $1.1^{0.8} - 1 = $ **7.9%** |
| $y = \dots + \beta \log x$ | When $x$ rises by 1%, $y$ changes by about $\beta / 100$ units | Income up 1% → spending up $\beta/100$ |

**Categorical variables:** use $k-1$ dummies for $k$ levels. Putting all of them in together with the intercept creates perfect multicollinearity (the dummy trap). Example: city = Istanbul (reference), Ankara, Izmir. If Ankara's coefficient is −15 and Izmir's −8: all else equal, a home in Ankara is on average 15 units cheaper than one in Istanbul, and one in Izmir 8 units cheaper. Coefficients are always read **relative to the reference category** ([Encoding](#kodlama)).

**Interaction terms:** when one variable's effect depends on another. $\text{sales} = 50 + 2\,\text{TV} + 3\,\text{radio} + 0.5\,\text{TV} \times \text{radio}$: with a radio budget of 0 each unit of TV brings 2 units of sales; with radio at 10 it brings $2 + 0.5 \times 10 = 7$. The two channels reinforce each other (synergy).

**Standardized coefficients:** if variables are in different units (currency, years, m²), the sizes of their coefficients can't be compared. If you standardize the variables ($z$-scores) before fitting, coefficients become "the effect of a 1 standard deviation increase" ([Scaling](#olcekleme)).

## Python

```python
import numpy as np, pandas as pd
import statsmodels.formula.api as smf
from sklearn.linear_model import LinearRegression

x = np.array([7, 11, 15, 22, 26, 28, 31.]); y = np.array([223, 215, 233, 264, 305, 316, 320.])

# By hand
b1 = ((x - x.mean()) * (y - y.mean())).sum() / ((x - x.mean()) ** 2).sum()   # 4.814
b0 = y.mean() - b1 * x.mean()                                                 # 171.72

# Matrix form
X = np.column_stack([np.ones(7), x])
np.linalg.solve(X.T @ X, X.T @ y)          # [171.72, 4.814]

# statsmodels: coefficients, standard errors, p-values, R²
df = pd.DataFrame({'ads': x, 'sales': y})
m = smf.ols('sales ~ ads', data=df).fit()
m.params, m.rsquared                       # R² = 0.931
print(m.summary())

# Multiple regression, a log target, a categorical variable and an interaction
# smf.ols('np.log(price) ~ m2 + rooms + C(city, Treatment("Istanbul")) + tv * radio', data=homes).fit()

# sklearn (prediction-oriented)
LinearRegression().fit(x.reshape(-1, 1), y).coef_
```

## Common mistakes

- **Not reading a coefficient as "with the others held fixed":** in multiple regression each coefficient holds with the other variables controlled for.
- **Taking correlation for causation:** a variable left out of the model can mislead the coefficients.
- **Predicting outside the observed range:** the linear relationship may not hold there.
- **Putting all dummies in together with the intercept:** the dummy trap; the model can't be solved.
- **Reading a coefficient in a log model as a unit change:** with a log target, the coefficient is a percentage change.
- **Comparing the sizes of coefficients in different units:** standardize first.
- **Never checking the assumptions:** look at residual plots ([Regression assumptions](#regresyon-varsayimlari)).

## Test yourself

<details><summary><b>1. Data: x = 1, 2, 3, 4; y = 3, 5, 6, 10. Compute the OLS line by hand.</b></summary>

$\bar x = 2.5$, $\bar y = 6$. Deviations of $x$: −1.5, −0.5, 0.5, 1.5. Of $y$: −3, −1, 0, 4. Sum of products $4.5 + 0.5 + 0 + 6 = 11$; $\sum (x - \bar x)^2 = 2.25 + 0.25 + 0.25 + 2.25 = 5$. $b_1 = 11/5 = $ **2.2**, $b_0 = 6 - 2.2 \times 2.5 = $ **0.5**. $\hat y = 0.5 + 2.2x$.
</details>

<details><summary><b>2. Model: log(salary) = 8 + 0.04 × years_of_experience. About how much does one more year of experience change salary?</b></summary>

$e^{0.04} - 1 \approx$ **4.1%** increase (all else fixed).
</details>

<details><summary><b>3. In a regression, ice cream sales "significantly" explain drownings. What's missing?</b></summary>

**Air temperature** (or the season): it raises both ice cream sales and the number of people swimming. Once this omitted variable is added, ice cream's coefficient will most likely move to about zero.
</details>

<details><summary><b>4. How does a variable with 4 categories (North, South, East, West) enter the model?</b></summary>

With **3 dummies** (e.g. South, East, West; North as reference). Each coefficient is that region's difference from North. 4 dummies together with the intercept create perfect multicollinearity.
</details>

<details><summary><b>5. $\log(\text{demand}) = 5 - 1.2 \log(\text{price})$. What happens to demand if the price rises 10%?</b></summary>

The price elasticity is −1.2: demand falls by about 12%. Exactly: $1.1^{-1.2} - 1 = $ **−10.8%**. Because the elasticity is greater than 1 in absolute value, raising the price lowers total revenue.
</details>

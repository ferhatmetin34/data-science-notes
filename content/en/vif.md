## Why this topic?

You built a regression model. It predicts prices very well, but the coefficients look strange: "number of rooms" comes out insignificant, in another run its sign flips, and removing a single row cuts the coefficient to a quarter. There is no bug in the code. The problem is that two variables carry almost the same information: **multicollinearity**.

**VIF (Variance Inflation Factor)** says in one number how big this problem is for each variable: "How many times larger has the uncertainty in this variable's coefficient become because it resembles the other variables?"

> **In real life:** Two friends go to work together every day, at the same time, on the same route, and both are 10 minutes late every day. You cannot say how much of the delay comes from one and how much from the other, because you have never seen them apart. The day one of them comes alone, you learn something for the first time. Regression likewise learns coefficients from the moments when the variables move **separately**.

$R^2$, AIC and BIC, which measure a model's overall fit, are on the [R², adjusted R², AIC and BIC](#model-secimi) page. This page covers only multicollinearity and VIF.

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

## The simplest case: two variables

With only two explanatory variables in the model, the $R^2$ of the regression of one on the other is the square of their correlation: $R_k^2 = r^2$. So VIF comes straight from the correlation:

$$VIF = \frac{1}{1 - r^2}$$

- $r$: the correlation between the two variables.

**By hand:** drop age from the house data so that only m² and rooms remain. The correlation is $r = 0.980$, $r^2 = 0.960$:

$$VIF = \frac{1}{1 - 0.960} = \frac{1}{0.040} \approx 25$$

The relationship between correlation and VIF is not linear; as the correlation approaches 1, VIF explodes:

| Correlation $r$ | $r^2$ | VIF | Standard error grows by ($\sqrt{VIF}$) |
|---|---|---|---|
| 0.50 | 0.25 | 1.33 | 1.15× |
| 0.70 | 0.49 | 1.96 | 1.40× |
| 0.90 | 0.81 | 5.26 | 2.29× |
| 0.95 | 0.9025 | 10.3 | 3.20× |
| 0.99 | 0.9801 | 50.3 | 7.09× |

A correlation of 0.7 is not as scary as it looks (the standard error grows by only 40%). Above 0.95 it is a serious problem.

## Pairwise correlation is not enough: hidden links

Three or more variables can together explain another one. Then none of the pairwise correlations looks high, yet VIF does.

**Example:** monthly rent, groceries and bills (thousand TL) for 6 households, plus total spending. The total comes from another system, rounded, so it differs from the sum of the items by a few hundred lira.

| Household | Rent | Groceries | Bills | Total |
|---|---|---|---|---|
| 1 | 5 | 4 | 2 | 11.3 |
| 2 | 7 | 3 | 3 | 12.8 |
| 3 | 6 | 6 | 2 | 14.1 |
| 4 | 9 | 5 | 1 | 14.7 |
| 5 | 8 | 7 | 3 | 18.2 |
| 6 | 10 | 4 | 2 | 15.9 |

The total's correlation with the items: rent 0.67, groceries 0.69, bills 0.20. None is near 0.9; someone looking at the correlation table sees no problem. The VIFs:

| Variable | VIF |
|---|---|
| Rent | 140 |
| Groceries | 116 |
| Bills | 31 |
| Total | 270 |

Because the total is explained almost exactly by the three items together ($R^2 \approx 0.996$). Dropping the total brings the three items' VIFs down to between 1.0 and 1.05.

## Perfect collinearity: infinite VIF

If a variable is an **exact** linear combination of the others, $R_k^2 = 1$ and $VIF = 1/0$, i.e. infinite. The model's coefficients then cannot be computed uniquely: infinitely many sets of coefficients give the same predictions.

The most common example is the **dummy variable trap**. A city variable has three levels: Istanbul, Ankara, Izmir. If you create a 0/1 column for all three and put them in the model together with an intercept, the three columns add up to 1 in every row, which is exactly the intercept. Fix: leave one level out as the reference (`pd.get_dummies(..., drop_first=True)`). The remaining two dummies' coefficients are read as "difference from the reference city".

Other typical examples: including "income", "spending" and "savings = income − spending" together; including the same measurement in both cm and inches.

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

## In Python

```python
import pandas as pd, statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor

def vif_table(df):
    X = sm.add_constant(df)                     # add the intercept
    return pd.Series([variance_inflation_factor(X.values, i) for i in range(1, X.shape[1])],
                     index=df.columns).round(2)

house = pd.DataFrame({'m2':  [60, 75, 80, 95, 110, 120, 140, 160],
                      'rooms': [2, 3, 3, 3, 4, 4, 5, 6],
                      'age': [30, 5, 22, 12, 8, 25, 3, 15]})
vif_table(house)                                # m2 27.1, rooms 28.5, age 1.29
vif_table(house[['m2', 'rooms']])               # both ≈ 25.2  (= 1 / (1 - r²))

# Hidden link: moderate pairwise correlations, very high VIF
h = pd.DataFrame({'rent':      [5, 7, 6, 9, 8, 10],
                  'groceries': [4, 3, 6, 5, 7, 4],
                  'bills':     [2, 3, 2, 1, 3, 2],
                  'total':     [11.3, 12.8, 14.1, 14.7, 18.2, 15.9]})
h.corr().round(2)['total']                      # 0.67, 0.69, 0.20
vif_table(h)                                    # ≈ 140, 116, 31, 270
vif_table(h.drop(columns='total'))              # ≈ 1.05, 1.00, 1.05

# Avoiding the dummy variable trap
city = pd.Series(['Istanbul', 'Ankara', 'Izmir', 'Ankara'])
pd.get_dummies(city, drop_first=True)           # 2 columns for 3 levels
```

## Common mistakes

- **Dropping a variable straight away because its p-value is large.** With multicollinearity, two variables can matter a lot together yet each look "insignificant". *How to spot it:* the model's F test is highly significant, the individual coefficients are not. *Fix:* look at VIF first.
- **Looking only at the correlation table.** Three variables together explaining a fourth does not show up in pairwise correlations. *Fix:* compute VIF.
- **Always trying to fix a high VIF.** $x$ with $x^2$, interaction terms and dummies with 3+ levels naturally give high VIF; if the model is only for prediction this does not matter either. *Fix:* worry about VIF when you will interpret the coefficients.
- **Dropping a variable and reading the remaining coefficient as a "pure effect".** The dropped variable's effect is loaded onto the remaining one. *Fix:* read the coefficient as "the effect of m² and everything that comes with it".
- **Worrying about VIF in tree-based models.** Random forests and gradient boosting have no coefficients; multicollinearity does not hurt predictions, but it splits feature importance between similar variables. *Fix:* think of similar variables as a group when reading importance.

## Test yourself

<details><summary><b>1. Regressing a variable on the others gives R² = 0.90. What is VIF, and how much has the standard error grown?</b></summary>

$VIF = 1 / (1 - 0.90) = $ **10**. The standard error is $\sqrt{10} \approx$ **3.2 times** larger, and so is the confidence interval.
</details>

<details><summary><b>2. A model has only two variables with correlation 0.8. What is VIF?</b></summary>

$r^2 = 0.64$, $VIF = 1 / 0.36 \approx$ **2.8**. The standard error has grown by about $\sqrt{2.8} = 1.67$ times. Worth noting, but not serious.
</details>

<details><summary><b>3. No pair in the correlation table exceeds 0.7, yet one variable has VIF 40. How?</b></summary>

That variable is almost exactly explained by a combination of **several** other variables (e.g. total spending and its items). Pairwise correlations cannot see this; VIF can, because it explains each variable with all the others together.
</details>

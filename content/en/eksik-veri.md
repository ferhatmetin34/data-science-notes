## Why this topic exists

Real data almost never comes without empty cells: a customer did not declare their income, a sensor sent nothing for an hour, a form field was added later, a join found no match. Most ML algorithms (linear models, SVM, kNN, neural networks) cannot work with empty values; you have to do something.

But the real danger is not the algorithm throwing an error, it is the algorithm **silently giving a wrong answer**. Filling missing values with the mean and moving on makes the code run, but it can distort the mean, the variance, the correlations and the model's predictions. To pick the right method, first ask: **why are the values missing?**

> **In real life:** People who leave the income field empty on loan applications are not a random group: those with irregular income, informal work, or who would rather not say leave it blank more often. That is why in credit scoring "income is missing" is often a strong risk signal on its own. Filling the blanks with the mean wipes that signal out.

## Three missingness mechanisms

| Type | Meaning | Example |
|---|---|---|
| **MCAR** (missing completely at random) | Missingness is completely random and depends on nothing | A sensor occasionally drops a reading; some survey sheets got wet |
| **MAR** (missing at random) | Missingness depends on **observed** variables | Older customers leave income empty more often, and we have age |
| **MNAR** (missing not at random) | Missingness depends on **the missing value itself** | High earners don't write their income; a fraudster cannot provide documents |

The names are misleading: MAR says "missing at random" but it is not random; it means "explainable by the information we have".

Why the difference matters:

- **MCAR:** even dropping incomplete rows keeps the mean unbiased; you only lose data.
- **MAR:** missingness can be explained, so a method that uses the other variables (regression, kNN, MICE) can correct the distortion.
- **MNAR:** none of the variables you have fully explains the missingness. No imputation method removes the bias completely. Here the missingness itself is information.

**How do you tell which one it is?** MCAR can be tested: compare rows with and without missing values on the other variables. If customers with missing income average 52 years of age and the others 38, the missingness is not MCAR (Little's MCAR test does this formally). The difference between MAR and MNAR, however, **cannot be tested from the data**, because we do not see the missing values. It takes domain knowledge: "Who would leave this field empty?"

## Worked example: what mean imputation breaks

8 customers, age and monthly income (thousand TL). The three oldest left income empty (MAR). Their true values are in brackets; normally we cannot see them:

| Age | 25 | 30 | 35 | 40 | 45 | 50 | 55 | 60 |
|---|---|---|---|---|---|---|---|---|
| Income | 25 | 30 | 32 | 38 | **? (40)** | 46 | **? (50)** | **? (54)** |

With the true values: mean **39.4**, standard deviation **10.2**, age-income correlation **0.996**.

**1. Drop rows (complete case):** 5 customers remain, mean $(25+30+32+38+46)/5 = $ **34.2**. That is 5 thousand TL below the truth, because the missing ones are older and older people earn more.

**2. Fill with the mean:** write 34.2 into the three blanks.

| Age | 25 | 30 | 35 | 40 | 45 | 50 | 55 | 60 |
|---|---|---|---|---|---|---|---|---|
| Income | 25 | 30 | 32 | 38 | 34.2 | 46 | 34.2 | 34.2 |

The mean is still **34.2** (biased), the standard deviation **6.1** (truth 10.2), the correlation **0.59** (truth 0.996). Mean imputation did not just fail to fix the mean; it shrank the variance and turned an almost perfect relationship into a weak one. A model trained on this data learns that "age has little effect on income".

**3. Fill with regression:** on the 5 observed customers, regress income on age: $\widehat{\text{income}} = 4.14 + 0.835 \times \text{age}$. Write the predictions into the blanks: age 45 → **41.7**, age 55 → **50.1**, age 60 → **54.2**.

Mean **39.6** (truth 39.4), standard deviation **10.25**, correlation **0.998**. The mean is fixed, because the method used the variable that explains the missingness (age). But the correlation is even higher than the truth: the filled values sit **exactly on the line** and carry none of the noise real data has.

**4. Regression + random residual (stochastic regression):** add to the prediction a random error drawn from the distribution of the observed residuals. The filled values scatter like real data, and variance and correlation are preserved too. Multiple imputation is built on this idea.

## Imputation methods

| Method | When | Downside |
|---|---|---|
| Drop the row (complete case, listwise) | MCAR and a small missing rate (< 5%) | Loses information; biased under MAR/MNAR |
| Mean / median | MCAR, few missing; a quick baseline | Shrinks variance and correlations |
| Most frequent category (mode) | Categorical, MCAR, few missing | Inflates the majority category |
| Constant (0, −999, "missing") | MNAR, tree models | Distorts the distribution in linear models |
| Tail of the distribution (mean ± 3σ or the IQR fence) | MNAR, suspicion that "missing = extreme" | Creates artificial outliers |
| Random sample (draw from observed values) | MCAR | Production needs the training data kept around, and a seed |
| **Missing indicator** (0/1 column) | MAR / MNAR; whenever missingness carries information | Used together with another imputation; adds columns |
| Regression imputation | MAR, related variables available | Shrinks variance (filled values sit on the line) |
| kNN imputation | MAR, related variables | Slow, needs scaling |
| **MICE / IterativeImputer** | MAR, missing values in several columns | Slow; does not solve MNAR |
| Multiple imputation | When you need statistical inference (confidence intervals, p-values) | The analysis has to be repeated $m$ times |
| The model's own handling | XGBoost, LightGBM, CatBoost, HistGradientBoosting | Only in these models; useless for others |

### Missing indicator: turning missingness into information

Before imputing, add a column: `income_missing = 1` (if blank) or 0. Then fill income with whatever method you like. The model learns whether missingness itself is a signal.

**Example:** 10,000 loan applications: among the 9,000 who wrote their income the default rate is 4%, among the 1,000 who left it blank 11%. If income is filled with the median, these 1,000 look like "average earners" and the model puts them in the 4% risk group. With the `income_missing` column the model separates this group. Under MNAR this is the single most important tool.

### MICE: missing values in several columns

If income, age and card limit are all missing in different rows, the columns you would use to regress on are missing too. **MICE** (multiple imputation by chained equations, `IterativeImputer` in sklearn) solves this with a loop:

1. Fill every blank simply first (with the mean).
2. Reopen income's blanks; build a model that predicts income from the other columns; fill the blanks with its predictions.
3. Do the same for age, then for limit (each time using the **latest** filled version of the other columns).
4. Repeat steps 2-3 until the filled values barely change (usually 5-10 rounds).

Each column can have a different model: linear regression, random forest (missForest), logistic regression (for categorical columns).

### Multiple imputation and Rubin's rules

A single imputation makes the filled values look real; it forgets the uncertainty and makes confidence intervals narrower than they should be. **Multiple imputation** runs a stochastic imputation $m$ times (usually 5-20), runs the analysis on each filled dataset separately, and combines the results.

**Worked example:** across $m = 3$ filled datasets the mean income estimates are 39.1, 40.0 and 39.4; the squared standard errors (within variance) are 4.0, 4.2 and 3.8.

- Pooled estimate: $\bar Q = (39.1 + 40.0 + 39.4)/3 = $ **39.5**
- Average within variance: $W = (4.0 + 4.2 + 3.8)/3 = 4.0$
- Between variance (the variance of the estimates among themselves): deviations −0.4, 0.5, −0.1; $B = (0.16 + 0.25 + 0.01)/2 = 0.21$
- Total variance: $T = W + (1 + 1/m)B = 4.0 + 1.333 \times 0.21 = 4.28$, standard error $\sqrt{4.28} = $ **2.07**

With a single imputation the standard error would be 2.0; the extra 0.07 is the "we don't know the missing values" uncertainty. As the missing rate grows, $B$ and this gap grow.

In ML (when prediction performance is the goal) a single imputation plus a missing indicator is usually enough; multiple imputation is mostly used for statistical inference.

### How tree models handle missing values

XGBoost, LightGBM and sklearn's `HistGradientBoosting` models work directly with empty values. At each split they send the rows with missing values first to the left and then to the right, see which reduces the loss more, and learn that side as the **default direction**.

**Example:** at the split "income < 30" the default rate is 8% on the left and 2% on the right. If customers with missing income have a default rate of 11%, the model learns to send them left (the high-risk side). The tree uses missingness as information on its own. That is why with these models not imputing at all is often the best choice.

### Categorical and time series data

- **Categorical:** opening a separate "Unknown" or "Missing" category is often the best fix; the information in the missingness is kept.
- **Time series:** fill with the previous value (forward fill), interpolation or a seasonal average. Filling with a future value (backward fill) is **leakage**: at prediction time you cannot know that value.

### Three practical traps

**1. Training on rows with missing values deleted causes trouble in production.** In training you deleted the 15% of rows with an empty income column, and the model worked well. In production, about 15% of applications also arrive without income. The model never learned to see a missing value, so it either throws an error or can't score these records.

- **Detect:** compare the missing share in live data with the share in training; put a few rows with missing values into the test set on purpose and check that the pipeline still runs.
- **Fix:** put the imputer inside the model, in the same pipeline, so the same step runs in training and in production. Tree models that handle missing values themselves are another option.

**2. Filling an integer variable with the mean gives meaningless values.** Let the numbers of children be 0, 1, 1, 2, 5. The mean is $9/5 = 1.8$; no family has "1.8 children". On top of that, the single family with 5 children pulls the mean up. The median is 1: a real value, and not affected by the extreme one.

- **Fix:** for count variables (number of children, number of rooms) use the median or the most frequent value (mode). If the model uses the variable and many values are missing, add a missing indicator next to it.

**3. The indicators of variables that go missing together are copies of each other.** In a survey, those who skip the second page leave income, job and education empty together. If you add a separate missing indicator for each, the three columns are identical (correlation 1). In a linear model this is [multicollinearity](#model-secimi): the coefficients become unstable and can't be interpreted.

- **Detect:** look at the correlation matrix of the indicator columns; above 0.9 is a warning.
- **Fix:** use one shared indicator ("page 2 empty") for columns that go missing together and drop the copies.

## The golden rule: imputation values are learned from train only

If the train median is 70, the blanks in test and in production are filled with **70** too, not with the test set's own median. Regression and kNN imputers are also fit on train only. Otherwise test information leaks into training (see [Data leakage](#leakage)). Putting the imputer inside an sklearn `Pipeline` guarantees this automatically.

## Simulation

Change the mechanism and the method:

- **MCAR + drop rows:** the mean stays right.
- **MAR + mean:** the mean slides down, the orange dots form a flat line, the correlation collapses.
- **MAR + regression:** the mean is fixed, but the orange dots sit exactly on a line.
- **MAR + regression + residual:** all three tiles close to green.
- **MNAR:** no method fully fixes the mean.

<!-- sim -->

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| Relationships weakened after mean imputation | Correlations and model coefficients shrank | Regression / kNN / MICE, missing indicator |
| Very high missing rate (> 60%) | The filled values are more assumption than data | Drop the column, or use only its missing indicator |
| Missingness changed over time | A new form field; always empty in old records | Separate "the field didn't exist" from "the field was left empty" |
| A new missingness pattern in production | A column never empty in train arrives empty in production | Fit the imputer for every column; monitor data quality |
| Encoded missing values | 0, −1, 999, "?" look like real values | Look at value distributions during EDA and convert them to NaN |
| Imputing with test-set statistics | CV score better than production | Pipeline; fit the imputer on the train fold only |

## Where it shows up in ML

- **Credit and risk scoring:** blank income, employer and education fields; a missing indicator is almost standard.
- **Healthcare:** a patient who was not tested has no lab value; the test not being ordered suggests the doctor judged the patient healthy (MNAR).
- **Sensors and IoT:** connection drops; interpolation and forward fill.
- **Recommender systems:** unrated items; users rate items they dislike less often (MNAR).
- **Joins:** joining a customer table to a transaction table leaves customers without transactions empty. Here empty does not mean "missing", it means **zero**: the fill value should be 0.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.experimental import enable_iterative_imputer  # noqa: F401
from sklearn.impute import SimpleImputer, KNNImputer, IterativeImputer
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier

# 1) Missingness summary
df.isna().mean().sort_values(ascending=False)          # missing rate per column
df.assign(income_missing=df["income"].isna()).groupby("income_missing")[["age", "limit"]].mean()  # MCAR?
df = df.replace({-1: np.nan, 999: np.nan, "?": np.nan})  # turn encoded missing values into NaN

# 2) Pipeline: numeric median + indicator, categorical "missing" category
num = ["income", "age", "limit"]; cat = ["occupation", "city"]
pre = ColumnTransformer([
    ("num", Pipeline([("imp", SimpleImputer(strategy="median", add_indicator=True)),
                      ("sc", StandardScaler())]), num),
    ("cat", Pipeline([("imp", SimpleImputer(strategy="constant", fill_value="missing")),
                      ("oh", OneHotEncoder(handle_unknown="ignore"))]), cat),
])
model = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000))])
model.fit(X_train, y_train)          # medians are learned from train only

# 3) kNN and MICE
KNNImputer(n_neighbors=5).fit_transform(X_train_num_scaled)
IterativeImputer(max_iter=10, sample_posterior=True, random_state=0).fit_transform(X_train_num)
# sample_posterior=True: stochastic imputation; running it m times with different random_state = multiple imputation

# 4) A model that needs no imputation
HistGradientBoostingClassifier().fit(X_train_num, y_train)   # handles NaN itself

# 5) Time series
s.ffill()                       # previous value
s.interpolate(method="time")    # linear in time
```

## Common mistakes

- **Always filling with the mean:** bias unless MCAR, and lost variance in every case.
- **Throwing away the information in missingness:** not adding a missing indicator.
- **Imputing on all the data before the split:** the test median leaks into train.
- **Confusing "missing" with "zero":** the spending of a customer with no transactions is not missing, it is 0.
- **Not noticing encoded missing values:** an age column filled with −999 pulls the mean down to −200.
- **Trusting imputation under MNAR:** even the most sophisticated method cannot find an unobserved cause; look at domain knowledge and at how the data is collected.

## Test yourself

<details><summary><b>1. In a survey, 40% of the highest salary group leave salary blank, versus 5% of the others. Which mechanism is this? How does mean imputation affect the salary mean?</b></summary>

Missingness depends on **the salary itself**: **MNAR**. The blanks come mostly from high earners, so the mean of the observed values is below the true mean; mean imputation writes this low value into the blanks and the estimated mean stays **biased downward**. The variance shrinks too. Add a missing indicator and, if possible, validate with another source (payroll, tax data).
</details>

<details><summary><b>2. Income values 20, 30, ?, 50, ? (thousand TL). If you fill with the mean, what are the new mean and standard deviation? Compare with the standard deviation of the 3 observed values.</b></summary>

Observed mean $(20 + 30 + 50)/3 = 33.3$. Filled series: 20, 30, 33.3, 50, 33.3. The mean is still **33.3**. Standard deviation of the 3 observed values: deviations −13.3, −3.3, 16.7; sum of squares $177.8 + 11.1 + 277.8 = 466.7$; $\sqrt{466.7/2} = 15.3$. For the 5 filled values the sum of squares is the same (the added values deviate by 0) but it is divided by $n-1 = 4$: $\sqrt{466.7/4} = $ **10.8**. The standard deviation fell from 15.3 to 10.8; without adding any new information, the data looks "less variable".
</details>

<details><summary><b>3. You left-joined a customer table to the last 3 months' transaction table. The "total_spending" column came back empty for 12,000 customers. How do you fill it?</b></summary>

These are not missing: these customers had **no transactions** in the last 3 months, so their total spending is **0**. The right fill is 0. Filling with the median makes inactive customers look like "average spenders". You can also add a 0/1 column such as "no_transactions".
</details>

<details><summary><b>4. Multiple imputation, $m = 4$: estimates 10, 12, 11, 11; within variances 1.0, 1.2, 0.8, 1.0. What are the pooled estimate and the standard error?</b></summary>

$\bar Q = 44/4 = $ **11**. $W = 4.0/4 = 1.0$. Deviations −1, 1, 0, 0; $B = (1 + 1 + 0 + 0)/3 = 0.667$. $T = 1.0 + (1 + 1/4) \times 0.667 = 1.0 + 0.833 = 1.833$. Standard error $\sqrt{1.833} = $ **1.35**. With a single imputation it would be 1.0: the uncertainty from the missing values raised the standard error by 35%.
</details>

<details><summary><b>5. A team fills every NaN with −999 before a LightGBM model. They also have a logistic regression model and feed it the same data. What do you say?</b></summary>

For LightGBM −999 is usually harmless (the tree carves it off as an extreme region), but unnecessary: LightGBM handles NaN itself and learns a default direction. **For logistic regression it is a disaster:** −999 behaves like a real number and wrecks the coefficients and the scaling. For logistic regression, fill with the median, add a missing indicator, then scale; do all of it inside a pipeline, learning only from train.
</details>

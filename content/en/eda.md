## Why this topic?

**Exploratory data analysis (EDA)** is the first conversation you have with a dataset. Before any model, you look at what's really in the table: how big it is, what each column means, what's missing, what's broken, what's surprising, and how the columns relate to the thing you want to predict.

Skipping EDA is the most expensive shortcut in data science. Models happily train on duplicated rows, impossible values, codes like 999 that mean "unknown", and columns that secretly contain the answer. They give great validation scores and then fail in production. EDA is how you catch those problems while they're still cheap.

> **In real life:** A team builds a model to predict which hospital patients will need intensive care. It reaches 99% AUC in a week. (AUC measures how well a model separates two groups; 100% is perfect.) During a late EDA, someone notices that one feature, "number of medications given", includes drugs given **inside** the ICU. The model was reading the outcome, not predicting it. Ten minutes of EDA at the start would have saved two months.

## The EDA checklist

A practical order, from the outside in:

1. **Understand the context.** What does one row represent (a customer? a transaction? a day)? How and when was the data collected? What is the target, and **when** is a prediction made?
2. **First look.** Shape (rows × columns), the first rows, data types, memory size.
3. **Data quality.**
   - Missing values: how many, in which columns, and in what **pattern**?
   - **Duplicate** rows (exact, and on the ID).
   - **Wrong types:** numbers stored as text ("1.250,00"), dates as strings, IDs as numbers.
   - **Impossible values:** age 250, negative prices, dates in the future, codes like −1 / 999 / 9999.
   - **Inconsistent categories:** "İstanbul", "istanbul", "IST".
   - **Cardinality:** number of unique values. 1 → constant column. Equal to the number of rows → an ID.
4. **Univariate analysis.** One column at a time: distribution, centre, spread, skew, outliers (numeric); frequencies and rare levels (categorical).
5. **Target analysis.** Distribution of the target (class balance, skew). Every feature against the target. Look for **leakage**: information that won't exist at prediction time slipping into the data.
6. **Bivariate and multivariate analysis.** Relationships between features: correlation matrix, scatter plots, crosstabs, groupby tables. Redundant features, interactions, segments.
7. **Write down questions and decisions.** Each finding becomes an action: drop, fix, transform, ask the data owner, or create a feature.

> **In real life:** An e-commerce analyst receives 2 million orders. Step 1 alone changes everything: one row turns out to be one **product line** of an order, not one order. "Average order value" computed on rows would be wrong by a factor of 3. Understanding what a row is comes before any statistic.

## Univariate, bivariate, multivariate

| Level | Question | Numeric | Categorical |
|---|---|---|---|
| **Univariate** (1 variable) | What does this column look like? | Histogram, boxplot, describe(), skewness | Frequency table, bar chart, number of levels |
| **Bivariate** (2 variables) | How do two columns relate? | Scatter, correlation (numeric–numeric); boxplot per group (numeric–categorical) | Crosstab, row %, Cramér's V |
| **Multivariate** (3+) | Do relations change across groups? Are there clusters? | Pair plot, correlation heatmap, colour/facet by a third variable, PCA | Pivot tables with two grouping variables, mosaic |

Multivariate analysis is where the surprises are: a relationship that holds overall can reverse inside every group (Simpson's paradox, next topic), and two harmless-looking features can together identify a segment.

## Missing values: the pattern matters

Counting missing values isn't enough. **Why** a value is missing decides what you may do with it:

| Type | Meaning | Example | Consequence |
|---|---|---|---|
| **MCAR** (missing completely at random) | Missingness has nothing to do with any variable | A sensor randomly drops 2% of readings | Dropping rows loses data but doesn't bias results |
| **MAR** (missing at random) | Missingness depends on **other observed** variables | Young customers skip the income question more often | Dropping rows biases the data (fewer young people); impute using the other variables |
| **MNAR** (missing not at random) | Missingness depends on the **missing value itself** | High earners refuse to state their income | Hard: no imputation fully fixes it; a "was missing" flag often helps |

How to look: a **missingness matrix** (rows × columns, missing cells coloured), missing % by group (e.g. by age band, by target), and the correlation between "is missing" indicators of different columns.

> **In real life:** In a credit dataset, "years at current employer" is missing for 18% of applicants. A crosstab shows the default rate is 3% where it's filled and 11% where it's missing. "Missing" here is a signal (often self-employed or unemployed applicants). Filling it with the median would erase that signal; adding an `employer_years_missing` flag keeps it.

## Target analysis and leakage hints

Look at the target first: how is it distributed? A 95%/5% split means accuracy is useless and splits must be stratified, meaning train and test keep the same class shares. A heavily skewed numeric target (prices, durations) may need a log transform.

Then look at every feature **against** the target (churn rate per category, target mean per bin). Two things to look for:
- **Useful signal:** groups whose target rate differs clearly from the overall rate, with enough n.
- **Leakage:** information that wouldn't exist at prediction time. Warning signs:
  - A single feature predicts the target almost perfectly (AUC > 0.95, a category with 0% or 100%).
  - A column that is filled only for one class (e.g. "cancellation reason", "refund date").
  - Timestamps after the prediction moment ("last_login" updated after the customer left).
  - Columns derived from the target (e.g. "total_paid" when predicting "defaulted").

## Try it: an EDA tour

<!-- sim:edatour -->

Things to try:
- Go through steps 1 to 5 in order and watch the list of problems found reach 8.
- In step 3 pick `age`, then `city`: find the impossible ages and the different spellings of one city.
- In step 4 pick `cancel_reason`: think about why it can't go into the model.

## A full worked EDA

The dataset in the simulation, as a written EDA report: 306 rows, one row per customer, target `churn` (1 = left within the next 3 months).

| Step | Finding | Decision |
|---|---|---|
| First look | 306 × 11; 6 exact duplicate rows | Drop duplicates (300 rows). Ask the data team why the export repeats rows |
| First look | `customer_id` is unique per row | Drop as a feature (keep as an index) |
| First look | `country` has 1 unique value | Drop |
| First look | Churn rate ≈ 22% | Stratified train/test split; evaluate with precision, recall, PR-AUC |
| Missing | `income` 25% missing: 50% under age 30, 15% from 30 up (MAR) | Don't drop rows. Add `income_missing`, impute by age band |
| Missing | `cancel_reason` empty exactly when churn = 0 | **Leakage**: remove from features |
| Univariate | `age` has 250, 999, −1 | Set to NaN; impute; report to the data owner |
| Univariate | `city` has "istanbul", "IST" | Map to "İstanbul" |
| Univariate | `bill`, `income` right-skewed | Log transform for linear models; trees don't need it |
| Target | Monthly contracts, many support calls, short tenure → higher churn | Strong candidate features; consider `calls_per_month = calls / tenure` |
| Multivariate | No \|r\| > 0.8 between features | No multicollinearity action needed |

Every row of this table is a sentence someone else can check and challenge. That's what makes EDA useful: it ends in **decisions**, not just charts.

## Automated profiling reports

Libraries like **ydata-profiling** (formerly pandas-profiling), **sweetviz** and **dtale** produce a full HTML report with one line: types, missing values, distributions, correlations, duplicates, warnings.

They're a great **start**, and they catch the mechanical problems fast (constant columns, high cardinality, high missing %, skew). Their limits:
- They don't know what a row means, when the prediction is made, or which columns would leak. **Leakage is a question about time and process, not statistics.**
- They report everything with the same weight; you still decide what matters.
- On large data they are slow; run them on a sample.
- Many pairwise correlations → some will be high by chance.

## EDA in an ML project

| Moment | What to do |
|---|---|
| Before splitting | Look at structure, quality, IDs, time range: things that decide **how** to split (by time? by customer?) |
| After splitting | Detailed EDA on the **training set only**: distributions, target relations, thresholds for outliers. Decisions based on the test set leak information into the model |
| Feature engineering | Every transform and new feature should trace back to an EDA finding |
| After training | EDA of the **errors**: where (which segments) does the model fail? |
| In production | The same univariate checks on new data: drift monitoring |

## Problems and how to fix them

**1. Missing values dropped blindly.**
- *Detect:* compare the rows you would drop with the rest (age, target rate, region).
- *Fix:* keep the rows; impute using related variables; add a "was missing" flag.
- *Example:* dropping rows with missing income removes half of the customers under 30, but only 15% of the older ones. The "cleaned" data is older than the real customer base, and any age-related pattern shifts.

**2. Missing-value codes treated as numbers.**
- *Detect:* spikes at 0, −1, 99, 999, 9999 in a histogram; max or min values that make no sense.
- *Fix:* replace with NaN (`df.replace({-1: np.nan, 999: np.nan})`) after checking the data dictionary.

**3. Leakage slips into the features.**
- *Detect:* one feature alone gives a near-perfect score; a column is filled only for one class; timestamps later than the prediction moment.
- *Fix:* for each feature ask "would I know this value at the moment of prediction?"; remove or rebuild it with only past data.

**4. Duplicates inflate the evaluation.**
- *Detect:* `df.duplicated().sum()`, and duplicates on the ID column; the same customer in train and test.
- *Fix:* drop exact duplicates; split customers, not rows (`GroupKFold`) so the same customer never appears on both sides.

**5. EDA on the full data, including test.**
- *Detect:* outlier thresholds, encodings or feature choices were based on statistics from the whole dataset.
- *Fix:* split first; compute every statistic used in preprocessing on the training set, inside the pipeline.

## Python

```python
import numpy as np
import pandas as pd
import seaborn as sns
import matplotlib.pyplot as plt

df = pd.read_csv("customers.csv")

# 1. First look
print(df.shape)
df.info()
print(df.head())
print(df.nunique().sort_values())                 # 1 -> constant, = len(df) -> ID
print(df.duplicated().sum(), df.customer_id.duplicated().sum())

# 2. Quality
print(df.isna().mean().sort_values(ascending=False))
print(df.describe().T)                             # min/max catch 250, -1, 999
print(df.city.value_counts(dropna=False))
df["age"] = df["age"].where(df["age"].between(15, 110))         # impossible -> NaN
df["city"] = df["city"].str.strip().replace({"istanbul": "İstanbul", "IST": "İstanbul"})
df = df.drop_duplicates()

# Missingness pattern
print(df.assign(young=df.age < 30).groupby("young")["income"].apply(lambda s: s.isna().mean()))
sns.heatmap(df.isna(), cbar=False)                 # missingness matrix

# 3. Univariate
df.hist(figsize=(10, 6), bins=30)

# 4. Target analysis
print(df.churn.value_counts(normalize=True))
for col in ["contract", "city"]:
    print(df.groupby(col)["churn"].agg(rate="mean", n="size"))
print(pd.crosstab(df.cancel_reason.isna(), df.churn))         # leakage check
df["tenure_bin"] = pd.qcut(df.tenure, 5)
print(df.groupby("tenure_bin", observed=True)["churn"].agg(["mean", "size"]))

# 5. Multivariate
sns.heatmap(df.select_dtypes("number").corr(), annot=True, fmt=".2f", cmap="RdBu_r", center=0)
sns.pairplot(df[["age", "tenure", "calls", "bill", "churn"]], hue="churn", corner=True)

# Automated report (on a sample for large data)
# from ydata_profiling import ProfileReport
# ProfileReport(df.sample(min(len(df), 50_000)), minimal=True).to_file("eda.html")
```

## Common mistakes

- **Starting with the model.** First understand what a row is and when the prediction happens.
- **Only looking at `describe()`.** Summary numbers hide shapes (Anscombe). Plot.
- **Treating missing as noise.** Check the pattern; "missing" is often informative.
- **Trusting the automated report's correlations** without thinking about time and process (leakage).
- **Doing EDA on train + test together** and then using what you saw to make preprocessing decisions.
- **Ending with charts instead of decisions.** Every finding should lead to an action or a question.

## Test yourself

<details><summary><b>1. In a loan dataset, "number of late payments in the last 12 months" has an AUC of 0.97 by itself for predicting default. What would you check?</b></summary>

Such a high score from one feature is a **leakage warning**. Check **when** the 12 months are counted: if they're the 12 months **after** the loan was granted, the feature includes the default itself (late payments are how default starts). For a model that decides at application time, only payments **before** the application date may be used. Also check how the column is computed in production; if it can't be computed the same way at decision time, it can't be a feature.
</details>

<details><summary><b>2. 30% of the "last purchase date" column is missing. Exactly these customers have a churn rate of 60%, versus 15% for the rest. What type of missingness is this probably, and what would you do?</b></summary>

The missingness is strongly related to the target, so it's not MCAR. Most likely these customers **never purchased** (missing = "no purchase yet"), which is real information. It's probably MNAR (the value is missing because of what it would be). Don't drop them and don't fill with a median date. Create features like `has_purchased` (0/1) and `days_since_last_purchase` with a meaningful value for the never-purchased group (e.g. days since sign-up), then let the model use the flag.
</details>

<details><summary><b>3. A colleague runs an automated profiling report on the full dataset, removes outliers using the 1st–99th percentiles of all rows, then splits into train and test. What's wrong?</b></summary>

The percentile thresholds were computed using the test rows too, so information from the test set influenced preprocessing (a mild form of leakage), and the test set no longer looks like future unseen data. Correct order: split first (by time or by entity if relevant), compute thresholds and every other statistic on the training set only, and apply the same fitted transformations to the test set, ideally inside a `Pipeline`. The profiling report itself is fine to run on the full data for a first look, as long as no decisions are tuned on the test part.
</details>

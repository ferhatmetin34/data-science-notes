## Why this topic exists

Models work with numbers, but the data holds values like "Istanbul", "Gold card", "grocery", "2026-12-21 23:40". There are many ways to turn these into numbers, and the way you choose decides what the model can learn. A wrong encoding either makes the model learn something that isn't there (an order among cities) or lets it memorize (target encoding leakage).

The second half is **feature engineering**: deriving new variables from raw columns that make the model's job easier. A customer has 300 rows in the transaction table; the model cannot use them directly, but it can use summaries such as "days since the last transaction", "number of transactions in the last 3 months" or "share of night-time transactions". On tabular data, good features often make more difference than the choice of model.

> **In real life:** Logistic regression has been the standard in credit scoring for decades, and the common industry approach is to cut every variable into bins and encode each bin with its **WoE** (weight of evidence). This carries non-linear relationships into logistic regression and keeps the model explainable to auditors and regulators: "the 26-40 age band adds this many points to the risk score."

## Kinds of categorical variable

| Kind | Meaning | Example |
|---|---|---|
| **Nominal** | No order among the categories | City, product type, merchant category |
| **Ordinal** | A natural order | Education level, card tier (Classic < Gold < Platinum), satisfaction (1-5) |
| **High-cardinality** | Very many distinct values | Merchant ID (100,000), postal code, product code |

## Ordinal (label) encoding

One integer per category: Classic = 1, Gold = 2, Platinum = 3.

- **Right for ordinal variables:** the order is real and the model can use it.
- **Wrong for nominal variables in linear models:** with Istanbul = 1, Ankara = 2, Izmir = 3 a linear model learns nonsense such as "Izmir is 3 times Istanbul" or "Ankara is halfway between Istanbul and Izmir".
- **Often fine even for nominal variables in tree models:** a tree can separate categories with splits like "city ≤ 1.5", but since the order is arbitrary it needs more splits.

## One-hot encoding

One 0/1 column per category:

| City | city_Istanbul | city_Ankara | city_Izmir |
|---|---|---|---|
| Istanbul | 1 | 0 | 0 |
| Izmir | 0 | 0 | 1 |
| Ankara | 0 | 1 | 0 |

- **Dummy variable trap:** in a linear regression with an intercept, the three columns sum to 1 in every row; exactly the same information as the intercept column (perfect multicollinearity). Drop one column (`drop="first"`): the dropped category becomes the reference and the other coefficients show the difference from it. Usually unnecessary with regularized models and trees.
- **New categories in production:** what happens when "Bursa", unseen in train, arrives? With `handle_unknown="ignore"` all the columns are 0.
- **The high-cardinality problem:** 100,000 merchant IDs mean 100,000 columns. Most are very sparse (one or two transactions), the model tries to learn a coefficient for each and overfits. Fixes: group rare categories into "Other" (`min_frequency`), or use one of the methods below.

## Frequency (count) encoding

Replace each category with how often it appears in the training set: a big grocery chain 50,000, a corner shop 12. One column, no leakage risk. Useful when a category's "size" relates to the target (fraud is more frequent at new, small merchants); two different categories with the same count cannot be told apart.

## Target encoding

Replace each category with the **mean of the target** for that category in the training set: the merchant's fraud rate, the city's average spending. One column, carrying information directly about the target. But it has two serious problems.

### Problem 1: small categories are noisy

- Merchant A: 2 transactions, 1 fraud. Raw rate **50%**.
- Merchant B: 1,000 transactions, 50 fraud. Raw rate **5%**.

A's rate may be pure chance; you can't conclude anything from 2 transactions. **Smoothing** pulls small categories toward the global mean:

$$\text{enc}(c) = \frac{n_c \cdot \bar y_c + m \cdot \bar y_{\text{global}}}{n_c + m}$$

$m$ means "I trust the global mean as much as this many virtual transactions". With a global fraud rate of 2% and $m = 20$:

- A: $(2 \times 0.5 + 20 \times 0.02)/(2 + 20) = 1.4/22 = $ **6.4%** (pulled far down from the raw 50%)
- B: $(1{,}000 \times 0.05 + 20 \times 0.02)/(1{,}000 + 20) = 50.4/1{,}020 = $ **4.9%** (barely changed)

This is a Bayesian average: with little data trust the prior (the global rate), with lots of data trust the data.

### Problem 2: leakage

When computing the encoding you use the row's **own label**. At a merchant with a single transaction, the encoding is 100% if that transaction is fraud and 0% otherwise: the encoding has become the target. The model learns to trust this column heavily on the training set and collapses on test.

**Fix: out-of-fold encoding.** Split the training set into $K$ folds; compute the encoding for the rows of each fold from the **other** $K-1$ folds. That way no row's encoding contains its own label. For test and production data the encoding is computed from the whole training set. (CatBoost does this with "ordered target statistics": it puts the rows in a random order and encodes each row using only **the rows before it**.)

### Simulation

300 merchants. Leave smoothing at 0 and in-sample: see how much more optimistic the train AUC is than test. Then raise the smoothing and switch to out-of-fold.

<!-- sim -->

## WoE (weight of evidence)

For a binary target (good / bad, e.g. loan repaid / not repaid), for each category or bin:

$$\text{WoE} = \ln\left(\frac{\%\,\text{good}}{\%\,\text{bad}}\right), \qquad \text{IV} = \sum (\%\,\text{good} - \%\,\text{bad}) \cdot \text{WoE}$$

Here "%good" is the share of all goods that fall in this group.

**Worked example:** loan outcomes by age band.

| Age | Good | Bad | %Good | %Bad | WoE | IV contribution |
|---|---|---|---|---|---|---|
| 18-25 | 100 | 20 | 16.7% | 40% | $\ln(0.167/0.40) = $ **−0.88** | 0.204 |
| 26-40 | 300 | 20 | 50% | 40% | $\ln(0.50/0.40) = $ **0.22** | 0.022 |
| 41+ | 200 | 10 | 33.3% | 20% | $\ln(0.333/0.20) = $ **0.51** | 0.068 |
| **Total** | 600 | 50 | | | | **IV = 0.29** |

- Negative WoE: this group has more bads than the overall average (a risky group). Positive: a safe group.
- WoE lives on logistic regression's log-odds scale: a WoE-encoded feature gets a coefficient close to 1 and can be read directly as "points".
- **IV** (information value) summarizes the variable's separating power. A rough rule: < 0.02 useless, 0.02-0.1 weak, 0.1-0.3 medium, > 0.3 strong. The 0.29 here is medium-to-strong.
- Bins are chosen so that each has enough bads and the WoE is monotonic (steadily rising or falling with age). WoE is a kind of target encoding too; the same leakage warning applies.

## Other methods

- **Hashing trick:** send the category name through a hash function to one of a fixed number of columns (say 1,024). New categories are no problem and memory is fixed; the price is that some categories land in the same column (collisions). Common in very large advertising and text models.
- **Embedding:** in neural networks each category maps to a learned dense vector (say 16 dimensions). Similar merchants get similar vectors. See [Text preprocessing and embeddings](#metin).
- **Native categorical support:** LightGBM, CatBoost and sklearn's HistGradientBoosting accept categorical columns directly; they order the categories by the target and find the best split themselves.

| Method | Columns | High cardinality | Leakage risk | Good for |
|---|---|---|---|---|
| Ordinal | 1 | Yes | None | Ordinal variables, trees |
| One-hot | $k$ | Poor | None | Linear models, few categories |
| Frequency | 1 | Yes | None | When size carries information |
| Target / WoE | 1 | Yes | **Yes** (OOF needed) | High cardinality, logistic regression |
| Hashing | fixed | Yes | None | Very large scale, streaming data |
| Embedding | fixed | Yes | None | Neural networks |

## Feature engineering

### Dates and times

A date column cannot be used directly, but a lot comes out of it: year, month, day of week, hour, weekend or not, start of month (payday), public holiday, and most importantly **durations between events**: days since the account was opened, days since the last transaction.

**Cyclical variables:** there is only 1 hour between 23:00 and 00:00, but the numeric gap is 23. Put the hour on a circle:

$$\text{hour}_{\sin} = \sin\left(\frac{2\pi \cdot \text{hour}}{24}\right), \qquad \text{hour}_{\cos} = \cos\left(\frac{2\pi \cdot \text{hour}}{24}\right)$$

- Hour 0: (0, 1). Hour 23: (−0.26, 0.97). The distance between them is **0.26**.
- Hour 12: (0, −1). Its distance to hour 0 is **2** (the opposite side of the circle).

The same goes for day of week (7), month (12) and day of year (365). Usually unnecessary for tree models; important for linear and distance-based models.

### Aggregations: from the transaction table to the customer table

You need one row per customer, but the raw data has one row per transaction. A classic summary is **RFM**:

- **Recency:** days since the last transaction
- **Frequency:** number of transactions in a period
- **Monetary:** total (or average) amount in that period

**Worked example:** reference date 31 December, last 90 days. A customer's transactions: 10 November 300 TL, 3 December 200 TL, 15 December 450 TL, 28 December 120 TL.

- Recency = 31 − 28 = **3 days**
- Frequency = **4 transactions**
- Monetary = 300 + 200 + 450 + 120 = **1,070 TL**, average **267.5 TL**

Beyond these: different windows (last 7, 30, 90 days), trend (spending in the last 30 days / the 30 before), category shares (grocery spending as a share of the total), variability (standard deviation of amounts), share of night-time transactions.

**Critical rule:** the aggregation window must be limited to data that is **knowable** at prediction time. For a prediction made on 1 January, a "total spending" that includes transactions after 1 January is leakage (see [Data leakage](#leakage)).

### Ratios, differences, interactions

- **Ratios:** debt / income, credit utilization (balance / limit), spending / income. Ratios are often stronger than the individual variables: 50,000 TL of debt is heavy for someone earning 20,000 TL and light for someone earning 500,000 TL.
- **Differences:** this month's spending − last month's.
- **Interactions:** age × income, or combinations like "young with a high limit". Trees find interactions themselves; linear models need them explicitly.

### Binning

Cutting a continuous variable into bands: age → 18-25, 26-40, 41+. In linear models it helps capture non-linear relationships and limits the effect of outliers; the price is losing the differences within a band. Together with WoE it is standard in credit scoring.

### Text and other sources

- **Simple text features:** length, word count, share of capital letters, presence of certain words ("urgent", "refund"). More: TF-IDF and embeddings ([Text preprocessing](#metin)).
- **Location:** distance between two points, distance to the nearest branch, the area's average income ([Geospatial analysis](#geo-temel)).

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| Ordinal encoding of a nominal variable (linear model) | Meaningless coefficients | One-hot or target encoding |
| Thousands of columns from one-hot | Memory, slowness, overfitting | Group rare categories into "Other", target/frequency encoding, hashing |
| Leakage in target encoding | Train score far better than test | Out-of-fold encoding, smoothing |
| New category in production | Errors or NaN | `handle_unknown`, an encoding that falls back to the global mean |
| Dummy trap | Singular matrix, unstable coefficients in linear regression | `drop="first"` or regularization |
| Aggregation that includes future information | Score collapses in production | Cut the window at the prediction time |
| Cyclical variable as a plain number | 23 and 0 look far apart | sin / cos encoding |

## Where it shows up in ML

- **Credit scoring:** binning + WoE + logistic regression; scorecards.
- **Fraud:** frequency and target encoding for high-cardinality categories such as merchant, device and IP; time-windowed aggregations (transactions in the last hour).
- **Churn and CRM:** RFM, trend features, product holdings.
- **Recommendations and ads:** hashing and embeddings for millions of categories.
- **Demand forecasting:** date features, holidays, cyclical encoding, lag features.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, TargetEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression

# Ordinal: give the order explicitly
OrdinalEncoder(categories=[["Classic", "Gold", "Platinum"]]).fit_transform(df[["card_tier"]])

# One-hot: rare categories in one column, new categories in production become zeros
ohe = OneHotEncoder(handle_unknown="infrequent_if_exist", min_frequency=50, drop=None)

# Target encoding: sklearn >= 1.3, fit_transform does cross-fitting (OOF) internally
te = TargetEncoder(smooth="auto", cv=5, target_type="binary")
pre = ColumnTransformer([
    ("ohe", ohe, ["city", "channel"]),
    ("te", te, ["merchant_id"]),
], remainder="passthrough")
model = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000))]).fit(X_train, y_train)

# Smoothed target encoding by hand (to understand it)
glob, m = y_train.mean(), 20
stats = pd.DataFrame({"y": y_train, "c": X_train["merchant_id"]}).groupby("c")["y"].agg(["sum", "count"])
enc = (stats["sum"] + m * glob) / (stats["count"] + m)
X_test["merchant_te"] = X_test["merchant_id"].map(enc).fillna(glob)

# Frequency encoding
freq = X_train["merchant_id"].value_counts()
X_test["merchant_freq"] = X_test["merchant_id"].map(freq).fillna(0)

# WoE and IV
def woe_iv(x_binned, y):            # y: 1 = bad
    t = pd.crosstab(x_binned, y)
    good, bad = t[0] / t[0].sum(), t[1] / t[1].sum()
    woe = np.log(good / bad)
    return woe, ((good - bad) * woe).sum()
woe, iv = woe_iv(pd.cut(df["age"], [17, 25, 40, 120]), df["default"])

# Dates: cyclical encoding and RFM
tx["hour_sin"] = np.sin(2 * np.pi * tx["ts"].dt.hour / 24)
tx["hour_cos"] = np.cos(2 * np.pi * tx["ts"].dt.hour / 24)
ref = pd.Timestamp("2026-12-31")
w = tx[(tx["ts"] <= ref) & (tx["ts"] > ref - pd.Timedelta(days=90))]   # only up to the prediction time
rfm = w.groupby("customer_id").agg(
    recency=("ts", lambda s: (ref - s.max()).days),
    frequency=("amount", "size"),
    monetary=("amount", "sum"),
)
```

## Common mistakes

- **Ordinal-encoding a nominal variable and feeding it to a linear model.**
- **Computing target encoding on the whole training set and using it on the same rows:** leakage. Use OOF.
- **Computing encodings on all the data before the split:** test labels leak into the encoding.
- **Forgetting new categories in production:** the pipeline errors or silently produces NaN.
- **Letting the aggregation window run past the prediction time.**
- **Generating lots of features without selecting:** every new feature raises the overfitting risk; see [Feature selection](#ozellik-secimi).

## Test yourself

<details><summary><b>1. Global fraud rate 1%, m = 50. A merchant has 10 transactions, 3 of them fraud. What are the raw and smoothed target encodings?</b></summary>

Raw: $3/10 = $ **30%**. Smoothed: $(3 + 50 \times 0.01)/(10 + 50) = 3.5/60 = $ **5.8%**. Ten transactions are very few; the encoding is pulled strongly toward the global rate.
</details>

<details><summary><b>2. A "province" column was given to a linear regression as 81 one-hot columns, with an intercept. The coefficients come out unstable and huge. Why?</b></summary>

**The dummy variable trap:** the 81 columns sum to 1 in every row, the same as the intercept column. The matrix is singular (perfect multicollinearity) and the coefficients cannot be pinned down uniquely. Drop one province as the reference (`drop="first"`) or use regularization (Ridge).
</details>

<details><summary><b>3. A customer's last transaction was on 9 December and the reference date is 31 December. They made 6 transactions in the last 30 days, totalling 1,800 TL. What are the RFM values?</b></summary>

Recency = 31 − 9 = **22 days**. Frequency = **6**. Monetary = **1,800 TL** (average 300 TL).
</details>

<details><summary><b>4. A group's %good is 10% and its %bad is 25%. What are its WoE and its IV contribution? Is the group risky?</b></summary>

WoE $= \ln(0.10/0.25) = \ln(0.4) = $ **−0.92**. IV contribution $(0.10 - 0.25) \times (-0.92) = $ **0.137**. Negative WoE: bads are over-represented in this group relative to goods, so it is a **risky** group.
</details>

<details><summary><b>5. Day of week is coded from 0 (Monday) to 6 (Sunday) and fed to a kNN model. What is the distance between Sunday and Monday? How do you fix it?</b></summary>

The numeric gap is **6**, yet the two days are consecutive. Encode cyclically: $\sin(2\pi d/7)$, $\cos(2\pi d/7)$. Monday (0): (0, 1). Sunday (6): $(\sin(12\pi/7), \cos(12\pi/7)) = (-0.78, 0.62)$. Distance $\sqrt{0.78^2 + 0.38^2} \approx $ **0.87**: the same as between any two neighbouring days. Alternative: one-hot for day of week plus a separate 0/1 "weekend" column.
</details>

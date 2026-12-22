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

- $c$: the category (e.g. a city); $\text{enc}(c)$: the number given to that category.
- $n_c$: the number of rows in the category; $\bar y_c$: the target mean in the category (e.g. the fraud rate).
- $\bar y_{\text{global}}$: the target mean over all data; $m$: the smoothing strength (below).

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

## More encoding methods: all on the same small data

The methods above are the most commonly used. But in practice, especially in libraries' option lists (for example `category_encoders`), you'll come across many more: binary, leave-one-out, M-estimate, James-Stein, sum, Helmert, polynomial... In this section we'll compute all of them by hand on the same two small datasets. That way you can see side by side what each one does, how they differ and when each is useful.

**Data 1: city and churn.** Ten customers, four cities. Target: did the customer leave (churn = 1) or not (0).

| City | Customers $n_c$ | Churn values | Mean $\bar y_c$ |
|---|---|---|---|
| Istanbul | 4 | 1, 0, 0, 0 | 0.25 |
| Ankara | 3 | 0, 0, 1 | 0.33 |
| Izmir | 2 | 1, 1 | 1.00 |
| Bursa | 1 | 0 | 0.00 |
| **Total** | 10 | 4 churned | **global mean 0.40** |

One problem with this table stands out at once: Izmir's and Bursa's rates are 100% and 0%, but both rest on one or two customers. Several of the methods below are different ways of dealing with exactly this problem, categories that rest on little data.

**Data 2: card type and spending.** An ordered variable: Classic < Gold < Platinum. Each group's average monthly spending (thousand TL): Classic **2**, Gold **4**, Platinum **9**. We'll use this data for contrast codings, which decide what the coefficients measure in a linear regression.

### Binary and base-N encoding: a compressed one-hot

One-hot encoding opens 5 columns for 5 cities, and 1,000 columns for 1,000 categories. Binary encoding cuts this number considerably. First each category gets a sequence number, then that number is written in base two (with 0s and 1s), and each digit becomes a separate column. Let's add Antalya to Data 1 as a fifth city:

| City | Number | Binary | col_1 | col_2 | col_3 |
|---|---|---|---|---|---|
| Istanbul | 1 | 001 | 0 | 0 | 1 |
| Ankara | 2 | 010 | 0 | 1 | 0 |
| Izmir | 3 | 011 | 0 | 1 | 1 |
| Bursa | 4 | 100 | 1 | 0 | 0 |
| Antalya | 5 | 101 | 1 | 0 | 1 |

For 5 categories, 3 columns are enough instead of one-hot's 5. In general $k$ categories need about $\log_2 k$ columns: only 10 columns for 1,000 categories. **Base-N encoding** generalises the same idea; if you pick base 3 instead of 2, the digits are 0, 1, 2 and the number of columns drops further ($\log_3 1000 \approx 7$). The two extremes are instructive: base 1 gives one-hot encoding itself, and a base as large as the number of categories gives single-column ordinal encoding. Binary and base-N sit somewhere between the two.

The price is that the digits create **fake similarities** between categories. Istanbul (001) and Izmir (011) share the last column, Ankara (010) and Izmir share the middle one; but these cities have nothing genuinely in common in that sense, the numbers were assigned completely arbitrarily. Tree models can get past this confusion with a few extra splits; in linear models it can be misleading. Binary encoding is used when there are many categories and one-hot causes memory or speed problems, especially with tree models.

### Leave-one-out (LOO) target encoding

Recall the leakage problem in target encoding: when computing a row's encoding, the row's own label also enters the mean. Leave-one-out encoding tries to solve this in the most direct way: for each row, the category mean is computed **excluding that row**.

$$\text{enc}_i = \frac{\left(\sum_{j \in c} y_j\right) - y_i}{n_c - 1}$$

**Terms:**
- $i$: the row being encoded; $c$: this row's category (for example Istanbul).
- $\sum_{j \in c} y_j$: the sum of all target values in the category (1 for Istanbul).
- $y_i$: the row's own target value; it's subtracted from the sum.
- $n_c - 1$: the number of rows in the category excluding the row itself.

Let's compute Istanbul. The total churn is 1 and there are 4 customers in the category. The churned customer's encoding is $(1 - 1)/3 = 0$, and each of the three customers who didn't churn gets $(1 - 0)/3 = 0.33$. In Ankara, the churned customer's encoding is $(1 - 1)/2 = 0$ and the other two get $(1 - 0)/2 = 0.5$. Both Izmir customers get $(2 - 1)/1 = 1$. In Bursa there's a single customer, so removing it leaves no data at all; in such cases the global mean (0.40) is used.

Now look carefully: within Istanbul, the churned customer's encoding is 0 and the others' is 0.33. In other words, **within the same city, the customer with the low encoding is the one who churned**. A tree model notices this immediately and learns a rule like "in Istanbul, if the encoding is below 0.1, churn". This rule works perfectly on the training data but is completely fake: the leakage didn't disappear, it just came back from the opposite direction. That's why LOO encoding isn't used on its own; either a little random noise is added to the encoding, or (safer) the out-of-fold encoding described above is preferred. On test and live data LOO isn't needed; the category's mean over all the training data is used.

### M-estimate encoding

We actually already used the M-estimate above, when solving target encoding's "small categories are noisy" problem. In libraries it goes by this name:

$$\text{enc}(c) = \frac{n_c\,\bar y_c + m\,\bar y_{\text{global}}}{n_c + m}$$

**Terms:**
- $n_c$: the number of rows in the category; $\bar y_c$: the category's target mean.
- $\bar y_{\text{global}}$: the target mean of all the data (0.40 here). The "default guess" (prior) we fall back on when information is scarce.
- $m$: how many "virtual observations" of weight we give the global mean. $m = 0$ gives the raw mean; a very large $m$ gives every category the global mean.

With $m = 2$ on Data 1: Istanbul $(4 \cdot 0.25 + 2 \cdot 0.4)/(4 + 2) = 1.8/6 = $ **0.30**; Ankara $(1 + 0.8)/5 = $ **0.36**; Izmir $(2 + 0.8)/4 = $ **0.70**; Bursa $(0 + 0.8)/3 = $ **0.27**. Izmir's 100% was pulled to 0.70 and Bursa's 0% to 0.27, while Istanbul, with more customers, stayed close to its raw value (0.25). You can think of it as adding two "average customers" to every category's result: for Izmir with two customers this addition changes the result a lot, for a city with a hundred customers it hardly changes anything. $m$ is a hyperparameter chosen by cross-validation.

### James-Stein encoding

In the M-estimate we choose $m$ ourselves, and it's the same for every category. James-Stein encoding answers "how much should we trust a category's mean?" from the data. Its logic is to compare two uncertainties. On one side there's the **noise** in the category's own mean: a rate computed from two customers is very unstable. On the other side there's the **size of the real differences** between categories: if the cities really are very different from each other, the category's own mean is valuable even when noisy. The larger its noise, the more the category mean is pulled towards the global mean:

$$\text{enc}(c) = (1 - B_c)\,\bar y_c + B_c\,\bar y_{\text{global}}, \qquad B_c = \frac{\sigma^2 / n_c}{\sigma^2 / n_c + \tau^2}$$

**Terms:**
- $B_c$: how much the category is pulled towards the global mean (the shrinkage factor), between 0 and 1. 0: use its own mean; 1: use the global mean entirely.
- $\sigma^2$: the variance of a single observation. For a 0/1 target, $\bar y_{\text{global}}(1 - \bar y_{\text{global}}) = 0.4 \cdot 0.6 = 0.24$.
- $\sigma^2 / n_c$: the variance of the noise in the category mean. It shrinks as the number of customers grows.
- $\tau^2$ (tau squared): a measure of how different the categories' **true** means are from each other (the between-category variance).

We estimate $\tau^2$ from the data like this. The variance between the four cities' observed means (0.25, 0.33, 1.00, 0.00) is 0.182. But part of this variance is noise, not real difference; the average noise is $0.24 \times$ (the mean of the $1/n_c$ values $= 0.52$) $= 0.125$. Subtracting the noise from the observed differences leaves $\tau^2 \approx 0.182 - 0.125 = 0.057$ for the real differences.

Now let's compute Izmir: noise $0.24/2 = 0.12$, $B = 0.12/(0.12 + 0.057) = 0.68$, encoding $0.32 \cdot 1 + 0.68 \cdot 0.40 = $ **0.59**. The same steps give Istanbul $B = 0.51$ and **0.33**; Ankara $B = 0.58$ and **0.37**; and Bursa, with a single customer, $B = 0.81$ and **0.32**. Notice that Bursa's single observation is trusted very little and pulled almost to the global mean, while Istanbul, with four customers, keeps about half of its own value. This idea is the same as "partial pooling" on the [mixed models](#mixed-models) page. The warning is the same too: James-Stein is also a kind of target encoding, and out-of-fold must be used in training.

### Rare label grouping

Sometimes the best solution is the simplest: gathering very rarely seen categories into a single **"Other"** category. You choose a threshold, for example "categories seen fewer than 3 times in the training data"; in Data 1, Izmir (2 customers) and Bursa (1 customer) merge under "Other". The churn rate of "Other" becomes $(2 + 0)/3 = 0.67$; it now rests on three customers rather than one.

This has three benefits. First, noisy small categories merge into a more reliable group. Second, the number of columns in one-hot encoding drops. Third, it's clear what to do when a new city never seen in training arrives in the live system: it goes to "Other" too. To avoid leakage, the threshold must be set **by looking at the training data only**; it's also a good habit to check whether the categories you merge really behave alike. In sklearn, `OneHotEncoder(min_frequency=...)` does this directly.

### Contrast codings: what should a coefficient measure in a linear model?

The methods so far were about **how to fit** the category into the model. Contrast codings answer a different question: in a linear regression, **what should the category's coefficients compare?** The model's predictions are the same whichever contrast you choose; only the meaning of the coefficients changes. That's why a contrast is chosen for **interpretation**, not for predictive performance. We'll use Data 2: Classic 2, Gold 4, Platinum 9.

**Treatment (dummy) coding.** This means dropping one column from one-hot (the `drop="first"` above). The dropped category becomes the reference. If Classic is the reference, the intercept $= 2$ (Classic's mean), the Gold coefficient $= 4 - 2 = $ **2** and the Platinum coefficient $= 9 - 2 = $ **7**. Reading: "Gold spends 2 thousand TL more than Classic". It's the most natural choice in experiments compared against a control group.

**Sum (deviation) coding.** Instead of a single category, **the mean of all the categories** is used as the reference. In the coding matrix, the last category (Platinum) gets $-1$ in every column:

| Card | col_1 | col_2 |
|---|---|---|
| Classic | 1 | 0 |
| Gold | 0 | 1 |
| Platinum | −1 | −1 |

In this case the intercept becomes the mean of the group means: $(2 + 4 + 9)/3 = $ **5**. The coefficients are each group's deviation from this overall mean: Classic $2 - 5 = $ **−3**, Gold $4 - 5 = $ **−1**. Platinum's deviation doesn't appear directly as a coefficient but follows from the others: since the deviations sum to 0, $9 - 5 = +4$. It's used when you say "I don't want to make any group a privileged reference, I want to compare each group with the average", for example in ANOVA-style analyses.

**Helmert coding.** Each category is compared with **the mean of the categories before it**. For ordered variables it answers "how much difference does moving up one level make compared with the levels so far?". The comparisons: Gold differs from Classic by $4 - 2 = 2$; Platinum differs from the mean of Classic and Gold by $9 - 3 = 6$. With the common coding matrix (Classic $[-1, -1]$, Gold $[1, -1]$, Platinum $[0, 2]$), the coefficients come out as scaled versions of these differences: $2/2 = $ **1** and $6/3 = $ **2**; the intercept is again the mean of the group means, **5**. The scale depends on the coding matrix, but the signs of the coefficients and what they compare don't change.

**Polynomial coding.** It only makes sense for ordered variables whose levels are considered equally spaced. The coefficients measure a **trend** across the levels: the linear component answers "does spending rise steadily as the level goes up?", and the quadratic component answers "is this rise speeding up or slowing down?". For three levels, the standard (orthogonal) coding uses $(-0.71,\ 0,\ 0.71)$ in the linear column and $(0.41,\ -0.82,\ 0.41)$ in the quadratic column. (These are the rounded versions of $\pm 1/\sqrt 2$ and $1/\sqrt 6$, $-2/\sqrt 6$.) For Data 2 the linear coefficient is $(9 - 2)/\sqrt 2 = $ **4.95** (a strong rise) and the quadratic coefficient is $(2 - 2 \cdot 4 + 9)/\sqrt 6 = 3/2.45 = $ **1.22**. A positive quadratic coefficient says the rise is **speeding up**: there's a 2 thousand TL increase from Classic to Gold and a 5 thousand TL increase from Gold to Platinum. This coding lets you test, with a single model, questions such as "is the effect linear, or does it jump after some point?" for variables like education level or age group.

### All together: a comparison

| Method | Columns ($k$ categories) | Leakage risk | When to use |
|---|---|---|---|
| Ordinal | 1 | None | Genuinely ordered variables; tree models |
| One-hot | $k$ (or $k - 1$) | None | Linear models, few categories |
| Binary / base-N | $\approx \log_2 k$ | None | Many categories, memory problems; tree models |
| Frequency | 1 | None | When the size of the category carries information |
| Target (smoothed) / M-estimate | 1 | **Yes**, out-of-fold required | High cardinality; $m$ chosen by CV |
| Leave-one-out | 1 | **Yes**, leaks on its own | With added noise or OOF; not recommended alone |
| James-Stein | 1 | **Yes**, out-of-fold required | Category sizes vary a lot; the data sets the shrinkage |
| WoE | 1 | **Yes**, out-of-fold required | Binary target, logistic regression, credit scoring |
| Rare label grouping | Reduces | None (threshold from train only) | Before any method; preparing for new categories in production |
| Hashing | Fixed | None | Very large scale, constantly arriving new categories |
| Embedding | Fixed | None | Neural networks |
| Treatment / sum / Helmert / polynomial | $k - 1$ | None | Interpreting coefficients in a linear model; doesn't change predictive performance |

**In short:** binary encoding compresses one-hot; LOO, M-estimate and James-Stein are different answers to target encoding's small-category and leakage problems; rare label grouping handles noise and new categories; and contrast codings change not the predictions but the meaning of the coefficients.

## Feature engineering

### Dates and times

A date column cannot be used directly, but a lot comes out of it: year, month, day of week, hour, weekend or not, start of month (payday), public holiday, and most importantly **durations between events**: days since the account was opened, days since the last transaction.

**Cyclical variables:** there is only 1 hour between 23:00 and 00:00, but the numeric gap is 23. Put the hour on a circle:

$$\text{hour}_{\sin} = \sin\left(\frac{2\pi \cdot \text{hour}}{24}\right), \qquad \text{hour}_{\cos} = \cos\left(\frac{2\pi \cdot \text{hour}}{24}\right)$$

- $\text{hour}$: the hour from 0 to 23; 24: the length of one cycle. $2\pi \cdot \text{hour} / 24$ turns the hour into an angle on a circle (hour 6 = a quarter turn).
- $\sin$ and $\cos$ give the vertical and horizontal position of that angle on the circle; together they mark the hour as one point.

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

# category_encoders: binary, LOO, M-estimate, James-Stein, contrast codings
import category_encoders as ce
ce.BinaryEncoder(cols=["city"]).fit_transform(X_train)              # ~log2(k) columns
ce.MEstimateEncoder(cols=["city"], m=2.0).fit_transform(X_train, y_train)
ce.JamesSteinEncoder(cols=["city"]).fit_transform(X_train, y_train)
ce.LeaveOneOutEncoder(cols=["city"], sigma=0.05).fit_transform(X_train, y_train)  # sigma: added noise
ce.SumEncoder(cols=["card"]).fit_transform(X_train)                  # sum (deviation) coding
ce.HelmertEncoder(cols=["card"]).fit_transform(X_train)
ce.PolynomialEncoder(cols=["card"]).fit_transform(X_train)

# Rare label grouping: those seen fewer than 3 times in train, and new ones, go to the "infrequent" column
from sklearn.preprocessing import OneHotEncoder
OneHotEncoder(min_frequency=3, handle_unknown="infrequent_if_exist")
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

<details><summary><b>6. There are 2,000 different product codes. How many columns do one-hot and binary encoding open?</b></summary>

One-hot opens **2,000** columns. With binary encoding, since $2^{10} = 1{,}024 < 2{,}000 \le 2^{11} = 2{,}048$, **11** columns are enough.
</details>

<details><summary><b>7. A category has 5 customers, 2 of whom churned. What is the leave-one-out encoding of a churned customer and of one who didn't churn? Explain why this is a problem.</b></summary>

Churned: $(2 - 1)/4 = $ **0.25**. Not churned: $(2 - 0)/4 = $ **0.50**. Within the same category, those with the lower encoding are the ones who churned; by memorising this reversed relationship the model knows the label almost perfectly in training, but this information doesn't exist in new data. It's the leakage coming back from the opposite direction.
</details>

<details><summary><b>8. The global churn rate is 0.40, and in one category all 3 of 3 customers churned. What is the M-estimate encoding with m = 3?</b></summary>

$(3 \cdot 1 + 3 \cdot 0.4)/(3 + 3) = 4.2/6 = $ **0.70**.
</details>

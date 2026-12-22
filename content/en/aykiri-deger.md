## Why this topic exists

In a card spending table most daily amounts are between 100 and 200 TL, but one row says 95,000 TL. What is it?

- It may be **an error**: kuruş and lira got mixed up, an extra zero was typed, test data leaked into production.
- It may be **a rare but real** event: the customer paid a car deposit that day.
- It may be **exactly what you are looking for**: a fraudulent transaction on a stolen card.

What you do is completely different in the three cases: you fix or remove an error, you keep a rare event but stop the model from overreacting to it, and you investigate fraud separately. This page covers the rules used to **find** outliers and how to **decide what to do** once you have found them.

Why does it matter? The mean, the standard deviation, correlation, linear regression and the MSE loss are **very sensitive to outliers**: a single point can completely change the slope of a regression line (we will see it with numbers below).

> **In real life:** NASA's Nimbus 7 satellite collected ozone measurements over Antarctica from 1978, but the processing software automatically flagged very low values as "suspect measurements". The ozone hole was announced in 1985 from the British Antarctic Survey's ground measurements; when the satellite data was reprocessed, the low values turned out to have been there for years. Throwing out outliers automatically can mean throwing out the most important finding.

## Univariate rules

Let's compare three rules on the same data. A customer's spending over 11 days (TL):

$$120,\ 135,\ 140,\ 150,\ 155,\ 160,\ 170,\ 180,\ 190,\ 210,\ 950$$

### z-score

$$z = \frac{x - \bar x}{s}$$

- $x$: the value being checked (e.g. 950); $\bar x$: the mean of all values; $s$: the standard deviation.
- $z$: how many standard deviations the value is from the mean. $z = 2$ means the value sits 2 standard deviations above the mean.

Rule: outlier if $|z| > 3$ (in a normal distribution 99.7% of the data lies within ±3 standard deviations).

- Mean $\bar x = 232.7$, standard deviation $s = 239.3$.
- For 950, $z = (950 - 232.7)/239.3 = $ **3.00**. By a hair, **not an outlier** under the $|z| > 3$ rule.

Why? Because 950 **itself** pushed the mean from 161 to 232.7 and the standard deviation from 28 to 239. The outlier distorts its own yardstick and hides itself. This is called **masking**. In fact the largest possible $|z|$ among $n$ observations is $(n-1)/\sqrt n$: 3.02 for $n = 11$. In small samples $|z| > 3$ can hardly ever fire.

### The IQR rule (Tukey's fences)

$$\text{lower fence} = Q_1 - 1.5 \cdot IQR, \qquad \text{upper fence} = Q_3 + 1.5 \cdot IQR, \qquad IQR = Q_3 - Q_1$$

- $Q_1 = 145$, $Q_3 = 185$, $IQR = 40$.
- Fences: $145 - 60 = $ **85** and $185 + 60 = $ **245**.
- 950 > 245: **outlier**. All other values are inside the fences.

The quartiles are barely affected by the outlier: with 9,500 instead of 950, $Q_3$ would still be 185. The "whiskers" and dots of a boxplot are this rule (see [Skewness and boxplots](#carpiklik)). On very skewed data (income, transaction amounts) it also flags normal values in the right tail; then take the log first.

### Robust z-score (median and MAD)

Replace the mean with the **median** and the standard deviation with the **MAD** (median absolute deviation):

$$\text{MAD} = \text{median}\big(|x_i - \text{median}(x)|\big), \qquad z_{\text{robust}} = \frac{x - \text{median}(x)}{1.4826 \cdot \text{MAD}}$$

- $x_i$: the individual values; $\text{median}(x)$: the middle value once the values are sorted.
- $\text{MAD}$: take each value's distance from the median, then take the median of those distances. It says how far a typical value strays from the center.
- $z_{\text{robust}}$: a version of the z-score that outliers do not distort.

The 1.4826 factor puts the MAD on the same scale as the standard deviation for normal data. The usual rule is $|z_{\text{robust}}| > 3.5$.

- Median = **160**.
- Absolute deviations: 40, 25, 20, 10, 5, 0, 10, 20, 30, 50, 790. Their median is **MAD = 20**.
- Scale: $1.4826 \times 20 = 29.7$.
- For 950, $z_{\text{robust}} = (950 - 160)/29.7 = $ **26.6**. A very clear outlier.

| Rule | Score of 950 | Result |
|---|---|---|
| z-score | 3.00 | Missed (masking) |
| IQR | far above the 245 fence | Caught |
| Robust z (MAD) | 26.6 | Caught, very clearly |

**Lesson:** when hunting outliers, don't use statistics that outliers distort (mean, standard deviation). The median, quartiles and MAD are **robust** statistics: they stay meaningful even if up to half the data is corrupted (the median's **breakdown point** is 50%; the mean's is 0: a single point can drag it anywhere).

## Multivariate outliers: Mahalanobis distance

Some outliers are invisible when you look at one variable at a time. Let income and card spending be strongly related ($r = 0.8$). Two customers, in standardized values:

- **Customer A:** income $z = 2$, spending $z = 2$. Earns a lot, spends a lot.
- **Customer B:** income $z = 2$, spending $z = -2$. Earns a lot but spends almost nothing.

Both are within ±2 on both axes; no univariate rule flags either of them. Their Euclidean distance from the centre is the same: $\sqrt{4 + 4} = 2.83$. But B **does not fit** the relationship in the data.

The **Mahalanobis distance** takes this relationship into account. For two variables with correlation $r$:

$$D^2 = \frac{z_1^2 - 2r\,z_1 z_2 + z_2^2}{1 - r^2}$$

- A: $D^2 = (4 - 2 \cdot 0.8 \cdot 4 + 4)/(1 - 0.64) = 1.6/0.36 = 4.44$ → $D = $ **2.11**
- B: $D^2 = (4 + 6.4 + 4)/0.36 = 14.4/0.36 = 40$ → $D = $ **6.32**

A lies along the direction of the relationship and is normal. B lies across it; by Mahalanobis it is a strong outlier. The general formula is $D^2 = (x - \mu)^\top \Sigma^{-1} (x - \mu)$; for $p$-variate normal data $D^2$ roughly follows $\chi^2_p$, and the usual threshold is $\chi^2_{p,\,0.975}$ (for two variables $D^2 > 7.38$, i.e. $D > 2.72$).

**The same trap applies here:** if $\mu$ and $\Sigma$ are the plain mean and covariance, outliers distort them and hide themselves. The fix is a **robust covariance**: the Minimum Covariance Determinant (MCD) estimates the centre and covariance from the "tightest" h% subset of the data (sklearn: `MinCovDet`, `EllipticEnvelope`).

## Simulation

Switch rules and watch which points turn red. Raise the number of data-entry errors and see the z-score and classical Mahalanobis start missing errors because of masking, while the robust rules stay put. Only the Mahalanobis-type rules can catch the purple-ringed customer.

<!-- sim -->

## After you find them: error, rare event, or the thing you want?

A rule only says "this point is unusual". To decide what to do, ask:

| Question | If yes | What to do |
|---|---|---|
| Is it physically impossible? (age 210, negative amount, a future date) | **Error** | Fix it (from the source system) or set it to NaN and treat it as [missing data](#eksik-veri) |
| Is it a unit or format error? (kuruş/lira, ×100, comma/dot) | **Error** | Fix it; report it at the source so it doesn't recur |
| Is it a real but rare event? (car deposit, salary bonus) | **Rare event** | Keep it. Stop the model overreacting: winsorize, log, robust loss |
| Is it what the model is meant to predict? (fraud, failure) | **The thing you want** | Never drop it. Model it as a target in its own right: [Anomaly detection](#anomali-istatistik) |
| Is it from a different population? (a corporate customer in a retail table) | **Another group** | Separate segment or separate model |

### The options and their effects in numbers

The same 11 days of spending, with 950:

- **Do nothing:** mean **232.7**.
- **Remove it:** mean **161**. But if 950 is real you lost information, and more 950s will arrive in production.
- **Winsorize (capping):** pull everything above the fence down to the fence. Capping at the IQR upper fence of 245 gives mean **168.6**. The point stays in the data but its pull is limited. The caps (245, or the 1st-99th percentiles) are learned **from train** and applied unchanged in production.
- **Log transform:** with $\log_{10}$ the values drop to 2.08...2.32, and 950 becomes **2.98**. On right-skewed data it "pulls in" the extreme value while keeping the order. See [Scaling and transformations](#olcekleme).
- **Use robust statistics / models:** the median instead of the mean (**160**), MAE or Huber loss instead of MSE, robust regression instead of OLS (Huber against outliers in y; RANSAC or Theil-Sen against high-leverage points in x).
- **Add a flag:** a feature like `large_transaction = 1`; the model can use that information.

### How one point wrecks a regression

Five points: (1, 2), (2, 4), (3, 5), (4, 8), (5, 10). OLS line: $\hat y = -0.2 + 2.0\,x$. Slope **2.0**.

Add a sixth point: (10, 4). New line: $\hat y = 4.7 + 0.19\,x$. Slope **0.19**. One point cut the slope more than tenfold.

Why so powerful? This point is far from the others on the x axis: **high leverage**. Squared error (OLS) punishes far-away points very hard; the line has to rotate toward the point. To find such points, look at **Cook's distance** and leverage after fitting a regression (see [Regression assumptions](#regresyon-varsayimlari)).

**Sensitivity by model type:**

| Model | Outliers in the features | Outliers in the target |
|---|---|---|
| Linear / logistic regression | Very sensitive (leverage) | Very sensitive (MSE) |
| kNN, K-Means, SVM | Sensitive (distances), and scaling breaks too | Sensitive |
| Tree models (RF, GBM) | Hardly at all: splits only look at the order | Sensitive if the loss is MSE; use MAE / Huber |
| Neural networks | Sensitive (scaling and gradients) | Sensitive |

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| Masking | With many outliers the z-score catches none of them | Median / MAD / IQR; robust covariance |
| Swamping | Outliers shift the mean so normal points look like outliers | Robust rules |
| Too many outliers on skewed data | IQR flags 10% of the right tail | Take the log first, then apply the rule |
| Dropping outliers from the test set too | CV score far better than production | Removal/winsorize limits from train only; you can't drop outliers arriving in production, the model has to handle them |
| Throwing away the real signal | Fraud or failure cases disappeared | Look at the relation to the target; compute the target rate among outlier rows separately |
| High-dimensional data | Mahalanobis unstable with 50 features | Robust covariance, distances after PCA, Isolation Forest (see Anomaly detection) |

## Where it shows up in ML

- **Data cleaning:** sensor faults, unit errors, test records, duplicates.
- **Feature engineering:** log and winsorize are standard for right-skewed features such as income, amount and duration.
- **Regression targets:** in price and amount prediction a few extreme values dominate the MSE; use a log target or the Huber loss.
- **Fraud and anomaly detection:** here the outlier is not a problem, it is the target.
- **Model monitoring:** the share of production feature values outside the training range is the first sign of a data error.

## Python

```python
import numpy as np
import pandas as pd
from scipy import stats
from sklearn.covariance import MinCovDet, EmpiricalCovariance
from sklearn.linear_model import LinearRegression, RANSACRegressor, TheilSenRegressor

x = pd.Series([120, 135, 140, 150, 155, 160, 170, 180, 190, 210, 950])

# z-score
z = (x - x.mean()) / x.std()
x[z.abs() > 3]                                  # empty: masking

# IQR
q1, q3 = x.quantile([0.25, 0.75]); iqr = q3 - q1
lo, hi = q1 - 1.5 * iqr, q3 + 1.5 * iqr          # 85, 245
x[(x < lo) | (x > hi)]                          # 950

# Robust z (MAD)
med = x.median(); mad = (x - med).abs().median()
rz = (x - med) / (1.4826 * mad)                 # scipy: stats.median_abs_deviation(x, scale="normal")
x[rz.abs() > 3.5]                               # 950, rz ~ 26.6

# Winsorize: learn the caps from train, apply them unchanged to test/production
lo_tr, hi_tr = X_train["amount"].quantile([0.01, 0.99])
X_train["amount_w"] = X_train["amount"].clip(lo_tr, hi_tr)
X_test["amount_w"] = X_test["amount"].clip(lo_tr, hi_tr)

# Mahalanobis: classical and robust (MCD)
X2 = df[["income", "spending"]].to_numpy()
d2_classic = EmpiricalCovariance().fit(X2).mahalanobis(X2)
d2_robust = MinCovDet(random_state=0).fit(X2).mahalanobis(X2)
thr = stats.chi2.ppf(0.975, df=2)               # 7.38
df["outlier_mv"] = d2_robust > thr

# The effect of one point on a regression, and robust regression
X = np.array([[1], [2], [3], [4], [5], [10]]); y = np.array([2, 4, 5, 8, 10, 4])
LinearRegression().fit(X, y).coef_              # ~0.19
TheilSenRegressor(random_state=0).fit(X, y).coef_          # ~2.0
RANSACRegressor(random_state=0).fit(X, y).estimator_.coef_  # 2.0: the outlier is left out
# HuberRegressor is robust to outliers in y, not to high leverage in x (~0.16 here)
```

## Common mistakes

- **Using the z-score on small samples or data with many outliers:** masking.
- **Deleting outliers automatically:** they may be fraud, a failure or a real event; look first.
- **Computing removal or winsorize limits on all the data:** leakage. The limits come from train.
- **Forgetting the outliers production will bring:** the extremes you dropped in training will arrive again; what will the model do with them?
- **Looking only one variable at a time:** outliers that break a relationship (high income, zero spending) slip through.
- **Applying IQR directly to skewed data:** the whole right tail looks like outliers. Take the log first.

## Test yourself

<details><summary><b>1. Values: 10, 12, 12, 13, 14, 15, 16, 60. Find the IQR fences (take Q1 = 12, Q3 = 15.25). Which values are outliers?</b></summary>

$IQR = 15.25 - 12 = 3.25$. Lower fence $12 - 1.5 \times 3.25 = 7.1$, upper fence $15.25 + 4.875 = 20.1$. Only **60** is an outlier.
</details>

<details><summary><b>2. In the same data the median is 13.5. Absolute deviations: 3.5, 1.5, 1.5, 0.5, 0.5, 1.5, 2.5, 46.5. What are the MAD and the robust z-score of 60?</b></summary>

Sorted deviations: 0.5, 0.5, 1.5, 1.5, 1.5, 2.5, 3.5, 46.5. Median (average of the 4th and 5th): **MAD = 1.5**. Scale $1.4826 \times 1.5 = 2.22$. Robust z $= (60 - 13.5)/2.22 = $ **20.9**. A very clear outlier.
</details>

<details><summary><b>3. Income and spending have $r = 0.9$. A customer has income $z = 1.5$, spending $z = -1.5$. What is the Mahalanobis distance? With the two-variable threshold $D > 2.72$, is it an outlier?</b></summary>

$D^2 = (2.25 - 2 \times 0.9 \times (1.5)(-1.5) + 2.25)/(1 - 0.81) = (2.25 + 4.05 + 2.25)/0.19 = 8.55/0.19 = 45$. $D = $ **6.7** > 2.72: **an outlier**. One at a time both values are within ±1.5, but because the relationship is so strong, deviating in opposite directions is very unusual.
</details>

<details><summary><b>4. In a house price model, 3 houses sold for 100 million TL (the others 2-10 million). These are real sales. What do you do?</b></summary>

They are real, so deleting them loses information, and houses like them will arrive in production too. Options: transform the target with a **log** (model log price), use a **Huber or MAE loss** so the three houses don't dominate the MSE, or, if you think they are a very different segment (luxury housing), build a **separate model**. In evaluation, look at MAE or MAPE rather than RMSE.
</details>

<details><summary><b>5. An analyst preparing data for a fraud model deleted every row with a transaction amount outside the IQR fences. The model looks good on the test set but misses most fraud in production. What happened?</b></summary>

Fraud transactions are often at **unusual amounts**; deleting rows outside the IQR fences threw a big share of the fraud examples out of training. If the test set was cleaned the same way, those hard cases were missing there too, so the test score looked good. In production those transactions arrive and the model has never seen them. Here the outlier is the target itself. Don't delete; winsorize or log if needed, keep the large amount as a feature, and look separately at the fraud rate among outlier rows.
</details>

## Why this topic?

"I scored 72 on the exam" says nothing on its own. Was the class average 50 or 90? "My baby weighs 8 kg" is meaningless too: how many months old? **Measures of position** tell you **where a value sits within the distribution**: "better than 85% of the class", "1.5 SD above the mean", "at the 30th percentile of their peers". And **frequency tables** turn a big dataset into a table you can read at a glance.

> **In real life:** Paediatricians plot babies' height and weight on **growth charts**. "Your daughter is at the 40th percentile for weight" means 40% of girls the same age weigh less than her. The doctor doesn't look at a single measurement but at whether the baby's percentile stays steady over time.

## Percentiles and quantiles

The **p-th percentile** is the value below which p% of the data lies. A **quantile** is the same thing on a 0–1 scale: the 90th percentile = the 0.90 quantile.

The ones with special names:

| Name | Quantile | Meaning |
|---|---|---|
| $Q_1$ (first quartile) | 0.25 | A quarter of the data is below |
| $Q_2$ = **median** | 0.50 | Half is below |
| $Q_3$ (third quartile) | 0.75 | Three quarters are below |
| Deciles | 0.1, 0.2, … | Split the data into 10 equal parts |

The **percentile rank** is the reverse question: "this value is greater than what share of the data?" Someone who scores 80 and beats 90% of the class is at the 90th percentile.

By hand: 10 students scored 45, 52, 60, 64, 66, 70, 72, 80, 85, 94. Seven are below the student with 80: 7/10 = 70%. Some programs count a tie as half: (7 + 0.5)/10 = 75%. The simulation and the code below use this second way.

### Worked example: finding the quartiles by hand

Values (sorted, $n = 9$): 11, 12, 13, 16, 16, 17, 18, 21, 22.

- **Median:** the 5th value in the middle = 16.
- **$Q_1$ (the $(n+1)$ method):** position $0.25 \times (9 + 1) = 2.5$, halfway between the 2nd and 3rd values: $(12 + 13)/2 = 12.5$.
- **$Q_3$:** position $0.75 \times 10 = 7.5$: $(18 + 21)/2 = 19.5$.

**Careful: there is no single "right" method.** The default in numpy and pandas (linear interpolation, position $p \times (n-1)$) gives $Q_1 = 13$ and $Q_3 = 18$ here. The steps: $0.25 \times 8 = 2$, so move 2 steps up from the smallest value and land on 13. $0.75 \times 8 = 6$, so move 6 steps and land on 18. Excel, R and textbooks may use other methods. With large data the difference is negligible; with small data, write down which method you used.

> **In real life:** Web service speed is usually measured not with the mean but with percentiles: **p50, p95, p99 latency**. "Average response time 120 ms" looks good, but if p99 = 3 seconds, one user in 100 experiences a frozen page. SLAs (service level agreements) are often written as "99% of requests under 500 ms".

## The five-number summary

The classic way to summarize a distribution with five numbers:

$$\text{min}, \quad Q_1, \quad \text{median}, \quad Q_3, \quad \text{max}$$

For the example above (with the $(n+1)$ method): 11, 12.5, 16, 19.5, 22. These five numbers are the skeleton of the **boxplot** in the next topic. pandas' `describe()` gives them (plus count, mean and std).

## z-score: comparing apples and oranges

The **z-score** says how many standard deviations a value is from the mean:

$$z = \frac{x - \bar{x}}{s}$$

- $x$: the value you look at; $\bar{x}$: the mean; $s$: the standard deviation.

- $z = 0$: exactly at the mean.
- $z = +2$: 2 SD above the mean.
- $z = -1.5$: 1.5 SD below the mean.

A z-score has no unit. That makes it the simplest way to compare **different scales**.

### Worked example: two job applicants

Two candidates come from different universities:

- **Ayşe:** GPA 3.4 / 4. At her university the mean is 2.9 and the SD 0.4. $z = (3.4 - 2.9)/0.4 = 1.25$.
- **Mehmet:** GPA 82 / 100. At his university the mean is 70 and the SD 8. $z = (82 - 70)/8 = 1.5$.

The raw numbers can't be compared (3.4 vs 82). The z-scores can: Mehmet is relatively a bit stronger within his own school. (Of course, if the schools differ in difficulty this comparison is still incomplete: a z-score only gives position "relative to one's own group".)

**Standardization:** turning every value of a column into a z-score is called standardization. Afterwards the column has mean 0 and SD 1. In ML this is **StandardScaler**, and it matters a lot for models that look at distances between values (you'll meet them later): otherwise a feature with large units (e.g. salary in TL) crushes a small one (e.g. age).

**z-score and percentile:** if the data is roughly normal you can go from z-score to percentile: $z = 1$ ≈ 84th percentile, $z = 2$ ≈ 97.7th percentile. If the data is skewed, this conversion is wrong; compute the percentile directly.

## Frequency tables: counting the data

A **frequency table** shows how many times each value (or interval) occurs:

- **Frequency:** the count.
- **Relative frequency:** the share (frequency / n). For comparing groups of different sizes.
- **Cumulative frequency:** the running total up to that row. Answers "how many people scored below 60?" directly.
- **Cumulative relative frequency:** the running share. This column is exactly the **ECDF** (empirical CDF).

### Worked example: delivery times

200 deliveries by a courier company:

| Time (days) | Frequency | Relative | Cumulative | Cumulative % |
|---|---|---|---|---|
| 1 | 46 | 23% | 46 | 23% |
| 2 | 78 | 39% | 124 | 62% |
| 3 | 44 | 22% | 168 | 84% |
| 4 | 20 | 10% | 188 | 94% |
| 5+ | 12 | 6% | 200 | 100% |

What you can read off immediately:

- Mode: 2 days.
- Median: the row where cumulative % first passes 50%: 2 days.
- "Within how many days, 90% of the time?" Cumulative % is 94% at day 4: the company can say "90% of deliveries within 4 days", but not "within 3 days" (84%).

For **continuous data**, intervals (bins) are chosen first. The choice of bin width changes the table (and the histogram) a lot: bins that are too wide hide detail, bins that are too narrow produce noise. We'll explore this with a simulation in the topic on seeing a distribution.

<!-- sim:percentile -->

Try this in the simulation:

- Set your score to 64 (near the median): percentile rank ~50, z ≈ 0.
- Raise it to 94: z ≈ +2.2. In a class of 60, only 1 person scored higher than you.
- Switch the bin width between 5, 10 and 20: same data, different table and histogram. At which bin width does the student who scored 18 (an outlier) stand out most clearly?

## Where is it in machine learning?

This table is a bridge to later topics. If you don't know these model names yet, you can skip it for now.

| Concept | Where it shows up in ML |
|---|---|
| Quantile | **Quantile transformer**, quantile binning (`KBinsDiscretizer(strategy='quantile')`), quantile regression, prediction intervals |
| Percentile | Outlier thresholds (e.g. **winsorizing / clipping** at the 1st and 99th percentiles), latency monitoring (p95, p99), thresholds for anomaly scores |
| z-score | StandardScaler, z-score-based outlier detection, comparing features |
| Five-number summary | `describe()`, the first EDA check, data validation (e.g. "max age can't exceed 120") |
| Frequency table | `value_counts()`, checking class balance, cardinality of categorical features |
| Cumulative % | Lift and gain charts, Pareto analysis ("20% of customers make 80% of revenue") |

## Problems: how to detect them, how to fix them

**1. Hunting outliers with z-scores on skewed data.**
- *Detect:* on a right-skewed column (income) the |z| > 3 rule finds too many "outliers", or big outliers inflate the SD and hide the others.
- *Fix:* use percentile-based thresholds (e.g. the 1st and 99th percentiles), the IQR rule or a robust z-score (with the median and MAD); consider a log transform first.

**2. Standardizing test data with its own statistics instead of the training data's.**
- *Detect:* `scaler.fit(X_test)`, or `fit` on all the data and then split; the test score looks better than it really is (**data leakage**).
- *Fix:* `fit` the scaler **only** on the training data and `transform` the test data. Safest of all is a scikit-learn **Pipeline**.

**3. Different percentile methods giving different results.**
- *Detect:* Excel, numpy and SQL give different Q1/Q3 on the same data.
- *Fix:* choose the method explicitly and write it down (`np.percentile(x, 25, method='linear')`); be consistent across reports.

**4. Setting an SLA or target on the mean.**
- *Detect:* the mean meets the target but user complaints rise; the distribution has a long tail.
- *Fix:* set and monitor percentile targets such as p95/p99.

## Python

```python
import numpy as np
import pandas as pd

x = np.array([11, 12, 13, 16, 16, 17, 18, 21, 22])
print(np.percentile(x, [25, 50, 75]))                    # [13. 16. 18.] (linear)
print(np.percentile(x, [25, 75], method="weibull"))      # [12.5 19.5] ((n+1) method)

s = pd.Series(x)
print(s.describe())                                      # five-number summary + mean, std

# Percentile rank
from scipy import stats
scores = np.array([45, 52, 60, 64, 66, 70, 72, 80, 85, 94])
print(stats.percentileofscore(scores, 80, kind="mean"))  # 75.0 (a tie counts as half)

# z-score and standardization
z = (scores - scores.mean()) / scores.std(ddof=1)
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
X = scores.reshape(-1, 1)
X_tr, X_te = train_test_split(X, random_state=0)
sc = StandardScaler().fit(X_tr)                          # training data only!
X_te_z = sc.transform(X_te)

# Frequency table
days = pd.Series([1]*46 + [2]*78 + [3]*44 + [4]*20 + [5]*12)
ft = days.value_counts().sort_index().to_frame("frequency")
ft["relative"] = ft["frequency"] / ft["frequency"].sum()
ft["cumulative"] = ft["frequency"].cumsum()
ft["cumulative %"] = ft["relative"].cumsum()
print(ft)

# Bins for continuous data
pd.cut(scores, bins=range(40, 101, 10), right=False).value_counts().sort_index()
```

## Common mistakes

- **Confusing a percentile with a percentage.** "80% correct" and "80th percentile" are different things: on a hard exam even 55% correct can be the 90th percentile.
- **Assuming gaps between percentiles are equal.** The score gap between the 50th and 60th percentiles can be much smaller than between the 90th and 99th (in a normal distribution the tails are sparse).
- **Converting a z-score to a percentile on non-normal data.** "$z = 2$ means 97.7%" is true only for a normal distribution.
- **Computing cumulative frequency for categorical data in a meaningless order.** The cumulative column only makes sense for orderable (ordinal or numeric) data. Cumulative frequency of colours is meaningless.
- **Adding up rounded percentages.** When relative frequencies are rounded they can sum to 99% or 101%; that's not an error, but note it in the report.

## Test yourself

<details><summary><b>1. A sprinter runs 100 m in 11.2 seconds (club mean 12.0, SD 0.4); a marathoner finishes in 190 minutes (club mean 220, SD 20). Relative to their club, who is better?</b></summary>

Careful: the **smaller** the time, the better.

- Sprinter: $z = (11.2 - 12.0)/0.4 = -2.0$. 2 SD faster than the mean.
- Marathoner: $z = (190 - 220)/20 = -1.5$. 1.5 SD faster than the mean.

Relative to the club, the sprinter is better. (The "better" direction must be read from the sign: here a more negative z is better.)
</details>

<details><summary><b>2. Response times of 1,000 requests to a web service: mean 150 ms, median 90 ms, p95 400 ms, p99 2,100 ms. The team says "mean 150 ms, our target is 200 ms, all good". What do you say?</b></summary>

The mean is under the target, but the distribution is very right-skewed (mean > median, p99 huge). One request in 100 takes more than 2 seconds; one in 20 exceeds 400 ms. If a page makes 20 requests, most users will hit at least one slow request.

The target should be set on p95 or p99 (e.g. "p99 < 500 ms"), and the cause of the long tail (slow queries, cold starts, timeouts) should be investigated.
</details>

<details><summary><b>3. A dataset of 20 values has Q1 = 30 and Q3 = 50. If a single record with value 1,000,000 is added, what happens to Q1, Q3 and the standard deviation?</b></summary>

Q1 and Q3 barely change: the new value goes to the very end of the sorted list and the quartile positions shift only slightly. Quantiles are robust.

The standard deviation, however, grows enormously (to the order of hundreds of thousands), because the value is very far from the mean and deviations are squared. That's why it's safer to measure spread with the IQR when outliers are suspected.
</details>

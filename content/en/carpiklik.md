## Why this topic?

Two datasets can have the same mean and standard deviation, yet one looks like a symmetric bell and the other like a slide with a long tail. **Skewness** and **kurtosis** (tail heaviness) describe the **shape** of a distribution. A **boxplot** shows all of it (centre, spread, skewness, outliers) in one small picture. It's the fastest way to compare many columns side by side.

> **In real life:** An HR analyst wants to compare salaries across 12 departments. Instead of drawing 12 histograms, they put 12 boxplots side by side: which department pays more (median), which has more inequality (the length of the box), and which has someone paid at an extreme (outlier dots) is visible at a glance.

## Skewness: which way does it lean?

<!-- fig:skew3 -->

- **Symmetric** (skewness ≈ 0): the two sides mirror each other. Mean ≈ median. Height, exam scores (of normal difficulty), measurement errors.
- **Right-skewed / positive skew** (skewness > 0): a long **right** tail. Most values are low, a few are very high. **Mean > median.** Income, house prices, waiting times, spend per user on a site, company size.
- **Left-skewed / negative skew** (skewness < 0): a long **left** tail. Most values are high, a few are very low. **Mean < median.** Scores on an easy exam, retirement age, age at death in developed countries.

**Rule to remember:** the skew is named after the side the tail is on, and **the mean is always pulled toward the tail**. (The tail gives the name, not the peak: a right-skewed distribution has its peak on the left.)

The formula cubes the z-score of each value and takes the average:

$$g_1 = \frac{1}{n}\sum \left(\frac{x_i - \bar{x}}{s}\right)^3$$

- $x_i$: the $i$-th value; $\bar{x}$: the mean; $s$: the standard deviation (here computed by dividing by $n$, not $n - 1$); $n$: the number of values. The bracket is how many standard deviations the value is from the mean (the z-score).

**By hand.** Values: 1, 2, 3, 4, 10. The mean is 4. The deviations are −3, −2, −1, 0, 6. The mean of their squares is 50/5 = 10, so $s = 3.16$. The mean of their cubes is (−27 − 8 − 1 + 0 + 216)/5 = 36. Skewness = 36 / 3.16³ ≈ 1.14: strongly right-skewed. The single value 10 causes it.

Cubing keeps the sign: large deviations to the right of the mean contribute positively, those to the left negatively. A rough guide: |skewness| < 0.5 roughly symmetric, 0.5–1 moderate, > 1 strong skew.

> **In real life:** An e-commerce site reports "average basket value 850 TL", but the median is 320 TL. A few corporate customers' 50,000 TL orders pull the mean up. If marketing designs campaigns for a "typical customer" at 850 TL, the offers won't fit most customers.

## Kurtosis: how heavy are the tails?

**Kurtosis** measures how frequent extreme values are (contrary to a common belief, it is mainly about **tail weight**, not the "pointiness of the peak"). Usually the **excess kurtosis** is reported (normal = 0):

$$g_2 = \frac{1}{n}\sum \left(\frac{x_i - \bar{x}}{s}\right)^4 - 3$$

- The symbols are the same as for skewness; here the z-scores are raised to the fourth power. Since this average is 3 for a normal distribution, 3 is subtracted so that the normal scores 0.

**By hand.** 10 values: one −10, eight 0s, one 10. The mean is 0 and the variance 200/10 = 20. The mean of the fourth powers is 20,000/10 = 2,000. Excess kurtosis = 2,000/20² − 3 = **2**: most values sit in the middle, but the extremes are far away. With five −10s and five 10s it would be 1 − 3 = **−2**: no tails at all.

The names in brackets are only labels, no need to memorize them:

- **≈ 0 (mesokurtic):** like the normal distribution.
- **> 0 (leptokurtic):** heavy tails. Extreme events are far more frequent than under a normal. Financial returns, insurance claims, network traffic.
- **< 0 (platykurtic):** light tails, extremes are rare. The uniform distribution (−1.2).

> **In real life:** If stock returns were normally distributed, a 20% drop in a single day wouldn't happen even once in the age of the universe. Yet it happened in 1987 (Black Monday). Returns have high kurtosis: days that look "impossible" actually come every few years. That's why risk models use heavy-tailed distributions (e.g. Student t).

## Reading a boxplot step by step

A boxplot is a picture of the five-number summary, plus outliers:

1. **Box:** from $Q_1$ to $Q_3$. The box's length is the **IQR**: the middle 50% of the data is here.
2. **Line inside the box:** the median.
3. **Fences** (computed, not drawn): $Q_1 - 1.5 \cdot \text{IQR}$ and $Q_3 + 1.5 \cdot \text{IQR}$.
4. **Whiskers:** extend from the box to the **most extreme observation inside the fences**. (Not to the fence itself!)
5. **Dots:** observations outside the fences: **outlier** candidates.

### Worked example: 17 observations

Data: 30, 34, 36, 38, 40, 41, 42, 43, 44, 45, 46, 48, 50, 52, 55, 88, 97.

1. $Q_1 = 40$, median $= 44$, $Q_3 = 50$. (The second method of the previous topic: $0.25 \times 16 = 4$, move 4 steps up from the smallest: 40. $0.75 \times 16 = 12$ steps: 50.)
2. $\text{IQR} = 50 - 40 = 10$.
3. Lower fence: $40 - 1.5 \times 10 = 25$. Upper fence: $50 + 1.5 \times 10 = 65$.
4. The smallest value inside the fences is 30 and the largest 55: the whiskers reach 30 and 55.
5. 88 and 97 are outside the upper fence (65): two outliers.
6. Mean $= 48.8$, larger than the median (44): the outliers pull the mean up.

Why 1.5? John Tukey's choice: if the data is normal, the fences sit at about $\pm 2.7\sigma$ and only ~0.7% of observations get flagged as "outliers". With $k = 3$ only **extreme** outliers are flagged.

<!-- sim:boxbuild -->

Try this in the simulation:

- In the **With two outliers** data, drag the dot at 97 to the left: as soon as it crosses 65 (the upper fence) it turns from red to black and the whisker stretches to it.
- Drag a dot inside the box: Q1, the median and Q3 shift a little, but pulling 97 out to 100 doesn't change the IQR at all.
- Switch to **Right-skewed**: the median is on the left of the box and the right whisker is long. The **Left-skewed** data is the reverse.
- Raise k to 3: the number of outliers drops.
- Click an empty spot to add 3–4 dots and watch how the boxplot responds.

### Reading shape from a boxplot

| What you see | What it means |
|---|---|
| Short box | The middle values are close together, low spread |
| Median near the left (lower) side of the box, long right whisker | Right-skewed |
| Median near the right (upper) side, long left whisker | Left-skewed |
| Many outlier dots, on one side | Heavy tail or skew; consider a log transform |
| Two boxplots whose boxes don't overlap at all | A clear difference between groups (but don't be certain without a test) |

**A boxplot's limit:** it can't show a bimodal (two-peaked) distribution. Two-peaked data and flat data can give the same boxplot. So use it together with a histogram, violin plot or strip plot (next topic).

## Fixing skewed data: log and Box-Cox

Many methods (the residual assumptions of linear regression, the t-test, distance-based models) work better with symmetric data. Ways to fix right-skewed data:

| Transform | Formula | When |
|---|---|---|
| Log | $\log(x)$ or $\log(1 + x)$ | Positive, multiplicatively growing data (income, prices, counts); the most common |
| Square root | $\sqrt{x}$ | Mild skew, count data |
| **Box-Cox** | $\frac{x^\lambda - 1}{\lambda}$ ($\log x$ when $\lambda = 0$) | Positive data only; the best $\lambda$ is chosen from the data |
| **Yeo-Johnson** | A generalization of Box-Cox | Zero and negative values allowed |

The $\lambda$ (lambda) in Box-Cox sets the strength of the transform. $\lambda = 1$ leaves the shape alone, $\lambda = 0.5$ acts like a square root, $\lambda = 0$ like a log. The program tries many values and picks the one that makes the data look most normal.

<!-- fig:boxcox -->

> **In real life:** In house price prediction it's very common to model the target as $\log(\text{price})$. A 50,000 TL error on a 100,000 TL house is not the same as a 50,000 TL error on a 10 million TL house. On the log scale errors become **percentages**, which is usually what the business cares about.

## Where is it in machine learning?

This table is a bridge to later topics. If you don't know these model names yet, you can skip it for now.

| Concept | Where it shows up in ML |
|---|---|
| Skewness | Deciding which features get a log/Box-Cox transform; target transformation |
| Kurtosis | Robust losses (Huber) for heavy-tailed errors; risk models |
| IQR rule | Outlier detection and clipping, data cleaning |
| Boxplot | Comparing features and groups in EDA, the distribution of model errors by segment |
| Box-Cox / Yeo-Johnson | `PowerTransformer` (scikit-learn), `TransformedTargetRegressor` |

## Problems: how to detect them, how to fix them

**1. Treating every outlier as an error and deleting it.**
- *Detect:* points flagged by the IQR rule were deleted, but they were real and important observations (big customers, real fraud cases).
- *Fix:* first ask **why** it is an outlier: a data entry error (age 999), real but rare (a billionaire), or the very event you care about (fraud)? Fix or delete the errors; keep the real ones and use robust methods or clipping/winsorizing. (Covered in detail in the outlier topic of the Preprocessing part.)
- *Mini example:* in a credit card dataset the IQR rule flags 4% of transactions as outliers; the fraud rate among them is 30%. Deleting them would throw away exactly the examples the model needs to learn from.

**2. Feeding a skewed feature to a distance-based model without transforming it.**
- *Detect:* in KNN or k-means results a few extreme values decide the clusters; skewness > 1.
- *Fix:* log / PowerTransformer, then scaling. Tree-based models (random forest, gradient boosting) are unaffected by monotone transforms; they don't need it.

**3. Zero and negative values in a log transform.**
- *Detect:* `log(0) = -inf`, `nan` for negative values.
- *Fix:* $\log(1 + x)$ (`np.log1p`), Yeo-Johnson, or the sign-log $\text{sign}(x)\log(1 + |x|)$.

**4. Forgetting to transform the prediction back.**
- *Detect:* predictions from a model trained on $\log(y)$ are reported as-is (e.g. "predicted price 13.2").
- *Fix:* transform back with `np.expm1` or use `TransformedTargetRegressor`; a prediction turned back this way sits a little below the mean. If the mean matters, multiply the predictions by a correction factor computed from the training errors (this is called **smearing**).

## Python

```python
import numpy as np
import pandas as pd
from scipy import stats
import matplotlib.pyplot as plt

x = np.array([30, 34, 36, 38, 40, 41, 42, 43, 44, 45, 46, 48, 50, 52, 55, 88, 97])
q1, med, q3 = np.percentile(x, [25, 50, 75])
iqr = q3 - q1
low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
print(q1, med, q3, iqr, low, high)         # 40 44 50 10 25 65
print(x[(x < low) | (x > high)])           # [88 97]

print(stats.skew(x), stats.kurtosis(x))    # positive skew, positive excess kurtosis

# Boxplot by group
df = pd.DataFrame({"department": np.repeat(["A", "B"], 50),
                   "salary": np.r_[np.random.default_rng(0).lognormal(3.4, 0.3, 50),
                                   np.random.default_rng(1).lognormal(3.6, 0.5, 50)]})
df.boxplot(column="salary", by="department")

# Transforms
income = np.random.default_rng(0).lognormal(np.log(30), 0.7, 1000)
print(stats.skew(income), stats.skew(np.log(income)))     # ~2.5 -> ~0
from sklearn.preprocessing import PowerTransformer
pt = PowerTransformer(method="box-cox")                   # or "yeo-johnson"
inc_t = pt.fit_transform(income.reshape(-1, 1))
print(pt.lambdas_)                                        # ~0 (log)
```

## Common mistakes

- **Thinking "right-skewed" means the peak is on the right.** The opposite: a right-skewed distribution has its peak on the left and its **tail** on the right.
- **Thinking the whiskers reach the fences.** The whiskers end at the last real observation inside the fences. There's always a data point at the end of a whisker.
- **Looking at a boxplot and saying "the data is normal".** A symmetric boxplot doesn't guarantee normality (uniform or bimodal data can look symmetric too). Use a QQ plot.
- **Trusting skewness and kurtosis on small samples.** Kurtosis computed from 20 observations is very noisy; a single point can change it completely.
- **Reapplying the IQR rule after deleting outliers.** Every round finds new "outliers" and the data melts away. Apply the rule once, deliberately.

## Test yourself

<details><summary><b>1. A dataset has Q1 = 20, median = 24, Q3 = 40. Which way is it skewed? What are the fences? Is 75 an outlier?</b></summary>

The median is much closer to Q1 (4 units) than to Q3 (16 units): **right-skewed**.

IQR = 40 − 20 = 20. Lower fence: 20 − 30 = −10. Upper fence: 40 + 30 = 70.

75 > 70, so 75 is an outlier under the 1.5·IQR rule. With k = 3 the upper fence would be 100 and 75 would not count as an outlier.
</details>

<details><summary><b>2. A class's exam scores have mean 78 and median 84. Was the exam easy or hard? What is the shape of the distribution?</b></summary>

Mean < median: **left-skewed**. Most students scored high and a few scored very low, pulling the mean down. That's usually the sign of an **easy** exam (a ceiling effect: scores can't go above 100, so they pile up at the top).
</details>

<details><summary><b>3. A model predicts house prices and the target's skewness is 3.1. What would you do? Would anything change if the model were a random forest?</b></summary>

It makes sense to transform the target with $\log(1 + \text{price})$ and train on that scale: errors on big houses don't dominate the loss and errors read as percentages. Don't forget to transform predictions back with `expm1`.

For a random forest you don't need to transform the **features** (trees are unaffected by monotone transforms). But a **target** transform still matters: because the loss (MSE) is computed on a different scale, the trees' splits and leaf averages change. For very skewed targets, a log transform usually helps random forests too.
</details>

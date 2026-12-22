## Why this topic?

You have a customer table with 10,000 rows. Nobody can read 10,000 numbers one by one. **Descriptive statistics** summarize a dataset in a few numbers: **what is a typical value?** (central tendency) and **how spread out are the values?** (dispersion). These two questions are the first step of EDA, of reports, and of almost every ML pipeline.

But careful: summaries lose information, and the wrong summary misleads. That is why "average salary" headlines, "average delivery time" promises and "average customer" personas so often paint the wrong picture. In this topic we'll also see **when each measure lies**.

> **In real life:** 12 people are sitting in a café, with incomes between 28 and 45 thousand TL, average 35 thousand. A billionaire walks in. The café's "average income" suddenly becomes 417 thousand TL. Nobody got richer, but the average says so. The median stays at 35.

## Central tendency: the typical value

### Mean (arithmetic mean)

$$\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i$$

- $x_i$: the $i$-th value; $n$: the number of values; $\sum_{i=1}^{n}$: add up all values from the first to the $n$-th; $\bar{x}$: the mean.

The sum of all values divided by their count. Physical reading: if you put the values as weights on a ruler, the mean is **the point where the ruler balances**. That's why a single distant weight (an outlier) pulls the balance point toward itself.

**Strength:** it uses all the data, it is tied directly to the total (mean × n = total), and it is mathematically very convenient.
**Weakness:** it is very sensitive to outliers and skewness.

### Median

The value **exactly in the middle** once you sort the values. If $n$ is even, the average of the two middle values. Half the data lies below the median and half above.

**Strength:** robust to outliers. Multiply the largest value by 1,000 and the median doesn't change.
**Weakness:** it uses only the order of the values, not their size; it can't be used for calculations about totals.

### Mode

The most frequent value. For categorical data (best-selling colour, most common complaint) it is the only meaningful measure of centre. For continuous data it is usually thought of as the peak of the histogram. Data can have more than one peak: a **bimodal** distribution (e.g. a restaurant's lunch and dinner rush) often signals that two different groups are mixed together.

### Which one lies when?

| Variable type / situation | Suitable centre | Why |
|---|---|---|
| Nominal (colour, city) | Mode | No order and no adding |
| Ordinal (satisfaction 1–5) | Median | There is an order but the gaps aren't equal |
| Numeric, symmetric (height, exam score) | Mean | Mean = median, and the mean is more efficient |
| Numeric, skewed (income, house price, waiting time) | Median | The mean is pulled into the tail |
| When the total matters (budget, revenue) | Mean | Mean × n = total |
| Bimodal | None on its own; split the groups | The mean may land in the gap between the two peaks |

<!-- sim:dragmean -->

Try this in the simulation:

- Press **A billionaire walks in**: the mean jumps from 35 to 417, while the median stays at 35. The standard deviation (SD), the typical distance of the values from the mean, also jumps from 5 to 1,377. The IQR and MAD measure spread too; we'll meet them shortly. For now, just notice that they barely move.
- Press **A typo**: a single bad record (350 instead of 35) is enough to break the mean and the SD. Errors like this are very common in real datasets.
- Grab a point and slowly drag it right: the mean follows you, but the median doesn't move at all until the point crosses the middle.

## The mean's relatives

### Weighted mean

When some values matter more:

$$\bar{x}_w = \frac{\sum w_i x_i}{\sum w_i}$$

- $x_i$: the $i$-th value; $w_i$: its weight (e.g. the course credits). The weighted sum is divided by the sum of the weights.

> **In real life:** Your GPA: you scored 90 in a 3-credit course, 70 in a 4-credit one and 50 in a 3-credit one. The simple average is 70 and the weighted average is $(3 \cdot 90 + 4 \cdot 70 + 3 \cdot 50)/10 = 70$. The same here by coincidence; but had you scored 90 instead of 70 in the 4-credit course, the simple average would be 76.7 and the weighted average 78. A portfolio's return, an inflation basket and a weighted survey result are all weighted means.

### Trimmed mean

Drop a percentage (e.g. 10%) of the smallest and largest values and average the rest. A compromise between mean and median. That's why the highest and lowest judges' scores are dropped in gymnastics and figure skating. Example: 10% of the 12 café incomes is 1.2, rounded down, so 1 value is dropped at each end (28 and 45). The other 10 values add up to 352, so the trimmed mean is 35.2.

### Geometric mean: for growth rates

An investment gained 50% in year one and lost 50% in year two. The arithmetic average return is 0%. But 100 TL → 150 TL → 75 TL: a quarter of the money is gone!

The right average is **multiplicative**:

$$\bar{x}_g = \left(\prod x_i\right)^{1/n} = \sqrt{1.5 \times 0.5} = 0.866$$

- $x_i$: each period's growth factor (a 50% rise is 1.5, a 50% fall 0.5); $\prod$: multiply them all; the power $1/n$: the $n$-th root.

The factor 0.866 says the money shrinks to 86.6% per year on average: 0.866 − 1 = −0.134. So the average per year is **−13.4%**. Use the geometric mean for growth rates, interest, population growth and percentage improvements in model performance.

### Harmonic mean: for rates

<!-- fig:meanzoo -->

If you drive 120 km at 60 km/h and come back at 30 km/h, your average speed is not 45 but **40** km/h:

$$\bar{x}_h = \frac{n}{\sum 1/x_i} = \frac{2}{1/60 + 1/30} = 40$$

- $x_i$: the speed on each leg; $n$: the number of legs; $\sum 1/x_i$: the sum of the reciprocals of the speeds.

You spend more time on the road while driving slowly, so the slow speed gets more "weight". The most famous harmonic mean in ML: the **F1 score**, the harmonic mean of precision and recall. Precision is the share of the model's "yes" answers that are right. Recall is the share of the real cases that it finds. If one of them is very low, F1 is low too; an arithmetic mean would hide that.

Always: **harmonic ≤ geometric ≤ arithmetic** (all three are equal when all values are equal).

## Dispersion: how spread out are the values?

Two classes can both have a mean score of 70. In one, everyone scores 65–75; in the other, half score 40 and half 100. A measure of centre can't see that difference. **Dispersion** measures can.

### Range

$\max - \min$. The easiest to compute, but it looks only at the two extremes; a single outlier changes it completely.

### Variance and standard deviation

The average of the squared distances of each value from the mean:

$$\sigma^2 = \frac{1}{N}\sum (x_i - \mu)^2 \;\;(\text{population}) \qquad s^2 = \frac{1}{n-1}\sum (x_i - \bar{x})^2 \;\;(\text{sample})$$

- $\mu$, $N$: the mean and size of the whole population; $\bar{x}$, $n$: the mean and size of the sample.
- $\sigma^2$: the population variance; $s^2$: the variance computed from the sample. Dividing by $n - 1$ makes up for the sample mean sitting too close to the data.

The **standard deviation** ($s$ or $\sigma$) is the square root of the variance and is in the data's own unit. It answers "roughly how far is a typical value from the mean?".

**Why square?** The sum of the deviations is always 0 (positive and negative deviations cancel). Squaring makes them all positive, emphasizes large deviations, and keeps the function differentiable (important for optimization).

**Why $n - 1$?** (**Bessel's correction**) The values in a sample sit closer to the sample's **own** mean than to the population mean (because $\bar{x}$ places itself right in the middle of them). Dividing by $n$ systematically underestimates the variance. The number $n - 1$ is called the **degrees of freedom**: how many values can be chosen freely. Example: let the mean of three numbers be 5. You can pick the first two as you like, say 4 and 8. The third must then be 3, because the total has to be 15. Only two of the three values are free.

### Worked example: variance by hand

Values: 2, 4, 4, 4, 5, 5, 7, 9.

1. Mean: $40 / 8 = 5$.
2. Deviations: −3, −1, −1, −1, 0, 0, 2, 4. (They sum to 0. ✓)
3. Squares: 9, 1, 1, 1, 0, 0, 4, 16. Sum: 32.
4. Population variance: $32 / 8 = 4$, $\sigma = 2$.
5. Sample variance: $32 / 7 = 4.57$, $s = 2.14$.

### IQR (interquartile range)

The width of the middle 50%: $\text{IQR} = Q_3 - Q_1$. It ignores the 25% at each end completely, which makes it **robust**, meaning extreme values hardly affect it. For the 8 values above (2, 4, 4, 4, 5, 5, 7, 9), $Q_1 = 4$ and $Q_3 = 5.5$, so IQR = 1.5. The next topic shows how to find quartiles by hand. It is the box of a boxplot (more in the skewness topic).

### MAD (median absolute deviation)

The median of each value's distance from the median:

$$\text{MAD} = \text{median}\big(|x_i - \text{median}(x)|\big)$$

For the same 8 values the median is 4.5. The distances from it, in order, are 0.5, 0.5, 0.5, 0.5, 0.5, 2.5, 2.5, 4.5. The middle of these is 0.5, so MAD = 0.5.

MAD is the robust counterpart of the standard deviation. For a normal distribution $\sigma \approx 1.4826 \times \text{MAD}$. It is used for the **robust z-score** in outlier detection: $(x - \text{median}) / (1.4826 \cdot \text{MAD})$.

### Coefficient of variation (CV)

To compare the spread of variables on different scales: $\text{CV} = s / \bar{x}$.

> **In real life:** The SD of elephant weights is 500 kg; for mice it's 5 g. Are elephants more "variable"? By raw SD, yes. But elephants average 5,000 kg (CV = 10%) and mice 20 g (CV = 25%). Relatively, mice vary more. CV is used to compare the quality consistency of different products on a production line. (If the mean is near 0 or values can be negative, CV is meaningless.)

## Robust vs sensitive: the billionaire in the café

A summary of the two situations in the simulation:

Values are in thousand TL: 5,000 means 5 million TL a month.

| Measure | 12 people | + billionaire (5,000) | Change |
|---|---|---|---|
| Mean | 35.4 | 417.3 | 12× |
| Median | 35.0 | 35.0 | None |
| Trimmed mean (10%) | 35.2 | 36.1 | Tiny |
| Standard deviation | 5.1 | 1,376.9 | 270× |
| IQR | 6.75 | 8.0 | Tiny |
| MAD | 3.5 | 4.0 | Tiny |

How many "bad" values a statistic can withstand is called its **breakdown point**. The mean's breakdown point is 0: a single value can send it to infinity. The median's is 50%: until half the data is corrupted, the median can't drift without limit.

## Where is it in machine learning?

This table is a bridge to later topics. If you don't know these model names yet, you can skip it for now.

| Concept | Where it shows up in ML |
|---|---|
| Mean and SD | StandardScaler (z-score), batch normalization, filling missing values with the mean |
| Median and IQR | RobustScaler, filling missing values with the median, outlier detection |
| Mean vs median | The constant prediction that minimizes MSE is the mean; for MAE it's the median |
| Mode | Filling categorical missing values, the baseline in classification (most frequent class) |
| Weighted mean | Weighted voting in ensembles, sample weights, class weights |
| Harmonic mean | F1 score, F-beta |
| Geometric mean | Growth rates, the G-mean metric (geometric mean of sensitivity and specificity on imbalanced data) |
| MAD | Anomaly detection with the robust z-score |
| Coefficient of variation | Relative variability of features; how much a model's scores move across different parts of the data |

## Problems: how to detect them, how to fix them

**1. Summarizing skewed data with the mean.**
- *Detect:* a big gap between mean and median (e.g. the mean is more than 1.5× the median); a long tail in the histogram.
- *Fix:* report the median and quantiles; if you give the mean, give the median next to it. Consider a log transform for modelling.
- *Mini example:* in a company, 9 employees earn 30,000 TL and the CEO 300,000 TL. Mean 57,000, median 30,000. "The average salary is 57,000" is false for 9 out of 10 people.

**2. Blindly filling missing values with the mean.**
- *Detect:* an artificial spike at the mean in the filled column's distribution; the SD shrinks; in columns with outliers the filled value isn't realistic.
- *Fix:* use the median for skewed columns, fill by group (e.g. median per city), add "was missing" as a separate 0/1 column, or use a KNN/iterative imputer. (Covered in detail in the Preprocessing part.)

**3. Mixing up population and sample variance.**
- *Detect:* numpy and pandas give different results: `np.std` divides by $n$ by default, `pandas.Series.std` by $n - 1$.
- *Fix:* write the parameter explicitly: `np.std(x, ddof=1)`. The difference matters for small samples and is negligible for large data.

**4. A wrong summary because of a single bad record.**
- *Detect:* the SD is much larger than expected; the max is nonsense (age 999, price −1); the mean and trimmed mean differ a lot.
- *Fix:* look at min/max with `describe()` first, catch impossible values with business rules, use robust measures.

## Python

```python
import numpy as np
import pandas as pd
from scipy import stats

income = pd.Series([28, 30, 31, 32, 33, 35, 35, 36, 38, 40, 42, 45])
print(income.describe())                    # count, mean, std (n-1), min, quartiles, max

i2 = pd.concat([income, pd.Series([5000])]) # the billionaire arrives
print(i2.mean(), i2.median())               # 417.3, 35.0
print(stats.trim_mean(i2, 0.1))             # 36.1
print(i2.std(), stats.iqr(i2))              # 1376.9, 8.0
print(stats.median_abs_deviation(i2))       # 4.0

# Population vs sample
x = np.array([2, 4, 4, 4, 5, 5, 7, 9])
print(np.var(x), np.var(x, ddof=1))         # 4.0, 4.57

# Weighted, geometric, harmonic
print(np.average([90, 70, 50], weights=[3, 4, 3]))    # 70.0
print(stats.gmean([1.5, 0.5]))              # 0.866 -> -13.4% per year
print(stats.hmean([60, 30]))                # 40.0 km/h

# Mode (categorical)
colour = pd.Series(["blue", "red", "blue", "green", "blue"])
print(colour.mode()[0])                     # blue

# Coefficient of variation
print(stats.variation(income))              # s / mean (ddof=0)
```

## Common mistakes

- **Assuming "average" always means the arithmetic mean.** In the media, the "average house price" is often the median; a careful report says which one.
- **Taking the mean of ordinal data.** "Average satisfaction 3.7" assumes the gap between 1 and 2 equals the gap between 4 and 5. The median and the distribution (the share of each score) are more honest.
- **Interpreting the SD on skewed data.** "Mean ± 2 SD" can include negative values (e.g. negative waiting times) on skewed data. Look at quantiles.
- **Taking the arithmetic mean of percentages.** The average of conversion rates of 10% and 50% isn't 30% if the groups have different sizes. Use the weighted mean: total conversions / total visitors.
- **Giving a single mean for bimodal data.** If two groups are mixed (like weekday and weekend sales), the mean represents neither. Split the groups first.

## Test yourself

<details><summary><b>1. A shop's sales over 7 days: 12, 15, 14, 13, 16, 14, 98 (the last day had a campaign). What are the mean, the median and the trimmed mean (dropping 1 value from each end)? Which would you use in a report?</b></summary>

Sorted: 12, 13, 14, 14, 15, 16, 98.

- Mean: $182 / 7 = 26$.
- Median: 14.
- Trimmed mean (12 and 98 dropped): $(13 + 14 + 14 + 15 + 16)/5 = 14.4$.

For "a typical day", the median (14) or the trimmed mean. For the weekly revenue total the mean is right (26 × 7 = 182), but the campaign day should be called out: "~14 on normal days, 98 on the campaign day".
</details>

<details><summary><b>2. A stock returned +20%, −10% and +30% over 3 years. What is the average annual return?</b></summary>

Arithmetic mean: $(20 - 10 + 30)/3 = 13.3\%$. Wrong.

Factors: 1.2, 0.9, 1.3. Total growth: $1.2 \times 0.9 \times 1.3 = 1.404$.

Geometric mean: $1.404^{1/3} \approx 1.120$, so **12.0%** per year on average. Check: $1.12^3 \approx 1.405$. ✓ (In finance this is the CAGR, compound annual growth rate.)
</details>

<details><summary><b>3. Screws from two machines: machine A has mean 50 mm, SD 0.5 mm; machine B has mean 10 mm, SD 0.2 mm. Which is more consistent?</b></summary>

By raw SD, B (0.2 < 0.5). But their scales are very different.

- A: CV = $0.5 / 50 = 1\%$
- B: CV = $0.2 / 10 = 2\%$

Relatively, A is more consistent. But if the tolerance is defined in absolute terms (e.g. "±0.5 mm"), the absolute SD is what matters; which measure to use depends on the question.
</details>

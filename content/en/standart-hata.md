## Why this topic?

**Standard deviation (SD)** and **standard error (SE)** sound alike, are computed almost alike, and are confused constantly, in reports, in papers and in dashboards. But they answer two completely different questions:

- **SD:** how different are the **individuals** from each other?
- **SE:** how uncertain is my **estimate** (e.g. the mean)?

Mixing them up leads to two opposite mistakes: hiding a real difference (using SD where SE belongs) or inventing certainty (using SE where SD belongs).

> **In real life:** A doctor asks "what's a normal blood pressure for a 50-year-old?" That's an SD question: the spread of individuals (e.g. 125 ± 15). A researcher asks "how precisely do we know the **average** blood pressure of 50-year-olds?" That's an SE question: with 10,000 people measured, the answer is ±0.15. Same data, two very different numbers.

## The two definitions

$$s = \sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar{x})^2} \qquad\qquad SE(\bar{x}) = \frac{s}{\sqrt{n}}$$

- $x_i$: the $i$-th observation; $\bar{x}$: the sample mean; $n$: the number of observations.
- $s$: how spread out the individual data points are; $SE(\bar{x})$: how much the mean itself moves from sample to sample.

| | Standard deviation (s) | Standard error (SE) |
|---|---|---|
| Describes | The spread of the **data** around the mean | The spread of the **sample mean** across repeated samples |
| Question | How much do individuals vary? | How far could my estimate be from the truth? |
| When n grows | Settles near σ (doesn't shrink) | Shrinks like $1/\sqrt{n}$ |
| Used for | Describing a population, outlier rules, z-scores, prediction intervals | Confidence intervals, hypothesis tests, comparing groups |
| Units | Same as the data | Same as the data |

The SE is the standard deviation of the **sampling distribution** from the previous topic. The CLT tells us it equals $\sigma/\sqrt{n}$; since σ is unknown, we plug in s.

<!-- sim:sevsse -->

**Worked example.** 312 deliveries have a mean of 3.8 days and $s = 1.43$ days.

- SD: a typical delivery differs from 3.8 days by about 1.4 days. Many deliveries take 2 or 6 days.
- SE: $1.43/\sqrt{312} = 1.43/17.66 = $ **0.081** days. The **average** delivery time is known to within about ±0.16 days (95%: 3.8 ± 1.96 × 0.081, i.e. 3.64 to 3.96).

Telling a customer "your delivery will take 3.8 ± 0.16 days" would be a lie: that's the precision of the average, not of their delivery. For one delivery, the honest range is closer to 3.8 ± 2.8 days (± 1.96 SD), and since delivery times are skewed, even that is rough.

> **In real life:** An app reports "average session length 7.2 minutes, SE 0.05". The product team reads it as "every user spends about 7 minutes". In reality the SD is 9 minutes: many users leave within 30 seconds and a few stay an hour. The tiny SE only says the **average** is measured precisely.

## Standard errors of other statistics

Every estimate has a standard error, not just the mean:

| Statistic | Standard error | Example |
|---|---|---|
| Mean | $s/\sqrt{n}$ | Mean basket value |
| Proportion | $\sqrt{\hat{p}(1-\hat{p})/n}$ | Conversion rate 5% with n = 2,000: SE = 0.49 points |
| Difference of two means (independent) | $\sqrt{s_1^2/n_1 + s_2^2/n_2}$ | A/B test on time on page |
| Difference of two proportions | $\sqrt{\hat{p}_1(1-\hat{p}_1)/n_1 + \hat{p}_2(1-\hat{p}_2)/n_2}$ | A/B test on conversion |
| Regression coefficient | Printed by the software (`std err`) | The effect of one more room on price |
| Median, percentiles, anything else | Usually by **bootstrap** (topic later) | Median delivery time, P95 latency |

**Worked example (difference of proportions).** Version A: 200 conversions out of 4,000 (5.0%). Version B: 240 out of 4,000 (6.0%).
$SE = \sqrt{0.05 \times 0.95/4000 + 0.06 \times 0.94/4000} = \sqrt{0.00001188 + 0.0000141} = 0.0051$.
The difference is 1.0 point, about **1.96 SE**: right at the edge of what is usually called "significant". (The proper test comes in the hypothesis testing part.)

## Error bars: always say which one

<!-- fig:errbars -->

The same data can look like "no difference" (SD bars) or "a clear difference" (SE bars). Rules of thumb:
- Write in the caption what the bars are: SD, SE or 95% CI.
- To **describe** the variability of the data: SD (or better: show the data, a boxplot or a violin).
- To **compare** groups or show the precision of estimates: 95% confidence intervals.
- Two **SE** bars that don't overlap do **not** mean a significant difference, and two **95% CI** bars that overlap slightly don't mean "no difference". Compute the CI of the **difference**.

## Where it shows up in ML

| Place | SD or SE? |
|---|---|
| Standardizing features (z-score) | SD of the feature |
| Reporting cross-validation results | Mean of fold scores ± their SD describes the fold-to-fold variation; the SE of the mean (SD/√K) is the precision of the average. Say which one |
| Comparing two models on a test set | SE of the difference (ideally paired) |
| Prediction intervals for a regression | Need the spread of **individuals** (residual SD), not just the SE of the fitted mean |
| Monitoring a metric (CTR, latency) | Control limits use the SE of the daily average |
| Linear model output | `std err` column = SE of each coefficient; t = coef / SE |

## Problems and how to fix them

**1. SE reported as if it were SD ("everyone is close to the mean").**
- *Detect:* a ± value that is surprisingly tiny compared with the variation you know exists; a large n.
- *Fix:* report the SD (or percentiles) to describe individuals; keep SE / CI for the precision of the mean.

**2. SD bars used to compare group means.**
- *Detect:* bars overlap and the text concludes "no difference" with large samples.
- *Fix:* show 95% CIs of each mean, and better, the CI of the difference.

**3. SE computed as if rows were independent when they aren't.**
- *Detect:* repeated rows per user/store/day; clustered sampling.
- *Fix:* compute per-cluster summaries first, or use cluster-robust SEs or a cluster bootstrap. The SE will be larger, and correct.
- *Example:* 50 stores × 365 days = 18,250 rows. Treating them as independent gives an SE about $\sqrt{365} \approx 19$ times too small if store effects dominate.

**4. Using $s/\sqrt{n}$ for statistics other than the mean.**
- *Detect:* the reported SE is for a median, a ratio, a percentile or AUC, using the mean's formula.
- *Fix:* use the right formula or the bootstrap.

## Python

```python
import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
x = rng.normal(172, 8, 100)

s = x.std(ddof=1)                       # sample SD (ddof=1 -> divide by n-1)
se = s / np.sqrt(len(x))
print(s, se, stats.sem(x))              # stats.sem gives the same SE

# Proportion and difference of proportions
p1, n1, p2, n2 = 200 / 4000, 4000, 240 / 4000, 4000
se_diff = np.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
print(p2 - p1, se_diff, (p2 - p1) / se_diff)          # 0.01, 0.0051, ~1.96

# Cross-validation: SD of folds vs SE of the mean
from sklearn.model_selection import cross_val_score
from sklearn.linear_model import LogisticRegression
from sklearn.datasets import make_classification
X, y = make_classification(1000, random_state=0)
scores = cross_val_score(LogisticRegression(max_iter=1000), X, y, cv=10)
print(f"{scores.mean():.3f} ± {scores.std(ddof=1):.3f} (SD) / ± {stats.sem(scores):.3f} (SE)")

# pandas: mean, SD and SE per group
import pandas as pd
df = pd.DataFrame({"g": rng.choice(["A", "B"], 500), "v": rng.exponential(5, 500)})
print(df.groupby("g").v.agg(["mean", "std", "sem", "size"]))
```

## Common mistakes

- **Using SE to describe individuals.** It describes the precision of an estimate.
- **Expecting the SD to shrink with more data.** It doesn't; only the SE does.
- **Error bars without a label.**
- **Concluding "not significant" because SE bars overlap, or "significant" because they don't.** Compute the SE of the difference.
- **Dividing by n instead of n − 1** for the sample SD (`np.std` defaults to n; use `ddof=1`; pandas `.std()` already uses n − 1).

## Test yourself

<details><summary><b>1. Two reports about the same survey of 900 customers: "Satisfaction 7.4 ± 2.1" and "Satisfaction 7.4 ± 0.07". Can both be right? Which one is which?</b></summary>

Yes. 2.1 is the **SD**: individual customers typically differ from 7.4 by about 2 points. 0.07 is the **SE** = 2.1 / √900 = 2.1 / 30 = 0.07: the average satisfaction is known very precisely. The first describes customers, the second the precision of the average.
</details>

<details><summary><b>2. You want to halve the standard error of a conversion rate that you currently estimate from 2,500 visitors. How many visitors do you need? Does the SD change?</b></summary>

SE ∝ $1/\sqrt{n}$, so halving it needs 4 times the data: **10,000** visitors. The SD of the 0/1 variable, $\sqrt{p(1-p)}$, doesn't change (it depends only on p).
</details>

<details><summary><b>3. A cross-validation reports "AUC 0.861 ± 0.004". With 5 folds, the fold AUCs were 0.85, 0.87, 0.86, 0.87, 0.855. Is ± 0.004 an SD or an SE? Which would you report?</b></summary>

The SD of these 5 values is about 0.009; the SE is 0.009/√5 ≈ 0.004. So ±0.004 is the SE. Both are useful but answer different questions: the SD (0.009) says how much the score moves from one data split to another (what to expect on a new test set of similar size); the SE says how precisely the **average** AUC is known. Fold scores aren't fully independent (they share training data), so the SE is somewhat optimistic. Report which one you show; for "how stable is my model", the SD is usually the more honest number.
</details>

## Why this topic?

"Is the average different?" is the most common question in data analysis: is the machine calibrated, is courier A slower than B, did the training raise scores, did the new page change time on site? The **z-test** and the **t-test** family answer it. The hard part is not the formula; it's picking the right **design**: one group or two, independent or paired, equal spreads or not. The wrong choice can turn a clear result into "not significant", or the other way round.

> **In real life:** A doctor measures blood pressure for 8 patients before and after a drug. If she compares "all before" vs "all after" as two separate groups, the big differences **between** patients drown the effect. Comparing each patient with themselves (paired) removes that noise and reveals the effect.

## The family at a glance

| Test | Question | Statistic | df |
|---|---|---|---|
| **z-test** (σ known, or proportions with large n) | Is the mean (or proportion) equal to a value / to another group's? | $z = \dfrac{\bar x - \mu_0}{\sigma/\sqrt n}$ | none (normal) |
| **One-sample t** | Is the mean equal to $\mu_0$? | $t = \dfrac{\bar x - \mu_0}{s/\sqrt n}$ | $n - 1$ |
| **Two-sample t (Student)** | Are two independent means equal, assuming equal variances? | $t = \dfrac{\bar x_1 - \bar x_2}{s_p\sqrt{1/n_1 + 1/n_2}}$ | $n_1 + n_2 - 2$ |
| **Welch t** | Same, **without** assuming equal variances | $t = \dfrac{\bar x_1 - \bar x_2}{\sqrt{s_1^2/n_1 + s_2^2/n_2}}$ | Welch–Satterthwaite formula (not an integer) |
| **Paired t** | Is the mean of the **differences** 0? | $t = \dfrac{\bar d}{s_d/\sqrt n}$ | $n - 1$ (pairs) |

All of them share the same shape: **(estimate − value under $H_0$) / standard error**. "How many standard errors away from $H_0$ is my result?"

<!-- sim:ttestlab -->

## Worked example 1: one-sample t

A coffee machine should pour 250 ml. 12 cups measure on average 246.8 ml, s = 4.2 ml.

- $H_0$: the machine's average is 250 ml, $\mu = 250$. $H_1$: it isn't, $\mu \ne 250$ (two-sided).
- Test statistic: $t = \dfrac{246.8 - 250}{4.2/\sqrt{12}} = \dfrac{-3.2}{1.212} = $ **−2.64**, df = 11.
- p-value: $2 \times P(T_{11} > 2.64) = $ **0.023**. (Critical value: $t^{*}_{11}$ = 2.201.)
- Decision: 0.023 < 0.05, reject $H_0$.
- Conclusion: "The machine pours about 3 ml too little on average (95% CI roughly −5.9 to −0.5 ml). Recalibrate it."

> **In real life:** Checking a filling machine, a scale, a sensor against a reference value, or "is our average delivery time still the promised 2 days?" are all one-sample tests.

## Worked example 2: two independent groups (Welch)

Delivery times in minutes. Courier A (10 deliveries): mean 38.3, s = 6.7. Courier B (12 deliveries): mean 29.5, s = 2.1. Note the very different spreads.

- $H_0$: both couriers have the same average time, $\mu_A = \mu_B$. $H_1$: $\mu_A \ne \mu_B$.
- Standard error:
$$SE = \sqrt{6.7^2/10 + 2.1^2/12} = 2.20$$
- Welch statistic: $t = 8.8 / 2.20 = $ **4.00**, Welch df ≈ **10.4**.
- p-value ≈ **0.0023**. 95% CI of the difference: about **[3.9, 13.7] minutes**.
- Decision: reject $H_0$.
- Conclusion: "Courier A is on average about 9 minutes slower, and also much less predictable."

Student's version (pooled variance) gives t = 4.33 with df = 20 and p = 0.0003: it pretends both couriers are equally variable and is over-confident. **Use Welch by default**: when the variances are equal it gives almost the same answer, and when they aren't it stays correct.

## Worked example 3: paired t

8 employees take a test before and after a training (scores):

| Employee | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Before | 62 | 70 | 55 | 68 | 74 | 59 | 66 | 71 |
| After | 66 | 73 | 58 | 70 | 79 | 61 | 71 | 74 |
| Difference | 4 | 3 | 3 | 2 | 5 | 2 | 5 | 3 |

- $H_0$: the training changes nothing, mean difference $\mu_d = 0$. $H_1$: $\mu_d \ne 0$.
- Differences: mean $\bar d$ = 3.375, $s_d$ = 1.19.
- Test statistic: $t = \dfrac{3.375}{1.19/\sqrt 8} = $ **8.04**, df = 7.
- p-value ≈ **0.00009**. 95% CI of the gain: **[2.4, 4.4] points**.
- Decision: reject $H_0$.
- Conclusion: "Every employee improved; the average gain is about 3.4 points."

**The same data with the wrong test:** treating "before" and "after" as two independent groups gives t = 1.00 and **p = 0.33**: "no effect". The scores differ a lot between people (55 to 74), and that noise hides a gain that is perfectly consistent within each person. The simulation shows this with the before-after correlation slider.

## Worked example 4: z-test for two proportions

The classic A/B conversion test: A converts 200 / 4,000 (5.0%), B 240 / 4,000 (6.0%).
- $H_0$: $p_A = p_B$. $H_1$: $p_A \ne p_B$.
- Pooled rate $\hat p$ = 440 / 8,000 = 0.055.

$$SE = \sqrt{0.055 \times 0.945 \times \left(\tfrac{1}{4000} + \tfrac{1}{4000}\right)} = 0.0051$$

- $z = 0.010 / 0.0051 = $ **1.96**, p ≈ **0.050**: right at the boundary.
- Conclusion: "B looks about 1 point better, but this data is borderline; the CI of the lift runs from about 0 to 2 points." (The Bayesian analysis of the same data is in the Bayesian inference topic.)

## Choosing the test

```mermaid
flowchart TD
    A{How many groups?} -- one, vs a fixed value --> O[One-sample t]
    A -- two --> B{Same units measured twice / matched?}
    B -- yes --> P[Paired t on the differences]
    B -- no --> W[Welch t]
    A -- three or more --> AN[ANOVA / Welch ANOVA]
    O & P & W --> C{Roughly normal, or n large enough?}
    C -- no, small n and skewed / outliers --> NP[Non-parametric test or bootstrap]
    D{Proportions?} -- yes --> Z[z-test for proportions / chi-square]
```

**One-sided or two-sided?** Two-sided by default. One-sided only when the opposite direction is truly irrelevant **and** you decided it before seeing the data. Switching to one-sided to "get significance" halves the p-value dishonestly.

## Where it shows up in ML

| Place | Test |
|---|---|
| Regression output: `t` and `P>\|t\|` per coefficient | One-sample t on each coefficient ($H_0$: β = 0) |
| Comparing two models with k-fold CV | Paired t on the fold scores (same folds for both); better: corrected resampled t-test or 5×2 cv, because folds overlap |
| A/B tests on revenue per user, time on site | Welch t (often with very skewed data, so check or bootstrap) |
| A/B tests on conversion | z-test for two proportions |
| Feature screening (`f_classif` for 2 classes) | Equivalent to a two-sample t on each feature |

## Problems and how to fix them

**1. Treating paired data as independent.**
- *Detect:* the same users, patients, stores or days appear in both groups.
- *Fix:* paired t on the differences (or a mixed model).
- *Example:* the training data above: p = 0.33 unpaired vs 0.00009 paired.

**2. Student's t with unequal variances.**
- *Detect:* SDs differ by more than about 2×, especially with unequal group sizes.
- *Fix:* Welch (`equal_var=False`), always.

**3. Small, skewed samples or outliers.**
- *Detect:* histogram / QQ-plot with a long tail; one point far away; n < 30.
- *Fix:* a log transform (if it makes sense), a non-parametric test (Mann-Whitney, Wilcoxon), or a bootstrap CI. Next two topics.

**4. Dependent observations.**
- *Detect:* many rows per user; measurements over time.
- *Fix:* aggregate per unit first (one number per user), or use cluster-robust / mixed models.

**5. Comparing CV scores of two models with a naive paired t.**
- *Detect:* 10-fold CV, t-test on the 10 differences, tiny p for a tiny gain.
- *Fix:* the folds share training data, so differences are correlated and the naive t is over-confident. Use the corrected resampled t-test (Nadeau–Bengio), 5×2 cv tests, or a held-out paired bootstrap.

## Python

```python
import numpy as np
from scipy import stats

# One-sample t
cups = np.array([243, 251, 247, 240, 249, 252, 244, 246, 250, 241, 248, 250.6])
print(stats.ttest_1samp(cups, 250))

# Welch (default choice) vs Student
A = np.array([32, 41, 29, 38, 45, 36, 40, 33, 52, 37])
B = np.array([28, 30, 27, 33, 29, 31, 26, 30, 32, 29, 28, 31])
w = stats.ttest_ind(A, B, equal_var=False)
print(w, w.confidence_interval())
print(stats.ttest_ind(A, B))                          # Student: pooled variance

# Paired
pre = np.array([62, 70, 55, 68, 74, 59, 66, 71])
post = np.array([66, 73, 58, 70, 79, 61, 71, 74])
print(stats.ttest_rel(post, pre))                     # p ~ 0.00009
print(stats.ttest_ind(post, pre))                     # wrong design: p ~ 0.33

# z-test for two proportions
from statsmodels.stats.proportion import proportions_ztest
print(proportions_ztest([240, 200], [4000, 4000]))
```

## Common mistakes

- **Using Student's t by habit** instead of Welch.
- **Analysing before/after data as two independent groups.**
- **Choosing one-sided after seeing the data.**
- **Running a t-test on 50,000 rows from 500 users** as if rows were independent.
- **Running many pairwise t-tests for 3+ groups** without correction (use ANOVA and post-hoc tests).

## Test yourself

<details><summary><b>1. You compare page load time for 30 days before and 30 days after a code change. Which test, and what's the catch?</b></summary>

The days are not paired (different days) and not fully independent (time series: weekdays, traffic trends). A Welch t on daily averages is a start, but trends or seasonality can fake or hide an effect. Better: compare the same weekdays, include a control (a region or service without the change), or use time-series methods (interrupted time series, difference-in-differences).
</details>

<details><summary><b>2. A one-sample t gives t = 2.1 with n = 6, and a colleague says "above 1.96, so significant". Right?</b></summary>

No. With n = 6 the reference is $t_5$, whose two-sided 5% critical value is 2.571. t = 2.1 gives p ≈ 0.09: not significant at 5%. The 1.96 rule is for the normal (large n).
</details>

<details><summary><b>3. Why does the paired test win so clearly in the training example, and when would it NOT help?</b></summary>

Pairing removes the between-person variation, which was large (scores 55 to 74) while the within-person gains were very consistent (2 to 5). It helps exactly when the before and after measurements are strongly correlated. If they were nearly uncorrelated (e.g. pairing random strangers), pairing wouldn't reduce noise and would only cost degrees of freedom.
</details>

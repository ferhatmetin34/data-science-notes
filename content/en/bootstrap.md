## Why this topic?

The formulas so far (SE = s/√n, t intervals, the proportion formula) work for a few friendly statistics. But real questions are often about the **median** delivery time, the **P95 latency**, a **ratio** of two means, a model's **AUC** or **F1**, the **difference in medians** between two groups. There is no simple formula for their standard errors.

The **bootstrap** is the universal answer: instead of deriving the sampling distribution with math, **simulate** it by resampling the data you already have. The **permutation test** is its sibling for hypothesis testing: simulate "no effect" by shuffling labels. Both need a computer and almost no assumptions.

> **In real life:** You want to know how much the average weight of apples in an orchard could vary, but you can only pick one basket of 50 apples. The bootstrap says: treat your basket as a mini-orchard. Pick 50 apples from **your basket**, with replacement (put each apple back after weighing it), compute the average, and repeat 10,000 times. How much those averages wobble is a good estimate of how much a real new basket's average would wobble.

## The idea in four steps

1. You have one sample of size n.
2. Draw a **bootstrap sample**: n values from it, **with replacement**. Some values appear twice or more, some not at all (on average about 63% of the original rows appear at least once).
3. Compute your statistic on it (mean, median, AUC, anything).
4. Repeat B times (1,000–10,000). The B values form the **bootstrap distribution**.

- Its standard deviation is the **bootstrap SE**.
- The 2.5th and 97.5th percentiles give a **95% percentile confidence interval**.

Why does this work? The best picture of the population we have is the sample itself. Resampling from the sample imitates sampling from the population. The bootstrap doesn't create new information; it reveals how much uncertainty the information you have contains.

<!-- sim:bootlab -->

**Worked example.** Support tickets on 10 days: 12, 15, 9, 22, 17, 14, 30, 11, 16, 13. Mean = 15.9.

**A few resamples by hand.** Let's draw 10 values from these 10, with replacement. In each draw some days come up twice and some not at all:

| Resample | The 10 values drawn (sorted) | Values never drawn | Mean | Median |
|---|---|---|---|---|
| 1 | 9, 11, 12, 13, 14, 16, 16, 22, 30, 30 | 15, 17 | 17.3 | 15 |
| 2 | 9, 11, 12, 13, 15, 15, 16, 16, 17, 17 | 14, 22, 30 | 14.1 | 15 |
| 3 | 9, 9, 11, 13, 14, 16, 17, 17, 22, 22 | 12, 15, 30 | 15.0 | 15 |
| 4 | 11, 11, 13, 13, 14, 14, 14, 16, 22, 30 | 9, 12, 15, 17 | 15.8 | 14 |
| 5 | 9, 12, 12, 15, 15, 16, 16, 17, 17, 30 | 11, 13, 14, 22 | 15.9 | 15.5 |

The five means move between 14.1 and 17.3, with a standard deviation of 1.19. This movement is a rough answer to "how much would the mean change if we had observed another 10 days?". The value that moves it most is 30: resample 1, where it comes up twice, has a mean of 17.3; resample 2, where it never comes up, has 14.1.

Five repeats are far too few. If we do the same 10,000 times and sort the 10,000 means, their standard deviation gives the **bootstrap SE** (≈ 1.83). The range between the 250th value (2.5%) and the 9,750th value (97.5%) of the sorted list is the **95% percentile interval**. The results are in the table below:

| Method | SE | 95% interval |
|---|---|---|
| Formula + t ($s/\sqrt{n}$, $t^{*}_9$ = 2.262) | 1.93 | [11.5, 20.3] |
| Bootstrap, percentile (10,000 resamples) | ≈ 1.83 | ≈ [12.8, 19.9] |
| Bootstrap for the **median** (14.5) | ≈ 1.66 | ≈ [12, 19] |

For the mean, both agree roughly (with n = 10 the bootstrap is a bit too narrow, a known weakness). For the median, only the bootstrap gives an answer at all.

> **In real life:** A platform team reports "P95 latency = 420 ms" from yesterday's 2,000 requests. Is today's 455 ms a regression? Bootstrapping yesterday's requests gives a 95% CI for the P95 of, say, [395, 450] ms. 455 is just outside: worth a look, but not yet a fire.

## Types of bootstrap intervals

| Interval | How | Notes |
|---|---|---|
| **Percentile** | 2.5th and 97.5th percentiles of the bootstrap values | Simple, the usual default |
| **Basic (reverse percentile)** | $2\hat\theta - q_{97.5}$, $2\hat\theta - q_{2.5}$ | Corrects some bias, can go outside sensible ranges |
| **Normal** | $\hat\theta \pm 1.96 \times SE_{boot}$ | Fine when the bootstrap distribution looks normal |
| **BCa** (bias-corrected and accelerated) | Adjusts the percentiles for bias and skew | Best general choice; `scipy.stats.bootstrap` uses it by default |

## Variants for real data

| Data | Bootstrap | Why |
|---|---|---|
| Independent rows | Ordinary (row) bootstrap | The basic version |
| Many rows per user / store / patient | **Cluster bootstrap**: resample whole clusters | Rows inside a cluster are correlated; resampling rows understates uncertainty |
| Time series | **Block bootstrap**: resample blocks of consecutive days | Keeps autocorrelation |
| A model's test-set metric | Resample test rows, recompute the metric (no retraining) | Uncertainty of the metric given this model |
| Two models on the same test set | Resample rows **once per round** and compute both metrics on the same resample (**paired**) | The paired difference is much more precise |
| Regression | Resample (x, y) pairs, or resample residuals | Pairs are more robust to heteroscedasticity |

## Permutation test: simulating "no effect"

<!-- fig:permtest -->

The bootstrap estimates uncertainty. The **permutation test** tests a hypothesis: if the treatment had no effect, the group labels are arbitrary, so shuffling them shouldn't matter.

**Worked example.** Time on the checkout page (seconds):
- Old design: 48, 52, 61, 45, 58, 66, 50, 55 (mean 54.38)
- New design: 41, 47, 39, 52, 44, 49, 38, 46 (mean 44.50)

- $H_0$: the design has no effect on time; the two groups come from the same distribution. In symbols: $F_{old} = F_{new}$.
- $H_1$: the design changes the time. $F_{old} \ne F_{new}$ (we look at the difference in means).
- Test statistic: $\bar x_{old} - \bar x_{new}$ = **9.875 seconds**.
- Under $H_0$, every way of splitting the 16 numbers into two groups of 8 is equally likely: $\binom{16}{8}$ = 12,870 splits. In only 88 of them is the difference at least as extreme (±9.875).
- p-value = 88 / 12,870 = **0.0068**. (A Welch/Student t-test gives 0.0058: similar, because these data are well-behaved.)
- Decision: 0.0068 < 0.05, reject $H_0$.
- Conclusion: "Users finish checkout about 10 seconds faster with the new design; a difference this big would almost never appear by chance if the design had no effect."

With larger groups you can't list every split, so you shuffle randomly 10,000 times instead: same idea, approximate p-value.

| | Bootstrap | Permutation test |
|---|---|---|
| Question | How uncertain is my estimate? | Could this difference be just chance? |
| Resampling | With replacement, within the sample | Without replacement, shuffling labels across groups |
| Output | SE, confidence interval | p-value |
| Simulates | Repeating the study | A world where $H_0$ is true |

## Where it shows up in ML

| Place | How |
|---|---|
| **Bagging and random forests** | Each tree is trained on a bootstrap sample ("bootstrap aggregating") |
| **Out-of-bag (OOB) error** | The ~37% of rows a tree didn't see act as its validation set |
| Confidence intervals for AUC, F1, precision@k | Bootstrap the test rows |
| Comparing two models | Paired bootstrap of the metric difference, or a permutation test on paired predictions |
| **Permutation feature importance** | Shuffle one feature's column and measure how much the score drops: same shuffling idea |
| A/B tests on revenue, medians, ratios | Bootstrap CIs where no formula exists |
| Uncertainty for any pipeline | "Bootstrap the whole thing": resample, refit, predict (expensive but honest) |

## Problems and how to fix them

**1. Very small samples.**
- *Detect:* n below about 15–20; a jagged bootstrap histogram with few distinct values.
- *Fix:* the bootstrap can't invent the tails it never saw. Use exact methods or t intervals when assumptions hold, BCa intervals, or collect more data. Report that the interval is approximate.
- *Example:* with the 10 ticket counts the percentile interval [12.8, 19.9] is narrower than the t interval [11.5, 20.3]; with n = 10 the t interval is more trustworthy.

**2. Extreme statistics (max, min, extreme percentiles).**
- *Detect:* the statistic depends on 1–2 observations (max, P99 with n = 200).
- *Fix:* the bootstrap fails for the max: a resample can never exceed the sample maximum. Use more data, a less extreme percentile, or extreme value theory.

**3. Dependent rows.**
- *Detect:* repeated users, sessions, stores; time series.
- *Fix:* cluster or block bootstrap. Expect wider intervals.

**4. Data leakage when bootstrapping a modeling pipeline.**
- *Detect:* preprocessing (scaling, feature selection, target encoding) was fit on the full data before resampling.
- *Fix:* put the whole pipeline inside the bootstrap loop (refit everything on each resample).

**5. Too few resamples.**
- *Detect:* the interval changes noticeably when you rerun with another seed.
- *Fix:* B = 1,000 is fine for an SE; use 10,000+ for 95% intervals and small p-values.

**6. Permutation test when the null is not "exchangeable".**
- *Detect:* groups have very different spreads, or the data is paired/clustered, but labels are shuffled freely.
- *Fix:* for paired data, flip signs within pairs instead of shuffling; shuffle within strata/clusters; remember the test checks "same distribution", not only "same mean".

## Python

```python
import numpy as np
from scipy import stats

x = np.array([12, 15, 9, 22, 17, 14, 30, 11, 16, 13])

# By hand: percentile bootstrap for the median
rng = np.random.default_rng(42)
boot = np.median(rng.choice(x, size=(10_000, len(x)), replace=True), axis=1)
print(boot.std(ddof=1), np.percentile(boot, [2.5, 97.5]))

# scipy: BCa interval by default
res = stats.bootstrap((x,), np.median, n_resamples=10_000, random_state=0)
print(res.confidence_interval, res.standard_error)

# Permutation test for a difference in means
old = np.array([48, 52, 61, 45, 58, 66, 50, 55])
new = np.array([41, 47, 39, 52, 44, 49, 38, 46])
diff = lambda a, b, axis: np.mean(a, axis=axis) - np.mean(b, axis=axis)
pt = stats.permutation_test((old, new), diff, n_resamples=np.inf,   # np.inf -> exact, all splits
                            alternative="two-sided")
print(pt.statistic, pt.pvalue)                                       # 9.875, ~0.0068

# Paired bootstrap: is model B's AUC really higher than A's on the same test set?
from sklearn.metrics import roc_auc_score
def paired_auc_diff(y, pa, pb, B=2000, seed=0):
    r = np.random.default_rng(seed); n = len(y); d = []
    for _ in range(B):
        i = r.integers(0, n, n)
        if y[i].min() == y[i].max():
            continue                      # a resample with one class has no AUC
        d.append(roc_auc_score(y[i], pb[i]) - roc_auc_score(y[i], pa[i]))
    return np.percentile(d, [2.5, 97.5])
```

## Common mistakes

- **Thinking the bootstrap creates information.** It only shows the uncertainty already in your sample.
- **Resampling rows when the unit is a user, store or day.**
- **Forgetting "with replacement"** (without replacement you'd just get the same sample shuffled).
- **Bootstrapping the maximum or a P99 from a small sample.**
- **Fitting preprocessing outside the bootstrap loop.**
- **Comparing two models with separate bootstrap intervals** instead of a paired bootstrap of the difference.

## Test yourself

<details><summary><b>1. Why must a bootstrap sample be drawn with replacement and have the same size n as the original?</b></summary>

Without replacement, an n-sized draw from n values is just the original sample reordered: every statistic would be identical and there'd be no variation to measure. With replacement, each resample is a slightly different "possible sample", like a new draw from the population. Same size n because the SE depends on n: a smaller resample would overstate the uncertainty, a larger one would understate it.
</details>

<details><summary><b>2. A random forest uses 500 trees. About what share of rows is "out of bag" for each tree, and what is that good for?</b></summary>

The probability a given row is never picked in n draws with replacement is $(1 - 1/n)^n \approx e^{-1} \approx 0.37$. So each tree doesn't see about **37%** of the rows. Predicting each row only with the trees that didn't see it gives the OOB error: a nearly free validation estimate without a separate hold-out set.
</details>

<details><summary><b>3. Ten users tried both the old and the new app version (paired data). Why shouldn't you shuffle all 20 times freely between groups in a permutation test, and what do you do instead?</b></summary>

Under $H_0$ the version labels are exchangeable **within each user**, not across users: user 3's two times belong together. Shuffling across users destroys the pairing and adds user-to-user variation to the noise, which makes the test much weaker. Instead compute each user's difference (new − old) and, under $H_0$, flip the sign of each difference at random ($2^{10}$ = 1,024 possibilities); compare the observed mean difference with that distribution.
</details>

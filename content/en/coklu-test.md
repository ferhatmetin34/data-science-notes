## Why this topic exists

In a single hypothesis test, $\alpha = 0.05$ means: when there is no effect, your chance of calling it "significant" is 5% ([The logic of hypothesis testing](#hipotez-mantigi)). But we rarely run just one test. In an A/B test we look at 20 metrics, in a survey analysis at 15 subgroups, in a genetics study at 20,000 genes. Each test has its own 5% chance, and those chances **add up**.

With no real effect anywhere, the probability that **at least one** of $m$ independent tests comes out significant by chance is:

$$P(\text{at least one false finding}) = 1 - 0.95^m$$

| Number of tests $m$ | 1 | 5 | 10 | 20 | 100 |
|---|---|---|---|---|---|
| At least one false finding | 5% | 22.6% | 40.1% | **64.2%** | 99.4% |
| Expected number of false findings ($m \cdot 0.05$) | 0.05 | 0.25 | 0.5 | 1 | 5 |

A team looking at 20 metrics "finds something" two times out of three even when nothing changed. This page covers the two ways to control this build-up (FWER and FDR) and the habits that quietly break the control (**p-hacking**). We touched on these methods on the [ANOVA](#anova) page; here we go deeper.

> **In real life:** in 2009 a research team put a dead salmon in an MRI scanner, showed it photos of people and looked for "activity" at thousands of points in its brain. Without a multiple testing correction, they found regions in the dead fish's brain with a significant "response". The study was done to show how uncorrected analyses can produce absurd results, and it helped make correction standard in brain imaging.

## Two different goals: FWER and FDR

We ran $m$ tests and rejected $H_0$ in $R$ of them ("discoveries"). $V$ of these are false (there is really no effect) and $S$ are real.

| | $H_0$ not rejected | $H_0$ rejected (discovery) |
|---|---|---|
| **$H_0$ true (no effect)** | correct | $V$: false discovery (Type I) |
| **$H_0$ false (effect exists)** | missed (Type II) | $S$: true discovery |

- **FWER (family-wise error rate):** $P(V \ge 1)$, the probability of making **at least one** false discovery. "Make no errors." For situations where a single wrong claim is expensive: approving a drug, a few primary metrics that decide a launch.
- **FDR (false discovery rate):** $E[V / R]$, the **average false share** of discoveries. "At most 5% of what I find should be false." For exploratory studies that screen many tests and can accept a few wrong leads: thousands of genes, hundreds of features, dozens of metrics on a dashboard.

FWER control is stricter, so it finds less. FDR control allows some errors and catches far more real effects.

## Worked example: 10 tests, three methods

An e-commerce site tested 10 different page changes at once. The p-values, sorted from smallest to largest:

| Rank $k$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| $p_{(k)}$ | 0.002 | 0.004 | 0.006 | 0.021 | 0.024 | 0.041 | 0.09 | 0.20 | 0.45 | 0.80 |

**No correction:** **6** tests with $p < 0.05$ are "significant". But the expected number of false ones (if all were empty) is 0.5.

**Bonferroni:** compare each p with $\alpha / m = 0.05 / 10 = 0.005$. Only 0.002 and 0.004 pass: **2** discoveries. FWER ≤ 5% is guaranteed; the logic is simple: if each of $m$ tests has an error chance of $\alpha/m$, their total is at most $\alpha$.

**Holm** (step-down Bonferroni): compare the sorted p-values with $\alpha/m$, $\alpha/(m-1)$, $\alpha/(m-2)$, ... and stop at the first failure.

| $k$ | $p_{(k)}$ | Threshold $0.05/(m - k + 1)$ | Result |
|---|---|---|---|
| 1 | 0.002 | 0.05/10 = 0.0050 | ✓ |
| 2 | 0.004 | 0.05/9 = 0.0056 | ✓ |
| 3 | 0.006 | 0.05/8 = 0.0063 | ✓ |
| 4 | 0.021 | 0.05/7 = 0.0071 | ✗ stop |

**3** discoveries. The same FWER guarantee, one more discovery than Bonferroni. Holm always makes at least as many discoveries as Bonferroni; there is no reason to use Bonferroni instead.

**Benjamini-Hochberg (BH):** compare the p-value at rank $k$ with $\frac{k}{m}\alpha$. Find the **largest** $k$ below its threshold; reject that one and every smaller p-value.

| $k$ | $p_{(k)}$ | Threshold $\frac{k}{10} \cdot 0.05$ | $p \le$ threshold? |
|---|---|---|---|
| 1 | 0.002 | 0.005 | ✓ |
| 2 | 0.004 | 0.010 | ✓ |
| 3 | 0.006 | 0.015 | ✓ |
| 4 | 0.021 | 0.020 | ✗ |
| 5 | 0.024 | 0.025 | ✓ ← largest $k$ |
| 6 | 0.041 | 0.030 | ✗ |
| 7-10 | 0.09+ | 0.035-0.05 | ✗ |

The largest passing rank is $k = 5$ → the first **5** tests are rejected, even though 0.021 at rank 4 fails its own threshold. BH is a "step-up" method: it looks from the end backwards and accepts everything from the first rank that passes. Interpretation: on average at most 5% of these 5 discoveries, i.e. 0.25 of them, are false.

**Adjusted p-values:** each method can adjust the p-values so they can be compared directly with 0.05. Bonferroni: $p \cdot m$ (capped at 1). BH: $p_{(k)} \cdot m / k$, then a cumulative minimum from the end backwards. In this example the BH-adjusted p-values are 0.020, 0.020, 0.020, 0.048, 0.048, 0.068, ... A BH-adjusted p-value is also called a **q-value**.

| Method | Discoveries | Controls |
|---|---|---|
| No correction | 6 | Nothing (5% per test) |
| Bonferroni | 2 | FWER |
| Holm | 3 | FWER |
| Benjamini-Hochberg | 5 | FDR |
| Benjamini-Yekutieli | 0 | FDR, under any dependence |

**Dependence:** if the tests aren't independent (different metrics of the same users, say), Bonferroni and Holm remain valid. BH is also valid when tests are positively correlated, which covers most practical cases. For a guarantee under any kind of dependence, **Benjamini-Yekutieli** divides the BH thresholds by $\sum_{i=1}^m 1/i$ (2.93 for $m = 10$): much more conservative; in this example it finds nothing.

<!-- sim -->

## p-hacking: quietly breaking the correction

Multiple testing corrections assume you know **how many tests you ran**. p-hacking is inflating that number without anyone noticing. Common forms, each step looking innocent:

- **Looking at many metrics and reporting only the significant one:** 20 metrics, a 64% chance.
- **Subgroup fishing:** "No effect overall, but there is one for 25-34-year-old mobile users in Istanbul!" Look at 20 subgroups and on average 1 comes out significant by chance.
- **Optional stopping (peeking):** checking p every day and stopping the first day it dips below 0.05. With no effect at all, someone who checks every day for 20 days stops with a "significant" result **about 24%** of the time (by simulation: 100 new users per group per day). See [A/B testing](#ab-testi), peeking.
- **The garden of forking paths:** dropping or keeping outliers, taking logs or not, adding a control variable or not, two different date ranges. 4 yes/no decisions = 16 different analyses; if independent, $1 - 0.95^{16} = $ 56%. Even without deliberate cheating, picking the path that looks "most reasonable" after seeing the result has the same effect.
- **HARKing** (Hypothesizing After the Results are Known): presenting a pattern found in the data as if it were the hypothesis tested from the start.

**The winner's curse:** in a low-powered study, estimates that come out "significant" are systematically **exaggerated**. Let the true effect be 1 standard error in size: estimates follow $N(1, 1)$ and only those above 1.96 count as significant (about 17% power). The significant ones average about **2.5**: 2.5 times the true effect. That is why "significant but not replicated" findings usually come back smaller.

## What to do in practice

1. **Write it down first (pre-registration):** write the main hypothesis, the primary metric, the sample size and the analysis plan before seeing the data. Everything else is labeled "exploratory".
2. **Separate primary and secondary metrics:** the decision rests on one (or a few) primary metrics; the rest are reported with a correction, as leads.
3. **Choose the right correction:** a few main decisions → Holm. Many exploratory tests → Benjamini-Hochberg.
4. **Report all tests:** not only the significant ones, but how many were run.
5. **Confirm discoveries:** try an effect found in exploratory analysis again on new data (a holdout, a new test) ([Cross-validation](#capraz-dogrulama)).
6. **Effect size before p:** a p-value of 0.001 may be meaningless for a 0.1-point lift; report the confidence interval ([Confidence intervals](#guven-araligi)).
7. **If you need to peek, use a sequential test:** stricter thresholds for interim looks, fixed in advance.

## Python

```python
import numpy as np
from statsmodels.stats.multitest import multipletests

p = np.array([0.002, 0.004, 0.006, 0.021, 0.024, 0.041, 0.09, 0.20, 0.45, 0.80])
for method in ['bonferroni', 'holm', 'fdr_bh', 'fdr_by']:
    reject, p_adj, _, _ = multipletests(p, alpha=0.05, method=method)
    print(method, reject.sum(), p_adj.round(3))
# bonferroni 2, holm 3, fdr_bh 5, fdr_by 0

# Peeking simulation: no effect, look every day for 20 days
from scipy import stats
rng = np.random.default_rng(0); hits = 0
for _ in range(4000):
    a, b = rng.standard_normal(2000), rng.standard_normal(2000)
    if any(stats.ttest_ind(a[:100 * d], b[:100 * d]).pvalue < 0.05 for d in range(1, 21)):
        hits += 1
hits / 4000      # ≈ 0.24, not 5%
```

## Common mistakes

- **Applying the correction only to the tests that came out "significant":** $m$ is the number of **all** tests looked at.
- **Bonferroni on dozens of exploratory metrics:** you'll find almost nothing; FDR fits better.
- **FDR on the main decision metric:** if a single wrong "winner" call is expensive, use FWER.
- **Bonferroni instead of Holm:** the same guarantee, fewer discoveries.
- **Searching subgroups to "rescue" a test:** report it as exploratory and confirm it on new data.
- **Correcting once and then adding new tests:** with new tests, $m$ changes.

## Test yourself

<details><summary><b>1. A team looks at 30 metrics for a change that has no effect. What is the chance that at least one metric comes out significant by chance, and the expected number of false findings?</b></summary>

$1 - 0.95^{30} = $ **78.5%**. Expected false findings $30 \times 0.05 = $ **1.5**.
</details>

<details><summary><b>2. 5 tests with p-values 0.008, 0.011, 0.03, 0.04, 0.2. How many discoveries do Bonferroni and Holm make?</b></summary>

Bonferroni's threshold is $0.05/5 = 0.01$: only 0.008 → **1**. Holm: 0.008 ≤ 0.01 ✓; 0.011 ≤ 0.05/4 = 0.0125 ✓; 0.03 ≤ 0.05/3 = 0.0167 ✗ → **2**.
</details>

<details><summary><b>3. How many discoveries does Benjamini-Hochberg make for the same 5 p-values?</b></summary>

Thresholds $\frac{k}{5} \cdot 0.05$: 0.01, 0.02, 0.03, 0.04, 0.05. Comparing: 0.008 ✓; 0.011 ✓; 0.03 ✓; 0.04 ✓; 0.2 ✗. The largest $k = 4$ → **4** discoveries.
</details>

<details><summary><b>4. You want to find genes linked to a disease among 20,000; the candidates will be confirmed one by one in the lab. FWER or FDR?</b></summary>

**FDR (Benjamini-Hochberg).** This is an exploratory study; a few wrong candidates are weeded out in the lab, but missing real genes is costly. The Bonferroni threshold would be $0.05 / 20{,}000 = 0.0000025$ and would miss most real effects.
</details>

<details><summary><b>5. An A/B test was planned for 14 days. On day 3 the p-value is 0.03, and the team wants to stop and declare a winner. What do you say?</b></summary>

That is **optional stopping**: checking every day and stopping at the first p < 0.05 pushes the real false positive rate far above 5% (about 24% with 20 looks). The first days are also dominated by novelty effects and day-of-week effects. Finish the planned 14 days; if you need to stop early, use a sequential design in future tests.
</details>

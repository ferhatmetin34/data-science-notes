## Why this topic?

The t-test and ANOVA work with **values**: means and standard deviations. That makes them powerful, but also fragile: one absurd value, a very skewed shape or a tiny sample can break them. **Non-parametric tests** work with **ranks**: they only ask "who is bigger than whom?". A value of 48 and a value of 4,800 both simply become "the largest". This makes them robust, and they work for data that only has an order (ratings like "bad, ok, good").

This page covers the whole family, each with a worked example: **Mann-Whitney U**, **Wilcoxon signed-rank**, the **sign test**, **Kruskal-Wallis** with **Dunn**'s post-hoc, **Friedman** (with the ML classic: comparing models over several datasets), the two-sample **Kolmogorov-Smirnov** test, **Spearman** and **Kendall** correlation, and how much power you lose (or gain) compared with the parametric tests.

> **In real life:** Ten employees earn between 3,000 and 5,000 a month, and the CEO earns 400,000. The **mean** salary of this group of 11 is about 40,000: it describes nobody. The **median** and the ranks don't care how rich the CEO is. They only see that the CEO is the top-ranked person. Non-parametric tests think the same way.

## The big idea: ranks instead of values

1. Put all observations together and sort them.
2. Replace each value by its **rank** (1 = smallest). **Ties** get the average of their ranks: two values sharing places 4 and 5 both get 4.5.
3. Do the test on the ranks.

What you **gain**: robustness to outliers and skew, no normality assumption, valid for ordinal data, and the result doesn't change under any monotone transform (log, square root). What you **lose**: a little power when the data really is normal, and the answer is about "which tends to be larger", not about the difference in means.

> **In real life:** A marathon's results list gives each runner's place. Knowing the places alone, you can already tell whether club A's runners tend to finish ahead of club B's, without knowing a single finishing time. That's what a rank test does.

## What exactly do they test?

A common myth is "Mann-Whitney compares medians". Strictly, it tests whether one group tends to produce **larger values** than the other:

- $H_0$: $P(X > Y) = P(Y > X)$. A random value from group A is equally likely to be above or below a random value from group B.
- $H_1$: one group tends to be larger.

It becomes a test of medians **only if** the two distributions have the same shape and differ only by a shift. If the shapes differ (one group much more spread out), Mann-Whitney can be significant even with equal medians, or not significant with different ones. Report what it really measures: the **probability of superiority** $P(X > Y)$, or the **rank-biserial correlation**.

## The map: which test for which situation

Each row with an example where you'd use it:

| Situation | Parametric test | Non-parametric test | Example |
|---|---|---|---|
| Two independent groups | Welch t-test | **Mann-Whitney U** (also called Wilcoxon rank-sum) | Response times of two support teams, with a few extreme tickets |
| Two paired measurements | Paired t-test | **Wilcoxon signed-rank**; **sign test** if only the direction is reliable | App time of the same users before and after a feature |
| 3+ independent groups | One-way ANOVA | **Kruskal-Wallis**, then **Dunn**'s test | 1-to-5 satisfaction ratings in three stores |
| 3+ repeated measurements | Repeated-measures ANOVA | **Friedman**, then **Nemenyi** | Accuracy of 3 models on the same 6 datasets |
| Do two distributions differ at all (shape, spread, centre)? | none | **Two-sample Kolmogorov-Smirnov** | Delivery times in two cities with the same median but different reliability |
| Relationship between two variables | Pearson correlation | **Spearman** ρ, **Kendall** τ | Game level vs XP needed (monotone, but not a straight line) |
| Any statistic, any design | none | **Permutation test**, **bootstrap** | Difference in 90th-percentile latency |

<!-- sim:ranklab -->

## Worked example 1: Mann-Whitney U (two support teams)

Hours to first response for 7 tickets each:

- Team A: 2.1, 3.5, 1.8, 4.0, 2.6, 3.1, **48** (one ticket was forgotten over a weekend).
- Team B: 4.2, 5.1, 3.9, 6.3, 4.8, 5.5, 7.0.

Means: A 9.3 h, B 5.3 h. Medians: A 3.1 h, B 5.1 h. Welch's t-test says p = **0.55**, because the outlier pulls A's mean up and inflates its SD.

- $H_0$: response times of the two teams come from the same distribution ($P(A > B) = 0.5$). $H_1$: one team tends to be slower.
- **Ranks** (all 14 together): A gets 2, 5, 1, 7, 3, 4, **14**, so $R_A$ = 36. B gets 8, 10, 6, 12, 9, 11, 13, so $R_B$ = 69. Note that 48 hours is simply rank 14. It would be the same at 4,800 hours.
- **Test statistic:** $U_A = R_A - \dfrac{n_A(n_A+1)}{2} = 36 - 28 = $ **8**. ($U_B$ = 69 − 28 = 41, and $U_A + U_B = n_A n_B$ = 49.) $U_A$ counts how many (A, B) pairs have A larger: only 8 out of 49.
- **p-value:** exact two-sided p = **0.038**.
- **Decision:** reject $H_0$ at 5%.
- **Conclusion:** "Team B tends to be slower. In 41 of 49 possible pairs (84%) the B ticket took longer (probability of superiority 0.84). The mean comparison missed this because of one forgotten ticket, which should be investigated separately."

> **In real life:** Waiting times, prices, incomes, the number of items in a basket, and session lengths all have long tails and occasional absurd values. For a quick, robust "is B larger than A?", Mann-Whitney is a better default than the t-test.

## Worked example 2: Wilcoxon signed-rank (paired)

8 users' daily app time (minutes) before and after a new feature:

| User | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Before | 31 | 25 | 40 | 22 | 35 | 28 | 30 | 26 |
| After | 36 | 27 | 45 | 21 | 41 | 30 | 38 | 29 |
| Difference | +5 | +2 | +5 | −1 | +6 | +2 | +8 | +3 |
| Rank of \|difference\| | 5.5 | 2.5 | 5.5 | 1 | 7 | 2.5 | 8 | 4 |

- $H_0$: the differences are symmetric around 0 (the feature has no effect). $H_1$: they are not centred at 0.
- **Ranks:** rank the **absolute** differences (ties averaged), then give each rank the sign of its difference.
- **Test statistic:** $W^+$ = sum of positive ranks = **35**, $W^-$ = sum of negative ranks = **1**. Under $H_0$ they would be about equal (36 / 2 = 18 each). The test uses the smaller one, W = 1.
- **p-value:** exact p = **0.016** (only 4 of the 2⁸ = 256 equally likely sign patterns are this extreme).
- **Decision:** reject $H_0$.
- **Conclusion:** "App time went up for 7 of 8 users. The only decrease was the smallest change of all (−1 min). The typical gain is about 4 minutes (median difference 4)."

<!-- fig:signrank -->

> **In real life:** Before/after designs (the same patients, stores, machines or users measured twice) are everywhere. With small n and a possible extreme change, Wilcoxon signed-rank is the safe version of the paired t-test.

## Worked example 3: the sign test (only the direction counts)

Same data, but now we only trust the **direction** of each change, not its size. For example, the "after" measurement used a different logging method.

- $H_0$: an increase and a decrease are equally likely, $P(+) = 0.5$. $H_1$: $P(+) \ne 0.5$.
- **Test statistic:** the number of increases: **7** out of 8.
- **p-value:** binomial, $2 \times P(K \ge 7 \mid n = 8, p = 0.5) = 2 \times 9/256 = $ **0.070**.
- **Decision:** not rejected at 5%.
- **Conclusion:** "7 of 8 users went up, which is suggestive, but with only directions and n = 8 we can't be sure."

Compare the p-values for the same 8 users: paired t 0.007, Wilcoxon 0.016, sign test 0.070. Each step throws away information (first the exact values, then the sizes), and you pay for it in power. Use the sign test when direction really is all you have.

> **In real life:** A taste test where each person just says "new recipe better" or "worse"; or 12 doctors each saying whether a patient improved. You don't have sizes, only directions: that's a sign test.

## Worked example 4: Kruskal-Wallis and Dunn's test (3+ groups)

Customer satisfaction on a 1 to 5 scale (ordinal: the gap from 2 to 3 isn't necessarily the same as from 4 to 5), 7 customers per store:

- Store 1: 4, 5, 4, 3, 5, 4, 5
- Store 2: 3, 2, 3, 4, 2, 3, 3
- Store 3: 4, 3, 5, 4, 4, 3, 4

- $H_0$: satisfaction has the same distribution in all three stores. $H_1$: at least one store tends to score higher or lower.
- **Ranks:** rank all 21 scores together (many ties, so lots of averaged ranks). Mean rank per store: **15.0**, **5.8** and **12.2**. If $H_0$ were true, each would be about (21 + 1) / 2 = 11.
- **Test statistic:** $H = \dfrac{12}{N(N+1)} \sum_g n_g \bar R_g^2 - 3(N+1)$, corrected for ties: $H$ = **9.00**, compared with a chi-square with df = 3 − 1 = 2.
- **p-value:** **0.011**. **Decision:** reject $H_0$.
- **But which stores differ?** Kruskal-Wallis, like ANOVA, only says "something differs". **Dunn's test** compares the mean ranks pair by pair, with a correction for multiple comparisons (Bonferroni here, × 3):

| Pair | z | p (raw) | p (Bonferroni) | Conclusion |
|---|---|---|---|---|
| Store 1 vs 2 | 2.93 | 0.003 | **0.010** | Different |
| Store 1 vs 3 | 0.88 | 0.38 | 1.00 | No evidence |
| Store 2 vs 3 | −2.04 | 0.041 | 0.12 | Not after correction |

- **Conclusion:** "Store 2 has clearly lower satisfaction than store 1. Store 3 sits in between, and we can't separate it from either with this data."

> **In real life:** Likert scales (strongly disagree … strongly agree), star ratings, pain scores and grades (A to F) are ordinal. Comparing their **means** with ANOVA treats the gaps as equal. Kruskal-Wallis only uses the order.

## Worked example 5: Friedman and Nemenyi (comparing ML models across datasets)

This is the standard way to compare several ML models over several datasets. Accuracy of 3 models on the same 6 datasets:

| Dataset | Model A | Model B | Model C | Ranks (1 = best) A / B / C |
|---|---|---|---|---|
| 1 | 0.81 | 0.84 | 0.83 | 3 / 1 / 2 |
| 2 | 0.72 | 0.75 | 0.71 | 2 / 1 / 3 |
| 3 | 0.90 | 0.93 | 0.91 | 3 / 1 / 2 |
| 4 | 0.66 | 0.70 | 0.69 | 3 / 1 / 2 |
| 5 | 0.78 | 0.80 | 0.79 | 3 / 1 / 2 |
| 6 | 0.85 | 0.86 | 0.88 | 3 / 2 / 1 |

Why not compare the average accuracies with ANOVA? The datasets differ wildly in difficulty (0.66 vs 0.93), and the same datasets are used for every model (a "repeated measures" design). Friedman ranks the models **within each dataset**, so dataset difficulty cancels out.

- $H_0$: all models perform equally (their mean ranks are equal). $H_1$: at least one model's mean rank differs.
- **Mean ranks:** A **2.83**, B **1.17**, C **2.00**.
- **Test statistic:** $\chi^2_F = \dfrac{12N}{k(k+1)}\sum_j \bar R_j^2 - 3N(k+1) = 6 \times 13.39 - 72 = $ **8.33**, with df = k − 1 = 2 (N = 6 datasets, k = 3 models).
- **p-value:** **0.016**. **Decision:** reject $H_0$.
- **Post-hoc (Nemenyi):** two models differ if their mean ranks differ by more than the **critical difference** $CD = q_\alpha \sqrt{k(k+1)/(6N)} = 2.343 \times \sqrt{12/36} = $ **1.35**.
  - B vs A: 1.67 > 1.35, different.
  - B vs C and C vs A: 0.83 each, not separable.
- **Conclusion:** "Model B is the best on 5 of 6 datasets and significantly better than A. We can't claim B beats C with only 6 datasets." The usual picture for this is a **critical difference diagram**.

> **In real life:** Benchmark tables in ML papers ("our method vs 5 baselines on 12 datasets") should be analysed exactly this way. Averaging accuracies across datasets lets one easy dataset dominate, and running a t-test per pair inflates false positives.

## Worked example 6: two-sample Kolmogorov-Smirnov

Delivery times in two cities, 50 deliveries each. City A: mean 29.7 min, SD 3.1. City B: mean 29.7 min, SD 10.1. The medians are 29.6 and 29.4.

- $H_0$: both cities' delivery times come from the same distribution (any shape). $H_1$: the distributions differ somewhere (centre, spread or shape).
- **Test statistic:** $D = \max_x |F_A(x) - F_B(x)|$, the largest vertical gap between the two **ECDFs** (empirical CDFs). Here $D$ = **0.32**: by minute 23, the share of deliveries already done is 32 percentage points higher in city B than in city A.
- **p-value:** **0.012**. Mann-Whitney gives 0.71 and Welch's t 0.97: both only look at the centre.
- **Decision:** reject $H_0$.
- **Conclusion:** "Same typical time, very different reliability: in city B many deliveries are much faster and many much slower."

<!-- fig:ks2 -->

> **In real life:** KS is a workhorse in ML monitoring: comparing a feature's distribution in training data with its distribution in production (**data drift**). With huge n it flags tiny drifts, so look at D (the effect size) and not only at p.

## Worked example 7: Spearman and Kendall correlation

In a game, the XP needed for each level doubles: level 1 needs 2 XP, level 2 needs 4, …, level 10 needs 1,024.

- **Pearson** r = **0.80**: it measures how close the points are to a **straight line**, and an exponential curve isn't one.
- **Spearman** ρ = **1.00**: it is Pearson computed on the **ranks**, so it measures **monotonicity** ("does y always go up when x goes up?"). Here it always does.
- **Kendall** τ = **1.00**: among all pairs of levels, the share that are in the same order on both variables, minus the share in the opposite order. Every pair agrees.

Hypothesis test for Spearman: $H_0$: $\rho_s = 0$ (no monotone relationship). $H_1$: $\rho_s \ne 0$. With n = 10 and ρ = 1, p is essentially 0. Reject: XP rises with level.

| Coefficient | Measures | Robust to outliers | Example of when to pick it |
|---|---|---|---|
| Pearson r | Linear relationship | No | Height vs weight |
| Spearman ρ | Monotone relationship | Yes | Income vs house size (rises, but flattens) |
| Kendall τ | Share of agreeing pairs | Yes, and better behaved with small n and many ties | Two judges' rankings of 8 wines |

> **In real life:** In recommendation and search, Kendall τ and Spearman ρ compare two **rankings**: "does the new model order these products like users actually prefer them?" (See also the ranking metrics topic.)

## Permutation tests and the bootstrap

Rank tests are actually special permutation tests: under $H_0$ the group labels are exchangeable, so you can shuffle them. A **permutation test** does this directly with any statistic (difference in means, medians, the 90th percentile, a model's AUC):

1. Compute the statistic on the real data.
2. Shuffle the labels thousands of times and recompute it each time.
3. p = the share of shuffles at least as extreme as the real value.

Example: the old vs new checkout page in the bootstrap topic, where 2,000 shuffles gave the p-value directly. The **bootstrap** answers a different question: how uncertain is my estimate, i.e. a CI rather than a p-value. Both need **no distribution assumption**, but both still need **independent** observations (or a design-aware shuffle, like shuffling within pairs).

> **In real life:** "Is the new model's AUC really better than the old one's on the same test set?" A paired permutation test (randomly swap the two models' predictions for each test row) answers this without any formula for the AUC's standard error.

## Power: how much do you lose?

The **asymptotic relative efficiency** (ARE) compares how many observations two tests need for the same power:

| True shape of the data | Mann-Whitney vs t-test (ARE) | Meaning |
|---|---|---|
| Normal | **0.955** | Mann-Whitney needs about 5% more data. A small price. |
| Uniform | 1.0 | Equal |
| Logistic (slightly heavy tails) | 1.10 | Mann-Whitney is better |
| Double exponential (Laplace) | 1.5 | Mann-Whitney needs 1/3 less data |
| Heavy tails / outliers (t3, contamination) | Much larger than 1 | The t-test can lose most of its power |
| Any shape | **never below 0.864** | Mann-Whitney is never much worse |

So the old advice "non-parametric tests are weaker" is mostly wrong: they're at most a little weaker and often much stronger. The exception is the **sign test** (ARE 0.64 vs the t-test under normality), because it throws away the sizes. Try it in the lab above: run "Repeat 1000 times" with each shape.

## Where it shows up in ML

| Place | Test | Why |
|---|---|---|
| Comparing models over many datasets | Friedman + Nemenyi, Wilcoxon signed-rank for two models | Dataset difficulty differs; scores aren't normal |
| Comparing two models on one dataset | Wilcoxon or paired permutation test on per-example losses; **McNemar** for two classifiers' errors | Per-example errors are paired and very non-normal |
| Data drift monitoring | Two-sample KS (also PSI, see the monitoring topic) | Detects any change in a feature's distribution |
| Feature selection / screening | Spearman correlation, Mann-Whitney / Kruskal-Wallis between feature and target | Robust to skew and outliers; catches monotone non-linear links |
| AUC | **AUC = U / (n₁n₂)** | The ROC AUC **is** the Mann-Whitney statistic: P(score of a random positive > score of a random negative) |
| Ranking / recommendation evaluation | Kendall τ, Spearman ρ | Compare a predicted ordering with the true one |

> **In real life:** The ROC AUC you see in every classification report is Mann-Whitney's U in disguise. AUC = 0.84 means: pick a random positive and a random negative, and the model scores the positive higher 84% of the time.

## Problems and how to fix them

**1. Reporting "the medians differ" from Mann-Whitney when the shapes differ.**
- *Detect:* the two groups have clearly different spreads or skews (look at boxplots or ECDFs).
- *Fix:* report the probability of superiority or the rank-biserial r. If you really care about medians, use a bootstrap CI for the **difference in medians**, or quantile regression.
- *Example:* the KS cities: equal medians, but very different spreads.

**2. Using Mann-Whitney on paired data.**
- *Detect:* the same units appear in both groups.
- *Fix:* Wilcoxon signed-rank (or the sign test).
- *Example:* the 8 app users: an unpaired Mann-Whitney ignores the pairing and loses most of the power.

**3. Many pairwise Mann-Whitney tests instead of Kruskal-Wallis + Dunn.**
- *Detect:* with 5 groups, someone runs 10 separate tests and reports any p < 0.05.
- *Fix:* Kruskal-Wallis first, then Dunn with a correction (Bonferroni, Holm, or FDR).
- *Example:* with 10 independent tests at 5%, the chance of at least one false positive is 1 − 0.95¹⁰ ≈ 40%.

**4. Ignoring ties.**
- *Detect:* ordinal scales or rounded data (many equal values).
- *Fix:* use average ranks and the tie-corrected statistic (scipy does both by default). With very many ties, consider an ordinal model (ordinal logistic regression).

**5. Believing "non-parametric" means "no assumptions".**
- *Detect:* repeated measurements from the same user in an "independent" test; time series.
- *Fix:* independence is still required. Aggregate per unit, or permute within blocks (pairs, users, days).

**6. Using a KS test with huge n as a drift alarm.**
- *Detect:* every feature "drifts" with p < 0.001 every day.
- *Fix:* alert on the effect size (D, PSI) with a threshold chosen in advance, not on p.

## Python

```python
import numpy as np
from scipy import stats

# Mann-Whitney U (two independent groups)
A = [2.1, 3.5, 1.8, 4.0, 2.6, 3.1, 48]
B = [4.2, 5.1, 3.9, 6.3, 4.8, 5.5, 7.0]
res = stats.mannwhitneyu(A, B, alternative='two-sided')   # U = 8, p = 0.038 (exact)
print(res, 'P(B > A) =', 1 - res.statistic / (len(A) * len(B)))

# Wilcoxon signed-rank and the sign test (paired)
pre = np.array([31, 25, 40, 22, 35, 28, 30, 26])
post = np.array([36, 27, 45, 21, 41, 30, 38, 29])
print(stats.wilcoxon(post, pre))                     # W = 1, p = 0.016
k = int((post > pre).sum())
print(stats.binomtest(k, n=len(pre), p=0.5))         # sign test: p = 0.070

# Kruskal-Wallis (+ Dunn with: pip install scikit-posthocs)
s1 = [4, 5, 4, 3, 5, 4, 5]; s2 = [3, 2, 3, 4, 2, 3, 3]; s3 = [4, 3, 5, 4, 4, 3, 4]
print(stats.kruskal(s1, s2, s3))                     # H = 9.00, p = 0.011
# import scikit_posthocs as sp; sp.posthoc_dunn([s1, s2, s3], p_adjust='bonferroni')

# Friedman: rows = datasets, columns = models
acc = np.array([[.81, .84, .83], [.72, .75, .71], [.90, .93, .91],
                [.66, .70, .69], [.78, .80, .79], [.85, .86, .88]])
print(stats.friedmanchisquare(*acc.T))               # chi2 = 8.33, p = 0.016
print(stats.rankdata(-acc, axis=1).mean(axis=0))     # mean ranks 2.83, 1.17, 2.00

# Two-sample KS
rng = np.random.default_rng(4)
a = rng.normal(30, 3, 50); b = rng.normal(30, 10, 50)
print(stats.ks_2samp(a, b))

# Spearman and Kendall
lvl = np.arange(1, 11); xp = 2.0 ** lvl
print(stats.pearsonr(lvl, xp)[0], stats.spearmanr(lvl, xp)[0], stats.kendalltau(lvl, xp)[0])

# Permutation test with any statistic (here: difference in medians)
def med_diff(x, y): return np.median(x) - np.median(y)
print(stats.permutation_test((A, B), med_diff, n_resamples=10000).pvalue)
```

## Common mistakes

- **"Mann-Whitney compares medians."** Only under equal shapes.
- **Using an unpaired test for paired data** (Mann-Whitney instead of Wilcoxon signed-rank).
- **Thinking rank tests are much weaker.** At worst about 14% less efficient, often far stronger.
- **Running Kruskal-Wallis and stopping**, without a post-hoc test to find which groups differ.
- **Averaging accuracies over datasets** instead of the Friedman/Nemenyi ranking approach.
- **Forgetting the independence assumption**, which still applies.

## Test yourself

<details><summary><b>1. A t-test on order values (in currency) gives p = 0.30, Mann-Whitney gives p = 0.004. Which do you trust, and what do you report?</b></summary>

Look at the data first. A big gap like this usually means a few huge orders inflate the means and SDs. Mann-Whitney shows that one group systematically tends to have larger orders. Report that, with the probability of superiority. If the business question is about **revenue** (the mean really matters), use a bootstrap CI for the difference in means instead of dropping the big orders.
</details>

<details><summary><b>2. You compare 4 ML models on 10 datasets. Model D has the highest average accuracy, mostly thanks to one dataset where it wins by 15 points. What does a Friedman test add?</b></summary>

Friedman ranks the models within each dataset, so one big win counts as just "rank 1 on one dataset". If D is mediocre on the other 9 datasets, its mean rank won't be the best, and the Nemenyi critical difference will show whether any model is really ahead. This guards against one easy or odd dataset driving the conclusion.
</details>

<details><summary><b>3. Why is the ROC AUC the same thing as a Mann-Whitney statistic?</b></summary>

Mann-Whitney's U counts, over all (positive, negative) pairs, how often the positive has the higher score (ties count as half). Dividing by the number of pairs gives P(score of a random positive > score of a random negative), which is exactly the AUC. So an AUC test against 0.5 is a Mann-Whitney test of the scores of the two classes.
</details>

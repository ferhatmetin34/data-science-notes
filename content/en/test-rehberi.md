## Why this page?

The earlier pages of the hypothesis testing section explained the tests one by one: [parametric tests](#test-secimi), [non-parametric tests](#nonparametrik), [chi-square tests](#ki-kare), [ANOVA](#anova), [assumption checks](#varsayim-testleri) and the [McNemar test](#model-karsilastirma). This page is a reference that brings them together: with a data set and a question in hand, it shows at a glance which test to choose, what that test answers, which assumption it rests on, what to switch to if the assumption fails, and which effect size to report alongside the result.

At the end of the page there is a decision-flow simulation and a short Python section that checks several important claims in the table numerically.

**In short:** choosing the right test means answering four questions: what am I asking, what kind of variable do I have, how many groups are there, and are the groups independent or paired?

## Four questions before choosing a test

**1. What am I asking?** Am I comparing groups (do two ads have different click rates?), measuring the relationship between two variables (does spending rise with income?), or checking an assumption (are the data normal, are the variances equal?)? These are three different families of tests.

**2. What kind of variable do I have?** For a **numeric** (continuous) variable, means and differences are meaningful: duration, amount, temperature. For an **ordinal** variable the order is meaningful but the intervals are not equal: a 1–5 satisfaction score, education level. Averaging such a variable amounts to saying "the gap between satisfaction 3 and 4 equals the gap between 1 and 2", which is why rank-based tests suit it better. For a **categorical** or binary variable only counts and proportions are meaningful: did they buy, which city are they from?

**3. How many groups are there?** Comparing a single group with a fixed value (is the average delivery time below 2 days?), comparing two groups and comparing three or more groups need different tests. Comparing three groups with pairwise t-tests raises the probability of at least one false alarm because of [multiple testing](#coklu-test); this is why ANOVA and Kruskal-Wallis start with a single overall test.

**4. Are the groups independent or paired?** In **independent** groups each observation comes from a different unit (the people who saw ad A are different from those who saw ad B). In **paired** or repeated measurements the same unit is measured more than once (the same customer's spending before and after a campaign, two models' predictions on the same test data). This distinction drives power. The variance of the difference between two measurements is

$$\text{Var}(X_1 - X_2) = \sigma_1^2 + \sigma_2^2 - 2\,\text{Cov}(X_1, X_2)$$

Terms: $\sigma_1^2$ and $\sigma_2^2$ are the variances of the two measurements, and $\text{Cov}(X_1, X_2)$ is their covariance. When the same person is measured twice, the measurements share a component that varies from person to person and the covariance is positive; a paired test removes this shared component and shrinks the variance of the difference. Treating paired data as independent throws this gain away: in the Python section's example the paired t-test gives $p = 0.0002$, while applying an independent Welch t-test to the same data gives $p = 0.26$.

For numeric data there is one more question: **is the distribution roughly normal, or is the sample large?** The t-test and ANOVA rely on the sampling distribution of the means being normal; because of the [Central Limit Theorem](#merkezi-limit), this holds approximately as the sample grows even when the data themselves are not normal. With skewed or heavy-tailed data in a small sample, rank-based tests are more reliable and often more powerful.

## Decision flow

The flow below is a compressed form of the tables. At each step one question is answered; the last box is the recommended test.

| Step | Question | Depending on the answer |
|---|---|---|
| 1 | What is the goal? | Compare groups → step 2; measure a relationship → relationship table; check an assumption → assumptions table |
| 2 | What type is the variable? | Numeric or ordinal → step 3; categorical or binary → categorical data table |
| 3 | How many groups? | 1, 2 or 3+ → step 4 |
| 4 | Independent or paired groups? | The matching row of the table |
| 5 | Are numeric data roughly normal, or is n large? | Yes → parametric test; no, or the data are ordinal → non-parametric alternative |
| 6 | Are the expected counts in categorical data above 5? | Yes → chi-square or z-test; no → exact test |

In the Simulation section you can follow the same flow interactively by changing the answers.

## Comparing groups: numeric and ordinal data

| Situation | Parametric test | Assumptions | Non-parametric alternative | What it answers | Effect size | Page |
|---|---|---|---|---|---|---|
| 1 group vs a fixed value | One-sample t-test (z-test if σ is known) | Sampling distribution of the mean is normal | Wilcoxon signed-rank (one sample), sign test | Is the mean (or typical value) equal to a given value? | Cohen's d | [Parametric tests](#test-secimi) |
| 2 independent groups | **Welch t-test** (Student t-test if variances are surely equal) | Normality or large n; Welch does not need equal variances | Mann-Whitney U; permutation test | Do the two groups have different means? (Mann-Whitney: is the probability that a value from one group exceeds one from the other 0.5?) | Cohen's d, Hedges' g; P(X > Y) | [Parametric tests](#test-secimi), [Non-parametric](#nonparametrik) |
| 2 paired groups | Paired t-test | Differences roughly normal | Wilcoxon signed-rank; sign test | Is the typical before–after difference zero? | Cohen's d for the differences | [Parametric tests](#test-secimi), [Non-parametric](#nonparametrik) |
| 3+ independent groups | One-way ANOVA (Welch ANOVA if variances differ); then Tukey or Games-Howell | Normality, equal variances (except Welch ANOVA), independence | Kruskal-Wallis; then Dunn test + Holm | Does at least one group mean differ? | η², ω² (ε² for Kruskal-Wallis) | [ANOVA](#anova), [Non-parametric](#nonparametrik) |
| 3+ paired groups (repeated measures) | Repeated measures ANOVA | Sphericity (Mauchly test; Greenhouse-Geisser correction if violated) | Friedman test | Do the conditions on the same units have different means? | Partial η² (Kendall's W for Friedman) | [ANOVA](#anova), [Non-parametric](#nonparametrik) |
| Two or more factors | Two-way ANOVA (with interaction) | ANOVA assumptions | Rank-transformed ANOVA or regression | Does each factor and the interaction have an effect? | Partial η² | [ANOVA](#anova) |

## Comparing groups: categorical data

| Situation | Test | When an exact test? | What it answers | Effect size | Page |
|---|---|---|---|---|---|
| 1 proportion vs a fixed value | One-sample proportion z-test | Exact binomial test if expected counts are small | Is the proportion equal to a given value? | Difference in proportions | [Parametric tests](#test-secimi) |
| Proportions of 2 independent groups | Two-proportion z-test (the same as the 2×2 chi-square test) | Fisher exact test if any expected count is below 5 | Do the two groups have different proportions? | Difference in proportions, risk ratio, odds ratio | [A/B testing](#ab-testi), [Chi-square](#ki-kare) |
| Category distribution of 2+ groups (r × c table) | Chi-square test of independence | Fisher exact (Freeman-Halton) or Monte Carlo chi-square | Do the groups have different category distributions, i.e. are the two categorical variables independent? | Cramér's V | [Chi-square](#ki-kare) |
| 1 categorical variable vs expected proportions | Chi-square goodness of fit | Exact multinomial test | Does the observed distribution match the expected proportions? | Cohen's w | [Chi-square](#ki-kare) |
| 2 paired binary measurements (before/after, two models on the same data) | McNemar test | Exact McNemar (binomial test) if there are few discordant pairs | Do two conditions on the same units have different "yes" rates? | Odds ratio of discordant pairs | [McNemar test](#model-karsilastirma), [Chi-square](#ki-kare) |
| 3+ paired binary measurements | Cochran's Q test | — | Do the conditions on the same units have different "yes" rates? | — | [Chi-square](#ki-kare) |

Knowing that the two-proportion z-test and the 2×2 chi-square test are the same test removes a common confusion: without continuity correction, the square of the z statistic equals the chi-square statistic exactly ($z^2 = \chi^2$), and the two tests have the same p-value. The Python section confirms this on an A/B test example.

## Relationship between two variables

| Situation | Test | Assumption | What it answers | Effect size | Page |
|---|---|---|---|---|---|
| Two numeric variables, linear relationship | Pearson correlation | Bivariate normality (relaxed for large n), sensitive to outliers | Is there a linear relationship between them? | r, r² | [Correlation](#korelasyon) |
| Ordinal variables, or a monotonic but non-linear relationship | Spearman rank correlation | Ranks only | Do they rise or fall together monotonically? | ρ_s | [Correlation](#korelasyon) |
| Small n, many ties | Kendall tau | Ranks only | Are concordant pairs more common than discordant ones? | τ | [Correlation](#korelasyon) |
| Two categorical variables | Chi-square test of independence (Fisher exact in small samples) | Expected counts | Are they independent? | Cramér's V | [Chi-square](#ki-kare) |

## Assumption checks

| Check | Test | Alternative | Reading carefully | Page |
|---|---|---|---|---|
| Normality | Shapiro-Wilk | Anderson-Darling; Kolmogorov-Smirnov (Lilliefors correction if parameters are estimated from the data); always a Q-Q plot | In large samples trivial deviations are rejected; in small ones large deviations go unnoticed | [Checking assumptions](#varsayim-testleri) |
| Equal variances | Levene (with the median: Brown-Forsythe) | Bartlett (only if the data are truly normal) | Bartlett mistakes non-normality for unequal variances | [Checking assumptions](#varsayim-testleri) |
| Sphericity in repeated measures | Mauchly | Greenhouse-Geisser correction | Low power in small samples | [ANOVA](#anova) |
| Autocorrelation and normality of regression residuals | Durbin-Watson, Jarque-Bera, Omnibus | Residual plots | The result depends on the model, not only on the data | [Regression assumptions](#regresyon-varsayimlari) |

## The theory behind the table and common mistakes

**Why should the Welch t-test be the default?** The Student t-test assumes the two groups have equal variances. When variances and sample sizes differ together, especially when the small group has the large variance, the Student t-test pushes the false alarm rate far above its target. In the Python experiment (40 and 10 observations, standard deviations 1 and 3), the Student t-test's Type I error rate is 25.9% and the Welch t-test's 5.0%. With equal variances the two tests have the same error rate (5.3% and 5.2%). So Welch costs almost nothing when variances are equal and gains a lot when they differ. Most sources (Ruxton 2006; Delacre, Lakens and Leys 2017) therefore recommend Welch as the default. *How to fix it:* instead of checking Levene's test first and then choosing Student or Welch, use Welch directly.

**Non-parametric tests are not assumption-free.** The Mann-Whitney U test answers "are the medians equal?" only if the two distributions have the same shape; in general the question it asks is "is the probability that a random value from one group exceeds a random value from the other 0.5?". If the shapes differ it can reject even when the medians are equal: in the Python experiment, for two groups with equal means and medians but different variances, Mann-Whitney's Type I error rate is 12.6%. *How to fix it:* use the Brunner-Munzel test or a permutation test when variances differ, and report the result as a probability, not as a "median difference".

**Non-parametric tests do not always cost power.** For normal data, the asymptotic relative efficiency (ARE) of the Wilcoxon and Mann-Whitney tests relative to the t-test is $3/\pi \approx 0.955$: they are 95.5% as efficient as the t-test. For no distribution does this ratio fall below 0.864, and for heavy-tailed and skewed distributions it exceeds 1 (Hodges and Lehmann 1956). In the Python experiment, power on normal data is 0.63 for the t-test and 0.61 for Mann-Whitney; on heavy-tailed data (t, 3 df) 0.32 versus 0.44; on skewed (lognormal) data 0.27 versus 0.70. On skewed data the t-test's power collapses because means are very sensitive to extreme values.

**First a normality test, then the choice of test.** A common habit is to choose between the t-test and Mann-Whitney based on Shapiro-Wilk. This has two problems. The normality test itself depends on the sample size: in the Python experiment a distribution very close to normal (t, 15 df) is accepted with 30 and 300 observations and rejected with $p < 0.0001$ at 5,000; yet in a large sample the t-test is robust to this deviation anyway. In addition, a two-stage decision distorts the error rates of the second test in some conditions (Zimmerman 2004; Rochon, Gondan and Kieser 2012). *How to fix it:* choose the test from the start according to the type of data and the question; judge the size of the deviation with a Q-Q plot; if unsure, report the Welch t-test and Mann-Whitney together.

**A p-value is not an effect size.** In large samples very small differences come out significant; in small samples important differences can stay non-significant. *How to fix it:* report the effect size from the table and a confidence interval with every test ([The logic of hypothesis testing](#hipotez-mantigi), [Type I/II error and power](#hata-guc)).

**Many tests.** If 20 tests are run on the same data, on average one will be significant at the 5% level even if there is no real difference. *How to fix it:* the Holm or Benjamini-Hochberg correction ([Multiple testing](#coklu-test)).

**A universal fallback: permutation and bootstrap.** If you are not sure which test fits, the permutation test, which generates the statistic's distribution under H0 from the data by randomly shuffling the group labels, can be used for almost any comparison; its only assumption is that labels are exchangeable under H0.

**In short:** treat the Welch t-test as the default; know the question non-parametric tests ask; do not trust normality tests blindly; report the effect size alongside the p-value; correct when running many tests.

## Where do sources disagree?

Two points stand out. The first is the role of assumption tests: some textbooks teach running normality and variance tests first and choosing the test from their results; Zimmerman (2004) and Rochon, Gondan and Kieser (2012) show that this two-stage route is unnecessary and in some conditions harmful. The second is the interpretation of Mann-Whitney: many sources present it as a "median test"; Fay and Proschan (2010) stress that in general it tests probabilistic superiority (P(X > Y)) and that the median interpretation holds only for distributions of the same shape.

## Simulation

<!-- sim -->

## In Python

The code checks several claims from the tables numerically: the equality of the two-proportion z-test and the 2×2 chi-square test, the power of the t-test and Mann-Whitney on different distributions, the Type I error rates of the Student and Welch t-tests, Mann-Whitney going wrong when variances differ, the sensitivity of a normality test to sample size, and the cost of treating paired data as independent.

```python
import numpy as np, pandas as pd, warnings
from scipy import stats
warnings.filterwarnings("ignore")
pd.set_option("display.width", 130)
rng = np.random.default_rng(21)

# 1) The two-proportion z-test and the 2x2 chi-square test are the same test: z^2 = chi^2
table = np.array([[120, 880], [150, 850]])             # group A: 120 conversions / 1000, group B: 150 / 1000
p1, p2 = table[:, 0] / table.sum(1); p = table[:, 0].sum() / table.sum()
z = (p2 - p1) / np.sqrt(p * (1 - p) * (1 / 1000 + 1 / 1000))
chi2, pval, _, _ = stats.chi2_contingency(table, correction=False)
print(f"z = {z:.4f}, z^2 = {z**2:.4f}, chi^2 = {chi2:.4f}, p-values of the two tests {2*stats.norm.sf(abs(z)):.5f} and {pval:.5f}")

# 2) t-test vs Mann-Whitney U: power on normal and heavy-tailed data (n = 30 + 30, 3,000 repetitions)
def power(gen, shift, n=30, reps=3_000):
    rt = ru = 0
    for _ in range(reps):
        a, b = gen(n), gen(n) + shift
        rt += stats.ttest_ind(a, b, equal_var=False).pvalue < 0.05
        ru += stats.mannwhitneyu(a, b).pvalue < 0.05
    return rt / reps, ru / reps
rows = []
for name, gen, shift in [("normal", lambda n: rng.standard_normal(n), 0.6),
                         ("t distribution, 3 df (heavy tail)", lambda n: rng.standard_t(3, n), 0.6),
                         ("lognormal (skewed)", lambda n: rng.lognormal(0, 1, n), 0.6),
                         ("normal, no difference (Type I error)", lambda n: rng.standard_normal(n), 0.0)]:
    gt, gu = power(gen, shift); rows.append(dict(data=name, Welch_t=gt, Mann_Whitney=gu))
print("\n", pd.DataFrame(rows).round(3).to_string(index=False))

# 3) Type I error of Student t and Welch t when variances and sample sizes differ
st = we = 0; T = 5_000
for _ in range(T):
    a, b = rng.normal(0, 1, 40), rng.normal(0, 3, 10)        # large group with small variance, small group with large variance
    st += stats.ttest_ind(a, b, equal_var=True).pvalue < 0.05; we += stats.ttest_ind(a, b, equal_var=False).pvalue < 0.05
mw = 0
for _ in range(T):
    a, b = rng.normal(0, 1, 40), rng.normal(0, 3, 10)
    mw += stats.mannwhitneyu(a, b).pvalue < 0.05
print(f"\nDifferent variance and n (equal means and medians): Type I error Student t {st/T:.3f} | Welch t {we/T:.3f} | Mann-Whitney {mw/T:.3f} (target 0.05)")
st = we = 0
for _ in range(T):
    a, b = rng.normal(0, 1, 25), rng.normal(0, 1, 25)
    st += stats.ttest_ind(a, b, equal_var=True).pvalue < 0.05; we += stats.ttest_ind(a, b, equal_var=False).pvalue < 0.05
print(f"Equal variance and n: Type I error Student t {st/T:.3f} | Welch t {we/T:.3f}")

# 4) In large samples a normality test rejects even trivial deviations
for n in [30, 300, 5_000]:
    x = rng.standard_t(15, n)                                          # a distribution very close to normal
    print(f"t(15) data, n = {n}: Shapiro-Wilk p-value {stats.shapiro(x).pvalue:.4f}")

# 5) Paired data: treating it as independent loses power
person = rng.normal(0, 2, 20); before = person + rng.normal(0, 0.4, 20); after = person + 0.5 + rng.normal(0, 0.4, 20)
print(f"\nPaired t-test p = {stats.ttest_rel(before, after).pvalue:.4f} | wrongly independent Welch t p = {stats.ttest_ind(before, after, equal_var=False).pvalue:.4f} "
      f"| Wilcoxon signed-rank p = {stats.wilcoxon(before, after).pvalue:.4f}")
```

Output:

```text
z = 1.9630, z^2 = 3.8536, chi^2 = 3.8536, p-values of the two tests 0.04964 and 0.04964

                                 data  Welch_t  Mann_Whitney
                              normal    0.629         0.606
   t distribution, 3 df (heavy tail)    0.319         0.436
                  lognormal (skewed)    0.273         0.696
normal, no difference (Type I error)    0.048         0.044

Different variance and n (equal means and medians): Type I error Student t 0.259 | Welch t 0.050 | Mann-Whitney 0.126 (target 0.05)
Equal variance and n: Type I error Student t 0.053 | Welch t 0.052
t(15) data, n = 30: Shapiro-Wilk p-value 0.3979
t(15) data, n = 300: Shapiro-Wilk p-value 0.3331
t(15) data, n = 5000: Shapiro-Wilk p-value 0.0000

Paired t-test p = 0.0002 | wrongly independent Welch t p = 0.2621 | Wilcoxon signed-rank p = 0.0002
```

## Test yourself

<details><summary>1. You want to test whether a campaign changed the monthly spending of 50 customers, using the same customers' spending before and after. Spending is very skewed. Which test?</summary>

The same customers are measured twice, so a paired test is needed. Because spending is skewed, normality of the differences is doubtful; the Wilcoxon signed-rank test fits. Report r = Z/√N or the median difference as the effect size. If the differences are not even symmetric, the sign test can be used.
</details>

<details><summary>2. You want to compare customer satisfaction (1–5 score) at branches in three different cities. Which test?</summary>

The variable is ordinal and there are three independent groups: Kruskal-Wallis. If it is significant, find which cities differ with the Dunn test and a Holm correction.
</details>

<details><summary>3. You compare whether two models predict each of the same 1,000 test examples correctly. Why not the two-proportion z-test?</summary>

Because the two models' predictions are on the same examples; the measurements are paired. The right method is the McNemar test: it compares only the (discordant) examples that one model gets right and the other wrong.
</details>

<details><summary>4. In a 2×2 table one expected count is 3. Which test?</summary>

The chi-square approximation is unreliable with small expected counts; use the Fisher exact test.
</details>

<details><summary>5. On a data set of 100,000 observations, Shapiro-Wilk gives p = 0.001. Should you give up the t-test?</summary>

Usually not. With a sample this large a normality test rejects even tiny deviations, while by the Central Limit Theorem the sampling distribution of the means is almost certainly normal and the t-test is robust to the deviation. Look at the size of the deviation and at extreme values on a Q-Q plot; if tails are very heavy, compare with a rank-based test or the bootstrap.
</details>

<details><summary>6. Comparing two group means, Levene's test gives p = 0.30. Student t-test or Welch t-test?</summary>

The Welch t-test. A non-significant Levene test does not prove the variances are equal; Welch loses almost no power when variances are equal and keeps the error rate when they differ.
</details>

## References

- Hodges, J. L. and Lehmann, E. L. (1956), "The efficiency of some nonparametric competitors of the t-test", *Annals of Mathematical Statistics*.
- Ruxton, G. D. (2006), "The unequal variance t-test is an underused alternative to Student's t-test and the Mann–Whitney U test", *Behavioral Ecology*.
- Delacre, M., Lakens, D. and Leys, C. (2017), "Why psychologists should by default use Welch's t-test instead of Student's t-test", *International Review of Social Psychology*.
- Zimmerman, D. W. (2004), "A note on preliminary tests of equality of variances", *British Journal of Mathematical and Statistical Psychology*.
- Rochon, J., Gondan, M. and Kieser, M. (2012), "To test or not to test: Preliminary assessment of normality when comparing two independent samples", *BMC Medical Research Methodology*.
- Fay, M. P. and Proschan, M. A. (2010), "Wilcoxon-Mann-Whitney or t-test? On assumptions for hypothesis tests and multiple interpretations of decision rules", *Statistics Surveys*.
- Agresti, A. (2013), *Categorical Data Analysis*, 3rd edition, Wiley.
- Hollander, M., Wolfe, D. A. and Chicken, E. (2014), *Nonparametric Statistical Methods*, 3rd edition, Wiley.

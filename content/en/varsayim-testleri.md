## Why this topic?

The t-test, ANOVA and linear regression all come with fine print: "assumes the data is roughly **normal**", "assumes the groups have **equal variance**", "assumes the observations are **independent**". This topic is about reading that fine print: how to **check** each assumption, which checks to trust, and what to do when one fails.

The short version, which the rest of the page explains:

1. **Look before you test.** A histogram and a **Q-Q plot** tell you more than any p-value.
2. **Normality tests answer a narrow question**, and they depend heavily on n: with small samples they miss real problems, and with big samples they flag harmless ones.
3. **Unequal variance** is fixed cheaply: use Welch (two groups) or Welch's ANOVA (more groups).
4. **Independence** is the assumption that matters most and is the one people check least.

> **In real life:** A car's manual says "use 95 octane fuel, tyre pressure 2.3 bar". You don't need to measure the octane of every tank to the third decimal place. You do need to notice when you're about to put diesel in a petrol car. Assumption checks are the same: they catch the big mistakes, not every tiny imperfection.

## The assumptions in plain words

| Assumption | What it really means | Who needs it | Real-life example |
|---|---|---|---|
| **Normality** | The **sampling distribution of the mean** (or the regression **residuals**) is close to normal. It's not about the raw data being perfectly bell-shaped. | t-test, ANOVA, regression CIs | Average delivery time of 40 orders: even if single deliveries are skewed, the average of 40 behaves close to normal (CLT). |
| **Equal variance** (homoscedasticity) | The groups (or the residuals across the range of x) have the same spread. | Student's t, classic ANOVA, OLS standard errors | Waiting time at a quiet branch varies 2 min, at a chaotic one 9 min: the spreads are not equal. |
| **Independence** | Knowing one observation tells you nothing about another. | Almost every test | 50 clicks from the same user are not 50 independent opinions. |

> **In real life:** "Normality" is often misunderstood as "my data must look like a bell". For a t-test with n = 200 per group, even clearly skewed data is usually fine, because the **mean** of 200 values is nearly normal. The CLT topic showed this. For n = 8, the shape of the data really matters.

## Look first: the Q-Q plot

A histogram depends on the bin width, and with small n it looks lumpy even for perfectly normal data. The **Q-Q plot** (quantile-quantile plot) is sharper. The idea:

1. Sort your data from smallest to largest.
2. Ask: "if this were a sample from a normal, where would the 1st, 2nd, …, n-th smallest values be?" Those are the **theoretical quantiles**.
3. Plot real value (y) against expected value (x). If the data is normal, the points lie on a **straight line**.

<!-- fig:qqbuild -->

Each departure from the line has a typical shape, and each shape has its own story:

| Q-Q shape | What it means | Typical real-life cause | What to do |
|---|---|---|---|
| Straight line | Normal-like | Measurement error, heights, exam scores | Nothing |
| **Banana** curving up at the right end | Right-skewed (long right tail) | Income, house prices, durations, page load times | Log transform, or a test on medians / non-parametric |
| Banana curving down at the left end | Left-skewed | Exam with a ceiling (many people near 100), age at retirement | Reflect and log, or non-parametric |
| **Inverted S** (left end below, right end above) | Heavy tails on both sides | Stock returns, sensor noise with spikes | Robust methods, trimmed means, bootstrap |
| **S** (ends flatten) | Light tails | Uniform-like data, rounded or capped values | Usually harmless for the t-test |
| A **step** in the middle | Two groups mixed (bimodal) | Weekday vs weekend traffic, two machines | Split the groups, model the reason |
| A few points alone at the end | Outliers | Data-entry errors, a fraud spike, a sensor reset | Investigate first; see the outliers topic |

> **In real life:** A data analyst plots page load times and sees a banana. Before running any test, she already knows three things: the data is right-skewed, the mean will be pulled up by slow pages, and a log transform or the median will tell a more honest story.

## Normality tests

All normality tests share the same hypotheses:

- $H_0$: the data comes from a normal distribution.
- $H_1$: it doesn't.

They differ in **which kind of departure they notice best**. Each one, with an example of when you'd pick it:

| Test | What it measures | Strength | Example of when to use it |
|---|---|---|---|
| **Shapiro-Wilk** | How well the sorted data lines up with the expected normal order statistics (the Q-Q line, in one number $W$, from 0 to 1) | Most powerful general-purpose test for small and medium n (3 to 5,000) | 25 lab measurements before a t-test |
| **Anderson-Darling** | Distance between the data's CDF and the normal CDF, with **extra weight on the tails** | Good at catching heavy tails and outliers | Risk team checks if daily losses are normal before using a normal VaR (the tails are what matter) |
| **Kolmogorov-Smirnov (Lilliefors)** | The **largest vertical gap** between the data's CDF and the normal CDF | Simple, works for any fully specified distribution; weak in the tails | Checking whether simulated values follow a known N(0, 1) (KS with fixed parameters) |
| **D'Agostino-Pearson / Jarque-Bera** | Combines **skewness** and **kurtosis** into one statistic | Tells you *why* it failed (skewed or heavy-tailed); popular in econometrics | Checking regression residuals of a price model |

> **Watch out (KS):** the plain Kolmogorov-Smirnov test assumes you know the mean and SD **in advance**. If you estimate them from the same data (the usual case), the p-values are far too large. The **Lilliefors** correction fixes that. In Python, `scipy.stats.kstest(x, 'norm')` uses N(0, 1) unless you pass parameters, which is almost never what you want.

<!-- sim:qqlab -->

## Worked example 1: Shapiro-Wilk on page load times

A web team records the load time (seconds) of 10 page views: 2.1, 3.4, 1.9, 5.6, 2.2, 2.8, 3.1, 9.5, 2.6, 3.0. Mean 3.62 s, SD 2.31 s. They want a t-based CI for the mean. Is normality reasonable?

- **Look:** the Q-Q plot is a banana. One view took 9.5 s, and skewness is 1.87.
- $H_0$: load times are normally distributed. $H_1$: they are not.
- **Test statistic:** Shapiro-Wilk $W$ = **0.707**. A perfect line would give $W$ = 1.
- **p-value:** **0.0011**. Anderson-Darling agrees ($A^2$ = 1.24, above the 1% critical value 0.94). So does Lilliefors (D = 0.34, p = 0.002).
- **Decision:** 0.0011 < 0.05, reject $H_0$.
- **Conclusion:** "Load times are clearly right-skewed, with one very slow view. With only 10 values the CLT can't save us, so a t-interval on the raw seconds would be misleading."
- **Fix:** take logs. On log(seconds), $W$ = 0.862, p = 0.081. That's much better, but the 9.5 s view still stands out. The honest options are a CI for the **median** (bootstrap) or a t-interval on the log scale. On the log scale, the back-transformed CI is a CI for the **geometric mean**. Also find out why that one view took 9.5 s.

> **In real life:** Durations (load time, call length, time to repair) are almost always right-skewed: there's a floor near 0 and no real ceiling. Expect a banana and plan for a log scale or medians from the start.

## The big-n paradox: why a tiny p-value can mean nothing

A normality test is a hypothesis test like any other, so its power grows with n. Real data is **never exactly** normal. So:

- **Small n (say 10 to 20):** the test has little power. It often says "not rejected" for clearly skewed data. That's also exactly when normality matters most.
- **Large n (thousands):** the test detects deviations far too small to hurt a t-test. In a simulation with n = 5,000 values from a t-distribution with 10 df, Shapiro-Wilk gave p ≈ 7 × 10⁻¹⁰. Skewness was 0.03 and excess kurtosis 0.7: a t-test on this data would work perfectly well.

So the test is most sensitive exactly when you need it least. That's why careful analysts **decide with plots and the size of the deviation** (skewness, kurtosis, outliers), and treat the test as a supporting voice. Try it in the lab above: pick "Almost normal" and slide n from 30 to 5,000.

> **In real life:** A smoke detector that never goes off when the kitchen is on fire, but screams at every slice of toast, isn't very useful. The normality test with very small or very big n is that detector.

## Equal variance: Levene, Brown-Forsythe and Bartlett

Hypotheses for all three:

- $H_0$: $\sigma_1^2 = \sigma_2^2 = \dots = \sigma_k^2$ (all groups have the same variance).
- $H_1$: at least one group's variance is different.

| Test | Idea | When to use | Example |
|---|---|---|---|
| **Levene** (mean-centred) | Take each value's distance from **its group mean**, $\lvert x - \bar x_g\rvert$, then run a one-way ANOVA on those distances. Bigger average distance = bigger spread. | Roughly symmetric data | Fill volumes of three bottling lines |
| **Brown-Forsythe** (Levene with the median) | Same, but distances from the **group median**. Robust to skewness and outliers. | **Default choice** for real data | Waiting times at three branches (skewed, some long waits) |
| **Bartlett** | Compares the log of each group's variance with the log of the pooled variance; the statistic is chi-square. | Only if the data is truly normal: then it's the most powerful | Calibrated instruments with Gaussian noise |
| **F-test for two variances** | $F = s_1^2 / s_2^2$ | Two groups and truly normal data; very fragile otherwise | Textbook exercises; in practice prefer Brown-Forsythe |

<!-- fig:levene -->

## Worked example 2: waiting times at three branches (Brown-Forsythe)

Waiting time in minutes:

- Branch 1 (7 customers): 12, 15, 11, 9, 14, 13, 10. SD 2.2.
- Branch 2 (7 customers): 12, 22, 5, 18, 8, 25, 3. SD 8.6.
- Branch 3 (8 customers): 11, 12, 12, 13, 11, 12, 14, 10. SD 1.2.

The manager wants to compare the mean waits with ANOVA. First, are the spreads equal?

- $H_0$: the three branches have equal variance in waiting time. $H_1$: at least one differs.
- **Step 1, the medians:** 12, 12 and 12 minutes.
- **Step 2, the distances from the median, $|x - \text{median}|$:**
  - Branch 1: 0, 3, 1, 3, 2, 1, 2. Mean **1.71**.
  - Branch 2: 0, 10, 7, 6, 4, 13, 9. Mean **7.00**.
  - Branch 3: 1, 0, 0, 1, 1, 0, 2, 2. Mean **0.88**.
- **Step 3:** run a one-way ANOVA on these distances: $F$ = **12.60** with df = (2, 19). Here 3 − 1 = 2 and 22 − 3 = 19.
- **p-value:** **0.0003**. Levene (mean-centred) gives F = 17.81, p = 0.00004. Bartlett gives $\chi^2$ = 21.67, p = 0.00002.
- **Decision:** reject $H_0$.
- **Conclusion:** "Branch 2's waiting times are far more unpredictable than the others'. Classic ANOVA would be unreliable here, so use **Welch's ANOVA**, which doesn't assume equal variances. And the spread itself is a finding: customers at branch 2 sometimes wait 25 minutes."

> **In real life:** Two pizza places both deliver in 30 minutes on average. One always takes 28 to 32 minutes, the other anything from 10 to 60. The means are the same, the experience is not. Variance is often the business question itself, not just a nuisance assumption.

## Independence: the forgotten assumption

Normality and equal variance have formal tests and get all the attention. Breaking **independence** is usually far more dangerous. It makes standard errors too small, so p-values come out much too small and CIs too narrow, and no transform fixes it.

| Where it breaks | How to detect | How to fix | Example |
|---|---|---|---|
| Many rows per unit (user, patient, store) | Count rows per ID; compare n rows with n units | Aggregate per unit, or use cluster-robust SEs / mixed models | 10,000 clicks from 300 users: the effective n is closer to 300 |
| Time order | Plot residuals over time; **ACF** plot; **Durbin-Watson** test (≈ 2 is good, near 0 means positive autocorrelation) | Time-series models, block bootstrap, HAC (Newey-West) SEs | Daily sales: a good day tends to follow a good day |
| Space / groups | Map the residuals; check whether neighbours are similar | Spatial models, cluster by region | House prices on the same street |

> **In real life:** Asking one person the same survey question 100 times does not give you 100 opinions. Hidden versions of this mistake (repeated measurements, sessions per user, sensor readings every second) are the most common reason an "extremely significant" result fails to replicate.

## When an assumption fails: the toolbox

Each option, with an example of when it's the right one:

| Option | Fixes | Example |
|---|---|---|
| **Transform** (log, square root, Box-Cox, Yeo-Johnson) | Right skew, and often unequal variance at the same time (spread grows with the mean) | Log of income before comparing two regions |
| **Welch t / Welch ANOVA** | Unequal variance | The three branches above |
| **Robust methods** (trimmed means, Yuen's test, robust regression, HC3 SEs) | Heavy tails, outliers, heteroscedastic regression | Comparing average stock returns of two sectors |
| **Non-parametric tests** (Mann-Whitney, Wilcoxon, Kruskal-Wallis) | Small n with skew or ordinal data | Satisfaction scores on a 1 to 5 scale |
| **Bootstrap** | Almost anything, when n is not tiny; any statistic (median, p90) | CI for the 90th percentile of latency |
| **A better model** (GLM: Poisson, gamma, logistic) | The data has a known non-normal shape | Number of support tickets per day: use Poisson regression |
| **Do nothing** | Mild deviations with large n | n = 2,000 per group, slight skew: the t-test is fine thanks to the CLT |

> **In real life:** A doctor doesn't stop treating a patient because a lab value is slightly off. They ask how far off it is and whether it changes the treatment. Do the same with assumptions: ask how big the deviation is and whether it changes the conclusion.

## Where it shows up in ML

| Place | Assumption | What to check |
|---|---|---|
| **Linear regression** | Residuals: normal-ish, constant variance, independent | Residual vs fitted plot (a funnel means heteroscedasticity), Q-Q of residuals, **Breusch-Pagan** test |
| **LDA vs QDA** | LDA assumes **equal covariance matrices** across classes (multivariate equal variance) | If the classes' spreads differ, QDA or a flexible model often wins (Box's M test, or just validation scores) |
| **Gaussian Naive Bayes** | Each feature is normal within each class | Q-Q per feature and class; transform skewed features |
| **Anomaly detection with z-scores** | "3 SD is rare" only holds for normal-like data | With heavy tails, 3-SD rules fire constantly: use robust z (median and MAD) or IQR fences |
| **Feature scaling** | Many models train better on symmetric features | `PowerTransformer` (Yeo-Johnson / Box-Cox), `QuantileTransformer` |
| **Model comparison** | CV fold scores are **not independent** | Corrected resampled t-test (see the previous topic) |

## Problems and how to fix them

**1. Running a normality test on raw data when the method needs normal residuals.**
- *Detect:* someone tests whether house **prices** are normal before a regression.
- *Fix:* fit the model and check the **residuals**. A regression of price on size can have perfectly normal residuals even though prices themselves are skewed.
- *Example:* prices are skewed because there are a few big houses. Once size is in the model, the errors around the line can be symmetric.

**2. Trusting "p > 0.05, so it's normal" with tiny n.**
- *Detect:* n < 20 and the plot shows a banana or an outlier, but Shapiro-Wilk says p = 0.2.
- *Fix:* believe the plot. With small n, prefer a method that doesn't need normality (non-parametric test or exact/permutation test).
- *Example:* 8 delivery times, one of 60 minutes. Shapiro-Wilk may pass, but the t-interval is still dominated by that single value.

**3. Rejecting normality with huge n and switching methods for no reason.**
- *Detect:* n in the thousands, p tiny, but skewness and kurtosis are small and the Q-Q plot is nearly straight.
- *Fix:* keep the t-test or regression and report the effect size. The CLT covers you.
- *Example:* the n = 5,000 simulation above.

**4. Testing assumptions, then choosing the test, all on the same data ("two-stage" testing).**
- *Detect:* a workflow like "if Levene p < 0.05 use Welch, else Student".
- *Fix:* the first test's errors leak into the second and distort the error rates. Just **always use Welch**: it loses almost nothing when the variances are equal.

**5. Heteroscedastic regression with ordinary standard errors.**
- *Detect:* the residual vs fitted plot is a **funnel**; Breusch-Pagan p < 0.05.
- *Fix:* use robust (HC3) standard errors, or model log(y), or use weighted least squares.
- *Example:* spending vs income. Rich customers' spending varies much more, so OLS SEs are too optimistic for them.

## Python

```python
import numpy as np
from scipy import stats
import statsmodels.api as sm
from statsmodels.stats.diagnostic import lilliefors, het_breuschpagan
import matplotlib.pyplot as plt

x = np.array([2.1, 3.4, 1.9, 5.6, 2.2, 2.8, 3.1, 9.5, 2.6, 3.0])

# Look first
sm.qqplot(x, line='s'); plt.show()                 # 's' = line through the data's mean and SD
print(stats.skew(x), stats.kurtosis(x))            # 1.87, 2.30 (excess)

# Normality tests
print(stats.shapiro(x))                            # W = 0.707, p = 0.0011
print(stats.anderson(x, dist='norm'))              # A2 = 1.24 vs critical values
print(lilliefors(x, dist='norm'))                  # KS with estimated mean/SD
print(stats.shapiro(np.log(x)))                    # after log: p = 0.081

# Equal variance
b1 = [12, 15, 11, 9, 14, 13, 10]
b2 = [12, 22, 5, 18, 8, 25, 3]
b3 = [11, 12, 12, 13, 11, 12, 14, 10]
print(stats.levene(b1, b2, b3, center='median'))   # Brown-Forsythe: F = 12.60, p = 0.0003
print(stats.levene(b1, b2, b3, center='mean'))     # Levene:         F = 17.81
print(stats.bartlett(b1, b2, b3))                  # Bartlett:  chi2 = 21.67

# Regression residuals: heteroscedasticity and independence
rng = np.random.default_rng(0)
inc = rng.uniform(20, 200, 300)
spend = 0.3 * inc + rng.normal(0, 0.05 * inc)      # spread grows with income
X = sm.add_constant(inc)
fit = sm.OLS(spend, X).fit()
print(het_breuschpagan(fit.resid, X))              # small p: heteroscedastic
print(sm.stats.durbin_watson(fit.resid))           # about 2: no autocorrelation
robust = sm.OLS(spend, X).fit(cov_type='HC3')      # robust standard errors
```

## Common mistakes

- **Testing normality of the raw outcome** instead of the residuals or the sampling distribution.
- **"Not significant" read as "normal"** when n is small.
- **Panicking at a tiny p-value with n = 10,000** when the plot is almost a straight line.
- **Using `kstest(x, 'norm')` on unstandardized data**: it compares with N(0, 1).
- **Choosing between Student and Welch with a Levene test.** Just use Welch.
- **Ignoring independence** because there is no single famous test for it.

## Test yourself

<details><summary><b>1. You have 3,000 customer ages and Shapiro-Wilk gives p = 0.0001. The Q-Q plot is almost straight, with slight flattening at both ends. Can you still use a t-test to compare two customer segments' mean ages?</b></summary>

Yes. With thousands of values the test catches tiny deviations. Slightly light tails (ages are bounded) don't matter here, and the means of large groups are very close to normal thanks to the CLT. Use Welch's t-test and report the difference in years with a CI.
</details>

<details><summary><b>2. A Q-Q plot shows a clear step in the middle: the lower half lies below the line, the upper half above, with a jump between. What do you do?</b></summary>

The data is probably a mix of two groups (bimodal). For example, the order values come from two different customer types, or the timings from two servers. Don't transform it away. Find the variable that separates the groups and analyse them separately, or add that variable to the model.
</details>

<details><summary><b>3. Levene gives p = 0.30 for two groups with n = 6 each, so a colleague uses Student's t. What's wrong with this reasoning?</b></summary>

Two things. With n = 6, Levene has very little power, so "not rejected" says almost nothing about equal variances. And choosing the second test based on a first test distorts the error rates. Welch's t works whether the variances are equal or not and loses almost no power, so it's the safer default.
</details>

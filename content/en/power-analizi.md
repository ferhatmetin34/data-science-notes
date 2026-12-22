## Why this topic?

An e-commerce team tests a new checkout page for two weeks. Result: p = 0.21. The team says "no difference" and drops the new page. But the real question is a different one: **did this test ever have a chance of seeing a difference that really exists?** Maybe the new page raised sales by 3%, but the test used so few users that its chance of catching that difference was 20% from the start.

The concept that answers this question is **statistical power**: the probability that a test catches a real effect, i.e. rejects $H_0$ when there is something there. The [Type I error, Type II error and power](#hata-guc) page explains what power is. This page answers the practical question: **before starting the test, how many people do I need?**

> **In real life:** You are looking for a bird in the sky. You can see a big eagle with the naked eye; a small sparrow needs binoculars. Power analysis works out how strong a pair of binoculars (how much data) you need for the size of the bird you are looking for (the effect size). If you set out without them, not seeing the sparrow does not let you say "there is no sparrow here".

**In short:** power is the probability of catching a real effect. Power analysis is done **before** the test and gives the sample size needed.

## Reminder: the four possible outcomes

A hypothesis test always ends in one of four outcomes:

| | $H_0$ actually true (no effect) | $H_0$ actually false (an effect exists) |
|---|---|---|
| **Failed to reject $H_0$** | Correct decision, probability $1 - \alpha$ | **Type II error** (false negative), probability $\beta$ |
| **Rejected $H_0$** | **Type I error** (false positive), probability $\alpha$ | Correct decision, probability $1 - \beta$ = **power** |

Power is the bottom-right corner of the table: the test says "there is an effect" when there really is one. β is the top corner of the same column: the test misses an effect that exists. The two add up to 1.

## Power with two curves

Two bell curves show power best. The first curve is how the test statistic would be distributed if $H_0$ were true. The second is how it would be distributed if a real effect existed ($H_1$); it is shifted right by the size of the effect. The test sets a threshold (the critical value): if the statistic passes it, $H_0$ is rejected.

- The tail of the first curve past the threshold is **α**: a false alarm when there is no effect.
- The part of the second curve left of the threshold is **β**: missing an effect that exists.
- The part of the second curve past the threshold is the **power**.

The further apart and the narrower the two curves, the more of the second curve passes the threshold and the higher the power. You can move these curves with sliders in the simulation on the [Type I error, Type II error and power](#hata-guc) page.

## What raises power?

Anything that pushes the two curves apart or makes them narrower raises power. There are five ways. The table shows all of them on the same example: bulbs last 1,200 hours on average, standard deviation σ = 300 hours, the new line's true mean is 1,265 hours (a 65-hour gap), 100 bulbs, α = 0.05, one-sided test. In this case the power is **70%**.

| What changes? | Why does power rise? | Power in the example |
|---|---|---|
| Bigger sample: 200 bulbs instead of 100 | The noise of the mean ($\sigma/\sqrt{n}$) shrinks, the curves get narrower | 70% → **92%** |
| Less noise: σ = 200 instead of 300 | Measurements are more consistent, the curves get narrower | 70% → **95%** |
| Bigger effect: a 100-hour gap instead of 65 | The two curves are further apart | 70% → **95%** |
| Bigger α: 0.10 instead of 0.05 | The threshold moves left, more of the second curve passes it | 70% → **81%** |
| One-sided test in the right direction (instead of two-sided) | All of α goes into one tail, so the threshold is lower | 58% two-sided, **70%** one-sided |

These are not equally useful. Making the effect bigger is usually out of our hands. A bigger α means more false positives. A one-sided test is right only if a result in the opposite direction truly does not matter. In practice there are two real levers: **more data** and **less noise**. Ways to reduce noise: a more precise measurement, a paired design (measuring the same people before and after), and variance reduction methods such as CUPED in A/B tests.

**In short:** power rises as the sample, the effect size and α grow and as noise falls. In real life the two levers used most are more data and less noise.

## Four numbers are linked

Power analysis has four numbers, and once any three are chosen the fourth follows:

| Number | What does it mean? | Typical value | Who chooses it? |
|---|---|---|---|
| α | Probability of a false alarm | 0.05 | Field convention, the cost of the error |
| Power ($1 - \beta$) | Probability of catching a real effect | 0.80 or 0.90 | The cost of missing the effect |
| Effect size | The smallest effect you want to catch | Depends on the topic | The business side and past data |
| $n$ | Sample size | Calculated | Follows from the other three |

Since the most common question is "how many people do I need?", α, power and effect size are usually chosen and $n$ is calculated. It also works the other way round: "I only have 200 people; what size of effect can I catch with 80% probability?" The answer is called the **MDE (minimum detectable effect)**.

The sample size formula for a one-mean z-test:

$$n = \left(\frac{(z_{1-\alpha} + z_{1-\beta})\,\sigma}{\Delta}\right)^2$$

- $n$: the sample size needed; $\sigma$: the standard deviation of the measurements; $\Delta$: the difference you want to catch ($\mu_A - \mu_0$).
- $z_{1-\alpha}$: the threshold for α (1.645 for one-sided α = 0.05); $z_{1-\beta}$: the value for the desired power (0.842 for 80%, 1.282 for 90%).

The formula shows three things clearly. The difference ($\Delta$) is in the denominator and squared: halve it and $n$ quadruples. σ is in the numerator and squared: halve the noise and $n$ drops to a quarter. Higher power or a smaller α makes the z values bigger and raises $n$.

**By hand (bulb example, 90% power):** $n = \left(\dfrac{(1.645 + 1.282) \times 300}{65}\right)^2 = \left(\dfrac{878.1}{65}\right)^2 = 13.51^2 \approx$ **183 bulbs**.

## How do I choose the effect size?

This is the hardest and most important step of power analysis. There are four ways, in order of preference:

| Way | What is done? | Example |
|---|---|---|
| **The smallest difference that matters to the business** | Pick the line below which an effect does not matter to you | Conversion must rise by at least 0.5 points to pay for the new page |
| **Past data** | Look at the effects seen in similar past tests | Over the last 20 A/B tests, the winners raised conversion by 4% (relative) on average |
| **A pilot study** | Estimate the effect size from a small preliminary study; small pilots tend to exaggerate the effect, so use a somewhat smaller value | The pilot showed d = 0.6; plan with 0.4-0.5 |
| **General rules** | If nothing else is known, Cohen's rules: d = 0.2 small, 0.5 medium, 0.8 large | A last resort |

A common mistake here is to choose the effect size as "the effect we hope for". Hopes are usually optimistic. Plan for **the smallest effect you do not want to miss**.

## Power for the t-test, ANOVA and chi-square

The bulb example above compared one mean with a known value. In everyday work three other cases come up more often: comparing two groups (t-test), comparing three or more groups (ANOVA) and comparing proportions (chi-square). The logic is the same in all three:

1. Write the smallest effect you want to catch as an **effect size**.
2. Multiply the effect size by the sample size to get the "strength of the signal".
3. How often does that strength pass the threshold (critical value)? That is the power.

In all three examples α = 0.05 (two-sided) and the target power is 80%.

### 1. Two groups: t-test

**Situation:** a school wants to know whether a new tutoring program raises exam scores. Scores have a standard deviation of 10 points; the school wants to catch a 5-point gain.

- $H_0$: the two group means are equal, $\mu_{\text{tutor}} = \mu_{\text{control}}$.
- $H_1$: the means differ, $\mu_{\text{tutor}} \neq \mu_{\text{control}}$.

The effect size is [Cohen's d](#hipotez-mantigi): $d = 5 / 10 = 0.5$ (a medium effect). The number of people needed per group is roughly:

$$n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2}{d^2}$$

- $n$: the number of people in each group; $d$: Cohen's d.
- $z_{1-\alpha/2}$: the threshold for a two-sided test (1.96 for α = 0.05); $z_{1-\beta}$: the value for the desired power (0.842 for 80%).
- The 2 in the numerator comes from both groups carrying noise: the difference of two means is noisier than a single mean.

**By hand:**

1. $(1.96 + 0.842)^2 = 2.802^2 = 7.85$
2. $n \approx 2 \times 7.85 / 0.5^2 = 15.7 / 0.25 = 62.8$
3. Using the t distribution instead of the normal adds a small correction, and the result is **64 people per group**.

With the same formula a small effect ($d = 0.2$) needs 394 per group and a large effect ($d = 0.8$) needs 26. Halving the effect quadruples the people needed, because $d$ appears squared.

**The reverse question: what if the school only has 30 students per group?** The signal strength is $d\sqrt{n/2} = 0.5 \times \sqrt{15} = 1.94$. It sits just below the 1.96 threshold, so the power is about $\Phi(1.94 - 1.96) \approx$ **48%**. Even if the program really works, this study misses it about half the time.

### 2. Three groups: ANOVA

**Situation:** as on the [ANOVA](#anova) page, three teaching methods are compared. The expected means are 70, 75 and 80 points; the standard deviation inside each group is 15 points.

- $H_0$: the three methods have equal means, $\mu_1 = \mu_2 = \mu_3$.
- $H_1$: at least one method's mean differs from the others.

In ANOVA the effect size is **Cohen's f**: how spread out the group means are, divided by the noise inside the groups.

$$f = \frac{\sigma_m}{\sigma}, \qquad \sigma_m = \sqrt{\frac{1}{k}\sum_{j=1}^{k}(\mu_j - \bar\mu)^2}, \qquad \lambda = f^2 \cdot N$$

- $\mu_j$: the expected mean of group $j$; $\bar\mu$: the average of the group means; $k$: the number of groups.
- $\sigma_m$: the standard deviation of the group means (the signal); $\sigma$: the standard deviation inside a group (the noise).
- $N$: the total number of people; $\lambda$: the strength of the signal (the noncentrality parameter). The bigger $\lambda$, the higher the power.
- Rule of thumb: $f = 0.10$ small, $0.25$ medium, $0.40$ large.

**By hand:**

1. The average of the means is $\bar\mu = 75$. Deviations: −5, 0, +5.
2. $\sigma_m = \sqrt{(25 + 0 + 25)/3} = \sqrt{16.7} = 4.08$
3. $f = 4.08 / 15 = 0.272$, so $f^2 = 0.074$ (a medium effect).
4. For three groups and 80% power the signal strength needed is $\lambda \approx 9.9$. Like the 1.96 in a z table, this value is read from a table or from code.
5. $N = \lambda / f^2 = 9.9 / 0.074 \approx 133$, i.e. **45 people per group**.

**The reverse question: with 30 people per group?** $N = 90$, $\lambda = 0.074 \times 90 = 6.7$. With this signal strength the power is about **62%**: even when a real difference exists, ANOVA says "no difference" in 4 out of 10 studies.

### 3. Proportions: chi-square

**Situation:** an online shop tests two email subject lines. The current subject has a 10% click rate; the new one is hoped to reach 15%. People are split equally into two groups.

- $H_0$: clicking is independent of the subject line (the two rates are equal).
- $H_1$: clicking depends on the subject line (the rates differ).

In a chi-square test the effect size is **Cohen's w**. In each cell of the table, the share expected under $H_1$ is compared with the share expected under $H_0$:

$$w = \sqrt{\sum_{\text{cells}} \frac{(p_1 - p_0)^2}{p_0}}, \qquad \lambda = w^2 \cdot N$$

- $p_1$: the share of people expected in the cell if $H_1$ is true; $p_0$: the share expected if $H_0$ is true.
- $N$: the total number of people; $\lambda$: the strength of the signal.
- Rule of thumb: $w = 0.1$ small, $0.3$ medium, $0.5$ large.

**By hand:**

1. Cell shares under $H_1$ (each group is half the people): old subject-clicked $0.5 \times 0.10 = 0.050$, old-not clicked $0.450$, new-clicked $0.5 \times 0.15 = 0.075$, new-not clicked $0.425$.
2. Under $H_0$ the shared click rate is $(0.10 + 0.15)/2 = 0.125$. The click cells are expected at $0.0625$, the no-click cells at $0.4375$.
3. The difference in every cell is $0.0125$. $w^2 = 2 \times \dfrac{0.0125^2}{0.0625} + 2 \times \dfrac{0.0125^2}{0.4375} = 0.00500 + 0.00071 = 0.00571$, so $w = 0.076$ (a small effect).
4. A 2×2 table has df = 1, and the signal strength needed is exactly $(1.96 + 0.842)^2 = 7.85$.
5. $N = 7.85 / 0.00571 \approx 1{,}374$, i.e. **687 people per group**.

**The reverse question: with 1,000 people in total?** $\lambda = 0.00571 \times 1{,}000 = 5.7$ and the power is about **67%**.

A 5-point gap in rates sounds big, but rare events such as clicks are noisy. That is why this test needs far more people than the t-test example that compares means.

### Summary of the three examples

| Test | Effect size | Value | People needed (80% power) | Power with less data |
|---|---|---|---|---|
| t-test (2 groups) | Cohen's d | 0.5 | 64 per group | 48% with 30 per group |
| ANOVA (3 groups) | Cohen's f | 0.27 | 45 per group | 62% with 30 per group |
| Chi-square (2×2) | Cohen's w | 0.076 | 687 per group | 67% with 1,000 in total |

## Simulation: the power curve

<!-- sim -->

## Common mistakes

- **Computing power after the test (post-hoc power).** Power computed from the observed effect is just the p-value written another way and adds nothing: if p is large, the "power" comes out low too. *How to spot it:* the report computes power after the result, using the observed effect size. *Fix:* do the power analysis before the test, for the smallest effect you do not want to miss. After the test, report the confidence interval: a wide interval is the honest way to say "not enough data".
- **Using a small pilot's effect as it is.** In small studies only the effects that happen to come out large get noticed; pilots exaggerate the effect. *How to spot it:* the pilot had 20-30 people and the effect is bigger than expected. *Fix:* shrink the pilot effect (e.g. to between half and two thirds of it), or plan around the smallest difference that matters to the business.
- **Forgetting that several tests will be run.** If 5 metrics will be tested with Bonferroni, each uses α = 0.01 and the sample needed grows. *How to spot it:* the plan used a single α = 0.05, but the report has several metrics. *Fix:* use the corrected α in the power calculation, or pick one primary metric.
- **Not allowing for dropouts.** The calculation said 200 people, but 20% of participants quit halfway. *How to spot it:* past studies had high dropout rates. *Fix:* divide the calculated number by the expected retention rate: start with $200 / 0.8 = 250$ people.
- **Trusting a "significant" result from an underpowered study too much.** When power is low, significant results usually overstate the effect, because only estimates that came out large by chance could pass the threshold. *How to spot it:* a small sample, p just under 0.05, and an effect much bigger than expected. *Fix:* repeat the result in a new study with enough power.

## In Python

```python
from statsmodels.stats.power import TTestIndPower, FTestAnovaPower, GofChisquarePower
from scipy.stats import norm
import numpy as np

# Bulb example (one mean, one-sided z-test): power with 100 bulbs
mu0, muA, sigma, n, alpha = 1200, 1265, 300, 100, 0.05
se = sigma / np.sqrt(n)
power = 1 - norm.cdf(norm.ppf(1 - alpha) - (muA - mu0) / se)        # ≈ 0.70

# Bulbs needed for 90% power
n_req = ((norm.ppf(1 - alpha) + norm.ppf(0.90)) * sigma / (muA - mu0)) ** 2   # ≈ 182.4 → 183

# 1) t-test: d = 0.5
TTestIndPower().solve_power(effect_size=0.5, alpha=0.05, power=0.8)   # ≈ 63.8 → 64 per group
TTestIndPower().power(effect_size=0.5, nobs1=30, alpha=0.05)          # ≈ 0.48

# 2) ANOVA: means 70, 75, 80; sigma = 15
m = np.array([70, 75, 80])
f = np.sqrt(((m - m.mean())**2).mean()) / 15                          # ≈ 0.272
FTestAnovaPower().solve_power(effect_size=f, alpha=0.05, power=0.8, k_groups=3)  # ≈ 133 → 45 per group
FTestAnovaPower().power(effect_size=f, nobs=90, alpha=0.05, k_groups=3)          # ≈ 0.62

# 3) Chi-square: 10% vs 15%
w = np.sqrt(2 * 0.0125**2 / 0.0625 + 2 * 0.0125**2 / 0.4375)          # ≈ 0.076
GofChisquarePower().solve_power(effect_size=w, alpha=0.05, power=0.8, n_bins=2)  # ≈ 1374 → 687 per group
GofChisquarePower().power(effect_size=w, nobs=1000, alpha=0.05, n_bins=2)        # ≈ 0.67

# MDE: the smallest d caught with 80% power using 200 people per group
TTestIndPower().solve_power(nobs1=200, alpha=0.05, power=0.8)         # ≈ 0.28
```

## Test yourself

<details><summary><b>1. An A/B test gave p = 0.30, and the test had 25% power. Can you say "the new design has no effect"?</b></summary>

No. With 25% power, the test would have missed a real effect 3 times out of 4. This result does not mean "no effect"; it means "we cannot say anything with this data". Look at the confidence interval: it very likely contains both zero and effects large enough to matter.
</details>

<details><summary><b>2. If the effect you want to catch drops from d = 0.4 to d = 0.2, what happens to the sample needed?</b></summary>

It roughly quadruples, because $n$ is inversely proportional to $d^2$. d = 0.4 needs about 100 people per group, d = 0.2 about 394.
</details>

<details><summary><b>3. You have 200 people per group and cannot collect more. Is power analysis still useful?</b></summary>

Yes, the other way round. With α = 0.05 and 80% power, 200 per group reliably catches effects of at least d ≈ 0.28 (the MDE). If the effect you expect is smaller, knowing this before the test saves you from a wasted experiment.
</details>

## First, a story: the smoke alarm

There is a smoke alarm in your home. Its only job is to make one decision: **ring or stay silent**. You can see right away that this decision can go wrong in two ways:

- Some smoke while cooking, no fire, but the alarm rings. **A false alarm.**
- There really is a fire, but the alarm stays silent. **A missed fire.**

A hypothesis test is exactly such an alarm. The assumption "nothing is going on" is called the **null hypothesis ($H_0$)**. The test either **rejects** it (the alarm rings) or fails to reject it (the alarm stays silent).

<!-- fig:smoke -->

Two of the four boxes are correct decisions, two are errors. Their names:

- **Type I error (false positive):** rejecting $H_0$ when it is true. Its probability is **α (the significance level)**. **We choose** α before the test, usually 5%.
- **Type II error (false negative):** failing to reject $H_0$ when it is false. Its probability is **β**.
- **Power = 1 − β:** the probability of catching something that is really there. A good alarm has high power.

> Which error is worse? It depends. In cancer screening, missing the disease (Type II) is very costly, so the test is kept sensitive. In a spam filter, sending an important email to spam (Type I) is more annoying, so the filter is kept cautious.

## Why can't we make both zero?

Make the alarm very sensitive and it rings every time you make toast (α grows). Make it very insensitive and it misses a real fire (β grows). There is one dial, and it trades one error against the other.

In statistics that dial is the **critical value**. Take an example: a factory says its bulbs last 1200 hours on average ($H_0: \mu = 1200$). We take 100 bulbs from a new batch and look at their average ($\bar{x}$). If $\bar{x}$ passes the critical value, we will say "the new bulbs last longer".

The three charts below show the same situation with only α changed. The **blue curve** shows where $\bar{x}$ can land if $H_0$ is true; the **pink curve** shows where it can land if the true average is 1265 hours.

<!-- fig:mult-alpha -->

Shrinking α (making the alarm less sensitive) shrinks the blue area but grows the pink one, the chance of missing. Try it yourself now: move the sliders and watch the areas change.

<!-- sim -->

## Shrinking both: more data

The only clean way to keep α fixed and shrink β is to **pull the two curves apart**. Their width is set by the **standard error**:

$$SE = \frac{\sigma}{\sqrt{n}}$$

- $\sigma$: the standard deviation of single measurements (e.g. bulb life); $n$: the number of bulbs measured.

Measure more bulbs ($n$ grows) and the curves get narrower, so they overlap less:

<!-- fig:mult-n -->

Everything that increases power either pulls the curves apart or moves the critical value:

| What changes | Power | Intuition |
|---|---|---|
| Sample size $n$ grows | ↑ | Curves narrow and overlap less |
| Noise ($\sigma$) drops | ↑ | Same reason |
| True difference (effect size) grows | ↑ | The curve centres move apart |
| α grows | ↑ | The alarm gets more sensitive, but false alarms rise too |
| One-tailed test in the right direction | ↑ | All attention goes to one side |

## A little math

The critical value leaves an area of α in the right tail of the $H_0$ curve ($z_{1-\alpha}$ is that point of the standard normal distribution; 1.645 for α = 0.05):

$$c = \mu_0 + z_{1-\alpha}\cdot SE$$

- $c$: the critical value; above it $H_0$ is rejected; $\mu_0$: the mean claimed by $H_0$; $SE$: the standard error.

β is the area of the pink curve to the left of $c$ ($\Phi$ is the standard normal CDF):

$$\beta = \Phi\!\left(\frac{c-\mu_A}{SE}\right) \qquad \text{power} = 1-\beta$$

- $\mu_A$: the true mean (under $H_1$); $\beta$: the Type II error, the probability of missing a real difference; power: the probability of catching it.

The **sample size** needed for a chosen power (one-tailed z-test):

$$n = \left(\frac{(z_{1-\alpha}+z_{1-\beta})\,\sigma}{\mu_A-\mu_0}\right)^2$$

- $z_{1-\alpha}$, $z_{1-\beta}$: the standard normal values for α and β (1.645 for α = 0.05; 1.282 for 90% power).
- $\mu_A - \mu_0$: the difference we want to catch; $\sigma$: the standard deviation of the measurements.

**Worked example.** $\mu_0 = 1200$, $\sigma = 300$, $n = 100$, true average $\mu_A = 1265$, α = 0.05.

1. $SE = 300/\sqrt{100} = 30$
2. $c = 1200 + 1.645 \cdot 30 = 1249.3$
3. $\beta = \Phi\big((1249.3-1265)/30\big) = \Phi(-0.52) \approx 0.30$, power $\approx 0.70$

So even if the new bulbs really are better, this test misses it in 3 out of every 10 tries. To raise power to 90%:

$$n = \left(\frac{(1.645+1.282)\cdot 300}{65}\right)^2 \approx 183 \text{ bulbs}$$

```python
from scipy.stats import norm

mu0, muA, sigma, n, alpha = 1200, 1265, 300, 100, 0.05
se = sigma / n**0.5
c = mu0 + norm.ppf(1 - alpha) * se        # critical value ≈ 1249.3
power = 1 - norm.cdf((c - muA) / se)      # ≈ 0.70

# n needed for 90% power
z_a, z_b = norm.ppf(1 - alpha), norm.ppf(0.90)
n_req = ((z_a + z_b) * sigma / (muA - mu0)) ** 2   # ≈ 182.4 → 183
```

## Power for the t-test, ANOVA and chi-square

The light bulb example above compared one mean with a known value. In everyday work three other cases come up more often: comparing two groups (t-test), comparing three or more groups (ANOVA) and comparing proportions (chi-square). The logic is the same in all three:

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

```python
from statsmodels.stats.power import TTestIndPower, FTestAnovaPower, GofChisquarePower
import numpy as np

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
```

## Common mistakes

- **"We couldn't reject, so there is no difference."** No. A low-power test misses real differences too. A silent alarm does not prove there is no fire.
- **Changing α after looking at the data.** α is chosen before seeing the data. Moving it later breaks the false alarm rate.
- **Computing power after the test (post-hoc power).** It adds nothing new. Power analysis is done before the test, for the smallest difference you want to catch.
- **Treating everything as important with a huge $n$.** With millions of observations even tiny differences become significant. Look at the size of the difference (the effect size) too.

## Test yourself

<details><summary><b>1. What happens to β if you lower α from 5% to 1%?</b></summary>

β rises and power falls. The alarm is less sensitive, so it misses real differences more often. Try it with the α slider.
</details>

<details><summary><b>2. If the difference you want to catch halves, how many times more data do you need for the same power?</b></summary>

Four times. The difference sits in the denominator and is squared: halving it quadruples $n$.
</details>

<details><summary><b>3. What happens if the true average is 1180 and you run a one-tailed test for "μ > 1200"?</b></summary>

Power stays even below α. The test only looks to the right and cannot see a difference in the other direction.
</details>

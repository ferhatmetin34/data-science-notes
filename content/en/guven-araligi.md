## Why this topic?

An estimate alone is a half-answer. "Average basket value: 35 TL" sounds precise, but is it 35 ± 0.1 or 35 ± 20? A **confidence interval (CI)** gives the other half: a range of plausible values for the parameter, built so that the method catches the truth a known share of the time (e.g. 95%).

It is the most useful single tool of inferential statistics: it shows the estimate, its precision and (as we'll see) the result of a hypothesis test, all at once.

> **In real life:** A weather forecast says "tomorrow 24°C" vs "tomorrow between 21 and 27°C". The second is more honest and more useful: you know whether to bring a jacket. Election polls do the same: "party A: 38%, margin of error ±3 points" is a confidence interval of 35% to 41%.

## The idea: a net, not a spear

Throwing a spear at a fish you can't see clearly (a point estimate) almost always misses by a bit. Throwing a **net** (an interval) catches it most of the time. The wider the net, the more often you catch, but the less you know about where exactly the fish is.

$$\text{CI} = \text{estimate} \pm \underbrace{\text{critical value} \times SE}_{\text{margin of error}}$$

For a mean:
$$\bar{x} \pm z^{*}\frac{\sigma}{\sqrt{n}} \quad (\sigma \text{ known}) \qquad\qquad \bar{x} \pm t^{*}_{n-1}\frac{s}{\sqrt{n}} \quad (\sigma \text{ unknown, the usual case})$$

- $\bar{x}$: the sample mean; $n$: the sample size; $\sigma$: the population standard deviation; $s$: the standard deviation computed from the sample.
- $z^{*}$: the critical value from the standard normal (1.96 for 95%); $t^{*}_{n-1}$: the critical value from the t distribution with $n - 1$ degrees of freedom.

| Confidence level | $z^{*}$ | Meaning |
|---|---|---|
| 90% | 1.645 | Narrower net, misses 1 in 10 |
| 95% | 1.96 | The usual default |
| 99% | 2.576 | Wider net, misses 1 in 100 |

Where does 1.96 come from? 95% of a standard normal lies between −1.96 and +1.96. By the CLT, $\bar x$ is approximately normal around μ with spread SE, so 95% of the time $\bar x$ lands within 1.96 SE of μ, which is the same as saying μ lies within 1.96 SE of $\bar x$.

**The interval gets wider when:** the data is more spread out (bigger σ), the sample is smaller (smaller n), or you want more confidence (bigger z*). Only n is usually in your hands, and the width shrinks like $1/\sqrt{n}$: halving it takes 4 times the data.

## What "95% confident" means (and doesn't)

<!-- sim:cicover -->

**Correct:** If we repeated the whole study many times and built an interval each time, about 95% of those intervals would contain the true μ. The 95% is a property of the **method**.

**Wrong:** "There is a 95% probability that μ is between 33.55 and 36.45." Once the interval is computed, μ is either in it or not; μ is a fixed number, not a random one. (A statement like that is exactly what a Bayesian **credible interval** gives; next topic.)

Which of these statements about a 95% CI of [33.55, 36.45] are right?

| Statement | Right? |
|---|---|
| 95% of customers spend between 33.55 and 36.45 TL | **No.** That's about individuals (SD), not the mean |
| If we repeated the sampling, 95% of sample means would fall in [33.55, 36.45] | **No.** The next interval would be centered somewhere else |
| The method that produced this interval catches the true mean 95% of the time | **Yes** |
| Values in the interval are plausible for μ; a hypothesis like μ = 40 is not supported by the data | **Yes** (and that's the link to hypothesis tests) |
| A 99% interval from the same data would be narrower | **No.** More confidence means a wider net |

> **In real life:** A factory checks that a machine fills bottles with 500 ml on average. A 95% CI of [497.2, 499.1] ml doesn't contain 500: the machine is underfilling on average, and the interval says by how much (between about 1 and 3 ml). A CI of [498.5, 501.8] contains 500: no evidence of a problem, but it can't rule out underfilling by up to 1.5 ml.

## z or t?

<!-- fig:tdist -->

In practice σ is almost never known, so we plug in s. That adds a second source of uncertainty (s itself varies from sample to sample), and with small n it matters. The **t-distribution** corrects for it with heavier tails. It has one parameter, the **degrees of freedom** df = n − 1, and becomes the normal as df grows.

```mermaid
flowchart TD
    A{Is σ known?} -- Yes --> B{Normal data or n ≥ 30?}
    B -- Yes --> Z[z interval]
    B -- No --> N[Bootstrap / nonparametric]
    A -- No --> C{Normal-ish data or n ≥ 30?}
    C -- Yes --> T[t interval]
    C -- No --> N
```

Rule of thumb: **always use t for means** when you estimate σ with s. For large n it's practically the same as z, and for small n it's the correct one. In the simulation above, set n = 5 and "z with s": the catch rate drops to about 88% instead of 95%.

## Worked examples

**1. Mean, σ known.** 90 customers spend on average 35 TL; from long history σ = 7 TL.
SE = $7/\sqrt{90}$ = 0.738. Margin = 1.96 × 0.738 = **1.45**. 95% CI: **[33.55, 36.45] TL**.

**2. Mean, σ unknown (t).** 12 phone batteries last on average 9.4 hours, s = 1.1 hours.
SE = $1.1/\sqrt{12}$ = 0.318. df = 11, $t^{*}$ = 2.201 (not 1.96). Margin = 2.201 × 0.318 = **0.70**. 95% CI: **[8.70, 10.10] hours**. The ad says "10 hours": 10 is just inside the interval, so the data can't rule it out, but most plausible values are below it.

**3. Proportion.** 120 of 400 surveyed users want a dark mode: $\hat p$ = 0.30.
SE = $\sqrt{0.3 \times 0.7 / 400}$ = 0.0229. Margin = 1.96 × 0.0229 = **0.045**. 95% CI: **[25.5%, 34.5%]**.

**4. Difference (A/B test).** Conversion 5.0% (A) vs 6.0% (B), 4,000 users each. From the previous topic, SE of the difference = 0.0051.
95% CI of B − A: 0.010 ± 1.96 × 0.0051 = **[0.00, 2.00] points**. The interval touches 0: "B is better" is borderline, and the true lift could be anywhere from nothing to 2 points. This says much more than "p ≈ 0.05".

**5. Planning n.** We want the average basket value to within ±1 TL (95%), σ ≈ 7.
$n = \left(\frac{z^{*}\sigma}{E}\right)^2 = \left(\frac{1.96 \times 7}{1}\right)^2 = 188.2$ → **189 customers**. For ±0.5 TL: 4 times as many, 753.

## CI and hypothesis tests: two sides of one coin

A 95% CI contains exactly those values $\mu_0$ that a two-sided test at α = 0.05 would **not** reject.
- CI for B − A is [0.4, 2.1] points: doesn't contain 0, so "no difference" is rejected at 5%.
- CI is [−0.3, 1.8]: contains 0, so not rejected. But also look at the upper end: an effect of 1.8 points is still plausible. "Not significant" is not "no effect".

That's why many statisticians prefer reporting CIs over bare p-values: they show **how big** the effect might be, not just whether it's zero.

## Where it shows up in ML

| Place | Interval |
|---|---|
| Test-set accuracy | 870 correct out of 1,000: 0.87 ± 1.96 × $\sqrt{0.87 \times 0.13/1000}$ = **[0.849, 0.891]**. A rival at 0.88 is not clearly better |
| Comparing two models | CI of the **paired** difference on the same test rows (McNemar or bootstrap), not two separate CIs |
| Regression coefficients | `conf_int()` in statsmodels: does the effect of a feature plausibly include 0? |
| Predictions | **Confidence interval** for the average y at x vs **prediction interval** for one new y at x (much wider) |
| A/B tests and uplift | CI of the lift in percentage points, used for the business decision |
| Metrics like AUC, F1, median latency | No simple formula: **bootstrap** CI (topic after next) |

> **In real life:** A house-price model predicts 3.2 M TL for a flat. The **confidence interval** [3.1, 3.3] M is about the average price of all such flats. The **prediction interval** [2.5, 3.9] M is about this one flat. Telling the seller "3.1 to 3.3" would be overconfident.

## Problems and how to fix them

**1. Treating a CI as a range for individuals.**
- *Detect:* a narrow interval is used to say what a single customer, house or delivery will do.
- *Fix:* for individuals use a **prediction interval**, ≈ $\bar x \pm t^{*} s\sqrt{1 + 1/n}$; it doesn't shrink to 0 as n grows.
- *Example:* batteries: CI for the mean [8.70, 10.10] h, prediction interval for one battery 9.4 ± 2.201 × 1.1 × $\sqrt{1 + 1/12}$ = **[6.88, 11.92] h**.

**2. Using z with s at small n.**
- *Detect:* n < 30, σ estimated, and 1.96 in the formula.
- *Fix:* use $t^{*}_{n-1}$ (`stats.t.ppf`). See the simulation: n = 5, z gives ~88% coverage.

**3. The Wald interval for proportions near 0 or 1 or with small n.**
- *Detect:* $\hat p$ = 0 or 1 gives a zero-width interval; or the interval goes below 0 / above 1.
- *Fix:* use the **Wilson** (or Agresti–Coull, Clopper–Pearson) interval.
- *Example:* 2 defects in 20: Wald gives [−3.1%, 23.1%] (impossible negative), Wilson gives **[2.8%, 30.1%]**. 0 of 20: Wald [0, 0], Wilson [0, 16.1%].

**4. Rows that are not independent.**
- *Detect:* many rows per user, store, day or session; time series.
- *Fix:* cluster-robust SE, aggregate per cluster first, or a block/cluster bootstrap. The CI will widen.

**5. Strongly skewed data and small n.**
- *Detect:* long right tail (income, revenue per user, latency), n in the tens; in the simulation, "very skewed" with n = 8 gives under 90% coverage.
- *Fix:* bigger n, a log transform (then a CI for the geometric mean), or a bootstrap CI.

**6. Comparing groups by checking whether their CIs overlap.**
- *Detect:* "the intervals overlap, so there's no difference".
- *Fix:* build the CI of the **difference**. Two 95% CIs can overlap a bit while the difference is still significant.

## Python

```python
import numpy as np
from scipy import stats

# t interval for a mean
x = np.array([9.1, 10.2, 8.7, 9.9, 9.4, 8.1, 10.8, 9.6, 8.9, 9.3, 10.1, 8.7])
m, se = x.mean(), stats.sem(x)
print(stats.t.interval(0.95, df=len(x) - 1, loc=m, scale=se))
print(stats.t.ppf(0.975, df=11))                        # 2.201

# Proportion: Wald vs Wilson
from statsmodels.stats.proportion import proportion_confint
print(proportion_confint(2, 20, alpha=0.05, method="normal"))   # Wald
print(proportion_confint(2, 20, alpha=0.05, method="wilson"))   # better

# Difference of two proportions (A/B)
p1, n1, p2, n2 = 200 / 4000, 4000, 240 / 4000, 4000
d = p2 - p1
se = np.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
print(d - 1.96 * se, d + 1.96 * se)

# Regression: CIs for coefficients, confidence vs prediction intervals
import statsmodels.api as sm
rng = np.random.default_rng(0)
area = rng.uniform(50, 200, 100)
price = 0.5 + 0.02 * area + rng.normal(0, 0.4, 100)
fit = sm.OLS(price, sm.add_constant(area)).fit()
print(fit.conf_int(alpha=0.05))
pred = fit.get_prediction(np.array([[1, 120]])).summary_frame(alpha=0.05)
print(pred[["mean_ci_lower", "mean_ci_upper", "obs_ci_lower", "obs_ci_upper"]])
```

## Common mistakes

- **"95% probability that μ is in this interval."** The 95% belongs to the procedure. (For that statement, use a Bayesian credible interval.)
- **Confusing the CI of the mean with the range of the data.**
- **Using 1.96 with small samples** when σ is estimated.
- **Calling an interval that includes 0 "proof of no effect".** Look at how far it extends.
- **Building many CIs and highlighting the one that excludes 0.** With 20 intervals at 95%, about one misses by chance.

## Test yourself

<details><summary><b>1. A 95% CI for the average delivery time is [3.6, 4.0] days. Your manager concludes: "95% of our deliveries take 3.6 to 4.0 days". What's wrong, and what would you show instead?</b></summary>

The CI is about the **average** delivery time, not individual deliveries. Individual deliveries spread much more (e.g. SD 1.4 days). To describe individual deliveries, show percentiles (e.g. 90% of deliveries take between 2 and 6 days) or a prediction interval.
</details>

<details><summary><b>2. A survey of 100 people gives a 95% CI of [41%, 59%]. How many people do you need for a margin of ±3 points? What happens to the width at 99%?</b></summary>

Current margin ±9 points with n = 100. Margin ∝ $1/\sqrt{n}$: to go from 9 to 3 (3 times smaller) you need $3^2 = 9$ times the data, **900 people**. At 99%, the critical value goes from 1.96 to 2.576, so the interval becomes about 31% wider.
</details>

<details><summary><b>3. Model A scores 0.870 accuracy, model B 0.882 on the same 1,000 test rows. Their separate 95% CIs overlap a lot. Can you conclude they're equally good?</b></summary>

No. Separate CIs ignore that both models are evaluated on the **same** rows, so their errors are correlated. Look at the rows where they disagree (McNemar's test) or bootstrap the **paired difference** in accuracy. If, say, B fixes 30 of A's errors and breaks only 18 correct rows, the difference can be clearer than the overlapping intervals suggest. And even then, 1.2 points may or may not matter for the business.
</details>

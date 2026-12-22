## Why this topic?

Every test on the previous pages answers "is this difference real?". An **A/B test** goes one step further: we **create** the difference ourselves, under control, so we can say what **causes** what. Show half of the users the old page (A, the **control**) and half the new page (B, the **variant**), **assign them at random**, and compare. Because only chance decides who sees what, the two groups are alike in everything else (age, device, mood, time of day), so a difference in the outcome can be put down to the change itself.

This page covers the whole process: designing the test, choosing metrics, computing the **sample size**, analysing the result, and the classic traps: **peeking**, **sample ratio mismatch**, novelty effects, many metrics, and statistical vs practical significance.

> **In real life:** A bakery wants to know whether a new sign brings in more customers. If it puts the sign up in December and sales rise, was it the sign or Christmas? If it flips a coin each morning to decide whether the sign goes out, after a few weeks it can compare "sign days" with "no-sign days" fairly. Christmas affects both kinds of day. That coin is randomization.

## The process

```mermaid
flowchart LR
    H[Hypothesis and metric] --> P[Sample size and duration]
    P --> R{Random assignment}
    R -- 50% --> A[Control A]
    R -- 50% --> B[Variant B]
    A --> C[Checks: SRM, guardrails]
    B --> C
    C --> D[Analysis: effect, CI, p]
    D --> E[Decision]
```

1. **Hypothesis:** "Showing the delivery date on the product page will raise conversion, because users are unsure when the item will arrive."
2. **Metrics**, decided **before** the test:
   - **Primary metric** (also called the OEC, overall evaluation criterion): the one number the decision is based on. For example, conversion rate.
   - **Guardrail metrics**: things that must not get worse, such as page load time, returns or unsubscribes.
   - **Secondary metrics**: help explain *why*, without driving the decision.
3. **Randomization unit:** usually the **user** (not the page view), so the same person always sees the same version.
4. **Sample size and duration:** computed in advance (below), in whole weeks.
5. **Run, check, analyse, decide.**

| Metric | Formula | Typical test | Example |
|---|---|---|---|
| Conversion rate | buyers / visitors | Two-proportion z-test | 10.0% vs 11.0% |
| CTR | clicks / impressions | Two-proportion z-test (if randomized by impression) or the delta method | Banner A 0.75% vs B 0.56% |
| Revenue per user | total revenue / users | Welch t-test, bootstrap (heavy tails) | €4.10 vs €4.35 |
| Average order value | revenue / orders | **Ratio metric**: delta method or bootstrap | €52 vs €49 |
| CPA | cost / conversions | Bootstrap | €40 per TV sold |
| Retention | users active on day 7 / users | Two-proportion z-test | 31% vs 33% |

## Sample size: decide before you start

Four inputs determine how many users you need:

- **Baseline rate** $p_0$: today's conversion.
- **MDE** (minimum detectable effect): the smallest improvement that would be **worth acting on**. A smaller MDE needs far more users.
- **α:** the false positive rate you accept, usually 0.05.
- **Power** $1 - \beta$: the chance of detecting the MDE if it's real, usually 0.80.

For two proportions, per group:

$$n \approx \frac{(z_{1-\alpha/2} + z_{1-\beta})^2 \, \big[p_0(1-p_0) + p_1(1-p_1)\big]}{(p_1 - p_0)^2}$$

- $n$: the users needed per group; $p_0$: the current (baseline) rate; $p_1$: the new rate we want to detect; $p_1 - p_0$: the MDE (minimum detectable effect).
- $z_{1-\alpha/2}$: the critical value for a two-sided test (1.96 at α = 0.05); $z_{1-\beta}$: the value for the desired power (0.84 at 80%).

The key part is the denominator: **halving the MDE quadruples n**.

**Worked example.** Baseline 10%. We want to detect an increase to 11% (+1 point, a 10% relative lift), with α = 0.05 and power 0.80:

$$n \approx \frac{(1.96 + 0.84)^2 (0.10 \times 0.90 + 0.11 \times 0.89)}{0.01^2} = \frac{7.85 \times 0.188}{0.0001} \approx \textbf{14,750 per group}$$

| Lift to detect | Users per group |
|---|---|
| 10% → 12% (+20%) | about 3,840 |
| 10% → 11% (+10%) | about 14,750 |
| 10% → 10.5% (+5%) | about 57,760 |

With 5,000 visitors a day, 2 × 14,750 = 29,500 users take 6 days, so run it for **one full week**. Detecting +5% would take about 23 days, so run 4 weeks or accept a larger MDE.

<!-- sim:abplan -->

> **In real life:** Planning a test is like choosing a magnifying glass. To see whether a coin has a scratch, a cheap one is enough. To see a hair-thin crack you need a microscope (lots of users). Deciding the MDE first means deciding how small a crack you care about.

## Worked example: analysing the result

The test ran for one week with 14,750 users in each group.

| | Users | Buyers | Conversion |
|---|---|---|---|
| A (control) | 14,750 | 1,470 | 9.97% |
| B (delivery date shown) | 14,750 | 1,625 | 11.02% |

- **Check first: sample ratio mismatch (SRM).** Planned 50 / 50, got 14,750 / 14,750. Fine (see the next section).
- $H_0$: $p_B = p_A$, showing the delivery date doesn't change conversion. $H_1$: $p_B \ne p_A$.
- **Test statistic:** pooled rate $\hat p = 3{,}095 / 29{,}500 = 0.1049$; $z = \dfrac{0.1102 - 0.0997}{\sqrt{0.1049 \times 0.8951 \times (2/14{,}750)}} = $ **2.94**.
- **p-value:** **0.003**.
- **Effect size and CI:** difference **+1.05 points** (95% CI **+0.35 to +1.75** points), a relative lift of **+10.5%**.
- **Decision:** reject $H_0$.
- **Conclusion:** "Showing the delivery date raises conversion by about 1 point (plausibly between 0.35 and 1.75). Even the lower end of the CI is worth more than the feature costs, so ship it. Guardrails (load time, returns) didn't change."

> **In real life:** Report the **CI**, not just "significant". A manager can act on "+1.05 points, at least +0.35" directly. "p = 0.003" doesn't say how much money is on the table.

## Statistical vs practical significance

Four combinations of CI and MDE, each with a decision:

| Result | What the CI looks like | Decision | Example |
|---|---|---|---|
| Significant **and** important | The whole CI is above 0, and above or near the MDE | Ship | +1.05 points, CI +0.35 to +1.75, MDE 1 point |
| Significant but **too small to matter** | The CI is above 0 but entirely below the MDE | Usually don't bother (costs, complexity) | 2 million users, +0.1 point, CI +0.04 to +0.16 |
| Not significant, CI **narrow around 0** | The CI excludes any effect that matters | Real evidence of "no meaningful effect" | CI −0.2 to +0.3 points with an MDE of 1 point |
| Not significant, CI **wide** | The CI includes 0 **and** big effects | Inconclusive: the test was too small | CI −0.8 to +2.5 points |

The last row is the most misread result in A/B testing: "not significant" is **not** "no effect" when the test simply didn't have the power.

## Trap 1: peeking

Checking the dashboard every day and **stopping as soon as p < 0.05** feels efficient. But the p-value wanders randomly while data comes in, and with enough looks it will dip below 0.05 at some point even when nothing is going on. With daily looks over 30 days, the false positive rate becomes about **25–30% instead of 5%**.

<!-- fig:peeking -->

**Detect:** the test was stopped on a day that wasn't planned, "because it became significant".
**Fix**, each with an example:

| Fix | How | Example |
|---|---|---|
| **Fixed horizon** | Decide n in advance, look at the result once | "We analyse on Monday after 2 full weeks, not before" |
| **Sequential testing** (group sequential, alpha spending such as O'Brien-Fleming) | Planned interim looks with stricter thresholds early | Daily look allowed, but early stopping needs z > 4 or so |
| **Always-valid inference** (mSPRT, confidence sequences) | p-values / CIs that stay valid however often you look | Many experimentation platforms use this |
| **Bayesian with a decision rule** | Expected loss below a threshold (see the Bayesian inference topic) | Stop when the expected loss of choosing B is below 0.01 points |

## Trap 2: sample ratio mismatch (SRM)

If you planned a 50 / 50 split but got 50,421 vs 49,123 users, something is broken: a bug in the assignment, a redirect that drops some users of one variant, bots filtered differently. The groups are then no longer comparable, and **the result can't be trusted**, whatever it says.

- $H_0$: the split is 50 / 50 as planned. $H_1$: it isn't.
- Chi-square goodness of fit: expected 49,772 each. $\chi^2$ = **16.9**, df = 1, p = **0.00004**.
- **Decision:** reject. **Conclusion:** "Stop and find the bug before looking at any metric."

A 1.3% imbalance looks harmless, but with 100,000 users it's far beyond chance. Run this check automatically on every test.

## Other traps, each with detection and a fix

**3. Novelty and primacy effects.**
- *Detect:* the effect is big in the first days and shrinks (novelty: people click on anything new), or starts negative and improves (primacy: users need to get used to it). Plot the daily effect.
- *Fix:* run longer; analyse only new users, or exclude the first days.
- *Example:* a redesigned menu gets 20% more clicks on day 1 and 2% more by day 14.

**4. Many metrics and segments.**
- *Detect:* 30 metrics × 10 segments, and the report highlights "+8% for iPad users in Germany".
- *Fix:* one primary metric decided in advance; correct the rest (BH, see the ANOVA topic); treat segment findings as hypotheses for the next test.

**5. Heavy-tailed metrics (revenue).**
- *Detect:* a few huge orders dominate; the result flips when one customer is removed.
- *Fix:* winsorize (cap at, say, the 99th percentile), bootstrap CIs, or test conversion and order value separately.

**6. Ratio metrics where the unit of analysis ≠ the randomization unit.**
- *Detect:* randomized by user, but the metric is per page view (CTR) or per order (average order value). One user's views are correlated.
- *Fix:* the **delta method** or a bootstrap **over users**. A naive per-view test gives CIs that are too narrow.

**7. Interference (network effects).**
- *Detect:* users in A and B interact: a marketplace (B buyers take stock that A buyers would have bought), a social network, ride-sharing drivers.
- *Fix:* randomize by **cluster** (city, time slot, friend group), or use switchback designs.

**8. Too little traffic for the MDE.**
- *Detect:* the planner says 6 months.
- *Fix:* test bolder changes, use a more sensitive metric (add-to-cart instead of purchase), or reduce variance with **CUPED**.

## Variance reduction: CUPED

Users differ a lot: some buy every week, some never. That between-user noise hides small effects. **CUPED** (Controlled-experiment Using Pre-Experiment Data) removes part of it using each user's behaviour **before** the test, which the variant can't have affected:

$$Y^{\text{cuped}} = Y - \theta\,(X - \bar X), \qquad \theta = \frac{\text{cov}(X, Y)}{\text{var}(X)}$$

Here $X$ is the same metric measured in the weeks before the test. The variance drops by the factor $1 - \rho^2$, where $\rho$ is the correlation between $X$ and $Y$.

**Example:** spending before and during the test is correlated with ρ = 0.7. Then the variance shrinks to 1 − 0.49 = **51%**: the same test needs about **half the users**, or detects smaller effects with the same users.

> **In real life:** To see whether a training programme makes runners faster, compare each runner's time **after** with their own time **before**, instead of comparing raw times of two groups. The differences between fast and slow runners cancel out. CUPED does the same with pre-test data, while keeping the randomized comparison.

## Beyond A/B

Each with an example of when to use it:

| Method | When | Example |
|---|---|---|
| **A/B/n** | Several variants at once | 4 headlines: chi-square / ANOVA, then Dunnett vs control |
| **Multi-armed bandits** (Thompson sampling, UCB) | You care about earning **during** the test more than about a clean estimate | Headline for a news article that's only relevant for 1 day |
| **Interleaving** | Comparing two ranking models with few users | Search results mixed from both rankers; whose results get clicked? |
| **Switchback** | Interference between users | A delivery-pricing algorithm switched on and off by hour and city |
| **Quasi-experiments** (diff-in-diff, synthetic control) | Randomization impossible | A price change in one country (see the causal inference part) |

## Where it shows up in ML

- **Online evaluation of models:** offline metrics (AUC, NDCG) often don't translate into business impact. A new recommender ships only after an A/B test shows more engagement or revenue.
- **Shadow mode → canary → A/B:** run the new model without showing its output, then show it to 1% of users (watch the guardrails), then run a full A/B test.
- **Bandits and reinforcement learning** for personalization: continuous experimentation.
- **Uplift modeling:** use A/B test data to learn **who** responds to the treatment (see the causal inference part).
- **Feedback loops:** a model trained on data shaped by the old model; A/B tests give clean data to break the loop.

## Python

```python
import numpy as np
from scipy import stats
from statsmodels.stats.proportion import proportions_ztest, proportion_effectsize, confint_proportions_2indep
from statsmodels.stats.power import NormalIndPower

# 1) Sample size: 10% -> 11%, alpha 0.05, power 0.8
h = proportion_effectsize(0.11, 0.10)
print(NormalIndPower().solve_power(h, alpha=0.05, power=0.8))    # ~14,750 per group

# 2) SRM check
print(stats.chisquare([50421, 49123]))                           # p = 0.00004: stop!

# 3) Analysis
z, p = proportions_ztest([1625, 1470], [14750, 14750])
print(z, p)                                                      # 2.94, 0.003
print(confint_proportions_2indep(1625, 14750, 1470, 14750))      # CI for p_B - p_A

# 4) CUPED
def cuped(y, x):
    theta = np.cov(x, y)[0, 1] / np.var(x, ddof=1)
    return y - theta * (x - x.mean())
# y_adj = cuped(revenue_during, revenue_before); then Welch t-test on y_adj by group

# 5) Revenue per user with a bootstrap CI (heavy tails)
def boot_diff(a, b, R=10000, rng=np.random.default_rng(0)):
    d = [rng.choice(b, len(b)).mean() - rng.choice(a, len(a)).mean() for _ in range(R)]
    return np.percentile(d, [2.5, 97.5])
```

## Common mistakes

- **No sample size plan**, so "not significant" can't be interpreted.
- **Peeking and stopping early** at the first p < 0.05.
- **Ignoring SRM.**
- **Randomizing by page view** while the user sees both versions.
- **Running less than a full week**, so weekday and weekend users are mixed differently.
- **Reporting only p**, without the effect and its CI, or **calling a wide, non-significant CI "no effect"**.
- **Fishing in segments and metrics** after the fact.

## Test yourself

<details><summary><b>1. A test reached p = 0.04 on day 3 of a planned 14 days, and the PM wants to ship now. What do you say?</b></summary>

Early stopping on a p-value inflates false positives, and the first days are also most affected by novelty effects and by which kinds of users happen to come early in the week. Unless the test was designed with a sequential boundary that allows stopping, let it run the planned 14 days. If waiting is costly, agree on a proper sequential method for future tests.
</details>

<details><summary><b>2. B's conversion is 5.30% vs A's 5.25% with 3 million users per group, p = 0.006. Ship?</b></summary>

It's statistically significant but tiny: +0.05 points (about +1% relative). Compare the CI with the MDE you set and with the cost of maintaining B. If the lower end of the CI is worth less than the engineering cost, don't ship, or ship only if B is free and has no downside on guardrails.
</details>

<details><summary><b>3. The new recommender gets a 15% higher CTR in the A/B test, but revenue per user doesn't change. What might be going on?</b></summary>

Several possibilities: it recommends cheaper or click-bait items that get clicks but not purchases; clicks shifted from one place to another (cannibalization) without new buying; or a novelty effect. Check revenue and conversion as the primary metric, look at what is being clicked, plot the effect over time, and treat CTR as a secondary metric.
</details>

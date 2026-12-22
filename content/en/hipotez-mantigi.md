## Why this topic?

Every A/B test, every "is this feature important?", every "did the new model really improve?" is a **hypothesis test** underneath. And the number almost every test produces, the **p-value**, is one of the most used and most misunderstood numbers in science and business. Entire fields have had to re-check their results because of how it was used.

This topic builds the logic step by step, says in one plain sentence what a p-value is, lists what it is **not**, and explains the debate around it, so you can use it without being fooled by it.

> **In real life:** A court trial is a hypothesis test. The starting assumption is "innocent" ($H_0$). The prosecutor brings evidence. If the evidence would be very unlikely for an innocent person, the verdict is "guilty" (reject $H_0$). If not, the verdict is "not guilty", which is **not** the same as "proven innocent". Lack of evidence is not evidence of innocence.

## The five steps

1. **State the hypotheses.** $H_0$ (null): "nothing is going on", no difference, no effect. $H_1$ (alternative): what you suspect.
2. **Choose a test statistic**: a number that measures how far the data is from what $H_0$ predicts (a z, t, χ², a difference in means...).
3. **Fix α before seeing the data** (usually 0.05): how often you accept being fooled when $H_0$ is true.
4. **Compute the p-value**: how surprising the data is if $H_0$ is true.
5. **Decide**: if $p \le \alpha$, reject $H_0$. Otherwise, **fail to reject** it. Then write the conclusion in plain words, with the size of the effect.

**Worked example (light bulbs).** A factory's bulbs last 1,200 hours on average (σ = 300). A new production line makes 100 bulbs with an average life of 1,265 hours. Better, or luck?

- $H_0$: the new line is no better: $\mu = 1200$. $H_1$: it lasts longer: $\mu > 1200$ (one-sided).
- Test statistic: $z = \dfrac{1265 - 1200}{300/\sqrt{100}} = \dfrac{65}{30} = 2.17$.
- p-value: $P(Z \ge 2.17) = $ **0.015**.
- Decision: 0.015 < 0.05, reject $H_0$.
- Conclusion: "If the new line were no better, an average this high would happen only 1.5% of the time. The data supports a longer life, about 65 hours more (95% CI roughly 6 to 124 hours)."

Three equivalent ways to reach the same decision: compare the statistic with the critical value (2.17 > 1.645), compare p with α, or check whether the confidence interval contains 1,200.

## What the p-value is, in one sentence

> **The p-value is the probability of getting data at least as extreme as yours, if $H_0$ were true.**

That's all. It's a measure of **surprise under $H_0$**. A small p says: "this data would be unusual in a world where nothing is going on".

<!-- fig:coinp -->

**Worked example (coin).** A friend's coin gives 15 heads in 20 flips.
- $H_0$: the coin is fair, p = 0.5. $H_1$: it isn't, p ≠ 0.5 (two-sided).
- Test statistic: the number of heads, 15.
- p-value: P(15 or more heads, or 5 or fewer) for a fair coin = **0.041**.
- Decision at α = 0.05: reject $H_0$.
- Conclusion: "A fair coin would give a result this lopsided only about 4% of the time. There's some evidence the coin is biased, but 20 flips is little data; flip it more before accusing your friend."

## What the p-value is NOT

| Common reading | Why it's wrong |
|---|---|
| "p = 0.03, so there's a 3% chance $H_0$ is true" | p is computed **assuming** $H_0$ is true; it can't be the probability of $H_0$. That needs a prior (Bayesian) |
| "p = 0.03, so there's a 97% chance the effect is real" | Same mistake, reversed |
| "p = 0.03, so the result is a fluke with 3% probability" | p is about data given $H_0$, not about this particular result being a fluke |
| "p = 0.001 means a bigger effect than p = 0.04" | p mixes effect size and sample size; a tiny effect with huge n gives a tiny p |
| "p = 0.20, so there's no effect" | It means the data can't distinguish the effect from noise; with small n, real effects often give large p |
| "p = 0.049 and p = 0.051 are opposite results" | They are practically identical evidence |
| "p < 0.05 means it matters" | Statistical significance ≠ practical importance |

**How often is a "significant" result a false alarm?** It depends on how many of the ideas you test are actually true. Suppose only 10% of tested ideas have a real effect, power is 80% and α = 0.05. Among 1,000 tests: 100 real effects → 80 detected; 900 null ideas → 45 false positives. So **45 of the 125 "significant" results (36%) are false**, even though everyone used p < 0.05 correctly.

## Effect size: Cohen's d

A p-value says **whether** you can tell an effect from noise. It doesn't say **how big** the effect is. For that you need an **effect size**. The most common one for comparing two means is **Cohen's d**.

**The problem it solves.** "The new delivery system is 3 minutes faster." Is that a lot? If delivery times usually vary by ±1 minute, 3 minutes is huge. If they vary by ±30 minutes, nobody will notice. A raw difference only makes sense next to the **spread** of the data. Cohen's d expresses the difference in units of standard deviation:

$$d = \frac{\bar x_{\text{new}} - \bar x_{\text{old}}}{s_{\text{pooled}}}, \qquad s_{\text{pooled}} = \sqrt{\frac{(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2}{n_1 + n_2 - 2}}$$

- $\bar x_{\text{new}}, \bar x_{\text{old}}$: the means of the two groups; $s_1, s_2$: their standard deviations; $n_1, n_2$: the group sizes.
- $s_{\text{pooled}}$: the shared standard deviation of the two groups; the larger group gets more weight.

"d = 0.5" means: the two group means are half a standard deviation apart. Because it has no units, you can compare effects across studies (minutes, points, euros, kilograms).

> **In real life:** Two shops both say "prices 10 units lower". In a shop where items cost about 20, that's a big cut; where items cost about 2,000, nobody notices. Cohen's d does the same thing: it judges a difference against the scale it lives on, which for d is the standard deviation.

**Worked example.** Delivery times (minutes) with the old and the new routing system, 5 deliveries each:

- Old: 34, 30, 38, 32, 36. Mean 34, SD 3.16.
- New: 31, 27, 35, 29, 33. Mean 31, SD 3.16.
- Difference: 34 − 31 = 3 minutes. Pooled SD: 3.16.
- $d = 3 / 3.16 = $ **0.95**: the new system is almost one standard deviation faster. That's a **large** effect.
- But the t-test gives t = 1.50, p = **0.17**: **not significant**. With only 5 deliveries per group, even a large effect can't be told apart from noise. The right conclusion is "promising, a large effect is plausible, but we need more data", not "no effect".

**How big is big?** A rough rule of thumb, each with an everyday example:

| d | Label | Overlap of the two groups | P(random "new" > random "old") | Everyday example |
|---|---|---|---|---|
| 0.2 | Small | 92% | 56% | A new font makes people stay on a page slightly longer: invisible to the eye, measurable over thousands of users |
| 0.5 | Medium | 80% | 64% | A good tutoring programme raises exam scores: a careful observer notices |
| 0.8 | Large | 69% | 71% | A new delivery system clearly shortens delivery times: everyone notices |
| 2.0 | Very large | 32% | 92% | Height of adult men vs adult women |

These labels are only a starting point. **Context decides**: a d of 0.1 on deaths in a large population is enormous, while a d of 0.8 on a meaningless metric can be worthless.

<!-- fig:cohend -->

**Cohen's d and the p-value are linked through n.** For two equal groups of size n, $t \approx d\sqrt{n/2}$. The same d gives a bigger t, and a smaller p, as n grows. That's why a huge study finds tiny effects "significant" and a tiny study misses big ones. The table shows how many people per group you need to detect each effect 80% of the time at α = 0.05: **d = 0.2: about 393**, **d = 0.5: about 64**, **d = 0.8: about 26**. The next topic (errors and power) builds on this.

**Variants you'll meet:**

| Effect size | Use for | Example |
|---|---|---|
| **Hedges' g** | Cohen's d corrected for small samples (multiply by about $1 - \frac{3}{4(n_1+n_2) - 9}$) | Studies with fewer than about 20 per group; meta-analyses |
| **$d_z$ (paired)** | Mean of the differences / SD of the differences | Before/after measurements on the same users |
| **Glass's Δ** | Divide by the **control** group's SD only | When the treatment also changes the spread |
| **Cohen's h** | Difference between two proportions | Conversion 10% vs 12% |
| **r, η², Cramér's V, odds ratio** | Correlation, ANOVA, categorical tables, logistic models | Covered in their own topics |

## The p-value simulator

<!-- sim:pvalsim -->

Three lessons from the simulator:
1. **Under $H_0$ the p-value is uniformly distributed.** Every value from 0 to 1 is equally likely; 5% of honest experiments land below 0.05 by chance. That's what α is.
2. **With a real effect, p-values pile up near 0**, and how strongly depends on n and the effect size: that share is the **power**.
3. **Flexible analysis destroys the meaning of p.** Looking at 20 metrics and reporting the best gives a "significant" result 64% of the time with no effect at all. Peeking and stopping at the first p < 0.05 also inflates false positives far above 5%.

## Why the p-value is debated

**The 0.05 threshold is a convention, not a law of nature.** It was suggested early in the 20th century as a rough guide for "worth a second look". Over time it became a pass/fail gate for publication and product decisions.

**p-hacking (the garden of forking paths).** Many small, individually reasonable choices: which outliers to drop, which subgroup, which metric, which covariates, when to stop collecting data. Try enough of them and something will cross 0.05. Each step may be innocent; together they turn noise into "findings".

**Publication bias.** Journals (and internal slide decks) love significant results. Non-significant ones end up in a drawer. The published record then over-represents lucky flukes and overstates effect sizes.

**The replication crisis.** Large projects in the 2010s tried to repeat well-known studies, especially in psychology and biomedicine. A large share didn't replicate, or replicated with much smaller effects. Low power, p-hacking and publication bias together explain much of it.

**What statisticians said.** Professional statistics associations have published statements saying, in short: a p-value doesn't measure the probability that a hypothesis is true or the size of an effect; scientific conclusions and business decisions shouldn't rest only on whether p crosses a threshold; and proper inference needs full transparency about the analysis. Some researchers proposed a stricter default threshold (0.005) for new discoveries; others proposed dropping the word "significant" altogether.

> **In real life:** A marketing team runs 15 campaign variants, finds one with p = 0.03 on "time on site among Android users aged 25–34", and ships it. Next quarter the effect is gone. Nothing was faked: they just tested many paths and reported the one that looked good.

### Huge samples and small samples

- **Huge n makes tiny effects significant.** Conversion 10.0% vs 10.1% with 2 million users per group: z ≈ 3.3, p ≈ **0.0009**. Highly "significant", but a 0.1-point lift may not pay for the engineering work.
- **Small n hides big effects.** A large effect (Cohen's d = 0.8) with 8 users per group is detected only about **32%** of the time. "Not significant" here mostly means "the study was too small".

## What to report with (or instead of) a p-value

| Report | What it adds |
|---|---|
| **Effect size** (difference in means, lift in points, Cohen's d, odds ratio) | How big the effect is, in units people care about |
| **Confidence interval** | The range of effects compatible with the data: both size and precision |
| **Power / sample size plan** | Whether a "not significant" result was even able to detect a meaningful effect |
| **Bayes factor or posterior probability** | Evidence for $H_1$ **and** for $H_0$; a direct probability statement with a prior |
| **Pre-registration** (hypothesis, primary metric, sample size, analysis written down before the data) | Removes the forking paths; makes p meaningful again |
| **Corrections for multiple tests** (Bonferroni, FDR) | Keeps false positives under control when you test many things |
| **Replication** | The strongest evidence: the effect shows up again in new data |

A good conclusion reads like: "B increased conversion by 0.8 points (95% CI 0.2 to 1.4, p = 0.01), in line with the pre-registered hypothesis." Not: "B was significant."

## Where it shows up in ML

| Place | The hypothesis test underneath |
|---|---|
| A/B testing a new model in production | $H_0$: same conversion / revenue as the old model |
| "Is model B better than model A on the test set?" | Paired test (McNemar, paired bootstrap, 5×2 cv t-test) |
| Regression output (`P>\|t\|`) | $H_0$: this coefficient is 0 |
| Feature selection with univariate tests (`f_classif`, `chi2`) | $H_0$: the feature is unrelated to the target; many tests → multiple-comparison problem |
| Drift detection (KS test, PSI thresholds) | $H_0$: today's data comes from the training distribution; with huge n, tiny harmless drifts become "significant" |
| Hyperparameter search reported on the test set | A forking path: trying many configs and reporting the best on the same data is p-hacking for ML |

## Problems and how to fix them

**1. p-hacking / many comparisons.**
- *Detect:* many metrics, segments or variants tested; only the significant ones reported; p-values clustered just below 0.05.
- *Fix:* pre-register one primary metric and analysis; correct for multiple tests (Bonferroni: α / m; FDR with Benjamini–Hochberg); treat secondary findings as hypotheses for the next test.
- *Example:* 20 metrics at α = 0.05 → P(at least one false positive) = 1 − 0.95²⁰ ≈ 64%. With Bonferroni (α = 0.0025 each) it drops back to about 5%.

**2. Peeking and early stopping.**
- *Detect:* the test was stopped "as soon as it became significant"; daily dashboards with live p-values.
- *Fix:* fix the sample size from a power analysis and look once; or use sequential methods designed for peeking (alpha spending, always-valid p-values) or a Bayesian decision rule set in advance.

**3. Significant but unimportant.**
- *Detect:* huge n, tiny effect, p very small.
- *Fix:* decide the **minimum effect worth acting on** before the test; report effect sizes and CIs; judge by whether the CI clears that minimum.

**4. Not significant read as "no effect".**
- *Detect:* small n, wide CI, a conclusion like "the feature doesn't work".
- *Fix:* report the CI ("anything from −1 to +4 points is compatible with the data"); compute power; use equivalence tests (TOST) if you really need to show "no meaningful difference".

**5. Testing after looking at the data.**
- *Detect:* the hypothesis was formed by browsing the same data it's tested on ("this segment looks different, let's test it").
- *Fix:* split exploration and confirmation: explore on one part of the data (or one period), test on fresh data.

## Python

```python
import numpy as np
from scipy import stats

# Light bulbs: one-sided z-test
z = (1265 - 1200) / (300 / np.sqrt(100))
print(z, stats.norm.sf(z))                          # 2.17, 0.015

# Coin: exact two-sided binomial test
print(stats.binomtest(15, 20, 0.5).pvalue)          # 0.041

# Simulate p-values under H0: they are uniform
rng = np.random.default_rng(0)
p = [stats.ttest_ind(rng.normal(size=50), rng.normal(size=50)).pvalue for _ in range(5000)]
print(np.mean(np.array(p) < 0.05))                  # ~0.05

# Multiple testing corrections
from statsmodels.stats.multitest import multipletests
pvals = [0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205]
for method in ["bonferroni", "fdr_bh"]:
    reject, p_adj, _, _ = multipletests(pvals, alpha=0.05, method=method)
    print(method, reject)
```

## Common mistakes

- **"p is the probability that $H_0$ is true."**
- **"Not significant" = "no effect".**
- **Choosing α, the metric or the test after seeing the data.**
- **Reporting p without the effect size and a confidence interval.**
- **Switching to a one-sided test because the two-sided one wasn't significant.**
- **Running many tests and reporting the winners without correction.**

## Test yourself

<details><summary><b>1. A study reports p = 0.04. Your colleague says: "So there's a 96% chance the new drug works." What's wrong, and what would you need to say anything like that?</b></summary>

p = 0.04 means: if the drug had no effect, data this extreme would appear 4% of the time. It's a probability about the **data given $H_0$**, not about $H_0$ or $H_1$. To get "the probability the drug works" you need a Bayesian analysis with a prior (how plausible such drugs are in general). If only a small share of tested drugs work, many results with p = 0.04 are false positives.
</details>

<details><summary><b>2. An A/B test with 3 million users per group finds conversion 4.00% vs 4.05%, p = 0.002. Should you ship B?</b></summary>

The difference is almost certainly real (p small, n huge) but tiny: 0.05 points, about a 1.25% relative lift. Whether to ship depends on the cost of B and the value of 0.05 points, not on p. Look at the confidence interval of the lift and compare it with the minimum effect you decided was worth acting on.
</details>

<details><summary><b>3. A team tests a new onboarding flow on 40 users and gets p = 0.30. They conclude "onboarding changes don't matter". What do you say?</b></summary>

With 40 users the test has very low power: even a sizable effect would often give p > 0.05. p = 0.30 means "the data can't tell", not "no effect". Show the confidence interval of the effect (it's probably wide, including both meaningful gains and losses), compute the sample size needed to detect the minimum effect they care about, and run a properly powered test.
</details>

## Why this topic?

The topic "Bayesian vs frequentist" in the Probability part showed the idea: a prior, Bayes' theorem, a posterior. This topic is about **doing** Bayesian inference in practice:

- How to choose a prior, and how to check that it isn't driving the answer
- How to summarize a posterior: point estimates, credible intervals, predictions
- A Bayesian A/B test with a real decision rule (expected loss), not just "P(B > A)"
- Bayes factors, and why they can disagree with p-values
- How computers get posteriors when there is no formula (MCMC, PyMC), and hierarchical models

> **In real life:** A doctor sees a patient with a cough. Before any test, they already have a belief: in winter, most coughs are colds (the **prior**). The test result (the **data**) updates that belief to a **posterior**: "probably flu, 70%". Then they decide on a treatment by weighing what each mistake would cost. That whole loop (prior, data, posterior, decision) is Bayesian inference.

## The Bayesian workflow

```mermaid
flowchart LR
    A[1. Model: how was the data generated?] --> B[2. Prior: what did we believe before?]
    B --> C[3. Posterior: update with the data]
    C --> D[4. Check: do simulated data look like the real data?]
    D --> E[5. Decide: summarize, predict, choose the action with the smallest expected loss]
    D -- no --> A
```

$$\underbrace{p(\theta \mid \text{data})}_{\text{posterior}} \;\propto\; \underbrace{p(\text{data} \mid \theta)}_{\text{likelihood}} \times \underbrace{p(\theta)}_{\text{prior}}$$

- $\theta$: the unknown parameter (e.g. the conversion rate); $p(\theta)$: the prior; $p(\text{data} \mid \theta)$: the likelihood; $p(\theta \mid \text{data})$: the posterior.

The likelihood is the same one from the MLE topic. The only new ingredient is the prior, and the output is a whole **distribution** for θ instead of one number.

## Choosing a prior

| Kind | Example | When |
|---|---|---|
| **Flat / uniform** | Beta(1, 1) for a rate | You truly know nothing; fine with lots of data. Can behave badly for unbounded parameters |
| **Weakly informative** | Beta(2, 8); Normal(0, 2.5²) on a standardized coefficient | The default choice: rules out absurd values (a 90% conversion rate, a coefficient of 1,000) without forcing an answer |
| **Informative** | Beta(50, 950) from 20 past experiments around 5% | Solid prior knowledge exists and you can defend it |
| **Conjugate** | Beta for binomial, Gamma for Poisson, Normal for a normal mean | When you want a closed-form posterior (updates are just additions) |

**Think of a prior as virtual data.** Beta(α, β) acts like about α + β virtual observations, α of them successes. Beta(50, 950) is worth about 1,000 visitors. If your real test has 200 visitors, the prior dominates: that's a choice you must be able to explain.

**Prior sensitivity analysis:** run the analysis with 2–3 reasonable priors. If the conclusion doesn't change, the prior isn't the story. If it does, the data is too thin to decide on its own, and that's important to report.

<!-- fig:priorsens -->

> **In real life:** A new restaurant has two 5-star reviews. A flat prior says "probably excellent". A weakly informative prior based on all restaurants in the city (most are around 4.1) says "probably good, too early to tell". Review sites use exactly this kind of shrinkage (a "Bayesian average") to rank places fairly.

### Worked example: a normal mean with a normal prior

Average delivery time μ. Prior from last year: μ ~ N(4.0, 0.5²) days. This month: n = 25 deliveries, $\bar x$ = 3.5 days, σ = 1.5, so the SE = 1.5/5 = 0.3.

Precision (1 / variance) is what adds up:
- Prior precision: 1 / 0.25 = 4. Data precision: 1 / 0.09 = 11.1. Posterior precision: 15.1 → posterior SD = $1/\sqrt{15.1}$ = **0.257**.
- Posterior mean = precision-weighted average: $(4 \times 4.0 + 11.1 \times 3.5) / 15.1$ = **3.63** days.

The data pulls the estimate from 4.0 most of the way to 3.5, because it carries almost 3 times the precision of the prior. 95% credible interval: 3.63 ± 1.96 × 0.257 = **[3.13, 4.13]**.

## Summarizing a posterior

| Summary | Meaning | Use |
|---|---|---|
| Posterior mean | The average of the posterior | Minimizes expected squared error |
| Posterior median | 50% on each side | Robust, minimizes absolute error |
| MAP (mode) | The peak | Equivalent to regularized MLE |
| Credible interval (equal-tailed) | 2.5% cut from each tail | "θ is in here with probability 95%" |
| HDI (highest density interval) | The narrowest interval with 95% | Better for skewed posteriors |
| P(θ > threshold) | A direct probability | "Probability that churn is above 10%" |
| Posterior predictive | Distribution of **new** data | Forecasts, model checks |

**Confidence vs credible interval with the same data.** Landing page: 12 conversions out of 40.
- Frequentist 95% CI (Wilson): [0.18, 0.45]. Meaning: the method catches the truth 95% of the time.
- Bayesian 95% credible interval with a flat prior, Beta(13, 29): [0.18, 0.46]. Meaning: given the data and prior, P(0.18 < θ < 0.46) = 0.95.
- With the industry prior Beta(2, 18) → Beta(14, 46): [0.14, 0.35]. Narrower and lower, because the prior adds 20 virtual visitors at 10%.

With a flat prior the two intervals are almost the same numbers; the difference is in what you're allowed to **say** about them. With an informative prior, the numbers move too.

**Posterior predictive check.** Simulate new datasets from the posterior and compare them to the real one. If your real data has far more zeros, or a longer tail, than any simulated dataset, the **model** is wrong, whatever the prior.

## Bayesian A/B testing

<!-- sim:bayesab -->

"P(B > A) = 97%" alone is not a decision. B could be better by a meaningless 0.01 points. A better rule uses **expected loss**:

$$\text{Expected loss of choosing B} = E[\max(p_A - p_B, 0)]$$

- $p_A, p_B$: the true (unknown) conversion rates of A and B; $\max(p_A - p_B, 0)$: the amount lost if A is better, otherwise 0; $E[\cdot]$: the average over the posterior.

"If I ship B and A was actually better, how much conversion do I lose, on average over my uncertainty?" Pick a **threshold of caring** ε (e.g. 0.1 points of conversion) and:
- Ship B when its expected loss < ε.
- Keep A when A's expected loss < ε.
- Otherwise, keep collecting data.

**Worked example (same data as in the standard error topic).** A: 200 / 4,000 (5.0%), B: 240 / 4,000 (6.0%), flat priors.

| Quantity | Value |
|---|---|
| Posteriors | A ~ Beta(201, 3801), B ~ Beta(241, 3761) |
| P(B > A \| data) | **97.5%** |
| 95% credible interval of B − A | [0.00, 2.00] points |
| P(B is better by more than 0.5 points) | 84% |
| Expected loss if we ship B | **0.005 points** |
| Expected loss if we keep A | 1.00 points |

With ε = 0.1 points, B's expected loss (0.005) is far below it: **ship B**. Compare with the frequentist z-test on the same data: p ≈ 0.05, "borderline". The Bayesian version doesn't magically find more evidence; it asks a different question (which choice is cheaper to get wrong?), and for a reversible decision like a button color that's usually the right question.

A **ROPE** (region of practical equivalence) does a similar job for "is there any difference worth caring about?": if 95% of the posterior of B − A is inside ±ε, declare the versions practically equal.

> **In real life:** A shop tests two checkout pages. After a week, P(B > A) = 80%, but the expected loss of choosing B is 0.02 points of conversion, which is about 3 orders a month. The team decides that's below what they care about, ships B and moves on to the next test, instead of waiting another month for "significance".

## Bayes factors vs p-values

A **Bayes factor** compares how well two hypotheses predicted the data:

$$BF_{10} = \frac{p(\text{data} \mid H_1)}{p(\text{data} \mid H_0)}$$

- $H_0$: the "no difference" hypothesis; $H_1$: the "there is a difference" hypothesis; $p(\text{data} \mid H)$: the probability of this data if that hypothesis is true.

| $BF_{10}$ | Evidence for $H_1$ |
|---|---|
| 1 – 3 | Barely worth mentioning |
| 3 – 10 | Moderate |
| 10 – 30 | Strong |
| > 100 | Decisive |

Unlike a p-value, a Bayes factor can also give evidence **for** $H_0$ ($BF_{10} < 1/3$).

**Worked example (coin).**
- $H_0$: the coin is fair, p = 0.5. $H_1$: p is unknown, any value from 0 to 1 equally likely (uniform prior).
- Data: 62 heads in 100 flips.
- p-value (two-sided binomial test): **0.021**, "significant at 5%".
- Bayes factor: $p(\text{data} \mid H_0) = \binom{100}{62}0.5^{100}$, $p(\text{data} \mid H_1) = 1/101$ (under a uniform prior every count from 0 to 100 is equally likely). $BF_{10}$ ≈ **2.2**: weak evidence.

The two disagree because they ask different questions. The p-value asks "is the data surprising if $H_0$ is true?". The Bayes factor asks "which hypothesis predicted this data better?". $H_1$ spread its bets over all p, including absurd ones like 0.05 and 0.95, so it predicted 62 only a little better than $H_0$ did.

**Lindley's paradox (the extreme version).** 50,500 heads in 100,000 flips. p-value = **0.0016**, "highly significant". But $BF_{10}$ ≈ 0.6, i.e. the data slightly favors the fair coin. With huge n, tiny deviations give tiny p-values while the effect (50.5% vs 50%) is real-world negligible. Lesson: always look at the **effect size**; with large data, "significant" can be meaningless. (The p-value debate continues in the hypothesis testing part.)

**Caveat:** Bayes factors depend strongly on the prior under $H_1$. A wider prior makes $H_1$ look worse. Report the prior, and prefer posterior intervals and expected loss for decisions.

## How computers compute posteriors

| Method | Idea | When |
|---|---|---|
| Conjugate formulas | Posterior is in the same family; just update the parameters | Beta-binomial, Gamma-Poisson, Normal-normal |
| Grid approximation | Evaluate prior × likelihood on a grid of θ values and normalize | 1–2 parameters, teaching |
| **MCMC** (Metropolis, HMC, NUTS) | A random walk whose visited points are samples from the posterior | The general workhorse (PyMC, Stan) |
| Variational inference | Fit a simple distribution close to the posterior, by optimization | Very large models, Bayesian deep learning |
| Laplace approximation | A normal around the MAP | Quick, large-n |

<!-- fig:mcmc -->

**MCMC diagnostics:** run several chains from different starting points; check that their trace plots overlap ("fuzzy caterpillars"), that $\hat R$ (R-hat) < 1.01, and that the effective sample size (ESS) is in the hundreds or more.

## Hierarchical models: partial pooling

Five stores, conversion counts: A 3/10, B 30/200, C 0/5, D 12/60, E 45/300.
- **No pooling** (each store alone): A = 30%, C = 0%. Extreme, because A and C have tiny samples.
- **Complete pooling** (one rate for all): 90/575 = 15.7% everywhere. Ignores real differences.
- **Partial pooling** (hierarchical): each store's rate comes from a common distribution that is itself learned from all stores, say Beta(3, 17) (mean 15%, worth 20 visits). Posterior means:

| Store | Raw | Partial pooling | Moves |
|---|---|---|---|
| A (3/10) | 30.0% | 6/30 = **20.0%** | A lot (little data) |
| B (30/200) | 15.0% | 33/220 = **15.0%** | Not at all (already at the mean) |
| C (0/5) | 0.0% | 3/25 = **12.0%** | A lot |
| D (12/60) | 20.0% | 15/80 = **18.8%** | A little |
| E (45/300) | 15.0% | 48/320 = **15.0%** | Not at all |

Small groups are pulled toward the overall mean; big groups keep their own estimate. This **shrinkage** is why hierarchical models are so good for many small segments: stores, products, countries, A/B tests across many pages. Target encoding with smoothing in ML is the same idea.

## Where it shows up in ML

| Place | Bayesian idea |
|---|---|
| Ridge / Lasso, weight decay | MAP with Gaussian / Laplace priors |
| Naive Bayes smoothing, target encoding smoothing | Conjugate priors, shrinkage |
| Thompson sampling (bandits, recommendations) | Sample from each arm's posterior, play the best sample |
| Bayesian optimization (hyperparameter tuning) | A Gaussian-process (or TPE) posterior over the score surface |
| Uncertainty in deep learning | MC dropout, deep ensembles, variational Bayesian nets |
| Probabilistic forecasting | Posterior predictive intervals (e.g. Bayesian structural time series) |
| Marketing mix models | Hierarchical Bayesian regression with informative priors |

## Problems and how to fix them

**1. The prior decides the answer.**
- *Detect:* the conclusion flips between reasonable priors; the effective prior sample size (α + β) is comparable to or larger than n.
- *Fix:* prior sensitivity analysis; weakly informative priors; collect more data; report the results under each prior.
- *Example:* 12/40 conversions. Flat prior: mean 0.31; Beta(2, 18): 0.23; Beta(50, 950): 0.06. The strong prior is worth 1,000 visitors against 40 real ones.

**2. A model that doesn't fit the data (the posterior is precise and wrong).**
- *Detect:* posterior predictive checks: simulated data looks different from real data (too few zeros, too thin tails, overdispersion).
- *Fix:* change the likelihood (negative binomial instead of Poisson, Student-t instead of normal), add structure (groups, time).

**3. MCMC hasn't converged.**
- *Detect:* chains don't overlap, R-hat > 1.01, low ESS, divergence warnings in PyMC/Stan.
- *Fix:* more tuning steps, reparameterize (non-centered parameterization for hierarchical models), stronger priors on scales, simplify the model.

**4. Deciding by P(B > A) alone.**
- *Detect:* a 95% threshold on P(B > A) is used like a p-value, regardless of how big the difference is.
- *Fix:* use expected loss with a threshold of caring, or a ROPE. Fix the stopping rule before the test.

**5. Treating Bayes factors as robust.**
- *Detect:* BF changes a lot when the prior width under $H_1$ changes.
- *Fix:* report the prior, show a sensitivity range, prefer estimation (posterior of the effect) to testing.

## Python

```python
import numpy as np
from scipy import stats

# Conjugate A/B test with expected loss
rng = np.random.default_rng(0)
a = rng.beta(1 + 200, 1 + 3800, 200_000)
b = rng.beta(1 + 240, 1 + 3760, 200_000)
d = b - a
print("P(B>A):", (d > 0).mean())
print("95% CrI:", np.percentile(d, [2.5, 97.5]))
print("Expected loss ship B:", np.maximum(-d, 0).mean(), " keep A:", np.maximum(d, 0).mean())

# Credible interval and HDI for Beta(14, 46)
post = stats.beta(14, 46)
print(post.ppf([0.025, 0.975]))

# Bayes factor for 62 heads in 100 (uniform prior under H1)
k, n = 62, 100
bf10 = (1 / (n + 1)) / stats.binom.pmf(k, n, 0.5)
print(bf10, stats.binomtest(k, n, 0.5).pvalue)

# PyMC: hierarchical model for store conversion rates
import pymc as pm
import arviz as az
k_obs = np.array([3, 30, 0, 12, 45]); n_obs = np.array([10, 200, 5, 60, 300])
with pm.Model() as m:
    mu = pm.Beta("mu", 2, 8)                     # overall rate
    kappa = pm.Gamma("kappa", 2, 0.1)            # how similar stores are
    theta = pm.Beta("theta", mu * kappa, (1 - mu) * kappa, shape=5)
    pm.Binomial("y", n=n_obs, p=theta, observed=k_obs)
    idata = pm.sample(2000, tune=1000, chains=4, random_seed=0)
print(az.summary(idata, var_names=["mu", "theta"]))   # check r_hat and ess_bulk
```

## Common mistakes

- **"The Bayesian answer has no assumptions."** It has all the model assumptions of the frequentist answer, plus a prior.
- **Choosing the prior after seeing the data** to get a nicer result.
- **Using a flat prior on everything** in a complex model: it can put most of its mass on absurd values.
- **Reporting P(B > A) without the size of the difference.**
- **Ignoring MCMC warnings** (divergences, R-hat).

## Test yourself

<details><summary><b>1. With 30 visitors per version, a strong prior Beta(50, 950) gives P(B > A) = 55% while a flat prior gives 90%. Which do you report?</b></summary>

Both, and the conclusion that the data is too thin to decide on its own. The strong prior is worth 1,000 virtual visitors against 30 real ones, so it pulls both versions to ~5% and hides any difference. If that prior is really justified (many past tests), its answer is defensible; otherwise use a weakly informative one. Either way, collect more data before a decision that is costly to reverse.
</details>

<details><summary><b>2. An A/B test gives P(B > A) = 99.9%, but the expected loss of shipping B is tiny and the credible interval of the lift is [0.01, 0.04] points. Is B a big win?</b></summary>

No. We're almost sure B is better, but only by a negligible amount (0.01 to 0.04 points). Ship it if it costs nothing; don't celebrate it, and don't expect it to move revenue. Certainty about a difference is not the size of the difference.
</details>

<details><summary><b>3. A store with 2 sales and 2 returns shows "100% return rate" on a dashboard. How would a hierarchical model change this, and why is that fair?</b></summary>

It shrinks the store's rate toward the average return rate of all stores, by an amount depending on how little data the store has. With 2 sales the estimate will land near the overall average (e.g. 10–20%), and with 2,000 sales the store's own rate would dominate. It's fair because 2 sales can't tell a bad store from bad luck; the model only lets the data overrule the group average once there is enough of it.
</details>

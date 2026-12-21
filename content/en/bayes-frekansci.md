## Why this topic?

In the "types of statistics" topic of the Getting started part we met two approaches: **frequentist** and **Bayesian**. Now that we know more probability, we can step into the kitchen: how does the Bayesian approach update a belief **step by step**, what does the prior change, what are MLE and MAP, and how do the answers differ when the same problem is solved both ways?

This debate is not an academic quarrel. Many core ideas of machine learning come from here: **regularization** is really a prior, the smoothing in **Naive Bayes** is a prior, and **Thompson sampling** and **Bayesian optimization** are fully Bayesian.

> **In real life:** Is a new film that 3 people rated 10 "better" than a classic that 50,000 people rated 8.9 on average? By raw average, yes. But nobody believes that. The knowledge in our heads that "most films get 6–7" is a **prior**, and this topic turns exactly that intuition into maths.

## Two questions, two answers

40 people visited a landing page and 12 converted. What is the true conversion rate $\theta$?

| | Frequentist | Bayesian |
|---|---|---|
| What is $\theta$? | A fixed but unknown number. The **data** is what's random. | Something we are uncertain about. We express that uncertainty with a **distribution**. |
| The question it asks | "If I applied this method again and again, how often would I be close to the truth?" | "After seeing this data, what should I believe about $\theta$?" |
| Estimate | MLE: $\hat{\theta} = 12/40 = 0.30$ | A posterior distribution; e.g. with mean 0.23 |
| Uncertainty | 95% confidence interval: [0.16, 0.44] | 95% credible interval: [0.14, 0.35] |
| Prior knowledge | Not used (at least formally) | Written down explicitly as a prior |

(The numbers in the Bayesian column use the "sceptical" prior below.)

## Bayes' theorem, for parameters

We saw Bayes' theorem for events. Now we write the same formula for a **parameter**:

$$\underbrace{p(\theta \mid \text{data})}_{\text{posterior}} = \frac{\overbrace{p(\text{data} \mid \theta)}^{\text{likelihood}} \; \overbrace{p(\theta)}^{\text{prior}}}{\underbrace{p(\text{data})}_{\text{evidence}}} \qquad\Longrightarrow\qquad \text{posterior} \propto \text{likelihood} \times \text{prior}$$

What each piece means:

- **Prior** $p(\theta)$: our belief about $\theta$ before seeing the data. "In this industry, landing page conversion rates are usually 5–20%."
- **Likelihood** $p(\text{data} \mid \theta)$: "If the true rate were $\theta$, how probable would this data be?" For 12 out of 40: $\theta^{12}(1-\theta)^{28}$. Careful: the likelihood is **not** a probability distribution over $\theta$; it is the probability of the data, read as a function of $\theta$. Its area need not be 1.
- **Posterior** $p(\theta \mid \text{data})$: our updated belief after seeing the data.
- **Evidence** $p(\text{data})$: a constant that normalizes the posterior to 1. It is usually the hardest part to compute, but it doesn't change the shape.

Intuition: the posterior is a **compromise** between the prior and the likelihood. With little data it stays near the prior; with lots of data it moves toward the likelihood.

> **In real life:** Even before listening to a patient's complaints, a doctor has a prior: "for someone this age, flu is much more likely than pneumonia". When the test results (the likelihood) arrive, the belief updates. A good doctor neither ignores the prior nor stubbornly resists the tests.

## Updating step by step

A nice property of the Bayesian approach: you can process the data **piece by piece**. Today's posterior becomes tomorrow's prior. The result is the same as processing all the data at once.

<!-- sim:bayesupdate -->

Try this in the simulation:

1. Start with the **Flat** prior and press +1 a few times. If the first visitor converts, the posterior jumps right away; even one data point says something.
2. Switch to the **Sceptical** prior, leave the true rate at 30% and press +10. The prior pulls the posterior left (toward 10%). Press +100: the data beats the prior.
3. Pick the **Very sure** prior (Beta(50, 450): "surely 10%"). Press +100 a few times. The posterior stubbornly stays around 10%. Beating a strong, wrong prior takes a lot of data.
4. In every case compare MLE and MAP: they get closer as data grows.

## Beta-binomial: the most useful pair

Binomial data (success/failure) and a beta prior are a very special pair: the posterior is **again a beta**. Priors like this are called **conjugate priors**. The update rule becomes addition:

$$\text{Prior: Beta}(\alpha, \beta) \quad + \quad k \text{ successes}, \; n - k \text{ failures} \quad \Longrightarrow \quad \text{Posterior: Beta}(\alpha + k,\; \beta + n - k)$$

So we can think of $\alpha$ and $\beta$ as "virtual counts of successes and failures". A Beta(2, 18) prior says "it's as if I had already seen 20 visitors, 2 of whom converted".

### Worked example: a landing page

- **Prior:** Beta(2, 18). Mean $2/20 = 0.10$: "in this industry rates are usually around 10%".
- **Data:** 40 visitors, 12 conversions.
- **Posterior:** Beta(2 + 12, 18 + 28) = Beta(14, 46).

| Summary | Value | Meaning |
|---|---|---|
| MLE | $12/40 = 0.300$ | Data only |
| Prior mean | $2/20 = 0.100$ | Prior knowledge only |
| Posterior mean | $14/60 = 0.233$ | A weighted average of the two |
| MAP (posterior mode) | $13/58 = 0.224$ | The peak of the posterior |
| 95% credible interval | [0.14, 0.35] | "The probability that $\theta$ is in this interval is 95%" |

The posterior mean really is a weighted average:

$$\frac{14}{60} = \frac{20}{60} \cdot \underbrace{0.10}_{\text{prior}} + \frac{40}{60} \cdot \underbrace{0.30}_{\text{data}}$$

The prior is worth 20 virtual observations, the data 40 real ones. As the data grows, the prior's weight goes to zero.

## MLE and MAP

The "single number" estimates of the two approaches:

- **MLE (maximum likelihood estimation):** the $\theta$ that makes the data most probable. $\hat{\theta}_{\text{MLE}} = \arg\max_\theta\; p(\text{data} \mid \theta)$. It is the training method of frequentist statistics and of most ML models: minimizing a loss is very often maximizing a likelihood.
- **MAP (maximum a posteriori):** the peak of the posterior. $\hat{\theta}_{\text{MAP}} = \arg\max_\theta\; p(\text{data} \mid \theta)\, p(\theta)$. Taking logs: $\log \text{likelihood} + \log \text{prior}$.

### MLE's weak spot: little data

You tossed a coin 3 times and got 3 heads. MLE: $\hat{\theta} = 3/3 = 1$. So "this coin **never** lands tails". Absurd.

With a Beta(2, 2) prior ("the coin is probably fair, but I'm not sure"): posterior Beta(5, 2), MAP $= 4/5 = 0.8$. Much more sensible.

> **In real life:** A Naive Bayes spam filter that sees a word never seen in spam during training estimates, by MLE, that word's spam probability as 0, and the whole product becomes 0. The fix is **Laplace smoothing**: add 1 to every count. That is exactly a MAP estimate with a Beta(2, 2) (or Dirichlet) prior.

### MAP = regularization

This is one of the most beautiful connections in machine learning. If we put a prior on the weights of a linear regression:

| Prior | Loss of the MAP estimate | Known as |
|---|---|---|
| No prior (flat) | $\sum (y - \hat{y})^2$ | Ordinary least squares (MLE) |
| Gaussian prior, $w \sim N(0, \tau^2)$ | $\sum (y - \hat{y})^2 + \lambda \sum w^2$ | **Ridge** (L2 regularization) |
| Laplace prior | $\sum (y - \hat{y})^2 + \lambda \sum \lvert w\rvert$ | **Lasso** (L1 regularization) |

The regularization strength $\lambda$ is how tight the prior is: a large $\lambda$ means "I'm very sure the weights are near 0". Anyone training a model with Ridge is using a Bayesian prior, whether they know it or not.

## Examples side by side

### 1. A new restaurant's rating

Restaurant A has 3 reviews, all 5 stars. Restaurant B has 200 reviews averaging 4.6. The average over all restaurants on the site is 4.0.

- **Frequentist (raw average, MLE):** A = 5.00, B = 4.60. A wins.
- **Bayesian average:** add $m = 10$ virtual reviews at the overall average to every restaurant.
  - A: $(10 \times 4.0 + 3 \times 5) / 13 = 4.23$
  - B: $(10 \times 4.0 + 200 \times 4.6) / 210 = 4.57$
  - B wins.

<!-- fig:restoran -->

Pulling the one with little data toward the overall average is called **shrinkage**. Film sites, app stores and e-commerce sites use this (or something like it) for ranking.

### 2. A medical test

A disease has a prevalence of 1%. The test catches 99% of the sick (sensitivity) and says negative for 95% of the healthy (specificity). The test came back positive.

- **Frequentist view:** the test's properties are long-run frequencies: "in sick people the test is positive 99% of the time". But that doesn't tell you the probability that this person is sick.
- **Bayesian view:** prior = prevalence 1%. By Bayes' theorem:

$$P(\text{sick} \mid +) = \frac{0.99 \times 0.01}{0.99 \times 0.01 + 0.05 \times 0.99} = \frac{0.0099}{0.0594} \approx 0.17$$

Despite the positive result, the probability of being sick is only 17%. Here the prior (prevalence) is real, measured information, and ignoring it is a serious mistake (the **base rate fallacy**). We saw this step by step with the simulation in the conditional probability topic.

### 3. An A/B test: conversion rate

Page A: 1,000 visitors, 120 conversions (12%). Page B: 1,000 visitors, 140 conversions (14%). Is B better?

**Frequentist: two-proportion z-test**

- $H_0$: the two pages have the same true conversion rate. $p_A = p_B$.
- $H_1$: the rates differ. $p_A \ne p_B$.
- Pooled rate: $\hat{p} = 260/2000 = 0.13$. Standard error: $\sqrt{0.13 \times 0.87 \times (1/1000 + 1/1000)} = 0.0150$.
- Test statistic: $z = (0.14 - 0.12)/0.0150 = 1.33$.
- p-value: $2 \times (1 - \Phi(1.33)) = 0.184$.
- Decision: $0.184 > 0.05$, so we fail to reject $H_0$.
- Conclusion: "With this data there is not enough evidence that the two pages differ." (That is not the same as "the two pages are equal".)

**Bayesian: two beta posteriors**

- Prior: Beta(1, 1) for both pages.
- Posterior: A ~ Beta(121, 881), B ~ Beta(141, 861).
- Drawing 1 million samples from each and comparing: $P(p_B > p_A \mid \text{data}) \approx 0.91$.
- 95% credible interval of the difference: [−0.9, +5.0] percentage points. The probability that B is at least 1 point better ≈ 0.75.
- Conclusion: "B is better with probability 91%. But the difference may be small; collecting more data before a firm decision makes sense."

Same data, two languages. The frequentist answer says "not enough evidence"; the Bayesian answer says "probably B, 91%". For the business side the Bayesian answer is usually more intuitive, but the choice of prior has to be defended.

## Confidence interval vs credible interval

These two are the most commonly confused concepts.

| | 95% confidence interval (frequentist) | 95% credible interval (Bayesian) |
|---|---|---|
| Correct interpretation | "If I applied this **method** again and again, 95% of the intervals produced would contain the true value." | "Given the data and the prior, the probability that $\theta$ is in this interval is 95%." |
| What is random | The interval (it changes with the data) | $\theta$ (our belief) |
| Wrong but common reading | "The probability that the true value is in this interval is 95%" | (Here this reading is correct) |

The reading people give a confidence interval is really the reading of a credible interval. With lots of data and a weak prior the two intervals are almost identical numerically, which is why this confusion usually does no harm in practice.

## Which one when?

| Situation | Recommendation |
|---|---|
| Lots of data, no strong prior knowledge | Both give similar results; frequentist is simpler and standard |
| Little data (new product, rare events, small segment) | Bayesian: the prior prevents extreme estimates |
| Reliable prior knowledge exists (past experiments, literature) | Bayesian: not using it is a waste |
| A regulator or standard procedure requires it (clinical trials, quality control) | Usually frequentist (pre-set α, power analysis) |
| A direct probability question like "what's the chance B is better?" | Bayesian |
| Hierarchical structure (many stores, many segments) | Bayesian hierarchical model, partial pooling |
| Sequential decisions (bandits, continuous updating) | Bayesian (Thompson sampling) |

## Where is it in machine learning?

| Concept | Where it shows up in ML |
|---|---|
| MLE | Training most models: logistic regression, neural networks (minimizing cross-entropy = maximizing likelihood) |
| MAP | Ridge (Gaussian prior), Lasso (Laplace prior), weight decay |
| Conjugate prior | Laplace smoothing in Naive Bayes, Bayesian A/B testing |
| Posterior | Bayesian linear regression, Gaussian processes, uncertainty estimation |
| Sampling from and updating a posterior | Thompson sampling (multi-armed bandits, recommender systems) |
| Bayesian optimization | Hyperparameter tuning (Optuna's TPE, Gaussian-process-based methods) |
| Shrinkage | Hierarchical models, smoothing in target encoding, empirical Bayes |

## Problems: how to detect them, how to fix them

**1. A wrong or overly strong prior.**
- *Detect:* the posterior stays far from where the data points even as the data grows; the gap between MAP and MLE doesn't close even with lots of data.
- *Fix:* **prior sensitivity analysis**: repeat the analysis with 2–3 different reasonable priors and see whether the conclusion changes. If unsure, use a **weakly informative** prior (e.g. Beta(1, 1) or a wide normal).

**2. Reading a confidence interval as if it were Bayesian.**
- *Detect:* a report says "the probability that the true value is in this interval is 95%", but the interval was computed with a frequentist method.
- *Fix:* either use the correct frequentist language ("95% of intervals produced by this method…") or run a Bayesian analysis and report a credible interval.

**3. Using MLE with little data.**
- *Detect:* estimates at extremes like 0 or 1; categories with few observations at the very top or bottom of a ranking (e.g. a product with 2 sales and "100% return rate").
- *Fix:* smoothing / shrinkage: $(k + \alpha)/(n + \alpha + \beta)$. Target encoding uses the same idea.

**4. "Peeking" in an A/B test.**
- *Detect:* the test is checked every day and stopped as soon as p < 0.05. Far more than 5% of tests with no real difference come out "significant".
- *Fix:* fix the sample size in advance, or use sequential testing methods. Bayesian tests are not completely immune either: set the stopping rule in advance.

## Python

```python
import numpy as np
from scipy import stats

# Beta-binomial: landing page
a0, b0 = 2, 18                 # prior
k, n = 12, 40                  # data
post = stats.beta(a0 + k, b0 + n - k)          # Beta(14, 46)
print(post.mean())             # 0.233
print((a0 + k - 1) / (a0 + b0 + n - 2))        # MAP 0.224
print(post.ppf([0.025, 0.975]))                # credible interval [0.14, 0.35]

# A/B test: frequentist
from statsmodels.stats.proportion import proportions_ztest
z, p = proportions_ztest([140, 120], [1000, 1000])
print(z, p)                    # 1.33, 0.184

# A/B test: Bayesian (Monte Carlo)
rng = np.random.default_rng(0)
A = rng.beta(1 + 120, 1 + 880, 1_000_000)
B = rng.beta(1 + 140, 1 + 860, 1_000_000)
print((B > A).mean())          # P(B > A) ~ 0.91
print(np.quantile(B - A, [0.025, 0.975]))     # credible interval for the difference

# Bayesian average (restaurants)
def bayes_avg(avg, n, overall=4.0, m=10):
    return (m * overall + n * avg) / (m + n)
print(bayes_avg(5.0, 3), bayes_avg(4.6, 200))  # 4.23, 4.57

# MAP = Ridge: Ridge(alpha=λ) is the MAP estimate with an N(0, σ²/λ) prior on the weights.
# The larger alpha, the tighter the prior and the more the weights are pulled to 0.
```

## Common mistakes

- **"Bayesian is subjective, frequentist is objective."** Frequentist analysis also involves subjective choices: which test, which α, when to stop. Bayesian analysis writes some of those choices down explicitly (as the prior).
- **Mistaking the likelihood for the posterior.** $p(\text{data} \mid \theta)$ is not the probability of $\theta$. Saying "the MLE is the most probable parameter" secretly assumes a flat prior.
- **Reading the p-value as "the probability that $H_0$ is true".** The p-value is the probability of data this extreme if $H_0$ is true. "The probability that $H_0$ is true" is a Bayesian question and needs a prior.
- **Thinking a flat prior is "uninformative".** Beta(1, 1) says "every rate is equally likely". That is still an assumption, and after transforming the parameter (e.g. to log-odds) it is no longer flat.
- **Choosing the prior after looking at the data.** The prior should represent knowledge from before the data. Tuning the prior on the data uses the same data twice.

## Test yourself

<details><summary><b>1. The prior for an email campaign's click rate is Beta(3, 27). The first 100 sends got 6 clicks. What is the posterior? Compare the posterior mean with the MLE and the prior mean.</b></summary>

Posterior: Beta(3 + 6, 27 + 94) = Beta(9, 121).

- Prior mean: $3/30 = 0.10$
- MLE: $6/100 = 0.06$
- Posterior mean: $9/130 \approx 0.069$

The posterior is closer to the MLE because the data (100 observations) weighs more than the prior (30 virtual observations): $\frac{30}{130} \times 0.10 + \frac{100}{130} \times 0.06 = 0.069$.
</details>

<details><summary><b>2. A model reports a 95% confidence interval of [2.1, 4.3]. A friend says "the probability that the true value is in this interval is 95%". How right are they?</b></summary>

From the frequentist point of view this reading is technically wrong: the true value is fixed, it is either in the interval or not. The 95% is the long-run success rate of the **method**: 95% of intervals produced this way contain the true value.

"The probability that the true value is in this interval is 95%" is the reading of a **credible interval**. With lots of data and a weak prior the two intervals come out very close numerically, so your friend isn't making a big mistake in practice; but with small samples or strong prior knowledge the difference can matter.
</details>

<details><summary><b>3. You train a logistic regression in sklearn with C = 0.01 (C = 1/λ). How would you explain this in Bayesian language? What if C = 1000?</b></summary>

sklearn's logistic regression uses an L2 penalty by default. That is putting a **Gaussian prior** with mean 0 on the weights and computing the **MAP** estimate.

- C = 0.01 (large λ): a very narrow prior. "I'm very sure the weights are close to 0." The weights shrink and the model gets simpler; risk of underfitting.
- C = 1000 (small λ): a very wide, almost flat prior. MAP ≈ MLE. Risk of overfitting with little data.

Choosing C by cross-validation is choosing the width of the prior from the data (something close to an **empirical Bayes** approach).
</details>

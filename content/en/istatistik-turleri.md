## Why this topic?

"Statistics" is not one thing. Two distinctions steer almost every statistics topic on this site:

1. **Descriptive vs inferential:** are you describing the data you have, or talking about a whole you have not seen?
2. **Frequentist vs Bayesian:** what does the word "probability" mean? A long-run frequency, or a degree of belief?

Understanding these two distinctions from the start means that later, when you meet confidence intervals, p-values or posteriors, you can answer "which world does this concept belong to?"

## Descriptive and inferential statistics

**Descriptive statistics** summarises the data you have: means, medians, standard deviations, charts. Everything it says is true **for that data**; there is no guessing and no uncertainty.

**Inferential statistics** draws conclusions about a larger whole (a **population**) from the data you have (a **sample**). Here there is uncertainty: with another sample the result would come out a little different. That is why inferential statistics adds "how sure we are" to every result.

| | Descriptive | Inferential |
|---|---|---|
| Question | What is in this data? | What can we say about the whole from this data? |
| Example | "This class's average grade is 72" | "The average of all 10th graders in the country is between 68 and 74" |
| Tools | Means, percentages, histograms, boxplots | Confidence intervals, hypothesis tests, regression coefficients |
| Uncertainty | None | Central |

> **In real life:** Someone cooking soup tastes one spoonful and says "needs salt". Describing the taste of the spoonful is descriptive. Deciding about the whole pot from that one spoon is inferential. For it to work, the soup must be well stirred: in statistics this is **random sampling**. Taste only from the top of the pot (with the salt settled at the bottom) and you will be wrong: **sampling bias**.

## What does probability mean? Two philosophies

The same formulas are used with two different meanings:

**The frequentist view:** probability is how often an event happens **over many repetitions**. "The probability of heads is 0.5" means that if you flip the coin a million times, about half will be heads. The unknown parameter (the coin's true probability of heads $p$) is **a fixed number**; you do not talk about "the probability" of it. Probability is only about how the data would vary.

**The Bayesian view:** probability is a **degree of belief**. You can also talk about events that cannot be repeated: "a 70% chance of rain tomorrow", "a 15% chance this patient has the disease". Because the unknown parameter is uncertain too, it gets a probability distribution. The belief before seeing data is the **prior**; the updated belief after the data is the **posterior**:

$$\underbrace{P(\theta \mid \text{data})}_{\text{posterior}} \propto \underbrace{P(\text{data} \mid \theta)}_{\text{likelihood}} \times \underbrace{P(\theta)}_{\text{prior}}$$

- $\theta$: the unknown parameter, the number we want to learn (e.g. how common a disease is).
- $P(\theta)$, the **prior**: our belief about $\theta$ before seeing the data.
- $P(\text{data} \mid \theta)$, the **likelihood**: the probability of seeing our data if $\theta$ has a given value.
- $P(\theta \mid \text{data})$, the **posterior**: our updated belief after seeing the data.
- $\propto$: "is proportional to". The right side is computed, then scaled so that it adds up to 1.

> **In real life:** A weather presenter says "70% chance of rain tomorrow". The frequentist reading: "on 70% of days like today, it rained the next day." The Bayesian reading: "given everything we know, we are 70% confident it will rain." In practice both can arrive at the same number; the difference is in **what the number means**.

## One coin, two lenses

A friend flipped a coin 10 times and got 8 heads. Is the coin rigged?

**The frequentist answer:**

- Estimate: $\hat p = 8/10 = 0.8$.
- 95% confidence interval (Wilson): about [0.49, 0.94].
- Hypothesis test. $H_0$: the coin is fair ($p = 0.5$). $H_1$: it is not ($p \neq 0.5$). For a fair coin, the probability of 8 or something more extreme (0, 1, 2, 8, 9 or 10 heads) in 10 flips is **p-value = 0.109**.
- Decision: $0.109 > 0.05$, so $H_0$ cannot be rejected. "There is not enough evidence that the coin is rigged." Careful: this does not mean "the coin is fair".

**The Bayesian answer** (prior: "most coins are fair", Beta(20, 20)):

- Posterior: Beta(20 + 8, 20 + 2) = Beta(28, 22).
- Posterior mean 0.56; 95% credible interval [0.42, 0.69].
- $P(p > 0.5 \mid \text{data}) \approx$ **80%**.
- Reading: "There is an 80% probability the coin leans a little towards heads, but 8/10 alone does not convince us it is heavily rigged, because we believed most coins are fair."

The same data with a flat prior (Beta(1, 1)): posterior Beta(9, 3), mean 0.75, $P(p > 0.5) \approx$ 97%. The weaker the prior, the closer the result is to the data.

Try it yourself below. Increase the number of flips: with 80 heads in 100 flips, the p-value and the posterior both point the same way, very clearly.

<!-- sim:twolens -->

## In a clinic: the power of Bayes' theorem

A rare disease affects 1% of the population. The test catches 90% of patients (sensitivity) and wrongly flags 5% of healthy people (false positive rate). Your test came back positive. What is the probability you have the disease?

Most people say "90%". Let's compute with Bayes' theorem (picture 10,000 people):

- 100 sick: 90 test positive (TP).
- 9,900 healthy: 495 test positive (FP).
- Total positives: 585. Of these, sick: 90.

$$P(\text{sick} \mid +) = \frac{90}{585} \approx \mathbf{15.4\%}$$

The prior (how rare the disease is, 1%) largely decides the result. This is the most solid and uncontroversial use of Bayesian thinking: frequentist and Bayesian statisticians do this calculation the same way, because here the prior is a real frequency.

> **In real life:** An alarm goes off at an airport. Even if the chance of a false alarm looks small, real threats are so rare that the overwhelming majority of alarms are false. After a positive screening test, doctors do not diagnose straight away; they order a second test: the posterior becomes the new prior.

## In an A/B test: two different sentences

Old page (A): 1,000 visitors, 100 sales (10%). New page (B): 1,000 visitors, 120 sales (12%).

**Frequentist:** $H_0$: the two pages have equal conversion rates ($p_A = p_B$). $H_1$: they differ ($p_A \neq p_B$). Two-proportion z-test: $z = 1.43$, **p-value = 0.153**. Above 0.05: "not enough evidence to say the difference is real."

**Bayesian (flat prior):** the posteriors are Beta(101, 901) and Beta(121, 881). **$P(p_B > p_A \mid \text{data}) \approx 92\%$**. The 95% credible interval of the difference is about [−0.7, +4.7] points.

For a manager, the second sentence ("a 92% probability that B is better") is often easier to understand. But the two approaches look at the same data and see the same uncertainty: the difference is not settled yet.

## Confidence interval and credible interval

| | Confidence interval (frequentist) | Credible interval (Bayesian) |
|---|---|---|
| What it says | If you repeated this method many times, 95% of the intervals would contain the true value | Given what I know, there is a 95% probability that the true value is in this interval |
| What is random | The interval (it depends on the data) | The parameter (as a belief) |
| Needs a prior? | No | Yes |

The meaning people usually give a confidence interval ("95% probability it is in this interval") is really the meaning of a credible interval.

## When does each approach shine?

| Frequentist | Bayesian |
|---|---|
| Standard tests required by regulators (such as drug approval) | Little data, but strong prior knowledge |
| Very large data, no need for a prior | Reporting uncertainty as a probability ("the probability B is better") |
| Fast to compute, familiar tools | Hierarchical structure (many stores, schools, patient groups) |
| Avoiding the "who chose the prior?" debate | Decision analysis: expected gain or loss calculations |

As data grows, the two approaches' results converge. A practical data scientist uses both, like two tools in one toolbox.

## Where on this site?

- The **Descriptive statistics and EDA** part: the descriptive world.
- The **Inferential statistics** and **Hypothesis testing** parts: mostly frequentist (confidence intervals, p-values, tests), plus the Bayesian inference topic.
- Bayes' theorem and the "Frequentist vs Bayesian" topic in the **Probability** part: from prior to posterior.
- Bayesian ML in **Advanced ML**: MCMC, variational inference, Gaussian processes.

## Problems: how to detect them, how to fix them

**1. Presenting a descriptive result as if it were inferential.**
"70% of our survey respondents liked the product, so 70% of customers like it." Maybe only happy customers filled in the survey.
- *Detect:* it is unclear how the sample was chosen; voluntary participation; no uncertainty range given.
- *Fix:* random sampling, analysis of non-respondents, weighting; report the result with a confidence interval.

**2. Reading a confidence interval or p-value in a Bayesian way.**
"p = 0.03, so there is a 3% probability that $H_0$ is true." Wrong.
- *Detect:* the sentence contains "the probability the hypothesis is true" or "the probability the parameter is in this interval".
- *Fix:* use the correct sentence ("if $H_0$ were true, the probability of a result this extreme is 3%"); if that is the question you really want answered, do a Bayesian analysis.

**3. The prior dominating with little data.**
- *Detect:* changing the prior a little changes the result completely.
- *Fix:* **prior sensitivity analysis**: report the result under several reasonable priors; justify the prior (past data, expert opinion); collect more data.

**4. Ignoring the base rate (the prior).**
As in the clinic example, treating a positive result for a rare event as "almost certain".
- *Detect:* the event is rare and the test is called "very accurate".
- *Fix:* build a 10,000-person table and count; report precision (positive predictive value).

## Common mistakes

- **Thinking "Bayesian = subjective, frequentist = objective".** Frequentist analysis involves choices too (which test, which threshold, when to stop). In Bayesian analysis those choices are written down openly as the prior.
- **Reading "$H_0$ could not be rejected" as "$H_0$ is true".** Absence of evidence is not evidence of absence.
- **Assuming everything in a sample generalises to the population.** A result generalises only as far as the way the sample was chosen allows.

## Test yourself

<details><summary><b>1. "The 50 people our company hired last year have an average age of 29." Is this descriptive or inferential?</b></summary>

Descriptive: it is exactly about those 50 people, with no uncertainty. "The average age of new hires in the industry is between 27 and 31" would be inferential.
</details>

<details><summary><b>2. A 95% confidence interval is [2.1, 4.5]. Why is "there is a 95% probability the true value is in this interval" wrong from the frequentist view?</b></summary>

In the frequentist view the true value is fixed; it either is in the interval or it is not. The 95% is the method's long-run success rate: 95% of intervals built this way contain the true value. "A 95% probability it is in this interval" is a credible interval sentence.
</details>

<details><summary><b>3. A spam filter catches 99% of spam and wrongly flags only 1% of normal e-mails. 50% of incoming e-mails are spam. The filter says "spam". What is the probability it really is spam? What if the spam rate were 1%?</b></summary>

50% spam: out of 10,000 e-mails, 4,950 TP and 50 FP; $4{,}950/5{,}000 = 99\%$. 1% spam: 99 TP and 99 FP; $99/198 = 50\%$. Same filter, different base rate, very different result.
</details>

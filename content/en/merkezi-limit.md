## Why this topic?

Two theorems make statistics possible. The **law of large numbers (LLN)** says that averages of many observations settle down near the true value. The **Central Limit Theorem (CLT)** says **how** they settle: the error of an average follows a bell curve whose width we can calculate. Almost every confidence interval, every A/B test and every p-value you'll see rests on these two ideas.

The surprising part: the data itself doesn't need to be normal. Waiting times, purchase amounts, clicks (0 or 1), dice rolls: averages of all of them become bell-shaped.

> **In real life:** An insurance company can't predict whether **your** car will have an accident this year. But it can predict very precisely how much it will pay in total for 1 million cars. Individual outcomes are wild; their average is calm and predictable. That's the whole business model, and it's the LLN plus the CLT.

## Law of large numbers

As the number of independent observations grows, the sample mean gets closer and closer to the population mean:

$$\bar{X}_n = \frac{1}{n}\sum_{i=1}^{n} X_i \;\longrightarrow\; \mu \quad (n \to \infty)$$

- $X_i$: the $i$-th observation; $\bar{X}_n$: the mean of the first $n$ observations; $\mu$: the population mean; the arrow: "gets closer as $n$ grows".

<!-- fig:lln -->

Two things it does **not** say:
- **Gambler's fallacy:** after 10 heads in a row, tails is **not** "due". The coin has no memory. The share of heads approaches 50% because the early streak gets **diluted** by thousands of later flips, not because it gets compensated.
- **"Large" depends on the variability:** a fair coin settles in a few hundred flips; the average of lottery winnings needs millions of tickets, because rare huge values dominate.

And it needs a finite mean. The Cauchy distribution (right panel) has none, and its running average never settles.

> **In real life:** A casino loses money on some nights. Over a year of millions of bets, its profit per bet is almost exactly the house edge (e.g. 2.7% in European roulette). For the casino the LLN is a guarantee; for a single player, a few dozen bets are pure luck.

## The sampling distribution

The key idea of inferential statistics, in three steps:

1. Draw a sample of size n and compute a statistic (e.g. the mean $\bar{x}$).
2. Imagine repeating this many times, each time with a **new** sample.
3. The statistic will differ from sample to sample. Its distribution across all these imaginary repeats is the **sampling distribution**.

We only ever have **one** sample in practice. The sampling distribution tells us how far that one estimate could be from the truth. Its standard deviation has a name: the **standard error** (next topic).

## The Central Limit Theorem

If $X_1, \dots, X_n$ are independent draws from any population with mean μ and **finite** standard deviation σ, then for large n:

$$\bar{X}_n \;\approx\; N\!\left(\mu,\; \frac{\sigma^2}{n}\right) \qquad \text{equivalently} \qquad \frac{\bar{X}_n - \mu}{\sigma/\sqrt{n}} \approx N(0, 1)$$

- $N(\mu, \sigma^2/n)$: the normal distribution with mean $\mu$ and variance $\sigma^2/n$; $N(0, 1)$: the standard normal.
- $\sigma/\sqrt{n}$: the standard error of the sample mean.

Three facts in one formula:
- **Centre:** the sample means are centred on μ (the mean is unbiased).
- **Width:** their spread is $\sigma/\sqrt{n}$. Four times the data → half the spread.
- **Shape:** normal, **whatever the shape of the population**.

The same holds for **sums** ($\sum X_i \approx N(n\mu, n\sigma^2)$) and for **proportions** (a proportion is the mean of 0/1 values).

<!-- sim:cltlab -->

Things to try:
- "Waiting time" with n = 1: the means look exactly like the skewed population. n = 5: still skewed. n = 30: almost a bell.
- "A die": already bell-shaped at n = 5, because the uniform is symmetric.
- "Click (p = 0.1)" with n = 10: lumpy (only 11 possible means). n = 100: smooth bell.
- "Basket value (lognormal)": even n = 30 leaves visible skew. The common "n ≥ 30" rule is a rough guide, not a law.

> **In real life:** Each customer's basket value is wildly skewed (most buy little, a few buy a lot). But the **average basket per day** of an online shop with 5,000 orders a day moves in a narrow, bell-shaped band. That's why daily averages can be monitored with simple control limits (mean ± 3 SE), even though individual orders can't.

## Worked examples

**1. Delivery times.** Delivery times are exponential with μ = 5 days and σ = 5 days (very skewed). We take a sample of 50 deliveries. What's the probability that the sample mean is above 6 days?

- By the CLT: $\bar{X} \approx N(5,\; 5^2/50)$, so $SE = 5/\sqrt{50} = 0.707$.
- $z = (6 - 5)/0.707 = 1.41$.
- $P(\bar{X} > 6) = P(Z > 1.41) \approx$ **0.079**.

A **single** delivery takes more than 6 days with probability $e^{-6/5} = 0.30$. The average of 50 does so only 8% of the time: averages are much calmer than individual values.

**2. Conversion rate.** The true conversion rate is p = 0.10. A day has n = 400 visitors. How much can the observed rate move?

- A visitor is a 0/1 variable with σ = $\sqrt{p(1-p)} = 0.3$.
- $SE = 0.3/\sqrt{400} = 0.015$.
- About 95% of days fall within $0.10 \pm 1.96 \times 0.015$, i.e. **7.1% to 12.9%**. A day at 12% is not a "success"; it's normal noise.

**3. Total insurance claims.** 10,000 policies, each claim has mean 300 TL and SD 2,000 TL. The total has mean 3,000,000 TL and SD $2{,}000 \times \sqrt{10{,}000} = 200{,}000$ TL. The insurer reserves 3,000,000 + 2.33 × 200,000 ≈ **3.47 million** TL to cover the total with ~99% probability.

## Where it shows up in ML

| Place | Role of the LLN / CLT |
|---|---|
| Confidence intervals and tests | $\bar{x} \pm 1.96\,SE$ and z/t tests assume the mean is approximately normal |
| A/B testing | The difference of two conversion rates is approximately normal → z-test for proportions |
| Model evaluation | Accuracy on a test set is a mean of 0/1 values: its SE is $\sqrt{acc(1-acc)/n}$. 90% accuracy on 200 test rows is ±4 points |
| Cross-validation | The average of K fold scores is less noisy than a single split |
| SGD | A mini-batch gradient is a sample mean of per-example gradients: unbiased, with noise ∝ $1/\sqrt{batch}$ |
| Ensembles / bagging | Averaging many models' predictions reduces variance |
| Monte Carlo | Estimating an integral or expectation by averaging random draws; error ∝ $1/\sqrt{draws}$ |

## Problems and how to fix them

**1. Small n with a very skewed population.**
- *Detect:* the data's skewness is large (> 2) or it has rare huge values; a bootstrap distribution of the mean (topic later) is visibly skewed.
- *Fix:* use more data; work on a log scale; use bootstrap intervals instead of normal ones; or report the median.
- *Example:* 20 customers' basket values with one 15,000 TL order. The normal interval for the mean is symmetric and too narrow on the right; a bootstrap interval is clearly asymmetric.

**2. Observations aren't independent.**
- *Detect:* time-ordered data (autocorrelation), several rows per customer or store, data collected in clusters.
- *Fix:* the effective n is smaller than the row count; use cluster-robust standard errors, aggregate per group, or a block bootstrap.
- *Example:* 10,000 page views from 500 users. If users behave consistently, the "n" for user-level conclusions is closer to 500 than to 10,000.

**3. Heavy tails / infinite variance.**
- *Detect:* the running mean jumps every time a new extreme arrives; the QQ plot has extremely heavy tails.
- *Fix:* use the median or a trimmed mean; robust methods; check whether the extremes are errors.

**4. Thinking the CLT makes the data normal.**
- *Detect:* someone applies the CLT to justify normal-based outlier rules or prediction intervals for **individual** values.
- *Fix:* the CLT is about **averages** (and sums). Individual values keep their own distribution.

## Python

```python
import numpy as np
from scipy import stats

rng = np.random.default_rng(0)

# LLN: running share of heads
flips = rng.integers(0, 2, 10_000)
running = flips.cumsum() / np.arange(1, 10_001)
print(running[[9, 99, 999, 9999]])

# CLT: means of n=30 draws from an exponential(mean 5)
n, reps = 30, 10_000
means = rng.exponential(5, size=(reps, n)).mean(axis=1)
print(means.mean(), means.std(ddof=1), 5 / np.sqrt(n))      # ~5, ~0.91, 0.913
print(stats.skew(rng.exponential(5, 100_000)), stats.skew(means))   # ~2 -> ~0.37

# Worked example 1
se = 5 / np.sqrt(50)
print(1 - stats.norm.cdf(6, loc=5, scale=se))              # ~0.079

# Accuracy on a small test set
acc, n_test = 0.90, 200
se_acc = np.sqrt(acc * (1 - acc) / n_test)
print(acc - 1.96 * se_acc, acc + 1.96 * se_acc)            # ~0.858 to 0.942
```

## Common mistakes

- **"The CLT says my data is normal."** It's about averages, not individual values.
- **"n ≥ 30 is always enough."** For very skewed or heavy-tailed data it isn't; for symmetric data much less is fine.
- **Gambler's fallacy:** expecting the LLN to "correct" a streak.
- **Ignoring dependence:** the CLT's $\sqrt{n}$ assumes independent observations.
- **Forgetting the CLT needs a finite variance** (Cauchy, some power laws).

## Test yourself

<details><summary><b>1. Daily app sessions per user are very right-skewed (mean 4, SD 8). You average 1,600 random users. What's the approximate distribution of that average, and its 95% range?</b></summary>

By the CLT: $\bar{X} \approx N(4,\; 8^2/1600)$, so SE = 8/40 = 0.2. 95% range: 4 ± 1.96 × 0.2 = **3.61 to 4.39** sessions. Individual users are skewed, but with n = 1,600 the average is very close to normal (the skew of the mean shrinks like $1/\sqrt{n}$).
</details>

<details><summary><b>2. A model reaches 92% accuracy on a test set of 150 rows; a second model 89% on the same rows. Can you say the first one is better?</b></summary>

The SE of an accuracy near 0.9 with n = 150 is $\sqrt{0.9 \times 0.1/150} \approx 0.024$, so each accuracy is uncertain by about ±5 points (95%). A 3-point difference is well within the noise. (Because both models are evaluated on the **same** rows, a paired comparison such as McNemar's test is more powerful, but with 150 rows a 3-point gap is still unlikely to be convincing.) Use a larger test set or cross-validation.
</details>

<details><summary><b>3. A roulette player has lost 8 times in a row on "red". Their friend says: "By the law of large numbers, red has to come up soon." What's wrong?</b></summary>

Spins are independent: the probability of red on the next spin is the same as always (18/37 in European roulette). The LLN says the **share** of reds approaches 18/37 over a very long run, by **dilution** (the 8 losses become insignificant among thousands of spins), not by compensation. This is the gambler's fallacy. And since the expected value of each bet is negative, the LLN actually guarantees that a long-run player loses about 2.7% of everything they bet.
</details>

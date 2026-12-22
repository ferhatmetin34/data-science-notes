## Why this topic?

The most common questions in data science are **counting** questions: how many customers click, how many orders arrive in an hour, how many calls until the first sale, how many defective items are in a batch. Instead of computing probabilities from scratch every time, we use ready-made families of **discrete distributions**. Each family tells a particular **story**. Recognize the story and you immediately know the distribution and its formulas.

> **In real life:** A call-centre manager asks "how many agents do I need between 14:00 and 15:00?". The number of incoming calls follows a Poisson distribution, and the manager reads off the number that "is enough 95% of the hours". A quality engineer asks "I tested 10 items from a batch of 50 and found no defects; should I accept the batch?": that is a question for the hypergeometric distribution.

## The ancestor of them all: Bernoulli

One trial, two outcomes: success (1) or failure (0). Probability of success $p$.

$$P(X = 1) = p, \quad P(X = 0) = 1 - p, \qquad E[X] = p, \quad \operatorname{Var}(X) = p(1-p)$$

Examples: does a customer click the ad, is a transaction fraud, does a patient recover, is an email spam. Every prediction of a **binary classification** model is really a Bernoulli distribution: "this email is spam with $p = 0.92$". Log loss (binary cross-entropy) comes from the likelihood of the Bernoulli distribution.

The variance $p(1-p)$ is largest at $p = 0.5$: when the outcome is most uncertain. As $p$ approaches 0 or 1, the outcome becomes almost certain.

> **In real life:** An insurer knows that each car policy has about a 5% chance of a claim this year, and a claim costs 20,000 TL on average. Each policy is a Bernoulli(0.05) "coin". Expected cost per policy: $0.05 \times 20{,}000 = 1{,}000$ TL, the core of the premium. The SD of one policy's cost is $20{,}000 \times \sqrt{0.05 \times 0.95} \approx 4{,}360$ TL: a single policy is wildly unpredictable, which is exactly why insurers need thousands of them.

**Worked example.** 3% of card transactions are fraud. For one transaction: $E[X] = 0.03$, $\operatorname{Var}(X) = 0.03 \times 0.97 = 0.0291$. A dataset with this label is **imbalanced**: a model that always says "not fraud" is 97% accurate and useless.

In the simulation below, choose **Bernoulli** and move p: the two bars trade height, and the spread is largest at p = 0.5.

## Binomial: how many successes in n trials?

**Story:** $n$ independent Bernoulli trials, each with the same success probability $p$. $X$ = number of successes.

$$P(X = k) = \binom{n}{k} p^k (1-p)^{n-k}, \qquad E[X] = np, \qquad \operatorname{Var}(X) = np(1-p)$$

- $n$: the number of trials; $k$: the number of successes; $p$: the probability of success in one trial.
- $\binom{n}{k}$: the number of ways to choose $k$ of the $n$ trials ("n choose k").

How to read the formula: "one particular order of $k$ successes and $n-k$ failures has probability $p^k(1-p)^{n-k}$; there are $\binom{n}{k}$ such orders."

The mean and variance follow directly from the rules for sums in the previous topic: a binomial is the **sum** of $n$ independent Bernoullis. Each has mean $p$ and variance $p(1-p)$; add them up and you get $np$ and $np(1-p)$.

### Worked example: ad clicks

An ad has a 30% click-through rate. It is shown to 20 people.

- Expected clicks: $20 \times 0.3 = 6$.
- Probability of exactly 6 clicks: $\binom{20}{6} 0.3^6\, 0.7^{14} \approx 0.192$. Even the most likely value has only a 19% chance.
- Probability of at least 10 clicks: $\sum_{k=10}^{20} P(X = k) \approx 0.048$.

So if one day you get 10 clicks from 20 impressions, that happens only 5% of the time "for an ad with a 30% rate". Either it was a lucky day or the ad's true rate is higher than 30%. This way of thinking is exactly the **hypothesis test** we'll meet later.

> **In real life:** An airline sells 190 tickets for a 180-seat plane because each passenger shows up with probability about 94%. The number who show up is Binomial(190, 0.94); the airline computes the probability that more than 180 show up (the overbooking risk) from this distribution.

<!-- sim:discdist -->

## Poisson: how many events in a period?

**Story:** events happen randomly, independently of each other, at a constant average rate. $X$ = the number of events in a fixed time interval (or area). One parameter, $\lambda$: the average number of events per interval.

$$P(X = k) = \frac{e^{-\lambda} \lambda^k}{k!}, \qquad E[X] = \lambda, \qquad \operatorname{Var}(X) = \lambda$$

- $\lambda$: the average number of events in the interval; $k$: the number of events whose probability we want.
- $e \approx 2.718$; $k!$: $k$ factorial ($1 \cdot 2 \cdots k$).

Poisson's signature: **the mean and the variance are equal**.

Examples: calls or orders per hour, requests to a website per minute, typos per page, accidents on a stretch of road per month.

### Worked example: a call centre

A call centre receives 4 calls per hour on average ($\lambda = 4$). An agent can handle at most 1 call per hour.

- Probability of no calls: $e^{-4} \approx 0.018$.
- 7 calls or fewer: $P(X \le 7) \approx 0.949$.
- 8 calls or fewer: $P(X \le 8) \approx 0.979$.

To have enough capacity in at least 95% of the hours you need 8 agents. Even though the average is 4, 4 agents fall short in about 37% of the hours. **Planning capacity for the average invites queues.**

### From binomial to Poisson: rare events

When $n$ is very large and $p$ very small, the binomial is awkward to compute, but with $\lambda = np$ it gets very close to a Poisson.

Example: a bank processes 1,000 transactions a day and each one is fraud with probability 0.002. The daily number of frauds is Binomial(1000, 0.002), but it is nearly identical to Poisson(2):

| k | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Binomial(1000, 0.002) | 0.1351 | 0.2707 | 0.2709 | 0.1806 | 0.0902 |
| Poisson(2) | 0.1353 | 0.2707 | 0.2707 | 0.1804 | 0.0902 |

That is where the Poisson comes from: "many opportunities, a small chance at each". In the simulation, choose Binomial and turn on "Show the Poisson approximation". Make p smaller and n larger and the orange dots sit right on top of the bars.

## Geometric: how many trials until the first success?

**Story:** you run independent trials with success probability $p$. $X$ = the number of the trial where the first success arrives.

$$P(X = k) = (1-p)^{k-1} p, \qquad E[X] = \frac{1}{p}, \qquad \operatorname{Var}(X) = \frac{1-p}{p^2}$$

If a salesperson closes a sale on each call with probability 10%, the first sale comes on call 10 on average. But the probability that all of the first 10 calls fail is $0.9^{10} \approx 0.35$: a third of salespeople make no sale in 10 calls. That is not bad performance, just luck.

### Memorylessness: the past doesn't change the future

The geometric distribution has a special property:

$$P(X > s + t \mid X > s) = P(X > t)$$

- $s$: the number of trials that have failed so far; $t$: the number of further trials we wait.

So if 20 calls have failed, thinking "it's my turn now, a sale must be close" is wrong. The distribution of the remaining number of calls is the same as starting from zero. Ten reds in a row at roulette don't make black "due": this is the **gambler's fallacy**. Among discrete distributions, the geometric is the only memoryless one. (Its continuous counterpart is the exponential distribution, which we'll see in the next topic.)

> **In real life:** A flaky API call succeeds 80% of the time, so your code retries until it works. The number of attempts is Geometric(0.8): on average $1/0.8 = 1.25$ attempts, and the chance of needing more than 3 attempts is $0.2^3 = 0.008$. If you allow at most 3 retries, about 1 call in 125 still fails: that's how you choose the retry limit.

**Worked example (a 17th-century gambling bet).** Bet: "in 24 throws of two dice, at least one double six". Each throw gives a double six with $p = 1/36$. P(no double six in 24 throws) $= (35/36)^{24} = 0.509$, so the bet wins only **49.1%** of the time and loses money in the long run, even though it "feels" favorable.

In the simulation, choose **Geometric**: with small p the bars form a long, slowly falling tail.

## Negative binomial: how many trials until r successes?

**Story:** a generalization of the geometric. $X$ = the number of the trial where the $r$-th success arrives. It is the sum of $r$ independent geometric waits:

$$E[X] = \frac{r}{p}, \qquad \operatorname{Var}(X) = \frac{r(1-p)}{p^2}$$

If a salesperson's monthly target is 3 sales and $p = 0.2$, they need 15 calls on average.

The most important use of the negative binomial is **overdispersion**. In real count data (orders per customer, read counts of a gene, insurance claim counts) the variance is often much larger than the mean, because some customers are naturally far more active. A Poisson can't capture this. The negative binomial, with an extra parameter, allows the variance to exceed the mean.

> **In real life:** On an e-commerce site, monthly orders per customer have mean 1.2 and variance 6. A Poisson model says "almost no customer places more than 5 orders", but the data has hundreds of them. The negative binomial models these "loyal heavy buyers" correctly.

## Hypergeometric: drawing without replacement

**Story:** a pool of $N$ items contains $K$ "special" ones (e.g. defective). You draw $n$ without replacement. $X$ = the number of special items among those drawn.

$$P(X = k) = \frac{\binom{K}{k}\binom{N-K}{n-k}}{\binom{N}{n}}, \qquad E[X] = n\frac{K}{N}$$

It resembles the binomial, but the trials are not independent: each draw changes the pool. The variance is smaller than the binomial's by the factor $\frac{N-n}{N-1}$ (the **finite population correction**).

### Worked example: quality control

A batch of 50 items contains 5 defective ones. 10 items are tested at random. The probability of finding no defects:

$$P(X = 0) = \frac{\binom{5}{0}\binom{45}{10}}{\binom{50}{10}} \approx 0.311$$

Even though 10% of the batch is defective, a 10-item test says "clean" 31% of the time. This probability should be computed when choosing a sample size. (The binomial approximation would give $0.9^{10} \approx 0.349$: when the pool is small, the difference matters.)

The hypergeometric is also the basis of **Fisher's exact test**, used to compare two proportions with small samples.

> **In real life:** Lotteries are hypergeometric: 6 numbers are drawn from 49 without replacement, and you picked 6. P(exactly 3 correct) $= \binom{6}{3}\binom{43}{3}/\binom{49}{6} \approx 0.0177$ (about 1 in 57). P(all 6) $\approx 7.2 \times 10^{-8}$: about **1 in 14 million**. Card games work the same way: the chance of drawing at least one ace in a 5-card hand.

In the simulation, choose **Hypergeometric** and compare it with a binomial with the same p: when the sample is a large part of the pool, the hypergeometric is narrower.

## Categorical and multinomial: more than two outcomes

- **Categorical:** the Bernoulli with more than two outcomes. A single die roll; the class "cat / dog / bird" of an image. The **softmax** output of a multi-class classifier is a categorical distribution.
- **Multinomial:** the binomial with more than two outcomes. How many times each face comes up in 60 die rolls; how many times each word appears in a text (bag of words, Multinomial Naive Bayes).

- **Discrete uniform:** the special case of the categorical where all $k$ outcomes are equally likely: a fair die ($1/6$ each), a random day of the week, a random row from a table.

<!-- fig:dice -->

**Worked example.** Roll a fair die 60 times. Expected count per face: $60 \times 1/6 = 10$. But the probability that **every** face comes up exactly 10 times is only about 0.00007. Perfectly equal counts are almost impossible even for a perfect die; the question is how big the deviations are, and the chi-square test answers it.

> **In real life:** A survey asks 1,000 people which of 4 brands they prefer. Each answer is categorical; the four counts together are multinomial. Market shares, election polls, the class distribution of a dataset (how many cat, dog, bird images) and word counts in a document (bag of words) are all multinomial counts.

## Which distribution when?

| Question | Distribution | Mean | Variance |
|---|---|---|---|
| Is a single trial a success? | Bernoulli($p$) | $p$ | $p(1-p)$ |
| How many successes in $n$ independent trials? | Binomial($n, p$) | $np$ | $np(1-p)$ |
| How many constant-rate events in an interval? | Poisson($\lambda$) | $\lambda$ | $\lambda$ |
| How many trials until the first success? | Geometric($p$) | $1/p$ | $(1-p)/p^2$ |
| How many trials until $r$ successes? / Overdispersed counts | Negative binomial | $r/p$ | $r(1-p)/p^2$ |
| How many special items when drawing without replacement from a finite pool? | Hypergeometric | $nK/N$ | binomial × $\frac{N-n}{N-1}$ |
| Which of several outcomes? / How many of each? | Categorical / Multinomial | $np_i$ | $np_i(1-p_i)$ |

## Where is it in machine learning?

| Distribution | Where it shows up in ML |
|---|---|
| Bernoulli | Binary classification, logistic regression, binary cross-entropy loss, dropout (each neuron is switched off by a Bernoulli) |
| Binomial | Number of conversions in an A/B test, confidence interval of a conversion rate |
| Poisson | **Poisson regression** (GLM) for count data, demand forecasting, `objective='poisson'` in LightGBM/XGBoost |
| Negative binomial | Overdispersed count data, genomics (RNA-seq), insurance claim frequency |
| Hypergeometric | Fisher's exact test, gene set enrichment analysis |
| Categorical / Multinomial | Softmax output, an LLM's next-token choice, Multinomial Naive Bayes, topic modeling (LDA) |
| Geometric | Number of visits until a customer's first purchase, retry/backoff analysis |

## Problems: how to detect them, how to fix them

**1. Fitting a Poisson to count data and missing overdispersion.**
- *Detect:* the variance of the data is much larger than its mean (a variance/mean ratio above about 1.5). The Poisson model's standard errors are suspiciously small; too many results come out "significant".
- *Fix:* use negative binomial regression or quasi-Poisson. If there are too many zeros, try a zero-inflated model.
- *Mini example:* orders per customer: mean 1.2, variance 6. Ratio 5: a Poisson doesn't fit.

**2. Using a binomial when independence fails.**
- *Detect:* trials influence each other: people in the same household, content that spreads virally, repeat visits by the same customer. The observed variance is much larger than $np(1-p)$.
- *Fix:* change the unit of observation (customer instead of visit), use a beta-binomial or hierarchical model, compute cluster-robust standard errors.

**3. Using a binomial for draws without replacement from a small pool.**
- *Detect:* the sample is more than 5–10% of the pool.
- *Fix:* use the hypergeometric, or correct the variance with $\frac{N-n}{N-1}$.

**4. Planning capacity for the average.**
- *Detect:* resources set for average demand fall short much of the time; queues and stock-outs.
- *Fix:* plan for a **quantile** of the distribution (e.g. the 95th percentile). For a Poisson, `poisson.ppf(0.95, lam)`.

## Python

```python
from scipy import stats
import numpy as np

# Binomial: 20 impressions, p = 0.3
X = stats.binom(n=20, p=0.3)
print(X.mean(), X.var())          # 6.0, 4.2
print(X.pmf(6))                   # 0.192
print(X.sf(9))                    # P(X >= 10) = 0.048  (sf = 1 - cdf)

# Poisson: call centre, lambda = 4
C = stats.poisson(4)
print(C.cdf(7), C.cdf(8))         # 0.949, 0.979
print(C.ppf(0.95))                # 8.0 -> 8 agents for 95%

# Binomial -> Poisson approximation
k = np.arange(5)
print(stats.binom.pmf(k, 1000, 0.002).round(4))
print(stats.poisson.pmf(k, 2).round(4))

# Geometric: no sale in the first 10 calls
print(stats.geom(0.1).sf(10))     # 0.349

# Hypergeometric: N=50, K=5 defective, n=10 tested
H = stats.hypergeom(M=50, n=5, N=10)   # watch scipy's parameter names!
print(H.pmf(0))                   # 0.311

# Overdispersion check
orders = np.random.default_rng(0).negative_binomial(n=0.3, p=0.2, size=5000)
print(orders.mean(), orders.var())     # variance >> mean -> Poisson doesn't fit
```

## Common mistakes

- **Mixing up "number of trials" and "number of failures" in the geometric.** Some libraries (numpy) count the **trials** until the first success, some sources count the **failures**. The mean differs: $1/p$ vs $(1-p)/p$. Check the documentation.
- **Mixing up scipy's hypergeom parameter names.** `M` = pool size, `n` = number of special items, `N` = number of draws. Not the same letters as in maths books.
- **Using a Poisson with a rate that isn't constant.** If the order rate differs between night and day, a single $\lambda$ is wrong. Use a separate $\lambda$ per time slot.
- **Treating a binomial result as "exact".** 6 clicks out of 20 impressions doesn't show the rate is exactly 30%; the same data is consistent with rates from 15% to 50%. Compute a confidence interval.
- **The gambler's fallacy.** In independent trials, a long run of failures doesn't mean success is "near".

## Test yourself

<details><summary><b>1. A website receives 3 requests per minute on average. What is the probability of 6 or more requests in one minute? What is the distribution of the total number of requests in an hour?</b></summary>

$X \sim \text{Poisson}(3)$.

$P(X \ge 6) = 1 - P(X \le 5) = 1 - e^{-3}\left(1 + 3 + \frac{9}{2} + \frac{27}{6} + \frac{81}{24} + \frac{243}{120}\right) \approx 1 - 0.916 = 0.084$.

A sum of independent Poissons is again Poisson, and the $\lambda$s add: in one hour, $\text{Poisson}(60 \times 3) = \text{Poisson}(180)$. Mean 180, SD $\sqrt{180} \approx 13.4$.
</details>

<details><summary><b>2. An exam has 10 multiple-choice questions with 4 options each, and a student answers all of them at random. What is the probability of getting at least 5 right? What is the expected number right?</b></summary>

$X \sim \text{Binomial}(10, 0.25)$. $E[X] = 2.5$.

$P(X \ge 5) = \sum_{k=5}^{10} \binom{10}{k} 0.25^k 0.75^{10-k} \approx 0.078$.

About 8% of students who guess at random pass the halfway mark. In a class of 100, about 8 people get 5+ right by pure guessing.
</details>

<details><summary><b>3. In a mobile game a chest drops a rare item with probability 5%. How many chests are opened on average? A player has opened 40 chests and still has no rare item. Is their chance higher on chest 41?</b></summary>

Geometric(0.05): on average $1/0.05 = 20$ chests.

The probability of finding nothing in 40 chests is $0.95^{40} \approx 0.129$: about 13% of players are this unlucky.

No, the chance on chest 41 is still 5% (memorylessness). That is why game designers sometimes add a **pity timer**: after a certain number of failures they artificially raise the probability. Then the distribution is no longer geometric.
</details>

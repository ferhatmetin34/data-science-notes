## Why this topic exists

An [A/B test](#ab-testi) first **learns**, then **uses**: during the test it splits traffic evenly, and when the test ends it shows the winner to everyone. While the test runs, a large share of traffic goes to worse options on purpose. Most of the time that is an acceptable cost; sometimes it isn't:

- On a news site a headline lives for a few hours; a 2-week test makes no sense.
- A campaign runs only over the weekend; learning the winner on Monday is useless.
- You're looking for the best of 20 product images; a 20-arm A/B test takes far too long.

**Example:** three ad banners have true click rates of 4%, 5% and 7% (unknown to us). An A/B test splitting 30,000 impressions evenly yields an expected $10{,}000 \times (0.04 + 0.05 + 0.07) = $ **1,600** clicks. Had we shown the 7% banner from the start we'd have got **2,100** clicks. **500** clicks, 24% of the clicks available, were lost during the test.

The **multi-armed bandit** problem (named after a slot machine with many arms) captures exactly this dilemma: there are arms, each with an unknown payout rate, and at each step you pull one. How much should you **explore** (try under-tried arms) and how much should you **exploit** (pull the one that looks best right now)? Bandit algorithms strike this balance **while learning**: as evidence builds up, they shift traffic to the good arms by themselves.

The everyday version: every evening you either go to the best restaurant you know (exploit) or try a new place (explore). Never try and you'll never find a better one; always try and you'll rarely eat well.

> **In real life:** large news sites and streaming platforms choose front-page headlines and cover images with bandit algorithms. Netflix has described using contextual bandits to decide which cover image of a show to display to each user. In clinical research, adaptive designs that send more and more patients to the treatments that look better rest on the same idea.

## Regret: measuring the loss

$K$ arms with true mean rewards $\mu_1, \ldots, \mu_K$, the best being $\mu^*$. If the arms chosen over $T$ steps are $a_1, \ldots, a_T$:

$$\text{Regret}(T) = T \mu^* - \sum_{t=1}^{T} \mu_{a_t}$$

The gap between the reward you'd have got "had you known the best arm from the start" and the reward you got. The A/B test above has a regret of 500 clicks. A good bandit algorithm's regret grows **logarithmically**: over time, bad arms get chosen so rarely that the loss almost stops. A method that keeps splitting evenly has regret that grows **linearly**.

## Epsilon-greedy

The simplest rule: with probability ε pick a random arm (explore), with probability $1 - \varepsilon$ pick the arm with the best average so far (exploit).

**Example:** after 300 impressions: A 6/100 (6%), B 9/100 (9%), C 4/100 (4%). With $\varepsilon = 0.1$, for the next visitor:

- The probability of showing B is $0.9 + 0.1 / 3 = $ **93.3%** (the best-looking one + its share of the random choice).
- A and C each get $0.1 / 3 = $ **3.3%**.

Simple and robust, but with two weaknesses: exploration is **blind** (a clearly bad arm gets the same chance as the most promising under-tried one) and it **never ends** (a share ε of traffic is wasted forever). The fix: shrink ε over time (e.g. $\varepsilon_t = 1/\sqrt t$).

## UCB: optimism in the face of uncertainty

**Upper Confidence Bound** scores each arm by adding an **uncertainty bonus** to its average and picks the highest score:

$$\text{UCB}_k = \bar x_k + \sqrt{\frac{2 \ln t}{n_k}}$$

$n_k$ is how often the arm has been tried, $t$ the total number of steps. An under-tried arm gets a large bonus: "I know little about this arm; maybe it really is good; let me try it again."

**Example:** at step $t = 100$:

| Arm | $n_k$ | $\bar x_k$ | Bonus $\sqrt{2 \ln 100 / n_k}$ | UCB |
|---|---|---|---|---|
| A | 50 | 0.06 | 0.429 | 0.489 |
| B | 40 | 0.05 | 0.480 | 0.530 |
| C | 10 | 0.03 | 0.960 | **0.990** |

C has the lowest average, but because it was tried only 10 times it gets the highest score: UCB gives it another chance. If C keeps doing badly its bonus shrinks and it is rarely chosen again. Exploration is **targeted**: it goes where uncertainty is large. UCB1's regret is theoretically bounded by $O(\log T)$.

Note: this bonus is built for any reward between 0 and 1, so for small probabilities such as click rates it stays too optimistic (you can see this in the simulation). In practice, variants tuned to rates (such as KL-UCB) are used.

## Thompson sampling

The Bayesian approach ([Bayesian inference](#bayes-cikarim)): keep your belief about each arm's true rate as a **probability distribution**. For click/no-click data the natural choice is the Beta distribution: after $s$ clicks and $f$ non-clicks, the belief is $\text{Beta}(1 + s,\ 1 + f)$.

At each step:
1. **Draw one random value** from each arm's distribution.
2. Show the arm with the largest draw.
3. Observe the result and update that arm's distribution.

**Example:**

| Arm | Clicks / impressions | Belief | Mean | 95% interval |
|---|---|---|---|---|
| A | 30 / 500 | Beta(31, 471) | 6.2% | 4.2% - 8.4% |
| B | 5 / 60 | Beta(6, 56) | 9.7% | 3.7% - 18.1% |

We know a lot about A (a narrow distribution); B looks better but is uncertain (a wide distribution). If the draws are, say, A: 0.058 and B: 0.072, B is shown. By simulation, the probability that B's draw beats A's is **81%**: B gets about 81% of the next impressions. In other words, **each arm gets traffic in proportion to its probability of being the best**. As B does well this share rises towards 100%; if it does badly, towards 0%.

Thompson sampling is simple, has no tuning parameter and is in practice usually among the best performers. It also handles delayed results well (a click arrives a few minutes later), because thanks to the randomness, visitors arriving at the same time see different arms.

<!-- sim -->

## Comparison

| | A/B test | ε-greedy | UCB | Thompson sampling |
|---|---|---|---|---|
| Exploration | Fixed, even | Random, never ends | By uncertainty, deterministic | By uncertainty, random |
| Tuning | Duration, sample size | ε | Bonus coefficient | Prior (usually Beta(1,1)) |
| Regret | Linear (during the test) | Linear (with fixed ε) | Logarithmic | Logarithmic |
| Confidence intervals, p-values | Direct | Hard | Hard | Hard (there is a posterior, but careful) |
| Best for | Measuring an effect precisely | Quick prototypes | Theoretical guarantees | Most practical cases |

## Bandit or A/B test?

**Choose a bandit when:**
- The goal is to **maximize reward during the test** (short-lived content, campaigns).
- There are many options.
- The environment changes over time and needs constant adaptation.

**Choose an A/B test when:**
- The goal is to **measure the effect reliably** and learn ("how much does the new checkout flow raise conversion?").
- The decision has long-term metrics (retention, revenue) that a bandit's fast feedback can't capture.
- The outcome is a report, a launch decision or a publication.

**Bandit pitfalls:**
- **Inference breaks:** because traffic is allocated adaptively, simple averages and standard tests give wrong confidence intervals.
- **Change over time:** if weekend and weekday users differ, an early "winner" may be wrong. The fix: forget old data (sliding windows, discounting).
- **Delayed and long-term rewards:** clicks arrive fast, but the purchase that really matters may come days later; optimizing the short metric can lead to clickbait headlines.

## Contextual bandits

Not every visitor is the same: the best banner for a young mobile user may not be the best for a retired desktop user. A **contextual bandit** looks at the user's features (the context) when choosing an arm: for each arm it keeps a model that predicts reward from context (e.g. **LinUCB**: a linear regression per arm plus its confidence interval). It is a key part of recommender systems and personalization ([Recommender systems](#recsys)).

Bandits are the simplest form of [reinforcement learning](#rl): a one-step decision problem where actions don't change the next state.

## Python

```python
import numpy as np
rng = np.random.default_rng(0)
true_rates = [0.04, 0.05, 0.07]

def thompson(T=30_000):
    s = np.zeros(3); f = np.zeros(3); clicks = 0
    for _ in range(T):
        k = np.argmax(rng.beta(1 + s, 1 + f))       # one draw per arm, take the largest
        r = rng.random() < true_rates[k]
        s[k] += r; f[k] += 1 - r; clicks += r
    return clicks, (s + f).astype(int)

def ucb1(T=30_000):
    n = np.ones(3); x = np.array([rng.random() < p for p in true_rates], float); clicks = x.sum()
    for t in range(3, T):
        k = np.argmax(x / n + np.sqrt(2 * np.log(t) / n))
        r = rng.random() < true_rates[k]; n[k] += 1; x[k] += r; clicks += r
    return clicks, n.astype(int)

thompson()   # ≈ 2,050 clicks; the great majority of impressions on the 7% banner
# A/B (even split): ≈ 1,600 clicks. Knowing the best banner: 2,100.

# In Thompson, the probability that B beats A
a = rng.beta(31, 471, 200_000); b = rng.beta(6, 56, 200_000)
(b > a).mean()   # ≈ 0.81
```

In production, rather than writing your own loop, libraries such as Vowpal Wabbit and MABWiser, or the built-in bandit features of ad and experimentation platforms, are used.

## Common mistakes

- **Reporting a bandit result like an A/B test:** a simple t-test on adaptively allocated data gives false confidence.
- **Optimizing a short-term metric:** clicks go up, satisfaction goes down.
- **Forgetting the environment changes:** a winner once is not a winner forever; forget old data over time.
- **Exploring forever with a fixed ε:** part of the traffic is always wasted.
- **Deciding too early:** shutting off the other arms entirely because one arm's probability reached 95% in Thompson means you can't come back if things change.

## Test yourself

<details><summary><b>1. The true rates are 3% and 6%. What is the regret of an evenly split A/B test over 20,000 impressions?</b></summary>

With an even split the expected clicks are $10{,}000 \times (0.03 + 0.06) = 900$. With the best arm, $20{,}000 \times 0.06 = 1{,}200$. Regret: **300** clicks.
</details>

<details><summary><b>2. In a 4-arm ε-greedy with ε = 0.2, arm B currently looks best. What is the probability of choosing B, and each of the other arms?</b></summary>

B: $0.8 + 0.2 / 4 = $ **85%**. Each of the others: $0.2 / 4 = $ **5%**.
</details>

<details><summary><b>3. $t = 1{,}000$. A has been tried 900 times with an average of 0.05; B 100 times with an average of 0.04. Which does UCB1 pick?</b></summary>

A: $0.05 + \sqrt{2 \ln 1000 / 900} = 0.05 + 0.124 = 0.174$. B: $0.04 + \sqrt{2 \ln 1000 / 100} = 0.04 + 0.372 = 0.412$. **B** is picked: its average is lower but it is far more uncertain.
</details>

<details><summary><b>4. In Thompson sampling, arm A's belief is Beta(101, 1901) and B's is Beta(2, 2). Which is shown more, and why does B never drop to zero?</b></summary>

A's mean is about 5% and very narrow; B's mean is 50% and very wide (only 2 trials). Draws from B will usually beat A's, so at first **B** is shown a lot; if its true rate turns out low after a few impressions, its distribution narrows and its share drops fast. Never dropping to zero lets the arm be rediscovered if things change or if it had an unlucky start.
</details>

<details><summary><b>5. A bank is testing a new loan application screen; the key metric is the share of loans not repaid within 90 days. Bandit or A/B test?</b></summary>

**A/B test.** The reward arrives after 90 days; a bandit's adaptation, which relies on fast feedback, doesn't work here. The effect of the decision also has to be measured and reported reliably. Bandits are for situations where results come fast and reward during the test matters.
</details>

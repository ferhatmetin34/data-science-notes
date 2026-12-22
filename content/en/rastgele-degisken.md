## Why this topic?

Probability speaks in "events": "the die is even", "the customer churns". But when we work with data we always hold **numbers**: how many items were sold, how many minutes someone waited, how much was earned. A **random variable** is the bridge between the two worlds: it assigns a number to every outcome. That lets us compute answers to questions like "what happens on average?", "how much does it fluctuate?" and "if I repeat this 100 times, what is the total?"

> **In real life:** An insurance company doesn't ask "when will a customer crash?". It defines a random variable, "the claim amount this customer will generate this year", and sets the premium from its average (the expected claim). A delivery company looks at the distribution of the random variable "delivery time" and promises "within 3 days, 95% of the time".

## Random variable: a mapping from outcomes to numbers

The name is misleading: a random variable is neither "random" nor a "variable". It is a **function**: it takes each outcome in the sample space to a number.

$$X: \Omega \to \mathbb{R}$$

- $X$: the random variable; $\Omega$: the sample space, the set of all possible outcomes; $\mathbb{R}$: the real numbers.
- The arrow says "each outcome is mapped to a number".

Example: roll two dice. The sample space has 36 outcomes: (1,1), (1,2), …, (6,6). On top of it we can define different random variables:

| Random variable | Value for the outcome (2,5) | Possible values |
|---|---|---|
| $X$ = sum of the two dice | 7 | 2, 3, …, 12 |
| $Y$ = the larger die | 5 | 1, …, 6 |
| $Z$ = how many sixes came up | 0 | 0, 1, 2 |

Same experiment, three different questions, three different numbers. Machine learning works the same way: for one customer (an outcome), "age", "basket value" and "did they churn (0/1)" are separate random variables. Every **feature** in a dataset is a set of observed values of a random variable.

Notation: a capital letter ($X$) is the random variable itself, a lowercase letter ($x$) is a specific value it takes. $P(X = 7)$ means "the probability that the sum is 7".

### Discrete and continuous

- **Discrete random variable:** takes countable values (0, 1, 2, …). Sum of dice, number of orders in a day, a click (0/1).
- **Continuous random variable:** can take any value in an interval. Height, waiting time, temperature, price.

The distinction matters because it changes how we describe probability.

## PMF: for discrete, "the probability of each value"

A **probability mass function (PMF)** gives each value a probability:

$$p(x) = P(X = x), \qquad p(x) \ge 0, \qquad \sum_x p(x) = 1$$

- $X$: the random variable itself (capital letter); $x$: a specific value it can take (small letter).
- $p(x)$: the probability that $X$ equals exactly $x$; $\sum_x$: the sum over all possible values.

For the sum of two dice we count the 36 outcomes: 6 of them give a sum of 7 ((1,6), (2,5), …, (6,1)), so $p(7) = 6/36$. Only (1,1) gives a sum of 2, so $p(2) = 1/36$.

> **In real life:** A pizza shop's "how many pizzas per order" distribution is a PMF: 1 pizza 55%, 2 pizzas 30%, 3 pizzas 10%, 4+ pizzas 5%. The owner plans dough stock from this table.

**Finding a constant with the normalization rule.** Since all probabilities must add up to 1, a PMF given "up to a constant" determines that constant.
- $p(x) = c \cdot x$ for $x = 1, 2, 3, 4$: $c(1 + 2 + 3 + 4) = 1 \Rightarrow c = 1/10$. Then $P(X \ge 3) = (3 + 4)/10 = 0.7$.
- $p(k) = c\,(1/2)^k$ for $k = 1, 2, \dots$: $c \sum_k (1/2)^k = c \times 1 = 1 \Rightarrow c = 1$.

A sanity check in practice: if the probabilities in your model add up to 0.9 or 1.1, the model is broken (a missing category, a double count, a bug in a softmax).

**Relative frequency as an estimate of the PMF.** In real data we don't know the PMF; we estimate it by counting. Roll a die 1,000 times and see a six 171 times: $\hat p(6) = 171/1000 = 0.171$. As the number of trials grows, relative frequencies approach the true probabilities (law of large numbers). A histogram of a discrete column is exactly an estimated PMF.

## PDF: for continuous, "density"

For a continuous variable **the probability of a single point is zero**. The probability that someone is *exactly* 170.000000… cm tall is 0. So we only talk about the probability of **intervals**, and we use a **probability density function (PDF)**:

$$P(a < X \le b) = \int_a^b f(x)\,dx, \qquad f(x) \ge 0, \qquad \int_{-\infty}^{\infty} f(x)\,dx = 1$$

- $f(x)$: the probability density function (PDF), the height of the curve at $x$.
- $a, b$: the two ends of the interval; $\int_a^b f(x)\,dx$: the area under the curve between $a$ and $b$.

Probability is the **area** under the curve. The height of the PDF is not a probability but a **density**: "how much probability per unit width in this region". That is why it can exceed 1. For example, a uniform variable between 0 and 0.5 has density 2 everywhere; the area is still $0.5 \times 2 = 1$.

> **In real life:** Think of population density on a map. "How many people live at this point?" The answer is 0, nobody lives on a point. But "how many people live in this district?" is density times area. A PDF is a density map of probability.

## CDF: "the probability of being at most x"

The **cumulative distribution function (CDF)** is defined the same way for discrete and continuous variables, which makes it the most universal tool:

$$F(x) = P(X \le x)$$

Properties:

- It starts at 0, rises to 1 and **never decreases**.
- For a discrete variable it rises **in steps**: at each value it jumps by that value's probability.
- For a continuous variable it rises **smoothly**. Its slope is the PDF: $f(x) = F'(x)$.
- The probability of any interval is a difference of two heights: $P(a < X \le b) = F(b) - F(a)$.

Below, pick a random variable and choose an interval with the a and b sliders. See the same probability as an area (or a sum of bars) on top, and as the difference of two heights at the bottom.

<!-- sim:pmfcdf -->

Try this in the simulation:

- With **Sum of two dice**, move a and b. The sum of the pink bars equals the length of the pink vertical line below.
- Switch to **Bus waiting time**. The median (6.93 min) is smaller than the mean (10 min). Why? See below.
- With **Height**, put a and b one SD below and above the mean (162 and 178): you'll see about 0.68.

**Properties every CDF has** (and how to check that a function can be a CDF):
1. It is **non-decreasing**: $x_1 < x_2 \Rightarrow F(x_1) \le F(x_2)$.
2. $F(x) \to 0$ as $x \to -\infty$ and $F(x) \to 1$ as $x \to +\infty$.
3. It is right-continuous; for a discrete variable it rises in **jumps** whose heights are the PMF values: $p(x) = F(x) - F(x^-)$.
4. For a continuous variable, the PDF is its derivative: $f(x) = F'(x)$, and $P(a < X \le b) = F(b) - F(a)$.

### Quantile: reading the CDF backwards

We ask the CDF "what is the probability at value x?". We can also ask the reverse: "below which value does 90% of the probability lie?". The answer is a **quantile**: $F^{-1}(0.9)$. The median is $F^{-1}(0.5)$. The delivery company's "within 3 days, 95% of the time" promise is the 0.95 quantile of delivery time.

## Expected value: the long-run average

The **expected value** ($E[X]$ or $\mu$) is the average of the results when the experiment is repeated many times. Each value is weighted by its probability:

$$E[X] = \sum_x x \cdot p(x) \quad \text{(discrete)}, \qquad E[X] = \int x\, f(x)\,dx \quad \text{(continuous)}$$

For a die: $E[X] = (1+2+3+4+5+6)/6 = 3.5$. A die never shows 3.5. The expected value is not "the most likely value" but the **balance point**: put the PMF bars on a seesaw and it balances at 3.5.

### Worked example: a carnival game

At a carnival the game goes like this: you pay 4 TL, roll a die, and win as many TL as the die shows. Is it worth playing?

Your gain is $G = X - 4$, where $X$ is the die value.

| Die ($x$) | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Gain ($x-4$) | −3 | −2 | −1 | 0 | +1 | +2 |
| Probability | 1/6 | 1/6 | 1/6 | 1/6 | 1/6 | 1/6 |

$$E[G] = \frac{-3-2-1+0+1+2}{6} = -0.5 \text{ TL}$$

You lose 50 kuruş per game on average. You can win a single game (if you roll a 5 or 6), but over 1000 games you lose about 500 TL. That is the casino business model: single games are random, the total is almost certain.

### Expected cost: for making decisions

Expected value is the basic tool for deciding under uncertainty.

> **In real life:** You're offered a 300 TL yearly "screen warranty" for your phone. The chance you break the screen in a year is 0.10 and a repair costs 2,000 TL. Expected cost without the warranty: $0.10 \times 2000 + 0.90 \times 0 = 200$ TL. The warranty costs 300 TL. On average, skipping it is 100 TL cheaper. (But if you can't absorb a sudden 2,000 TL bill, the warranty can still make sense as a risk-reduction product: that is what variance is about.)

The same logic is everywhere in machine learning:

- **Choosing a classification threshold:** if a false negative costs 500 TL and a false positive costs 20 TL, don't use the model's probability with a 0.5 threshold; use the threshold that minimizes expected cost. Predict positive if $p \cdot 500 > (1-p) \cdot 20$, i.e. $p > 20/520 \approx 0.038$.
- **Loss functions:** when we train a model, what we minimize is really the expected loss, $E[\text{loss}]$. The average loss on the training set is an estimate of it.
- **Reinforcement learning:** an agent's goal is to maximize the expected total reward.

## Variance and standard deviation: how much does it fluctuate?

Consider two investments. The first returns exactly 5% every year. The second returns +30% with probability 50% and −20% with probability 50%. Both have an expected return of 5%. But the second is much "bumpier". **Variance** measures that difference:

$$\operatorname{Var}(X) = E\big[(X - \mu)^2\big] = E[X^2] - (E[X])^2, \qquad \operatorname{SD}(X) = \sqrt{\operatorname{Var}(X)}$$

- $E[\cdot]$: the expected value (long-run average); $\mu = E[X]$: the mean of $X$.
- $(X - \mu)^2$: the squared distance of an outcome from the mean; $\operatorname{SD}$: the standard deviation.

Variance is the average squared distance from the mean. Its unit is squared (TL²), so to interpret it we use its square root, the **standard deviation**, which has the same unit as the variable.

For a die: $E[X^2] = (1+4+9+16+25+36)/6 = 91/6$, so $\operatorname{Var}(X) = 91/6 - 3.5^2 = 35/12 \approx 2.92$ and $\operatorname{SD} \approx 1.71$.

## Rules for expectation and variance

These rules save you from redoing every calculation from scratch.

| Rule | Formula | Intuition |
|---|---|---|
| Scale and shift | $E[aX + b] = aE[X] + b$ | Convert TL to dollars and the average converts too |
| | $\operatorname{Var}(aX + b) = a^2 \operatorname{Var}(X)$ | Adding 10 TL to everyone doesn't change the spread; doubling everything doubles the SD and quadruples the variance |
| Mean of a sum | $E[X + Y] = E[X] + E[Y]$ | **Always** true, no independence needed |
| Variance of a sum | $\operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y)$ | **Only** if independent (or correlation 0) |
| General form | $\operatorname{Var}(X+Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) + 2\operatorname{Cov}(X,Y)$ | Variables that rise and fall together make the sum swing more |

Check: for the sum of two dice $E = 3.5 + 3.5 = 7$, and since the dice are independent $\operatorname{Var} = 35/12 + 35/12 = 35/6 \approx 5.83$. Choose "Sum of two dice" in the simulation and you'll see SD $\sqrt{5.83} \approx 2.42$.

### Worked example: playing the carnival game 100 times

One game's gain is $G = X - 4$. By the rules, $E[G] = 3.5 - 4 = -0.5$ and $\operatorname{Var}(G) = \operatorname{Var}(X) = 2.92$ (subtracting 4 TL doesn't change the spread).

The total $T$ of 100 independent games:

- $E[T] = 100 \times (-0.5) = -50$ TL
- $\operatorname{Var}(T) = 100 \times 2.92 = 292$, so $\operatorname{SD}(T) = \sqrt{292} \approx 17.1$ TL

Notice: the average loss grew 100 times, but the SD grew only $\sqrt{100} = 10$ times. As the number of games grows, "luck" matters less and less in the total and the average dominates. This is the core maths behind why **diversification**, ensemble models and large samples work. (The law of large numbers and the central limit theorem will make this precise later.)

> **In real life:** Whether a single loan customer will default is very uncertain. But the total loss of 100,000 independent customers is surprisingly predictable. That's why a bank manages the portfolio, not the single customer. In the 2008 crisis, customers were not independent (they all depended on the same house prices): the covariance term exploded and the "predictable" total suddenly became unpredictable.

## Median and mean: which is the "typical" value?

The **median** is the value that splits the distribution in half: $F(m) = 0.5$. In symmetric distributions (a die, height) the median and mean coincide. In **skewed** distributions they separate.

The bus waiting time in the simulation follows an **exponential** distribution with mean 10 min. Its median is $10 \ln 2 \approx 6.93$ min. So half the passengers wait less than 7 minutes, but the occasional 30–40 minute wait pulls the mean up to 10.

> **In real life:** A country's average income is almost always higher than its median income: a few very rich people pull the mean up but can't move the median. A headline saying "the average salary is 50,000 TL" can mean that most workers earn less than 50,000 TL. That's why for right-skewed variables like income, house prices and waiting times, people look at the median.

Which one when?

- **Mean:** when totals matter (budget, total cost, the total loss over 100 games). Mean × count = total.
- **Median:** when you want to describe "a typical individual" and there are extreme values.
- Link to loss functions: the single number that minimizes squared error (MSE) is the **mean**; the single number that minimizes absolute error (MAE) is the **median**. Choosing between MSE and MAE in regression is really choosing between mean and median.

## Mixed distribution: both a point and a curve

Some variables are neither fully discrete nor fully continuous.

> **In real life:** The yearly claim amount of an insurance policy: 90% of customers file no claim (exactly 0 TL, a **point**), and the other 10% have a claim drawn from a continuous distribution with mean 20,000 TL (a **curve**). The same holds for daily rainfall (most days exactly 0 mm) and an e-commerce customer's monthly spend (most months 0 TL).

The CDF of such a variable makes a **jump** at 0 (to 0.90), then rises smoothly to 1. Its expected value is the weighted sum of the parts:

$$E[\text{claim}] = 0.90 \times 0 + 0.10 \times 20\,000 = 2\,000 \text{ TL}$$

The insurer must charge at least 2,000 TL in premium (plus costs and profit). For data like this, ML uses **zero-inflated** or **hurdle** models: first a classifier answers "zero or not?", then a regression model answers "if not zero, how much?". The Tweedie loss (available in LightGBM and XGBoost) does both in one model.

With the **Dirac delta** $\delta(x)$ (an infinitely thin spike of area 1 at 0), discrete and mixed variables can be written with a single "density": $f(x) = 0.90\,\delta(x) + 0.10\,g(x)$, where $g$ is the density of the claim size. The spike carries the 90% point mass; the curve carries the rest. To go back from a CDF to this form: find the jumps (they become delta spikes) and differentiate the smooth parts.

## Functions of a random variable: the distribution of Y = g(X)

We often transform variables: Celsius to Fahrenheit, price to log-price, error to squared error, the response time of the **fastest** of several servers. If X is random, $Y = g(X)$ is random too. How do we get its distribution?

**Expectation only (no distribution needed):** $E[g(X)] = \sum_x g(x)\,p(x)$ or $\int g(x) f(x)\,dx$. Example: X takes −1, 0, 1, 2 with probabilities 0.2, 0.3, 0.3, 0.2. For $Y = X^2 - 1$: $E[Y] = 0.2(0) + 0.3(-1) + 0.3(0) + 0.2(3) = 0.3$. Note that $E[X^2] \ne (E[X])^2$ in general.

**Linear transformations:** $Y = aX + b$ gives $E[Y] = aE[X] + b$, $\operatorname{SD}(Y) = |a|\operatorname{SD}(X)$, and the **shape** stays the same (a normal stays normal). °F = 1.8 × °C + 32: a mean of 20 °C with SD 5 becomes 68 °F with SD 9.

**The CDF method (any g):** write $F_Y(y) = P(g(X) \le y)$, rewrite the event in terms of X, use X's CDF, then differentiate if you need the PDF.

**Worked example.** $X \sim \text{Uniform}(0, 1)$ and $Y = X^2$.
$F_Y(y) = P(X^2 \le y) = P(X \le \sqrt y) = \sqrt y$ for $0 \le y \le 1$, so $f_Y(y) = \dfrac{1}{2\sqrt y}$. Squaring piles values up near 0: $P(Y \le 0.25) = 0.5$. A "uniform" input doesn't give a uniform output.

**Minimum and maximum: the fastest and the slowest server.** Three servers answer independently; each response time is exponential with mean 300 ms.
- The **fastest** answer: $P(\min > t) = P(X_1 > t)^3 = e^{-3t/300}$: again exponential, with mean **100 ms**. Asking three servers and taking the first answer cuts the average wait by 3.
- The **slowest** answer (you need all three, e.g. a page built from 3 microservices): $P(\max \le t) = P(X \le t)^3$. For t = 600 ms: a single service is done with probability $1 - e^{-2} = 0.865$, but all three only with $0.865^3 = $ **0.647**. Fan-out makes tail latency much worse.

These "min/max of several variables" are **order statistics**. The same reasoning gives the distribution of the largest claim in a year or the weakest link in a chain.

> **In real life:** Inverse transform sampling is the CDF method backwards: if $U \sim \text{Uniform}(0, 1)$ then $X = -\beta \ln(1 - U)$ is exponential with mean β. Simulation libraries create almost every distribution from uniform random numbers this way.

## Where is it in machine learning?

| Concept | Where it shows up in ML |
|---|---|
| Random variable | Every feature and target is an observation of a random variable |
| PMF | A classifier's output (softmax) is a PMF over classes; so is an LLM's next-token distribution |
| PDF | Density estimation, Gaussian mixture models, anomaly detection (low density = suspicious) |
| CDF and quantile | Quantile regression, prediction intervals, percentile-based outlier thresholds, normalizing features with a quantile transform |
| Expected value | Loss = expected error; threshold choice by expected cost; expected reward in RL |
| Variance | Bias-variance tradeoff, ensembles reducing variance, feature scaling |
| Median vs mean | MAE vs MSE, robust statistics |
| Mixed distribution | Zero-inflated and Tweedie models, hurdle models |

## Problems: how to detect them, how to fix them

**1. Summarizing a skewed variable with the mean alone.**
- *Detect:* a big gap between mean and median; the histogram has a long right tail.
- *Fix:* report the median and quantiles (e.g. p25, p75, p95) together. In modelling, try a log transform ($\log(1+x)$) or use MAE / quantile loss.
- *Mini example:* 9 employees earn 30,000 TL, 1 manager earns 300,000 TL. Mean = 57,000 TL, median = 30,000 TL. "The average employee earns 57,000 TL" is false for 9 people out of 10.

**2. Adding variances of dependent variables.**
- *Detect:* the predicted fluctuation of a total/portfolio is much smaller than what you actually observe. The correlation matrix of the variables has large values.
- *Fix:* add the covariance term: $\operatorname{Var}(X+Y) = \operatorname{Var}X + \operatorname{Var}Y + 2\operatorname{Cov}(X,Y)$. Or estimate the total directly by simulation / bootstrap.

**3. Treating a PDF height as a probability.**
- *Detect:* a "probability" greater than 1, or a single-point probability like $P(X = 170)$ being computed.
- *Fix:* for a continuous variable always ask about an **interval** and use a CDF difference: `norm.cdf(b) - norm.cdf(a)`.

**4. Fitting an ordinary regression model to a mixed variable.**
- *Detect:* a large share of the target is exactly 0; the model produces negative predictions or can never predict the zeros.
- *Fix:* use a two-stage (hurdle) model, a zero-inflated model, or the Tweedie loss.

## Python

```python
import numpy as np

# Discrete: PMF, E[X], Var(X) for the sum of two dice
rng = np.random.default_rng(0)
xs = np.arange(2, 13)
pmf = (6 - np.abs(xs - 7)) / 36
print(pmf.sum())                          # 1.0
E = (xs * pmf).sum()                      # 7.0
Var = ((xs - E) ** 2 * pmf).sum()         # 5.833
cdf = np.cumsum(pmf)
print(E, Var, cdf[xs == 9][0] - cdf[xs == 4][0])   # P(4 < X <= 9) = 0.667

# Check by simulation: roll two dice 100,000 times
s = rng.integers(1, 7, 100_000) + rng.integers(1, 7, 100_000)
print(s.mean(), s.var())                  # about 7.0 and 5.83

# Continuous: exponential waiting time (mean 10 min)
w = rng.exponential(10, 100_000)
print(w.mean(), np.median(w))             # ~10.0 and ~6.93
print(np.mean((w > 5) & (w <= 15)))       # P(5 < W <= 15) ~ 0.383
print(np.quantile(w, 0.95))               # 95% quantile ~ 29.96 min

# Carnival game: total gain over 100 games
games = rng.integers(1, 7, (20_000, 100)) - 4
total = games.sum(axis=1)
print(total.mean(), total.std())          # ~ -50 and ~ 17.1

# Mixed: insurance claims (90% zero, 10% mean 20,000)
claim = np.where(rng.random(100_000) < 0.9, 0, rng.exponential(20_000, 100_000))
print(claim.mean(), np.median(claim))     # ~2000 and 0
```

## Common mistakes

- **"The expected value is the most likely value."** No. A die's expected value is 3.5 and it never comes up. The most likely value is the **mode**.
- **Thinking $E[X^2] = (E[X])^2$.** The difference is exactly the variance; they are equal only when the variance is 0.
- **Thinking $E[g(X)] = g(E[X])$.** It fails for nonlinear functions. A mean time of 10 min doesn't mean the mean squared time is 100.
- **Thinking $\operatorname{Var}(X - Y) = \operatorname{Var}X - \operatorname{Var}Y$.** For independent variables, variances **add** even under subtraction: $\operatorname{Var}(X - Y) = \operatorname{Var}X + \operatorname{Var}Y$. Uncertainties don't cancel.
- **Using SD where variance belongs (or the reverse).** SD is in the same unit (TL), variance in squared units (TL²). For an independent sum, variances add; SDs don't.

## Test yourself

<details><summary><b>1. A box has 3 red and 2 blue balls. You draw 2 balls without replacement. X = number of red balls drawn. Find the PMF of X and E[X].</b></summary>

There are $\binom{5}{2} = 10$ equally likely pairs.

- $P(X=0)$: two blue, $\binom{2}{2} = 1$ way, so $1/10$.
- $P(X=1)$: one red, one blue, $3 \times 2 = 6$ ways, so $6/10$.
- $P(X=2)$: two red, $\binom{3}{2} = 3$ ways, so $3/10$.

Total $1/10 + 6/10 + 3/10 = 1$. ✓

$E[X] = 0 \cdot 0.1 + 1 \cdot 0.6 + 2 \cdot 0.3 = 1.2$. Intuition: each draw is red with probability 3/5, and there are two draws: $2 \times 3/5 = 1.2$ (expectation adds up even with dependence).
</details>

<details><summary><b>2. A shop's daily unit sales have mean 40 and SD 6. Each sale earns 25 TL profit and the daily fixed cost is 300 TL. What are the mean and SD of daily net profit? Of 30 independent days?</b></summary>

Net profit $K = 25X - 300$.

- $E[K] = 25 \times 40 - 300 = 700$ TL
- $\operatorname{SD}(K) = |25| \times 6 = 150$ TL (subtracting 300 TL doesn't change the SD)

Total over 30 independent days:

- $E = 30 \times 700 = 21{,}000$ TL
- $\operatorname{Var} = 30 \times 150^2 = 675{,}000$, so $\operatorname{SD} = \sqrt{675{,}000} \approx 822$ TL. Note: not $30 \times 150 = 4{,}500$.
</details>

<details><summary><b>3. A model gives the probability p that a transaction is fraud. Missing a fraud costs 1,000 TL; wrongly blocking a clean transaction costs 25 TL (customer annoyance). Above which p should you block?</b></summary>

If you don't block, the expected cost is $p \times 1000$. If you block, the expected cost is $(1-p) \times 25$.

Blocking is cheaper when $1000p > 25(1-p)$, i.e. $1025p > 25$, i.e. $p > 25/1025 \approx 0.024$.

Even if the model gives only a 2.4% fraud probability, blocking makes sense. A 0.5 threshold would be very expensive here: when costs are asymmetric, the threshold should be too.
</details>

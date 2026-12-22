## Why this topic?

Everything we want to know about a population is a **parameter**: the true conversion rate, the average delivery time, the failure rate of a machine. We never see it. We only see a sample, and from it we compute a number that we hope is close. This topic answers two questions:

1. What makes a "recipe" for guessing a parameter **good**? (unbiasedness, consistency, efficiency, MSE)
2. Is there a general recipe that works for almost any model? (yes: **maximum likelihood**, the engine behind linear regression, logistic regression and most of deep learning)

> **In real life:** A chef tastes one spoonful to judge the salt in a whole pot. The salt level of the pot is the **parameter**. "Stir, then taste one spoon" is the **estimator** (the recipe). "A bit too salty" today is the **estimate** (the result of the recipe on today's spoon). A bad recipe would be "taste only from the top without stirring": it's systematically wrong, however carefully you taste.

## Three words: parameter, estimator, estimate

| Word | Symbol | What it is | Example |
|---|---|---|---|
| Parameter | $\theta$ (e.g. $\mu$, $p$, $\lambda$) | A fixed, unknown number about the population | The true share of customers who churn |
| Estimator | $\hat{\theta}$ = a function of the sample | A recipe: "take the data, do this" | "Count churners in the sample, divide by n" |
| Estimate | a number, e.g. 0.21 | The recipe applied to one sample | 42 out of 200 = 0.21 |

The estimator is a **random variable**: a different sample gives a different estimate. That's why we can talk about its average, its spread and its distribution (the sampling distribution from earlier topics).

## What makes an estimator good?

<!-- fig:dartboard -->

**Bias.** On average over many samples, does the estimator hit the true value?
$$\text{Bias}(\hat\theta) = E[\hat\theta] - \theta$$

- $\theta$: the true (unknown) parameter; $\hat\theta$: its estimate computed from the data; $E[\hat\theta]$: the average of the estimates over many samples.

If the bias is 0 the estimator is **unbiased**. The sample mean is an unbiased estimator of $\mu$.

**Variance.** How much does the estimate jump from sample to sample? Its square root is the **standard error** from the previous topic.

**MSE (mean squared error).** Combines both:
$$\text{MSE}(\hat\theta) = E[(\hat\theta - \theta)^2] = \text{Bias}^2 + \text{Variance}$$

**Consistency.** As n grows, the estimate gets arbitrarily close to the truth. (Bias and variance both go to 0.) This is the minimum requirement: an estimator that doesn't improve with more data is broken.

**Efficiency.** Among unbiased estimators, the one with the smallest variance is the most efficient: it squeezes the most information out of the same data.

> **In real life:** Two bathroom scales. Scale A always shows 2 kg too much but barely fluctuates (biased, low variance). Scale B is right on average but jumps ±3 kg each time you step on it (unbiased, high variance). For tracking your weight week by week, A is actually more useful: you can subtract the 2 kg. Lower MSE can beat zero bias.

The same ideas as a race between estimators:

<!-- fig:estrace -->

**Worked example (why n − 1).** The sample is 4, 7, 9, 12. Mean = 8. Squared deviations: 16, 1, 1, 16, sum = 34.
- Divide by n: 34 / 4 = **8.5**
- Divide by n − 1: 34 / 3 = **11.33**

Why is ÷n too small on average? The deviations are measured from the **sample** mean, which sits in the middle of these particular points, closer to them than the true μ is. So the squared deviations are a bit too small; dividing by n − 1 instead of n corrects exactly that. On average, ÷n gives $\frac{n-1}{n}\sigma^2$: with n = 4 that's 25% too small.

## Maximum likelihood: the general recipe

The idea in one sentence: **choose the parameter value that makes the data you actually saw the most probable.**

The **likelihood** is the probability of the observed data, viewed as a function of the parameter:
$$L(\theta) = P(\text{data} \mid \theta) = \prod_{i=1}^{n} f(x_i \mid \theta)$$

- $f(x_i \mid \theta)$: the probability (or density) of the $i$-th observation when the parameter is $\theta$; $\prod$: multiply over all observations (assumed independent).

The data is fixed; θ moves. The **maximum likelihood estimate** is
$$\hat\theta_{MLE} = \arg\max_\theta L(\theta) = \arg\max_\theta \log L(\theta)$$

- $\arg\max_\theta$: "the value of $\theta$ that makes the function largest"; $\hat\theta_{MLE}$: that value.

We almost always maximize the **log-likelihood**: the log turns the product into a sum (easy to differentiate), avoids numbers like $10^{-300}$ that computers round to 0, and has its peak at the same θ because log is increasing.

> **In real life:** You find wet streets in the morning. Hypotheses: "it rained", "a street-cleaning truck passed", "a pipe burst". Likelihood asks: under which hypothesis is "all streets in the city are wet" most probable? Rain wins. That's maximum likelihood thinking. (It ignores how common each cause is in advance; adding that is the Bayesian step, next topics.)

**Worked example 1 (coin).** 10 flips, 7 heads. With a heads probability p:
$$L(p) = p^7 (1-p)^3, \qquad \log L(p) = 7\log p + 3\log(1-p)$$
Set the derivative to 0: $\frac{7}{p} - \frac{3}{1-p} = 0 \Rightarrow 7(1-p) = 3p \Rightarrow p = 0.7$.
Check: $L(0.5) = 0.5^{10} = 0.00098$, $L(0.7) = 0.7^7 \times 0.3^3 = 0.00222$. The data is about 2.3 times more probable under p = 0.7 than under a fair coin. In general the MLE is $\hat p = k/n$: the observed share. The recipe confirms common sense.

**Worked example 2 (Poisson).** Calls per hour over 12 hours: 3, 5, 2, 4, 6, 3, 1, 4, 5, 2, 4, 3 (total 42). For a Poisson with rate λ:
$$\log L(\lambda) = \sum x_i \log\lambda - n\lambda - \sum \log(x_i!)$$

- $x_i$: the number of calls in hour $i$; $n$: the number of hours (12); $\lambda$: the average call rate per hour.

Derivative: $\frac{\sum x_i}{\lambda} - n = 0 \Rightarrow \hat\lambda = \bar x = 42/12 = 3.5$ calls per hour.

Try both examples yourself:

<!-- sim:mlelab -->

**Worked example 3 (normal).** For a normal distribution, the MLE of $\mu$ is $\bar x$, and the MLE of $\sigma^2$ is $\frac{1}{n}\sum(x_i - \bar x)^2$: the **÷n** version. So MLE is not always unbiased. It is consistent, and for large n the difference vanishes.

### Why MLE is so popular

| Property | Meaning |
|---|---|
| Consistent | Converges to the truth as n grows (when the model is right) |
| Asymptotically normal | For large n, $\hat\theta \approx N(\theta, SE^2)$: we get confidence intervals almost for free |
| Asymptotically efficient | For large n, no unbiased estimator has smaller variance (it reaches the Cramér–Rao lower bound) |
| Invariant | The MLE of $g(\theta)$ is $g(\hat\theta)$. MLE of the odds = $\hat p/(1-\hat p)$ |
| General | Works for any model where you can write down $P(\text{data} \mid \theta)$ |

The other classic recipe is the **method of moments**: set sample moments equal to theoretical ones (sample mean = μ, sample variance = σ²) and solve. Simple, often a good starting value, usually less efficient than MLE.

## Where it shows up in ML

Most loss functions are negative log-likelihoods in disguise:

| Model | Assumption about the data | Negative log-likelihood = |
|---|---|---|
| Linear regression | $y = X\beta + \varepsilon$, $\varepsilon \sim N(0, \sigma^2)$ | Sum of squared errors (OLS = MLE) |
| Logistic regression | $y \sim \text{Bernoulli}(\sigma(X\beta))$ | Log loss / binary cross-entropy |
| Softmax classifier, neural nets | $y \sim \text{Categorical}(\text{softmax}(z))$ | Categorical cross-entropy |
| Poisson regression | counts $\sim \text{Poisson}(e^{X\beta})$ | Poisson deviance |
| Language models | next token $\sim$ Categorical | Cross-entropy per token (perplexity = its exponential) |
| Naive Bayes, Gaussian mixtures, HMMs | Each has its own likelihood | Fitted by MLE (counts, or the EM algorithm) |

**MLE + a prior = MAP.** Adding $\log P(\theta)$ to the log-likelihood gives maximum a posteriori estimation. A Gaussian prior on the weights adds $-\lambda\|\beta\|^2$: that's **L2 regularization (Ridge)**. A Laplace prior gives **L1 (Lasso)**. Regularization is "MLE that doesn't fully trust a small sample".

> **In real life:** When you train a classifier with `log_loss`, you are doing maximum likelihood: you are asking "which weights make the labels I saw the most probable?". When you add `C=0.1` in scikit-learn's LogisticRegression, you are adding a prior that says "weights are probably small".

## Problems and how to fix them

**1. Zero counts give impossible estimates.**
- *Detect:* an MLE of exactly 0 or 1 (0 clicks in 10 views gives a CTR of 0%; a word never seen in spam gets probability 0 in Naive Bayes and wipes out the whole product).
- *Fix:* add a prior / smoothing. Laplace (add-one) smoothing: $\hat p = \frac{k+1}{n+2}$.
- *Example:* 0 clicks in 10 views: MLE = 0, smoothed = 1/12 ≈ 0.083. With 0 in 10,000 views, smoothed = 0.0001: the prior fades as data grows.

**2. Overfitting with many parameters.**
- *Detect:* training likelihood keeps improving, validation likelihood (log loss) gets worse; huge coefficients; perfect separation warnings in logistic regression.
- *Fix:* regularization (MAP), fewer parameters, more data, early stopping.

**3. Small-sample bias.**
- *Detect:* n is small and the estimator is known to be biased (variance ÷n, MLE of σ).
- *Fix:* use the unbiased version (`ddof=1`) or a bias correction; or accept it knowingly if its MSE is lower.

**4. Numerical underflow.**
- *Detect:* likelihood = 0, `nan` or `-inf` in the optimizer.
- *Fix:* always work with log-likelihood; use `logsumexp`; clip probabilities away from 0 and 1 (`np.clip(p, 1e-12, 1-1e-12)`).

**5. Several peaks or a flat likelihood.**
- *Detect:* different starting points give different answers (mixtures, neural nets); a very flat log-likelihood (huge SE).
- *Fix:* multiple random starts, better initial values (method of moments), simpler or reparameterized model, more data.

**6. The model is wrong (misspecified).**
- *Detect:* MLE assumes the distribution; residual plots, QQ-plots and goodness-of-fit checks show it doesn't fit (heavy tails, overdispersion: variance much larger than the mean for "Poisson" counts).
- *Fix:* a better distribution (Student-t, negative binomial), robust estimators (median, Huber loss), robust standard errors.

## Python

```python
import numpy as np
from scipy import stats, optimize

# Coin: closed form vs numeric maximization
k, n = 7, 10
nll = lambda p: -(k * np.log(p) + (n - k) * np.log(1 - p))
res = optimize.minimize_scalar(nll, bounds=(1e-6, 1 - 1e-6), method="bounded")
print(res.x, k / n)                                  # 0.7, 0.7

# Poisson: MLE = mean
calls = np.array([3, 5, 2, 4, 6, 3, 1, 4, 5, 2, 4, 3])
print(calls.mean())                                   # 3.5

# Normal: scipy's .fit is MLE (note: the scale uses ÷n)
x = np.array([4, 7, 9, 12])
mu, sigma = stats.norm.fit(x)
print(mu, sigma**2, x.var(ddof=0), x.var(ddof=1))     # 8.0, 8.5, 8.5, 11.33

# Any distribution: minimize the negative log-likelihood yourself
waits = np.array([2.0, 4.0, 6.0, 1.5, 3.2])           # minutes between buses
nll_exp = lambda lam: -np.sum(stats.expon.logpdf(waits, scale=1 / lam[0]))
print(optimize.minimize(nll_exp, x0=[1.0], bounds=[(1e-6, None)]).x, 1 / waits.mean())

# Logistic regression = MLE; the log-likelihood is printed by statsmodels
import statsmodels.api as sm
rng = np.random.default_rng(0)
X = sm.add_constant(rng.normal(size=(300, 2)))
y = rng.binomial(1, 1 / (1 + np.exp(-(X @ [0.5, 1.0, -2.0]))))
fit = sm.Logit(y, X).fit(disp=0)
print(fit.params, fit.llf)                            # estimates and log L at the MLE
```

## Common mistakes

- **Calling the likelihood a probability distribution over θ.** $L(\theta)$ doesn't integrate to 1 over θ. "The probability that p = 0.7" is a Bayesian statement; it needs a prior.
- **Assuming MLE is unbiased.** Often it isn't for small n (σ², many ratios). It is consistent.
- **Maximizing the raw likelihood** instead of the log-likelihood (underflow).
- **Forgetting that MLE trusts the model.** If the distribution is wrong, the "best" parameter of a wrong model can be misleading.
- **Reading regularized coefficients as plain MLE.** With a penalty they are shrunk toward 0 on purpose.

## Test yourself

<details><summary><b>1. A lazy analyst's estimator ignores the data and always answers "the average is 50". Is it unbiased? What is its variance? Is it consistent?</b></summary>

Its variance is 0 (it never changes). It is unbiased only if the true mean happens to be exactly 50; otherwise its bias is 50 − μ and never shrinks, so it is **not consistent**. Low variance alone means nothing. This is the extreme "high bias, zero variance" corner of the dartboard.
</details>

<details><summary><b>2. Waiting times between buses (exponential, rate λ): 2, 4 and 6 minutes. What is the MLE of λ, and of the mean waiting time?</b></summary>

$\log L(\lambda) = n\log\lambda - \lambda\sum x_i$. Derivative: $n/\lambda - \sum x_i = 0 \Rightarrow \hat\lambda = n/\sum x_i = 3/12 = 0.25$ per minute. The mean waiting time is $1/\lambda$, and by invariance its MLE is $1/0.25 = 4$ minutes, the sample mean.
</details>

<details><summary><b>3. A colleague says "logistic regression isn't statistics, it just minimizes log loss". What do you answer? And what changes when they add L2 regularization?</b></summary>

Minimizing log loss **is** maximizing the Bernoulli log-likelihood, so plain logistic regression is maximum likelihood estimation. Adding an L2 penalty $\lambda\|\beta\|^2$ is equivalent to putting a Gaussian prior $N(0, \frac{1}{2\lambda})$ on each weight and taking the posterior mode: MAP estimation. Same machinery, plus a belief that weights are small.
</details>

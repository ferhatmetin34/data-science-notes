When an ordinary model is trained, each parameter gets a single number: the regression slope is $-0.92$, the weight matrix has these values. **Bayesian ML** treats parameters not as unknown constants but as random variables with uncertainty, and at the end of training it returns a **posterior distribution** instead of a single value: "the slope is most likely between $-1.3$ and $-0.5$". The [Bayesian inference](#bayes-cikarim) page set up this idea for one-parameter statistics problems; this page carries it over to machine learning models and explains how the posterior is computed in practice: closed form, **MCMC** (sampling), **variational inference** (approximate optimization), the **Laplace approximation**, and the **Gaussian process**, which puts a prior on functions.

The practical value is a reliable measure of uncertainty next to each prediction. When a credit model says "this customer's default probability is 3%", it matters whether that was learned from 30 similar customers or from 30,000. A Bayesian model can say "I am not sure" with little data and in regions the data never covered; a single-value model is wrong with the same confidence.

**In short:** Bayesian ML learns the distribution of parameters and predictions; the real work is computing the posterior, which is done with closed forms, MCMC, variational inference and the Laplace approximation.

## Bayes' theorem on a model

Let $\mathcal{D}$ be the data and $w$ the model parameters. Bayes' theorem:

$$
p(w \mid \mathcal{D}) = \frac{p(\mathcal{D} \mid w)\, p(w)}{p(\mathcal{D})}, \qquad p(\mathcal{D}) = \int p(\mathcal{D} \mid w)\, p(w)\, dw
$$

**Terms:**
- $p(w)$: the **prior**, the belief about the parameters before seeing data (for example "weights are close to zero").
- $p(\mathcal{D} \mid w)$: the **likelihood**, the probability of the data given parameters $w$. This is what ordinary training maximizes.
- $p(w \mid \mathcal{D})$: the **posterior**, the belief about the parameters after the data.
- $p(\mathcal{D})$: the **evidence** (marginal likelihood), the average likelihood over all parameter values. It is used to compare models, and it is the hard part to compute.

A prediction does not use a single $w$; it weights every possible $w$ by its posterior probability. This is the **posterior predictive distribution**:

$$
p(y_* \mid x_*, \mathcal{D}) = \int p(y_* \mid x_*, w)\, p(w \mid \mathcal{D})\, dw
$$

**Terms:**
- $x_*$, $y_*$: a new input and its unknown output.
- $p(y_* \mid x_*, w)$: the model's prediction for a particular $w$.
- The integral averages the predictions of all parameter values; this is how parameter uncertainty is carried into prediction uncertainty.

The link to single-value training is this: the mode of the posterior is the **MAP** (maximum a posteriori) estimate, and the $-\log p(w)$ term is a regularization penalty. A Gaussian prior corresponds to L2 regularization (ridge), a Laplace prior to L1 regularization (lasso). So a regularized model is a Bayesian model that uses only the peak of the posterior; the Bayesian approach also accounts for the width around the peak.

**In short:** the posterior is the product of prior and likelihood; a prediction averages over all parameter values, and MAP is the Bayesian counterpart of regularized training.

## Closed form: Bayesian linear regression

If the likelihood is Gaussian ($y = w^\top x + \varepsilon$, $\varepsilon \sim \mathcal{N}(0, \sigma^2)$) and the prior is Gaussian ($w \sim \mathcal{N}(0, \alpha^{-1} I)$), the posterior is also Gaussian (conjugacy). Collecting the quadratic terms in the exponent and completing the square gives:

$$
p(w \mid \mathcal{D}) = \mathcal{N}(m_N, S_N), \qquad S_N = \left(\alpha I + \tfrac{1}{\sigma^2} X^\top X\right)^{-1}, \qquad m_N = \tfrac{1}{\sigma^2} S_N X^\top y
$$

and the prediction at a new point:

$$
p(y_* \mid x_*, \mathcal{D}) = \mathcal{N}\!\left(m_N^\top x_*,\; \sigma^2 + x_*^\top S_N x_*\right)
$$

**Terms:**
- $X$: the $n \times d$ design matrix of inputs; $y$ the output vector.
- $\alpha$: the prior precision (1 / prior variance); a large $\alpha$ pulls the weights harder towards zero. $m_N$ is exactly the ridge regression solution with penalty $\lambda = \alpha \sigma^2$.
- $S_N$: the posterior covariance; as data grow, $X^\top X$ grows and $S_N$ shrinks.
- $\sigma^2$: uncertainty from noise, which does not shrink with data (aleatoric uncertainty).
- $x_*^\top S_N x_*$: the part from parameter uncertainty (epistemic uncertainty); it grows where data are sparse.

**Worked example: a one-parameter model.** $y = w x + \varepsilon$, $\sigma = 1$, prior $w \sim \mathcal{N}(0, 1)$ ($\alpha = 1$). Three observations: $(1,\, 2.1)$, $(2,\, 3.9)$, $(3,\, 6.2)$.

| Step | Calculation | Result |
|---|---|---|
| 1 | $\sum x_i^2 = 1 + 4 + 9$ | 14 |
| 2 | $\sum x_i y_i = 2.1 + 7.8 + 18.6$ | 28.5 |
| 3 | Posterior precision $= \alpha + \sum x_i^2/\sigma^2 = 1 + 14$ | 15 |
| 4 | $m_N = (\sum x_i y_i / \sigma^2) / 15$ | 1.90 |
| 5 | $s_N = 1/\sqrt{15}$ | 0.258 |
| 6 | Comparison: OLS $= 28.5 / 14$ | 2.036 |
| 7 | Prediction at $x_* = 4$: $1.90 \times 4$ with sd $\sqrt{1 + 16/15}$ | 7.60 ± 1.44 |

The prior pulls the slope slightly towards zero (1.90 instead of 2.036). Precisions add up: the prior contributes information worth one observation, the three observations contribute 14. The uncertainty of the prediction at $x_* = 4$ comes from the noise (1) and from slope uncertainty ($16/15$); the second term grows as $x_*$ grows.

**In short:** with a Gaussian prior and likelihood the posterior is Gaussian in closed form; its mean is the ridge solution, and the predictive uncertainty is the sum of noise and parameter uncertainty.

<!-- sim -->

**How to read the chart:** pink dots are observations, the dashed line is the true relation, thin blue lines are 25 lines drawn from the posterior, and the shaded band is the 95% predictive interval. The light blue background marks where the data lie. With a single observation the lines fan out widely; narrowing the data range makes the band widen quickly outside the data. Lowering the prior sd to 3 strengthens the prior, pulls the parameters towards zero and moves the line away from the data.

## MCMC: drawing samples from the posterior

For models such as logistic regression or a neural network the posterior has no closed form; the evidence integral cannot be computed. **Markov chain Monte Carlo** (MCMC) is the general name for methods that draw samples from the posterior without normalizing it. The idea is to build a Markov chain whose stationary distribution is the posterior, run it for a long time and use the points it visits as samples.

**Metropolis-Hastings** is the most basic MCMC algorithm. From the current point $w$ a candidate $w'$ is proposed (for example $w' = w + \text{noise}$), and it is accepted with probability:

$$
A(w \to w') = \min\!\left(1,\; \frac{p(\mathcal{D} \mid w')\,p(w')}{p(\mathcal{D} \mid w)\,p(w)} \cdot \frac{q(w \mid w')}{q(w' \mid w)}\right)
$$

**Terms:**
- $q(w' \mid w)$: the **proposal distribution**; if it is symmetric (a Gaussian random walk), the second ratio is 1.
- The evidence $p(\mathcal{D})$ cancels in the ratio, so the posterior never needs normalizing. This is what makes MCMC possible.
- If the candidate is rejected, the chain stays where it is, and that point is counted again as a sample.

Why does it work? This acceptance rule satisfies **detailed balance**: $\pi(w)\,T(w \to w') = \pi(w')\,T(w' \to w)$. Under the posterior $\pi$, the flow from $w$ to $w'$ equals the flow back, which means $\pi$ is the stationary distribution of the chain.

**Worked example: a coin.** 7 heads in 10 tosses with a flat prior; the posterior is proportional to $\theta^7(1-\theta)^3$ (Beta(8, 4)). Start at $\theta = 0.30$:

| Step | Current $\theta$ | Candidate $\theta'$ | Ratio $p(\theta')/p(\theta)$ | Acceptance prob. | Uniform $u$ | Decision | New $\theta$ |
|---|---|---|---|---|---|---|---|
| 1 | 0.30 | 0.45 | 8.288 | 1 | 0.62 | accept | 0.45 |
| 2 | 0.45 | 0.62 | 3.108 | 1 | 0.80 | accept | 0.62 |
| 3 | 0.62 | 0.95 | 0.045 | 0.045 | 0.30 | reject | 0.62 |
| 4 | 0.62 | 0.55 | 0.718 | 0.718 | 0.50 | accept | 0.55 |
| 5 | 0.55 | 0.70 | 1.603 | 1 | 0.90 | accept | 0.70 |

A move to a more probable point is always made (steps 1, 2, 5); a move to a less probable point is made with probability equal to the ratio (step 4 accepted, step 3 rejected). So the chain spends more time in the dense part of the posterior but still visits the tails.

**Better samplers.** A random walk moves slowly in high dimensions. **Gibbs sampling** draws each parameter from its conditional distribution given the others; when those conditionals are known, the acceptance rate is 1. **Hamiltonian Monte Carlo** (HMC) uses the gradient of the log-posterior to jump to distant but probable points; **NUTS** is the version that tunes its own number of steps and is the default in Stan and PyMC.

**Diagnostics.** MCMC results can be trusted only if the chain has converged. The first draws carry the influence of the starting point and are discarded (**burn-in**). Several chains are started from different points; **R-hat**, which compares between-chain and within-chain variance, should be below 1.01. Consecutive draws are dependent, so the **effective sample size** (ESS) is smaller than the actual number of draws, and standard errors are computed from the ESS.

```mermaid
flowchart LR
  A["Start 4 chains from different points"] --> B["Each step: propose, accept or reject"]
  B --> C["Discard burn-in draws"]
  C --> D{"R-hat < 1.01 and enough ESS?"}
  D -->|no| E["Run longer, tune the step size, reparameterize the model"]
  E --> B
  D -->|yes| F["Compute means, intervals and predictions from the draws"]
```

**In short:** MCMC draws samples from an unnormalized posterior; Metropolis-Hastings satisfies detailed balance through its acceptance rule, HMC and NUTS speed up with gradients, and R-hat and ESS check convergence.

## Variational inference: finding the posterior approximately by optimization

MCMC is exact but slow; it is impractical for models with millions of parameters and for large data. **Variational inference** (VI) represents the posterior approximately with a $q_\phi(w)$ from a simple family (for example independent Gaussians) and optimizes $\phi$ so that $q$ is as close as possible to the posterior. Closeness is measured with the KL divergence. $\mathrm{KL}(q \,\|\, p(w \mid \mathcal{D}))$ cannot be computed directly because it contains the evidence, but the log-evidence decomposes as:

$$
\log p(\mathcal{D}) = \underbrace{\mathbb{E}_{q}\big[\log p(\mathcal{D} \mid w)\big] - \mathrm{KL}\big(q(w) \,\|\, p(w)\big)}_{\text{ELBO}(\phi)} + \mathrm{KL}\big(q(w) \,\|\, p(w \mid \mathcal{D})\big)
$$

**Terms:**
- **ELBO** (evidence lower bound): since the last KL term is non-negative, it is a lower bound on the log-evidence.
- $\mathbb{E}_{q}[\log p(\mathcal{D} \mid w)]$: the fit term, the average log-likelihood of the data under parameters drawn from $q$.
- $\mathrm{KL}(q \,\|\, p(w))$: a regularization term that keeps $q$ close to the prior.
- The left-hand side does not depend on $\phi$, so maximizing the ELBO is the same as minimizing the KL between $q$ and the true posterior.

The ELBO's gradient is computed with the **reparameterization trick**: writing $w = \mu + \sigma \odot \epsilon$ with $\epsilon \sim \mathcal{N}(0, I)$ moves the randomness into $\epsilon$, so ordinary backpropagation through $\mu$ and $\sigma$ works. Combined with mini-batches, VI scales to large data (stochastic VI). The same ELBO is the loss of the VAE on the [generative models](#generative) page.

The direction of the KL matters. $\mathrm{KL}(q \,\|\, p)$ heavily penalizes $q$ being large where $p$ is small, so VI is **mode-seeking** and tends to underestimate the spread of the posterior. The reverse direction, $\mathrm{KL}(p \,\|\, q)$, is **mass-covering** and matches moments (expectation propagation uses this direction).

**In short:** VI represents the posterior approximately with a simple $q$ and finds it by maximizing the ELBO; it is fast and scalable but can underestimate uncertainty.

## The Laplace approximation and the Gaussian process

The **Laplace approximation** is the simplest approach: it finds the mode of the posterior (MAP) and builds a Gaussian there from the second derivative (Hessian) of the log-posterior: $p(w \mid \mathcal{D}) \approx \mathcal{N}(w_{\text{MAP}}, H^{-1})$. It is cheap and works well when the posterior is symmetric and has a single peak; for a skewed posterior it puts the mean in the wrong place.

A **Gaussian process** puts a prior directly on functions instead of parameters: function values at any set of points are jointly normal, with a kernel setting how they relate. In regression the posterior is in closed form, and it can be seen as Bayesian linear regression generalized to infinitely many features. The formulas and an application are covered in detail on the [Bayesian optimization](#bayesian-opt) page. A GP's cost grows as $O(n^3)$ in the number of observations, so sparse GP or inducing-point methods are used on large data.

**Bayesian neural networks.** A full posterior is impractical for neural networks; common approaches are VI (Bayes by Backprop), **MC dropout** (leaving dropout on at test time and taking several predictions; Gal and Ghahramani show this is a VI approximation), **deep ensembles** (averaging several networks trained from different starts) and a Laplace approximation on the last layer.

**In short:** the Laplace approximation builds a Gaussian at the mode and a GP puts a prior on functions; in neural networks uncertainty is usually approximated with MC dropout, deep ensembles or VI.

## Comparing the methods: pros, cons and use cases

| Method | How it works | Pros | Cons | Typical use |
|---|---|---|---|---|
| Closed form (conjugate) | A formula | Exact and instant | Only for matching prior-likelihood pairs | Bayesian linear regression, beta-binomial A/B tests |
| MCMC (NUTS) | Sampling | Asymptotically exact, captures skewed and multimodal posteriors | Slow; costly with big data and many parameters; needs convergence checks | Hierarchical models, risk models, scientific analysis (Stan, PyMC) |
| Variational inference | Optimization | Fast, scales to big data with mini-batches | Underestimates uncertainty, depends on the approximating family | VAE, topic models (LDA), large-scale Bayesian models |
| Laplace | Gaussian at the mode | Very cheap, adds onto existing training | Wrong for skewed posteriors | Quick uncertainty, GLMs, last-layer Laplace |
| Gaussian process | Prior on functions | Well-calibrated uncertainty, strong with little data | $O(n^3)$; weak in high dimensions | Bayesian optimization, time series, spatial data |

**When to use Bayesian ML?** When data are scarce, when uncertainty is part of the decision (credit limits, medical decisions, inventory), when prior knowledge exists (results of earlier campaigns), or when information must be shared across groups (hierarchical models). When data are very large and only point predictions are needed, ordinary training is usually enough and much cheaper.

## Where do sources differ?

| Topic | One view | Another view |
|---|---|---|
| Choosing priors | Gelman et al. recommend weakly informative priors; the prior is a modelling decision. | The objective Bayes school (Jeffreys, reference priors) argues that priors should be data-independent and as "uninformative" as possible. |
| Trust in VI | Blei et al. see VI as practical and adequate at scale. | Yao et al. (2018) show that VI systematically underestimates variance and that results should be checked with diagnostics such as PSIS. |
| Bayes for neural networks | Wilson and Izmailov argue that Bayesian deep learning improves calibration and generalization. | Lakshminarayanan et al. show that simple deep ensembles are better calibrated than most Bayesian approaches. |
| MAP versus the full posterior | Some ML books present MAP as a practical shortcut within the Bayesian framework. | Others stress that MAP depends on the parameterization and throws away uncertainty entirely. |

## In Python

The code has three steps. The first computes the closed-form Bayesian linear regression posterior on six observations of coffee sales against temperature, and compares the predictive interval inside and outside the data. The second samples the posterior of a 40-observation logistic regression with our own Metropolis-Hastings in four chains, computes R-hat and ESS, and compares the result with the Laplace approximation. The third fits a Gaussian to a Beta(2, 8) posterior with the two KL directions.

```python
import numpy as np, pandas as pd
pd.set_option("display.width", 200, "display.max_columns", None)
from scipy.stats import norm, beta
from scipy.optimize import minimize
from scipy.special import expit

# 1) Bayesian linear regression: coffee sales ~ temperature (little data)
rng = np.random.default_rng(3)
x = rng.uniform(0, 30, 6); y = 50 - 1.2 * x + rng.normal(0, 4, 6)
X = np.column_stack([np.ones_like(x), x])
alpha, sigma = 1 / 10000, 4.0                     # weak prior: w ~ N(0, 100² I), noise σ = 4
S = np.linalg.inv(alpha * np.eye(2) + X.T @ X / sigma ** 2)   # posterior covariance
m = S @ X.T @ y / sigma ** 2                                  # posterior mean
ols = np.linalg.lstsq(X, y, rcond=None)[0]
print("OLS:", ols.round(3), "| posterior mean:", m.round(3), "| slope sd:", np.sqrt(S[1, 1]).round(3))
for x0 in [15, 45]:                                # prediction inside and outside the data
    f = np.array([1, x0]); sd = np.sqrt(sigma ** 2 + f @ S @ f)
    print(f"x = {x0}: prediction {f @ m:.1f}, 95% predictive interval ±{1.96 * sd:.1f}")

# 2) MCMC: logistic regression posterior with Metropolis-Hastings
rng = np.random.default_rng(0)
xs = rng.normal(0, 1, 40); ys = (rng.random(40) < expit(-0.5 + 1.5 * xs)).astype(float)
def log_post(w):                                   # prior N(0, 5²) + Bernoulli likelihood
    z = w[0] + w[1] * xs
    return -np.sum(w ** 2) / 50 + np.sum(ys * z - np.logaddexp(0, z))
def mh(seed, n=6000, step=0.5):
    r = np.random.default_rng(seed); w = r.normal(0, 2, 2); lp = log_post(w); out = []; acc = 0
    for _ in range(n):
        w2 = w + step * r.normal(size=2); lp2 = log_post(w2)
        if np.log(r.random()) < lp2 - lp:          # acceptance probability min(1, p(w')/p(w))
            w, lp = w2, lp2; acc += 1
        out.append(w.copy())
    return np.array(out[1000:]), acc / n           # first 1000 draws are burn-in
chains = [mh(s) for s in range(4)]
draws = np.array([c[0] for c in chains])          # (chain, draw, parameter)
def rhat(d):                                       # Gelman-Rubin
    n = d.shape[1]; B = n * d.mean(1).var(ddof=1); W = d.var(1, ddof=1).mean()
    return np.sqrt(((n - 1) / n * W + B / n) / W)
def ess(c):                                        # effective sample size from autocorrelation
    c = c - c.mean(); ac = np.correlate(c, c, "full")[len(c) - 1:] / (c.var() * len(c))
    k = np.argmax(ac < 0.05); return len(c) / (1 + 2 * ac[1:k].sum())
# Laplace approximation: mode + Hessian
mode = minimize(lambda w: -log_post(w), [0, 0]).x
p = expit(mode[0] + mode[1] * xs); H = np.array([[np.sum(p * (1 - p)), np.sum(p * (1 - p) * xs)],
                                                 [np.sum(p * (1 - p) * xs), np.sum(p * (1 - p) * xs ** 2)]]) + np.eye(2) / 25
lap_sd = np.sqrt(np.diag(np.linalg.inv(H)))
print(pd.DataFrame({"parameter": ["w0 (intercept)", "w1 (slope)"],
                    "MCMC mean": draws.reshape(-1, 2).mean(0), "MCMC sd": draws.reshape(-1, 2).std(0),
                    "Laplace mod": mode, "Laplace sd": lap_sd,
                    "R-hat": [rhat(draws[:, :, j]) for j in range(2)],
                    "ESS (chain 1)": [ess(draws[0, :, j]) for j in range(2)]}).round(3))
print("acceptance rate:", round(np.mean([c[1] for c in chains]), 3))

# 3) Variational inference: fit a Gaussian q to a Beta(2, 8) posterior, both KL directions
grid = np.linspace(1e-4, 1 - 1e-4, 20001); p_ = beta.pdf(grid, 2, 8); dx = grid[1] - grid[0]
def kl_qp(t):                                      # KL(q || p): the direction VI uses
    q = norm.pdf(grid, t[0], np.exp(t[1])); q = q / (q.sum() * dx)
    return np.sum(q * (np.log(q + 1e-300) - np.log(p_ + 1e-300))) * dx
def kl_pq(t):                                      # KL(p || q): the EP-like direction
    q = norm.pdf(grid, t[0], np.exp(t[1])); q = q / (q.sum() * dx)
    return np.sum(p_ * (np.log(p_ + 1e-300) - np.log(q + 1e-300))) * dx
a = minimize(kl_qp, [0.2, np.log(0.1)], method="Nelder-Mead").x
b = minimize(kl_pq, [0.2, np.log(0.1)], method="Nelder-Mead").x
def summary(dens):                                    # mean, sd, mode on the grid
    w = dens / (dens.sum() * dx); mu = np.sum(grid * w) * dx
    return mu, np.sqrt(np.sum((grid - mu) ** 2 * w) * dx), grid[np.argmax(w)]
rows = [summary(p_), summary(norm.pdf(grid, a[0], np.exp(a[1]))), summary(norm.pdf(grid, b[0], np.exp(b[1])))]
print(pd.DataFrame(rows, columns=["mean", "sd", "mode"],
                   index=["true Beta(2,8)", "q: min KL(q||p) (VI)", "q: min KL(p||q)"]).round(3))
```

Output:

```
OLS: [46.955 -0.923] | posterior mean: [46.917 -0.92 ] | slope sd: 0.208
x = 15: prediction 33.1, 95% predictive interval ±8.6
x = 45: prediction 5.5, 95% predictive interval ±16.2
        parameter  MCMC mean  MCMC sd  Laplace mod  Laplace sd  R-hat  ESS (chain 1)
0  w0 (intercept)     -0.295    0.375       -0.302       0.365  1.000        645.308
1      w1 (slope)      1.778    0.624        1.609       0.596  1.002        325.395
acceptance rate: 0.524
                       mean     sd   mode
true Beta(2,8)        0.200  0.121  0.125
q: min KL(q||p) (VI)  0.203  0.117  0.173
q: min KL(p||q)       0.200  0.121  0.162
```

With a weak prior the posterior mean is almost equal to OLS; the difference is that the predictive interval is ±8.6 inside the data (x = 15) and ±16.2 outside it (x = 45). In the logistic regression, R-hat is 1.00 and the ESS is in the hundreds, so the chains have converged. MCMC's mean slope is 1.78 while the Laplace mode is 1.61: the posterior is skewed to the right, and a symmetric Gaussian built at the mode misses this. The KL in VI's direction ($q \,\|\, p$) gives a standard deviation of 0.117 against the true 0.121; the reverse direction matches the moments exactly. The gap is small, but its direction is what theory predicts: VI underestimates uncertainty.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| A prior that is too strong or wrong | The result reflects the prior more than the data | Run a prior predictive check (generate data from the prior and see if it is plausible), use weakly informative priors, do a sensitivity analysis. |
| The chain has not converged | R-hat > 1.01, chains in different regions | Run longer, use NUTS, reparameterize the model (non-centered parameterization), scale the variables. |
| Low ESS | Draws are highly dependent, intervals unstable | Tune the step size (acceptance rate about 0.23 for a random walk, 0.65-0.8 for HMC), use HMC or Gibbs. |
| Divergent transitions (HMC) | Stan or PyMC warns | Use a non-centered parameterization in hierarchical models, raise target_accept. |
| VI underestimates uncertainty | Intervals too narrow, poor calibration | Use a more flexible family (full-rank Gaussian, normalizing flows), compare with MCMC on a small subproblem. |
| A multimodal posterior | Different chains stay in different modes | Use multiple starts and tempering methods; check identifiability (label switching). |
| Computational cost | MCMC takes days on big data | Use stochastic VI, Laplace or deep ensembles; sparse methods for GPs. |

## Test yourself

1. What is the link between the MAP estimate and ridge regression? What happens as the prior variance shrinks?
2. In the one-parameter example, what would the posterior mean and sd be if the prior variance were 100 instead of 1?
3. Of the terms $\sigma^2$ and $x_*^\top S_N x_*$ in the predictive variance, which shrinks with more data? Why?
4. Why does Metropolis-Hastings not need the evidence?
5. What does R-hat measure, and what does a value of 1.2 mean?
6. Why does maximizing the ELBO mean getting closer to the true posterior?
7. To measure uncertainty in a credit default model, would you choose MCMC, VI or deep ensembles? Discuss in terms of data size.

Some objective functions have no formula; we can only feed in an input and measure the result. Choosing a model's hyperparameters and measuring validation error can take hours; trying a coffee roasting time uses up a batch of coffee; trying a budget split for an ad campaign takes a week. These are **black-box optimization** problems: the gradient is unknown, each evaluation is expensive and often noisy. **Bayesian optimization** (BO) builds a probabilistic model of the function (a **surrogate model**) from the measurements so far, and places the next measurement where that model "promises the most information and gain", aiming to reach the best with few evaluations.

BO has two parts. The **surrogate model**, usually a **Gaussian process** (GP), gives an estimate and an uncertainty for the function's value everywhere, based on the measured points. The **acquisition function** turns that estimate and uncertainty into a single score and picks the next point. Two wishes compete in that choice: searching near the region we know is good (**exploitation**) and looking at regions we know nothing about (**exploration**).

**In short:** Bayesian optimization optimizes expensive functions without a formula by building a probability model from the measurements and using it to choose the next trial wisely, with few evaluations.

## Why grid search or random search is not enough

Grid search and random search, seen on the [hyperparameter optimization](#hiperparametre) page, choose each trial independently of the earlier ones: trial 20 learns nothing from the first 19. That is fine when evaluations are cheap. But if each trial is an hour of model training, spending trials on regions already known to be bad is costly. Gradient-based methods ([gradient descent](#optimizasyon)) need derivatives and are sensitive to noise. BO fills this gap: each new evaluation is chosen with everything learned from all previous evaluations.

Formally, the problem is:

$$
x^* = \arg\max_{x \in \mathcal{X}} f(x), \qquad y_i = f(x_i) + \varepsilon_i,\; \varepsilon_i \sim \mathcal{N}(0, \sigma_n^2)
$$

**Terms:**
- $f$: the unknown objective (validation accuracy, taste score); it can only be measured.
- $\mathcal{X}$: the search space; usually a box of a few dimensions (one range per hyperparameter).
- $x_i$: the point chosen at trial $i$; $y_i$ is the measured value.
- $\varepsilon_i$: measurement noise; $\sigma_n^2$ is its variance (0 when noise-free).

**In short:** grid and random search do not learn from earlier trials and gradient methods need derivatives; BO chooses each trial using all past measurements.

## The surrogate model: a Gaussian process

A **Gaussian process** is a probability distribution over functions: it says that the function values at any finite set of points are jointly multivariate normal. A GP is defined by two things: a mean function $m(x)$ (usually a constant) and a **kernel** $k(x, x')$ that says how strongly the values at two points move together. The kernel turns the intuition "points close to each other have close values" into a number. The two most common kernels are:

$$
k_{\text{RBF}}(x, x') = \sigma_f^2 \exp\!\left(-\frac{\|x - x'\|^2}{2\ell^2}\right), \qquad
k_{\text{Matérn 5/2}}(r) = \sigma_f^2\left(1 + \frac{\sqrt5 r}{\ell} + \frac{5r^2}{3\ell^2}\right)\exp\!\left(-\frac{\sqrt5 r}{\ell}\right)
$$

**Terms:**
- $\sigma_f^2$: the signal variance; how far the function can stray from its mean.
- $\ell$: the **length scale**; the distance over which the function "forgets". A small $\ell$ assumes a fast-changing function, a large $\ell$ a smooth one.
- $r = \|x - x'\|$: the distance between two points.
- RBF is infinitely differentiable and assumes very smooth functions; Matérn 5/2 assumes twice-differentiable functions and is the default in BO because it is more realistic for real problems (Snoek et al., 2012).

**The posterior.** After $n$ observations $(X, y)$, the value at a new point $x$ is also normal. The conditional distribution of a multivariate normal gives directly:

$$
\mu(x) = m + k_*^\top (K + \sigma_n^2 I)^{-1}(y - m), \qquad
\sigma^2(x) = k(x, x) - k_*^\top (K + \sigma_n^2 I)^{-1} k_*
$$

**Terms:**
- $K$: the $n \times n$ kernel matrix between observed points, $K_{ij} = k(x_i, x_j)$.
- $k_*$: the vector of kernel values between the new point and the observed points, $(k_*)_i = k(x, x_i)$.
- $\mu(x)$: the posterior mean, the best estimate at $x$. It is a combination of the observations weighted through $k_*$.
- $\sigma^2(x)$: the posterior variance; the part explained by the observations is subtracted from the prior uncertainty ($k(x,x)$). It is near zero at an observed point and returns to the prior value far from the observations.
- $\sigma_n^2 I$: the noise term; it accounts for observations not being fully reliable and makes the matrix inverse numerically stable.

The kernel parameters ($\ell$, $\sigma_f$, $\sigma_n$) are not set by hand; they are learned from the data by maximizing the **marginal likelihood** $\log p(y \mid X, \theta)$. This term rewards fit to the data and penalizes needless complexity (the $\log |K|$ term), so the GP carries a built-in Occam's razor (Rasmussen and Williams, 2006).

**In short:** a GP gives an estimate $\mu(x)$ and an uncertainty $\sigma(x)$ at every point; the uncertainty drops to zero at measured points and grows away from them, at a speed set by the kernel length scale.

## Acquisition functions

The acquisition function turns $\mu(x)$ and $\sigma(x)$ into an answer to "how valuable is it to measure this point?". Let $f^+ = \max_i y_i$ be the best value so far (maximization).

**Probability of Improvement (PI)** is the probability that the value at $x$ beats $f^+$:

$$
\text{PI}(x) = \Phi\!\left(\frac{\mu(x) - f^+ - \xi}{\sigma(x)}\right)
$$

- $\mu(x)$, $\sigma(x)$: the prediction and the uncertainty at point $x$; $f^+$: the best value so far.
- $\xi$: a small margin (e.g. 0.01) that encourages exploration. $\Phi$: the cumulative distribution function of the standard normal.

**Expected Improvement (EI)** also accounts for the size of the improvement. The improvement $I(x) = \max(f(x) - f^+, 0)$ is a random variable; under $f(x) \sim \mathcal{N}(\mu, \sigma^2)$ its expectation has a closed form. With $z = (\mu - f^+)/\sigma$,

$$
\mathbb{E}[I] = \int_{f^+}^{\infty} (t - f^+)\, \frac{1}{\sigma}\varphi\!\left(\frac{t - \mu}{\sigma}\right) dt
= (\mu - f^+)\,\Phi(z) + \sigma\,\varphi(z)
$$

(substitute $t = \mu + \sigma u$ in the integral; the first term gives $\Phi$, and the second uses $\int u\varphi(u)\,du = \varphi$).

**Upper Confidence Bound (UCB)** is an optimistic estimate:

$$
\text{UCB}(x) = \mu(x) + \kappa\, \sigma(x)
$$

**Terms:**
- $\Phi$, $\varphi$: the standard normal CDF and density.
- $\xi \ge 0$: a small margin in PI and EI; raising it increases exploration.
- $(\mu - f^+)\Phi(z)$: the exploitation part of EI, how much better the estimate is than the best.
- $\sigma\varphi(z)$: the exploration part of EI, which grows with uncertainty.
- $\kappa$: UCB's exploration weight; Srinivas et al. (2010) prove that with a suitable $\kappa_t$ the regret of GP-UCB grows sublinearly, so the average loss goes to zero.

Because PI looks only at a probability, it prefers small but sure improvements right next to $f^+$ and easily gets stuck exploiting. EI and UCB reward uncertainty explicitly and are better balanced; in practice EI is the default.

**In short:** the acquisition function turns the estimate and the uncertainty into one score; PI drifts towards exploitation, while EI and UCB balance exploration and exploitation.

## A worked example: the next roasting time after three tastings

A coffee roaster is choosing an extra roasting time ($x$, minutes); each trial uses up a batch of coffee. Taste scores were measured as deviations from the average: 1.0 at $x = 0$, 2.0 at $x = 2$, 0.5 at $x = 4$. Take an RBF kernel ($\ell = 1$, $\sigma_f = 1$), no noise and $m = 0$. Let us evaluate the candidate $x = 1$ for the next trial step by step:

| Step | Calculation | Result |
|---|---|---|
| 1 | Kernel matrix $K_{ij} = e^{-(x_i - x_j)^2/2}$ | diagonal 1; $e^{-2} = 0.135$; $e^{-8} \approx 0.0003$ |
| 2 | $\alpha = K^{-1} y$ | $(0.747,\; 1.865,\; 0.247)$ |
| 3 | $k_* = (e^{-1/2}, e^{-1/2}, e^{-9/2})$ | $(0.607,\; 0.607,\; 0.011)$ |
| 4 | $\mu(1) = k_*^\top \alpha$ | 1.588 |
| 5 | $\sigma^2(1) = 1 - k_*^\top K^{-1} k_*$ | $1 - 0.652 = 0.348$, so $\sigma = 0.590$ |
| 6 | $z = (1.588 - 2.0)/0.590$ | $-0.699$ |
| 7 | $\text{EI} = -0.412 \times \Phi(-0.699) + 0.590 \times \varphi(-0.699)$ | $-0.100 + 0.184 = 0.084$ |

Doing the same for other candidates:

| Candidate $x$ | $\mu(x)$ | $\sigma(x)$ | EI | UCB ($\kappa = 2$) |
|---|---|---|---|---|
| 1.0 | 1.588 | 0.590 | **0.084** | **2.768** |
| 2.5 | 1.759 | 0.416 | 0.073 | 2.591 |
| 3.0 | 1.290 | 0.590 | 0.033 | 2.470 |
| 5.0 | 0.171 | 0.792 | 0.003 | 1.754 |

$x = 2.5$ has the highest estimate but low uncertainty; $x = 1$ is a little behind on the estimate but more uncertain, and EI picks it. $x = 5$ is the most uncertain point, but its estimate is so low that it promises no improvement. This is exactly the balance between EI's two terms.

```mermaid
flowchart LR
  A["Start: measure a few random points"] --> B["Fit the GP to the observations<br/>(kernel parameters by marginal likelihood)"]
  B --> C["Maximize the acquisition function over the search space"]
  C --> D["Measure the chosen point (the expensive step)"]
  D --> E{"Budget used up?"}
  E -->|no| B
  E -->|yes| F["Return the best measured point"]
```

**In short:** the GP posterior takes a few matrix operations; EI chooses between a point with a high but certain estimate and one with a slightly lower but uncertain estimate.

<!-- sim -->

**How to read the chart:** in the top chart the grey dashed curve is the unknown function, the blue curve is the GP's estimate $\mu(x)$, the light blue band is $\mu \pm 2\sigma$, black dots are measurements and the pink vertical line is the next measurement. The bottom curve is the acquisition function; the pink dot is where it peaks. As you raise the number of evaluations the band narrows around the measured points. With EI or UCB at $\ell = 0.5$ the narrow peak at 3.94 is found within 12 evaluations; with a large $\ell$ the GP thinks the function is too smooth and misses the peak; PI moves in small steps next to the best known point.

## Bayesian optimization in practice

**When does it fit?** BO shines when evaluations are expensive, the dimension is low (usually under 20) and the budget is counted in tens or hundreds. The cost of a GP grows as $O(n^3)$ in the number of observations, so if thousands of evaluations are affordable, simpler methods are enough.

**Categorical and conditional parameters.** A GP is natural in continuous spaces. For conditional structures such as "if the optimizer is adam, the learning rate lies in this range", the **Tree-structured Parzen Estimator** (TPE) is used: it models the densities of good and bad trials separately and maximizes the ratio $\ell(x)/g(x)$ (Bergstra et al., 2011). TPE is Optuna's default sampler; the [hyperparameter optimization](#hiperparametre) page covers it in detail. SMAC, with a random forest surrogate, serves the same need.

**Parallelism and early stopping.** To run several trials at once, **batch BO** (for example q-EI or the "kriging believer") is used. To cut bad trials short, BO is combined with Hyperband or successive halving (BOHB).

**Other black-box methods.** For noise-free and cheap evaluations, Nelder-Mead simplex or Powell; for continuous problems of moderate dimension, CMA-ES (an evolution strategy); for very large combinatorial spaces, [metaheuristic](#heuristik-temel) methods. Objectives measured by simulation ([stochastic optimization](#stochastic-or)) are a typical use of BO.

**In short:** BO is for low-dimensional, expensive problems; TPE handles conditional spaces, batch BO parallelism and BOHB early stopping.

## Where do sources differ?

| Topic | One view | Another view |
|---|---|---|
| Default acquisition | Snoek et al. (2012) and most libraries take EI as the default. | Srinivas et al. (2010) propose GP-UCB, which has theoretical guarantees; Hernández-Lobato et al. advocate information-based methods (entropy search). |
| Kernel | Rasmussen and Williams use RBF as the basic example. | Snoek et al. show that RBF is too smooth for real problems and Matérn 5/2 works better. |
| GP or TPE? | GP-based BO is more sample-efficient in continuous, low-dimensional spaces. | Bergstra et al. argue TPE is more practical in categorical, conditional and high-dimensional spaces. |
| The role of random search | The BO literature treats random search as the baseline to beat. | Li et al. (Hyperband) show that random search with twice the budget is on a par with many BO methods. |

## In Python

The code has two steps. The first computes the GP posterior of the coffee example by hand with NumPy, finds EI and UCB, and compares the result with scikit-learn's GaussianProcessRegressor. The second runs a 25-evaluation BO loop with a Matérn 5/2 GP and EI on the two-dimensional Branin test function (minimum value 0.398) and compares it with random search over 10 repetitions. Since Branin is minimized, the signs in the EI formula are flipped.

```python
import numpy as np, pandas as pd
from scipy.stats import norm
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, Matern, ConstantKernel
from sklearn.exceptions import ConvergenceWarning
import warnings
warnings.filterwarnings("ignore", category=ConvergenceWarning)   # kernel-bound warnings in early steps

# 1) Worked example: 3 tastings, RBF kernel (ℓ = 1, σ_f = 1), noise-free
def rbf(a, b, l=1.0):
    return np.exp(-(a[:, None] - b[None, :]) ** 2 / (2 * l ** 2))
X = np.array([0.0, 2.0, 4.0]); y = np.array([1.0, 2.0, 0.5])
K = rbf(X, X) + 1e-9 * np.eye(3)
def posterior(xs, X=X, y=y, K=K, l=1.0):
    ks = rbf(xs, X, l)
    mu = ks @ np.linalg.solve(K, y)
    var = 1 - np.sum(ks * np.linalg.solve(K, ks.T).T, axis=1)
    return mu, np.sqrt(np.maximum(var, 1e-12))
def ei(mu, sd, best, xi=0.0):
    z = (mu - best - xi) / sd
    return (mu - best - xi) * norm.cdf(z) + sd * norm.pdf(z)
xs = np.array([1.0, 2.5, 3.0, 5.0])
mu, sd = posterior(xs)
print(pd.DataFrame({"x": xs, "μ(x)": mu, "σ(x)": sd, "EI": ei(mu, sd, y.max()),
                    "UCB (κ=2)": mu + 2 * sd}).round(3))

# the same posterior with sklearn (kernel held fixed)
gp = GaussianProcessRegressor(kernel=RBF(1.0, "fixed"), alpha=1e-9, optimizer=None).fit(X[:, None], y)
m2, s2 = gp.predict(xs[:, None], return_std=True)
print("sklearn μ:", m2.round(3), "σ:", s2.round(3))

# 2) Bayesian optimization loop: the Branin function (min 0.398), 25 evaluations
def branin(x):
    a, b, c, r, s, t = 1, 5.1 / (4 * np.pi ** 2), 5 / np.pi, 6, 10, 1 / (8 * np.pi)
    return a * (x[:, 1] - b * x[:, 0] ** 2 + c * x[:, 0] - r) ** 2 + s * (1 - t) * np.cos(x[:, 0]) + s
lo, hi = np.array([-5, 0]), np.array([10, 15])
def bo(seed, n_init=5, n_iter=20):
    r = np.random.default_rng(seed)
    Xo = lo + (hi - lo) * r.random((n_init, 2)); yo = branin(Xo)
    for _ in range(n_iter):
        k = ConstantKernel(1.0, (1e-2, 1e2)) * Matern([3.0, 3.0], (0.3, 30), nu=2.5)
        g = GaussianProcessRegressor(k, alpha=1e-6, normalize_y=True, n_restarts_optimizer=2,
                                     random_state=0).fit(Xo, yo)
        cand = lo + (hi - lo) * r.random((3000, 2))
        m, s = g.predict(cand, return_std=True)
        z = (yo.min() - m) / np.maximum(s, 1e-9)            # EI for minimization
        e = (yo.min() - m) * norm.cdf(z) + s * norm.pdf(z)
        xn = cand[np.argmax(e)][None, :]
        Xo = np.vstack([Xo, xn]); yo = np.append(yo, branin(xn))
    return np.minimum.accumulate(yo)
def random_search(seed, n=25):
    r = np.random.default_rng(seed)
    return np.minimum.accumulate(branin(lo + (hi - lo) * r.random((n, 2))))
B = np.array([bo(s) for s in range(10)]); R = np.array([random_search(s) for s in range(10)])
print(pd.DataFrame({"evaluations": [5, 10, 15, 25],
                    "BO best (mean)": B[:, [4, 9, 14, 24]].mean(0).round(3),
                    "random search best (mean)": R[:, [4, 9, 14, 24]].mean(0).round(3)}))
for n in [100, 400]:
    print(f"random search, {n} evaluations, best (mean):",
          round(np.mean([random_search(s_, n)[-1] for s_ in range(10)]), 3))
```

Output:

```
     x   μ(x)   σ(x)     EI  UCB (κ=2)
0  1.0  1.588  0.590  0.084      2.768
1  2.5  1.759  0.416  0.073      2.591
2  3.0  1.290  0.590  0.033      2.470
3  5.0  0.171  0.792  0.003      1.754
sklearn μ: [1.588 1.759 1.29  0.171] σ: [0.59  0.416 0.59  0.792]
   evaluations  BO best (mean)  random search best (mean)
0            5          10.767                     10.767
1           10           3.174                      7.226
2           15           1.197                      3.941
3           25           0.432                      2.263
random search, 100 evaluations, best (mean): 0.839
random search, 400 evaluations, best (mean): 0.547
```

The values found by hand (μ = 1.588, σ = 0.590, EI = 0.084) come out the same in NumPy and in scikit-learn. On Branin both methods share the same 5 random starting points, so both are at 10.767 after 5 evaluations. After that BO pulls away quickly: after 25 evaluations it reaches 0.432 on average, very close to the true minimum (0.398). Random search with the same budget stays at 2.263, and even with 400 evaluations it stops at 0.547. In this example BO does better than random search with 16 times the budget.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Wrong length scale | The GP is flat everywhere or zigzags through every point | Learn the kernel parameters by marginal likelihood, set sensible bounds, scale inputs to [0, 1]. |
| Too much exploitation | Trials cluster around the best known point | Raise $\xi$ in EI or $\kappa$ in UCB, or use EI instead of PI. |
| Ignoring noise | The GP takes noise for signal and overfits | Add the noise term $\sigma_n^2$ (WhiteKernel or alpha); pick the best point by posterior mean rather than a single measurement. |
| High dimension | With more than 20 parameters BO cannot beat random search | Select the important parameters; try TPE, random embeddings (REMBO) or trust-region BO (TuRBO). |
| Categorical and conditional parameters | No suitable kernel can be defined for the GP | Use TPE (Optuna) or SMAC. |
| Scale (log scale) | For parameters such as the learning rate the good region is squeezed into a corner | Search the parameter on a log scale. |
| GP cost | Each step slows down after hundreds of observations | Use a sparse GP, a random forest surrogate or TPE. |

## Test yourself

1. Why is Bayesian optimization suited to expensive functions, and why is it unnecessary for cheap ones?
2. Why does the GP posterior variance drop to zero at observed points? Which term in the formula does that?
3. If the length scale $\ell$ is chosen very small, what do the GP's estimate and uncertainty look like?
4. Of the two terms in EI's closed form, which stands for exploration and which for exploitation?
5. In the coffee example, why did EI pick $x = 1$ even though $x = 2.5$ had a higher estimate?
6. Why does PI tend to get stuck exploiting?
7. For a model with twelve categorical and conditional hyperparameters, would you choose GP-based BO or TPE? Why?

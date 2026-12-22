## Why this topic?

Gradient descent only knows the **slope**: "downhill is that way". It does not know how far to walk, which is why it needs a setting called the learning rate and zigzags in squashed valleys. **Second-order** methods use one more piece of information: the **curvature**, that is how fast the slope itself changes. Someone who knows the curvature can say "the bottom is right there" and jump to it in one move.

The purest form of this idea is **Newton's method**; the most widely used in practice is **BFGS**, together with its memory-friendly version **L-BFGS**. scikit-learn's `LogisticRegression` is trained with L-BFGS by default, so you already use this topic without noticing.

## Newton's method: fit a parabola, jump to its bottom

Remember the Taylor approximation from earlier topics. Near a point, a function looks like a parabola:

$$f(x + h) \approx f(x) + f'(x)\, h + \tfrac{1}{2} f''(x)\, h^2$$

The lowest point of this parabola is the $h$ that makes its derivative zero: $f'(x) + f''(x)\, h = 0$. That gives the Newton step:

$$x \leftarrow x - \frac{f'(x)}{f''(x)}$$

- $f'(x)$: the slope (first derivative); $f''(x)$: the curvature (second derivative). The step is the slope divided by the curvature.

Where gradient descent had a fixed learning rate, there is now $\frac{1}{f''(x)}$: large curvature (a narrow pit) means a small step, small curvature (a wide pit) a big step. The function itself tells you the step size.

### With numbers: Newton and gradient descent side by side

Let's minimize $f(x) = e^x - 2x$. $f'(x) = e^x - 2$, $f''(x) = e^x$; the minimum is at $x^* = \ln 2 = 0.693147$. Both start at $x = 0$.

**Newton's first step, spelled out:** $f'(0) = 1 - 2 = -1$, $f''(0) = 1$. The step is $-f'/f'' = 1$, so the new $x = 1$. Second step: $f'(1) = e - 2 = 0.718$, $f''(1) = e = 2.718$, new $x = 1 - 0.718/2.718 = 0.7358$.

| Step | Newton $x$ | Newton error | GD ($\eta = 0.2$) $x$ | GD error |
|---|---|---|---|---|
| 0 | 0 | 0.69 | 0 | 0.69 |
| 1 | 1 | 0.31 | 0.200 | 0.49 |
| 2 | 0.7358 | 0.043 | 0.356 | 0.34 |
| 3 | 0.6940 | 0.0009 | 0.470 | 0.22 |
| 4 | 0.693148 | 0.0000004 | 0.550 | 0.14 |

Newton's error goes 0.043 → 0.0009 → 0.0000004: roughly **squared** each step (quadratic convergence). GD's error shrinks by a fixed factor each step (about 0.65): **linear convergence**; even at step 8 the error is 0.02. Newton overshot on its first step (to 1 instead of 0.69) because at $x = 0$ the function is far from a parabola; near the bottom the parabola approximation becomes excellent.

<!-- sim:newton1d -->

> **In real life:** You are looking for the bottom of a bowl in a dark room. Gradient descent is like feeling the slope with your hand and inching forward. Newton is like touching the rim and reasoning "this is the slope, and this is how fast it flattens, so the bottom must be 12 cm ahead", then putting your hand straight there. If the bowl really is parabola-shaped, you find it first time.

### Why is it so fast?

Near the bottom, Newton shows **quadratic convergence**: the error roughly drops to its own square each step. If the error is 0.1, the next step gives 0.01, then 0.0001, then 0.00000001. The number of correct digits doubles every step. Gradient descent shows **linear convergence**: the error falls by a fixed ratio (say, halves) each step.

<!-- fig:sqrt -->

> **In real life:** Calculators and processors compute √ roughly like this. The same method was used in Babylon 4,000 years ago: "take your guess, divide the number by it, average the two." That is Newton's method applied to the root of $x^2 - a = 0$.

## In many dimensions: the Hessian

With more than one parameter, the second derivative is not a number but a matrix: the **Hessian** $H$. Each entry is a second partial derivative with respect to two parameters:

$$H_{ij} = \frac{\partial^2 f}{\partial w_i \, \partial w_j} \qquad w \leftarrow w - H^{-1} \nabla f(w)$$

- $w$: the parameter vector; $w_i, w_j$: its $i$-th and $j$-th elements.
- $H_{ij}$: the Hessian entry in row $i$, column $j$; $H^{-1}$: the inverse of the Hessian; $\nabla f(w)$: the gradient.

The Hessian measures curvature in every direction. Remember the squashed valley from the previous topic: one direction steep, one flat. Multiplying by $H^{-1}$ shortens the step in the steep direction and lengthens it in the flat one; it turns the squashed ellipse into a round bowl. That is why Newton does not care about feature scaling, and on a loss that is exactly a parabola (like the MSE of linear regression) it finds the answer **in one step**.

**Example:** $f(x, y) = x^2 + 3y^2$, starting at $(1, 1)$.

$$\nabla f = [2x,\; 6y] = [2, 6] \qquad H = \begin{bmatrix} 2 & 0 \\ 0 & 6 \end{bmatrix} \qquad H^{-1} \nabla f = [1, 1]$$

Newton step: $(1, 1) - (1, 1) = (0, 0)$. The minimum in one step. Gradient descent with η = 0.1 from the same point would go to (0.8, 0.4) on its first step.

### Newton for logistic regression (IRLS), one step by hand

The 4-customer example from the gradient descent page ($x$ = e-mail opens 1, 2, 3, 4; $y$ = 0, 0, 1, 1). Parameters $(w, b)$, starting at (0, 0), so $p = 0.5$ for everyone.

- **Gradient:** $\frac1n \sum (p_i - y_i)\,[x_i, 1] = [-0.5,\; 0]$ (found by hand on the GD page).
- **Hessian:** for logistic regression $H = \frac1n \sum p_i (1 - p_i)\, [x_i, 1]^\top [x_i, 1]$. Everyone has $p(1-p) = 0.25$; $\overline{x^2} = 7.5$, $\bar x = 2.5$:

$$H = 0.25 \begin{pmatrix} 7.5 & 2.5 \\ 2.5 & 1 \end{pmatrix} = \begin{pmatrix} 1.875 & 0.625 \\ 0.625 & 0.25 \end{pmatrix}$$

- **Newton step:** solve $H^{-1} \nabla L$: the result is $(-1.6,\ 4)$. New parameters $(0, 0) - (-1.6,\ 4) = (1.6,\ -4)$.
- **Loss:** from 0.693 down to **0.229**. One GD step (η = 0.5) from the same place only reached 0.625.

At each step Newton solves a weighted least squares problem with weights $p(1-p)$; that's why statisticians call it **IRLS** (iteratively reweighted least squares). statsmodels' `Logit` and GLMs work this way.

**A warning from the same example:** keep stepping and $(w, b)$ goes (1.6, −4) → (2.8, −7.1) → (4.5, −11.3) → (6.6, −16.4) ... off to infinity while the loss creeps towards 0. These 4 points are **perfectly separable** ($x \le 2$ is always 0, $x \ge 3$ always 1): a sharper sigmoid is always better. The maximum likelihood estimate doesn't exist (perfect separation). The practical fix is regularization (an L2 penalty); that's why scikit-learn's `LogisticRegression` penalizes with C = 1 by default.

<!-- sim:banana -->

## Newton's three problems and their fixes

**1. With negative curvature it goes the wrong way.** If the Hessian is not positive definite (near a saddle or a peak) the fitted parabola is upside down and Newton jumps towards a maximum. You saw this on the "Two valleys" function in the simulation.

- *How do I spot it?* The loss rises after a step, or the Hessian has a negative eigenvalue.
- *How do I fix it?* A **line search** (shorten the step if it does not lower the loss), **damping** (add $\lambda I$ to the Hessian to make it positive definite; Levenberg-Marquardt is this idea) or trust region methods. Practical libraries do this inside.

**Damping, with numbers:** the Hessian $\begin{pmatrix} 2 & 0 \\ 0 & -1 \end{pmatrix}$ (a pit in one direction, a peak in the other: a saddle). Newton goes uphill in the second direction. Add $\lambda = 1.5$: $H + 1.5 I = \begin{pmatrix} 3.5 & 0 \\ 0 & 0.5 \end{pmatrix}$, both eigenvalues positive. The step now points downhill in every direction. As $\lambda$ grows the step looks like gradient descent ($-\nabla f / \lambda$); as it shrinks, like Newton: Levenberg-Marquardt slides between the two.

**2. The Hessian is expensive.** For a model with 1 million parameters the Hessian is a $10^6 \times 10^6 = 10^{12}$-number matrix; even storing it is impossible, and inverting it costs $n^3$ operations.

- *How do I spot it?* Beyond a few thousand parameters, full Newton is not practical.
- *How do I fix it?* **Quasi-Newton** methods (below), or Newton-CG, which only needs Hessian-vector products.

**3. It does not cope well with noisy mini-batches.** Curvature estimates are very sensitive to noise.

- *How do I fix it?* Full-batch L-BFGS if the data fits in memory; first-order methods like Adam at deep learning scale.

## Quasi-Newton: BFGS and L-BFGS

BFGS has an elegant idea: never compute the Hessian; **estimate it by watching how the gradients change**. If between two steps the position changed by $s$ and the gradient by $y$, the curvature is roughly $y / s$. BFGS updates its estimate of the inverse Hessian with this at every step. After a few steps the estimate gets quite close to the real Hessian, and the method moves almost as fast as Newton.

**BFGS's core idea in one dimension, with numbers:** again $f(x) = e^x - 2x$. At $x_0 = 0$, $f' = -1$; at $x_1 = 1$, $f' = 0.718$. The change in position is $s = 1$, the change in gradient $y = 1.718$. The curvature estimate is $y / s = 1.718$; the true second derivative in the middle of the interval is $e^{0.5} = 1.649$. Without computing any second derivative, two gradients gave it to within 4%. This is the **secant condition**; BFGS does it in many dimensions, for the inverse Hessian matrix.

**L-BFGS** (limited-memory BFGS) stores only the $s$ and $y$ vectors of the last 5-20 steps instead of the whole matrix. Memory grows with $n$ instead of $n^2$, which is why it is standard for logistic regression and CRF-type models with millions of parameters.

> **In real life:** You drive in a new city with no traffic map. At each junction you note "taking this road, how much did I speed up or slow down". After a few days you can estimate the city's traffic structure (the Hessian) without ever measuring it, purely from your observations. L-BFGS is the driver who keeps only the last few days' notes and throws the old notebooks away.

## Which optimizer when?

| Situation | Suggestion |
|---|---|
| Few parameters (< a few thousand), smooth function | Newton or BFGS |
| Many parameters, data fits in memory (logistic regression, GLMs) | L-BFGS |
| Deep learning, mini-batches, millions of parameters | SGD + momentum or Adam |
| No gradient, or a noisy function | Derivative-free methods (Nelder-Mead, Bayesian optimization) |

## Python

```python
import numpy as np
from scipy.optimize import minimize, rosen, rosen_der, rosen_hess

x0 = np.array([-1.5, 2.2])

minimize(rosen, x0, method='BFGS', jac=rosen_der)                  # quasi-Newton
minimize(rosen, x0, method='L-BFGS-B', jac=rosen_der)              # low memory, supports bounds
minimize(rosen, x0, method='Newton-CG', jac=rosen_der, hess=rosen_hess)
# Compare nit (iterations) and nfev (function calls) in the results

# You already use it in scikit-learn:
from sklearn.linear_model import LogisticRegression
LogisticRegression(solver='lbfgs')        # the default solver
LogisticRegression(solver='newton-cg')    # Newton with Hessian-vector products

# Square root with the Babylonian / Newton method
x, a = 1.0, 2.0
for _ in range(5):
    x = (x + a / x) / 2
x                                         # 1.4142135623730951
```

## Common mistakes

- **Using unprotected Newton near a saddle.** Without a line search or damping the loss can rise. Use the protected versions in libraries (scipy, statsmodels).
- **Ignoring logistic regression's "did not converge" warning.** Usually the features are not scaled or `max_iter` is too low. First add a `StandardScaler`, then raise `max_iter`.
- **Trying L-BFGS for deep learning.** Mini-batch noise spoils the curvature estimate and each step is expensive; Adam/SGD fit better.
- **Computing the Hessian by hand with finite differences.** It needs $n^2$ function calls and the numerical error is large. Use autograd or quasi-Newton.

## Test yourself

<details><summary><b>1. For f(x) = (x − 4)², where does one Newton step from x = 10 take you?</b></summary>

$f'(x) = 2(x - 4) = 12$, $f''(x) = 2$. The new $x = 10 - 12/2 = 4$. Since the function is a parabola, the exact minimum in one step.
</details>

<details><summary><b>2. With Newton, if the error is 0.02 at one step, roughly what is it two steps later?</b></summary>

Quadratic convergence: about 0.0004, then about 0.00000016. The number of correct digits doubles each step.
</details>

<details><summary><b>3. How many numbers does storing the full Hessian take for a model with 50,000 parameters? How many does L-BFGS (m = 10) store?</b></summary>

The Hessian has $50{,}000^2 = 2.5$ billion numbers. L-BFGS stores 10 pairs of vectors: $2 \cdot 10 \cdot 50{,}000 = 1$ million numbers, 2,500 times fewer.
</details>

<details><summary><b>4. While training a logistic regression with Newton, the parameters grow at every iteration and you get a "did not converge" warning. What might be going on in the data?</b></summary>

Most likely **perfect separation** (or nearly): a feature or combination of features separates the classes completely. The coefficients run off to infinity to push the loss towards zero, and the maximum likelihood estimate doesn't exist. Fixes: L2 regularization, inspecting the feature that separates the classes (sometimes a sign of leakage, such as a column carrying the same information as the target), or Firth's penalized logistic regression.
</details>

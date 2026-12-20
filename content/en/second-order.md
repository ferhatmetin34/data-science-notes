## Why this topic?

Gradient descent only knows the **slope**: "downhill is that way". It does not know how far to walk, which is why it needs a setting called the learning rate and zigzags in squashed valleys. **Second-order** methods use one more piece of information: the **curvature**, that is how fast the slope itself changes. Someone who knows the curvature can say "the bottom is right there" and jump to it in one move.

The purest form of this idea is **Newton's method**; the most widely used in practice is **BFGS**, together with its memory-friendly version **L-BFGS**. scikit-learn's `LogisticRegression` is trained with L-BFGS by default, so you already use this topic without noticing.

## Newton's method: fit a parabola, jump to its bottom

Remember the Taylor approximation from earlier topics. Near a point, a function looks like a parabola:

$$f(x + h) \approx f(x) + f'(x)\, h + \tfrac{1}{2} f''(x)\, h^2$$

The lowest point of this parabola is the $h$ that makes its derivative zero: $f'(x) + f''(x)\, h = 0$. That gives the Newton step:

$$x \leftarrow x - \frac{f'(x)}{f''(x)}$$

Where gradient descent had a fixed learning rate, there is now $\frac{1}{f''(x)}$: large curvature (a narrow pit) means a small step, small curvature (a wide pit) a big step. The function itself tells you the step size.

<!-- sim:newton1d -->

> **In real life:** You are looking for the bottom of a bowl in a dark room. Gradient descent is like feeling the slope with your hand and inching forward. Newton is like touching the rim and reasoning "this is the slope, and this is how fast it flattens, so the bottom must be 12 cm ahead", then putting your hand straight there. If the bowl really is parabola-shaped, you find it first time.

### Why is it so fast?

Near the bottom, Newton shows **quadratic convergence**: the error roughly drops to its own square each step. If the error is 0.1, the next step gives 0.01, then 0.0001, then 0.00000001. The number of correct digits doubles every step. Gradient descent shows **linear convergence**: the error falls by a fixed ratio (say, halves) each step.

<!-- fig:sqrt -->

> **In real life:** Calculators and processors compute √ roughly like this. The same method was used in Babylon 4,000 years ago: "take your guess, divide the number by it, average the two." That is Newton's method applied to the root of $x^2 - a = 0$.

## In many dimensions: the Hessian

With more than one parameter, the second derivative is not a number but a matrix: the **Hessian** $H$. Each entry is a second partial derivative with respect to two parameters:

$$H_{ij} = \frac{\partial^2 f}{\partial w_i \, \partial w_j} \qquad w \leftarrow w - H^{-1} \nabla f(w)$$

The Hessian measures curvature in every direction. Remember the squashed valley from the previous topic: one direction steep, one flat. Multiplying by $H^{-1}$ shortens the step in the steep direction and lengthens it in the flat one; it turns the squashed ellipse into a round bowl. That is why Newton does not care about feature scaling, and on a loss that is exactly a parabola (like the MSE of linear regression) it finds the answer **in one step**.

**Example:** $f(x, y) = x^2 + 3y^2$, starting at $(1, 1)$.

$$\nabla f = [2x,\; 6y] = [2, 6] \qquad H = \begin{bmatrix} 2 & 0 \\ 0 & 6 \end{bmatrix} \qquad H^{-1} \nabla f = [1, 1]$$

Newton step: $(1, 1) - (1, 1) = (0, 0)$. The minimum in one step. Gradient descent with η = 0.1 from the same point would go to (0.8, 0.4) on its first step.

<!-- sim:banana -->

## Newton's three problems and their fixes

**1. With negative curvature it goes the wrong way.** If the Hessian is not positive definite (near a saddle or a peak) the fitted parabola is upside down and Newton jumps towards a maximum. You saw this on the "Two valleys" function in the simulation.

- *How do I spot it?* The loss rises after a step, or the Hessian has a negative eigenvalue.
- *How do I fix it?* A **line search** (shorten the step if it does not lower the loss), **damping** (add $\lambda I$ to the Hessian to make it positive definite; Levenberg-Marquardt is this idea) or trust region methods. Practical libraries do this inside.

**2. The Hessian is expensive.** For a model with 1 million parameters the Hessian is a $10^6 \times 10^6 = 10^{12}$-number matrix; even storing it is impossible, and inverting it costs $n^3$ operations.

- *How do I spot it?* Beyond a few thousand parameters, full Newton is not practical.
- *How do I fix it?* **Quasi-Newton** methods (below), or Newton-CG, which only needs Hessian-vector products.

**3. It does not cope well with noisy mini-batches.** Curvature estimates are very sensitive to noise.

- *How do I fix it?* Full-batch L-BFGS if the data fits in memory; first-order methods like Adam at deep learning scale.

## Quasi-Newton: BFGS and L-BFGS

BFGS has an elegant idea: never compute the Hessian; **estimate it by watching how the gradients change**. If between two steps the position changed by $s$ and the gradient by $y$, the curvature is roughly $y / s$. BFGS updates its estimate of the inverse Hessian with this at every step. After a few steps the estimate gets quite close to the real Hessian, and the method moves almost as fast as Newton.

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

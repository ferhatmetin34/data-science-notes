## Why this topic?

Training a neural network means answering one question: **to lower the loss, in which direction and by how much should I move each of millions of weights?** The answer is a derivative. But those weights do not sit as separate numbers; they live in vectors and matrices. Matrix calculus is the language for taking derivatives over that whole crowd at once.

In the Calculus part we saw single-variable derivatives and the gradient. Here we go three steps further:

1. The **Jacobian**, for functions with several outputs.
2. Common derivative rules in their **matrix** form.
3. The matrix version of the chain rule and its most famous use: **backpropagation**.

## The derivative of what with respect to what? A table of shapes

The first question in matrix calculus is always: what shape is the input, and what shape is the output?

| Function | Name of the derivative | Shape | Example |
|---|---|---|---|
| Number → number | Derivative $f'(x)$ | number | Speed |
| Vector → number | Gradient $\nabla f$ | vector ($n$) | Derivative of the loss with respect to the weights |
| Vector → vector | Jacobian $J$ | matrix ($m \times n$) | Derivative of a layer's output with respect to its input |
| Vector → number, second derivative | Hessian $H$ | matrix ($n \times n$) | Curvature of the loss surface |
| Matrix → number | Gradient $\partial L / \partial W$ | same shape as $W$ | The gradient of a weight matrix |

The golden rule: **the derivative of a number with respect to something has the same shape as that something.** If $W$ is 100×50, then $\partial L/\partial W$ is 100×50 too. When writing code, this rule catches half of all bugs.

## Jacobian: the sensitivity of every output to every input

If $f$ takes $n$ inputs and gives $m$ outputs, the Jacobian arranges all partial derivatives in a table:

$$J = \begin{bmatrix} \dfrac{\partial f_1}{\partial x_1} & \cdots & \dfrac{\partial f_1}{\partial x_n} \\ \vdots & & \vdots \\ \dfrac{\partial f_m}{\partial x_1} & \cdots & \dfrac{\partial f_m}{\partial x_n} \end{bmatrix}$$

- $f_1, \dots, f_m$: the $m$ outputs of the function; $x_1, \dots, x_n$: its $n$ inputs.
- $\dfrac{\partial f_i}{\partial x_j}$: how much $f_i$ changes when $x_j$ changes a little (partial derivative).

Each **row** is the gradient of one output; each **column** is the effect of one input on all outputs.

> **In real life:** In a bakery's cake recipe, the amounts of flour, sugar and eggs are the inputs; the taste score, cost and calories are the outputs. The Jacobian is a 3×3 "sensitivity table": "how much do 10 more grams of sugar change the taste, the cost, the calories?" The baker carries this table in their head every morning: sugar affects calories a lot and cost a little; butter affects both a lot.

**The key idea: up close, everything is linear.** Very near a point, a curved map behaves like a matrix. That matrix is the Jacobian:

$$f(x + \Delta x) \approx f(x) + J\,\Delta x$$

- $x$: the point we look at; $\Delta x$: a small step from that point.
- $J$: the Jacobian at $x$. The new value is approximately the old value plus "Jacobian times step".

The determinant of the Jacobian tells you how many times areas (volumes) grow near that point. Shrink the small square below: the curved shape will hug the parallelogram the Jacobian predicts.

<!-- sim:jacobian -->

> **In real life:** A map app draws the globe (latitude, longitude) on a flat screen (x, y). The determinant of this map's Jacobian grows as you approach the poles. That is why Greenland looks almost as big as Africa on the map, while Africa is really 14 times larger. The determinant answers "how much are areas inflated in this region?"

## Basic derivative rules (matrix form)

The matrix counterparts of the single-variable rules. $a$ and $b$ are constant vectors, $A$ a constant matrix, $x$ the variable vector.

| Function | Gradient | Single-variable counterpart |
|---|---|---|
| $a^T x$ | $a$ | $(ax)' = a$ |
| $x^T x = \|x\|^2$ | $2x$ | $(x^2)' = 2x$ |
| $x^T A x$ | $(A + A^T)x$, or $2Ax$ if symmetric | $(ax^2)' = 2ax$ |
| $\|Ax - b\|^2$ | $2A^T(Ax - b)$ | $((ax-b)^2)' = 2a(ax-b)$ |
| $Ax$ (vector output) | Jacobian $= A$ | $(ax)' = a$ |

Hessians: the Hessian of $x^TAx$ is $A + A^T$; that of $\|Ax - b\|^2$ is $2A^TA$.

**By hand:** $A = \begin{bmatrix} 2 & 1 \\ 1 & 3 \end{bmatrix}$, $x = (1, 2)$, $f(x) = x^TAx$.

- Expanded: $f = 2x_1^2 + 2x_1x_2 + 3x_2^2$. At $x = (1, 2)$, $f = 2 + 4 + 12 = 18$.
- One by one: $\partial f/\partial x_1 = 4x_1 + 2x_2 = 8$; $\partial f/\partial x_2 = 2x_1 + 6x_2 = 14$.
- With the formula: $2Ax = 2 \cdot (2 + 2,\ 1 + 6) = (8, 14)$. ✓

**Solving least squares in one line:** set the gradient of $\|Ax - b\|^2$ to zero:

$$2A^T(Ax - b) = 0 \quad\Rightarrow\quad A^TAx = A^Tb$$

These are exactly the **normal equations** we found with geometry (a right angle) in the Orthogonality topic. Because the Hessian $2A^TA$ is positive semidefinite, this point is a minimum (the Positive definite topic). Three topics meet here.

## The chain rule in matrix form

In one variable, $(g(f(x)))' = g'(f(x)) \cdot f'(x)$. With vectors the derivatives are Jacobians, so the product becomes a **matrix product**:

$$J_{g \circ f}(x) = J_g(f(x)) \; J_f(x)$$

- $g \circ f$: the composite function that applies $f$ first, then $g$.
- $J_f(x)$: the Jacobian of $f$ at $x$; $J_g(f(x))$: the Jacobian of $g$ at the output of $f$. The composite's Jacobian is their product.

A neural network is many functions applied one after another: $L = \ell(f_k(\dots f_2(f_1(x))))$. The derivative of the loss with respect to the first layer's weights is the product of all these Jacobians.

**Which end to multiply from?** Matrix multiplication is associative, so you can choose the order. Because the loss is a single number, the last Jacobian is really a row vector. Multiply **from the end backwards** and every step is "row vector × matrix": cheap. Multiply from the start and you do huge matrix × matrix products. Multiplying from the end is called **reverse mode**, or **backpropagation**. It is why deep learning is practical at all: the gradient for a million parameters costs roughly as much as one forward pass.

> **In real life:** A customer at a restaurant complains about the food (the loss). The manager hands the blame backwards: how much did the waiter contribute? The waiter says "it came like that from the kitchen", the chef says "the vegetables came stale from the supplier". Each link multiplies the blame it receives by its own share and passes it on. In the end everyone gets an answer to "how much of the bad result is mine, and what should I change?" That is backpropagation: the error is distributed from the end to the start with the chain rule.

## Backpropagation by hand: one neuron

One neuron: $z = wx + b$, $y = \sigma(z)$ (sigmoid), loss $L = (y - t)^2$. Values: $x = 1.5$, $w = 0.8$, $b = -0.5$, target $t = 1$.

**Forward:**

- $z = 0.8 \cdot 1.5 - 0.5 = 0.7$
- $y = \sigma(0.7) = 0.668$
- $L = (0.668 - 1)^2 = 0.110$

**Backward, at each step local derivative × what comes from the right:**

- $\partial L/\partial y = 2(y - t) = -0.664$
- $\partial y/\partial z = y(1 - y) = 0.222$, so $\partial L/\partial z = -0.664 \cdot 0.222 = -0.147$
- $\partial z/\partial w = x = 1.5$, so $\partial L/\partial w = -0.147 \cdot 1.5 = \mathbf{-0.221}$
- $\partial z/\partial b = 1$, so $\partial L/\partial b = \mathbf{-0.147}$

Both are negative: **increasing** $w$ and $b$ lowers the loss. One step with learning rate 0.5: $w = 0.8 + 0.5 \cdot 0.221 = 0.910$, $b = -0.5 + 0.5 \cdot 0.147 = -0.426$. The new loss is **0.079**: it went down.

You can watch the same calculation live below. Press "One gradient descent step" a few times.

<!-- sim:backprop1 -->

## Two results you will use all the time

**1. Linear layer.** If $y = Wx$ and the gradient from the right is $\delta = \partial L/\partial y$:

$$\frac{\partial L}{\partial W} = \delta\, x^T, \qquad \frac{\partial L}{\partial x} = W^T \delta$$

Shape check: $W$ is $m \times n$, $\delta$ has length $m$, $x$ has length $n$. $\delta x^T$ really is $m \times n$. $W^T\delta$ really has length $n$. If you forget the formula, you can rebuild it from the shapes.

**2. Softmax + cross-entropy.** In classification the logits pass through softmax to give probabilities $p$, and the loss is $-\log p_{\text{true}}$. The gradient with respect to the logits is surprisingly simple:

$$\frac{\partial L}{\partial z} = p - y$$

where $y$ is the one-hot vector of the true class. Example: $p = (0.7, 0.2, 0.1)$ with the first class true gives the gradient $(-0.3, 0.2, 0.1)$: raise the true class's logit, lower the others, each in proportion to how wrong it is.

## Where does it show up in ML?

| Where | The role of matrix calculus |
|---|---|
| Training neural networks | Backpropagation = reverse-mode chain rule |
| Linear and ridge regression | Set the gradient to zero for a closed-form solution |
| Newton and quasi-Newton | The Hessian or an approximation of it |
| Normalizing flows, change of variables | The probability density is corrected by $\lvert\det J\rvert$ |
| Sensitivity analysis | Jacobian: which input moves the output most? |
| Explainability (saliency maps) | Gradient of the output with respect to the input pixels |
| Adversarial examples | Nudge the input slightly along the gradient to fool the model |

> **In real life:** The simplest way to ask an image classifier "why did you say cat for this photo?" is to look at the gradient of the "cat" score with respect to each pixel. Pixels with a large gradient (ears, whiskers) influence the decision most. This heat map is called a **saliency map**.

## Problems: how to detect them, how to fix them

**1. Shape errors and transpose confusion.**
Some texts write the gradient as a column vector, others as a row vector (numerator vs denominator layout). Mixing formulas from the two shifts everything by a transpose.
- *Detect:* `shapes not aligned` errors; the gradient's shape differs from the parameter's.
- *Fix:* pick one convention; write the shape next to every intermediate result; golden rule: the gradient must have the parameter's shape.

**2. A hand-derived gradient is wrong.**
- *Detect:* **gradient checking**: nudge each parameter by $\pm\epsilon$ (say $10^{-5}$) and compare with $(L(w+\epsilon) - L(w-\epsilon)) / 2\epsilon$. A relative difference above about $10^{-6}$ means a bug. (The "check" line in the simulation does this.)
- *Fix:* find the faulty step, or use automatic differentiation (PyTorch, JAX) instead of writing gradients by hand.

**3. Vanishing and exploding gradients.**
Backprop multiplies many Jacobians. If their "size" is below 1, the product goes to zero (vanishing); above 1, to infinity (exploding). The sigmoid's derivative is at most 0.25: over 10 layers, $0.25^{10} \approx 10^{-6}$.
- *Detect:* gradient norms in the first layers are far smaller (or larger) than in the last; the loss turns NaN; the early layers do not learn at all.
- *Fix:* activations like ReLU, proper initialization (Xavier, He), batch/layer normalization, residual connections, gradient clipping for exploding gradients. (More in the Deep learning part.)

**4. The Hessian is too big.**
With 1 million parameters the Hessian has $10^{12}$ entries: it cannot be stored.
- *Detect:* memory errors; the Newton step cannot be computed.
- *Fix:* compute **Hessian-vector products** without ever forming the Hessian (autodiff twice); quasi-Newton (L-BFGS); diagonal approximations (Adam's second moment roughly does this).

**5. Numerical overflow in softmax and log.**
$e^{1000}$ is infinity on a computer; $\log 0$ is minus infinity.
- *Detect:* the loss is `inf` or `nan`.
- *Fix:* subtract the largest logit before softmax (it does not change the result); the log-sum-exp trick; use the libraries' fused functions (`CrossEntropyLoss` takes logits and does the softmax stably itself).

## Python

```python
import numpy as np

# Gradient of x^T A x: formula and numerical check
A = np.array([[2., 1.], [1., 3.]]); x = np.array([1., 2.])
f = lambda x: x @ A @ x
grad = (A + A.T) @ x                          # [8, 14]
eps = 1e-6
num = np.array([(f(x + eps * e) - f(x - eps * e)) / (2 * eps) for e in np.eye(2)])
print(grad, num)                              # both [8, 14]

# Backprop on one neuron
sig = lambda z: 1 / (1 + np.exp(-z))
x, w, b, t = 1.5, 0.8, -0.5, 1.0
z = w * x + b; y = sig(z); L = (y - t) ** 2
dy = 2 * (y - t); dz = dy * y * (1 - y)
dw, db = dz * x, dz
print(L, dw, db)                              # 0.110 -0.221 -0.147

# Linear layer gradients
W = np.random.randn(3, 4); xv = np.random.randn(4); delta = np.random.randn(3)
dW = np.outer(delta, xv)                      # (3, 4), same shape as W
dx = W.T @ delta                              # (4,)

# The same with automatic differentiation (PyTorch)
import torch
w_t = torch.tensor(0.8, requires_grad=True); b_t = torch.tensor(-0.5, requires_grad=True)
L_t = (torch.sigmoid(w_t * 1.5 + b_t) - 1.0) ** 2
L_t.backward()
print(w_t.grad, b_t.grad)                     # -0.2207 -0.1471

# Stable softmax
def softmax(z):
    z = z - z.max()
    e = np.exp(z)
    return e / e.sum()
print(softmax(np.array([1000., 999., 998.])))  # [0.665 0.245 0.090]
```

## Common mistakes

- **Assuming the gradient of $x^TAx$ is always $2Ax$.** That is only true for symmetric $A$. The general formula is $(A + A^T)x$.
- **Swapping the order in a matrix product.** In the chain rule it is $J_g J_f$, not $J_f J_g$. The shapes usually do not even match.
- **Treating backprop as magic.** It is just the chain rule with a cleverly chosen multiplication order. Doing one small example by hand makes every later bug easier to understand.
- **Forgetting to reset gradients.** In PyTorch gradients accumulate; without `optimizer.zero_grad()` at every step, gradients from earlier steps are added up.

## Test yourself

<details><summary><b>1. If f(x) = 3x₁ − 2x₂ + 5x₃, what is ∇f? If f is written as a^T x, what is a?</b></summary>

$\nabla f = (3, -2, 5)$. $a = (3, -2, 5)$: the gradient of $a^Tx$ is $a$ everywhere, so the gradient is constant (a flat tilted plane).
</details>

<details><summary><b>2. W is a 10×20 matrix, x has length 20, y = Wx, and ∂L/∂y is given. What are the shapes of ∂L/∂W and ∂L/∂x, and how are they computed?</b></summary>

$\partial L/\partial W$ is 10×20 (same as W): $\delta x^T$ (10×1 times 1×20). $\partial L/\partial x$ has length 20: $W^T\delta$ (20×10 times 10).
</details>

<details><summary><b>3. A 3-class model's softmax output is p = (0.1, 0.6, 0.3) and the true class is the third. What is the gradient with respect to the logits, and what does gradient descent do?</b></summary>

$p - y = (0.1, 0.6, -0.7)$. Gradient descent steps the opposite way: it raises the third class's logit the most and lowers the second class's, the most wrongly favoured one, the most.
</details>

## Why this topic?

Training a model means finding the settings that make an error number (the loss) small. To do that you need to know how much the error changes when you nudge each setting a little. In math, "how much does it change when I nudge it" is called the **derivative**. When there are many settings, the vector that collects all their derivatives is the **gradient**. And the rule for finding derivatives through calculations chained together is the **chain rule**. Backpropagation in deep learning is nothing more than these three ideas put together.

## Derivative: the instantaneous rate of change

A car's odometer shows position; the speedometer shows **how fast the position is changing**. The speedometer is the derivative of the odometer. "80 km per hour right now" means that if you keep this speed, you will cover 80 more km in an hour.

The derivative of a function at a point is the **slope** of its graph at that point. To compute it, take two nearby points and shrink the gap between them to the limit:

$$f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}$$

- $f(x)$: the function's value at $x$; $h$: a small step away from $x$.
- $\frac{f(x+h) - f(x)}{h}$: the average slope between the two points; $\lim_{h \to 0}$: the value this slope approaches as $h$ shrinks to zero.

<!-- sim:tangent -->

> **In real life:** In economics, "marginal" means derivative. A café sells 200 coffees a day. The extra cost of the 201st coffee (marginal cost) and the extra revenue it brings (marginal revenue) are derivatives. A business keeps increasing output as long as marginal revenue exceeds marginal cost. The "Ads → revenue" function in the simulation shows diminishing returns: the first lira of advertising earns a lot, each later lira earns less.

A few common rules (no need to memorise them, libraries compute them, but they make formulas easier to read):

| Function | Derivative | Meaning |
|---|---|---|
| $c$ (constant) | $0$ | Something that never changes has zero rate of change |
| $x^n$ | $n x^{n-1}$ | The slope of $x^2$ is $2x$: steeper as you move right |
| $e^x$ | $e^x$ | Grows at a rate equal to its own size (compound interest) |
| $\ln x$ | $1/x$ | Slows down as it grows |
| $a f + b g$ | $a f' + b g'$ | The derivative of a sum is the sum of derivatives |

### A derivative from the definition, with numbers

Let's compute the derivative of $f(x) = x^2$ at $x = 3$ from the definition. As $h$ shrinks, the ratio settles on a number:

| $h$ | $f(3 + h)$ | $\dfrac{f(3+h) - f(3)}{h}$ |
|---|---|---|
| 1 | 16 | 7 |
| 0.1 | 9.61 | 6.1 |
| 0.01 | 9.0601 | 6.01 |
| 0.001 | 9.006001 | 6.001 |

The ratio approaches 6: $f'(3) = 6$, matching the rule $2x$. Meaning: if $x$ rises by a small amount around 3, $f$ rises by about **6 times** that amount.

### The product rule and two derivatives ML uses all the time

The derivative of a product of two functions: $(f g)' = f' g + f g'$. Example: the derivative of $x^2 e^x$ is $2x e^x + x^2 e^x$; at $x = 1$ that's $2e + e = 3e \approx 8.15$.

The two derivatives you'll meet most in ML:

- **Sigmoid:** if $\sigma(z) = \dfrac{1}{1 + e^{-z}}$ then $\sigma'(z) = \sigma(z)\,(1 - \sigma(z))$.
  - $z = 0$: $\sigma = 0.5$, $\sigma' = 0.5 \times 0.5 =$ **0.25** (its largest value).
  - $z = 2$: $\sigma = 0.881$, $\sigma' = 0.881 \times 0.119 =$ **0.105**.
  - $z = 6$: $\sigma \approx 0.9975$, $\sigma' \approx 0.0025$. Once the sigmoid saturates (very large or very small $z$) the slope is almost zero: learning stops.
- **ReLU:** $\text{ReLU}(z) = \max(0, z)$; its derivative is **1** for $z > 0$ and **0** for $z < 0$. In the positive region the slope never shrinks; that's the main reason deep learning uses ReLU instead of sigmoid.

Points where the **derivative = 0** are special: the graph is flat there. Peaks, valleys and plateaus sit at these points. The whole job of optimization is to find them.

### The second derivative: curvature

The derivative of the derivative, $f''(x)$, tells you **how fast the slope changes**, that is, how much the graph bends. If the derivative is a car's speed, the second derivative is its **acceleration**.

**Example:** $f(x) = x^3 - 3x$.
- $f'(x) = 3x^2 - 3$. It is zero at $x = 1$ and $x = -1$.
- $f''(x) = 6x$.
- At $x = 1$, $f'' = 6 > 0$: bending up, a **pit** (local minimum), $f(1) = -2$.
- At $x = -1$, $f'' = -6 < 0$: bending down, a **peak** (local maximum), $f(-1) = 2$.

This is the simplest way to tell what a "derivative = 0" point is: the **second derivative test**.

## Taylor approximation: up close, everything is flat

Look closely enough at a curve and it looks like a straight line; the Earth looks flat when you walk on it. That is why near a point we can approximate a function with its tangent line:

$$f(x + h) \approx f(x) + f'(x)\, h + \tfrac{1}{2} f''(x)\, h^2$$

- $h$: how far we move from $x$; $f'(x)$: the slope (first derivative); $f''(x)$: how fast the slope changes, i.e. the curvature (second derivative).

The first two terms are a straight line (linear approximation); the third adds curvature (quadratic approximation). Gradient descent uses the first two terms, Newton's method uses all three, which is why Newton reaches the answer in fewer steps.

**Example:** let's compute $e^{0.1}$. At $x = 0$, $f(x) = e^x$ and all its derivatives equal 1. With $h = 0.1$:
- Linear: $1 + 0.1 = 1.1$
- Quadratic: $1 + 0.1 + \frac12 (0.1)^2 = 1.105$
- True value: 1.10517. Adding the third term cut the error from 0.005 to 0.0002.

> **In real life:** Finding $\sqrt{101}$ without a calculator: $\sqrt{100} = 10$, and the derivative of $\sqrt{x}$ is $\frac{1}{2\sqrt{x}} = 0.05$. So $\sqrt{101} \approx 10 + 0.05 \cdot 1 = 10.05$. The true value is 10.0499. The banker's "rule of 72" (at r percent interest your money doubles in about 72/r years) also comes from the approximation $\ln(1+r) \approx r$.

## Convex and concave functions

- **Convex**: bowl-shaped, curves upward. Second derivative $\ge 0$. The line joining any two of its points stays above the graph. Its best property: **it has a single valley**, so the minimum you find is the true minimum.
- **Concave**: an upside-down bowl, curves downward. Second derivative $\le 0$.

> **In real life:** Diminishing returns are concave: the first hour of studying raises your grade a lot, the tenth hour very little. The squared error loss of linear regression is convex, which is why it has a single exact solution. The loss of a neural network is not convex; it has many valleys and saddles, which is why training them is harder.

## Partial derivatives and the gradient: a walk on a hill

Real problems have hundreds of variables, not one. Imagine standing on a hillside. Your position is two numbers: east-west (x) and north-south (y). The height is a function of both: $f(x, y)$.

- The **partial derivative** $\frac{\partial f}{\partial x}$: if you take one step east only (y fixed), how much does the height change?
- $\frac{\partial f}{\partial y}$: if you take one step north only?
- The **gradient** collects both into a vector: $\nabla f = \left[\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right]$.

The gradient has two magic properties: it points in the **steepest uphill** direction, and its length is how steep that slope is. Its opposite, $-\nabla f$, is the steepest way down. Gradient descent means exactly "at each step, walk a little in the $-\nabla f$ direction".

<!-- sim:gradfield -->

> **In real life:** Rainwater always flows down a slope in the steepest direction, that is along $-\nabla f$. In a house price model, $\frac{\partial \text{price}}{\partial \text{m}^2}$ answers "how much more does a home cost if it is 1 m² bigger while rooms, neighbourhood and age stay the same". Every coefficient of a linear regression is exactly such a partial derivative.

**Example:** $f(x, y) = x^2 + 3y^2$ (a bowl).

$$\nabla f = [2x,\; 6y] \qquad \nabla f(1, 1) = [2, 6]$$

At (1, 1) the y direction is 3 times steeper than the x direction. From this point gradient descent steps towards $[-2, -6]$, mostly shrinking y.

### The directional derivative: what if I head another way?

Partial derivatives only give the slope along the axes. What if I walk north-east? For a direction vector $u$ of unit length, the slope is the **dot product** of the gradient with that direction:

$$D_u f = \nabla f \cdot u = \lVert \nabla f \rVert \cos\theta$$

- $u$: the direction we want to walk in (a vector of length 1); $D_u f$: the slope in that direction.
- $\nabla f$: the gradient; $\lVert \nabla f \rVert$: its length; $\theta$: the angle between the gradient and $u$.

**Example:** $f = x^2 + 3y^2$ at (1, 1), where $\nabla f = [2, 6]$.
- East ($u = [1, 0]$): slope 2.
- North-east ($u = [1, 1]/\sqrt{2}$): slope $(2 + 6)/\sqrt 2 = 5.66$.
- Along the gradient ($u = [2, 6]/\lVert[2,6]\rVert$): slope $\lVert [2, 6] \rVert = \sqrt{40} = 6.32$. **No direction is steeper**, because $\cos\theta$ is at most 1, and only when $u$ points the same way as the gradient.
- Perpendicular to the gradient ($u = [3, -1]/\sqrt{10}$): slope $(6 - 6)/\sqrt{10} = 0$. You're walking along a contour line and the height doesn't change.

That's the whole proof that the gradient is the steepest direction.

The **Jacobian** and the **Hessian** extend the same idea: put all partial derivatives of a function with several outputs into a matrix and you get the Jacobian; put the derivatives of the gradient itself (the second derivatives) into a matrix and you get the Hessian. The Hessian tells you whether a point is a bowl or a saddle (the positive definite idea from the previous topic), and it is the fuel of Newton's method.

**The Jacobian, with an example:** $F(x, y) = (xy,\; x + y^2)$ has two outputs. Each row is the gradient of one output:

$$J = \begin{pmatrix} \partial_x (xy) & \partial_y (xy) \\ \partial_x (x + y^2) & \partial_y (x + y^2) \end{pmatrix} = \begin{pmatrix} y & x \\ 1 & 2y \end{pmatrix}, \qquad J(1, 2) = \begin{pmatrix} 2 & 1 \\ 1 & 4 \end{pmatrix}$$

Meaning: move by $(\Delta x, \Delta y)$ from (1, 2) and the output changes by about $J \cdot (\Delta x, \Delta y)$. In a neural network each layer is a Jacobian; backpropagation multiplies these matrices along the chain.

**The Hessian, with an example:** $f(x, y) = x^2 + xy + y^2 - 3x$.
- Gradient: $\nabla f = [2x + y - 3,\; x + 2y]$. It's zero where $2x + y = 3$ and $x + 2y = 0$, that is at $(2, -1)$.
- Hessian: $H = \begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$. Its eigenvalues are 3 and 1, both positive: it bends up in every direction, so (2, −1) is a **minimum**, $f(2, -1) = -3$.
- Compare: $g(x, y) = x^2 - y^2$ has Hessian $\text{diag}(2, -2)$; one eigenvalue positive, one negative: (0, 0) is a **saddle point**.

## Chain rule: rates multiply

If a calculation runs like a chain, $x \to u \to y$, the overall rate of change is the product of the links' rates:

$$\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$$

- $u$: the intermediate value in the middle of the chain; $\frac{du}{dx}$: how fast $u$ changes as $x$ changes; $\frac{dy}{du}$: how fast $y$ changes as $u$ changes.

<!-- fig:chain -->

> **In real life:** If one turn of a bicycle's pedals turns the rear cog 3 times, and the rear cog turns the wheel once per turn, the wheel turns 3 × 1 = 3 times per pedal turn. Currency conversion works the same way: if you know the TL → USD rate and the USD → EUR rate, the TL → EUR rate is their product.

**Example:** $y = (3x + 1)^2$. The inner link is $u = 3x + 1$, $\frac{du}{dx} = 3$. The outer link is $y = u^2$, $\frac{dy}{du} = 2u$. Product: $\frac{dy}{dx} = 2(3x+1) \cdot 3 = 6(3x + 1)$. At $x = 1$: $6 \cdot 4 = 24$.

### The multivariable chain rule: one neuron by hand

The smallest piece of deep learning: one neuron and its loss.

$$z = w x + b, \qquad a = \sigma(z), \qquad L = (a - y)^2$$

- $x$: the input; $w$: the weight; $b$: the bias (constant term); $z$: the weighted sum.
- $\sigma$: the sigmoid function, which squeezes $z$ between 0 and 1; $a$: the neuron's output.
- $y$: the correct answer; $L$: the loss, the squared distance of the output from the correct answer.

Values: $x = 2$, $y = 1$, $w = 0.5$, $b = -1$.

**Forward:** $z = 0.5 \cdot 2 - 1 = 0$, $a = \sigma(0) = 0.5$, $L = (0.5 - 1)^2 = 0.25$.

**Backward, the local derivative of each link:**

| Link | Local derivative | Value |
|---|---|---|
| $L = (a - y)^2$ | $\partial L / \partial a = 2(a - y)$ | $2(0.5 - 1) = -1$ |
| $a = \sigma(z)$ | $\partial a / \partial z = a(1 - a)$ | $0.25$ |
| $z = wx + b$ | $\partial z / \partial w = x$, $\partial z / \partial b = 1$ | $2$ and $1$ |

**Multiply with the chain rule:**
- $\dfrac{\partial L}{\partial w} = (-1) \times 0.25 \times 2 =$ **−0.5**
- $\dfrac{\partial L}{\partial b} = (-1) \times 0.25 \times 1 =$ **−0.25**

Check: nudging $w$ up and down by 0.00001 gives a numerical derivative of −0.49999. Both are negative: raising $w$ and $b$ pushes $a$ towards 1 and lowers the loss. $\partial L / \partial a$ was computed **once** and reused for both parameters' gradients; backpropagation's efficiency comes from that reuse (the backpropagation topic in the deep learning part).

### A first look at backpropagation

A neural network is a long chain between input and loss: input → layer 1 → layer 2 → … → prediction → loss. To find each weight's effect on the loss, we apply the chain rule from the end back to the start, carrying the product of local derivatives backwards. Backpropagation is the algorithm that does these products cleverly, computing each intermediate result once. **Autograd** in PyTorch and TensorFlow does it automatically: you write the function, it computes the gradient.

If the chain is very long and each link's rate is below 1, the product shrinks towards zero (**vanishing gradient**); if above 1, it blows up (**exploding gradient**). Many deep learning tricks (ReLU, residual connections, normalization) exist to keep this product balanced.

## Python

```python
import numpy as np

# 1) Numerical derivative (finite difference): the definition itself
f = lambda x: x**2
h = 1e-5
(f(3 + h) - f(3 - h)) / (2 * h)       # ~6.0 (central difference is more accurate)

# 2) Symbolic derivative
import sympy as sp
x, y = sp.symbols('x y')
sp.diff((3*x + 1)**2, x)              # 18*x + 6
g = x**2 + 3*y**2
[sp.diff(g, v) for v in (x, y)]       # [2*x, 6*y]: the gradient
sp.hessian(g, (x, y))                 # [[2, 0], [0, 6]]

# 3) Automatic differentiation (autograd), how deep learning works
import torch
w = torch.tensor([1.0, 1.0], requires_grad=True)
loss = w[0]**2 + 3 * w[1]**2
loss.backward()
w.grad                                # tensor([2., 6.])
```

## Common mistakes

- **Choosing h too small in a numerical derivative.** At something like $h = 10^{-15}$ the computer's rounding error ruins the result. Around $10^{-5}$ with a central difference is usually safe.
- **Thinking the gradient points downhill.** The gradient points **uphill**. To reduce a loss you move with a minus sign, along $-\nabla f$.
- **Taking derivative = 0 to mean a minimum.** It may be a peak, a valley or a saddle. The second derivative (the Hessian) tells you which.
- **Forgetting the "others held fixed" part of a partial derivative.** In real life the number of rooms usually rises with m² too; the coefficient does not measure that, only the effect of m² on its own.
- **Using gradients on unscaled features.** If one feature is in thousands and another in decimals, the gradient is huge in one direction and the bowl becomes a very flat ellipse. Gradient descent zigzags. We will see this in the next topic.

## Test yourself

<details><summary><b>1. What is the derivative of f(x) = x³ at x = 2, and what does it mean?</b></summary>

$f'(x) = 3x^2$, so $f'(2) = 12$. Near x = 2, a small increase in x raises f by about 12 times as much: at x = 2.01, f is about 8 + 0.12 = 8.12 (the true value is 8.1206).
</details>

<details><summary><b>2. For f(x, y) = x² + 3y², what is the gradient at (2, −1) and the direction of fastest descent?</b></summary>

$\nabla f = [2x, 6y] = [4, -6]$. The fastest descent is the opposite direction: $[-4, 6]$.
</details>

<details><summary><b>3. A network has 10 layers and each layer's local derivative is about 0.5. What happens to the gradient signal that reaches the first layer?</b></summary>

By the chain rule they multiply: $0.5^{10} \approx 0.001$. The signal is weakened about a thousand times, and the first layers barely learn. This is the vanishing gradient problem.
</details>

<details><summary><b>4. The sigmoid's derivative is at most 0.25. If 10 sigmoid layers are stacked, what is the largest factor coming from the activations alone?</b></summary>

$0.25^{10} \approx 9.5 \times 10^{-7}$. With weights around 1, the gradient reaching the first layer drops below one in a million: the **vanishing gradient**. ReLU's derivative is 1 in the positive region, so that product doesn't shrink.
</details>

<details><summary><b>5. For f(x, y) = x² + 4xy + y², what kind of point is (0, 0)?</b></summary>

The gradient is $[2x + 4y,\; 4x + 2y]$, zero at (0, 0). The Hessian is $\begin{pmatrix} 2 & 4 \\ 4 & 2 \end{pmatrix}$ with eigenvalues $2 + 4 = 6$ and $2 - 4 = -2$. One positive, one negative: a **saddle point**. Along the line $x = y$, $f = 6x^2$ (a pit); along $x = -y$, $f = -2x^2$ (a peak).
</details>

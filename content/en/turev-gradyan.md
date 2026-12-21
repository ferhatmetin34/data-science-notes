## Why this topic?

Training a model means finding the settings that make an error number (the loss) small. To do that you need to know how much the error changes when you nudge each setting a little. In math, "how much does it change when I nudge it" is called the **derivative**. When there are many settings, the vector that collects all their derivatives is the **gradient**. And the rule for finding derivatives through calculations chained together is the **chain rule**. Backpropagation in deep learning is nothing more than these three ideas put together.

## Derivative: the instantaneous rate of change

A car's odometer shows position; the speedometer shows **how fast the position is changing**. The speedometer is the derivative of the odometer. "80 km per hour right now" means that if you keep this speed, you will cover 80 more km in an hour.

The derivative of a function at a point is the **slope** of its graph at that point. To compute it, take two nearby points and shrink the gap between them to the limit:

$$f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}$$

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

Points where the **derivative = 0** are special: the graph is flat there. Peaks, valleys and plateaus sit at these points. The whole job of optimization is to find them.

## Taylor approximation: up close, everything is flat

Look closely enough at a curve and it looks like a straight line; the Earth looks flat when you walk on it. That is why near a point we can approximate a function with its tangent line:

$$f(x + h) \approx f(x) + f'(x)\, h + \tfrac{1}{2} f''(x)\, h^2$$

The first two terms are a straight line (linear approximation); the third adds curvature (quadratic approximation). Gradient descent uses the first two terms, Newton's method uses all three, which is why Newton reaches the answer in fewer steps.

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

The **Jacobian** and the **Hessian** extend the same idea: put all partial derivatives of a function with several outputs into a matrix and you get the Jacobian; put the derivatives of the gradient itself (the second derivatives) into a matrix and you get the Hessian. The Hessian tells you whether a point is a bowl or a saddle (the positive definite idea from the previous topic), and it is the fuel of Newton's method.

## Chain rule: rates multiply

If a calculation runs like a chain, $x \to u \to y$, the overall rate of change is the product of the links' rates:

$$\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$$

<!-- fig:chain -->

> **In real life:** If one turn of a bicycle's pedals turns the rear cog 3 times, and the rear cog turns the wheel once per turn, the wheel turns 3 × 1 = 3 times per pedal turn. Currency conversion works the same way: if you know the TL → USD rate and the USD → EUR rate, the TL → EUR rate is their product.

**Example:** $y = (3x + 1)^2$. The inner link is $u = 3x + 1$, $\frac{du}{dx} = 3$. The outer link is $y = u^2$, $\frac{dy}{du} = 2u$. Product: $\frac{dy}{dx} = 2(3x+1) \cdot 3 = 6(3x + 1)$. At $x = 1$: $6 \cdot 4 = 24$.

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

## Why this topic exists

To train a neural network with gradient descent, every step needs the derivative of the loss **with respect to every parameter** (see [Optimization](#optimizasyon)). Even a small language model has hundreds of millions of parameters. How do we compute the derivatives?

- **Numerical derivatives** (nudge each parameter a little and watch the loss change): one forward pass per parameter. For 100 million parameters, 100 million forward passes, **for a single step**. Impossible.
- **Backpropagation:** **all** the derivatives from one forward pass and one backward pass. Its cost is about 2-3 times a forward pass, independent of the number of parameters.

Backpropagation is a clever application of the chain rule: it writes the computation as a **computational graph** of small steps, computes the derivatives in a single sweep from the end to the start, and reuses intermediate results. The "autograd" in PyTorch, TensorFlow and JAX is the automated version.

> **In real life:** The 1986 Nature paper by Rumelhart, Hinton and Williams showed that backpropagation teaches networks with hidden layers useful internal representations, and it revived neural networks. The same idea (reverse-mode automatic differentiation) had been found before in other fields; Seppo Linnainmaa described the general algorithm in his 1970 master's thesis.

## Computational graphs and the chain rule

Every computation can be broken into simple operations. Write $f = (x + y) \cdot z$ with two nodes: $q = x + y$, $f = q \cdot z$.

**Forward pass** ($x = 3$, $y = -1$, $z = 2$): $q = 3 + (-1) = 2$, $f = 2 \cdot 2 = $ **4**.

**Backward pass:** start at the end, $\partial f / \partial f = 1$.

- Multiply node $f = q z$: $\dfrac{\partial f}{\partial z} = q = $ **2**, $\dfrac{\partial f}{\partial q} = z = 2$.
- Add node $q = x + y$: $\dfrac{\partial q}{\partial x} = 1$, $\dfrac{\partial q}{\partial y} = 1$. Chain rule: $\dfrac{\partial f}{\partial x} = \dfrac{\partial f}{\partial q} \cdot \dfrac{\partial q}{\partial x} = 2 \cdot 1 = $ **2**, and likewise $\dfrac{\partial f}{\partial y} = $ **2**.

**Check:** raise $x$ from 3 to 3.01: $f = (2.01)(2) = 4.02$; the change is $0.02 / 0.01 = 2$. Correct.

Each node knows only its own **local derivative**; the chain rule tells it to multiply the derivative arriving from its right (the "upstream gradient") by its local derivative and pass the result to its left:

$$\underbrace{\frac{\partial L}{\partial \text{input}}}_{\text{sent left}} = \underbrace{\frac{\partial L}{\partial \text{output}}}_{\text{arriving from the right}} \cdot \underbrace{\frac{\partial\, \text{output}}{\partial\, \text{input}}}_{\text{local derivative}}$$

### How each kind of node behaves

| Node | Forward | Backward |
|---|---|---|
| **Add** $a + b$ | Adds | Passes the incoming derivative to both inputs **unchanged** |
| **Multiply** $a \cdot b$ | Multiplies | To $a$: "incoming × $b$", to $b$: "incoming × $a$": it **swaps** the inputs |
| **Max** $\max(a, b)$ | Picks the larger | Routes the derivative only to the larger one, 0 to the smaller (this is how ReLU and max pooling work) |
| **Branch** (one value used in two places) | Copies | **Sums** the incoming derivatives |
| **Sigmoid** $\sigma(s)$ | $1/(1+e^{-s})$ | Incoming × $\sigma(s)(1 - \sigma(s))$ |
| **ReLU** | $\max(0, s)$ | Incoming if $s > 0$, otherwise 0 |

## The backward pass through one neuron

$\hat y = \sigma(w_1 x_1 + w_2 x_2 + b)$, with binary cross-entropy loss. The chain:

$$\frac{\partial L}{\partial w_1} = \frac{\partial L}{\partial \hat y} \cdot \frac{\partial \hat y}{\partial s} \cdot \frac{\partial s}{\partial w_1}$$

- $L$: the loss; $\hat y$: the model's probability; $s = w_1 x_1 + w_2 x_2 + b$: the weighted sum that goes into the sigmoid.
- Each fraction is a local derivative: "if this intermediate value changes a little, how much does the next one change?" Their product gives the total effect of $w_1$ on the loss.

With a sigmoid and cross-entropy together, the middle two factors simplify neatly:

$$\frac{\partial L}{\partial \hat y} = -\frac{y}{\hat y} + \frac{1-y}{1-\hat y}, \quad \frac{\partial \hat y}{\partial s} = \hat y (1 - \hat y) \quad \Rightarrow \quad \frac{\partial L}{\partial s} = \hat y - y$$

So each parameter's derivative is "prediction error × the input that parameter multiplies": $\partial L / \partial w_1 = (\hat y - y)\, x_1$. That is exactly the gradient of logistic regression.

In the simulation every box shows its forward value and its backward derivative; change the inputs, take gradient descent steps, and look at the difference between squared error and cross-entropy.

<!-- sim -->

## Worked example: full backpropagation in a small network

The network from the [MLP](#mlp) page: 2 inputs → 2 hidden neurons (ReLU) → 1 output (sigmoid), with binary cross-entropy loss.

$$W^{(1)} = \begin{bmatrix} 0.5 & -1 \\ 1 & 0.5 \end{bmatrix}, \quad b^{(1)} = \begin{bmatrix} 0 \\ -1 \end{bmatrix}, \quad w^{(2)} = \begin{bmatrix} 1 \\ -2 \end{bmatrix}, \quad b^{(2)} = 0.5$$

Input $x = (1, 2)$, true label $y = 1$.

**Forward pass:**

| Step | Computation | Value |
|---|---|---|
| $z^{(1)}$ | $W^{(1)} x + b^{(1)}$ | $(-1.5,\ 1)$ |
| $h$ | ReLU | $(0,\ 1)$ |
| $z^{(2)}$ | $w^{(2)} \cdot h + b^{(2)} = 0 - 2 + 0.5$ | $-1.5$ |
| $\hat y$ | $\sigma(-1.5)$ | **0.182** |
| $L$ | $-\ln 0.182$ | **1.701** |

**Backward pass** (right to left):

| Step | Formula | Value |
|---|---|---|
| $\delta^{(2)} = \partial L / \partial z^{(2)}$ | $\hat y - y$ | $0.182 - 1 = $ **−0.818** |
| $\partial L / \partial w^{(2)}$ | $\delta^{(2)} \cdot h$ | $(-0.818 \cdot 0,\ -0.818 \cdot 1) = (0,\ -0.818)$ |
| $\partial L / \partial b^{(2)}$ | $\delta^{(2)}$ | $-0.818$ |
| $\partial L / \partial h$ | $\delta^{(2)} \cdot w^{(2)}$ | $(-0.818 \cdot 1,\ -0.818 \cdot (-2)) = (-0.818,\ 1.635)$ |
| $\delta^{(1)} = \partial L / \partial z^{(1)}$ | $\partial L / \partial h \odot \text{ReLU}'(z^{(1)})$ | $z_1 = -1.5 < 0 \Rightarrow 0$; $z_2 = 1 > 0 \Rightarrow 1.635$. Result $(0,\ 1.635)$ |
| $\partial L / \partial W^{(1)}$ | $\delta^{(1)} x^\top$ | row 1 $(0,\ 0)$, row 2 $1.635 \cdot (1,\ 2) = (1.635,\ 3.270)$ |
| $\partial L / \partial b^{(1)}$ | $\delta^{(1)}$ | $(0,\ 1.635)$ |

Two things to notice:
- Hidden neuron 1 is **off** in the ReLU ($z_1 < 0$), so no gradient reached it; its weights won't change in this step. (A neuron that is off for every example never learns: a "dead ReLU".)
- The gradient of $w^{(2)}_1$ is 0, because the $h_1$ it multiplies is zero.

**Update** ($\eta = 0.1$, $w \leftarrow w - \eta \cdot \partial L/\partial w$): $w^{(2)}_2$: $-2 + 0.082 = -1.918$; $b^{(2)}$: $0.582$; row 2 of $W^{(1)}$ becomes $(0.836,\ 0.173)$; $b^{(1)}_2 = -1.164$.

**New forward pass:** $z_2 = 0.836 + 0.173 \cdot 2 - 1.164 = 0.019$, $h_2 = 0.019$; $z^{(2)} = -1.918 \cdot 0.019 + 0.582 = 0.545$; $\hat y = \sigma(0.545) = $ **0.633**. Loss **1.701 → 0.457**. In a single step the prediction went from 0.18 to 0.63.

### Vector form

For any layer $\ell$:

$$\delta^{(\ell)} = \left(W^{(\ell+1)\top} \delta^{(\ell+1)}\right) \odot f'\!\left(z^{(\ell)}\right), \qquad \frac{\partial L}{\partial W^{(\ell)}} = \delta^{(\ell)}\, a^{(\ell-1)\top}, \qquad \frac{\partial L}{\partial b^{(\ell)}} = \delta^{(\ell)}$$

- $\ell$: the layer number; $W^{(\ell)}$: that layer's weight matrix; $z^{(\ell)}$: the values before the activation; $a^{(\ell-1)}$: the output of the previous layer.
- $\delta^{(\ell)}$: the layer's error signal, i.e. the derivative of the loss with respect to $z^{(\ell)}$; $f'$: the derivative of the activation function; $\odot$: element-wise product.

The error signal $\delta$ is carried backwards through the transpose of the weight matrix and "filtered" by the activation's derivative at each layer. In a batch these products become matrix multiplications; the backward pass does the same kind of work as the forward pass.

### A first look at vanishing gradients

In the backward pass every layer multiplies by $f'(z)$. The sigmoid's derivative is at most **0.25**. Through 10 sigmoid layers that is at best $0.25^{10} \approx 10^{-6}$: the gradient reaching the first layers is almost zero, and those layers don't learn. That is why ReLU (derivative 1), good initialization and normalization matter (see [Initialization and normalization](#normalizasyon)).

## Gradient checking

If you wrote your own backprop code (or a custom layer), compare its derivatives with numerical ones:

$$\frac{\partial L}{\partial w} \approx \frac{L(w + \epsilon) - L(w - \epsilon)}{2\epsilon}, \qquad \epsilon \approx 10^{-5}$$

- $L(w + \epsilon)$, $L(w - \epsilon)$: the loss after nudging $w$ up and down a tiny bit; $\epsilon$: the size of that nudge. The slope between them is a numerical estimate of the derivative.

In the network above, the numerical derivative for $W^{(1)}_{21}$ is **1.6351** and the analytic one **1.6351**. The usual measure is the **relative error**: $|g_a - g_n| / \max(|g_a|, |g_n|)$; around $10^{-7}$ is excellent, $10^{-4}$ suspicious, $10^{-2}$ a bug. Small differences near ReLU's kink ($z = 0$) are normal. Gradient checking is slow (two forward passes per parameter); use it only when debugging, on a small network.

## Autograd

PyTorch builds the graph during the forward pass by recording every operation; `loss.backward()` runs the backward pass.

```python
import torch

x = torch.tensor([1.0, 2.0])
W1 = torch.tensor([[0.5, -1.0], [1.0, 0.5]], requires_grad=True)
b1 = torch.tensor([0.0, -1.0], requires_grad=True)
w2 = torch.tensor([1.0, -2.0], requires_grad=True)
b2 = torch.tensor(0.5, requires_grad=True)

h = torch.relu(W1 @ x + b1)
y_hat = torch.sigmoid(w2 @ h + b2)
loss = -torch.log(y_hat)                         # y = 1
loss.backward()

y_hat.item(), loss.item()                        # 0.182, 1.701
w2.grad, b2.grad                                 # [0, -0.818], -0.818
W1.grad                                          # [[0, 0], [1.635, 3.270]]
b1.grad                                          # [0, 1.635]

with torch.no_grad():                            # one gradient descent step
    for p in (W1, b1, w2, b2):
        p -= 0.1 * p.grad; p.grad.zero_()

# Gradient checking (in float64)
from torch.autograd import gradcheck
f = lambda W: torch.sigmoid(w2.double() @ torch.relu(W @ x.double() + b1.double()) + b2.double())
gradcheck(f, (W1.detach().double().requires_grad_(),))   # True
```

By hand with numpy:

```python
import numpy as np
x = np.array([1., 2.]); y = 1
W1 = np.array([[0.5, -1], [1, 0.5]]); b1 = np.array([0., -1]); w2 = np.array([1., -2]); b2 = 0.5
z1 = W1 @ x + b1; h = np.maximum(0, z1); z2 = w2 @ h + b2; p = 1 / (1 + np.exp(-z2))
d2 = p - y                                       # dL/dz2
dw2, db2 = d2 * h, d2
d1 = (d2 * w2) * (z1 > 0)                        # dL/dz1
dW1, db1 = np.outer(d1, x), d1
```

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| A bug in your own backward | The loss doesn't fall or behaves oddly | Gradient checking |
| Vanishing gradients | The first layers' weights never change | ReLU, He/Xavier initialization, BatchNorm/LayerNorm, residual connections |
| Exploding gradients | The loss becomes NaN | Gradient clipping, a smaller learning rate, normalization |
| Dead ReLUs | Most neurons are always 0 | A smaller learning rate, Leaky ReLU, good initialization |
| Forgetting to zero the gradients (PyTorch) | Gradients accumulate across steps | `optimizer.zero_grad()` every step |
| Out of memory | OOM with large batches | The backward pass stores intermediate activations: a smaller batch, gradient checkpointing, mixed precision |

## Common mistakes

- **Thinking backpropagation is a separate learning algorithm:** it is only a way to compute derivatives; the optimizer (SGD, Adam) updates the weights.
- **Forgetting to sum derivatives at a branch:** if a value is used in two places, the derivatives from both paths add up.
- **Classification with sigmoid + squared error:** a saturated sigmoid kills the derivative; use cross-entropy.
- **Forgetting `zero_grad`.**
- **Gradient checking in float32:** rounding error spoils the result; use float64.

## Test yourself

<details><summary><b>1. $f = x \cdot y + z$, with $x = 2$, $y = -3$, $z = 4$. What are $f$ and its three derivatives?</b></summary>

$f = -6 + 4 = $ **−2**. $\partial f/\partial z = 1$ (add). $\partial f / \partial x = y = $ **−3**, $\partial f / \partial y = x = $ **2** (multiply swaps the inputs).
</details>

<details><summary><b>2. $f = (x + y) \cdot x$, with $x = 1$, $y = 2$. What is $\partial f / \partial x$? (Hint: $x$ is used in two places.)</b></summary>

$q = x + y = 3$, $f = q \cdot x = 3$. The derivative reaches $x$ along two paths: as the right input of the multiply, $\partial f / \partial x = q = 3$; through the add, $\partial f / \partial q \cdot 1 = x = 1$. Total **4**. Check: $f = x^2 + xy$, $\partial f / \partial x = 2x + y = 2 + 2 = 4$.
</details>

<details><summary><b>3. In a neuron with a sigmoid output and cross-entropy loss, $\hat y = 0.9$, $y = 0$, and the input is $x_1 = 2$. What is $\partial L / \partial w_1$?</b></summary>

$\partial L / \partial s = \hat y - y = 0.9$. $\partial L / \partial w_1 = 0.9 \times 2 = $ **1.8**. Positive: $w_1$ should go down (gradient descent: $w_1 \leftarrow w_1 - \eta \cdot 1.8$), so that next time $s$ and $\hat y$ are smaller.
</details>

<details><summary><b>4. A ReLU neuron's pre-activation is negative for every training example. How are its incoming weights updated?</b></summary>

They aren't. ReLU's derivative is 0 for $z < 0$; in the backward pass every gradient reaching this neuron is multiplied by zero. The neuron is "dead" and cannot revive on its own. A large learning rate or a bad initialization can cause this; Leaky ReLU (a small slope for $z < 0$) prevents it.
</details>

<details><summary><b>5. Why are the gradients of the first layers tiny in a 20-layer network with sigmoid activations? Estimate roughly.</b></summary>

In the backward pass each layer multiplies the gradient by the activation's derivative. The sigmoid's derivative is at most 0.25 (at z = 0). Through 20 layers that is at best $0.25^{20} \approx 9 \times 10^{-13}$ (the size of the weights changes this somewhat). The first layers effectively don't learn: **vanishing gradients**. Fixes: ReLU, good initialization, normalization, residual connections.
</details>

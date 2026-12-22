## Why this topic?

In the previous topic we saw that the gradient points in the steepest uphill direction. **Gradient descent** is the simplest idea that uses this: if you want to reduce the loss, walk a little against the gradient at each step. From linear regression to GPT, almost every model is trained with some version of this idea.

## Coming down a foggy mountain

You are on a foggy mountain and want to reach the valley. You cannot see around you; you can only feel which way the ground under your feet slopes. The sensible strategy: take a small step in the steepest downhill direction, stop, feel again, step again.

In math it is a single line:

$$w \leftarrow w - \eta \, \nabla L(w)$$

- $w$: the model's parameters (your position on the mountain).
- $\nabla L(w)$: the gradient of the loss (the slope under your feet).
- $\eta$ (eta): the **learning rate**, the length of your stride.

When the slope is steep the step is big, and as it flattens the step gets smaller, because the step is proportional to the slope. You slow down as you near the bottom, which is a good thing.

## Learning rate: the most important setting

<!-- sim:gd1 -->

Lessons from the simulation:

- **η too small:** you go the right way, but it takes forever.
- **Good η:** the bottom in a few steps.
- **Large η:** zigzagging between the two sides of the valley. It gets down in the end, but wastes steps.
- **η too large:** each step throws you higher than the last; the loss explodes (**divergence**). If a model's loss turns into `nan` during training, this is the first suspect.
- **Non-convex loss:** where you start decides which valley you land in. Gradient descent only finds the "nearby" valley (a **local minimum**); there is no guarantee it finds the deepest one (the **global minimum**).

> **In real life:** Think of adjusting the shower temperature. If you turn the tap a tiny bit each time, it takes ages to reach the right temperature. If you turn it hard, you swing between ice-cold and scalding; that is the zigzag of a large learning rate. A good adjustment is "a lot if it is very cold, a little if it is slightly cold": your step is proportional to the size of the error. That is exactly what gradient descent does.

## How does a model "learn"?

Gradient descent does not walk on an abstract mountain but on a real model's parameters. A simple example: predicting a home's price from its m². The model is $\hat{y} = b_0 + b_1 x$ and the loss is the mean of the squared errors (MSE):

$$L(b_0, b_1) = \frac{1}{n} \sum_{i=1}^{n} (b_0 + b_1 x_i - y_i)^2$$

- $x_i$: the size of the $i$-th house; $y_i$: its true price; $n$: the number of houses.
- $b_0$: the intercept, $b_1$: the slope; $b_0 + b_1 x_i$: the model's prediction.

Work out the gradient with the chain rule:

$$\frac{\partial L}{\partial b_0} = \frac{2}{n} \sum (\hat{y}_i - y_i) \qquad \frac{\partial L}{\partial b_1} = \frac{2}{n} \sum (\hat{y}_i - y_i)\, x_i$$

- $\hat{y}_i$: the prediction for the $i$-th house; $\hat{y}_i - y_i$: the error on that house.
- $\frac{\partial L}{\partial b_0}$: how fast the loss changes when $b_0$ increases a little (the same for $b_1$).

It reads easily: if the predictions are too high on average ($\hat{y} > y$), lower $b_0$; if you over-predict on big homes, lower the slope ($b_1$).

<!-- fig:fitline -->

> **In real life:** Think of an archer. After each shot they look at how far right or above the target the arrow went, and correct their aim a little, in proportion to that error. Nobody tells them the right angle; every shot is a gradient step. The "learning" of a recommender, a spam filter or a language model is nothing but these small corrections repeated millions of times.

## Four steps by hand: a two-parameter example

The formula looks abstract; let's take a few steps with numbers. A tiny dataset of 3 points:

| $x$ | −1 | 0 | 1 |
|---|---|---|---|
| $y$ | 1 | 2 | 4 |

Model $\hat y = b_0 + b_1 x$, loss MSE. Start at $b_0 = b_1 = 0$ with learning rate $\eta = 0.25$.

**Step 1, everything spelled out:**
- Predictions: all 0. Residuals $r = \hat y - y = (-1, -2, -4)$.
- Loss: $(1 + 4 + 16) / 3 = 7$.
- Gradient: $\dfrac{\partial L}{\partial b_0} = \dfrac{2}{3}(-1 - 2 - 4) = -4.667$ and $\dfrac{\partial L}{\partial b_1} = \dfrac{2}{3}\big((-1)(-1) + (-2)(0) + (-4)(1)\big) = -2$.
- Update: $b_0 = 0 - 0.25 \times (-4.667) = 1.167$ and $b_1 = 0 - 0.25 \times (-2) = 0.5$.
- New loss: **2.083**. From 7 to 2.08 in one step.

Both parts of the gradient are **negative**: "raise the parameter and the loss goes down". So we raised both.

**The first 4 steps as a table:**

| Step | $b_0$ | $b_1$ | $\partial L / \partial b_0$ | $\partial L / \partial b_1$ | Loss |
|---|---|---|---|---|---|
| 0 | 0 | 0 | −4.667 | −2.000 | 7.000 |
| 1 | 1.167 | 0.500 | −2.333 | −1.333 | 2.083 |
| 2 | 1.750 | 0.833 | −1.167 | −0.889 | 0.692 |
| 3 | 2.042 | 1.056 | −0.583 | −0.593 | 0.272 |
| 4 | 2.188 | 1.204 | −0.292 | −0.395 | 0.135 |
| ... | | | | | |
| ∞ | **2.333** | **1.500** | 0 | 0 | 0.056 |

Notice three things:
- **As the gradient shrinks, so do the steps**, because step = η × gradient. We slow down automatically near the bottom.
- **$b_0$'s distance to its target halves every step:** 2.333 → 1.167 → 0.583 → 0.292. That's no coincidence; the section on "the upper limit for η" below shows why.
- The loss never reaches 0: the three points aren't exactly on a line. The best line is $\hat y = 2.333 + 1.5x$, with loss 0.056.

<!-- sim:gdcontour -->

## Feature scaling: making the bowl round

When features are on very different scales (one in hundreds of m², another a handful of rooms), the loss surface becomes a squashed ellipse. A safe learning rate has to be chosen for the steep direction, which means the steps along the flat direction stay tiny.

<!-- sim:gd2 -->

The fix is to bring the features to the same scale before training: **standardization** ($\frac{x - \bar{x}}{s}$) or **min-max scaling**. The bowl becomes round and the gradient points straight at the centre. A simple preprocessing step can speed training up by dozens of times. That is also why we standardised m² in the house price example above.

The technical measure of this squashing is the **condition number**: the ratio of the Hessian's largest eigenvalue to its smallest. The "scale gap" in the simulation is exactly this number. The more the eigenvalues differ, the harder the descent.

> **In real life:** If a product table measures price in TL (thousands) and weight in kg (decimals), the model tries to correct a 1 TL change in price and a 1 kg change in weight with the same stride. It is like holding a pedestrian and a car to the same speed limit. Standardization turns both into "how many of its own typical changes" units.

## The upper limit for the learning rate: η < 2/L

We said "too big an η blows up"; where exactly is the limit? Start in one dimension: $L(w) = \frac{a}{2} w^2$ (bottom at 0, curvature $a$). The gradient is $a w$ and the update is:

$$w \leftarrow w - \eta a w = (1 - \eta a)\, w$$

- $w$: the parameter; $\eta$: the learning rate (step size); $a$: the curvature; $\leftarrow$: "the new value is".

Each step multiplies $w$ by $(1 - \eta a)$. If the absolute value of that factor is:
- **below 1** ($0 < \eta < 2/a$), $w$ heads to zero: it converges.
- With $\eta = 1/a$ the factor is 0: down **in one step**.
- With $1/a < \eta < 2/a$ the factor is negative: it converges while flipping sign, in a **zigzag**.
- With $\eta > 2/a$, $|1 - \eta a| > 1$: the error grows every step and it **blows up**.

In several dimensions each direction has its own curvature (the eigenvalues of the Hessian). To be safe, η must suit the **steepest** direction: calling the largest eigenvalue $L$ (the **Lipschitz constant** of the gradient), the condition is

$$\eta < \frac{2}{L}$$

**In the example:** in the 3-point regression above, the Hessian of the loss is $\begin{pmatrix} 2 & 0 \\ 0 & 4/3 \end{pmatrix}$ (diagonal because the x values are centred). $L = 2$, so η must stay below 1. We picked 0.25: the factor along $b_0$ is $1 - 0.25 \times 2 = 0.5$. That's why $b_0$'s error **halves every step**. Along $b_1$ the factor is $1 - 0.25 \times 4/3 = 0.667$: a bit slower.

**The price of an elongated bowl:** calling the curvature of the flattest direction $\mu$, the factor in that direction stays around $1 - 2\mu / (L + \mu)$ at best. As $L / \mu$ (the condition number) grows, this approaches 1 and progress along the flat direction becomes a crawl. That's the maths behind the zigzag in the feature scaling section.

## Convex, non-convex and saddle points

- **Convex** loss (a bowl): every local minimum is also the global minimum. With a suitable η, gradient descent reaches the best solution from **any** starting point. Examples: linear regression (MSE), logistic regression (cross-entropy), Ridge, Lasso, SVMs.
- **Non-convex** loss: there can be several pits; which one you land in depends on where you start. Examples: neural networks, k-means, matrix factorization. On the simulation's "two pits" function, starting at $w_1 = 0.6$ takes you into the shallow right pit (loss ≈ 0.29); starting at $w_1 = -0.6$ into the deep left pit (loss ≈ −0.30).
- **Saddle point:** a point where the gradient is zero but which isn't a minimum: a pit in one direction, a peak in another (like a horse's saddle). For $L = \frac12 w_1^2 - \frac12 w_2^2$ at (0, 0): a minimum along $w_1$, a maximum along $w_2$. Because the gradient is zero, gradient descent **slows down** there; start exactly on it and it never moves. In high-dimensional models, most points with zero gradient are saddle points, not local minima. Noisy gradients (SGD) and momentum help escape saddles (next topic).

The Hessian's eigenvalues say what a point is: all positive means a minimum, all negative a maximum, mixed a saddle (the second-order methods topic).

## Gradient descent for logistic regression

Linear regression has a closed form; **logistic regression doesn't**. Gradient descent (or an iterative method like Newton's) is a necessity here.

Model: $p = \sigma(w x + b) = \dfrac{1}{1 + e^{-(wx + b)}}$, the probability that $y = 1$. The loss is **binary cross-entropy** (log loss):

$$L(w, b) = -\frac{1}{n} \sum_{i=1}^{n} \Big[ y_i \log p_i + (1 - y_i) \log (1 - p_i) \Big]$$

- $y_i$: the true class of the $i$-th example (0 or 1); $p_i$: the model's probability that it is 1; $n$: the number of examples.
- Inside the brackets only $\log p_i$ remains when $y_i = 1$, and only $\log(1 - p_i)$ when $y_i = 0$.

With the chain rule the gradient comes out surprisingly simple (terms cancel because $\sigma'(z) = \sigma(z)(1 - \sigma(z))$):

$$\frac{\partial L}{\partial w} = \frac{1}{n} \sum_i (p_i - y_i)\, x_i \qquad \frac{\partial L}{\partial b} = \frac{1}{n} \sum_i (p_i - y_i)$$

**The same shape** as the linear regression formula: "prediction − truth" times the input. The difference is that the prediction is a probability.

**One step by hand.** 4 customers: $x$ = how many times they opened the campaign e-mail, $y$ = did they buy?

| $x$ | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| $y$ | 0 | 0 | 1 | 1 |

Start at $w = b = 0$, $\eta = 0.5$.
- $z = 0$, so $p = \sigma(0) = 0.5$ for everyone. Loss $= -\log 0.5 = \ln 2 =$ **0.693** (a "coin flip" model).
- $p - y = (0.5,\ 0.5,\ -0.5,\ -0.5)$.
- $\partial L / \partial w = \frac14 (0.5 \cdot 1 + 0.5 \cdot 2 - 0.5 \cdot 3 - 0.5 \cdot 4) = -0.5$. $\partial L / \partial b = \frac14 (0.5 + 0.5 - 0.5 - 0.5) = 0$.
- Update: $w = 0 - 0.5 \times (-0.5) = 0.25$, $b = 0$.
- New probabilities: $\sigma(0.25) = 0.56$, $\sigma(0.5) = 0.62$, $\sigma(0.75) = 0.68$, $\sigma(1) = 0.73$. Loss **0.625**.

The model has started giving higher probabilities to people who open the e-mail more. After a few hundred steps $w$ grows, $b$ turns negative and the probabilities separate towards 0 and 1.

## Checking the gradient: the numerical gradient

When you derive a gradient by hand and code it, a sign or factor slip is very easy, and the model may still seem to "learn something". **Gradient checking** catches it: go back to the definition of the derivative and compute the gradient numerically.

$$\frac{\partial L}{\partial w} \approx \frac{L(w + h) - L(w - h)}{2h} \qquad (h \approx 10^{-4} \text{ to } 10^{-6})$$

- $h$: a very small number added to the parameter; $L(w + h)$ and $L(w - h)$: the loss after nudging the parameter up and down.

This is the **central difference**; it's much more accurate than the one-sided $\frac{L(w+h) - L(w)}{h}$ (its error scales with $h^2$ instead of $h$).

**Example:** for the logistic regression at $w = 0.5$, $b = -1$, with $h = 10^{-4}$:
- Numerical: $\dfrac{L(0.5001, -1) - L(0.4999, -1)}{0.0002} = -0.2077118$
- From the formula: $\frac{1}{n}\sum (p_i - y_i) x_i = -0.2077118$
- **Relative error** $= \dfrac{|g_{\text{num}} - g_{\text{formula}}|}{\max(|g_{\text{num}}|, |g_{\text{formula}}|)} \approx 1.5 \times 10^{-8}$

Rule of thumb: a relative error around $10^{-7}$ or below means the gradient is right, around $10^{-4}$ is suspicious, $10^{-2}$ and above means there's definitely a bug. Gradient checking is slow (it evaluates the loss twice per parameter), so it's done only **when testing code**, on a small model, not during training. In PyTorch, `torch.autograd.gradcheck` does it automatically.

## When to stop?

Gradient descent does not stop on its own; you need a rule:

- When the gradient becomes very short ($\lVert \nabla L \rVert < \varepsilon$): we have reached the bottom.
- When the loss barely changes from step to step.
- After a fixed number of steps (epochs).
- When the validation loss starts to rise (**early stopping**). The model has started memorising the training data; we will see this under overfitting.

### Steepest descent and line search

Instead of a fixed η, you can search for the "best" step length along the gradient direction at each step: find the $\eta$ that makes the loss smallest on that line, and go there. This is **steepest descent with line search**. An exact line search means solving a separate little optimization problem at every step, which is expensive; in practice approximate rules that ask "did it drop enough?" are used (Armijo backtracking: start with a big step and halve it while the loss does not drop enough). Many optimizers in scipy work like this inside. A curious side effect: with an exact line search consecutive steps are perpendicular, so on a squashed bowl it still zigzags.

## Python

```python
import numpy as np

# House data: m² and price (millions of TL)
m2 = np.array([60, 75, 90, 110, 130, 150, 85, 120.])
y  = np.array([2.1, 2.6, 3.0, 3.9, 4.3, 5.2, 3.1, 4.0])
x  = (m2 - m2.mean()) / m2.std()          # feature scaling

b0, b1, lr = 0.0, 0.0, 0.1
for epoch in range(200):
    yhat = b0 + b1 * x
    r = yhat - y                          # residual
    g0, g1 = 2 * r.mean(), 2 * (r * x).mean()   # gradient
    b0, b1 = b0 - lr * g0, b1 - lr * g1
    if np.hypot(g0, g1) < 1e-6:           # stopping rule
        break

print(b0, b1, ((b0 + b1 * x - y) ** 2).mean())

# The same answer from the closed form (as a check)
print(np.polyfit(x, y, 1))                # [b1, b0]

# scikit-learn: regression trained by gradient descent
from sklearn.linear_model import SGDRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
model = make_pipeline(StandardScaler(), SGDRegressor(learning_rate='constant', eta0=0.01))
model.fit(m2.reshape(-1, 1), y)

# Logistic regression, gradient descent from scratch
import pandas as pd
X = np.array([1, 2, 3, 4.]); t = np.array([0, 0, 1, 1.])
sig = lambda z: 1 / (1 + np.exp(-z))
def bce(w, b):
    p = sig(w * X + b)
    return -np.mean(t * np.log(p) + (1 - t) * np.log(1 - p))

w, b, lr, log = 0.0, 0.0, 0.5, []
for step in range(500):
    p = sig(w * X + b)
    gw, gb = np.mean((p - t) * X), np.mean(p - t)   # the cross-entropy gradient
    if step < 4 or step % 100 == 0:
        log.append({"step": step, "w": w, "b": b, "dL/dw": gw, "dL/db": gb, "loss": bce(w, b)})
    w, b = w - lr * gw, b - lr * gb
pd.DataFrame(log).round(4)

# Gradient checking: central difference
h = 1e-4
w0, b0 = 0.5, -1.0
num = (bce(w0 + h, b0) - bce(w0 - h, b0)) / (2 * h)
ana = np.mean((sig(w0 * X + b0) - t) * X)
abs(num - ana) / max(abs(num), abs(ana))            # ~1e-8: the gradient is right
```

## Common mistakes

- **Training without scaling the features.** Every gradient-based model (linear/logistic regression, SVMs, neural networks) is sensitive to scale. Tree-based models are not.
- **Trying a single learning rate.** Try a logarithmic range: 0.001, 0.01, 0.1, 1. Plot the loss step by step; a zigzag or an explosion shows up immediately.
- **Not looking at the loss curve.** A flat line (not learning), a wavy line (η too big) and `nan` (diverged) are symptoms of three different illnesses.
- **Fearing local minima more than necessary.** In high-dimensional neural networks the real obstacle is usually not local minima but flat regions and saddle points; momentum and Adam exist for this (next topic).
- **Insisting on gradient descent when there is a closed form.** For a small linear regression, `np.linalg.lstsq` gives the exact answer in one go. Gradient descent shines when the data is big or there is no closed form.

## Test yourself

<details><summary><b>1. For L(w) = (w − 3)², what is the new w after one step from w = 0 with η = 0.1?</b></summary>

$L'(w) = 2(w - 3)$, $L'(0) = -6$. The new $w = 0 - 0.1 \cdot (-6) = 0.6$. It moved the right way, towards 3.
</details>

<details><summary><b>2. For the same loss, above which η does gradient descent diverge?</b></summary>

The update is $w - 3 \leftarrow (1 - 2\eta)(w - 3)$. The error is multiplied by $|1 - 2\eta|$ each step. If that is above 1 the error grows: $\eta > 1$. For $0.5 < \eta < 1$ it shrinks while flipping sign (a zigzag), and at $\eta = 0.5$ it reaches the bottom in a single step.
</details>

<details><summary><b>3. The training loss drops for a few steps, then rises with big swings and becomes `nan`. What do you try first?</b></summary>

Lower the learning rate (by 10×, say). Then check that the features are scaled. For neural networks, gradient clipping is another option.
</details>

<details><summary><b>4. The Hessian of a loss has eigenvalues 50 and 0.5. What is the largest safe fixed learning rate, and why is progress slow in the flat direction with that η?</b></summary>

$L = 50$, so the limit is $\eta < 2/50 = 0.04$. In the flat direction (curvature 0.5) the factor is $1 - 0.04 \times 0.5 = 0.98$: the error falls by only 2% per step, so reaching 1% takes about 230 steps. The condition number is 100; feature scaling, momentum or a second-order method closes that gap.
</details>

<details><summary><b>5. The relative error between your gradient and the numerical gradient is 0.5. What do you conclude?</b></summary>

There is definitely a bug in the gradient code: a sign, a missing factor (say the 2 in MSE, or $1/n$) or a wrong index. The model may still seem to lower the loss for a while, but it converges to the wrong place. Check the parameters one by one to find which component is wrong.
</details>

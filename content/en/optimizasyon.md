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

Work out the gradient with the chain rule:

$$\frac{\partial L}{\partial b_0} = \frac{2}{n} \sum (\hat{y}_i - y_i) \qquad \frac{\partial L}{\partial b_1} = \frac{2}{n} \sum (\hat{y}_i - y_i)\, x_i$$

It reads easily: if the predictions are too high on average ($\hat{y} > y$), lower $b_0$; if you over-predict on big homes, lower the slope ($b_1$).

<!-- fig:fitline -->

> **In real life:** Think of an archer. After each shot they look at how far right or above the target the arrow went, and correct their aim a little, in proportion to that error. Nobody tells them the right angle; every shot is a gradient step. The "learning" of a recommender, a spam filter or a language model is nothing but these small corrections repeated millions of times.

## Feature scaling: making the bowl round

When features are on very different scales (one in hundreds of m², another a handful of rooms), the loss surface becomes a squashed ellipse. A safe learning rate has to be chosen for the steep direction, which means the steps along the flat direction stay tiny.

<!-- sim:gd2 -->

The fix is to bring the features to the same scale before training: **standardization** ($\frac{x - \bar{x}}{s}$) or **min-max scaling**. The bowl becomes round and the gradient points straight at the centre. A simple preprocessing step can speed training up by dozens of times. That is also why we standardised m² in the house price example above.

The technical measure of this squashing is the **condition number**: the ratio of the Hessian's largest eigenvalue to its smallest. The "scale gap" in the simulation is exactly this number. The more the eigenvalues differ, the harder the descent.

> **In real life:** If a product table measures price in TL (thousands) and weight in kg (decimals), the model tries to correct a 1 TL change in price and a 1 kg change in weight with the same stride. It is like holding a pedestrian and a car to the same speed limit. Standardization turns both into "how many of its own typical changes" units.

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

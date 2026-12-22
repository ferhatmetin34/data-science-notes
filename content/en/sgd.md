## Why this topic?

The gradient descent of the previous topic looked at **all** the data at every step. Fine for 8 homes. But with a dataset of 10 million photos, passing over all of them for a single step takes hours. This topic covers the three ideas that train models in real life: **SGD/mini-batches** (taking a step after looking at part of the data), **momentum** (building up speed) and **adaptive optimizers** (giving each parameter its own step size, like Adam).

## Mini-batches: tasting the soup with a spoon

To check the salt in a soup you do not drink the whole pot; you taste a spoonful. The spoon may taste a little different from the pot's average, but it is enough for direction and far quicker.

**Stochastic gradient descent (SGD)** is the same idea: the true gradient is an average over all the data; instead, we use the average over a small randomly chosen group (a mini-batch):

$$w \leftarrow w - \eta \, \frac{1}{B} \sum_{i \in \text{batch}} \nabla L_i(w)$$

- $w$: the model parameters; $\eta$: the learning rate; $B$: the number of examples in the mini-batch.
- $\nabla L_i(w)$: the gradient of the $i$-th example's loss; the sum and $\frac{1}{B}$ take the average of these gradients.

| Type | Data per step | Character |
|---|---|---|
| Batch (full) gradient descent | All of it | Stable, but every step is expensive |
| Stochastic (B = 1) | 1 example | Very cheap, very noisy |
| Mini-batch | Usually 32-512 | The practical standard: uses the GPU well, reasonable noise |

One full pass over the data is called an **epoch**. With 2,000 rows and batch size 32, one epoch is 63 steps.

### By hand: how wrong is a mini-batch gradient?

A 4-point dataset, model $\hat y = w x$ (one parameter), loss MSE, currently $w = 0$.

| $x$ | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| $y$ | 2 | 4 | 5 | 9 |
| The point's gradient $2(wx - y)x$ | −4 | −16 | −30 | −72 |

- **Full-batch gradient:** the average of all four, $(-4 - 16 - 30 - 72)/4 =$ **−30.5**.
- Possible mini-batches with **batch size 2**: {points 1, 2} → −10; {3, 4} → −51; {1, 4} → −38; {2, 3} → −23.

Every mini-batch gradient points the **right way** (all negative: raise $w$), but the sizes swing between −10 and −51. If an epoch splits the data into {1, 2} and {3, 4}, the two steps average $(-10 - 51)/2 = -30.5$: exactly the full gradient. A mini-batch gradient is an **unbiased** (right on average) but **noisy** estimate; the noise's standard deviation shrinks like $\sigma / \sqrt{B}$.

<!-- fig:batch -->

> **In real life:** Election polls are not put to every voter but to a sample of a few thousand. Quadruple the sample and the margin of error only halves; going from 1,000 to 4,000 people quadruples the cost but only doubles the precision. Mini-batches have the same economics: very large batches are expensive per step and the returns diminish.

The noise has a surprising benefit too: noisy steps can shake the model out of shallow pits and saddles. Models trained with small batches are often observed to **generalize** better.

## Momentum: a ball rolling downhill

Plain gradient descent only looks at the current slope at each step; it does not remember the previous step. In a narrow valley this means bouncing from wall to wall and creeping along the floor.

**Momentum** behaves like a rolling ball: it carries a weighted average of past gradients (a velocity).

$$v \leftarrow \beta v + \nabla L(w) \qquad w \leftarrow w - \eta v$$

- $v$: the velocity, the accumulated past gradients; $\nabla L(w)$: this step's gradient; $\eta$: the learning rate.

$\beta$ (usually 0.9) is the length of the memory. Gradients that keep pointing the same way add up and the speed grows; gradients that flip left and right cancel out. The result: acceleration along the valley and less bouncing between the walls.

**With numbers:** $\beta = 0.9$, $v$ starts at zero. Think of two different directions:

| Step | Along the valley (gradient always 1) | $v$ | Between the walls (gradient +1, −1, +1, −1) | $v$ |
|---|---|---|---|---|
| 1 | 1 | 1.0 | +1 | 1.0 |
| 2 | 1 | 1.9 | −1 | −0.1 |
| 3 | 1 | 2.71 | +1 | 0.91 |
| 4 | 1 | 3.44 | −1 | −0.18 |

In the consistent direction speed builds up (eventually up to $1 / (1 - 0.9) = 10$); in the direction that flips sign the gradients cancel and the speed stays near 0. Exactly what we want in a narrow valley: speed up along it, stop bouncing between the walls.

> **In real life:** Think of a full supermarket trolley. Once it is moving, small bumps do not stop it, and changing direction takes time. That is both the strength and the risk of momentum: it rolls over bumps but may overshoot the target and come back.

## RMSProp and Adam: each parameter gets its own step

We saw in the previous topic that when one direction is steep and another flat, a single learning rate cannot suit both. **Adaptive optimizers** track the typical size of the gradient for each parameter and divide the step by it.

- **AdaGrad:** adds up past squared gradients. Parameters that are updated often get smaller steps. The problem: since the sum only grows, the steps shrink to zero over time.
- **RMSProp:** uses a **moving average** instead of a sum, so the steps do not die:

$$s \leftarrow \beta s + (1-\beta)\, g^2 \qquad w \leftarrow w - \eta \, \frac{g}{\sqrt{s} + \epsilon}$$

- $g$: this step's gradient; $s$: the moving average of squared gradients (each parameter's typical gradient size).
- $\beta$: the memory of the average (usually 0.9); $\epsilon$: a tiny number that prevents division by zero (e.g. $10^{-8}$).

- **Adam** = momentum + RMSProp. It tracks both the average of the gradient ($m$, direction) and the average of its square ($s$, scale), and corrects their initial bias towards zero (bias correction):

$$m \leftarrow \beta_1 m + (1-\beta_1) g \quad s \leftarrow \beta_2 s + (1-\beta_2) g^2 \quad w \leftarrow w - \eta \frac{\hat m}{\sqrt{\hat s} + \epsilon}$$

- $m$: the moving average of the gradient (direction); $s$: the moving average of the squared gradient (scale).
- $\beta_1, \beta_2$: the memories of these two averages; $\hat m, \hat s$: their versions corrected for the zero start.

The default settings ($\eta = 0.001$, $\beta_1 = 0.9$, $\beta_2 = 0.999$) work well on most problems; this is deep learning's "try this first" optimizer.

### Adam's first step, with numbers

Take two parameters: one with gradient **100**, the other **0.01** (a factor of 10,000). $\eta = 0.001$, $\beta_1 = 0.9$, $\beta_2 = 0.999$, starting from $m = s = 0$.

**The parameter with gradient 100, step 1:**
- $m = 0.9 \cdot 0 + 0.1 \cdot 100 = 10$
- $s = 0.999 \cdot 0 + 0.001 \cdot 100^2 = 10$
- **Bias correction:** $\hat m = m / (1 - 0.9^1) = 10 / 0.1 = 100$, $\hat s = s / (1 - 0.999^1) = 10 / 0.001 = 10{,}000$
- Step: $\eta \cdot \hat m / \sqrt{\hat s} = 0.001 \cdot 100 / 100 =$ **0.001**

**The parameter with gradient 0.01:** the same computation gives $\hat m = 0.01$, $\hat s = 0.0001$, step $0.001 \cdot 0.01 / 0.01 =$ **0.001**.

Both parameters took **the same-sized** step; with plain gradient descent the steps would differ 10,000-fold. Because Adam divides the gradient by its own typical size, the step comes out around $\eta$: you can think of η as "the step size per parameter".

**Why bias correction?** Without it the first step would be $0.001 \cdot 10 / \sqrt{10} = 0.0032$: since $m$ and $s$ start at zero, both are too small early on, but $\sqrt{s}$ more so. The correction removes that start-up bias, and its effect fades after a few hundred steps ($0.9^{100} \approx 0$).

<!-- sim:optrace -->

> **In real life:** On a hike you take long strides on a flat path and short ones on slippery rocks. Each foot feels its own ground. Adam does this for every parameter: cautious steps where the gradient is always large and jumpy, bold steps where it is small and consistent. In a recommender, the embeddings of rarely seen products get sparse gradients; adaptive optimizers give them bigger steps than popular products.

### Optimizers' exam papers: classic test functions

Researchers who build a new optimizer first try it on a few "malicious" functions whose difficulty is known. Each stands for a different trap. In the simulation above you can pick each of them from the **Terrain** menu and watch how the four optimizers behave:

| Function | Minimum | The trap it tests |
|---|---|---|
| **Rosenbrock** (banana) $(1-x)^2 + 100(y-x^2)^2$ | (1, 1), value 0 | A narrow, curved valley with an almost flat floor. Finding the valley is easy; moving along its floor is hard. |
| **Himmelblau** $(x^2+y-11)^2 + (x+y^2-7)^2$ | 4 equal minima, e.g. (3, 2) | More than one right answer: which one you reach depends on the start. |
| **Beale** | (3, 0.5), value 0 | Extremely steep walls at the corners, a flat plateau in the middle. No single learning rate fits everywhere. |
| **Rastrigin** $20 + \sum (x_i^2 - 10\cos 2\pi x_i)$ | (0, 0), value 0 | An egg carton: hundreds of local minima. Gradient methods get stuck in the nearest pit. |
| **Ackley** | (0, 0), value 0 | A rippled, almost flat plain with a single deep well in the middle. From afar the gradient misleads. |

The lesson: **there is no single optimizer that is best on every terrain** ("no free lunch"). Adaptive methods help in narrow valleys; on many-pitted surfaces only many starting points or metaheuristics (genetic algorithms, simulated annealing; in the Operations Research part) do the job.

> **In real life:** A car maker tests a new tyre not only on dry asphalt but on wet roads, ice, gravel and steep hills, because each surface exposes a different weakness. Test functions are these test tracks for optimizers.

## Saddle points and plateaus

In high dimensions "bad local minima" are less common than people think. The more frequent obstacle is the **saddle point**: a valley in one direction, a ridge in another, with a gradient close to zero. In millions of dimensions it is hard for a point to be a valley in every direction; some direction almost always leads down. But because the gradient is tiny there, plain SGD moves slowly. Noise, momentum and Adam's scaling help escape these plateaus. Try the "Saddle + two valleys" terrain in the simulation with the noise set to 0.

## Learning rate schedules: slow down when parking

Big steps at the start of training make fast progress; small steps at the end let you settle precisely at the bottom. That is why the learning rate is usually changed over time:

- **Step decay:** divide η by 10 at certain epochs.
- **Cosine decay:** η falls to zero along a smooth curve.
- **Warmup:** raise η slowly from zero over the first few hundred steps. Standard for Transformers; big steps with the random initial weights can wreck training.

**Cosine decay, with numbers:** $\eta_t = \frac12 \eta_{\max} \left(1 + \cos \frac{\pi t}{T}\right)$, with $\eta_{\max} = 0.1$ and $T = 100$ steps:

| Step $t$ | 0 | 25 | 50 | 75 | 100 |
|---|---|---|---|---|---|
| $\eta_t$ | 0.100 | 0.085 | 0.050 | 0.015 | 0 |

It falls slowly at first, fast in the middle and slowly again at the end. With warmup, η first rises linearly, say 0.01, 0.02, ..., 0.1 over the first 10 steps, and then the cosine starts.

> **In real life:** You do not floor it when entering a car park: fast on the road, slower once inside, inch by inch into the space. A learning rate schedule does the same.

## Python

```python
import torch
from torch import nn

model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Linear(64, 1))
loss_fn = nn.MSELoss()

# Choosing an optimizer
opt = torch.optim.SGD(model.parameters(), lr=0.01, momentum=0.9)
opt = torch.optim.Adam(model.parameters(), lr=1e-3)      # the deep learning default
opt = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)

# Learning rate schedule
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=50)

loader = torch.utils.data.DataLoader(dataset, batch_size=64, shuffle=True)  # mini-batches
for epoch in range(50):
    for xb, yb in loader:
        opt.zero_grad()                 # clear the previous gradient
        loss = loss_fn(model(xb), yb)
        loss.backward()                 # backpropagation
        opt.step()                      # one optimizer step
    sched.step()
```

In scikit-learn, `SGDClassifier` and `SGDRegressor` apply the same idea to linear models; with `partial_fit` you can teach data that does not fit in memory piece by piece.

## Common mistakes

- **Not shuffling the data (`shuffle=False`).** If the data is sorted by date or class, every mini-batch is a biased sample and the model zigzags.
- **Forgetting `zero_grad()`.** PyTorch accumulates gradients; if they are not reset each step, earlier steps' gradients get added in.
- **Changing the batch size but keeping the learning rate.** A bigger batch means less noise and usually tolerates a bigger learning rate. Tune the two together.
- **Assuming Adam is always best.** Adam starts fast, but on some vision problems well-tuned SGD + momentum generalizes better. For weight decay, use AdamW rather than Adam.
- **Adding epochs without looking at the validation loss.** The training loss can keep falling while the validation loss rises: overfitting. Use early stopping.

## Test yourself

<details><summary><b>1. How many optimizer steps is 10 epochs on a 50,000-row dataset with batch size 100?</b></summary>

One epoch is 50,000 / 100 = 500 steps; 10 epochs are 5,000 steps.
</details>

<details><summary><b>2. If you raise the batch size from 16 to 256, roughly what happens to the noise (standard deviation) in the gradient estimate?</b></summary>

The batch grew 16 times, so the noise shrinks by √16 = 4 times.
</details>

<details><summary><b>3. In an optimizer with momentum, β = 0.9 and the gradient is always the same (g). What is the velocity v in the long run?</b></summary>

At the balance $v = 0.9v + g$ we get $v = g / (1 - 0.9) = 10g$. Momentum multiplies the effective step about 10 times in a consistent direction.
</details>

<details><summary><b>4. In Adam, η = 0.001. If a parameter's gradient is consistently 5 at every step, roughly how big is that parameter's step after a few hundred steps?</b></summary>

$\hat m \approx 5$, $\hat s \approx 25$, so the step is $\approx 0.001 \cdot 5 / 5 = 0.001$. With a consistent gradient the step is about η, whatever the gradient's size. If the gradient is noisy (its sign flips), $\hat m$ shrinks while $\hat s$ doesn't, and the step drops below η.
</details>

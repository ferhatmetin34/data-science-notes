## Why this topic exists

Logistic regression draws a **straight line** (a plane, in higher dimensions): class 1 on one side, class 0 on the other. In most real problems the boundary is not straight: rings, curves, "either this or that but not both" rules. **Neural networks** learn these curved boundaries by combining many simple linear units, layer upon layer. This page builds the simplest neural network, the **perceptron**, and its layered form, the **multilayer perceptron** (MLP), step by step; the following pages (backpropagation, activations, CNNs, Transformers) all build on it.

> **In real life:** When Frank Rosenblatt introduced the perceptron in 1958, the New York Times announced it as the embryo of a computer expected to "walk, talk, see, write, reproduce itself and be conscious of its existence". In 1969 Minsky and Papert showed that a single-layer perceptron cannot learn even a simple function like XOR; interest and funding in neural networks dried up for years. The fix (hidden layers, and backpropagation to train them) became widespread in 1986.

## The perceptron: a single neuron

A neuron takes the weighted sum of its inputs, adds a bias, and passes the result through an **activation function**:

$$z = w_1 x_1 + w_2 x_2 + \dots + w_n x_n + b = w^\top x + b, \qquad \hat y = \text{step}(z) = \begin{cases} 1 & z > 0 \\ 0 & z \le 0 \end{cases}$$

- $x_1, \dots, x_n$: the inputs (e.g. a customer's features); $w_1, \dots, w_n$: the weight of each input, i.e. how much it matters.
- $b$: the bias, a constant that shifts the threshold; $z$: the weighted sum; $\hat y$: the neuron's output (1 or 0).

Geometrically: $w^\top x + b = 0$ is a line, and the perceptron says 1 on one side and 0 on the other. Replace the step with a sigmoid and this is exactly **logistic regression**.

### The perceptron learning rule

Predict for each example; if wrong, nudge the weights in the direction of the error:

$$w \leftarrow w + \eta\,(y - \hat y)\,x, \qquad b \leftarrow b + \eta\,(y - \hat y)$$

- $y$: the true label; $\hat y$: the prediction; $y - \hat y$: the error (0, +1 or −1).
- $\eta$: the learning rate, the size of each correction (e.g. 0.1); $x$: the inputs of that example.

When the prediction is right, $y - \hat y = 0$ and nothing changes. If the truth was 1 and it said 0, the weights grow in the direction of $x$ (so that next time $z$ is larger); the other way round, they shrink.

**Worked example: the AND gate.** Target: 1 only for $(1, 1)$. Start $w = (0.5,\ 0.5)$, $b = 0$, $\eta = 0.2$.

| Epoch | $x$ | $y$ | $z$ | $\hat y$ | Error | $w$, $b$ after the update |
|---|---|---|---|---|---|---|
| 1 | (0, 0) | 0 | 0 | 0 | 0 | (0.5, 0.5), 0 |
| 1 | (0, 1) | 0 | 0.5 | 1 | **−1** | (0.5, 0.3), −0.2 |
| 1 | (1, 0) | 0 | $0.5 - 0.2 = 0.3$ | 1 | **−1** | (0.3, 0.3), −0.4 |
| 1 | (1, 1) | 1 | $0.6 - 0.4 = 0.2$ | 1 | 0 | (0.3, 0.3), −0.4 |
| 2 | all four | | −0.4, −0.1, −0.1, 0.2 | 0, 0, 0, 1 | all 0 | stop |

The result: $0.3 x_1 + 0.3 x_2 - 0.4 > 0$, i.e. "both are 1". **The perceptron convergence theorem:** if the data is linearly separable, this rule finds a separating line in a finite number of steps.

### XOR: what one neuron cannot do

XOR: 1 if the inputs differ, 0 if they are the same.

| $x_1$ | $x_2$ | XOR |
|---|---|---|
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

Can a single perceptron learn it? The four rows give four conditions:

1. $(0,0) \to 0$: $b \le 0$
2. $(0,1) \to 1$: $w_2 + b > 0$
3. $(1,0) \to 1$: $w_1 + b > 0$
4. $(1,1) \to 0$: $w_1 + w_2 + b \le 0$

Add 2 and 3: $w_1 + w_2 + 2b > 0$, i.e. $w_1 + w_2 + b > -b$. From 1, $-b \ge 0$, so $w_1 + w_2 + b > 0$. This **contradicts** 4. No $w$, $b$ can solve XOR. Geometrically: (0,1) and (1,0) lie on one diagonal, (0,0) and (1,1) on the other; no single line separates them.

## The MLP: adding a hidden layer

The fix: draw two lines and combine their results. XOR = "at least one is 1" AND NOT "both are 1".

- Hidden neuron 1 (OR): $h_1 = \text{step}(x_1 + x_2 - 0.5)$
- Hidden neuron 2 (AND): $h_2 = \text{step}(x_1 + x_2 - 1.5)$
- Output: $\hat y = \text{step}(h_1 - h_2 - 0.5)$

| $x_1$ | $x_2$ | $x_1 + x_2$ | $h_1$ (OR) | $h_2$ (AND) | $h_1 - h_2 - 0.5$ | $\hat y$ |
|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | −0.5 | **0** |
| 0 | 1 | 1 | 1 | 0 | 0.5 | **1** |
| 1 | 0 | 1 | 1 | 0 | 0.5 | **1** |
| 1 | 1 | 2 | 1 | 1 | −0.5 | **0** |

The hidden layer turned the input into **a new representation**: in $(h_1, h_2)$ space the four points became (0,0), (1,0), (1,0), (1,1), which a single line can now separate. This is the essence of deep learning: each layer learns a representation that makes the next layer's job easier.

## The forward pass with numbers

Real networks use differentiable activations instead of the step (for gradient descent; see [Backpropagation](#backprop)). 2 inputs → 2 hidden neurons (ReLU) → 1 output (sigmoid):

$$W^{(1)} = \begin{bmatrix} 0.5 & -1 \\ 1 & 0.5 \end{bmatrix}, \quad b^{(1)} = \begin{bmatrix} 0 \\ -1 \end{bmatrix}, \quad w^{(2)} = \begin{bmatrix} 1 \\ -2 \end{bmatrix}, \quad b^{(2)} = 0.5$$

Input $x = (1, 2)$:

1. Hidden pre-activations: $z_1 = 0.5 \cdot 1 + (-1) \cdot 2 + 0 = -1.5$; $z_2 = 1 \cdot 1 + 0.5 \cdot 2 - 1 = 1$
2. ReLU: $h_1 = \max(0, -1.5) = 0$; $h_2 = \max(0, 1) = 1$
3. Output: $z = 1 \cdot 0 + (-2) \cdot 1 + 0.5 = -1.5$
4. Sigmoid: $\hat y = 1/(1 + e^{1.5}) = $ **0.182**

In matrix form a whole layer is one line: $h = \text{ReLU}(W^{(1)} x + b^{(1)})$, $\hat y = \sigma(w^{(2)\top} h + b^{(2)})$. For all the examples in a batch the same computation is one matrix multiplication; that is why GPUs are so useful here.

### Why an activation function is essential

Without activations: $W^{(2)}(W^{(1)}x + b^{(1)}) + b^{(2)} = (W^{(2)}W^{(1)})x + (W^{(2)}b^{(1)} + b^{(2)})$. That is still **a single linear layer**. However many layers you stack, a composition of linear functions stays linear and cannot solve XOR. The non-linear activation (ReLU, tanh, sigmoid) is what gives the layers meaning (see [Activation and loss](#aktivasyon-loss)).

### Parameter count

A dense layer has inputs × outputs weights plus one bias per output. For a 28×28-pixel digit image, 784 → 128 → 64 → 10:

- $784 \times 128 + 128 = 100{,}480$
- $128 \times 64 + 64 = 8{,}256$
- $64 \times 10 + 10 = 650$
- Total: **109,386** parameters

The first layer holds 92% of the parameters. For images, CNNs cut this waste (see [CNN](#cnn)).

## Universal approximation: why so powerful?

**The universal approximation theorem:** an MLP with a **single** hidden layer and enough neurons can approximate any continuous function on a closed interval as closely as you like.

The intuition is easy to see with ReLU. Build a "bump" from three ReLU neurons:

$$f(x) = \text{ReLU}(x - 1) - 2\,\text{ReLU}(x - 2) + \text{ReLU}(x - 3)$$

- $\text{ReLU}(u) = \max(0, u)$: turns negative values into 0 and keeps positive ones. $\text{ReLU}(x - 1)$ is a ramp that starts rising once $x$ passes 1.

| $x$ | 0 | 1 | 1.5 | 2 | 2.5 | 3 | 4 |
|---|---|---|---|---|---|---|---|
| $f(x)$ | 0 | 0 | 0.5 | **1** | 0.5 | 0 | 0 |

A triangle between 1 and 3, peaking at $x = 2$. Add enough of these bumps at different places and heights and you can imitate any curve with broken lines as closely as you like. The theorem says it "can be done"; it doesn't say how many neurons it takes, whether training will find those weights, or whether the model will generalize. In practice **deep** (many-layer) networks can represent the same function with far fewer parameters than a shallow, very wide one: each layer reuses the pieces built by the one before.

## Simulation

On XOR, raise the number of hidden neurons from 0 to 2, then to 8. The dashed lines are each hidden neuron's line; watch how the output combines them. The spiral needs more neurons and longer training.

<!-- sim -->

## When to use an MLP

- **Tabular data:** gradient boosting is usually better and easier. MLPs are used on very large data, with embedded categorical variables, or as part of another network (e.g. the final layers of a recommender system).
- **As part of other networks:** the classifier at the end of a CNN and the feed-forward layer in a Transformer block are both MLPs.
- **A classifier on embeddings:** a small MLP on text embeddings taken from a language model.

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| No hidden layer / too few neurons | The training score is low too (underfitting) | Add neurons and layers |
| Too many neurons, little data | Perfect on train, poor on validation | Regularization, dropout, early stopping (see [Regularization in DL](#egitim)) |
| Unscaled inputs | Slow or unstable training | Standardize (see [Scaling](#olcekleme)) |
| No activation | The model behaves like logistic regression | Add ReLU / tanh |
| All weights initialized the same | Every neuron learns the same thing | Random initialization (Xavier / He, see [Initialization](#normalizasyon)) |
| Local minimum / bad start | Different results with the same settings | Several seeds, a better optimizer, a wider network |

## Python

```python
import numpy as np
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

# XOR: an MLP with a hidden layer solves it
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]]); y = np.array([0, 1, 1, 0])
mlp = MLPClassifier(hidden_layer_sizes=(4,), activation="tanh", solver="lbfgs", random_state=0).fit(X, y)
mlp.predict(X)                                  # [0 1 1 0]

# Real data: scaling + MLP
clf = make_pipeline(StandardScaler(), MLPClassifier(hidden_layer_sizes=(64, 32), alpha=1e-3,
                                                    early_stopping=True, max_iter=500, random_state=0))

# The perceptron learning rule, by hand
w, b, eta = np.array([0.5, 0.5]), 0.0, 0.2
for epoch in range(10):
    errors = 0
    for xi, yi in zip(X, np.array([0, 0, 0, 1])):           # AND
        yhat = int(w @ xi + b > 0)
        w += eta * (yi - yhat) * xi; b += eta * (yi - yhat); errors += yi != yhat
    if errors == 0: break
w, b                                            # (0.3, 0.3), -0.4

# The same MLP in PyTorch
import torch, torch.nn as nn
model = nn.Sequential(nn.Linear(2, 4), nn.Tanh(), nn.Linear(4, 1))
opt = torch.optim.Adam(model.parameters(), lr=0.05)
Xt, yt = torch.tensor(X, dtype=torch.float32), torch.tensor(y, dtype=torch.float32).unsqueeze(1)
for step in range(500):
    opt.zero_grad(); loss = nn.BCEWithLogitsLoss()(model(Xt), yt); loss.backward(); opt.step()
torch.sigmoid(model(Xt)).round().squeeze()      # tensor([0., 1., 1., 0.])
sum(p.numel() for p in model.parameters())      # 17 = (2*4+4) + (4*1+1)
```

## Common mistakes

- **Stacking layers without activations:** the result is still linear.
- **Not scaling the inputs:** training slows down or never converges.
- **Reaching for an MLP by default on tabular data:** gradient boosting is usually a better starting point.
- **Stopping at training accuracy:** a big enough MLP memorizes any training set.
- **Drawing conclusions from a single random initialization:** small networks are sensitive to the seed.

## Test yourself

<details><summary><b>1. Find weights for the OR gate: a single perceptron with a step activation.</b></summary>

For example $w = (1, 1)$, $b = -0.5$: $(0,0) \to -0.5 \to 0$; $(0,1)$ and $(1,0) \to 0.5 \to 1$; $(1,1) \to 1.5 \to 1$. OR is linearly separable; one neuron is enough.
</details>

<details><summary><b>2. A network: input 3 → hidden 5 → hidden 4 → output 2. How many parameters?</b></summary>

$(3 \times 5 + 5) + (5 \times 4 + 4) + (4 \times 2 + 2) = 20 + 24 + 10 = $ **54**.
</details>

<details><summary><b>3. In the forward-pass example above, let the input be $x = (2, 0)$. What is the output?</b></summary>

$z_1 = 0.5 \cdot 2 + (-1) \cdot 0 + 0 = 1 \to h_1 = 1$; $z_2 = 1 \cdot 2 + 0.5 \cdot 0 - 1 = 1 \to h_2 = 1$. Output $z = 1 \cdot 1 + (-2) \cdot 1 + 0.5 = -0.5$, $\hat y = \sigma(-0.5) = 1/(1 + e^{0.5}) = $ **0.378**.
</details>

<details><summary><b>4. A friend built a 10-layer network but with no activation function in any layer. How powerful is it?</b></summary>

As powerful as a single linear layer. A composition of linear functions is linear: $W_{10} \cdots W_2 W_1 x + \text{constant}$ reduces to a single matrix multiplication. This network can't even solve XOR; all the 10 layers add is more parameters and a harder optimization.
</details>

<details><summary><b>5. Sketch $f(x) = \text{ReLU}(x) - \text{ReLU}(x - 1)$. What is it good for?</b></summary>

$x \le 0$: 0. $0 < x < 1$: $x$. $x \ge 1$: $x - (x - 1) = 1$. A **ramp** that rises from 0 to 1 and stays there: a smoothed step function. Two ReLUs make a "threshold"; summing pieces like this lets you build any curve approximately (universal approximation).
</details>

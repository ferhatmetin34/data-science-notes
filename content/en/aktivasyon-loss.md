## Why this topic exists

Two choices decide almost everything in a neural network:

- **Activation function:** how each neuron turns its weighted sum into an output. In hidden layers it provides the nonlinearity (we saw on the [MLP](#mlp) page that 10 layers without activations equal one linear layer). It also decides how much the gradient fades on the way back.
- **Loss function:** the number that measures "how wrong" the model is and that gradient descent tries to shrink. It decides **what** the model learns: a model trained with MSE predicts the mean, one trained with MAE predicts the median.

The output-layer activation and the loss are chosen together: the task (regression, binary classification, multiclass classification, multi-label) almost fully decides both.

> **In real life:** AlexNet, which won the 2012 ImageNet competition by a wide margin, used ReLU instead of sigmoid and tanh in its hidden layers. The paper showed that a ReLU network reached the same training error about 6 times faster than a tanh network. Since then ReLU and its variants (GELU, SiLU) have been the default for hidden layers.

## Activation functions

Values at three points:

| Function | Formula | $z = -2$ | $z = 0$ | $z = 2$ | Largest derivative |
|---|---|---|---|---|---|
| **Sigmoid** | $\sigma(z) = \dfrac{1}{1+e^{-z}}$ | 0.119 | 0.5 | 0.881 | 0.25 |
| **tanh** | $\dfrac{e^z - e^{-z}}{e^z + e^{-z}}$ | −0.964 | 0 | 0.964 | 1 |
| **ReLU** | $\max(0, z)$ | 0 | 0 | 2 | 1 |
| **Leaky ReLU** | $\max(0.01 z, z)$ | −0.02 | 0 | 2 | 1 |
| **ELU** | $z$ ($z>0$), $e^z - 1$ | −0.865 | 0 | 2 | 1 |
| **GELU** | $z \cdot \Phi(z)$ | −0.046 | 0 | 1.954 | ~1.13 |
| **SiLU / Swish** | $z \cdot \sigma(z)$ | −0.238 | 0 | 1.762 | ~1.10 |

### Sigmoid

Output between 0 and 1: it can be read as a **probability**. That is why it is used in the **output layer** for binary classification. In hidden layers it has three problems:

1. **Saturation:** for large $|z|$ the curve flattens and the derivative goes to zero: $\sigma'(5) = 0.0066$. A saturated neuron does not learn.
2. **Derivative at most 0.25:** each sigmoid layer divides the gradient by at least 4. Over 10 layers, $0.25^{10} \approx 10^{-6}$ (see [Backpropagation](#backprop), vanishing gradient).
3. **Not zero-centered:** outputs are always positive, so the gradients of the next layer's weights all share a sign and learning zigzags.

### tanh

$\tanh(z) = 2\sigma(2z) - 1$: a scaled and shifted sigmoid. Output between −1 and 1, **zero-centered**, derivative 1 at 0. Better than sigmoid but still saturates. Still common in RNNs and LSTMs.

### ReLU and its variants

$\text{ReLU}(z) = \max(0, z)$, derivative 1 for positive inputs and 0 for negative.

- **Advantages:** no saturation on the positive side, so the gradient passes through unshrunk; very cheap to compute; some outputs are exactly zero, giving **sparse** representations.
- **Problem: dead ReLU.** If a neuron's pre-activation is negative for every example, its derivative is always 0, its weights never update, and it never comes back. A large learning rate or a bad initialization can kill many neurons.
- **Leaky ReLU:** a small slope (0.01) on the negative side, so the gradient is never exactly zero.
- **ELU:** a smooth curve on the negative side; the output mean moves toward zero.
- **GELU** ($z \cdot \Phi(z)$, $\Phi$ the standard normal CDF): weights the input by "the probability that it is positive". Smooth and differentiable everywhere. The default in BERT, GPT and most Transformers.
- **SiLU / Swish** ($z \cdot \sigma(z)$): very close to GELU; common in modern CNNs and in LLMs (inside SwiGLU).

**Rule of thumb:** start with ReLU in hidden layers; GELU in Transformers; if you see dead ReLUs, try Leaky ReLU or GELU.

### Softmax: multiclass output

For $K$ classes, $K$ logits ($z_k$) are turned into a probability distribution:

$$\text{softmax}(z)_k = \frac{e^{z_k}}{\sum_{j=1}^K e^{z_j}}$$

- $z_k$: the logit of class $k$ (the network's raw score); $K$: the number of classes; $e^{z_k}$: turns the score into a positive number.
- The denominator is the sum over all classes, so the outputs lie between 0 and 1 and add up to 1.

**Worked example:** logits $z = (2,\ 1,\ 0.1)$ (cat, dog, bird).

- Exponentials: $e^2 = 7.389$, $e^1 = 2.718$, $e^{0.1} = 1.105$. Sum $11.212$.
- Probabilities: $7.389 / 11.212 = $ **0.659**, $2.718 / 11.212 = $ **0.242**, $1.105 / 11.212 = $ **0.099**. They sum to 1.

Softmax "softly picks the largest": as the logit gaps grow, the probability of the largest class approaches 1.

**Temperature:** dividing the logits by $T$ softens or sharpens the distribution. With $T = 2$, $z/T = (1,\ 0.5,\ 0.05)$ → probabilities **(0.502, 0.304, 0.194)**: flatter. As $T \to 0$ the largest class gets probability 1. The "temperature" parameter in LLMs is exactly this (see [Prompt engineering](#prompt)).

**Numerical stability:** $e^{1000}$ overflows. Subtract the largest logit from every logit before computing: $\text{softmax}(z) = \text{softmax}(z - \max z)$, same result, safe numbers.

### Simulation: activations and the fading gradient

<!-- sim -->

## Loss functions

### Regression: MSE, MAE, Huber

$$\text{MSE} = \frac1n \sum (y_i - \hat y_i)^2, \qquad \text{MAE} = \frac1n \sum |y_i - \hat y_i|, \qquad \text{Huber}_\delta(r) = \begin{cases} \tfrac12 r^2 & |r| \le \delta \\ \delta\left(|r| - \tfrac12\delta\right) & |r| > \delta \end{cases}$$

- $y_i$: the true value; $\hat y_i$: the prediction; $n$: the number of examples; $r = y - \hat y$: the error.
- $\delta$: Huber's threshold. Below $\delta$ the error is squared as in MSE; above it the loss grows linearly as in MAE.

**Which loss predicts what?** Data: 10, 11, 12, 13, 14 and one outlier: **60**. Predict with a single constant $c$:

- The $c$ that minimizes **MSE**: the **mean** = $120 / 6 = $ **20**. None of the five points is near 20; one outlier dragged the prediction.
- The $c$ that minimizes **MAE**: the **median** = **12.5**. How far the outlier is does not matter.
- **Huber** ($\delta = 5$): **13.0**. Like MSE for small errors (smooth, good gradient), like MAE for large ones (robust to outliers).

General rule: MSE predicts the **conditional mean**, MAE the **conditional median**. If you need a specific percentile, use the **quantile (pinball) loss** (see [Quantile regression](#quantile-conformal)).

On gradients: the MSE gradient is proportional to the error (big error, big correction, but outliers dominate); the MAE gradient is always ±1 (unstable near zero, oscillates around the optimum); Huber combines the good sides of both.

### Binary classification: binary cross-entropy

$$\text{BCE} = -\big[y \log \hat p + (1 - y)\log(1 - \hat p)\big]$$

- $y$: the true label (1 or 0); $\hat p$: the probability the model gives to class 1.
- When $y = 1$ only $\log \hat p$ remains; when $y = 0$ only $\log(1 - \hat p)$ remains.

Loss when $y = 1$, depending on the probability the model gives:

| $\hat p$ | 0.9 | 0.5 | 0.1 | 0.01 |
|---|---|---|---|---|
| $-\log \hat p$ | 0.105 | 0.693 | 2.303 | **4.605** |

When the model is confident and **wrong** (0.01), the penalty is huge and unbounded. The squared error $(1 - \hat p)^2$ is at most 1, and paired with a sigmoid its gradient fades exactly when the model is very wrong. Cross-entropy with sigmoid simplifies the gradient: $\partial L / \partial z = \hat p - y$ (see [Backpropagation](#backprop)). That is why classification uses cross-entropy, not squared error.

Another view: BCE is the **negative log-likelihood** of a Bernoulli distribution. Minimizing cross-entropy is maximizing the likelihood of the data (see [MLE](#tahmin)).

### Multiclass: categorical cross-entropy

$$\text{CE} = -\sum_{k=1}^K y_k \log \hat p_k = -\log \hat p_{\text{true class}}$$

- $K$: the number of classes; $y_k$: 1 for the correct class, 0 for the others; $\hat p_k$: the probability the model gives to class $k$.

In the softmax example above, if the true class is cat: $-\log 0.659 = $ **0.417**. If it is bird: $-\log 0.099 = $ **2.31**.

With softmax the gradient is again simple: $\partial L / \partial z = \hat p - y$ (a vector). If cat is the true class, $\hat p - y = (0.659 - 1,\ 0.242,\ 0.099) = (-0.341,\ 0.242,\ 0.099)$: the cat logit goes up, the others go down.

**Label smoothing:** use a target like (0.9, 0.05, 0.05) instead of (1, 0, 0). It stops the model from becoming 100% sure; it improves calibration and generalization in large classifiers and Transformers.

### Focal loss

In imbalanced data (see [Imbalanced data](#dengesiz-veri)) easy examples (the model is already right and sure) dominate the total loss. Focal loss suppresses them:

$$\text{FL} = -(1 - \hat p)^\gamma \log \hat p$$

- $\hat p$: the probability the model gives to the correct class; $\gamma$: how strongly easy examples are suppressed ($\gamma = 0$ gives plain cross-entropy).

With $\gamma = 2$:
- Easy example, $\hat p = 0.9$: factor $0.1^2 = 0.01$, loss $0.105 \to $ **0.00105** (100 times smaller).
- Hard example, $\hat p = 0.1$: factor $0.9^2 = 0.81$, loss $2.303 \to $ **1.865** (almost the same).

The model focuses on the hard examples. It was proposed for object detection (RetinaNet), where millions of easy background regions swamp the rest.

### Others

- **Hinge loss** $\max(0, 1 - y \cdot z)$, $y \in \{-1, +1\}$: the SVM loss; zero when on the right side and more than 1 margin away.
- **Poisson loss:** count data (daily transactions); output layer $\exp$ or softplus.
- **KL divergence:** compares two distributions; used in distillation and VAEs (see [Information theory](#bilgi-teorisi)).
- **Contrastive / triplet loss:** pulls similar examples together in embedding space (see [Autoencoders and embeddings](#autoencoder)).

### Simulation: how losses react

<!-- sim:losslab -->

## Which task, which output layer, which loss?

| Task | Output layer | Loss | PyTorch |
|---|---|---|---|
| Regression | Linear (no activation) | MSE / MAE / Huber | `MSELoss`, `L1Loss`, `HuberLoss` |
| Positive regression (price, duration) | softplus or $\exp$; or a log target | MSE (log scale) / Gamma | |
| Counts | $\exp$ | Poisson | `PoissonNLLLoss` |
| Binary classification | 1 neuron, sigmoid | Binary cross-entropy | `BCEWithLogitsLoss` (takes logits) |
| Multiclass (single label) | $K$ neurons, softmax | Categorical cross-entropy | `CrossEntropyLoss` (takes logits) |
| Multi-label (several labels per example) | $K$ neurons, sigmoid each | BCE per label | `BCEWithLogitsLoss` |
| Percentile prediction | Linear | Pinball (quantile) | by hand |
| Very imbalanced classification | sigmoid / softmax | Focal or weighted CE | `weight=`, `pos_weight=` |

**Important PyTorch detail:** `CrossEntropyLoss` and `BCEWithLogitsLoss` expect **raw logits**; they apply softmax / sigmoid internally in a numerically stable way. If you also put a softmax at the end of the model, softmax is applied twice and training breaks.

## Python

```python
import numpy as np
import torch, torch.nn as nn, torch.nn.functional as F

# Softmax and temperature
z = np.array([2.0, 1.0, 0.1])
softmax = lambda z, T=1: np.exp((z - z.max()) / T) / np.exp((z - z.max()) / T).sum()
softmax(z), softmax(z, T=2)                     # [.659 .242 .099], [.502 .304 .194]

# The constant that minimizes each loss
x = np.array([10, 11, 12, 13, 14, 60.])
x.mean(), np.median(x)                          # 20 (MSE), 12.5 (MAE)

# PyTorch: losses that take logits
logits = torch.tensor([[2.0, 1.0, 0.1]]); target = torch.tensor([0])
nn.CrossEntropyLoss()(logits, target)           # 0.417 = -log(0.659)
nn.CrossEntropyLoss(label_smoothing=0.1)(logits, target)
nn.BCEWithLogitsLoss(pos_weight=torch.tensor([10.0]))(torch.tensor([0.3]), torch.tensor([1.0]))
nn.HuberLoss(delta=5.0)(torch.tensor([20.0]), torch.tensor([12.0]))

# Focal loss (binary)
def focal_loss(logits, y, gamma=2.0):
    p = torch.sigmoid(logits)
    pt = torch.where(y == 1, p, 1 - p)
    return (-(1 - pt) ** gamma * torch.log(pt.clamp_min(1e-8))).mean()

# Activations
z = torch.linspace(-3, 3, 7)
torch.sigmoid(z), torch.tanh(z), F.relu(z), F.leaky_relu(z, 0.01), F.elu(z), F.gelu(z), F.silu(z)

# ReLU in hidden layers, no activation at the output (the loss takes logits)
model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Linear(64, 64), nn.GELU(), nn.Linear(64, 3))
```

## Common mistakes

- **Sigmoid in hidden layers:** vanishing gradients in deep networks.
- **MSE for classification:** the gradient fades on confident wrong predictions and probabilities are badly calibrated.
- **Softmax before `CrossEntropyLoss`:** softmax applied twice.
- **Softmax for a multi-label problem:** softmax forces probabilities to sum to 1; if an image can contain both a cat and a dog, each class needs its own sigmoid.
- **Not questioning MSE on regression data with outliers:** the model bends toward a few points; consider Huber or MAE.
- **Linear output for a quantity that must be positive:** negative price predictions.

## Test yourself

<details><summary><b>1. Logits are (1, 1, 1). What does softmax give? And for (3, 1, 1)?</b></summary>

(1, 1, 1): all exponentials are equal, **(1/3, 1/3, 1/3)**. (3, 1, 1): $e^3 = 20.09$, $e^1 = 2.718$ twice; sum $25.52$. Probabilities **(0.787, 0.107, 0.107)**. Softmax only cares about **differences**: (3, 1, 1) and (102, 100, 100) give the same result.
</details>

<details><summary><b>2. Data: 2, 4, 6, 8, 100. What is the best constant prediction for MSE and for MAE?</b></summary>

MSE: mean $= 120 / 5 = $ **24**. MAE: median = **6**. One outlier made the MSE prediction 4 times larger.
</details>

<details><summary><b>3. $y = 1$ and the model says $\hat p = 0.2$. What are BCE and focal loss ($\gamma = 2$)? And for $\hat p = 0.95$?</b></summary>

$\hat p = 0.2$: BCE $= -\ln 0.2 = $ **1.609**; focal $= 0.8^2 \times 1.609 = $ **1.030**. $\hat p = 0.95$: BCE $= -\ln 0.95 = $ **0.051**; focal $= 0.05^2 \times 0.051 = $ **0.00013**. Focal suppressed the easy example about 400 times and the hard one only 1.6 times.
</details>

<details><summary><b>4. In an image tagging model, a photo can have several of the tags "sea", "sun", "person" at once. Which output layer and loss?</b></summary>

**Multi-label:** one neuron per tag, each with a **sigmoid**, each with **binary cross-entropy** (in PyTorch, `BCEWithLogitsLoss` with $K$ outputs). Softmax would be wrong: it forces probabilities to sum to 1 and cannot express "both sea and sun".
</details>

<details><summary><b>5. The sigmoid derivative at $z = 0$ is 0.25. What is it at $z = 4$, and why does it matter?</b></summary>

$\sigma(4) = 0.982$, $\sigma'(4) = 0.982 \times 0.018 = $ **0.018**: one fourteenth of its value at 0. A sigmoid neuron with a large pre-activation is **saturated**: its output barely changes when its input changes, and on the backward pass it multiplies the gradient by 0.018, nearly erasing it. That is why deep networks use ReLU / GELU instead of sigmoid in hidden layers.
</details>

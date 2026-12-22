## Why this topic exists

A deep network is a long **chain of multiplications**. In the forward pass the signal is multiplied by weights at every layer; in the backward pass the gradient is multiplied by derivatives at every layer ([Backpropagation](#backprop)). If each layer grows or shrinks the signal a little, after 20 layers the difference is enormous:

- 1.5 times per layer: $1.5^{20} \approx$ **3,325** → **exploding**: numbers overflow, the loss becomes NaN.
- 0.5 times per layer: $0.5^{20} \approx$ **0.00000095** → **vanishing**: almost no gradient reaches the early layers, so they don't learn.

This page covers four tools that keep the signal and the gradient **at the same scale** across layers: proper **initialization**, **gradient clipping**, **normalization** (BatchNorm, LayerNorm) and **residual connections**. Around 2015, these four together made networks with 100+ layers trainable.

> **In real life:** ResNet (2015) trained a 152-layer network with residual connections and BatchNorm and won ImageNet; without residuals, a 56-layer network had **worse** training error than a 20-layer one. In every Transformer and LLM today, each sublayer is wrapped in "LayerNorm + residual": GPT could not be trained without these two pieces.

## Simulation

<!-- sim -->

Things to try: with the default setting (tanh, small weights) the blue and red lines crash to zero within a few layers. Switch the initialization to **Xavier**. Then switch the activation to ReLU and compare Xavier with **He**. Then keep the bad initialization but turn on **BatchNorm**. Finally, with ReLU + He, turn on the residual, first without normalization (it explodes), then with LayerNorm.

## Initialization

### Why can't we start from zero?

Suppose all weights are 0 (or all equal). Two neurons in a layer receive the same input with the same weights → produce the same output → receive the same gradient in the backward pass → get the same update. They stay **twins** forever; a 100-neuron layer behaves like a single neuron. This is the **symmetry problem**. Random initialization breaks the symmetry. (Biases are usually initialized to 0; the weights already break the symmetry.)

### How random?

A neuron's pre-activation is $z = \sum_{i=1}^n w_i x_i$. If weights and inputs are independent with mean 0:

$$\text{Var}(z) = n \cdot \text{Var}(w) \cdot \text{Var}(x)$$

So every layer multiplies the variance by $n \cdot \text{Var}(w)$. For a layer with $n = 256$ inputs:

- $w \sim N(0, 1)$: variance ×256, std **×16** per layer → explosion (saturation with tanh).
- $w \sim N(0, 0.01^2)$: std ×$0.01 \cdot 16 = $ **0.16** per layer → after 10 layers $0.16^{10} \approx 10^{-8}$, vanishing.
- What we want: $n \cdot \text{Var}(w) = 1$, i.e. $\text{Var}(w) = 1/n$, std $= 1/\sqrt{256} = $ **0.0625**.

**Xavier / Glorot** (for tanh, sigmoid): $\text{Var}(w) = \dfrac{1}{n_{\text{in}}}$, or, averaging the forward and backward passes, $\dfrac{2}{n_{\text{in}} + n_{\text{out}}}$. For a 256 → 128 layer, std $= \sqrt{2/384} = 0.072$.

**He / Kaiming** (for ReLU): $\text{Var}(w) = \dfrac{2}{n_{\text{in}}}$. ReLU zeroes the negative half, so half of the variance is lost; the factor 2 makes up for it. For 256 inputs, std $= \sqrt{2/256} = 0.088$.

**In numbers:** we fed 500 examples through a 10-layer network of 256-neuron layers; the standard deviation of each layer's output:

| Activation + initialization | Layer 1 | Layer 2 | Layer 5 | Layer 10 |
|---|---|---|---|---|
| tanh, $N(0, 0.01^2)$ | 0.156 | 0.025 | 0.0001 | **0.00000001** |
| tanh, $N(0, 1)$ | 0.974 | 0.975 | 0.973 | 0.974 (all at ±1, saturated) |
| tanh, Xavier | 0.628 | 0.484 | 0.321 | 0.228 |
| ReLU, Xavier | 0.582 | 0.404 | 0.141 | **0.023** |
| ReLU, He | 0.824 | 0.819 | 0.809 | 0.681 |

The tanh + $N(0,1)$ row is deceptive: the std looks constant but every neuron is saturated at ±1 with derivative ≈ 0. ReLU + Xavier slowly fades; He keeps it steady.

PyTorch's `nn.Linear` default is a variant of Kaiming-uniform; it works in most cases. For very deep networks or special architectures you need to choose the initialization yourself.

## Vanishing and exploding gradients

**Symptoms:**

| | Vanishing | Exploding |
|---|---|---|
| Loss | Falls very slowly or not at all | Jumps around, then `NaN` / `inf` |
| Early-layer gradients | Thousands of times smaller than late-layer ones | Huge |
| Weights | Early layers barely change | Suddenly enormous values |
| Typical cause | Sigmoid/tanh saturation, small init, long RNNs | Large init, high learning rate, repeated multiplication in RNNs |

**Remedies:** non-saturating activations such as ReLU/GELU ([Activation and loss](#aktivasyon-loss)), proper initialization, normalization, residual connections; LSTM/GRU gates in RNNs ([RNN](#rnn)); and for exploding gradients, **gradient clipping**.

### Gradient clipping

If the norm of the gradient vector exceeds a threshold, keep its direction and shrink its length to the threshold:

$$g \leftarrow g \cdot \min\left(1, \frac{c}{\lVert g \rVert}\right)$$

- $g$: the gradient vector; $\lVert g \rVert$: its length (norm); $c$: the largest length allowed.

**Example:** $g = (30, 40)$, norm $\sqrt{30^2 + 40^2} = 50$. Threshold $c = 5$ → $g \cdot 5/50 = $ **(3, 4)**. Same direction, a step 10 times smaller. Standard in RNN and Transformer training (typical threshold 1). But if clipping kicks in all the time, the real problem is elsewhere (learning rate, initialization).

## Batch Normalization

### The idea

The distribution of each layer's input shifts as the weights of earlier layers change. BatchNorm pulls each neuron's pre-activation to mean 0 and variance 1 **over the current mini-batch**, then applies a learned scale ($\gamma$) and shift ($\beta$):

$$\hat z = \frac{z - \mu_B}{\sqrt{\sigma_B^2 + \epsilon}}, \qquad y = \gamma \hat z + \beta$$

**Worked example:** a neuron's values over a 4-example batch are $z = 2, 4, 6, 8$.

- $\mu_B = 5$, $\sigma_B^2 = \frac{9 + 1 + 1 + 9}{4} = 5$, $\sigma_B = 2.236$.
- $\hat z = (-1.342,\ -0.447,\ 0.447,\ 1.342)$: mean 0, std 1.
- With $\gamma = 2$, $\beta = 1$: $y = (-1.683,\ 0.106,\ 1.894,\ 3.683)$.

**Why $\gamma$ and $\beta$?** Forcing everything to N(0, 1) limits what the network can express (for example it would force a sigmoid to use only its linear middle). $\gamma$ and $\beta$ are learned; if it wants, the network can undo the normalization entirely ($\gamma = \sigma_B$, $\beta = \mu_B$).

### Training and prediction work differently

At prediction time a single example may arrive; there are no batch statistics. So during training a **running mean / running variance** (moving average) is kept and used at prediction time:

$$\mu_{\text{run}} \leftarrow 0.9 \cdot \mu_{\text{run}} + 0.1 \cdot \mu_B$$

- $\mu_{\text{run}}$: the running mean used at prediction time; $\mu_B$: the mean of the latest batch.
- 0.9 and 0.1: 90% weight on the old value, 10% on the new batch (the momentum).

Example: start with $\mu_{\text{run}} = 0$; first batch mean 5 → $\mu_{\text{run}} = 0.5$; second batch 7 → $0.9 \times 0.5 + 0.1 \times 7 = 1.15$. Over thousands of steps it converges to the true mean.

In PyTorch the switch is `model.train()` / `model.eval()`. **Forgetting `eval()`** makes predictions depend on what else is in the batch: the same example gets different predictions in different batches.

### Benefits and limits

- Stable training with higher learning rates; less sensitivity to initialization (bad init + BatchNorm in the simulation).
- A mild regularization effect (noise from the batch).
- **Bad with small batches:** with batch size 2 the mean and variance are very noisy. A problem in large image models (1-2 images per GPU).
- **Awkward for sequences:** with sequences of different lengths, "averaging across the batch" stops making sense. That is why RNNs and Transformers use LayerNorm.

## Layer Normalization

BatchNorm normalizes each neuron **across examples**; LayerNorm normalizes each example **across its own neurons**.

**Worked example:** one example's values in a 4-neuron layer are $(1, 2, 3, 10)$.

- Mean $4$, variance $\frac{9 + 4 + 1 + 36}{4} = 12.5$, std $3.536$.
- $\hat z = (-0.849,\ -0.566,\ -0.283,\ 1.697)$.

It never looked at the other examples in the batch: it is **independent of batch size** and works **the same** at training and prediction time, with no running statistics. The standard in Transformers and RNNs.

**RMSNorm:** skips subtracting the mean and only divides by the root mean square. For the same example, RMS $= \sqrt{(1 + 4 + 9 + 100)/4} = 5.339$ → $(0.187,\ 0.375,\ 0.562,\ 1.873)$. Cheaper and works just as well in practice; used in many LLMs such as LLaMA.

| | Normalizes over what? | Where? |
|---|---|---|
| **BatchNorm** | One neuron, all examples in the batch | CNNs, MLPs with large batches |
| **LayerNorm** | One example, all neurons of the layer | Transformer, RNN |
| **GroupNorm** | One example, groups of channels | Image models with small batches (segmentation, detection) |
| **RMSNorm** | Like LayerNorm, without the mean | Modern LLMs |

## Residual connections

Let a block output $x + F(x)$ instead of $F(x)$. Instead of transforming the input from scratch, the block learns a **correction** to add to it.

**On gradients:** $\dfrac{\partial (x + F(x))}{\partial x} = 1 + F'(x)$. The "1" in the sum is a **highway** along which the gradient skips the block.

**In numbers:** 20 blocks, each with local derivative $F' = 0.05$ (typical at the start with small weights).

- Without residuals: $0.05^{20} \approx 10^{-26}$. No gradient reaches the first layer.
- With residuals: $(1 + 0.05)^{20} = $ **2.65**. Healthy.
- Even with $F' = -0.05$: $0.95^{20} = 0.36$. Still healthy.

Also, **a zero block is easy to learn:** if a layer is useless, setting $F(x) = 0$ is enough and the network keeps the identity. So adding layers at least doesn't make the network worse, and the "deeper is worse" problem ResNet saw at 56 layers goes away.

**Careful (see it in the simulation):** a residual on its own grows the variance at every block ($F(x)$ is added on top of $x$). So it is always paired with normalization or a small-scale initialization. The standard Transformer block (**pre-LN**):

$$x \leftarrow x + \text{Attention}(\text{LayerNorm}(x)), \qquad x \leftarrow x + \text{MLP}(\text{LayerNorm}(x))$$

- $x$: the representation entering the block; $\text{LayerNorm}$: rescales each example to mean 0 and variance 1.
- $\text{Attention}$ and $\text{MLP}$: the block's two sub-layers. Their outputs are added to $x$ (residual), so $x$ is never lost.

(see [Transformer](#transformer)).

```mermaid
flowchart LR
  X[x] --> N[LayerNorm] --> F[Layer: Attention or MLP] --> P((+))
  X -- shortcut --> P --> Y[x + F]
```

## Python

```python
import torch, torch.nn as nn

# Initialization
lin = nn.Linear(256, 128)
nn.init.xavier_normal_(lin.weight)                       # for tanh / sigmoid
nn.init.kaiming_normal_(lin.weight, nonlinearity='relu') # for ReLU (He)
nn.init.zeros_(lin.bias)

# BatchNorm (training and prediction differ)
bn = nn.BatchNorm1d(4)
z = torch.tensor([[2.], [4.], [6.], [8.]]).repeat(1, 4)
bn.train(); bn(z)[:, 0]          # [-1.342, -0.447, 0.447, 1.342]
bn.running_mean                  # 0.1 * 5 = 0.5 (momentum 0.1)
bn.eval(); bn(z)                 # now uses the running statistics

# LayerNorm and RMSNorm
ln = nn.LayerNorm(4, elementwise_affine=False)
ln(torch.tensor([[1., 2., 3., 10.]]))       # [-0.849, -0.566, -0.283, 1.697]
x = torch.tensor([1., 2., 3., 10.]); x / x.pow(2).mean().sqrt()   # RMSNorm

# Pre-LN residual block
class Block(nn.Module):
    def __init__(self, d):
        super().__init__()
        self.norm = nn.LayerNorm(d)
        self.mlp = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))
    def forward(self, x):
        return x + self.mlp(self.norm(x))

# Gradient clipping and per-layer gradient norms
model = nn.Sequential(*[Block(64) for _ in range(20)])
loss = model(torch.randn(32, 64)).pow(2).mean(); loss.backward()
torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
[(n, p.grad.norm().item()) for n, p in model.named_parameters() if 'weight' in n][:3]
```

Watching the gradient norms of the first and last layers during training (or TensorBoard histograms) is the easiest way to catch vanishing/exploding gradients early.

## Common mistakes

- **Not calling `model.eval()` before predicting:** BatchNorm keeps using batch statistics and Dropout stays on.
- **BatchNorm with tiny batches:** noisy statistics; consider GroupNorm or LayerNorm.
- **Xavier in a ReLU network, He in a tanh network:** pick the initialization that matches the activation.
- **Initializing all weights to the same value:** the symmetry never breaks.
- **A deep stack of residuals without normalization:** activations grow exponentially.
- **Hiding the real problem with gradient clipping:** if clipping fires at every step, fix the learning rate or the initialization.
- **A bias in the Linear layer before BatchNorm:** BatchNorm subtracts the mean anyway, so the bias is wasted (`bias=False`).

## Test yourself

<details><summary><b>1. A layer has 100 inputs and weights N(0, 1). How many times the input's std is the output's std? What should the std be with Xavier and with He?</b></summary>

$\text{Var}(z) = 100 \times 1 \times \text{Var}(x)$ → std **10 times**. Xavier: $\text{Var}(w) = 1/100$, std **0.1**. He: $\text{Var}(w) = 2/100$, std $\sqrt{0.02} = $ **0.141**.
</details>

<details><summary><b>2. A neuron's values in the batch are 10, 20, 30. What is the BatchNorm output ($\gamma = 1$, $\beta = 0$)?</b></summary>

$\mu = 20$, $\sigma^2 = (100 + 0 + 100)/3 = 66.7$, $\sigma = 8.16$. Output **(−1.225, 0, 1.225)**.
</details>

<details><summary><b>3. You will predict with batch size 1 in a Transformer. BatchNorm or LayerNorm, and why?</b></summary>

**LayerNorm.** It normalizes each example over its own features; it doesn't depend on the batch and works the same at training and prediction time. It also makes sense for variable-length sequences. BatchNorm can't compute batch statistics on a single example and has to rely on running statistics.
</details>

<details><summary><b>4. In a 30-block network each block's local derivative is 0.2. What is the gradient factor reaching the first layer without residuals and with residuals ($1 + F'$)?</b></summary>

Without: $0.2^{30} \approx 10^{-21}$: completely vanished. With: $1.2^{30} \approx 237$: this time large. That is why residuals are always used with normalization and suitable initialization; in practice blocks are initialized so that $F \approx 0$ at the start (for example the last layer's weights small or zero), making the factor ≈ 1.
</details>

<details><summary><b>5. The gradient is (6, 8) and the clipping threshold is 2. What is the gradient after clipping? And with a threshold of 20?</b></summary>

Norm $= 10 > 2$ → $(6, 8) \times 2/10 = $ **(1.2, 1.6)**. With a threshold of 20 the norm is below it, so the gradient is **unchanged**: (6, 8).
</details>

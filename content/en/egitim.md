## Why this topic exists

A neural network often has more parameters than training examples: even the small network on the [MLP](#mlp) page had over 100 thousand. A model this flexible, trained long enough, **memorizes** the training data: it learns the noise along with the real pattern. Training error approaches zero while the error on new data rises (see [Bias-variance](#bias-varyans)).

This page covers two things: first the basic training concepts (epoch, iteration, batch size, momentum, learning rate), then the four main tools against overfitting in deep learning: **dropout**, **weight decay**, **early stopping** and **data augmentation**.

> **In real life:** two of the reasons AlexNet won ImageNet by a wide margin in 2012 are exactly this page's subject: 50% dropout in the first fully connected layers, and artificially enlarging the training data by randomly cropping and mirroring images (data augmentation). The paper says that without augmentation the network overfit substantially.

## Training concepts

**Epoch:** one pass of the whole training set through the network. **Iteration (step):** processing one batch and updating the weights once.

$$\text{iterations / epoch} = \lceil \text{rows} / \text{batch size} \rceil$$

- 1,000 rows, batch 500: **2** iterations.
- 8,000 rows, batch 32: **250** iterations.
- 1,000 rows, batch 300: $\lceil 3.33 \rceil = $ **4** iterations (the last batch has 100 rows).

**Batch size:** a large batch gives a more accurate (less noisy) gradient and uses the GPU efficiently, but needs more memory and often generalizes a little worse: the noise of small batches acts like a mild regularizer. Powers of 2 are common for hardware efficiency but not required. A common rule is to scale the learning rate up in proportion when you enlarge the batch (linear scaling rule). Details: [SGD and mini-batches](#sgd).

**Momentum:** keeps an exponential average of past steps to damp oscillation:

$$v_t = \beta v_{t-1} + (1 - \beta)\nabla L \qquad w \leftarrow w - \eta v_t$$

- $\nabla L$: the gradient of the loss; $v_t$: the exponential average of the gradients (the velocity); $\beta$: the weight on past steps.
- $w$: the weights; $\eta$: the learning rate.

$\beta$ is usually around 0.9. **Example:** the gradient changes direction every step (+1, −1, +1, ...; a zigzag). With $\beta = 0.9$, $v$ goes 0.1, −0.01, 0.091, −0.018, ... and stays near zero: the zigzag is damped. If the gradient is always +1, $v$ goes 0.1, 0.19, 0.27, ...; 0.65 after 10 steps, approaching 1: speed builds up in a consistent direction. Adaptive optimizers such as Adam combine this with a separate scale for each parameter ([SGD, momentum, Adam](#sgd)).

**Weight initialization:** if all weights are zero (or equal), neurons in the same layer get the same gradient and always learn the same thing (**the symmetry problem**). Values that are too small or too large make the gradient vanish or explode. In practice Xavier (tanh/sigmoid) or He (ReLU) is used; the other option is pretrained weights. Details and simulation: [Initialization and normalization](#normalizasyon).

**Learning rate schedule:** the learning rate need not stay constant during training. A common pattern: a **warmup** from zero to the target value over the first few hundred steps (standard in Transformers; it keeps large early steps from wrecking the network), then **cosine decay**:

$$\eta_t = \eta_{\min} + \tfrac12(\eta_{\max} - \eta_{\min})\left(1 + \cos\frac{\pi t}{T}\right)$$

- $\eta_t$: the learning rate at step $t$; $T$: the total number of steps.
- $\eta_{\max}$, $\eta_{\min}$: the largest learning rate at the start and the smallest at the end.

With $\eta_{\max} = 0.001$ and $\eta_{\min} = 0$, $\eta = 0.0005$ halfway through training and 0 at the end. Fast progress with large steps at first, fine-tuning with small steps at the end.

## Seeing overfitting

<!-- sim -->

In the simulation, with no regularization the training MSE drops to 0.001, yet the noise variance itself is 0.09: the model has memorized the noise. The validation MSE starts rising after a few dozen epochs. Turn the tools below on one at a time and find the ones that close the gap.

**Two curves are enough for a diagnosis:**
- Training loss falls, validation loss **rises** after some point → overfitting. Add regularization, add data, shrink the model.
- Both are high and close together → **underfitting**. Grow the model, train longer, reduce regularization.

## Dropout

During training, at every step each neuron is **switched off** (its output set to 0) with probability $p$. The network can't rely on any single neuron; it learns to spread the same information across several. At prediction time all neurons are on. The rate can differ by layer (typical: 0.1-0.5 in hidden layers).

**Worked example (inverted dropout):** a layer's outputs are $(2, 4, 6, 8)$, $p = 0.5$.

- Random mask: $(1, 0, 1, 0)$ → $(2, 0, 6, 0)$.
- The survivors are scaled by $1/(1 - p) = 2$ → **(4, 0, 12, 0)**.
- Why scale? So each neuron's expected output stays the same: $0.5 \times 2x + 0.5 \times 0 = x$. Then no correction is needed at prediction time (with dropout off). PyTorch's `nn.Dropout` does this.

**Why does it work?** A 100-neuron layer has $2^{100} \approx 10^{30}$ different subnetworks; each step trains one, and they all share weights. Using the full network at prediction time approximates the average of this huge ensemble (see [Bagging](#bagging)).

**MC dropout:** if you leave dropout on at prediction time and pass the same input through 50 times, the spread of the predictions gives a rough idea of the model's **uncertainty**.

**Note:** dropout is used less in the convolutional layers of CNNs and in networks with BatchNorm; in Transformers about 0.1 on attention and residual outputs is common.

## Weight decay

Penalizes large weights: large weights mean sharp, wiggly functions. Adding an L2 penalty ($\frac{\lambda}{2}\lVert w \rVert^2$) gives the update:

$$w \leftarrow w(1 - \eta\lambda) - \eta \nabla L$$

- $w$: a weight; $\eta$: the learning rate; $\lambda$: the weight decay strength; $\nabla L$: the gradient of the loss.
- $(1 - \eta\lambda)$: the factor that shrinks the weight at each step (e.g. 0.999).

At every step the weight is first **shrunk** a little ("decay"), then the normal gradient step is taken. **Example:** $w = 2$, $\eta = 0.1$, $\lambda = 0.01$, and the loss gradient is 0. Each step multiplies $w$ by 0.999; after 1,000 steps $2 \times 0.999^{1000} = $ **0.735**. A weight that doesn't help the loss is slowly pulled to zero; a useful weight is held up by the gradient. The same as Ridge in classical models ([Regularization](#regularization)).

**Adam and AdamW:** in SGD, "adding an L2 penalty to the loss" and "weight decay" are the same thing. In Adam they are not: Adam rescales the gradient per parameter, so the L2 penalty's gradient is rescaled too, and weights with large gradients shrink less. **AdamW** decouples the decay from the gradient and applies it directly to the weight; this is today's standard (typical $\lambda$: 0.01-0.1). In PyTorch, `torch.optim.AdamW`. Weight decay is usually not applied to biases or normalization parameters.

## Early stopping

Watch the validation loss every epoch; if the best value hasn't improved for a set number of epochs (**patience**), stop training and go back to **the weights from the best epoch**.

**Example:** patience = 3. Validation losses:

| Epoch | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Val loss | 0.90 | 0.70 | 0.58 | 0.52 | 0.50 | **0.49** | 0.50 | 0.52 | 0.51 |

The best value is at epoch 6 (0.49). No improvement at epochs 7, 8 and 9 → stop after epoch 9 and load the epoch-6 weights. The 0.51 at epoch 9 is a small dip but doesn't beat 0.49; choosing a patience that is too small stops too early on noisy wiggles like this.

Early stopping has two benefits: it stops before overfitting sets in, and no training time is wasted. But because it decides by looking at the validation set, the final reported performance should be measured on a separate **test** set (see [Leakage](#leakage)).

## Data augmentation

Artificially enlarging the training data with transformations that don't change the label. The model sees the same object from different angles, lighting and positions, and learns to be **robust** to those changes.

| Data | Typical augmentation |
|---|---|
| Images | Horizontal flips, random crops, rotation, color/brightness changes, blur |
| Text | Synonym replacement, back-translation (EN → TR → EN), word deletion |
| Audio | Speed/pitch change, adding background noise, time masking |
| Tabular data | Adding small noise, SMOTE for the minority class ([Imbalanced data](#dengesiz-veri)) |
| Time series | Window shifting, scaling, noise (watch out for leakage) |

**Keep the label:** rotating a digit image by 180° turns a 6 into a 9; flipping a chest X-ray horizontally moves the heart to the right. Choose augmentations with domain knowledge.

**Mixup:** mixing two examples and their labels. With $\lambda = 0.7$, $x = 0.7 \cdot x_{\text{cat}} + 0.3 \cdot x_{\text{dog}}$ and label $(0.7,\ 0.3)$. It forces the model toward smoother transitions between classes; an effect similar to label smoothing ([Activation and loss](#aktivasyon-loss)).

Augmentation is applied only to the **training** set; validation and test data stay as they are.

## Which one when?

- **More real data first:** no regularizer replaces real data. In the simulation, raise the number of examples from 16 to 80.
- **Early stopping:** turn it on almost always; it costs nothing.
- **AdamW + weight decay:** the modern default.
- **Data augmentation:** usually the biggest gain for images, audio and text.
- **Dropout:** in large fully connected layers and Transformers; effective on small datasets.
- **A pretrained model (transfer learning):** the strongest tool with little data ([Transfer learning](#transfer)).

## Python

```python
import math, torch, torch.nn as nn

model = nn.Sequential(nn.Linear(20, 128), nn.ReLU(), nn.Dropout(0.3),
                      nn.Linear(128, 128), nn.ReLU(), nn.Dropout(0.3),
                      nn.Linear(128, 1))

# AdamW: weight decay on weights only
decay = [p for n, p in model.named_parameters() if p.dim() > 1]
no_decay = [p for n, p in model.named_parameters() if p.dim() <= 1]
opt = torch.optim.AdamW([{'params': decay, 'weight_decay': 0.05},
                         {'params': no_decay, 'weight_decay': 0.0}], lr=1e-3)

# Warmup + cosine schedule
total, warm = 10_000, 500
sched = torch.optim.lr_scheduler.LambdaLR(
    opt, lambda t: min(1, (t + 1) / warm) * 0.5 * (1 + math.cos(math.pi * min(t, total) / total)))

# Early stopping loop
best, wait, patience = float('inf'), 0, 10
for epoch in range(200):
    model.train()                                   # dropout on
    for xb, yb in train_loader:
        opt.zero_grad(); loss = nn.functional.mse_loss(model(xb), yb)
        loss.backward(); opt.step(); sched.step()
    model.eval()                                    # dropout off
    with torch.no_grad():
        val = sum(nn.functional.mse_loss(model(xb), yb, reduction='sum') for xb, yb in val_loader) / len(val_loader.dataset)
    if val < best:
        best, wait = val, 0
        torch.save(model.state_dict(), 'best.pt')
    else:
        wait += 1
        if wait >= patience: break
model.load_state_dict(torch.load('best.pt'))

# Image augmentation (torchvision)
from torchvision import transforms as T
train_tf = T.Compose([T.RandomResizedCrop(224), T.RandomHorizontalFlip(),
                      T.ColorJitter(0.2, 0.2, 0.2), T.ToTensor()])
val_tf = T.Compose([T.Resize(256), T.CenterCrop(224), T.ToTensor()])   # no augmentation
```

The Keras equivalents: `layers.Dropout(0.3)`, `optimizers.AdamW(weight_decay=0.05)`, `callbacks.EarlyStopping(patience=10, restore_best_weights=True)`.

## Common mistakes

- **Not calling `model.eval()` at prediction time:** dropout stays on, and predictions differ every time and are worse.
- **Applying augmentation to the validation/test set too:** the performance measurement breaks.
- **Augmentation that changes the label:** 6 → 9, left → right.
- **Thinking Adam's `weight_decay` argument is AdamW:** `torch.optim.Adam(weight_decay=...)` is an L2 penalty, not decoupled decay.
- **Using the last epoch's weights with early stopping:** don't forget to go back to the best epoch (`restore_best_weights=True`).
- **Reporting final performance on the validation set early stopping watched:** an optimistic result; use a separate test set.
- **Adding regularization to an underfitting model:** if both curves are high, the problem is capacity, not memorization.

## Test yourself

<details><summary><b>1. 50,000 rows, batch size 128, 10 epochs. How many weight updates in total?</b></summary>

$\lceil 50{,}000 / 128 \rceil = \lceil 390.6 \rceil = 391$ iterations/epoch. 10 epochs: **3,910** updates.
</details>

<details><summary><b>2. With dropout $p = 0.2$, a neuron's output is 5. What is the output in training if the neuron stays on? At prediction time?</b></summary>

In training (inverted dropout) $5 / (1 - 0.2) = $ **6.25**; 0 if switched off. Expected value $0.8 \times 6.25 = 5$. At prediction time dropout is off and the output is **5**.
</details>

<details><summary><b>3. $w = 1$, $\eta = 0.01$, $\lambda = 0.1$, loss gradient 0. What is $w$ after 500 steps?</b></summary>

Each step $w \times (1 - 0.001) = w \times 0.999$. $0.999^{500} \approx$ **0.61**.
</details>

<details><summary><b>4. Validation losses: 1.0, 0.8, 0.7, 0.72, 0.69, 0.71, 0.73, 0.75. With patience 2, at which epoch do you stop and which weights do you use?</b></summary>

Best values: epoch 3 (0.70), then epoch 5 (0.69). No improvement at epoch 4 (wait 1), a new best at epoch 5 (the counter resets). No improvement at epochs 6 and 7 → **stop after epoch 7** and load the **epoch-5** weights. With patience 1 we would have stopped at epoch 4 and missed 0.69.
</details>

<details><summary><b>5. Training loss is 0.40, validation loss 0.42, and both are falling slowly. Should you increase dropout?</b></summary>

**No.** The two curves are close and both high: this is not overfitting but **underfitting**, or training that hasn't finished. More dropout would make it worse. Train longer, check the learning rate, grow the model or reduce regularization.
</details>

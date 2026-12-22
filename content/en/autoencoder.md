## Why this topic exists

No labels, only data. Can a neural network still learn something useful from it? The **autoencoder**'s answer: give the network the task "first squeeze the input into a small code, then reproduce the input itself from that code".

$$x \xrightarrow{\text{encoder } f} z \xrightarrow{\text{decoder } g} \hat x, \qquad \text{loss} = \lVert x - \hat x \rVert^2$$

- $x$: the input; $f$: the encoder; $z$: the compressed code; $g$: the decoder; $\hat x$: the reconstructed input.
- $\lVert x - \hat x \rVert^2$: the sum of squared differences between the input and its reconstruction (the reconstruction error).

If the code $z$ is **smaller** than the input (a bottleneck), the network can't copy everything. To rebuild the input it has to learn the data's most important structure, i.e. how many "degrees of freedom" there really are. Because the data itself serves as the target, no labels are needed: this is called **self-supervised** learning.

That code ($z$) is an **embedding**: it summarizes the data in a short, dense, meaningful vector. Similar inputs get codes that lie close together.

> **In real life:** in card fraud and network intrusion detection, autoencoders are trained only on normal transactions; transactions they can't rebuild (high error) are sent for review. In factories, models trained on images of flawless products find scratches and cracks the same way. Image generators such as Stable Diffusion work in an autoencoder's 64×64 latent space instead of on 512×512 pixels, which makes the computation about 48 times cheaper.

## A simple example

2-D points, all on the line $y = 2x$: $(1, 2)$, $(2, 4)$, $(3, 6)$. They look like 2 numbers, but there is really one piece of information: **where** on the line the point is.

**Encoder:** project the point onto the line's direction $u = (1, 2)/\sqrt 5 = (0.447,\ 0.894)$: $z = x \cdot u$.

- $(1, 2)$ → $z = (1 + 4)/\sqrt 5 = $ **2.236**; $(2, 4)$ → **4.472**; $(3, 6)$ → **6.708**. Two numbers → one number.

**Decoder:** $\hat x = z \cdot u$. For $(1, 2)$, $2.236 \times (0.447,\ 0.894) = (1,\ 2)$: rebuilt without error.

Now two points off the line:

- $(2, 3)$: $z = 8/\sqrt 5 = 3.578$ → $\hat x = (1.6,\ 3.2)$, error $0.4^2 + 0.2^2 = $ **0.20**. Close to the line, small error.
- $(4, 1)$: $z = 6/\sqrt 5 = 2.683$ → $\hat x = (1.2,\ 2.4)$, error $2.8^2 + 1.4^2 = $ **9.80**. It doesn't fit the learned structure at all: an **anomaly**.

In this example the encoder and decoder are linear. **A linear autoencoder trained with MSE finds the same subspace as [PCA](#pca).** The autoencoder's power shows once nonlinear layers (ReLU, tanh) go into the encoder and decoder: if the data lie not on a line but on a **curve** or a folded surface (a **manifold**), it can learn that too. In a sense an autoencoder is "nonlinear PCA".

<!-- sim -->

## Architecture

```mermaid
flowchart LR
  X["Input x<br/>784 pixels"] --> E1[Dense 256] --> E2[Dense 64] --> Z(("Code z<br/>32"))
  Z --> D1[Dense 64] --> D2[Dense 256] --> XH["Output x̂<br/>784"]
```

- **Undercomplete** (code smaller than the input): the usual kind. A 28×28 = 784-pixel digit image into a 32-number code: **24.5 times** compression.
- **Overcomplete** (code as large as or larger than the input): the network may learn to copy the input as is and learn nothing. Extra constraints such as denoising or sparsity are needed to prevent that.
- **By data type:** a convolutional encoder and a transposed-convolution decoder for images ([CNN](#cnn)); LSTMs or Transformers for sequences ([RNN](#rnn)); dense layers for tabular data.
- **Output layer and loss:** a linear output + MSE for continuous data; sigmoid + binary cross-entropy for pixels between 0 and 1 ([Activation and loss](#aktivasyon-loss)).

## Three kinds of autoencoder

### Vanilla autoencoder

As above: a bottleneck + reconstruction error. The code size is the most important hyperparameter: too small and important information is lost (blurry, averaged reconstructions), too large and it approaches copying.

### Denoising autoencoder

The input is **corrupted** on purpose; the target is its clean version:

$$\tilde x = x + \text{noise} \quad (\text{or some values zeroed}), \qquad \text{loss} = \lVert x - g(f(\tilde x)) \rVert^2$$

The model can't memorize the noise (it is different every time), so it has to learn the data's **structure**: "where on the manifold I learned does the clean version of this corrupted point fall?" It learns more robust features and works with overcomplete codes too. The same idea shows up elsewhere: BERT hides words in a sentence and predicts them back ([Transformer](#transformer)), and diffusion models learn to remove noise step by step.

### Sparse autoencoder

The code may be large, but for each input only **very few** of its elements should be active. A penalty is added to the loss:

- **L1 penalty:** $\lambda \sum_j |z_j|$. For example, the 5-neuron code (0.9, 0, 0, 0.1, 0) is sparse; (0.4, 0.3, 0.5, 0.2, 0.4) is dense.
- **KL penalty:** each neuron's average activation $\hat\rho_j$ should be close to a small target ($\rho = 0.05$). For a neuron with $\hat\rho = 0.2$ the penalty is $0.05 \ln\frac{0.05}{0.2} + 0.95 \ln\frac{0.95}{0.8} = $ **0.094** ([Information theory](#bilgi-teorisi)).

Each neuron "specializes" in a specific, distinctive feature; the code becomes more **interpretable**. Sparse autoencoders are now also used to interpret the internal representations of large language models: a model's activations are decomposed into thousands of sparse "features", and the concept each feature corresponds to is studied.

## Embeddings and the latent space

After training the decoder can be thrown away; the encoder remains as a tool that turns each input into an **embedding**. With these vectors you can do:

- **Similarity search:** the **cosine similarity** between the codes of two product images. $(1, 2, 0)$ and $(2, 4, 1)$: $\frac{2 + 8 + 0}{\sqrt 5 \cdot \sqrt{21}} = $ **0.976**, almost the same direction. $(1, 2, 0)$ and $(0, 0, 1)$: **0**, unrelated.
- **Clustering and visualization:** k-means or t-SNE/UMAP on the codes instead of raw pixels ([manifold learning](#manifold)).
- **Features for other models:** turning high-dimensional, sparse data (e.g. spending across thousands of product categories) into short dense vectors and feeding them to [gradient boosting](#boosting).

Autoencoders aren't the only way to learn embeddings. Word embeddings (word2vec) are learned by predicting a word from its context; modern text embeddings and **contrastive learning** (SimCLR, CLIP) learn from the task "pull two views of the same thing together, push different things apart" ([Text and embeddings](#metin)). The shared idea is always the same: invent a task from unlabeled data and force the network to learn a meaningful representation while solving it.

## Anomaly detection with reconstruction error

1. Train the autoencoder on **normal** data only.
2. Compute each example's reconstruction error on a normal validation set; pick a **threshold** (e.g. the 99th percentile).
3. Flag a new example as an anomaly if its error exceeds the threshold.

**Example:** normal transactions have an average error of 0.02 and a 99th percentile of 0.08. A new transaction has an error of 0.35: four times the threshold, so send it for review. The threshold is tuned to how many false alarms you can tolerate ([Evaluating anomaly detection](#anomali-degerlendirme)).

**Limits:**
- The model can't catch points that **fit** the learned structure but are still rare (anomalies right next to the curve in the simulation).
- If the training data also contain anomalies, the model may learn to rebuild them too; clean the data first.
- A very powerful autoencoder may rebuild anomalies well too; keep the bottleneck reasonable.
- For tabular data, simpler methods such as Isolation Forest are often as good or better ([High-dimensional anomalies](#anomali-yuksek-boyut)). The autoencoder's edge is on images, sequences and very high-dimensional data.

## A bridge to VAEs

A plain autoencoder's latent space is "full of holes": the codes of the training points form scattered islands, and decoding a point between two codes may give a meaningless output. So an autoencoder **compresses** but can't **generate**.

A **Variational Autoencoder (VAE)** makes the encoder output a **distribution** instead of a single code: a mean $\mu$ and a standard deviation $\sigma$. The code is sampled from this distribution, $z = \mu + \sigma \varepsilon$ ($\varepsilon \sim N(0, 1)$), and a second term is added to the loss:

$$\text{loss} = \text{reconstruction error} + \text{KL}\big(N(\mu, \sigma^2)\ \|\ N(0, 1)\big)$$

- $\mu$, $\sigma$: the mean and standard deviation the encoder produces for an input; $N(0, 1)$: the standard normal distribution.
- $\text{KL}$: the difference between two distributions; it measures how far the codes' distribution strays from the standard normal.

The KL term keeps each code's distribution close to the standard normal; in one dimension $\text{KL} = \tfrac12(\sigma^2 + \mu^2 - 1 - \ln\sigma^2)$. With $\mu = 0$, $\sigma = 1$ it is **0**; with $\mu = 1$, $\sigma = 1$ it is **0.5**; with $\mu = 0$, $\sigma = 2$ it is **0.81**. The result: the latent space becomes continuous and orderly; draw a random $z$ from $N(0, 1)$, decode it, and you get a new, plausible example. Details: [Generative models: VAE, GAN, diffusion](#generative).

## Python

```python
import numpy as np, torch, torch.nn as nn

# The linear example: the line through (1,2), (2,4), (3,6); test points (2,3) and (4,1)
u = np.array([1, 2]) / np.sqrt(5)
for p in [(2, 3), (4, 1)]:
    p = np.array(p); z = p @ u; rec = z * u
    print(p, round(z, 3), rec.round(2), ((p - rec) ** 2).sum().round(2))   # 0.2 and 9.8

# Autoencoder (e.g. 784-dim input → 32-dim code)
class AE(nn.Module):
    def __init__(self, d=784, k=32):
        super().__init__()
        self.enc = nn.Sequential(nn.Linear(d, 256), nn.ReLU(), nn.Linear(256, 64), nn.ReLU(), nn.Linear(64, k))
        self.dec = nn.Sequential(nn.Linear(k, 64), nn.ReLU(), nn.Linear(64, 256), nn.ReLU(), nn.Linear(256, d))
    def forward(self, x):
        z = self.enc(x); return self.dec(z), z

model = AE()
opt = torch.optim.AdamW(model.parameters(), lr=1e-3)
X_normal = torch.randn(1000, 784)                # placeholder: normal data only
for epoch in range(20):
    for xb in X_normal.split(64):
        noisy = xb + 0.1 * torch.randn_like(xb)  # denoising (use xb if you don't want it)
        xhat, z = model(noisy)
        loss = ((xhat - xb) ** 2).mean() + 1e-4 * z.abs().mean()   # MSE + L1 sparsity
        opt.zero_grad(); loss.backward(); opt.step()

# Anomaly threshold: 99% of normal validation data
model.eval()
with torch.no_grad():
    err_val = ((model(X_normal[:200])[0] - X_normal[:200]) ** 2).mean(1)
    thr = torch.quantile(err_val, 0.99)
    x_new = torch.randn(5, 784) * 3
    err_new = ((model(x_new)[0] - x_new) ** 2).mean(1)
err_new > thr                                     # True: anomaly

# Using it for embeddings
with torch.no_grad():
    emb = model.enc(X_normal)                     # (1000, 32)
```

## Common mistakes

- **Including anomalies in the training data of an anomaly model:** the model learns them as "normal".
- **Training without scaling:** in tabular data a large-scale column dominates the reconstruction error ([Scaling](#olcekleme)).
- **Choosing the threshold by looking at test data:** the result comes out optimistic; use a separate normal validation set.
- **A bottleneck that is too wide:** the model learns to copy, and anomalies get low errors too.
- **Trying to generate new examples from a plain autoencoder:** its latent space isn't orderly; use a VAE or diffusion for generation.
- **Looking only at the total error:** which features have high errors? That explains **why** the anomaly is an anomaly.

## Test yourself

<details><summary><b>1. What is the difference between a linear autoencoder that squeezes a 100-dim input into a 10-dim code and PCA with 10 components?</b></summary>

A linear autoencoder trained with MSE finds **the same subspace** spanned by PCA's first 10 components. The difference: PCA components are orthogonal and ordered by variance; the autoencoder's 10 codes span the same subspace but may be rotated and unordered. With nonlinear layers the autoencoder also learns curved structures PCA can't capture.
</details>

<details><summary><b>2. The data lie on the line $y = x$. What does a linear autoencoder rebuild for the point $(3, 1)$, and what is the error?</b></summary>

Direction $u = (1, 1)/\sqrt 2$. $z = (3 + 1)/\sqrt 2 = 2.828$. $\hat x = z \cdot u = (2,\ 2)$. Error $(3-2)^2 + (1-2)^2 = $ **2**.
</details>

<details><summary><b>3. In a denoising autoencoder, why is the clean input, not the corrupted one, used as the target?</b></summary>

With the corrupted input as the target, the model would learn to copy the noise too (the identity function). A clean target forces the model to **remove** the noise, i.e. to learn the data's real structure.
</details>

<details><summary><b>4. The 99th percentile of reconstruction errors on normal data is 0.05. Three new examples have errors of 0.03, 0.06 and 0.40. Which are flagged, and what share of normal data gives false alarms with this threshold?</b></summary>

**0.06 and 0.40** are flagged (0.40 very clearly, 0.06 borderline). By the threshold's definition about **1%** of normal data gives false alarms; with 100,000 normal transactions a day that is about 1,000 alarms. The threshold can be raised to fit capacity.
</details>

<details><summary><b>5. What happens if the KL term in a VAE is removed entirely? And if it gets a very large weight?</b></summary>

Without KL, the model pushes $\sigma$ to zero and becomes a plain autoencoder: it reconstructs well but the latent space is disorderly, and generating by sampling doesn't work. With a very large KL weight, all codes stick to $N(0, 1)$, the code carries no information about the input, and reconstructions turn into blurry, averaged images (**posterior collapse**). A balance between the two is needed.
</details>

## Why this topic exists

On [The big map of ML](#ml-haritasi) page we met the families of ML intuitively: supervised, unsupervised, reinforcement. This page looks at the same map through an engineer's eyes. Almost every ML method consists of three parts:

1. **Model family (hypothesis class) $\mathcal H$:** the set of functions to search. All lines, all trees of depth at most 5, all neural networks with a given architecture.
2. **Loss function $L$:** a number that measures how bad a prediction is.
3. **Optimization:** the method that finds the member of the family with the smallest loss ([Gradient descent](#optimizasyon)).

The paradigms (supervised, unsupervised, ...) change **which data** go into these three parts and **what** counts as the loss. Once you've seen this frame, the questions to ask about any new method are always the same: "What is the model family? What is the loss? How is it optimized?"

> **In real life:** if a delivery company trains its "how many minutes until the parcel arrives?" model with MSE, the model predicts the average time. If customers are to be promised "by this time at the latest", that is the wrong target: arriving late costs far more than arriving early. With the same data and the same model family, switching the loss to a quantile loss for the 90th percentile turns the model into one that predicts "9 out of 10 parcels arrive before this time". Choosing the loss is a business decision.

## Learning paradigms: which data, which goal?

| Paradigm | Data you have | What is learned | Typical loss / goal | Example |
|---|---|---|---|---|
| **Supervised** | $(x, y)$ pairs | A function $x \to y$ | Prediction error (MSE, log-loss) | Predicting loan default |
| **Unsupervised** | Only $x$ | The structure of the data | Within-cluster distance, reconstruction error, likelihood | Customer segmentation, PCA |
| **Semi-supervised** | A few $(x, y)$ + many $x$ | $x \to y$, also using unlabeled data | Supervised loss + consistency penalty | 500 labeled + 50,000 unlabeled images |
| **Self-supervised** | Only $x$; labels are made from the data | General-purpose representations | Predict the hidden part | Next-word prediction (GPT), masked word (BERT) |
| **Reinforcement** | States, actions, rewards | A policy (what to do in which state) | Maximize expected total reward | Playing games, robot control |
| **Online / bandit** | Data arrive as a stream, a decision at every step | Decisions that improve over time | Regret | Ad selection ([Bandits](#bandit)) |

Two complementary distinctions:

- **Discriminative vs generative:** discriminative models learn $P(y \mid x)$ directly (logistic regression, gradient boosting). Generative models learn how the data themselves arise, $P(x, y)$ or $P(x)$ (Naive Bayes, language models, diffusion). A generative model can produce new examples; a discriminative model is usually better for classification with less data.
- **Active learning:** the model itself chooses which examples should be labeled (the ones it is least sure about). The way to make the most of a labeling budget where labeling is expensive (medical images, legal texts).

## Risk and empirical risk minimization (ERM)

The goal of supervised learning fits in one sentence: find the model with the smallest average loss on the data we'll see in the future, the **true risk**.

$$R(h) = \mathbb{E}_{(x, y) \sim P}\big[L(y, h(x))\big]$$

- $h$: the model (a function that turns an input $x$ into a prediction $h(x)$); $y$: the true value.
- $L(y, h(x))$: the loss, how wrong a single prediction is.
- $P$: the true distribution the data come from; $\mathbb{E}$: the average over that distribution. $R(h)$: the model's average loss on new data.

But we don't know $P$; we only have $n$ training examples. So instead of the true risk we minimize the average on the training data, the **empirical risk**:

$$\hat R(h) = \frac{1}{n}\sum_{i=1}^n L\big(y_i, h(x_i)\big), \qquad \hat h = \arg\min_{h \in \mathcal H} \hat R(h)$$

- $n$: the number of training examples; $(x_i, y_i)$: the $i$-th example; $\hat R(h)$: the average loss on the training data.
- $\mathcal H$: the family of models we can choose from (e.g. all straight lines); $\hat h$: the model in that family with the smallest $\hat R$.

This is called **empirical risk minimization (ERM)**. Linear regression, logistic regression, neural networks: all are instances of ERM.

**Worked example:** house size (m²) and price (in units of 100k):

| $x$ | 50 | 60 | 70 | 80 | 90 |
|---|---|---|---|---|---|
| $y$ | 100 | 120 | 130 | 160 | 170 |

Model family: lines $h(x) = wx + b$. Loss: squared error. Three candidates:

| Candidate | Predictions | Errors | Empirical risk (MSE) |
|---|---|---|---|
| $h_1 = 2x$ | 100, 120, 140, 160, 180 | 0, 0, −10, 0, −10 | $(100 + 100)/5 = $ **40** |
| $h_2 = 1.8x + 12$ | 102, 120, 138, 156, 174 | −2, 0, −8, 4, −4 | $(4 + 0 + 64 + 16 + 16)/5 = $ **20** |
| $h^* = 1.8x + 10$ | 100, 118, 136, 154, 172 | 0, 2, −6, 6, −2 | **16** (the best in the family) |

ERM picks the line with the smallest risk among all lines in the family ($h^*$); this is exactly linear regression's OLS solution ([Linear regression](#dogrusal-regresyon)).

**ERM's big question:** is a model with small risk on the training data also small in true risk? If not, the difference is the **generalization gap**: $R(\hat h) - \hat R(\hat h)$. If the model family is very rich (polynomials passing through every point), the empirical risk drops to zero but the true risk can be large: overfitting ([Bias-variance](#bias-varyans)). When this gap is small is studied by [learning theory](#ogrenme-teorisi). In practice there are two remedies:

- **Regularized ERM:** $\hat R(h) + \lambda \cdot \text{complexity}(h)$. Ridge, Lasso, weight decay ([Regularization](#regularization)).
- **Validation:** estimating the true risk on data we haven't seen ([Cross-validation](#capraz-dogrulama)).

<!-- sim -->

## The loss decides what you predict

Fix an $x$ and let $Y$ have some distribution there. Which single number should we predict to make the expected loss smallest? The answer depends on the loss:

| Loss | Best prediction (Bayes-optimal) | Meaning |
|---|---|---|
| Squared error $(y - \hat y)^2$ | $\mathbb{E}[Y \mid x]$, the **mean** | Average delivery time |
| Absolute error $\lvert y - \hat y\rvert$ | The **median** | "Half the parcels arrive before this" |
| Quantile (pinball) loss, $\tau$ | The **$\tau$ percentile** | "90% of parcels arrive before this" |
| 0-1 loss (classification) | The **most likely class** | "Spam or not" |
| Log-loss (cross-entropy) | The **true probability** $P(Y = 1 \mid x)$ | "12% chance of default" |

**Example:** in a given neighborhood, delivery takes 10 minutes with probability 60%, 20 minutes with probability 25% and 100 minutes with probability 15% (traffic jams). A model trained with MSE predicts the mean, $0.6 \cdot 10 + 0.25 \cdot 20 + 0.15 \cdot 100 = $ **26 minutes**: a time almost no delivery actually takes. A model trained with MAE predicts the median, **10 minutes**. A 90% quantile loss gives a value close to **100 minutes**: "be ready for the worst case". Which is right? It depends on the question. The mean for courier planning, a high percentile for promises to customers ([Quantile regression](#quantile-conformal)).

## Surrogate losses: an optimizable stand-in

In classification what we really care about is the number of errors: the **0-1 loss**. But the 0-1 loss is a step function; its derivative is 0 almost everywhere, and gradient descent can't go anywhere with it. So a smooth, convex **surrogate** is used instead.

Let a model's score be $f(x)$ and the true class $y \in \{-1, +1\}$. The **margin** is $m = y \cdot f(x)$: positive means the right side, large means confident and right.

| Margin $m$ | −1 (confident and wrong) | 0 (undecided) | 0.5 | 1 | 2 (confident and right) |
|---|---|---|---|---|---|
| 0-1 loss | 1 | 1 | 0 | 0 | 0 |
| Logistic loss $\ln(1 + e^{-m})$ | 1.313 | 0.693 | 0.474 | 0.313 | 0.127 |
| Hinge loss $\max(0, 1 - m)$ | 2 | 1 | 0.5 | 0 | 0 |

- **Logistic loss** (logistic regression, neural networks): never exactly zero; it keeps widening the margin even on the right side. It gives probability estimates.
- **Hinge loss** (SVM): zero once the margin passes 1; it cares about examples near the boundary or on the wrong side. It doesn't give probabilities.

Both lie above the 0-1 loss, are convex, and shrinking them also shrinks the 0-1 error. Details on deep learning losses: [Activation and loss](#aktivasyon-loss).

## What is the "loss" in unsupervised and self-supervised learning?

Without labels there is still a goal; it's just built from the data:

- **k-means:** the sum of squared distances from each point to its cluster center (inertia) ([Clustering](#kmeans)).
- **PCA / autoencoders:** the error of compressing the data and rebuilding it ([Autoencoder](#autoencoder)).
- **Density estimation (Gaussian mixtures, language models):** the negative log-likelihood of the data.
- **Self-supervised:** the cross-entropy of a hidden word, the next token or a cropped part of an image.

In reinforcement learning the goal isn't a loss but the **expected total reward** to be maximized; in practice it too is turned into a loss and optimized with gradients ([Reinforcement learning](#rl)).

## Python

```python
import numpy as np
from sklearn.linear_model import LinearRegression, HuberRegressor, QuantileRegressor

x = np.array([50, 60, 70, 80, 90]).reshape(-1, 1); y = np.array([100, 120, 130, 160, 170])

# Empirical risk by hand
for w, b in [(2, 0), (1.8, 12), (1.8, 10)]:
    print(w, b, np.mean((y - (w * x[:, 0] + b)) ** 2))    # 40, 20, 16

# ERM = OLS
ols = LinearRegression().fit(x, y); ols.coef_, ols.intercept_   # (1.8, 10)

# Same family, different loss → different model
HuberRegressor().fit(x, y)                                  # robust to outliers
QuantileRegressor(quantile=0.9, alpha=0).fit(x, y)          # the 90th percentile line

# What the loss predicts: delivery times at a single x
t = np.repeat([10, 20, 100], [60, 25, 15])
t.mean(), np.median(t), np.quantile(t, 0.9)                 # 26, 10, 100

# Surrogate losses
m = np.array([-1, 0, 0.5, 1, 2])
np.log1p(np.exp(-m)).round(3), np.maximum(0, 1 - m)         # logistic, hinge
```

## Common mistakes

- **Leaving the loss at its default:** if the business question is about "the worst case" or "a probability", MSE or accuracy may be the wrong target.
- **Taking the training loss as the measure of success:** low empirical risk doesn't mean low true risk; look at validation data.
- **Confusing the optimized loss with the reported metric:** the model is trained with log-loss, the business looks at precision@k. Link the two deliberately (threshold choice, calibration).
- **Choosing the wrong paradigm:** training a supervised model on only 500 labeled examples when you have 50,000 unlabeled ones too; semi-supervised learning or self-supervised pretraining can make a big difference ([Semi-supervised learning](#semi-supervised)).
- **Taking an unsupervised result as "the right answer":** clustering always gives an answer; you need domain knowledge to test whether it means anything.

## Test yourself

<details><summary><b>1. Data: $(1, 2)$, $(2, 3)$, $(3, 7)$. What is the empirical risk of the line $h(x) = 2x$ under MSE and MAE?</b></summary>

Predictions 2, 4, 6; errors 0, −1, 1. MSE $= (0 + 1 + 1)/3 = $ **0.667**. MAE $= (0 + 1 + 1)/3 = $ **0.667**.
</details>

<details><summary><b>2. For some x the target values are 3, 4, 5, 6, 50. What would models trained with MSE and MAE (if unlimitedly flexible) predict at this x?</b></summary>

MSE: the mean, $(3 + 4 + 5 + 6 + 50)/5 = $ **13.6**. MAE: the median, **5**.
</details>

<details><summary><b>3. What are the logistic loss and the hinge loss for an example with margin $m = -2$? Which penalizes it more?</b></summary>

Logistic: $\ln(1 + e^{2}) = \ln(8.39) = $ **2.13**. Hinge: $\max(0, 1 + 2) = $ **3**. Hinge penalizes more; both grow roughly linearly for large negative margins.
</details>

<details><summary><b>4. An email service receives millions of emails every day, but only a few thousand are labeled spam/not spam. Which paradigms would you consider?</b></summary>

**Semi-supervised** learning (a little labeled data + lots of unlabeled data; e.g. using the model's confident predictions as pseudo-labels) and **self-supervised pretraining** (training a language model on unlabeled emails and fine-tuning it on the small labeled set). **Active learning** can be added to make labeling efficient.
</details>

<details><summary><b>5. When is the claim "zero error on the training data, so the true error is near zero too" wrong?</b></summary>

When the model family is very rich relative to the data: the model can memorize the training examples (noise included). The empirical risk is zero, but the generalization gap is large. You can only tell by measuring on unseen data (validation, cross-validation).
</details>

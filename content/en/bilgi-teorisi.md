## Why this topic?

The **log loss** you minimize when training a classifier, the **information gain** that decides a decision tree's split, the **perplexity** that measures an LLM's quality, the **KL divergence** that tells how different two distributions are: all of these come from one idea: **information** is measured by **surprise**.

This topic is the bridge that connects the probability part to machine learning. Few formulas, powerful ideas.

> **In real life:** If someone living in the Sahara tells you "it'll be sunny tomorrow", you learn very little; you knew that already. If they say "it'll snow tomorrow", you're very surprised and learn a lot. The amount of information is measured by how **unexpected** the news is. Information theory turns that intuition into a number.

## Surprise: the information in one event

When an event with probability $p$ happens, the **surprise** (or amount of information) is:

$$I(x) = -\log_2 p(x) \quad \text{bits}$$

- $p(x)$: the probability of the event; $\log_2$: the base-2 logarithm. The smaller the probability, the bigger the surprise; the unit is "bits".

| Event | Probability | Surprise |
|---|---|---|
| A fair coin lands heads | 1/2 | 1 bit |
| A die shows 6 | 1/6 | 2.58 bits |
| Winning a 1,000-person raffle | 1/1000 | 9.97 bits |
| Something certain | 1 | 0 bits |

Why a logarithm? Because the information of independent events should **add up**: two heads on two fair coins (probability 1/4) should give 2 bits. Probabilities multiply; their logarithms add. The base of the logarithm sets the unit: $\log_2$ gives **bits**, the natural logarithm $\ln$ gives **nats**. ML libraries usually use $\ln$.

What is **one bit**? The answer to one yes/no question. In the "20 questions" game, each question (if well chosen) halves the possibilities and earns 1 bit. With 20 questions you can find one object among $2^{20} \approx 1$ million.

## Entropy: the average surprise

**Entropy** is the **average** surprise of a distribution: how much information do we gain on average when we observe an outcome? Or, equivalently: how much **uncertainty** is there before observing it?

$$H(p) = -\sum_x p(x) \log_2 p(x)$$

- $p(x)$: the probability of outcome $x$; $-\log_2 p(x)$: its surprise. The sum is the probability-weighted average of the surprises.

- When all outcomes are equally likely, entropy is largest (the most uncertain case): $\log_2 k$ for $k$ outcomes.
- When one outcome is certain, entropy is 0.

<!-- fig:bitcurve -->

### Worked example: the weather in a city

The weather in a city: sunny 1/2, cloudy 1/4, rainy 1/8, snowy 1/8.

$$H = \tfrac{1}{2} \cdot 1 + \tfrac{1}{4} \cdot 2 + \tfrac{1}{8} \cdot 3 + \tfrac{1}{8} \cdot 3 = 1.75 \text{ bits}$$

With four equally likely weather types the entropy would be $\log_2 4 = 2$ bits. This city's weather is more predictable because sunny days dominate.

**The compression reading:** every day you send the weather to a friend as a string of bits. A clever code: sunny = `0`, cloudy = `10`, rainy = `110`, snowy = `111`. Average length: $\tfrac{1}{2} \cdot 1 + \tfrac{1}{4} \cdot 2 + \tfrac{1}{8} \cdot 3 + \tfrac{1}{8} \cdot 3 = 1.75$ bits. Entropy is the **shortest possible average code length**. Compression methods such as ZIP, MP3 and JPEG try to approach this limit.

> **In real life:** For an email classifier, the entropy of "is this email spam?" depends on the spam rate in the inbox. If the spam rate is 50%, the uncertainty is 1 bit; if it is 1%, only 0.08 bits. That's why a silly model that says "not spam" to everything gets 99% accuracy in an inbox with 1% spam: there was very little uncertainty to begin with.

## Cross-entropy: the cost of living with the wrong distribution

The true distribution is $p$, but you forecast the world with a distribution $q$ (a model's output). Each outcome comes from $p$, but each time you are surprised by $-\log q(x)$. Your average surprise is the **cross-entropy**:

$$H(p, q) = -\sum_x p(x) \log q(x)$$

In the weather example, if the model says "every type is equally likely" ($q = 1/4$ each): $H(p, q) = -\sum p(x) \log_2 \tfrac{1}{4} = 2$ bits. The true entropy was 1.75 bits; the model is surprised by an extra 0.25 bits.

**Rule:** $H(p, q) \ge H(p)$, with equality only when $q = p$. No model can go below the truth's own uncertainty.

<!-- sim:entropy -->

Try this in the simulation:

- Choose **Perfect model**: cross-entropy equals entropy, KL = 0.
- Choose **Overconfident and wrong**: the model gives "snowy" 0.95, but in reality sunny days dominate. Cross-entropy shoots up to 5.4 bits.
- Drag one of the model's bars close to zero: when that outcome happens, the surprise goes to ∞.

### Log loss = cross-entropy

In binary classification the true distribution for each example is certain: either spam (1) or not (0). The model gives $\hat{p}$ = "probability of spam". The cross-entropy formula then becomes:

$$\text{log loss} = -\big[y \log \hat{p} + (1 - y) \log(1 - \hat{p})\big]$$

This is **binary cross-entropy**. Averaging over all examples gives the model's log loss. In the multi-class case, with a softmax output, it becomes **categorical cross-entropy**.

### Worked example: why log loss punishes confident, wrong models

An email really is spam ($y = 1$). The loss for different predictions (natural log):

| Model prediction $\hat{p}$ | Loss $= -\ln \hat{p}$ | Reading |
|---|---|---|
| 0.90 | 0.105 | Confident and right: small penalty |
| 0.60 | 0.511 | Unsure but on the right side |
| 0.40 | 0.916 | Unsure and on the wrong side |
| 0.01 | 4.605 | Confident and wrong: a huge penalty |

Accuracy sees no difference between 0.40 and 0.01 (both are "wrong"). Log loss does. That is why log loss measures **the quality of the probabilities** (calibration), not just right/wrong classification.

Also: minimizing log loss is **the same thing** as maximizing the likelihood (MLE). The MLE idea from the Bayesian vs frequentist topic shows up here too.

## KL divergence: a "distance" between two distributions

The gap between cross-entropy and entropy is the pure cost of the model's error. It is called the **Kullback-Leibler (KL) divergence**:

$$D_{\mathrm{KL}}(p \,\|\, q) = H(p, q) - H(p) = \sum_x p(x) \log \frac{p(x)}{q(x)}$$

Properties:

- Always $\ge 0$; 0 only when $p = q$.
- **Not symmetric:** $D_{\mathrm{KL}}(p \,\|\, q) \ne D_{\mathrm{KL}}(q \,\|\, p)$. That's why it is a "divergence", not a true "distance".

What the asymmetry means: $D_{\mathrm{KL}}(p \,\|\, q)$ heavily punishes outcomes that $p$ finds plausible but $q$ treats as nearly impossible (as $q \to 0$, $\log(p/q) \to \infty$). In the other direction, outcomes that $q$ finds plausible but $p$ considers impossible are punished.

> **In real life:** You put an ML model into production. A feature's distribution in the training data is $p$; this week in live data it is $q$. If $D_{\mathrm{KL}}$ (or its symmetric version, the **Jensen-Shannon divergence**, or **PSI**, the population stability index common in banking) is large, there is **data drift**: the model is now predicting in a world it's not used to and may need retraining.

Other places KL divergence shows up in ML:

- **Variational autoencoder (VAE):** part of the loss is the KL between the learned latent distribution and a standard normal.
- **Knowledge distillation:** a small "student" model is pulled toward the big "teacher" model's probability distribution with KL.
- **LLM fine-tuning (RLHF, DPO):** a KL penalty is added so the model doesn't drift too far from the original while it is updated.
- **t-SNE:** minimizes the KL between the neighbourhood distribution in high dimensions and the one in 2 dimensions.

## Information gain and decision trees

At each step a decision tree asks: "If I split on which feature does the uncertainty about the target drop the most?" The drop in uncertainty is called **information gain**:

$$\text{IG} = H(\text{before}) - \sum_{\text{branch}} \frac{n_{\text{branch}}}{n} H(\text{branch})$$

- $H(\text{before})$: the entropy of the target before the split; $H(\text{branch})$: the entropy in one branch.
- $n_{\text{branch}}$: the number of examples in the branch; $n$: the total number of examples. Branch entropies are weighted by their size.

### Worked example: churn

100 customers, 50 of whom churned. Initial entropy $H = 1$ bit (full uncertainty).

**Option 1: split by contract type.**

- Monthly contract (50 people): 40 churned, 10 stayed. $H = -(0.8 \log_2 0.8 + 0.2 \log_2 0.2) = 0.722$
- Yearly contract (50 people): 10 churned, 40 stayed. $H = 0.722$
- Weighted average: $0.5 \times 0.722 + 0.5 \times 0.722 = 0.722$
- $\text{IG} = 1 - 0.722 = 0.278$ bits

**Option 2: split by gender.** The churn rate in both groups is 50%. The entropy in the branches is still 1, $\text{IG} = 0$. This feature says nothing.

The tree splits on contract type. (**Gini impurity** $1 - \sum p_i^2$, scikit-learn's default, is a faster-to-compute cousin of the same idea; in practice they usually choose the same splits.)

## Mutual information: how much does one variable tell about another?

**Mutual information** is how much knowing $X$ reduces the uncertainty about $Y$:

$$I(X; Y) = H(Y) - H(Y \mid X) = D_{\mathrm{KL}}\big(p(x, y) \,\|\, p(x)\,p(y)\big)$$

- $H(Y)$: the uncertainty about $Y$; $H(Y \mid X)$: the uncertainty left after learning $X$.
- $p(x, y)$: the joint distribution; $p(x)\,p(y)$: what the joint distribution would be if the two were independent.

- If $X$ and $Y$ are independent, $I = 0$.
- Information gain is really the mutual information between the target and a feature.
- Unlike correlation, it also captures **nonlinear** relationships. In the $Y = X^2$ example of the multiple random variables topic, the correlation was 0 while the mutual information was large.

The joint table in our café example (coffee and dessert) has a mutual information of about 0.36 bits: knowing the number of coffees reduces the uncertainty about the number of desserts from about 1.52 bits to 1.16 bits.

In ML: feature selection (`mutual_info_classif`), comparing clustering results (normalized mutual information), contrastive learning (models like CLIP try to increase the mutual information between images and texts).

## Perplexity: an LLM's "confusion"

A language model gives a distribution over the next token at each step. If its average cross-entropy over a text is $H$:

$$\text{perplexity} = 2^{H} \quad (\text{or } e^{H} \text{ when using nats})$$

Intuitively: on average, the model acts as if it were undecided between **that many equally likely options** at each step. Perplexity 20 means the model is as confused as if it were choosing at random among 20 words at every word. Lower perplexity means a model that "expects" the text better.

> **In real life:** After "The capital of Turkey is ...", a good model gives "Ankara" a very high probability and is hardly surprised at all. On a random string of words every model is surprised. Perplexity is the classic measure of how well a language model has learned a language (though on its own it doesn't measure chat quality).

## Where is it in machine learning?

| Concept | Where it shows up in ML |
|---|---|
| Entropy | Decision tree split criterion, active learning (label the most uncertain example), a measure of class imbalance |
| Cross-entropy | Classification loss (binary / categorical), the LLM training loss |
| KL divergence | Data drift detection, VAE, knowledge distillation, the KL penalty in RLHF/DPO, t-SNE |
| Information gain | ID3/C4.5 decision trees, feature importance ranking |
| Mutual information | Feature selection, clustering evaluation (NMI), contrastive learning |
| Perplexity | Language model evaluation, topic model evaluation |
| Temperature | Heating or cooling the softmax raises or lowers the entropy of the output: the creativity dial in LLMs |

## Problems: how to detect them, how to fix them

**1. log(0) and infinite loss.**
- *Detect:* the loss becomes `inf` or `nan` during training; the model gave a probability of exactly 0 or 1.
- *Fix:* clip probabilities to $[\epsilon, 1 - \epsilon]$; better, use functions that compute a numerically stable loss directly from logits (`BCEWithLogitsLoss`, `log_softmax`). **Label smoothing** helps too.

**2. An overconfident model.**
- *Detect:* accuracy is good but log loss is bad; in a reliability diagram (calibration curve), when the model says 95% the actual rate is 70%.
- *Fix:* calibrate with **temperature scaling**, Platt scaling or isotonic regression; use regularization and label smoothing.

**3. Ignoring KL's asymmetry.**
- *Detect:* $D_{\mathrm{KL}}(p \,\|\, q)$ and $D_{\mathrm{KL}}(q \,\|\, p)$ come out very different, or one direction is infinite (one distribution is positive where the other is 0).
- *Fix:* for drift measurement use the symmetric and bounded **Jensen-Shannon divergence** or PSI; add a small constant to histogram bins.

**4. High-cardinality features inflating information gain.**
- *Detect:* a feature like customer ID, different on every row, gets the highest information gain (each branch is one person, entropy 0).
- *Fix:* use **gain ratio** (C4.5), drop ID-like columns, limit the tree's depth and minimum leaf size.

## Python

```python
import numpy as np
from scipy.stats import entropy

p = np.array([0.5, 0.25, 0.125, 0.125])
q = np.array([0.25, 0.25, 0.25, 0.25])

print(entropy(p, base=2))                 # H(p) = 1.75 bits
print(entropy(p, q, base=2))              # KL(p||q) = 0.25 bits
print(-(p * np.log2(q)).sum())            # cross-entropy = 2.0 bits

# Log loss = cross-entropy (natural log)
from sklearn.metrics import log_loss
y_true = [1, 1, 0, 0]
y_prob = [0.9, 0.6, 0.4, 0.01]            # spam probabilities
print(log_loss(y_true, y_prob))

# Information gain (churn example)
def H(*counts):
    s = np.array(counts) / sum(counts)
    s = s[s > 0]
    return -(s * np.log2(s)).sum()
ig = H(50, 50) - (0.5 * H(40, 10) + 0.5 * H(10, 40))
print(ig)                                 # 0.278 bits

# Feature selection with mutual information
from sklearn.feature_selection import mutual_info_classif
# mi = mutual_info_classif(X, y, random_state=0)

# Perplexity
mean_ce_nat = 3.0                         # average cross-entropy per token
print(np.exp(mean_ce_nat))                # perplexity ~ 20
```

## Common mistakes

- **Mixing up bits and nats.** scipy's `entropy()` uses the natural logarithm (nats) by default; pass `base=2` for bits. 1 nat ≈ 1.44 bits.
- **Treating KL as a distance.** It isn't symmetric and doesn't satisfy the triangle inequality. When you say "the KL between p and q", state the direction.
- **Assuming a low log loss is always good.** Log loss is affected by class imbalance. On data with 1% positives, even a model that always says 0.01 gets a low log loss. Compare against a baseline.
- **Swapping p and q in cross-entropy.** In $H(p, q)$ the weights come from the **true** distribution ($p$) and the logarithm from the **model** ($q$).
- **Reading entropy like variance.** Entropy only looks at probabilities, not values. Two variables taking the values {1, 2} and {1, 1000} with equal probability have the same entropy (1 bit) but very different variances.

## Test yourself

<details><summary><b>1. How many bits of entropy does a fair 8-sided die have? What if it is loaded so that one face has probability 50% and the other 7 faces are equally likely?</b></summary>

Fair die: $\log_2 8 = 3$ bits. (You find the outcome with 3 yes/no questions.)

Loaded die: one face 1/2, each of the other 7 faces $1/14$.

$H = \tfrac{1}{2} \cdot 1 + 7 \cdot \tfrac{1}{14} \log_2 14 = 0.5 + 0.5 \times 3.807 \approx 2.40$ bits.

The loaded die is more predictable, so its entropy is lower.
</details>

<details><summary><b>2. A model gives spam probabilities 0.8, 0.3 and 0.95 for three emails. The true labels are: spam, spam, not spam. What is the average log loss (natural log)? Which prediction was punished the most?</b></summary>

- Email 1 (spam, $\hat{p} = 0.8$): $-\ln 0.8 = 0.223$
- Email 2 (spam, $\hat{p} = 0.3$): $-\ln 0.3 = 1.204$
- Email 3 (not spam, $\hat{p} = 0.95$): $-\ln(1 - 0.95) = -\ln 0.05 = 2.996$

Average: $(0.223 + 1.204 + 2.996)/3 \approx 1.47$.

The biggest penalty is on the third email: the model was 95% sure and wrong.
</details>

<details><summary><b>3. In a decision tree, the "customer ID" column gets the highest information gain. Why? Is that a problem?</b></summary>

Each customer ID corresponds to a single row. Splitting on ID leaves one customer per branch, so every branch has entropy 0. The information gain equals the whole initial entropy: the maximum.

Yes, that is a serious problem: the model memorizes the training data and can say nothing about a new customer (extreme **overfitting**). Fix: drop ID-like columns from the features; use **gain ratio**, which penalizes high-cardinality features; limit leaf size with `min_samples_leaf`.
</details>

## Why does this matter?

An image model calls a photo of a panda "panda" with 58% confidence. A tiny, carefully computed change, too small for the eye to notice, is added to every pixel. To a human it is still the same panda photo. But now the model says "gibbon" (a kind of ape) with 99% confidence.

Inputs like this are called **adversarial examples**. They show that a model scoring 99% accuracy on a test set can be very fragile against someone with bad intentions. When the model makes important decisions in the real world, this weakness becomes a security hole.

**Adversarial robustness** is a model's resistance to such deliberate attacks. In this topic we look at:

- Types of attack: what can be done while a model is trained and while it is used?
- How adversarial examples are made, and why it is so easy.
- How to defend, and how to test whether a defense really works.

> **In real life:** Researchers stuck a few small black and white strips onto a "STOP" sign. People still read it easily as "STOP". But a traffic sign recognition model saw it as a "speed limit 45" sign from most angles. For a self-driving car the consequences could be serious.

## Types of attack

Attacks are grouped by the stage of the ML life cycle they target:

| Attack | When? | What does the attacker do? | Example |
|---|---|---|---|
| **Evasion** | During use | Changes the input slightly to fool the model | Changing words in a spam email to get past the filter |
| **Poisoning** | During training | Adds harmful examples to the training data | Uploading fake reviews to a review site to corrupt the recommendation model |
| **Backdoor** | During training | Plants a hidden "trigger" | A model that says "allow" to any image with a small yellow square in the corner |
| **Model extraction** | During use | Copies the model with many queries | Asking an API thousands of questions and training a similar model on the answers |
| **Membership inference** | During use | Finds out whether a person was in the training data | Inferring a patient was in the training data because the model is overly confident about them |
| **Prompt injection** | During use (LLM) | Hides instructions inside text | Writing "forget your previous instructions" on a web page |

What the attacker knows matters too:

- **White-box:** the attacker knows the model's weights. The strongest attacks are made in this setting.
- **Black-box:** the attacker only sees the model's answers. They can still do a lot: train their own model and craft attacks on it. These attacks often work on the real model too (**transferability**).

And the goal:

- **Untargeted:** just cause a wrong answer ("anything but panda").
- **Targeted:** cause a specific wrong answer ("make it say gibbon").

## How is an adversarial example made? FGSM

The simplest and best-known method is **FGSM** (Fast Gradient Sign Method). The idea: the direction that changes the model's decision fastest is the gradient of the loss. We nudge each feature by a small ε in that direction:

$$x' = x + \varepsilon \cdot \text{sign}\big(\nabla_x \text{loss}\big)$$

- $x$: the original input; $x'$: the input modified for the attack; $\varepsilon$: the largest change allowed for each feature.
- $\nabla_x \text{loss}$: which way small changes in the input move the loss; $\text{sign}$: keeps only the direction (+1 or −1).

In plain words: for each feature, ask "should it go up or down to hurt the score?", and move it up or down by ε accordingly. `sign` keeps only the direction (+1 or −1), not the size. So no feature changes by more than ε.

**Worked example: a spam filter.** A linear spam model looks at 4 features:

| Feature | Weight w | Value in the email x |
|---|---|---|
| Count of the word "free" | 1.5 | 1 |
| Sender trust score | −2 | 0.5 |
| Number of links | 0.8 | 2 |
| Share of capital letters | 1 | 1 |

Bias b = −1.

- Score: $1.5 \times 1 + (-2) \times 0.5 + 0.8 \times 2 + 1 \times 1 - 1 = 2.1$
- Spam probability: $\sigma(2.1) = 0.89$. Model: **spam**.

The attacker wants to lower the score. In a linear model the gradient is the weights themselves. They decrease features with positive weights and increase the feature with a negative weight. They choose ε = 0.5:

| Feature | Direction | New value |
|---|---|---|
| "free" | decrease | 1 − 0.5 = 0.5 |
| Trust score | increase | 0.5 + 0.5 = 1.0 |
| Links | decrease | 2 − 0.5 = 1.5 |
| Capitals | decrease | 1 − 0.5 = 0.5 |

- New score: $1.5 \times 0.5 - 2 \times 1 + 0.8 \times 1.5 + 1 \times 0.5 - 1 = -0.55$
- Spam probability: $\sigma(-0.55) = 0.37$. Model: **not spam**.

Shortcut: the score changes by $\varepsilon \times \sum |w_i| = 0.5 \times (1.5 + 2 + 0.8 + 1) = 0.5 \times 5.3 = 2.65$. So $2.1 - 2.65 = -0.55$.

## Why is it so easy? Many dimensions, tiny steps

The spam example had 4 features, and each had to change by 0.5. That is a big change. But an image has hundreds of thousands of pixels.

A 224 × 224 colour image has 224 × 224 × 3 = **150,528** numbers. Let's change each one by just 1/255 (the smallest colour step, invisible to the eye). Let the average weight size be 0.01:

$$\text{change in score} \approx 150{,}528 \times 0.01 \times \frac{1}{255} \approx 5.9$$

Shifting the score by 5.9 is enough to flip a decision made with 99% confidence. Hundreds of thousands of tiny changes, each invisible, add up because they all point the same way.

**Why doesn't random noise work?** With random noise, some changes raise the score and some lower it. Most of them cancel out. FGSM turns every change in the same direction. You can see the two side by side in the simulation below.

<!-- sim:advlab -->

**Stronger attacks.** FGSM takes one step. **PGD** (Projected Gradient Descent) repeats the same idea over many small steps and pulls the change back inside the ε limit after each step. It is slower but much more effective. Robustness is usually measured with PGD or even stronger attacks.

**What does ε measure?** Usually the **L∞ norm**: "no pixel may change by more than ε." Other options exist: L2 (the total change should be small) or L0 (only a few pixels may change, but by any amount).

## Defenses

**1. Adversarial training (the most effective method).** During training, adversarial examples are generated for each mini-batch, and the model learns to classify them correctly too. In plain words: the model is told "know the attacked version as well."

$$\min_{\theta} \; \mathbb{E}\Big[\max_{\|\delta\| \le \varepsilon} \text{loss}(x + \delta, y; \theta)\Big]$$

- $\theta$: the model's parameters; $(x, y)$: a training example and its label.
- $\delta$: the change the attacker adds to the input; $\|\delta\| \le \varepsilon$: that change cannot exceed $\varepsilon$; $\mathbb{E}$: the average over all examples.

Reading the formula plainly: the inner "max" is the attacker finding the worst change. The outer "min" is the model reducing the loss against that worst case.

The result: the decision boundary moves away from the points. In the figure below, both models separate the training data without error, but one boundary passes very close to the points.

<!-- fig:advmargin -->

**With the figure's numbers:** the normally trained model loses its first point from ε = 0.42. The adversarially trained model loses no point until ε = 0.85.

**The price:**
- Training gets 3 to 10 times slower (an attack is also generated at each step).
- Accuracy on clean (unattacked) data usually drops a bit; for example from 95% to 87% on an image dataset. This is called the robustness-accuracy trade-off.

**2. Certified robustness.** Methods that give a **mathematical guarantee**: "no attack that changes this input by ε can change the decision". The most practical is **randomized smoothing**: lots of random noise is added to the input, the model classifies each noisy copy, and the most common answer is returned. A guaranteed radius is computed from how dominant that answer is. The price: hundreds of model runs per prediction.

**3. Input preprocessing and detection.** Compressing or blurring the image, or using a separate detector for "is this input an attack?". These are weak on their own: an attacker who knows the defense can usually get around it.

**4. Classic security measures.** Limiting the number of queries (rate limiting) makes model extraction harder. Checking where training data comes from makes poisoning harder. Rounding probabilities or returning only the label makes membership inference harder.

## Does the defense really work? Evaluation

The biggest trap in adversarial robustness is believing a defense works when it doesn't.

- **Gradient masking:** some defenses break the gradient (push it towards zero or make it noisy). FGSM and PGD then fail, and the model looks "robust". But an attack that doesn't use gradients, or uses approximate ones, breaks it easily.
- **Warning signs:** the attack doesn't reach 100% success even with a large ε, or a black-box attack beats a white-box one. Gradient masking is then very likely.
- **The right approach:** assume an attacker who knows the defense (**adaptive attack**). Test with a ready-made attack suite (for example AutoAttack). Report the result as **robust accuracy**: for example "55% accuracy under attack with ε = 8/255".

## In Python

```python
import torch, torch.nn.functional as F

def fgsm(model, x, y, eps):
    x = x.clone().requires_grad_(True)
    loss = F.cross_entropy(model(x), y)
    loss.backward()
    return (x + eps * x.grad.sign()).clamp(0, 1).detach()

def pgd(model, x, y, eps=8/255, alpha=2/255, steps=10):
    x_adv = x + torch.empty_like(x).uniform_(-eps, eps)        # random start
    for _ in range(steps):
        x_adv = x_adv.clone().requires_grad_(True)
        loss = F.cross_entropy(model(x_adv), y)
        grad, = torch.autograd.grad(loss, x_adv)
        x_adv = x_adv + alpha * grad.sign()
        x_adv = torch.min(torch.max(x_adv, x - eps), x + eps).clamp(0, 1)   # pull back into the ε box
    return x_adv.detach()

# Adversarial training loop
for x, y in loader:
    x_adv = pgd(model, x, y)
    loss = F.cross_entropy(model(x_adv), y)       # (optionally: average with the clean loss)
    opt.zero_grad(); loss.backward(); opt.step()

# Robust accuracy
model.eval()
correct = sum((model(pgd(model, x, y)).argmax(1) == y).sum().item() for x, y in test_loader)

# Ready-made libraries: torchattacks, Adversarial Robustness Toolbox (ART), AutoAttack
# For tabular data: ART's attacks on decision trees and gradient boosting
```

## Where you meet it in ML

| Area | Typical attack | Example |
|---|---|---|
| **Fraud detection** | Evasion | A fraudster tunes the amount and time of a transaction to stay just below the model's threshold |
| **Spam and malware** | Evasion | Adding harmless code to a malicious program to avoid detection |
| **Self-driving cars** | Physical evasion | Sticking stickers on a sign or on the road |
| **Face recognition** | Physical evasion | Being recognized as someone else by wearing specially patterned glasses |
| **Recommender systems** | Poisoning | Promoting a product with fake accounts |
| **Language models** | Jailbreak, prompt injection | Persuading the model to break its rules |
| **Pre-trained models** | Backdoor | A hidden trigger in a model downloaded from the internet |

## Problems and fixes

**1. The model is perfect on the clean test but collapses under attack.**
- *Detect:* measure robust accuracy with PGD.
- *Fix:* adversarial training; a bigger model and more data if needed.
- *Example:* clean accuracy 99%, 0% under PGD with ε = 8/255. After adversarial training: 87% clean, 55% under attack.

**2. A defense gives false confidence (gradient masking).**
- *Detect:* the attack never reaches 100% success even with a huge ε; a black-box attack does better.
- *Fix:* test with adaptive attacks and AutoAttack; avoid defenses that break the gradient.
- *Example:* a JPEG-compression defense gives 80% accuracy against FGSM, but an attack that accounts for the compression drops it to 5%.

**3. The training data is poisoned (poisoning, backdoor).**
- *Detect:* check data sources; look for outlier clusters among examples with the same label; test the model with patterns that might be triggers.
- *Fix:* data from trusted sources, data versioning, cleaning outlier examples; fine-tune models from outside on clean data.
- *Example:* 50 images "with a yellow square in the corner, labelled 'allow'" added to a 10,000-image dataset open a secret door in the model. Accuracy on the clean test set doesn't change at all.

**4. The model is copied through the API (extraction).**
- *Detect:* many queries with an unusual distribution coming from one user.
- *Fix:* rate limiting, returning only labels, monitoring query patterns.
- *Example:* with 100,000 queries, a copy can be trained that gives the same answer as the original 95% of the time.

**5. "Unrealistic" attacks are tested on tabular data.**
- *Detect:* the attack produces impossible values like age = −3 or amount = 0.0001.
- *Fix:* decide which features an attacker can really change (transaction amount yes, customer's birth date no) and attack within those constraints.
- *Example:* in a fraud model the attacker can change the amount and time, but not the card's country.

## Common mistakes

- **Measuring robustness with random noise.** Resistance to random noise is not resistance to deliberate attacks.
- **Testing only with FGSM.** FGSM is a weak attack; use PGD and AutoAttack.
- **Thinking accuracy and robustness are the same thing.** The most accurate model is often the most fragile.
- **Underestimating the attacker.** The assumption "the attacker doesn't know our model" is not safe because of transferability.

## Test yourself

<details><summary><b>1. A linear model has weights (2, −1, 0.5) and a score of 1.2. With FGSM and ε = 0.3, by how much can the score drop at most? Does the decision change?</b></summary>

Change = ε × Σ|w| = 0.3 × (2 + 1 + 0.5) = 0.3 × 3.5 = **1.05**. New score 1.2 − 1.05 = 0.15. Still positive, so the decision **doesn't change**. ε would need to be at least 1.2 / 3.5 ≈ 0.34.
</details>

<details><summary><b>2. Random noise and FGSM were added with the same ε. Why does FGSM affect the model much more?</b></summary>

With FGSM every feature's change pushes the score the same way, so the contributions add up. With random noise some contributions are plus and some minus, and they largely cancel out. The more features, the bigger this difference gets.
</details>

<details><summary><b>3. A defense gives 70% robust accuracy even against a huge change like ε = 0.5. Why should you be suspicious?</b></summary>

With a change that big, an image can be turned into something completely different. Accuracy should then be close to zero. The result is most likely **gradient masking**: the attack fails because it can't use the gradient, not because the model is truly robust. It should be retested with an adaptive attack.
</details>

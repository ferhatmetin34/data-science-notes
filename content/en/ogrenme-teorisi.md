## Why this topic exists

You trained a model on 1,000 examples and the training error is 3%. Why should we believe it will make about 3% errors on new data too? We are generalizing from a finite sample to a world we've never seen. **Statistical learning theory** answers mathematically when this is trustworthy:

- How large can the difference between observed and true error (the **generalization gap**) be?
- What does this difference depend on? On the amount of data and on **how flexible** the model is.
- How many examples are needed to reach a target accuracy?

Most results are loose upper bounds and aren't used directly as numbers in practice. But the intuitions they give are useful every day: why trying 1,000 models on the same validation set is dangerous, why complex models need more data, why a test set is used once.

> **In real life:** in Kaggle competitions participants make hundreds of attempts guided by the public leaderboard. When the competition ends and results are computed on the hidden test set, the ranking often changes a lot and those at the top fall ("leaderboard shake-up"). The reason is this page's subject: trying many models on the same data means picking the model that looks good on that data by chance.

## For a single model: Hoeffding's inequality

We evaluated a model on $n$ test examples that played no part in training. The observed error is $\hat R$, the true error $R$. Hoeffding's inequality:

$$P\big(|R - \hat R| > \varepsilon\big) \le 2 e^{-2 n \varepsilon^2}$$

**Example:** $n = 1{,}000$, $\varepsilon = 0.05$: $2 e^{-2 \cdot 1000 \cdot 0.0025} = 2 e^{-5} = $ **0.013**. So with probability at least 98.7%, the observed and true errors are within 5 points of each other.

Turned around, the number of examples needed for precision $\pm\varepsilon$ with confidence $1 - \delta$:

$$n \ge \frac{\ln(2/\delta)}{2\varepsilon^2}$$

$\varepsilon = 0.02$, $\delta = 0.05$: $n \ge \ln 40 / 0.0008 = 3.69 / 0.0008 \approx$ **4,611** test examples.

This bound holds for **a single, pre-chosen** model. The trouble starts when we choose the model by looking at the same data.

## Many models: the union bound

We want observed and true errors to be close for **all** $|\mathcal H|$ candidate models (since we'll pick whichever looks best). Adding up each one's chance of being off:

$$P\big(\exists h \in \mathcal H: |R(h) - \hat R(h)| > \varepsilon\big) \le 2|\mathcal H| e^{-2n\varepsilon^2} \quad\Rightarrow\quad \varepsilon = \sqrt{\frac{\ln|\mathcal H| + \ln(2/\delta)}{2n}}$$

The guaranteed precision for $n = 1{,}000$, $\delta = 0.05$:

| Number of models tried $\lvert\mathcal H\rvert$ | 1 | 1,000 | 1,000,000 |
|---|---|---|---|
| $\varepsilon$ | ±4.3 points | ±7.3 points | ±9.4 points |

If you tried 1,000 hyperparameter combinations on the same validation set, the best one's validation score may overstate its true performance by up to 7.3 points rather than 4.3. This is the same thing as the [multiple testing](#coklu-test) problem. The practical consequence: choose hyperparameters on a validation set, and measure final performance once on a **never-touched** test set ([Cross-validation](#capraz-dogrulama)).

The good news: the number of models enters as $\ln|\mathcal H|$. 1,000 times more models raise the data needed not 1,000-fold but by $\ln 1000 \approx 7$ units.

## PAC learning

**Probably Approximately Correct:** a learning method PAC-learns if, given enough data, it finds **with high probability** ($1 - \delta$) a model that is **approximately correct** (error at most $\varepsilon$). Not "exactly correct" (finite data), and not "always" (an unlucky sample can arrive).

For a finite model family that contains the true relationship (an error-free model exists), enough examples are:

$$n \ge \frac{1}{\varepsilon}\left(\ln|\mathcal H| + \ln\frac{1}{\delta}\right)$$

**Example:** "AND" rules over 10 yes/no features (each feature either "must be 1", "must be 0" or "doesn't matter": $3^{10} = 59{,}049$ rules). $\varepsilon = 0.05$, $\delta = 0.05$: $n \ge (10.99 + 3.00)/0.05 \approx$ **280** examples are enough. We can confidently find the best of 59 thousand candidate rules with 280 examples, because the count enters logarithmically.

## Infinite families: the VC dimension

Lines, polynomials, neural networks: the number of candidates is infinite and $\ln|\mathcal H|$ is useless. The **VC dimension** (Vapnik-Chervonenkis) measures a family's flexibility differently: "How many points can this family separate under every possible labeling?"

- $m$ points can be labeled + / − in $2^m$ ways. If the family separates **all** of these labelings without error, it **shatters** the points.
- The **VC dimension** is the size of the largest set of points the family can shatter.

| Model family | VC dimension | Why |
|---|---|---|
| Threshold on a line (+ if $x \ge t$) | 1 | With two points, "left +, right −" is impossible |
| Interval on a line | 2 | With three points, "+ − +" is impossible |
| Lines in the plane | 3 | Shatters 3 points (a triangle); XOR on 4 points is impossible |
| Linear classifier in $d$ dimensions | $d + 1$ | As many as its parameters |
| Axis-aligned rectangles | 4 | Shatters 4 points in a diamond, never 5 |

**Checking by hand (lines in the plane, 3 points):** for 3 points at the corners of a triangle there are 8 labelings. All + or all −: the line lies to one side of every point. One point different (6 cases): draw a line separating that point from the other two. 8/8: shattered. If 4 points sit at the corners of a square and the diagonals get the same label (XOR), one line isn't enough (the XOR problem on the [MLP](#mlp) page).

<!-- sim -->

**The VC generalization bound:** with probability $1 - \delta$, for every model in a family of VC dimension $d$:

$$R(h) \le \hat R(h) + \sqrt{\frac{d\left(\ln\frac{2n}{d} + 1\right) + \ln\frac{4}{\delta}}{n}}$$

For a linear classifier with 10 features ($d = 11$), $\delta = 0.05$:

| $n$ | 1,000 | 10,000 | 100,000 |
|---|---|---|---|
| Extra term | 0.27 | 0.10 | 0.035 |

Intuition: the gap shrinks like $\sqrt{d / n}$. A rough rule of thumb: have **at least 10 times** as many examples as the VC dimension.

## The limits of the theory

- **The bounds are very loose:** the real generalization gap is usually far below the bound.
- **The deep network puzzle:** a neural network with millions of parameters has a VC dimension far larger than the number of training examples; the network can even memorize random labels. The VC bound says nothing, yet these networks generalize well on real data. Newer explanations: **margin**-based bounds, **Rademacher complexity**, **PAC-Bayes**, SGD's implicit regularization and "flat" minima, [double descent](#bias-varyans).
- **No free lunch:** averaged over all possible problems, no learning algorithm beats any other. An algorithm's success comes from its assumptions (its **inductive bias**: smoothness, linearity, locality) matching the real problem. That's why there is no "always best model".

## What remains in practice?

1. **The test set is sacred:** for a single, pre-chosen model the test score is a trustworthy estimate. The moment you make decisions by looking at the test set, that guarantee is lost.
2. **Many attempts, much optimism:** the more models you compare on the same data, the more the best one's score is exaggerated.
3. **Flexibility needs data:** a more flexible model family (higher VC dimension) needs more data for the same reliability; regularization lowers the effective flexibility ([Regularization](#regularization)).
4. **Precision needs data:** knowing the test error to within ±1 point takes thousands of examples. On a small test set, a 0.5-point difference between two models may be noise.

## Python

```python
import numpy as np

# Hoeffding: test examples needed for a single model
eps, delta = 0.02, 0.05
np.ceil(np.log(2 / delta) / (2 * eps ** 2))           # 4612

# Many models: guaranteed precision at n = 1000
n = 1000
for H in [1, 1_000, 1_000_000]:
    print(H, np.sqrt((np.log(H) + np.log(2 / delta)) / (2 * n)).round(3))   # 0.043, 0.073, 0.094

# The extra term of the VC bound
def vc_term(d, n, delta=0.05):
    return np.sqrt((d * (np.log(2 * n / d) + 1) + np.log(4 / delta)) / n)
[round(vc_term(11, n), 3) for n in [1_000, 10_000, 100_000]]      # 0.269, 0.099, 0.035

# Optimism of the best-looking model on validation: 200 models, all truly 50% accurate
rng = np.random.default_rng(0)
val_acc = rng.binomial(1000, 0.5, size=200) / 1000
val_acc.max()          # ≈ 0.55: 5 points "better" by luck
```

## Common mistakes

- **Choosing hyperparameters and reporting on the same data:** the reported score is optimistic.
- **Trusting small differences on a small test set:** on 500 examples, the difference between 85% and 86% is most likely noise.
- **Saying "theory says a million-parameter network can't generalize":** the classic bounds are loose; the behavior of modern networks needs other explanations.
- **Training a flexible model on little data and trusting it without looking at validation:** exactly what the VC intuition warns about.

## Test yourself

<details><summary><b>1. On a 400-example test set the error is 10%. By Hoeffding, what is at least the probability that the true error lies between 5% and 15%?</b></summary>

$\varepsilon = 0.05$, $n = 400$: $2 e^{-2 \cdot 400 \cdot 0.0025} = 2 e^{-2} = 0.27$. The probability is at least **73%**. (A confidence interval computed with the binomial distribution is in fact much narrower; Hoeffding is a loose bound.)
</details>

<details><summary><b>2. Lines in the plane have VC dimension 3. Does this mean every set of 3 points can be shattered?</b></summary>

**No.** 3 points on a line can't be shattered ("+ − +" is impossible). VC dimension 3 says that **at least one** set of 3 points can be shattered and that **no** set of 4 points can.
</details>

<details><summary><b>3. You decide to try 10,000 models instead of 10 on the same validation set (n = 2,000, δ = 0.05). How does the guaranteed precision change?</b></summary>

$\varepsilon = \sqrt{(\ln|\mathcal H| + \ln 40)/4000}$. 10 models: $\sqrt{(2.30 + 3.69)/4000} = $ **0.039**. 10,000 models: $\sqrt{(9.21 + 3.69)/4000} = $ **0.057**. A thousand times more models worsens the precision only about 1.5-fold; but the risk of overstating the best one's score grows.
</details>

<details><summary><b>4. By the rule of thumb, at least how many examples does a linear classifier with 50 features need?</b></summary>

VC dimension $d + 1 = 51$. Rule of thumb: at least **about 510** examples. More flexible models (interactions, polynomials, trees) need more.
</details>

<details><summary><b>5. Does the no free lunch theorem mean "choosing an algorithm is pointless"?</b></summary>

**No.** Averaged over all possible problems no algorithm is better; but real-world problems aren't random: they have structure such as smoothness, locality and hierarchy. An algorithm whose assumptions fit these structures works better on that family of problems. The theorem says algorithms must be chosen **for the problem**.
</details>

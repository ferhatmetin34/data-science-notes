## Why this topic exists

The error a model makes on new data has two separate sources, and they move in opposite directions:

- **Bias:** the model is too **simple** to represent the real relationship. However much data you give it, it goes wrong in the same place in the same way. Like trying to describe a wavy curve with a straight line.
- **Variance:** the model is overly sensitive to **coincidences** in the training data. Give it a slightly different training set and it would learn a completely different model. It memorizes noise.

Making the model more complex lowers bias but raises variance; simplifying it does the opposite. A good model sits at the **balance** that minimizes their sum. This balance lies behind almost every decision in model selection: tree depth, polynomial degree, regularization strength, k in kNN, the size of a neural network.

> **In real life:** say one weather app predicts each day's temperature as "the 30-year average for this day of the year". Its forecasts are stable but it can never see a cold snap coming: high bias. Another app matches yesterday's temperature, wind, humidity and 40 other variables against last month's data; it's perfect for last month and erratic for this month: high variance. A good forecasting model uses both seasonality and current conditions, with measured flexibility.

## The dartboard

| | Low variance | High variance |
|---|---|---|
| **Low bias** | Throws centered and close together: the target | Throws around the center but scattered |
| **High bias** | Throws close together but far from the center | Both scattered and off-center |

Each "throw" here is the model's prediction for the same point when trained on **a different training set**. Bias and variance are properties not of one model but of **a learning method**: "what happens if I train this method again and again on data of this size?"

## The decomposition

For squared error, the expected test error splits into three parts:

$$E\big[(y-\hat{f}(x))^2\big] = \text{Bias}^2+\text{Variance}+\sigma^2_{\varepsilon}$$

![Bias and variance](gorseller/07_bias_varyans.png)

- $\text{Bias} = E[\hat f(x)] - f(x)$: how far the average prediction is from the truth.
- $\text{Variance} = E\big[(\hat f(x) - E[\hat f(x)])^2\big]$: how much the predictions scatter around their own average.
- $\sigma^2_\varepsilon$: the noise in the data. The last term is noise; no model can reduce it.

**Worked example:** at a point $x$ the true value is $f(x) = 10$ and the noise variance is $\sigma^2 = 1$. We trained three methods on 5 different training sets; their predictions at this point:

| Method | 5 predictions | Mean | Bias² | Variance | Expected error |
|---|---|---|---|---|---|
| **A (simple)** | 7, 7.5, 6.5, 7, 7 | 7 | $(7 - 10)^2 = 9$ | 0.1 | $9 + 0.1 + 1 = $ **10.1** |
| **B (very flexible)** | 6, 14, 9, 13, 8 | 10 | 0 | 9.2 | $0 + 9.2 + 1 = $ **10.2** |
| **C (medium)** | 9, 11, 9.5, 10.5, 9 | 9.8 | 0.04 | 0.66 | $0.04 + 0.66 + 1 = $ **1.70** |

A is stable but always in the wrong place; B is right on average but different every time. Their errors are almost the same (10.1 and 10.2), yet the causes are completely opposite. C keeps both small. (B's variance: deviations from the mean −4, 4, −1, 3, −2; the sum of squares is 46, divided by 5 = 9.2.)

<!-- sim -->

## Model complexity and the U curve

The numbers from the simulation's experiment ($y = \sin(3x)$, σ = 0.3, $n = 20$, 300 repeats):

| Polynomial degree | Bias² | Variance | Test error | Training error |
|---|---|---|---|---|
| 1 | 0.174 | 0.020 | 0.284 | 0.276 |
| 3 | 0.004 | 0.016 | **0.110** | 0.075 |
| 5 | 0.000 | 0.030 | 0.120 | 0.063 |
| 9 | 0.000 | 0.064 | 0.154 | 0.052 |
| 12 | 0.000 | 0.116 | 0.206 | 0.048 |

- The training error **always falls** as the degree rises; past degree 9 it drops below even the noise itself ($\sigma^2 = 0.09$): memorization.
- The test error is **U**-shaped: it first falls because bias drops, then rises because variance grows. The best point is around degree 3.

That's why a model isn't chosen by its training error; it is measured on data it hasn't seen ([Cross-validation](#capraz-dogrulama)).

## Diagnosis: training and validation error

| | Train error | Validation error | What to do |
|---|---|---|---|
| **Underfit** (high bias) | High | High | A more complex model, new features. More data **won't help** |
| **Overfit** (high variance) | Low | High | More data, regularization, simplification, early stopping |
| **Good** | Low | A little higher | – |

If training is bad and test is good: investigate luck, a test set that is too small, or leakage ([Leakage](#leakage)).

## Learning curves: will more data help?

Looking at how training and test error change as the training set grows answers the question "is it worth collecting more data?"

| $n$ | 15 | 30 | 100 | 300 |
|---|---|---|---|---|
| **Degree 1** (high bias): train / test | 0.27 / 0.31 | 0.27 / 0.26 | 0.26 / 0.23 | 0.26 / 0.22 |
| **Degree 9** (high variance): train / test | 0.04 / 0.28 | 0.06 / 0.12 | 0.08 / 0.10 | 0.09 / 0.09 |

- **High bias:** the two curves quickly come together and get stuck at **a high level** (0.22). 300 examples or 3,000, it's the same: the model must change, not the data.
- **High variance:** there is a big **gap** at first (0.04 versus 0.28); as data grow the gap closes and the test error drops to the noise floor (0.09). Here collecting data helps a lot.

## The knobs that set the balance

| Model | Knob that raises complexity (bias ↓, variance ↑) |
|---|---|
| Polynomial / linear model | Degree, number of features; **lowering** the regularization $\lambda$ ([Regularization](#regularization)) |
| Decision tree | Depth; lowering the minimum examples per leaf ([Decision trees](#karar-agaci)) |
| kNN | **Shrinking k**: $k = 1$ memorizes every training point (training error 0), $k = n$ tells everyone the same average ([kNN](#knn)) |
| Neural network | Number of layers/neurons, number of epochs; lowering dropout and weight decay ([Training and regularization](#egitim)) |

**Ensembles** attack each side separately:
- **Bagging / random forests** lower **variance** by averaging many high-variance deep trees ([Bagging](#bagging)).
- **Boosting** lowers **bias** by adding many high-bias shallow trees one after another ([Boosting](#boosting)).

## A modern note: double descent

The classic U curve holds until the number of parameters approaches the number of data points. In very large neural networks, when the number of parameters far exceeds the number of data points, the test error has been seen to **fall again** (**double descent**): the model can fully memorize the training data and still generalize well. The reason is that optimization (SGD) and implicit regularization pick the smoothest among the infinitely many "memorizing" solutions. This doesn't invalidate bias-variance thinking; it shows that measuring "complexity" by the number of parameters alone isn't enough.

## Python

```python
import numpy as np
from sklearn.preprocessing import PolynomialFeatures
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import learning_curve, validation_curve

rng = np.random.default_rng(0)
X = rng.uniform(-1, 1, (200, 1)); y = np.sin(3 * X[:, 0]) + 0.3 * rng.standard_normal(200)
model = make_pipeline(PolynomialFeatures(), LinearRegression())

# Complexity curve (the U curve)
deg = np.arange(1, 13)
tr, va = validation_curve(model, X, y, param_name='polynomialfeatures__degree', param_range=deg,
                          cv=5, scoring='neg_mean_squared_error')
for d, a, b in zip(deg, -tr.mean(1), -va.mean(1)): print(d, round(a, 3), round(b, 3))

# Learning curve
model.set_params(polynomialfeatures__degree=9)
sizes, tr, va = learning_curve(model, X, y, train_sizes=[15, 30, 60, 120, 160], cv=5,
                               scoring='neg_mean_squared_error')

# Measuring bias and variance directly: the same method, 300 different datasets
xs = np.linspace(-0.9, 0.9, 91).reshape(-1, 1); preds = []
for _ in range(300):
    Xi = rng.uniform(-1, 1, (20, 1)); yi = np.sin(3 * Xi[:, 0]) + 0.3 * rng.standard_normal(20)
    preds.append(make_pipeline(PolynomialFeatures(3), LinearRegression()).fit(Xi, yi).predict(xs))
preds = np.array(preds)
bias2 = ((preds.mean(0) - np.sin(3 * xs[:, 0])) ** 2).mean(); var = preds.var(0).mean()
```

## Common mistakes

- **Choosing the model by its training error:** the most complex model always wins.
- **Collecting more data for an underfitting model:** bias doesn't get fixed with data.
- **Immediately replacing an overfitting model:** first try regularization, simplification and more data.
- **Deciding from a single train/test split:** with little data the result depends heavily on luck; use cross-validation.
- **Forgetting the noise floor:** the test error can't go below $\sigma^2$; sometimes the answer to "why is there still error?" is simply noise.

## Test yourself

<details><summary><b>1. At a point the true value is 5. A method's predictions on 4 training sets are 6, 6, 7, 5. What are the bias², the variance, and the expected error if σ² = 0.5?</b></summary>

Mean 6, bias $6 - 5 = 1$, bias² **1**. Deviations 0, 0, 1, −1; variance $(0 + 0 + 1 + 1)/4 = $ **0.5**. Expected error $1 + 0.5 + 0.5 = $ **2**.
</details>

<details><summary><b>2. Training error 2%, validation error 15%. What is going on, and what do you do?</b></summary>

A big gap: **high variance (overfitting)**. Add (or increase) regularization, simplify the model (shallower trees, fewer features), use early stopping, collect more data if possible.
</details>

<details><summary><b>3. Training error 14%, validation error 15%, business target 5%. Should you collect more data?</b></summary>

**No.** The two errors are close and both far above the target: **high bias (underfitting)**. More data closes a gap, but there is no gap to close here. You need a more flexible model, better features or less regularization.
</details>

<details><summary><b>4. Compare the bias and variance of kNN with k = 1 and k = 200 (n = 1,000).</b></summary>

$k = 1$: each prediction depends on a single neighbor; training error 0, very sensitive to noise: **low bias, high variance**. $k = 200$: the average of a fifth of the data; very smooth, misses local patterns: **high bias, low variance**.
</details>

<details><summary><b>5. Why is a random forest usually better than a single deep decision tree?</b></summary>

A single deep tree has low bias but high variance. A random forest averages hundreds of trees trained on different bootstrap samples and random feature subsets. Averaging barely changes bias but **lowers variance**, the more so the more independent the trees are.
</details>

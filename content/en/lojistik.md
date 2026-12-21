## Why this topic exists

In most classification problems what we really want isn't "yes or no" but **"how likely"**: will this customer buy, is this transaction fraud, will this patient be readmitted. Logistic regression is the simplest and most widely used model that gives this probability. Its coefficients are readable, its probabilities are usually well calibrated, and it trains fast. It's always the first line (baseline) that more complex models are compared with.

> **In real life:** a telecom company predicts which customers will cancel. Logistic regression yields findings that turn straight into action, like "customers who opened a fault ticket in the last 3 months have 2.3 times the odds of leaving". Gradient boosting is a little ahead on accuracy, but the model explained to management and turned into campaign rules is the logistic regression.

## Why not linear regression?

Linear regression isn't suited to probabilities: its output ranges over $(-\infty, \infty)$. The fix is to model the logarithm of the **odds**:

$$\text{odds} = \frac{p}{1-p} \qquad \ln\frac{p}{1-p} = \beta_0+\beta_1x \qquad p = \frac{1}{1+e^{-(\beta_0+\beta_1x)}}$$

**Terms:**
- $p$: the probability of the event (for example passing the exam), between 0 and 1. In the study-hours example, 0.61 for 3 hours.
- $1 - p$: the probability of the event not happening. 0.39 in the same example.
- $\text{odds} = p/(1-p)$: the chance of it happening relative to the chance of it not happening, between 0 and infinity. 0.61/0.39 = 1.55: "the chance of passing is 1.55 times the chance of failing".
- $\ln\frac{p}{1-p}$: the **log-odds** or **logit**, the natural log of the odds; between $-\infty$ and $+\infty$. This is the scale on which the model is linear.
- $\beta_0$: the **intercept**, the log-odds when $x = 0$. In the example −4.078: the odds of passing for a student who didn't study at all are $e^{-4.078} = 0.017$.
- $\beta_1$: the **slope**, how much the log-odds rise when $x$ rises by 1 unit. 1.505 per hour in the example.
- $x$: the explanatory variable, here hours studied.
- $e$: the base of the natural logarithm (≈ 2.718). The term $e^{-(\beta_0 + \beta_1 x)}$ turns log-odds back into a probability.

![Logistic regression](gorseller/10_lojistik.png)

- The logit is linear in $x$; the probability is not. That's why it's called a "generalized linear model".
- **Interpreting a coefficient:** when $x$ rises by 1 unit, the odds are multiplied by $e^{\beta_1}$. With $\beta_1 = 0.7$, they roughly double.
- The coefficients are found not by least squares but by **maximum likelihood**. The function minimized is the log-loss:

$$J = -\frac{1}{n}\sum\big[y_i\ln p_i+(1-y_i)\ln(1-p_i)\big]$$

**Terms:**
- $J$: the **log-loss** (binary cross-entropy), the model's average "surprise". Close to 0 is good; a model that says 0.5 to everything gets $\ln 2 = 0.693$.
- $n$: the number of observations (20 students in the example).
- $y_i$: the true class of observation $i$, 0 or 1.
- $p_i$: the model's probability of "class 1" for observation $i$.
- $y_i \ln p_i$: the part that applies when the true class is 1; a small $p_i$ means a big penalty. $(1 - y_i)\ln(1 - p_i)$: the part that applies when the true class is 0.
- The leading minus: $\ln$ is negative for numbers between 0 and 1, so the minus makes the loss positive.

**Not required:** normal residuals, constant variance. **Required:** independent observations, low multicollinearity, linearity in the logit, a large enough sample (roughly at least 10-15 observations per variable).

If the classes separate perfectly, the coefficients go to infinity; regularization is essential.

## Probability, odds, log-odds

The three scales carry the same information:

| Probability $p$ | Odds $p/(1-p)$ | Log-odds $\ln$ odds | Reading |
|---|---|---|---|
| 0.9 | 9 | 2.20 | 9 to 1 |
| 0.8 | 4 | 1.39 | 4 to 1 |
| 0.5 | 1 | 0 | a coin flip |
| 0.2 | 0.25 | −1.39 | 1 to 4 |
| 0.1 | 0.11 | −2.20 | 1 to 9 |

Probability is squeezed between 0 and 1; odds range from 0 to infinity; log-odds cover the whole number line and are symmetric around 0.5. A linear model works comfortably on that last scale. The **sigmoid** function $\sigma(z) = 1/(1 + e^{-z})$ turns log-odds back into a probability.

## An example read by hand: study hours and an exam

Hours 20 students studied for an exam, and whether they passed:

| Hours | 0.5 | 0.75 | 1 | 1.25 | 1.5 | 1.75 | 1.75 | 2 | 2.25 | 2.5 |
|---|---|---|---|---|---|---|---|---|---|---|
| Passed | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 0 |

| Hours | 2.75 | 3 | 3.25 | 3.5 | 4 | 4.25 | 4.5 | 4.75 | 5 | 5.5 |
|---|---|---|---|---|---|---|---|---|---|---|
| Passed | 1 | 0 | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 1 |

Model: $\ln\frac{p}{1-p} = -4.078 + 1.505 \cdot \text{hours}$ (p = 0.017)

| Question | Calculation | Answer |
|---|---|---|
| How much does each extra hour multiply the odds? | $e^{1.505}$ | **4.5 times** (95% CI: 1.3 to 15.4) |
| Does a student who studied 2 hours pass? | $z = -4.078 + 3.01 = -1.07$, $p = \sigma(-1.07)$ | **0.26** |
| 3 hours? | $z = 0.44$ | **0.61** |
| 4 hours? | $z = 1.94$ | **0.87** |
| At how many hours does the probability pass 0.5? | $z = 0 \Rightarrow 4.078 / 1.505$ | **2.71 hours** |

From 2 to 3 hours the odds go from 0.34 to 1.55 (×4.5), while the probability goes from 0.26 to 0.61. Odds are multiplicative and probability isn't: the same extra hour changes the probability a lot in the middle and little at the ends (from 4 to 5 hours only 0.87 → 0.97).

## Log-loss: why not MSE?

Take three predictions, all with true class 1:

| Model probability | Log-loss ($-\ln p$) |
|---|---|
| 0.9 | 0.105 |
| 0.6 | 0.511 |
| 0.1 | **2.303** |

A confident and wrong prediction (0.1) is punished hard. That keeps the probabilities honest. In the example data the model's log-loss is 0.401; a model that says 0.5 to every student gets 0.693 ($\ln 2$). McFadden pseudo-R² $= 1 - 0.401/0.693 = 0.42$.

MSE combined with the sigmoid gives a non-convex loss with flat regions, where gradient descent can get stuck. Log-loss is convex and its gradient is very simple:

$$\frac{\partial J}{\partial \beta_j} = \frac{1}{n}\sum (p_i - y_i)\, x_{ij}$$

**Terms:**
- $\partial J / \partial \beta_j$: how much the loss changes when coefficient $j$ rises a little (the gradient). Gradient descent moves the coefficient the opposite way.
- $p_i - y_i$: the **error** on observation $i$. A model that says $p = 0.26$ when the truth is 1 has −0.74: it pushes the coefficient in the direction that raises the probability.
- $x_{ij}$: variable $j$ of observation $i$. The error is weighted by that variable's value: observations with large values pull the coefficient more.

The same form as in linear regression: "error × input". (Why log-loss is natural: [Information theory](#bilgi-teorisi).)

## The decision boundary

The model gives a probability; you make the decision. With a threshold of 0.5, $p \ge 0.5 \iff z \ge 0$: in a two-feature model the decision boundary

$$\beta_0 + \beta_1 x_1 + \beta_2 x_2 = 0$$

**Terms:** $x_1, x_2$ are the two variables (the horizontal and vertical axes in the simulation); $\beta_1, \beta_2$ their coefficients; $\beta_0$ the intercept. The left-hand side is the log-odds $z$; $z = 0$ means odds = 1, that is $p = 0.5$. The points that satisfy this equation lie on a straight line. In the one-variable example $-4.078 + 1.505x = 0 \Rightarrow x = 2.71$ hours.

This boundary is a **straight line** (a plane in more dimensions). With threshold $t$ the line moves to $z = \ln\frac{t}{1-t}$ but keeps its direction. Here $t$ is the probability threshold you choose, and $\ln\frac{t}{1-t}$ is its log-odds equivalent: for $t = 0.2$, $\ln(0.25) = -1.39$, so the boundary moves 1.39 units left on the log-odds axis and more observations are classified as "1". That's why logistic regression is a **linear classifier**; curved boundaries need feature transformations, interactions or splines ([GLMs and splines](#glm)).

**The threshold doesn't have to be 0.5:** if a false negative costs 4 times as much as a false positive, the threshold that minimizes expected cost is $1/(1+4) = 0.2$. Choosing the threshold is a business decision ([Confusion matrix](#confusion), [Lift](#lift)).

<!-- sim -->

## Regularization and separation

- scikit-learn's `LogisticRegression` **is L2-penalized by default** ($C = 1$). For statistical interpretation use `penalty=None` or statsmodels; for prediction, tune the penalty with CV ([Regularization](#regularization)).
- In the example data, $C = 1$ pulls the coefficient from 1.505 to 1.149, and $C = 0.1$ to 0.507.
- **Perfect separation:** if a variable separates the classes perfectly, the likelihood is largest at an infinitely large coefficient; statsmodels raises an error, and coefficients and standard errors blow up. Little data, a rare class and many dummy variables often cause it. Fix: regularization or Firth's correction.

## How reliable are the probabilities?

If the model is specified correctly, the probabilities of a logistic regression trained with log-loss are usually well **calibrated**: about 30% of the customers it gives 0.3 will buy. But:
- Strong regularization squeezes probabilities toward 0.5.
- Balancing the classes during training (oversampling, `class_weight`) shifts the probabilities; if you need probabilities, correct them afterwards ([Calibration](#kalibrasyon), [Imbalanced data](#dengesiz-veri)).

## Python

```python
import numpy as np, statsmodels.api as sm
from sklearn.linear_model import LogisticRegression

hours = np.array([0.5, 0.75, 1, 1.25, 1.5, 1.75, 1.75, 2, 2.25, 2.5,
                  2.75, 3, 3.25, 3.5, 4, 4.25, 4.5, 4.75, 5, 5.5])
passed = np.array([0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1])

m = sm.Logit(passed, sm.add_constant(hours)).fit()
m.params                    # [-4.078, 1.505]
np.exp(m.params[1])         # 4.50: each hour multiplies the odds by 4.5
np.exp(m.conf_int()[1])     # [1.31, 15.44]
m.predict([[1, 2], [1, 3], [1, 4]])   # 0.26, 0.61, 0.87
-m.params[0] / m.params[1]  # 2.71 hours: the decision boundary
m.prsquared                 # 0.42

# scikit-learn: L2-penalized by default (C=1)
clf = LogisticRegression(C=1).fit(hours.reshape(-1, 1), passed)
clf.coef_, clf.intercept_   # [[1.149]], [-3.14]
clf.predict_proba([[3]])[:, 1]
```

## Common mistakes

- **Taking the coefficient as a change in probability:** 1.5 doesn't mean "probability rises by 1.5"; the odds are multiplied by $e^{1.5} = 4.5$. The effect on probability depends on the starting point.
- **Always using a 0.5 threshold:** choose it by costs and class balance.
- **Forgetting sklearn's default penalty:** the coefficients come out shrunk; use an unpenalized model for statistical interpretation.
- **Penalizing without scaling:** penalized logistic regression needs scaled features too.
- **Not checking the linear-logit assumption:** variables like age can have a U-shaped effect; try binning or splines.

## Test yourself

<details><summary><b>1. The probability is 0.75. What are the odds and log-odds?</b></summary>

Odds $= 0.75/0.25 = $ **3**. Log-odds $= \ln 3 \approx $ **1.10**.
</details>

<details><summary><b>2. A coefficient is −0.4. What happens to the odds when the variable rises by 1 unit?</b></summary>

They're multiplied by $e^{-0.4} = $ **0.67**: the odds fall by about **33%**.
</details>

<details><summary><b>3. $z = -2 + 0.5x$. What is the probability at x = 4 and x = 8? Where is the decision boundary (threshold 0.5)?</b></summary>

x = 4: $z = 0$, $p = $ **0.5**. x = 8: $z = 2$, $p = 1/(1+e^{-2}) \approx $ **0.88**. The boundary is $z = 0$: **x = 4**.
</details>

<details><summary><b>4. The true class is 0 and the model gives p = 0.95. What is this observation's log-loss?</b></summary>

$-\ln(1 - 0.95) = -\ln 0.05 \approx $ **3.0**. Confident and wrong: very expensive.
</details>

<details><summary><b>5. A missed fraud costs 9 times as much as a false alarm. What threshold do you choose?</b></summary>

$1/(1+9) = $ **0.1**: send transactions with probability above 0.1 for review.
</details>

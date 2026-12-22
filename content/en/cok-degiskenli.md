## Why this topic?

In the real world variables don't live alone. Height and weight, ad spend and sales, temperature and ice cream sales all move together. Almost all of machine learning is about capturing this "moving together": a model's job is to learn what knowing X tells us about Y. This topic is exactly that language: **joint**, **marginal** and **conditional** distributions, **independence**, **covariance** and **correlation**.

> **In real life:** A supermarket chain asks "do customers who buy beer also buy chips?". That is a question about the joint distribution of two random variables. If the answer is yes, it puts the chips next to the beer. A bank's credit risk model asks the same kind of question: "given income and debt ratio, what is the probability of default?" That is a conditional distribution.

## Joint distribution: two variables together

At a café we record two things for every customer: $X$ = number of coffees bought, $Y$ = number of desserts. The **joint distribution** is the probability of every pair $(x, y)$:

$$p(x, y) = P(X = x, Y = y), \qquad \sum_x \sum_y p(x, y) = 1$$

For discrete variables this is a table. Suppose 1,000 customers gave us this table:

| | Y = 0 desserts | Y = 1 dessert | Y = 2 desserts | **P(X = x)** |
|---|---|---|---|---|
| **X = 0 coffees** | 0.228 | 0.048 | 0.024 | **0.30** |
| **X = 1 coffee** | 0.140 | 0.320 | 0.040 | **0.50** |
| **X = 2 coffees** | 0.032 | 0.032 | 0.136 | **0.20** |
| **P(Y = y)** | **0.40** | **0.40** | **0.20** | 1 |

For example, 13.6% of customers bought 2 coffees and 2 desserts.

For continuous variables, instead of a table there is a **joint density** $f(x, y)$: a two-dimensional "probability mountain". The probability of a region is the volume above it. Think of height and weight like latitude and longitude on a map: the peak of the mountain is the most common height-weight combination.

**Worked example (a continuous joint density).** A point $(X, Y)$ is chosen uniformly in the triangle $0 \le x$, $0 \le y$, $x + y \le 1$. The triangle has area 1/2, so the joint density is $f(x, y) = 2$ inside it (and 0 outside), which integrates to $2 \times 1/2 = 1$.
- For a uniform density, **probability = area of the region / area of the support**. $P(X + Y \le 1/2)$: the small triangle has area 1/8, so the probability is $(1/8)/(1/2) = $ **0.25**.
- Marginal of X: integrate out y: $f_X(x) = \int_0^{1-x} 2\,dy = 2(1 - x)$ for $0 \le x \le 1$. Small x is more likely (the triangle is wider there). $E[X] = \int_0^1 x \cdot 2(1-x)\,dx = 1/3$.
- Conditional: given $X = x$, Y is uniform on $[0, 1 - x]$.
- X and Y are **not independent**: knowing X = 0.9 forces Y ≤ 0.1. The support is not a rectangle, which is a quick visual sign of dependence.

## Marginal distribution: ignore one of them

If we only care about coffee, we "sum away" dessert. Add up each row:

$$P(X = x) = \sum_y p(x, y)$$

That is exactly the right column and bottom row of the table, and that's where the name comes from: totals written in the **margin** of the table. In the continuous case we integrate instead of summing: $f_X(x) = \int f(x, y)\,dy$.

Careful: you **cannot** recover the joint from the marginals. Infinitely many different tables have the same edge totals. In the simulation below, moving λ never changes the edges, only the inside.

## Conditional distribution: when you know something

"What is the dessert distribution of a customer who bought 2 coffees?" That is a **conditional distribution**. It's the conditional probability from the previous topic, applied to a whole distribution:

$$P(Y = y \mid X = x) = \frac{p(x, y)}{P(X = x)}$$

In practice: **take the relevant row and divide by its total**, so that it sums to 1 again.

The X = 2 row: 0.032, 0.032, 0.136, total 0.20. Dividing:

$$P(Y \mid X = 2) = (0.16,\; 0.16,\; 0.68)$$

Among all customers the chance of 2 desserts is 20%; among those who bought 2 coffees it is 68%. Knowing the coffees changed the dessert prediction a lot.

<!-- sim:joint -->

Try this in the simulation:

- Set λ = 0 and pick different conditions: the pink bars (conditional) stay **the same** as the light pink bars (marginal).
- Pull λ to 1 and pick "X = 2": everyone who buys 2 coffees buys 2 desserts.
- Pull λ to −1: Cov turns negative and Var(X+Y) drops below Var X + Var Y.

### Conditional expectation: regression itself

The mean of a conditional distribution is the **conditional expectation**: $E[Y \mid X = x]$. In our table:

| | X = 0 | X = 1 | X = 2 |
|---|---|---|---|
| $E[Y \mid X = x]$ | 0.32 | 0.80 | 1.52 |

It means "my best dessert prediction once I know the number of coffees". **This is exactly what a regression model tries to learn**: the function $E[Y \mid X = x]$. Linear regression assumes that function is a straight line; a random forest or neural network tries to learn any shape. The prediction that minimizes squared error is always the conditional mean.

A useful rule, the **law of total expectation**: the weighted average of the conditional means gives the overall mean.

$$E[Y] = \sum_x E[Y \mid X = x]\, P(X = x) = 0.32 \cdot 0.3 + 0.80 \cdot 0.5 + 1.52 \cdot 0.2 = 0.80$$

> **In real life:** To compute a company's average customer spend, you can compute the average of each segment (students, employees, retirees) and add them up weighted by each segment's share. That is the law of total expectation.

## Independence: when knowing changes nothing

$X$ and $Y$ are **independent** if every cell is the product of the two marginals:

$$p(x, y) = P(X = x)\,P(Y = y) \quad \text{for all } x, y$$

Equivalently, $P(Y \mid X = x) = P(Y)$: knowing X doesn't change your belief about Y at all. In our table the cell X = 0, Y = 0 is 0.228 but $0.30 \times 0.40 = 0.12$. Not equal, so they are not independent.

> **In real life:** Two people rolling dice in two different cities get independent results. But the heights of two children in the same family are not independent (shared genetics and nutrition). Many models (Naive Bayes, many statistical tests) **assume** that observations or features are independent; when that assumption breaks, results mislead.

## Covariance and correlation: how much do they move together?

**Covariance** measures whether two variables deviate from their means together:

$$\operatorname{Cov}(X, Y) = E\big[(X - \mu_X)(Y - \mu_Y)\big] = E[XY] - E[X]\,E[Y]$$

- $\mu_X$, $\mu_Y$: the means of $X$ and $Y$; $E[XY]$: the mean of the product of the two variables.

- If both are above their means together (or below together), the product is positive: Cov > 0.
- If one is above and the other below, the product is negative: Cov < 0.

Covariance has an odd unit (coffee × dessert) and its size depends on the scale: switch from kilograms to grams and it grows 1000 times. So we divide it by the standard deviations to get the **correlation**:

$$\rho = \operatorname{Corr}(X, Y) = \frac{\operatorname{Cov}(X, Y)}{\operatorname{SD}(X)\,\operatorname{SD}(Y)}, \qquad -1 \le \rho \le 1$$

### Worked example: the café table

1. $E[X] = 0 \cdot 0.3 + 1 \cdot 0.5 + 2 \cdot 0.2 = 0.9$ and $E[Y] = 0 \cdot 0.4 + 1 \cdot 0.4 + 2 \cdot 0.2 = 0.8$.
2. $E[XY]$: only cells with $x, y \ge 1$ contribute: $1 \cdot 1 \cdot 0.32 + 1 \cdot 2 \cdot 0.04 + 2 \cdot 1 \cdot 0.032 + 2 \cdot 2 \cdot 0.136 = 1.008$.
3. $\operatorname{Cov} = 1.008 - 0.9 \times 0.8 = 0.288$.
4. $\operatorname{Var}(X) = E[X^2] - 0.81 = (0.5 + 4 \cdot 0.2) - 0.81 = 0.49$, $\operatorname{Var}(Y) = (0.4 + 4 \cdot 0.2) - 0.64 = 0.56$.
5. $\rho = 0.288 / \sqrt{0.49 \times 0.56} = 0.288 / 0.524 \approx 0.55$.

A moderate positive relationship: people who buy more coffee tend to buy more dessert.

### What correlation does not tell you

<!-- fig:corrzoo -->

1. **Correlation 0 does not mean independence.** Correlation measures only **linear** association. If $Y = X^2$ and X is symmetric between −1 and 1, the correlation is 0 but Y depends completely on X.
2. **Correlation is not causation.** Ice cream sales and drowning incidents are positively correlated. Ice cream doesn't cause drowning; both have a common cause, hot weather (a **confounder**). We'll see this in detail in causal inference.
3. **Correlation does not tell you the size of the slope.** $\rho = 0.9$ is possible for both "1 unit of X raises Y by 0.01" and "1 unit of X raises Y by 100". The slope is regression's job.

### Covariance matrix

With more than two variables we collect all variances and covariances in a matrix:

$$\Sigma = \begin{pmatrix} \operatorname{Var}(X_1) & \operatorname{Cov}(X_1, X_2) & \cdots \\ \operatorname{Cov}(X_2, X_1) & \operatorname{Var}(X_2) & \cdots \\ \vdots & & \ddots \end{pmatrix}$$

This matrix is always symmetric and **positive semi-definite** (we saw this in the Linear algebra part). PCA finds the eigenvectors of this matrix; the multivariate normal distribution and the Mahalanobis distance use it.

## Sums of random variables

Sums are everywhere: the total value of a basket, the return of a portfolio, the sum of many small errors of a model.

**Means always add:** $E[X + Y] = E[X] + E[Y]$. At the café a customer buys $0.9 + 0.8 = 1.7$ items on average.

**Variance depends on the covariance:**

$$\operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) + 2\operatorname{Cov}(X, Y)$$

For the café: $0.49 + 0.56 + 2 \times 0.288 = 1.626$. If they were independent it would be 1.05. Positive dependence makes the number of items per customer swing more, and stock planning should account for it.

**The shape of the distribution:** the PMF of the sum of two independent discrete variables is found by adding up all possible ways (this is called **convolution**):

$$P(X + Y = s) = \sum_x P(X = x)\, P(Y = s - x)$$

- $s$: the total we want to reach; $x$: the value of the first variable. The second variable then has to be exactly $s - x$; we add over all $x$.

The triangular distribution of the sum of two dice forms exactly this way: there are 6 ways to reach 7 and only 1 way to reach 2. When many variables are added, the shape looks more and more like a **bell curve**: a preview of the central limit theorem we'll meet later.

> **In real life:** An investor holds a mix of stocks and bonds because the two are usually negatively or weakly correlated. Negative covariance makes the variance of the total portfolio lower than that of the individual assets. That is the maths behind "don't put all your eggs in one basket".

## Where is it in machine learning?

| Concept | Where it shows up in ML |
|---|---|
| Joint distribution | Generative models learn $p(x, y)$ (Naive Bayes, GMM, diffusion models) |
| Conditional distribution | Discriminative models learn $p(y \mid x)$ directly (logistic regression, neural networks) |
| Conditional expectation | The target of regression is $E[Y \mid X]$ |
| Marginal | A single feature's distribution; the first thing to check for data drift |
| Independence | The Naive Bayes assumption; the i.i.d. assumption; the train/test split |
| Covariance matrix | PCA, detecting multicollinearity, Mahalanobis distance, Gaussian processes |
| Correlation | Feature selection, heatmaps in EDA, hunting for leakage (suspiciously high correlation with the target) |
| Variance of a sum | Why ensembles work: averaging weakly correlated models fluctuates less |

## Problems: how to detect them, how to fix them

**1. Mistaking correlation for causation.**
- *Detect:* it is assumed that changing a feature (e.g. raising the ad budget) will change the outcome, but there may be a common cause in the data (season, region, income).
- *Fix:* list possible confounders and add them to the model; run an A/B test if you can; otherwise use causal inference methods (matching, double ML, instrumental variables).

**2. Concluding "no relationship" from correlation 0.**
- *Detect:* the scatter plot shows a clear U, inverted U or wave shape, yet r ≈ 0.
- *Fix:* always look at the scatter plot. For nonlinear relationships use **mutual information**, **Spearman** rank correlation or distance correlation.

**3. Multicollinearity: features that depend heavily on each other.**
- *Detect:* correlation between two features above 0.9; linear regression coefficients flip sign under small data changes; VIF (variance inflation factor) > 10.
- *Fix:* drop one, combine them (e.g. take their average), apply PCA, or use Ridge regularization.
- *Mini example:* "square metres" and "number of rooms" have correlation 0.95. With both in the model, the square-metres coefficient can come out negative. With Ridge, both settle at sensible positive values.

**4. Treating dependent observations as independent.**
- *Detect:* several rows from the same customer, several measurements from the same patient, or time series data; with a random split the test score is suspiciously high.
- *Fix:* group-based splitting with GroupKFold, TimeSeriesSplit for time series; cluster-robust methods for standard errors.

## Python

```python
import numpy as np
import pandas as pd

# Joint table (café example)
P = np.array([[0.228, 0.048, 0.024],
              [0.140, 0.320, 0.040],
              [0.032, 0.032, 0.136]])
v = np.array([0, 1, 2])
px, py = P.sum(axis=1), P.sum(axis=0)          # marginals: [0.3 0.5 0.2], [0.4 0.4 0.2]
print(P[2] / px[2])                             # P(Y | X=2) = [0.16 0.16 0.68]
print((P @ v) / px)                             # E[Y | X=x] = [0.32 0.8 1.52]

EX, EY = v @ px, v @ py
cov = v @ P @ v - EX * EY                       # 0.288
r = cov / np.sqrt(((v - EX)**2 @ px) * ((v - EY)**2 @ py))   # 0.55
print(np.allclose(P, np.outer(px, py)))         # False -> not independent

# From real data: joint and conditional with crosstab
df = pd.DataFrame({"coffee": [0, 1, 1, 2, 2, 0, 1], "dessert": [0, 1, 0, 2, 2, 0, 1]})
print(pd.crosstab(df.coffee, df.dessert, normalize="all"))     # joint
print(pd.crosstab(df.coffee, df.dessert, normalize="index"))   # P(dessert | coffee)

# Correlation 0 but dependent
x = np.random.default_rng(0).uniform(-1, 1, 10_000)
y = x**2
print(np.corrcoef(x, y)[0, 1])                  # ~0.0
from sklearn.feature_selection import mutual_info_regression
print(mutual_info_regression(x.reshape(-1, 1), y))   # large: there is a relationship
```

## Common mistakes

- **Trying to build the joint from the marginals.** $p(x,y) = p(x)p(y)$ only under independence. In general the edge totals say nothing about the relationship inside.
- **Confusing $P(Y \mid X)$ with $P(X \mid Y)$.** "68% of those who buy 2 coffees buy 2 desserts" and "what share of those who buy 2 desserts bought 2 coffees" are different questions: the second is $0.136 / 0.20 = 0.68$ (the same here by coincidence), but in general they differ.
- **Reading the size of a correlation as a slope.** r = 0.3 means "weak but possibly important"; in a large dataset even a small r can be very valuable.
- **Interpreting the size of a covariance.** Covariance depends on scale; use correlation to compare.
- **Missing that outliers fake a correlation.** A single extreme point can push r from 0 to 0.8. Look at the scatter plot and compare with Spearman.

## Test yourself

<details><summary><b>1. On an e-commerce site, 40% of visitors come from mobile. 2% of mobile visitors and 5% of desktop visitors buy. Build the joint table and find the purchase rate. Are device and purchase independent?</b></summary>

Joint table (device × purchase):

| | Buys | Doesn't buy | Total |
|---|---|---|---|
| Mobile | $0.4 \times 0.02 = 0.008$ | 0.392 | 0.40 |
| Desktop | $0.6 \times 0.05 = 0.030$ | 0.570 | 0.60 |
| Total | **0.038** | 0.962 | 1 |

The overall purchase rate is 3.8% (law of total probability). If they were independent, $P(\text{buys} \mid \text{mobile}) = P(\text{buys}) = 0.038$; instead it's 0.02. They are not independent: knowing the device changes the purchase prediction.
</details>

<details><summary><b>2. Two stocks have daily return SDs of 2% and 3%, with correlation 0.5. If you put an equal amount in each, what is the portfolio's SD? What if the correlation were −0.5?</b></summary>

Portfolio $R = 0.5A + 0.5B$.

$\operatorname{Var}(R) = 0.25 \cdot 2^2 + 0.25 \cdot 3^2 + 2 \cdot 0.5 \cdot 0.5 \cdot \rho \cdot 2 \cdot 3 = 1 + 2.25 + 3\rho$

- $\rho = 0.5$: $\operatorname{Var} = 4.75$, SD ≈ 2.18%.
- $\rho = -0.5$: $\operatorname{Var} = 1.75$, SD ≈ 1.32%.

Negative correlation makes the portfolio's risk lower than even the safer of the two stocks on its own.
</details>

<details><summary><b>3. X takes the values −1, 0, 1 with equal probability and Y = X². What is Cov(X, Y)? Are X and Y independent?</b></summary>

$E[X] = 0$. $E[XY] = E[X^3] = (-1 + 0 + 1)/3 = 0$. So $\operatorname{Cov}(X, Y) = 0 - 0 \cdot E[Y] = 0$.

But they are not independent: $P(Y = 0) = 1/3$, while $P(Y = 0 \mid X = 0) = 1$. Knowing X determines Y completely. A covariance of 0 only says there is no **linear** relationship.
</details>

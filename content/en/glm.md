## Why this topic exists

Linear regression assumes two things: $y$ is normally distributed (with constant variance), and its relationship with $x$ is a straight line. In real life both break often:
- **The kind of target:** an order count can't be negative and is a whole number; whether a customer churns is 0 or 1; an insurance claim amount is positive and right-skewed. Fitting a straight line to these can predict negative counts or a 130% probability.
- **The shape of the relationship:** income rises with age up to a point and then flattens; sales wave with the seasons.

This page covers two fixes: **GLMs** (Generalized Linear Models), which match the kind of target, and **splines** and **GAMs** for curved relationships.

> **In real life:** an insurer predicts the yearly number of claims. A model built with OLS treats young and old drivers with the same "plus this many claims" logic and predicts negative claims for some low-risk groups. With a Poisson GLM the effects become multiplicative ("young drivers have 1.8 times the claim rate"), predictions are never negative, and policies insured for different lengths of time are compared fairly with an offset.

## The three parts of a GLM

1. **Distribution:** which family does $y$ come from? (Normal, Bernoulli, Poisson, Gamma...)
2. **Linear predictor:** $\eta = \beta_0 + \beta_1 x_1 + \dots$ (as in OLS)
3. **Link function:** ties the mean to the linear predictor, $g(\mu) = \eta$.

| Target | Distribution | Link | Meaning of a coefficient |
|---|---|---|---|
| Continuous, symmetric | Normal | identity: $\mu = \eta$ | +1 unit of x → +β |
| 0 / 1 | Bernoulli | logit: $\log\frac{p}{1-p} = \eta$ | odds × $e^\beta$ ([Logistic regression](#lojistik)) |
| Count (0, 1, 2, ...) | Poisson | log: $\log\mu = \eta$ | mean × $e^\beta$ |
| Positive, skewed (amounts, durations) | Gamma | log | mean × $e^\beta$ |
| Many zeros + positive amounts | Tweedie | log | mean × $e^\beta$ |

OLS is a GLM with a normal distribution and identity link. GLMs are fitted by **maximum likelihood** instead of least squares ([MLE](#tahmin)) and report **deviance** instead of SSE.

## The log link: effects are multiplicative

Let $\log\mu = 0.5 + 0.3x$.
- $x = 0$: $\mu = e^{0.5} = 1.65$
- $x = 1$: $\mu = e^{0.8} = 2.23$
- $x = 2$: $\mu = e^{1.1} = 3.00$

Each extra unit multiplies the mean by $e^{0.3} = $ **1.35** (a 35% increase). The absolute increase grows (0.58, then 0.78). For many real phenomena this fits better than OLS's "constant increase per unit": a 35% increase is 3.5 orders on a 10-order day and 35 orders on a 100-order day.

## Poisson regression: an example read by hand

Emails sent (thousands) and orders received over 10 days:

| Emails (k) | 0 | 1 | 1 | 2 | 2 | 3 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|---|---|---|
| Orders | 3 | 3 | 7 | 7 | 5 | 9 | 5 | 9 | 10 | 23 |

Poisson regression: $\log\hat\mu = 1.133 + 0.300 \cdot \text{emails}$

| | Value | Reading |
|---|---|---|
| $e^{1.133}$ | 3.10 | Expected orders with no emails |
| $e^{0.300}$ | **1.35** | Each thousand emails raises orders by 35% |
| 95% confidence interval | [1.20, 1.52] | The increase is between 20% and 52% |
| Prediction, 3k | $e^{1.133 + 0.9} = 7.63$ | |
| Prediction, 6k | 18.76 | |
| Dispersion | 0.75 | ≈ 1, the Poisson assumption is reasonable |

OLS on the same data: $\hat y = 1.26 + 2.53 \cdot \text{emails}$. It gives a constant 2.5 orders per thousand emails and predicts 16.5 at 6k emails (actual 23). As growth speeds up, the straight line falls behind.

**Offset: counts observed over different durations.** Driver group A made 20 claims in 400 policy-years, group B 30 claims in 300 policy-years. The raw counts (20 and 30) can't be compared, because the durations differ. $\log(\text{policy-years})$ enters the model as a term with its coefficient fixed at 1 (the offset):

$$\log\mu = \log(\text{duration}) + \beta_0 + \beta_1 \cdot B$$

- $\mu$: the expected number of claims; $\text{duration}$: the exposure time (policy-years). $\log(\text{duration})$ is the offset: its coefficient is not estimated but fixed at 1.
- $\beta_0$: the log of group A's yearly claim rate; $\beta_1$: group B's difference from A (on the log scale); $B$: 1 for group B, 0 otherwise.

Result: $e^{\beta_0} = 0.05$ (A's yearly claim rate = 20/400), $e^{\beta_1} = $ **2.0** (B's rate is 30/300 = 0.10, twice A's).

## Overdispersion

In a Poisson model the variance equals the mean. In real count data the variance is often larger: on some days a campaign, a news item or an unobserved factor sends everything up. The check: **dispersion = Pearson χ² / degrees of freedom**. If it's ≈ 1, fine; above 2-3, Poisson's standard errors are too small and p-values too optimistic.

Fixes:
- **Quasi-Poisson:** same coefficients, standard errors scaled up by $\sqrt{\text{dispersion}}$.
- **Negative binomial:** models the variance as $\mu + \alpha\mu^2$.
- **Too many zeros:** zero-inflated or hurdle models.

<!-- sim:poislab -->

## Curved relationships: from polynomials to splines

**Polynomials** ($x, x^2, x^3, \dots$) are the first idea, but they have two problems: every term affects the whole $x$ range, and high-degree polynomials swing wildly at the ends, where data are sparse.

A **spline** splits the $x$ range into pieces at **knots** and fits a separate but connected curve to each piece.

**Linear spline (a broken line):** the "hinge" term $\max(0, x - k)$ switches on when $x$ passes the knot. For age ($x$) and a spending score, with the knot at 40:

$$\hat y = 10 + 2x - 2.5\max(0, x - 40)$$

| Age | Calculation | $\hat y$ |
|---|---|---|
| 30 | $10 + 60$ | 70 |
| 40 | $10 + 80$ | 90 |
| 50 | $10 + 100 - 2.5 \cdot 10$ | 85 |
| 60 | $10 + 120 - 2.5 \cdot 20$ | 80 |

The slope is 2 up to 40, then $2 - 2.5 = -0.5$. It's still a linear model: you only added a new column ($\max(0, x - 40)$), and it's fitted with OLS or a GLM. (ReLU in neural networks is the same idea: [Activation functions](#aktivasyon-loss).)

**Cubic spline:** each piece is cubic, with the first and second derivatives also continuous at the knots, so it looks smooth. A **natural spline** is forced to be linear at the ends, which reduces blow-ups there. Knots are usually placed at percentiles of $x$ (for example the 25th, 50th and 75th); the number of knots is the complexity knob.

<!-- sim -->

## GAM: each variable gets its own curve

A **Generalized Additive Model** replaces the $\beta_j x_j$ terms of a GLM with flexible curves:

$$g(\mu) = \beta_0 + f_1(x_1) + f_2(x_2) + \dots$$

- $\mu$: the expected value of the target; $g$: the link function (e.g. $\log$ for counts, logit for probabilities).
- $\beta_0$: the intercept; $f_j(x_j)$: a flexible curve showing the effect of variable $j$.

Each $f_j$ is a spline with many knots; a roughness penalty ($\lambda$) stops it from wiggling too much, and $\lambda$ is chosen with cross-validation. The result:
- **Flexible:** the shape of each variable's effect is learned from the data.
- **Interpretable:** because effects add up, each $f_j$ can be drawn and read on its own ("temperature raises sales up to 25°C, then lowers them").
- **Limitation:** it doesn't capture interactions by itself; if needed, terms like $f(x_1, x_2)$ are added by hand. Where interactions abound, tree-based models are stronger.

## Python

```python
import numpy as np, pandas as pd
import statsmodels.api as sm, statsmodels.formula.api as smf

d = pd.DataFrame({'emails': [0, 1, 1, 2, 2, 3, 3, 4, 5, 6],
                  'orders': [3, 3, 7, 7, 5, 9, 5, 9, 10, 23]})
m = smf.glm('orders ~ emails', d, family=sm.families.Poisson()).fit()
np.exp(m.params)                       # Intercept 3.10, emails 1.35
np.exp(m.conf_int())                   # emails [1.20, 1.52]
m.pearson_chi2 / m.df_resid            # dispersion 0.75

# A rate model with an offset
c = pd.DataFrame({'group': ['A', 'B'], 'claims': [20, 30], 'years': [400, 300]})
smf.glm('claims ~ group', c, family=sm.families.Poisson(),
        offset=np.log(c.years)).fit().params.pipe(np.exp)   # 0.05, B: 2.0

# With overdispersion
smf.glm('orders ~ emails', d, family=sm.families.NegativeBinomial()).fit()

# Splines in scikit-learn (a penalized spline ≈ a one-variable GAM)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import SplineTransformer
from sklearn.linear_model import RidgeCV
spline = make_pipeline(SplineTransformer(n_knots=10, degree=3),
                       RidgeCV(alphas=np.logspace(-4, 2, 20)))
# spline.fit(X[['age']], y)

# Splines in a formula: statsmodels / patsy
# smf.ols('income ~ bs(age, df=5) + sex', df).fit()
```

## Common mistakes

- **Fitting OLS to count data:** negative predictions, growing variance, a wrongly additive effect.
- **Reading a Poisson coefficient directly:** 0.3 isn't "+0.3 orders" but $e^{0.3} = 1.35$ times.
- **Ignoring different observation durations:** a difference in counts may come from a difference in duration; use an offset.
- **Not checking dispersion:** with overdispersion, p-values are too optimistic.
- **High-degree polynomials:** predictions blow up at the ends; use splines.
- **Fitting a many-knot spline without a penalty:** memorization; either choose the number of knots with CV or use a penalized spline/GAM.

## Test yourself

<details><summary><b>1. In a Poisson model a variable's coefficient is −0.2. How do you read it?</b></summary>

When this variable rises by 1 unit, the expected count is multiplied by $e^{-0.2} = $ **0.82**: about an **18% decrease**.
</details>

<details><summary><b>2. Store A got 50 complaints in 200 days, store B 25 complaints in 50 days. What is the ratio of their daily complaint rates?</b></summary>

A: 50/200 = 0.25; B: 25/50 = 0.5. The ratio is **2**: B's rate is twice A's. A Poisson model with an offset ($\log$ days) also gives $e^{\beta_B} = 2$.
</details>

<details><summary><b>3. A Poisson model has Pearson χ² = 240 with 60 degrees of freedom. What do you do?</b></summary>

Dispersion = 240/60 = **4**: serious overdispersion. Standard errors are about $\sqrt 4 = 2$ times too small. Use negative binomial or quasi-Poisson.
</details>

<details><summary><b>4. For the model $\hat y = 5 + 3x - 4\max(0, x - 10)$, what are the predictions at x = 8 and x = 14, and what is the slope after 10?</b></summary>

x = 8: $5 + 24 = $ **29**. x = 14: $5 + 42 - 16 = $ **31**. The slope after 10 is $3 - 4 = $ **−1**.
</details>

<details><summary><b>5. In insurance claim amount data, 90% of policies are zero and the rest are positive and very skewed. Which GLM family?</b></summary>

**Tweedie** (with a power parameter between 1 and 2): it models a point mass at zero and a positive, skewed part together. Alternative: a two-part model (is there a claim: logistic; if so, the amount: Gamma).
</details>

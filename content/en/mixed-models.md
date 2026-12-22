## Why this topic exists

Data often come **grouped**: students in schools, customers in stores, many measurements of the same patient, many sessions of the same user. Observations in the same group resemble each other. Ignoring that causes two problems:
1. **Small groups' estimates are unreliable:** the mean of a store with 2 customers is mostly luck.
2. **Standard errors are too small:** it looks like 1,000 observations, but the information really comes from 50 schools.

A **mixed model** (hierarchical model, multilevel model) models the differences between groups as a separate variance and pulls each group's estimate toward the overall mean according to how reliable its data are: **partial pooling**.

> **In real life:** a chain measures an average basket of 180 TL at a branch that opened 3 days ago; the chain average is 110 TL. It's too early to say "the new branch is great": 40 customers in 3 days, and baskets vary a lot. A mixed model pulls this branch's estimate toward the chain average; how far depends on the true differences between branches and how variable baskets are. As data accumulate, the estimate moves toward the branch's own mean. That way the campaign budget isn't allocated on the luck of the first week.

## Three strategies

| | What it does | Problem |
|---|---|---|
| Complete pooling | Ignore groups, one mean for everyone | Erases real differences |
| No pooling | Estimate each group separately (dummy variables) | Mistakes noise for real differences in small groups |
| **Partial pooling** | Pull a group's mean toward the overall mean **in proportion to its reliability** | Requires estimating the between-group variance |

## The shrinkage formula

The simplest mixed model is the random intercept model:

$$y_{ij} = \beta_0 + u_j + \varepsilon_{ij}, \qquad u_j \sim N(0, \tau^2), \quad \varepsilon_{ij} \sim N(0, \sigma^2)$$

- $y_{ij}$: observation $i$ (e.g. a customer's basket) in group $j$ (e.g. a store).
- $\beta_0$: the overall mean across groups; $u_j$: group $j$'s departure from that mean; $\varepsilon_{ij}$: the individual's departure from their group's mean.
- $N(0, \tau^2)$: a normal distribution with mean 0 and variance $\tau^2$.

$\tau$: how much the groups' true means differ from each other. $\sigma$: how spread out individuals are within a group. The estimate for group $j$:

$$\hat\theta_j = w_j \bar y_j + (1 - w_j)\hat\mu, \qquad w_j = \frac{\tau^2}{\tau^2 + \sigma^2 / n_j}$$

- $\hat\theta_j$: the estimated mean of group $j$; $\bar y_j$: the mean of the group's own data; $\hat\mu$: the mean across all groups.
- $n_j$: the number of observations in the group.

$w_j$ is the weight given to the group's **own data**. $\sigma^2/n_j$ is the noise in the group mean: it shrinks as $n_j$ grows, and $w_j$ approaches 1.

**Example:** overall mean $\mu = 110$ TL, $\tau = 15$, $\sigma = 40$.

| Store | Customers ($n_j$) | Own mean | $w_j$ | Mixed model estimate |
|---|---|---|---|---|
| A | 200 | 120 | $\frac{225}{225 + 8} = 0.97$ | **119.7** |
| B | 5 | 180 | $\frac{225}{225 + 320} = 0.41$ | **138.9** |
| C | 50 | 95 | 0.88 | **96.9** |
| D | 2 | 40 | $\frac{225}{225 + 800} = 0.22$ | **94.6** |

A has 200 customers, so its estimate is almost its own mean. B's 180 comes from 5 customers and is pulled more than halfway toward the mean. D's 40 comes from 2 customers; the model barely believes it. The ranking changes too: on raw means B is first and D last; in the mixed model the gap is much more measured.

This is the same idea as smoothing in [target encoding](#kodlama) and Bayesian [hierarchical models](#bayes-cikarim): little data, little trust.

<!-- sim -->

## ICC: how much do groups matter?

The **intraclass correlation** tells how much of the total variance comes from between groups:

$$ICC = \frac{\tau^2}{\tau^2 + \sigma^2}$$

In the example above $225 / (225 + 1600) = 0.12$: 12% of basket differences come from the store and 88% from the customer. The correlation between two customers' baskets at the same store is also 0.12.

**Design effect:** if you ignore the groups, with groups of $m$ observations each, the variance is underestimated by a factor of

$$DEFF = 1 + (m - 1) \cdot ICC$$

With $m = 20$ and $ICC = 0.1$, $DEFF = 2.9$: 1,000 observations in 50 groups carry as much information as 345 independent ones. Standard errors come out $\sqrt{2.9} = 1.7$ times too small, and some "significant" results aren't.

## Random slopes: each group's own slope

A random intercept gives each group a different level. A **random slope** also lets a variable's effect vary from group to group:

$$y_{ij} = (\beta_0 + u_{0j}) + (\beta_1 + u_{1j}) x_{ij} + \varepsilon_{ij}$$

Example: the effect of a price increase on sales differs by region. The model learns both the average price effect ($\beta_1$) and how much regions deviate from it ($u_{1j}$, with variance $\tau_1^2$). A region with little data still has its slope pulled toward the average slope.

## Fixed or random?

| Make groups a random effect | Make groups a fixed effect (dummies) |
|---|---|
| The groups are a sample from a larger population (stores, schools) | The groups themselves are of interest and few (3 regions) |
| You need predictions for new, unseen groups too | Predictions for these groups only are enough |
| Some groups have little data | Every group has plenty of data |
| Enough groups (roughly 5+, ideally 20+) | Very few groups; $\tau$ can't be estimated reliably |

In econometrics "fixed effects" usually means group dummies, used to remove unobserved group-level confounders ([Difference-in-differences](#did)). Same name, somewhat different purpose.

## Python

```python
import pandas as pd, statsmodels.formula.api as smf

# Shrinkage by hand (assume τ, σ, μ are known)
mu, tau, sigma = 110, 15, 40
m = pd.DataFrame({'store': list('ABCD'), 'n': [200, 5, 50, 2], 'mean': [120, 180, 95, 40]})
m['w'] = tau**2 / (tau**2 + sigma**2 / m.n)
m['estimate'] = m.w * m['mean'] + (1 - m.w) * mu   # 119.7, 138.9, 96.9, 94.6

# Mixed model from individual rows (df: one row per customer)
# Random intercept
# r = smf.mixedlm('basket ~ 1', df, groups=df['store']).fit()
# r.summary(); r.cov_re (τ²); r.scale (σ²); r.random_effects (u_j)

# With predictors and a random slope
# r = smf.mixedlm('sales ~ price + promo', df, groups=df['region'],
#                 re_formula='~price').fit()
```

R's `lme4` writes the same model as `sales ~ price + promo + (1 + price | region)`. For logistic or Poisson targets you use a generalized linear mixed model (GLMM).

## Common mistakes

- **Plain OLS on grouped data:** standard errors are too small; at the very least use cluster-robust standard errors.
- **Ranking the raw means of small groups:** the best and worst lists fill up with small groups' luck.
- **A random effect with 3-4 groups:** $\tau$ can't be estimated and the result is unstable.
- **Thinking shrinkage "distorts the data":** the goal is the smallest average error against the truth, not for each individual group; in the simulation, partial pooling has the lowest total error.
- **Splitting the same group across train and test:** a model that memorizes the group effect looks too good on test; use [GroupKFold](#capraz-dogrulama).

## Test yourself

<details><summary><b>1. τ = 10, σ = 30. A group has 9 observations. What weight does its own mean get? What if it had 90?</b></summary>

$\sigma^2/n = 900/9 = 100$, $w = 100/(100+100) = $ **0.5**. With 90 observations $900/90 = 10$, $w = 100/110 = $ **0.91**.
</details>

<details><summary><b>2. The overall mean is 50, a group's mean is 80 and w = 0.25. What is the mixed model estimate?</b></summary>

$0.25 \cdot 80 + 0.75 \cdot 50 = $ **57.5**.
</details>

<details><summary><b>3. What is the ICC for τ = 10, σ = 30? What is the design effect for classes of 25 students?</b></summary>

$ICC = 100/(100+900) = $ **0.1**. $DEFF = 1 + 24 \cdot 0.1 = $ **3.4**: ignoring the groups makes standard errors $\sqrt{3.4} \approx 1.8$ times too small.
</details>

<details><summary><b>4. The between-group variance τ² is estimated at almost 0. What does the mixed model do?</b></summary>

All the $w_j$ go to 0: the model falls back to **complete pooling** and tells every group the overall mean. The data show no real difference between groups.
</details>

<details><summary><b>5. You have production data from just 3 factories, and the question is "do these three factories differ?". Random or fixed?</b></summary>

**Fixed** (factory dummies). The three factories themselves are of interest, and with 3 groups $\tau$ can't be estimated reliably.
</details>

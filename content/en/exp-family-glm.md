The [GLMs, splines and GAMs](#glm) page built the GLM from three parts (distribution, linear predictor, link function) and read a Poisson regression. This page steps back to answer: why do the normal, Bernoulli, Poisson and gamma distributions all fit the same GLM framework? Why is the logit the "natural" link for logistic regression and the log for Poisson? How is the model trained? When should probit or cloglog be chosen over logit, and how are their outputs read? At the centre of the answer is the **exponential family**: a shared mathematical form of the distributions used in GLMs, and the ready-made results that form gives.

**In short:** the exponential family is the shared form of the distributions used in GLMs; the mean, the variance, the natural link and the training algorithm (IRLS) all follow directly from it.

## What is the exponential family?

The **exponential family** is the family of distributions whose probability function can be written as:

$$
p(y \mid \theta, \phi) = \exp\!\left( \frac{y\,\theta - A(\theta)}{\phi} + c(y, \phi) \right)
$$

**Terms:**
- $y$: the observed value (0/1, a count, an amount).
- $\theta$: the **natural parameter**; it sets the location of the distribution and multiplies $y$ linearly.
- $A(\theta)$: the **log-partition function**, the term that makes probabilities sum to 1. All the moments of the distribution come from it.
- $\phi$: the **dispersion parameter**, the scale of the spread. It is 1 for Bernoulli and Poisson and $\sigma^2$ for the normal.
- $c(y, \phi)$: the remaining normalizing term, which does not depend on $\theta$.

The power of this form is that the derivatives of $A(\theta)$ give the mean and the variance. Since the probabilities integrate to 1, the derivative of that integral with respect to $\theta$ is zero, and from this

$$
\mathbb{E}[y] = \mu = A'(\theta), \qquad \operatorname{Var}(y) = \phi\, A''(\theta) = \phi\, V(\mu)
$$

- $A'(\theta)$: the first derivative of $A$, which gives the mean; $A''(\theta)$: the second derivative, which gives the variance (once multiplied by $\phi$).
- $\phi$: the dispersion parameter, a scale that stretches or shrinks the variance (1 for Poisson and Bernoulli).

$V(\mu)$ is the **variance function**: it says how the variance depends on the mean. Choosing the right distribution in a GLM is really choosing the variance-mean relationship in the data.

**Worked example: putting the Bernoulli in the form.** A customer's card is approved ($y = 1$) or not ($y = 0$); the approval probability is $p$.

| Step | Calculation | Result |
|---|---|---|
| 1 | Probability function | $p^y (1-p)^{1-y}$ |
| 2 | Take the log and write as an exponent | $\exp\big(y \log p + (1-y)\log(1-p)\big)$ |
| 3 | Collect the terms in $y$ | $\exp\big(y \log\frac{p}{1-p} + \log(1-p)\big)$ |
| 4 | Natural parameter | $\theta = \log\frac{p}{1-p}$ (the logit!) |
| 5 | Write $p$ in terms of $\theta$, $A(\theta) = -\log(1-p)$ | $A(\theta) = \log(1 + e^\theta)$ |
| 6 | $A'(\theta)$ | $\frac{e^\theta}{1+e^\theta} = p$ (the mean) |
| 7 | $A''(\theta)$ | $p(1-p)$ (the variance) |

Step 4 shows why the logit is "natural" for logistic regression: the Bernoulli's natural parameter is exactly the log-odds.

Doing the same for the other distributions gives this table:

| Distribution | Used for | Natural parameter $\theta$ | $A(\theta)$ | Variance function $V(\mu)$ | Canonical link |
|---|---|---|---|---|---|
| Normal | Continuous, symmetric | $\mu$ | $\theta^2/2$ | 1 (constant) | identity |
| Bernoulli / binomial | Yes-no, proportions | $\log\frac{p}{1-p}$ | $\log(1+e^\theta)$ | $\mu(1-\mu)$ | logit |
| Poisson | Counts | $\log\mu$ | $e^\theta$ | $\mu$ | log |
| Gamma | Positive, right-skewed amounts | $-1/\mu$ | $-\log(-\theta)$ | $\mu^2$ | inverse (log in practice) |
| Inverse Gaussian | Positive, very skewed durations | $-1/(2\mu^2)$ | $-\sqrt{-2\theta}$ | $\mu^3$ | $1/\mu^2$ |

The variance function column matters most in practice. In count data the variance grows with the mean (Poisson); in insurance claim amounts the standard deviation grows in proportion to the mean (gamma, a constant coefficient of variation); the normal assumes a constant variance.

**In short:** in the exponential family the mean is $A'(\theta)$ and the variance $\phi A''(\theta)$; each distribution has its own variance-mean relationship and a natural link.

## Ready-made results of the exponential family

Choosing a distribution that fits this form gives several important properties for free:

- **Sufficient statistic:** everything needed from the data is in $\sum y_i$ (and $X^\top y$ in a GLM); individual observations need not be kept.
- **MLE is moment matching:** setting the derivative of the log-likelihood to zero with the canonical link gives $X^\top y = X^\top \hat\mu$. The predicted means balance the observed values "in the direction of every variable". In a logistic regression with an intercept, the average predicted probability is exactly the observed rate.
- **The log-likelihood is concave:** with the canonical link there is a single global optimum and no local optima.
- **Conjugate priors exist:** the beta-binomial and gamma-Poisson pairs on the [Bayesian ML](#bayesian-ml) page come from here.
- **Maximum entropy:** among distributions that fix given moments, the one with the fewest assumptions is a member of the exponential family (Jaynes).

**In short:** the exponential family brings sufficient statistics, a concave log-likelihood, moment matching and conjugate priors together; this is why GLMs are so robust.

## How a GLM is trained: IRLS

In a GLM, $g(\mu_i) = \eta_i = x_i^\top \beta$. Newton's method (Fisher scoring) is used to maximize the log-likelihood. Thanks to the exponential family structure, each Newton step becomes a **weighted least squares** problem, which is why the algorithm is called **iteratively reweighted least squares** (IRLS):

$$
\beta^{(k+1)} = \big(X^\top W X\big)^{-1} X^\top W z, \qquad z_i = \eta_i + (y_i - \mu_i)\, g'(\mu_i), \qquad W_{ii} = \frac{1}{V(\mu_i)\, g'(\mu_i)^2}
$$

**Terms:**
- $z_i$: the **working response**, the response linearized around the current estimate.
- $W_{ii}$: the observation weight. Observations with large variance get small weight; with the canonical link $W_{ii} = V(\mu_i)$ (for logit, $\mu_i(1-\mu_i)$).
- $g'(\mu)$: the derivative of the link function.
- At each iteration $\mu$ is updated, the weights are recomputed and a new weighted regression is solved.

IRLS on the card approval data (3,000 applications, income and number of late payments):

| Iteration | Intercept | Income | Late | Log-likelihood |
|---|---|---|---|---|
| 1 | −0.217 | 0.786 | −0.379 | −1666.73 |
| 2 | −0.238 | 1.012 | −0.517 | −1646.96 |
| 3 | −0.239 | 1.045 | −0.540 | −1646.64 |
| 4 | −0.239 | 1.046 | −0.540 | −1646.64 |

It converges in four iterations; near the optimum Newton's method roughly doubles the number of correct digits at each step (quadratic convergence). Statsmodels and R's glm function use exactly this algorithm.

**In short:** IRLS solves a weighted regression at each step; the weights come from the variance function, and convergence usually takes a few iterations.

## Probit, logit and cloglog: the same question, different links

An intuitive way to model a yes-no outcome is the **latent variable** view: each application has an unseen "approval score", $y^* = x^\top \beta + \varepsilon$, and the application is approved if the score is above zero. The probability is $P(y = 1) = P(\varepsilon > -x^\top\beta) = F(x^\top \beta)$; the link function is the inverse of the latent error's distribution $F$.

| Model | Latent error $\varepsilon$ | $P(y = 1)$ | Reading the coefficient |
|---|---|---|---|
| Logit | Logistic (sd ≈ 1.81) | $\frac{1}{1 + e^{-\eta}}$ | $e^{\beta}$ = **odds ratio** |
| Probit | Standard normal (sd 1) | $\Phi(\eta)$ | $\beta$ = shift of the latent score in standard deviations |
| Cloglog | Gumbel (asymmetric) | $1 - e^{-e^\eta}$ | $e^{\beta}$ = **hazard ratio** |

**Terms:**
- $\eta = x^\top \beta$: the linear predictor.
- $\Phi$: the standard normal CDF.
- Odds ratio: how many times the odds $p/(1-p)$ multiply when the variable rises by one unit.
- Hazard ratio: cloglog models the probability of at least one event within a period; its coefficients multiply the event rate, as in the Cox model ([survival analysis](#survival)).

The logit and probit curves are almost the same in the middle; only their scales differ. Because the logistic distribution has standard deviation $\pi/\sqrt3 \approx 1.81$, logit coefficients come out about 1.6 to 1.8 times larger than probit ones. So comparing coefficients directly across models is wrong. What is comparable is the effect on the probability scale: the **average marginal effect**, how much the predicted probability changes on average when the variable rises a little.

Results of the three models on the card approval data:

| | Logit | Probit | Cloglog |
|---|---|---|---|
| Income coefficient | 1.046 | 0.622 | 0.777 |
| Late-payment coefficient | −0.540 | −0.313 | −0.409 |
| AIC | 3299.3 | 3301.4 | 3300.9 |
| Average marginal effect of income | 0.194 | 0.194 | 0.190 |

The coefficients look very different (logit/probit ratios of 1.68 and 1.72), but the effect of income on the probability is almost the same in all three: a one standard deviation rise in income raises the approval probability by about 19 points on average. The AIC differences are below 2; the data cannot tell the three links apart.

**Interpretation: which one to choose?**
- **Logit:** the odds ratio is the easiest reading to explain to business units; it is standard in credit scoring (WoE + logistic). Its tails are slightly heavier than probit's.
- **Probit:** natural when the latent variable is assumed normal. Preferred in econometrics, in the Heckman selection model, and when several correlated binary outcomes are modelled together (multivariate probit). Its coefficient cannot be read as odds; report marginal effects.
- **Cloglog:** suits rare events or modelling the probability of "at least once" in a period (discrete-time survival, default within a month). It is asymmetric: the probability rises slowly from 0 and approaches 1 quickly.

**In short:** logit, probit and cloglog differ in the distribution of the latent error; their coefficients are on different scales, so models should be compared by marginal effects and AIC.

<!-- sim -->

**How to read the chart:** the solid blue line is the logit curve, the dashed pink line probit and the dotted black line cloglog. With probit coefficients "same as logit", probit looks much steeper. Choosing "logit / 1.7" makes logit and probit almost overlap, differing only at the ends. Cloglog stays asymmetric either way. The boxes below show the probability and the slope (the marginal effect) at the chosen $x$.

## Reading GLM output

| Output | What it says | How to read it |
|---|---|---|
| Coefficient and link | Effect on the $\eta$ scale | With a log link $e^\beta$ is a multiplier (rate ratio), with logit an odds ratio, with probit a shift of the latent score in sd. |
| Standard error, z, p-value | Uncertainty of the coefficient | Based on the Wald test. With overdispersion SEs come out too small and p-values too optimistic. |
| Deviance | How much worse the model fits than the saturated model | The deviance difference between two nested models is approximately $\chi^2$ (likelihood ratio test). |
| Pearson $\chi^2$ / df | Dispersion estimate | Should be near 1. Clearly larger means overdispersion: use quasi-Poisson or negative binomial. |
| AIC | Balance of fit and complexity | On the same data, smaller is preferred; differences below 2 are not meaningful. |

**An overdispersion example.** Model late-payment counts with income; the data are actually more variable than Poisson (negative binomial):

| | Poisson | Negative binomial ($\alpha = 0.5$) |
|---|---|---|
| Income coefficient | 0.427 | 0.420 |
| SE of income | 0.016 | 0.021 |
| Pearson $\chi^2$/df | 1.669 | 1.000 |
| AIC | 9632.9 | 9192.9 |

The coefficients are almost identical, so Poisson estimates the mean correctly. But the Pearson ratio is 1.67: the variance is 67% larger than Poisson assumes, and Poisson understates the standard error by about 25%. The negative binomial brings the dispersion to 1, corrects the SE and lowers the AIC by 440 points.

**In short:** in GLM output, read each coefficient according to its link, check the dispersion, and compare models by deviance difference or AIC.

## Where do sources differ?

| Topic | One view | Another view |
|---|---|---|
| Is the canonical link required? | McCullagh and Nelder stress the statistical advantages of the canonical link (sufficient statistics, concave likelihood). | In practice non-canonical links, such as log for gamma or probit for binomial, are often preferred for interpretability; the choice should follow the fit to the data. |
| Logit or probit? | Econometrics textbooks often use probit for its latent variable reading. | Biostatistics and ML take logit as the default for its odds ratio reading and easy computation; Agresti notes that the difference rarely matters in practice. |
| Fixing overdispersion | Quasi-likelihood (quasi-Poisson) only corrects SEs and is the simplest fix. | The negative binomial gives a full probability model, so AIC and prediction intervals can be used; Ver Hoef and Boveng show the two weight observations differently. |
| Marginal effects or coefficients | Econometrics treats reporting marginal effects as standard. | Epidemiology reports odds ratios and rate ratios directly, since they do not depend on covariate values. |

## In Python

The code has three steps. The first models approval decisions on 3,000 card applications with logit, probit and cloglog, and compares the coefficients, AIC and the average marginal effect of income. The second trains the logit model by hand with IRLS and shows the iterations. The third models late-payment counts with Poisson and negative binomial and compares their dispersion.

```python
import numpy as np, pandas as pd
import statsmodels.api as sm
from scipy.stats import norm
pd.set_option("display.width", 200, "display.max_columns", None)

# 1) Credit card application approval: the same data with logit, probit and cloglog
rng = np.random.default_rng(7)
n = 3000
income = rng.normal(0, 1, n)                                     # standardized income
late = rng.poisson(0.8, n)                                   # number of late payments in the last year
z = -0.3 + 1.1 * income - 0.6 * late + rng.logistic(size=n)   # latent "approval score"
y = (z > 0).astype(int)
X = sm.add_constant(np.column_stack([income, late]))
B = sm.families.Binomial
models = {"logit": sm.GLM(y, X, family=B()).fit(),
            "probit": sm.GLM(y, X, family=B(sm.families.links.Probit())).fit(),
            "cloglog": sm.GLM(y, X, family=B(sm.families.links.CLogLog())).fit()}
table = pd.DataFrame({k: m.params for k, m in models.items()}, index=["intercept", "income", "late"])
table.loc["AIC"] = [m.aic for m in models.values()]
table.loc["deviance"] = [m.deviance for m in models.values()]
print(table.round(3))
print("logit / probit coefficient ratio:", (models["logit"].params[1:] / models["probit"].params[1:]).round(2))

# average marginal effect: how many points does approval probability rise when income goes up 1 sd?
for k, m in models.items():
    eta = X @ m.params
    if k == "logit": dens = np.exp(eta) / (1 + np.exp(eta)) ** 2
    elif k == "probit": dens = norm.pdf(eta)
    else: dens = np.exp(eta - np.exp(eta))
    print(f"{k:8s} average marginal effect of income: {np.mean(dens * m.params[1]):.3f}")

# 2) Write IRLS by hand: for logit, Newton = weighted least squares
beta = np.zeros(3)
steps = []
for it in range(6):
    eta = X @ beta; mu = 1 / (1 + np.exp(-eta))
    W = mu * (1 - mu)                                           # variance function V(μ) = μ(1-μ)
    zt = eta + (y - mu) / W                                     # working response
    beta = np.linalg.solve(X.T @ (W[:, None] * X), X.T @ (W * zt))
    ll = np.sum(y * (X @ beta) - np.log1p(np.exp(X @ beta)))
    steps.append({"iteration": it + 1, "intercept": beta[0], "income": beta[1], "late": beta[2], "log-likelihood": ll})
print(pd.DataFrame(steps).round(4))

# 3) Late-payment counts: Poisson or negative binomial? Decide with the Pearson dispersion
mu_true = np.exp(0.2 + 0.4 * income)
k_ = rng.negative_binomial(2, 2 / (2 + mu_true))                # overdispersed count data
Xp = sm.add_constant(income)
po = sm.GLM(k_, Xp, family=sm.families.Poisson()).fit()
nb = sm.GLM(k_, Xp, family=sm.families.NegativeBinomial(alpha=0.5)).fit()
print(pd.DataFrame({"Poisson": [*po.params, po.bse[1], po.pearson_chi2 / po.df_resid, po.aic],
                    "NegBin (α=0.5)": [*nb.params, nb.bse[1], nb.pearson_chi2 / nb.df_resid, nb.aic]},
                   index=["intercept", "income", "income SE", "Pearson χ²/df", "AIC"]).round(3))
```

Output:

```
              logit    probit   cloglog
intercept    -0.239    -0.148    -0.606
income        1.046     0.622     0.777
late         -0.540    -0.313    -0.409
AIC        3299.280  3301.357  3300.911
deviance   3293.280  3295.357  3294.911
logit / probit coefficient ratio: [1.68 1.72]
logit    average marginal effect of income: 0.194
probit   average marginal effect of income: 0.194
cloglog  average marginal effect of income: 0.190
   iteration  intercept  income    late  log-likelihood
0          1    -0.2166  0.7860 -0.3786      -1666.7292
1          2    -0.2380  1.0123 -0.5171      -1646.9621
2          3    -0.2394  1.0453 -0.5398      -1646.6403
3          4    -0.2394  1.0459 -0.5403      -1646.6401
4          5    -0.2394  1.0459 -0.5403      -1646.6401
5          6    -0.2394  1.0459 -0.5403      -1646.6401
                Poisson  NegBin (α=0.5)
intercept         0.222           0.223
income            0.427           0.420
income SE         0.016           0.021
Pearson χ²/df     1.669           1.000
AIC            9632.913        9192.852
```

The hand-written IRLS reaches statsmodels' logit coefficients (−0.239, 1.046, −0.540) exactly by the fourth iteration. The logit/probit coefficient ratio is between 1.68 and 1.72, inside the range theory predicts. The marginal effects of the three models are between 0.190 and 0.194: the choice of link does not change the interpretation, only the scale of the coefficients. In the Poisson model the Pearson ratio is 1.67, showing overdispersion; the negative binomial brings it down to 1.00.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Comparing logit and probit coefficients directly | The probit effect looks "smaller" | Compare average marginal effects or predictions on the probability scale. |
| Overdispersion | Pearson $\chi^2$/df clearly above 1, very small p-values | Use quasi-Poisson, negative binomial or robust (sandwich) standard errors. |
| Wrong variance function | Residuals fan out as the mean grows | Look at the variance-mean relationship: constant means normal, growing with $\mu$ Poisson, growing with $\mu^2$ gamma. |
| Complete separation | Logit coefficients run to infinity, IRLS does not converge | Firth penalized regression, L2 regularization, or merging categories. |
| Rare events | Logit probabilities are systematically off | Try cloglog, use the King and Zeng correction or regularization. |
| Excess zeros | Far more zeros in count data than the model predicts | Use a zero-inflated or hurdle model. |
| Wrong link | The calibration curve bends at the ends | Compare alternative links with AIC and a calibration plot. |

## Test yourself

1. How do you show that a distribution belongs to the exponential family? Find the natural parameter and $A(\theta)$ for the Poisson.
2. Why is $A'(\theta) = \mu$ true? Explain the main idea of the derivation in one sentence.
3. Why would you choose a gamma distribution rather than a normal for insurance claim amounts? Explain in terms of the variance function.
4. Where do the observation weights in IRLS come from? Which observations get less weight in a logit model?
5. How do you read a probit coefficient of 0.6? About what would a similar logit coefficient be?
6. Why is cloglog a sensible choice for modelling the probability of default within a month?
7. A Poisson model gives Pearson $\chi^2$/df = 2.5. What does this show, and what do you do?

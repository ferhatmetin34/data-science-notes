## Why this topic exists

A bank sends more campaign offers to some customers and asks: **"How much does one extra offer raise a customer's monthly spending?"** The trouble is that offers are not sent at random. The CRM team sends more offers to customers who already spend a lot, earn more and open the app often. Those customers would spend a lot without the offers too. Anyone who looks at the raw relationship between offer count and spending credits the offer with the effect of the customer profile.

The classic fix is to put these differences (the confounders) into a regression as control variables. But real CRM data has **hundreds** of confounders, and their relationship with spending is not linear: age has an inverted U, income works on a log scale, season interacts with everything. Writing all of that into a regression in the right functional form is close to impossible.

**Double Machine Learning** (DML, Chernozhukov et al., 2018) says: **let ML models learn** the complicated effect of the confounders (random forest, gradient boosting, whatever you like), but do not try to read the treatment effect off an ML model. Instead:

1. Predict **spending** from the confounders with ML and keep the part it cannot predict (the residual).
2. Predict **offer count** from the confounders with ML and keep the residual.
3. Regress the spending residual on the offer residual. The slope is the treatment effect.

That is where the name comes from: **two** ML models (double), plus one simple regression. The method has two small but important pieces: **Neyman orthogonality** (the result survives when the ML models are somewhat wrong) and **cross-fitting** (the result survives when the models memorize). We will see both with numbers below.

> **In real life:** Price elasticity is one of the most common uses of DML. An e-commerce company cannot change prices at random; prices are set by demand, season, competitors and stock. So the question "if price rises 1%, by what percent do sales fall?" requires cleaning out all the variables that set the price, with ML. Microsoft's **EconML** library and the **DoubleML** package were written for this job.

## The core idea: "controlling for" means taking residuals

Start with an old theorem DML rests on: **Frisch-Waugh-Lovell (FWL)**. It says that when you regress $Y$ on both $D$ and $X$, the coefficient on $D$ is **exactly the same** as the result of these steps:

1. Regress $Y$ on $X$ and take the residual: $\tilde Y = Y - \hat E[Y\mid X]$.
2. Regress $D$ on $X$ and take the residual: $\tilde D = D - \hat E[D\mid X]$.
3. Regress $\tilde Y$ on $\tilde D$.

The intuition: "controlling for $X$" means removing **everything $X$ can explain** from both $Y$ and $D$. What is left in $\tilde D$ is the part of the offer count that the customer profile **cannot explain**: two customers with the same profile, one of whom happens to get one extra offer. That part works like a small natural experiment.

### Worked example: 6 customers, 2 segments

The bank splits customers into two segments: **A** (standard) and **B** (premium). Offers sent last month $D$ and monthly spending $Y$ (hundreds of TL):

| Customer | Segment | Offers $D$ | Spending $Y$ |
|---|---|---|---|
| A1 | A | 0 | 100 |
| A2 | A | 1 | 130 |
| A3 | A | 1 | 120 |
| B1 | B | 2 | 350 |
| B2 | B | 3 | 380 |
| B3 | B | 3 | 370 |

**Naive estimate.** Regress $Y$ on $D$ across all customers and the slope is **106.8**: "one offer raises spending by 10,680 TL." That is absurdly large, because segment B both gets more offers and already spends far more. The slope has absorbed the segment gap.

**FWL estimate.** Here the only confounder is the segment. "Predicting $Y$ from $X$" is the segment mean, and "predicting $D$ from $X$" is the segment's average offer count:

- Segment A: $\bar D_A = 2/3 \approx 0.67$, $\bar Y_A = 116.7$
- Segment B: $\bar D_B = 8/3 \approx 2.67$, $\bar Y_B = 366.7$

Residuals:

| Customer | $\tilde D = D - \bar D_{seg}$ | $\tilde Y = Y - \bar Y_{seg}$ | $\tilde D \cdot \tilde Y$ | $\tilde D^2$ |
|---|---|---|---|---|
| A1 | −0.67 | −16.7 | 11.1 | 0.44 |
| A2 | 0.33 | 13.3 | 4.4 | 0.11 |
| A3 | 0.33 | 3.3 | 1.1 | 0.11 |
| B1 | −0.67 | −16.7 | 11.1 | 0.44 |
| B2 | 0.33 | 13.3 | 4.4 | 0.11 |
| B3 | 0.33 | 3.3 | 1.1 | 0.11 |
| **Total** | | | **33.3** | **1.33** |

$$\hat\theta = \frac{\sum \tilde D_i \tilde Y_i}{\sum \tilde D_i^2} = \frac{33.3}{1.33} = \mathbf{25}$$

So **within a segment**, a customer who gets one extra offer spends about 2,500 TL more. The segment gap was removed when we took residuals: 106.8 → 25.

### All DML changes: ML instead of segment means

In real life there are no neat segments; $X$ is 200 variables such as age, income, city, product holdings, past spending and app usage, and "the average of customers with the same profile" cannot be computed directly. DML replaces the two averages in FWL with **ML models**:

- $\hat\ell(X)$: a model that predicts spending from $X$ (LightGBM, say). This is $E[Y\mid X]$.
- $\hat m(X)$: a model that predicts offer count from $X$. This is $E[D\mid X]$. With a binary treatment it is the **propensity score**.

The structure the model assumes (the **partially linear model**):

$$Y = \theta D + g(X) + \varepsilon, \qquad D = m(X) + v$$

- $Y$: the outcome; $D$: the treatment (e.g. the discount rate); $X$: all the other variables; $\theta$: the effect we want.
- $g(X)$: the effect of $X$ on the outcome; $m(X)$: how $X$ determines the treatment; $\varepsilon$, $v$: the unexplained parts.

$g$ and $m$ can be as complicated as they like; the only assumption is that the effect of $D$ is constant ($\theta$). The estimate:

$$\hat\theta = \frac{\sum_i \big(D_i - \hat m(X_i)\big)\big(Y_i - \hat\ell(X_i)\big)}{\sum_i \big(D_i - \hat m(X_i)\big)^2}$$

- $\hat m(X_i)$: the ML model's prediction of $D$; $\hat\ell(X_i)$: the ML model's prediction of $Y$.
- $D_i - \hat m(X_i)$ and $Y_i - \hat\ell(X_i)$: the two residuals; $\hat\theta$ is the regression slope of one residual on the other.

## Why two models? Neyman orthogonality

"Why not just predict $Y$ with ML and regress its residual on $D$?" Let's try. In the example above, regressing $\tilde Y$ on the raw $D$ gives a slope of **4.5**, far below the true 25. The segment mean $\bar Y_{seg}$ has **already absorbed** the effect of segment B getting more offers: part of B's average spending came from the offers. If you clean only the $Y$ side, you also delete part of the treatment effect. Cleaning both sides (FWL) fixes this.

The second and deeper reason: ML models are **never perfect**. DML's formula is built so that the models' errors enter $\hat\theta$ **not on their own but as a product**:

$$\hat\theta - \theta \approx \frac{1}{n}\sum_i \underbrace{\big(m(X_i)-\hat m(X_i)\big)}_{\text{error of the }D\text{ model}} \cdot \underbrace{\big(\ell(X_i)-\hat\ell(X_i)\big)}_{\text{error of the }Y\text{ model}} \Big/ \text{Var}(v)$$

This is **Neyman orthogonality**: the equation that estimates $\theta$ is **insensitive** to small errors in the helper (nuisance) models; their first-order effect is zero.

**With numbers.** Same 6 customers; suppose the models are wrong for segment B (segment A is predicted correctly):

| $\hat\ell$ error (B) | $\hat m$ error (B) | DML $\hat\theta$ | Bias |
|---|---|---|---|
| 0 | 0 | 25.00 | 0 |
| +10 | 0 | 25.00 | **0** |
| 0 | −0.1 | 24.45 | 0.55 |
| +10 | −0.1 | 22.25 | 2.75 |
| +20 | −0.2 | 14.68 | 10.32 |

Three lessons:

- **When only the $Y$ model is wrong** the result does not move at all. $\tilde D$ averages to zero within a segment, so a constant error at segment level cancels out once multiplied by $\tilde D$.
- **When only the $D$ model is wrong** the bias is small (0.55): this error enters squared.
- **Both errors together** produce the real bias, and when both errors double the bias grows roughly **fourfold** (2.75 → 10.32). The reverse also holds: with more data both models improve, and the bias shrinks at the speed of the product of the errors. If each model is 10% off, the bias is roughly 10% × 10% = **1%**.

This is the real strength of DML: ML models are always somewhat biased because of regularization (ridge shrinks coefficients, trees average), but that bias leaks into $\hat\theta$ only at second order. That is what makes **valid, normally distributed confidence intervals** for $\hat\theta$ possible.

## Cross-fitting: a model must not predict its own customer

The second danger is **overfitting**. Suppose we use a 1-nearest-neighbor model as $\hat\ell$ and train it on all the data. Every customer's nearest neighbor is **itself**, so $\hat\ell(X_i) = Y_i$ and every $\tilde Y$ is zero. $\hat\theta = 0/\ldots = 0$. The model memorized the noise in spending, and the treatment effect with it, and wiped them out of the residual. In less extreme cases (deep trees, very flexible boosting) the same thing happens partly and $\hat\theta$ is pulled toward zero.

The fix is the same idea as in cross-validation: **every customer's prediction comes from a model that never saw that customer.**

1. Split the data into $K$ folds (usually $K = 5$).
2. For each fold: train the models on the **other** $K-1$ folds and compute this fold's residuals.
3. Pool all the residuals and compute $\hat\theta$ once.
4. Every fold is predicted in turn, so no data is wasted.

### Worked example: 2-fold cross-fitting

Split the same 6 customers in two: **Fold 1** = {A1, A2, B1}, **Fold 2** = {A3, B2, B3}. The "model" is again the segment mean, but computed from the **other** fold.

- To predict Fold 1, from Fold 2: in A only A3 → $\hat m = 1$, $\hat\ell = 120$; in B, B2 and B3 → $\hat m = 3$, $\hat\ell = 375$.
- To predict Fold 2, from Fold 1: in A, A1 and A2 → $\hat m = 0.5$, $\hat\ell = 115$; in B, B1 → $\hat m = 2$, $\hat\ell = 350$.

| Customer | Fold | $\tilde D$ | $\tilde Y$ | $\tilde D\tilde Y$ | $\tilde D^2$ |
|---|---|---|---|---|---|
| A1 | 1 | 0 − 1 = −1 | 100 − 120 = −20 | 20 | 1 |
| A2 | 1 | 1 − 1 = 0 | 130 − 120 = 10 | 0 | 0 |
| B1 | 1 | 2 − 3 = −1 | 350 − 375 = −25 | 25 | 1 |
| A3 | 2 | 1 − 0.5 = 0.5 | 120 − 115 = 5 | 2.5 | 0.25 |
| B2 | 2 | 3 − 2 = 1 | 380 − 350 = 30 | 30 | 1 |
| B3 | 2 | 3 − 2 = 1 | 370 − 350 = 20 | 20 | 1 |
| **Total** | | | | **97.5** | **4.25** |

$$\hat\theta = 97.5 / 4.25 = \mathbf{22.9}$$

Even with only 6 customers it lands close to the truth (25). The folds are tiny, so the segment means are noisy; with thousands of customers that noise disappears. The result depends a little on how the folds are split, so in practice the split is repeated several times (say 5 random splits) and the median $\hat\theta$ is reported.

## Simulation: four methods side by side

Below, a dataset of 400 customers is generated 200 times. The confounder $X$ affects both the treatment and the outcome **non-linearly** ($x^2 + \sin 3x$). The true effect is $\theta = 1$ (red line). Four methods:

- **naive:** $Y \sim D$
- **linear control:** $Y \sim D + X$ (the confounder is there, but in the wrong, linear form)
- **only the Y residual:** clean $Y$ with ML, regress on the raw $D$
- **DML:** two residuals, 2-fold cross-fitting, k-nearest-neighbors as the ML model

Try:
- **small k (5-10):** DML ≈ 1. The others are biased. The linear control is nearly as bad as naive: controlling for a confounder in the wrong form is not much better than not controlling at all.
- **large k (100+):** kNN averages too much (underfits) and cannot follow the curve of $x^2$. When **both** models are wrong, DML drifts too: orthogonality shrinks the bias but does not erase it. The ML models still have to be reasonably good.
- **non-linear strength 0:** no confounding. All methods meet around 1.

<!-- sim -->

## Binary treatment: ATE with DML

If the treatment is yes/no ("did the customer get a campaign SMS?"), there is no need to assume a constant $\theta$. DML uses the **AIPW** (augmented inverse propensity weighting) score here. It needs three ML models:

- $\hat\mu_1(X)$: predicts the outcome among the treated
- $\hat\mu_0(X)$: predicts the outcome among the untreated
- $\hat e(X)$: the propensity score, $P(D=1\mid X)$

Each customer gets a score:

$$\psi_i = \underbrace{\hat\mu_1(X_i) - \hat\mu_0(X_i)}_{\text{the model's prediction}} + \underbrace{\frac{D_i\big(Y_i - \hat\mu_1(X_i)\big)}{\hat e(X_i)} - \frac{(1-D_i)\big(Y_i - \hat\mu_0(X_i)\big)}{1-\hat e(X_i)}}_{\text{correction for the model's error}}$$

and $\widehat{\text{ATE}} = \frac{1}{n}\sum_i \psi_i$.

**Two customers with numbers:**

- Customer 1 got the SMS ($D=1$) and spent $Y = 150$. Models: $\hat\mu_1 = 140$, $\hat\mu_0 = 100$, $\hat e = 0.5$. Score: $(140 - 100) + (150 - 140)/0.5 = 40 + 20 = $ **60**. The model predicted an effect of 40 for this customer, but the customer spent 10 more than the model expected; that surprise is added, scaled by the propensity.
- Customer 2 did not get the SMS ($D=0$), $Y = 95$. Models: $\hat\mu_1 = 130$, $\hat\mu_0 = 100$, $\hat e = 0.25$. Score: $(130 - 100) - (95 - 100)/0.75 = 30 + 6.7 = $ **36.7**.

This score is **doubly robust**: if the outcome models ($\hat\mu$) are right, the correction averages to zero; if the propensity model is right, the correction exactly removes the outcome models' error. If either one is right the estimate is consistent, and once again the bias is the **product** of the two errors. When propensity scores get very close to 0 or 1 the division blows up, so the overlap check (see [Propensity scores](#propensity)) is essential here too, and $\hat e$ is usually clipped to [0.01, 0.99].

## Confidence interval

Thanks to orthogonality, $\hat\theta$ is approximately normal and its standard error comes from each customer's score. In the partially linear model:

$$\hat\psi_i = \big(\tilde Y_i - \hat\theta\,\tilde D_i\big)\tilde D_i, \qquad \text{SE}(\hat\theta) = \frac{\sqrt{\tfrac1n \sum_i \hat\psi_i^2}}{\tfrac1n\sum_i \tilde D_i^2 \cdot \sqrt n}$$

- $\tilde Y_i$, $\tilde D_i$: the $Y$ and $D$ residuals of customer $i$; $\hat\psi_i$: that customer's contribution to the estimate (score).
- $n$: the number of customers; $\text{SE}(\hat\theta)$: the standard error of the estimate.

and the 95% confidence interval is $\hat\theta \pm 1.96 \cdot \text{SE}$. With a binary treatment it is even simpler: $\text{SE} = \text{sd}(\psi_i)/\sqrt n$.

**Example:** across 10,000 customers the AIPW scores average 42 with standard deviation 300, so $\text{SE} = 300/\sqrt{10{,}000} = 3$ and the 95% CI is $42 \pm 5.9 = [36.1,\ 47.9]$.

## What DML assumes and what it does not

DML is an **estimation** method, not an **identification** method. That means:

- **Still required:** all confounders are in $X$ (unconfoundedness), overlap, and $X$ is not affected by the treatment. DML cannot find an unobserved confounder. These are the same assumptions as on the [Propensity scores](#propensity) page.
- **No longer required:** knowing the shape of the confounders' effect. Linear, interacting, threshold effects: ML learns them.
- **Extra assumption in the partially linear model:** a constant treatment effect ($\theta$). If the effect varies across customers, $\hat\theta$ is a variance-weighted average effect. To see for whom the effect differs, see the CATE methods (Causal Forest, the DML-based R-learner) on the [Uplift modeling](#uplift) page.

DML also combines with [IV](#iv-rdd) (the partially linear IV model): the instrument, the treatment and the outcome are all cleaned of $X$ with ML.

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| Weak (underfitting) ML models | $\hat\theta$ close to the naive estimate | More flexible models, hyperparameter tuning, feature engineering. Report the out-of-fold $R^2$ of both models |
| Overfitting and no cross-fitting | $\hat\theta$ pulled toward zero | Always cross-fit ($K$ = 5) |
| Very small variance of $\tilde D$ | Huge SE | The treatment is almost fully determined by $X$: no overlap. Narrow the data or consider another design (experiment, IV) |
| Propensity near 0 / 1 (binary) | Extreme AIPW scores | Clip the propensity, check overlap, trim |
| Dependence on the fold split | Different $\hat\theta$ for different seeds | Repeat the split 5-10 times and take the median |
| Bad control | A variable in $X$ formed after the treatment | Use only variables measured before the treatment |

## Where it shows up in ML

- **Price and interest-rate elasticity:** the effect of the interest rate on loan uptake; the risk score, income and channel that set the rate are cleaned out with ML.
- **Campaign effect:** the effect of the number or intensity of campaigns (a continuous treatment) on spending; the CRM targeting rules are the confounders.
- **Effect of product features:** the effect of using an app feature on churn.
- **Not reading feature importance causally:** if "offer count" is an important feature in a model, that is correlation. Estimate the causal effect separately with DML.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.model_selection import cross_val_predict, KFold

# Simulated data: X affects offer intensity and spending non-linearly, true effect 1
rng = np.random.default_rng(0)
n = 5000
X = rng.uniform(-2, 2, size=(n, 5))
h = X[:, 0] ** 2 + np.sin(3 * X[:, 1])
D = h + rng.normal(0, 1, n)                     # treatment: offer intensity
Y = 1.0 * D + 2 * h + rng.normal(0, 1, n)       # outcome: spending

# Naive and linear control
import statsmodels.api as sm
sm.OLS(Y, sm.add_constant(D)).fit().params[1]                       # ~2.3, biased
sm.OLS(Y, sm.add_constant(np.column_stack([D, X]))).fit().params[1] # still biased

# 1) DML by hand: 5-fold cross-fitting
kf = KFold(n_splits=5, shuffle=True, random_state=0)
rf = RandomForestRegressor(n_estimators=300, min_samples_leaf=20, n_jobs=-1)
l_hat = cross_val_predict(rf, X, Y, cv=kf)      # E[Y|X], each customer from a model that never saw them
m_hat = cross_val_predict(rf, X, D, cv=kf)      # E[D|X]
Yt, Dt = Y - l_hat, D - m_hat
theta = (Dt @ Yt) / (Dt @ Dt)
psi = (Yt - theta * Dt) * Dt
se = np.sqrt(np.mean(psi ** 2)) / (np.mean(Dt ** 2) * np.sqrt(n))
theta, (theta - 1.96 * se, theta + 1.96 * se)   # ~1.0

# 2) The DoubleML package (pip install doubleml)
import doubleml as dml
data = dml.DoubleMLData.from_arrays(X, Y, D)
plr = dml.DoubleMLPLR(data, ml_l=RandomForestRegressor(min_samples_leaf=20),
                      ml_m=RandomForestRegressor(min_samples_leaf=20), n_folds=5, n_rep=5)
plr.fit()
plr.summary                                     # coef, std err, 95% CI

# 3) Binary treatment: ATE with the AIPW score
Db = (h + rng.normal(0, 1, n) > 0.8).astype(int)
Yb = 1.0 * Db + 2 * h + rng.normal(0, 1, n)
irm = dml.DoubleMLIRM(dml.DoubleMLData.from_arrays(X, Yb, Db),
                      ml_g=RandomForestRegressor(min_samples_leaf=20),
                      ml_m=RandomForestClassifier(min_samples_leaf=20),
                      n_folds=5, trimming_threshold=0.01)
irm.fit().summary                               # ATE ~1

# EconML alternative: from econml.dml import LinearDML, CausalForestDML
```

## Common mistakes

- **Skipping cross-fitting:** training the models on all the data and taking residuals on the same data. With flexible models $\hat\theta$ gets pulled toward zero.
- **Cleaning only $Y$:** regressing the $Y$ residual on the raw $D$. Part of the treatment effect is deleted too (25 → 4.5 in the example).
- **Putting $D$ into the ML model's features:** $\hat\ell(X)$ is $E[Y\mid X]$; $D$ must not be an input.
- **Treating DML as a fix for unobserved confounding:** DML only handles the complicated effect of **observed** confounders.
- **Ignoring the quality of the nuisance models:** if both models predict poorly out of fold, orthogonality will not save you (large k in the simulation).
- **Settling for a single split:** with small data $\hat\theta$ moves with the seed; repeat with n_rep.

## Test yourself

<details><summary><b>1. 4 customers, 2 segments: in A (D, Y) = (0, 50) and (2, 70); in B (1, 200) and (3, 220). What are the naive slope and the FWL slope?</b></summary>

**FWL:** in A, $\bar D = 1$, $\bar Y = 60$ → residuals $(-1, -10)$, $(1, 10)$. In B, $\bar D = 2$, $\bar Y = 210$ → $(-1, -10)$, $(1, 10)$. $\hat\theta = (10 + 10 + 10 + 10)/(1+1+1+1) = $ **10**.

**Naive:** $\bar D = 1.5$, $\bar Y = 135$. $\sum(D-\bar D)(Y - \bar Y) = (-1.5)(-85) + (0.5)(-65) + (-0.5)(65) + (1.5)(85) = 127.5 - 32.5 - 32.5 + 127.5 = 190$; $\sum(D-\bar D)^2 = 2.25+0.25+0.25+2.25 = 5$. Slope $= 190/5 = $ **38**. The segment gap (B is much higher) has leaked into the slope.
</details>

<details><summary><b>2. A team ran DML with an unlimited-depth decision tree as the ML model and no cross-fitting. The result was 0.02. What happened?</b></summary>

The unlimited-depth tree memorized the training data: $\hat\ell(X_i) \approx Y_i$, so $\tilde Y_i \approx 0$. The treatment effect was wiped out of the residual along with the noise, and $\hat\theta$ collapsed to zero. Fix: cross-fitting (each customer predicted by a model that never saw them) and a model that overfits less (min_samples_leaf, max_depth).
</details>

<details><summary><b>3. The error of the $\hat\ell$ model halves while the error of $\hat m$ stays the same. Roughly how does the DML bias change? What would happen with a method that uses only the Y residual?</b></summary>

In DML the bias is proportional to the product of the two errors: half × same = **roughly halved**. In a method that relies on a single model (not orthogonal), the bias is proportional to that model's error at first order; on top of that, such a method estimates the wrong thing even with a perfect model (4.5 in the example). The key difference: if both models are 10% off, DML's bias is ~1%, a single-model method's is ~10%.
</details>

<details><summary><b>4. Binary treatment, AIPW: the customer got the campaign ($D=1$), $Y = 80$, $\hat\mu_1 = 100$, $\hat\mu_0 = 70$, $\hat e = 0.8$. What is the score? What if $\hat e = 0.02$?</b></summary>

$\psi = (100 - 70) + (80 - 100)/0.8 = 30 - 25 = $ **5**. The model expected an effect of 30, but the customer spent 20 less than the model predicted; the correction pulled the effect down.

With $\hat e = 0.02$: $30 + (-20)/0.02 = 30 - 1{,}000 = $ **−970**. A single customer blows up the average. That is why the propensity is clipped and overlap is checked: a customer with a 2% chance of getting the campaign who got it is a situation with very few examples in the data.
</details>

<details><summary><b>5. "Our model uses 300 features, we controlled for all confounders with DML, so the result is definitely causal." What is missing from this sentence?</b></summary>

DML flexibly removes the effect of **observed** features; it cannot catch an unobserved confounder (the customer is about to move, a competitor's offer). 300 features do not prove unconfoundedness. None of those 300 features may be measured after the treatment (bad control), and overlap has to be checked. The result is causal "given the observed variables"; adding a sensitivity analysis (how strong would an unobserved confounder have to be to erase the result?) is a good idea.
</details>

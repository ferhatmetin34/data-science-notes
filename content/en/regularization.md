## Why this topic exists

OLS finds the coefficients with the smallest error but never looks at how big they are. With many variables, little data, or variables that resemble each other, OLS learns the noise too: coefficients blow up, flip sign, and predictions on new data get worse. **Regularization** adds a "size of the coefficients" penalty to the error. The model now balances two things: fitting the data and staying simple.

$$\text{loss} = \underbrace{\sum (y_i - \hat y_i)^2}_{\text{fit}} + \underbrace{\lambda \cdot \text{penalty}(\beta)}_{\text{simplicity}}$$

- $y_i$: the true value; $\hat y_i$: the prediction; $\beta$: the model's coefficients.
- $\text{penalty}(\beta)$: the size of the coefficients. In Ridge the sum of their squares ($\sum \beta_j^2$), in Lasso the sum of their absolute values ($\sum |\beta_j|$).
- $\lambda$: the weight of the penalty.

With $\lambda = 0$ it's plain OLS; as $\lambda$ grows, coefficients are pulled toward zero (**shrinkage**).

> **In real life:** an e-commerce company wants to predict a customer's monthly spend from 300 variables (clicks, categories, hours) and has 2,000 customers. OLS is great in training and terrible on test. Lasso gives the same accuracy with 25 variables: the model generalizes better and the team can read which behaviours matter.

## Three penalties

| | Penalty | Effect |
|---|---|---|
| Ridge (L2) | $\lambda\sum\beta_j^2$ | Shrinks coefficients, helps with multicollinearity |
| Lasso (L1) | $\lambda\sum\lvert\beta_j\rvert$ | Sets some exactly to zero, selects variables |
| Elastic Net | Both | Balanced for groups of correlated variables |

Always scale first. In scikit-learn's logistic regression, $C = 1/\lambda$: small C, strong penalty.

**Numeric example.** If the variables are independent and scaled (each with mean 0, uncorrelated with each other), the penalized solution has a closed form. Let the OLS coefficients be $\hat\beta = (3,\ 1,\ 0.4,\ -0.2)$ and $\lambda = 0.5$:

| | Rule | Result |
|---|---|---|
| OLS | | 3, 1, 0.4, −0.2 |
| Ridge | $\hat\beta / (1 + \lambda)$: shrinks all by the **same ratio** | 2, 0.667, 0.267, −0.133 |
| Lasso | $\text{sign}(\hat\beta)\max(\lvert\hat\beta\rvert - \lambda, 0)$: subtracts the **same amount** from all | 2.5, 0.5, **0, 0** |
| Elastic Net (half and half) | subtract 0.25 first, then divide by 1.25 | 2.2, 0.6, 0.12, **0** |

(With the scaling $\tfrac12\text{SSE} + \tfrac{\lambda}{2}\sum\beta^2$ for Ridge and $\tfrac12\text{SSE} + \lambda\sum\lvert\beta\rvert$ for Lasso.)

Ridge shrinks every coefficient by a third; small coefficients stay small but never reach zero. Lasso subtracts 0.5 from each; those smaller than 0.5 land **exactly at zero**, the big ones survive. This operation is called **soft thresholding**.

## Why does L1 give zeros and L2 doesn't?

**The derivative view:** take a small coefficient ($\beta = 0.1$) with $\lambda = 0.5$.
- The derivative of the L2 penalty is $2\lambda\beta = 0.1$: the push shrinks as the coefficient shrinks. Near zero the penalty stops caring, and the coefficient never quite reaches zero.
- The derivative of the L1 penalty is $\lambda \cdot \text{sign}(\beta) = 0.5$: it pushes just as hard however small the coefficient is. If the pull from the data is weaker than that, the coefficient stops at zero.

**The geometry view:** the penalized problem is the same as a constraint "coefficients must stay within a budget": $\beta_1^2 + \beta_2^2 \le t$ for Ridge (a circle), $\lvert\beta_1\rvert + \lvert\beta_2\rvert \le t$ for Lasso (a diamond). The solution is where the equal-error ellipses around the OLS point first touch this region. The diamond's sharp **corners sit on the axes**; the ellipse is likely to touch a corner first, and at a corner one coefficient is exactly 0. A circle has no corners, so the touching point almost never falls on an axis.

<!-- sim -->

## Why is sparsity valuable?

Lasso's zeros aren't a side effect; often they're the goal:
- **Interpretability:** a 25-variable model can be read by a team; a 300-variable one can't.
- **Speed and cost:** computing, collecting and monitoring 25 variables in production is cheaper than 300.
- **Generalization:** zeroing out noise variables lowers variance.

**Caution:** the variables Lasso selects aren't necessarily "the truly important ones". When two variables are very similar, Lasso usually picks one almost at random and drops the other; a small change in the data can change the choice. Check the stability of the selection with the bootstrap before interpreting it ([Feature selection](#ozellik-secimi)).

## With real data: scikit-learn's diabetes data

442 patients, 10 scaled variables (age, sex, BMI, blood pressure and 6 blood measurements), target disease progression one year later. The correlation between s1 (total cholesterol) and s2 (LDL) is **0.90**.

| Model | s1 | s2 | Nonzero coefficients | 5-fold CV RMSE |
|---|---|---|---|---|
| OLS | −37.7 | +22.7 | 10 | 54.53 |
| Ridge, α = 10 | −11.3 | +1.8 | 10 | 54.50 |
| Lasso, α = 1 | −4.8 | 0 | 7 | 54.47 |
| Lasso, α = 10 | 0 | 0 | 4 (BMI, blood pressure, s3, s5) | 57.12 |

In OLS the two very similar cholesterol measures get large coefficients of opposite sign: two forces cancelling each other ([multicollinearity](#model-secimi)). Ridge shrinks both and calms them down. At α = 1 Lasso drops three variables and gets down to 7 with **the same accuracy**. At α = 10, 4 variables remain but the error rises clearly: too much simplicity.

## Choosing λ

$\lambda$ is a hyperparameter: it's chosen with **cross-validation**, not on the training data ([Cross-validation](#capraz-dogrulama)). `LassoCV` and `RidgeCV` scan a grid of $\lambda$ values. On the diabetes data `LassoCV` picks α ≈ 0.85 (8 variables) and `RidgeCV` α ≈ 1.8.

**The 1-SE rule:** instead of the $\lambda$ with the lowest CV error, pick the **simplest** model whose error is at most one standard error above it. You lose almost no accuracy and get a simpler, more stable model.

<!-- sim:regpath -->

## Why is scaling essential?

The penalty looks at coefficient size, and size depends on units. If income is measured in TL its coefficient is tiny (the effect of each single TL); if age is in years, its coefficient is larger. So the penalty punishes age unfairly hard and income hardly at all. Switch income to thousands of TL and its coefficient grows 1,000 times, so the same variable is now penalized heavily. Standardization (each variable with mean 0, standard deviation 1) puts everyone on the same scale ([Scaling](#olcekleme)).

## The Bayesian view

Ridge is the same as putting an $N(0, \tau^2)$ prior on the coefficients; Lasso, a Laplace prior: the regularized solution is the MAP estimate. As $\lambda$ grows, the prior insists more strongly that "coefficients are close to zero" ([Bayesian and frequentist](#bayes-frekansci)).

## Python

```python
from sklearn.datasets import load_diabetes
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge, Lasso, ElasticNet, LassoCV, RidgeCV
from sklearn.model_selection import KFold, cross_val_score
import numpy as np, pandas as pd

X, y = load_diabetes(return_X_y=True, as_frame=True)
cv = KFold(5, shuffle=True, random_state=0)

rows = {}
for name, m in [('ridge_10', Ridge(alpha=10)), ('lasso_1', Lasso(alpha=1)),
                ('enet', ElasticNet(alpha=1, l1_ratio=0.5))]:
    p = make_pipeline(StandardScaler(), m)       # scaling inside the pipeline: no leakage
    rmse = -cross_val_score(p, X, y, cv=cv, scoring='neg_root_mean_squared_error').mean()
    coef = p.fit(X, y)[-1].coef_
    rows[name] = {'cv_rmse': rmse, 'nonzero': int((coef != 0).sum())}
pd.DataFrame(rows).T

lasso = make_pipeline(StandardScaler(), LassoCV(cv=cv)).fit(X, y)
lasso[-1].alpha_                                   # ≈ 0.85
pd.Series(lasso[-1].coef_, index=X.columns).round(1)
```

In scikit-learn `alpha` is this page's $\lambda$ (the Lasso loss is $\frac{1}{2n}\text{SSE} + \alpha\sum\lvert\beta\rvert$), and in Elastic Net `l1_ratio` is the L1 share. In logistic regression the penalty is given as `C = 1/λ`.

## Common mistakes

- **Penalizing without scaling:** the penalty depends on units, and the result changes with the choice of units.
- **Fitting the scaler on all the data and then doing CV:** information from the test fold leaks; use a pipeline ([Data leakage](#leakage)).
- **Penalizing the intercept:** libraries don't, but hand-written code may forget.
- **Taking Lasso's selection as causal importance:** which of several correlated variables gets selected is unstable.
- **Computing p-values for regularized coefficients the classic way:** shrinkage introduces bias, and the OLS formulas don't hold.

## Test yourself

<details><summary><b>1. With independent, scaled variables the OLS coefficients are (2, −0.3, 0.8) and λ = 0.4. What are the Ridge and Lasso coefficients?</b></summary>

Ridge: $\hat\beta/1.4$ = **(1.43, −0.21, 0.57)**. Lasso: subtract 0.4 from each, keep the sign, anything that would go past 0 is zero: **(1.6, 0, 0.4)**.
</details>

<details><summary><b>2. Why can Lasso select variables while Ridge can't?</b></summary>

The push of the L1 penalty doesn't depend on the coefficient's size (constant $\lambda$); it takes small coefficients all the way to exactly zero. The L2 push is $2\lambda\beta$, which vanishes near zero. Geometrically: the diamond's corners are on the axes, and a circle has no corners.
</details>

<details><summary><b>3. In scikit-learn's LogisticRegression, what's the difference between C = 100 and C = 0.01?</b></summary>

$C = 1/\lambda$. **C = 100** is a weak penalty (an almost unpenalized model), **C = 0.01** a very strong one (coefficients near zero, a very simple model).
</details>

<details><summary><b>4. Two variables are 0.95 correlated and you want both to stay in the model. Lasso or Elastic Net?</b></summary>

**Elastic Net.** Lasso usually picks one from a correlated group; Elastic Net's L2 part keeps the group together and shares the effect among them.
</details>

<details><summary><b>5. CV error is 10.2 at λ = 0.05 (standard error 0.4) and 10.5 at λ = 0.3. Which does the 1-SE rule choose?</b></summary>

The threshold is $10.2 + 0.4 = 10.6$. λ = 0.3's error (10.5) is below it and the model is simpler: **λ = 0.3**.
</details>

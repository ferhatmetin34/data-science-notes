## Why this topic?

On the previous page we found the campaign's real effect by splitting customers into strata on a single confounder (loyalty). In real life there is rarely just one confounder: age, income, tenure, number of products, last six months' spend, preferred channel... Open a stratum for every combination and most strata end up empty (the **curse of dimensionality**).

The **propensity score** solves this elegantly: it squeezes all the confounders into **a single number**, "this unit's probability of being treated". We then compare on that one number: if two customers were equally likely to be picked for the campaign and one got it while the other didn't, they can be compared as if a coin had assigned them.

This page covers the definition and estimation of the propensity score, its two main uses (**matching** and **inverse probability weighting**, IPW), checking balance (**SMD**), overlap problems and **doubly robust** estimation.

> **In real life:** A school sees that students with private tutoring do better in exams. But tutored students come from wealthier, more studious families to begin with. If you find, for each tutored student, a "twin" with **a similar background** who had no tutoring, the difference between the twins is much closer to the effect of tutoring. Propensity score matching is a systematic way of finding those twins.

## Definition and why it works

$$e(x) = P(T = 1 \mid X = x)$$

- $e(x)$: the propensity score, the probability that someone with features $x$ receives treatment.
- $T$: the treatment (1 or 0); $X$: the confounders (age, loyalty, past spending, ...).

Two results by Rosenbaum and Rubin (1983) carry the whole method:

1. **Balancing property:** among units with the same $e(x)$, the distribution of $X$ is the same for the treated and the untreated: $X \perp T \mid e(X)$.
2. If ignorability holds given $X$, it also holds given $e(X)$: $\{Y(0), Y(1)\} \perp T \mid e(X)$.

So instead of adjusting for a 20-dimensional $X$, adjusting for the one-dimensional $e(X)$ is enough. Careful: the propensity score does not fix **unmeasured** confounders. It only makes the measured ones easier to handle.

## The process

```mermaid
flowchart LR
    A[Choose confounders: DAG] --> B[Model e x]
    B --> C{Overlap?}
    C -- no --> C2[Trim / narrow the target population]
    C2 --> D
    C -- yes --> D[Matching or weighting]
    D --> E{Balance: SMD < 0.1?}
    E -- no --> B
    E -- yes --> F[Effect and CI]
    F --> G[Sensitivity analysis]
```

An important detail: **don't look at the outcome ($Y$) until the last step.** The propensity model and the balance are built without seeing $Y$. That way you can't fall into "keep changing the model until the effect looks right"; design is separated from analysis (as in a randomized experiment).

## Estimating the propensity score

- **Model:** logistic regression is the most common; interactions and splines can be added. Flexible models such as gradient boosting are used too.
- **The goal is balance, not prediction.** A good propensity model is not the one with the highest AUC but the one that balances $X$ best after weighting or matching. An AUC of 0.95 is not good news: the groups are nearly separable, so overlap is poor.
- **Which variables go in:**

| Kind of variable | Put it in? | Why | Example |
|---|---|---|---|
| Confounder (affects $T$ and $Y$) | **Yes** | Removes bias | Past spend |
| Affects only $Y$ | **Yes** (helpful) | Lowers variance | Seasonal spending pattern |
| Affects only $T$ (instrument) | **No** | Pushes weights to the extremes, raises variance | Which branch the campaign team picked that week |
| Post-treatment variable | **Never** | May be a mediator or collider | App logins after the campaign |

## Matching

Each treated unit is paired with the one (or $k$) control units whose propensity score is closest. The average outcome difference over the pairs gives the **ATT**.

| Choice | Options | Effect |
|---|---|---|
| How many neighbours | 1:1, 1:k | More neighbours lower variance, may add bias |
| Reuse | with / without replacement | With: better matches, higher variance |
| **Caliper** | 0.2 × the SD of the logit PS is common | Rejects distant matches; units with no match are dropped |
| Distance | PS, logit PS, Mahalanobis, exact + PS | Exact matching on key variables (gender, segment) works well |

If treated units are dropped by the caliper, the estimate no longer applies to **all** the treated, only to those that found a match. Report this.

## Weighting: IPW

Matching pairs units up; **IPW** weights them to build a **pseudo-population** in which treatment is independent of $X$, just like a randomized experiment.

$$\widehat{\text{ATE}}_{\text{IPW}} = \frac{\sum_i \frac{T_i Y_i}{e(X_i)}}{\sum_i \frac{T_i}{e(X_i)}} - \frac{\sum_i \frac{(1-T_i) Y_i}{1 - e(X_i)}}{\sum_i \frac{1-T_i}{1 - e(X_i)}}$$

- $T_i$: 1 if unit $i$ was treated, 0 if not; $Y_i$: its outcome; $e(X_i)$: its propensity score.
- The left fraction is the weighted mean of the treated, the right one of the untreated. The weight answers "how rare is this person in their own group?": $1/e$ or $1/(1-e)$.

(This version, with normalized denominators, is the **Hájek** estimator; it is more stable than the Horvitz-Thompson version with $n$ in the denominator.)

The intuition: a treated customer whose probability of treatment was 0.1 is a "rare example"; to stand in for the 9 similar customers who weren't treated, it gets weight $1/0.1 = 10$.

| Target | Weight for treated | Weight for untreated |
|---|---|---|
| **ATE** | $1 / e(x)$ | $1 / (1 - e(x))$ |
| **ATT** | $1$ | $e(x) / (1 - e(x))$ |
| **Overlap weights** (ATO) | $1 - e(x)$ | $e(x)$ |

Overlap weights always stay between 0 and 1 and focus on the region where the groups overlap most: very handy when overlap is poor.

## Worked example: evaluating the campaign with weights

The bank data from the previous page. The propensity score in each segment is the share who got the campaign:

- Loyal: $e = 600 / 800 = 0.75$. New: $e = 200 / 1{,}200 = 0.167$.

**ATE weights:**

| Group | Count | Weight | Weighted count | Avg. spend |
|---|---|---|---|---|
| Loyal, got campaign | 600 | $1/0.75 = 1.33$ | 800 | 1,100 TL |
| New, got campaign | 200 | $1/0.167 = 6$ | 1,200 | 450 TL |
| Loyal, no campaign | 200 | $1/0.25 = 4$ | 800 | 1,000 TL |
| New, no campaign | 1,000 | $1/0.833 = 1.2$ | 1,200 | 400 TL |

After weighting, both groups become 800 loyal + 1,200 new customers, that is, **the same as the population**.

- Weighted mean of the treated: $(800 \times 1{,}100 + 1{,}200 \times 450) / 2{,}000 = 710$ TL.
- Weighted mean of the untreated: $(800 \times 1{,}000 + 1{,}200 \times 400) / 2{,}000 = 640$ TL.
- **ATE = 70 TL**, exactly what stratification gave on the previous page.
- **Balance check:** the loyal share is 75% among the treated and 16.7% among the untreated: SMD **1.44**. After weighting it is 40% in both groups: SMD **0**.

  $$\text{SMD} = \dfrac{0.75 - 0.167}{\sqrt{(0.75 \times 0.25 + 0.167 \times 0.833)/2}} \approx 1.44$$

- **Conclusion:** "Weighting balanced the groups on loyalty completely; the campaign's average effect is 70 TL per customer."

With a single categorical confounder, IPW and stratification give the same answer. IPW's strength is that the same logic works with 20 continuous confounders.

## Checking balance: the SMD

For each confounder, the **standardized mean difference**:

$$\text{SMD} = \frac{\bar x_1 - \bar x_0}{\sqrt{(s_1^2 + s_0^2)/2}}$$

- $\bar x_1, \bar x_0$: the confounder's mean in the treated and untreated groups; $s_1, s_0$: their standard deviations.

Rule: after matching or weighting, **|SMD| < 0.1** (some sources accept up to 0.25). Don't check balance with p-values: with big samples trivial differences become "significant", with small samples big differences look "insignificant". Beyond the mean, look at the variance ratio and the shape of the distribution (Q-Q plots, histograms). Results are usually shown in a **love plot**: the before and after SMD for each variable.

## Overlap and extreme weights

As $e(x)$ approaches 0 or 1, $1/e(x)$ explodes. A single customer with a propensity score of 0.01 stands in for 100 customers and decides the estimate alone.

**Spot it:** plot the propensity score distributions of the two groups together; look at the largest weights and the **effective sample size**: $\text{ESS} = (\sum w)^2 / \sum w^2$.

**Fix it:**
- **Trimming:** drop units whose $e(x)$ is outside a range (say [0.05, 0.95]). The target population changes; say so plainly.
- **Weight truncation:** cap the weights, for example at the 99th percentile.
- Choose a more "reachable" target, such as **overlap weights** or the ATT.
- **Stabilized weights:** multiply by the marginal treatment probability ($P(T=1)/e(x)$); their mean stays near 1.

<!-- sim -->

## Doubly robust: AIPW

Regression adjustment is right if the **outcome model** is right. IPW is right if the **propensity model** is right. **AIPW** (augmented IPW) combines them and stays consistent if **either one** is right:

$$\widehat{\text{ATE}}_{\text{AIPW}} = \frac{1}{n}\sum_i \left[\hat\mu_1(X_i) - \hat\mu_0(X_i) + \frac{T_i\,(Y_i - \hat\mu_1(X_i))}{\hat e(X_i)} - \frac{(1-T_i)\,(Y_i - \hat\mu_0(X_i))}{1 - \hat e(X_i)}\right]$$

$\hat\mu_t(x)$ is a model predicting $Y$ among units with $T = t$. The first two terms are the regression estimate; the last two correct that model's errors with IPW. On the Double ML page we'll see how this formula is used with ML models and cross-fitting.

## Which one when?

| Method | Target | Strength | Weakness |
|---|---|---|---|
| Regression adjustment | ATE / ATT | Simple, low variance | Biased if the outcome model is wrong; silently extrapolates without overlap |
| PS matching | Usually ATT | Easy to grasp ("twins"), balance easy to show | Throws data away, high variance, CIs are tricky |
| IPW | ATE, ATT, ATO | Uses all the data, flexible target | Very sensitive to extreme weights |
| AIPW (doubly robust) | ATE / ATT | Two chances to be right, works well with ML | A bit more complex |

## Where it shows up in ML

- **Evaluating campaigns and products:** measuring the effect of a non-randomized launch, a credit offer or a limit increase from past data.
- **Off-policy evaluation:** evaluating a new recommender or bandit policy with the logs of the old one. **Inverse propensity scoring (IPS)** is exactly IPW: the old policy's probability of showing an item is the propensity score.
- **Covariate shift:** when training and production distributions differ, weighting training examples by $p_{\text{test}}(x)/p_{\text{train}}(x)$ (importance weighting) is another face of the same idea.
- **Survey weighting:** scaling up the answers of groups under-represented relative to the population.
- **Missing data:** weighting by the inverse probability of being observed (under MAR).

## Python

```python
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import NearestNeighbors

rng = np.random.default_rng(1)
n = 5_000
df = pd.DataFrame({"age": rng.normal(40, 10, n), "past_spend": rng.gamma(2, 400, n)})
logit = -6 + 0.05 * df.age + 0.003 * df.past_spend
df["camp"] = rng.binomial(1, 1 / (1 + np.exp(-logit)))
df["spend"] = 200 + 0.8 * df.past_spend + 5 * df.age + 70 * df.camp + rng.normal(0, 150, n)
X = df[["age", "past_spend"]]

# 1) Propensity score
df["e"] = LogisticRegression(max_iter=1000).fit(X, df.camp).predict_proba(X)[:, 1]
df = df[df.e.between(0.02, 0.98)]                      # trimming

# 2) IPW (Hájek), ATE
t, y, e = df.camp, df.spend, df.e
ate_ipw = (t * y / e).sum() / (t / e).sum() - ((1 - t) * y / (1 - e)).sum() / ((1 - t) / (1 - e)).sum()

# 3) 1:1 nearest-neighbour matching on logit(e), ATT
df["lg"] = np.log(df.e / (1 - df.e))
tr, co = df[df.camp == 1], df[df.camp == 0]
dist, idx = NearestNeighbors(n_neighbors=1).fit(co[["lg"]]).kneighbors(tr[["lg"]])
caliper = 0.2 * df.lg.std()
ok = dist[:, 0] < caliper
att_match = (tr.spend.values[ok] - co.spend.values[idx[ok, 0]]).mean()

# 4) Balance: SMD before / after (with IPW weights)
w = np.where(t == 1, 1 / e, 1 / (1 - e))
def smd(col, w=None):
    w = np.ones(len(df)) if w is None else w
    a, b = (t == 1).values, (t == 0).values
    m1, m0 = np.average(df[col][a], weights=w[a]), np.average(df[col][b], weights=w[b])
    v1, v0 = np.average((df[col][a] - m1) ** 2, weights=w[a]), np.average((df[col][b] - m0) ** 2, weights=w[b])
    return (m1 - m0) / np.sqrt((v1 + v0) / 2)

display(pd.DataFrame({"SMD before": [smd(c) for c in X], "SMD after IPW": [smd(c, w) for c in X]}, index=X.columns).round(3))
pd.DataFrame({"estimate": [y[t == 1].mean() - y[t == 0].mean(), ate_ipw, att_match]},
             index=["naive", "IPW ATE", "matching ATT"]).round(1)     # true effect 70
```

Ready-made packages: `causalml`, `DoWhy` (`backdoor.propensity_score_matching`, `backdoor.propensity_score_weighting`), `econml` (doubly robust learners), and `MatchIt` and `WeightIt` in R.

## Common mistakes

- **Choosing the propensity model by AUC** and putting instruments or post-treatment variables in it.
- **Not looking at overlap:** running IPW without ever plotting the two histograms.
- **Checking balance with p-values**, or not checking it at all.
- **Not saying that trimming or a caliper changed the target population.**
- **Using a plain t-test CI after matching:** it ignores the uncertainty from matching and from estimating the propensity score; use the bootstrap or Abadie-Imbens standard errors.
- **Thinking the propensity score fixes unmeasured confounding.** It doesn't; answer "how strong would a hidden confounder have to be to change the conclusion?" with a sensitivity analysis (for example the **E-value**).

## Test yourself

<details><summary><b>1. The propensity model's AUC is 0.97. The analyst says "our model is great". What do you say?</b></summary>

A high AUC in a propensity model is not good news: it means treated and untreated units are almost fully separable on $X$. That means poor overlap, propensity scores near 0 and 1, and extreme weights. First plot the two groups' $e(x)$ distributions; if the common region is narrow, narrow the target (trimming, overlap weights, ATT). And if the model contains a variable that only explains $T$ (an instrument), dropping it lowers the AUC but improves the estimate.
</details>

<details><summary><b>2. The IPW estimate jumps from 70 TL to 210 TL when a single customer is removed. What's going on and what do you do?</b></summary>

That customer's propensity score is very close to 0 (or 1) and their weight is huge; they drive the estimate alone. Look at the largest weights and the effective sample size. Fixes: trimming or weight truncation, stabilized weights, overlap weights, or a doubly robust method such as AIPW (the outcome model softens the effect of extreme weights). Whatever you do, report that the target population changed.
</details>

<details><summary><b>3. 1:1 matching was done and all SMDs are below 0.05. Can the result now be taken as causal?</b></summary>

Balance was reached only on the **measured** variables. If something that influenced who was picked for the campaign is missing from the data (say, the customer's relationship with the branch), the result can still be biased. Good balance is necessary but not sufficient. Defend ignorability with a DAG, add a sensitivity analysis, and if possible confirm the result with a different design (DiD, a natural experiment).
</details>

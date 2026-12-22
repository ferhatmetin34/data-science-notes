## Why this topic exists

A bank has an SMS budget of 10,000 messages for a credit card campaign and 1 million customers. The classic approach is to build a **response model**: "Which 10,000 customers are most likely to spend if they get the campaign?" But that is the wrong question. Sending an SMS to a customer who would spend anyway wastes the budget. The real question is:

> **How much does the campaign change this customer's behaviour?**

That difference is called **uplift**, and for a customer:

$$\tau(x) = P(Y=1 \mid T=1, X=x) - P(Y=1 \mid T=0, X=x)$$

- $Y = 1$: the customer bought; $T = 1$: the campaign was sent, $T = 0$: not sent; $X = x$: the customer's features.

In causal inference terms this is the **CATE** (conditional average treatment effect): the average treatment effect for customers with features $x$. [Double ML](#double-ml) estimated **one** effect for all customers; this page is about estimating **how the effect changes from customer to customer**.

> **In real life:** When telecom companies called high churn-risk customers with a "we don't want to lose you" offer, some customers were reminded of their contract by the call and left **more** often. The response model had put exactly those customers at the top as "most at risk". This is why uplift modeling spread through marketing, retention and political campaigns (the Obama campaign's "persuasion" models in the 2012 US presidential election).

## Four kinds of customer

Every customer has two potential outcomes: do they buy with the campaign ($Y(1)$), and do they buy without it ($Y(0)$). That gives four types:

| Type | Without campaign $Y(0)$ | With campaign $Y(1)$ | Uplift | Send the campaign? |
|---|---|---|---|---|
| **Persuadable** | doesn't buy | buys | **+1** | **Yes**: the only group the campaign wins |
| **Sure thing** | buys | buys | 0 | No: wasted cost, perhaps a wasted discount |
| **Lost cause** | doesn't buy | doesn't buy | 0 | No: wasted cost |
| **Sleeping dog** | buys | doesn't buy | **−1** | **Definitely not**: the campaign does harm |

From "let sleeping dogs lie": the campaign annoys the customer, reminds them of a subscription, or makes them say "leave me alone".

**The catch:** we can **never** see a single customer's type. A customer either gets the campaign or not; we cannot watch both worlds (the fundamental problem of causal inference, see [Causality](#nedensellik)). But we can compare the two rates **within groups of similar customers**, as long as the campaign was assigned at random.

## Worked example: why a response model picks the wrong customers

The bank first ran a randomized experiment: 8,000 customers in four segments, half of each segment got the campaign.

| Segment | Purchase rate with campaign | Purchase rate without | Uplift |
|---|---|---|---|
| Loyal, active | 30% | 28% | +2 points |
| Price-sensitive | 12% | 4% | **+8 points** |
| Passive | 2% | 2% | 0 |
| Very active, tired of campaigns | 25% | 31% | **−6 points** |

Now the real campaign: each segment has 1,000 customers and the budget covers **2,000 SMS**.

- The **response model** picks the segments that "buy most with the campaign": Loyal (30%) and Tired (25%). Extra purchases: $1{,}000 \times 0.02 + 1{,}000 \times (-0.06) = 20 - 60 = $ **−40**. The campaign did **worse** than not sending anything.
- The **uplift model** picks the biggest differences: Price-sensitive (+8) and Loyal (+2). Extra purchases: $80 + 20 = $ **+100**.

Same budget, same customers: −40 versus +100. The response model answers "who will buy" correctly; the question to ask is "who will buy **because of** the campaign".

## Data: why you need an experiment

To learn uplift you need, for every type of customer, examples with and without the campaign, and who got it must not depend on the customer's features. The cleanest source is a **randomized experiment**: some customers (usually 50%, sometimes a 10-20% control) get the campaign at random. If you use past campaign data, the recipients were selected; then you need a [propensity score](#propensity) correction and the assumption that all confounders are observed.

**Practical upshot:** a team that wants uplift models should keep a small **random control group** (holdout) in every campaign. It measures the campaign's true effect and produces the training data for the next uplift model.

## Meta-learners: uplift with any ML model

A meta-learner is a recipe that breaks uplift estimation into ordinary supervised models (logistic regression, gradient boosting, anything).

### S-learner (single model)

Build one model and give it the treatment as a feature: $\hat f(X, T)$. Uplift:

$$\hat\tau(x) = \hat f(x, 1) - \hat f(x, 0)$$

**Example:** for a 35-year-old price-sensitive customer the model predicts 0.12 with $T=1$ and 0.04 with $T=0$. Uplift = 0.08.

**Weakness:** the treatment is just one feature among hundreds. A tree-based model may never use a small-effect $T$ in its splits, and then every uplift comes out as zero. Regularization pulls the treatment effect toward zero.

### T-learner (two models)

Two separate models: one only on customers who got the campaign ($\hat\mu_1$), one only on those who did not ($\hat\mu_0$).

$$\hat\tau(x) = \hat\mu_1(x) - \hat\mu_0(x)$$

The segment table above is exactly a T-learner: the "model" is the segment mean. So is the heat map in the simulation.

**Weakness:** the two models make separate errors and the uplift is the **difference** of the two. If both predictions are around 20% and each is ±3 points off, a 2-point uplift can disappear in the noise. If one group is small (10% got the campaign), its model stays weak.

### X-learner (when the groups are unbalanced)

The campaign went to 1,000 people; 9,000 are in the control group. The X-learner uses the large group's good model in the analysis of the small group:

1. As in the T-learner, build $\hat\mu_0$ (from 9,000 people, good) and $\hat\mu_1$ (from 1,000, weak).
2. For each customer compute an **imputed individual effect**:
   - For a customer who got the campaign: $D^1_i = Y_i - \hat\mu_0(X_i)$. "What did they actually do, and what would they have done without it?"
   - For a control customer: $D^0_i = \hat\mu_1(X_i) - Y_i$.
3. Fit a model for $D^1$ on $X$ ($\hat\tau_1$) and one for $D^0$ ($\hat\tau_0$).
4. Combine: $\hat\tau(x) = e(x)\,\hat\tau_0(x) + (1 - e(x))\,\hat\tau_1(x)$, where $e(x)$ is the probability of getting the campaign.

**With numbers:** a customer who got the campaign bought ($Y = 1$), and the control model says $\hat\mu_0 = 0.30$ for them: $D^1 = 0.70$. A control customer did not buy ($Y = 0$), and the campaign model says $\hat\mu_1 = 0.40$ for them: $D^0 = 0.40$. With $e = 0.1$ the final estimate is $0.1 \cdot \hat\tau_0 + 0.9 \cdot \hat\tau_1$: most of the weight goes to $\hat\tau_1$, because $\hat\tau_1$ was trained on effects computed with the good model ($\hat\mu_0$, 9,000 people).

### R-learner and DR-learner

They carry the ideas of [Double ML](#double-ml) over to CATE. The **R-learner** minimizes a loss on residuals: $\sum_i \big[(Y_i - \hat\ell(X_i)) - \tau(X_i)(T_i - \hat e(X_i))\big]^2$. The **DR-learner** takes each customer's AIPW score (the $\psi_i$ on the Double ML page) as the target and regresses it on $X$. Both are orthogonal: errors in the nuisance models leak into the result only at second order.

## Class transformation: uplift with a single classifier

If the campaign was assigned 50-50 at random, there is a neat trick. Define a new target:

$$Z = \begin{cases} 1 & \text{got the campaign and bought} \\ 1 & \text{did not get it and did not buy} \\ 0 & \text{otherwise} \end{cases}$$

Then $\tau(x) = 2\,P(Z = 1 \mid x) - 1$. One classifier estimates $P(Z=1\mid x)$, which converts to uplift.

**Let's check:** in the price-sensitive segment the purchase rate is 12% with the campaign and 4% without. $P(Z=1) = 0.5 \times 0.12 + 0.5 \times (1 - 0.04) = 0.06 + 0.48 = 0.54$. $2 \times 0.54 - 1 = 0.08$: exactly the uplift. The intuition: $Z = 1$ merges the two situations where "the campaign helped".

If the campaign rate is not 50%, $Z$ can be generalized by reweighting (the transformed outcome: $Y^* = Y\cdot\frac{T - e}{e(1-e)}$).

## Causal forest

The causal forest (Wager and Athey) rebuilds the random forest for uplift. Two differences:

**1. Split criterion.** An ordinary regression tree picks the split that most reduces the error on the target. A causal tree picks the split where **the treatment effects in the two child nodes differ the most**.

**Example:** a node has two candidate splits.
- By age: uplift +5 in the left child, +5 in the right. The effect is the same on both sides; the split is useless.
- By price sensitivity: +1 on the left, +9 on the right. The effect differs a lot; this one is chosen.

An ordinary tree would pick the split that best separates purchase rates (maybe age); the causal tree picks the one that separates the effect.

**2. Honesty.** The data is split in two: one half to choose the splits, the other half to compute the effect in the leaves. If the same data is used both to search "where is the effect big" and to measure the effect, the effect comes out inflated (you find the biggest noise and call it an effect). Honesty is what lets a causal forest give a **confidence interval** for each customer.

In practice the causal forest is combined with nuisance models (on residuals, as in Double ML): `CausalForestDML` in EconML, the `grf` package in R.

## Evaluating an uplift model

The difficulty: even in the test set we do not know any customer's true uplift. So accuracy and AUC cannot be used. Evaluation works on **groups** instead: among the customers the model gives the highest uplift, is the gap between those who got the campaign and those who did not large?

### Uplift curve and Qini curve

Sort the test customers by predicted uplift, largest first. For the top $k$ customers:

$$Q(k) = Y_T(k) - Y_C(k) \cdot \frac{N_T(k)}{N_C(k)}$$

$Y_T(k)$: number of buyers among those in the top $k$ who got the campaign, $N_T(k)$: number in the top $k$ who got the campaign; $C$ is the same for the control group. $Q(k)$ estimates "how many **extra** purchases we would get by sending to the top $k$". This curve is the **Qini curve**.

**Worked example:** 10 test customers, sorted by the model's score:

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Campaign $T$ | 1 | 0 | 1 | 0 | 1 | 0 | 1 | 0 | 1 | 0 |
| Purchase $Y$ | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 1 | 1 | 1 |

| Top $k$ | $Y_T$ | $N_T$ | $Y_C$ | $N_C$ | $Q(k)$ |
|---|---|---|---|---|---|
| 2 | 1 | 1 | 0 | 1 | $1 - 0 = 1$ |
| 4 | 2 | 2 | 0 | 2 | $2 - 0 = 2$ |
| 6 | 2 | 3 | 1 | 3 | $2 - 1 = 1$ |
| 8 | 2 | 4 | 2 | 4 | $2 - 2 = 0$ |
| 10 | 3 | 5 | 3 | 5 | $3 - 3 = 0$ |

Reading it: sending to everyone yields **0** extra purchases (the rates with and without the campaign are equal, 60%). But sending to the model's **top 4** yields **2** extra purchases. The model put the persuadables first and the customers who buy anyway (6, 8, 10) last. A random ordering would be a straight line from (0, 0) to (10, 0).

**Qini coefficient:** the area between the model's curve and the random line (usually normalized by the area of a perfect model). Bigger is better. The right-hand chart in the simulation is an uplift curve: the vertical axis is extra purchases per 10,000 customers when the top share is targeted.

**The optimal share to target:** the peak of the curve. With sleeping dogs the curve **falls** after some point: every campaign sent beyond it loses sales. If the campaign has a cost, maximize extra purchases × margin − messages sent × cost.

<!-- sim -->

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| No control group | Only data on customers who got the campaign | Uplift cannot be learned. Keep a random holdout in the next campaign |
| Control group too small | Very noisy uplift estimates | X-learner, simpler model, fewer features; grow the control |
| Tiny uplift (0.5 points) on a big base rate (20%) | Uplift lost in the response noise | A much bigger experiment; R-/DR-learner; look at segments instead of individual uplift |
| S-learner ignores the treatment | All uplifts ≈ 0 | T-, X- or DR-learner; or add treatment interactions explicitly |
| Evaluated on the training set | Great Qini, poor in production | Separate test set, or validate with a new randomized experiment |
| Observational data, selected campaign | Uplift learns the targeting rule | Propensity weighting, DR-learner, overlap checks |

## Where it shows up in ML

- **Marketing campaigns:** who gets a discount, an SMS, a push notification.
- **Churn prevention:** whom a call keeps, and whom it drives away (sleeping dogs).
- **Pricing and coupons:** whom a discount actually wins extra sales from, and who would have paid full price.
- **Medicine:** in which patient groups a treatment helps a lot, and in which side effects outweigh the benefit (heterogeneous treatment effects).
- **Product:** for whom turning on a feature improves metrics (reading an A/B test by segment; see [A/B testing](#ab-testi)).

## Python

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor
from sklearn.model_selection import train_test_split

# A simulated experiment: activity (x1), price sensitivity (x2), 50% random campaign
rng = np.random.default_rng(0)
n = 40000
X = rng.uniform(0, 1, size=(n, 2))
T = rng.integers(0, 2, n)
p0 = 0.04 + 0.30 * X[:, 0]
tau = 0.20 * X[:, 1] * (1 - X[:, 0]) - 0.08 * X[:, 0] ** 2
Y = (rng.uniform(size=n) < np.clip(p0 + T * tau, 0, 1)).astype(int)
Xtr, Xte, Ttr, Tte, Ytr, Yte, tau_tr, tau_te = train_test_split(X, T, Y, tau, test_size=0.5, random_state=0)

clf = lambda: GradientBoostingClassifier(n_estimators=200, max_depth=3, learning_rate=0.05)

# S-learner
s = clf().fit(np.column_stack([Xtr, Ttr]), Ytr)
up_s = s.predict_proba(np.column_stack([Xte, np.ones(len(Xte))]))[:, 1] - \
       s.predict_proba(np.column_stack([Xte, np.zeros(len(Xte))]))[:, 1]

# T-learner
m1 = clf().fit(Xtr[Ttr == 1], Ytr[Ttr == 1])
m0 = clf().fit(Xtr[Ttr == 0], Ytr[Ttr == 0])
up_t = m1.predict_proba(Xte)[:, 1] - m0.predict_proba(Xte)[:, 1]

# Class transformation (P(T=1) = 0.5)
Z = (Ytr == Ttr).astype(int)                 # (1,1) or (0,0)
up_z = 2 * clf().fit(Xtr, Z).predict_proba(Xte)[:, 1] - 1

# Qini curve (by hand)
def qini(score, t, y):
    o = np.argsort(-score); t, y = t[o], y[o]
    nt, nc = np.cumsum(t), np.cumsum(1 - t)
    yt, yc = np.cumsum(y * t), np.cumsum(y * (1 - t))
    return yt - yc * nt / np.maximum(nc, 1)

for name, sc in [("S", up_s), ("T", up_t), ("Z", up_z), ("response", m1.predict_proba(Xte)[:, 1])]:
    q = qini(sc, Tte, Yte)
    print(name, "top 30%:", round(q[int(0.3 * len(q))]), "peak:", round(q.max()), "corr(true uplift):",
          round(np.corrcoef(sc, tau_te)[0, 1], 2))

# Ready-made libraries
# from causalml.inference.meta import BaseXClassifier, BaseTClassifier
# from sklift.metrics import qini_auc_score, uplift_at_k
# from econml.dml import CausalForestDML
# from econml.metalearners import XLearner
```

## Common mistakes

- **Taking a response model for an uplift model:** "responds most to the campaign" and "responds because of the campaign" are different things.
- **Not keeping a control group:** sending the campaign to everyone (or to everyone the model picks) makes it impossible both to measure the effect and to train the next model.
- **Evaluating an uplift model with AUC:** the AUC of a purchase prediction says nothing about the quality of the uplift ranking. Use the Qini / uplift curve.
- **Mistaking noise for heterogeneity:** computing uplift in 20 segments and picking the biggest may just pick the luckiest segment. Validate on a separate test set or in a new experiment (the honesty idea).
- **Ignoring sleeping dogs:** report customers with negative uplift too, and remove them from the campaign list.
- **Forgetting cost:** if the uplift is positive but the campaign costs more than the extra profit, do not send it.

## Test yourself

<details><summary><b>1. Segment A: 40% with the campaign, 38% without. Segment B: 15% with, 5% without. Each segment has 5,000 customers and the budget is 5,000 SMS. Which one does the response model pick, which one the uplift model? What is the difference in purchases?</b></summary>

The response model picks A (40% > 15%): extra purchases $5{,}000 \times 0.02 = 100$. The uplift model picks B (+10 points > +2 points): extra purchases $5{,}000 \times 0.10 = 500$. A difference of **400 purchases** with the same budget.
</details>

<details><summary><b>2. The campaign was assigned 50-50 at random. In one segment $P(Z=1) = 0.47$. What is the uplift, and what kind of customers might this segment contain?</b></summary>

$\tau = 2 \times 0.47 - 1 = -0.06$: the campaign **lowers** the purchase rate by 6 points. Sleeping dogs dominate this segment; these customers should not get the campaign.
</details>

<details><summary><b>3. 6 test customers sorted by the model: (T, Y) = (1,1), (0,0), (1,1), (0,1), (1,0), (0,1). What is the Qini value for the top 2, the top 4 and all 6?</b></summary>

- Top 2: $Y_T = 1$, $N_T = 1$, $Y_C = 0$, $N_C = 1$ → $1 - 0 = 1$.
- Top 4: $Y_T = 2$, $N_T = 2$, $Y_C = 1$, $N_C = 2$ → $2 - 1 \cdot 2/2 = 1$.
- All 6: $Y_T = 2$, $N_T = 3$, $Y_C = 2$, $N_C = 3$ → $2 - 2 = 0$.

Sending to the top 2 brings one extra purchase; sending to more gains nothing, and sending to all brings the extra purchases back to zero.
</details>

<details><summary><b>4. 500 customers got the campaign and 50,000 are in the control group. Which of the S-, T- and X-learner would you pick, and why?</b></summary>

**The X-learner.** In the T-learner the campaign model $\hat\mu_1$ is trained on only 500 people and stays very noisy; the uplift inherits that weakness directly. The X-learner computes the 500 treated customers' individual effects as $Y_i - \hat\mu_0(X_i)$, where $\hat\mu_0$ is a strong model from 50,000 people. Since the campaign probability is $e \approx 0.01$, almost all the weight in the final estimate goes to that strong side. The S-learner sees the treatment as a feature that is 1 in 1% of the rows and most likely ignores it.
</details>

<details><summary><b>5. An analyst computed uplift in 30 customer segments and found +25 points in "age 18-25, İzmir, iOS". They immediately proposed a big campaign for that segment. What do you say?</b></summary>

Computing uplift in 30 segments and picking the largest may just pick the one that came out highest by chance (multiple comparisons). In a small segment the difference of two rates is very noisy. Look at the segment's size and confidence interval first, then validate the finding **on other data** (a new small experiment or a held-out test set). That is exactly the honesty idea in causal forests: do not measure the effect on the same data you used to find it.
</details>

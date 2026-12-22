## Why this topic?

Propensity scores and matching rest on one assumption: **every confounder is measured**. Often the most important confounder isn't in the data: a customer's "motivation", a student's "ability", how sick a patient "really" is. Then a regression is biased no matter how many variables you add.

The two methods on this page look for **randomness coming from outside** to find causal effects despite unmeasured confounding:

- **Instrumental variable (IV):** a variable that affects the treatment but affects the outcome **only through the treatment** (a "nudge"). Example: a reminder SMS sent at random.
- **Regression discontinuity (RDD):** if treatment is given by a **threshold** (score ≥ 700), units just either side of it were split almost at random.

Both fit banking naturally: most decisions use score thresholds, and campaigns are often sent to a random subset.

> **In real life:** "Does military service affect later earnings?" is hard to answer: those who served differ from those who didn't in many ways. Joshua Angrist used the Vietnam-era **draft lottery** in the US: numbers drawn at random by birth date largely decided who was drafted, but affected earnings in no other way. The lottery number was an instrument. This and similar work earned Angrist and Imbens the 2021 Nobel prize.

## The instrumental variable: intuition

We want the effect of using the bank's mobile app (treatment $D$) on card spending (outcome $Y$). The problem: app users are more active, younger, more digital customers to begin with (an unmeasured confounder $U$). The spending gap between users and non-users overstates the app's effect.

The fix: send randomly chosen customers an SMS, "download the app, get 50 TL" ($Z$). The SMS:
1. **Raises** app use (relevance),
2. Is **independent** of customer traits because it was random (independence),
3. Affects spending **only through app use** (the exclusion restriction).

```mermaid
flowchart LR
    Z[Z: random SMS] --> D[D: app use]
    D --> Y[Y: card spend]
    U[U: digital savvy, unmeasured] --> D
    U --> Y
```

The only path from $Z$ to $Y$ runs through $D$, and $Z$ is unrelated to $U$. So the ratio of "the SMS's effect on spending" to "the SMS's effect on app use" gives the app's effect on spending.

## Worked example: the Wald estimator

10,000 customers; a random half got the SMS. Three months later:

| Group | Customers | Using the app | Avg. monthly spend |
|---|---|---|---|
| Got the SMS ($Z = 1$) | 5,000 | 60% | 1,090 TL |
| No SMS ($Z = 0$) | 5,000 | 20% | 1,010 TL |

- **Naive comparison** (app users − non-users): say 1,450 vs 850 TL, a gap of **600 TL**. The digital customers' higher spending is mixed in.
- **ITT** (intention-to-treat, the SMS's effect on spending): $1{,}090 - 1{,}010 =$ **80 TL**. Causal because the SMS was random, but it's the effect of the "SMS", not of the app.
- **First stage** (the SMS's effect on app use): $0.60 - 0.20 =$ **0.40**.
- **IV estimate (Wald):**

$$\hat\beta_{IV} = \frac{E[Y \mid Z=1] - E[Y \mid Z=0]}{E[D \mid Z=1] - E[D \mid Z=0]} = \frac{80}{0.40} = \textbf{200 TL}$$

- $Z$: the instrument (was an SMS sent); $D$: the treatment (did the customer start using the app); $Y$: the outcome (monthly spending).
- The numerator is the SMS's effect on spending; the denominator its effect on app use.

**Conclusion:** "For customers who started using the app because of the SMS, the app raises monthly spending by about 200 TL." The naive estimate (600) was three times too big.

The logic: the SMS raised spending by 80 TL, but did so by moving only 40 of every 100 customers into the app. If the effect is concentrated in those 40, it's $80 / 0.4 = 200$ TL each.

## Whose effect is it? Compliers and the LATE

Customers fall into four types by their response to the SMS:

| Type | If the SMS arrives | If it doesn't | Example share |
|---|---|---|---|
| **Always-taker** | Uses the app | Uses the app | 20% (already a user) |
| **Never-taker** | Doesn't use it | Doesn't use it | 40% (won't use it whatever happens) |
| **Complier** | Uses it | Doesn't use it | **40%** (persuaded by the SMS) |
| **Defier** | Doesn't use it | Uses it | Assumed: none (**monotonicity**) |

Always-takers and never-takers behave the same either way; the 80 TL ITT comes entirely from compliers. So the IV estimate is **the average effect among compliers**: the **LATE** (local average treatment effect). It may differ from the ATE for all customers: those persuaded by an SMS aren't necessarily those who benefit most from the app. Say plainly "for whom" when reporting.

## Two-stage least squares (2SLS)

With controls and several instruments, IV is computed as two regressions:

1. **First stage:** predict $D$ from $Z$ (and controls): $\hat D = \pi_0 + \pi_1 Z$. This is the **clean** part of $D$ that comes **from $Z$**.
2. **Second stage:** regress $Y$ on $\hat D$: $Y = \beta_0 + \beta_1 \hat D$.

In the example the first stage is $\hat D = 0.20 + 0.40 Z$; in the second stage, as $\hat D$ goes from 0.20 to 0.60, $Y$ goes from 1,010 to 1,090: slope $80 / 0.4 = 200$. Same as Wald.

Careful: running the second stage by hand gives **wrong** standard errors; use a package such as `linearmodels.IV2SLS`.

## IV's assumptions and traps

| Assumption | What it says | How it breaks | Example |
|---|---|---|---|
| **Relevance** | $Z$ really moves $D$ | A weak instrument | If the SMS raises use by only 0.01, dividing a 0.8 TL ITT by 0.01 blows the noise up 100-fold |
| **Independence** | $Z$ is as good as random | $Z$ was targeted | The SMS went only to active customers |
| **Exclusion** | $Z$ affects $Y$ **only** through $D$ | A direct effect | The 50 TL gift in the SMS gets spent directly: spending rises even without the app |
| **Monotonicity** | No defiers | The SMS puts some people off the app | People who delete the app because "they send too many messages" |

**Checking for weak instruments:** a first-stage F statistic **below 10** counts as weak; estimates become noisy and biased towards OLS. Exclusion can't be tested: it has to be defended with domain knowledge. In practice it's the most argued-over assumption.

**Classic instruments:** distance to college (education's effect on earnings), rainfall (farm income), randomly assigned judges (the effect of sentences on reoffending), lotteries and draft numbers, "assignment" in an A/B test (when some assigned users don't use their version).

## Regression discontinuity: a natural experiment at the threshold

A bank raises the card limit of customers with a credit score of **700 or more**. What does the limit increase do to spending?

- **Naive:** raised and not-raised customers are very different: an 800-score customer and a 600-score customer differ in income, age and habits.
- **The RDD idea:** two customers at 699 and 701 are almost identical; one got the increase, the other didn't. Compare **right** around the threshold.

**Example data near the threshold:**

| Score band | Avg. monthly spend | Limit raised? |
|---|---|---|
| 680-689 | 2,040 TL | No |
| 690-699 | 2,080 TL | No |
| 700-709 | 2,420 TL | Yes |
| 710-719 | 2,460 TL | Yes |

On each side spending rises about 40 TL per 10 points with the score (the score's own effect). At the threshold there's a leap of $2{,}420 - 2{,}080 = 340$ TL; about 40 TL of that is the normal slope (moving to the next band), leaving **≈ 300 TL** for the limit increase. RDD does this more carefully: it fits a line on each side of the threshold and takes the gap between the two predictions at the threshold (**local linear regression**).

$$\hat\tau_{RDD} = \lim_{x \downarrow 700} E[Y \mid X = x] - \lim_{x \uparrow 700} E[Y \mid X = x]$$

- $X$: the score (threshold 700); $\lim_{x \downarrow 700}$: approaching from just above the threshold; $\lim_{x \uparrow 700}$: from just below. The difference is the jump at the threshold.

<!-- sim -->

## RDD's assumptions and checks

**Continuity:** without the threshold, spending would carry on smoothly through it. So nothing else may change at the threshold (if the interest rate also changes at 700, the two effects are mixed up).

**No manipulation:** customers must not be able to push their scores over the line. Check: look at **the distribution** of scores. Few customers at 695-699 and many at 700-704 (bunching) means someone is pushing scores over the line; those just above are now a different kind of person. The formal test is the **McCrary density test**.

**Covariate balance:** customers either side of the threshold should be similar in age, income and tenure. A jump at the threshold in those variables themselves is an alarm.

**Choosing the bandwidth:** how close to the threshold should the customers be?
- **Narrow** (±10 points): little bias but little data, a noisy estimate.
- **Wide** (±150 points): lots of data, but if the score–spend relationship is curved, a straight line predicts the threshold wrongly.
- In practice data-driven optimal bandwidth methods are used (Imbens-Kalyanaraman, Calonico-Cattaneo-Titiunik), and results are reported for several bandwidths.

**Don't use high-order polynomials:** fitting a 4th- or 5th-degree polynomial to all the data can produce fake jumps at the threshold. Prefer local linear (or at most quadratic) fits around the threshold.

## Fuzzy RDD: when the threshold is an instrument

Sometimes the threshold doesn't decide treatment for sure: some customers above 700 don't get the increase (missing income proof), some below do (a branch manager's approval). Then the **probability** of treatment jumps at the threshold, but not from 0 to 1.

**Example:** at the threshold the share getting the increase jumps from 10% to 70% (a jump of 0.60), and spending jumps 120 TL.

$$\hat\tau_{\text{fuzzy}} = \frac{\text{jump in spending}}{\text{jump in the treatment share}} = \frac{120}{0.60} = \textbf{200 TL}$$

That's the Wald estimator itself: being above the threshold ($Z$) is an instrument for the limit increase ($D$). The effect holds for the **compliers** at the threshold: customers whose limit rose because of the threshold.

## Which one when?

| Situation | Method | Example |
|---|---|---|
| Something nudges the treatment at random | IV | A random SMS, a lottery, a randomly assigned employee |
| Treatment is given by a score threshold | Sharp RDD | Limit increase if score ≥ 700 |
| The threshold only changes the probability of treatment | Fuzzy RDD (= IV) | Usually an increase above the threshold, with exceptions |
| Some users assigned in an A/B test don't take the treatment | IV (assignment as the instrument) | Users assigned to B who never open the new page |

**Limitation:** both give **local** effects. RDD only for customers near the threshold (not for a 600-score customer), IV only for compliers. Generalizing to everyone needs extra assumptions.

## Where it shows up in ML

- **Evaluating decisions taken at a score threshold:** measuring the real effect of a decision made from an ML model's score (credit approval, a limit increase, a fraud block, campaign targeting). The model's score is already linked to the outcome, so naive comparisons don't work; the threshold offers a natural experiment.
- **Non-compliance in A/B tests:** if some users don't use their assigned version, use assignment as an instrument to get the effect for "real users".
- **Demand estimation and pricing:** measuring how demand responds to price with instruments such as cost shocks (price itself responds to demand).
- **Deep IV, DML-IV:** flexible versions of IV with ML models (the next DML topic).

## Python

```python
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

rng = np.random.default_rng(1)
n = 10_000

# 1) IV: random SMS (Z) -> app use (D) -> spend (Y), with unmeasured digital savvy (U)
U = rng.normal(0, 1, n)
Z = rng.binomial(1, 0.5, n)
D = (0.4 * Z + 0.5 * U + rng.normal(0, 0.5, n) > 0.45).astype(int)
Y = 1000 + 200 * D + 300 * U + rng.normal(0, 100, n)
df = pd.DataFrame({"Z": Z, "D": D, "Y": Y})

naive = smf.ols("Y ~ D", df).fit().params["D"]                    # biased: U is mixed in
itt = df.groupby("Z").Y.mean().diff().iloc[-1]
first = df.groupby("Z").D.mean().diff().iloc[-1]
wald = itt / first                                                  # ~200

from linearmodels.iv import IV2SLS                                 # 2SLS with correct standard errors
iv = IV2SLS.from_formula("Y ~ 1 + [D ~ Z]", df).fit()
pd.DataFrame({"estimate": [naive, itt, first, wald, iv.params["D"]]},
             index=["naive OLS", "ITT", "first stage", "Wald", "2SLS"]).round(2)
iv.first_stage                                                      # F statistic: should be > 10

# 2) Sharp RDD: limit increase if score >= 700
x = rng.uniform(550, 850, n)
d = (x >= 700).astype(int)
y = 1500 + 4 * (x - 700) + 0.03 * (x - 700) ** 2 + 300 * d + rng.normal(0, 180, n)
r = pd.DataFrame({"x": x - 700, "d": d, "y": y})

def rdd(r, h):
    s = r[r.x.abs() < h]
    m = smf.ols("y ~ d * x", s).fit(cov_type="HC1")                # a separate slope on each side
    return m.params["d"], m.bse["d"], len(s)
pd.DataFrame([rdd(r, h) for h in (20, 40, 80, 150)], index=[20, 40, 80, 150],
             columns=["effect", "std error", "n"]).round(1)

# Manipulation check: the density either side of the threshold
np.histogram(x, bins=np.arange(680, 721, 5))
# Ready-made package: rdrobust (optimal bandwidth + correct CIs)
```

## Common mistakes

- **Using a weak instrument** and not reporting the first stage.
- **Not questioning the exclusion restriction:** not asking whether the instrument affects the outcome another way (like the gift voucher in the SMS).
- **Reading the LATE as the ATE:** generalizing the compliers' effect to everyone.
- **Wide bandwidths and high-order polynomials in RDD:** fake effects at the threshold.
- **Not looking at the score distribution:** with bunching at the threshold, RDD is invalid.
- **Missing that something else also changes at the threshold:** if both the limit and the interest rate change at 700, the effects can't be separated.

## Test yourself

<details><summary><b>1. A randomly sent e-mail raised the uptake of an investment product from 5% to 8% and annual revenue per customer by 30 TL. What is the effect of taking the product on revenue?</b></summary>

First stage $0.08 - 0.05 = 0.03$, ITT 30 TL. Wald: $30 / 0.03 =$ **1,000 TL**, for customers who took the product because of the e-mail (compliers). Careful: the first stage is only 0.03; the instrument may be weak and the CI will be very wide. Also consider whether the e-mail affected customers in some other way even if they didn't take the product (exclusion).
</details>

<details><summary><b>2. In an RDD, the score distribution has a dip just below 700 and a bump just above. What does that mean?</b></summary>

**Manipulation** (bunching): customers or staff are pushing scores over the threshold (for example paying off card debt just before applying to lift the score). Customers just above are no longer comparable to those just below: they're the more motivated or better-informed ones who worked to cross it. The RDD estimate is biased. Confirm with the McCrary test; try re-estimating after dropping the area right around the threshold (a donut RDD).
</details>

<details><summary><b>3. In an A/B test, 30% of users assigned to B never opened the new feature. The analyst wants to compare only those who opened it with the control group. What do you suggest?</b></summary>

Keeping only those who opened it breaks randomization: openers are more active users to begin with. First report the **ITT** (everyone assigned, in their assigned group). If the effect "for people who actually use the feature" is needed, use assignment as an instrument: effect = ITT / (opening rate in B − opening rate in A). For example, with an ITT of 2 points and an opening rate of 0.70, the effect for users is about 2.9 points.
</details>

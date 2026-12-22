## Why this topic?

Most of the statistics part measures **association**: "customers who got the campaign spend more", "drownings rise when ice-cream sales rise". The question asked in business is almost always **causal**: "If we **send** this campaign, will spending go up?", "If we **cut** the price, how much will sales change?". These are not the same thing. Banning ice cream won't prevent drownings; hot weather drives both.

In A/B testing we solved this with **randomization**. Often, though, we cannot assign at random: someone already sent the campaign last year, credit limit increases were decided by a model, and we can't make people smoke. All we have is **observational data**. **Causal inference** gives the rules for answering "what would have happened?" honestly in that situation.

This page lays the foundation of the part: the language of **potential outcomes** (ATE, ATT, CATE), where **selection bias** comes from, the assumptions we need, and **DAGs**, the way to draw causal structure (confounders, mediators, colliders, the backdoor criterion). Every method on the following pages (propensity scores, diff-in-diff, IV, DML, uplift) stands on this foundation.

> **In real life:** People treated in hospital die more often than people treated at home. That doesn't mean hospitals kill people: the sickest people go to hospital. Part of the link between "going to hospital" and "dying" comes from **how sick the patient is**, which drives both. Causal inference tries to account for that common cause and isolate the hospital's real effect.

## Potential outcomes: two parallel worlds

In Rubin's framework every unit (customer, patient, branch) has two **potential outcomes**:

- $Y_i(1)$: the outcome we would see if unit $i$ got the **treatment** (the campaign SMS is sent).
- $Y_i(0)$: the outcome we would see if it didn't.

The individual effect is $\tau_i = Y_i(1) - Y_i(0)$. The problem: for each unit we see **only one** of the two. We never observe what a customer who got the SMS would have spent without it. This is the **fundamental problem of causal inference**. Causal inference is really a **missing data** problem.

| Customer | Campaign ($T$) | $Y(1)$ spend | $Y(0)$ spend | Individual effect |
|---|---|---|---|---|
| Ayşe | 1 | 1,200 TL | **?** | **?** |
| Burak | 0 | **?** | 400 TL | **?** |
| Cem | 1 | 900 TL | **?** | **?** |
| Deniz | 0 | **?** | 1,050 TL | **?** |

The observed outcome is $Y_i = T_i\,Y_i(1) + (1 - T_i)\,Y_i(0)$. The question marks are the **counterfactuals**.

## Which effect are we estimating?

Since individual effects are invisible, we look at averages:

| Effect | Formula | Question it answers | Example |
|---|---|---|---|
| **ATE** (average treatment effect) | $E[Y(1) - Y(0)]$ | If we applied it to everyone, what would change on average? | If every customer got the SMS, how much would spend per customer rise? |
| **ATT** (on the treated) | $E[Y(1) - Y(0) \mid T = 1]$ | What changed for those who were treated? | How much less would campaign recipients have spent without it? |
| **ATC** (on the controls) | $E[Y(1) - Y(0) \mid T = 0]$ | What if we treated those who weren't? | Is it worth extending the campaign? |
| **CATE** (conditional) | $E[Y(1) - Y(0) \mid X = x]$ | What is the effect in a given segment? | The effect among 25–35-year-olds with low card use |

Estimating CATE for each customer is the subject of the uplift modeling page: it answers "who should I send it to?".

## Why the naive comparison misleads: selection bias

The easiest estimate compares the average of the treated with the average of the untreated. A little algebra splits that difference in two:

$$\underbrace{E[Y \mid T=1] - E[Y \mid T=0]}_{\text{naive difference}} = \underbrace{E[Y(1) - Y(0) \mid T=1]}_{\text{ATT}} + \underbrace{E[Y(0) \mid T=1] - E[Y(0) \mid T=0]}_{\text{selection bias}}$$

- $Y$: the outcome (e.g. spending); $T$: the treatment (1 received, 0 not); $E[\cdot \mid \cdot]$: the conditional mean.
- $Y(1)$, $Y(0)$: the outcomes the same person would have with and without treatment (potential outcomes); one of them is always unseen.
- ATT: the average effect among the treated.

Selection bias means "the treated would have been different **even without** the treatment". If the campaign team sent the SMS to active, loyal customers, those customers would have spent more even with no SMS. The naive difference mixes the campaign's effect up with that gap.

**Randomization** sets this term to zero: because a coin decides who is treated, the two groups have the same $Y(0)$ average. Without randomization, we have to imitate it with assumptions.

## The assumptions we need

| Assumption | What it says | When it breaks |
|---|---|---|
| **SUTVA** (no interference + one version) | A unit's outcome depends only on its own treatment; the treatment has a single version | A customer is affected because a friend got the campaign; "the SMS" is sometimes 1 message, sometimes 3 |
| **Consistency** | If treated, the observed outcome is $Y(1)$ | Vague treatment definitions ("being a digital user") |
| **Ignorability** (unconfoundedness) | Given $X$, treatment is independent of the potential outcomes: $\{Y(0), Y(1)\} \perp T \mid X$ | A variable that drove the decision is missing from the data (unmeasured confounder) |
| **Positivity** (overlap) | Every value of $X$ has both treated and untreated units: $0 < P(T=1 \mid X) < 1$ | The campaign went **only** to customers older than 5 years; no comparison exists for new customers |

Ignorability cannot be tested from the data: which variables are enough is decided with **domain knowledge**. The most orderly way to do that is to draw a DAG.

## DAGs: drawing the causal structure

A **DAG** (directed acyclic graph) is a graph whose nodes are variables and whose arrows mean "this directly affects that" (see the graph theory part). Arrow direction is causation, and there are no cycles. Every DAG is built from three basic structures:

```mermaid
flowchart LR
    subgraph Fork[Fork: confounder]
      Z1[Z: loyalty] --> T1[T: campaign]
      Z1 --> Y1[Y: spend]
    end
    subgraph Chain[Chain: mediator]
      T2[T: campaign] --> M2[M: opens the app] --> Y2[Y: spend]
    end
    subgraph Coll[Collider]
      T3[T: campaign] --> C3[C: complaint]
      Y3[Y: spend] --> C3
    end
```

| Structure | Shape | If you don't adjust | If you adjust | Example |
|---|---|---|---|---|
| **Fork / confounder** | $T \leftarrow Z \rightarrow Y$ | Spurious association: bias | Bias goes away: **adjust** | Loyalty raises both campaign selection and spend |
| **Chain / mediator** | $T \rightarrow M \rightarrow Y$ | You measure the total effect correctly | You erase part of the effect: **don't adjust** (if you want the total effect) | Campaign → opening the app → spend |
| **Collider** | $T \rightarrow C \leftarrow Y$ | The path is closed, no problem | You **create** a spurious association: **don't adjust** | Looking only at customers who complained |

The collider is the sneakiest. A famous example: if a restaurant gets onto a list for being tasty **or** having a view, then **among listed** restaurants taste and view look negatively related ("places with a view have bad food"), even though there is no relationship in general. Being listed is a collider, and looking only at the list adjusts for it.

## The backdoor criterion and the do-operator

Pearl writes the difference between "observing" and "intervening" with the **do-operator**: $P(Y \mid T = 1)$ is the distribution of spend **among** those who got the campaign; $P(Y \mid do(T = 1))$ is the distribution of spend if we **sent it to everyone**.

A **backdoor path** is a path that starts with an arrow **into** $T$ and ends at $Y$ (such as $T \leftarrow Z \rightarrow Y$). These paths carry spurious association. A set of variables $Z$ satisfies the **backdoor criterion** if:

1. no variable in $Z$ is a consequence (descendant) of $T$ (mediators and post-treatment variables are out),
2. $Z$ blocks every backdoor path between $T$ and $Y$.

Then the **adjustment formula** gives the effect of the intervention from observational data:

$$P(Y \mid do(T = t)) = \sum_z P(Y \mid T = t, Z = z)\,P(Z = z)$$

- $do(T = t)$: **forcing** the treatment to the value $t$ from outside (intervening, not observing).
- $Z$: the confounder, a variable that affects both treatment and outcome; $P(Z = z)$: each stratum's share of the population.

That is: compare within each $Z$ stratum, then weight the strata by their share of the **population**.

## Worked example: the campaign's real effect

A bank sent an SMS campaign last month. The campaign team picked mostly loyal customers. The result (monthly card spend):

| Segment ($Z$) | Got campaign | Avg. spend | No campaign | Avg. spend | Difference in segment |
|---|---|---|---|---|---|
| Loyal (800 customers) | 600 | 1,100 TL | 200 | 1,000 TL | +100 TL |
| New (1,200 customers) | 200 | 450 TL | 1,000 | 400 TL | +50 TL |

- **Naive difference:** the treated average is $(600 \times 1{,}100 + 200 \times 450) / 800 = 937.5$ TL; the untreated average is $(200 \times 1{,}000 + 1{,}000 \times 400) / 1{,}200 = 500$ TL. The difference is **437.5 TL**. The campaign looks wonderful.
- **DAG:** loyalty → campaign selection, loyalty → spend. Loyalty is a confounder fixed **before** the campaign: it satisfies the backdoor criterion.
- **ATE** (weight the segments by population share: loyal 40%, new 60%): $0.4 \times 100 + 0.6 \times 50 =$ **70 TL**.
- **ATT** (weight by the share among the treated: 600/800 loyal, 200/800 new): $0.75 \times 100 + 0.25 \times 50 =$ **87.5 TL**.
- **Conclusion:** "The campaign brings roughly 70 TL of extra spend per customer, less than a sixth of the 437.5 TL the naive analysis claims. The rest of the gap is not the campaign; it is the fact that the chosen customers were loyal already."

This is only right if loyalty is the **only** confounder. If the team also picked customers who "logged in to the app last week" and that isn't in the data, 70 TL may still be biased.

<!-- sim -->

## Good controls, bad controls

"The more variables I control for, the better" is wrong. Throwing everything into the regression can increase bias instead of reducing it.

- **Good control:** confounders fixed before the treatment (age, income, past spend, customer tenure).
- **Bad control 1, mediator:** a variable formed after the treatment that carries the effect. "We measured the campaign's effect controlling for app logins" erases the part of the campaign that works through the app.
- **Bad control 2, collider:** a variable affected by both the treatment and the outcome (or their causes). "We analysed only customers who complained."
- **Bad control 3, post-treatment selection:** "We only looked at customers who didn't close their account after the campaign." Closing the account may itself have been affected by the campaign.
- **Neutral but useful:** variables that affect only $Y$ (no bias, lower variance). Variables that affect only $T$ (instruments) raise the variance, but as the IV page shows, they are useful for something else.

## Pearl's ladder

| Rung | Question | Tool | Example |
|---|---|---|---|
| 1. **Association** | What do I see? $P(Y \mid X)$ | Statistics, ML | Campaign recipients spend more |
| 2. **Intervention** | What if I do it? $P(Y \mid do(T))$ | RCTs, backdoor adjustment | What is average spend if we send it to everyone? |
| 3. **Counterfactual** | What if I had done it? $P(Y_{T=0} \mid T=1, Y=y)$ | Structural causal models | Would Ayşe have spent 1,200 TL this month without the campaign? |

An ordinary ML model, however good, stays on the first rung.

## Method map

| Situation | Method | Page in this part |
|---|---|---|
| I can randomize | A/B test | A/B testing |
| All confounders are measured | Regression adjustment, matching, IPW | Propensity scores |
| The treatment started at a point in time; there's a before/after and a comparison group | Difference-in-differences, synthetic control | DiD |
| Something outside shifts the treatment at random | Instrumental variables | IV and RDD |
| The treatment is given by a threshold (score > 700) | Regression discontinuity | IV and RDD |
| Many confounders, complex relationships | Double machine learning | DML |
| The effect differs by person and I'll choose who gets it | Uplift modeling, meta-learners, causal forests | Uplift |

## Where it shows up in ML

- **Feature importance is not causal.** In a churn model "called customer service" may be the top feature; blocking calls won't reduce churn.
- **Prediction and intervention differ.** "Who will churn?" is a prediction problem; "who stays if I give them a discount?" is a causal one. Answering the second with the first's model is an expensive mistake.
- **Recommenders and feedback loops:** shown items get clicked because they were shown; a model learned from logs carries that selection bias.
- **Fairness:** whether a variable affects a decision "because of" something is a causal question (counterfactual fairness).
- **Distribution shift and robustness:** causal relationships hold when the environment changes; spurious correlations don't.

## Python

```python
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

rng = np.random.default_rng(0)
n = 20_000
loyal = rng.binomial(1, 0.4, n)                          # confounder Z
p_camp = np.where(loyal == 1, 0.75, 0.17)                # loyal customers were picked more
camp = rng.binomial(1, p_camp)                           # treatment T
spend = 400 + 600 * loyal + 50 * camp + 50 * camp * loyal + rng.normal(0, 150, n)
df = pd.DataFrame({"loyal": loyal, "camp": camp, "spend": spend})

# 1) Naive difference
naive = df.groupby("camp")["spend"].mean().diff().iloc[-1]

# 2) Backdoor adjustment: within-segment difference, weighted by population share (ATE)
seg = df.groupby(["loyal", "camp"])["spend"].mean().unstack()
effect = seg[1] - seg[0]
share = df["loyal"].value_counts(normalize=True).sort_index()
ate = (effect * share).sum()

# 3) Regression adjustment (with an interaction, average the effect for the ATE)
m = smf.ols("spend ~ camp * loyal", df).fit()
ate_reg = m.params["camp"] + m.params["camp:loyal"] * df["loyal"].mean()

pd.DataFrame({"estimate": [naive, ate, ate_reg]},
             index=["naive difference", "stratification ATE", "regression ATE"]).round(1)
#                       estimate
# naive difference        ~437
# stratification ATE       ~70
# regression ATE           ~70
```

**DoWhy** lets you define the DAG in code and find the backdoor set automatically:

```python
from dowhy import CausalModel
model = CausalModel(data=df, treatment="camp", outcome="spend",
                    graph="digraph { loyal -> camp; loyal -> spend; camp -> spend; }")
estimand = model.identify_effect()                 # backdoor: {loyal}
est = model.estimate_effect(estimand, method_name="backdoor.linear_regression")
print(est.value)
```

## Common mistakes

- **Reporting correlation as causation:** reading "campaign recipients spent 437 TL more" as "the campaign brought 437 TL".
- **Controlling for everything:** putting mediators and post-treatment variables in the model.
- **Filtering on a collider:** analysing only applicants, only approved customers, only complainers.
- **Ignoring unmeasured confounders:** "we included every variable we have" is no proof of ignorability. Show how robust the result is to a hidden confounder with a **sensitivity analysis**.
- **Not checking overlap:** effect estimates for segments with no comparison are just model extrapolation.
- **Not saying which effect you want:** ATE and ATT are different questions; if you're thinking of extending a campaign, you want something close to the ATC.

## Test yourself

<details><summary><b>1. Customers whose credit card limit was raised default less often. Can we say "raising the limit reduces default"?</b></summary>

No. The decision to raise the limit almost certainly rests on a risk score: limits are raised for customers who are low-risk already. The risk score (and the income and payment history behind it) is a confounder that drives both the treatment and the outcome. To see the effect you need a test (raise limits for a random group), regression discontinuity if there is a score threshold, or a method that adjusts for the risk variables (matching, IPW). Watch overlap too: if very risky customers never got an increase, you can't estimate anything for them.
</details>

<details><summary><b>2. An analyst measuring the effect of education on salary also puts "occupation" in the model. What's wrong?</b></summary>

Occupation is largely a **result** of education: education → occupation → salary. Occupation is a mediator. Controlling for it erases the part of education's effect that works by opening better occupations, and the remaining coefficient only means "the difference education makes between two people in the same job". If you want the total effect, occupation should not be in the model. And if an unmeasured variable such as ability affects both occupation and salary, occupation is also a collider, so adjusting for it opens a new bias too.
</details>

<details><summary><b>3. In an A/B test, some users in the treatment group never opened the app. The analyst wants to compare "those who actually saw the SMS" with the control group. What do you say?</b></summary>

Seeing the SMS is a variable formed **after** randomization that depends on the user's traits. Keeping only those who saw it breaks the balance random assignment gave: the viewers are more active users to begin with. The right analysis compares everyone in the group they were assigned to (**intention-to-treat**, ITT). If the effect "on those who saw it" is needed, use an IV estimate with the random assignment as the instrument (the complier average causal effect).
</details>

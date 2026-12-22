## Why this topic?

When a change hits some units **at one point in time** (a new app in one city, a new process in some branches, a new tax in one country), the natural question is "what did the change do?". There are two easy but wrong answers:

- **Before / after only:** "Spending in İzmir rose 18%." But maybe it rose everywhere: inflation, season, general growth.
- **After only:** "Spending in İzmir is higher than in Ankara." But maybe İzmir was always higher.

**Difference-in-differences** (DiD) combines them: it compares the **change** in the treated group with the **change** in the untreated group. The common change over time and the fixed level gap between the groups cancel out; what's left is the treatment's effect. When only **one unit** is treated (one city, one country), **synthetic control** builds a similar comparison by weighting the other units.

> **In real life:** In 1992 New Jersey raised its minimum wage; neighbouring Pennsylvania didn't. Card and Krueger compared fast-food employment in the two states before and after the rise. Contrary to the expectation that "the minimum wage cuts jobs", employment in New Jersey hadn't fallen. That study made DiD one of the most used methods in economics and was among the reasons for the 2021 Nobel prize.

## Worked example: a 2 × 2 DiD

In July a bank launched a new mobile campaign for its customers in İzmir, but not in Ankara. Average monthly card spend per customer (TL):

| | Before (January-June) | After (July-December) | Change |
|---|---|---|---|
| **İzmir** (treated) | 1,000 | 1,180 | **+180** |
| **Ankara** (control) | 900 | 1,020 | **+120** |
| **Gap (İzmir − Ankara)** | 100 | 160 | **+60** |

Three estimates:
- **Before / after only (İzmir):** +180. But Ankara rose +120 with no campaign at all: season, inflation, the general trend. Part of that +180 isn't the campaign.
- **After only:** İzmir − Ankara = 160. But the gap was already 100 before the campaign: İzmir spent more to begin with.
- **DiD:** $(1{,}180 - 1{,}000) - (1{,}020 - 900) = 180 - 120 =$ **60 TL**. Or, the same thing: the gap after − the gap before $= 160 - 100 = 60$.

$$\widehat{\text{ATT}}_{\text{DiD}} = \big(\bar Y_{T,\text{after}} - \bar Y_{T,\text{before}}\big) - \big(\bar Y_{C,\text{after}} - \bar Y_{C,\text{before}}\big)$$

- $\bar Y$: a group mean; $T$: the treatment group (İzmir); $C$: the control group (Ankara); "before" and "after": the periods before and after the campaign.

**Conclusion:** "The campaign raised monthly spend per customer in İzmir by about 60 TL. This rests on the assumption that without the campaign İzmir would have risen by +120 like Ankara."

## The one assumption: parallel trends

All of DiD's weight sits on one assumption: **without treatment, both groups would have changed by the same amount.** The groups may sit at different levels (İzmir 100 TL higher); what matters is that their **slopes** match.

$$E[Y(0)_{\text{after}} - Y(0)_{\text{before}} \mid T] = E[Y(0)_{\text{after}} - Y(0)_{\text{before}} \mid C]$$

- $Y(0)$: the outcome without treatment; $\mid T$ and $\mid C$: in the treatment and the control group. The assumption: this change is the same in both groups.

This can't be tested (we never see $Y(0)$ after treatment), but it can be checked **before treatment**: if the two groups moved in parallel in the months before, the assumption is more believable.

**Example:** if from January to June İzmir went 980 → 1,020 and Ankara 880 → 920 (both +40), the trends are parallel. But if İzmir went 950 → 1,050 (+100) and Ankara 890 → 910 (+20), İzmir was already growing faster and DiD would credit that gap to the campaign too.

<!-- sim -->

## DiD as a regression

The same calculation can be written as a regression, which makes it easy to add standard errors, controls and many periods:

$$Y_{it} = \beta_0 + \beta_1 \,\text{Treat}_i + \beta_2 \,\text{Post}_t + \beta_3 \,(\text{Treat}_i \times \text{Post}_t) + \varepsilon_{it}$$

- $Y_{it}$: the outcome of unit $i$ in period $t$; $\text{Treat}_i$: 1 if the unit is in the treatment group; $\text{Post}_t$: 1 if the period is after the campaign.
- $\beta_3$: the coefficient of their product, the DiD effect; $\varepsilon_{it}$: the unexplained part.

The coefficients in the example:

| Coefficient | Meaning | Value |
|---|---|---|
| $\beta_0$ | Ankara, before | 900 |
| $\beta_1$ | İzmir's fixed level gap | 100 |
| $\beta_2$ | The change over time for everyone | 120 |
| $\beta_3$ | **The DiD effect** | **60** |

Check: İzmir after $= 900 + 100 + 120 + 60 = 1{,}180$. ✓

With many units and periods the generalized version is **two-way fixed effects** (TWFE): a constant per unit (units' lasting differences), a constant per period (shocks shared by all) and the treatment variable.

$$Y_{it} = \alpha_i + \gamma_t + \beta\, D_{it} + \varepsilon_{it}$$

- $\alpha_i$: each unit's own constant; $\gamma_t$: each period's own constant; $D_{it}$: 1 if unit $i$ is treated in period $t$; $\beta$: the effect we want.

**Standard errors:** the same customer's or branch's consecutive months resemble each other (autocorrelation). Standard errors must be **clustered by unit**; otherwise the CIs come out far too narrow and everything looks "significant".

## Event studies: seeing the effect over time

Instead of a single "before / after", estimate a separate coefficient for each period relative to treatment (3 months before, 2 months before, ..., 1 month after, 2 months after...). One period (usually the one just before treatment) is the reference.

| Month relative to treatment | −3 | −2 | −1 | 0 | +1 | +2 | +3 |
|---|---|---|---|---|---|---|---|
| Coefficient (TL) | 4 | −3 | 0 (reference) | 35 | 55 | 62 | 64 |

- **The pre-periods are near 0** (4 and −3, with CIs covering 0): before treatment the groups moved in parallel. This is the best evidence for parallel trends.
- **The post-periods** show how the effect developed: 35 in the first month, then settling around 60. The campaign took a while to reach its full effect.
- If the pre-period coefficients were clearly non-zero (say rising −40, −25, −12), the trends aren't parallel and the DiD result can't be trusted.

## A warning about staggered adoption

In real life treatment rarely arrives everywhere at once: the campaign reaches İzmir in July, Bursa in September, Antalya in November. The classic TWFE regression can then give **wrong** answers: it uses units treated earlier as "controls" for those treated later. If the effect changes over time (it usually does), those comparisons can even get negative weights, and the estimate can end up far from the true effect, even with the wrong sign.

**Fix:** newer methods that compare each treated group only with units **not yet treated** or **never treated**: Callaway-Sant'Anna, Sun-Abraham, de Chaisemartin-D'Haultfœuille. In Python the `differences` and `pyfixest` packages implement them.

## Synthetic control: for a single treated unit

When only **one** unit is treated (a country passes a new law, a city gets a metro), finding a good control is hard: no city is quite like it. **Synthetic control** builds a "synthetic twin" as a **weighted average** of several control units that mimics the treated unit's path before treatment.

**Example:** a new payment system started in one city in month 5. Monthly transactions (thousands) for the treated city and three candidate cities:

| Month | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| City A | 90 | 95 | 100 | 105 | 110 | 115 |
| City B | 120 | 122 | 124 | 126 | 128 | 130 |
| City C | 100 | 102 | 104 | 106 | 108 | 110 |
| **Treated city** | 101 | 104.5 | 108 | 111.5 | **123** | **128** |

The weights that best mimic the 4 pre-treatment months (non-negative, summing to 1): **A 0.5, B 0.3, C 0.2**. Check, month 1: $0.5 \cdot 90 + 0.3 \cdot 120 + 0.2 \cdot 100 = 45 + 36 + 20 = 101$ ✓.

| Month | 5 | 6 |
|---|---|---|
| Synthetic city | $55 + 38.4 + 21.6 = 115$ | $57.5 + 39 + 22 = 118.5$ |
| Actual treated city | 123 | 128 |
| **Effect** | **+8** | **+9.5** |

**Placebo tests:** apply the same method to every untreated city as if it had been treated. If the treated city's gap is extreme within the distribution of placebo gaps, the effect is believable. Or move the treatment date earlier as a fake (an in-time placebo): no "effect" should appear at that date.

## Problems and fixes

| Problem | How to spot it | Fix |
|---|---|---|
| Trends aren't parallel | Pre-treatment event-study coefficients differ from 0 | A more similar control group, group-specific trends, synthetic control |
| Treatment timing isn't random | The campaign was launched in regions already in decline (the Ashenfelter dip) | Use a long pre-period, study the decision rule |
| The control group is affected too | The campaign leaked to customers in Ankara (spillover) | Pick a control group far enough away to be unaffected |
| Composition changes | After the campaign, different kinds of customers came to İzmir | Use panel data following the same customers |
| Staggered adoption | Units were treated on different dates | Methods robust to heterogeneous effects, such as Callaway-Sant'Anna |
| Too few units | 1 treated city, 1 control city | Synthetic control, placebo tests; don't trust standard errors |

## Where it shows up in ML

- **Launches that can't be A/B tested:** the effect of switching on a feature in one country or on one platform (iOS first, Android later).
- **The effect of model changes:** a new credit score model went live in some branches; its effect on approval and default rates.
- **Geo-experiments:** raising the ad budget in some cities and comparing with others by DiD or synthetic control (Google's and Meta's GeoLift packages).
- **Not confusing it with data drift:** separating a metric's change from a shared outside event (a holiday, a crisis).

## Python

```python
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

# 1) 2x2 DiD: a simulated branch-by-month panel
rng = np.random.default_rng(0)
rows = []
for branch in range(40):
    treat = int(branch < 20)                     # the first 20 branches are in İzmir
    level = 900 + 100 * treat + rng.normal(0, 30)
    for month in range(1, 13):
        post = int(month >= 7)
        y = level + 20 * month + 60 * treat * post + rng.normal(0, 25)
        rows.append({"branch": branch, "month": month, "treat": treat, "post": post, "spend": y})
df = pd.DataFrame(rows)

# The 2x2 table
df.groupby(["treat", "post"])["spend"].mean().unstack().round(0)

# Regression: the treat:post coefficient is the DiD effect, standard errors clustered by branch
m = smf.ols("spend ~ treat * post", df).fit(cov_type="cluster", cov_kwds={"groups": df["branch"]})
m.params["treat:post"], m.conf_int().loc["treat:post"].values      # ~60

# Two-way fixed effects
m2 = smf.ols("spend ~ treat:post + C(branch) + C(month)", df).fit(cov_type="cluster", cov_kwds={"groups": df["branch"]})

# 2) Event study: a separate coefficient per month relative to treatment (month 6 is the reference)
for k in range(1, 13):
    if k != 6:
        df[f"e{k}"] = ((df.month == k) & (df.treat == 1)).astype(int)
es = smf.ols("spend ~ " + " + ".join(f"e{k}" for k in range(1, 13) if k != 6) + " + C(branch) + C(month)", df).fit(
    cov_type="cluster", cov_kwds={"groups": df["branch"]})
es.params.filter(like="e").round(1)               # months 1-5 ~0, 7-12 ~60

# 3) Synthetic control: non-negative weights summing to 1
from scipy.optimize import minimize
donor = np.array([[90, 95, 100, 105], [120, 122, 124, 126], [100, 102, 104, 106]]).T
treated_pre = np.array([101, 104.5, 108, 111.5])
res = minimize(lambda w: ((donor @ w - treated_pre) ** 2).sum(), x0=np.ones(3) / 3,
               bounds=[(0, 1)] * 3, constraints=[{"type": "eq", "fun": lambda w: w.sum() - 1}])
res.x.round(3)                                    # [0.5, 0.3, 0.2]
```

## Common mistakes

- Reporting DiD **without checking parallel trends**; never showing the pre-treatment period.
- **Not clustering standard errors:** treating every observation as independent and getting fake significance.
- Trusting the classic TWFE regression under **staggered adoption**.
- Adding **controls affected by the treatment** (such as app use after the campaign): those are mediators.
- **Not asking why units were treated:** if the campaign started in regions with falling sales, sales drifting back to normal (regression to the mean) looks like an effect.

## Test yourself

<details><summary><b>1. A new branch layout was rolled out in 10 branches. Sales rose 12% in those branches and 8% in the other 50. In the 6 months before, both groups had grown 3%. How big is the effect, and is it trustworthy?</b></summary>

The DiD estimate is $12 - 8 =$ **4 points**. Pre-treatment growth was the same (3% and 3%): a good sign for parallel trends. Still, ask why those 10 branches were chosen: if the best managers' branches were picked, those managers may have changed other things too. Cluster standard errors by branch.
</details>

<details><summary><b>2. In an event study, the pre-treatment coefficients run −50, −30, −15, 0 (reference). What does that tell you?</b></summary>

The treated group was **already rising** relative to the control group before treatment: the trends aren't parallel. Part (perhaps all) of the positive post-treatment coefficients may just continue that pre-existing trend. Find a more similar control group, try synthetic control, or report that the result is unreliable because parallel trends are violated.
</details>

<details><summary><b>3. In a synthetic control, the pre-treatment fit is poor: the synthetic city misses the real one by 15% every month. What do you do?</b></summary>

Don't trust the result: if the synthetic twin can't represent the real city even before treatment, the gap afterwards measures the misfit, not the effect. Add more and more similar donor units, lengthen the pre-period, use other variables (population, income) besides the outcome as features; or, if the treated unit is very different from all the others (the biggest city), accept that synthetic control doesn't fit.
</details>

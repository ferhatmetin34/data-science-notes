## Why this topic exists

Some questions are answered not by a number but by **when**: when will a customer cancel, when will a machine fail, when will a loan default, when will a patient recover. Such data have a special feature: when the study ends, some observations haven't experienced the event yet. We don't know their duration, only that it's "at least this long". This is called **censoring**, and ordinary regression has no way to handle it correctly.

> **In real life:** a subscription app says "customers stay 6 months on average". The calculation is the mean duration of customers who have left. But the most loyal customers are still subscribed and never entered the calculation: the true median lifetime turns out to be twice as long. Customer lifetime value (CLV) was underestimated by half, and the marketing budget was cut accordingly.

## Censoring: two wrong ways and a right one

Subscription lengths (months) of 8 customers, `+` means not yet left (censored):

**2, 3, 3+, 5, 6+, 8, 9+, 12+**

- **Dropping the censored:** only 2, 3, 5, 8 remain, mean **4.5 months**. We systematically dropped the long stayers: biased downward.
- **Counting the censored time as the event time:** mean **6 months**. Someone at 12+ might stay 30 months: still biased downward.
- **The right way:** a censored customer counts as "at risk" up to the moment of censoring and then leaves the calculation. Kaplan-Meier does exactly this.

## Key concepts

| Concept | Definition | Reading |
|---|---|---|
| Survival $S(t)$ | $P(T > t)$ | The probability of not having had the event by time $t$ |
| Hazard $h(t)$ | Instantaneous event rate | "Among those who made it this far, the rate of the event now" |
| Cumulative hazard $H(t)$ | $\int_0^t h(u)\,du$ | $S(t) = e^{-H(t)}$ |
| Median lifetime | The $t$ where $S(t) = 0.5$ | The moment half of the observations have had the event |

**Hazard intuition:** a 5% monthly hazard means "5% of those still subscribed at that month leave this month". With a constant hazard, lifetimes are exponential and the median is $\ln 2 / 0.05 = 13.9$ months.

## Kaplan-Meier by hand

At each event time: **survival probability ×= (1 − events / number at risk)**.

| Month | At risk | Events | Calculation | $S(t)$ |
|---|---|---|---|---|
| 2 | 8 | 1 | $1 \times 7/8$ | 0.875 |
| 3 | 7 | 1 | $0.875 \times 6/7$ | 0.750 |
| (3+ censored) | | | 6 left, one drops out | |
| 5 | 5 | 1 | $0.750 \times 4/5$ | 0.600 |
| (6+ censored) | | | | |
| 8 | 3 | 1 | $0.600 \times 2/3$ | **0.400** |
| (9+, 12+ censored) | | | | |

The median lifetime is the first moment the curve drops below 0.5: **8 months**. Almost twice the 4.5-month mean we got by dropping the censored. The customer at 3+ left the risk set at the same time as someone who left at month 3 but wasn't counted as an event: their information was used as "longer than 3 months".

<!-- sim -->

## Comparing two groups: the log-rank test

Do customers with and without automatic payment have different curves? At each event time, the **log-rank test** compares the observed number of events with the number expected from each group's number at risk, and adds up the differences. $H_0$: the two groups have the same survival curve.

On simulated subscription data for 400 customers (code below):

| | Customers | Left | Still subscribed at month 12 | Median lifetime |
|---|---|---|---|---|
| No automatic payment | 187 | 117 | 55.5% | 13.6 months |
| Automatic payment | 213 | 100 | 69.2% | 21.9 months |

Log-rank χ² = 14.4, p = 0.00015: the difference is too large to be explained by chance.

## The Cox model: with predictors

Log-rank only compares groups. For the effects of several variables, use the **Cox proportional hazards** model:

$$h(t \mid x) = h_0(t) \cdot e^{\beta_1 x_1 + \beta_2 x_2 + \dots}$$

- $h_0(t)$: the baseline hazard; its shape is **not assumed at all** (that's Cox's strength).
- $e^{\beta}$: the **hazard ratio** (HR). When the variable rises by 1 unit, the hazard is multiplied by this number.

On the same data: the automatic payment coefficient is −0.544, **HR = 0.58**: at any moment, customers with automatic payment leave at a 42% lower rate. For standardized age, HR = 1.50: each standard deviation of age raises the leaving rate by 50%.

**Don't misread the HR:** HR = 0.58 doesn't mean "lifetime is 1/0.58 times longer". It's a ratio of hazards; its effect on lifetime depends on the hazard's shape. With exponential lifetimes the median grows by $1/0.58 = 1.7$ times; in the table above the median went from 13.6 to 21.9 (1.6 times).

**The proportional hazards assumption:** the hazard ratio between two groups should be constant over time. If the curves cross (for example one group leaves a lot early and little later), the assumption is broken. Checks: Schoenfeld residuals, or whether the log(−log S) curves are parallel. Fixes: time-varying coefficients or stratifying by group.

**Evaluation:** the **C-index** (concordance) is the probability that, of two randomly chosen observations, the model gives the higher risk to the one that has the event first. 0.5 is random, 1 is perfect; it's the survival version of AUC.

## Parametric models

| Model | Hazard | When |
|---|---|---|
| Exponential | Constant | Systems where failures come "at random" |
| Weibull | Increasing or decreasing | Wear-out (increasing), "infant mortality" (decreasing: the first months are risky) |
| Log-normal, log-logistic | Rises, then falls | Recovery after treatment, loan repayment |

Parametric models can extrapolate beyond the observation period; Kaplan-Meier and Cox's baseline hazard can't. The cost: if the shape is wrong, so is the forecast.

## Python

```python
import numpy as np, pandas as pd
import statsmodels.formula.api as smf
from statsmodels.duration.survfunc import SurvfuncRight, survdiff

# The hand example: 8 customers
t = np.array([2, 3, 3, 5, 6, 8, 9, 12]); e = np.array([1, 1, 0, 1, 0, 1, 0, 0])
km = SurvfuncRight(t, e)
pd.DataFrame({'month': km.surv_times, 'S': km.surv_prob, 'at_risk': km.n_risk})   # 0.875, 0.75, 0.6, 0.4

# Simulated subscription data
rng = np.random.default_rng(7); n = 400
auto = rng.integers(0, 2, n); age = rng.normal(0, 1, n)
T = rng.exponential(1 / (0.05 * np.exp(-0.5 * auto + 0.3 * age)))   # true time of leaving
C = rng.uniform(6, 36, n)                                           # when the study ends
d = pd.DataFrame({'time': np.minimum(T, C), 'left': (T <= C).astype(int),
                  'autopay': auto, 'age_z': age})

survdiff(d.time, d.left, d.autopay)                                 # log-rank: χ² 14.4, p 0.00015
cox = smf.phreg('time ~ autopay + age_z', d, status=d.left.values).fit()
np.exp(cox.params)                                                  # HR: 0.58, 1.50
```

The `lifelines` and `scikit-survival` libraries provide ready tools for Kaplan-Meier plots, Weibull/log-normal models, PH assumption tests and the C-index.

## Common mistakes

- **Dropping censored observations or counting them as events:** lifetimes come out systematically short.
- **Building a fixed-window "did they leave?" classifier:** customers who joined before the window but whose window hasn't finished lose information; it can be done, but keep censoring in mind.
- **Taking the HR for a lifetime ratio:** it's a ratio of hazards.
- **Leaking information from the future:** variables like "total number of support calls" are naturally larger for long-lived customers (immortal time bias); use the variable's value at the start.
- **Not checking the PH assumption:** with crossing curves, a single HR is misleading.

## Test yourself

<details><summary><b>1. 5 people: 1, 2+, 3, 4, 5+. What is the Kaplan-Meier S(4)?</b></summary>

At month 1: $4/5 = 0.8$. 2+ drops out, leaving 3 at risk. At month 3: $0.8 \cdot 2/3 = 0.533$. At month 4, 2 at risk: $0.533 \cdot 1/2 = $ **0.267**.
</details>

<details><summary><b>2. The hazard is a constant 2% per month. What is the median lifetime? What share is still subscribed after 12 months?</b></summary>

Median $\ln 2 / 0.02 \approx $ **34.7 months**. $S(12) = e^{-0.02 \cdot 12} = e^{-0.24} \approx $ **0.79**.
</details>

<details><summary><b>3. In a Cox model a variable's coefficient is 0.7. What is the HR and what does it mean?</b></summary>

$e^{0.7} \approx $ **2.0**: when the variable rises by 1 unit, the event rate doubles at every moment.
</details>

<details><summary><b>4. You dropped censored customers and reported the mean duration of the rest. Is the result biased up or down?</b></summary>

**Down.** Censored customers lived at least as long as their observation time; dropping them systematically removes the long-lived ones.
</details>

<details><summary><b>5. Two groups' Kaplan-Meier curves cross at month 6. Is it right to report a single Cox HR?</b></summary>

**No.** The proportional hazards assumption is broken: one group is riskier early, the other later. Model the periods separately, use a time-varying coefficient, or report the curves and survival at specific times.
</details>

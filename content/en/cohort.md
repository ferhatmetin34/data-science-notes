## Why does this topic exist?

Looking at the grade average of all students can be a misleading way to judge a school: if many new students enrolled this year, the average changes just because of the newcomers' weight. A better way is to follow the students who started in the same year, a **class**, over the years: "what share of those who started in 2022 moved on to the second year, and what share graduated?" Classes that started in different years are compared **at the same age**.

**Cohort analysis** does exactly this for customers. A cohort is a group of customers who experienced a shared starting event in the same period; the most common definitions are "those who bought for the first time in the same month" or "those who signed up in the same week". Each cohort is followed in the months after its start, and the share still active (**retention**) is computed.

Why is this needed? Because aggregate metrics mix two different things: acquiring new customers and keeping existing ones. An app's monthly active users (MAU) may rise every month; but if that comes from more new users arriving each month, it can hide a problem where each new group quits faster than the last. The cohort table separates the two effects.

> **In real life:** a meal-kit start-up shows in its investor deck that monthly active customers doubled in 6 months. The investor asks for the cohort table and sees this: 40% of those who joined in January still order in their third month, against 22% for those who joined in June. Growth comes from customers brought in by ever-increasing ad spend who quit quickly; when the ads stop, the customer base will melt away fast.

**In short:** cohort analysis follows customers who started in the same period together and compares different starting periods at the same age; it separates the acquisition and retention effects that aggregate metrics mix up.

## Basic concepts and definitions

$$\text{retention}_{c,k} = \frac{\text{active}_{c,k}}{n_c}$$

**Terms:**
- $c$: the cohort; for example "those who placed their first order in January 2025".
- $k$: the cohort's age, the number of periods since the start. $k = 0$ is the starting month (everyone is active, the rate is 100%), $k = 1$ the next month, and so on.
- $n_c$: the cohort's starting size, the number of customers who joined that month.
- $\text{active}_{c,k}$: the number of customers of cohort $c$ counted as "active" in month $k$. What active means is a business decision: placing an order, opening at least one recipe in the app, making a payment, etc.
- $\text{retention}_{c,k}$: a share between 0 and 1; the fraction still active at that age.

**Hand example.** Take the first three monthly cohorts of a meal-kit app called "Healthy Plate". 200 customers placed their first order in January, 250 in February, 180 in March. Those who ordered in later months:

| Cohort | $n_c$ | Month 1 active | Month 2 active | Month 3 active | Month 1 ret. | Month 2 ret. | Month 3 ret. |
|---|---|---|---|---|---|---|---|
| January | 200 | 110 | 84 | 72 | 0.55 | 0.42 | 0.36 |
| February | 250 | 125 | 95 | | 0.50 | 0.38 | |
| March | 180 | 81 | | | 0.45 | | |

The **triangular** shape of the table is natural: the March cohort hasn't lived its second month yet. Reading along a row shows how each cohort melts over time; reading down a column compares different cohorts at the same age. In this example month-1 retention falls by 5 points with each new cohort: 0.55, 0.50, 0.45.

**Different definitions of retention.** Sources and analytics tools define "day-N retention" differently, and the difference changes results considerably. Take a fitness-app user who opened the app on the day they signed up (day 0) and on days 1, 3 and 9:

- **Classic (exact-day) retention:** is the user active exactly on day 7? No.
- **Unbounded (rolling) retention:** did they come back **on day 7 or later** at all? Yes, on day 9.
- **Bracket retention:** are they active in the "week 1" window of days 7 to 13? Yes.

Unbounded retention always gives the highest value, and past values change as new data arrives (someone coming back on day 9 today raises the past day-7 rate). So before comparing two reports, check which definition was used.

**Revenue retention.** Subscription businesses track revenue alongside customer counts. **Net revenue retention (NRR)** is the ratio of a cohort's current revenue to its starting revenue; because upgrades (upsell) are included, it can exceed 100%. **Gross revenue retention (GRR)** counts only losses and downgrades and can't exceed 100%. For example, if a cohort of business customers paying 100,000 TL a month at the start, a year later, has lost 15,000 TL from leavers and 5,000 TL from downgrades and gained 30,000 TL from upgrades, NRR is $(100 - 15 - 5 + 30)/100 = 110\%$ and GRR is $(100 - 15 - 5)/100 = 80\%$. NRR above 100% means revenue grows even without acquiring new customers.

**In short:** retention is the share of a cohort still active at a given age; since "active" and "day N" can be defined differently across reports, they should always be stated explicitly; subscription businesses also track revenue retention (NRR, GRR).

## The average retention curve: a trap to watch for

Management usually wants a single "average retention curve". The easiest way is, at each age, to divide the total active count of the cohorts that reached that age by their total starting size. In the example above:

- Month 1: $(110 + 125 + 81) / (200 + 250 + 180) = 316/630 \approx 0.502$
- Month 2: $(84 + 95)/(200 + 250) = 179/450 \approx 0.398$
- Month 3: $72/200 = 0.36$

There's a problem: the month-3 value comes **only from the January cohort**, and January was the best cohort. If cohort quality is falling over time, the average curve is too optimistic, because its later ages consist only of old, good cohorts. This is another face of the survivorship bias we saw on the [CLV page](#clv).

**How to solve it?** At each age, compute the "staying rate relative to the previous month" from all eligible cohorts and multiply these rates in a chain. This is the logic of the **Kaplan-Meier** estimator in [survival analysis](#survival):

$$\hat S(k) = \prod_{j=1}^{k} \frac{\sum_{c \in \mathcal{C}_j} \text{active}_{c,j}}{\sum_{c \in \mathcal{C}_j} \text{active}_{c,j-1}}$$

**Terms:**
- $\hat S(k)$: the estimated probability of staying until month $k$; the chained average retention.
- $\mathcal{C}_j$: the set of cohorts that reached age $j$, that is, those measurable at both age $j-1$ and age $j$.
- The fraction: the share of those active in month $j-1$ who are also active in month $j$ (conditional retention). Every cohort contributes to every age at which it can be measured.

In the example: $316/630 = 0.502$ for month 1; for the step to month 2, from January and February, $(84 + 95)/(110 + 125) = 179/235 \approx 0.762$; for the step to month 3, from January, $72/84 \approx 0.857$. The chained month-3 estimate is $0.502 \times 0.762 \times 0.857 \approx 0.327$; lower than the plain method's 0.36, because it accounts for the weaker start of later cohorts. This method assumes conditional rates are similar across cohorts; if cohorts differ a lot, curves split by segment are more accurate than a single average curve.

**In short:** the plain average of the cohorts available at each age can mislead because later ages contain only old cohorts; the Kaplan-Meier style estimate, which chains conditional rates, uses each cohort at the ages where it can be measured.

## Reading the heatmap: age, cohort and calendar

The cohort table is usually coloured and shown as a **heatmap**: rows are cohorts, columns are ages, colour intensity is retention. The map reads in three directions, and each answers a different question.

**Along a row (age effect):** one cohort's life. In almost every product, retention falls fast in the first months and then slows. If the curve flattens at a **plateau** (say at 20%), there's a core audience that has really adopted the product; this is one of the strongest signs of product-market fit. If it keeps falling towards zero, the product may not be meeting a lasting need.

**Down a column (cohort effect):** different cohorts at the same age. If the colour gets lighter going down, newcomers are quitting faster than the old ones; this usually means the acquisition channel mix has changed (more paid ads, more deal hunters) or the first experience has got worse. If the colour gets darker going down, product improvements are working.

**Along a diagonal (calendar effect):** diagonals running from bottom-left to top-right show **the same calendar month**, because cohort month plus age equals calendar month. A system outage, a competitor's campaign or a public holiday hits all cohorts in the same calendar month and shows up on the map as a diagonal line.

**A subtlety across sources: age, period and cohort can't be separated.** Demography and epidemiology have long known a problem: since calendar period = cohort + age, the **linear** trends of these three effects can't be separated from the data alone (the age-period-cohort identification problem). For example, retention slowly falling over time may come either from each new cohort being a bit worse, or from general market conditions (the calendar effect) getting worse; both can leave the same trace in the data. *What to do:* note known calendar events (campaign calendar, outages, price changes) and look for diagonal patterns on the map; split cohorts by observed features such as acquisition channel; and make interpretations backed by outside information, without claiming a definitive separation from one dataset.

**In short:** the heatmap's rows show a cohort's lifetime, its columns changes in cohort quality, and its diagonals calendar events; these three effects can't be separated linearly, so they should be interpreted with outside information.

## Simulation: finding footprints in a cohort table

<!-- sim -->

**How to read the charts.** Pick one view from the menu.

*In the heatmap*, every row is a cohort (joining month on the left) and every column is the cohort's age (0 to 17 along the top). The darker the cell, the higher the retention; on wide screens the cells show the percentage. The colour scale is above the chart. If an outage month is chosen, the cells falling in that calendar month get a red frame and form a diagonal.

*In the curves view*, the horizontal axis is cohort age and the vertical axis retention. The thin blue lines are cohorts (light = older, dark = newer). The dashed orange line is the plain average of the cohorts available at each age, the thick red line the chained (Kaplan-Meier style) average.

*In the layers view*, every column is the active users in one calendar month, split into layers by cohort (the oldest cohort at the bottom); the green line is the new users who joined that month.

First look at the layers view with the default settings: active users grow by about 65% over the last 6 months. Then switch to the heatmap: because each new cohort's plateau drops by 0.8 points, the colours get lighter going down; the boxes show month-3 retention falling from 32% to 24%. Set the product improvement to "month 9" and watch the rows after that month get darker; pick an outage month and watch a diagonal appear.

## Common mistakes when interpreting cohorts, and how to solve them

**The illusion created by a changing channel mix (Simpson's paradox).** Say an app's organic users always have month-1 retention of 0.60 and those coming from paid ads 0.30; nothing changes in either channel. If the January cohort has 150 organic and 50 paid users, overall retention is $(0.60 \times 150 + 0.30 \times 50)/200 = 105/200 = 0.525$. In the March cohort the ad budget has grown, and 60 organic and 120 paid users came: $(36 + 36)/180 = 0.40$. Overall retention seems to have fallen from 0.525 to 0.40, yet no channel's performance changed; only the mix did. *Solution:* also examine cohort tables split by segments such as acquisition channel, country or device; separate whether an overall drop is a within-segment drop or a change in mix. This is the cohort version of Simpson's paradox from the [data pitfalls](#veri-tuzaklari) page.

**Noise in small cohorts.** A retention rate is a share computed from a sample and has uncertainty. Its standard error is about $\sqrt{p(1-p)/n}$ ([standard error](#standart-hata)). The example's March cohort has month-1 retention of 0.45 with $n = 180$: standard error $\sqrt{0.45 \times 0.55 / 180} \approx 0.037$, 95% confidence interval about $[0.38,\ 0.52]$. The difference from January's 0.55 (0.10) has a standard error of about 0.051; $z \approx 1.96$, two-sided $p \approx 0.05$. So the drop is borderline significant; it's too early to say "it definitely got worse" from a single month. *Solution:* add confidence intervals, or at least cohort sizes, to tables; merge small cohorts (group monthly instead of weekly); look at the trend over several consecutive cohorts rather than a single cell.

**An unfinished last period.** In a report prepared on the 10th of the month, the current month is half over; its retention values look lower than they are. *Solution:* drop incomplete periods from the table or mark them separately.

**A too-loose definition of "active".** If someone who opens the app and closes it at once counts as active, retention is inflated but the behaviour that creates value for the business isn't measured. *Solution:* define activity by a value-creating action (an order, a payment, completing a recipe) and state the definition explicitly in the report.

**Returning users.** Because of users who skip a month and then come back, the retention curve sometimes rises for a month. This isn't an error, but it affects the definition of leaving. *Solution:* distinguish "active that month" (each month measured independently) from "continuously active up to that month"; set when leaving becomes final with an explicit rule, as we discuss on the [churn](#churn) page.

**In short:** a changing channel mix, random fluctuation in small cohorts, unfinished periods, loose activity definitions and returning users can make cohort tables misleading; splitting into segments, confidence intervals, complete periods and explicit definitions fix this.

## From cohorts to decisions

A cohort table isn't a decision by itself, but it makes you ask the right questions. After which product change did the cohorts with rising retention begin? Which acquisition channel's cohorts settle on a higher plateau, and should that channel's budget grow? Is the month-1 drop the biggest loss? If so, investing in the first experience (onboarding flow, support on the first order) may be more effective than dealing with the small losses of later months.

Cohort curves are also an input to the [CLV](#clv) calculation: the height of the plateau and how fast the curve falls set a customer's expected lifetime. And to say for sure whether a product change really raised retention, you need to roll the change out first to a randomly chosen group of new users and run an [A/B test](#ab-testi); comparing before and after cohorts also includes the effect of other things that changed in the same period (season, channel mix).

**In short:** cohort tables show which channel, which product change and which life stage matter; a causal conclusion requires an A/B test.

## In Python

The code below builds a cohort table from 12 months of a meal-kit app's synthetic activity log, compares two kinds of average curve, computes a confidence interval for the month-1 retention of the first and last cohorts, and checks the Simpson effect created by the channel mix.

```python
import numpy as np
import pandas as pd

# 1) Synthetic activity log: each row is a month in which a user was active
rng = np.random.default_rng(5)
rows = []
for m0, period in enumerate(pd.period_range("2025-01", "2025-12", freq="M")):
    n_new = int(400 * 1.06 ** m0)
    for u in range(n_new):
        channel = rng.choice(["organic", "paid"], p=[max(0.2, 0.7 - 0.05 * m0), min(0.8, 0.3 + 0.05 * m0)])
        floor = 0.30 if channel == "organic" else 0.08                 # long-run share of loyal users
        uid = f"U{m0:02d}{u:04d}"
        for k in range(0, 12 - m0):
            p_active = 1.0 if k == 0 else floor + (1 - floor) * np.exp(-k / 1.5)
            if rng.random() < p_active:
                rows.append((uid, channel, period + k))
log = pd.DataFrame(rows, columns=["user", "channel", "month"])

# 2) Cohort = first active month; age = months since then
log["cohort"] = log.groupby("user").month.transform("min")
log["age"] = (log.month - log.cohort).apply(lambda d: d.n)

# 3) Retention table: rows = cohorts, columns = age
counts = log.pivot_table(index="cohort", columns="age", values="user", aggfunc="nunique")
retention = counts.div(counts[0], axis=0)
print(retention.iloc[:, :7].round(2))

# 4) Two average curves: plain (cohorts that reached each age) and chained (Kaplan-Meier style)
plain = pd.Series({k: counts[k].sum() / counts.loc[counts[k].notna(), 0].sum() for k in counts.columns})
step = pd.Series({k: counts.loc[counts[k].notna(), k].sum() / counts.loc[counts[k].notna(), k - 1].sum()
                  for k in counts.columns if k > 0})
chained = pd.concat([pd.Series({0: 1.0}), step.cumprod()])
print(pd.DataFrame({"plain": plain, "chained": chained}).iloc[:7].round(3).T)

# 5) Is the drop real? 95% interval for month-1 retention of the first and last cohorts
for c in [counts.index[0], counts.index[-2]]:
    n, p = counts.loc[c, 0], retention.loc[c, 1]
    se = np.sqrt(p * (1 - p) / n)
    print(c, "n =", int(n), "month-1 retention =", round(float(p), 3), "95% CI:", round(float(p - 1.96 * se), 3), "-", round(float(p + 1.96 * se), 3))

# 6) Simpson's paradox check: month-1 retention by channel vs overall
first = log[log.age == 0][["user", "channel", "cohort"]]
m1 = first.assign(m1=first.user.isin(log[log.age == 1].user))
tab = m1[m1.cohort <= pd.Period("2025-11", "M")].groupby(["cohort", "channel"]).m1.mean().unstack()
tab["overall"] = m1[m1.cohort <= pd.Period("2025-11", "M")].groupby("cohort").m1.mean()
tab["paid share"] = m1[m1.cohort <= pd.Period("2025-11", "M")].groupby("cohort").channel.apply(lambda s: (s == "paid").mean())
print(tab.iloc[[0, 5, 10]].round(3))
```

In the table, month-1 retention fluctuates between 0.57 and 0.63 across cohorts; at later ages newer cohorts are lower (for example at month 3, January 0.35, September 0.27). Because users in this data can skip a month and come back, retention rises for a month in some rows (January: 0.35 at month 3, 0.38 at month 4). For the average curves, the plain method gives 0.218 for month 6 and the chained method 0.199; the difference comes from later ages consisting only of older, better cohorts.

Month-1 retention is 0.632 in January (n = 400, 95% interval 0.585 to 0.680) and 0.577 in November (n = 716, interval 0.541 to 0.613). The intervals partly overlap; the $z$ computed for the difference itself is about 1.81 ($p \approx 0.07$), so this single comparison isn't conclusive evidence of a drop on its own. The real explanation is in the last table: organic users' month-1 retention in January, June and November is 0.656, 0.657, 0.629; paid users' 0.566, 0.536, 0.563. With no clear change within the channels, the overall rate falls from 0.632 to 0.577, because the share of paid users rose from 27% to 79%.

## Test yourself

<details><summary>1. A cohort's month-1 retention is 0.40 and month-2 retention 0.30. What is the conditional retention from month 1 to month 2?</summary>

$0.30/0.40 = 0.75$. 75% of those active in month 1 are also active in month 2.
</details>

<details><summary>2. You see a light-coloured line running from bottom-left to top-right on a heatmap. What could it mean?</summary>

Diagonals are the same calendar month. All cohorts being less active in the same calendar month points to an event that month: an outage, a competitor's campaign, a public holiday and so on. It's a calendar effect, not a cohort quality problem.
</details>

<details><summary>3. Monthly active users grew by 60% in 6 months. Does this show retention is good?</summary>

No. The growth may come from faster acquisition of new users; the total can grow even if every cohort is melting away faster. To see retention you need the cohort table, comparing cohorts at the same age.
</details>

<details><summary>4. One report says "day-7 retention 35%" and another says "48%" for the same product. What is a possible explanation?</summary>

Different retention definitions may have been used. Classic retention counts those active exactly on day 7, unbounded retention those who came back at any time on day 7 or later; the second is always higher. The definition of active (opening the app or doing an action) may also differ.
</details>

<details><summary>5. Overall month-1 retention fell, but retention didn't change within either the organic or the paid channel. How is this possible?</summary>

The channel mix changed: when the share of the channel with low retention (paid) grows, the overall average falls. This is Simpson's paradox. The solution is to examine cohorts split by channel.
</details>

<details><summary>6. Why can a retention curve drawn with the plain average of the cohorts available at each age be too optimistic, and what should be done?</summary>

At later ages only old cohorts can be measured; if cohort quality falls over time, the right-hand side of the curve consists only of good cohorts. The solution is to compute the staying rate relative to the previous month from all eligible cohorts at each age and chain them (the Kaplan-Meier logic), or to split cohorts into segments and draw each one's curve separately.
</details>

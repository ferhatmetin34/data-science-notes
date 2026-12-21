## Why does this topic exist?

An online bookshop has 10,000 customers and wants to announce a new discount campaign by phone. The call-centre budget only covers 2,000 calls. Past campaigns tell us that only 5 in every 100 customers place an order after such a call. If we pick 2,000 people at random, we expect about 100 orders. But if we have a model that gives every customer a "probability of ordering" score, how many orders do we get by calling the 2,000 with the highest scores? How many times better than random selection does the model do this job?

The answers to these questions are **lift** and **cumulative gain**. Metrics like accuracy or ROC AUC summarise how well a model separates the classes overall; but the business usually asks something else: "Our budget only covers part of the list; if we pick that part using the model, what do we gain?" Lift and gain measure exactly that, what happens at **the top of the ranking**. They're used wherever resources are limited: marketing campaigns, fraud investigation, debt collection, medical screening.

> **In real life:** a hospital uses a model that predicts which discharged patients will be readmitted within 30 days. The nurses only have time for 50 home visits a week. The manager's question isn't "what's the model's AUC?" but "among the 50 patients the model calls riskiest, how many times more readmissions are there than among 50 random patients?". The answer to that question is lift.

**In short:** when resources only cover part of the list, lift and gain measure how many more positive cases we catch by choosing that part with the model instead of at random.

## The basic idea of lift

Lift compares the rate of "positives" (customers who order, who churn, who commit fraud) in a group with the rate in the whole data. An analogy: 20% of the students in a class wear glasses. If 60% of those in the front row wear glasses, the front row's "lift" for glasses is 3; your chance of finding someone with glasses in the front row is three times that of picking a random student from the class.

$$Lift = \frac{\text{rate in the group}}{\text{overall rate}}$$

**Terms:**
- **Rate in the group**: the share of positive cases in the subgroup we're looking at; for example the share of customers who ordered among those the model selected.
- **Overall rate**: the share of positive cases in the whole data. This is called the **base rate**; it's the rate we'd expect if we selected at random.
- **Lift**: the ratio of the two, answering "how many times better than random". If it's 1, the group is no different from average; above 1, positives are concentrated in the group; below 1, they're thinner there.

**Example: customer churn.** At a telecom company, 4 out of 9 customers cancelled their subscription. Among the 4 customers with a tenure of 6 to 15 months, 3 cancelled. The overall churn rate is $4/9 = 0.44$ and the rate in this group is $3/4 = 0.75$.

$$Lift = \frac{3/4}{4/9} = 1.69$$

If we direct the campaign at customers who match this rule instead of random customers, our chance of reaching someone who will churn rises 1.69 times. The same idea of lift is used in [association rules](#apriori): "how many times the overall milk-buying rate is the milk-buying rate among bread buyers?" is again a lift.

**In short:** lift is the positive rate in a group divided by the overall rate, and it tells us how many times better choosing that group is than choosing at random.

## Sorting by score: a small hand example

Rather than choosing a single group by a rule, we usually have a model that gives everyone a score. Then what we do is simple: sort everyone from the highest score to the lowest and work our way down from the top. At every point we ask two questions: "What percentage of the list have we taken?" and "What percentage of all positives have we caught?".

Suppose an insurer's fraud model has ranked 10 claims by suspicion score. When they're investigated later, the truth turns out like this (1: fraud, 0: clean), from most to least suspicious:

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Truth | 1 | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 |

There are 4 frauds in total, so the base rate is 40%. If the investigators only examine the first 2 claims (20%), they catch 2 of the 4 cases, that is 50%. Picking 2 claims at random they'd catch 20% on average, so the lift is $50/20 = 2.5$. If they examine the first 4 claims (40%), 3 cases (75%) are caught and the lift drops to $75/40 = 1.875$. In the first 7 claims all 4 cases have been caught (100%) and the lift is $100/70 = 1.43$. The deeper we go into the list, the larger the share we catch but the smaller the lift, because the easiest cases to find have gathered at the top.

In general we write these two measures as:

$$\text{Gain}(x) = \frac{\text{number of positives in the top } x}{\text{total number of positives}}, \qquad \text{Lift}(x) = \frac{\text{Gain}(x)}{x}$$

**Terms:**
- $x$: the share of the audience targeted, that is, what fraction of the score-sorted list we take from the top (between 0 and 1). In the example, for the first 2 claims $x = 0.2$.
- $\text{Gain}(x)$: the **cumulative gain**; how much of all the positives is gathered in this top slice $x$. In the example $\text{Gain}(0.2) = 0.5$.
- $\text{Lift}(x)$: the **cumulative lift**; the share caught divided by the share targeted. With random selection $\text{Gain}(x) = x$, so the lift comes out as 1; in the example $\text{Lift}(0.2) = 2.5$.

We can also read lift another way: $\text{Lift}(x)$ equals the positive rate within the top slice $x$ (that slice's **precision**) divided by the base rate. In the example both of the first 2 claims are fraud, the precision is 100%, and $100/40 = 2.5$ gives the same lift again.

**In short:** as we sort the list by score and move down from the top, gain tells us how much of all positives we've caught, and lift tells us how many times better that is than random selection.

## The decile table

Rather than writing a row for each person in a list of thousands, we split the sorted list into ten equal parts and call each part a **decile**: the first decile is the top 10% by score, the last decile the bottom 10%. Back to the bookshop campaign: 10,000 customers, 500 who order (base rate 5%), and 1,000 customers in each decile.

| Decile | Orders | Decile rate | Decile lift | Cumulative gain | Cumulative lift |
|---|---|---|---|---|---|
| 1 | 150 | 15.0% | 3.00 | 30.0% | 3.00 |
| 2 | 110 | 11.0% | 2.20 | 52.0% | 2.60 |
| 3 | 75 | 7.5% | 1.50 | 67.0% | 2.23 |
| 4 | 50 | 5.0% | 1.00 | 77.0% | 1.93 |
| 5 | 35 | 3.5% | 0.70 | 84.0% | 1.68 |
| 6 | 25 | 2.5% | 0.50 | 89.0% | 1.48 |
| 7 | 20 | 2.0% | 0.40 | 93.0% | 1.33 |
| 8 | 15 | 1.5% | 0.30 | 96.0% | 1.20 |
| 9 | 12 | 1.2% | 0.24 | 98.4% | 1.09 |
| 10 | 8 | 0.8% | 0.16 | 100.0% | 1.00 |

Let's read the table from left to right. In the first decile, 150 of 1,000 customers ordered; the rate is 15%, three times the overall rate (5%), so the decile lift is 3. These 150 orders are 30% of the 500 total, so the first decile's cumulative gain is 30%. The second decile adds 110 orders; the first two deciles together catch 260 orders, a gain of 52%. The cumulative lift is how many times better than average the first two deciles are together: $52/20 = 2.6$.

The difference between the two kinds of lift matters. The **decile lift** shows only that slice's own quality, and in a table where the model works well it falls steadily from top to bottom. In decile 4 it reaches 1, and below that it drops under 1; from decile 5 onward customers order less than average. The **cumulative lift** answers "if we call everyone from the top down to here"; even when decile lifts fall below 1 it decreases slowly, and at the very end, when we call everyone, it inevitably becomes 1. Decile lifts that don't fall steadily (for instance decile 6 coming out better than decile 4) are a sign that the model's ranking is unreliable in that region.

Finally, the link between cumulative lift and precision holds here too: the precision of the top 20% is $260/2{,}000 = 13\%$, which is the same as $2.6 \times 5\%$.

**In short:** the decile table splits the sorted list into ten slices; decile lift shows each slice's own quality, while cumulative gain and lift show the result of selecting everyone from the top down to that slice.

## How to read the cumulative gain chart

If we plot the cumulative gain column of the decile table, we get a **cumulative gain chart**. The horizontal axis is the share of the audience targeted (from 0 to 100%) and the vertical axis is the share of positives caught. Three lines are read on the chart:

1. **The random line**: the diagonal. If we sort the list at random, 20% of the audience brings 20% of the positives.
2. **The model curve**: bows above the diagonal. In the bookshop example it reaches 52% at 20% and 67% at 30%. The further above the diagonal it is, the better the model has ranked.
3. **The perfect model curve**: an imaginary model that puts all positives at the very top of the list. Since positives are only 5% of the audience, this curve reaches 100% at $x = 0.05$ and flattens there.

A real model's curve lies between these two. The ratio of the area between the model curve and the diagonal to the area between the perfect curve and the diagonal is known as the **accuracy ratio** (sometimes the **Gini coefficient**), and it has a simple relationship with [ROC AUC](#roc-pr): $AR = 2 \cdot AUC - 1$. So a model with an AUC of 0.75 has an accuracy ratio of 0.5. The accuracy ratio computed from the deciles of the bookshop table is about 0.50, which corresponds to an AUC of about 0.75.

**In short:** on a gain chart, the further the model curve sits above the random diagonal and the closer it is to the perfect curve, the better the ranking; the area between the curve and the diagonal is directly related to AUC.

## The KS statistic

The gain chart only looks at how the positives are gathered. If we add the cumulative share of negatives (customers who didn't order) to the same chart, we get a second curve. A good model pushes positives to the front of the list and negatives to the back, so the positive curve rises quickly while the negative curve moves slowly below the diagonal. The largest vertical distance between the two curves is called the **Kolmogorov–Smirnov (KS) statistic**. The name comes from the classic KS test, which measures how different two distributions are: here the two distributions being compared are the scores of the positives and the scores of the negatives.

$$KS = \max_x \big(\text{Gain}_{+}(x) - \text{Gain}_{-}(x)\big)$$

**Terms:**
- $\text{Gain}_{+}(x)$: the cumulative share of positives in the top slice $x$ (the gain above).
- $\text{Gain}_{-}(x)$: the cumulative share of negatives in the top slice $x$. In ROC language this is the false positive rate (FPR) at that threshold, and the positive share is the TPR.
- $\max_x$: the point among all cut-offs where the difference is largest.
- $KS$: usually reported in points between 0 and 100. 0 means the scores don't separate the two classes at all; 100 means the two classes are perfectly separated.

In the bookshop example, the first 3 deciles hold 67% of the orders but only 2,665 of the 9,500 people who didn't order, that is 28.05%. The gap is 38.9 points. At decile 4 the gap is the same (77% − 38.05% = 38.9), and then it starts to narrow. So KS = 38.9, and the largest separation occurs between the top 30% and 40% of the list. KS is especially common in credit scoring; it summarises separation in a single number, and the score where separation is largest is a natural starting point for the cut-off. But because KS looks at a single point only, two models with the same KS can perform very differently at the very top of the list, so it should be read together with the gain and lift charts.

**In short:** KS is the largest gap between the cumulative curves of positives and negatives; it summarises the model's power to separate the two classes in a single number and shows where the separation is best.

## Which 20% should we call? The profit calculation

Lift and gain tell us "how many times better", but the final decision usually comes down to money. In the bookshop example, let each phone call cost 20 TL and each order bring the company an average profit of 400 TL. The profit from calling a decile is the number of orders in it times 400, minus the 20,000 TL cost of 1,000 calls.

The first decile brings $150 \times 400 - 20{,}000 = 40{,}000$ TL and the second $110 \times 400 - 20{,}000 = 24{,}000$ TL. Since the budget covers 2,000 calls, calling the first two deciles gives a total profit of 64,000 TL. Making the same 2,000 calls at random would bring about 100 orders: $100 \times 400 - 40{,}000 = 0$ TL, so without the model the campaign would only break even.

Without a budget limit, how far down should we go? The third decile adds another 10,000 TL (74,000 in total), while the fourth decile brings exactly zero profit: 50 orders × 400 = 20,000 TL, and the cost is also 20,000 TL. From the fifth decile on, calls lose money. So the most profitable slice is the top 30% (or 40%, including decile 4, which doesn't change the profit).

A general rule is hidden here: whether a decile is worth calling depends on whether its positive rate exceeds the **cost ÷ value** ratio. In the example this threshold is $20/400 = 5\%$. Because this threshold happens to equal the base rate, the rule becomes "call if the decile lift is above 1". If the call cost rose to 40 TL, the threshold would be 10% and only the first two deciles would make a profit.

**In short:** to decide which slice to target, we compare each decile's positive rate with the cost ÷ value threshold; deciles above it make a profit, those below it lose money.

## Simulation: drag the cut-off, compare the curves

<!-- sim -->

In the simulation there are 10,000 customers, and the scores of the two classes are generated as normal distributions; "model strength" is the gap between the means of the two distributions. First, in the gain chart, set the cut-off to 20% and see how far above the random line the red point sits. Then change the chart option to see the same cut-off on the lift, KS and profit curves. On the profit curve, raise the call cost and watch the most profitable point (green ring) move left: when calls are expensive, it makes sense to call only the customers you're most confident about. Finally, drag model strength to zero: all the curves stick to the random line, lift drops to 1, AUC to 0.5 and KS to zero.

## Gain, ROC and precision-recall: three views of the same ranking

The gain, [ROC and precision-recall](#roc-pr) curves are all produced from the same thing: the list sorted by score and a cut made at every point of the list. They differ in what they show on each axis.

- **ROC curve**: TPR (share of positives caught) on the vertical axis, FPR (share of negatives selected by mistake) on the horizontal axis.
- **Gain curve**: TPR again on the vertical axis, but the share of everyone selected on the horizontal axis.
- **Precision-recall curve**: recall (the same as TPR) on the horizontal axis, precision (the positive rate among those selected) on the vertical axis.

There are simple bridges between these three:

$$x = \pi \cdot TPR + (1 - \pi) \cdot FPR, \qquad \text{precision}(x) = \pi \cdot \text{Lift}(x)$$

**Terms:**
- $x$: the share of the audience targeted (the horizontal axis of the gain chart).
- $\pi$: the base rate, the share of positives in the total.
- $TPR$: true positive rate, the share of positives caught; the vertical axis of the gain chart and the same thing as recall.
- $FPR$: false positive rate, the negatives selected divided by all negatives.

The first formula says: the audience we select is the positives we select plus the negatives we select. If positives are very rare ($\pi$ small), the audience is almost entirely negatives, $x \approx FPR$, and the gain curve looks very much like the ROC curve. In the bookshop example $\pi = 5\%$; at the top 20% the TPR is 52% and the FPR 18.3%, and $0.05 \cdot 0.52 + 0.95 \cdot 0.183 = 0.20$. The second formula says that lift is really precision scaled by the base rate.

Which one should you use when? ROC and AUC summarise the model's overall separating power across all thresholds and aren't affected by the base rate; they're good for comparing two models. Precision-recall shows more clearly how costly false alarms are when positives are very rare (fraud, rare diseases). Gain and lift are the easiest to understand when talking with the business: the sentence "call the top 20% of the list and you'll catch half the orders" drives a decision far more easily than an AUC value.

**In short:** gain, ROC and precision-recall are the same ranking drawn with different axes; when positives are rare, gain and ROC look very similar, and lift is precision divided by the base rate.

## Common mistakes

The most common mistake is computing lift and gain on the training data: the model has already seen those customers, and its ranking looks artificially good. These charts should always be drawn on test data, or better, on data from a later period that the model has never seen.

The second mistake is comparing lifts computed on datasets with different base rates. In a problem with a 1% base rate lift can go up to 10, while in a problem with a 50% base rate it can be at most 2, because even a perfect model's lift is capped at $1/\pi$. So lift values should only be compared on the same data with the same target definition.

Third, deciles are very noisy on small datasets. A test set of 500 people has 50 per decile, and with a 5% base rate that's an average of 2.5 positives per decile; decile lifts computed from such counts are largely luck.

Finally, lift measures a model's power to **find** positive cases, not the campaign's power to **change** them. The highest-lift customers may be exactly those who would order without a call. Measuring the campaign's real effect needs [uplift modelling](#uplift).

## In Python

The function below computes the decile table, KS and AUC from true labels and model scores. As an example we generate synthetic campaign data.

```python
import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score

def decile_table(y, score, n=10):
    df = pd.DataFrame({"y": y, "score": score}).sort_values("score", ascending=False)
    df["decile"] = np.arange(len(df)) * n // len(df) + 1          # 1 = highest score
    t = df.groupby("decile").agg(people=("y", "size"), positives=("y", "sum"))
    t["negatives"] = t["people"] - t["positives"]
    base = df["y"].mean()
    t["decile_rate"] = t["positives"] / t["people"]
    t["decile_lift"] = t["decile_rate"] / base
    t["cum_gain"] = t["positives"].cumsum() / t["positives"].sum()
    t["cum_lift"] = t["cum_gain"] / (t["people"].cumsum() / t["people"].sum())
    t["cum_negatives"] = t["negatives"].cumsum() / t["negatives"].sum()
    t["ks_gap"] = t["cum_gain"] - t["cum_negatives"]
    return t.round(3)

rng = np.random.default_rng(0)
y = rng.random(10_000) < 0.05                       # 5% place an order
score = rng.normal(loc=1.5 * y, scale=1.0)          # positives score 1.5 units higher on average
table = decile_table(y.astype(int), score)
print(table)
print("KS (by decile):", round(100 * table["ks_gap"].max(), 1))
print("AUC:", round(roc_auc_score(y, score), 3))

# Profit: a call costs 20 TL, an order brings 400 TL
table["profit"] = table["positives"] * 400 - table["people"] * 20
print(table[["positives", "profit"]].assign(cum_profit=table["profit"].cumsum()))
```

This synthetic model is stronger than the one in the bookshop table: in the output you'll see a first-decile lift of about 5, decile lifts falling steadily, a KS of about 55 and an AUC of about 0.86, and cumulative profit peaking at the first two deciles. The third decile already loses a little money, because its positive rate of 4.8% falls just under the 5% threshold. If you want KS computed exactly at every cut-off rather than by decile, `scipy.stats.ks_2samp(score[y], score[~y]).statistic` gives a slightly higher value (about 0.56) without decile rounding.

## Test yourself

<details><summary>1. A model's first decile has a positive rate of 12% and the overall positive rate is 4%. What is the first decile's lift and what does it mean?</summary>

The lift is $12/4 = 3$. The chance of finding a positive in the model's top-scored 10% is three times the chance in a randomly chosen group.
</details>

<details><summary>2. In the bookshop table the cumulative gain of the top 30% is 67%. What are its cumulative lift and precision?</summary>

The cumulative lift is $67/30 = 2.23$. Precision is lift times the base rate: $2.23 \times 5\% = 11.2\%$; about 335 of the first 3,000 customers order.
</details>

<details><summary>3. In a problem with a 20% base rate, a model claims a decile lift of 6. Is that possible?</summary>

No. A decile's positive rate can be at most 100%, so the lift is at most $100/20 = 5$. Even a perfect model's lift can't exceed $1/\pi$; a value of 6 points to a calculation error.
</details>

<details><summary>4. A call costs 30 TL and each order brings 400 TL of profit. Does calling a decile with a 6.5% positive rate make money?</summary>

The threshold is $30/400 = 7.5\%$. The decile's positive rate of 6.5% is below it, so 1,000 calls cost 30,000 TL but bring only 65 orders × 400 = 26,000 TL; the decile loses 4,000 TL.
</details>

<details><summary>5. Two models have the same KS (40). Why might they still lead to different decisions?</summary>

KS looks only at the largest gap between the two cumulative curves, a single point. One model may reach that gap in the top 10% of the list, the other at 50%. If the budget only covers the top 10%, the first model is far more valuable; that's why KS should be read together with gain and lift charts.
</details>

<details><summary>6. In a fraud problem where positives are 1%, why do the gain curve and the ROC curve look almost identical?</summary>

The horizontal axis of the gain chart is $x = \pi \cdot TPR + (1 - \pi) \cdot FPR$. When $\pi = 0.01$ this is almost entirely FPR ($x \approx 0.99 \cdot FPR$), so the two curves' horizontal axes show almost the same thing.
</details>

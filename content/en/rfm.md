## Why does this topic exist?

A neighbourhood grocer knows their customers: who buys bread every morning, who does one big shop a month, who hasn't been in for a long time. With that knowledge they treat each customer differently: they run a tab for the regular, and ask the one who has disappeared "where have you been?". A company with thousands, even millions, of customers can't know anyone personally. Yet it holds a very valuable record: the **transaction table**, who spent how much, and when.

**RFM analysis** asks three simple questions of this table for every customer, and groups customers by the answers:

- **Recency:** when did they last buy?
- **Frequency:** how many times did they buy in a given period?
- **Monetary:** how much did they spend?

These three measures became widespread in direct marketing in the 1990s, especially among catalogue retailers deciding which customers to mail. The observation was simple and still holds today: customers who bought recently, come often and spend a lot are the most likely to respond to the next campaign. RFM's strength is its simplicity: without training any model, using only the transaction table, it produces segments anyone can understand. It is also the foundation of [customer lifetime value (CLV)](#clv) models; the BG/NBD model we'll meet later uses exactly recency and frequency to predict a customer's future.

> **In real life:** a coffee chain's mobile app has 400 thousand registered users. Instead of sending everyone the same discount, the marketing team uses RFM segments: it sends no discount to the "champions" who came 8 times in the last two weeks (they come anyway; a discount only cuts profit) and offers them first tries of new products instead, while the "at risk" customers who used to come often but haven't been seen for two months get a personal win-back offer.

**In short:** RFM summarises each customer by how recently they bought, how often and how much; these three numbers are the simplest way to split customers into understandable, actionable segments.

## From the transaction table to the RFM table

All RFM needs is a table where each row is a purchase: customer ID, date and amount. The first decision is the **analysis date** (snapshot date): against which day do we compute recency? Usually the day after the last day in the data. The second decision is the **observation window**: for frequency and monetary, the last 12 months, the last 6, or the whole history? The window is chosen to match the business's natural rhythm; 3 months is long for a grocery, while 2 years can be short for a furniture store.

$$R_i = t_{\text{analysis}} - t_{i,\text{last}}, \qquad F_i = \text{number of purchases}_i, \qquad M_i = \sum_{j} \text{amount}_{ij}$$

**Terms:**
- $i$: the customer; $j$: that customer's purchases in the observation window.
- $t_{\text{analysis}}$: the analysis date; $t_{i,\text{last}}$: customer $i$'s last purchase date.
- $R_i$: recency, in days. **Smaller is better**: a customer who came 3 days ago is more "alive" than one who came 200 days ago.
- $F_i$: frequency, the number of purchases. Larger is better.
- $M_i$: monetary, total spend (TL). Larger is better. Some sources use the **average order value** ($M_i / F_i$) instead of the total; we discuss the difference below.

**Hand example.** Take six customers of an online pet store, with an analysis date of 1 July 2026:

| Customer | Purchases (date: amount TL) | R (days) | F | M (TL) | Average order |
|---|---|---|---|---|---|
| C1 | 25 Jun: 450, 10 May: 300, 2 Mar: 350, 15 Jan: 400 | 6 | 4 | 1,500 | 375 |
| C2 | 28 Jun: 120 | 3 | 1 | 120 | 120 |
| C3 | 10 Feb: 900, 20 Nov 2025: 700, 5 Sep 2025: 800 | 141 | 3 | 2,400 | 800 |
| C4 | 15 Jun: 200, 1 Jun: 180, 20 May: 220, 30 Apr: 160, 2 Apr: 240 | 16 | 5 | 1,000 | 200 |
| C5 | 1 Oct 2025: 90 | 273 | 1 | 90 | 90 |
| C6 | 20 Apr: 300, 5 Jan: 260 | 72 | 2 | 560 | 280 |

The table immediately shows things you can't see by looking at individual transactions. C3 is the biggest spender, but their last purchase was 141 days ago; a once-valuable customer may be drifting away. C4 comes most often, but with small baskets. C2 came only 3 days ago, but just once; whether they're a new customer or a one-off buyer isn't yet known.

**Total or average?** Sources define monetary differently. The classic direct-marketing approach uses total spend. The CLV work of Fader, Hardie and Lee uses the average order value instead, because total spend already contains frequency: a customer who comes very often has a large total even with small baskets. In our example the correlation between F and total M is 0.60; part of total M's information is a repeat of F. The average order says something different: C3's basket (800 TL) is four times C4's (200 TL). Which to use depends on the purpose: total makes more sense for "who earned us the most money?", the average for "who buys expensive products?". CLV models prefer the average.

**In short:** the RFM table is built by choosing an analysis date and an observation window, then recording each customer's days since last purchase, number of purchases and spend; monetary can be total or average order value, and the two answer different questions.

## Scoring: from 1 to 5

R, F and M are in different units and have very different distributions: recency runs from 1 to 365 days, frequency is 1 or 2 for most customers, and monetary can range from a few hundred to tens of thousands of TL. So each measure is usually turned into **rank-based scores**. The most common method is to sort customers by each measure and split them into five equal groups (**quintiles**): the best 20% get 5, the worst 20% get 1. For recency, where small is good, the direction is reversed: the 20% who came most recently get R = 5.

With six customers five bands would be meaningless, so let's use three (1, 2, 3):

| Customer | R | R score | F | F score | M | M score | RFM cell |
|---|---|---|---|---|---|---|---|
| C1 | 6 | 3 | 4 | 3 | 1,500 | 3 | 333 |
| C2 | 3 | 3 | 1 | 1 | 120 | 1 | 311 |
| C3 | 141 | 1 | 3 | 2 | 2,400 | 3 | 123 |
| C4 | 16 | 2 | 5 | 3 | 1,000 | 2 | 232 |
| C5 | 273 | 1 | 1 | 1 | 90 | 1 | 111 |
| C6 | 72 | 2 | 2 | 2 | 560 | 2 | 222 |

For recency, the two most recent customers (C2: 3 days, C1: 6 days) get 3, the middle two (C4: 16, C6: 72) get 2, and the two most distant (C3: 141, C5: 273) get 1. Writing the three scores side by side puts each customer in an **RFM cell**: C1 is in the best group on every measure with "333", C5 in the worst with "111". With five bands there are $5 \times 5 \times 5 = 125$ different cells; that's too many, so cells are usually merged into meaningful segments.

**The ties problem.** Many customers share the same frequency (half of the customers may have bought only once, say). Then the quintile boundaries land on the same value and equal-sized bands can't be formed. Two fixes are used in practice: first turning values into ranks and then banding, which can arbitrarily put tied customers into different bands; or using fixed boundaries with business meaning for frequency instead of quantiles (once, twice, 3–4 times, 5–9 times, 10 or more). The second route is easier to understand and gives scores that are comparable over time.

**In short:** R, F and M are turned into 1–5 scores by rank (with the direction reversed for recency); the three scores form an RFM cell, and ranks or fixed boundaries handle ties in frequency.

## From scores to segments

Rather than managing 125 cells one by one, practitioners usually split a $5 \times 5$ grid of **R and F scores** into meaningful regions, while the M score sets priority within a segment. The table below is a commonly used scheme. Exact boundaries vary from company to company and should be adapted to the business's rhythm.

| Segment | Rule (R and F scores) | Meaning | Suggested action |
|---|---|---|---|
| Champions | R ≥ 4 and F ≥ 4 | Buying recently and often | No discount needed; perks, early access, referral programme |
| Loyal | R ≥ 3 and F ≥ 3 | Comes regularly | Loyalty programme, cross-selling |
| New | R ≥ 4 and F = 1 | Just made their first purchase | Welcome journey, nudge towards a second purchase |
| Promising | R ≥ 3 and F ≤ 2 | Came recently but rarely | Personalised recommendations, building a habit |
| Can't lose | R ≤ 2 and F ≥ 4 | Used to come very often, drifted away | Personal win-back offer, ask why |
| At risk | R ≤ 2 and F = 3 | Used to come moderately, drifted away | Reminder, limited-time offer |
| Hibernating | R = 2 and F ≤ 2 | Came rarely, gone for a while | Low-cost reminder |
| Lost | R = 1 and F ≤ 2 | Came rarely and left long ago | Spend nothing, or try a very cheap channel |

The rules are applied in order from top to bottom: a customer joins the segment of the first rule they match. For instance, someone with R = 5 and F = 5 matches both the "champions" and "loyal" rules, but because champions is checked first, that's where they land. This table is also the scheme the simulation below uses.

This approach's biggest strength is its clarity: the marketing team immediately understands what "champion" or "at risk" means. Its weakness is that the boundaries come from arbitrary score bands, not from the data. A customer with an R score of 3 and one with 4 may differ by a single day; even if both behave the same way, they fall into different segments.

**In short:** the grid of R and F scores is split into understandable segments such as champions, loyal, new, at risk and lost, and each segment is matched with a different action; because the boundaries are arbitrary, they should be adapted to the business.

## From RFM to clustering

Another way to split customers into groups of similar R, F and M values, instead of score bands, is [k-means](#kmeans) clustering. Here we don't set the boundaries; the data shows its own natural groups. In the usual notation, k-means treats each customer as a vector $x^{(i)}$ and, over cluster centres $\mu_1, \dots, \mu_K$ and assignments $c_i$, minimises:

$$\min_{\{c_i\},\{\mu_k\}} \sum_{i=1}^{N} \left\lVert x^{(i)} - \mu_{c_i} \right\rVert^2$$

**Terms:**
- $x^{(i)}$: customer $i$'s feature vector; here the transformed R, F and M values.
- $c_i$: the number of the cluster customer $i$ is assigned to.
- $\mu_k$: the centre of cluster $k$, the average of the customers in it.
- $\lVert x^{(i)} - \mu_{c_i} \rVert^2$: the squared distance from the customer to their own cluster's centre. The sum is the "spread inside the clusters" (within-cluster sum of squares); a small value means compact clusters.

Two transformations are essential before applying k-means to RFM data. **Logarithm:** frequency and monetary are very skewed; a few big customers (a business buying wholesale, say) dominate the distance calculation and a cluster consists of them alone. The logarithm compresses this long tail. **Standardisation:** R is measured in hundreds of days, F in single digits, M in thousands; without standardisation M almost alone decides the distance. Each feature is scaled to mean 0 and standard deviation 1 (see the [scaling](#olcekleme) page).

The number of clusters $K$ is chosen with [cluster quality](#kume-kalitesi) measures (the elbow method, silhouette) together with, most importantly, the business's needs. In the Python example below the silhouette score is highest at $K = 2$ (0.44); but two clusters ("active" and "inactive") are too coarse for marketing, so $K = 4$, with the second-highest silhouette (0.37), is chosen. Trade-offs like this are normal in clustering: statistical measures guide, the purpose decides.

Once clustering is done, each cluster's **average R, F and M in the original units** are computed and the clusters are named from these profiles: a cluster with an average recency of 16 days and frequency of 11 reads as "champions", one with a recency of 122 days and frequency of 1 as "one-off and lost". The cluster numbers themselves carry no meaning.

| | Rule-based RFM | k-means clustering |
|---|---|---|
| Boundaries | From score bands, set in advance | Learned from the data |
| Clarity | Very high | Clusters need interpreting |
| Comparison over time | Easy (same rules) | Hard (clusters can change on every run) |
| Capturing real groupings | Can be weak | Better |
| Preprocessing | Not needed | Logarithm and standardisation essential |

**In short:** k-means derives data-driven segments from log-transformed, standardised R, F, M values; the number of clusters is chosen with both quality measures and business needs, and clusters are named by reading their average profiles.

## Simulation: see the segments

<!-- sim -->

**How to read the charts.** In the left chart every dot is a customer. The horizontal axis is recency (days since last purchase; left is better), the vertical axis is frequency (on a log scale; up is better). A dot's size shows total spend and its colour the segment or cluster; the colour key is above the chart. In the rule-based method, the grid on the right shows, for each R score (column) and F score (row), the number of customers and that cell's segment. In the k-means method, the table on the right gives each cluster's number of customers, average R, F, M and revenue share. The boxes at the bottom show the group bringing in the most revenue and the revenue share of the top 20% of spenders.

First, in the rule-based method, notice that the colours on the left line up in vertical strips and horizontal bands: the boundaries come from the score bands. Then switch to k-means and see how the clusters follow the natural clumps of dots; change $k$ from 2 to 6 to see how each cluster splits, and try naming each one by reading the table on the right. In both methods you'll see a small share of customers bringing in close to half of the revenue.

## Turning segments into actions

Segments aren't a result in themselves but a decision tool. A good segmentation justifies a different action for each group. We listed some typical actions in the table above; here are three principles.

**Don't give everyone the same discount.** Champions come anyway; sending them a discount usually cuts profit without raising sales. Discounts work where behaviour can change: customers about to be lost, and new customers who need a nudge towards a second purchase.

**Measure the effect.** When a campaign goes to a segment, set aside a random part of the segment as a control group that **doesn't** get the campaign. The campaign's real effect is the difference between the two groups; this is the logic of an [A/B test](#ab-testi). Predicting which customers will actually be influenced by the campaign is the subject of [uplift modelling](#uplift).

**Track movement between segments.** RFM is a snapshot; the really valuable information is how customers move between segments. Recomputing RFM every month and building a **transition matrix** that asks "what share of last month's champions fell into at risk this month?" catches problems early. This idea also underlies [cohort analysis](#cohort) and [churn modelling](#churn).

**In short:** segments should justify different actions; campaign effects should be measured with control groups, and customers' movement between segments should be tracked every period.

## Common problems and how to solve them

**Seasonality and the analysis date.** In RFM computed in January for a toy shop, everyone who came to buy presents in December looks like a "champion". *Fix:* choose the analysis date and observation window to match the business cycle (covering at least one full season), and where possible compare the same period with last year.

**New customers get unfairly low scores.** A customer who made their first purchase a week ago naturally has a frequency of 1; that doesn't mean they're worthless. *Fix:* add "customer age" (time since first purchase), assess new customers in a separate segment (the "New" one above), or divide frequency by customer age to use "purchases per month".

**Outlier customers.** A business buying wholesale, or a single very large one-off order, distorts the scores and clusters. *Fix:* take logarithms before k-means; study extreme values separately in a "corporate" group, or cap them (winsorise).

**Returns and cancellations.** Returned orders inflate monetary or create negative amounts. *Fix:* use net amounts, and remove fully returned orders from frequency.

**Equal weighting of the three measures is arbitrary.** Adding the R, F and M scores (the RFM total score) assumes all three matter equally; yet in most businesses recency is the strongest predictor of future purchases. *Fix:* learn the weights from past campaign responses with a [logistic regression](#lojistik), or feed the RFM information directly into probability models (BG/NBD and [CLV](#clv)).

**RFM only describes the past.** A "champion" may leave tomorrow; RFM doesn't predict that. *Fix:* use RFM as a starting point; move to [CLV models](#clv) to predict future purchases and value, and to [churn models](#churn) for the probability of leaving. RFM features are strong inputs to those models too.

**In short:** seasonality, new customers, outliers, returns and arbitrary weights can mislead RFM; choosing the analysis window to fit the business, adding customer age, using logarithms and net amounts, and backing RFM with predictive models fix these problems.

## In Python

The code below generates a synthetic transaction table of 2,000 customers, computes the RFM table and 1–5 scores, applies the segment rules above, and clusters with k-means after logarithms and standardisation.

```python
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

# 1) Synthetic transaction table: 2,000 customers, one year of orders
rng = np.random.default_rng(3)
rows = []
for i in range(2000):
    kind = rng.choice(["frequent", "medium", "rare"], p=[0.2, 0.4, 0.4])
    per_month = {"frequent": 1.5, "medium": 0.5, "rare": 0.12}[kind]       # average orders per month
    start = rng.integers(0, 330)                                            # first day seen
    left = rng.random() < {"frequent": 0.2, "medium": 0.4, "rare": 0.6}[kind]
    end = rng.integers(start + 30, 366) if left else 365                    # those who left stop at some point
    n = 1 + rng.poisson(per_month * (end - start) / 30)
    for g in np.sort(rng.integers(start, end + 1, n)):
        rows.append((f"C{i:04d}", pd.Timestamp("2025-07-01") + pd.Timedelta(days=int(g)),
                     round(rng.lognormal(np.log(250), 0.5), 2)))
tx = pd.DataFrame(rows, columns=["customer", "date", "amount"])

# 2) RFM table (analysis date: the day after the data ends)
analysis = tx.date.max() + pd.Timedelta(days=1)
rfm = tx.groupby("customer").agg(R=("date", lambda t: (analysis - t.max()).days),
                                 F=("date", "count"), M=("amount", "sum"))

# 3) 1-5 scores (by rank because of ties), segment rules
rfm["R_score"] = pd.qcut(rfm.R.rank(method="first"), 5, labels=[5, 4, 3, 2, 1]).astype(int)
rfm["F_score"] = pd.qcut(rfm.F.rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm["M_score"] = pd.qcut(rfm.M.rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)

def segment(r, f):
    if r >= 4 and f >= 4: return "Champions"
    if r >= 3 and f >= 3: return "Loyal"
    if r >= 4 and f == 1: return "New"
    if r >= 3 and f <= 2: return "Promising"
    if r <= 2 and f >= 4: return "Can't lose"
    if r <= 2 and f == 3: return "At risk"
    if r == 2:            return "Hibernating"
    return "Lost"

rfm["segment"] = [segment(r, f) for r, f in zip(rfm.R_score, rfm.F_score)]
summary = rfm.groupby("segment").agg(customers=("M", "size"), avg_R=("R", "mean"), avg_F=("F", "mean"),
                                     revenue=("M", "sum"))
summary["revenue_share"] = summary.revenue / summary.revenue.sum()
print(summary.sort_values("revenue", ascending=False).round(2))

# 4) k-means: take logs, standardise, choose k with silhouette
Z = StandardScaler().fit_transform(np.log(rfm[["R", "F", "M"]]))
for k in range(2, 7):
    km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z)
    print(k, "silhouette:", round(silhouette_score(Z, km.labels_), 3))
km = KMeans(n_clusters=4, n_init=10, random_state=0).fit(Z)
rfm["cluster"] = km.labels_
print(rfm.groupby("cluster")[["R", "F", "M"]].mean().round(0).assign(customers=rfm.cluster.value_counts()))
```

In the rule-based segments, "Champions" bring in 52% of revenue with 474 customers (24% of customers); their average recency is 14 days and frequency 9. The 174 customers in "Can't lose" used to be valuable, with 5.6 purchases on average, but on average 131 days have passed since their last purchase; 12% of revenue comes from them, and they're the top priority for a win-back campaign. In k-means the silhouette is 0.44 at $K = 2$ and 0.37 at $K = 4$. The four clusters' profiles are: champions with an average R of 16 days and F of 11 (381 customers), new and active customers with R of 13 days and F of 2 (302), drifting regulars with R of 96 days and F of 4 (590), and one-off, lost customers with R of 122 days and F of 1 (727).

## Test yourself

<details><summary>1. The analysis date is 1 July and a customer's last purchase was on 20 June. What is the recency in days? Will this customer's R score be high or low?</summary>

$1\ \text{July} - 20\ \text{June} = 11$ days. Small recency is good, so a recency of 11 days will most likely get a high R score (4 or 5).
</details>

<details><summary>2. Why is the average order value sometimes used in RFM instead of total spend?</summary>

Total spend grows directly with the number of purchases, so it repeats the frequency information. The average order answers a separate question, "how much do they spend each time?", and carries information independent of frequency. That's why CLV models use the average.
</details>

<details><summary>3. Which segment does a customer with R = 1, F = 5 fall into, and what should be done for them?</summary>

By the rules, "Can't lose": a customer who used to come very often but hasn't for a long time. A personal win-back offer, and trying to understand why they drifted away (a complaint, a competitor, a changed need), is the right action.
</details>

<details><summary>4. What happens if k-means is applied to RFM values without taking logarithms?</summary>

Because monetary and frequency are very skewed, a few very large customers dominate the distance calculation; k-means forms separate clusters for these few, and most of the other customers end up in a single cluster. The logarithm compresses the long tail, and standardisation brings the three measures onto the same scale.
</details>

<details><summary>5. A marketing manager says "our best segment is champions, let's spend the whole discount budget on them". What's the problem with this idea?</summary>

Champions already buy often; a discount barely changes their behaviour, it just earns less profit on the same purchases. Discounts work where behaviour can change. A control group should be used to measure a campaign's real effect, and uplift modelling to predict who will be influenced.
</details>

<details><summary>6. In RFM computed at the start of January, a gift shop's "champions" segment came out unusually large. Why might that be, and what should be done?</summary>

New Year shopping in December makes many customers' recency very small and frequency high; that's a seasonal effect, not lasting loyalty. Making the observation window at least a full year, studying seasonal customers separately, and comparing the result with the same period last year gives a more accurate picture.
</details>

## Why this topic?

A bank trained a credit score model on its 2024 customers. The model is still running in 2026. Meanwhile interest rates changed, the bank opened branches in a new city, and applying through the mobile app got easier. Do the people applying today still look like the people the model saw in training?

To ask this you don't need to wait for the real outcome (whether the customer repays); that arrives months later. You only look at the **distribution of the inputs and of the score**. If the distribution has changed, the model is making decisions about a population it does not know. This change is called **population drift**.

**PSI (Population Stability Index)** answers "how different is today's distribution from the training period's?" with a single number. It is the most common drift measure in banking; regulators and model validation teams look at it every month. **CSI (Characteristic Stability Index)** is the same calculation applied to each feature separately.

> **In real life:** A café serves students every morning and has built its menu around them. One day a large office building opens next door, and half of the morning customers are now office workers. The person at the till notices this right away by looking at the customers' ages; there is no need to wait for sales to drop. PSI is the numeric version of this "has the customer profile changed?" check.

The bigger picture (tests, monitoring and retraining) is on the [Testing, monitoring and drift](#izleme) page. This page works through PSI and CSI step by step.

## How is PSI computed?

The idea is simple: split the variable into ranges (bins), compare the old and new period's share in each range, and add up the differences.

**Steps:**

1. **Choose a reference period.** Usually the model's training data or the first months after the model went live.
2. **Set the bins using the reference.** The most common way is to split the reference into 10 equally full parts (quantiles), so each bin holds 10% of the reference. The bin edges are set once and stay the same every month.
3. **Compute the share in each bin.** $e_i$: the share of the reference in that bin (expected); $a_i$: the share of the live data in that bin (actual).
4. **Find each bin's contribution and add them up.**

$$PSI = \sum_{i=1}^{B} (a_i - e_i)\,\ln\frac{a_i}{e_i}$$

- $B$: the number of bins; $i$: the bin number.
- $e_i$: the share of the reference data falling in bin $i$ (between 0 and 1).
- $a_i$: the share of the live data falling in bin $i$.
- $\ln$: the natural logarithm.

Every term is zero or positive. If the live share is larger than the reference share, both $(a_i - e_i)$ and $\ln(a_i/e_i)$ are positive; if it is smaller, both are negative and their product is again positive. So PSI is never negative, and it is exactly zero when the two distributions are the same.

**Why not just add up the differences?** Because the shares add up to 1 in both periods; a share that rises in one bin must fall in another. Adding the $(a_i - e_i)$ values directly always gives zero. Multiplying by $\ln(a_i/e_i)$ turns every difference positive and rewards **relative** change: a bin that goes from 1% to 3% contributes far more than one that goes from 30% to 32%, because in the first the group has tripled in size.

### Worked example by hand

We split a credit model's scores into 5 bins. The reference had 1,000 applications, 200 in each bin (20%). This month 800 applications arrived.

| Bin (score range) | Reference count | $e$ | This month count | $a$ | $a - e$ | $\ln(a/e)$ | Contribution |
|---|---|---|---|---|---|---|---|
| 1 (lowest score) | 200 | 0.20 | 80 | 0.10 | −0.10 | −0.693 | 0.0693 |
| 2 | 200 | 0.20 | 120 | 0.15 | −0.05 | −0.288 | 0.0144 |
| 3 | 200 | 0.20 | 160 | 0.20 | 0 | 0 | 0 |
| 4 | 200 | 0.20 | 200 | 0.25 | +0.05 | +0.223 | 0.0112 |
| 5 (highest score) | 200 | 0.20 | 240 | 0.30 | +0.10 | +0.405 | 0.0405 |
| **Total** | 1,000 | 1 | 800 | 1 | 0 | | **0.135** |

For bin 1, for example: $a = 80/800 = 0.10$; $(0.10 - 0.20) \times \ln(0.10/0.20) = (-0.10) \times (-0.693) = 0.0693$.

Notice that the $a - e$ column adds up to zero; that is the point made above. PSI = 0.135: applicants have moved towards higher scores. The biggest contribution comes from bin 1, because the share of low-score applications has halved.

### How to read the thresholds

| PSI | Common reading | What to do |
|---|---|---|
| Below 0.10 | Stable | Nothing |
| 0.10–0.25 | Moderate shift | Watch, look at the CSI table, find the cause |
| Above 0.25 | Major shift | Investigate the model, check performance, retrain if needed |

The 0.135 in the example is in the "watch" zone. These thresholds are a common industry habit, not a statistical rule. As we will see below, with a small sample they can be crossed without anything changing at all.

## PSI for categorical variables

For a categorical variable, the categories are the bins; nothing else changes.

**Example:** the channel applications come from. In the reference: 50% branch, 30% web, 20% mobile. This month: 30% branch, 35% web, 35% mobile.

| Channel | $e$ | $a$ | $a - e$ | $\ln(a/e)$ | Contribution |
|---|---|---|---|---|---|
| Branch | 0.50 | 0.30 | −0.20 | −0.511 | 0.102 |
| Web | 0.30 | 0.35 | +0.05 | +0.154 | 0.008 |
| Mobile | 0.20 | 0.35 | +0.15 | +0.560 | 0.084 |
| **Total** | | | | | **0.194** |

PSI = 0.194: "watch". The channel mix has clearly moved towards mobile. Mobile applicants may be younger with shorter credit histories, so the model's accuracy on this group needs to be checked separately.

## CSI: which feature changed?

PSI is usually applied to the model's **score**. When the score's PSI rises, the first question is: "Which input did this?" **CSI** applies the same formula to each feature separately and answers that question.

| Feature | CSI |
|---|---|
| age | 0.03 |
| income | 0.04 |
| debt_to_income | **0.61** |
| num_accounts | 0.02 |

The problem is clearly in `debt_to_income`. A value this large usually comes not from a real change in the world but from a **data error**. For example, the team computing the debt-to-income ratio may have started using annual instead of monthly income; the feature's value drops to a twelfth overnight. The model's code is the same, but the feature's meaning has changed silently.

**Looking inside a CSI.** CSI on its own says "this changed"; the contribution table shows how. Seeing which bins lost share and which gained makes the cause easier to find: if all values moved to one end, a unit or definition changed; if values pile up at one point, missing values have started being filled with a constant.

## PSI and KL divergence

PSI is actually a two-way version of a well-known measure. Written with the KL divergence from the [Information theory](#bilgi-teorisi) page:

$$PSI = KL(a\,\|\,e) + KL(e\,\|\,a)$$

- $KL(a\,\|\,e) = \sum_i a_i \ln(a_i/e_i)$: how different the live distribution is from the reference.
- $KL(e\,\|\,a) = \sum_i e_i \ln(e_i/a_i)$: the same difference measured the other way round.

KL alone is not symmetric; because PSI adds both directions, it is **symmetric**: swapping the reference and the live data does not change the result. For the same reason an empty bin sends PSI to infinity: if $a_i = 0$, $\ln 0$ is undefined. In practice empty bins get a small share such as 0.0001.

## Careful: with small samples PSI grows by itself

PSI measures the difference between the two periods' shares. But the shares are computed from samples, so **even if the distribution does not change at all** they wobble randomly and PSI is not zero. The average size of this noise is roughly:

$$\text{PSI expected from noise} \approx (B - 1)\left(\frac{1}{n} + \frac{1}{m}\right)$$

- $B$: the number of bins; $n$: the number of observations in the reference; $m$: the number in the live period.

**By hand:** 10 bins, 5,000 in the reference, 200 applications a month: $9 \times (1/5{,}000 + 1/200) = 9 \times 0.0052 = 0.047$. So with nothing changing, PSI averages 0.047. With only 100 applications a month: $9 \times (0.0002 + 0.01) = 0.092$, almost at the 0.10 threshold.

A simulation (no change in the distribution, repeated over thousands of months) gives:

| Reference | Applications a month | Bins | Average PSI | Share of months wrongly saying "watch" |
|---|---|---|---|---|
| 5,000 | 5,000 | 10 | 0.004 | 0% |
| 5,000 | 1,000 | 10 | 0.011 | 0% |
| 5,000 | 200 | 10 | 0.047 | 3% |
| 5,000 | 200 | 20 | 0.105 | **51%** |
| 5,000 | 100 | 10 | 0.098 | **41%** |
| 100 | 100 | 10 | 0.189 | **84%** |

The last rows matter: a team working with little data and many bins sees an alarm in half the months even though nothing has changed. After a while everyone stops looking at the alarms, and when a real shift comes it goes unnoticed.

**What to do?**
- With few observations a month, use fewer bins (5) or look at several months together.
- Instead of a fixed 0.10, choose the threshold based on the noise level. A rough rule: treat values below 3-4 times the formula above as noise.
- A sounder way: assuming no change, draw many random samples from the reference, compute each one's PSI, and use the 95th percentile of these values as the threshold. The simulation below does exactly this.

## Simulation: how much does PSI move with no change?

<!-- sim -->

## Problems: how to spot them, how to fix them

| Problem | How to spot it | How to fix it |
|---|---|---|
| **False alarms with small samples** | PSI jumps between 0.05 and 0.15 month to month, but model performance does not change | Use fewer bins, combine months, set the threshold from the noise level |
| **Bin choice changes the result** | The same data gives 0.08 with 5 bins and 0.16 with 20 | Set the bin edges once on the reference and always report with the same definition; never compare periods using different bins |
| **Empty bin** | PSI is suddenly huge (e.g. 5) or infinite | Give empty bins a small share (0.0001) or merge them with neighbouring bins |
| **Extreme values changed but PSI is low** | In a few records income was multiplied by 1,000 by mistake; these records were already in the top bin, so the shares and PSI did not change | Alongside PSI, track the minimum and maximum, the 1st and 99th percentiles and the missing rate |
| **High PSI but no problem** | A seasonal change (e.g. holiday shopping) raises PSI at the same time every year | Take the reference from the same season, or note the period as a known exception |
| **Stable score but the model broke** | PSI is low, but the real outcomes arriving months later show more errors | PSI only watches the inputs; it cannot see a change in the relationship between X and y (concept drift). Measure performance once outcomes arrive |

## In Python

```python
import numpy as np

def psi(ref, live, bins=10, eps=1e-4):
    """Bin by the reference quantiles; return PSI and each bin's contribution."""
    cuts = np.quantile(ref, np.linspace(0, 1, bins + 1)[1:-1])
    e = np.bincount(np.searchsorted(cuts, ref), minlength=bins) / len(ref)
    a = np.bincount(np.searchsorted(cuts, live), minlength=bins) / len(live)
    e, a = np.maximum(e, eps), np.maximum(a, eps)
    contrib = (a - e) * np.log(a / e)
    return contrib.sum(), contrib

# Worked example: 5 bins, shares from counts
e = np.array([200, 200, 200, 200, 200]) / 1000
a = np.array([80, 120, 160, 200, 240]) / 800
print(((a - e) * np.log(a / e)).sum())              # 0.135

# Categorical example: channel shares
e = np.array([0.50, 0.30, 0.20]); a = np.array([0.30, 0.35, 0.35])
print(((a - e) * np.log(a / e)).sum())              # 0.194

# Noise threshold: the 95th percentile of PSI with no change
rng = np.random.default_rng(0)
ref = rng.normal(600, 50, 5000)
null = [psi(ref, rng.choice(ref, 200))[0] for _ in range(2000)]
print(np.mean(null), np.quantile(null, 0.95))       # ≈ 0.046 and ≈ 0.087

# CSI: a separate PSI for each feature
# csi = {col: psi(train[col], live[col])[0] for col in features}
```

## Common mistakes

- **Recomputing the bin edges every month.** If the bins are rebuilt on the live data each month, every bin holds 10% each month and PSI stays near zero. *How to spot it:* PSI never moves. *Fix:* set the edges once on the reference and store them.
- **Treating PSI as a decision measure on its own.** PSI says "the population changed", not "the model broke". *Fix:* when PSI is high, look at CSI first, then at model performance with real outcomes when possible.
- **Using 0.10 and 0.25 everywhere.** These thresholds are habits set for large samples. *Fix:* with few observations a month, compute the noise level and choose the threshold from it.
- **Dropping missing values.** A rise in the missing rate is an important shift in itself. *Fix:* count missing values as their own bin.
- **Keeping a very old reference.** Against a five-year-old reference everything looks "changed". *Fix:* use the model's training data as the reference, and update it when the model is retrained.

## Test yourself

<details><summary><b>1. In one bin the reference share is 5% and the live share 10%. In another the reference is 40% and live 45%. Which contributes more to PSI?</b></summary>

The first. Both differences are 0.05, but the contribution is the difference times $\ln(a/e)$. For the first, $0.05 \times \ln 2 = 0.035$; for the second, $0.05 \times \ln(45/40) = 0.05 \times 0.118 = 0.006$. A small group doubling is a much more important change than a large group growing a little.
</details>

<details><summary><b>2. For a model with 100 applications a month, PSI came out at 0.12 (10 bins). Should you raise an alarm right away?</b></summary>

No. With 10 bins and 100 observations, PSI averages about $9 \times (1/100) \approx 0.09$ even with no change, and exceeds 0.10 in roughly 40% of months. 0.12 cannot be told apart from noise. Use fewer bins, combine months, or set the threshold from the noise distribution.
</details>

<details><summary><b>3. The score's PSI is 0.30. What do you do first?</b></summary>

Look at the CSI table to find which feature changed. If one feature has a very large CSI, check the data pipeline first: the definition, unit or source may have changed. If many features moved together, the population really has changed; measure performance as real outcomes arrive and retrain if needed.
</details>

## Why does this topic exist?

Powerful models such as gradient boosting, random forests or neural networks make good predictions, but they don't explain on their own how they decide. In a linear regression we can read a coefficient and say "one more degree of temperature adds 9 sales"; in a model made of 300 trees there is no single coefficient to read. That's why such models are called **black boxes**. Yet everyone who uses a model asks two questions: "Which information does the model rely on most?" and "How does the prediction change when a feature changes?"

The methods on this page answer these two questions without opening the model, only by feeding it different inputs and watching the output. That's why they work with any model; they're called **model-agnostic** methods. **Permutation importance** answers the first question, the ranking of features by importance. **PDP**, **ICE** and **ALE** are charts that answer the second, how a feature affects the prediction. They all rest on the same simple idea: deliberately change a feature and measure how the model reacts.

> **In real life:** a bank uses a gradient boosting model to assess loan applications. The auditor asks two things: "Is income, age or past payment behaviour more decisive in the model's decisions?" and "Does the approval probability rise steadily with income, or does it drop strangely after some point?" Permutation importance answers the first question, PDP and ALE charts the second. The "strange drop" in the second question can be an important warning that the model has memorised a region of the data with few examples.

**In short:** these methods reveal which features a black-box model relies on and how each feature affects the prediction, by feeding the model different inputs and measuring its reaction.

## Example: an ice-cream kiosk

We'll use the same small example throughout the page. Daily sales at an ice-cream kiosk in a park depend on two things: air temperature and the number of visitors to the park. On hot days more people come to the park, and a larger share of them buy ice cream. Let the true rule be: sales $= 0.01 \times \text{temperature} \times \text{visitors}$. So on a 20-degree day 20% of visitors buy ice cream, and on a 30-degree day 30%.

Let's assume the model has learned this rule perfectly, so we can compare what the methods say with the right answer. We have four days:

| Day | Temperature (°C) | Visitors | Sales |
|---|---|---|---|
| A | 5 | 400 | 20 |
| B | 15 | 800 | 120 |
| C | 25 | 1,200 | 300 |
| D | 32 | 1,500 | 480 |

This data has an important property: temperature and the number of visitors rise together, that is, they are strongly **correlated**. There is no cold, crowded day and no hot, empty day in the data. This detail will be the key to understanding why the methods below give different answers.

## Permutation importance: what do we lose when we shuffle a feature?

One way to find out how important a player is to a football team is to take them off the pitch and see how much the team's performance drops. Permutation importance applies the same idea to a model, but instead of deleting a feature it **shuffles** it: it randomly swaps the values in that column between rows. The feature's overall distribution stays the same, but the value in each row no longer belongs to that row, so its link to the outcome is broken. If the model relies heavily on that feature, the predictions break down and the error grows; if it doesn't rely on it at all, the error doesn't change.

$$FI_j = e_{\text{shuffled}, j} - e_{\text{original}}$$

**Terms:**
- $FI_j$: the permutation importance of feature $j$ (feature importance). Large means the model relies heavily on the feature; near zero means it doesn't rely on it at all; negative means shuffling happened to lower the error a little by chance, so the feature is useless.
- $e_{\text{original}}$: the model's error measured on the data as it is; for example the mean absolute error (MAE) or mean squared error (MSE).
- $e_{\text{shuffled}, j}$: the error measured after shuffling only column $j$. All other columns stay as they are.
- Some sources use the ratio ($e_{\text{shuffled}} / e_{\text{original}}$) instead of the difference; both give the same ranking, but the ratio makes comparisons across different error scales easier.

**Hand example.** The model predicts all four days perfectly, so the original error is zero. First let's shuffle the temperature column. To keep it simple, give each day the previous day's temperature (A gets D's, B gets A's, ...): the temperatures become 32, 5, 15, 25, and the visitors stay in place. The model now sees day A as "32 degrees, 400 visitors" and predicts 128; the truth is 20. For the other days the predictions become 40, 180 and 375. The average absolute error over the four days is 103.25 units. Applying the same shuffle to the visitors column gives predictions of 75, 60, 200 and 384, an average absolute error of 77.75. Shuffling temperature raises the error more, so on this data the model relies more on temperature.

In practice the shuffle is random, and since the result of a single shuffle depends on luck, the process is repeated 10 to 50 times; the mean and standard deviation are reported together. Importance values are usually computed on **test data**. Computed on training data, even a noisy feature the model memorised can look important, because the model used it to remember the training rows.

**Two important warnings.** First, with correlated features, shuffling creates rows that never occurred. In the example above, day A became "a 32-degree day with 400 visitors"; the park never had such a day. The model may not know what to do with such an input, and the measured importance doesn't reflect the model's behaviour in real use. Second, if two features carry almost the same information (say "monthly income" and "yearly income"), when one is shuffled the model can get the same information from the other; both look unimportant, although together they are very important. In this case shuffling correlated features as groups gives a more accurate picture.

Tree models' own `feature_importances_` (the total [impurity](#karar-agaci) each feature removes in the trees) is computed on training data and tends to favour features with many distinct values; even a meaningless column like a customer ID can get high importance. That's why permutation importance is a more reliable default for ranking. Another option, **drop-column importance**, removes the feature entirely and retrains the model; it gives the most honest answer, but it's expensive because the model has to be retrained from scratch for every feature.

**In short:** permutation importance measures how much the model's error grows when a feature's values are shuffled; it should be computed on test data, with repeats, and with care for correlated features.

## PDP: if everyone had the same value

An importance ranking says "temperature matters" but doesn't answer "how do sales change as temperature rises?". The **partial dependence plot** (PDP) answers this with a thought experiment: "If every day had been 10 degrees, what would the model predict on average? What if every day had been 20 degrees?" For each temperature value we fix the temperature to that value in every row, leave the other features as they are, average the model's predictions, and draw these averages as a curve.

$$\hat f_S(x_S) = \frac{1}{n}\sum_{i=1}^{n} \hat f\left(x_S,\ x_C^{(i)}\right)$$

**Terms:**
- $x_S$: the value we fix for the feature whose effect we want to see; in the example, temperature values like 10, 20, 30. $S$ is the set of features examined, usually a single feature.
- $x_C^{(i)}$: all the other features of row $i$ (C for "complement", the rest); in the example, day $i$'s visitor count. These are left untouched.
- $\hat f$: the trained model; the hat reminds us it's a learned function, not the true rule.
- $n$: the number of rows in the dataset; 4 days in the example.
- $\hat f_S(x_S)$: the PDP's value at $x_S$, the "average prediction if everyone had this value".

**Hand example.** Fix the temperature to 0, 10, 20, 30 and 40 degrees in turn. For 10 degrees the four days' visitor counts (400, 800, 1,200, 1,500) stay in place, and the predictions are $0.01 \times 10 \times 400 = 40$, then 80, 120 and 150; the average is 97.5. At 20 degrees the predictions are 80, 160, 240 and 300, an average of 195. In the same way we get 292.5 at 30 degrees and 390 at 40 degrees. The PDP is a straight line: every 10 degrees add 97.5 sales, that is 9.75 per degree. This slope is one percent of the average visitor count (975).

For a categorical feature the PDP is even simpler: for each category we force all rows into that category and take the average prediction. For instance, if a "day type" feature takes the values weekday and weekend, we get two numbers and show them as a bar chart.

**In short:** the PDP fixes the examined feature to the same value in every row and plots the average prediction, showing the feature's average effect on the prediction as a single curve.

## ICE: a line for every row

The PDP is an average, and averages hide differences. The **individual conditional expectation** (ICE) plot shows the lines before averaging: it draws a separate line for every row. So the PDP is the average of the ICE lines.

In the ice-cream example the ICE lines are already hidden in the calculations above. Day A's line is 0 at 0 degrees, 40 at 10 degrees and 80 at 20 degrees: 4 sales per degree. Day B's slope is 8 per degree, C's 12 and D's 15. The lines separate clearly and fan out. This means the effect of temperature changes from day to day, and what determines that change is the day's visitor count. One degree sells far more ice cream on a crowded day than on a quiet one.

This fan shape is the clearest sign that the model contains an **interaction**: one feature's effect depends on the value of another feature. In a model without interactions, all ICE lines would be parallel, differing only in height. When the lines start at different heights, parallelism is hard to judge by eye, so **centred ICE** (c-ICE) is used, drawing each line from its own starting point. In this page's simulation the ICE lines are drawn this way too, starting at zero at the lowest value.

**In short:** ICE draws a separate effect line for each row; if the lines aren't parallel, the model has learned an interaction, and the PDP's average hides that variety.

## The correlation trap: days that never happened

Let's look carefully at what we did when computing the PDP's value at 30 degrees. We fed day A, the day with 400 visitors, to the model as a 30-degree day. Yet in the data, around 1,400 people come to the park on days around 30 degrees; a day with 400 visitors only happens in winter. "A 30-degree day with 400 visitors" is a situation never observed, perhaps an impossible one. The PDP's value at 30 degrees is the average of artificial days like this.

This has two consequences. First, a real model (one that doesn't know the true rule but learned from data) has never seen an example in this artificial region, and what it predicts there is uncertain; the PDP mixes these unreliable predictions into the average. Second, even if the model were perfect, the question the PDP answers is often not the one we want to ask. When we ask "on a real hot day, how much do sales change if it gets one degree warmer?", the answer is about 14 per degree because of the crowd on that day. The PDP, using the average crowd of all days, says 9.75 per degree at every temperature. The stronger the correlation between features, the further apart these two answers drift.

**In short:** with correlated features the PDP averages over combinations of feature values never seen in reality; it both mixes in unreliable predictions and can show an effect different from real situations.

## ALE: looking only at real neighbours

The **accumulated local effects** (ALE) plot solves this problem like this: it computes a feature's effect only on the rows that actually have that value of the feature, and only for a **small change**. Here's an analogy. You want to draw the elevation profile of a mountain road but you have no map. You stop every hundred metres along the road and measure "how much do I climb in the next hundred metres?"; then you add up these small climbs to get the road's profile. ALE also divides the feature's range into small pieces, asks in each piece, only for the real rows that fall into it, "how much would the prediction change if the value went from the start of the piece to its end?", and adds up these differences from left to right.

$$\hat f_{j,\text{ALE}}(x) = \sum_{k=1}^{k_j(x)} \frac{1}{n_j(k)} \sum_{i:\ x_j^{(i)} \in N_j(k)} \left[\hat f\left(z_{k,j},\ x_{-j}^{(i)}\right) - \hat f\left(z_{k-1,j},\ x_{-j}^{(i)}\right)\right]$$

**Terms:**
- $N_j(k)$: the $k$-th interval of feature $j$; its bounds are $z_{k-1,j}$ and $z_{k,j}$. In the example, temperature intervals of 0–10, 10–20, 20–30 and 30–40 degrees.
- $n_j(k)$: the number of rows that actually fall into that interval. The average is taken over these rows only; that's the part that makes ALE robust to correlation.
- $x_{-j}^{(i)}$: all features of row $i$ except $j$; in the example, that day's visitor count.
- The difference in square brackets: the change in prediction when the row's feature is moved to the end of the interval versus its start. This difference measures only the feature's own effect, because the other features (that day's real visitors) are the same in both predictions.
- $k_j(x)$: the number of intervals up to the value $x$; the outer sum adds up the contributions of these intervals cumulatively.
- In practice the curve is **centred** so that its mean is zero; the values are then read as "difference from the average prediction". In the hand example below we accumulate from 0 degrees without centring, to keep it easy to follow.

**Hand example.** Place the four days in four intervals: day A (5 °C) falls into 0–10, B (15 °C) into 10–20, C (25 °C) into 20–30, D (32 °C) into 30–40. In the first interval there is only A: moving A to 10 degrees predicts 40, moving it to 0 degrees predicts 0; the difference is 40. In the second interval, B with its 800 visitors predicts 160 when moved to 20 degrees and 80 when moved to 10; the difference is 80. In the third interval C's difference is $360 - 240 = 120$, and in the fourth D's difference is $600 - 450 = 150$. Accumulating these, the ALE curve is 40 at 10 degrees, 120 at 20, 240 at 30 and 390 at 40.

Let's put the two curves side by side:

| Temperature | 0 | 10 | 20 | 30 | 40 |
|---|---|---|---|---|---|
| PDP | 0 | 97.5 | 195 | 292.5 | 390 |
| ALE (accumulated from 0) | 0 | 40 | 120 | 240 | 390 |

The two methods agree on the total change between 0 and 40 degrees, but differ on **where** that change happens. The PDP says every 10 degrees contribute the same. ALE says temperature matters little in cold weather (40 sales over the first 10 degrees) and a lot in hot weather (150 over the last 10 degrees), because in each interval it looks only at days that really had that temperature, that is, at that temperature's real crowd.

**One more comparison: the M-plot.** Another idea that comes to mind is to plot the average prediction of the real days in each temperature interval (called a **marginal plot**, M-plot for short). This doesn't create artificial days, but it has another problem: part of the reason sales are high on hot days is that there are more visitors, and the M-plot credits temperature with that effect too. So the M-plot shows not "the effect of temperature" but "the total effect of temperature and everything that changes with it". ALE avoids this mix-up because it uses differences: when a row's prediction is computed at the two ends of an interval, its visitor count stays the same.

**In short:** ALE splits the feature's range into small pieces, measures in each piece the effect of a small change using only the real rows there, and adds them up; with correlated features it is more reliable than the PDP.

## Simulation: see where the PDP looks

<!-- sim -->

**How to read the charts.** In the left chart every grey point is a day: the horizontal axis is temperature, the vertical axis is the number of visitors. The dashed line is the temperature the PDP is currently evaluating; the rings on it are the artificial days the PDP feeds the model for that temperature. Green rings are realistic days that have look-alikes in the data, orange rings are combinations never seen. In the right chart the horizontal axis is again the feature examined and the vertical axis is the change in predicted sales (units). All curves are drawn to start at zero at the lowest value, so they read as "how much has the prediction changed since the coldest day?". The boxes underneath give, as numbers, the effect of one more degree on a cold and on a hot day according to the PDP and to ALE.

First leave the correlation at 0.9 and see how many of the points the PDP uses around 30 degrees are orange. Then drag the correlation to zero: the orange rings almost vanish, and PDP and ALE draw the same curve. Next switch the chart to "PDP and ICE lines" and watch the lines fan out. Finally, in the "ALE and interval contributions" view, see how each interval's own contribution grows to the right.

## Which method when?

| Method | Question it answers | Scope | With correlation |
|---|---|---|---|
| Permutation importance | Which feature does the model rely on most? | Global, one number | Creates artificial rows; be careful |
| PDP | What would the average prediction be if everyone had this value? | Global, curve | Creates artificial rows; be careful |
| ICE | How would the prediction change for each row? | Local, a curve per row | Creates artificial rows; reveals interactions |
| ALE | How much does a small change shift the prediction on real rows? | Global, curve | Reliable |

A good order in practice: first identify the important features with permutation importance, then look at ALE plots for those features. If correlation between features is weak, the PDP shows the same thing and is easier to explain. If you suspect an interaction, look at ICE lines. When a single prediction needs explaining, move to local methods such as [SHAP and LIME](#shap-lime).

All these methods explain the **model**, not the real world. A PDP says "as temperature rises, the model predicts more sales"; it doesn't say "if we raise the temperature, sales will rise". Causal conclusions need [causal inference](#nedensellik) methods.

**In short:** use permutation importance to rank features, ALE for effect curves when there is correlation and PDP when there isn't, ICE to see interactions; and remember, they explain the model's behaviour, not the causal structure of the world.

## In Python

The code below generates two years of synthetic kiosk data, trains a gradient boosting model, computes permutation importance and compares the PDP and ALE for temperature. We also add a "noise" column the model can learn nothing from; in a healthy importance calculation its importance should come out near zero.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.inspection import partial_dependence, permutation_importance, PartialDependenceDisplay
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(42)
n = 730
temperature = rng.uniform(0, 35, n)
visitors = np.clip(200 + 40 * temperature + rng.normal(0, 150, n), 50, None)  # hot day = crowded day
noise = rng.normal(0, 1, n)                                                    # a column with no information
sales = 0.01 * temperature * visitors + rng.normal(0, 15, n)
X = pd.DataFrame({"temperature": temperature, "visitors": visitors, "noise": noise})
X_tr, X_te, y_tr, y_te = train_test_split(X, sales, test_size=0.3, random_state=0)
model = GradientBoostingRegressor(n_estimators=300, max_depth=3, learning_rate=0.05,
                                  random_state=0).fit(X_tr, y_tr)

# 1) Permutation importance: on test data, 20 repeats
pi = permutation_importance(model, X_te, y_te, n_repeats=20, random_state=0,
                            scoring="neg_mean_absolute_error")
print(pd.DataFrame({"MAE increase": pi.importances_mean, "std": pi.importances_std},
                   index=X.columns).round(1))

# 2) PDP and a simple ALE of our own
def ale(model, X, col, edges):
    out = [0.0]
    for lo, hi in zip(edges[:-1], edges[1:]):
        w = X[(X[col] > lo) & (X[col] <= hi)]          # only the real days in this interval
        a, b = w.copy(), w.copy()
        a[col], b[col] = lo, hi
        out.append(out[-1] + (model.predict(b) - model.predict(a)).mean())
    return np.array(out)

edges = np.arange(0, 36, 5)
pd_res = partial_dependence(model, X_tr, ["temperature"], grid_resolution=50, kind="average")
pdp = np.interp(edges, pd_res["grid_values"][0], pd_res["average"][0])
print(pd.DataFrame({"temperature": edges, "PDP": (pdp - pdp[0]).round(0),
                    "ALE": ale(model, X_tr, "temperature", edges).round(0)}))

# 3) PDP and ICE lines in the same chart
PartialDependenceDisplay.from_estimator(model, X_tr, ["temperature"], kind="both",
                                        subsample=60, centered=True, random_state=0)
```

In this data the correlation between temperature and visitors is about 0.94, and the model reaches $R^2 \approx 0.99$ on the test data. In permutation importance, shuffling temperature raises the mean absolute error by about 84 units and shuffling visitors by about 71; the noise column's importance is zero. In the PDP and ALE table the two curves' total change between 5 and 30 degrees is similar (about 238 and 213 units), but while ALE rises smoothly and accelerates, the PDP shows a jump of more than 100 units between 20 and 25 degrees. That jump is a trace of the model's predictions on artificial "cold but crowded" or "hot but empty" days getting mixed into the average.

## Test yourself

<details><summary>1. A feature's permutation importance came out negative. What does that mean?</summary>

The error went down when the feature was shuffled. This shows the model gains nothing from that feature, and the small improvement measured comes from the luck of the random shuffle. In practice it's treated as zero; increasing the number of repeats makes this fluctuation visible.
</details>

<details><summary>2. "Monthly income" and "yearly income" are both in the model and both have low permutation importance. Is income unimportant?</summary>

No. The two columns carry the same information, so when one is shuffled the model can get it from the other and the error barely rises. Shuffling both together (grouped permutation) or removing one from the model reveals the real importance.
</details>

<details><summary>3. In the four-day example, why is the PDP's value at 10 degrees 97.5?</summary>

Every day's temperature is fixed at 10 degrees and the visitors (400, 800, 1,200, 1,500) stay in place. The predictions are 40, 80, 120 and 150, whose average is 97.5.
</details>

<details><summary>4. A model's ICE lines are all perfectly parallel. What does that tell you about the model?</summary>

The effect of the examined feature is the same for every row, so this feature doesn't interact with any other feature. In this case the PDP fully summarises the behaviour of individual rows.
</details>

<details><summary>5. Why is ALE more reliable than the PDP with correlated features?</summary>

The PDP uses all rows for every value, which creates combinations never seen in reality. ALE uses, in each interval, only the rows that actually fall into it, and moves them only to the two ends of the interval, that is, very little. And because it takes differences, the effect of the other features is the same in both predictions and cancels out.
</details>

<details><summary>6. In a credit model, the PDP shows "approval probability falls once income passes 80 thousand TL". Does this mean the bank penalises high-income customers?</summary>

First check how much data there is in that region: if there are few high-income applications, the model may have memorised there. If there are correlated features, check with ALE. And in either case, the chart shows the model's behaviour, not the causal effect of income on approval; the result should be investigated as a model problem.
</details>

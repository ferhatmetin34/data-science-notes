## Why does this topic exist?

Picture a gym. Some members leave every month, and the gym spends money on ads and discounts to find a new member for each one who goes. A natural question comes to the manager's mind: "If we knew in advance who is going to leave, could we keep them with a special offer?" **Churn** is a customer ending their relationship with the company; **churn modelling** is predicting in advance who will leave and when, and acting on that prediction.

The topic matters for three reasons. First, in most industries keeping an existing customer is cheaper than winning a new one. Second, as we saw on the [CLV page](#clv), small gains in retention increase customer value a lot. Third, the retention budget is limited: giving everyone a discount is expensive, so who gets contacted has to be chosen well.

But be careful: the real aim of a churn model isn't to answer "who will leave?", but to get closer to **"who can I contact and change the outcome?"** At the end of the page we'll see why these two questions differ.

> **In real life:** a mobile operator gives a bonus data pack to customers whose contract ends next month and whose data use fell over the last three months. Before the campaign it splits customers randomly into two groups; only one gets the offer. A month later churn is 11% in the group that got the offer and 14% in the group that didn't. The campaign's real effect is this 3-point difference, not the sentence "89% of those who got the offer stayed".

**In short:** churn modelling aims to find customers likely to leave in advance and use the limited retention budget as efficiently as possible; the real goal is to reach the customers whose outcome the campaign can change.

## Defining churn

Before building a model you have to decide what "churn" means, and that's harder than it sounds.

**In contractual businesses** (subscriptions, mobile lines, insurance) churn is a visible event: the customer cancels or doesn't renew. Even so, two kinds of leaving should be told apart. **Voluntary churn** is a customer leaving by their own decision. **Involuntary churn** is a subscription ending unintentionally, because a card expired or a payment failed. Their fixes are completely different: offers and service improvements for the first, payment reminders and retry systems for the second.

**In non-contractual businesses** (e-commerce, cafés, groceries) the customer doesn't announce they're leaving; churn can only be defined by an **inactivity rule**: "a customer who hasn't bought for X days has churned". The example definition in the VM 532 lecture notes is of this kind: $y = 1$ if the customer is inactive for at least 30 consecutive days in the next month, otherwise $y = 0$.

How is X chosen? Instead of an arbitrary number, look at the data. One way is to look at the distribution of times between a customer's purchases: a silence longer than 90% or 95% of purchase gaps is unusual. Another is to answer, with past data, "what share of those who stayed silent for a given time came back later?" For example, say in a coffee chain's data 62% of those silent for 15 days, 31% of those silent for 30 days, 14% of those silent for 45 days and 7% of those silent for 60 days came back within the next 90 days. 45 days, where the return rate drops below 15%, could be a reasonable threshold. The threshold depends on the business rhythm: 45 days is long for a weekly grocery shop and very short for insurance bought once a year. A more flexible alternative, instead of a fixed rule, is to compute each customer's "probability of still being active" with models like BG/NBD from the [CLV page](#clv).

**In short:** in contractual businesses churn is a cancellation event, but voluntary and involuntary leaving should be separated; in non-contractual businesses churn is defined by an inactivity rule, and the threshold should be chosen by looking at return rates in the data.

## Time windows: separating the past, the cutoff and the future

Churn prediction is a **forecasting** problem; so every training example consists of three time slices. Mixing them up is the most common and most expensive mistake in churn projects.

1. **Observation window:** the past period in which features are computed. For example usage, complaint and payment data between 1 January and 31 March 2026.
2. **Snapshot (cutoff) date:** the moment taken as "today"; here 31 March. Everything the model knows is up to this date.
3. **Label (performance) window:** the future period in which the outcome is measured. For example 8 April to 7 May: did they cancel in this period?

A short **gap** is usually placed between the cutoff and the label window; here 1 to 7 April. The reason is that in real life a prediction can't be used immediately: refreshing the data warehouse, producing the scores and preparing the campaign take a few days. Without the gap, customers who will leave before the campaign starts also look "caught", but there's actually no time to reach them.

$$\mathcal{D} = \{(x^{(i)}, y^{(i)})\}_{i=1}^{N}, \qquad p_\theta(x) \approx P(Y = 1 \mid X = x)$$

**Terms:**
- $x^{(i)}$: customer $i$'s feature vector, computed **only from data in the observation window**: average usage over the last 3 months, usage trend, number of complaints, customer tenure, etc.
- $y^{(i)}$: the label; 1 if the customer left in the label window, 0 if not.
- $N$: the number of training examples. The same customer can be several examples at different cutoff dates.
- $p_\theta(x)$: the model's (with parameters $\theta$) estimate of the probability that a customer with features $x$ leaves; between 0 and 1.

Training data is usually built from **several cutoff dates** (say every month end), so the model sees different seasons. Evaluation must be done at a **later** cutoff date (out-of-time test); a random split can put the same customer's future months in training and past months in testing.

**In short:** every churn example consists of an observation window, a cutoff date, a short gap and a label window; features are computed only from data up to the cutoff, and the model is tested at a later cutoff date.

## Features and leakage

Good churn features usually capture **change** in behaviour, because a customer about to leave often slows down first. Common feature groups are:

- **Usage and engagement:** usage in the last 1 and 3 months, number of sessions, days since last use ([RFM](#rfm)'s recency).
- **Trend:** the change in the last 3 months' average relative to the previous 3. Of two customers using 20 GB a month, one fell from 30 GB and the other rose from 10 GB; their situations are very different.
- **Problem signals:** number of complaints, call-centre calls, failed payments, refund requests.
- **Contract and price:** time left until the contract ends, a recent price change, moving from a promotional price to the regular one.
- **Customer profile:** tenure, acquisition channel, plan type.

**Leakage.** Putting information created after the cutoff into features makes a model shine in testing and useless in real life. The most dangerous examples look innocent: the feature "visited the cancellation page" happens in the label window, when the customer has already decided to leave. In the Python example below, adding this single feature makes the model's ROC-AUC jump from 0.78 to 0.93 and PR-AUC from 0.17 to 0.63; but at campaign time we won't have this information. Similar traps: putting customers who had already cancelled at the cutoff into training, using a "customer status" table that is updated with later dates, and missing values filled with the average of all the data. *Solution:* compute every feature **as of the cutoff date** (point-in-time), drop customers who aren't active at the cutoff, test by time, and ask for every feature "will I have this information on campaign day?" The general version of the topic is on the [leakage](#leakage) page.

**In short:** good churn features capture changes in behaviour and problem signals; features that use information from after the cutoff are leakage and falsely inflate the model's test performance.

## Imbalanced classes and the right metrics

Churn is usually a rare event: 2% to 5% a month is typical. That makes evaluation harder. In the example the test churn rate is 4.8%; a model that says **"nobody will leave"** gets 95.2% accuracy but finds not a single leaver. So accuracy is meaningless for churn.

These metrics are used instead. [ROC-AUC](#roc-pr) is the probability that the model gives a randomly chosen leaver a higher score than a randomly chosen stayer; 0.5 is random, 1 perfect. **PR-AUC** (average precision) is more informative for a rare class; a random model's PR-AUC equals the churn rate (here about 0.05). [Lift](#lift) is the most practical: "in the top 10% of scores, how many times higher is the churn rate than overall?" The example's logistic regression has a top-10% lift of 3.81; so in that band the leaving rate is about 3.8 times the average. Since the campaign budget is usually set as "we can reach the riskiest 10%", this metric links straight to the decision.

**Class weights and probabilities.** A commonly suggested technique for imbalanced data is to give the rare class more weight (`class_weight="balanced"`) or to oversample it ([imbalanced data](#dengesiz-veri)). This usually barely changes the ranking (in the example ROC-AUC is 0.780 both ways), but it **distorts the probabilities**: the balanced model's average prediction rises to 0.38, while the true rate is 0.048. If these probabilities are used in an expected-gain calculation, every customer's risk is overstated eightfold. *Solution:* either use an unweighted model, or undo the effect of the weighting. Weighting scales a probability's odds by a constant factor; since that factor is known, it can be reversed:

$$\text{odds}_{\text{corrected}} = \text{odds}_{\text{balanced}} \times \frac{\pi}{1 - \pi}, \qquad \text{odds} = \frac{p}{1-p}$$

**Terms:**
- $p$: the probability the model gives; $\text{odds} = p/(1-p)$ is that probability in betting-odds form (a probability of 0.2 means 1 to 4, that is odds of 0.25).
- $\pi$: the true churn rate in the training data; 0.05 in the example.
- Balanced weights bring the two classes to equal weight, so they scale the odds by about $(1-\pi)/\pi$; multiplying by $\pi/(1-\pi)$ undoes this.

In the example, after this correction the average prediction falls to 0.05 and ROC-AUC doesn't change (0.78). A more general way is [calibration](#kalibrasyon) (Platt or isotonic) with a separate validation set.

**In short:** for rare churn events accuracy is meaningless; use ROC-AUC, PR-AUC and above all lift in the top bands; class weighting distorts probabilities, so it should be undone with an odds correction or calibration.

## Seeing churn as a "when" question

The classification approach asks "will they leave in the next 30 days?". But sometimes what really matters is **when** they'll leave: a customer whose contract ends in 3 months and one whose contract ends in a week need to be contacted at different times. Classification also treats customers with different observation lengths (someone who joined a week ago and a five-year customer) the same way.

[Survival analysis](#survival) models this question directly. For each customer it uses the "time until leaving", and for customers who haven't left yet a **censored** observation: the lifetime of someone who has been a customer for five months and hasn't left yet is "at least five months". The Kaplan-Meier curve estimates the share still staying at each point in time; Cox regression shows how features raise or lower the instantaneous risk of leaving (the hazard). This approach is especially valuable in contractual businesses, where risk rises around renewal dates. The retention curves of [cohort](#cohort) tables are survival curves too.

**In short:** if "when will they leave?" matters and customers have different observation lengths, survival analysis, which works with censored data, is more suitable than classification.

## Who to contact? The difference between churn probability and uplift

A churn model gives a ranking: from the riskiest to the least risky. The natural move is to contact as many customers as the budget allows, starting from the top. But that quietly answers the wrong question. The expected net gain from contacting a customer is:

$$E[\text{gain}_i] = \big(p_0^{(i)} - p_1^{(i)}\big)\cdot \text{CLV}_i - c$$

**Terms:**
- $p_0^{(i)}$: customer $i$'s probability of leaving if **not contacted**. The churn model estimates this.
- $p_1^{(i)}$: customer $i$'s probability of leaving if **contacted** (offer, call, discount).
- $p_0 - p_1$: how many points the campaign lowers the customer's probability of leaving, that is, the **uplift**. It can be negative: some customers leave when reminded.
- $\text{CLV}_i$: the value kept if the customer stays (TL).
- $c$: the cost of contacting one customer (discount, call, SMS); paid for everyone contacted, even those who would have stayed.

**Hand example.** Cost $c = 100$ TL. Four customers:

| Customer | $p_0$ | $p_1$ | Uplift | CLV (TL) | Expected net gain (TL) | Type |
|---|---|---|---|---|---|---|
| A | 0.80 | 0.78 | 0.02 | 2,000 | $0.02 \times 2000 - 100 = -60$ | Lost cause |
| B | 0.40 | 0.15 | 0.25 | 2,000 | $0.25 \times 2000 - 100 = +400$ | Persuadable |
| C | 0.05 | 0.05 | 0 | 3,000 | $-100$ | Sure thing |
| D | 0.30 | 0.45 | −0.15 | 1,500 | $-0.15 \times 1500 - 100 = -325$ | Sleeping dog |

The ranking by churn probability is A, B, D, C. If the budget covers two customers, A and B are contacted: total $-60 + 400 = 340$ TL. But contacting the riskiest customer, A, loses money; they've already made up their mind. In the ranking by uplift, B is at the top, and contacting only B gains 400 TL. D is a **sleeping dog**: being contacted reminds them of their subscription and raises their probability of leaving.

These four types of customer are standard in the uplift literature: **persuadables** (who stay because of the campaign), **sure things**, **lost causes** and **sleeping dogs**. The campaign budget should only go to the first, but churn probability can't tell these four types apart.

**How is uplift estimated?** Uplift can't be observed directly for a single customer: you can't both contact and not contact the same customer. So a **randomised experiment** is needed first: a random part of the customers gets the campaign, the rest don't ([A/B test](#ab-testi)). Then, from the data of the two groups, an [uplift model](#uplift) is built that estimates the difference between the two probabilities for each customer (methods such as the "T-learner", which builds two separate models, or class transformation). If an experiment isn't possible, combining the churn score with response information learned from past campaigns and with CLV is at least better than ranking by pure churn probability.

**In short:** the riskiest customer isn't the most profitable to contact; the campaign should aim at the "persuadable" customers whose outcome it can change, and finding them requires uplift models trained on randomised experiments.

## Simulation: compare the churn rule with the uplift rule

<!-- sim -->

**How to read the charts.** *In the net gain curve view*, the horizontal axis is the share of customers contacted, starting from the top of the ranking; the vertical axis is the total expected net gain from contacting them (thousand TL). The blue line is ranking by estimated uplift × CLV, the orange line ranking by churn probability, the dashed grey line random selection. Where a curve rises, the added customers bring profit; where it falls, a loss; the dots mark each curve's peak and the dashed grey vertical line the chosen budget. With the default settings, at a 20% budget the uplift rule gains about 155 thousand TL, the churn rule 110 thousand TL, and random selection 8 thousand TL.

*In the customer map view*, every dot is a customer: the horizontal axis is the probability of leaving without a campaign ($p_0$), the vertical axis how many points the campaign lowers that probability (uplift). Green dots are persuadable, light grey sure things, dark grey lost causes, red sleeping dogs. Dots with a black outline are the ones contacted under the chosen rule. Set the rule to "churn probability" and see the selection pile up on the right; set it to "uplift × CLV" and it piles up at the top of the chart. Raise the share of sleeping dogs to 30% and notice how fast the churn rule's gain falls.

## Common problems and how to solve them

**The model is good but the campaign doesn't work.** A high AUC shows the riskiest customers are found, but those customers may not respond to the campaign. *Solution:* set aside a random control group in every campaign, measure the effect against the control group, and move to an uplift model over time.

**Data drift.** A price increase, a new competitor or the season change the reasons for leaving; a model built on last year's data weakens this year. *Solution:* retrain the model regularly, [monitor](#izleme) feature distributions and monthly lift, and test the model on new-period data after big changes.

**A wrong label definition.** If voluntary and involuntary churn are mixed, the model also puts customers with payment problems on the "make an offer" list. *Solution:* separate the labels, and build two models if needed.

**Campaigns contaminate the labels.** Customers who got a campaign in the past and stayed appear as "didn't leave" in the training data; so the model may learn the profile for which the campaign worked as "low risk". *Solution:* flag customers who got campaigns, and preferably train on data from campaign-free control groups.

**Explainability.** Field teams ask "why is this customer on the list?" *Solution:* show the most influential reasons for each customer with methods like [SHAP](#shap-lime); but say clearly that these reasons aren't causal, only the model's point of view.

**In short:** success in churn projects lies not in the model's AUC but in the campaign's measured effect; control groups, regular retraining, a correct label definition and accounting for campaign history solve these problems.

## In Python

The code below generates synthetic data for a mobile-plan subscription with 8,000 customers. For each month there's usage, complaints, a price increase and tenure, plus whether the customer left that month. The code computes features as of a cutoff date, makes the next month's churn the label, trains on two cutoff dates and tests on a later one; then it shows the effect of class weighting on the probabilities and the false success created by a leaky feature.

```python
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score

# 1) Synthetic monthly panel: 8,000 subscribers, 10 months
rng = np.random.default_rng(11)
rows = []
for i in range(8000):
    eng = rng.normal(0, 1)                         # hidden engagement level
    tenure0 = rng.integers(1, 48)                  # months as a customer at the start
    price_up = rng.random() < 0.25                 # price increase in month 5
    for m in range(10):
        eng += rng.normal(-0.05, 0.35)             # engagement drifts
        usage = max(0.0, 20 + 6 * eng + rng.normal(0, 3))          # GB used this month
        complaints = rng.poisson(0.15 + 0.25 * max(0, -eng))
        z = -3.6 - 0.9 * eng + 0.6 * complaints + (0.8 if price_up and m >= 5 else 0) - 0.015 * (tenure0 + m)
        churn = rng.random() < 1 / (1 + np.exp(-z))
        cancel_page = rng.random() < (0.7 if churn else 0.03)    # visit to the cancellation page this month
        rows.append((i, m, usage, complaints, int(price_up and m >= 5), tenure0 + m, cancel_page, churn))
        if churn:
            break
panel = pd.DataFrame(rows, columns=["cust", "month", "usage", "complaints", "price_up", "tenure", "cancel_page", "churn"])

# 2) Point-in-time snapshot: features use months <= t, the label is churn in month t+1
def snapshot(panel, t):
    hist = panel[panel.month <= t]
    alive = hist.groupby("cust").churn.max() == 0                       # still a customer at the cutoff
    h = hist[hist.cust.isin(alive[alive].index)]
    last3 = h[h.month > t - 3].groupby("cust")
    prev3 = h[(h.month <= t - 3) & (h.month > t - 6)].groupby("cust")
    X = pd.DataFrame({"usage_3m": last3.usage.mean(),
                      "usage_trend": last3.usage.mean() - prev3.usage.mean(),
                      "complaints_3m": last3.complaints.sum(),
                      "price_up": last3.price_up.max(),
                      "tenure": h.groupby("cust").tenure.max()}).fillna(0)
    nxt = panel[panel.month == t + 1].set_index("cust")
    y = nxt.churn.reindex(X.index).fillna(False).astype(int)             # did they churn next month?
    leak = nxt.cancel_page.reindex(X.index).fillna(False).astype(int)    # happens IN the label month
    return X, y, leak

train = [snapshot(panel, t) for t in (5, 6)]
Xtr = pd.concat([a for a, _, _ in train]); ytr = pd.concat([b for _, b, _ in train])
Xte, yte, leak_te = snapshot(panel, 8)                                  # later cutoff = out-of-time test
print("train rows:", len(Xtr), "churn rate:", round(ytr.mean(), 3), "| test rows:", len(Xte), "churn rate:", round(yte.mean(), 3))

# 3) Models: logistic regression and gradient boosting
models = {"logistic": LogisticRegression(max_iter=1000),
          "logistic balanced": LogisticRegression(max_iter=1000, class_weight="balanced"),
          "gradient boosting": HistGradientBoostingClassifier(max_depth=3, learning_rate=0.05, max_iter=300, random_state=0)}
for name, mdl in models.items():
    p = mdl.fit(Xtr, ytr).predict_proba(Xte)[:, 1]
    top = pd.Series(p, index=Xte.index).nlargest(len(p) // 10).index
    print(f"{name:18s} ROC-AUC {roc_auc_score(yte, p):.3f}  PR-AUC {average_precision_score(yte, p):.3f}  "
          f"top-10% lift {yte[top].mean() / yte.mean():.2f}  mean predicted {p.mean():.3f} vs actual {yte.mean():.3f}")

# 4) Leakage demo: a feature measured in the label month looks brilliant
_, _, leak_tr = zip(*train)
Xtr_leak = Xtr.assign(cancel_page=pd.concat(leak_tr).values)
p_leak = LogisticRegression(max_iter=1000).fit(Xtr_leak, ytr).predict_proba(Xte.assign(cancel_page=leak_te.values))[:, 1]
print("with leaky feature: ROC-AUC", round(roc_auc_score(yte, p_leak), 3), " PR-AUC", round(average_precision_score(yte, p_leak), 3))

# 5) Fixing the balanced model's probabilities: undo the class weights in odds space
p_bal = models["logistic balanced"].predict_proba(Xte)[:, 1]
odds = p_bal / (1 - p_bal) * ytr.mean() / (1 - ytr.mean())
p_fix = odds / (1 + odds)
print("balanced after correction: mean predicted", round(p_fix.mean(), 3), " ROC-AUC", round(roc_auc_score(yte, p_fix), 3))
print("accuracy of 'nobody churns':", round(1 - yte.mean(), 3))
```

Training has 12,023 examples from two cutoff dates with a churn rate of 5.0%; testing has 5,286 examples with a rate of 4.8%. Logistic regression gives ROC-AUC 0.780, PR-AUC 0.168 and a top-10% lift of 3.81; its average prediction (0.048) matches the true rate. Gradient boosting isn't better here (ROC-AUC 0.781, PR-AUC 0.158, lift 3.69); since the data was generated with a linear relationship this is expected, and it shows why you should always compare with a simple model. The balanced-weight logistic gives the same ranking, but its average prediction is 0.380; after the odds correction it falls to 0.05. The prediction "nobody will leave" gets 95.2% accuracy. Adding the cancellation-page visit, which happens in the label month, as a feature raises ROC-AUC to 0.928 and PR-AUC to 0.628; this is false success created by information that won't be available at campaign time.

## Test yourself

<details><summary>1. In a subscription company half of churn comes from failed card payments. Why would building a single churn model and offering discounts to the riskiest customers be a mistake?</summary>

Involuntary churn (payment failure) isn't fixed with a discount; it needs payment reminders, card updates and automatic retries. The two kinds of churn should be labelled separately and, if needed, handled with separate models and separate actions.
</details>

<details><summary>2. The cutoff date is 31 March and the label window is April. Why can't the feature "number of call-centre calls in April" be used?</summary>

This information is created after the cutoff, in the label window. Since the campaign will be prepared with 31 March data, it won't be available then; on top of that, customers who decide to leave call to cancel, so it's directly tied to the label. This is leakage and creates false success in testing.
</details>

<details><summary>3. On data with a 3% churn rate, a model's accuracy is 97%. Is it a good model?</summary>

You can't tell. A model that says "nobody will leave" also gets 97% accuracy. Look at PR-AUC, lift in the top bands and calibration.
</details>

<details><summary>4. A model trained with class_weight="balanced" has an average prediction of 0.40, while the true churn rate is 0.04. Can we use these probabilities in an expected-gain calculation?</summary>

No, the probabilities are overstated. They can be used for ranking, but for a gain calculation you need to correct the odds by multiplying by the training churn rate's odds, $\pi/(1-\pi)$, or calibrate with a separate validation set.
</details>

<details><summary>5. The cost is 50 TL. For customer X, p₀ = 0.9, p₁ = 0.88, CLV = 1,000 TL; for customer Y, p₀ = 0.3, p₁ = 0.2, CLV = 1,000 TL. Which is more profitable to contact?</summary>

X: $0.02 \times 1000 - 50 = -30$ TL. Y: $0.10 \times 1000 - 50 = +50$ TL. Contacting Y is more profitable, even though X is riskier. X is a "lost cause".
</details>

<details><summary>6. After a campaign a report says "90% of those who got the offer stayed". Does this show the campaign was successful?</summary>

No. Most of them might have stayed without the offer. The campaign's effect is measured by comparing with the staying rate in a randomly set-aside control group that didn't get the offer; the difference is the campaign's real effect.
</details>

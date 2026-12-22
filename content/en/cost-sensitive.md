## Why does this topic exist?

Think of an insurer's claims review team. For each incoming claim there are two possible decisions: pay it, or have an expert investigate it. An investigation costs 150 TL. If a fraudulent claim is paid without investigation, the company loses the whole amount (around 1,300 TL on average). The two errors aren't worth the same: an unnecessary investigation costs 150 TL, a missed fraud 1,300 TL. A model that minimizes the **number** of errors may not be the right model for this company.

A short definition sums up the difference: classic learning minimizes the **number** of errors, cost-sensitive learning minimizes their **cost**. This page covers how to put numbers on costs, how to compute the best threshold with calibrated probabilities, and the different ways of giving the cost to the model.

> **In real life:** an online shop uses a model to decide, when a return request comes in, whether to refund without checking the item at the warehouse or to check it first. Checking costs labour; an unchecked refund sometimes means taking back a damaged or different item. The company sets the threshold per product with the rule "probability of a fake return × product price > cost of checking"; expensive products go to checking at a lower probability.

**In short:** when errors cost different amounts, the model with the fewest errors isn't the cheapest; cost-sensitive learning makes decisions by expected cost.

## Types of cost

The table below is a reminder that cost isn't only "wrong predictions":

| Cost type | Example |
|---|---|
| Constant error | FP = FN = 1 |
| Conditional | Fraud, medical diagnosis |
| Time-dependent | Sensor failure |
| Computation | Storage, training time, CO₂ |
| Data | Labelling, buying data |
| Human | Analyst, engineer, domain expert |

Let me open up the rows with my own examples. **Constant error** cost is the classic case where every error counts the same (accuracy measures this). **Conditional** cost depends on the type of error and even on the observation: the cost of a missed fraud depends on the claim's amount; this is the main topic of this page. With **time-dependent** cost, the later the same error is noticed, the more expensive it gets: a bearing failure in a wind turbine caught a week early means a part swap, caught a day early means the turbine stops. **Computation** cost is the cost of the model itself: every prediction of a 40-model ensemble needs more servers and energy. **Data** cost is the price of acquiring labels or features: an extra test for a patient, or a report bought from a credit bureau. **Human** cost is the price of building and monitoring the model and having experts check its decisions.

This page is mostly about **conditional** cost, i.e. different prices for the four cells of the confusion matrix.

**In short:** cost isn't limited to wrong predictions; time, computation, data and human effort are costs too, but the most common one in classification is conditional cost that depends on the type of error.

## The cost matrix and expected cost

Writing a price in each cell of the confusion matrix gives a **cost matrix**:

| | Predicted: positive (act) | Predicted: negative (don't act) |
|---|---|---|
| **Actual: positive** | $C_{TP}$ | $C_{FN}$ |
| **Actual: negative** | $C_{FP}$ | $C_{TN}$ |

If the model gives an observation a **calibrated** probability $p$ (the probability it really is positive), the expected cost of the two decisions is:

$$E[\text{cost} \mid \text{act}] = p\,C_{TP} + (1-p)\,C_{FP}, \qquad E[\text{cost} \mid \text{don't act}] = p\,C_{FN} + (1-p)\,C_{TN}$$

**Terms:**
- $p$: the probability that the observation is positive; it must be [calibrated](#kalibrasyon), otherwise the expected cost is computed wrongly.
- $C_{TP}, C_{FP}, C_{FN}, C_{TN}$: the costs of the four outcomes, in the same currency. A benefit is written as a negative cost.
- Decision rule: pick the decision with the smaller expected cost.

**The simple case: correct decisions cost nothing.** If $C_{TP} = C_{TN} = 0$, "act" is cheaper when $p\,C_{FN} > (1-p)\,C_{FP}$. Solving for $p$ gives the basic threshold formula:

$$t^{*} = \frac{C_{FP}}{C_{FP} + C_{FN}}$$

**Terms:**
- $t^{*}$: the best threshold; we act on observations with a probability above it.
- Example: if an FN is 9 times as expensive as an FP, $t^{*} = 1/(1+9) = 0.1$. Even when an observation has only a 10% chance of being positive, acting is cheaper.
- In a fraud example, a missed fraud costs 200 units and a manual review 5: $t^{*} = 5/205 = 0.024$.
- If the two costs are equal, $t^{*} = 0.5$; the default threshold is right only in this special case.

**An inconsistency between sources.** Some textbooks write the same rule with an odds ratio: say positive if $p(y=1 \mid x)/p(y=0 \mid x) > L_{FP}/L_{FN}$. Solving this inequality for $p$, with $L_{FN} = c \cdot L_{FP}$ the threshold is $1/(1+c)$: if a false negative costs twice as much ($c = 2$), the threshold is $1/3$. In the printing of the book I have, though, the threshold for the same example is given as $2/3$. Intuition points to the right answer: if missing is more expensive, we should act at a **lower** probability, so the threshold must fall below 0.5. This is where checking a formula taken from a source against a small numeric example pays off.

**When correct decisions cost something too.** Elkan (2001) gives the general threshold using all four cells:

$$t^{*} = \frac{C_{FP} - C_{TN}}{(C_{FP} - C_{TN}) + (C_{FN} - C_{TP})}$$

**Terms:**
- $C_{FP} - C_{TN}$: the extra cost of "acting" on a negative.
- $C_{FN} - C_{TP}$: the extra cost of "not acting" on a positive, i.e. what acting saves.
- With $C_{TP} = C_{TN} = 0$ it reduces to the basic threshold formula.

**Hand example: claims review.** An investigation costs 150 TL. In an investigated fraudulent claim, 70% of the amount is recovered; for an amount of 1,337 TL that is 936 TL. Costs: $C_{FP} = 150$ (an unnecessary investigation), $C_{TN} = 0$, $C_{FN} = 1{,}337$ (the whole amount is lost), $C_{TP} = 150 + (1{,}337 - 936) = 551$ (the investigation fee plus the 30% that can't be recovered). Catching a fraud therefore saves $C_{FN} - C_{TP} = 1{,}337 - 551 = 786$ TL. The simple formula gives $150/(150 + 1{,}337) = 0.101$; the general formula $150/(150 + 786) = 0.160$. Because even a caught fraud costs something, investigating pays off less than the simple formula assumes, and the threshold rises.

**Check:** at $p = 0.16$ the expected recovery is $0.16 \times 936 \approx 150$ TL, exactly the investigation fee. Below this probability an investigation loses money on average.

**Use one starting point for all four cells.** A common slip is to write $C_{TP}$ as a gain ($150 - 936 = -786$) while $C_{FN}$ is still the full loss (1,337). Then the 1,337 TL loss is missing from one cell and present in the other, and the threshold wrongly comes out as $150/(150 + 1{,}337 + 786) = 0.066$.

**In short:** with calibrated probabilities the best decision is the one with the smaller expected cost; if correct decisions cost nothing the threshold is $C_{FP}/(C_{FP}+C_{FN})$, otherwise the general formula using all four cells is needed.

## Simulation: the threshold by cost

<!-- sim -->

**How to read the chart:** the horizontal axis is the threshold (a probability), the vertical axis the total cost of a job of 10,000 cases (thousand TL). The red area is the cost of false alarms, the yellow area the cost of missed cases; the black curve is their sum. As the threshold rises, false alarms fall and the red area shrinks, but missed cases rise and the yellow area grows. The green dot is the threshold with the lowest total cost, the dashed green line the formula's threshold, the dashed grey line the default threshold 0.5. The tiles show the two thresholds, the cost at the best threshold and at 0.5, and the cost of acting on nobody and on everybody.

With the defaults (false alarm 100 TL, missed case 900 TL, positives 10%) the best threshold is 0.10 and the total cost 331 thousand TL; at threshold 0.5 the cost rises to 578 thousand TL. Making the two costs equal (100 and 100) brings the best threshold to 0.5. Keeping the cost ratio fixed and raising the positive share to 30% or the separating power to 3.5 leaves the best threshold at 0.10; only the total cost changes. The formula doesn't depend on the model's quality or the base rate; its only condition is calibrated probabilities.

## Ways of giving the cost to the model

There are two approaches: **direct** (putting the cost in the loss function) and **meta-learning** (under- or oversampling in preprocessing, threshold tuning in postprocessing). Each has pros and cons.

**1. Tuning the threshold (postprocessing).** The model is trained as usual, the probabilities are calibrated, and the threshold is moved to $t^{*}$. It is the simplest and most flexible route: when costs change, the model isn't retrained, only the threshold changes. It needs calibrated probabilities.

**2. Class or sample weights (direct).** In training, the positives' loss is multiplied by $C_{FN}/C_{FP}$ (`class_weight` in scikit-learn, `scale_pos_weight` or `sample_weight` in boosting libraries). Elkan (2001) shows that giving negatives weight $C_{FP}$ and positives $C_{FN}$ and using threshold 0.5 makes, in theory, the same decision as training unweighted and using threshold $t^{*}$. In practice, though, the splits of tree models change too and the probabilities are no longer calibrated; that causes trouble if the probability is used elsewhere.

**3. Resampling (preprocessing).** Duplicating positives or dropping negatives approximates weighting. On small data, dropping negatives loses information; copying positives can increase overfitting ([imbalanced data](#dengesiz-veri)).

**4. Observation-specific cost.** When the cost differs for every observation (the claim amount, say), a single threshold isn't enough. The rule is written per observation: $p_i \times \text{benefit}_i > \text{cost of acting}$. This is the most powerful and most overlooked form of cost-sensitive learning.

**5. A reject option.** Sometimes there is a third decision: "not sure, ask a person". Let's set this up with numbers: a wrong automatic decision costs 10 TL, a person looking at the case 3 TL. Saying positive has an expected cost of $10(1-p)$, saying negative $10p$, asking a person 3 TL. The result is two thresholds: if $p < 0.3$, automatically "negative"; if $p > 0.7$, automatically "positive"; in the uncertain region between them, ask a person. As human review gets cheaper, the uncertain region widens.

**In short:** cost can be given to the model through threshold tuning, weights, resampling, observation-specific rules or a reject option; the most flexible is threshold tuning with calibrated probabilities, the most powerful, when cost varies by observation, is the observation-specific rule.

## Experiment: insurance claims

The code in the Python section generates 30,000 synthetic insurance claims; about 5% are fraudulent and each has its own amount (median 1,337 TL). A boosting model was trained and the total cost of seven decision rules was computed on the 15,000 test claims. The cost model: each investigation costs 150 TL, an investigated fraud still loses 30% of its amount (70% is recovered), and an uninvestigated fraud loses the whole amount. The two thresholds use the average amount of the fraudulent claims in the training data, 2,218 TL; it is higher than the median because a few very large claims pull the average up.

| Rule | Investigated | Frauds caught | Total cost (TL) |
|---|---|---|---|
| Investigate nothing | 0 | 0 | 1,786,731 |
| Investigate everything | 15,000 | 762 | 2,786,019 |
| Threshold 0.5 | 52 | 17 | 1,759,493 |
| Threshold 0.063 (basic threshold formula) | 3,235 | 484 | 1,432,821 |
| Threshold 0.097 (four-cell formula) | 1,979 | 367 | 1,421,470 |
| Class weight 1:9, threshold 0.5 | 1,671 | 346 | 1,431,001 |
| Per-claim rule: p × 0.7 × amount > 150 | 1,687 | 307 | 1,280,061 |

How to read the table: each row is a decision rule; a low last column is good. The default threshold 0.5 gives almost the same result as doing nothing (52 investigations, 1.76 million TL against 1.79 million). "Investigate everything" is the most expensive rule: 15,000 investigations cost 2.25 million TL, more than the 1.25 million TL they recover. The basic threshold formula cuts the cost to 1.43 million TL. The four-cell formula, which also counts the part that can't be recovered, reaches a slightly lower cost (1.42 million TL) with 1,256 fewer investigations. The class weight (1:9) gives a similar result (1.43 million TL), but the probabilities obtained this way are no longer calibrated. The cheapest rule is the per-claim one: it catches fewer frauds (307), but because it focuses on **large** claims, the cost falls to 1.28 million TL. That is 507 thousand TL less than doing nothing. No rule can bring the cost to zero, because 30% of every fraud is lost even when it is caught. The right question isn't "how many frauds did we catch?" but "how much money did we save?".

## In Python

```python
import numpy as np, pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import HistGradientBoostingClassifier

# Insurance claims: 30,000 claims, about 5% fraudulent; each claim has its own amount
r = np.random.default_rng(8)
n = 30000
amount = np.round(r.lognormal(7.2, 0.8, n))                            # claim amount, TL (median about 1,340)
X = r.normal(size=(n, 8))
logit = -3.9 + X[:, 0] + 0.8 * X[:, 1] - 0.6 * X[:, 2] + 0.5 * X[:, 3] * X[:, 4] + 0.35 * np.log(amount / 1300)
y = r.binomial(1, 1 / (1 + np.exp(-logit)))
F = np.c_[X, np.log(amount)]
F_tr, F_te, y_tr, y_te, a_tr, a_te = train_test_split(F, y, amount, test_size=0.5, stratify=y, random_state=0)
print("fraud share:", round(y_te.mean(), 4), "| test claims:", len(y_te), "| median amount:", int(np.median(a_te)))

C_INV, RECOVER = 150, 0.7                                               # cost of an investigation, share recovered
def cost(flag, y, a):
    """Investigating costs 150 TL; an investigated fraud still loses 30% of the amount; a missed fraud loses all of it."""
    return (flag * C_INV).sum() + (y * a).sum() - (flag * y * RECOVER * a).sum()

p = HistGradientBoostingClassifier(random_state=0).fit(F_tr, y_tr).predict_proba(F_te)[:, 1]
pw = HistGradientBoostingClassifier(random_state=0, class_weight={0: 1, 1: 9}).fit(F_tr, y_tr).predict_proba(F_te)[:, 1]
avg = a_tr[y_tr == 1].mean()                                            # average fraudulent claim in training: 2,218 TL
t_simple = C_INV / (C_INV + avg)                                        # C_FP / (C_FP + C_FN), FN = average fraud amount
t_elkan = C_INV / (C_INV + avg - (C_INV + (1 - RECOVER) * avg))            # full cost matrix (Elkan)
rules = {
    "investigate nothing": np.zeros_like(y_te),
    "investigate everything": np.ones_like(y_te),
    "threshold 0.5": (p >= 0.5).astype(int),
    f"threshold {t_simple:.3f} (C_FP/(C_FP+C_FN))": (p >= t_simple).astype(int),
    f"threshold {t_elkan:.3f} (full cost matrix)": (p >= t_elkan).astype(int),
    "class_weight 1:9, threshold 0.5": (pw >= 0.5).astype(int),
    "per-claim rule: p*0.7*amount > 150": (p * RECOVER * a_te > C_INV).astype(int),
}
rows = []
for name, f in rules.items():
    rows.append(dict(rule=name, investigated=int(f.sum()), frauds_caught=int((f * y_te).sum()),
                     total_cost_TL=int(cost(f, y_te, a_te))))
print(pd.DataFrame(rows).to_string(index=False))
```

Output:

```
fraud share: 0.0508 | test claims: 15000 | median amount: 1337
                              rule  investigated  frauds_caught  total_cost_TL
               investigate nothing             0              0        1786731
            investigate everything         15000            762        2786019
                     threshold 0.5            52             17        1759493
threshold 0.063 (C_FP/(C_FP+C_FN))          3235            484        1432821
threshold 0.097 (full cost matrix)          1979            367        1421470
   class_weight 1:9, threshold 0.5          1671            346        1431001
per-claim rule: p*0.7*amount > 150          1687            307        1280061
```

Key points of the code: the `cost` function spells out the business rule; the first step of cost-sensitive learning is writing this function together with the business unit. The per-claim rule multiplies the probability by each claim's own amount. The thresholds were computed from the average fraudulent claim in the training data, without looking at the test data. In a real project the threshold or rule should be chosen on a separate validation set and the calibration of the probabilities checked.

## Common problems and how to fix them

**Not knowing the costs.** Often the real cost of a false alarm or a missed case isn't known. *Fix:* make a rough estimate with the business unit (even as a range), then check how much the threshold moves within that range (sensitivity analysis); if the cost ratio is between 5 and 15, the threshold stays between 0.06 and 0.17.

**Using the formula with uncalibrated probabilities.** The $t^{*}$ formula holds if probabilities reflect real frequencies. *Fix:* [calibrate](#kalibrasyon) first; or pick the threshold directly on validation data as the value with the lowest total cost.

**Weighting and then lowering the threshold too.** A class weight already shifts the threshold; adding a low threshold on top counts the cost twice. *Fix:* either the weight or the threshold; if both are used, re-choose the threshold by cost on validation data.

**Managing observation-specific cost with a single threshold.** In the experiment the per-claim rule was 10% cheaper than the best single threshold in the table. *Fix:* compute the expected benefit at the observation level.

**Forgetting the capacity constraint.** The formula may ask for 1,979 claims to be investigated, but if the team can handle 1,000 a month, that is a fantasy. *Fix:* rank by expected benefit and take as many as capacity allows (top-k); read the marginal value of more capacity off the same ranking.

**Ignoring behavioural change.** Fraudsters may learn the investigation rule and change their behaviour; or too many investigations may drive honest customers away. *Fix:* review costs and the threshold regularly, and add the customer experience cost to the matrix.

**In short:** the common problems of cost-sensitive learning are unknown costs, uncalibrated probabilities, counting the cost twice, managing observation-specific cost with one threshold, capacity constraints and behavioural change.

## Test yourself

<details><summary>1. A false alarm costs 20 TL, a missed case 380 TL. What is the best threshold?</summary>

$t^{*} = 20/(20 + 380) = 0.05$. Act on every case with a probability above 5%.
</details>

<details><summary>2. If the two errors cost the same, what is the best threshold? What does that tell us about the default 0.5 threshold?</summary>

$t^{*} = 0.5$. The default threshold is best only when errors cost the same and probabilities are calibrated.
</details>

<details><summary>3. A campaign offer costs 10 TL per customer; a customer who accepts leaves 60 TL profit (before the offer cost). At what acceptance probability is sending the offer profitable?</summary>

Expected profit $60p - 10 > 0$, so $p > 1/6 \approx 0.167$. The same follows from the four-cell formula. Sending to someone who won't accept costs $C_{FP} = 10$, sending to nobody $C_{TN} = C_{FN} = 0$, and sending to someone who will accept $C_{TP} = 10 - 60 = -50$ (profit, written as a negative cost): $t^{*} = 10/(10 + 50) = 0.167$.
</details>

<details><summary>4. A wrong automatic decision costs 20 TL, asking a person 4 TL. What are the reject option's thresholds?</summary>

Saying negative has expected cost $20p$, saying positive $20(1-p)$, asking a person 4. If $20p < 4$, i.e. $p < 0.2$: automatically negative. If $20(1-p) < 4$, i.e. $p > 0.8$: automatically positive. Between 0.2 and 0.8, ask a person.
</details>

<details><summary>5. A model was trained with class weights (9 times the weight on positives). Is it right to use its probabilities in a profit calculation?</summary>

No. Weighting shifts the positive class's probabilities upwards; they are no longer calibrated. Either train unweighted and tune the threshold, or calibrate the weighted model's probabilities on separate data.
</details>

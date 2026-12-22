## Why this topic exists

The methods on the earlier anomaly pages use no labels: they infer what is normal from the data itself and flag what departs from it. In many applications, however, there are confirmed past anomalies: transactions investigated and proven to be fraud, machine readings with a logged fault, verified cyber attacks. **Supervised anomaly detection** is the task of using these labelled examples to build a classifier that separates anomalous from normal observations. Technically it is a classification problem, but three features set it apart from ordinary classification: the anomaly class is very rare (often a few in a thousand), the costs of the two errors are very different, and some of tomorrow's anomalies do not appear in today's labels at all.

Three settings are distinguished by the amount of label information. In the **fully supervised** setting both normal and anomalous examples are labelled. In the **semi-supervised** setting only normal examples are known; this is novelty detection, where methods such as [one-class SVM](#anomali-dogrusal) work. In the **positive-unlabelled (PU)** setting only some anomalous examples are labelled, and the rest of the data is a mixture of normal and unlabelled anomalous examples. This page covers the first and third settings.

**In short:** supervised anomaly detection builds a classifier from labelled anomalies; extreme rarity, unequal error costs, new anomaly types and missing labels set it apart from ordinary classification.

## Decision threshold from costs

A classifier gives a fraud probability $p$ for each transaction. The decision is the value of this probability above which an alarm is raised. The expected cost of flagging a transaction is the cost of a wasted check if it is normal; the expected cost of not flagging it is the loss if it is fraud:

$$\underbrace{(1 - p)\,C_{FP}}_{\text{if I raise an alarm}} \quad \text{vs} \quad \underbrace{p\,C_{FN}}_{\text{if I do not}} \quad\Rightarrow\quad \text{raise an alarm if } p > p^{*} = \frac{C_{FP}}{C_{FP} + C_{FN}}$$

**Terms:**
- $p$: the model's predicted probability that this transaction is anomalous; it must be well calibrated ([calibration](#kalibrasyon)).
- $C_{FP}$: the cost of a false alarm; for example, the cost of calling the customer to verify the transaction.
- $C_{FN}$: the cost of a missed anomaly; for example, the average fraud loss.
- $p^{*}$: the threshold that minimises expected cost (Elkan, 2001).

If a false alarm costs 5 TL (calling the customer) and a missed fraud costs 200 TL on average, the threshold is $5/205 = 0.024$: every transaction with a fraud probability above 2.4% is worth checking. The 0.5 threshold assumes the two errors cost the same and, in such a case, misses most frauds. The detailed discussion is on the [cost-sensitive learning](#cost-sensitive) page.

**In short:** the alarm threshold comes from the cost ratio of the two errors; when costs differ a lot, the right threshold is far from 0.5.

## Class weight, resampling and correcting the threshold

Two common ways of dealing with the rare class are giving anomalous examples a weight $w$ in training or resampling the data ([oversampling](#oversampling), [undersampling](#undersampling)). Both do the same thing: they change the class ratio the model sees. The effect on probabilities follows from Bayes' rule. If the prior of the anomaly class is raised $w$-fold, then, when the model learns correctly, the posterior odds also grow $w$-fold:

$$\frac{q(x)}{1 - q(x)} = w\,\frac{p(x)}{1 - p(x)}$$

**Terms:**
- $p(x)$: the probability from a model trained with the true class ratio.
- $q(x)$: the probability from a model trained with weight $w$ on the anomaly class (or with anomalies replicated $w$-fold, or normals cut to a share $1/w$).

This relation has two consequences. First, the weighted model's probabilities are not calibrated; if the true probability is needed, it must be recovered with $p = q/(q + w(1 - q))$ (Dal Pozzolo and colleagues, 2015). Second, weighting and the cost threshold do the same job, and using both **counts the cost twice**. In the weighted model, the right threshold is $p^{*}$ transformed by the weight:

$$q^{*} = \frac{w\,C_{FP}}{w\,C_{FP} + C_{FN}}$$

- $w$: the weight given to the minority (anomaly) class; $C_{FP}$: the cost of a false alarm; $C_{FN}$: the cost of a missed anomaly.
- $q^{*}$: the threshold on the weighted model's probability that minimizes cost.

If $w = C_{FN}/C_{FP}$ is chosen, then $q^{*} = 0.5$; that is, weighting by the cost ratio makes 0.5 the cost-correct threshold. In the experiment below, the unweighted model with $p^{*}$ and the model weighted with $w = 20$ with the corrected threshold give almost the same cost (23,460 and 23,515), but applying the uncorrected $p^{*}$ to the weighted model raises the false alarms from 892 to 5,498.

Boosting methods are used in versions adapted to the rare class. **RUSBoost** randomly undersamples the normal class in each round, **SMOTEBoost** generates synthetic anomalies in each round, and **AdaCost** takes the misclassification cost into account when updating example weights. The `scale_pos_weight` parameter of gradient boosting libraries is the counterpart of $w$ above. Because boosting focuses on hard examples, it is sensitive to label noise: a few mislabelled "fraud" examples can collect most of the weight ([boosting](#boosting)).

**In short:** class weighting and resampling shift the odds $w$-fold; either use a weight and correct the threshold accordingly, or use an unweighted model with the cost threshold, and never apply both without correction.

## Known and new anomaly types

A supervised model only learns to tell apart the anomaly types in its training data. Fraudsters change methods and machines fail in new ways; a type never seen in training can fall on the normal side of the model's decision boundary. This is the main reason why supervised and unsupervised methods are used together rather than in place of each other.

There are two common ways to combine them. **Alarm combination** raises an alarm when either the supervised or the unsupervised model flags; the first catches known types, the second new ones, and the price is that the two models' false alarms add up. **Score as a feature** gives the unsupervised score (for example the [Isolation Forest](#anomali-yuksek-boyut) score) to the supervised model as an extra variable. This can improve detection of known types, but it is not reliable for new types: a high unsupervised score has meaning only in the regions where it appeared together with known types in training, and the model has not learned to weight this score in the region where a new type lives. In the experiment below the catch rate for the new type is 0.14 for the supervised model, 0.10 for the model with the score added as a feature and 0.60 for alarm combination.

The labels themselves are biased. In most systems only investigated transactions get labels, and the investigated transactions were chosen by the previous model. The model never learns types it never flagged; this **feedback loop** is broken by collecting part of the labels from randomly chosen transactions. Labels also arrive late: a card fraud may come to light weeks later through a dispute, so the "normal" labels of the last weeks are not reliable.

**In short:** a supervised model only knows the types it has seen; for new types combine it with an unsupervised model at the alarm level, and take selection bias and delay in the labels into account.

## Learning from positive and unlabelled data

**PU learning (positive-unlabelled learning)** is the task of building a classifier when only some positive examples are labelled and the rest of the data is a mixture of normal and unlabelled positive examples. This is the case when only the frauds that were reported are known, or only the faults that were logged are seen. Treating unlabelled data directly as "normal" teaches the model that unlabelled anomalies are normal.

Elkan and Noto (2008) show a simple result under the assumption that labels are chosen at random among positives. Let $s$ be the "labelled?" indicator and $y$ the true class. Since every labelled example is positive and all positives are labelled with the same probability $c$:

$$P(s = 1 \mid x) = P(s = 1 \mid y = 1)\,P(y = 1 \mid x) = c\,P(y = 1 \mid x)$$

**Terms:**
- $s$: whether the example is labelled; only positives can be labelled.
- $c = P(s = 1 \mid y = 1)$: the probability that a positive is labelled; the labelling rate.
- The "labels selected at random" assumption: which positive gets labelled does not depend on $x$. In a system where only large frauds are reported, this assumption breaks.

Two consequences follow. A classifier trained to answer "labelled?" estimates $c$ times the true probability, so its ranking (and AUC) is the same as the true classifier's; only its probabilities are $c$ times smaller. $c$ is estimated as this classifier's mean probability on the labelled examples of a held-out part of the data; the estimate is accurate when positives are well separated from normal data, and underestimates $c$ when the classes overlap a lot. The corrected probability is $P(s=1\mid x)/c$, and the cost threshold should be applied to it.

**In short:** if only part of the positives is labelled, the "labelled?" classifier gives $c$ times the true probability; the ranking is unchanged, and the probabilities are corrected by dividing by $c$.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Fixing imbalance | Some sources treat resampling as the default fix; Elkan and later work show that the right threshold is often enough | Start with a calibrated model and the cost threshold; use resampling only if it improves the model |
| Weight and threshold | Some accounts recommend class weights and the cost threshold separately | They do the same job; if used together, correct the threshold for $w$ |
| Supervised or unsupervised? | It is often said that a supervised model always wins when labels exist; the anomaly literature recommends unsupervised methods for new types | Use a supervised model for known types and an unsupervised one for new types, and combine the alarms |
| Estimating $c$ in PU learning | There are different estimators, such as the Elkan–Noto mean and the maximum probability; all rely on the classes being separable | Estimate $c$ in several ways and compare; remember the ranking does not depend on $c$ |
| Evaluation | Some sources recommend ROC AUC, others PR AUC | For an extremely rare class, look at the PR curve and cost ([ROC and PR](#roc-pr)) |

**In short:** whether resampling is needed, how weight relates to threshold, the roles of supervised and unsupervised models and the estimation of $c$ in PU learning vary across sources.

## Simulation: weight, threshold and a new type

The simulation shows card transactions with two variables. The supervised model (linear logistic regression) is trained on normal transactions and the known fraud type; the unsupervised model knows only the distribution of normal transactions. Optionally, the test data also contains a new type.

<!-- sim -->

A few things worth trying:

- **No new type, threshold 0.5 vs cost threshold:** with a cost ratio of 20, the 0.5 threshold raises no false alarms but misses 1–2 of the 12 known frauds. The cost threshold (0.048) catches all 12 but raises 11–19 false alarms; since each missed fraud is worth 20 false alarms, the total cost falls.
- **Raise the weight to 20:** with the corrected threshold rule the threshold rises to 0.5 and false alarms drop to 1–2. Switching to the uncorrected rule, the same model raises 33–35 false alarms: the cost has been counted twice.
- **Supervised model with a new type:** it catches all 12 of the known type but none of the new type; the linear boundary has only learned to separate the known type.
- **Unsupervised and hybrid:** the unsupervised model catches all 12 of the new type. The hybrid method catches both types; its false alarms are almost the same as the supervised model's (11–19), because the unsupervised model's threshold flags very few normal transactions.

**In short:** the cost threshold is far better than 0.5 for rare, expensive errors and must be corrected when used with a weight; the supervised model misses new types, and combining it with an unsupervised model closes this gap.

## In Python

We ran three experiments: the effect of threshold and class weight on cost in card transactions with a 1% fraud rate; supervised, unsupervised and hybrid methods facing a new fraud type absent from training; and a PU learning case where only 30% of frauds are labelled.

```python
import numpy as np, pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier, IsolationForest
from sklearn.metrics import roc_auc_score

# Card transactions: 6 features, 1% known fraud (type A); the test set also has a new type (B)
def transactions(n, r, rate_a=0.01, rate_b=0.0, strength=1.0):
    X = r.normal(size=(n, 6)); y = np.zeros(n, int)
    a = r.random(n) < rate_a; X[a, 0] += 2.5 * strength; X[a, 1] += 1.5 * strength; y[a] = 1  # type A: high amount, night
    b = (~a) & (r.random(n) < rate_b); X[b, 4] -= 3.5; X[b, 5] += 3.0; y[b] = 2   # type B: in other variables
    return X, y
r = np.random.default_rng(0)
Xtr, ytr = transactions(20000, r); Xte, yte = transactions(20000, r, 0.01, 0.005)
C_FP, C_FN = 5, 200                      # false alarm: calling the customer; missed fraud: average loss

def evaluate(name, alarm):
    a, b, n = yte == 1, yte == 2, yte == 0
    cost = C_FP * (alarm & n).sum() + C_FN * ((~alarm) & (a | b)).sum()
    return [name, f"{alarm[a].mean():.2f}", f"{alarm[b].mean():.2f}", int((alarm & n).sum()), f"{cost:,}"]

# 1) Threshold and class weight (logistic regression)
p_star = C_FP / (C_FP + C_FN); w = 20
lr = LogisticRegression(max_iter=1000).fit(Xtr, ytr)
lrw = LogisticRegression(max_iter=1000, class_weight={0: 1, 1: w}).fit(Xtr, ytr)
p, pw = lr.predict_proba(Xte)[:, 1], lrw.predict_proba(Xte)[:, 1]
rows = [evaluate("threshold 0.5", p >= 0.5), evaluate(f"cost threshold p* = {p_star:.3f}", p >= p_star),
         evaluate("w = 20, threshold 0.5", pw >= 0.5),
         evaluate(f"w = 20, corrected threshold {w * C_FP / (w * C_FP + C_FN):.3f}", pw >= w * C_FP / (w * C_FP + C_FN)),
         evaluate("w = 20, uncorrected p*", pw >= p_star)]
print(f"1) Logistic regression, C_FP = {C_FP}, C_FN = {C_FN}")
print(pd.DataFrame(rows, columns=["rule", "A caught", "B caught", "false alarms", "cost"]).to_string(index=False))

# 2) Supervised, unsupervised and hybrid: new type B
gbm = HistGradientBoostingClassifier(random_state=0).fit(Xtr, ytr)
iso = IsolationForest(n_estimators=300, random_state=0).fit(Xtr[ytr == 0])
s_iso_tr, s_iso_te = -iso.score_samples(Xtr), -iso.score_samples(Xte)
gbm_h = HistGradientBoostingClassifier(random_state=0).fit(np.c_[Xtr, s_iso_tr], ytr)
pg, ph = gbm.predict_proba(Xte)[:, 1], gbm_h.predict_proba(np.c_[Xte, s_iso_te])[:, 1]
thr_iso = np.quantile(-iso.score_samples(Xtr[ytr == 0]), 0.99)
rows = [evaluate("supervised (GBM)", pg >= p_star), evaluate("unsupervised (Isolation Forest, 1%)", s_iso_te >= thr_iso),
         evaluate("GBM + Isolation Forest score as feature", ph >= p_star),
         evaluate("GBM or Isolation Forest alarm", (pg >= p_star) | (s_iso_te >= thr_iso))]
print("\n2) New fraud type B (absent in training)")
print(pd.DataFrame(rows, columns=["method", "A caught", "B caught", "false alarms", "cost"]).to_string(index=False))

# 3) Unlabelled positives (PU learning): only 30% of frauds are labelled; A is more distinct here
Xtr, ytr = transactions(20000, r, 0.02, strength=2.0); Xte, yte = transactions(20000, r, 0.02, strength=2.0)
s = ((ytr == 1) & (r.random(len(ytr)) < 0.3)).astype(int)        # labelled?
half = len(Xtr) // 2
g = LogisticRegression(max_iter=1000).fit(Xtr[:half], s[:half])  # "labelled?" classifier
c = g.predict_proba(Xtr[half:][s[half:] == 1])[:, 1].mean()       # Elkan and Noto: c = P(labelled | positive)
ps = g.predict_proba(Xte)[:, 1]; pu = np.clip(ps / c, 0, 1)
a = yte == 1
print(f"\n3) PU learning: estimated c = {c:.2f} (true 0.30)")
print(pd.DataFrame([["labelled? probability", f"{roc_auc_score(a, ps):.3f}", f"{ps[a].mean():.3f}", f"{(ps >= p_star)[a].mean():.2f}"],
                    ["probability corrected by c", f"{roc_auc_score(a, pu):.3f}", f"{pu[a].mean():.3f}", f"{(pu >= p_star)[a].mean():.2f}"]],
                   columns=["score", "AUC (A)", "mean probability on A", "A caught (p*)"]).to_string(index=False))
```

Output:

```
1) Logistic regression, C_FP = 5, C_FN = 200
                             rule A caught B caught  false alarms   cost
                    threshold 0.5     0.47     0.01            24 39,920
        cost threshold p* = 0.024     0.90     0.12           892 23,460
            w = 20, threshold 0.5     0.82     0.05           497 26,485
w = 20, corrected threshold 0.333     0.91     0.10           903 23,515
           w = 20, uncorrected p*     0.99     0.39          5498 38,090

2) New fraud type B (absent in training)
                                 method A caught B caught  false alarms   cost
                       supervised (GBM)     0.78     0.14           600 27,000
    unsupervised (Isolation Forest, 1%)     0.28     0.58           170 39,650
GBM + Isolation Forest score as feature     0.74     0.10           504 29,320
          GBM or Isolation Forest alarm     0.79     0.60           738 19,890

3) PU learning: estimated c = 0.27 (true 0.30)
                     score AUC (A) mean probability on A A caught (p*)
     labelled? probability   1.000                 0.233          0.98
probability corrected by c   1.000                 0.671          1.00
```

What the results show:

- **Threshold:** the 0.5 threshold raises only 24 false alarms but misses more than half of the frauds (A caught 0.47), and the cost is 39,920. With the cost threshold $p^{*} = 0.024$, the catch rate rises to 0.90, false alarms become 892 and the cost falls to 23,460.
- **Weight:** the corrected threshold of the model weighted with $w = 20$ is 0.333, and its cost (23,515) is very close to that of the unweighted model with $p^{*}$. Applying the uncorrected $p^{*}$ to the same model raises false alarms to 5,498 and the cost to 38,090.
- **New type:** the supervised GBM catches 78% of the known type but only 14% of the new one. Isolation Forest catches 58% of the new type but only 28% of the known one. Adding the Isolation Forest score to GBM as a feature does not help with the new type (10%). Combining the two models' alarms catches both types (79% and 60%) and gives the lowest cost (19,890).
- **PU learning:** the labelling rate $c$ is estimated at 0.27 (true 0.30). The "labelled?" classifier has AUC 1.000, so its ranking is perfect, but its mean probability on frauds is 0.233. Dividing by $c$ raises it to 0.671, and the catch rate at the cost threshold rises from 0.98 to 1.00.

**In short:** the right threshold makes a bigger difference than resampling, weight and threshold must be corrected together, new types need alarm combination, and in the PU setting the ranking is preserved but probabilities must be corrected.

## Common problems and how to solve them

**The model is 99% accurate but catches almost no fraud.** If the anomaly class is 1%, a model that calls everything "normal" is also 99% accurate. Look at recall, precision, the PR curve and total cost instead of accuracy; choose the threshold from the cost ratio.

**There are too many false alarms after class weighting or SMOTE.** The cost may have been counted twice. Correct the threshold of the weighted or resampled model with $q^{*} = wC_{FP}/(wC_{FP} + C_{FN})$, or map the probabilities back to the true ratio.

**The model catches last month's frauds but misses this month's new method.** A supervised model only knows the types it has seen. Add an unsupervised model at the alarm level, retrain as the new type gets labelled, and monitor performance separately by type.

**Labels come only from investigated transactions.** There is selection bias and a feedback loop. Each period, have a small random sample investigated independently of the model, and weight the labels using this sample.

**Unlabelled data actually contains unlabelled anomalies.** Treating unlabelled examples as normal misleads the model. Use PU learning: correct the "labelled?" classifier's probability by $c$, and question how well the random-labelling assumption holds.

**Labels arrive late.** The "normal" labels of the latest period are not final yet. Cut the training data with a lag that lets labels mature, or treat the latest examples as unlabelled.

**In short:** look at cost, not accuracy; correct weight and threshold together; add an unsupervised model for new types; account for selection bias and delay in labels; use PU learning when labels are missing.

## Test yourself

<details><summary>1. If a false alarm costs 10 TL and a missed fraud 490 TL, what is the alarm threshold?</summary>

$p^{*} = 10/(10 + 490) = 0.02$. Every transaction with a fraud probability above 2% should be flagged.
</details>

<details><summary>2. A model was trained with weight $w = 10$ on the anomaly class. For a transaction the weighted model's probability is $q = 0.5$. Roughly what is the true probability?</summary>

The odds have grown 10-fold: the weighted odds are 1, the true odds 1/10. $p = 0.1/1.1 \approx 0.091$. By the formula, $p = q/(q + w(1 - q)) = 0.5/(0.5 + 5) \approx 0.091$.
</details>

<details><summary>3. If the class weight is chosen as $w = C_{FN}/C_{FP}$, which threshold is cost-correct for the weighted model? Why?</summary>

0.5. The corrected threshold is $q^{*} = wC_{FP}/(wC_{FP} + C_{FN})$; with $wC_{FP} = C_{FN}$ it becomes $1/2$. The weighting has already built the cost ratio into the model.
</details>

<details><summary>4. Why does adding the Isolation Forest score as a feature to a supervised model not guarantee catching new fraud types?</summary>

The supervised model learns the importance of this feature only from the labelled types in training. In the region where the new type lives it has never seen fraud together with a high unsupervised score, so it may ignore the score there. Combining the two models' alarms separately is more reliable for new types.
</details>

<details><summary>5. In PU learning, why is the AUC of the "labelled?" classifier the same as the true classifier's?</summary>

Under random labelling, $P(s=1\mid x) = c\,P(y=1\mid x)$ with constant $c$. Multiplying by a constant does not change the order of the examples; since AUC depends only on the ranking, it stays the same.
</details>

<details><summary>6. At a bank, only transactions flagged by the model and investigated get labels. Why is this a problem?</summary>

The model never sees labels for the types it did not flag and cannot learn them; the new model inherits the old model's blind spots. To break this feedback loop, a random sample independent of the model should also be investigated and labelled.
</details>

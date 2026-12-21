## Why this topic exists

Choosing an anomaly detection method requires measuring how well it works. This measurement is harder than in an ordinary classification problem. Anomalies are very rare, labels are often missing or incomplete, detectors produce a **score** rather than a class, and the output is usually used through a limited review budget rather than a threshold. **Anomaly detection evaluation** is the task of measuring how useful a detector's score ranking is, with the right metrics, the right data split and, if needed, without labels. A badly chosen metric can make a useless detector look good; the two examples on this page show exactly how.

**In short:** evaluating anomaly detection is hard because of the rare class, missing labels and score outputs; the choice of metric changes the conclusion.

## Ranking metrics: precision@k, recall@k, ROC AUC and AP

The detector gives each observation a score, and observations are ranked by score. If an analyst can review k observations a day, what matters is how many of the first k are true anomalies. **precision@k** is the share of true anomalies among the k highest-scoring observations. **recall@k** is the share of all true anomalies caught within these first k. **ROC AUC** is the probability that a randomly chosen anomaly scores higher than a randomly chosen normal observation. **Average Precision (AP)** is the average of the precision values computed at the rank of each true anomaly, and is an estimate of the area under the PR curve:

$$\text{precision@}k = \frac{TP(k)}{k}, \qquad \text{recall@}k = \frac{TP(k)}{P}, \qquad \text{AP} = \frac{1}{P}\sum_{i:\,y_{(i)} = 1} \text{precision@}i$$

**Terms:**
- $TP(k)$: the number of true anomalies (true positives) among the first $k$ observations by score.
- $P$: the total number of true anomalies in the data.
- $y_{(i)}$: the label of the observation at rank $i$; the sum runs only over the ranks where true anomalies sit.

### Worked example: step table

Let ten observations be ranked by score, with the true anomalies at ranks 2 and 5. The table shows what would happen if we reviewed the first k observations at each rank:

| k | Anomaly? | TP(k) | precision@k | recall@k |
|---|---|---|---|---|
| 1 | no | 0 | 0.000 | 0.0 |
| 2 | **yes** | 1 | **0.500** | 0.5 |
| 3 | no | 1 | 0.333 | 0.5 |
| 4 | no | 1 | 0.250 | 0.5 |
| 5 | **yes** | 2 | **0.400** | 1.0 |
| 6–10 | no | 2 | 0.333 → 0.200 | 1.0 |

**AP** is the average of the precision values on the bold rows only: $(0.500 + 0.400)/2 = 0.45$. For **ROC AUC** we compare each anomaly with each normal observation. With 2 anomalies and 8 normals there are 16 pairs. The anomaly at rank 2 beats the 7 normals below it (3, 4, 6, 7, 8, 9, 10). The anomaly at rank 5 beats 5 normals (6–10). The total is $12/16 = 0.75$. For a random ranking, ROC AUC is 0.5 and AP equals the anomaly rate, $2/10 = 0.2$.

### Why ROC AUC misleads on a rare class

The ROC curve plots recall against the false positive rate (FPR). FPR is the number of false alarms divided by **the number of all normal observations**. If normals are very numerous, even thousands of false alarms look like a small FPR. Precision instead divides false alarms by **the number of alarms** and directly answers "how many alarms are real?". ROC AUC does not depend on the anomaly rate; this is an advantage for comparing across datasets, but a drawback for measuring practical usefulness. Davis and Goadrich (2006) and Saito and Rehmsmeier (2015) show that the PR curve is more informative on imbalanced data. In the experiment below, with the same score distributions, as the anomaly rate falls from 20% to 0.2% ROC AUC stays around 0.92 while AP drops from 0.78 to 0.11. Details are on the [ROC and PR curves](#roc-pr) page.

**In short:** with a review budget look at precision@k and recall@k, for overall ranking quality at AP; ROC AUC does not depend on the anomaly rate and makes a detector look better than it is on a rare class.

## Event-based evaluation in time series

In time series, anomalies are often not single points but **ranges**: a fault can last 100 minutes. Point-wise precision and recall count every minute of the range as a separate example. A detector that alarms at the first minute of a range and one that alarms at the last minute get the same score; one that alarms over the whole range gets a much higher score. In practice what matters is noticing the range early.

This is why a protocol called **point-adjust** has spread in the literature (Xu and colleagues, 2018): if there is an alarm at even one point of a range, all points of the range count as found. Kim and colleagues (2022) show that this protocol greatly inflates results. Even random scores get a higher F1 with point-adjust than many published methods, because a random alarm is likely to fall somewhere in a long range. In the experiment below, a random score with 1% alarms gets an F1 of 0.017 point-wise but 0.736 with point-adjust.

Sounder options are these. **Range-based precision and recall** (Tatbul and colleagues, 2018) weight how much of each range is caught and how early. **Event-based recall** counts each range as one event; **detection delay** is the time from the start of the range to the first alarm. The number of false alarms per unit of time should be reported alongside them.

**In short:** in time series anomalies are ranges; point-adjust makes even random scores look good, so range-based metrics, event-based recall and detection delay should be used instead.

## Evaluating without labels

Most applications have no labels. There are still a few routes. **Synthetic anomaly injection** adds anomalies of a known kind to real data and checks whether the detector finds them. This measures only the injected kind: injecting extreme values favours methods that are good at extreme values. **Stability** checks whether the same detector flags the same observations across random seeds, subsamples and parameters; an unstable ranking is not trustworthy. **Excess-Mass and Mass-Volume curves** (Goix, 2016) measure, without labels, how small a volume the score can pack normal data into. **Expert review** is the most reliable route: a small set made of the highest-scoring observations and a random sample is shown to an expert. The random sample makes it possible to estimate the share of anomalies the detector never flagged.

**In short:** without labels, use synthetic anomalies, stability, Excess-Mass/Mass-Volume curves and expert review that includes a random sample; none is enough on its own.

## Benchmarks and experiment design

Labelled benchmark collections such as ODDS and ADBench are used to compare methods. ADBench (Han and colleagues, 2022) compares 30 methods on 57 datasets and shows that no unsupervised method is statistically superior on all of them. The same study finds that even a few labelled examples clearly improve semi-supervised methods. The result depends on the kind of data: on local anomalies LOF stands out, on global anomalies kNN or Isolation Forest, and on dependency-breaking anomalies methods like PCA.

Three mistakes are common in experiment design. The first is **data leakage**: if test anomalies slip into the training data of a model trained for novelty detection, the model learns them as "normal". Conversely, if the threshold or hyperparameters are chosen with test labels, the result is optimistic. The second is **a single run**: randomised methods such as Isolation Forest should be run with several seeds and the mean and spread reported. The third is **label noise**: if labels come only from investigated cases, real anomalies newly found by the detector look like false alarms.

**In short:** in benchmarks no method always wins; avoid data leakage, run with several seeds and question where the labels come from.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Main metric | Most benchmark papers report ROC AUC; Saito and Rehmsmeier and ADBench recommend AP for a rare class | Report both; for practical use look at AP and precision@k |
| Computing AP | scikit-learn computes AP as a step sum; some sources take the area under the PR curve by linear interpolation, which is optimistic | Compare with the same computation |
| Time series F1 | Many studies use point-adjust; Kim and colleagues prove this protocol makes even random scores look good | Report metrics without point-adjust, range-based metrics and detection delay |
| Training and testing | Some benchmarks train the detector on all data and score the same data; others use a clean training set | State clearly which setting is used; do not mix novelty and outlier detection results |
| Label-free measurement | Excess-Mass and Mass-Volume curves are recommended in low dimensions; their reliability in high dimensions is debated | In high dimensions compute them on feature subsets or rely on expert review |

**In short:** the main metric, how AP is computed, time series F1 and the training–testing setting vary across sources; align them when comparing results.

## Simulation: anomaly rate, ROC and PR

In the simulation the detector's quality is set by the score separation (μ), and the anomaly rate is changed separately. The left chart shows the ROC curve, the right one the PR curve.

<!-- sim -->

A few things worth trying:

- **μ = 2, anomaly rate from 20% to 1%:** ROC AUC stays between 0.90 and 0.94, while AP drops from 0.73–0.78 to 0.21–0.29.
- **Anomaly rate 5%, k = 100:** since there are also 100 anomalies, precision@k and recall@k are equal (0.46–0.53).
- **Anomaly rate 0.2%:** there are only 4 anomalies in 2000 observations. ROC AUC looks like 0.93–0.96, but AP is 0.02–0.04 and none of the first 5 alarms is real.
- **μ = 0:** the detector is random. ROC AUC is 0.45–0.52 and AP stays around the anomaly rate (0.05).

**In short:** as the anomaly rate falls, ROC AUC stays the same while AP and precision@k fall; a detector's usefulness is decided by how many of its alarms are real.

## In Python

We ran three experiments: checking the hand-worked ranking example; the effect of the anomaly rate on ROC AUC, AP and precision@m with the same score distributions; and how the point-adjust protocol makes a random score look good in time series.

```python
import numpy as np, pandas as pd
from sklearn.metrics import roc_auc_score, average_precision_score, f1_score

# 1) Hand example: 10 observations ranked by score, 2 true anomalies (ranks 2 and 5)
y = np.array([0, 1, 0, 0, 1, 0, 0, 0, 0, 0]); score = np.arange(10, 0, -1)
k = np.arange(1, 11); tp = np.cumsum(y)
print("1) Ranking table")
print(pd.DataFrame({"rank k": k, "anomaly": y, "TP@k": tp, "precision@k": (tp / k).round(3), "recall@k": (tp / y.sum()).round(2)}).to_string(index=False))
print(f"ROC AUC = {roc_auc_score(y, score):.3f}, Average Precision = {average_precision_score(y, score):.3f}, random AP = {y.mean():.2f}")

# 2) Same detector, different anomaly rates (prevalence): normal N(0,1), anomaly N(2,1) scores
r = np.random.default_rng(0); rows = []
for pi in [0.2, 0.05, 0.01, 0.002]:
    n = 50000; m = int(n * pi)
    s = np.r_[r.normal(0, 1, n - m), r.normal(2, 1, m)]; yy = np.r_[np.zeros(n - m), np.ones(m)]
    top = np.argsort(-s)[:m]
    rows.append([pi, m, f"{roc_auc_score(yy, s):.3f}", f"{average_precision_score(yy, s):.3f}", f"{yy[top].mean():.3f}"])
print("\n2) Same score distributions, different anomaly rate")
print(pd.DataFrame(rows, columns=["anomaly rate", "anomalies", "ROC AUC", "AP (PR AUC)", "precision@m (m = number of anomalies)"]).to_string(index=False))

# 3) Point-adjust in time series: even random scores get a high F1
r = np.random.default_rng(1); T = 20000; lab = np.zeros(T, int)
for st in r.choice(T - 200, 20, replace=False): lab[st:st + 100] = 1     # 20 anomaly ranges of 100 steps each
def point_adjust(pred, lab):
    p = pred.copy(); t = 0
    while t < len(lab):
        if lab[t]:
            e = t
            while e < len(lab) and lab[e]: e += 1
            if p[t:e].any(): p[t:e] = 1                                    # one hit in a range marks the whole range "found"
            t = e
        else: t += 1
    return p
rows = []
for name, sk in [("random score", r.random(T)), ("genuinely informative score", lab * 0.6 + r.random(T))]:
    for q in [0.99, 0.999]:
        pred = (sk > np.quantile(sk, q)).astype(int)
        rows.append([name, f"{(1 - q) * 100:.1f}%", f"{f1_score(lab, pred):.3f}", f"{f1_score(lab, point_adjust(pred, lab)):.3f}"])
print(f"\n3) Effect of point-adjust ({lab.mean():.1%} anomalies, 20 ranges)")
print(pd.DataFrame(rows, columns=["score", "alarm rate", "F1 (point-wise)", "F1 (point-adjust)"]).to_string(index=False))
```

Output:

```
1) Ranking table
 rank k  anomaly  TP@k  precision@k  recall@k
      1        0     0        0.000       0.0
      2        1     1        0.500       0.5
      3        0     1        0.333       0.5
      4        0     1        0.250       0.5
      5        1     2        0.400       1.0
      6        0     2        0.333       1.0
      7        0     2        0.286       1.0
      8        0     2        0.250       1.0
      9        0     2        0.222       1.0
     10        0     2        0.200       1.0
ROC AUC = 0.750, Average Precision = 0.450, random AP = 0.20

2) Same score distributions, different anomaly rate
 anomaly rate  anomalies ROC AUC AP (PR AUC) precision@m (m = number of anomalies)
        0.200      10000   0.920       0.784                                 0.703
        0.050       2500   0.924       0.547                                 0.522
        0.010        500   0.915       0.278                                 0.330
        0.002        100   0.924       0.106                                 0.130

3) Effect of point-adjust (9.7% anomalies, 20 ranges)
                      score alarm rate F1 (point-wise) F1 (point-adjust)
               random score       1.0%           0.017             0.736
               random score       0.1%           0.001             0.186
genuinely informative score       1.0%           0.188             1.000
genuinely informative score       0.1%           0.020             0.885
```

What the results show:

- **Hand example:** the library computes ROC AUC as 0.750 and AP as 0.450; both match the step table.
- **Anomaly rate:** at all four rates ROC AUC is between 0.915 and 0.924. AP is 0.784 at 20%, 0.547 at 5%, 0.278 at 1% and 0.106 at 0.2%. When as many alarms as there are anomalies are reviewed, the real share (precision@m) falls from 0.703 to 0.130. The detector has not changed; what changes is how many of the same detector's alarms are useful.
- **Point-adjust:** a random score with 1% alarms gets a point-wise F1 of 0.017 and 0.736 with point-adjust. A genuinely informative score gets 1.000 with point-adjust. So the protocol largely erases the difference between a random and a good score.

**In short:** the hand calculation and the library agree; ROC AUC is unaffected by the anomaly rate but AP and precision are; point-adjust makes random scores look good.

## Common problems and how to solve them

**ROC AUC is 0.95, but analysts complain that most alarms are empty.** The anomaly rate is very low and ROC AUC does not reflect it. Report AP, precision@k and the number of real alarms within the review budget.

**A time series model is excellent in the paper and mediocre in practice.** The results may have been computed with point-adjust. Recompute F1 without point-adjust, range-based metrics and detection delay; also evaluate a random score with the same protocol and use it as a baseline.

**There are no labels and you do not know which detector to choose.** Have an expert review the top-scoring observations of several detectors plus a random sample; look at how stable the detectors' rankings are and how well they agree with each other.

**Perfect on synthetic anomalies, poor on real data.** The injected anomalies do not resemble real ones. Generate synthetic anomalies with domain knowledge and validate with a small real labelled sample.

**Results change on every run.** The method is randomised or the data is small. Run with several seeds and report the mean and standard deviation; increase the number of trees in Isolation Forest.

**The threshold was chosen on the test data.** The result is optimistic. Choose the threshold and hyperparameters on a separate validation set and use the test set only for the final measurement.

**In short:** use AP and precision@k for a rare class, avoid point-adjust, add a random sample to expert review when there are no labels, run with several seeds and do not choose the threshold on the test set.

## Test yourself

<details><summary>1. There are 10 true anomalies among 1000 observations. What are the expected ROC AUC and AP of a random detector?</summary>

ROC AUC is 0.5, and AP equals the anomaly rate, $10/1000 = 0.01$.
</details>

<details><summary>2. If the true anomalies are at ranks 1, 3 and 4, what is AP?</summary>

The precision values at these ranks are $1/1$, $2/3$ and $3/4$. AP $= (1 + 0.667 + 0.75)/3 \approx 0.806$.
</details>

<details><summary>3. A detector has the same ROC AUC (0.9) on two datasets, but the anomaly rate is 10% in one and 0.1% in the other. In which will a larger share of the alarms be real? Why?</summary>

In the dataset with a 10% anomaly rate. ROC AUC does not depend on the anomaly rate, but precision divides false alarms by the number of alarms. When normal observations are very numerous, the same false positive rate means far more false alarms.
</details>

<details><summary>4. Why does the point-adjust protocol make random scores look good?</summary>

A single hit in a range marks the whole range as found. A random alarm is likely to land somewhere in a long range; at a 1% alarm rate the probability of at least one alarm in a range of 100 steps is $1 - 0.99^{100} \approx 0.63$.
</details>

<details><summary>5. When evaluating a detector without labels, why is a random sample added to the expert review?</summary>

If only the top-scoring observations are reviewed, precision is measured but the anomalies the detector never flagged are not seen. The random sample makes it possible to estimate the anomaly rate among low-scoring observations, that is, the ones missed.
</details>

<details><summary>6. What happens if test anomalies slip into the training data of a novelty detection model?</summary>

The model learns those anomalies as part of normal data and gives them low scores; the test result gets worse and the method's real success cannot be measured. The training set must be kept clean, or contamination must be modelled explicitly.
</details>

## Why does this topic exist?

A weather app says "70% chance of rain tomorrow". For that statement to mean something, if we look at all the days the app said "70%", it should have rained on about 70% of them. If it rained on 40%, the app is overconfident; if on 95%, it is timid. Either way the number "70%" misleads, however well the app tells rainy days from dry ones.

The definition in the notes says it in one sentence: when a **calibrated** model says "70%", 70% of that group really turn out positive. The AUC we saw on the [ROC page](#roc-pr) is a **ranking** measure and doesn't see this at all: even if we halved every probability, AUC would stay the same. If the probabilities are used only for ranking, that doesn't matter. But if a probability is to be multiplied by money, by a capacity or by another probability, the probability itself has to be right.

> **In real life:** an insurer predicts each policy's probability of a claim next year and sets the premium as "probability × expected claim amount + costs". The model ranks very well (AUC 0.82) but systematically exaggerates the probabilities of high-risk customers. The result: these customers are offered premiums that are too high and leave for competitors. When the team calibrates the probabilities on separate data, the ranking doesn't change but the premiums move closer to the real risk.

**In short:** a calibrated model's probabilities match observed frequencies; AUC doesn't measure this, so calibration must be checked separately whenever a probability is used inside a decision.

## The reliability diagram

The easiest way to see calibration is the **reliability diagram** (calibration curve). Predictions are grouped (binned) by their probability; for each bin, the average probability the model stated goes on the horizontal axis and the share of positives observed in that bin on the vertical axis. A perfectly calibrated model lies on the diagonal.

- In an **overconfident** model the curve is below the diagonal at high probabilities and above it at low ones: when the model says "90%" the event happens less often, when it says "5%" more often. The model pushes probabilities towards 0 and 1 too hard.
- In an **underconfident** (timid) model it is the other way round: the curve is below the diagonal at low probabilities and above it at high ones. The model squeezes probabilities towards the middle, 0.5.
- A curve lying entirely on one side of the diagonal is a systematic **shift**: the model always states probabilities too high or too low.

The figure in the notes shows a model's reliability diagram:

![Calibration](gorseller/17_kalibrasyon.png)

**In which direction do models go wrong?** Sources and experiments show the same patterns again and again. **Naive Bayes** treats features as independent; because it counts the evidence of correlated features twice, it piles probabilities at 0 and 1 and is overconfident. **Random forest** computes probability from the trees' votes; a few dissenting trees mean it rarely reaches 0 or 1, so it is usually slightly timid. **SVM** and **boosting** scores aren't designed as probabilities and usually need correcting. **Logistic regression** minimizes log loss, so if the model is correctly specified it is usually well calibrated. The comparison by Niculescu-Mizil and Caruana (2005) is the classic source for these patterns. For deep neural networks, Guo et al. (2017) showed that modern networks become overconfident as their accuracy rises.

**In short:** the reliability diagram compares stated probability with observed frequency bin by bin; departures from the diagonal show overconfidence, timidity or a systematic shift.

## The Brier score, ECE and MCE

The formulas from the notes:

$$\text{Brier} = \frac{1}{n}\sum_{i=1}^{n}(p_i - y_i)^2 \qquad \text{ECE} = \sum_{m=1}^{M}\frac{|B_m|}{n}\,\big|\text{acc}(B_m) - \text{conf}(B_m)\big|$$

**Terms:**
- $p_i$: the positive-class probability the model gives observation $i$; between 0 and 1.
- $y_i$: the actual outcome; 1 if positive, 0 if negative.
- $n$: the number of observations.
- Brier score: the mean squared difference between the predicted probability and the outcome; between 0 and 1, lower is better. It is a "mean squared error" for probabilities.
- $M$: the number of bins; $B_m$: the observations in bin $m$, $|B_m|$ their number.
- $\text{conf}(B_m)$: the average predicted probability in the bin (the model's "confidence"); $\text{acc}(B_m)$: the observed share of positives in the bin. The notes name these "confidence" and "accuracy" in classification language; in a two-class problem the second is the share of positives in the bin.
- ECE (expected calibration error): the average of the bins' gaps, weighted by bin size. **MCE** (maximum calibration error) takes the largest gap; it shows the worst region.

**Hand example: late orders.** A food delivery app predicts a "probability of arriving late" for each of 10 orders. The model uses only three values: 0.8 for 4 orders, 0.5 for 2 orders, 0.2 for 4 orders. In reality, 3 of the 4 orders given 0.8, 1 of the 2 given 0.5 and 1 of the 4 given 0.2 were late.

- **Brier:** in the 0.8 group, the 3 late orders contribute $(0.8 - 1)^2 = 0.04$ each and the 1 on-time order $(0.8 - 0)^2 = 0.64$: 0.76 in total. In the 0.5 group each of the two orders contributes 0.25: 0.50 in total. The 0.2 group mirrors the 0.8 group: 0.76 in total. Brier $= (0.76 + 0.50 + 0.76)/10 = 0.202$.
- **ECE:** in bin 0.8 the stated value is 0.80 and the observed 0.75: gap 0.05, weight 4/10. In bin 0.5 the gap is 0. In bin 0.2 the stated value is 0.20 and the observed 0.25: gap 0.05, weight 4/10. ECE $= 0.4 \times 0.05 + 0.4 \times 0.05 = 0.04$. MCE $= 0.05$.

**The three parts of the Brier score.** Murphy (1973; the meteorologist Allan Murphy) split the Brier score into three meaningful parts:

$$\text{Brier} = \underbrace{\sum_k \frac{n_k}{n}(f_k - \bar o_k)^2}_{\text{reliability (calibration)}} - \underbrace{\sum_k \frac{n_k}{n}(\bar o_k - \bar o)^2}_{\text{resolution (discrimination)}} + \underbrace{\bar o(1 - \bar o)}_{\text{uncertainty}}$$

**Terms:**
- $k$: the distinct probability values (or bins) the model uses; $n_k$ the number of observations with that value.
- $f_k$: the probability stated for that group; $\bar o_k$: the observed share of positives in it; $\bar o$: the share of positives in the whole data (the base rate).
- The **reliability** term is the calibration error: smaller is better. The **resolution** term is how far the groups' observed rates are from the base rate, i.e. the model's power to separate events: larger is better, and it is subtracted from the Brier score. **Uncertainty** depends only on the data: it is independent of the model.

In the hand example the base rate is $\bar o = 5/10 = 0.5$. Reliability $= 0.4 \times 0.05^2 + 0.2 \times 0 + 0.4 \times 0.05^2 = 0.002$; resolution $= 0.4 \times 0.25^2 + 0 + 0.4 \times 0.25^2 = 0.05$; uncertainty $= 0.25$. In total $0.002 - 0.05 + 0.25 = 0.202$, the Brier score itself. A "climatological" forecast that tells every order the base rate (0.5) would score a Brier of 0.25: its calibration is perfect, but it has no resolution at all. The **Brier skill score** $1 - 0.202/0.25 = 0.19$ says the model is 19% better than this simple forecast.

The decomposition shows an important lesson: calibration alone isn't enough. A model that tells every customer the base rate is perfectly calibrated but useless; a good model must be both calibrated (small reliability term) and discriminating (large resolution term).

**In short:** the Brier score is the squared error of probabilities and splits into reliability, resolution and uncertainty; ECE and MCE measure only calibration error; a good model must be both calibrated and discriminating.

## Simulation: overconfidence, shift and correction

<!-- sim -->

**How to read the chart:** on the left reliability diagram, the horizontal axis is the probability the model states and the vertical axis the frequency observed in that bin. The dashed grey diagonal is perfect calibration. The blue dots are the values of 10 equal-width bins (a bigger dot means more observations in the bin); the red vertical lines are each bin's calibration error. The right chart shows the distribution of the model's probabilities: which probabilities are stated how often. The tiles show ECE and MCE (MCE over bins with at least 20 observations), the Brier score (with the best Brier achievable using the true probabilities next to it), the log loss and the AUC.

With the defaults (overconfidence 2), when the model says "90%" the observed frequency is about 75%; ECE is 0.107 and the Brier score 0.1702 (it would be 0.1573 with the true probabilities). The AUC is 0.811 and stays the same however much you change the overconfidence or the shift. Setting overconfidence to 1 lowers ECE to 0.027; it isn't exactly zero because of chance in 3,000 observations. Choosing "Platt scaling", a correction learned on a separate set of 3,000 observations brings ECE down to 0.026 and the Brier score to 0.1574. Lowering the number of observations to 200 gives even a calibrated model an ECE of 0.097: with a small sample the reliability diagram is noisy.

## How are probabilities corrected?

The two methods in the notes:

| Method | Property |
|---|---|
| Platt scaling | Fits a sigmoid to the score, good with little data |
| Isotonic regression | Non-parametric, monotone. Needs more data |

**Platt scaling** (Platt, 1999) is a one-variable logistic regression that takes the model's score $s$ as input: $p_{\text{new}} = 1/(1 + e^{-(A s + B)})$. With only two parameters it is learned stably even from little data; but it can only correct "S"-shaped distortions. The distortion in the simulation has exactly that shape, so Platt corrected it almost perfectly. The score is usually the logit of the model's probability or an SVM's decision function.

**Isotonic regression** learns any **monotonically increasing step function** that turns the score into a probability: its only condition is that probability doesn't fall as the score rises. It is flexible and can correct any shape of distortion; but with many parameters it overfits small data. Niculescu-Mizil and Caruana found that below a few thousand calibration observations Platt usually does better, and above that isotonic.

**What the two have in common:** both are monotone, so they don't change the ranking; AUC stays the same (tiny differences can arise when the average of several cross-validation copies is taken). Other options include **temperature scaling** (dividing a neural network's logits by a single number; a one-parameter version of Platt), **beta calibration** and **histogram binning**.

**Where is calibration done?** The notes warn about this explicitly: don't calibrate on the data the model was trained on. The model is overconfident on its training data (it gives very high probabilities to the observations it memorized), so a correction learned there is wrong. A separate calibration set or cross-validation is used, and performance is measured on a **third** set. scikit-learn's `CalibratedClassifierCV` does this automatically with folds: in each fold it trains the model on the other folds and calibrates it on this one.

**In short:** Platt scaling is a two-parameter sigmoid correction and is good with little data; isotonic regression is flexible and monotone and needs more data; both preserve the ranking and must be learned on data the model hasn't seen.

## When does calibration matter?

The last sentence of the notes sums it up: in work where you multiply a probability by money (expected loss, expected revenue), calibration matters as much as AUC. Concrete cases:

- **Expected value calculations:** insurance premiums, credit loss provisions (probability × loan amount × loss rate), a campaign's expected return.
- **Choosing a threshold by cost:** the formula $t^* = C_{FP}/(C_{FP}+C_{FN})$ on the [cost-sensitive learning](#cost-sensitive) page holds if the probabilities are calibrated.
- **Combining probabilities:** probabilities used in [soft voting](#stacking) or as inputs to another model.
- **Probabilities shown to people:** if a doctor or a customer is told "30% risk", that number has to match reality.
- **Models trained on imbalanced data:** oversampling or class weights shift probabilities; the odds correction shown on the [churn page](#churn), or calibration, is needed.

If only ranking is done (calling the 100 riskiest customers, say), calibration doesn't change the outcome.

## In Python

The code compares three models raw, with Platt scaling and with isotonic regression on synthetic flight delay data (30,000 flights, about 25% more than 15 minutes late); then it shows naive Bayes's reliability table before and after correction.

```python
import numpy as np, pandas as pd
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score

def ece(y, p, bins=10):
    """Expected calibration error with equal-width bins."""
    idx = np.minimum((p * bins).astype(int), bins - 1)
    return sum((idx == b).mean() * abs(p[idx == b].mean() - y[idx == b].mean()) for b in range(bins) if (idx == b).any())

# Flight delays: 30,000 flights, about 25% arrive more than 15 minutes late
X, y = make_classification(n_samples=30000, n_features=20, n_informative=6, n_redundant=6, weights=[0.75],
                           class_sep=0.9, random_state=21)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)
models = {
    "naive Bayes": GaussianNB(),
    "random forest": RandomForestClassifier(n_estimators=300, min_samples_leaf=3, random_state=0, n_jobs=-1),
    "logistic": LogisticRegression(max_iter=2000),
}
rows = []
for name, m in models.items():
    for label, est in [("raw", m), ("Platt", CalibratedClassifierCV(m, method="sigmoid", cv=5)),
                       ("isotonic", CalibratedClassifierCV(m, method="isotonic", cv=5))]:
        p = est.fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
        rows.append(dict(model=name, calibration=label, AUC=roc_auc_score(y_te, p), Brier=brier_score_loss(y_te, p),
                         log_loss=log_loss(y_te, p), ECE=ece(y_te, p)))
print(pd.DataFrame(rows).round(4).to_string(index=False))

# Reliability table for naive Bayes before and after isotonic calibration
for label, est in [("raw", GaussianNB()), ("isotonic", CalibratedClassifierCV(GaussianNB(), method="isotonic", cv=5))]:
    p = est.fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
    frac, mean = calibration_curve(y_te, p, n_bins=5, strategy="quantile")
    print(label, "predicted:", mean.round(3), "observed:", frac.round(3))
print("base rate in test:", round(y_te.mean(), 3), "| Brier of always predicting it:", round(brier_score_loss(y_te, np.full(len(y_te), y_te.mean())), 4))
```

Output:

```
        model calibration    AUC  Brier  log_loss    ECE
  naive Bayes         raw 0.8526 0.1488    0.5450 0.1106
  naive Bayes       Platt 0.8528 0.1336    0.4234 0.0550
  naive Bayes    isotonic 0.8525 0.1271    0.3947 0.0100
random forest         raw 0.9783 0.0468    0.1706 0.0417
random forest       Platt 0.9774 0.0444    0.1564 0.0069
random forest    isotonic 0.9773 0.0442    0.1573 0.0040
     logistic         raw 0.8705 0.1187    0.3760 0.0107
     logistic       Platt 0.8705 0.1187    0.3760 0.0113
     logistic    isotonic 0.8704 0.1186    0.3824 0.0070
raw predicted: [0.001 0.008 0.048 0.359 0.93 ] observed: [0.014 0.068 0.161 0.346 0.672]
isotonic predicted: [0.012 0.069 0.164 0.347 0.682] observed: [0.014 0.068 0.175 0.352 0.676]
base rate in test: 0.252 | Brier of always predicting it: 0.1886
```

How to read the output: the three models behave as expected. **Naive Bayes** is very overconfident: it gives the riskiest 20% an average probability of 0.93, but only 67% of that group is delayed; it tells the lowest group 0.001, while 1.4% of them are actually delayed. Isotonic calibration cuts ECE from 0.111 to 0.010 and log loss from 0.545 to 0.395; Platt's correction does less (ECE 0.055), because naive Bayes's distortion isn't a simple "S" shape. **Random forest** is slightly timid; both methods bring its ECE from 0.042 down to between 0.004 and 0.007. **Logistic regression** is already calibrated (ECE 0.011); correction gains nothing, and isotonic even worsens the log loss slightly. AUC is nearly constant for every model; the tiny differences come from `CalibratedClassifierCV` averaging five copies trained on five folds. The last line gives the Brier score of a forecast that tells every flight the base rate (0.252): 0.1886. Raw naive Bayes (0.1488) is only 21% better than this simple forecast; its calibrated version (0.1271) is 33% better.

## Common problems and how to fix them

**Calibrating on the training data.** The model is overconfident on its training data; a correction learned there is wrong on new data. *Fix:* a separate calibration set or cross-validation with `CalibratedClassifierCV`; measure performance on a third set.

**Isotonic regression with little data.** The flexible step function learns noise from a few hundred observations. *Fix:* Platt or temperature scaling for little data; a few thousand observations for isotonic.

**Reporting ECE alone.** ECE depends on the number and style of bins, and a useless model that tells everyone the base rate can score ECE = 0. *Fix:* give ECE together with the Brier score or log loss and a discrimination measure (AUC); check with equal-count (quantile) bins too.

**Reading too much into a reliability diagram from a small sample.** In the simulation even a calibrated model had ECE 0.097 with 200 observations. *Fix:* show the counts in each bin and draw confidence bands with the bootstrap.

**Forgetting that rebalancing shifts probabilities.** Oversampling and class weights raise the positive class's probability. *Fix:* calibrate on data that keeps the real class shares, or apply a prior correction ([imbalanced data](#dengesiz-veri)).

**Calibration breaking when the distribution shifts.** If the base rate or the customer profile changes, a model calibrated yesterday may not be today. *Fix:* regularly monitor the average predicted probability against the observed rate in production; if needed relearn only the calibration layer.

**Looking only at the top probability in multiclass problems.** A "confidence" diagram checks only the chosen class's probability; the other classes' probabilities may be off. *Fix:* per-class reliability diagrams, the multiclass Brier score or log loss.

**In short:** the common calibration mistakes are calibrating on training data, using isotonic with little data, reporting ECE alone, over-reading small samples, forgetting the effect of rebalancing and distribution shift, and looking only at the top probability in multiclass problems.

## Test yourself

<details><summary>1. A model tells 200 customers "10% risk" and 50 of them default. How is the model doing in this group?</summary>

The observed rate is 25% and the stated one 10%: the model understates the risk in this group. On the reliability diagram this point is above the diagonal.
</details>

<details><summary>2. If we apply a transformation that pulls every probability halfway towards 0.5, how do AUC and Brier change?</summary>

AUC doesn't change, because the transformation is monotone and the ranking stays the same. If the model was already calibrated, Brier gets worse, because the probabilities move away from the observed frequencies.
</details>

<details><summary>3. Three forecasts: 0.9 (outcome 1), 0.6 (outcome 0), 0.2 (outcome 0). What is the Brier score?</summary>

$(0.1^2 + 0.6^2 + 0.2^2)/3 = (0.01 + 0.36 + 0.04)/3 = 0.137$.
</details>

<details><summary>4. On data with a 10% base rate, what are the ECE and Brier of a model that says 0.10 for every observation? Is it a good model?</summary>

ECE is 0 (a single bin, stated 0.10, observed 0.10). Brier $= 0.1 \times 0.9 = 0.09$, the uncertainty term itself. The model is perfectly calibrated but has no resolution at all; it separates nobody from anybody and is useless.
</details>

<details><summary>5. You have a calibration set of 500 observations. Platt or isotonic?</summary>

Platt. With two parameters it is learned stably from 500 observations; isotonic regression may learn noise from so little data.
</details>

<details><summary>6. Why doesn't AUC change after calibration?</summary>

Platt and isotonic regression are monotonically increasing transformations: if one observation's score is larger than another's, it stays larger (or equal) after the transformation. AUC looks only at the ranking, so it stays the same.
</details>

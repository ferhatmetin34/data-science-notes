## Why does this matter?

Machine learning models now decide, or help decide, who gets a loan, who gets called for a job interview, and who gets which treatment. Because a model is "just math", it is often assumed to be neutral. But a model learns from past human decisions and from incomplete or skewed data. It can learn past injustices and repeat them faster and at a larger scale.

This topic answers three questions:

1. **Where does bias come from?** From every step, from data collection to deployment.
2. **How is "fair" measured?** There are several definitions, and they often cannot all hold at once.
3. **How is it fixed?** Before, during or after model training.

When this page says "group", it means features called **protected attributes**, such as gender, age, ethnicity or disability. Laws usually forbid discrimination based on them.

> **In real life:** A hiring model tested by a large tech company learned from past applications and started giving low scores to CVs containing phrases like "captain of the women's chess club". The model had no "gender" column. The company dropped the model.

## Where does bias come from?

<!-- fig:biassources -->

A short example for each step in the figure:

| Type | What happens? | Example |
|---|---|---|
| **Historical bias** | The data is accurate but the past wasn't fair | If most managers in the past were men, "who got promoted?" data favours men |
| **Representation bias** | A group is scarce in the data | A face recognition model trained mostly on photos of light-skinned people |
| **Measurement bias** | What is measured is a poor stand-in for what is wanted | Using "past health spending" instead of "health need" |
| **Aggregation bias** | One model for everyone, but groups differ | The same medical cut-off for everyone |
| **Evaluation bias** | The test set doesn't represent everyone | Average accuracy 95%, 70% on a small group |
| **Feedback loop** | Decisions change future data | More police sent to an area means more crime recorded there |

**Why is "if I delete the gender column the model will be fair" wrong?** This is called *fairness through unawareness*, and it usually fails. Other columns can stand in for the protected attribute. These are called **proxies**:

- In many cities, postcode is strongly linked to ethnicity.
- "Which clubs are you a member of?" or "which school did you graduate from?" can give away gender.
- Shopping history can predict age or pregnancy.

Also, if the protected attribute is deleted, it becomes harder to **measure** how the model treats groups. So it is usually kept out of the model but stored for evaluation.

## How is "fair" measured? A hand-worked example

A bank evaluates loan applications with a model. Each group has 100 applicants:

- **Group A:** 60 people would really repay, 40 would not.
- **Group B:** 40 would repay, 60 would not.

Model results (TP: repays and approved, FN: repays but rejected, FP: doesn't repay but approved, TN: doesn't repay and rejected):

| | TP | FN | FP | TN | Approved |
|---|---|---|---|---|---|
| **Group A** | 48 | 12 | 8 | 32 | 56 |
| **Group B** | 24 | 16 | 6 | 54 | 30 |

Now let's compute the different fairness definitions one by one.

**1. Demographic parity (are approval rates equal?)**

What share of each group was approved?

- A: 56 / 100 = **56%**
- B: 30 / 100 = **30%**

This definition says "the same share of each group should be approved". There is a big gap here.

**Disparate impact and the "80% rule":** the ratio of the two approval rates.

$$\frac{0.30}{0.56} = 0.54$$

Under a rule used in US hiring, a ratio below 0.8 counts as a serious sign of discrimination. 0.54 is far below that line.

**2. Equal opportunity (are people who would repay treated equally?)**

What share of people who would really repay were approved? This is each group's **TPR**:

- A: 48 / 60 = **80%**
- B: 24 / 40 = **60%**

A person who deserves the loan has a lower chance of approval if they are in Group B. By this definition too, the model is not fair.

**3. Equalized odds (are both TPR and FPR equal?)**

On top of equal opportunity, the approval rate of people who won't repay (**FPR**) must also be equal:

- A: 8 / 40 = **20%**
- B: 6 / 60 = **10%**

This definition is even stricter. Here both rates differ.

**4. Predictive parity (are approved people trusted equally?)**

What share of approved people really repay? This is each group's **precision**:

- A: 48 / 56 = **85.7%**
- B: 24 / 30 = **80.0%**

By this definition the gap is small: when the model says "approve", it is right about equally often in both groups.

| Definition | Plain question | Group A | Group B | Result |
|---|---|---|---|---|
| Demographic parity | Does everyone get approved at the same rate? | 56% | 30% | Very different |
| Equal opportunity | Do deserving people get approved at the same rate? | 80% | 60% | Different |
| Equalized odds | Do deserving **and** undeserving people get approved at the same rates? | 80% / 20% | 60% / 10% | Different |
| Predictive parity | Is an "approve" equally reliable in both groups? | 85.7% | 80% | Close |

**Which definition is right?** This is not a technical question. In the loan example a bank might choose equal opportunity: "everyone who deserves it should have the same chance." For university admissions, demographic parity might seem more suitable. The decision should be made together with law, business and the people affected.

## They can't all hold at once

The intuition: if the share of people who would really repay differs between groups (here 60% and 40%), even a "perfect" model breaks demographic parity. A perfect model approves 60 people from A and 40 from B.

There is a more surprising result too: if the true rates differ, a model that makes precision and TPR equal in both groups cannot make FPR equal. Let's compute it:

Let TPR = 80% and precision = 80% in both groups.

- **Group A** (60 repay, 40 don't): TP = 60 × 0.8 = 48. If precision is 80%, 20% of approved people don't repay: FP = 48 × 0.2 / 0.8 = **12**. FPR = 12 / 40 = **30%**.
- **Group B** (40 repay, 60 don't): TP = 40 × 0.8 = 32. FP = 32 × 0.2 / 0.8 = **8**. FPR = 8 / 60 = **13%**.

TPR and precision are equal, but the approval rate of people who won't repay is 30% in Group A and 13% in Group B. This is not a bug; it is a consequence of the math. That's why there is no "perfectly fair model". You have to choose which measure comes first.

> **In real life:** A "risk of reoffending" score used in US courts caused a big debate. Journalists showed that Black defendants who would not reoffend were labelled high risk (FPR) about twice as often as white defendants. The company argued that the score was equally accurate in both groups (predictive parity). Each side was right by its own measure. The calculation above shows why both can't hold at the same time.

## Simulation: tuning fairness by moving thresholds

Each dot below is an applicant. You can choose Group B's threshold by three different rules. Watch which measure improves and which one gets worse.

<!-- sim:fairlab -->

## Individual and counterfactual fairness

All the measures above are **group fairness** measures: they compare group averages. Two complementary ideas:

- **Individual fairness:** two similar people should get similar outcomes. Example: if two applicants have the same income, debt and repayment history, and one is approved while the other is rejected, that is not fair. The hard part is defining "similar".
- **Counterfactual fairness:** "If only this person's gender were different, would the decision change?" If it would, the model is not fair. A practical test: change only the gender, and features tied to it, in an application and see how much the model's score moves.

**Intersectionality:** a model can look fair for women and for Black people separately, yet perform very badly for Black women. So groups should be checked in combination, not just one at a time.

## How is it fixed? (mitigation)

Fixes are applied at three stages:

| Stage | Idea | Example methods |
|---|---|---|
| **Pre-processing** (before training) | Fix the data | Reweighing, more data for the missing group, reviewing labels |
| **In-processing** (during training) | Add a fairness constraint to the model's objective | Training with fairness constraints, adversarial debiasing |
| **Post-processing** (after training) | Adjust the decisions | Different thresholds per group |

**1. Pre-processing: reweighing (hand-worked).** The training data has 200 people:

| | Repays (+) | Doesn't (−) | Total |
|---|---|---|---|
| Group A | 60 | 40 | 100 |
| Group B | 40 | 60 | 100 |
| Total | 100 | 100 | 200 |

In the data, "Group B" and "doesn't repay" show up together too often. The model learns this link. Reweighing gives each cell a weight:

$$w = \frac{\text{group share} \times \text{label share}}{\text{actual share of the cell}}$$

In plain words: weight by how many people the cell would have if group and label were independent.

- A+: (0.5 × 0.5) / 0.30 = **0.83**. 60 people × 0.83 = 50
- A−: (0.5 × 0.5) / 0.20 = **1.25**. 40 people × 1.25 = 50
- B+: (0.5 × 0.5) / 0.20 = **1.25**. 40 people × 1.25 = 50
- B−: (0.5 × 0.5) / 0.30 = **0.83**. 60 people × 0.83 = 50

In the weighted data every cell carries the weight of 50 people. The link between group and label disappears in the model's eyes. The model is trained with these weights (`sample_weight`).

**2. In-processing: constrained training.** The model tries both to reduce error and to keep the gap in the chosen fairness measure (for example the TPR gap) below a limit. In another method, *adversarial debiasing*, a second model tries to predict a person's group from the main model's scores. The main model learns both to predict correctly and to fool this second model.

**3. Post-processing: per-group thresholds.** The model stays the same; only the thresholds differ by group. The "equalize TPRs" option in the simulation does exactly this. It is simple and needs no retraining. But in some countries and sectors, using the protected attribute at decision time can be legally problematic.

**The price:** adding a fairness constraint usually lowers overall accuracy a little. Often the drop is small: for example, accuracy falls from 85% to 84% while the TPR gap shrinks from 20 points to 3. This trade-off should be reported openly.

## In Python

```python
import pandas as pd
from fairlearn.metrics import MetricFrame, selection_rate, true_positive_rate, false_positive_rate
from sklearn.metrics import precision_score

# y_true, y_pred: 0/1; group: "A" / "B"
mf = MetricFrame(
    metrics={"approval": selection_rate, "TPR": true_positive_rate,
             "FPR": false_positive_rate, "precision": precision_score},
    y_true=y_true, y_pred=y_pred, sensitive_features=group)
print(mf.by_group)          # table per group
print(mf.difference())      # largest gap between groups
print(mf.ratio())           # ratio (see the 'approval' column for disparate impact)

# Post-processing: equal opportunity with per-group thresholds
from fairlearn.postprocessing import ThresholdOptimizer
to = ThresholdOptimizer(estimator=model, constraints="true_positive_rate_parity",
                        prefit=True, predict_method="predict_proba")
to.fit(X_train, y_train, sensitive_features=g_train)
y_fair = to.predict(X_test, sensitive_features=g_test)

# In-processing: constrained training
from fairlearn.reductions import ExponentiatedGradient, EqualizedOdds
from sklearn.linear_model import LogisticRegression
mit = ExponentiatedGradient(LogisticRegression(), constraints=EqualizedOdds())
mit.fit(X_train, y_train, sensitive_features=g_train)

# Pre-processing: computing reweighing weights by hand
df = pd.DataFrame({"g": g_train, "y": y_train})
p_g = df.g.value_counts(normalize=True); p_y = df.y.value_counts(normalize=True)
p_gy = df.groupby(["g", "y"]).size() / len(df)
w = df.apply(lambda r: p_g[r.g] * p_y[r.y] / p_gy[(r.g, r.y)], axis=1)
LogisticRegression().fit(X_train, y_train, sample_weight=w)
```

## Where you meet it in ML

| Area | Typical risk | Common measure |
|---|---|---|
| **Credit and insurance** | Proxies like postcode | Equal opportunity, disparate impact |
| **Hiring** | Historical bias | Demographic parity, 80% rule |
| **Health** | Measurement and representation bias | TPR by group (share of patients missed) |
| **Face recognition** | Representation bias | Error rate by group |
| **Criminal justice** | Feedback loop | FPR equality and calibration |
| **Language models** | Stereotypes in text | Template sentence tests ("The nurse said ...") |

## Problems and fixes

**1. An average metric hides gaps between groups.**
- *Detect:* compute metrics (accuracy, TPR, FPR, precision) separately for each group.
- *Fix:* add per-group tables to reports; also track the worst group's result.
- *Example:* overall accuracy is 92%. It's 95% for Group A, but 65% for Group B, which makes up 10% of the data.

**2. Proxy variables.**
- *Detect:* train a model that predicts the protected attribute from the other features. If it predicts well, there are proxies.
- *Fix:* examine the strongest proxies, remove or transform them if needed; still measure the output by group.
- *Example:* if gender can be predicted with 85% accuracy from postcode and school, deleting the gender column is not enough.

**3. A group is scarce in the data.**
- *Detect:* look at the number of examples per group and the confidence interval of that group's error rate.
- *Fix:* collect more data, oversample, or set aside a separate evaluation set for that group.
- *Example:* 70% accuracy measured on a group of 30 has a confidence interval of roughly 54% to 86%; that number can't be trusted on its own.

**4. The label itself is biased.**
- *Detect:* ask how the label was produced: a human decision, a real outcome, or a stand-in?
- *Fix:* use a more direct target if possible (diagnosis instead of spending), have the labels re-checked by different people.
- *Example:* a "was hired in the past?" label also carries the biases of past hiring managers.

**5. Fairness breaks once the model is in use.**
- *Detect:* monitor per-group metrics regularly in the live system too.
- *Fix:* set alert thresholds for fairness metrics on the monitoring dashboard; keep a random control group against feedback loops.
- *Example:* at launch the TPR gap was 3 points; 6 months later, with applications from a new region, it reached 15 points.

## Common mistakes

- **Deleting the protected attribute and thinking you're done.** Bias continues through proxies, and now it can't be measured.
- **Looking at one fairness measure and calling the model "fair".** Write down which measure was chosen and why.
- **Trying to equalize every measure at once.** If true rates differ between groups, this is mathematically impossible.
- **Treating fairness as a purely technical problem.** Which error is more harmful (a wrong rejection or a wrong approval) should be decided together with the people affected.

## Test yourself

<details><summary><b>1. A hiring model invites 50% of male applicants and 35% of female applicants to interview. What does the 80% rule say?</b></summary>

The ratio is 0.35 / 0.50 = **0.70**. Since it's below 0.8, there is a serious gap against female applicants (disparate impact).
</details>

<details><summary><b>2. The model correctly finds 45 of 50 sick people in Group A and 12 of 20 sick people in Group B. Which fairness measure is broken, and what are its values?</b></summary>

TPR: 45 / 50 = 90% for A, 12 / 20 = 60% for B. **Equal opportunity** is broken: a much larger share of sick people in Group B is missed (40% versus 10%).
</details>

<details><summary><b>3. In a dataset, 80 people are "Group A and positive"; of the 200 people in total, half are in Group A and half are positive. What is the reweighing weight?</b></summary>

The expected share is 0.5 × 0.5 = 0.25. The actual share is 80 / 200 = 0.40. The weight is 0.25 / 0.40 = **0.625**. This cell is over-represented, so its influence is reduced.
</details>

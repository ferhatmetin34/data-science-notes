## Why this topic exists

Real classification problems often have more than two classes: a support request can be about billing, a technical fault or a cancellation; an image can be a cat, a dog or a bird; a transaction falls into one of 10 spending categories. Sometimes an observation also has **several labels at once**: a film is both comedy and drama, an email is both "urgent" and "about billing". This page answers three questions: how do we extend binary classifiers to many classes, how are probabilities produced, and how is success measured?

> **In real life:** a company sorts customer requests into 3 categories automatically. The model is reported at 82% accuracy. But only 7% of requests are "cancellation", and the model catches just 50% of them: one in two customers who want to cancel is sent to the wrong team. Accuracy hides this; per-class recall and macro F1 show it.

## Three strategies

| Strategy | How | Models for K classes | Note |
|---|---|---|---|
| One-vs-rest (OvR) | For each class, "this class or not" | $K$ | Simple; no natural balance between the scores |
| One-vs-one (OvO) | A separate model for each pair of classes, then a vote | $K(K-1)/2$ | 6 models for 4 classes; each works on small data, handy for slow models like SVM |
| Softmax (multinomial) | One model, probabilities together | 1 (K scores) | Probabilities naturally sum to 1 |

Trees, k-NN and Naive Bayes support many classes directly; logistic regression and neural networks are extended with softmax, SVMs usually with OvR or OvO.

## Softmax

The model produces a score (logit) for each class: $z_k = \beta_{k0} + \beta_{k1}x_1 + \dots$. Softmax turns these scores into probabilities:

$$P(y = k \mid x) = \frac{e^{z_k}}{\sum_{j=1}^{K} e^{z_j}}$$

**Terms:**
- $k$: the class whose probability we compute; $j$ a counter running over all classes; $K$ the number of classes.
- $z_k$: the **score** (logit) of class $k$, any real number. A larger score means more evidence for that class.
- $e^{z_k}$: turns the score into a positive number and magnifies the differences between scores (a difference of 1 ≈ 2.7 times).
- $\sum_j e^{z_j}$: the total over all classes; dividing by it makes the probabilities sum to 1.
- $P(y = k \mid x)$: the probability that the class is $k$ given observation $x$, between 0 and 1.

**By hand:** the scores are $z = (2,\ 1,\ 0.1)$ (billing, technical, cancellation).

| | Billing | Technical | Cancellation | Total |
|---|---|---|---|---|
| $z$ | 2 | 1 | 0.1 | |
| $e^z$ | 7.389 | 2.718 | 1.105 | 11.213 |
| Probability | **0.659** | 0.242 | 0.099 | 1 |

With two classes, softmax reduces to logistic regression's sigmoid. Adding the same constant to all scores doesn't change the probabilities; only the **differences** matter.

**The loss: cross-entropy.** The negative log of the probability of the true class:

$$J = -\frac{1}{n}\sum_{i=1}^{n} \ln \hat p_{i, y_i}$$

**Terms:**
- $n$: the number of observations.
- $y_i$: the true class of observation $i$.
- $\hat p_{i, y_i}$: the probability the model gives to observation $i$'s **true** class. The other classes' probabilities don't enter the loss directly; they're affected indirectly because the total is 1.
- The minus sign: $\ln$ is negative for numbers below 1, so the minus makes the loss positive.

In the example, if the true class is billing the loss is $-\ln 0.659 = 0.42$; if technical, $-\ln 0.242 = 1.42$; if cancellation, $-\ln 0.099 = 2.32$.

## Multiclass metrics

A 3-class confusion matrix (row = true, column = predicted) for 140 support requests:

| | Predicted billing | Predicted technical | Predicted cancellation | Total |
|---|---|---|---|---|
| **True billing** | **90** | 8 | 2 | 100 |
| **True technical** | 6 | **20** | 4 | 30 |
| **True cancellation** | 3 | 2 | **5** | 10 |

For each class, treating that class as "positive" and the others as "negative":

| Class | Precision | Recall | F1 |
|---|---|---|---|
| Billing | 90 / 99 = 0.909 | 90 / 100 = 0.900 | 0.905 |
| Technical | 20 / 30 = 0.667 | 20 / 30 = 0.667 | 0.667 |
| Cancellation | 5 / 11 = 0.455 | 5 / 10 = 0.500 | 0.476 |

**Precision** = correct predictions / all predictions of that class (column total). **Recall** = correct predictions / the true count of that class (row total). **F1** = their harmonic mean: $2PR/(P+R)$ ([Confusion matrix](#confusion)).

Three ways to reduce this to one number:

| Average | How | F1 | When |
|---|---|---|---|
| **Macro** | Plain mean of the class F1s: $(0.905 + 0.667 + 0.476)/3$ | **0.682** | Every class matters equally; you want to see the minority class |
| **Weighted** | Weighted by class size | 0.823 | Class importance is proportional to frequency |
| **Micro** | Pool all TP, FP, FN and compute once | **0.821** | Every **observation** matters equally; equals accuracy in a single-label problem |

The 0.14 gap between micro and macro says the model is much worse on the small classes. In a single-label problem micro precision = micro recall = micro F1 = accuracy (115/140 = 0.821), because every wrong prediction counts as an FP in one class and an FN in another.

<!-- sim -->

## Multi-label: one observation, several labels

In multi-class each observation has exactly one class; in **multi-label** each label is a separate yes/no question. You use not softmax but a separate **sigmoid** per label (the probabilities don't have to sum to 1). The simple approach: an independent binary classifier per label (binary relevance). If labels are related (an action film is often a thriller too), methods like classifier chains predict the labels in sequence, feeding each prediction into the next.

Metrics:
- **Hamming loss:** the share of label decisions that are wrong. If 1 of 8 label decisions for 2 films with 4 labels is wrong, 0.125.
- **Subset accuracy:** the share of observations whose label set is predicted **exactly**; very strict.
- **Per-label F1** and their macro / micro averages.

## Python

```python
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier, OneVsOneClassifier
from sklearn.metrics import classification_report, f1_score, confusion_matrix

# Softmax: multiclass logistic regression in scikit-learn is multinomial by default
soft = LogisticRegression(max_iter=1000)
ovr = OneVsRestClassifier(LogisticRegression(max_iter=1000))
ovo = OneVsOneClassifier(LogisticRegression(max_iter=1000))

# Softmax by hand
z = np.array([2, 1, 0.1]); np.exp(z) / np.exp(z).sum()      # [0.659, 0.242, 0.099]

# Metrics: rebuild labels from the confusion matrix
M = np.array([[90, 8, 2], [6, 20, 4], [3, 2, 5]])
y_true = np.repeat([0, 0, 0, 1, 1, 1, 2, 2, 2], M.ravel())
y_pred = np.repeat([0, 1, 2, 0, 1, 2, 0, 1, 2], M.ravel())
print(classification_report(y_true, y_pred, target_names=['billing', 'technical', 'cancellation']))
f1_score(y_true, y_pred, average='macro')     # 0.682
f1_score(y_true, y_pred, average='micro')     # 0.821
f1_score(y_true, y_pred, average='weighted')  # 0.823

# Multi-label: Y is a 0/1 matrix (n × number of labels)
# from sklearn.multioutput import MultiOutputClassifier, ClassifierChain
# from sklearn.metrics import hamming_loss
```

## Common mistakes

- **Reporting only accuracy on an imbalanced multiclass problem:** failure on small classes stays invisible; add a per-class report and macro F1.
- **Using softmax for a multi-label problem:** the labels aren't mutually exclusive; use a separate sigmoid per label.
- **Reading OvR scores as probabilities:** each model is trained separately, so the scores aren't calibrated; normalize and calibrate if needed.
- **Ignoring the cost between classes:** sending a cancellation request to billing can cost more than sending billing to technical; decide with a cost matrix instead of argmax.
- **Forgetting stratified splits:** a small class may be missing from a test fold entirely ([Cross-validation](#capraz-dogrulama)).

## Test yourself

<details><summary><b>1. The scores are (0, 0, ln 2). What are the softmax probabilities?</b></summary>

$e^z = (1,\ 1,\ 2)$, total 4: **(0.25, 0.25, 0.5)**.
</details>

<details><summary><b>2. There are 5 classes. How many models do OvR and OvO fit?</b></summary>

OvR **5**, OvO $5 \cdot 4 / 2 = $ **10**.
</details>

<details><summary><b>3. Class F1s are 0.9, 0.8, 0.1 with class sizes 500, 400, 100. What are macro and weighted F1?</b></summary>

Macro: $(0.9 + 0.8 + 0.1)/3 = $ **0.60**. Weighted: $(450 + 320 + 10)/1000 = $ **0.78**.
</details>

<details><summary><b>4. A single-label 3-class problem has 85% accuracy. What is micro F1?</b></summary>

**0.85**: in a single-label problem micro F1 equals accuracy.
</details>

<details><summary><b>5. A news article can be both "economy" and "politics". Softmax or sigmoid?</b></summary>

**A separate sigmoid per label** (multi-label). Softmax makes the labels compete and forces the probabilities to sum to 1; here both labels need to be able to be high together.
</details>

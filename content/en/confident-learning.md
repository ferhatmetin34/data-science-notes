## Why does this topic exist?

When we train a model we assume the labels are correct: "this photo is a cat", "this customer churned", "this recording is a nightingale". But people assign labels; people get tired, confuse similar things and press the wrong key. Sometimes a label is generated automatically by a rule, and the rule is wrong in some cases. As a result, some of the labels in a dataset are wrong. This is called **label noise**.

It is not a small problem. Northcutt, Athalye and Mueller (2021) examined 10 of the most widely used test sets and found on average at least 3.3% wrong labels; the wrong labels in ImageNet's validation set made up about 6% of it. More importantly, they showed that with corrected labels even the ranking of models can change: had the share of mislabelled test examples been a little higher, a small model (ResNet-18) would have beaten a bigger one (ResNet-50). Zhang and colleagues (2017) showed that deep networks can memorise even completely random labels and reach 100% training accuracy. In other words, a flexible model learns wrong labels as if they were right.

An analogy: a teacher grades exam papers against an answer key, but the key has a few wrong answers. If the teacher doesn't notice, students who answered correctly lose points and those who answered wrongly are rewarded. A smart teacher notices something: "Almost all of the best students in the class answered B to question 7, but the key says C; the key may be wrong." **Confident learning** turns exactly this idea into a system: it compares the predictions the model is confident about with the given labels, and flags disagreements as suspicious labels.

**In short:** in real datasets some labels are wrong; flexible models learn these errors too, and wrong test labels can even change model comparisons. Confident learning tries to find wrong labels starting from the model's probabilities.

## Types of noise: where do wrong labels come from?

Frénay and Verleysen (2014) divide label noise into three kinds by what the error depends on:

| Type | What does the error depend on? | Example |
|---|---|---|
| Completely at random (NCAR) | Nothing; every example goes to any wrong class with the same probability | Pressing the wrong key during data entry |
| Class-dependent (NAR) | Only the true class; some classes get confused with particular classes more often | Volunteers confusing sparrows with nightingales |
| Instance-dependent (NNAR) | The example itself; hard, blurry, borderline examples are mislabelled more often | Very short recordings with wind noise |

Class-dependent noise is summarised by a **noise transition matrix**:

$$T_{ij} = P(\tilde{y} = j \mid y^* = i)$$

**Terms:**
- $y^*$: the true (unknown) class of the example.
- $\tilde{y}$: the observed label written in the dataset; it may be noisy.
- $T_{ij}$: the probability that an example whose true class is $i$ gets labelled $j$. The diagonal ($T_{ii}$) is the rate of correct labelling; each row sums to 1.

For example, if 80% of true sparrows were labelled sparrow and 20% nightingale, the sparrow row of the matrix is (0.80, 0.20, 0). Confident learning assumes the noise is **class-dependent**: the probability that an example is mislabelled depends only on its true class, not on how hard the example is. In reality this assumption doesn't hold exactly (hard examples are mislabelled more often), but it keeps the method simple and computable.

**In short:** noise can be random, class-dependent or instance-dependent; class-dependent noise is summarised by a transition matrix, and confident learning assumes this kind of noise.

## Confident learning step by step: bird calls

In a citizen-science project, volunteers listen to bird calls and label them **sparrow**, **nightingale** or **dove**. Take 12 recordings. A model (we explain below how it is trained) has given the probability of each of the three species for every recording:

| Recording | Volunteer's label | p(sparrow) | p(nightingale) | p(dove) |
|---|---|---|---|---|
| 1 | sparrow | 0.90 | 0.05 | 0.05 |
| 2 | sparrow | 0.80 | 0.15 | 0.05 |
| 3 | sparrow | 0.20 | 0.75 | 0.05 |
| 4 | sparrow | 0.60 | 0.30 | 0.10 |
| 5 | nightingale | 0.10 | 0.85 | 0.05 |
| 6 | nightingale | 0.05 | 0.45 | 0.50 |
| 7 | nightingale | 0.15 | 0.80 | 0.05 |
| 8 | nightingale | 0.70 | 0.20 | 0.10 |
| 9 | dove | 0.05 | 0.10 | 0.85 |
| 10 | dove | 0.10 | 0.15 | 0.75 |
| 11 | dove | 0.05 | 0.65 | 0.30 |
| 12 | dove | 0.10 | 0.05 | 0.85 |

**Step 1: probabilities are computed "without looking".** When the model computes a recording's probabilities, it must not have seen that recording during training. If it has, it memorises the label and backs the wrong label too; nothing looks suspicious. So the data is split into 5 parts, and each part's probabilities come from a model trained on the other 4. This is called an **out-of-fold** prediction ([cross-validation](#capraz-dogrulama)).

**Step 2: a confidence threshold for each class.** The model is generally more sure about some species and less sure about others. Instead of one fixed threshold (say 0.5), the threshold for each species is the average probability the model gives that species among the recordings labelled with it:

$$t_j = \frac{1}{|X_{\tilde{y}=j}|} \sum_{x \in X_{\tilde{y}=j}} \hat{p}(\tilde{y}=j;\, x)$$

**Terms:**
- $j$: a class (here a species).
- $X_{\tilde{y}=j}$: the set of examples labelled $j$; $|X_{\tilde{y}=j}|$ is the number of examples in it.
- $\hat{p}(\tilde{y}=j;\, x)$: the (out-of-fold) probability the model gives class $j$ for example $x$.
- $t_j$: the threshold of class $j$; it shows how sure the model "is used to being" in this class.

In the four recordings labelled sparrow the sparrow probabilities are 0.90, 0.80, 0.20 and 0.60; the threshold is $t_{\text{sparrow}} = (0.90 + 0.80 + 0.20 + 0.60)/4 = 0.625$. In the same way $t_{\text{nightingale}} = (0.85 + 0.45 + 0.80 + 0.20)/4 = 0.575$ and $t_{\text{dove}} = (0.85 + 0.75 + 0.30 + 0.85)/4 = 0.6875$. The model is less sure about nightingales, so the nightingale threshold is lower.

**Step 3: confidently assign each recording to a class.** We look at the classes whose threshold the recording's probability clears and pick the most likely of them. A recording that clears no class's threshold counts as undecided and does not go into the next step. Then the **confident joint** is counted:

$$C_{ij} = \Big|\Big\{x \in X_{\tilde{y}=i} \;:\; \hat{p}(j;\,x) \ge t_j \ \text{and } j \text{ is the most likely class that clears its threshold}\Big\}\Big|$$

**Terms:**
- $C_{ij}$: the number of examples labelled $i$ but confidently assigned to class $j$.
- The diagonal ($C_{ii}$): examples whose label and confident prediction agree.
- Off-diagonal ($C_{ij}$, $i \ne j$): suspicious labels; they also show which class is confused with which.

Let's walk through the recordings one by one:

- Recording 3 (labelled sparrow): the nightingale probability 0.75 clears the nightingale threshold of 0.575; the sparrow probability 0.20 is below its threshold. It is confidently assigned to nightingale and **flagged**.
- Recording 4 (labelled sparrow): sparrow 0.60 is below the threshold of 0.625, and nightingale 0.30 is also below its threshold. It clears no threshold: undecided, not flagged.
- Recording 6 (labelled nightingale): dove 0.50 is below the dove threshold (0.6875), nightingale 0.45 below the nightingale threshold. Undecided, not flagged.
- Recording 8 (labelled nightingale): sparrow 0.70 clears the sparrow threshold. It is confidently assigned to sparrow and **flagged**.
- Recording 11 (labelled dove): nightingale 0.65 clears the nightingale threshold. **Flagged**.
- The other seven recordings are confidently assigned to their own labels.

The confident joint comes out as follows (row: volunteer's label, column: confident assignment):

| | sparrow | nightingale | dove |
|---|---|---|---|
| **sparrow** | 2 | 1 | 0 |
| **nightingale** | 1 | 2 | 0 |
| **dove** | 0 | 1 | 3 |

The 3 off-diagonal recordings (3, 8 and 11) are suspicious labels. The matrix also shows the structure of the confusion: sparrow and nightingale are confused in both directions, while doves are now and then taken for nightingales. By normalising the rows and accounting for the undecided recordings, the noise transition matrix and the total number of errors can be estimated; in this example the estimated number of wrong labels is 3.67 (the two undecided recordings are distributed proportionally too).

**Why a per-class threshold?** Let's compare with two simpler rules. The rule "flag it if the model's most likely species differs from the label" also flags recording 6, because there dove (0.50) is slightly ahead of nightingale (0.45). The rule "flag it if the confidence in its own label is below 0.5" also flags recording 6. But recording 6 may well be a genuine nightingale recording with a dove calling in the background; the model is truly torn between the two species. Confident learning stays silent here, because no species clears its own threshold. The price: if some undecided recordings really are wrong, they are missed too. So confident learning prefers **precision** (how many of its flags are truly wrong) to **recall** (how many of the true errors it catches).

**In short:** confident learning works with out-of-fold probabilities, sets a class-specific confidence threshold for each class, confidently assigns each example to a class, and flags examples whose label differs from their confident assignment. The confident joint shows both the suspicious examples and which classes get confused.

## Simulation: mislabelled bird calls

<!-- sim -->

**How to read the chart:** each dot is a recording and its colour is the label the volunteer gave. A green ring is a truly wrong label that the method caught. An orange ring is a label that was actually correct but got flagged (a false alarm). A red cross is a wrong label that was missed. The tiles show the precision and recall of the flags, and how accuracy on new recordings changes after the flagged recordings are dropped. The table below is the confident joint; the yellow cells are the pairs of species that get confused.

We ran the simulation with 30 different seeds and looked at the averages (with the default settings, 26.5 of the 180 recordings are mislabelled on average):

- **Default (class-dependent noise 15%, k = 11):** confident learning flagged 26 recordings on average, with 86% precision and 85% recall. The "prediction ≠ label" rule flagged 34 recordings; precision dropped to 73% and recall rose to 94%. The rule with a 0.5 threshold similarly gave 71% precision and 94% recall. With all three methods, dropping the flagged recordings raised accuracy on new recordings from 93.9% to 95.4%.
- **With no noise at all:** confident learning flagged 1.7 correct labels as wrong on average, the "prediction ≠ label" rule 8.4. When noise is low, the simple rule's false alarms stand out more.
- **When the species overlap a lot (spread 1.1):** confident learning's precision dropped to 55%, the simple rule's to 43%. When the borders between species blur, the model can't be sure either; the method can't be better than the model's probabilities.
- **With 30% class-dependent noise:** about 45% of sparrows and nightingales end up mislabelled. Then the wrong label is almost as common as the right one, and no method can tell them apart: precision and recall stayed between 55% and 63%.
- **With k = 3:** the model becomes very sensitive to noisy neighbours, and precision fell to 60%. With k = 31 precision rose to 90%.

**In short:** confident learning gives fewer false alarms than simple rules but misses a few more errors; its success depends entirely on the quality of the model's probabilities, and if two classes are mixed half and half, no method can find the errors.

## What do we do with the wrong labels we find?

Finding the suspicious labels is half the job. What comes next depends on the goal:

- **Remove them (pruning):** flagged examples are dropped from the training data. This is the simplest route; most experiments in the confident learning paper follow it. Risk: hard but correct examples and minority-class examples may go too.
- **Fix them (relabelling):** the model's confident prediction becomes the flagged example's new label. This keeps more data than removing, but if the model is wrong it makes the error permanent.
- **Show them to a person:** examples are ranked by how suspicious they are and the most suspicious go to an expert. This is the most reliable route but also the most expensive. If the expert's time is limited, what matters is that the top of the ranking is accurate; in the Python experiment below, 33 to 49 of the 50 most suspicious examples were truly wrong.
- **Reweight them:** suspicious examples get less weight in training.

Here the sources argue for two different approaches. The **data-centric** approach (Northcutt and colleagues, the cleanlab library) recommends cleaning the data and then training any model; it is model-agnostic, and the cleaned data can be used with other models too. The **model-centric** approach develops training methods that are robust to noise. For example, co-teaching (Han and colleagues, 2018) trains two networks together; each network learns from the examples the other finds to have small loss (and therefore probably correct labels). Noise-robust loss functions and label smoothing are also used. The survey by Song and colleagues (2022) shows that the two approaches are often used together. They agree on one thing: **the test set must be cleaned**, because wrong test labels corrupt the very judgement of which method is better.

Label errors can also be reduced at the source: have each example labelled by more than one person and combine them by majority vote or with the Dawid-Skene model (1979), which estimates each annotator's reliability; check annotators with "gold" questions whose answers are known; and make the labelling instructions clearer.

**In short:** suspicious labels can be removed, fixed, shown to an expert or down-weighted; data-centric cleaning and noise-robust training are not alternatives but complements, and the test set must be cleaned in every case.

## In Python

We added two kinds of noise to the handwritten digits dataset (1,797 digits, 8×8 pixels). In the first, tired annotators confuse digits that look alike: 1 and 7, 3 and 8, 5 and 6, 9 and 4 (25% of these classes). In the second, 10% of the examples go to a random other digit. We added the noise only to the training set; the test set stayed clean. We computed the probabilities out-of-fold with two different models (logistic regression and a calibrated SVM) and compared three methods: the simple "prediction ≠ label" rule, our hand-written confident learning, and the cleanlab library's default method (prune_by_noise_rate). We dropped the examples each method flagged and retrained the model.

```python
import numpy as np, pandas as pd
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split, cross_val_predict
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from cleanlab.filter import find_label_issues

X, y = load_digits(return_X_y=True)          # 1797 handwritten digits, 8x8 pixels
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)
K = 10
models = {"logistic regression": lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)),
          "SVM (RBF, calibrated)": lambda: make_pipeline(StandardScaler(), CalibratedClassifierCV(SVC(), ensemble=False))}

def add_noise(kind, rng):
    noisy = ytr.copy()
    if kind == "similar digits":               # class-dependent, asymmetric: 25% of these classes
        for c, d in {1: 7, 7: 1, 3: 8, 8: 3, 5: 6, 9: 4}.items():
            idx = np.where(ytr == c)[0]
            noisy[rng.choice(idx, int(0.25 * len(idx)), replace=False)] = d
    else:                                        # random: 10% of examples go to another class
        idx = rng.choice(len(ytr), int(0.10 * len(ytr)), replace=False)
        noisy[idx] = (ytr[idx] + rng.integers(1, K, len(idx))) % K
    return noisy

def confident_learning(P, noisy):
    t = np.array([P[noisy == j, j].mean() for j in range(K)])   # class thresholds
    flag = np.zeros(len(noisy), bool)
    for n_, (p, lab) in enumerate(zip(P, noisy)):
        ok = np.where(p >= t)[0]
        if len(ok): flag[n_] = ok[np.argmax(p[ok])] != lab      # is the confidently assigned class different from the label?
    return flag

rows = []
for mname, model in models.items():
    for kind in ["similar digits", "random 10%"]:
        noisy = add_noise(kind, np.random.default_rng(1)); is_err = noisy != ytr
        P = cross_val_predict(model(), Xtr, noisy, cv=5, method="predict_proba")  # out-of-fold probabilities
        top50 = find_label_issues(noisy, P, return_indices_ranked_by="self_confidence")[:50]
        flags = {"prediction ≠ label": P.argmax(1) != noisy,
                 "confident learning (by hand)": confident_learning(P, noisy),
                 "cleanlab": find_label_issues(noisy, P)}
        acc = lambda m: model().fit(Xtr[~m], noisy[~m]).score(Xte, yte)
        base = acc(np.zeros(len(ytr), bool))
        for name, f in flags.items():
            tp = (f & is_err).sum()
            rows.append([mname, kind, name, f.sum(), tp / f.sum(), tp / is_err.sum(), base, acc(f)])
        print(f"{mname}, {kind}: {is_err.sum()} wrong labels; {is_err[top50].sum()} of the 50 most suspicious examples are truly wrong")
    print(f"{mname}, test accuracy with noise-free labels: {model().fit(Xtr, ytr).score(Xte, yte):.3f}")
df = pd.DataFrame(rows, columns=["model", "noise", "method", "flagged", "precision", "recall", "acc. before", "acc. after"])
pd.set_option("display.width", 250)
print(df.round(3).to_string(index=False))
```

Output:

```
logistic regression, similar digits: 186 wrong labels; 38 of the 50 most suspicious examples are truly wrong
logistic regression, random 10%: 125 wrong labels; 48 of the 50 most suspicious examples are truly wrong
logistic regression, test accuracy with noise-free labels: 0.972
SVM (RBF, calibrated), similar digits: 186 wrong labels; 33 of the 50 most suspicious examples are truly wrong
SVM (RBF, calibrated), random 10%: 125 wrong labels; 49 of the 50 most suspicious examples are truly wrong
SVM (RBF, calibrated), test accuracy with noise-free labels: 0.981
                model          noise                       method  flagged  precision  recall  acc. before  acc. after
  logistic regression similar digits           prediction ≠ label      296      0.554   0.882        0.852       0.946
  logistic regression similar digits confident learning (by hand)      192      0.688   0.710        0.852       0.915
  logistic regression similar digits                     cleanlab      233      0.639   0.801        0.852       0.911
  logistic regression     random 10%           prediction ≠ label      247      0.502   0.992        0.911       0.961
  logistic regression     random 10% confident learning (by hand)      123      0.715   0.704        0.911       0.911
  logistic regression     random 10%                     cleanlab      149      0.664   0.792        0.911       0.930
SVM (RBF, calibrated) similar digits           prediction ≠ label      209      0.866   0.973        0.972       0.969
SVM (RBF, calibrated) similar digits confident learning (by hand)      197      0.878   0.930        0.972       0.967
SVM (RBF, calibrated) similar digits                     cleanlab      202      0.876   0.952        0.972       0.967
SVM (RBF, calibrated)     random 10%           prediction ≠ label      153      0.810   0.992        0.980       0.976
SVM (RBF, calibrated)     random 10% confident learning (by hand)      132      0.833   0.880        0.980       0.978
SVM (RBF, calibrated)     random 10%                     cleanlab      133      0.865   0.920        0.980       0.974
```

The results say three things:

1. **The method's success depends on the model's probabilities.** With logistic regression's probabilities, confident learning's precision stayed between 69% and 72%; with the SVM's it rose to 83% to 88%. A better model separates wrong labels more clearly.
2. **Confident learning and cleanlab flag more accurately than the simple rule but catch fewer errors.** In every row their precision is higher and their recall lower. If expert time is limited, this is a good trade.
3. **Whether cleaning improves accuracy depends on the model.** For logistic regression, which suffers a lot from the noise, accuracy rose from 85.2% to between 91% and 95% in the similar-digits scenario, and from 91.1% to at most 96.1% with random noise. Here the simple rule gave the highest accuracy, because it dropped more examples, and on an easy dataset of 1,257 examples the extra correct examples it dropped did little harm. For the SVM, which is already robust to noise, cleaning did not raise accuracy and even lowered it by up to 0.6 points. So "clean and retrain" doesn't always pay off; to measure the gain you need a clean test set.

In the similar-digits scenario only 33 to 38 of the 50 most suspicious examples were truly wrong; with random noise, 48 to 49. Confusion between classes that genuinely look alike is harder to find, because the model confuses those classes too.

## Common problems and how to fix them

**Almost nothing gets flagged.** The probabilities were computed on examples the model saw during training; because the model memorised the labels, it backs every label. *Fix:* always compute the probabilities out-of-fold (`cross_val_predict` or a separate validation set).

**Most of the flagged examples are actually correct.** The model's probabilities are weak or poorly calibrated. *Fix:* use a stronger model, [calibrate](#kalibrasyon) the probabilities, average the probabilities of several models, and show the most suspicious examples to an expert instead of deleting automatically.

**Hard but correct examples, or the minority class, get deleted.** Borderline examples and classes with few examples look uncertain to the model, so they are flagged too often. *Fix:* per-class thresholds (as confident learning does), a cap on how many examples per class can be removed, and always having a person check flags in the minority class ([imbalanced data](#dengesiz-veri)).

**Two classes are mixed half and half, and no method works.** If about half of one class's examples are labelled as the other class, the model cannot learn which one is right. *Fix:* solve it on the data side: have the same examples labelled by more than one person, combine them with methods that estimate annotator reliability such as Dawid-Skene, use control questions with known answers, and remove the ambiguity in the labelling instructions.

**The noise is instance-dependent (hard examples are mislabelled more often).** Confident learning's class-dependent noise assumption breaks and the estimated noise rates drift. *Fix:* use the results as a ranking rather than ground truth, show suspicious examples to a person, and also try noise-robust training methods (co-teaching, robust loss functions).

**Accuracy seems to rise after cleaning, but is it real?** If the test set is noisy too, the accuracy measurement misleads; and if the test set is "cleaned" with the same method, the result confirms itself. *Fix:* clean the test set with a separate, more careful process (several experts) and keep it independent of the model used to clean the training data.

**It isn't a wrong label but another data problem.** Duplicate examples, outliers or examples that belong to no class also hurt the model. *Fix:* look for these too with an audit such as cleanlab's `Datalab`; for outliers, see [anomaly detection](#anomali-yakinlik) methods.

## Test yourself

<details><summary>1. In five examples labelled with a class, the model's probabilities for that class are 0.9, 0.8, 0.7, 0.4 and 0.7. What is this class's confident learning threshold?</summary>

The mean: $(0.9 + 0.8 + 0.7 + 0.4 + 0.7)/5 = 0.70$.
</details>

<details><summary>2. The class thresholds are cat 0.6 and dog 0.7. A photo labelled cat has probabilities cat 0.35 and dog 0.65. Does confident learning flag it? Does the "prediction ≠ label" rule?</summary>

The dog probability 0.65 is below the dog threshold of 0.7, and the cat probability 0.35 is below the cat threshold. No threshold is cleared, so confident learning does not flag it (undecided). The "prediction ≠ label" rule does flag it, because the most likely class is dog.
</details>

<details><summary>3. You computed the probabilities by training the model on all the data and predicting on the same data, and only 2 suspicious labels came out. Why so few, and what should you do?</summary>

The model memorised the labels it saw in training, so it gives high probabilities that back the wrong labels too. The probabilities should be computed out-of-fold (for example with 5-fold `cross_val_predict`).
</details>

<details><summary>4. In a customer review dataset the "negative" class is only 3%. Of the 200 examples confident learning flagged, 120 are labelled negative. Is it right to delete them all?</summary>

Risky. Minority-class examples look uncertain to the model, so they are flagged too often, and deleting them shrinks the class further. Having a person check the flagged negative examples, capping the number deleted, or down-weighting them instead of deleting is safer.
</details>

<details><summary>5. 45% of annotators mistakenly mark class "A" as "B". Why can no method reliably find these errors, and what should be done?</summary>

Since almost half of the true A's are labelled B, the model cannot learn the pattern that separates A from B; the wrong label is almost as common as the right one. The problem must be solved on the data side: give the same examples to more than one annotator and combine the votes, add control questions, and clarify the instructions.
</details>

<details><summary>6. With the cleaned training data, accuracy rose from 85% to 94%. What should you check before trusting this gain?</summary>

Check that the test set is clean and that it was not "cleaned" with the same method used for the training data. If the test labels are noisy, or were corrected according to the same model's opinion, the gain may be misleading.
</details>

## Why this topic?

**Oversampling** is the process of increasing the number of minority-class examples in an imbalanced dataset, either by duplicating existing examples or by generating new synthetic examples from them. The aim is for the model to see the minority class more often during training and not to lose it inside the majority class.

The [Imbalanced data](#dengesiz-veri) page explains the three separate problems of imbalance (the wrong metric, the wrong threshold and too few examples) and the basic idea of SMOTE. This page covers each member of the oversampling family in detail, with its definition, its algorithm and a small hand-worked example. But first an honest warning: oversampling is often less useful than people think. The theory section of this page derives why, and the experiments show that with strong models oversampling does not improve ranking quality (PR-AUC) while it does damage the probabilities. Before using a method, you need to know what it changes and what it does not.

Throughout this page we will use an example from a production line. The vibration and temperature of parts passing the line are measured; a small share of the parts are defective (minority), the rest are sound (majority). The hand-worked example uses 5 defective and 10 sound parts (the values are scaled):

| Defective | Vibration | Temperature | | Sound | Vibration | Temperature |
|---|---|---|---|---|---|---|
| A | 1.0 | 1.0 | | N1 | 3.5 | 3.0 |
| B | 2.0 | 1.0 | | N2 | 4.0 | 2.0 |
| C | 1.5 | 2.0 | | N3 | 4.5 | 3.5 |
| D | 2.8 | 2.0 | | N4 | 5.0 | 5.0 |
| E | 6.0 | 5.5 | | N5 | 6.0 | 4.5 |
| | | | | N6 | 6.5 | 6.0 |
| | | | | N7 | 7.0 | 5.0 |
| | | | | N8 | 5.5 | 6.5 |
| | | | | N9 | 7.5 | 7.0 |
| | | | | N10 | 3.0 | 4.0 |

A, B and C sit in the defective parts' own region; D is a border point close to the sound parts; E lies right in the middle of the sound parts and is probably mislabelled or a very unusual part.

**In short:** oversampling grows the minority class by duplication or with synthetic examples. To understand what it gains and what it breaks, we first need to look at its theory.

## Theory: what does oversampling actually change?

### Duplicating is weighting

Training a model means minimising the average loss over the training examples (empirical risk minimization). If each minority example is duplicated $w$ times, the objective becomes:

$$\hat{R}_{\text{ROS}}(f) = \sum_{i:\,y_i = 0} \ell(f(x_i), 0) + w \sum_{i:\,y_i = 1} \ell(f(x_i), 1)$$

**Terms:**
- $\ell(f(x_i), y_i)$: the model's loss on example $i$ (for example log-loss).
- $w$: how many times each minority example is copied; for balanced data $w = n_0 / n_1$ (the ratio of the majority count to the minority count).
- $\hat{R}_{\text{ROS}}$: the total loss on the duplicated data.

This expression is identical to a **class weight** that gives the minority class weight $w$. So, as far as the model's loss function is concerned, random duplication (ROS) is nothing but a class weight; the only differences are that the copies really take up memory and, because they are chosen at random, add a little variance.

### A class weight changes the prior

By Bayes' rule, the probability that an example belongs to the minority class can be written with the class's prior share $\pi$ and the densities of the two classes $f_1$, $f_0$:

$$P(y = 1 \mid x) = \frac{\pi\, f_1(x)}{\pi\, f_1(x) + (1 - \pi)\, f_0(x)}$$

**Terms:**
- $\pi$: the true share of the minority class (in our example the defect rate, say 3%).
- $f_1(x)$, $f_0(x)$: the feature distributions of defective and sound parts; oversampling (ROS) does not change them.
- Left side: the probability the model is trying to estimate.

If we resample the data so that the minority share is $\pi_s$ (for example $\pi_s = 0.5$), the model learns the same formula with $\pi_s$ in place of $\pi$. The odds of the two probabilities are linked simply:

$$\frac{p_s}{1 - p_s} = \frac{p}{1 - p}\cdot\frac{\pi_s/(1 - \pi_s)}{\pi/(1 - \pi)}$$

**Terms:**
- $p$: the probability under the true distribution; $p_s$: the probability given by the model trained on the resampled data.
- The fraction on the right: the ratio of the prior odds. For $\pi = 0.03$ and $\pi_s = 0.5$ this ratio is $1 / (0.03/0.97) \approx 32$.

Two important consequences follow from this identity (Elkan, 2001; Saerens, Latinne and Decaestecker, 2002). First, the transformation between $p_s$ and $p$ is monotonic, so the way examples are ranked does not change and ROC-AUC stays the same. Second, $p_s$ is inflated 32-fold on the odds scale; the rule "call it defective if above 0.5" is the same as "call it defective if above 0.03" on the true probability scale. So for a correctly specified probability model and infinite data, oversampling **does nothing but shift the threshold**, while it damages the probabilities. The same threshold shift can be made directly, without changing the model at all.

Why does oversampling sometimes help, then? Because in reality the model is neither correctly specified nor is the data infinite. Trees require a minimum number of examples in a leaf, and the few minority examples cannot fill one; kNN's neighbourhood drowns a few minority examples in the majority; models trained by gradient descent see the gradient of the rare class rarely. Synthetic examples also act as **regularisation**: by filling in the surroundings of minority examples, they make it harder for the model to memorise individual points. This is the idea of **vicinal risk minimization** of Chapelle et al. (2000): each training example is thought of not as a single point but as a small region around it. SMOTE defines this region as line segments reaching towards neighbours of the same class; the mixup method in deep learning extends the same idea to mixing across classes.

**In short:** duplicating is the same as a class weight, and a class weight changes the prior. For a correct probability model this only shifts the threshold and damages the probabilities; the benefit comes from the model's structural limitations and the regularising effect of synthetic examples.

## Random oversampling (ROS)

**Random oversampling** is the method that repeatedly draws minority examples at random, with replacement, and adds them to the data until the desired class ratio is reached. It produces no new information; it only increases the weight of existing examples.

In the example, to raise the 5 defective parts to 10, five of them are added again at random, for example A, C, C, D and E. This is the same as giving A, D and E weight 2, C weight 3 and B weight 1. In expectation each defective part has weight 2; a class weight $w = 2$ gives the same result without the variance.

The problem of ROS with flexible models is **memorisation**. When a decision tree or 1-NN sees copies of the same point, it draws a very small minority region around that point, and this region does not generalise to new data. When a noisy minority example (like E) is copied, the chance that the model takes it seriously grows too.

## SMOTE

**SMOTE (Synthetic Minority Over-sampling Technique)** is the method that places each new minority example at a random point on the line segment between a randomly chosen minority example and one of its $k$ nearest minority neighbours, also chosen at random (Chawla et al., 2002):

$$x_{\text{new}} = x_i + u\,(x_{nn} - x_i), \qquad u \sim \text{Uniform}(0, 1)$$

**Terms:**
- $x_i$: a randomly chosen minority example (the seed).
- $x_{nn}$: one of the $k$ nearest minority neighbours of $x_i$, chosen at random. Neighbours are searched only within the minority class.
- $u$: a random number distributed uniformly between 0 and 1; the position of the new point on the segment. $u = 0$ is the seed itself and $u = 1$ the neighbour itself.

**Example.** With $k = 2$, A's two nearest minority neighbours are B (distance 1) and C (1.12). If A is the seed, B the neighbour and $u = 0.3$, the new point is $(1.0 + 0.3 \times 1.0,\ 1.0 + 0.3 \times 0) = (1.3,\ 1.0)$, inside the defective region. But if E is chosen as the seed the situation is different. E's nearest minority neighbours are D (4.74) and C (5.70), both very far away. The point generated between E and D with $u = 0.5$ is $(4.4,\ 3.75)$, right between sound parts such as N1 (3.5, 3.0) and N3 (4.5, 3.5). SMOTE uses the word "neighbour" regardless of distance: however far the nearest minority example is, it fills the gap in between. If the minority consists of several separate islands or contains noise, synthetic examples fall into the majority's region.

### How does SMOTE change the distribution?

A synthetic example always lies inside the **convex hull** of two minority examples, so it cannot leave the area the minority covers. One consequence is that synthetic examples are less spread out than the originals. If $x_i$ and $x_{nn}$ were two independent points from the same distribution (with variance $\sigma^2$):

$$\operatorname{Var}(x_{\text{new}}) = \operatorname{Var}\big((1 - u)\,x_i + u\,x_{nn}\big) = \sigma^2\, E\big[(1 - u)^2 + u^2\big] = \sigma^2\left(\tfrac{1}{3} + \tfrac{1}{3}\right) = \tfrac{2}{3}\sigma^2$$

**Terms:**
- $(1 - u)\,x_i + u\,x_{nn}$: the SMOTE formula rewritten; a weighted average of two points.
- $E[(1 - u)^2] = E[u^2] = 1/3$: for a uniformly distributed $u$.
- The result: the mean is kept and the variance falls by a third.

In reality $x_{nn}$ is the nearest neighbour, much closer to $x_i$ than an independent point, so the loss of variance is even larger. Blagus and Lusa (2013) show that SMOTE shrinks the minority's variance and creates correlation between synthetic examples, and that in high-dimensional data it does not help most classifiers. In the Python section the variance measured with a million examples is 0.6673 (theory 0.6667).

**In short:** SMOTE puts new points on the line segments between minority examples; it is more varied than duplication, but it fills the gap however far the neighbour is, multiplies noise and shrinks the minority's variance.

## Borderline-SMOTE

**Borderline-SMOTE** is a SMOTE variant that generates synthetic examples only from minority examples near the class border, that is, examples with a substantial share of majority neighbours (Han, Wang and Mao, 2005). The idea is that the border is where the classifier struggles; adding examples to the minority's safe interior gains nothing.

For each minority example the algorithm finds the $m$ nearest neighbours in the whole data (both classes together) and counts how many of them are majority ($m'$):

- If $m' = m$, the example is **noise**: all its neighbours are majority; no examples are generated from it.
- If $m/2 \le m' < m$, the example is **in danger**: it sits on the class border; synthetic examples are generated only from these.
- If $m' < m/2$, the example is **safe**: it is inside the minority region; no examples are generated from it either.

There are two variants. **Borderline-SMOTE 1** uses the examples in danger as seeds and, like SMOTE, interpolates only towards minority neighbours. **Borderline-SMOTE 2** also generates towards majority neighbours, but picks $u$ from $[0,\ 0.5]$, so the new point stays closer to the seed, that is, to the minority side.

**Example.** With $m = 3$:

| Example | 3 nearest neighbours (distance) | Majority count $m'$ | Kind |
|---|---|---|---|
| A | B (1.00), C (1.12), D (2.06) | 0 | safe |
| B | A (1.00), C (1.12), D (1.28) | 0 | safe |
| C | B (1.12), A (1.12), D (1.30) | 0 | safe |
| D | N2 (1.20), N1 (1.22), B (1.28) | 2 | in danger |
| E | N6 (0.71), N5 (1.00), N4 (1.12) | 3 | noise |

Only D is in danger. Borderline-SMOTE 1 puts all five new defective examples between D and its minority neighbours (B and C); the points generated in the Python section are (2.11, 1.14), (1.70, 2.00), (1.99, 2.00), (2.49, 1.62) and (2.41, 2.00). Because E is filtered out as noise, no examples are placed around it. Borderline-SMOTE 2 can also generate from D towards N2, for example with $u = 0.25$ the point $(2.8 + 0.25 \times 1.2,\ 2.0) = (3.1,\ 2.0)$; this point pushes the border towards the majority side.

The weak spot of the method is that the "in danger" decision rests on a threshold: if $m$ is small the decision is noisy, and if the classes overlap heavily most of the minority counts as in danger or noise. If no example is in danger, the method generates no synthetic examples at all.

## ADASYN

**ADASYN (Adaptive Synthetic Sampling)** is the method that sets the number of synthetic examples to generate from each minority example according to how "hard" that example is (He, Bai, Garcia and Li, 2008). Hardness is the share of majority examples among the $K$ nearest neighbours:

$$r_i = \frac{\Delta_i}{K}, \qquad \hat{r}_i = \frac{r_i}{\sum_j r_j}, \qquad g_i = \hat{r}_i \cdot G, \qquad G = (n_0 - n_1)\,\beta$$

**Terms:**
- $\Delta_i$: the number of majority examples among the $K$ nearest neighbours of minority example $i$ in the whole data.
- $r_i$: the hardness ratio; 0 means the example is entirely in the minority region, 1 means it is entirely inside the majority.
- $\hat{r}_i$: the hardness normalised to sum to 1; it decides how synthetic examples are distributed among the examples.
- $G$: the total number of synthetic examples to generate; $n_0 - n_1$ is the class difference and $\beta \in [0, 1]$ the desired level of balance ($\beta = 1$ is full balance).
- $g_i$: the number of synthetic examples generated from example $i$; each is generated with the SMOTE formula, towards minority neighbours.

**Example.** With $K = 3$ and $G = 10 - 5 = 5$, the hardness ratios are 0 for A, B and C, $2/3 = 0.667$ for D and 1 for E. After normalising, D gets 0.4 and E gets 0.6: 2 synthetic examples are generated from D and 3 from E. So ADASYN puts the most examples around E, which is very likely mislabelled. In the Python section the three points generated from E are (5.82, 5.30), (4.77, 4.55) and (3.85, 3.83), all three in the sound parts' region.

The theoretical motivation of ADASYN is to devote more resources to the hard regions of learning, an idea similar to boosting. But, as in boosting, ADASYN cannot tell "hard" from "mislabelled". So it is not surprising that ADASYN is the worst method on noisy data; in the simulation, on the noisy data, 64% of the synthetic examples fall into the majority region.

## SMOTE-NC: numeric and categorical variables together

The SMOTE formula is defined for numeric variables; there is no point 0.3 of the way between "night" and "day". **SMOTE-NC (SMOTE-Nominal Continuous)** is a SMOTE variant for data that mixes numeric and categorical variables, computing distances and new values with separate rules (Chawla et al., 2002):

- **Distance:** Euclidean distance is used on the numeric variables; for each categorical variable whose values differ, $\text{Med}^2$ is added to the squared distance. $\text{Med}$ is the median of the standard deviations of the numeric variables in the minority class. So "having a different shift" contributes a distance equivalent to a typical numeric difference.
- **New value:** numeric variables are generated with the SMOTE formula; the new value of a categorical variable is the most frequent value among the $k$ nearest neighbours.

**Example.** Add a "shift" variable to the parts: A, B and D were produced on the night shift, C and E on the day shift. In the minority, the standard deviation of vibration is 1.773 and that of temperature 1.661; their median is $\text{Med} = 1.717$. The distance between A and C gets $0.5^2 + 1^2 = 1.25$ from the numeric differences and $1.717^2 = 2.948$ from the shift difference, $\sqrt{4.198} = 2.049$ in total; because of the different shift, C looks far from A. If all variables are categorical, **SMOTEN** is used; it computes distances with a measure of how different the categories are (the value difference metric).

## SVM-SMOTE

**SVM-SMOTE** is a SMOTE variant that determines the class border with a support vector machine (SVM) and generates synthetic examples only from the minority's support vectors (Nguyen, Cooper and Kamei, 2011). Support vectors are the examples that define the SVM's border and lie closest to it; the method replaces Borderline-SMOTE's neighbour-counting notion of "being on the border" with the SVM's geometric definition.

The algorithm works like this: first an SVM is trained on all the data and the support vectors of the minority class are found. Among them, those whose $m$ neighbours are all majority are counted as noise and dropped. For the remaining support vectors with more than half of their neighbours in the majority (in danger), SMOTE-like **interpolation** towards minority neighbours is done. For those whose neighbours are mostly minority (safe), **extrapolation** is done: the new point is placed on the side of the support vector opposite its minority neighbour, that is, towards the majority:

$$x_{\text{new}} = x_{sv} + u \cdot s\,(x_{sv} - x_{nn}), \qquad u \sim \text{Uniform}(0, 1)$$

**Terms:**
- $x_{sv}$: a support vector of the minority class.
- $x_{nn}$: one of its minority neighbours.
- $s$: the outward step size (`out_step`, 0.5 by default in imbalanced-learn).
- The difference $x_{sv} - x_{nn}$: the direction from the neighbour to the support vector; moving in this direction extends the minority region towards the border.

The idea is to push the border boldly into the majority side where the minority region is safe, and to stay cautious where it is in danger. In the example, the minority support vectors of a linear SVM are B, C, D and E. E is dropped as noise; D is in danger and generates by interpolation, B and C are safe and generate by extrapolation.

**In short:** Borderline-SMOTE generates only from border examples and leaves noise out; ADASYN devotes more examples to hard examples but cannot tell noise from hardness; SMOTE-NC fills categorical variables with the most frequent neighbour value; SVM-SMOTE defines the border with the SVM's support vectors and pushes it outward where it is safe.

## Where do the sources disagree?

The imbalanced-learning literature (Chawla et al., 2002; He and Garcia, 2009; Fernández et al., 2018) usually evaluates oversampling methods with F1, G-mean or recall measured at threshold 0.5 and reports improvements on these measures. But most of this improvement comes from the threshold shift predicted by the theory above; the same improvement is obtained by changing the model's threshold. Studies that look at ranking and probability quality reach a different conclusion. van den Goorbergh et al. (2022) show that in clinical risk models imbalance corrections do not increase AUC and seriously damage the probabilities; Elor and Averbuch-Elor (2022) find that with strong classifiers (gradient boosting) and a suitable threshold SMOTE brings no benefit, while it sometimes helps weak classifiers. The experiment on this page supports the second group. The heart of the disagreement is this: the answer to "does oversampling work?" depends on what it is measured with.

## Simulation

In the simulation you can compare six methods on three different datasets. The classifier is a kNN (k = 15) trained on the resampled data; the light orange area in the background is where it says "defective".

<!-- sim -->

Some things worth trying (the numbers are averages over 8 different samples, with a minority share of 6%):

- **Noisy data, ADASYN:** there is a compact minority cluster and a few minority points scattered inside the majority. ADASYN puts 64% of the synthetic examples in the majority region; precision drops from 94% to 26% and PR-AUC from 0.85 to 0.70. Borderline-SMOTE 1 filters out the noise and does much less harm (precision 81%).
- **Two islands, SMOTE:** the minority consists of two separate islands, and the small island has only a few points. With $k = 5$, 2% of the synthetic examples fall into the majority; with $k = 10$ the neighbourhood reaches the other island and the share rises to 7%.
- **No method raises PR-AUC:** on all three datasets the model without resampling is best or tied for best in PR-AUC (0.93 against 0.82–0.88 on the two islands; 0.47 against 0.32–0.37 at the border). Oversampling raises recall (from 79% to 98% on the two islands) but lowers precision. This is the effect of the threshold shift.
- **Probabilities inflate:** in the last tile, for the overlapping classes, the mean prediction rises to 18% with SMOTE while the true share is 6%.

## In Python

The code shows the classification of the hand-worked example (safe, in danger, noise), the ADASYN allocation and the synthetic points produced by imbalanced-learn; verifies that SMOTE shrinks the variance; runs SMOTE-NC with a categorical variable; compares four models and six methods on data with a 3% minority, using 3 repeats of 5-fold cross-validation; and finally shows the leakage created by applying SMOTE before the split and the probability correction.

```python
import numpy as np, pandas as pd, warnings
from sklearn.neighbors import NearestNeighbors
from sklearn.datasets import make_classification
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import average_precision_score, roc_auc_score, brier_score_loss
from imblearn.pipeline import make_pipeline
from imblearn.over_sampling import RandomOverSampler, SMOTE, BorderlineSMOTE, ADASYN, SVMSMOTE, SMOTENC
warnings.filterwarnings("ignore")

# 1) Hand-worked example: 5 defective (minority), 10 sound parts; features vibration and temperature (scaled)
Xmin = np.array([[1.0, 1.0], [2.0, 1.0], [1.5, 2.0], [2.8, 2.0], [6.0, 5.5]]); ad = "ABCDE"
Xmaj = np.array([[3.5, 3.0], [4, 2], [4.5, 3.5], [5, 5], [6, 4.5], [6.5, 6], [7, 5], [5.5, 6.5], [7.5, 7], [3, 4]])
X = np.vstack([Xmin, Xmaj]); y = np.r_[np.ones(5, int), np.zeros(10, int)]
m = 3; dist, ix = NearestNeighbors(n_neighbors=m + 1).fit(X).kneighbors(Xmin)
r = []
for i in range(5):
    n_maj = int((y[ix[i, 1:]] == 0).sum()); r.append(n_maj / m)
    kind = "noise" if n_maj == m else ("danger" if n_maj >= m / 2 else "safe")
    print(f"{ad[i]}: {n_maj} of 3 neighbours sound -> {kind}")
r = np.array(r); G = len(Xmaj) - len(Xmin)
print("ADASYN r:", np.round(r, 3), "| normalised:", np.round(r / r.sum(), 3), "| to generate:", np.rint(r / r.sum() * G).astype(int))
print("SMOTE A->B, u=0,3:", Xmin[0] + 0.3 * (Xmin[1] - Xmin[0]), "| E->D, u=0,5:", Xmin[4] + 0.5 * (Xmin[3] - Xmin[4]))
for s in [SMOTE(k_neighbors=2, random_state=0), BorderlineSMOTE(k_neighbors=2, m_neighbors=3, random_state=0), ADASYN(n_neighbors=3, random_state=0)]:
    Xr, yr = s.fit_resample(X, y); print(f"{type(s).__name__:16s} defective count {yr.sum()}, new points:", np.round(Xr[len(X):], 2).tolist())

# 2) SMOTE shrinks variance: a random mix of two independent points has variance 2/3
g = np.random.default_rng(0); a, b, u = g.normal(size=10**6), g.normal(size=10**6), g.random(10**6)
print("\nvariance of the SMOTE-like mix:", round(np.var(a + u * (b - a)), 4), "(theory 2/3 = 0.6667)")

# 3) SMOTE-NC: shift is categorical (night/day)
Xnc = pd.DataFrame({"vibration": Xmin[:, 0].tolist() + Xmaj[:, 0].tolist(), "temperature": Xmin[:, 1].tolist() + Xmaj[:, 1].tolist(),
                    "shift": ["night", "night", "day", "night", "day"] + ["day"] * 6 + ["night"] * 4})
med = np.median(Xnc.loc[y == 1, ["vibration", "temperature"]].std(ddof=0)); print("SMOTE-NC Med:", round(med, 3), "| A-C distance:", round(np.sqrt(0.5**2 + 1**2 + med**2), 3))
Xr, yr = SMOTENC(categorical_features=[2], k_neighbors=2, random_state=0).fit_resample(Xnc, y); print("SMOTE-NC new rows:\n", Xr.iloc[len(Xnc):].round(2).to_string())

# 4) Comparison: 3% minority, 8 features, 3 repeats x 5 folds; resampling only in the training folds
samplers = {"none": None, "ROS": RandomOverSampler(random_state=0), "SMOTE": SMOTE(random_state=0), "Borderline-1": BorderlineSMOTE(random_state=0),
            "ADASYN": ADASYN(random_state=0), "SVM-SMOTE": SVMSMOTE(random_state=0)}
models = {"logistic": lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)), "random forest": lambda: RandomForestClassifier(200, min_samples_leaf=3, n_jobs=-1, random_state=0),
          "HGB": lambda: HistGradientBoostingClassifier(random_state=0), "kNN k=15": lambda: make_pipeline(StandardScaler(), KNeighborsClassifier(15))}
rows = []
for seed in range(3):
    Xs, ys = make_classification(6000, n_features=8, n_informative=4, n_redundant=2, weights=[0.97], class_sep=1.0, flip_y=0.01, random_state=seed)
    cv = StratifiedKFold(5, shuffle=True, random_state=seed)
    for mn, mk in models.items():
        for sn, s in samplers.items():
            pipe = make_pipeline(s, mk()) if s is not None else mk()
            p = cross_val_predict(pipe, Xs, ys, cv=cv, method="predict_proba")[:, 1]
            rows.append({"model": mn, "resampling": sn, "PR-AUC": average_precision_score(ys, p), "ROC-AUC": roc_auc_score(ys, p), "Brier": brier_score_loss(ys, p), "mean prob.": p.mean(), "true rate": ys.mean()})
R = pd.DataFrame(rows).groupby(["model", "resampling"], sort=False).mean().round(3); print("\n", R.to_string(), sep="")

# 5) Leakage: SMOTE before or after the split?
Xs, ys = make_classification(6000, n_features=8, n_informative=4, n_redundant=2, weights=[0.97], class_sep=1.0, flip_y=0.01, random_state=0)
cv = StratifiedKFold(5, shuffle=True, random_state=0); rf = RandomForestClassifier(200, min_samples_leaf=3, n_jobs=-1, random_state=0)
Xa, ya = SMOTE(random_state=0).fit_resample(Xs, ys)
p_out = cross_val_predict(rf, Xa, ya, cv=cv, method="predict_proba")[:, 1][: len(ys)]   # measure on the real rows only (synthetic rows are appended at the end)
p_in = cross_val_predict(make_pipeline(SMOTE(random_state=0), rf), Xs, ys, cv=cv, method="predict_proba")[:, 1]
print(f"\nSMOTE before the split (wrong): ROC-AUC {roc_auc_score(ys, p_out):.3f}, PR-AUC {average_precision_score(ys, p_out):.3f}")
print(f"SMOTE inside the folds (right): ROC-AUC {roc_auc_score(ys, p_in):.3f}, PR-AUC {average_precision_score(ys, p_in):.3f}")

# 6) Correcting the probabilities: training balanced to 50% with SMOTE, true rate pi
pi, pis = ys.mean(), 0.5
p_s = cross_val_predict(make_pipeline(SMOTE(random_state=0), StandardScaler(), LogisticRegression(max_iter=2000)), Xs, ys, cv=cv, method="predict_proba")[:, 1]
odds = p_s / (1 - p_s) * (pi / (1 - pi)) / (pis / (1 - pis)); p_c = odds / (1 + odds)
print(f"true rate {pi:.4f} | mean prob. after SMOTE {p_s.mean():.4f}, Brier {brier_score_loss(ys, p_s):.4f} | corrected mean {p_c.mean():.4f}, Brier {brier_score_loss(ys, p_c):.4f} | ROC-AUC unchanged: {roc_auc_score(ys, p_s):.4f} = {roc_auc_score(ys, p_c):.4f}")
```

Output:

```
A: 0 of 3 neighbours sound -> safe
B: 0 of 3 neighbours sound -> safe
C: 0 of 3 neighbours sound -> safe
D: 2 of 3 neighbours sound -> danger
E: 3 of 3 neighbours sound -> noise
ADASYN r: [0.    0.    0.    0.667 1.   ] | normalised: [0.  0.  0.  0.4 0.6] | to generate: [0 0 0 2 3]
SMOTE A->B, u=0,3: [1.3 1. ] | E->D, u=0,5: [4.4  3.75]
SMOTE            defective count 10, new points: [[1.29, 1.58], [1.65, 1.0], [1.78, 1.44], [1.55, 1.89], [1.55, 2.0]]
BorderlineSMOTE  defective count 10, new points: [[2.11, 1.14], [1.7, 2.0], [1.99, 2.0], [2.49, 1.62], [2.41, 2.0]]
ADASYN           defective count 10, new points: [[2.49, 1.62], [2.41, 2.0], [5.82, 5.3], [4.77, 4.55], [3.85, 3.83]]

variance of the SMOTE-like mix: 0.6673 (theory 2/3 = 0.6667)
SMOTE-NC Med: 1.717 | A-C distance: 2.049
SMOTE-NC new rows:
     vibration  temperature  shift
15       1.71         1.58  night
16       1.65         1.00  night
17       2.35         1.44  night
18       2.71         1.89  night
19       1.07         1.04  night

                            PR-AUC  ROC-AUC  Brier  mean prob.  true rate
model         resampling                                                 
logistic      none           0.210    0.803  0.031       0.034      0.034
              ROS            0.181    0.811  0.168       0.349      0.034
              SMOTE          0.179    0.812  0.164       0.334      0.034
              Borderline-1   0.156    0.803  0.158       0.303      0.034
              ADASYN         0.173    0.807  0.185       0.377      0.034
              SVM-SMOTE      0.184    0.811  0.143       0.282      0.034
random forest none           0.685    0.905  0.018       0.034      0.034
              ROS            0.686    0.908  0.018       0.051      0.034
              SMOTE          0.651    0.907  0.031       0.105      0.034
              Borderline-1   0.650    0.906  0.022       0.068      0.034
              ADASYN         0.624    0.905  0.037       0.115      0.034
              SVM-SMOTE      0.679    0.908  0.021       0.068      0.034
HGB           none           0.687    0.909  0.016       0.022      0.034
              ROS            0.685    0.907  0.017       0.035      0.034
              SMOTE          0.667    0.900  0.033       0.081      0.034
              Borderline-1   0.682    0.904  0.021       0.046      0.034
              ADASYN         0.644    0.895  0.041       0.094      0.034
              SVM-SMOTE      0.690    0.909  0.020       0.044      0.034
kNN k=15      none           0.561    0.848  0.022       0.023      0.034
              ROS            0.381    0.842  0.068       0.105      0.034
              SMOTE          0.448    0.857  0.080       0.146      0.034
              Borderline-1   0.461    0.861  0.050       0.090      0.034
              ADASYN         0.375    0.854  0.097       0.165      0.034
              SVM-SMOTE      0.515    0.864  0.043       0.082      0.034

SMOTE before the split (wrong): ROC-AUC 0.996, PR-AUC 0.926
SMOTE inside the folds (right): ROC-AUC 0.889, PR-AUC 0.510
true rate 0.0337 | mean prob. after SMOTE 0.4092, Brier 0.1997 | corrected mean 0.0327, Brier 0.0302 | ROC-AUC unchanged: 0.7248 = 0.7248
```

Let us read the results together with the theory. For logistic regression, random forest and histogram-based boosting, no oversampling method raises PR-AUC clearly above the model without resampling, and ROC-AUC stays almost the same. This agrees with the theory that oversampling does not change the ranking. For kNN all methods lower PR-AUC (from 0.561 to 0.375–0.515). The probabilities, on the other hand, are damaged: in logistic regression the mean prediction rises to 0.349 with ROS and 0.377 with ADASYN while the true rate is 0.034, and the Brier score grows five- to six-fold. Tree models inflate the probabilities less, but with SMOTE and ADASYN the Brier score still roughly doubles.

The leakage experiment shows a critical mistake. If SMOTE is applied to all the data before cross-validation, the "siblings" of the defective examples in the test fold (the synthetic examples generated from them) enter the training fold, and the model measures a PR-AUC of 0.926 on the same real rows. With the correct setup, that is with SMOTE applied only in the training folds, PR-AUC is 0.510. The whole difference is optimism.

The last line confirms the probability correction: the model trained on data balanced to 50% with SMOTE has a mean prediction of 0.409; corrected with the ratio of prior odds it drops to 0.033 (true rate 0.034), the Brier score falls from 0.200 to 0.030, and ROC-AUC does not change at all.

**In short:** oversampling rarely improves ranking quality, but it almost always damages the probabilities. If it is used, it should be tried inside cross-validation as a hyperparameter, and the probabilities should be corrected afterwards.

## When to use it?

The theory and the experiments together suggest the following order:

1. **Choose the right metric and the right threshold first.** Use PR-AUC or a cost-based measure, and set the threshold according to business costs ([Cost-sensitive learning](#cost-sensitive)). This step alone gives most of the recall gain that oversampling provides.
2. **Then try a class weight.** It has the same effect as duplication without the memory cost.
3. **Try oversampling as a hyperparameter.** It can help models that are flexible but structurally weak on the minority (shallow trees, kNN, neural networks with little data), or when there are very few minority examples. Choose which method and which ratio work with cross-validation, applying the resampling only to the training folds.
4. **Correct the probabilities.** If the model is to be used for probabilities, apply the prior-odds correction or [calibrate](#kalibrasyon) on an untouched validation set.

Avoid ADASYN on noisy data; if the minority consists of several separate clusters, use a small $k$ or try K-Means SMOTE, which clusters first and applies SMOTE within each cluster. Shrinking the majority class is an alternative; the [Undersampling](#undersampling) page covers those methods and the hybrid approaches that combine them with oversampling.

## Common problems and how to fix them

- **Resampling before the split.** Synthetic points derived from test examples enter training and the score comes out optimistic (PR-AUC 0.926 against 0.510 in the experiment). *Fix:* use imbalanced-learn's `Pipeline`; the resampling is then applied only during `fit`, to the training folds. Test and validation sets are never resampled ([Data leakage](#leakage)).
- **Inflated probabilities.** A model trained on balanced data gives probabilities much higher than the true risk. *Fix:* the prior-odds correction, or Platt or isotonic calibration on an untouched set.
- **Multiplying noise.** SMOTE and especially ADASYN fill in the surroundings of mislabelled minority examples. *Fix:* clean the noise first (Borderline-SMOTE's noise filter, ENN or [confident learning](#confident-learning)), or use hybrids such as SMOTE+ENN.
- **Placing examples between separate minority islands.** SMOTE fills the gap between distant neighbours. *Fix:* reduce $k$, use K-Means SMOTE, or check how many synthetic examples fall into majority neighbourhoods.
- **High dimensions and sparse data.** Distances lose their meaning and synthetic examples become meaningless mixtures ([Sparse data](#seyrek-veri)). *Fix:* prefer class weights and threshold tuning; reduce the dimension first if needed.
- **Meaningless in-between values in categorical variables.** On one-hot columns SMOTE produces values such as 0.3. *Fix:* use SMOTE-NC on mixed data and SMOTEN on fully categorical data.
- **Time series or grouped data.** Interpolating between examples of the same customer or from different times produces unrealistic examples and creates leakage. *Fix:* use grouped or time-based cross-validation; if possible, use class weights instead of resampling.

## Test yourself

<details><summary>1. A minority example is (2, 3), the chosen neighbour (6, 1) and u = 0.25. What point does SMOTE generate?</summary>

$(2 + 0.25 \times 4,\ 3 + 0.25 \times (-2)) = (3,\ 2.5)$.
</details>

<details><summary>2. You trained a model on data balanced to a 50% minority share; the true minority share is 2%. The model says 0.5 for an example. What is the true probability?</summary>

The odds are 1. The ratio of prior odds is $(0.5/0.5)/(0.02/0.98) = 49$. The true odds are $1/49$ and the probability is $1/50 = 0.02$. Even though the model says "fifty-fifty", the true risk is 2%.
</details>

<details><summary>3. What is the relationship between random oversampling and a class weight?</summary>

Copying an example $w$ times is the same as giving it weight $w$ in the loss function. In expectation, ROS sets up the same objective as a class weight of $n_0/n_1$ for the minority class; it only carries extra variance from the random draws and a memory cost.
</details>

<details><summary>4. In Borderline-SMOTE, m = 10. Of the 10 neighbours of one minority example 7 are majority, of another 10, of a third 3. Which one generates synthetic examples?</summary>

Only the first: $5 \le 7 < 10$, so it is in danger. The one with 10 majority neighbours is noise and the one with 3 is safe; neither generates examples.
</details>

<details><summary>5. In ADASYN, K = 4. Three minority examples have 0, 1 and 3 majority neighbours; 8 synthetic examples are to be generated in total. How many come from each?</summary>

$r = (0,\ 0.25,\ 0.75)$, which sums to 1, so the normalised values are the same. The numbers generated are $(0,\ 2,\ 6)$. Note: the example with 3 majority neighbours may be noise, and ADASYN puts most synthetic examples around it.
</details>

<details><summary>6. Why does SMOTE shrink the variance of the minority class?</summary>

A synthetic point is a weighted average of two minority examples: $(1 - u)x_i + u\,x_{nn}$. Even for two independent points the variance is $\sigma^2 E[(1-u)^2 + u^2] = \frac{2}{3}\sigma^2$; because neighbours are close to each other it is even smaller in practice. Synthetic examples stay inside the minority's convex hull and cannot leave it.
</details>

<details><summary>7. A team applied SMOTE, then split the data into training and test sets, and found a PR-AUC of 0.93. Can this score be trusted?</summary>

No. Synthetic points generated from the defective examples in the test set entered training, so near-copies of the test examples are in the training data. In the experiment on this page the same mistake raises PR-AUC from 0.510 to 0.926. SMOTE must be applied after the split, only to the training data (in cross-validation, only to the training folds).
</details>

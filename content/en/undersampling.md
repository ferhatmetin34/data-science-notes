## Why this topic?

**Undersampling** is the process of removing some of the majority-class examples from the training data of an imbalanced dataset. The removal can have two different purposes, and the methods split into two families accordingly:

- **Balancing:** shrinking the majority to the size of the minority or to a chosen ratio. Random undersampling, NearMiss and cluster centroids belong to this family. Most of the majority is thrown away.
- **Cleaning:** removing only the majority examples that sit on the class border or inside the minority and mislead the classifier. Tomek links, ENN, RENN and one-sided selection belong to this family. Most of the majority stays in place.

The [Imbalanced data](#dengesiz-veri) page briefly covers random undersampling and the probability correction; the [Oversampling](#oversampling) page derives the theory of methods that grow the minority. This page takes the undersampling family one by one, ends with the hybrid methods that combine the two families, and compares them all on the same data.

Throughout this page we will use a network security example. The duration and packet count of connections in a company's network are measured; a small share of connections are attacks (minority), the rest are normal (majority). The hand-worked example has 4 attacks and 10 normal connections (the values are scaled):

| Attack | Duration | Packets | | Normal | Duration | Packets |
|---|---|---|---|---|---|---|
| S1 | 1.0 | 1.0 | | N1 | 2.0 | 2.5 |
| S2 | 1.5 | 2.0 | | N2 | 3.5 | 3.4 |
| S3 | 2.5 | 1.5 | | N3 | 4.0 | 2.0 |
| S4 | 3.2 | 3.0 | | N4 | 5.0 | 4.0 |
| | | | | N5 | 5.5 | 5.5 |
| | | | | N6 | 6.0 | 3.0 |
| | | | | N7 | 4.5 | 6.0 |
| | | | | N8 | 7.0 | 5.0 |
| | | | | N9 | 6.5 | 6.5 |
| | | | | N10 | 3.0 | 5.0 |

N1 lies right in the middle of the attacks; N2 and N3 are on the border; N4–N9 are in the normal connections' own region.

**In short:** undersampling throws away majority examples. Balancing methods equalise the classes by throwing away most of the majority; cleaning methods throw away only the examples that blur the border. The two differ both in aim and in outcome.

## Random undersampling and its theory

**Random undersampling (RUS)** is the method that keeps each majority example independently with a probability $\beta$ (or picks a fixed number of majority examples at random) and keeps all of the minority.

### Case-control sampling: the slopes stay, the intercept shifts

Random undersampling is not a new idea in statistics. **Case-control studies**, used in epidemiology to study rare diseases, do exactly this: all patients (cases) and a small sample of healthy people (controls) are studied. Prentice and Pyke (1979) showed that in such a sample the slope coefficients of logistic regression are estimated correctly and only the intercept shifts. The reason can be seen from Bayes' rule. When we keep the majority with probability $\beta$, the probability $p_s$ in the sample and the true probability $p$ are linked like this:

$$p_s = \frac{p}{p + \beta\,(1 - p)} \quad\Longleftrightarrow\quad \operatorname{logit}(p_s) = \operatorname{logit}(p) - \ln\beta$$

**Terms:**
- $\beta$: the share of majority examples kept; $0 < \beta \le 1$. For example 0.1 means one tenth of the normal connections are kept.
- $p$: the probability that an example is an attack under the true distribution.
- $p_s$: the probability that the same example is an attack in the undersampled data. The denominator shows the majority's probability shrinking by $\beta$.
- $\operatorname{logit}(p) = \ln\frac{p}{1-p}$: the log-odds.

The identity on the right says this: if the true model is $\operatorname{logit}(p) = b_0 + w^\top x$, the model on the undersampled data is $\operatorname{logit}(p_s) = (b_0 - \ln\beta) + w^\top x$. The slopes $w$ are the same; only the intercept grows by $-\ln\beta$ ($+2.303$ for $\beta = 0.1$). In the Python section, on 400,000 observations generated from a truly logistic model, the full-data slopes are (1.012, −0.508, 0.811, 0.006), the undersampled slopes (1.012, −0.492, 0.813, −0.002), and the intercept shift is 2.307. But this result holds only if the model is correctly specified: on non-logistic data (make_classification) the slopes change too (for example from 0.916 to 0.624). King and Zeng (2001) brought this correction to the social sciences for rare events.

To get back to the true probability, the identity is inverted:

$$p = \frac{\beta\, p_s}{\beta\, p_s - p_s + 1}$$

In the Python section, the mean prediction of a logistic regression trained on undersampled data is 0.370; corrected with this formula it drops to 0.057 (true rate 0.058) and the Brier score falls from 0.174 to 0.047.

### The price: variance

The price of undersampling is lost information. Although the slopes stay unbiased, the estimate is made with less data and its variance grows. From the point of view of Fisher information, in a rare-event problem most of the information comes from the minority examples; so throwing away part of the majority costs little at first, but as $\beta$ becomes very small (for example down to an exact 1:1 balance) the loss grows quickly. This explains why undersampling makes sense for speed on large data (throwing away 90% of the majority to train ten times faster) and is harmful on small data.

The best way to recover the loss is **ensembling**. **EasyEnsemble** (Liu, Wu and Zhou, 2009) draws different random subsamples of the majority, trains a separate model on each and averages their predictions, so the whole majority is used. **Balanced random forest** (Chen, Liaw and Breiman, 2004) applies the same idea with a separate balanced bootstrap sample for each tree. Averaging lowers the variance of a single model, as derived on the [bagging](#bagging) page.

**In short:** random undersampling is case-control sampling: in a correctly specified logistic model it leaves the slopes unchanged and shifts the intercept by $-\ln\beta$. Its price is variance; ensembling (EasyEnsemble, balanced random forest) reduces that price.

## Cleaning methods

The origin of cleaning methods lies less in classification than in **editing the nearest neighbour rule**. Cover and Hart (1967) showed that the asymptotic error of the 1-NN rule is at most twice the Bayes error. The trouble is examples in regions where the classes overlap: an example sitting at random in such a region spreads the wrong class around itself. Wilson (1972) showed that by deleting examples that disagree with the majority of their neighbours, the error of 1-NN on the "edited" data gets much closer to the Bayes error. On imbalanced data this idea is applied only to majority examples: no minority example is deleted, because they are valuable.

### Tomek links

A **Tomek link** is a pair of examples from different classes that are each other's nearest neighbours (Tomek, 1976). Such a pair is either right on the class border or one of the examples is noise. The Tomek links method deletes the majority examples in these pairs (or, optionally, both examples).

**Example.** Look at each example's nearest neighbour. S2's nearest neighbour is N1 (0.71), and N1's nearest neighbour is S2: this is a Tomek link. S4 and N2 are also each other's nearest neighbours (0.50). There are no other Tomek links; for example, S1's nearest neighbour is S2, of the same class. The method deletes N1 and N2, leaving 8 normal connections. Tomek links deletes very few examples: only 47 of the 4,708 majority examples in the Python section.

### ENN, RENN and AllKNN

**ENN (Edited Nearest Neighbours)** is the method that looks at the $k$ nearest neighbours of each majority example and deletes the majority examples that are "misclassified" by their neighbours (Wilson, 1972). There are two definitions of "misclassified", and the sources disagree here: Wilson's original rule uses the neighbours' majority vote (`kind_sel="mode"`); imbalanced-learn's default is stricter and requires all neighbours to be from the majority class (`kind_sel="all"`), so a single minority neighbour is enough for deletion.

**Example ($k = 3$).** N1's neighbours are S2, S3 and S4: all three are attacks, so N1 is deleted. N3's neighbours are S4, N2 and S3: two are attacks, so it is deleted by majority vote. N2's neighbours are S4, N3 and N4, and N10's are N2, N7 and S4: each has one attack neighbour. By majority vote N2 and N10 stay (8 normal connections remain); by the "all" rule they are deleted too and only N4–N9 remain (6 normal connections).

**RENN (Repeated ENN)** repeats ENN until no example is deleted; since each deletion can expose new border points, the cleaning deepens. In the example RENN (with the "all" rule) leaves only N5, N7, N8 and N9. **AllKNN** (Tomek, 1976) applies ENN for $k = 1, 2, \dots, K$ in turn; a small $k$ cleans local noise and a larger $k$ cleans wider border regions.

### Neighbourhood cleaning rule

The **neighbourhood cleaning rule (NCR)** (Laurikkala, 2001) applies ENN in two steps: first it deletes majority noise with ENN, then it also deletes majority examples in the neighbourhood of minority examples that lead to the minority being misclassified. The aim is to clean the surroundings of the minority more aggressively, but still locally.

**In short:** cleaning methods delete majority examples that blur the class border. Tomek links deletes only mutual nearest-neighbour pairs, ENN deletes examples misclassified by their neighbours; RENN and AllKNN deepen this cleaning. Since most of the majority stays, the probabilities are not damaged much.

## Balancing methods: NearMiss and cluster centroids

### NearMiss 1, 2 and 3

**NearMiss** is a family of methods that select majority examples by their distance to the minority and keep as many majority examples as there are minority examples (Mani and Zhang, 2003):

- **NearMiss-1:** keeps the majority examples with the smallest average distance to their 3 nearest minority examples.
- **NearMiss-2:** keeps those with the smallest average distance to the 3 farthest minority examples, that is, those close to the minority as a whole.
- **NearMiss-3:** first marks, for each minority example, the $M$ nearest majority examples as candidates; then, among the candidates, selects those with the largest average distance to the minority. In this way every minority example has majority representatives around it.

**Example.** The average distance of each normal connection to its 3 nearest attacks is 1.042 for N1, 1.696 for N2, 1.787 for N3 and 2.967 for N10; the others are farther. NearMiss-1 keeps these four connections (N1, N2, N3, N10). The average distances to the 3 farthest attacks are 1.407 for N1, 2.414 for N3, 2.685 for N2 and 3.787 for N10; NearMiss-2 picks the same four. In NearMiss-3, the union of the 3 nearest normal neighbours of each attack is only N1, N2 and N3; the method can keep three examples instead of four, and imbalanced-learn issues a warning about this.

The theoretical problem of NearMiss is clear: it represents the majority with the examples most similar to the minority. The model never sees the majority's typical examples and cannot learn what normal connections look like; the majority's true distribution is heavily distorted. In the example, N4–N9 are all thrown away. In the experiment in the Python section, NearMiss-1 drops the PR-AUC of histogram-based boosting from 0.617 to 0.109 and its ROC-AUC from 0.862 to 0.663. The literature also reports NearMiss, especially NearMiss-1 and 2, among the methods that usually give the worst results.

### Cluster centroids

**Cluster centroids** is the method that splits the majority class into as many clusters as there are minority examples with K-Means and represents the majority by the cluster centres (Yen and Lee, 2009). The centres are not real examples; if desired, the real example nearest to each centre can be used instead (`voting="hard"` in imbalanced-learn). Unlike NearMiss, cluster centroids tries to represent all regions of the majority: each centre summarises a part of it.

**Example.** The centres of the four clusters are (3.17, 2.63), (5.50, 3.50), (3.75, 5.50) and (6.33, 5.67). The first centre is the mean of N1, N2 and N3, the second of N4 and N6, the third of N7 and N10, the fourth of N5, N8 and N9. Notice that the first centre is close to the attacks: N1 lying among the attacks pulls the centre towards them.

Clustering has a price: the centres smooth the class border and lose the majority's density (a dense region and a sparse region are each represented by a single centre). Keeping the weights of the centres proportional to the cluster sizes reduces this problem.

**In short:** NearMiss represents the majority with the examples closest to the minority and distorts its distribution; cluster centroids summarises the majority with cluster centres and represents all regions, but loses the density information.

## CNN and one-sided selection

**CNN (Condensed Nearest Neighbour)** is the method that searches for one of the smallest subsets with which the 1-NN rule classifies the whole training data correctly (Hart, 1968). It starts with all minority examples and a single random majority example. The majority examples are visited in turn; if the 1-NN on the subset misclassifies an example, that example is added to the subset. This is repeated until no addition is made. As a result, the examples in the interior of the majority are thrown away, because their neighbours already classify them correctly; only examples near the border remain. In the example CNN picks N6 as its random start and adds N1, N2 and N3.

CNN has two weaknesses. First, it keeps noisy examples on the border, because they are exactly the examples that get misclassified. Second, its result depends on the order in which the examples are visited. It is also slow: in the Python section, while the other methods run in under a second, CNN takes 13 seconds.

**One-sided selection (OSS)** (Kubat and Matwin, 1997) tries to fix these two problems with two steps: first it throws away the unnecessary interior majority examples with a single CNN-like pass, then it deletes the majority examples in Tomek links (border noise) from the remaining data. It is "one-sided" because it touches only one class (the majority).

## Hybrid methods: SMOTE + Tomek and SMOTE + ENN

Oversampling and cleaning complement each other: while SMOTE grows the minority it sometimes puts synthetic examples inside the majority; cleaning methods delete examples that overlap on the border. Batista et al. (2003, 2004) proposed combining the two:

- **SMOTE + Tomek:** SMOTE is applied first, then Tomek links (from both classes) are deleted. Synthetic and real examples overlapping on the border are cleaned.
- **SMOTE + ENN:** SMOTE first, then ENN. Since ENN deletes more examples, the cleaning is more aggressive.

Because these methods change both the minority and the majority, they also carry oversampling's problem of inflating the probabilities.

## Where do the sources disagree?

There are two points of disagreement. The first is in the definitions: ENN's "misclassified" criterion is a majority vote in Wilson's paper, while imbalanced-learn's default requires all neighbours to agree; two implementations with the same name delete different numbers of examples (2 against 4 in the example). The description of NearMiss-3 also varies between sources; some describe it as a one-step method, imbalanced-learn implements it in two steps. The second is in the evaluation: Batista et al. (2004) report that hybrid methods increase AUC, but in such studies the comparison is often made at threshold 0.5 or on few datasets. Studies that look at probability quality (van den Goorbergh et al., 2022) show that balancing methods seriously damage calibration. The experiment on this page draws a picture in between: cleaning methods neither gain nor lose, while balancing methods damage PR-AUC and the probabilities.

## Simulation

In the simulation you can compare ten methods on three different datasets. The classifier is a kNN (k = 15) trained on the remaining data.

<!-- sim -->

Some things worth trying (the numbers are averages over 8 different samples, with a minority share of 10%):

- **Label noise, cleaning:** a few majority examples have mixed into the minority's region. RENN deletes most of them and keeps 434 of the 453 majority examples; recall rises from 85% to 92%, precision stays at 71% and PR-AUC rises from 0.730 to 0.739. The mean prediction rises only from 10% to 13%.
- **Same data, balancing:** RUS shrinks the majority to 47 examples; recall rises to 100% but precision falls to 60% and the mean prediction inflates to 17%. OSS and CNN shrink the majority to 15 and 25 examples; precision falls to 32% and 57% and the mean prediction rises to 40–53%.
- **Ring-shaped majority, NearMiss-1 and cluster centroids:** the minority is a cluster in the middle of the majority. NearMiss-1 picks its 55 majority examples from right around the minority; the outer regions are not represented at all and precision drops from 100% to 36%. Cluster centroids covers the whole ring with the same number of centres and keeps PR-AUC (0.986).

## In Python

The code repeats the hand-worked example with imbalanced-learn (including the two ENN rules); tests the case-control theory on a correctly specified and a misspecified logistic model; compares 13 resampling methods with three models, plus two ensemble methods, on data with a 5% minority, using 2 repeats of 5-fold cross-validation; counts how many majority examples each method leaves; and finally applies the probability correction for random undersampling. scikit-learn 1.10 and imbalanced-learn 0.14 were used.

```python
import numpy as np, pandas as pd, time, warnings
from sklearn.datasets import make_classification
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import MiniBatchKMeans
from sklearn.metrics import average_precision_score, roc_auc_score, brier_score_loss
from imblearn.pipeline import make_pipeline
from imblearn.under_sampling import (RandomUnderSampler, TomekLinks, EditedNearestNeighbours, RepeatedEditedNearestNeighbours, AllKNN, NearMiss,
                                     ClusterCentroids, CondensedNearestNeighbour, OneSidedSelection, NeighbourhoodCleaningRule)
from imblearn.combine import SMOTETomek, SMOTEENN
from imblearn.ensemble import EasyEnsembleClassifier, BalancedRandomForestClassifier
warnings.filterwarnings("ignore")

# 1) Hand-worked example: 4 attacks (S1-S4), 10 normal connections (N1-N10); features are scaled duration and packet count
P = np.array([[1.0, 1.0], [1.5, 2.0], [2.5, 1.5], [3.2, 3.0]])
Nn = np.array([[2.0, 2.5], [3.5, 3.4], [4, 2], [5, 4], [5.5, 5.5], [6, 3], [4.5, 6], [7, 5], [6.5, 6.5], [3, 5]])
X = np.vstack([P, Nn]); y = np.r_[np.ones(4, int), np.zeros(10, int)]; ad = [f"S{i+1}" for i in range(4)] + [f"N{i+1}" for i in range(10)]
for s in [TomekLinks(), EditedNearestNeighbours(n_neighbors=3, kind_sel="mode"), EditedNearestNeighbours(n_neighbors=3, kind_sel="all"), RepeatedEditedNearestNeighbours(n_neighbors=3),
          NearMiss(version=1, n_neighbors=3), NearMiss(version=2, n_neighbors=3), CondensedNearestNeighbour(random_state=0)]:
    s.fit_resample(X, y); ad_ = type(s).__name__ + (f"-{s.version}" if hasattr(s, "version") else "") + (f" ({s.kind_sel})" if hasattr(s, "kind_sel") and type(s).__name__ == "EditedNearestNeighbours" else "")
    print(f"{ad_:38s} normals kept:", [ad[i] for i in s.sample_indices_ if y[i] == 0])
from sklearn.cluster import KMeans
Xr, yr = ClusterCentroids(estimator=KMeans(4, n_init=10, random_state=0), random_state=0).fit_resample(X, y); print("ClusterCentroids centres:", np.round(Xr[yr == 0], 2).tolist())

# 2) Undersampling and logistic regression: if the model is right the slopes stay, the intercept shifts by ln(beta) (case-control theory)
g = np.random.default_rng(1); Xb = g.normal(size=(400_000, 4)); w = np.array([1.0, -0.5, 0.8, 0.0])
yb = (g.random(len(Xb)) < 1 / (1 + np.exp(-(-4.5 + Xb @ w)))).astype(int)
beta = 0.1; keep = (yb == 1) | (g.random(len(yb)) < beta)
full = LogisticRegression(max_iter=3000).fit(Xb, yb); rus = LogisticRegression(max_iter=3000).fit(Xb[keep], yb[keep])
print(f"\nevent rate {yb.mean():.4f} | true slopes {w} | true intercept -4.5")
print("full-data coefficients:", np.round(full.coef_[0], 3), "intercept:", round(full.intercept_[0], 3))
print("RUS (beta=0.1) coeffs :", np.round(rus.coef_[0], 3), "intercept:", round(rus.intercept_[0], 3), "| intercept shift:", round(rus.intercept_[0] - full.intercept_[0], 3), "| -ln(beta):", round(-np.log(beta), 3))
Xm, ym = make_classification(400_000, n_features=4, n_informative=4, n_redundant=0, weights=[0.98], class_sep=1.0, flip_y=0, random_state=1)
keep = (ym == 1) | (g.random(len(ym)) < beta)
f2 = LogisticRegression(max_iter=3000).fit(Xm, ym); r2 = LogisticRegression(max_iter=3000).fit(Xm[keep], ym[keep])
print("if the model is wrong (make_classification): full", np.round(f2.coef_[0], 3), "| RUS", np.round(r2.coef_[0], 3))

# 3) Comparison: 5% minority, 6 features, 2 repeats x 5 folds; resampling only in the training folds
samplers = {"none": None, "RUS": RandomUnderSampler(random_state=0), "Tomek": TomekLinks(), "ENN": EditedNearestNeighbours(), "RENN": RepeatedEditedNearestNeighbours(),
            "AllKNN": AllKNN(), "NearMiss-1": NearMiss(version=1), "NearMiss-3": NearMiss(version=3), "ClusterCentroids": ClusterCentroids(estimator=MiniBatchKMeans(n_init=3, random_state=0), random_state=0),
            "CNN": CondensedNearestNeighbour(random_state=0), "OSS": OneSidedSelection(random_state=0), "NCR": NeighbourhoodCleaningRule(),
            "SMOTE+Tomek": SMOTETomek(random_state=0), "SMOTE+ENN": SMOTEENN(random_state=0)}
models = {"logistic": lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)), "HGB": lambda: HistGradientBoostingClassifier(random_state=0),
          "kNN k=15": lambda: make_pipeline(StandardScaler(), KNeighborsClassifier(15))}
rows = []
for seed in range(2):
    Xs, ys = make_classification(5000, n_features=6, n_informative=4, n_redundant=1, weights=[0.95], class_sep=0.8, flip_y=0.02, random_state=10 + seed)
    cv = StratifiedKFold(5, shuffle=True, random_state=seed)
    for mn, mk in models.items():
        for sn, s in samplers.items():
            t = time.perf_counter(); pipe = make_pipeline(s, mk()) if s is not None else mk()
            p = cross_val_predict(pipe, Xs, ys, cv=cv, method="predict_proba")[:, 1]
            rows.append({"model": mn, "resampling": sn, "PR-AUC": average_precision_score(ys, p), "ROC-AUC": roc_auc_score(ys, p), "Brier": brier_score_loss(ys, p), "mean prob.": p.mean(), "time (s)": time.perf_counter() - t})
    for mn, m in {"EasyEnsemble (10 x RUS + AdaBoost)": EasyEnsembleClassifier(10, random_state=0), "BalancedRandomForest": BalancedRandomForestClassifier(300, sampling_strategy="all", replacement=True, bootstrap=False, n_jobs=-1, random_state=0)}.items():
        t = time.perf_counter(); p = cross_val_predict(m, Xs, ys, cv=cv, method="predict_proba")[:, 1]
        rows.append({"model": mn, "resampling": "(built in)", "PR-AUC": average_precision_score(ys, p), "ROC-AUC": roc_auc_score(ys, p), "Brier": brier_score_loss(ys, p), "mean prob.": p.mean(), "time (s)": time.perf_counter() - t})
R = pd.DataFrame(rows).groupby(["model", "resampling"], sort=False).mean().round(3); print("\ntrue rate ~", round(ys.mean(), 3)); print(R.to_string())

# 4) Majority counts left (on the whole first dataset)
Xs, ys = make_classification(5000, n_features=6, n_informative=4, n_redundant=1, weights=[0.95], class_sep=0.8, flip_y=0.02, random_state=10)
print("\nmajority count, before:", int((ys == 0).sum()), "| after:", {k: int((s.fit_resample(Xs, ys)[1] == 0).sum()) for k, s in samplers.items() if s is not None and "SMOTE" not in k})

# 5) Correcting the RUS probability: p = beta * p_s / (beta * p_s - p_s + 1)
cv = StratifiedKFold(5, shuffle=True, random_state=0); b = (ys == 1).sum() / (ys == 0).sum()
p_s = cross_val_predict(make_pipeline(RandomUnderSampler(random_state=0), StandardScaler(), LogisticRegression(max_iter=2000)), Xs, ys, cv=cv, method="predict_proba")[:, 1]
p_c = b * p_s / (b * p_s - p_s + 1)
print(f"beta = {b:.4f} | true rate {ys.mean():.4f} | RUS mean prob. {p_s.mean():.4f}, Brier {brier_score_loss(ys, p_s):.4f} | corrected {p_c.mean():.4f}, Brier {brier_score_loss(ys, p_c):.4f}")
```

Output:

```
TomekLinks                             normals kept: ['N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10']
EditedNearestNeighbours (mode)         normals kept: ['N2', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10']
EditedNearestNeighbours (all)          normals kept: ['N4', 'N5', 'N6', 'N7', 'N8', 'N9']
RepeatedEditedNearestNeighbours        normals kept: ['N5', 'N7', 'N8', 'N9']
NearMiss-1                             normals kept: ['N1', 'N2', 'N3', 'N10']
NearMiss-2                             normals kept: ['N1', 'N3', 'N2', 'N10']
CondensedNearestNeighbour              normals kept: ['N6', 'N1', 'N2', 'N3']
ClusterCentroids centres: [[3.75, 5.5], [6.33, 5.67], [5.5, 3.5], [3.17, 2.63]]

event rate 0.0254 | true slopes [ 1.  -0.5  0.8  0. ] | true intercept -4.5
full-data coefficients: [ 1.012 -0.508  0.811  0.006] intercept: -4.511
RUS (beta=0.1) coeffs : [ 1.012 -0.492  0.813 -0.002] intercept: -2.204 | intercept shift: 2.307 | -ln(beta): 2.303
if the model is wrong (make_classification): full [-0.173 -0.382  0.916  0.537] | RUS [-0.218 -0.492  0.624  0.319]

true rate ~ 0.059
                                                     PR-AUC  ROC-AUC  Brier  mean prob.  time (s)
model                              resampling                                                    
logistic                           none               0.345    0.768  0.046       0.059     0.059
                                   RUS                0.274    0.777  0.187       0.394     0.031
                                   Tomek              0.346    0.768  0.046       0.060     0.081
                                   ENN                0.346    0.767  0.046       0.066     0.090
                                   RENN               0.343    0.767  0.047       0.069     0.393
                                   AllKNN             0.345    0.767  0.047       0.067     0.205
                                   NearMiss-1         0.231    0.767  0.172       0.382     0.062
                                   NearMiss-3         0.307    0.741  0.186       0.418     0.051
                                   ClusterCentroids   0.301    0.776  0.183       0.397     0.737
                                   CNN                0.311    0.776  0.091       0.252    14.058
                                   OSS                0.342    0.768  0.047       0.060     0.108
                                   NCR                0.345    0.767  0.047       0.066     0.121
                                   SMOTE+Tomek        0.292    0.777  0.180       0.381     0.138
                                   SMOTE+ENN          0.290    0.777  0.200       0.399     0.175
HGB                                none               0.617    0.862  0.033       0.042     0.868
                                   RUS                0.488    0.851  0.141       0.274     0.312
                                   Tomek              0.615    0.862  0.033       0.044     0.816
                                   ENN                0.602    0.864  0.034       0.052     0.823
                                   RENN               0.584    0.865  0.036       0.056     1.156
                                   AllKNN             0.597    0.863  0.034       0.054     0.970
                                   NearMiss-1         0.109    0.663  0.516       0.643     0.338
                                   NearMiss-3         0.328    0.761  0.215       0.385     0.306
                                   ClusterCentroids   0.540    0.862  0.120       0.250     0.564
                                   CNN                0.569    0.838  0.046       0.118    13.404
                                   OSS                0.610    0.858  0.033       0.045     0.724
                                   NCR                0.615    0.860  0.033       0.052     0.739
                                   SMOTE+Tomek        0.612    0.858  0.060       0.147     0.790
                                   SMOTE+ENN          0.578    0.861  0.075       0.154     0.858
kNN k=15                           none               0.555    0.835  0.036       0.042     0.052
                                   RUS                0.502    0.854  0.120       0.309     0.041
                                   Tomek              0.555    0.835  0.036       0.043     0.101
                                   ENN                0.548    0.836  0.035       0.048     0.111
                                   RENN               0.541    0.841  0.036       0.051     0.408
                                   AllKNN             0.547    0.839  0.035       0.050     0.211
                                   NearMiss-1         0.331    0.759  0.150       0.338     0.072
                                   NearMiss-3         0.317    0.769  0.180       0.401     0.061
                                   ClusterCentroids   0.533    0.864  0.120       0.317     0.319
                                   CNN                0.572    0.861  0.052       0.178    13.011
                                   OSS                0.557    0.835  0.036       0.043     0.126
                                   NCR                0.551    0.840  0.035       0.049     0.139
                                   SMOTE+Tomek        0.490    0.845  0.102       0.197     0.164
                                   SMOTE+ENN          0.396    0.842  0.125       0.218     0.188
EasyEnsemble (10 x RUS + AdaBoost) (built in)         0.318    0.800  0.212       0.461     3.046
BalancedRandomForest               (built in)         0.563    0.870  0.090       0.257     5.066

majority count, before: 4708 | after: {'RUS': 292, 'Tomek': 4661, 'ENN': 4413, 'RENN': 4312, 'AllKNN': 4369, 'NearMiss-1': 292, 'NearMiss-3': 292, 'ClusterCentroids': 292, 'CNN': 571, 'OSS': 4649, 'NCR': 4306}
beta = 0.0620 | true rate 0.0584 | RUS mean prob. 0.3703, Brier 0.1744 | corrected 0.0572, Brier 0.0472
```

The table separates the two families clearly. Cleaning methods (Tomek, ENN, RENN, AllKNN, OSS, NCR) keep 91–99% of the majority; for all three models PR-AUC is almost the same as without resampling, and the probabilities stay nearly calibrated (in the logistic model the mean probability is 0.059–0.069, the true rate 0.059). Balancing methods (RUS, NearMiss, cluster centroids) shrink the majority from 4,708 to 292, and all of them lower PR-AUC; the heaviest loss is with NearMiss-1 (from 0.617 to 0.109 in boosting). The probabilities are damaged too: in the logistic model the mean prediction rises to 0.38–0.42 and the Brier score quadruples. Of the ensemble methods, balanced random forest gives the highest ROC-AUC (0.870) but falls behind unbalanced boosting in PR-AUC (0.563 against 0.617). CNN is the only balancing method that raises PR-AUC, if only slightly, for kNN (from 0.555 to 0.572), but it is a hundred times slower than the others.

**In short:** cleaning methods are safe but usually gain little; balancing methods throw away information and damage PR-AUC and the probabilities. The strongest case for undersampling is speed; then too the probabilities must be corrected, and ensembling is preferable.

## Which one when?

- **If the data is very large and training is expensive:** shrink the majority with random undersampling, but not to an exact 1:1 (for example 1:5 or 1:10). Correct the probabilities with $p = \beta p_s / (\beta p_s - p_s + 1)$, or in logistic regression add $\ln\beta$ to the intercept. To reduce the variance loss, average models trained on several different subsamples (the EasyEnsemble idea).
- **If there is label noise on the border:** clean with ENN, RENN or Tomek links; these help especially local models such as kNN. Check how many examples the cleaning deletes.
- **If the minority's surroundings are full of majority examples and SMOTE is to be used:** reduce the overlap of synthetic examples with SMOTE + Tomek or SMOTE + ENN.
- **Usually avoid NearMiss.** Representing the majority with the examples most similar to the minority distorts the distribution. If a small number of representatives is needed, cluster centroids is safer.
- **In every case:** apply the resampling only to the training folds ([Data leakage](#leakage)), evaluate with a threshold-free metric such as PR-AUC on an untouched test set, choose the threshold by cost ([Cost-sensitive learning](#cost-sensitive)) and [calibrate](#kalibrasyon) if probabilities are needed.

## Common problems and how to fix them

- **Inflated probabilities.** A model trained on balanced data gives probabilities much higher than the true risk. *Fix:* the probability correction with $\beta$; in logistic regression, correct the intercept by $\ln\beta$; or calibrate on an untouched set.
- **Lost information and unstable models.** Throwing away 95% of the majority raises the model's variance; different random seeds give very different models. *Fix:* choose a less aggressive ratio, average models trained on several subsamples (EasyEnsemble, balanced random forest), or use a class weight instead of undersampling.
- **A distorted majority distribution.** NearMiss represents the majority only with border examples. *Fix:* cluster centroids or random undersampling; a sampling that represents all regions.
- **Over-cleaning.** If the classes overlap heavily, RENN and AllKNN can delete a large part of the majority and shift the border too far in favour of the minority. *Fix:* monitor the number of deleted examples, and choose $k$ and the rule ("mode" or "all") with cross-validation.
- **Slow methods.** CNN and RENN are very slow on large data. *Fix:* first shrink the data with random undersampling, then apply cleaning; or use only single-pass methods such as Tomek links.
- **Resampling before the split.** Even cleaning methods carry the neighbourhood information of test examples into training. *Fix:* imbalanced-learn's `Pipeline`; test and validation sets are never resampled.
- **Group and time structure.** Dropping some of a user's connections and keeping others can lead to leakage and biased sampling. *Fix:* sample by group or by time and use grouped cross-validation.

## Test yourself

<details><summary>1. A model trained by keeping 5% of the majority says 0.6 for an example. What is the true probability?</summary>

$p = \beta p_s / (\beta p_s - p_s + 1) = 0.05 \times 0.6 / (0.03 - 0.6 + 1) = 0.03 / 0.43 = 0.070$. Even though the model says 60%, the true risk is about 7%.
</details>

<details><summary>2. A correctly specified logistic regression gives an intercept of −5.0 and an age coefficient of 0.03 on the full data. What values would be expected if it were trained keeping 10% of the majority?</summary>

The age coefficient would still be about 0.03; the slopes do not change. The intercept would be $-5.0 - \ln 0.1 = -5.0 + 2.303 = -2.70$.
</details>

<details><summary>3. A is a minority example and B a majority example. A's nearest neighbour is B, but B's nearest neighbour is another majority example C. Are A and B a Tomek link?</summary>

No. A Tomek link requires the two examples to be each other's nearest neighbours. Since B's nearest neighbour is C, there is no link, and Tomek links does not delete B.
</details>

<details><summary>4. One of a majority example's 3 neighbours is a minority example. Does ENN delete it?</summary>

It depends on the rule. Under Wilson's majority-vote rule (mode), 2 of the 3 neighbours are majority, so the example is kept. Under imbalanced-learn's default "all" rule, all neighbours must be majority, so the example is deleted.
</details>

<details><summary>5. Why does NearMiss-1 often give poor results?</summary>

It keeps only the majority examples closest to the minority. The model never sees the majority's typical examples and the majority's distribution is heavily distorted; it cannot learn how to classify majority examples in distant regions. In the experiment the PR-AUC of boosting falls from 0.617 to 0.109.
</details>

<details><summary>6. Why is CNN sensitive to noise, and how does OSS fix this?</summary>

CNN adds the examples that the 1-NN on the subset misclassifies; noisy examples on the border are exactly the misclassified ones, so they are kept. After the CNN-like step, OSS deletes the majority examples in Tomek links and so cleans this border noise.
</details>

<details><summary>7. In data with 10 million rows there are 0.5% events and training a model takes hours. What approach would you suggest?</summary>

Shrink the majority with random undersampling, for example to 10% of it (the class ratio goes from 1:199 to about 1:20), speed up training and correct the probabilities with $\beta = 0.1$. To reduce the variance loss, average models trained on several different subsamples. Avoid methods that distort the distribution, such as NearMiss, and an exact 1:1 balance; evaluate with PR-AUC on an untouched test set.
</details>

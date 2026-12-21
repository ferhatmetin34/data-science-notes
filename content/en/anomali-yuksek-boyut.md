## Why this topic exists

Most methods on the earlier pages rest on distance: how far a point is from its neighbours, how much it strays from its cluster centre, or its local density. These methods work well on data with a few variables, but customer, sensor or transaction data has dozens, sometimes hundreds, of variables. **High-dimensional anomaly detection** covers the problem that distance-based scores lose their meaning as the number of variables grows, and the methods developed against it. This page first explains the problem itself, the curse of dimensionality, and then two ways out: searching for the **subspaces** where outlyingness shows up, and **Isolation Forest**, which measures outlyingness without using distances.

**In short:** as the number of dimensions grows, distances become alike and outlyingness hides in a few variables; the remedy is either to find the right subspaces or to measure how easily a point is isolated instead of distance.

## The curse of dimensionality

The **curse of dimensionality** is the general name for the fact that, as the number of dimensions grows, data fills the space sparsely and distances lose their power to discriminate. For anomaly detection its most important consequence is the **concentration of distances**: Beyer and colleagues (1999) show that when the variables are independent and similarly distributed, the relative gap between the distances of the farthest and nearest points to a query point goes to zero as the dimension grows:

$$\lim_{d \to \infty} \frac{D_{\max} - D_{\min}}{D_{\min}} = 0$$

**Terms:**
- $d$: the number of dimensions (variables).
- $D_{\max}$, $D_{\min}$: the largest and smallest distance from the data points to a query point.

The intuition is this: the squared Euclidean distance is the sum of squared differences in each dimension. As the number of dimensions grows this sum grows, but by the law of large numbers its relative fluctuation shrinks; all points look roughly equally far from the query point. In the experiment below, with 500 random points this ratio is 40.7 in 2 dimensions and drops to 0.11 in 1000 dimensions.

The second and more important problem for anomaly detection is the effect of **irrelevant variables**. If a machine fault breaks only the co-movement of two sensors, the ordinary noise of the other 50 sensors is added to the distance and drowns the deviation in the two sensors. Aggarwal (2017) sums this up as "outliers hide in subspaces": a point can look ordinary when all variables are considered together, yet be clearly outlying when the right two or three variables are considered. Different outliers may show up in different subspaces, so a single dimension reduction (for example PCA) is not always enough.

**In short:** as dimension grows, distances move closer together and irrelevant variables hide outlyingness; outlyingness usually shows up in a small subset of the variables.

## Subspace methods

**Subspace anomaly detection** is the general name for methods that compute the outlier score in selected subsets of the variables instead of all of them, and combine the results. With $d$ variables there are $2^d - 1$ subsets, so trying them all is impossible; methods either pick subspaces at random or search for them cleverly.

**Feature bagging** (Lazarevic and Kumar, 2005) is the simplest route: in each round a random number of variables between $d/2$ and $d - 1$ is chosen, LOF is computed in this subspace, and the rounds' scores are combined. The combination is either a sum of (standardised) scores or each point's best rank across rounds. The idea is the same as [bagging](#bagging): the average of detectors that are each noisy is more stable, and some rounds leave out part of the irrelevant variables.

**HiCS** (Keller and colleagues, 2012) searches for **high-contrast** subspaces instead of picking variables at random: if the variables in a subspace depend on each other (the conditional distribution of one changes clearly with the others), that subspace carries a relation and points that break it show up there. **SOD** (subspace outlier degree, Kriegel and colleagues, 2009) finds, for each point, the axes along which its neighbours vary least and measures the point's deviation along those axes. **ABOD** (angle-based outlier detection, Kriegel and colleagues, 2008) looks at angles instead of distances: vectors drawn from a point inside a cluster to the other points spread in all directions and the angles between them vary a lot; seen from an outlier at the edge, all points lie in a narrow cone and the variance of the angles is small. Angles do not concentrate as fast as distances in high dimensions.

**In short:** subspace methods compute the score on subsets of the variables; feature bagging combines the scores of random subsets, HiCS searches for groups of dependent variables, and SOD and ABOD look at each point's own local axes or angles.

## Isolation Forest

**Isolation Forest** (Liu, Ting and Zhou, 2008) is an anomaly detection method based on directly **isolating** outliers instead of modelling normal points. The key observation is that outliers are both few and different from the rest, so random cuts of the data separate an outlier from the others in far fewer steps. The method computes no distances or densities.

Each **isolation tree** is built as follows: a random subsample of size ψ is drawn from the data; a random variable and a random cut point between that variable's smallest and largest value at this node are chosen; the data is split in two, and the same is repeated in each part until every point is alone or the depth limit $\lceil \log_2 \psi \rceil$ is reached. The number of cuts a point passes from root to leaf is its **path length** $h(x)$. The score is computed from the average path length over $t$ trees:

$$s(x, \psi) = 2^{-\frac{\mathbb{E}[h(x)]}{c(\psi)}}, \qquad c(n) = 2H(n - 1) - \frac{2(n - 1)}{n}, \qquad H(i) \approx \ln i + 0.5772$$

**Terms:**
- $h(x)$: the number of cuts $x$ passes in a tree until it is alone. For leaves left at the depth limit holding $m$ points, $c(m)$ is added; that is, the average extra path of the points not yet separated is estimated.
- $\mathbb{E}[h(x)]$: the average of the path lengths over all trees.
- $c(n)$: the average path length of an unsuccessful search in a tree of $n$ points; it comes from the theory of binary search trees and is the normaliser that makes the score independent of ψ. $c(256) = 10.24$.
- $H(i)$: the harmonic number; 0.5772 is the Euler–Mascheroni constant.
- $s$: a score between 0 and 1. If the average path equals $c(\psi)$, then $s = 0.5$; as the path approaches zero $s$ goes to 1, and as it approaches the tree depth $s$ goes to 0. Values near 1 mean clear outlyingness; values around 0.5 for all points mean there is no clear outlier.

### Worked example

Take the points 1, 2, 3, 4 and 10 in one dimension. The first cut point is chosen uniformly at random between 1 and 10. If the cut falls between 4 and 10, then 10 is isolated with one cut; the probability is $(10 - 4)/(10 - 1) = 6/9 = 0.67$. Isolating 2 with one cut is impossible, because it has points on both sides; at least two cuts are needed. That is why extreme, distant points have short paths. In the experiment below, over 100 thousand random cuts the share isolating 10 at the first cut comes out at 0.666.

### Why subsampling?

Isolation Forest's trees see not all the data but a small subsample; the suggested values are ψ = 256 and t = 100. This has two benefits. The first is speed: each tree's size depends on ψ, the total training cost is $O(t\,\psi\log\psi)$ and the scoring cost is $O(t\log\psi)$ per point, growing linearly with the data size. The second is reducing **masking** and **swamping**. If outliers form a tight group, many cuts are needed to isolate the group in the full data (masking); if normal points are very close to outliers, they can wrongly look outlying (swamping). A small subsample contains only a few points of the group, and these are easily separated. In the experiment below, on a tight outlying group of 60 points, AUC is 1.000 at ψ = 16–64 and drops to 0.973 when ψ equals the whole data (2060).

### Limits and extended Isolation Forest

Standard Isolation Forest cuts are parallel to the axes. This creates horizontal and vertical "shadow" bands aligned with the clusters on the score map: an empty region between two clusters shares an x or y range with both clusters and scores lower than it should. The **extended Isolation Forest** of Hariri and colleagues (2019) makes the cuts with hyperplanes of random slope and removes these artificial bands.

The second limit of Isolation Forest is outliers that are hard to isolate. A point in a gap surrounded on all sides by normal data, like the middle of a ring, or a point that only breaks the relation between variables, is not easily separated by random cuts. In high dimensions, most randomly chosen variables may be irrelevant and the trees spend their cuts on variables where the outlyingness does not show; Isolation Forest then struggles as much as distance-based methods. The `max_features` parameter of scikit-learn's `IsolationForest` gives each tree a subset of the variables, allowing it to be combined with feature bagging.

**In short:** Isolation Forest isolates points with random cuts and treats short-path points as outliers; subsampling makes it fast and robust to masking, the extended version removes the artificial bands of axis-parallel cuts, but enclosed gaps and outliers that only break relations are hard cases.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Impact of the curse of dimensionality | The result of Beyer and colleagues is for independent, similarly distributed variables; since real variables are dependent, some sources say the problem is overstated | If the effective dimension is low, distances stay meaningful; the real danger is irrelevant variables |
| Isolation Forest score threshold | The original paper reads values around 0.5 as "no outlier" and near 1 as "outlier"; scikit-learn's `score_samples` gives the negated score and `decision_function` a version shifted by the threshold | Check the library's sign and shift convention; use the ranking |
| ψ and t | The original suggestion is ψ = 256, t = 100; some implementations use the whole data as ψ | Start with 256 on large data; lower ψ if outliers form tight groups |
| `contamination` | In scikit-learn it only sets the label threshold; some accounts say it changes the model | Scores do not depend on `contamination`; choose the threshold deliberately |
| Subspace selection | Feature bagging picks at random, HiCS by dependence, SOD per point | If relations between variables are clear, start with HiCS or SOD, otherwise with feature bagging |

**In short:** the severity of the curse of dimensionality, the sign and threshold of the Isolation Forest score, the value of ψ and the subspace selection strategy vary across sources.

## Simulation: isolation score map

The simulation builds an Isolation Forest from scratch on two-dimensional data and shows each location's score with the background colour. The number of trees, the subsample size and the type of cut can be changed.

<!-- sim -->

A few things worth trying:

- **One cluster:** the number of true outliers among the top 6 scores is 4–5 and AUC is 0.99; the outliers' mean score is 0.67, the normal points' 0.45–0.47.
- **Two clusters, axis-parallel vs oblique cuts:** with axis-parallel cuts the shadow bands aligned with the clusters are visible and the top 6 scores hold 2–4 true outliers. With oblique cuts the bands disappear and 4 outliers reach the top in every trial.
- **Ring:** the outliers in the middle of the ring are hard to catch with both cut types; the top 6 scores hold only 1 true outlier and AUC stays between 0.74 and 0.97.
- **Lower the number of trees to 3:** the score map becomes noisy and the number of true outliers among the top 6 drops to 0–2.
- **Lower ψ to 16:** the trees see the shape of the data only roughly and AUC drops to 0.84–0.87; at ψ = 256 it is 0.99.

**In short:** Isolation Forest works well on a single cluster and on separate clusters, oblique cuts remove the axis-aligned bands, and enclosed gaps are the method's weak point.

## In Python

We ran four experiments: the concentration of distances with dimension on random data; comparing kNN, LOF, Isolation Forest, feature bagging and an ideal model that looks only at the right two sensors, on machine data where faults show up in only two sensors and the other sensors are noise; the effect of ψ on a tight outlying group; and checking the hand-worked example and $c(\psi)$.

```python
import numpy as np, pandas as pd
from sklearn.neighbors import NearestNeighbors, LocalOutlierFactor
from sklearn.ensemble import IsolationForest
from sklearn.metrics import roc_auc_score

# 1) Concentration of distances: relative gap between the farthest and nearest neighbour
r = np.random.default_rng(0); rows = []
for d in [2, 10, 100, 1000]:
    X = r.uniform(size=(500, d)); q = r.uniform(size=d)
    dist = np.linalg.norm(X - q, axis=1)
    rows.append([d, f"{dist.min():.2f}", f"{dist.max():.2f}", f"{(dist.max() - dist.min()) / dist.min():.2f}"])
print("1) Distances from a query point to 500 random points")
print(pd.DataFrame(rows, columns=["dimension", "nearest", "farthest", "(farthest - nearest) / nearest"]).to_string(index=False))

# 2) Outlyingness in only 2 variables, the rest is noise: machine sensors
def data(noise, r):
    n, m = 1000, 20
    z = r.normal(size=n); A = np.c_[z, z + 0.3 * r.normal(size=n)]          # 2 sensors moving together
    a = r.choice([-1, 1], m) * r.uniform(1, 2, m); B = np.c_[a, -a]          # faults that break the relation
    X = np.r_[A, B]; G = r.normal(size=(n + m, noise))                        # irrelevant sensors
    return np.c_[X, G], np.r_[np.zeros(n), np.ones(m)]
def knn(X, k=10): return NearestNeighbors(n_neighbors=k + 1).fit(X).kneighbors(X)[0][:, -1]
def lof(X, k=20): return -LocalOutlierFactor(n_neighbors=k).fit(X).negative_outlier_factor_
def iforest(X): return -IsolationForest(n_estimators=200, random_state=0).fit(X).score_samples(X)
def true_subspace(X): return lof(X[:, :2])        # ideal (normally unknown) model looking only at the 2 relevant sensors
def bagging(X, T=25, rr=np.random.default_rng(7)):    # Lazarevic and Kumar: LOF in random subspaces, scores summed
    d = X.shape[1]; s = np.zeros(len(X))
    for _ in range(T):
        f = rr.choice(d, rr.integers(d // 2, d) if d > 2 else d, replace=False)
        v = lof(X[:, f]); s += (v - v.mean()) / v.std()
    return s
rows = []
for g in [0, 5, 20, 50, 100]:
    X, y = data(g, np.random.default_rng(1))
    rows.append([g + 2] + [f"{roc_auc_score(y, f(X)):.3f}" for f in (knn, lof, iforest, bagging, true_subspace)])
print("\n2) 2 relevant + noise sensors, 20 faults: AUC")
print(pd.DataFrame(rows, columns=["dimension", "kNN", "LOF", "Isolation Forest", "feature bagging + LOF", "LOF, true 2 sensors"]).to_string(index=False))

# 3) Isolation Forest: subsample size ψ and a tight outlying group (masking)
r = np.random.default_rng(2)
N = r.normal(size=(2000, 2)); group = r.normal([4, 4], 0.1, size=(60, 2))
X3 = np.r_[N, group]; y3 = np.r_[np.zeros(2000), np.ones(60)]
rows = []
for psi in [16, 64, 256, 1024, 2060]:
    s = -IsolationForest(n_estimators=200, max_samples=psi, random_state=0).fit(X3).score_samples(X3)
    rows.append([psi, f"{roc_auc_score(y3, s):.3f}", f"{s[2000:].mean():.3f}", f"{s[:2000].mean():.3f}"])
print("\n3) Tight outlying group of 60 points: effect of ψ (score = 2^(-E[h]/c(ψ)))")
print(pd.DataFrame(rows, columns=["ψ", "AUC", "group mean score", "normal mean score"]).to_string(index=False))

# 4) Hand example: probability that the first random cut isolates 10 among 1, 2, 3, 4, 10
r = np.random.default_rng(3); x = np.array([1, 2, 3, 4, 10.]); t = r.uniform(1, 10, 100000)
print(f"\n4) Share of first cuts isolating 10: {np.mean(t > 4):.3f} (formula 6/9 = {6/9:.3f})")
H = lambda i: np.log(i) + 0.5772156649
c = lambda n: 2 * H(n - 1) - 2 * (n - 1) / n
print(f"   c(256) = {c(256):.2f}, c(5) = {c(5):.2f}")
```

Output:

```
1) Distances from a query point to 500 random points
 dimension nearest farthest (farthest - nearest) / nearest
         2    0.03     1.27                          40.73
        10    0.34     1.91                           4.65
       100    3.39     4.60                           0.36
      1000   12.32    13.63                           0.11

2) 2 relevant + noise sensors, 20 faults: AUC
 dimension   kNN   LOF Isolation Forest feature bagging + LOF LOF, true 2 sensors
         2 0.995 0.999            0.977                 0.999               0.999
         7 0.935 0.974            0.775                 0.929               0.999
        22 0.669 0.690            0.545                 0.765               0.999
        52 0.635 0.624            0.608                 0.640               0.999
       102 0.642 0.644            0.631                 0.632               0.999

3) Tight outlying group of 60 points: effect of ψ (score = 2^(-E[h]/c(ψ)))
   ψ   AUC group mean score normal mean score
  16 1.000            0.674             0.492
  64 1.000            0.739             0.466
 256 0.999            0.678             0.452
1024 0.979            0.614             0.449
2060 0.973            0.587             0.445

4) Share of first cuts isolating 10: 0.666 (formula 6/9 = 0.667)
   c(256) = 10.24, c(5) = 2.33
```

What the results show:

- **Concentration:** the relative gap between the farthest and nearest point is 40.7 in 2 dimensions, 4.7 in 10, 0.36 in 100 and 0.11 in 1000. In 1000 dimensions the nearest point is 12.3 units away and the farthest 13.6.
- **Irrelevant sensors:** with only the two relevant sensors, all methods have AUC 0.98–1.00. Adding 20 noise sensors (22 dimensions) drops kNN to 0.67, LOF to 0.69, Isolation Forest to 0.55 and feature bagging to 0.77. With 100 noise sensors all are around 0.63–0.64. The model that looks only at the right two sensors is at 0.999 in every dimension. The problem is not the methods themselves but the subspace where the outlyingness hides; feature bagging helps a little but does not replace finding the right subspace.
- **ψ and masking:** on the tight group of 60 points, AUC is 0.999–1.000 for ψ between 16 and 256; it drops to 0.979 at ψ = 1024 and to 0.973 on the whole data (2060). The group's mean score also falls from 0.74 at ψ = 64 to 0.59 on the whole data.
- **Hand example:** the share of first cuts isolating 10 is 0.666 (formula 0.667). $c(256) = 10.24$ and $c(5) = 2.33$.

**In short:** as dimension grows distances lose their discriminating power, irrelevant variables hamper all methods and the largest gain comes from finding the right subspace; in Isolation Forest a small subsample reduces masking.

## Common problems and how to solve them

**Anomaly detection gets worse as variables are added.** Irrelevant variables are drowning the outlyingness. Select variables with domain knowledge, search for subspaces by dependence between variables (HiCS), or combine random subspaces with feature bagging or `max_features`.

**All points have very similar scores.** Distances have concentrated. Reduce the effective dimension with PCA or an [autoencoder](#autoencoder), or switch to angle-based (ABOD) or subspace methods.

**Isolation Forest misses points in the gap between clusters.** The shadow bands of axis-parallel cuts make these points look normal. Use extended Isolation Forest or apply it after rotating the variables with PCA.

**Isolation Forest does not find outliers that break relations between variables.** Such outliers are ordinary in single variables and are not easily isolated by random cuts. Use it together with a method that models the relation, such as [PCA reconstruction error](#anomali-dogrusal) or Mahalanobis distance.

**A tight outlying group gets low scores.** There is masking. Lower ψ (for example 64–256); in local methods choose k larger than the group.

**Categorical and numerical variables are mixed.** Distances and random cuts need a numerical scale. Encode categorical variables suitably, balance the scales, or use a separate frequency-based score for categorical variables and combine them.

**In short:** search subspaces against irrelevant variables, reduce dimension against concentration, use the extended version against Isolation Forest's axis bands, and add a relation-modelling method for outliers that break relations.

## Test yourself

<details><summary>1. Why does the ratio of nearest to farthest neighbour distance approach 1 as dimension grows?</summary>

The squared distance is the sum of squared differences in each dimension. As dimension grows the sum grows, but by the law of large numbers its relative fluctuation shrinks; all points look roughly equally far. This result holds when the variables are independent and similarly distributed.
</details>

<details><summary>2. A fault breaks the co-movement of only two of 60 sensors. Why does LOF on all sensors struggle? What can be done?</summary>

The noise of the other 58 sensors is added to the distance and drowns the deviation in the two sensors. One needs to select the relevant sensors with domain knowledge, use a subspace method such as HiCS that searches for groups of dependent sensors, or combine the scores of random subspaces with feature bagging.
</details>

<details><summary>3. In Isolation Forest, what is the score of a point whose average path length equals $c(\psi)$? What does it mean?</summary>

$s = 2^{-1} = 0.5$. The point is isolated at the average path length of a random point in a tree of ψ points; there is no clear outlyingness.
</details>

<details><summary>4. Among the points 1, 2, 3, 4 and 10, what is the probability that the first random cut isolates 1?</summary>

The cut must fall between 1 and 2: $(2 - 1)/(10 - 1) = 1/9 \approx 0.11$. For 10 this probability is 6/9; that is why the distant point has a short path.
</details>

<details><summary>5. Why does Isolation Forest build trees on small subsamples instead of the whole data?</summary>

For speed (the cost depends on ψ and grows linearly with data size) and to reduce masking and swamping: a small sample holds only a few points of a tight outlying group, and these are easily isolated.
</details>

<details><summary>6. Which problem of the standard version does extended Isolation Forest fix?</summary>

The artificial bands that axis-parallel cuts leave on the score map, aligned with the clusters. Randomly sloped cuts stop empty regions that share an x or y range with the clusters from scoring lower than they should.
</details>

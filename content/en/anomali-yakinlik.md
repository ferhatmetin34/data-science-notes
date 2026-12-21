## Why this topic exists

**Proximity-based anomaly detection** is the general name for methods that decide whether an observation is an outlier by comparing it with its neighbours, not with a model fitted to the whole data. The basic idea is simple: normal observations sit close to each other and form crowded regions, while outliers are either far from every group or clearly isolated relative to the points around them. These methods assume no distribution for the data, so they work well on multi-group, irregularly shaped data where [statistical](#anomali-istatistik) and [linear](#anomali-dogrusal) methods struggle.

There are three ways to measure proximity, and this page covers them in turn. **Distance-based** methods look at how far a point is from its nearest neighbours. **Clustering-based** methods first split the data into clusters, then look for points that fit no cluster well. **Density-based** methods compare the density around a point with the density around its neighbours; the best-known example of this approach is **LOF (local outlier factor)**.

**In short:** proximity-based methods define outlyingness through the neighbourhood and assume no distribution; distance, clustering and local density are three forms of this idea.

## Distance-based outliers: kNN distance

**kNN distance** is the method that uses a point's distance to its k-th nearest neighbour as its outlier score. The k-th neighbour of a point in a crowded region is close; that of an isolated point is far. In the definition of Ramaswamy and colleagues (2000), the top $n$ points by this score are outliers; Angiulli and Pizzuti (2002) suggest using the sum or mean of the distances to the first k neighbours instead of the k-th alone:

$$s_k(x) = d\big(x, x_{(k)}\big), \qquad \bar s_k(x) = \frac{1}{k}\sum_{j=1}^{k} d\big(x, x_{(j)}\big)$$

**Terms:**
- $x_{(j)}$: the $j$-th nearest point to $x$ (excluding $x$ itself).
- $d$: the distance measure; usually Euclidean distance on standardised data.
- $s_k$: distance to the k-th neighbour; sharper, because it depends on one neighbour.
- $\bar s_k$: mean distance to the first k neighbours; smoother, but averaging can soften small outlying groups.

An older definition is the **DB(p, D) outlier** of Knorr and Ng (1998): a point is an outlier if at least a share $p$ of the data lies farther than $D$ from it. This definition gives only a yes-or-no answer and needs two parameters; the kNN score instead ranks points and has the single parameter k. Knorr and Ng show that, for certain choices of $p$ and $D$, outlier definitions from statistical tests (for example, three standard deviations from the mean) are special cases of DB outliers.

The main weakness of kNN distance is that it uses **one distance scale** for the whole data. If part of the data is very dense and part is sparse, ordinary points in the sparse region get higher scores than genuinely outlying points right next to the dense region. This problem is the starting point of the LOF section below.

**In short:** kNN distance measures how far a point is from its k-th neighbour; it is simple and distribution-free, but because it uses one scale it errs on data with regions of different density.

## Clustering-based outliers

**Clustering-based anomaly detection** is the approach that first splits the data into groups with a clustering method and then treats points that fit no cluster well as outliers. The simplest score is the point's distance to its own cluster centre. This score also uses one scale: every point of a wide cluster is far from its centre and gets a high score. The fix is to divide the distance by the cluster's own mean distance; this **relative distance** accounts for each cluster's spread. Going further, one can use each cluster's covariance and compute a Mahalanobis distance.

Clustering carries a second piece of information about outliers: **small clusters**. A group of a few points far from the other clusters can mask itself in methods that look at single points, but clustering shows it as a separate cluster. The CBLOF method of He and colleagues (2003) splits clusters into large and small; points in small clusters are scored by their distance to the nearest large cluster. [DBSCAN](#hiyerarsik) labels points that cannot be connected to any dense region directly as "noise", and this label can be used as an outlier flag.

Clustering-based methods find outliers as a by-product and inherit the assumptions of the clustering method. K-means assumes round clusters of similar size, and if the number of clusters is wrong, an outlying group can become a cluster of its own and look "normal". Outliers can also pull cluster centres towards themselves.

**In short:** clustering-based methods look at how well a point fits its cluster; relative distance should replace raw distance to the centre, small clusters deserve separate attention, and the assumptions of the clustering method should be kept in mind.

## Local density: LOF

**LOF (local outlier factor)**, proposed by Breunig and colleagues (2000), is an outlier score that compares the density around a point with the density around its neighbours. The question is not "is this point far from its neighbours?" but "is this point in a sparser place than its neighbours?". So a point right next to a dense cluster gets a high score even if it is as far from its neighbours as a point inside a sparse cluster.

LOF is defined in four steps, each building on the previous one:

$$\text{k-distance}(o) = d\big(o, o_{(k)}\big), \qquad \text{reach-dist}_k(p, o) = \max\{\text{k-distance}(o),\ d(p, o)\}$$

$$\text{lrd}_k(p) = \left(\frac{1}{|N_k(p)|}\sum_{o \in N_k(p)} \text{reach-dist}_k(p, o)\right)^{-1}, \qquad \text{LOF}_k(p) = \frac{1}{|N_k(p)|}\sum_{o \in N_k(p)} \frac{\text{lrd}_k(o)}{\text{lrd}_k(p)}$$

**Terms:**
- $N_k(p)$: the k nearest neighbours of $p$ (including ties).
- $\text{k-distance}(o)$: distance from $o$ to its k-th neighbour; shows how wide $o$'s surroundings are.
- $\text{reach-dist}_k(p, o)$: **reachability distance**. If $p$ is inside $o$'s close surroundings, $o$'s k-distance is used instead of the actual distance. This is a smoothing that stops small distance differences inside a dense cluster from making the score fluctuate.
- $\text{lrd}_k(p)$: **local reachability density**; the inverse of $p$'s mean reachability distance to its neighbours. Large when the neighbours are close, small when they are far.
- $\text{LOF}_k(p)$: the ratio of the neighbours' mean density to $p$'s density.

LOF's meaning comes from being a ratio. A point inside a cluster has roughly the same density as its neighbours, and its LOF comes out near 1, whether the cluster is dense or sparse. A point whose density is a third of its neighbours' has a LOF of about 3. Breunig and colleagues prove that LOF stays in a narrow range around 1 for points inside a cluster. LOF has no fixed threshold: in some data 1.5 is a clear outlier, in others even 3 is ordinary. So LOF is mostly used as a ranking.

### Worked example

Take nine points in one dimension: a dense group 0, 1, 2, 3; a sparse group 20, 26, 32, 38; and 8 between them. Let k = 2.

**kNN distance:** the second neighbour of points in the dense group is 1 or 2 units away. For the inner points of the sparse group (26 and 32) this distance is 6, for its end points (20 and 38) it is 12. Point 8 has neighbours 3 and 2, and its distance to the second is 6. By kNN distance, 8 is less outlying than the end points of the sparse group and equal to its inner points.

**LOF:** the neighbours of 8 are 3 and 2. The k-distance of 3 is 2 and its distance to 8 is 5, so the reachability distance is 5. The k-distance of 2 is 1 and its distance to 8 is 6, so the reachability distance is 6. The mean is 5.5, so $\text{lrd}(8) = 1/5.5 = 0.18$. The local density of 2 and 3 is 0.67 (their mean reachability distance is 1.5). This gives $\text{LOF}(8) = 0.67/0.18 = 3.67$. Points in the sparse group have a low density of 0.11, but their neighbours have the same density, so their LOF is 1.00; so is that of the dense group. LOF clearly singles out 8 as the only outlier.

**In short:** LOF compares a point's local density with its neighbours'; points inside a cluster score around 1 however sparse the cluster is, while points isolated next to a dense region score well above 1.

## Choosing k

The only parameter of LOF and kNN distance is k, and it strongly affects the result. Breunig and colleagues suggest two bounds. The **lower bound** is around 10 at least: with a very small k, the local density rests on a few points and statistical fluctuation grows; even points inside a cluster can have a LOF clearly away from 1. The **upper bound** relates to "the size of the largest group we want counted as outlying". If k is smaller than the number of points in an outlying micro-cluster, all neighbours of every micro-cluster point are again in the micro-cluster; their densities are equal and their LOF comes out near 1. The group masks itself.

So the suggested route is not to pick one k but to compute LOF for every k in a range (for example 10 to 50) and take each point's largest score. Combining the scores of several detectors is a simple form of the **ensemble** idea that Aggarwal (2017) emphasises.

scikit-learn's `LocalOutlierFactor` is used in two ways. In the default mode, `fit_predict` scores the training data itself and the score is stored with a minus sign in the `negative_outlier_factor_` attribute. With `novelty=True`, the model is trained on clean data only and scores new observations with `score_samples` or `predict`; this is novelty detection, like [one-class SVM](#anomali-dogrusal). The `contamination` parameter only sets the threshold used to produce labels and does not change the scores.

**In short:** do not drop k below 10, for statistical stability; choose it larger than outlying micro-clusters to catch them; the most robust option is the largest score over a range of k.

## Variants of LOF: COF, LoOP and INFLO

Three common variants of LOF each fix a particular weakness.

**COF (connectivity-based outlier factor)** is the method of Tang and colleagues (2002). LOF measures density with a spherical neighbourhood; if normal data lies along a line or a thin band, a point just beside the line and a point on it can look equally dense. COF reaches the neighbours through the shortest chain (adding at each step the point closest to the chain) and works with the **chaining distance**, so it can follow line-shaped patterns.

**LoOP (local outlier probability)** is the method of Kriegel and colleagues (2009) and turns LOF's hard-to-read ratio into a probability between 0 and 1:

$$\text{pdist}(o, S) = \lambda\sqrt{\frac{\sum_{s \in S} d(o, s)^2}{|S|}}, \quad \text{PLOF}(o) = \frac{\text{pdist}(o, S(o))}{\mathbb{E}_{s \in S(o)}\big[\text{pdist}(s, S(s))\big]} - 1, \quad \text{LoOP}(o) = \max\left\{0,\ \operatorname{erf}\left(\frac{\text{PLOF}(o)}{\text{nPLOF}\sqrt 2}\right)\right\}$$

**Terms:**
- $S(o)$: the context set made of $o$'s k neighbours.
- $\text{pdist}$: probabilistic set distance; the root mean square of the distances to the neighbours, scaled by $\lambda$. $\lambda = 3$ is common and, assuming half-normally distributed distances, corresponds to a bound of about 99.7%.
- $\text{PLOF}$: the ratio of the point's probabilistic distance to its neighbours', minus 1; the counterpart of LOF, around 0 inside a cluster.
- $\text{nPLOF} = \lambda\sqrt{\mathbb{E}[\text{PLOF}^2]}$: the scale of PLOF over the whole data; it normalises the score for the data.
- $\operatorname{erf}$: the error function; it maps the normalised PLOF to the range 0–1.

The advantage of LoOP is that its score means the same thing across datasets: a LoOP of 0.9 means "most likely an outlier" in any data.

**INFLO (influenced outlierness)** is the method of Jin and colleagues (2006). If two clusters of different density are very close, the k neighbours of a point at the edge of the sparse cluster may come from the dense cluster, and LOF wrongly counts it as an outlier. INFLO widens the neighbourhood: to the point's k neighbours it adds the points that count it among their own k neighbours (**reverse k neighbours**). The point is then compared with the density of the cluster it actually belongs to.

**In short:** COF, LoOP and INFLO are LOF variants adapted, respectively, to line-shaped data through chaining distance, to interpretable scores through a probabilistic scale, and to nearby clusters of different density through reverse neighbours.

## Computational cost and scale

All proximity-based methods rest on neighbour search. Computing the distances from each point to all points by brute force takes $O(n^2)$ operations. In low dimensions, index structures such as kd-trees and ball trees speed this up a lot; in high dimensions they lose their effect and approximate nearest neighbour methods are used. If only the top $n$ points are needed, a point's computation can stop as soon as its score falls below the current $n$-th largest score (Bay and Schwabacher, 2003); in practice this pruning brings the cost close to linear.

Like every distance-based method, these methods are **sensitive to scale**. If one variable is in seconds and another in kilometres, seconds dominate the distance and the outlyingness carried by the other variable becomes invisible. Variables should be standardised, or, if they share a unit, their scales should be kept on purpose. The **curse of dimensionality**, where all distances become similar as the number of dimensions grows, is the biggest limit of these methods; this is covered on the [anomaly detection in high-dimensional data](#anomali-yuksek-boyut) page.

**In short:** brute-force neighbour search is $O(n^2)$, and indexes and pruning speed it up; if variables are not scaled, one variable decides the score.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| kNN score | Ramaswamy and colleagues use the distance to the k-th neighbour, Angiulli and Pizzuti the sum of distances to the first k | The k-th neighbour shows small groups better; the mean is smoother. Try both |
| Counting k in LOF | scikit-learn does not count the point itself as a neighbour; some implementations do, and the same k gives different results | Check your library's definition |
| LOF threshold | Some sources give fixed thresholds such as 1.5 or 2 | Use LOF as a ranking; choose the threshold from the expected outlier rate or a small labelled sample |
| Range of k | Breunig and colleagues suggest a lower bound of 10–20, scikit-learn's default is 20; some sources use small values such as k = 5 | Do not go below 10 and compare results at several values of k |
| Clustering and outliers | Some sources treat clustering only as preprocessing, others (CBLOF) treat small clusters directly as outliers | Examine small clusters separately; a group may be a real subpopulation |
| LoOP scale | 2 or 3 is used for $\lambda$ | Start with $\lambda = 3$; increase it to flag fewer points |

**In short:** the definition of the kNN score, how k is counted, the LOF threshold and the range of k vary across sources; using LOF as a ranking rather than a thresholded test is the safest.

## Simulation: dense cluster, sparse cluster and local outliers

The simulation has two clusters, one dense and one sparse, and two kinds of outliers: local outliers right next to the dense cluster or a tight micro-cluster, plus two global outliers in both cases. The m highest-scoring points are flagged, and AUC shows the quality of the score ranking.

<!-- sim -->

A few things worth trying:

- **LOF vs kNN distance (k = 10, 6 points flagged):** LOF flags 5–6 of the 6 outliers and AUC is 0.99–1.00. kNN distance flags only 2; the other 4 flags go to ordinary points at the edge of the sparse cluster, and AUC drops to 0.82–0.87.
- **Lower the spread of the sparse cluster to 0.4:** as the two clusters approach similar density, kNN distance catches 2–5 outliers and AUC rises to 0.96–1.00. The one-scale problem comes from the density difference.
- **Raw and relative distance to the centre:** raw distance gets stuck on the sparse cluster like kNN (2 of 6). Dividing the distance by the cluster's own mean lifts the result to LOF's level (5–6 of 6).
- **Micro-cluster and k:** in the tight group of 6 points, LOF at k = 4 flags only 2 of the 8 outliers and AUC is around 0.5, that is, the score ranking is no better than random. Even at k = 10 only 1–3 of the 8 outliers are flagged, because the micro-cluster is denser than its sparse-cluster neighbours. At k = 30, 7–8 are flagged. On the same data kNN distance finds 7–8 at k = 10.

**In short:** in regions of different density, local methods (LOF, relative distance) are clearly better than global ones; but against a tight outlying group, LOF's k must be chosen comfortably larger than the group.

## In Python

We ran four experiments: checking the hand-worked one-dimensional example; finding local and global outliers in taxi data made of dense in-city and sparse airport trips; the effect of k on a tight outlying micro-cluster; and the effect of measuring the same data in different units.

```python
import numpy as np, pandas as pd
from sklearn.neighbors import NearestNeighbors, LocalOutlierFactor
from sklearn.cluster import KMeans, DBSCAN
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score

# 1) Hand-worked example: a dense and a sparse group in one dimension, one point between (k = 2)
x = np.array([0, 1, 2, 3, 20, 26, 32, 38, 8.])
lof = -LocalOutlierFactor(n_neighbors=2).fit(x[:, None]).negative_outlier_factor_
knn = NearestNeighbors(n_neighbors=3).fit(x[:, None]).kneighbors(x[:, None])[0][:, -1]
print("1) One-dimensional example (k = 2)")
print(pd.DataFrame({"x": x, "kNN distance": knn, "LOF": lof.round(2)}).to_string(index=False))

# 2) Taxi trips: dense in-city group, sparse airport group, local and global outliers
r = np.random.default_rng(3)
city = np.c_[r.normal(4, 1.0, 900), r.normal(14, 2.5, 900)]            # distance (km), duration (min)
airport = np.c_[r.normal(42, 6, 100), r.normal(55, 12, 100)]
local = np.c_[r.normal(4, 0.6, 10), r.normal(32, 2, 10)]              # short distance but long duration
glob = np.c_[r.uniform(15, 30, 10), r.uniform(5, 10, 10)]             # medium distance, impossibly short duration
X = np.r_[city, airport, local, glob]; y = np.r_[np.zeros(1000), np.ones(20)]
Xs = StandardScaler().fit_transform(X)

def knn_score(Z, k, mean=False):
    d = NearestNeighbors(n_neighbors=k + 1).fit(Z).kneighbors(Z)[0][:, 1:]
    return d.mean(1) if mean else d[:, -1]
def lof_score(Z, k): return -LocalOutlierFactor(n_neighbors=k).fit(Z).negative_outlier_factor_
def cluster_score(Z, relative):
    km = KMeans(2, n_init=10, random_state=0).fit(Z); d = np.linalg.norm(Z - km.cluster_centers_[km.labels_], axis=1)
    if relative:   # divide by the cluster's own mean distance
        d = d / np.array([d[km.labels_ == c].mean() for c in range(2)])[km.labels_]
    return d
def top20(s): o = np.argsort(-s)[:20]; return int(y[o[:20]].sum())
def split(s):  # how many local and global outliers are in the top 20
    o = set(np.argsort(-s)[:20]); return sum(i in o for i in range(1000, 1010)), sum(i in o for i in range(1010, 1020))

db = DBSCAN(eps=0.3, min_samples=10).fit(Xs).labels_ == -1
rows = []
for name, s in [("kNN distance (k=10)", knn_score(Xs, 10)), ("kNN mean distance (k=10)", knn_score(Xs, 10, True)),
              ("LOF (k=20)", lof_score(Xs, 20)), ("distance to centre (k-means)", cluster_score(Xs, False)),
              ("relative distance to centre", cluster_score(Xs, True))]:
    lo, gl = split(s); rows.append([name, f"{roc_auc_score(y, s):.3f}", top20(s), lo, gl])
rows.append(["DBSCAN noise (eps=0.3)", "–", f"{int((db & (y == 1)).sum())} (+{int((db & (y == 0)).sum())} normal)",
              int(db[1000:1010].sum()), int(db[1010:1020].sum())])
print("\n2) Taxi data: 1000 normal, 10 local and 10 global outliers")
print(pd.DataFrame(rows, columns=["method", "AUC", "outliers in top 20", "local", "global"]).to_string(index=False))

# 3) Choosing k: a tight outlying group of 8 points (micro-cluster)
micro = np.c_[r.normal(25, 0.3, 8), r.normal(20, 0.6, 8)]
X3 = np.r_[city, airport, micro]; y3 = np.r_[np.zeros(1000), np.ones(8)]
X3s = StandardScaler().fit_transform(X3)
rows = []
for k in [3, 5, 7, 10, 20, 50]:
    s = lof_score(X3s, k); rows.append([k, f"{roc_auc_score(y3, s):.3f}", f"{s[1000:].mean():.2f}"])
print("\n3) Micro-cluster and k: LOF")
print(pd.DataFrame(rows, columns=["k", "AUC", "mean LOF of micro-cluster"]).to_string(index=False))

# 4) Scaling: using seconds instead of minutes on the same data
Xsn = X * np.array([1, 60])
rows = []
for name, Z in [("standardised", Xs), ("raw (km, min)", X), ("raw (km, s)", Xsn)]:
    s = lof_score(Z, 20); lo, gl = split(s); rows.append([name, f"{roc_auc_score(y, s):.3f}", lo, gl])
print("\n4) Effect of scale (LOF, k=20)")
print(pd.DataFrame(rows, columns=["data", "AUC", "local (top 20)", "global (top 20)"]).to_string(index=False))
```

Output:

```
1) One-dimensional example (k = 2)
   x  kNN distance  LOF
 0.0           2.0 1.00
 1.0           1.0 1.00
 2.0           1.0 1.00
 3.0           2.0 1.00
20.0          12.0 1.00
26.0           6.0 1.00
32.0           6.0 1.00
38.0          12.0 1.00
 8.0           6.0 3.67

2) Taxi data: 1000 normal, 10 local and 10 global outliers
                      method   AUC outliers in top 20  local  global
         kNN distance (k=10) 0.991                 14      4      10
    kNN mean distance (k=10) 0.960                 10      0      10
                  LOF (k=20) 1.000                 20     10      10
distance to centre (k-means) 0.984                  7      1       6
 relative distance to centre 1.000                 20     10      10
      DBSCAN noise (eps=0.3)     –    20 (+75 normal)     10      10

3) Micro-cluster and k: LOF
 k   AUC mean LOF of micro-cluster
 3 0.585                      1.29
 5 0.421                      1.06
 7 0.324                      1.00
10 0.904                      1.47
20 1.000                      8.95
50 1.000                     14.23

4) Effect of scale (LOF, k=20)
         data   AUC  local (top 20)  global (top 20)
 standardised 1.000              10               10
raw (km, min) 1.000              10               10
  raw (km, s) 0.927               1                6
```

What the results show:

- **Hand-worked example:** the library's result matches our hand calculation: point 8 has a LOF of 3.67 and every other point 1.00. By kNN distance, 8's score (6) equals that of the inner points of the sparse group and is below that of its end points (12).
- **Taxi data:** LOF (k = 20) and relative distance to the cluster find all 20 outliers in the top 20. kNN distance (k = 10) finds all 10 global outliers but only 4 of the 10 local ones; the mean distance to the first 10 neighbours puts none of the local outliers in the top 20. Raw distance to the centre finds only 7 outliers in the top 20, because airport trips are naturally far from their own centre. DBSCAN marks all 20 outliers as noise but also labels 75 of the 100 airport trips as noise; a single eps does not fit the density of the sparse group.
- **Micro-cluster:** at k = 3, 5 and 7, LOF's AUC is between 0.32 and 0.59; the micro-cluster's mean LOF is 1.0–1.3 and the group masks itself. At k = 10 the AUC rises to 0.90, at k = 20 to 1.00, and the group's mean LOF becomes 8.95.
- **Scale:** on standardised data and in km–minute units the result is perfect. Measuring duration in seconds lets duration almost alone decide the distance: AUC drops to 0.93, and only 1 of 10 local and 6 of 10 global outliers stay in the top 20.

**In short:** in groups of different density, local methods are clearly better than global distance; LOF's k must exceed the size of outlying groups, and variables must be brought to the same scale.

## Common problems and how to solve them

**Ordinary points of a sparse cluster come out as the most outlying.** A method with one distance scale (kNN distance, raw distance to the centre) is stuck on the density difference. Switch to a local score such as LOF or relative distance to the cluster.

**A few outliers close to each other are never flagged.** They form a micro-cluster that masks itself. In LOF, choose k comfortably larger than the group or take the largest score over a range of k; cluster the data and examine small clusters separately.

**LOF gives even points inside a cluster scores of 1.5–2.** k is too small and the local density rests on a few points. Raise k to at least 10. If the data has many duplicate points, the reachability distance drops to zero and the density becomes infinite; merge duplicate records or keep their counts as weights.

**The result depends entirely on one variable.** The variables are in different units and unscaled. Standardise, or use robust scaling (median and IQR) on skewed variables.

**You do not know where to cut the LOF score.** LOF has no universal threshold. Take the top-scoring points according to the expected outlier rate, tune the threshold on a small labelled sample, or use LoOP, which gives a probability between 0 and 1.

**The data is large and the computation is very slow.** Do the neighbour search with a kd-tree or ball tree, switch to approximate nearest neighbour libraries in high dimensions, use pruning algorithms if only the most outlying points are needed, or sample the data and score new points with `novelty=True`.

**In short:** use a local score when densities differ, raise k for micro-clusters, work with at least 10 neighbours, scale the variables and read LOF as a ranking rather than a threshold.

## Test yourself

<details><summary>1. All 5 neighbours of a point have the same local density as the point. What is its LOF? Does it matter that the point is in a sparse cluster?</summary>

LOF is 1, because the mean density of the neighbours equals the point's own density. The cluster being sparse does not change this; LOF looks not at absolute density but at the ratio of densities to the neighbours'.
</details>

<details><summary>2. The k-distance of $p$'s neighbour $o$ is 4, and the distance between $p$ and $o$ is 1.5. What is the reachability distance? Why is this definition used?</summary>

$\max\{4,\ 1.5\} = 4$. Since $p$ is inside $o$'s close surroundings, $o$'s k-distance is used instead of the actual distance. This stops small distance differences in dense regions from making the local density, and hence LOF, fluctuate.
</details>

<details><summary>3. A point right next to a dense cluster and a point inside a sparse cluster have equal distances to their 10th neighbour. How do kNN distance and LOF rank these two points?</summary>

kNN distance gives them the same score. LOF gives the point next to the dense cluster a much higher score, because its neighbours (points of the dense cluster) are much denser than it; the neighbours of the point in the sparse cluster have similar density, and its LOF stays around 1.
</details>

<details><summary>4. You suspect a tight fraud group of 12 points in your data. Is k = 5 suitable for LOF?</summary>

No. If k is smaller than the group, all neighbours of every group point are also in the group, their densities are equal and LOF comes out near 1. Choose k comfortably larger than 12 (for example 20–40) or use the largest LOF over a range of k.
</details>

<details><summary>5. What is the difference between raw and relative distance to a cluster? When does each go wrong?</summary>

Raw distance is the point's distance to its own cluster centre and gives every point of a wide cluster a high score. Relative distance divides it by the cluster's mean distance and accounts for each cluster's spread. Both inherit the assumptions of the clustering: if the clusters are not round or the number of clusters is wrong, both can go wrong.
</details>

<details><summary>6. What problem does LoOP solve compared with LOF?</summary>

LOF's scale changes from dataset to dataset and it has no universal threshold. LoOP normalises the score against the PLOF distribution of all points in the data and maps it to 0–1 with the error function; so a value like 0.9 means "most likely an outlier" in any data.
</details>

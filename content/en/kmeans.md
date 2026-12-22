## Why this topic?

**Clustering** is the task of splitting the examples in an unlabelled dataset into groups so that similar examples end up in the same group and dissimilar ones in different groups. Unlike supervised learning, no correct answer is given in advance: the algorithm works out which groups exist from the data itself. This makes clustering the most basic task of [unsupervised learning](#ml-haritasi).

**K-Means** is a clustering algorithm that splits the data into a chosen number $k$ of clusters and links each example to the nearest cluster centre. The centre of each cluster is the mean of the examples in it, which is where the name comes from ($k$ means). Because it is simple, fast and scales to millions of rows, it is the most widely used clustering method.

It has many uses. A bank can split its customers into a few segments by spending habits and send each segment a different campaign. To reduce the millions of colours in a photo to 16, the pixel colours are grouped into 16 clusters and each pixel is painted with the mean colour of its cluster. A logistics company can cluster delivery addresses and put a distribution point in the middle of each cluster; the cluster centre is the point that is closest, on average, to the addresses in that area.

**In short:** clustering groups similar examples in unlabelled data; K-Means does this by choosing $k$ centres and linking each example to the nearest one.

## What does K-Means minimise?

K-Means tries to make a quantity as small as possible: the sum of the squared distances from each example to its own cluster centre. This quantity is called the **within-cluster sum of squares**; in scikit-learn it is `inertia_`, and some sources call it WCSS or SSE.

$$E = \sum_{k=1}^{K}\sum_{x\in C_k}\|x-\mu_k\|^2$$

**Terms:**
- $E$: the within-cluster sum of squares; the smaller it is, the tighter the clusters.
- $K$: the number of clusters, chosen in advance by the user.
- $C_k$: the set of examples assigned to cluster $k$.
- $x$: the feature vector of one example, that is, one row of the table.
- $\mu_k$: the centre of cluster $k$, the mean of the examples in it.
- $\|x-\mu_k\|^2$: the squared Euclidean distance between the example and the centre, the sum of the squared differences over all features.

A one-dimensional example shows why the centre is the mean. For the numbers 2, 4 and 9, the point with the smallest sum of squared distances is their mean, 5: $(2-5)^2+(4-5)^2+(9-5)^2 = 9+1+16 = 26$. With the centre at 4 the total would be $4+0+25 = 29$, and at 6 it would be $16+4+9 = 29$. The point that minimises squared distance is always the mean; the point that minimises absolute distance is the median (4 here). This difference also explains why K-Means is sensitive to outliers: the mean drifts easily towards a single extreme value.

Finding the smallest possible $E$ is very hard in theory (the problem is NP-hard), because the number of ways to split $n$ examples into $k$ clusters is astronomical. K-Means therefore does not guarantee the best solution; it runs a local search that finds a good one quickly.

**In short:** K-Means reduces the sum of squared distances from the examples to their centres; because the mean is the point that minimises squared distance, each cluster centre is the cluster's mean.

## The algorithm step by step

The most common K-Means algorithm is the one Lloyd developed in 1957 (published in 1982). It repeats two steps in turn: first it **assigns** each example to the nearest centre, then it **moves** each centre to the mean of its cluster. It stops when the assignments no longer change.

```mermaid
flowchart LR
    A[Choose k] --> B[Initial centres]
    B --> C[Assign each point to the nearest centre]
    C --> D[Recompute the centres]
    D --> E{Did any assignment change?}
    E -- Yes --> C
    E -- No --> F[Stop]
```

To see that this loop always ends, it is enough to look at what each step does to $E$. In the assignment step, each example moves to a closer centre or stays where it is, so $E$ cannot increase. In the update step, each centre moves to the mean of its cluster; since the mean minimises squared distance, $E$ cannot increase there either. $E$ either falls or stays the same in each round, and there is only a finite number of ways to split the examples into clusters, so the algorithm stops after a finite number of rounds. In practice a few to a few dozen rounds are usually enough.

The point where it stops is a **local minimum**: no single change of an assignment or a centre reduces $E$, but a completely different grouping might give a smaller $E$. The starting centres decide which local minimum is reached.

**In short:** K-Means repeats "assign" and "move to the mean"; because each step lowers $E$ or leaves it unchanged, the algorithm always stops, but where it stops is a local minimum that depends on the start.

## Worked example: five stores, two clusters

We want to group five stores of a chain by two features: $x$ is daily visitors (hundreds of people) and $y$ is average basket size (hundreds of lira). The stores are x1(4, 2), x2(6, 4), x3(5, 1), x4(10, 6) and x5(11, 8). The two features have similar ranges, so no scaling is needed here.

To start, we split the stores randomly into two clusters: C1 = {x1, x2, x4}, C2 = {x3, x5}. This is the "random partition" start used by some textbooks.

**Round 1, compute the centres.** The centre of C1 is $M_1 = \big((4+6+10)/3,\;(2+4+6)/3\big) = (6.67,\,4)$ and the centre of C2 is $M_2 = \big((5+11)/2,\;(1+8)/2\big) = (8,\,4.5)$. The error of this starting grouping is $E = 26.67 + 42.5 = 69.17$.

**Round 1, reassign.** We compute each store's distance to the two centres and link it to the closer one. For x1, for example, $\sqrt{(4-6.67)^2 + (2-4)^2} = 3.33$ and $\sqrt{(4-8)^2+(2-4.5)^2} = 4.72$; x1 stays in C1.

| Store | Distance to M1 | Distance to M2 | New cluster |
|---|---|---|---|
| x1 (4, 2) | 3.33 | 4.72 | C1 |
| x2 (6, 4) | 0.67 | 2.06 | C1 |
| x3 (5, 1) | 3.43 | 4.61 | C1 |
| x4 (10, 6) | 3.89 | 2.50 | C2 |
| x5 (11, 8) | 5.90 | 4.61 | C2 |

x3 moved from C2 to C1 and x4 from C1 to C2.

**Round 2.** The new centres are $M_1 = (5,\,2.33)$ and $M_2 = (10.5,\,7)$. The error has fallen to $E = 6.67 + 2.5 = 9.17$. When the distances are recomputed, no assignment changes:

| Store | Distance to M1 | Distance to M2 | Cluster |
|---|---|---|---|
| x1 | 1.05 | 8.20 | C1 |
| x2 | 1.94 | 5.41 | C1 |
| x3 | 1.33 | 8.14 | C1 |
| x4 | 6.20 | 1.12 | C2 |
| x5 | 8.25 | 1.12 | C2 |

The algorithm stops. The result is two segments: three stores with few visitors and small baskets, and two stores with many visitors and large baskets. Trying all 15 ways of splitting five points into two clusters shows that the smallest $E$ really is 9.17; in this small example the local minimum is also the best solution.

Check: for C1 = {(4, 2), (6, 4), (5, 1)} the centre is (5, 2.33) and the squared distances are $1.78 + 3.78 + 1.11 = 6.67$; C2 adds 2.5, so the round-2 error is $6.67 + 2.5 = 9.17$. When solving by hand, rounding one centre wrongly easily spoils this total, so recompute the centre in every round.

**In short:** in two rounds x3 and x4 swapped clusters, $E$ fell from 69.17 to 9.17, and the algorithm stopped once the assignments settled.

## Why does the start matter?

The best-known weakness of K-Means is its sensitivity to the start. Picture six villages along a coastal road, at kilometres 1, 2, 6, 7, 11 and 12 from the start of the road, and three health centres to be built. The natural solution is to put each centre in the middle of a pair of villages: at kilometres 1.5, 6.5 and 11.5, with $E = 0.5 + 0.5 + 0.5 = 1.5$.

What happens if the starting centres are 1, 2 and 9? The villages at kilometres 1 and 2 are linked to their own centres, while 6, 7, 11 and 12 are linked to 9. The mean of the third cluster is $(6+7+11+12)/4 = 9$, so that centre does not move and the algorithm stops at once. The result is $E = 9+4+4+9 = 26$, seventeen times the best solution. Two centres share two neighbouring villages while four villages are left to a single centre, and no single step can fix this.

### k-means++: choosing centres far apart

**k-means++** is a starting method that picks the initial centres, with a random rule, so that they tend to lie far apart (Arthur and Vassilvitskii, 2007). The first centre is chosen completely at random among the examples. For each further centre, the squared distance from every example to the nearest centre chosen so far, $D(x)^2$, is computed, and the chance of picking an example is proportional to that value. Examples far from the existing centres are therefore likely to be picked, but an outlier is not guaranteed to be picked every time.

$$P(x \text{ is chosen}) = \frac{D(x)^2}{\sum_{x'} D(x')^2}$$

**Terms:**
- $D(x)$: the distance from example $x$ to the nearest of the centres chosen so far.
- $\sum_{x'} D(x')^2$: the sum of these squared distances over all examples; the divisor that makes the probabilities add up to 1.

In the store example, suppose the first centre happens to be x1(4, 2). The squared distances of the other stores to x1 are $2^2+2^2 = 8$ for x2, 2 for x3, 52 for x4 and 85 for x5; the total is 147. The probabilities of being chosen are 5.4% for x2, 1.4% for x3, 35.4% for x4 and 57.8% for x5. The nearby x2 and x3 have very little chance, the distant x4 and x5 a high chance. If x5 is chosen, the centres are (4, 2) and (11, 8); the first assignment forms the clusters {x1, x2, x3} and {x4, x5}, and the algorithm reaches the best solution in one round.

In the village example too, a bad start is almost impossible with k-means++. If the first centre is kilometre 1, the probability that the second is kilometre 2 is $1/(1+25+36+100+121) = 1/283$, or 0.4%.

k-means++ does not guarantee the best solution, but its authors proved that the expected $E$ is at most $O(\log k)$ times worse than the optimum. The second safeguard in practice is to run the algorithm several times from different starts and keep the run with the smallest $E$; this is the `n_init` parameter in scikit-learn.

**In short:** a bad start can leave K-Means in a bad local minimum; k-means++ lowers this risk by picking centres from distant points, and `n_init` lowers it again by keeping the best of several starts.

## Where do the sources differ?

The name "K-Means" covers not one algorithm but several methods with the same goal (a small $E$), and different sources describe different ones. Knowing this explains why different software gives different results on the same data.

| Topic | Options | Where it is used |
|---|---|---|
| Start | Random partition: each example gets a random cluster number | Introductory textbooks, the worked example on this page |
| | Forgy: $k$ random examples become the centres | scikit-learn `init="random"`, R `kmeans` |
| | k-means++ | scikit-learn default |
| Update | Lloyd: all assignments are made, then the centres are updated | scikit-learn `algorithm="lloyd"` |
| | MacQueen (1967): the centre is updated as soon as each example is assigned | The first paper to use the name "k-means", online versions |
| | Hartigan-Wong: moves an example to another cluster if that lowers $E$ | Default of R's `kmeans` function |
| Speed | Elkan: skips needless distance computations using the triangle inequality; the result is the same as Lloyd | scikit-learn `algorithm="elkan"` |

Hartigan-Wong can lower $E$ a little further at some points where Lloyd stops, because it takes into account that the centres also move when a point is moved. For this reason R and Python can give slightly different clusters on the same data even from the same start. The sources agree on how to read the result: all of them find a local minimum, and all of them recommend trying several starts.

**In short:** textbooks often describe the random partition with Lloyd, scikit-learn uses k-means++ with Lloyd, and R uses Hartigan-Wong; the goal is the same, but the results can differ slightly.

## Assumptions: when does K-Means go wrong and how is it fixed?

To reduce $E$, K-Means links each example to the nearest centre. This simple rule implicitly assumes certain things about the data: the clusters are roughly round and of similar size, all features contribute equally to the distance, and the borders between clusters can be drawn with straight lines. When real data moves away from these assumptions, K-Means still produces a result, but the result may not reflect the true structure of the data.

| Situation | What happens? | How to fix it |
|---|---|---|
| Features in different units | The feature with the widest range (for example income in lira) decides the distance on its own | Standardise the features (`StandardScaler`) or weight them using domain knowledge |
| Elongated or tilted clusters | A long cluster is cut across | A [Gaussian mixture model (GMM)](#gmm), or rotate and rescale first with [PCA](#pca) |
| Clusters of very different sizes and spreads | Points on the edge of the large cluster go to the small clusters; the large cluster may be split | GMM (each cluster learns its own spread), or choose a larger $k$ and merge the small clusters |
| Non-convex clusters (crescents, rings) | Straight borders cannot follow the shape | [DBSCAN](#hiyerarsik), spectral clustering or single-linkage hierarchical clustering |
| Outliers | The mean drifts towards the outliers, or a separate cluster is opened for them | Remove outliers first, or use K-Medians or K-Medoids (PAM), whose centres are a median or a real example |
| Categorical features | The mean and the Euclidean distance are meaningless | K-Modes (categorical), K-Prototypes (mixed) |
| $k$ is unknown | $E$ always falls as $k$ grows, so it cannot choose $k$ on its own | The elbow method, silhouette, the gap statistic ([number of clusters and validation](#kume-kalitesi)) |
| Very large data | Computing distances over all the data in every round becomes slow | `MiniBatchKMeans`: updates the centres with a small subsample at each step |

Many of the situations in this table can be tried in the simulation below.

**In short:** K-Means works well on round, similarly sized clusters on the same scale; when these assumptions break, the fix is usually scaling, removing outliers, or another method such as GMM or DBSCAN.

## Simulation: K-Means step by step

The simulation lets you run K-Means step by step on six different datasets. The "1 step" button performs one assignment or one update in turn; "Run to the end" runs the algorithm until it stops; "New start" picks other starting centres on the same data.

<!-- sim -->

A few things worth trying:

- **Three round clusters, random start:** press "New start" a few times. With some starts two centres fall into the same cluster and the result is poor. Over 20 different data seeds, all 10 starts reached the same $E$ in 6 cases with the random start and in 13 cases with k-means++. On average the worst start's $E$ was 3.8 times the best with the random start and 2.3 times with k-means++.
- **Two features in different units, $k = 2$:** on raw data K-Means splits the groups along the vertical axis. With "standardised" selected, the two groups are found correctly. With data of the same structure in Python, the agreement (ARI) over 20 trials was 0.01 on raw data and 0.99 on standardised data.
- **Interleaved crescents, $k = 2$:** whatever start you choose, the border is a straight line and the crescents are cut in two. Here the problem is not the start but the method itself.
- **Clusters with outliers:** the four points at the top right either pull a centre towards them or form their own cluster; try $k = 4$.

**In short:** if a poor result comes from the start, "New start" and k-means++ help; if it comes from the shape or scale of the data, changing the start fixes nothing.

## In Python

We ran three experiments. In the first, we clustered 13 chemical measurements of 178 wines from 3 grape varieties, raw and standardised, and measured how well the clusters match the true varieties with the ARI (adjusted Rand index; 1 is a perfect match, 0 is random). In the second, we ran k-means++ and the random start 200 times each with a single start on 1500 synthetic points containing 12 clusters. In the third, we compared the time and $E$ of K-Means and MiniBatchKMeans on 200 thousand rows.

```python
import numpy as np, pandas as pd, time
from sklearn.datasets import load_wine, make_blobs
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, MiniBatchKMeans
from sklearn.metrics import adjusted_rand_score as ari

# 1) Scaling: wine data (13 chemical measecsments, 3 grape varieties)
X, y = load_wine(return_X_y=True)
print("feature standard deviations (smallest / largest):", X.std(0).min().round(2), "/", X.std(0).max().round(1))
for name, Z in [("raw", X), ("standardised", StandardScaler().fit_transform(X))]:
    km = KMeans(3, n_init=10, random_state=0).fit(Z)
    print(f"{name:20s} ARI = {ari(y, km.labels_):.3f}")

# 2) Start: k-means++ vs random points, single start, 200 seeds
Xb, _ = make_blobs(n_samples=1500, centers=12, cluster_std=0.8, random_state=3)
best = KMeans(12, n_init=50, random_state=0).fit(Xb).inertia_
rows = []
for init in ["k-means++", "random"]:
    E = np.array([KMeans(12, init=init, n_init=1, random_state=s).fit(Xb).inertia_ for s in range(200)])
    rows.append({"start": init, "reached best (%)": round(100 * np.mean(E < best * 1.001), 1),
                  "mean E / best E": round(E.mean() / best, 3), "worst E / best E": round(E.max() / best, 2)})
print(pd.DataFrame(rows).to_string(index=False))
for n in [1, 5, 10]:
    E = np.array([KMeans(12, init="random", n_init=n, random_state=s).fit(Xb).inertia_ for s in range(100)])
    print(f"random start, n_init={n:2d}: share reaching the best {100*np.mean(E < best*1.001):.0f}%")

# 3) Large data: KMeans vs MiniBatchKMeans
Xm, _ = make_blobs(n_samples=200_000, centers=8, n_features=10, random_state=1)
for M in [KMeans(8, n_init=3, random_state=0), MiniBatchKMeans(8, n_init=3, batch_size=2048, random_state=0)]:
    t = time.perf_counter(); M.fit(Xm); secs = time.perf_counter() - t
    print(f"{type(M).__name__:16s} time {secs:5.2f} s, E = {M.inertia_:,.0f}")
```

Output:

```
feature standard deviations (smallest / largest): 0.12 / 314.0
raw                  ARI = 0.371
standardised         ARI = 0.897
    start  reached best (%)  mean E / best E  worst E / best E
k-means++              11.0            1.055              1.47
   random               4.0            1.521              5.13
random start, n_init= 1: share reaching the best 6%
random start, n_init= 5: share reaching the best 16%
random start, n_init=10: share reaching the best 24%
KMeans           time  0.29 s, E = 1,997,780
MiniBatchKMeans  time  0.25 s, E = 1,997,846
```

We can read the results as follows:

1. **Scaling changes the result completely.** In the wine data the smallest standard deviation is 0.12 and the largest (proline) is 314. On raw data proline alone almost decides the distance, so the clusters match the varieties poorly (ARI 0.37). Once the features are standardised all 13 measurements have an equal say and the ARI rises to 0.90. Scaling before K-Means is not an option; it is almost always a required step.
2. **k-means++ largely prevents bad results.** With a single start, the mean $E$ of k-means++ is only 5.5% worse than the best solution and its worst run 47% worse. With the random start, the mean is 52% worse and the worst run 5.1 times worse. With 12 clusters, finding exactly the best solution is rare for both methods (11% and 4%), which is why more than one start is needed.
3. **`n_init` raises the success rate but is not enough on its own.** Ten runs with the random start raised the share reaching the best solution from 6% to 24%. Combining k-means++ with several starts is the safest route, and it is scikit-learn's default.
4. **MiniBatchKMeans gives almost the same $E$ on large data.** On 200 thousand rows the two methods' $E$ differ by less than one in a thousand. At this size the difference in time is small, but when the data grows to millions of rows the mini-batch update becomes clearly faster, because it does not look at all the data at each step.

**In short:** scale before K-Means, try several starts with k-means++, and use MiniBatchKMeans when the data is very large.

## Common problems and how to fix them

**Every run gives different clusters.** K-Means reaches different local minima from different starts. Raise `n_init` (for example to 10–20), use `init="k-means++"`, and fix `random_state` so the results can be reproduced. If different starts still give very different clusters, the data may have no clear cluster structure; check this with [cluster validation measures](#kume-kalitesi).

**One cluster has very few examples, or a cluster is empty.** This usually shows that outliers have formed their own cluster or that $k$ is too large. Remove the outliers first, then reduce $k$. If a cluster becomes empty, scikit-learn moves that centre to the farthest example, but the situation still signals that the choices need reviewing.

**The clusters seem to be split by one feature.** This is almost always a scaling problem: the feature with the widest range dominates the distance. Standardise the features; if some features are known to matter more, weight them deliberately after standardising.

**The clusters do not capture known groups.** First look at the shape of the data as in the simulation: for elongated clusters [GMM](#gmm) is more suitable, and for shapes such as crescents or rings [DBSCAN](#hiyerarsik). To see clusters in many dimensions, reduce to two with [PCA or t-SNE/UMAP](#pca) and plot them.

**$E$ always falls as $k$ grows; which $k$ is right?** $E$ always decreases with $k$ and becomes zero when $k = n$. So the question is not $E$ itself but where its decrease slows down (the elbow method), together with measures such as silhouette that show how well the clusters are separated. A $k$ that makes business sense (for example a manageable number of segments) is also a valid choice.

**There are categorical variables.** One-hot encoding and then K-Means seems to work, but the mean of 0/1 columns is not a meaningful centre and the categorical columns contribute disproportionately to the distance. For categorical data use K-Modes, for mixed data K-Prototypes or K-Medoids with the Gower distance.

**In short:** most unstable or inconsistent results come from scale, the start, outliers or the wrong method; the fixes are, in order, standardising, `n_init` with k-means++, removing outliers beforehand, and GMM or DBSCAN.

## Test yourself

<details><summary>1. A cluster has three examples: 3, 5 and 10. Where is the centre and what does this cluster add to E?</summary>

The centre is the mean: $(3+5+10)/3 = 6$. The contribution is $(3-6)^2+(5-6)^2+(10-6)^2 = 9+1+16 = 26$.
</details>

<details><summary>2. In one round the algorithm changed no assignment. Can anything change in later rounds?</summary>

No. If the assignments did not change, the centres stay the same, and the next assignment with the same centres is the same too. The algorithm stops at this point.
</details>

<details><summary>3. In k-means++, after the first centre is chosen, the squared distances of the three remaining examples to it are 1, 4 and 15. Which example is most likely to become the second centre?</summary>

The probabilities are proportional to the squared distances: the total is 20, so the probabilities are 5%, 20% and 75%. The farthest example is chosen with 75% probability, but the others' chances are not zero.
</details>

<details><summary>4. Customer data has age (18–80) and yearly spending (0–2 million lira). What happens if K-Means is applied without scaling?</summary>

Spending differences are in the millions while age differences are in the tens, so spending alone almost decides the distance. The clusters are split into spending ranges and age plays no role. The features need to be standardised.
</details>

<details><summary>5. The data consists of two nested rings. Does setting n_init = 100 help?</summary>

No. The problem is not the start but that K-Means draws straight borders between clusters; no start can separate the rings. A method that can follow the shape, such as DBSCAN or spectral clustering, is needed.
</details>

<details><summary>6. On the same data, R's kmeans function and scikit-learn gave slightly different clusters. Which one is wrong?</summary>

Most likely neither. R uses the Hartigan-Wong update by default, while scikit-learn uses the Lloyd update with the k-means++ start. Both find a local minimum and they can reach different ones. To compare them, look at the $E$ value of each result.
</details>

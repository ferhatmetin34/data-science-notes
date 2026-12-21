## Why this topic?

**Hierarchical clustering** is a clustering method that organises the data not as a single partition but as a tree of nested clusters. Its most common form, **agglomerative** hierarchical clustering, starts with every example as a cluster of its own and at each step merges the two clusters closest to each other. The **divisive** form works in the opposite direction: it starts with all the data and splits clusters in two, step by step. The order and height of the merges are shown in a tree-shaped chart called a **dendrogram**.

**DBSCAN (Density-Based Spatial Clustering of Applications with Noise)** is a clustering algorithm that defines clusters as regions where points lie densely together, and marks points in sparse regions as **noise** instead of putting them in any cluster. It does not ask for the number of clusters in advance; instead it asks for two parameters that define what "dense" means.

These two methods answer three limitations of [K-Means](#kmeans). First, K-Means needs the number of clusters to be known in advance; hierarchical clustering builds the whole tree once, and the number of clusters is decided afterwards by looking at the tree. Second, K-Means assumes round clusters; DBSCAN can find a dense region of any shape, such as a crescent, a ring or a strip along a road. Third, K-Means has to put every point in a cluster; DBSCAN sets aside points that fit no group as noise.

Their uses differ accordingly. An online shop can cluster its products hierarchically by how often they are bought together and obtain a nested category tree such as "kitchen > cooking > pots". In biology, gene expression levels are clustered hierarchically and drawn as a dendrogram along the edge of a heat map. When DBSCAN is applied to a taxi company's GPS records, the points where passengers board most often come out as clusters, while the occasional one-off pick-ups remain as noise.

**In short:** hierarchical clustering builds a tree of nested clusters by merging the closest clusters step by step; DBSCAN treats dense regions as clusters and points in sparse regions as noise. Unlike K-Means, neither needs the number of clusters in advance.

## How does agglomerative hierarchical clustering work?

The algorithm starts with a distance matrix: the distance between every pair of examples is kept in a table. It then repeats three steps. First it finds the two clusters with the smallest distance in the matrix. Then it merges these two clusters into one and records this distance as the height of the merge. Finally, it computes the distance from the new cluster to the other clusters and updates the matrix. The loop continues until a single cluster is left; for $n$ examples there are exactly $n-1$ merges.

The rule that defines how "close" two clusters are is called the **linkage**. When the clusters are single points the distance is obvious, but the distance between two clusters with several points can be defined in different ways. This choice has a deep effect on the result and is the subject of the next section.

### Worked example: five stores, single linkage

Let us use the five stores from the [K-Means page](#kmeans): x1(4, 2), x2(6, 4), x3(5, 1), x4(10, 6) and x5(11, 8). The Euclidean distance matrix is:

| | x1 | x2 | x3 | x4 | x5 |
|---|---|---|---|---|---|
| x1 | 0 | 2.83 | 1.41 | 7.21 | 9.22 |
| x2 | 2.83 | 0 | 3.16 | 4.47 | 6.40 |
| x3 | 1.41 | 3.16 | 0 | 7.07 | 9.22 |
| x4 | 7.21 | 4.47 | 7.07 | 0 | 2.24 |
| x5 | 9.22 | 6.40 | 9.22 | 2.24 | 0 |

**Single linkage** defines the distance between two clusters as the distance between their two closest points. With this rule the merges happen in this order:

| Step | Distance | Merged | Why? |
|---|---|---|---|
| 1 | 1.41 | {x1, x3} | The smallest value in the matrix |
| 2 | 2.24 | {x4, x5} | The smallest among the rest |
| 3 | 2.83 | {x1, x2, x3} | The distance of x2 to {x1, x3} is $\min(2.83,\,3.16) = 2.83$ |
| 4 | 4.47 | {x1, x2, x3, x4, x5} | The closest pair of the two clusters is x2–x4 |

The heights in the dendrogram are 1.41, 2.24, 2.83 and 4.47. The gap between the last two merges ($4.47 - 2.83 = 1.64$) is the largest; cutting the tree in this interval gives two clusters: {x1, x2, x3} and {x4, x5}. This is the same result K-Means finds on the same data.

**In short:** agglomerative hierarchical clustering repeats merging the two closest clusters until one cluster is left; the linkage rule decides which clusters are "closest".

## Types of linkage

Four types of linkage are in common use. Because each defines the distance between two clusters differently, each produces clusters of a different kind.

| Linkage | Distance between two clusters | Clusters it produces |
|---|---|---|
| Single | Distance of the two closest points | Clusters that can stretch like a chain; follows the shape but merges clusters through thin bridges |
| Complete | Distance of the two farthest points | Tight clusters with a small diameter; sensitive to outliers |
| Average | Mean distance over all pairs of points | In between, balanced |
| Ward | How much the merge increases the within-cluster sum of squares | Similarly sized, round clusters; the result closest to K-Means |

On the same five stores, complete linkage makes the same merges in the first two steps, but the later heights differ. The distance of x2 to {x1, x3} is now $3.16$, through the farthest pair x2–x3; the height of the last merge is $9.22$, through the farthest pair of the two clusters, x1–x5 (or x3–x5). With average linkage these two heights are 3.00 and 7.27. In this small example all three linkages find the same two clusters, but the shape of the dendrogram and the size of the gap between the two clusters change.

### Ward linkage and its link to K-Means

**Ward linkage** is the rule that at each step merges the two clusters whose merge increases the within-cluster sum of squares ($E$) the least. It therefore pursues the same goal as K-Means; the difference is that Ward pursues it step by step and without going back. The cost to $E$ of merging two clusters is computed with this formula:

$$\Delta(A,B) = \frac{n_A\,n_B}{n_A+n_B}\,\|\mu_A-\mu_B\|^2$$

**Terms:**
- $\Delta(A,B)$: the increase in the within-cluster sum of squares if clusters A and B are merged.
- $n_A$, $n_B$: the number of examples in the two clusters.
- $\mu_A$, $\mu_B$: the centres (means) of the two clusters.
- $\|\mu_A-\mu_B\|^2$: the squared distance between the two centres.

The formula says two things: merging clusters whose centres are far apart is expensive, and merging large clusters is more expensive than merging small clusters at the same distance. This second property is why Ward produces clusters of similar size.

In the store example, the first two merges cost $\Delta(x1,x3) = \tfrac{1}{2} \times 2 = 1$ and $\Delta(x4,x5) = \tfrac{1}{2} \times 5 = 2.5$. At the third step there are three candidates. Merging {x1, x3} (centre 4.5, 1.5) with x2 costs $\tfrac{2 \times 1}{3} \times (1.5^2 + 2.5^2) = \tfrac{2}{3} \times 8.5 = 5.67$, merging {x4, x5} with x2 costs 19.5, and merging the two pairs costs 66.25. Ward picks the cheapest, {x1, x2, x3}. At this point two clusters are left and the total cost is $1 + 2.5 + 5.67 = 9.17$: the same $E$ value K-Means found for these two clusters.

**In short:** single looks at the nearest distance, complete at the farthest, average at the mean; Ward picks the merge that increases the within-cluster sum of squares, K-Means' criterion, the least, and so gives the result most similar to K-Means.

## How to read a dendrogram and where to cut it

A **dendrogram** is a tree-shaped chart that shows all the merges of a hierarchical clustering. The examples are on the horizontal axis and the merge height on the vertical axis. Each upside-down U shows a merge: its two legs are the clusters being merged, and the height of the horizontal line is the distance at the moment of the merge.

**Cutting** a dendrogram horizontally at a given height means ignoring the merges above that height; the number of vertical branches the cut line crosses equals the number of clusters. The cut is chosen in one of two ways. The first is to choose the number of clusters directly (`n_clusters` in scikit-learn). The second is to choose a distance threshold (`distance_threshold`): two clusters farther apart than this threshold are not merged. A common rule is to cut through the middle of the **longest vertical gap** in the dendrogram; a long gap means that no merge happened for a long stretch, that is, the clusters are clearly separated.

A common mistake when reading a dendrogram is to think that two examples standing side by side on the horizontal axis are similar. The horizontal order is largely arbitrary: the two legs of every merge can be swapped. What shows the similarity of two examples is the height of the merge that first puts them in the same cluster. This height is called the **cophenetic distance** between the two examples. The correlation between the cophenetic distances and the actual distances is called the **cophenetic correlation**, and it measures how faithfully the dendrogram summarises the data; values close to 1 show that the tree preserves the original distances well.

**In short:** in a dendrogram the similarity of two examples is read from the height at which they merge, not from standing side by side; the tree is cut through the longest vertical gap or according to the desired number of clusters.

## DBSCAN: density-based clustering

The logic of DBSCAN is that a cluster is a "filled-in" region: a point in a cluster has enough neighbours around it, and one point can be reached from another by stepping from neighbour to neighbour. DBSCAN defines this with two parameters and three types of point.

- **eps (ε)**: the radius of a point's neighbourhood. Two points are neighbours if the distance between them is less than or equal to eps.
- **minPts**: the minimum number of points (including the point itself) that must lie in a point's neighbourhood for it to count as inside a dense region. In scikit-learn this parameter is called `min_samples`.
- **Core point**: a point with at least minPts points in its eps-radius neighbourhood.
- **Border point**: not a core point itself, but in the neighbourhood of a core point; it lies on the edge of a cluster.
- **Noise point**: neither a core point nor a neighbour of any core point.

The algorithm starts from a core point and adds its neighbours to the cluster; it then adds the neighbours of those added points that are core points, and the expansion continues until it stops. The resulting cluster is all the core points connected to each other by chains of neighbours, together with their border points. A new cluster then starts from another core point that is not yet in a cluster. Points that join no cluster remain noise.

### Worked example: accident black spots on a motorway

Over one year, 10 accidents were recorded on a 10 km stretch of a motorway. The kilometre positions of the accidents are A 1.0, B 1.3, C 1.6, D 1.9, E 2.3, F 4.0, G 6.0, H 6.2, I 6.4 and J 9.9. The goal is to find the **black spots** where accidents concentrate. Let us choose eps = 0.5 km and minPts = 3: if there are at least 3 accidents, including itself, within 500 metres of a point, that point is inside a dense region.

| Accident | km | Accidents within 0.5 km (including itself) | Count | Type |
|---|---|---|---|---|
| A | 1.0 | A, B | 2 | Border (B is a core point and A is its neighbour) |
| B | 1.3 | A, B, C | 3 | Core |
| C | 1.6 | B, C, D | 3 | Core |
| D | 1.9 | C, D, E | 3 | Core |
| E | 2.3 | D, E | 2 | Border (neighbour of D) |
| F | 4.0 | F | 1 | Noise |
| G | 6.0 | G, H, I | 3 | Core |
| H | 6.2 | G, H, I | 3 | Core |
| I | 6.4 | G, H, I | 3 | Core |
| J | 9.9 | J | 1 | Noise |

B, C and D are core points and neighbours of each other, so they are in the same cluster. A and E are not core points, but because they are neighbours of B and D respectively, they join this cluster as border points. G, H and I form the second cluster. The result is two black spots: between km 1.0 and 2.3 (5 accidents) and between km 6.0 and 6.4 (3 accidents). The accidents at km 4.0 and 9.9 are isolated, so they count as noise; this does not mean there were no accidents there, only that there is no concentration of accidents. DBSCAN found two clusters even though we never gave it the number of clusters.

Had we applied K-Means with $k = 2$ to the same data, the isolated accidents at km 4.0 and 9.9 would have had to join a cluster too, and the centre of the second cluster would have drifted towards 9.9.

**In short:** DBSCAN treats points with at least minPts neighbours within radius eps as core points, merges neighbouring core points into one cluster, adds the points on the edge as border points, and leaves the remaining points as noise.

## How to choose eps and minPts

DBSCAN's result is very sensitive to these two parameters, and the unit of both depends on the data. So the features should be scaled first, and then the parameters chosen by looking at the data itself.

A common starting point for **minPts** is twice the dimension of the data ($2 \times d$; 4 for two-dimensional data). This rule, proposed by Sander and colleagues (1998) and revisited by Schubert and colleagues (2017), says minPts should be at least $d + 1$ and larger for noisy or large data. A large minPts gives fewer but more robust clusters; with minPts = 2 the result is almost the same as cutting single-linkage hierarchical clustering at a given height.

The most widely used tool for **eps** is the **k-distance plot**: the distance from each point to its $k$-th nearest neighbour (here $k = $ minPts $- 1$) is computed, and these distances are sorted from small to large and plotted. Points inside clusters have their $k$-th neighbour nearby, while noise points have it far away, so the curve suddenly rises steeply at some point. The distance at this "elbow" is a good candidate for eps. When DBSCAN is selected in the simulation below, the lower chart is exactly this plot.

None of these rules is exact. When the clusters have very different densities, the k-distance plot shows more than one elbow and no single eps suits them all: a small eps turns the sparse cluster into noise, while a large eps merges dense clusters that lie close together.

### HDBSCAN and OPTICS: not having to choose a single eps

**HDBSCAN (Hierarchical DBSCAN)** is an algorithm that runs DBSCAN for all possible values of eps, combines them in a cluster tree, and picks the most stable clusters in each region (Campello and colleagues, 2013). Instead of eps it asks for the smallest cluster size (`min_cluster_size`), which makes it easier to use than DBSCAN on clusters of different densities. It has been available in scikit-learn as `sklearn.cluster.HDBSCAN` since version 1.3.

**OPTICS** is a method that arranges the points in an order that reflects the density structure and computes a "reachability distance" for each point. A plot of these distances shows in a single chart which clusters would form at different values of eps.

**In short:** start minPts at $2 \times d$ and choose eps at the elbow of the k-distance plot; if the clusters' densities are very different, one eps is not enough and HDBSCAN is a more suitable choice.

## Spectral clustering and affinity propagation

Besides DBSCAN, there are two other common ways to find clusters that follow a shape. Both view the data as a **similarity graph**: each point is a node, and the similarity between two points is the weight of the edge between them.

### Spectral clustering: cutting the graph at its weakest point

**Spectral clustering** is a clustering method that aims to split the data's similarity graph into parts so that the total weight of the edges cut is as small as possible, and does this using the eigenvectors of the graph's Laplacian matrix. First, each point is connected only to its nearest neighbours; points along a crescent are then linked to each other like a chain, while almost no edges remain between the two crescents. Then the graph is split in two where the fewest edges are cut.

The structure of the graph is summarised by the **Laplacian matrix**:

$$L = D - W, \qquad x^{\top} L\, x = \frac{1}{2}\sum_{i,j} w_{ij}\,(x_i - x_j)^2$$

**Terms:**
- $W$: the similarity (weight) matrix; $w_{ij}$ is the weight of the edge between points $i$ and $j$, and 0 if there is no edge.
- $D$: the diagonal degree matrix; $D_{ii} = \sum_j w_{ij}$, the total weight of the edges attached to node $i$.
- $x$: a vector that gives each node a number; in clustering it can be thought of as a label showing which side the node is on.
- $x^{\top} L\, x$: the "penalty" for giving neighbouring nodes different values. If two strongly connected nodes ($w_{ij}$ large) get different values, the penalty grows.

The second equality explains why the method works. When the nodes get labels $+1$ and $-1$, $x^{\top} L\, x$ is proportional to the weight of the edges cut between the two sides; finding the best cut means making this expression as small as possible. With the condition that the labels are $\pm 1$, the problem is combinatorial and hard to solve. Spectral clustering relaxes the condition: it lets $x$ take any real values and only asks that $\|x\| = 1$ and that $x$ be orthogonal to the constant vector (the constant vector gives everyone the same label, a meaningless solution with zero penalty). The solution of this relaxed problem is the **eigenvector belonging to the second-smallest eigenvalue** of $L$ (the Fiedler vector). The signs of this eigenvector give the two clusters. For $k$ clusters the first $k$ eigenvectors are placed side by side and K-Means is applied to each point's $k$-dimensional representation (von Luxburg, 2007).

**A small example.** Consider four points: A and B are very similar (weight 1), so are C and D (weight 1), and there is a weak link between B and C (weight 0.1). The diagonal of the Laplacian holds the degrees (1, 1.1, 1.1, 1). Its eigenvalues are 0, 0.095, 2 and 2.105. The eigenvector of the second eigenvalue is about $(0.52,\ 0.47,\ -0.47,\ -0.52)$: A and B get positive values, C and D negative ones, and the graph is cut at its single weak edge, between B and C. The small second eigenvalue (0.095) shows that the graph can be split in two with a cheap cut.

The most important parameters of spectral clustering concern how the similarity graph is built: the number of nearest neighbours (`n_neighbors`) or the width of a Gaussian similarity (`gamma`). If the number of neighbours is too small the graph falls apart into pieces; if it is too large, edges form between the crescents. Computing the eigenvectors is also expensive on large data; beyond a few tens of thousands of points, sparse matrices and approximate eigenvector methods are needed.

### Affinity propagation: letting the examples choose their representatives

**Affinity propagation** is a clustering algorithm that represents each cluster by a real example from the data (an exemplar), and decides which examples become exemplars through messages passed back and forth between the points (Frey and Dueck, 2007). It does not ask for the number of clusters; the **preference** value, which shows how willing each point is to be an exemplar, determines the number of clusters indirectly.

The algorithm repeatedly updates two kinds of message:

$$r(i,k) = s(i,k) - \max_{k' \neq k}\big[a(i,k') + s(i,k')\big], \qquad a(i,k) = \min\Big(0,\ r(k,k) + \sum_{i' \notin \{i,k\}} \max\big(0, r(i',k)\big)\Big)$$

**Terms:**
- $s(i,k)$: the similarity of point $i$ to point $k$; usually the negative squared distance. $s(k,k)$ is $k$'s preference value.
- $r(i,k)$ (responsibility): the message $i$ sends to $k$; "how much better suited is $k$ than the other candidates to be my exemplar?"
- $a(i,k)$ (availability): the message $k$ sends to $i$; "other points support me as an exemplar too, so you can choose me." For itself it is computed as $a(k,k) = \sum_{i' \neq k} \max(0, r(i',k))$.

When the messages settle, the $k$ that maximises $a(i,k) + r(i,k)$ is the exemplar of point $i$. The larger the preference (the closer to zero), the more points are willing to be exemplars and the more clusters there are. The default is the median of the similarities. To keep the messages from oscillating, each update is mixed with the old value (`damping`, between 0.5 and 1).

Affinity propagation is useful when the centre should be a real example: a real news article representing a cluster of news, or a real customer representing a customer segment. The price is $n \times n$ similarity and message matrices; it slows down beyond a few thousand points.

**In short:** spectral clustering cuts the similarity graph at its weakest point and does so with the eigenvectors of the Laplacian; affinity propagation chooses a real example as the exemplar of each cluster through message passing, and derives the number of clusters from the preference value.

The code below tries the two methods briefly: it compares spectral clustering with K-Means on crescent and nested-ring data, and shows how the number of clusters found by affinity propagation depends on the preference value.

```python
import numpy as np, warnings
from sklearn.datasets import make_moons, make_circles, make_blobs
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, SpectralClustering, AffinityPropagation
from sklearn.metrics import adjusted_rand_score as ari
warnings.filterwarnings("ignore")

# Spectral clustering: comparison with K-Means on clusters that follow a shape
for name, (X, y) in {"crescents": make_moons(400, noise=0.06, random_state=0),
                   "nested rings": make_circles(400, factor=0.45, noise=0.05, random_state=0)}.items():
    X = StandardScaler().fit_transform(X)
    km = round(ari(y, KMeans(2, n_init=10, random_state=0).fit_predict(X)), 2) + 0.0
    sc = ari(y, SpectralClustering(2, affinity="nearest_neighbors", n_neighbors=10, random_state=0).fit_predict(X))
    print(f"{name:16s} K-Means ARI {km:.2f} | spectral clustering ARI {sc:.2f}")

# Affinity propagation: the 'preference' sets the number of clusters
X, y = make_blobs(300, centers=4, cluster_std=0.7, random_state=3)
S = -((X[:, None] - X[None]) ** 2).sum(-1)                     # similarity: negative squared distance
for name, pref in [("median of similarities (default)", np.median(S)), ("minimum similarity", S.min()), ("10 times the median", 10 * np.median(S)), ("one tenth of the median", 0.1 * np.median(S))]:
    ap = AffinityPropagation(preference=pref, damping=0.9, random_state=0, max_iter=2000).fit(X)
    print(f"preference = {name:33s}: {len(ap.cluster_centers_indices_):2d} clusters, ARI {ari(y, ap.labels_):.2f}")
```

Output:

```
crescents        K-Means ARI 0.47 | spectral clustering ARI 1.00
nested rings     K-Means ARI 0.00 | spectral clustering ARI 1.00
preference = median of similarities (default) :  4 clusters, ARI 1.00
preference = minimum similarity               :  4 clusters, ARI 1.00
preference = 10 times the median              :  4 clusters, ARI 1.00
preference = one tenth of the median          : 16 clusters, ARI 0.34
```

Spectral clustering found the groups exactly on both datasets (ARI 1.00); K-Means stayed at 0.47 on the crescents and failed completely on the nested rings (0.00), because the two rings share the same centre and no straight border can separate them. On data made of four separate clusters, affinity propagation found 4 clusters every time while the preference varied over a wide range (from the smallest similarity to the median). When the preference was moved close to zero (one tenth of the median), every point became more willing to be an exemplar and the number of clusters rose to 16.

**In short:** for clusters that follow a shape, spectral clustering is a strong option besides DBSCAN; affinity propagation is used when you want the centres to be real examples and do not know the number of clusters.

## Where do the sources differ?

Hierarchical clustering and DBSCAN are implemented under different names or with different definitions in different libraries, which can make the same data give different results.

| Topic | Difference | What to do |
|---|---|---|
| Ward's height | SciPy reports the merge height as $\sqrt{2\Delta}$; textbooks often describe $\Delta$ itself | The clusters are the same; only the dendrogram's vertical axis differs |
| `ward.D` and `ward.D2` in R | The older `ward.D` option of the `hclust` function applies the Ward formula to unsquared distances and does not implement the true Ward criterion (Murtagh and Legendre, 2014) | Use `ward.D2` in R |
| Does minPts include the point itself? | The original definition by Ester and colleagues (1996), scikit-learn and R's `dbscan` package count the point itself; some textbook presentations and older implementations do not | Check for a difference when you take parameters from another source |
| Assignment of border points | If a border point is a neighbour of core points from two clusters, which cluster it joins depends on the order in which the data is processed | This usually affects a few points; keep the order of the data fixed to make the result reproducible |
| Divisive hierarchical clustering | Textbooks cover the agglomerative and divisive forms together; scikit-learn and SciPy offer only the agglomerative one | If the divisive form (DIANA) is needed, use R's `cluster` package |

**In short:** Ward and minPts are defined slightly differently from library to library; using `ward.D2` in R and checking whether minPts counts the point itself explain most inconsistencies.

## Which method when?

The three methods work under different assumptions, so none can be said to be always better than the others. The choice depends on the shape of the data, whether there is noise, and the size of the data.

| Situation | K-Means | Hierarchical (Ward) | Hierarchical (single) | DBSCAN / HDBSCAN |
|---|---|---|---|---|
| Must the number of clusters be known? | Yes | No, chosen from the tree | No, chosen from the tree | No |
| Non-round clusters | Cannot find them | Cannot find them | Finds them | Finds them |
| Noise and outliers | Puts every point in a cluster | Puts every point in a cluster | Forms one-point clusters | Sets them aside as noise |
| Thin bridges between clusters | Not affected | Not affected | Merges the clusters | Merges them if minPts is small |
| Clusters of different density | Partly | Partly | Poorly | DBSCAN poorly, HDBSCAN well |
| Large data | Millions of rows | A few tens of thousands of rows | A few tens of thousands of rows | Hundreds of thousands of rows with a spatial index |

Hierarchical clustering slows down on large data because of the distance matrix. For 100 thousand examples this matrix holds $10^{10}$ values; at 8 bytes per number that needs about 80 GB of memory (40 GB even if only half is stored, since it is symmetric). The fix in this case is to build the tree on a sample, to use scikit-learn's `connectivity` parameter so that each point may only merge with its nearby neighbours, or to switch to scalable methods such as BIRCH or HDBSCAN.

**In short:** K-Means or Ward for round, noise-free clusters; DBSCAN for free-form clusters and noise; HDBSCAN for clusters of different density; the dendrogram is the best tool when you want to see the nested structure.

## Simulation: two views of the same data

The simulation lets you compare the four hierarchical linkages and DBSCAN on five datasets. For the hierarchical methods the dendrogram and the cut line appear below; for DBSCAN, the k-distance plot and the chosen eps. The ARI tile measures how well the clusters found agree with the true groups; here each point labelled as noise counts as a separate one-point cluster, so labelling everything as noise does not earn a high score.

<!-- sim -->

A few things worth trying (the numbers below are averages over 10 different datasets for each setting):

- **Interleaved crescents:** single linkage finds the crescents with a mean ARI of 0.82, but on some datasets it fails by splitting off just one distant point as a cluster (0.03 in the worst trial). Complete, average and Ward stay between 0.27 and 0.34. DBSCAN (eps 0.5, minPts 5) reaches 0.93. Lowering eps to 0.3 breaks the crescents into pieces and the ARI falls to 0.26.
- **Two clusters joined by a thin bridge:** single linkage and DBSCAN (minPts 5) merge the two clusters through the bridge (ARI 0). Ward and average separate the clusters despite the bridge (ARI 1.00). Raising DBSCAN's minPts to 10 breaks the bridge and the ARI becomes 0.74; some points on the edges of the clusters also become noise, so it does not reach a full score.
- **Clusters of different density:** with DBSCAN at eps 0.3 most of the spread-out cluster counts as noise (ARI 0.65). At eps 0.8 the ARI rises to 0.92, but on some datasets close clusters merge as eps grows. Ward is the best on this data with 0.99.
- **Clusters with scattered noise:** single linkage makes separate clusters out of noise points, so with $k = 3$ its ARI stays at 0.23. DBSCAN sets most of the 25 noise points aside with grey crosses and reaches 0.95.

**In short:** single linkage and DBSCAN follow the shape but can merge clusters through bridges; Ward and average resist bridges and noise but have to split non-round clusters.

## In Python

We ran three experiments. In the first, we compared seven methods by their agreement with the true groups (ARI) on three synthetic datasets with different structures: interleaved crescents, clusters of different density, and two clusters joined by a thin bridge. In the second, we varied DBSCAN's eps on the crescent data to see how much the result changes, and computed percentiles of the k-distances. In the third, we computed the cophenetic correlation of the four linkages on the standardised wine data.

```python
import numpy as np, pandas as pd, warnings
from sklearn.datasets import make_moons, make_blobs, load_wine
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN, HDBSCAN
from sklearn.neighbors import NearestNeighbors
from sklearn.metrics import adjusted_rand_score as ari
from scipy.cluster.hierarchy import linkage, cophenet
from scipy.spatial.distance import pdist
warnings.filterwarnings("ignore")
rng = np.random.default_rng(0)

# Three datasets: interleaved crescents, clusters of different density, a thin bridge between two clusters
Xm, ym = make_moons(400, noise=0.06, random_state=0)
Xd, yd = make_blobs([300, 300, 60], centers=[[0, 0], [4, 0], [2, 4]], cluster_std=[0.3, 1.2, 0.3], random_state=1)
Xb, yb = make_blobs([200, 200], centers=[[0, 0], [6, 0]], cluster_std=0.6, random_state=2)
bridge = np.c_[np.linspace(0.8, 5.2, 25), rng.normal(0, 0.05, 25)]
Xb, yb = np.r_[Xb, bridge], np.r_[yb, -np.ones(25)]          # bridge points are left out of the evaluation
datasets = {"crescents": (Xm, ym, 2, 0.2), "different density": (Xd, yd, 3, 0.5), "bridged clusters": (Xb, yb, 2, 0.5)}

rows = {}
for name, (X, y, k, eps) in datasets.items():
    X = StandardScaler().fit_transform(X)
    models = {"K-Means": KMeans(k, n_init=10, random_state=0),
                **{f"hierarchical, {l}": AgglomerativeClustering(k, linkage=l) for l in ["single", "complete", "average", "ward"]},
                "DBSCAN": DBSCAN(eps=eps * X.std(), min_samples=5), "HDBSCAN": HDBSCAN(min_cluster_size=15)}
    m = y >= 0
    rows[name] = {n: ari(y[m], M.fit_predict(X)[m]) for n, M in models.items()}
print("ARI (1 = perfect agreement with the true groups)")
print((pd.DataFrame(rows).round(2) + 0.0).to_string())

# Choosing eps for DBSCAN: each point's distance to its 5th nearest neighbour (k-distance)
X = StandardScaler().fit_transform(Xm)
d5 = np.sort(NearestNeighbors(n_neighbors=5).fit(X).kneighbors(X)[0][:, -1])
print("\ncrescents, percentiles of the 5th-neighbour distance:", {p: round(float(np.percentile(d5, p)), 3) for p in [50, 90, 95, 99, 100]})
for eps in [0.05, 0.1, 0.2, 0.4, 0.8]:
    lab = DBSCAN(eps=eps, min_samples=5).fit_predict(X)
    print(f"eps={eps:4}: clusters {lab.max() + 1}, noise {100 * np.mean(lab == -1):4.1f}%, ARI {ari(ym, lab):.2f}")

# Which linkage preserves the distances best? Cophenetic correlation, wine data
Xw = StandardScaler().fit_transform(load_wine().data)
print("\ncophenetic correlation (wine, standardised):",
      {l: round(float(cophenet(linkage(Xw, l), pdist(Xw))[0]), 3) for l in ["single", "complete", "average", "ward"]})

# With different densities one eps is not enough: DBSCAN's best result over a wide range of eps
X = StandardScaler().fit_transform(Xd)
results = [(eps, ari(yd, DBSCAN(eps=eps, min_samples=5).fit_predict(X))) for eps in np.round(np.arange(0.05, 1.0, 0.05), 2)]
best_eps, best_ari = max(results, key=lambda t: t[1])
print(f"\ndifferent density: DBSCAN's best eps between 0.05 and 0.95 is {best_eps}, ARI {best_ari:.2f}; HDBSCAN ARI {ari(yd, HDBSCAN(min_cluster_size=15).fit_predict(X)):.2f}")
```

Output:

```
ARI (1 = perfect agreement with the true groups)
                        crescents  different density  bridged clusters
K-Means                      0.47               0.84               1.0
hierarchical, single         1.00               0.25               0.0
hierarchical, complete       0.43               0.67               0.0
hierarchical, average        0.61               0.25               1.0
hierarchical, ward           0.61               0.80               1.0
DBSCAN                       1.00               0.25               0.0
HDBSCAN                      0.99               0.81               0.7

crescents, percentiles of the 5th-neighbour distance: {50: 0.097, 90: 0.161, 95: 0.188, 99: 0.262, 100: 0.297}
eps=0.05: clusters 6, noise 91.8%, ARI 0.00
eps= 0.1: clusters 28, noise 21.0%, ARI 0.05
eps= 0.2: clusters 2, noise  0.2%, ARI 1.00
eps= 0.4: clusters 2, noise  0.0%, ARI 1.00
eps= 0.8: clusters 1, noise  0.0%, ARI 0.00

cophenetic correlation (wine, standardised): {'single': 0.544, 'complete': 0.592, 'average': 0.759, 'ward': 0.662}

different density: DBSCAN's best eps between 0.05 and 0.95 is 0.25, ARI 0.83; HDBSCAN ARI 0.81
```

We can read the results as follows:

1. **A different method wins on each data structure.** On the interleaved crescents single linkage (1.00), DBSCAN (1.00) and HDBSCAN (0.99) find the crescents exactly; methods that look for round clusters, such as K-Means and Ward, stay at 0.47–0.61. On the bridged data the picture reverses: K-Means, average and Ward score 1.00, while single linkage and DBSCAN merge the two clusters through the bridge and fall to 0. No method is the best on all three datasets.
2. **HDBSCAN gives the most balanced result.** HDBSCAN is the only method that scores at least 0.70 on all three datasets. On the clusters of different density it makes a large difference compared with DBSCAN at eps = 0.5, which stays at 0.25 (0.81).
3. **With the right eps DBSCAN can be as good as HDBSCAN, but choosing it is not easy.** When we tried every eps between 0.05 and 0.95 on the data of different density, the best result was 0.83 at eps = 0.25, slightly above HDBSCAN. But finding this eps required knowing the true groups; in a real clustering problem that information does not exist. HDBSCAN reached a value close to it without choosing an eps.
4. **The safe range for eps is narrow.** On the crescent data, at eps 0.1 the data splits into 28 small clusters and 21% of the points count as noise; at eps 0.8 the two crescents merge into one cluster. The range 0.2–0.4 that gives the right result corresponds to the 95th–100th percentiles of the 5th-neighbour distances (0.19–0.30), which shows why the elbow of the k-distance plot is a good estimate for eps.
5. **Average linkage leads on cophenetic correlation.** On the wine data the dendrogram of average linkage preserves the original distances best (0.76), with Ward at 0.66, complete at 0.59 and single at 0.54. Average linkage uses the mean distance itself, so it usually leads on this measure. This does not mean Ward's clusters are poor; it only shows that the heights of its tree reflect the distances less faithfully.

**In short:** choosing a single method without knowing the structure of the data is risky; you need to try several methods and visualise the results. On data with differences in density, HDBSCAN is a good starting point because it removes the need to choose eps.

## Common problems and how to fix them

**DBSCAN labels every point as noise, or finds a single cluster.** eps is too small or too large for the data. Standardise the features first, then plot the k-distance graph and choose eps at the elbow. If no value in between works, the clusters' densities are very different; switch to HDBSCAN.

**Single linkage produces one-point clusters.** Single linkage merges the most distant outlier last, so when the dendrogram is cut near the top this point remains a cluster on its own. Remove outliers first, or switch to average or Ward linkage. If the ability to follow shapes is needed, DBSCAN or HDBSCAN do the same job while setting noise aside.

**Two separate clusters merge through a thin line of points.** This is the chaining effect, seen with single linkage and with DBSCAN when minPts is small. Raise minPts in DBSCAN; try average or Ward linkage in hierarchical clustering. In HDBSCAN, raising `min_samples` also turns the bridge points into noise.

**Hierarchical clustering runs out of memory.** The distance matrix grows with the square of the number of examples. Build the tree on a random sample and assign the remaining points to the nearest cluster, use the `connectivity` parameter so that only neighbouring points may merge, or switch to scalable methods such as HDBSCAN or BIRCH.

**The dendrogram does not clearly show where to cut.** If there is no clearly long gap, the data may not have a clear cluster structure. Compute [silhouette and similar measures](#kume-kalitesi) for several cut levels; if a number of clusters makes business sense, consider that too.

**The result changes slightly between runs.** Hierarchical clustering is deterministic; changes usually come from equal distances (ties) or from the order of the data. In DBSCAN, border points that neighbour two clusters can join different clusters depending on the processing order. Keep the order of the data fixed and check how many points the differences affect; usually very few.

**In short:** most DBSCAN problems come from scaling and the choice of eps, and most hierarchical clustering problems from the type of linkage and the size of the data; HDBSCAN solves part of both at once.

## Test yourself

<details><summary>1. The distances between three points are A–B 2, A–C 6, B–C 5. What is the height of the second merge with single and with complete linkage?</summary>

The first merge is {A, B} in both (distance 2). With single linkage the distance of C to {A, B} is $\min(6, 5) = 5$; with complete linkage it is $\max(6, 5) = 6$. The heights are 5 and 6 respectively.
</details>

<details><summary>2. What does it cost, with Ward, to merge two clusters of two points each whose centres are (0, 0) and (3, 4)?</summary>

$\Delta = \frac{2 \times 2}{2 + 2} \times (3^2 + 4^2) = 1 \times 25 = 25$. The within-cluster sum of squares increases by 25.
</details>

<details><summary>3. Two examples standing side by side on a dendrogram's horizontal axis merge at height 8. Are these two examples similar?</summary>

Standing side by side says nothing; the order is arbitrary. The merge height shows the similarity. If 8 is high compared with the other merges in the tree, these two examples joined the same cluster only very late, that is, although they are not very similar.
</details>

<details><summary>4. In DBSCAN, eps = 1 and minPts = 4. A point has 3 points, including itself, within 1 unit, and one of them is a core point. What is this point?</summary>

Its neighbour count is below minPts, so it is not a core point, but because it is in the neighbourhood of a core point it is a border point. It joins that core point's cluster.
</details>

<details><summary>5. You want to find rare, possibly fraudulent transactions in credit card transaction data. K-Means or DBSCAN?</summary>

DBSCAN is more suitable. K-Means has to put every transaction in a cluster; DBSCAN sets aside transactions that do not fit the dense regions as noise. Transactions labelled noise are the first candidates to examine. This approach is covered in more detail under [anomaly detection](#anomali-yakinlik).
</details>

<details><summary>6. In R, hclust(d, method = "ward.D") and Ward in scikit-learn gave different results. Why?</summary>

R's `ward.D` option applies the Ward formula to unsquared distances, so it does not implement the true Ward criterion. scikit-learn and SciPy use the true Ward criterion. With `ward.D2` in R the results are the same.
</details>

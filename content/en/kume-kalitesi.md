## Why this topic?

**Cluster validation** is the task of assessing with numerical criteria how good a clustering result is and how well it reflects the real structure in the data. In supervised learning a model's success is measured with the correct answers in a test set; in clustering there is usually no correct answer. So evaluating a clustering relies on criteria computed from the data itself.

These criteria fall into three groups. **Internal criteria** look only at the data and the clusters found: they measure how tight the clusters are and how well separated they are from each other. Silhouette, Calinski-Harabasz and Davies-Bouldin belong to this group. **External criteria** measure how well the clusters found match the true groups when these are known (for example when testing a method on labelled data); ARI and NMI belong to this group. **Stability criteria** check whether the same clusters are found on different subsamples of the data.

The most common question is how many clusters there are. [K-Means](#kmeans) and [GMMs](#gmm) need the number of clusters in advance; in [hierarchical clustering](#hiyerarsik) one has to decide where to cut the dendrogram. The criteria on this page are ways of basing this decision on the data. None of them gives a definite answer on its own; because they rest on different assumptions, they need to be used together and combined with business knowledge.

**In short:** cluster validation assesses a clustering from the data (internal criteria), from known groups (external criteria) or from reproducibility (stability); its most important use is choosing the number of clusters.

## The basis: total spread = within-cluster + between-cluster

Most internal criteria rest on a single decomposition. The total spread of the data equals the sum of the spread within the clusters and the spread of the cluster centres around the overall mean:

$$\underbrace{\sum_{i=1}^{n}\|x_i - \bar{x}\|^2}_{T} \;=\; \underbrace{\sum_{k=1}^{K}\sum_{x_i \in C_k}\|x_i - \mu_k\|^2}_{W} \;+\; \underbrace{\sum_{k=1}^{K} n_k\,\|\mu_k - \bar{x}\|^2}_{B}$$

**Terms:**
- $T$: the total sum of squares; the spread of the data around the overall mean $\bar{x}$. It does not depend on the clustering.
- $W$: the within-cluster sum of squares; the same as the $E$ that K-Means tries to minimise.
- $B$: the between-cluster sum of squares; the distances of the cluster centres from the overall mean, weighted by the number of points in each cluster.
- $n_k$, $\mu_k$: the number of points and the centre of cluster $k$.

**Why is it true?** Split each point's deviation into two parts: $x_i - \bar{x} = (x_i - \mu_k) + (\mu_k - \bar{x})$. Squaring gives $\|x_i - \mu_k\|^2 + \|\mu_k - \bar{x}\|^2 + 2(x_i - \mu_k)^{\top}(\mu_k - \bar{x})$. Summed over all the points of a cluster, the last term is zero, because $\mu_k$ is the mean of the cluster and so $\sum_{x_i \in C_k}(x_i - \mu_k) = 0$. The remaining two terms give $W$ and $B$. This is the same as the within-group and between-group variance decomposition in [ANOVA](#anova).

This decomposition has two important consequences. First, since $T$ is fixed, reducing $W$ is the same as increasing $B$: K-Means both tightens the clusters and pushes them apart. Second, as the number of clusters grows, the best $W$ never increases, and it falls to zero when $k = n$. So $W$ itself cannot choose the best $k$; every criterion has to balance the fall in $W$ against complexity in some way.

**Hand calculation.** The daily step counts of six people (thousands of steps): 2, 3, 4, 9, 10 and 12. Two clusters: A = {2, 3, 4}, B = {9, 10, 12}. The overall mean is $\bar{x} = 40/6 = 6.67$ and the cluster means are 3 and 10.33.

- $T = (2-6.67)^2 + \dots + (12-6.67)^2 = 87.33$
- $W = (1 + 0 + 1) + (1.78 + 0.11 + 2.78) = 2 + 4.67 = 6.67$
- $B = 3 \times (3 - 6.67)^2 + 3 \times (10.33 - 6.67)^2 = 40.33 + 40.33 = 80.67$

$W + B = 6.67 + 80.67 = 87.33 = T$. 92% of the total spread is between the clusters and 8% within them.

**In short:** the total spread is the sum of the within-cluster and between-cluster spread; when one falls the other rises, and the within-cluster spread always falls as the number of clusters grows. Internal criteria balance these two parts in different ways.

## The elbow method

The **elbow method** plots the within-cluster sum of squares ($W$ or $E$) for different values of $k$ and chooses as the number of clusters the point where the curve bends clearly. The reasoning is this: up to the true number of groups, each new cluster separates a distinct group, so $W$ falls quickly; beyond the true number, new clusters split groups that are already tight, and $W$ falls slowly. The place where the curve turns from a fast fall to a slow one is the elbow.

Choosing the elbow by eye can vary from person to person. A common way to automate it is the **kneedle** method (Satopää and colleagues, 2011): the values of $k$ and $W$ are scaled to the range 0–1, the first and last points of the curve are joined with a straight line, and the $k$ farthest from this line is chosen as the elbow. When the groups overlap, the curve turns into a smooth arc and no clear elbow remains; this is the method's greatest weakness.

**In short:** the elbow method chooses the $k$ at which $W$ turns from a fast fall to a slow one; it works well when the groups are clear, and the elbow disappears with overlapping groups.

## The silhouette coefficient

The **silhouette coefficient** is a value that measures, for each point, how well that point fits its own cluster, by comparing its mean distance to the points in its own cluster with its mean distance to the points in the nearest other cluster (Rousseeuw, 1987).

$$s(i) = \frac{b(i)-a(i)}{\max\{a(i),b(i)\}}$$

**Terms:**
- $a(i)$: the mean distance from point $i$ to the other points in its own cluster; if it is small the point is tightly bound to its cluster.
- $b(i)$: the mean distance from point $i$ to the points in the nearest **other** cluster. The mean distance is computed for every other cluster and the smallest is taken.
- $\max\{a(i),b(i)\}$: the divisor that brings the value between $-1$ and $1$.

| Silhouette | Interpretation |
|---|---|
| Close to 1 | The point is very close to its own cluster and far from the others: in the right cluster |
| Around 0 | On the border between two clusters: $a(i) \approx b(i)$ |
| Negative | Closer to another cluster than to its own: probably in the wrong cluster |

The mean silhouette over all points summarises the overall quality of the clustering. When choosing the number of clusters, the $k$ that maximises the mean silhouette is preferred.

**Hand calculation.** In the step-count example, for the person with 2 thousand steps $a = (|2-3| + |2-4|)/2 = 1.5$ and $b = (7 + 8 + 10)/3 = 8.33$; $s = (8.33 - 1.5)/8.33 = 0.82$. For the person with 9 thousand steps $a = (1 + 3)/2 = 2$, $b = (7 + 6 + 5)/3 = 6$ and $s = (6 - 2)/6 = 0.67$. The six people's values are 0.82, 0.86, 0.76, 0.67, 0.79 and 0.72; the mean is 0.77.

Let us split the same data badly, as {2, 3} and {4, 9, 10, 12}. For the person with 4 thousand steps $a = (5 + 6 + 8)/3 = 6.33$ and $b = (2 + 1)/2 = 1.5$; $s = (1.5 - 6.33)/6.33 = -0.76$. The negative value clearly shows that this person is in the wrong cluster. The mean silhouette falls from 0.77 to 0.43.

The example in the course notes does the same calculation: with clusters A = {1, 2, 3} and B = {4, 5, 6}, for record 1 $a = (15.1 + 7.8)/2 = 11.45$, $b = (96.4 + 88.9 + 84.1)/3 = 89.8$ and $s = (89.8 - 11.45)/89.8 = 0.872$; the record sits well in its cluster.

A **silhouette plot** draws each point's $s(i)$ value as a horizontal bar, grouping the bars by cluster and sorting them. If a cluster's bars are short, uneven or cross to the left of zero, that cluster is either unnecessary or mixed with another cluster.

Silhouette has two limitations. Because it needs the distances between all pairs of points, its cost grows with $n^2$; on large data it is computed on a sample (`sample_size`). It also rewards round, convex clusters: the points at the two ends of a long cluster such as a crescent are far from each other, so $a(i)$ grows and a correct clustering can get a low score.

**In short:** silhouette compares a point's mean distance to its own cluster with its mean distance to the nearest other cluster; values close to 1 are good and negative values show a wrong assignment. The $k$ with the largest mean is chosen.

## The Calinski-Harabasz index

The **Calinski-Harabasz index** (variance ratio criterion) is the ratio of the between-cluster spread to the within-cluster spread, each divided by its degrees of freedom (Calinski and Harabasz, 1974):

$$\text{CH}(K) = \frac{B / (K-1)}{W / (n-K)}$$

**Terms:**
- $B$, $W$: the between-cluster and within-cluster sums of squares above.
- $K - 1$: the degrees of freedom of the between-cluster spread; the number of independent deviations of the $K$ centres around the overall mean.
- $n - K$: the degrees of freedom of the within-cluster spread; $K$ degrees of freedom are lost because a mean is estimated in each cluster.

This ratio has the same form as the $F$ statistic in one-way ANOVA. The divisions penalise the automatic fall in $W$ as $K$ grows: adding a new cluster lowers $W$, but the denominator $n - K$ also shrinks and the numerator is divided by $K - 1$. The larger the value, the tighter and more separated the clusters; the $K$ with the largest CH is chosen.

In the step-count example $\text{CH} = (80.67 / 1) / (6.67 / 4) = 80.67 / 1.67 = 48.4$. For the bad split ({2, 3} and {4, 9, 10, 12}) this value falls to 5.9.

CH is fast (it needs only distances to the centres instead of all pairs) and in the experiments below it was the most robust criterion even as the groups overlapped. But because it too relies on $W$ and $B$, that is on distances to the centres, it prefers round clusters.

**In short:** Calinski-Harabasz is the ratio of between-cluster to within-cluster spread corrected by their degrees of freedom; it is the clustering counterpart of ANOVA's $F$ statistic, and the $K$ giving the largest value is chosen.

## The Davies-Bouldin index

The **Davies-Bouldin index** computes, for each cluster, its similarity to the other cluster that most resembles it, and averages these worst-case similarities (Davies and Bouldin, 1979). A smaller value is better.

$$\text{DB} = \frac{1}{K}\sum_{k=1}^{K}\max_{j \neq k}\frac{S_k + S_j}{\|\mu_k - \mu_j\|}$$

**Terms:**
- $S_k$: the mean distance of the points of cluster $k$ to its centre; the "radius" of the cluster.
- $\|\mu_k - \mu_j\|$: the distance between the centres of two clusters.
- $\frac{S_k + S_j}{\|\mu_k - \mu_j\|}$: the similarity of two clusters. It grows if the clusters are wide or their centres are close.
- $\max_{j \neq k}$: for each cluster, the neighbour it overlaps with most is taken; the criterion penalises the worst case.

In the step-count example $S_A = (1 + 0 + 1)/3 = 0.67$, $S_B = (1.33 + 0.33 + 1.67)/3 = 1.11$, and the distance between the centres is $10.33 - 3 = 7.33$. With two clusters each has only one neighbour, so $\text{DB} = (0.67 + 1.11)/7.33 = 0.24$.

**In short:** Davies-Bouldin is the mean of each cluster's similarity with the neighbour it overlaps with most; a smaller value is better and the $K$ giving the smallest value is chosen.

## The gap statistic

The **gap statistic** compares the within-cluster spread in the real data with the within-cluster spread expected in random reference data that has no cluster structure (Tibshirani, Walther and Hastie, 2001). The idea is this: even in data with no clusters, $W_K$ falls as $K$ grows. If there is real cluster structure, $W_K$ falls much faster in the real data than in the random data; where this difference (the "gap") is clearest is the number of clusters.

$$\text{Gap}(K) = \mathbb{E}^{*}\big[\log W_K^{*}\big] - \log W_K$$

**Terms:**
- $W_K$: the within-cluster sum of squares obtained with $K$ clusters on the real data.
- $W_K^{*}$: the same calculation on reference data spread uniformly over the same range, that is with no cluster structure.
- $\mathbb{E}^{*}[\cdot]$: the average over many samples ($B$ of them) generated from the reference.
- $\log$: used to make a proportional comparison that does not depend on the scale of $W$.

The selection rule is the smallest $K$ satisfying $\text{Gap}(K) \ge \text{Gap}(K+1) - s_{K+1}$. Here $s_{K+1}$ is the standard deviation computed from the reference samples multiplied by $\sqrt{1 + 1/B}$. This "one standard error" rule is deliberately conservative: when in doubt it chooses fewer clusters. An advantage of the gap statistic is that it can also consider $K = 1$, the answer "there are no clusters"; silhouette, CH and DB need at least two clusters.

**In short:** the gap statistic looks at how fast $\log W_K$ falls in the real data compared with reference data that has no cluster structure; with a conservative rule it chooses the smallest sufficient $K$, and it also tests the possibility of "no clusters".

## Choosing with probability models: BIC

If the clustering is done with a probability model (such as a [GMM](#gmm)), the number of clusters can be chosen with BIC, which balances the model's log-likelihood against its complexity: $\text{BIC} = -2\log\hat{L} + p\log n$. Unlike internal criteria, this approach rests not on a geometric definition of "tightness" but on how well the data fits the model. It is strong when the model's assumptions (normally distributed components) hold; when they do not, it may choose too many clusters in order to describe a single group with several components.

**In short:** if a probability model is used, the number of clusters can be chosen with BIC; this choice is only as reliable as the model's assumptions.

## External criteria: when the true groups are known

When testing a clustering method on labelled data, the clusters found need to be compared with the true groups. Because cluster numbers are arbitrary (a method's "cluster 1" may be the true "group 3"), a direct match such as accuracy cannot be used. External criteria therefore rely either on **pairs of points** or on **information theory**. Both start from the **contingency table**, which shows the number of points shared by each true group and each cluster.

### Pair counting: Rand, Jaccard and ARI

Every pair of points is in one of four situations: the two points are in the same group both in truth and in the clustering ($a$), in the same group in truth but different groups in the clustering ($b$), in different groups in truth but the same group in the clustering ($c$), or in different groups in both ($d$).

- The **Rand index** is the share of pairs on which the two partitions agree: $\text{RI} = (a + d)/(a + b + c + d)$.
- The **Jaccard index** does not count the "different in both" pairs: $J = a/(a + b + c)$. 1 indicates a perfect match.
- The **Adjusted Rand Index (ARI)** is the Rand index with the expected value for a random clustering subtracted, then rescaled (Hubert and Arabie, 1985):

$$\text{ARI} = \frac{\sum_{ij}\binom{n_{ij}}{2} - \Big[\sum_i \binom{a_i}{2}\sum_j \binom{b_j}{2}\Big] \big/ \binom{n}{2}}{\tfrac{1}{2}\Big[\sum_i \binom{a_i}{2} + \sum_j \binom{b_j}{2}\Big] - \Big[\sum_i \binom{a_i}{2}\sum_j \binom{b_j}{2}\Big] \big/ \binom{n}{2}}$$

**Terms:**
- $n_{ij}$: the number of points in both true group $i$ and cluster $j$ (one cell of the contingency table).
- $a_i$, $b_j$: the sizes of true group $i$ and cluster $j$ (row and column totals).
- $\binom{m}{2} = m(m-1)/2$: the number of pairs that can be formed from $m$ points.
- The first term of the numerator: the number of pairs in the same group in both partitions ($a$).
- The bracketed term: the expected value of this number if the labels were shuffled randomly while keeping the cluster sizes.
- Denominator: the largest attainable value minus the expected value.

ARI is 0 on average for a random clustering and 1 for a perfect match, and it can be negative when agreement is worse than chance.

**Hand calculation.** The true groups of six people are {1, 2, 3} and {4, 5, 6}; a method clustered them as {1, 2}, {3, 4, 5} and {6}. There are $\binom{6}{2} = 15$ pairs in total. The cells of the contingency table are 2, 1, 2 and 1; the number of pairs in the same group both in truth and in the clustering is $\binom{2}{2} + \binom{2}{2} = 2$. The number of pairs within the true groups is $3 + 3 = 6$, and within the clusters $1 + 3 + 0 = 4$. From this, $a = 2$, $b = 6 - 2 = 4$, $c = 4 - 2 = 2$ and $d = 15 - 2 - 4 - 2 = 7$.

- Rand index: $(2 + 7)/15 = 0.60$
- Jaccard: $2/(2 + 4 + 2) = 0.25$
- ARI: the expected value is $6 \times 4 / 15 = 1.6$; $\text{ARI} = (2 - 1.6)/(\tfrac{1}{2}(6 + 4) - 1.6) = 0.4/3.4 = 0.12$

Although the Rand index looks good at 0.60, the ARI is 0.12: this clustering is only slightly better than a random one. The Rand index is high because there are many "different in both" pairs ($d$); as the number of clusters grows, these pairs multiply on their own.

### Information theory: NMI and AMI

**Normalized Mutual Information (NMI)** is the [mutual information](#bilgi-teorisi), which measures how much knowing the true groups reduces the uncertainty about the clusters, scaled to the range 0–1 with the entropies of the two partitions:

$$\text{NMI}(Y, C) = \frac{I(Y; C)}{\tfrac{1}{2}\big[H(Y) + H(C)\big]}, \qquad I(Y;C) = \sum_{i,j} \frac{n_{ij}}{n}\log\frac{n\,n_{ij}}{a_i\,b_j}$$

**Terms:**
- $Y$, $C$: the true groups and the clusters found.
- $H(Y)$, $H(C)$: the entropy of the two partitions; $H(Y) = -\sum_i \frac{a_i}{n}\log\frac{a_i}{n}$. The more numerous and balanced the groups, the larger the entropy.
- $I(Y;C)$: the mutual information; 0 if the two partitions are independent.

In the same example $H(Y) = \log 2 = 0.693$, $H(C) = 1.011$ and $I(Y;C) = 0.375$ (with natural logarithms); $\text{NMI} = 0.375 / 0.852 = 0.44$.

NMI, like the Rand index, has no correction for chance and rises even for random clusterings as the number of clusters grows. **Adjusted Mutual Information (AMI)** removes this effect with the same logic as ARI, by subtracting the expected mutual information (Vinh and colleagues, 2010).

**In short:** external criteria compare the clusters found with the known groups through the contingency table. The Rand index and NMI come out above zero even for random clusterings, so the chance-corrected ARI and AMI should be preferred.

## Stability: are the same clusters found again?

If a cluster structure is real, it should also be found on different subsamples of the data. **Stability analysis** rests on this idea: many bootstrap samples or subsamples are drawn from the data, each is clustered, and the clusterings are compared with each other on their shared points with ARI. The $K$ with the highest mean agreement is preferred. This approach is a way to use external criteria without knowing the true groups. But stability alone is not correctness: clusters can be found artificially but consistently (for example a K-Means that splits one large group in the same place every time).

**In short:** a real cluster structure is found again and again in subsamples; the ARI agreement of clusterings on different samples provides additional evidence for choosing $K$.

## Where do the sources differ?

| Topic | Difference | What to do |
|---|---|---|
| The denominator of NMI | The arithmetic mean, the geometric mean or the larger of the two entropies can be used. scikit-learn has used the arithmetic mean since 0.22; older versions and some papers use the geometric mean | Use the same normalisation when comparing values (`average_method`) |
| The distance in silhouette | Rousseeuw's definition works with any distance; most implementations default to Euclidean | Compute silhouette with the same distance used for the clustering (`metric`) |
| Elbow | Some sources describe choosing by eye, others automatic rules such as kneedle | Do not use the elbow alone; use it together with the other criteria |
| How many criteria? | Milligan and Cooper (1985) compared 30 criteria and found Calinski-Harabasz among the most successful; R's `NbClust` package computes 30 criteria at once and gives a majority vote | Do not rely on a single criterion; look at what several criteria agree on, and at business knowledge |

**In short:** the normalisation of NMI and the distance in silhouette can vary from library to library; none of the criteria is the best in every situation.

## Simulation: how many clusters?

In the simulation you set the true number of groups and how much they overlap. K-Means runs with the $k$ you choose; the silhouette plot in the middle shows each point's value, and the lower chart shows the elbow curve and the mean silhouette for $k = 1$–8. The last tile gives the $k$ chosen by silhouette, CH and DB.

<!-- sim -->

A few things worth trying (the numbers are over 20 different datasets for each setting):

- **4 groups, spread 0.6:** all three criteria choose $k = 4$ on all 20 datasets; the elbow is sharp and in the silhouette plot the bars of all four clusters are long and full.
- **4 groups, spread 0.9:** CH still finds the right $k$ on all 20; silhouette on 10 and DB on 6. Because the centres of two groups are close to each other, silhouette and DB tend to merge these two groups and choose 3 clusters.
- **4 groups, spread 1.2:** CH finds the right $k$ on 18 datasets, silhouette and DB on 4. If you choose $k = 4$, you can see many bars in the silhouette plot cross to the left of zero.
- **6 groups, spread 0.9:** CH is right on 20, DB on 15 and silhouette on 11.

**In short:** when the groups are clear all criteria agree; as they overlap they diverge. On this synthetic data Calinski-Harabasz was the most robust criterion.

## In Python

We ran three experiments. In the first, we increased the spread of 5 groups placed at the corners of a pentagon and counted, for each setting, on how many of 20 datasets each of 6 methods (elbow, silhouette, Calinski-Harabasz, Davies-Bouldin, the gap statistic and BIC with a GMM) found the right number of clusters. In the second, to show that internal criteria reward convex clusters, we compared the scores of the true groups and of the K-Means clusters on crescent data. In the third, we generated completely random labels against 3 true classes and looked at how close to zero the external criteria stay.

```python
import numpy as np, pandas as pd, warnings
from sklearn.datasets import make_blobs, make_moons
from sklearn.cluster import KMeans
from sklearn.mixture import GaussianMixture
from sklearn.metrics import (silhouette_score, calinski_harabasz_score, davies_bouldin_score,
                             adjusted_rand_score, rand_score, normalized_mutual_info_score, adjusted_mutual_info_score)
warnings.filterwarnings("ignore")

def gap_k(X, ks, B=10, seed=0):
    """Gap statistic of Tibshirani, Walther and Hastie (2001): the smallest k with Gap(k) >= Gap(k+1) - s(k+1)."""
    rng = np.random.default_rng(seed); lo, hi = X.min(0), X.max(0)
    logW = [np.log(KMeans(k, n_init=5, random_state=0).fit(X).inertia_) for k in ks]
    ref = np.array([[np.log(KMeans(k, n_init=3, random_state=0).fit(rng.uniform(lo, hi, X.shape)).inertia_) for k in ks] for _ in range(B)])
    gap = ref.mean(0) - logW; s = ref.std(0) * np.sqrt(1 + 1 / B)
    for i in range(len(ks) - 1):
        if gap[i] >= gap[i + 1] - s[i + 1]: return ks[i]
    return ks[-1]

def elbow_k(E, ks):
    """Elbow (kneedle): scale k and E to 0-1 and take the k farthest from the line joining the first and last points."""
    x = (np.array(ks) - ks[0]) / (ks[-1] - ks[0]); e = (np.array(E) - min(E)) / (max(E) - min(E))
    return ks[int(np.argmax((1 - x) - e))]

# 1) Five true groups, growing overlap: how often does each criterion find the right k? (20 datasets per setting)
CENTRES = [[4 * np.cos(a), 4 * np.sin(a)] for a in np.linspace(0, 2 * np.pi, 6)[:-1]]   # corners of a pentagon
ks = list(range(1, 11))
rows = []
for std in [0.6, 1.0, 1.4, 1.8]:
    correct = dict.fromkeys(["elbow", "silhouette", "Calinski-Harabasz", "Davies-Bouldin", "gap", "BIC (GMM)"], 0)
    for s in range(20):
        X, _ = make_blobs(400, centers=CENTRES, cluster_std=std, random_state=s)
        fit = {k: KMeans(k, n_init=5, random_state=0).fit(X) for k in ks}
        choice = {"elbow": elbow_k([fit[k].inertia_ for k in ks], ks),
                 "silhouette": max(ks[1:], key=lambda k: silhouette_score(X, fit[k].labels_)),
                 "Calinski-Harabasz": max(ks[1:], key=lambda k: calinski_harabasz_score(X, fit[k].labels_)),
                 "Davies-Bouldin": min(ks[1:], key=lambda k: davies_bouldin_score(X, fit[k].labels_)),
                 "gap": gap_k(X, ks, seed=s),
                 "BIC (GMM)": min(ks, key=lambda k: GaussianMixture(k, n_init=2, random_state=0).fit(X).bic(X))}
        for name, k in choice.items(): correct[name] += (k == 5)
    rows.append({"group spread": std, **correct})
print("datasets (out of 20) on which the 5 true groups were found:")
print(pd.DataFrame(rows).set_index("group spread").to_string())

# 2) Internal criteria like convex clusters: on crescents, do the true groups or K-Means score higher?
X, y = make_moons(400, noise=0.06, random_state=0)
km = KMeans(2, n_init=10, random_state=0).fit_predict(X)
print("\ncrescents:", pd.DataFrame({"silhouette": [silhouette_score(X, y), silhouette_score(X, km)],
                                   "Davies-Bouldin": [davies_bouldin_score(X, y), davies_bouldin_score(X, km)]},
                                  index=["true crescents", "K-Means"]).round(3).to_string(), sep="\n")

# 3) External criteria and chance correction: completely random labels against 3 true classes
rng = np.random.default_rng(1); y = rng.integers(0, 3, 3000)
table = []
for k in [2, 3, 10, 50, 200]:
    p = rng.integers(0, k, 3000)
    table.append({"random clusters": k, "Rand": rand_score(y, p), "ARI": adjusted_rand_score(y, p),
                  "NMI": normalized_mutual_info_score(y, p), "AMI": adjusted_mutual_info_score(y, p)})
print("\nexternal criteria on random labels (ideal value 0):")
print((pd.DataFrame(table).set_index("random clusters").round(3) + 0.0).to_string())
```

Output:

```
datasets (out of 20) on which the 5 true groups were found:
              elbow  silhouette  Calinski-Harabasz  Davies-Bouldin  gap  BIC (GMM)
group spread                                                                      
0.6              20          20                 20              20   14         20
1.0              12          20                 20              20    2         20
1.4               0          20                 20              19    0          2
1.8               0           1                 19               3    0          0

crescents:
                silhouette  Davies-Bouldin
true crescents       0.330           1.161
K-Means              0.489           0.781

external criteria on random labels (ideal value 0):
                  Rand  ARI    NMI    AMI
random clusters                          
2                0.500  0.0  0.001  0.000
3                0.555  0.0  0.000  0.000
10               0.633  0.0  0.002  0.000
50               0.660  0.0  0.007  0.000
200              0.665  0.0  0.023  0.001
```

We can read the results as follows:

1. **Most criteria agree when the groups are clear.** At spread 0.6 the elbow, silhouette, CH, DB and BIC found the 5 groups on all 20 datasets. The gap statistic stopped at 14; because the "one standard error" rule is conservative, it chose fewer clusters on some datasets.
2. **The criteria diverge as the groups overlap.** At spread 1.0 the elbow is right on 12 datasets and gap on 2; silhouette, CH, DB and BIC are still right on all 20. At spread 1.4 the elbow and gap never found the right number, and BIC was right on only 2 of the 20 datasets; silhouette and CH stayed at 20 out of 20. At spread 1.8, when the groups almost merged into a single cloud, only CH chose 5, on 19 datasets.
3. **The most robust criterion in this experiment was Calinski-Harabasz.** This agrees with the comparison by Milligan and Cooper (1985). But the groups here are round and equal in size, which fits CH's assumptions exactly; with differently shaped groups the ranking may change.
4. **Internal criteria reward round clusters.** On the crescent data the silhouette of the true crescents is 0.33, while that of the K-Means clusters, which wrongly cut the crescents in two, is 0.49. Davies-Bouldin also prefers K-Means (0.78 against 1.16). So internal criteria can prefer a wrong but round solution over the correct solution that follows the shape. It is safer to use an internal criterion to compare different values of $k$ for the same method than to compare methods.
5. **The Rand index and NMI are not zero on random labels.** On completely random labels the Rand index is between 0.50 and 0.67 and rises as the number of clusters grows. NMI rises to 0.023 with 200 random clusters. The chance-corrected ARI and AMI stay at zero in every case; these two criteria should be used when comparing a clustering with the true groups.

**In short:** do not rely on a single criterion; look at what several internal criteria agree on, remember that internal criteria like round clusters, and use chance-corrected criteria for external comparison.

## Common problems and how to fix them

**The criteria suggest different values of $k$.** This is normal when the groups overlap, and it is a sign that the data has no clear cluster structure. Treat the suggested values of $k$ as a range, visualise the clusters for each (reducing to two dimensions with [PCA](#pca) or [manifold methods](#manifold)), and choose the one that makes business sense. For example, the number of segments a marketing team can manage is also a valid constraint.

**The mean silhouette is low (for example below 0.25).** Either the data has no clear cluster structure or the method does not fit the shape of the data. First scale the features and remove unnecessary ones; then look at the shape of the clusters and try another method such as [DBSCAN or a GMM](#hiyerarsik). If only one cluster is a problem in the silhouette plot, examine only that cluster.

**Computing silhouette takes too long.** The calculation relies on all pairs of points, so it grows with $n^2$. In scikit-learn, compute it on a random sample with `silhouette_score(X, labels, sample_size=5000)`, or use fast centre-based criteria such as Calinski-Harabasz and Davies-Bouldin on large data.

**No elbow is visible.** If the curve is a smooth arc, a rule such as kneedle will not give a reliable result either. Instead of the elbow, look at silhouette, CH or the gap statistic; if none shows a clear value, the data may not have a clustered structure. In that case the gap statistic is the only criterion that can say $K = 1$.

**The external criterion is high but the clusters are useless.** Criteria without a chance correction, such as the Rand index, rise on their own when there are many clusters. Use ARI or AMI. Also, high agreement on an external criterion does not guarantee that the clusters make business sense; always look at the cluster profiles (their means and distributions).

**In short:** if the criteria disagree, the structure of the data is unclear; visualisation, business knowledge and several criteria should be used together. On large data, work with a sample or with centre-based criteria.

## Test yourself

<details><summary>1. A point's mean distance to its own cluster is 2 and to the nearest other cluster 5. What is its silhouette value?</summary>

$s = (5 - 2) / \max(2, 5) = 3 / 5 = 0.6$. The point fits its own cluster well.
</details>

<details><summary>2. A clustering has W = 30, B = 90, n = 50 and K = 3. What is the Calinski-Harabasz index? What is the total sum of squares?</summary>

$\text{CH} = (90/2) / (30/47) = 45 / 0.638 = 70.5$. The total sum of squares is $T = W + B = 120$.
</details>

<details><summary>3. Why does the within-cluster sum of squares never increase as K grows?</summary>

At worst, the best solution with $K + 1$ clusters can be obtained by splitting one cluster of the best solution with $K$ clusters in two. Splitting a cluster does not increase $W$, because the spread of the two parts around their own means cannot be larger than the spread around the shared mean. So the curve of the best $W_K$ is decreasing and reaches zero at $K = n$.
</details>

<details><summary>4. A method split 1000 points into 300 clusters and the Rand index came out at 0.66. Is this a good result?</summary>

This value says nothing on its own. When there are many clusters, the great majority of pairs of points count as "different groups" in both partitions, and the Rand index comes out high even for random labels. Look at ARI or AMI; for a random clustering these criteria are close to zero.
</details>

<details><summary>5. The silhouette of a DBSCAN result that correctly finds two crescent-shaped clusters is lower than that of a K-Means result that cuts the crescents. Does this mean DBSCAN is bad?</summary>

No. Because silhouette relies on mean distances, it rewards round, tight clusters; the two ends of a long crescent are far apart, so $a(i)$ grows. Internal criteria are not suitable for comparing methods with different assumptions about shape.
</details>

<details><summary>6. Why can the gap statistic give the result K = 1 while silhouette cannot?</summary>

The definition of silhouette needs at least two clusters: $b(i)$ is the distance to another cluster and is undefined with a single cluster. The gap statistic compares $\log W_K$ in the real data with reference data that has no cluster structure; it can also be computed at $K = 1$, and if the real data is not clearly different from the reference, it chooses 1 as the smallest $K$.
</details>

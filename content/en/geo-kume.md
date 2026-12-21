## Why this topic exists

Located events (accidents, crimes, orders, complaints, disease cases) mapped out are usually a cloud of points. The question is: **do these points really concentrate somewhere, or is it the natural result of the city's population distribution and chance?** This page covers two approaches:
- **Density-based clustering (DBSCAN, HDBSCAN):** clusters the points directly, assumes no shape, and labels isolated points as noise.
- **A hotspot statistic (Getis-Ord Gi\*):** evaluates areas (cells, neighbourhoods) by their counts and tests "are this area and its neighbours significantly higher than expected?".

> **In real life:** a food delivery company maps late deliveries. DBSCAN shows the delays cluster in 5 places; two of them are strips around a bridge entrance and a one-way avenue. K-Means would cut the same data into 5 round pieces and split the strip along the road into two clusters. Gi\* tells which neighbourhoods have more delays than chance would explain, and courier capacity is shifted to those neighbourhoods.

## DBSCAN

**Two parameters:** `eps` (the neighbourhood radius) and `minPts` (the minimum number of points, the point itself included, that must be within the radius for a point to count as "dense").

| Point type | Definition |
|---|---|
| **Core** | At least `minPts` points within `eps` |
| **Border** | Not core, but within `eps` of a core point |
| **Noise** | Neither: belongs to no cluster |

Clusters grow by chaining core points that are within each other's `eps`; border points join the nearest cluster.

**By hand** (unit: km, `eps = 1`, `minPts = 3`): A (1, 1), B (1.5, 1.2), C (1.2, 1.8), D (2.3, 1.4), E (5, 5), F (5.4, 5.3), G (5.2, 4.6), H (8, 1).

| Point | Points within 1 km (itself included) | Count | Type |
|---|---|---|---|
| A | A, B, C | 3 | core |
| B | A, B, C, D | 4 | core |
| C | A, B, C | 3 | core |
| D | B, D (A is 1.36 and C 1.17 km away) | 2 | **border** (a neighbour of B) |
| E, F, G | each other | 3 | core |
| H | only itself | 1 | **noise** |

Result: cluster 1 = {A, B, C, D}, cluster 2 = {E, F, G}, H is noise. We didn't give the number of clusters in advance; DBSCAN found it.

**eps for location data:** with `metric='haversine'` the input must be in radians, and so is eps: $\text{eps}_{rad} = \text{eps}_{km} / 6371$. For 300 m, $0.3/6371 = 4.71 \times 10^{-5}$.

**Choosing:** for `minPts`, roughly $2 \times$ the number of dimensions, or 5-20 depending on data density. For `eps`, sort and plot each point's distance to its `minPts`-th nearest neighbour (the **k-distance plot**); where the curve bends is a good eps.

**Limitation:** a single eps can't catch clusters of different densities together: if eps is small, the sparse cluster becomes noise; if it's large, dense nearby clusters merge. **HDBSCAN** gathers the clusters found at different eps values into a hierarchy and picks the most persistent ones; it only needs `min_cluster_size`. For location data it's often a better starting point ([Hierarchical clustering and DBSCAN](#hiyerarsik)).

## Getis-Ord Gi\*: the hotspot test

For values $x_i$ counted in areas (cells, neighbourhoods):

$$G_i^* = \frac{\sum_j w_{ij}x_j - \bar x \sum_j w_{ij}}{S\sqrt{\dfrac{n\sum_j w_{ij}^2 - \left(\sum_j w_{ij}\right)^2}{n-1}}}$$

**Terms:**
- $x_j$: the value of area $j$ (for example the number of accidents in a cell).
- $w_{ij}$: 1 if $j$ is a neighbour of $i$, otherwise 0; the star in Gi\* means **the area itself is included** ($w_{ii} = 1$).
- $\sum_j w_{ij}x_j$: the **local total** of the area and its neighbours.
- $\bar x \sum_j w_{ij}$: the total expected from that many areas under a random arrangement.
- Numerator: the observed local total minus the expected one.
- $S$: the standard deviation of all the areas' values; $n$: the number of areas.
- Denominator: the standard deviation of the numerator under randomness.
- $G_i^*$: a **z-score**. $> 1.96$ is a significant hot spot, $< -1.96$ a significant cold spot (at the 5% level).

**By hand:** 7 segments along an avenue with accident counts **2, 3, 2, 9, 11, 10, 3**. Neighbours: the segment itself and the one on each side. $n = 7$, $\bar x = 5.71$, $S = 3.77$.

For segment 5 (11 accidents): local total $9 + 11 + 10 = 30$, $\sum w = 3$, expected $5.71 \times 3 = 17.14$, numerator $= 12.86$.

$$\text{denominator} = 3.77 \sqrt{\frac{7 \cdot 3 - 9}{6}} = 3.77 \cdot 1.414 = 5.33 \qquad G_5^* = \frac{12.86}{5.33} = \mathbf{2.41}$$

| Segment | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Accidents | 2 | 3 | 2 | 9 | 11 | 10 | 3 |
| $G_i^*$ | −1.32 | −1.90 | −0.59 | 0.91 | **2.41** | 1.29 | 0.32 |

Only segment 5 is a significant hot spot: both it and its two neighbours are high. Segment 4 (9 accidents) is high on its own, but one neighbour is low (2), so it isn't significant. Gi\* looks not for a single high value but for **high values together**.

<!-- sim -->

## DBSCAN or Gi\*?

| | DBSCAN / HDBSCAN | Getis-Ord Gi\* |
|---|---|---|
| Input | Individual points | Values aggregated to areas |
| Output | Cluster labels, noise | A z-score and p-value per area |
| Shape | Any shape (including strips along a road) | Depends on the grid / polygon resolution |
| Statistical test | None | Yes (needs a multiple-testing correction) |
| Adjusting for population | None (dense population = many points) | Yes, if the value is a rate (accidents / traffic volume) |
| Tuning | eps, minPts (sensitive) | Cell size, neighbourhood definition |

**The denominator trap:** accidents happen most where traffic is, crimes where people are, orders where customers are. Clustering of raw counts often just shows "where people are". For a meaningful hot spot, divide the count by **exposure** (accidents / vehicle-km, complaints / orders) and work with rates ([Moran's I and LISA](#geo-otokorelasyon)).

**The modifiable areal unit problem (MAUP):** the same points counted in 200 m and 1 km cells can give different hotspot maps. Try a few resolutions and report how much the result changes.

## Python

```python
import numpy as np, pandas as pd
from sklearn.cluster import DBSCAN, HDBSCAN

# The hand example: 8 points, km
P = np.array([[1, 1], [1.5, 1.2], [1.2, 1.8], [2.3, 1.4], [5, 5], [5.4, 5.3], [5.2, 4.6], [8, 1]])
DBSCAN(eps=1, min_samples=3).fit(P).labels_          # [0 0 0 0 1 1 1 -1]

# With latitude/longitude: haversine, radians
# X = np.radians(df[['lat', 'lon']].values)
# lab = DBSCAN(eps=0.3 / 6371, min_samples=8, metric='haversine', algorithm='ball_tree').fit(X).labels_
# lab = HDBSCAN(min_cluster_size=15, metric='haversine').fit(X).labels_

# Gi*: a 7-segment avenue, itself + two neighbours
x = np.array([2, 3, 2, 9, 11, 10, 3.]); n = len(x)
W = (np.abs(np.subtract.outer(np.arange(n), np.arange(n))) <= 1).astype(float)
xb, S = x.mean(), x.std()
sw = W.sum(1)
gi = (W @ x - xb * sw) / (S * np.sqrt((n * (W**2).sum(1) - sw**2) / (n - 1)))
gi.round(2)                                           # [-1.32 -1.9 -0.59 0.91 2.41 1.29 0.32]

# On polygons with PySAL: esda.G_Local(gdf['accidents'], w, star=True, permutations=999)
```

## Common mistakes

- **Giving eps with degrees and metres mixed up:** with haversine, km / 6371.
- **Looking for hot spots with K-Means:** it forces every point into a cluster, doesn't recognize noise, and assumes round clusters.
- **Hot spots on raw counts:** you rediscover population or traffic density; work with rates.
- **Trusting a single cell size:** MAUP; try several resolutions.
- **Reporting Gi\* results without a multiple-testing correction:** even random data give ~20 "significant" cells out of 400; apply FDR.

## Test yourself

<details><summary><b>1. eps = 500 m and minPts = 5. A point has 4 points within 500 m (itself included), one of which is core. What type is the point?</b></summary>

**Border**: it isn't core itself (4 < 5), but it's within eps of a core point.
</details>

<details><summary><b>2. For DBSCAN with the haversine metric, what is an eps of 2 km in radians?</b></summary>

$2 / 6371 \approx $ **0.000314**.
</details>

<details><summary><b>3. An area's Gi* is 3.1. What does it mean?</b></summary>

The total of the area and its neighbours is **3.1 standard deviations** above what a random arrangement would give: a significant **hot spot** (p ≈ 0.002, before a multiple-testing correction).
</details>

<details><summary><b>4. Why might an area with a very high value but very low neighbours not come out as a hot spot in Gi*?</b></summary>

Gi* looks at the total of the area **and its neighbours**; low neighbours pull the total down. Such isolated high areas are caught by LISA's **HL** category.
</details>

<details><summary><b>5. The strongest hot spot of complaint counts came out in the city's most populous district. What do you do?</b></summary>

Divide the count by **exposure** (complaints / customers or orders) and repeat the analysis with rates; the populous district may stand out just because it has many customers.
</details>

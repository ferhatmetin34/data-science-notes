## Why this topic exists

The first law of geography (Tobler): **"Everything is related to everything else, but near things are more related than distant things."** Rents, crime rates, disease cases and sales aren't scattered randomly in space: neighbouring areas resemble each other. This is called **spatial autocorrelation**. Measuring it does two jobs:
1. **Insight:** it answers "do high values cluster, and where?".
2. **Warning:** if neighbouring observations aren't independent, ordinary regression's standard errors come out too small and randomly split cross-validation too optimistic ([Spatial CV](#geo-ml)).

> **In real life:** a municipality studies traffic accident rates in 900 neighbourhoods. On the map, the red areas look "scattered" to the eye. A global Moran's I of 0.31 (p < 0.001) says accidents really do cluster; LISA shows the clusters concentrate in 14 neighbourhoods around a large junction. Resources are directed to this cluster instead of being spread evenly over the whole city.

## Neighbourhood: the weights matrix W

First you define "who is whose neighbour". $w_{ij}$ is how much area $j$ counts as a neighbour of $i$:

| Definition | Rule | When |
|---|---|---|
| Rook contiguity | Areas sharing an edge are neighbours | Grids, regular polygons |
| Queen contiguity | Areas sharing an edge or a corner | District and neighbourhood polygons |
| k nearest neighbours | The nearest $k$ points | Points, uneven density |
| Distance band | Those within $d$ km | When the effect is known to end at some distance |
| Inverse distance | $w_{ij} = 1/d_{ij}$ | When the effect fades with distance |

**Row standardization:** divide the $w_{ij}$ so each row sums to 1. Then $\sum_j w_{ij} x_j$ is the **mean** of $i$'s neighbours: this is called the **spatial lag**.

## Global Moran's I

$$I = \frac{n}{S_0} \cdot \frac{\sum_i \sum_j w_{ij}\, z_i z_j}{\sum_i z_i^2}, \qquad z_i = x_i - \bar x, \qquad S_0 = \sum_i\sum_j w_{ij}$$

**Terms:**
- $n$: the number of areas.
- $x_i$: the value of area $i$ (rent, accident rate...); $\bar x$: the mean over all areas.
- $z_i$: the deviation from the mean. Positive: above the mean; negative: below.
- $w_{ij}$: positive (usually 1) if area $j$ is a neighbour of $i$, otherwise 0.
- $z_i z_j$: positive if two neighbours are **on the same side** (both high or both low), negative if on opposite sides.
- $\sum_i\sum_j w_{ij} z_i z_j$: the sum of these products over all neighbour pairs, a measure of "how alike neighbours are".
- $\sum_i z_i^2$: the total variability; dividing by it removes the scale.
- $S_0$: the sum of all weights (with row standardization $S_0 = n$, and the first factor becomes 1).

**Reading it:** $I > 0$ similar values cluster; $I \approx -1/(n-1)$ random; $I < 0$ neighbours are opposites (a checkerboard). It resembles a correlation coefficient but isn't strictly bounded between −1 and 1.

**By hand: a 3 × 3 grid, rook neighbours.** The 9 cells have 12 shared edges; each edge counts in both directions, so $S_0 = 24$.

| Pattern | Values (row by row) | $\sum z_i^2$ | $\sum\sum w_{ij}z_iz_j$ | $I$ |
|---|---|---|---|---|
| Clustered (high top-left, low bottom-right) | 9 8 7 / 8 6 4 / 5 3 1 | 56 | 74 | $\frac{9}{24}\cdot\frac{74}{56} = $ **0.50** |
| Random | 3 7 2 / 8 5 1 / 4 9 6 | 60 | −22 | **−0.14** |
| Checkerboard | 9 1 9 / 1 9 1 / 9 1 9 | 142.2 | −379.3 | **−1.00** |

The expected value under randomness is $-1/(n-1) = -1/8 = -0.125$: the second pattern's −0.14 is very close.

**Significance: the permutation test.** Shuffle the values randomly among the areas, recompute $I$, and do this 999 times. The share of results greater than or equal to the real $I$ is the p-value. For the clustered pattern only 1 of 999 shuffles reaches 0.50: $p = (1+1)/1000 = 0.002$.

## The Moran scatterplot and LISA

Put each area's $z_i$ on the horizontal axis and the mean of its neighbours ($Wz$, the spatial lag) on the vertical. With a row-standardized W, the slope of the least squares line is **exactly Moran's I**. The four quadrants:

| Quadrant | Area | Its neighbours | Meaning |
|---|---|---|---|
| HH | High | High | A hot cluster (hot spot) |
| LL | Low | Low | A cold cluster (cold spot) |
| HL | High | Low | An outlier: a high value among lows |
| LH | Low | High | An outlier: a low value among highs |

**LISA (Local Moran's I)** splits the global number area by area:

$$I_i = \frac{z_i}{m_2} \sum_j w_{ij} z_j, \qquad m_2 = \frac{1}{n}\sum_k z_k^2$$

**Terms:**
- $I_i$: the local Moran value of area $i$; the global $I$ is their (scaled) average.
- $z_i$: the area's own deviation.
- $\sum_j w_{ij} z_j$: the (weighted) sum of the neighbours' deviations; their mean if W is row-standardized.
- $m_2$: the mean squared deviation (the variance); it makes the value scale-free.
- A positive $I_i$: the area resembles its neighbours (HH or LL); negative: opposite (HL or LH).

In the clustered 3 × 3 example, the top-left corner (9, deviation +3.33, neighbours 8 and 8) has $I_i = 2.5$; the bottom-right corner (1, deviation −4.67, neighbours 4 and 3) has $I_i = 3.25$: one is the core of an HH cluster, the other of an LL cluster. The 6 in the middle has $I_i$ of 0.02: its neighbours are mixed.

Each area's significance is again tested by permutation (replacing its neighbours with random values). **Careful:** with 225 areas you run 225 separate tests; at the 5% level about 11 "significant" areas show up even on random data. Use an FDR correction or a stricter threshold (0.01).

<!-- sim -->

## Global or local?

The global I is a single number and gives an average picture: if most of the city is random and one corner is very dense, the global I can come out small (the "one hot spot" option in the simulation). LISA shows where, but carries the multiple-testing risk. Report both. An alternative local statistic for hot spots is Getis-Ord Gi\* ([Hotspot analysis](#geo-kume)).

## Python

```python
import numpy as np
# PySAL: libpysal (weights) + esda (Moran, LISA)
# import libpysal, esda
# w = libpysal.weights.Queen.from_dataframe(gdf); w.transform = 'r'
# mi = esda.Moran(gdf['rent'], w, permutations=999); mi.I, mi.p_sim
# lisa = esda.Moran_Local(gdf['rent'], w, permutations=999)
# gdf['cluster'] = np.where(lisa.p_sim < 0.05, lisa.q, 0)   # 1 HH, 2 LH, 3 LL, 4 HL

# By hand: 3 × 3 grid, rook neighbours
n = 3; W = np.zeros((9, 9))
for r in range(n):
    for c in range(n):
        for dr, dc in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            if 0 <= r + dr < n and 0 <= c + dc < n:
                W[r * n + c, (r + dr) * n + c + dc] = 1

def moran(x, W):
    z = x - x.mean()
    return len(x) / W.sum() * (z @ W @ z) / (z @ z)

x = np.array([9, 8, 7, 8, 6, 4, 5, 3, 1], float)
moran(x, W)                                               # 0.496
rng = np.random.default_rng(0)
perm = [moran(rng.permutation(x), W) for _ in range(999)]
(1 + np.sum(np.array(perm) >= moran(x, W))) / 1000         # p ≈ 0.002
```

## Common mistakes

- **Not questioning the neighbourhood definition:** queen, rook, k-NN and distance bands can give different I; report how sensitive the result is to this choice.
- **Reading a small global I as "nothing" and missing local clusters.**
- **Ignoring multiple testing in LISA.**
- **Working with rates for areas with very different populations:** rates in small-population areas are very noisy and produce spurious HL/LH; apply an empirical Bayes correction ([Mixed models](#mixed-models)).
- **Noticing spatial autocorrelation and then ignoring it in regression:** you need spatial lag/error models, or spatial features and spatial CV.

## Test yourself

<details><summary><b>1. On a map with 101 areas, what is the expected Moran's I under a random arrangement?</b></summary>

$-1/(n-1) = -1/100 = $ **−0.01**.
</details>

<details><summary><b>2. An area has z = +2 and its neighbours' mean z is −1.5. Which quadrant of the Moran scatterplot is it in?</b></summary>

**HL**: high itself, low neighbours; a spatial outlier.
</details>

<details><summary><b>3. Moran's I = 0.45, and 3 of 999 permutations came out greater than or equal to 0.45. What is p?</b></summary>

$(3 + 1)/(999 + 1) = $ **0.004**.
</details>

<details><summary><b>4. You ran LISA on 400 areas. On random data, how many "significant" areas do you expect at the 5% level?</b></summary>

About $400 \times 0.05 = $ **20**.
</details>

<details><summary><b>5. With a row-standardized W, the slope of the line in the Moran scatterplot is 0.62. What is Moran's I?</b></summary>

**0.62**: with a row-standardized W, the slope equals Moran's I.
</details>

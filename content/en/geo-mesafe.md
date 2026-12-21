## Why this topic exists

Most questions asked of location data rest on two operations: **distance** ("which branch is nearest?", "how many km is the customer from the warehouse?") and the **spatial join** ("which district is this customer in?", "how many competitors are within 1 km of this store?"). Both look simple, but you have to handle degrees vs metres, straight-line vs road distance, and matching points to polygons correctly.

> **In real life:** a courier company assigns orders to the nearest warehouse. The distance computed from raw latitude/longitude differences overstates east-west distances by 32%, so some orders go to a warehouse to the north or south. Switching to haversine removes the wrong assignments. But across the two sides of the Bosphorus, the nearest warehouse as the crow flies can be the farthest by road because of bridge traffic; the last step needs real route distance.

## Haversine: straight-line distance on a sphere

$$h = \sin^2\!\left(\frac{\Delta\varphi}{2}\right) + \cos\varphi_1 \cos\varphi_2 \sin^2\!\left(\frac{\Delta\lambda}{2}\right) \qquad d = 2R \arcsin\sqrt{h}$$

**Terms:**
- $\varphi_1, \varphi_2$: the latitudes of the two points, in **radians** (degrees × π/180).
- $\Delta\varphi = \varphi_2 - \varphi_1$: the latitude difference; $\Delta\lambda = \lambda_2 - \lambda_1$: the longitude difference (radians).
- $\sin^2(\Delta\varphi/2)$: the part coming from north-south separation.
- $\cos\varphi_1\cos\varphi_2\sin^2(\Delta\lambda/2)$: the part coming from east-west separation; the $\cos\varphi$ factors account for lines of longitude narrowing toward the poles.
- $h$: an intermediate value between 0 and 1; the squared sine of half the central angle between the points.
- $R$: the Earth's mean radius, **6,371 km**.
- $d$: the great-circle distance between the points, in the same unit as $R$.

**By hand: Sultanahmet (41.0082, 28.9784) → Taksim (41.0370, 28.9850)**

| Step | Value |
|---|---|
| $\Delta\varphi$ | 0.0288° = 0.000503 rad |
| $\Delta\lambda$ | 0.0066° = 0.000115 rad |
| $\sin^2(\Delta\varphi/2)$ | $6.32 \times 10^{-8}$ |
| $\cos\varphi_1\cos\varphi_2\sin^2(\Delta\lambda/2)$ | $0.19 \times 10^{-8}$ |
| $h$ | $6.51 \times 10^{-8}$ |
| $d = 2 \cdot 6371 \cdot \arcsin\sqrt h$ | **3.25 km** |

The same calculation for Sultanahmet → Kızılay, Ankara (39.9334, 32.8597) gives **349 km**.

**How wrong is Euclidean distance on raw degrees?**

| | Haversine | $\sqrt{\Delta\text{lat}^2 + \Delta\text{lon}^2} \times 111.32$ | Error |
|---|---|---|---|
| Sultanahmet → Taksim (mostly north-south) | 3.25 km | 3.29 km | 1% |
| Sultanahmet → Kadıköy (mostly east-west) | 4.76 km | 6.09 km | **28%** |
| Sultanahmet → Ankara | 349 km | 448 km | **28%** |

The error depends on direction: east-west distances are overstated by up to $1/\cos 41° = 1.32$ times.

**When is it good enough, and when not?**
- At city scale (a few tens of km), haversine, projected Euclidean (UTM) and the "equirectangular" approximation (multiply $\Delta\lambda$ by $\cos\bar\varphi$, then Pythagoras) give almost the same result.
- Haversine treats the Earth as a sphere; the real shape is flattened, so it can be off by up to 0.5%. If you need surveying accuracy, use **geodesic** distance on the ellipsoid (Vincenty, Karney).
- **Road distance** is usually 20-40% longer than straight-line; bridges, rivers and one-way streets can even change the ranking. Delivery and accessibility need a routing engine (OSRM, GraphHopper, OSMnx). In grid-like cities, Manhattan distance ($|\Delta x| + |\Delta y|$) is a rough approximation.

<!-- sim -->

## The spatial join

A join between tables based on a **geometric relationship** instead of a key column:

| Join type | Question | Example |
|---|---|---|
| `within` / `contains` | Is the point inside the polygon? | Tag each customer with their district |
| `intersects` | Do the two geometries intersect? | Which delivery zones does this road cross? |
| `sjoin_nearest` | Which geometry is nearest, and how far? | Each customer's nearest branch and its distance |
| buffer + `within` | Is it within a distance? | Number of competitors within 1 km of each store |

**Is the point inside the polygon? (ray casting)** Draw a horizontal ray from the point to the right and count how many polygon edges it crosses. **Odd**: inside; **even**: outside. For the rectangle with corners (0,0), (4,0), (4,3), (0,3), the ray from (2, 1) crosses only the right edge (1, odd): inside. The ray from (5, 1) crosses no edge (0, even): outside. In concave polygons the ray can cross 2, 3 or 4 edges; the rule still works.

A **buffer** draws a zone at a fixed distance around a geometry. Since the distance should be in metres, switch to a metric CRS (UTM) before buffering; in 4326, `buffer(0.01)` means "0.01 degrees" and draws an ellipse 840 m east-west and 1,113 m north-south in Istanbul.

**Speed:** comparing 1 million customers with 1,000 district polygons one by one means 1 billion tests. Libraries first use a **spatial index** (R-tree) to keep as candidates only the polygons whose bounding boxes intersect each point, then run the exact test on those. For nearest neighbours, `BallTree(metric='haversine')` answers each query in $O(\log n)$.

## Python

```python
import numpy as np, pandas as pd, geopandas as gpd
from sklearn.neighbors import BallTree

def haversine(lat1, lon1, lat2, lon2, R=6371.0):
    p1, p2 = np.radians(lat1), np.radians(lat2)
    h = np.sin((p2 - p1) / 2)**2 + np.cos(p1) * np.cos(p2) * np.sin(np.radians(lon2 - lon1) / 2)**2
    return 2 * R * np.arcsin(np.sqrt(h))

haversine(41.0082, 28.9784, 41.0370, 28.9850)    # 3.25 km
haversine(41.0082, 28.9784, 39.9334, 32.8597)    # 349 km

# Nearest branch: BallTree, input in radians, result × R
branches = np.radians([[41.037, 28.985], [40.991, 29.030]])
customers = np.radians([[41.0082, 28.9784], [41.02, 29.01]])
dist, idx = BallTree(branches, metric='haversine').query(customers, k=1)
dist[:, 0] * 6371                                  # km

# geopandas: customer → district (within), customer → nearest branch
# c = gpd.GeoDataFrame(..., crs=4326).to_crs(32635); districts = districts.to_crs(32635)
# gpd.sjoin(c, districts, predicate='within', how='left')
# gpd.sjoin_nearest(c, branches_gdf, distance_col='dist_m')
# Buffer: c.buffer(1000) → 1 km (in a metric CRS!)
```

## Common mistakes

- **Computing distance from degree differences:** up to 32% error in the east-west direction in Istanbul.
- **Passing degrees to haversine:** the function expects radians; forget `np.radians` and the result is nonsense.
- **Buffers or areas in 4326:** the units are degrees, and the results are ellipses and wrong.
- **Treating straight-line and road distance as the same:** accessibility, delivery time and "walking distance" analyses need routing.
- **Not aligning CRSs before a join:** geopandas warns, or silently matches wrongly.

## Test yourself

<details><summary><b>1. Two points on the same longitude, 1° of latitude apart. Roughly what is the haversine distance?</b></summary>

$\Delta\lambda = 0$, so only the first term remains: $d = R \cdot \Delta\varphi = 6371 \cdot \pi/180 \approx $ **111.2 km**.
</details>

<details><summary><b>2. At latitude 60°, two points on the same latitude are 1° of longitude apart. What are the raw-degree Euclidean distance and the true distance?</b></summary>

Raw: $1 \cdot 111.32 = $ **111.3 km**. True: $111.32 \cdot \cos 60° \approx $ **55.7 km**. The raw calculation doubles it.
</details>

<details><summary><b>3. A ray drawn to the right from a point crosses the polygon's edges 4 times. Is the point inside?</b></summary>

**Outside**: an even number of crossings.
</details>

<details><summary><b>4. You applied buffer(0.01) to a point in 4326. Why is that wrong?</b></summary>

The unit is degrees: in Istanbul you get an **ellipse** about 840 m east-west and 1,113 m north-south, and it isn't "1 km" either. Convert to UTM first, then `buffer(1000)`.
</details>

<details><summary><b>5. A BallTree haversine query returned 0.0005. How many metres is that?</b></summary>

The result is an angle in radians: $0.0005 \cdot 6{,}371{,}000 \approx $ **3,186 m**.
</details>

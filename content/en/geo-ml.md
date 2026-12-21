## Why this topic exists

Imagine building a model that predicts flat prices for a property website. Giving the model floor area, number of rooms and building age is easy. But what may well determine the price most is **location**: the same flat can be worth 3 million in one district and 6 million two kilometres away. This topic is about how to describe location to an ML model, and how to measure the success of such models honestly.

We face two separate problems. First, latitude and longitude reach the model as two ordinary numbers; the model can't work out meanings such as "close to the sea", "within walking distance of the metro" or "inside an expensive district" from those two numbers on its own. We have to prepare these meanings as **spatial features**. Second, observations close to each other resemble each other ([Spatial autocorrelation](#geo-otokorelasyon)). When you split the data randomly into training and test sets, every flat in the test set has a neighbour from the training set a few hundred metres away with almost the same price. The model looks good by copying that neighbour, but it can't do as well in a district with no listings at all. The honest way to measure this is **spatial cross-validation**.

> **In real life:** a retail chain wants to predict the turnover of places where it plans to open new branches. With randomly split cross-validation on its 400 existing branches, the model shows an 8% error. But on the first 20 new branches the average error comes out at 21%. The reason is that the new branches open in districts without existing branches, while a random split of the existing branches always left a close neighbour behind. Spatial CV, splitting the cities into blocks of districts, would have shown an error of around 19% from the start.

**In short:** we need to give location to the model as meaningful features, and measure the model's success without letting location "cheat".

## A. Describing location to the model: spatial features

In the examples below we'll always work with the same small dataset. Coordinates are in km, in a metre-based projection ([Coordinate systems](#geo-temel)). The city has two metro stations: M1 (0, 0) and M2 (3, 1).

| Flat | Location (km) | Price (thousand TL/m²) |
|---|---|---|
| A | (0.4, 0.3) | 72 |
| B | (0.9, 0.2) | 68 |
| C | (2.6, 1.4) | 55 |
| D | (3.2, 0.6) | 60 |
| E | (1.8, 2.6) | 45 |

### 1. Raw coordinates and rotated coordinates

The easiest way is to give the $x$ and $y$ coordinates directly as features. Tree models such as random forest and gradient boosting get somewhere with this: they learn rules like "if x < 1.5 and y < 0.8, expensive". But because trees always split with a line parallel to a single axis, they can only imitate a coastline or a street running diagonally with many small steps, like a staircase. A known simple remedy is to rotate the coordinates by a few different angles and add these as features too:

$$x_\theta = x \cos\theta + y \sin\theta$$

**Terms:**
- $x, y$: the point's coordinates in the east and north directions (km).
- $\theta$ (theta): the rotation angle. Usually several angles such as 15°, 30°, 45° and 60° are used together.
- $x_\theta$: the point's position along an axis rotated by $\theta$. For $\theta = 45°$, for example, it measures how far the point has gone in the north-east direction.

For example, for A with $\theta = 45°$: $x_{45} = 0.4 \cdot 0.707 + 0.3 \cdot 0.707 = 0.49$; for E, $1.8 \cdot 0.707 + 2.6 \cdot 0.707 = 3.11$. Now a tree can express a diagonal boundary such as "flats that have gone less than 2 km to the north-east" with a single split.

Raw coordinates carry a risk too: the model can memorise location in very fine detail. We'll see how misleading this can be in the spatial CV section below.

### 2. Distance to something

Most of the time it isn't the coordinate itself that sets the price but how close you are to an important place: the metro, the coast, the city centre, a school, a motorway, an industrial zone. Let's compute the distance to the nearest metro for every flat. For A, the distance to M1 is $\sqrt{0.4^2 + 0.3^2} = 0.5$ km and to M2 $\sqrt{2.6^2 + 0.7^2} = 2.69$ km; the nearest is 0.5 km.

| Flat | To M1 | To M2 | Distance to nearest metro |
|---|---|---|---|
| A | 0.50 | 2.69 | **0.50** |
| B | 0.92 | 2.25 | **0.92** |
| C | 2.95 | 0.57 | **0.57** |
| D | 3.26 | 0.45 | **0.45** |
| E | 3.16 | 2.00 | **2.00** |

It's no coincidence that E, the flat furthest from the metro, is also the cheapest. This single feature puts directly in front of the model a relationship it would otherwise struggle to extract from two coordinates. One point to watch: if you work with latitude and longitude, you should compute this distance with the haversine formula ([Distances and spatial joins](#geo-mesafe)). In real life the walking distance and the straight-line distance can also differ a lot; if a river or a motorway makes the walk longer, a distance computed over the road network is more meaningful.

### 3. Density around the point

The second powerful kind of feature answers the question "how much is there around this point?": the number of cafés within 500 metres, the number of schools within 1 km, the number of flats for sale in the same street, or the population density of a neighbourhood. These are computed with a spatial join, that is, by drawing a circle around each flat and counting the points that fall inside. Features like these summarise the "character" of a district: a street with lots of cafés and restaurants has a different price level from a quiet residential street at the same distance.

### 4. The neighbours' mean (spatial lag feature)

This is the most powerful but also the most dangerous feature: for each flat, the mean price of its $k$ nearest flats, **excluding itself**. The logic is similar to an estate agent saying "flats in this street sell for this much per square metre".

Let's compute it for A with $k = 2$. The two flats nearest to A are B (0.51 km) and C (2.46 km), priced 68 and 55. A's neighbour mean is $(68 + 55)/2 = 61.5$. Doing the same for the others: for B, A and C give a mean of 63.5; for C, D and E give 52.5; for D, C and B give 61.5; for E, C and D give 57.5.

Now let's see the danger. Had we forgotten to leave A itself out, the two nearest "flats" to A would be A itself (0 km) and B, and the mean would come out as $(72 + 68)/2 = 70$. Because this feature contains A's own price, the model trusts it a lot and looks almost perfect in training, but for a new flat (whose price isn't known yet) this information will never exist. This is an example of [data leakage](#leakage). The same problem also appears in a sneakier form: if you compute the neighbour mean on all the data and then run cross-validation, the test flat's price has seeped into the training flats' features. The right way is to compute the neighbour mean in each fold **using only that fold's training data**.

### 5. Area ID and target encoding

You can split the city into equal-sized cells (for example H3 hexagons or geohash, [Coordinate systems](#geo-temel)) and give each flat the ID of the cell it's in. Because the cell ID is a variable with hundreds of categories, it's usually replaced by the mean price in that cell; this is called target encoding ([Categorical encoding](#kodlama)). In cells with few listings the mean would be very unstable, so it's smoothed by pulling it towards the city mean. The leakage warning from the neighbour mean applies here unchanged: the encoding must be computed in each fold with the training data only.

### 6. Kriging the model's residuals

A last approach is to split the work in two. First you build a model with floor area, number of rooms and the distance features. Then you look at the model's errors (residuals): if the errors cluster on the map, that is, if the model always predicts too low in some districts and too high in others, you spread these errors over the whole map with [kriging](#geo-interpolasyon) and add them to the prediction. This is called **regression kriging**, and it's the classic way to capture afterwards the spatial structure the model couldn't see.

**In short:** we describe location to the model not with raw coordinates but with meaningful features such as distance, density, the neighbour mean and an area ID; and we always compute the neighbour mean and target encoding without leakage.

## B. Spatial cross-validation: preventing cheating in the exam

### The problem: the hidden copy in a random split

If a teacher picks the exam questions from almost the same questions the students solved as homework, the students get high marks even if they don't understand the subject. Randomly split cross-validation does exactly this with spatial data. When you split the flats randomly into five groups and set one aside for testing, almost every test flat still has a neighbour from the training set a few hundred metres away. Because neighbouring flats resemble each other, the model, especially if it uses raw coordinates or the neighbour mean, predicts the test flat very well by copying that neighbour.

The problem is that where you'll actually use the model, there is no such close neighbour. You'll either be predicting in a new district or in areas with few listings. In the simulation below you'll see that when the listings are clustered in certain districts, random CV shows roughly half of the model's true error over the whole city. In other words, random CV measures the error twice as optimistically.

### The solution: keep the test data away from training

All kinds of spatial CV rest on the same idea: no observation being tested should have a close neighbour left in the training set. There are four common ways to do this.

**Spatial blocks.** You divide the map into squares of, say, 2.5 km × 2.5 km and assign the squares randomly to five folds. Because all the flats in a square fall into the same fold, most test flats are at least a few hundred metres, often kilometres, away from the training data. It's the most common method and the easiest to apply.

**Splitting by cluster.** You apply k-means to the coordinates and treat each cluster as a group. The difference from blocks is that the boundaries follow the data; with clustered data, for example when listings gather district by district, the groups come out close to natural district boundaries.

**Buffered leave-one-out.** You test each flat one at a time, but while testing it you also remove from training every flat within a certain radius around it, for example 2.5 km. The radius means "the model must predict using information at least this far away". It's expensive to compute, but it's the method whose meaning is clearest.

**Region-based (leave-one-region-out).** If the data has natural regions, such as districts or cities, you set one whole region aside for testing each time. If you'll use the model in a new city or district, this is an exact rehearsal of that situation.

### How big should the blocks be?

The block side or buffer radius should be larger than the distance over which observations "influence" each other. The way to measure this is to look at the [variogram](#geo-interpolasyon) of the model's errors (residuals): the distance at which the variogram reaches its ceiling, the range, is the distance beyond which two observations no longer carry information about each other. If the block is smaller than this, the test flat's neighbours stay in training on the other side of the border and the copying continues. With clustered data, the block should also be larger than the size of the clusters; otherwise the block border runs right through the middle of a cluster.

### Which CV is right? It depends on the question you ask

Spatial CV is not always "more correct"; the right CV is the one that imitates how you'll use the model. Consider two different questions. The first: "In this city, where listings for sale are dense, what is the price in the gaps between the listings?" Here every place you'll predict already has a listing a few hundred metres away; random CV imitates exactly this situation, so it gives results close to the truth, while spatial CV with large blocks shows a bigger error than the real one. The second question: "How well does the model work in a new district or city where we've collected no listings at all?" Here random CV is too optimistic, and you need block or region-based CV. You can see this difference yourself in the simulation by setting the samples to "spread evenly over the map".

### Not only the final measurement, but every choice

Using spatial CV only to compute the error you report at the end isn't enough. Hyperparameter selection (for example $k$ in kNN or the tree depth) and feature selection must be done with the same CV. If you choose with random CV, the settings most prone to memorisation are rewarded: a very small $k$, very deep trees and features such as raw coordinates or the neighbour mean all look best. When you choose with spatial CV, the settings that generalise to new places come out on top.

**In short:** random CV leaves a training neighbour next to each test point, so it shows the error as smaller than it is; block, cluster, buffer or region-based CV keeps the test data away from training and imitates more honestly how you'll use the model.

## Simulation

<!-- sim -->

In this simulation we deliberately use a poor model: a kNN that looks only at the coordinates. It predicts a flat's price as the mean of the $k$ nearest flats on the map. Because this model relies entirely on "copying the neighbour", it shows very clearly why random CV gets it wrong. The last bar on the right is the model's true error at 900 randomly chosen points in the city; in practice you can never know this, and it's shown here only to compare the CV methods.

Start with the default settings: the listings are clustered in certain districts, and the block side is 2.5 km. You'll see the random CV bar stay at roughly half the true error, while block CV and buffered leave-one-out come much closer to the true error. Notice that when you pick random CV for the map, the five colours are mixed in every district, while with block CV each square is a single colour: this shows that the test has been arranged so it can't be copied.

Then lower the block side to 0.5 km. Because the small blocks cut through the middle of the clusters, the test flats' neighbours stay in training again and block CV becomes optimistic too. Next, set $k$ to 1: the model copying a single neighbour keeps looking good under random CV, but the true error rises. Finally, set the samples to "spread evenly over the map". This time random CV comes close to the true error and block CV becomes pessimistic, because every place in the city is now close to a listing, and the situation in which you'll use the model is exactly the one a random split imitates.

## Python

```python
import numpy as np, pandas as pd
from sklearn.model_selection import GroupKFold, cross_val_score
from sklearn.ensemble import RandomForestRegressor
from sklearn.neighbors import BallTree

# 1) Distance to the nearest metro (lat/lon, with haversine, in km)
tree = BallTree(np.radians(metro[["lat", "lon"]]), metric="haversine")
d, _ = tree.query(np.radians(df[["lat", "lon"]]), k=1)
df["metro_km"] = d[:, 0] * 6371

# 2) Number of cafés within 500 m
cafe_tree = BallTree(np.radians(cafes[["lat", "lon"]]), metric="haversine")
df["cafe_500m"] = cafe_tree.query_radius(np.radians(df[["lat", "lon"]]), r=0.5 / 6371, count_only=True)

# 3) Spatial blocks: 2.5 km squares in a projection in metres
block = (df.x_m // 2500).astype(int).astype(str) + "_" + (df.y_m // 2500).astype(int).astype(str)

model = RandomForestRegressor(n_estimators=300, random_state=0)
rnd = cross_val_score(model, X, y, cv=5, scoring="neg_root_mean_squared_error")
spt = cross_val_score(model, X, y, cv=GroupKFold(5), groups=block, scoring="neg_root_mean_squared_error")
print("random CV RMSE:", -rnd.mean(), " block CV RMSE:", -spt.mean())
```

If you use features derived from the target, such as the neighbour mean or target encoding, don't compute them on all the data before `cross_val_score`; write a `Pipeline` step that computes them inside each fold from the training part only. Otherwise even block CV can't stop the leakage.

## Common mistakes

- **Including the flat itself when computing the neighbour mean.** The feature contains the target itself, and the model looks perfect in training and useless in reality. Always leave the flat itself out, and compute this feature in each fold from the training data only.
- **Computing distances or blocks directly from latitude and longitude.** Because a one-degree difference in latitude and in longitude corresponds to different numbers of kilometres, the blocks come out as rectangles rather than squares and the distances are distorted. Switch to a projection in metres first, or use haversine.
- **Choosing blocks smaller than the spatial structure.** If the block is smaller than the variogram range of the remaining errors and the size of the clusters, the copying continues. A good practice is to try a few block sizes and choose the size at which the CV error stops increasing.
- **Choosing hyperparameters with random CV and reporting the result with spatial CV.** The settings prone to memorisation will have been chosen; the selection must also be made with the same spatial CV.
- **Believing spatial CV is right in every situation.** If you'll use the model to fill the gaps inside a densely sampled area, large blocks show a bigger error than the real one. Set up the CV so that it imitates how you'll use the model.
- **Forgetting time.** If the data is both spatial and temporal (monthly sales, for example), the test data must be kept apart from training in both place and time ([Time series backtesting](#ts-backtest)).

## Test yourself

<details><summary><b>1. In the example above, what is the mean price of E's 2 nearest neighbours, excluding itself? What would it be if you included itself?</b></summary>

The two flats nearest to E are C (1.44 km) and D (2.44 km): $(55 + 60)/2 = $ **57.5**. Including itself, E (0 km) and C: $(45 + 55)/2 = $ **50**; this value is leakage because it contains E's own price.
</details>

<details><summary><b>2. A model gives RMSE 1.2 with random 5-fold CV and RMSE 2.6 with 3 km blocks. The model will be used in a new district with no listings. Which number do you trust?</b></summary>

**2.6**. In the new district there will be no training data near the test points; block CV imitates this situation, while random CV is optimistic because it allows close neighbours to be copied.
</details>

<details><summary><b>3. The residual variogram reaches its ceiling at about 1.8 km. Would you choose 0.5 km or 2.5 km for the block side?</b></summary>

**2.5 km**. 0.5 km is smaller than the 1.8 km over which observations influence each other; neighbours on the other side of the block border still carry information about the test point.
</details>

<details><summary><b>4. For θ = 45°, what is the rotated coordinate x₄₅ of the point (2, 2)?</b></summary>

$2 \cdot 0.707 + 2 \cdot 0.707 = $ **2.83** (the point's distance from the origin in the north-east direction).
</details>

<details><summary><b>5. There are listings everywhere in the city, densely, and the model will only fill the gaps between them. Why is random CV acceptable here?</b></summary>

Because every place you'll use the model will already have a listing a few hundred metres away; the test points in a random split are in exactly this situation. **A CV is right as long as it imitates how the model will be used.**
</details>

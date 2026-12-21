## Why this topic exists

A city has 30 air pollution sensors, but you want a value for **every point** on the map: "What is the air like on my street?", "Does PM2.5 exceed the limit in the neighbourhood where the school is?" Where there is no sensor, there is no measurement. All we have are points, and what we want is a surface.

**Spatial interpolation** answers exactly this question: estimating the value at places you didn't measure from the few points you did. Temperature maps, rainfall maps, groundwater levels, soil contamination, ore grade in a mine and a smooth surface of average house prices are all produced this way.

Behind all of them sits the same common sense: **a nearby measurement tells you more than a distant one** (Tobler's law from the previous topic). The methods apply this common sense with different degrees of care.

> **In real life:** a municipality publishes an hourly pollution map from 25 air quality stations. Residents see their own address in an app. Behind it, a kriging estimate and an uncertainty value are computed for every grid cell; districts where the uncertainty comes out high become candidates for the next sensor investment.

**In short:** we have measurement points, and we want an estimate for every place that wasn't measured.

## Three methods, one analogy: asking the neighbours

You've moved into a new neighbourhood and want to know whether your rent is reasonable. There are three ways to find out:

1. **Ask your nearest neighbour** and accept what they say. (Nearest neighbour)
2. **Ask everyone**, but listen more to the people who live close by. (IDW)
3. First learn **"how much do answers differ as the distance between neighbours grows?"** Then listen to everyone accordingly, and count five people living in the same building as roughly one opinion rather than five separate ones. (Kriging)

Below we compute all three by hand on the same small examples.

## 1. Nearest station (Voronoi / Thiessen)

Every point takes the value of the station closest to it. This amounts to splitting the map into polygons, each being one station's "territory"; these polygons are called **Voronoi** (or Thiessen) cells.

**Example.** We want to estimate PM2.5 at point $P$. The stations:

| Station | Distance to $P$ | Reading (µg/m³) |
|---|---|---|
| A | 1 km | 20 |
| B | 2 km | 30 |
| C | 4 km | 40 |

Since the station nearest to $P$ is A, 1 km away, our estimate is simply A's reading, **20**. What B and C measured doesn't enter the calculation at all; the fact that they saw higher values such as 30 and 40 doesn't change the result one bit.

The biggest weakness of this method is **jumps**. Imagine walking from A towards B: the moment you cross the border halfway between the two stations, the estimate leaps from 20 to 30 in a single step. Real air pollution doesn't change in steps like that from one street to the next; it rises or falls gradually. A second problem is that each area depends on a single station, so if that station breaks down and reads wrongly, its whole territory looks wrong, and no other information is there to correct it.

**In short:** the simplest and fastest method, but the map comes out like a patchwork quilt.

## 2. IDW: inverse distance weighting

**Inverse Distance Weighting**: the estimate is a **weighted average** of all the stations, and the weight shrinks as distance grows.

$$\hat z(x_0) = \frac{\sum_{i=1}^{n} w_i\, z_i}{\sum_{i=1}^{n} w_i}, \qquad w_i = \frac{1}{d_i^{\,p}}$$

**Terms:**
- $x_0$: the point where we want an estimate ($P$ in the example).
- $\hat z(x_0)$: the estimate at that point. The hat means "estimated".
- $n$: the number of stations used (3 in the example).
- $z_i$: the reading at station $i$ (20, 30, 40).
- $d_i$: the distance from station $i$ to $x_0$ (1, 2, 4 km). Coordinates must be in metres or km, not degrees ([Coordinate systems](#geo-temel)).
- $w_i$: the weight of station $i$, "how much we listen to it". It shrinks as the distance grows.
- $p$: the power. It sets how harshly distance is penalised. A positive number; the most common value is 2.
- The $\sum w_i$ in the denominator scales the weights so that they add up to 1. That makes the result a genuine average.

**Worked example.** The same three stations with different values of $p$:

| $p$ | Weight of A ($d=1$) | B ($d=2$) | C ($d=4$) | Normalised weights | Estimate |
|---|---|---|---|---|---|
| 0 | 1 | 1 | 1 | 0.333 / 0.333 / 0.333 | **30.0** (plain mean) |
| 1 | 1 | 0.5 | 0.25 | 0.571 / 0.286 / 0.143 | **25.7** |
| 2 | 1 | 0.25 | 0.0625 | 0.762 / 0.190 / 0.048 | **22.9** |
| very large | 1 | ≈ 0 | ≈ 0 | ≈ 1 / 0 / 0 | **20.0** (nearest station) |

Let's unpack the $p = 1$ row: the weights are $1/1 = 1$, $1/2 = 0.5$ and $1/4 = 0.25$, totalling 1.75. The estimate is $(1 \cdot 20 + 0.5 \cdot 30 + 0.25 \cdot 40)/1.75 = 45/1.75 = 25.71$.

Reading the table from top to bottom makes it clear what $p$ does. At $p = 0$ distance no longer matters at all and we get the plain mean of the three stations, 30. As $p$ grows, the distant stations are turned down and the estimate slides towards the nearest station's value of 20. So $p$ works like a dial that sits between "listen to everyone equally" and "listen only to the nearest one".

Knowing four properties of IDW is important for reading its maps correctly. First, IDW **can never go outside the readings**. Because the result is a weighted average, it always stays between the smallest and the largest reading; so if there really is a more polluted spot between two stations, IDW can't see it and that peak never shows up on the map. Second, right on top of a station it returns that station's reading exactly, because as the distance approaches zero that station's weight goes to infinity. Methods that pass exactly through the station values are called **exact interpolators**. Third, especially when $p$ is small, small round blotches form around every station; because of their look they are called **"bull's-eye"** rings, and they appear on the map even though no such structure exists in the real field. Fourth, IDW **doesn't tell you how sure it is** about an estimate, and it doesn't notice when stations are clustered: if you put five stations in the same corner, IDW listens to that corner five times, as five separate opinions.

So how do we choose $p$? A simple but very honest test called **leave-one-out** is used here. You set one of the stations aside as if it didn't exist, estimate the value at its location from the remaining stations, and note how far the estimate is from the actual reading. You repeat this for every station in turn. At the end you take the mean of the squared errors and its square root; this number is called the **leave-one-out RMSE**, and it tells you how wrong the method is, on average, at a place it didn't measure. You try a few values of $p$ and choose the one that makes this error smallest. The nice thing is that it can be done with only the stations in hand, without ever knowing the true pollution surface ([Cross-validation](#capraz-dogrulama)).

**In short:** IDW is a weighted average that listens more to nearby stations; $p$ sets how much it favours "near".

## 3. The variogram: how much information does distance carry?

In IDW we made up the weights ourselves: $1/d^2$. But does pollution change over 200 metres or over 5 kilometres? Learning this **from the data** is the first step of kriging.

The intuition: two sensors 100 metres apart on the same street measure almost the same thing, while the readings of two sensors 5 km apart know nothing about each other. The graph that measures **how different pairs are depending on their distance** is called a **variogram**.

$$\gamma(h) = \frac{1}{2\,N(h)} \sum_{(i,j):\ d_{ij} \approx h} \left(z_i - z_j\right)^2$$

**Terms:**
- $h$: the distance (lag). "We're looking at pairs that are $h$ km apart."
- $(i,j)$: a pair of stations; $d_{ij}$ is the distance between them.
- $z_i - z_j$: the difference between the pair's readings. Squaring removes the sign and gives big differences more weight.
- $N(h)$: how many pairs are roughly $h$ apart.
- $\frac{1}{2}$: the source of the word "half" (**semi**variance). Thanks to this half, $\gamma$ matches the variance of the data for distant pairs.
- $\gamma(h)$: the semivariance, meaning "how different, on average, two points $h$ apart are". Small: similar; large: different.

**Worked example.** Seven sensors 1 km apart along a street (km 0 to 6), PM2.5: **8, 10, 14, 16, 13, 13, 16**.

| $h$ | Differences within pairs | Sum of squares | Number of pairs $N(h)$ | $\gamma(h)$ |
|---|---|---|---|---|
| 1 km | 2, 4, 2, −3, 0, 3 | 4+16+4+9+0+9 = 42 | 6 | 42 / 12 = **3.5** |
| 2 km | 6, 6, −1, −3, 3 | 36+36+1+9+9 = 91 | 5 | 91 / 10 = **9.1** |
| 3 km | 8, 3, −1, 0 | 64+9+1+0 = 74 | 4 | 74 / 8 = **9.25** |

Let's see step by step how the first row is filled in. There are six pairs standing side by side, 1 km apart: (8, 10), (10, 14), (14, 16), (16, 13), (13, 13) and (13, 16). For each pair we take the difference (2, 4, 2, −3, 0, 3), add up the squared differences (42) and divide by twice the number of pairs (12). The result is 3.5. In the second row we do the same with pairs 2 km apart, that is, skipping one sensor each time.

Now let's look at the result. The variance of the seven readings is 8.81. For neighbouring sensors $\gamma$ is only 3.5, less than half the variance: sensors next to each other are quite similar. When the distance grows to 2 km, $\gamma$ rises to 9.1 and stays at 9.25 at 3 km, which is almost the same as the overall variance of the data. So two sensors more than 2 km apart are no more alike than any two sensors picked at random. We can say that pollution's "memory" along this street lasts about 2 km.

A variogram is usually summarised in three words. The **nugget** is the height the curve stays at as the distance approaches zero. If it's above zero, it means two readings taken very close to each other, even at the same spot, still differ; the cause is either the noise of the measuring device or variation at a scale smaller than the spacing between stations. The name comes from mining: if a sample happens to hit a gold nugget, it comes out very different from the sample right next to it. The **sill** is the level where the curve stops rising and flattens out, and it roughly equals the variance of the data; about 9 in our example. The **range** is the distance at which the curve reaches this ceiling. Two points further apart than the range carry no information about each other any more; in our example the range is roughly 2 to 2.5 km.

**Fitting a model.** The variogram we have consists only of points computed for a few distances. Kriging, however, needs a value for every distance, because the point we're estimating may sit at distances like 1.7 km or 2.3 km from the stations, which are not in our table. Also, an arbitrarily drawn curve can lead to nonsense such as negative variances in the kriging equations. So one of the ready-made shapes known not to cause these problems is fitted over the points. The three common models are:

| Model | Shape | When |
|---|---|---|
| Spherical | Starts almost linear, reaches the sill exactly at the range | Mining, soil; the most common |
| Exponential | Rises quickly, approaches the sill slowly | "Rougher" fields |
| Gaussian | Flat at first (S-shaped), then rises fast | Very smooth fields: temperature, elevation |

A Gaussian model $\gamma(h) = 9\,(1 - e^{-(h/1.4)^2})$ fits the example's points well: for 1, 2 and 3 km it gives 3.6 / 7.83 / 8.91 (observed 3.5 / 9.1 / 9.25).

Let's read this formula piece by piece. The leading 9 is the sill, the ceiling the curve will reach. The term $e^{-(h/1.4)^2}$ inside the brackets can be thought of as a "similarity" factor: at zero distance it equals 1, and it decreases towards 0 as the distance grows. The 1.4 km is a scale parameter that sets how fast this decrease happens; if it were larger, the similarity would last over longer distances. One minus the similarity means "dissimilarity". So at $h = 0$ we get $\gamma = 9 \cdot 0 = 0$, and as the distance grows the dissimilarity approaches 1 and $\gamma$ rises to 9.

**In short:** the variogram is the graph of the question "how much do two points differ as the distance between them grows?"; nugget, sill and range summarise this graph.

## 4. Ordinary kriging: computing the best weights

Kriging is also, in the end, a **weighted average**: $\hat z(x_0) = \sum \lambda_i z_i$. The difference is that it doesn't make up the weights. It computes them from the variogram under two conditions:

1. **No bias:** the weights add up to 1. That way the estimate drifts neither up nor down on average.
2. **Smallest error:** under that condition, choose the weights that make the expected squared estimation error as small as possible.

These two conditions lead to the following system of equations (one equation for each station $i$, plus the sum condition):

$$\sum_{j=1}^{n} \lambda_j\, \gamma(d_{ij}) + \mu = \gamma(d_{i0}) \quad (i = 1,\dots,n), \qquad \sum_{j=1}^{n} \lambda_j = 1$$

**Terms:**
- $\lambda_j$ (lambda): the kriging weight of station $j$. The counterpart of $w_i$ in IDW, but computed from the data.
- $\gamma(d_{ij})$: the variogram value at the distance between stations $i$ and $j$, that is, "how different these two stations tend to be". It carries the relationship between the stations themselves. Thanks to this term, stations very close to each other (which repeat each other) share their weight.
- $\gamma(d_{i0})$: the variogram value between station $i$ and the target point. It's small for a station close to the target, and that station gets more weight.
- $\mu$ (mu): the Lagrange multiplier. An auxiliary unknown added to enforce "the weights add up to 1"; you can think of it as the price this condition makes the error pay ([Constrained optimisation](#kisitli-opt)).
- $n + 1$ unknowns ($n$ weights and $\mu$) and $n + 1$ equations: the system has a unique solution.

The size of the error comes out too (the **kriging variance**):

$$\sigma^2_{K}(x_0) = \sum_{i=1}^{n} \lambda_i\, \gamma(d_{i0}) + \mu$$

$\sigma_K$ (its square root) is the standard deviation of the estimate. It's near 0 right next to a station and large in gaps without stations. This is what IDW can't give you: **how sure you are, alongside the estimate.**

**Worked example: clustered stations.** The target point is $P = (0, 0)$, coordinates in km. The variogram is the Gaussian model above, $\gamma(h) = 9\,(1 - e^{-(h/1.4)^2})$.

| Station | Location | Reading | Distance to $P$ |
|---|---|---|---|
| A | (2, 0), alone in the east | 30 | 2.000 km |
| B | (−2, 0.1), in the west | 10 | 2.002 km |
| C | (−2, −0.1), 200 m from B | 12 | 2.002 km |

The distances needed: A–B and A–C are about 4.0 km, B–C is 0.2 km, and all of them are about 2 km from $P$. The variogram values: $\gamma(4.0) = 9.00$, $\gamma(0.2) = 0.18$, $\gamma(2.0) = 7.83$ (to $P$; 7.84 for B and C).

The system of equations (rows A, B, C and the sum condition):

$$\begin{bmatrix} 0 & 9.00 & 9.00 & 1 \\ 9.00 & 0 & 0.18 & 1 \\ 9.00 & 0.18 & 0 & 1 \\ 1 & 1 & 1 & 0 \end{bmatrix} \begin{bmatrix} \lambda_A \\ \lambda_B \\ \lambda_C \\ \mu \end{bmatrix} = \begin{bmatrix} 7.83 \\ 7.84 \\ 7.84 \\ 1 \end{bmatrix}$$

The solution: $\lambda_A = 0.498$, $\lambda_B = 0.251$, $\lambda_C = 0.251$, $\mu = 3.31$. Check the first row: $9.00 \cdot 0.251 + 9.00 \cdot 0.251 + 3.31 = 7.83$. Correct.

The answers of the three methods:

| Method | Weights (A / B / C) | Estimate |
|---|---|---|
| Nearest station | 1 / 0 / 0 (A is 2 metres closer) | **30.0** |
| IDW, $p = 2$ | 0.334 / 0.333 / 0.333 | **17.3** |
| Ordinary kriging | 0.498 / 0.251 / 0.251 | **20.5** |

This table shows very well why kriging is valuable. IDW looks only at distance, and since all three stations are 2 km from $P$, it gives all three equal weight. But B and C actually stand in the same place, only 200 metres apart, and measure almost the same thing. IDW doesn't know this, so it ends up counting what the west side says twice and pulls the estimate towards the low western values, to 17.3.

Kriging, on the other hand, knows from the variogram that B and C repeat each other: the value $\gamma(0.2) = 0.18$ between them is almost zero, which says "these two are practically measuring the same point". So it treats the west as a single opinion and shares the roughly 0.5 weight that falls there between B and C. A, standing alone in the east, takes the other 0.5. The estimate comes out as $0.498 \cdot 30 + 0.251 \cdot 10 + 0.251 \cdot 12 = 20.5$. Preventing clustered stations from getting an extra say in this way is called **declustering**.

The nearest-station method says 30, because A is only 2 metres closer than B. Had B been 2 metres closer, the same method would have said 10; that such a tiny difference can triple the result shows how fragile this method is.

Uncertainty: $\sigma^2_K = 0.498 \cdot 7.83 + 0.251 \cdot 7.84 + 0.251 \cdot 7.84 + 3.31 = 11.15$, so $\sigma_K = 3.34$. If we assume the errors are normally distributed, an approximate 95% interval is $20.5 \pm 1.96 \cdot 3.34$ = **[13.9, 27.0]**. It's a wide interval because $P$ is 2 km from even the nearest station, which is close to the variogram's range.

**Kinds of kriging.** The ordinary kriging we did above assumes we don't know the field's mean but that it stays constant across the area, and it's the most widely used kind. If the mean is known in advance (rare in practice), **simple kriging** is used. Where the field rises or falls steadily in one direction, for example in a region where temperature drops as you move inland from the coast, **universal kriging** is preferred: first this general tendency (the trend) is modelled with a regression, and kriging is applied to what is left after the trend. Finally, if you know a second variable related to the one you want to estimate at many points, **co-kriging** or **regression kriging** brings it in too; using elevation when making a rainfall map is a good example.

**A connection:** kriging and **Gaussian process regression** in ML are the same idea: the variogram is replaced by a kernel (covariance function), and the nugget by the noise term. Geostatisticians reached these equations in mines in the 1960s, ML researchers in the 2000s.

**In short:** kriging is also a weighted average, but it computes the weights from the variogram under a "smallest error" condition, counts stations that repeat each other less, and puts an uncertainty next to every estimate.

## Which method when?

| Method | Strength | Weakness | When |
|---|---|---|---|
| Nearest station | Very fast, easy to explain | Jumps, depends on a single station | A quick first look, categorical values |
| IDW | Simple, one parameter ($p$), always in a sensible range | No uncertainty, blind to clustering, can't see peaks | Many stations, even spread, fast results |
| Kriging | Best unbiased estimate, uncertainty, declustering | Fitting a variogram takes effort, needs at least 30–50 points | Few and irregularly placed measurements, decisions where uncertainty matters |
| ML (random forest, boosting) + spatial features | Uses other variables too (road density, green space) | Doesn't understand spatial structure itself, you must provide the features | When there are many explanatory variables ([Spatial ML](#geo-ml)) |

You can also read the table as a sequence of decisions. If all you have is station readings and you want a reasonable map quickly, IDW is a good start; just don't forget to choose $p$ with leave-one-out. If the stations are sparse, irregularly placed or clustered in one spot, or if you'll use the map to make decisions (such as "is the limit exceeded around this school?"), kriging's better estimate and its uncertainty are worth the effort. If you also have other data that explain pollution (traffic density, distance to industrial areas, share of green space), the strongest option is an ML model that uses them as features, with kriging applied to its remaining errors if needed.

## Simulation

<!-- sim -->

In the simulation we set the true pollution surface ourselves, so we can also see how wrong the methods really are. In practice you never have this; all you have are the stations and the leave-one-out RMSE computed from them. Notice how closely the two errors move together.

Start by setting the method to **nearest station**. You'll see the map turn into a patchwork of Voronoi cells, with colours changing abruptly at the cell borders. Then switch to **IDW** and increase $p$ from 1 towards 5. At $p = 1$ the map flattens towards the mean everywhere and the peaks of the polluted areas get squashed; as $p$ grows, the map looks more and more like the nearest-station map. Somewhere in between, try to find the $p$ with the smallest leave-one-out RMSE.

Next, switch to **kriging** and lower the range to 1 km. Since the model now says "stations more than 1 km apart know nothing about each other", the estimate falls back to the overall mean as soon as you move a little away from the stations. On the graph on the right you'll see the orange curve reach its ceiling much earlier than the blue dots. Increase the range until the curve sits over the dots and watch the RMSE drop. If you switch the map to the **kriging standard deviation** view meanwhile, you'll see that the uncertainty is small right next to the stations and large in the empty gaps.

The most instructive experiment is setting the layout to **"mostly clustered in one area"**. When most stations gather in the polluted area in the north-west, IDW spreads this cluster's high values over the whole map and its error against the true field rises clearly. Kriging, because it declusters, produces a much better map from the same stations. Finally, add a **nugget**: the map no longer passes exactly through the station readings, because the model accepts that part of these readings is noise and smooths them.

## Python

```python
import numpy as np

# IDW: for a single point
def idw(xy, z, x0, p=2):
    d = np.linalg.norm(xy - x0, axis=1)
    if np.any(d == 0):
        return z[d == 0][0]
    w = 1 / d**p
    return (w @ z) / w.sum()

xy = np.array([[1, 0], [2, 0], [4, 0]]); z = np.array([20, 30, 40])
print(idw(xy, z, np.array([0, 0]), p=1))   # 25.71

# Ordinary kriging: pykrige
from pykrige.ok import OrdinaryKriging
ok = OrdinaryKriging(x, y, pm25, variogram_model="spherical", nlags=12)
ok.display_variogram_model()                     # empirical + model curve
z_hat, var = ok.execute("grid", gridx, gridy)    # estimate and kriging variance

# The same idea from the ML side: Gaussian process regression
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, WhiteKernel
gp = GaussianProcessRegressor(RBF(length_scale=2.0) + WhiteKernel(1.0), normalize_y=True)
gp.fit(np.c_[x, y], pm25)
mean, sd = gp.predict(np.c_[gx.ravel(), gy.ravel()], return_std=True)
```

If the coordinates are latitude and longitude, first convert them to a projection in metres (UTM, for example). A distance in degrees corresponds to different lengths in the north-south and east-west directions.

## Common mistakes

- **Computing distances directly from latitude and longitude.** At Istanbul's latitude, a 1-degree difference in longitude corresponds to about 84 km, while a 1-degree difference in latitude is 111 km. If you use degrees directly as distances, the points the method treats as "equally far" lie on an ellipse instead of a circle and the weights get distorted. You first need to switch to a projection in metres ([Coordinate systems](#geo-temel)).
- **Ignoring a trend.** If the field keeps rising in one direction (for example, pollution keeps increasing as you approach an industrial zone), the variogram keeps climbing without reaching a ceiling and the range comes out meaninglessly large. In that case the trend must be modelled and removed first, and kriging applied to what remains.
- **Applying kriging directly to skewed data.** With data such as pollution, ore grade or income, a few very large values dominate the variogram on their own, because the differences are squared. Usually a logarithm is taken first, kriging is done on that scale, and the result is transformed back.
- **Estimating outside the area the stations cover.** No method can truly know a distant region with no measurements; what it does is make something up. Kriging at least admits this by showing a large standard deviation there; showing those areas faded on the map is a good habit.
- **Fitting a variogram with too few points.** A common rule of thumb recommends at least 30 pairs in each distance class and looking only up to about half the size of the area. A variogram computed from ten stations is mostly noise.
- **Validating with a random split.** A randomly chosen test station almost always has a training station right next to it, so the error looks smaller than it is. You need to validate with spatial blocks that leave out a whole region of the map ([Spatial CV](#geo-ml)).

## Test yourself

<details><summary><b>1. Stations: 50 at 1 km, 80 at 3 km. What is the IDW estimate with p = 1?</b></summary>

The weights are $1$ and $1/3$, totalling $4/3$. Estimate $(50 + 80/3)/(4/3) = 76.67/1.333 = $ **57.5**.
</details>

<details><summary><b>2. In the same question, what would the estimate be with a very large p? And with p = 0?</b></summary>

Very large $p$: the nearest station, **50**. $p = 0$: the plain mean, **65**.
</details>

<details><summary><b>3. Readings 1 km apart: 5, 7, 6, 10. What is γ(1)?</b></summary>

Differences 2, −1, 4; sum of squares $4 + 1 + 16 = 21$; $N = 3$. $\gamma(1) = 21/(2 \cdot 3) = $ **3.5**.
</details>

<details><summary><b>4. A variogram has a nugget of 4 and a sill of 10. What does that tell you?</b></summary>

That even the difference between two very close points is about **40%** of the total variability: measurement noise or variation at a scale smaller than the station spacing is large. In this case kriging doesn't pass exactly through the station values; it smooths them.
</details>

<details><summary><b>5. In kriging, two stations are 10 metres apart. What happens to their weights?</b></summary>

Because the $\gamma$ between them is almost 0, kriging sees them as **almost a single station** and splits the weight between them (declustering). IDW gives both full weight and counts that area twice.
</details>

<details><summary><b>6. Where are the darkest places on a kriging standard deviation map?</b></summary>

**The gaps furthest from the stations** and the station-free edges of the map. These are also the most sensible places to add new sensors.
</details>

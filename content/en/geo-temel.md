## Why this topic exists

Location data are everywhere: customer addresses, stores, vehicle GPS tracks, delivery points, sensors. But a location isn't just "two numbers". The order they're written in, the coordinate system they're in, and whether their unit is degrees or metres all change every calculation. This page covers the basics to know before working with location data: coordinates, projections, file formats and spatial indexes.

> **In real life:** a team computes Euclidean distance from latitude and longitude differences to assign customers to the nearest branch. In Istanbul, 1 degree of longitude is about 84 km, while 1 degree of latitude is 111 km. The "nearest" branch computed on raw degrees makes branches to the east and west look farther than they are, and some assignments come out wrong. On top of that, one dataset has its columns in (longitude, latitude) order and another in (latitude, longitude): a few branches show up on the map in Saudi Arabia.

## Latitude and longitude

- **Latitude (φ):** north (+) or south (−) of the equator, from −90° to +90°.
- **Longitude (λ):** east (+) or west (−) of Greenwich, from −180° to +180°.

Sultanahmet is at roughly **latitude 41.0082°, longitude 28.9784°**.

**How many km is one degree?**

$$1° \text{ latitude} \approx 111.32 \text{ km} \qquad 1° \text{ longitude} \approx 111.32 \cdot \cos\varphi \text{ km}$$

**Terms:**
- $111.32$ km: one 360th of the Earth's circumference (≈ 40,075 km); a 1-degree arc along a meridian.
- $\varphi$: your latitude. Lines of longitude meet at the poles, so the distance between them shrinks with $\cos\varphi$.
- $\cos\varphi$: 1 at the equator, 0.755 at 41°, 0.5 at 60°, 0 at the pole.

| Latitude | 1° of longitude | Example |
|---|---|---|
| 0° | 111.3 km | Ecuador |
| 41° | **84.0 km** | Istanbul |
| 60° | 55.7 km | Oslo, Helsinki |

**Decimal places = precision:** 0.00001° of latitude ≈ 1.1 m. 5 decimals tell building entrances apart; 3 decimals (≈ 111 m) tell neighbourhoods apart. Coordinates with 10 decimals are false precision; GPS itself is off by a few metres.

**The order trap:** people say "latitude, longitude", but GeoJSON, shapely and most software use **(longitude, latitude)** = (x, y). Mixing them up sends a point to another continent.

## Coordinate systems and projections

The Earth is round; maps and most calculations are flat. A **projection** is the rule for moving points from the sphere to a plane, and every projection distorts something: area, angles, distance or shape. No projection preserves them all. Coordinate systems are referred to by **EPSG codes**:

| System | EPSG | Unit | For |
|---|---|---|---|
| WGS84 lat/lon | 4326 | degrees | GPS, storage, data exchange |
| Web Mercator | 3857 | metres (distorted) | Web maps (Google, OpenStreetMap) |
| UTM zone 35N | 32635 | metres | Local distance and area in Istanbul and western Turkey |
| Local equal-area projections | by country | metres | Correct area calculations |

**Web Mercator:**

$$x = R\,\lambda \qquad y = R \ln \tan\left(\frac{\pi}{4} + \frac{\varphi}{2}\right) \qquad k = \frac{1}{\cos\varphi}$$

**Terms:**
- $R$: the Earth's radius (6,378,137 m in Web Mercator).
- $\lambda, \varphi$: longitude and latitude in **radians** (degrees × π/180).
- $x, y$: map coordinates in metres. Sultanahmet: $x = 3{,}225{,}861$, $y = 5{,}013{,}551$.
- $\ln\tan(\cdot)$: the term that makes $y$ grow fast toward the poles; it goes to infinity at 90° (that's why Web Mercator maps are cut at ±85°).
- $k$: the **scale factor**, how many times lengths are enlarged at that latitude. 1.33 at 41°; area grows with $k^2$: 1.76 times.

**UTM** splits the world into 60 slices of 6°; within a slice, distances in metres are accurate to better than 1/1,000. The zone number is $\lfloor(\lambda + 180)/6\rfloor + 1$: for Istanbul, $\lfloor 208.98 / 6 \rfloor + 1 = $ **35**. Sultanahmet in UTM 35N is about easting 666,371 m, northing 4,541,553 m.

**Rule:** store data in 4326; before computing distances, areas or buffers, convert to a metric projection suited to the region (such as UTM), or use spherical formulas ([Haversine](#geo-mesafe)).

<!-- sim -->

## Data formats

| Format | What | Plus | Minus |
|---|---|---|---|
| CSV (lat, lon columns) | Point data | Opens anywhere | Points only; no CRS information |
| WKT / WKB | Text / binary encoding of geometry: `POINT (28.98 41.01)`, `POLYGON ((...))` | Standard in databases | Not a file format on its own |
| GeoJSON | Geometry + properties in JSON | Readable, standard on the web | Slow for big data; coordinates are (lon, lat) and assumed WGS84 |
| Shapefile | A group of files: `.shp`, `.shx`, `.dbf`, `.prj` | Old and supported everywhere | Many files, 10-character column names, 2 GB limit |
| GeoPackage | A single SQLite-based file | Many layers, large data | Binary file |
| GeoParquet | Parquet + a geometry column | Columnar, compressed, fastest for big data | New; tool support is growing |

A GeoJSON point:

```json
{"type": "Feature",
 "geometry": {"type": "Point", "coordinates": [28.9784, 41.0082]},
 "properties": {"name": "Sultanahmet"}}
```

`coordinates` is **longitude** first, then latitude.

**Geometry types:** Point (a store), LineString (a route, a road), Polygon (a district, a delivery zone), and their Multi- versions (a district made of several pieces, like islands).

## Spatial indexes: geohash and H3

To compare millions of points for "are they in the same area?", you split the world into cells and give each point a cell ID. The ID becomes a column, which makes grouping, joining and feature building easy.

**Geohash:** splits the world in two again and again and writes the result in a 32-character alphabet. A longer code means a smaller cell. A shared **prefix** means proximity: Sultanahmet is `sxk973m`, Taksim `sxk97w`: the first 5 characters match.

| Length | Cell size (at Istanbul's latitude) |
|---|---|
| 5 | 4.9 km × 3.7 km |
| 6 | 0.61 km × 0.92 km |
| 7 | 153 m × 115 m |

Its problem: cells are rectangles, and two points side by side across an edge can get completely different codes.

**H3** (Uber): covers the world with hexagons; 16 resolutions (0 the coarsest, 15 the finest).

| Resolution | Average area | Average edge | Roughly |
|---|---|---|---|
| 7 | 5.16 km² | 1.41 km | part of a district |
| 8 | 0.74 km² | 0.53 km | a neighbourhood |
| 9 | 0.11 km² | 0.20 km | a few streets |

Sultanahmet's resolution-8 cell: `881ec90247fffff`.

**Why hexagons?** In a square grid a cell has 4 neighbours at distance $d$ and 4 at $\sqrt 2\,d$; in a hexagonal grid all 6 neighbours are at **the same distance**. Analyses of movement, spread and neighbourhood (a cell's "ring 1 neighbours") work more evenly on hexagons.

## Python

```python
import geopandas as gpd, pandas as pd
from shapely.geometry import Point
import pyproj, h3

df = pd.DataFrame({'name': ['Sultanahmet', 'Taksim'], 'lat': [41.0082, 41.0370], 'lon': [28.9784, 28.9850]})
gdf = gpd.GeoDataFrame(df, geometry=gpd.points_from_xy(df.lon, df.lat), crs='EPSG:4326')   # x = longitude!

gdf_utm = gdf.to_crs('EPSG:32635')         # in metres: for distance and area
gdf_utm.geometry.iloc[0].distance(gdf_utm.geometry.iloc[1])   # ≈ 3.2 km (in metres)

pyproj.Transformer.from_crs(4326, 3857, always_xy=True).transform(28.9784, 41.0082)
# (3225860.7, 5013551.2)

h3.latlng_to_cell(41.0082, 28.9784, 8)     # '881ec90247fffff'
h3.grid_disk('881ec90247fffff', 1)         # itself + 6 neighbours

gdf.to_file('points.geojson', driver='GeoJSON'); gdf.to_parquet('points.parquet')   # GeoParquet
```

## Common mistakes

- **Swapping latitude and longitude:** the point moves to another continent. In GeoJSON and shapely, x = longitude.
- **Euclidean distance on degrees:** east-west distances are overstated by $1/\cos\varphi$.
- **Measuring area and distance in Web Mercator:** it enlarges toward the poles; areas are 1.76 times too big at 41°.
- **Not declaring the CRS, or declaring the wrong one:** `set_crs` only attaches a label, `to_crs` converts; don't mix them up.
- **Joining layers in different CRSs:** bring both to the same system before the join.

## Test yourself

<details><summary><b>1. How many km is 2° of longitude at latitude 60°?</b></summary>

$2 \cdot 111.32 \cdot \cos 60° = 2 \cdot 55.66 = $ **111.3 km**.
</details>

<details><summary><b>2. A GeoJSON has coordinates [41.01, 28.98]. Is this point in Istanbul?</b></summary>

**No.** GeoJSON uses (longitude, latitude): longitude 41.01, latitude 28.98. This point is in Saudi Arabia. The right order is [28.98, 41.01].
</details>

<details><summary><b>3. On a Web Mercator map, how many times larger does a country at latitude 60° look than a same-sized country at the equator?</b></summary>

$k^2 = 1/\cos^2 60° = $ **4 times** (in area).
</details>

<details><summary><b>4. Ankara is at longitude 32.85. Which UTM zone is it in?</b></summary>

$\lfloor (32.85 + 180)/6 \rfloor + 1 = \lfloor 35.47 \rfloor + 1 = $ **36**.
</details>

<details><summary><b>5. Two points have geohashes sxk97 and sxk9e. Can you say for sure that they're close? What if they shared no prefix?</b></summary>

A shared prefix (sxk9) **guarantees proximity**: both are in the same cell of roughly 20 km × 30 km. But the reverse isn't true: two points with no shared prefix can sit on either side of a cell boundary, metres apart.
</details>

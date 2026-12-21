## Bu konu neden var?

Konum verisi her yerde: müşteri adresleri, mağazalar, araç GPS izleri, teslimat noktaları, sensörler. Ama bir konum "iki sayı"dan ibaret değil. Hangi sırayla yazıldıkları, hangi koordinat sisteminde oldukları ve birimlerinin derece mi metre mi olduğu, bütün hesapları değiştirir. Bu sayfa, konum verisiyle çalışmadan önce bilinmesi gereken temelleri anlatıyor: koordinatlar, projeksiyonlar, dosya formatları ve mekânsal indeksler.

> **Gerçek hayatta:** bir ekip müşterileri en yakın şubeye atamak için enlem ve boylam farklarından Öklid mesafesi hesaplıyor. İstanbul'da 1 derece boylam yaklaşık 84 km, 1 derece enlem ise 111 km. Ham derecelerle hesaplanan "en yakın" şube, doğu-batı yönündeki şubeleri olduğundan uzak gösteriyor ve atamaların bir kısmı yanlış çıkıyor. Ayrıca veri setlerinden birinde sütunlar (boylam, enlem) sırasında, ötekinde (enlem, boylam): birkaç şube haritada Suudi Arabistan'da görünüyor.

## Enlem ve boylam

- **Enlem (latitude, φ):** ekvatorun kuzeyi (+) ya da güneyi (−), −90° ile +90° arası.
- **Boylam (longitude, λ):** Greenwich'in doğusu (+) ya da batısı (−), −180° ile +180° arası.

Sultanahmet yaklaşık **enlem 41,0082°, boylam 28,9784°**.

**Bir derece kaç km?**

$$1° \text{ enlem} \approx 111{,}32 \text{ km} \qquad 1° \text{ boylam} \approx 111{,}32 \cdot \cos\varphi \text{ km}$$

**Terimler:**
- $111{,}32$ km: Dünya'nın çevresinin (≈ 40.075 km) 360'ta biri; bir meridyen boyunca 1 derecelik yay.
- $\varphi$: bulunduğun enlem. Boylam çizgileri kutuplarda birleştiği için aralarındaki mesafe $\cos\varphi$ ile daralır.
- $\cos\varphi$: ekvatorda 1, 41°'de 0,755, 60°'de 0,5, kutupta 0.

| Enlem | 1° boylam | Örnek |
|---|---|---|
| 0° | 111,3 km | Ekvador |
| 41° | **84,0 km** | İstanbul |
| 60° | 55,7 km | Oslo, Helsinki |

**Ondalık basamak = hassasiyet:** enlemde 0,00001° ≈ 1,1 m. 5 basamak bina girişini, 3 basamak (≈ 111 m) mahalleyi ayırt eder. 10 basamaklı koordinatlar sahte bir hassasiyettir; GPS'in kendisi birkaç metre hatalıdır.

**Sıra tuzağı:** insanlar "enlem, boylam" der, ama GeoJSON, shapely ve çoğu yazılım **(boylam, enlem)** = (x, y) sırası kullanır. Sırayı karıştırmak noktayı başka bir kıtaya atar.

## Koordinat sistemleri ve projeksiyonlar

Dünya yuvarlak, haritalar ve çoğu hesap düz. **Projeksiyon**, küre üzerindeki noktaları düzleme taşıma kuralıdır ve her projeksiyon bir şeyi bozar: alanı, açıyı, mesafeyi ya da şekli. Hepsini birden koruyan projeksiyon yoktur. Koordinat sistemleri **EPSG kodlarıyla** anılır:

| Sistem | EPSG | Birim | Ne için |
|---|---|---|---|
| WGS84 enlem/boylam | 4326 | derece | GPS, depolama, veri alışverişi |
| Web Mercator | 3857 | metre (bozuk) | Web haritaları (Google, OpenStreetMap) |
| UTM zone 35N | 32635 | metre | İstanbul ve batı Türkiye'de yerel mesafe ve alan |
| Yerel equal-area projeksiyonlar | ülkeye göre | metre | Doğru alan hesabı |

**Web Mercator:**

$$x = R\,\lambda \qquad y = R \ln \tan\left(\frac{\pi}{4} + \frac{\varphi}{2}\right) \qquad k = \frac{1}{\cos\varphi}$$

**Terimler:**
- $R$: Dünya yarıçapı (Web Mercator'da 6.378.137 m).
- $\lambda, \varphi$: boylam ve enlem, **radyan** cinsinden (derece × π/180).
- $x, y$: haritadaki metre cinsinden koordinat. Sultanahmet: $x = 3.225.861$, $y = 5.013.551$.
- $\ln\tan(\cdot)$: kutuplara gidildikçe $y$'yi hızla büyüten terim; 90°'de sonsuza gider (Web Mercator haritaları bu yüzden ±85°'de kesilir).
- $k$: **ölçek faktörü**, o enlemde uzunlukların kaç kat büyütüldüğü. 41°'de 1,33; alan $k^2$ ile büyür: 1,76 kat.

**UTM** dünyayı 6°'lik 60 dilime böler; her dilim içinde mesafeler 1/1.000'den iyi doğrulukla metre cinsindendir. Dilim numarası $\lfloor(\lambda + 180)/6\rfloor + 1$: İstanbul için $\lfloor 208{,}98 / 6 \rfloor + 1 = $ **35**. Sultanahmet UTM 35N'de yaklaşık doğu 666.371 m, kuzey 4.541.553 m.

**Kural:** veriyi 4326'da sakla; mesafe, alan ve buffer hesaplamadan önce bölgeye uygun metrik bir projeksiyona (UTM gibi) çevir ya da küresel formüller kullan ([Haversine](#geo-mesafe)).

<!-- sim -->

## Veri formatları

| Format | Ne | Artısı | Eksisi |
|---|---|---|---|
| CSV (lat, lon sütunları) | Nokta verisi | Her yerde açılır | Yalnız nokta; CRS bilgisi yok |
| WKT / WKB | Geometrinin metin / ikili yazımı: `POINT (28.98 41.01)`, `POLYGON ((...))` | Veritabanlarında standart | Tek başına dosya değil |
| GeoJSON | JSON içinde geometri + özellikler | Okunabilir, web'de standart | Büyük veride yavaş; koordinatlar (boylam, enlem) ve WGS84 kabul edilir |
| Shapefile | `.shp`, `.shx`, `.dbf`, `.prj` dosya grubu | Eski ve her yerde destekli | Çok dosya, 10 karakterlik sütun adı, 2 GB sınırı |
| GeoPackage | SQLite tabanlı tek dosya | Çok katman, büyük veri | İkili dosya |
| GeoParquet | Parquet + geometri sütunu | Sütunlu, sıkıştırılmış, büyük veride en hızlısı | Yeni, araç desteği büyüyor |

Bir GeoJSON noktası:

```json
{"type": "Feature",
 "geometry": {"type": "Point", "coordinates": [28.9784, 41.0082]},
 "properties": {"ad": "Sultanahmet"}}
```

`coordinates` önce **boylam**, sonra enlem.

**Geometri türleri:** Point (mağaza), LineString (rota, yol), Polygon (ilçe, teslimat bölgesi), ve bunların Multi- versiyonları (adalar gibi birden fazla parçalı ilçe).

## Mekânsal indeksler: geohash ve H3

Milyonlarca noktayı "aynı bölgede mi?" diye kıyaslamak için dünyayı hücrelere bölüp her noktaya bir hücre kimliği verirsin. Kimlik bir sütun olur: gruplamak, join yapmak, feature üretmek kolaylaşır.

**Geohash:** dünyayı tekrar tekrar ikiye böler ve sonucu 32 karakterlik bir alfabeyle yazar. Uzun kod daha küçük hücre. Ortak **önek** yakınlık demektir: Sultanahmet `sxk973m`, Taksim `sxk97w`: ilk 5 karakter aynı.

| Uzunluk | Hücre boyu (İstanbul enleminde) |
|---|---|
| 5 | 4,9 km × 3,7 km |
| 6 | 0,61 km × 0,92 km |
| 7 | 153 m × 115 m |

Sorunu: hücreler dikdörtgen ve kenarda yan yana duran iki nokta tamamen farklı kodlar alabilir.

**H3** (Uber): dünyayı altıgenlerle kaplar; 16 çözünürlük (0 en kaba, 15 en ince).

| Çözünürlük | Ortalama alan | Ortalama kenar | Kabaca |
|---|---|---|---|
| 7 | 5,16 km² | 1,41 km | ilçe parçası |
| 8 | 0,74 km² | 0,53 km | mahalle |
| 9 | 0,11 km² | 0,20 km | birkaç sokak |

Sultanahmet'in çözünürlük 8 hücresi: `881ec90247fffff`.

**Neden altıgen?** Kare ızgarada bir hücrenin 4 komşusu $d$, 4 komşusu $\sqrt 2\,d$ uzaklıkta; altıgende 6 komşunun hepsi **aynı uzaklıkta**. Hareket, yayılma ve komşuluk analizleri (bir hücrenin "1 halka komşuları") altıgende daha düzgün çalışır.

## Python

```python
import geopandas as gpd, pandas as pd
from shapely.geometry import Point
import pyproj, h3

df = pd.DataFrame({'ad': ['Sultanahmet', 'Taksim'], 'lat': [41.0082, 41.0370], 'lon': [28.9784, 28.9850]})
gdf = gpd.GeoDataFrame(df, geometry=gpd.points_from_xy(df.lon, df.lat), crs='EPSG:4326')   # x = boylam!

gdf_utm = gdf.to_crs('EPSG:32635')         # metre cinsinden: mesafe ve alan için
gdf_utm.geometry.iloc[0].distance(gdf_utm.geometry.iloc[1])   # ≈ 3.2 km (metre)

pyproj.Transformer.from_crs(4326, 3857, always_xy=True).transform(28.9784, 41.0082)
# (3225860.7, 5013551.2)

h3.latlng_to_cell(41.0082, 28.9784, 8)     # '881ec90247fffff'
h3.grid_disk('881ec90247fffff', 1)         # kendisi + 6 komşu

gdf.to_file('noktalar.geojson', driver='GeoJSON'); gdf.to_parquet('noktalar.parquet')   # GeoParquet
```

## Sık yapılan hatalar

- **Enlem ve boylamı yer değiştirmek:** nokta başka kıtaya gider. GeoJSON ve shapely'de x = boylam.
- **Derecelerle Öklid mesafesi:** doğu-batı mesafeleri $1/\cos\varphi$ kat abartılır.
- **Web Mercator'da alan ve mesafe ölçmek:** kutuplara doğru büyür; 41°'de alanlar 1,76 kat.
- **CRS'i belirtmemek ya da yanlış atamak:** `set_crs` sadece etiket koyar, `to_crs` dönüştürür; ikisini karıştırma.
- **Farklı CRS'teki katmanları birleştirmek:** join'den önce ikisini aynı sisteme getir.

## Kendini dene

<details><summary><b>1. Enlem 60°'de 2° boylam kaç km?</b></summary>

$2 \cdot 111{,}32 \cdot \cos 60° = 2 \cdot 55{,}66 = $ **111,3 km**.
</details>

<details><summary><b>2. Bir GeoJSON'da coordinates [41.01, 28.98]. Bu nokta İstanbul mu?</b></summary>

**Hayır.** GeoJSON (boylam, enlem) sırası kullanır: boylam 41,01, enlem 28,98. Bu nokta Suudi Arabistan'da. Doğrusu [28.98, 41.01].
</details>

<details><summary><b>3. Web Mercator haritasında enlem 60°'deki bir ülke, ekvatordaki aynı büyüklükte bir ülkeye göre kaç kat büyük görünür?</b></summary>

$k^2 = 1/\cos^2 60° = $ **4 kat** (alan olarak).
</details>

<details><summary><b>4. Boylamı 32,85 olan Ankara hangi UTM dilimindedir?</b></summary>

$\lfloor (32{,}85 + 180)/6 \rfloor + 1 = \lfloor 35{,}47 \rfloor + 1 = $ **36**.
</details>

<details><summary><b>5. İki noktanın geohash'leri sxk97 ve sxk9e. Yakın olduklarını kesin söyleyebilir misin? Ya ortak önekleri olmasaydı?</b></summary>

Ortak önek (sxk9) **yakınlığı garanti eder**: ikisi de aynı yaklaşık 20 km × 30 km'lik hücrede. Ama tersi doğru değil: ortak öneki olmayan iki nokta bir hücre sınırının iki yanında olup birbirine metrelerce yakın olabilir.
</details>

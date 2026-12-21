## Bu konu neden var?

Konumlu olayların (kazalar, suçlar, siparişler, şikâyetler, hastalık vakaları) haritaya dökülmüş hâli çoğu zaman bir nokta bulutudur. Soru şudur: **bu noktalar gerçekten bir yerde yoğunlaşıyor mu, yoksa şehrin nüfus dağılımının ve şansın doğal sonucu mu?** Bu sayfa iki yaklaşımı anlatıyor:
- **Yoğunluk tabanlı kümeleme (DBSCAN, HDBSCAN):** noktaları doğrudan kümeler, şekil varsaymaz, tek başına kalan noktaları gürültü sayar.
- **Hotspot istatistiği (Getis-Ord Gi\*):** alanları (hücre, mahalle) sayımlarıyla değerlendirir ve "bu bölge ve komşuları beklenenden anlamlı derecede yüksek mi?" diye test eder.

> **Gerçek hayatta:** bir yemek dağıtım şirketi gecikmeli teslimatları haritalıyor. DBSCAN gecikmelerin 5 yerde kümelendiğini gösteriyor; ikisi bir köprü girişinin ve tek yönlü bir caddenin çevresinde, şeritler hâlinde. K-Means aynı veriyi 5 yuvarlak parçaya böler ve yol boyunca uzanan şeridi iki ayrı kümeye ayırırdı. Gi\* ise mahalle bazında gecikme sayılarının hangi bölgelerde şanstan büyük olduğunu söylüyor ve kurye kapasitesi bu mahallelere kaydırılıyor.

## DBSCAN

**İki parametre:** `eps` (komşuluk yarıçapı) ve `minPts` (bir noktanın "yoğun" sayılması için yarıçap içinde olması gereken en az nokta, kendisi dahil).

| Nokta türü | Tanım |
|---|---|
| **Core** | `eps` içinde en az `minPts` nokta var |
| **Border** | Core değil, ama bir core noktanın `eps`'i içinde |
| **Noise** | İkisi de değil: hiçbir kümeye ait değil |

Kümeler, birbirinin `eps`'i içindeki core noktaların zincirlenmesiyle büyür; border noktalar en yakın kümeye eklenir.

**Elle örnek** (birim: km, `eps = 1`, `minPts = 3`): A (1; 1), B (1,5; 1,2), C (1,2; 1,8), D (2,3; 1,4), E (5; 5), F (5,4; 5,3), G (5,2; 4,6), H (8; 1).

| Nokta | 1 km içindeki noktalar (kendisi dahil) | Sayı | Tür |
|---|---|---|---|
| A | A, B, C | 3 | core |
| B | A, B, C, D | 4 | core |
| C | A, B, C | 3 | core |
| D | B, D (A 1,36, C 1,17 km uzakta) | 2 | **border** (B'nin komşusu) |
| E, F, G | birbirleri | 3 | core |
| H | yalnız kendisi | 1 | **noise** |

Sonuç: küme 1 = {A, B, C, D}, küme 2 = {E, F, G}, H gürültü. Küme sayısını önceden vermedik; DBSCAN kendisi buldu.

**Konum verisinde eps:** `metric='haversine'` ile girdi radyan olmalı ve eps de radyan olur: $\text{eps}_{rad} = \text{eps}_{km} / 6371$. 300 m için $0{,}3/6371 = 4{,}71 \times 10^{-5}$.

**Seçim ipucu:** `minPts` için kabaca $2 \times$ boyut ya da veri yoğunluğuna göre 5-20. `eps` için her noktanın `minPts`. en yakın komşusuna mesafesini sıralayıp çiz (**k-distance grafiği**); eğrinin dirsek yaptığı yer iyi bir eps.

**Sınırı:** tek bir eps, yoğunluğu farklı kümeleri birlikte yakalayamaz: eps küçükse seyrek küme gürültü olur, büyükse yoğun ve yakın kümeler birleşir. **HDBSCAN** farklı eps'lerdeki kümeleri bir hiyerarşide toplar ve en kalıcı olanları seçer; yalnız `min_cluster_size` ister. Konum verisinde çoğu zaman daha iyi bir başlangıçtır ([Hierarchical clustering ve DBSCAN](#hiyerarsik)).

## Getis-Ord Gi\*: hotspot testi

Alanlara (hücreler, mahalleler) sayılmış değerler $x_i$ için:

$$G_i^* = \frac{\sum_j w_{ij}x_j - \bar x \sum_j w_{ij}}{S\sqrt{\dfrac{n\sum_j w_{ij}^2 - \left(\sum_j w_{ij}\right)^2}{n-1}}}$$

**Terimler:**
- $x_j$: $j$. alanın değeri (örneğin hücredeki kaza sayısı).
- $w_{ij}$: $j$, $i$'nin komşusuysa 1, değilse 0; Gi\*'daki yıldız, **alanın kendisinin de dahil** olduğunu ($w_{ii} = 1$) söyler.
- $\sum_j w_{ij}x_j$: alan ve komşularının **yerel toplamı**.
- $\bar x \sum_j w_{ij}$: rastgele dağılımda bu kadar alandan beklenen toplam.
- Pay: gözlenen yerel toplam eksi beklenen.
- $S$: bütün alanların değerlerinin standart sapması; $n$: alan sayısı.
- Payda: rastgele dağılımda payın standart sapması.
- $G_i^*$: bir **z-skoru**. $> 1{,}96$ anlamlı sıcak bölge, $< -1{,}96$ anlamlı soğuk bölge (%5 düzeyinde).

**Elle örnek:** bir cadde boyunca 7 segment, kaza sayıları **2, 3, 2, 9, 11, 10, 3**. Komşuluk: kendisi ve iki yanı. $n = 7$, $\bar x = 5{,}71$, $S = 3{,}77$.

5. segment (11 kaza) için: yerel toplam $9 + 11 + 10 = 30$, $\sum w = 3$, beklenen $5{,}71 \times 3 = 17{,}14$, pay $= 12{,}86$.

$$\text{payda} = 3{,}77 \sqrt{\frac{7 \cdot 3 - 9}{6}} = 3{,}77 \cdot 1{,}414 = 5{,}33 \qquad G_5^* = \frac{12{,}86}{5{,}33} = \mathbf{2{,}41}$$

| Segment | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Kaza | 2 | 3 | 2 | 9 | 11 | 10 | 3 |
| $G_i^*$ | −1,32 | −1,90 | −0,59 | 0,91 | **2,41** | 1,29 | 0,32 |

Yalnız 5. segment anlamlı sıcak bölge: hem kendisi hem iki komşusu yüksek. 4. segment (9 kaza) tek başına yüksek ama bir komşusu düşük (2), bu yüzden anlamlı değil. Gi\* bir değerin tek başına yüksek olmasını değil, **yüksek değerlerin bir arada** olmasını arar.

<!-- sim -->

## DBSCAN mı, Gi\* mı?

| | DBSCAN / HDBSCAN | Getis-Ord Gi\* |
|---|---|---|
| Girdi | Tek tek noktalar | Alanlara toplanmış değerler |
| Çıktı | Küme etiketleri, gürültü | Her alan için z-skoru, p-value |
| Şekil | Her şekil (yol boyunca şerit dahil) | Izgaranın / poligonların çözünürlüğüne bağlı |
| İstatistiksel test | Yok | Var (çoklu test düzeltmesi gerekir) |
| Nüfusa göre düzeltme | Yok (yoğun nüfus = çok nokta) | Değer oran olursa var (kaza / trafik hacmi) |
| Ayar | eps, minPts (hassas) | Hücre boyu, komşuluk tanımı |

**Payda tuzağı:** kazalar en çok trafiğin, suçlar nüfusun, siparişler müşterinin yoğun olduğu yerdedir. Ham sayıların kümelenmesi çoğu zaman yalnızca "insanların nerede olduğunu" gösterir. Anlamlı bir hotspot için sayıyı **maruziyete** böl (kaza / araç-km, şikâyet / sipariş) ve oranlarla çalış ([Moran's I ve LISA](#geo-otokorelasyon)).

**Modifiable areal unit problem (MAUP):** aynı noktalar 200 m'lik ve 1 km'lik hücrelere sayıldığında farklı hotspot haritaları çıkabilir. Birkaç çözünürlük dene ve sonucun ne kadar değiştiğini raporla.

## Python

```python
import numpy as np, pandas as pd
from sklearn.cluster import DBSCAN, HDBSCAN

# Elle örnek: 8 nokta, km
P = np.array([[1, 1], [1.5, 1.2], [1.2, 1.8], [2.3, 1.4], [5, 5], [5.4, 5.3], [5.2, 4.6], [8, 1]])
DBSCAN(eps=1, min_samples=3).fit(P).labels_          # [0 0 0 0 1 1 1 -1]

# Enlem/boylamla: haversine, radyan
# X = np.radians(df[['lat', 'lon']].values)
# lab = DBSCAN(eps=0.3 / 6371, min_samples=8, metric='haversine', algorithm='ball_tree').fit(X).labels_
# lab = HDBSCAN(min_cluster_size=15, metric='haversine').fit(X).labels_

# Gi*: 7 segmentlik cadde, kendisi + iki komşu
x = np.array([2, 3, 2, 9, 11, 10, 3.]); n = len(x)
W = (np.abs(np.subtract.outer(np.arange(n), np.arange(n))) <= 1).astype(float)
xb, S = x.mean(), x.std()
sw = W.sum(1)
gi = (W @ x - xb * sw) / (S * np.sqrt((n * (W**2).sum(1) - sw**2) / (n - 1)))
gi.round(2)                                           # [-1.32 -1.9 -0.59 0.91 2.41 1.29 0.32]

# PySAL ile poligonlarda: esda.G_Local(gdf['kaza'], w, star=True, permutations=999)
```

## Sık yapılan hatalar

- **eps'i derece ya da metre karışıklığıyla vermek:** haversine'de km / 6371.
- **K-Means ile hotspot aramak:** her noktayı bir kümeye zorlar, gürültüyü tanımaz, yuvarlak kümeler varsayar.
- **Ham sayılarla hotspot:** nüfus ya da trafik yoğunluğunu yeniden keşfedersin; oranla çalış.
- **Tek bir hücre boyuna güvenmek:** MAUP; birkaç çözünürlük dene.
- **Gi\* sonuçlarını çoklu test düzeltmesi olmadan raporlamak:** 400 hücrede rastgele veride bile ~20 "anlamlı" hücre çıkar; FDR uygula.

## Kendini dene

<details><summary><b>1. eps = 500 m ve minPts = 5. Bir noktanın 500 m içinde kendisi dahil 4 nokta var, biri core. Nokta ne tür?</b></summary>

**Border**: kendisi core değil (4 < 5) ama bir core noktanın eps'i içinde.
</details>

<details><summary><b>2. Haversine metrikli DBSCAN'de 2 km'lik eps radyan olarak kaç?</b></summary>

$2 / 6371 \approx $ **0,000314**.
</details>

<details><summary><b>3. Bir alanın Gi* değeri 3,1. Ne anlama geliyor?</b></summary>

Alan ve komşularının toplamı, rastgele dağılımda beklenenden **3,1 standart sapma** yüksek: anlamlı bir **sıcak bölge** (p ≈ 0,002, çoklu test düzeltmesinden önce).
</details>

<details><summary><b>4. Tek başına çok yüksek değerli ama komşuları çok düşük bir alan Gi*'da neden sıcak bölge çıkmayabilir?</b></summary>

Gi* alanın **ve komşularının** toplamına bakar; düşük komşular toplamı aşağı çeker. Bu tür tek başına yüksek alanları LISA'nın **HL** kategorisi yakalar.
</details>

<details><summary><b>5. Şikâyet sayılarında en güçlü hotspot şehrin en kalabalık ilçesinde çıktı. Ne yaparsın?</b></summary>

Sayıyı **maruziyete** böl (şikâyet / müşteri ya da sipariş) ve analizi oranlarla tekrar et; kalabalık ilçe yalnızca çok müşteri olduğu için öne çıkıyor olabilir.
</details>

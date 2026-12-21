## Bu konu neden var?

Konum verisiyle sorulan soruların çoğu iki işleme dayanır: **mesafe** ("en yakın şube hangisi?", "müşteri depoya kaç km?") ve **mekânsal join** ("bu müşteri hangi ilçede?", "bu mağazanın 1 km çevresinde kaç rakip var?"). İkisi de basit görünür ama derece ile metreyi, kuş uçuşu ile yol mesafesini ve noktayı poligona eşlemeyi doğru yapmak gerekir.

> **Gerçek hayatta:** bir kurye şirketi siparişleri en yakın depoya atıyor. Ham enlem/boylam farkıyla hesaplanan mesafe doğu-batı yönünü %32 fazla gösterdiği için bazı siparişler kuzeydeki ya da güneydeki depoya gidiyor. Haversine'e geçince yanlış atamalar kalkıyor. Ama Boğaz'ın iki yakasında kuş uçuşu en yakın depo, köprü trafiği yüzünden yol üzerinden en uzak depo olabiliyor; son adımda gerçek rota mesafesi gerekiyor.

## Haversine: küre üzerinde kuş uçuşu mesafe

$$h = \sin^2\!\left(\frac{\Delta\varphi}{2}\right) + \cos\varphi_1 \cos\varphi_2 \sin^2\!\left(\frac{\Delta\lambda}{2}\right) \qquad d = 2R \arcsin\sqrt{h}$$

**Terimler:**
- $\varphi_1, \varphi_2$: iki noktanın enlemi, **radyan** cinsinden (derece × π/180).
- $\Delta\varphi = \varphi_2 - \varphi_1$: enlem farkı; $\Delta\lambda = \lambda_2 - \lambda_1$: boylam farkı (radyan).
- $\sin^2(\Delta\varphi/2)$: kuzey-güney ayrılığından gelen kısım.
- $\cos\varphi_1\cos\varphi_2\sin^2(\Delta\lambda/2)$: doğu-batı ayrılığından gelen kısım; $\cos\varphi$ çarpanları boylam çizgilerinin kutuplara doğru daralmasını hesaba katar.
- $h$: 0 ile 1 arası bir ara değer; iki nokta arasındaki merkez açının yarısının sinüsünün karesi.
- $R$: Dünya'nın ortalama yarıçapı, **6.371 km**.
- $d$: iki nokta arasındaki büyük daire (great-circle) mesafesi, $R$ ile aynı birimde.

**Elle: Sultanahmet (41,0082; 28,9784) → Taksim (41,0370; 28,9850)**

| Adım | Değer |
|---|---|
| $\Delta\varphi$ | 0,0288° = 0,000503 rad |
| $\Delta\lambda$ | 0,0066° = 0,000115 rad |
| $\sin^2(\Delta\varphi/2)$ | $6{,}32 \times 10^{-8}$ |
| $\cos\varphi_1\cos\varphi_2\sin^2(\Delta\lambda/2)$ | $0{,}19 \times 10^{-8}$ |
| $h$ | $6{,}51 \times 10^{-8}$ |
| $d = 2 \cdot 6371 \cdot \arcsin\sqrt h$ | **3,25 km** |

Aynı hesap Sultanahmet → Ankara Kızılay (39,9334; 32,8597) için **349 km** verir.

**Ham derecelerle Öklid ne kadar yanılır?**

| | Haversine | $\sqrt{\Delta\text{enlem}^2 + \Delta\text{boylam}^2} \times 111{,}32$ | Hata |
|---|---|---|---|
| Sultanahmet → Taksim (çoğu kuzey-güney) | 3,25 km | 3,29 km | %1 |
| Sultanahmet → Kadıköy (çoğu doğu-batı) | 4,76 km | 6,09 km | **%28** |
| Sultanahmet → Ankara | 349 km | 448 km | **%28** |

Hata yöne bağlı: doğu-batı mesafeleri $1/\cos 41° = 1{,}32$ kata kadar abartılır.

**Ne zaman yeterli, ne zaman değil?**
- Şehir ölçeğinde (birkaç on km) haversine, projeksiyonlu Öklid (UTM) ve "equirectangular" yaklaşım ($\Delta\lambda$'yı $\cos\bar\varphi$ ile çarpıp Pisagor) neredeyse aynı sonucu verir.
- Haversine Dünya'yı küre sayar; gerçek şekil basık olduğu için %0,5'e kadar hata yapabilir. Ölçme/haritacılık hassasiyeti gerekiyorsa elipsoid üzerinde **geodesic** mesafe (Vincenty, Karney) kullan.
- **Yol mesafesi** kuş uçuşundan genelde %20-40 uzundur; köprü, nehir, tek yön sokaklar sırayı bile değiştirir. Teslimat ve erişilebilirlik için routing motoru (OSRM, GraphHopper, OSMnx) gerekir. Izgara düzenli şehirlerde Manhattan mesafesi ($|\Delta x| + |\Delta y|$) kaba bir yaklaşım verir.

<!-- sim -->

## Spatial join

Tablolar arasında anahtar sütun yerine **geometri ilişkisiyle** yapılan birleştirme:

| Join türü | Soru | Örnek |
|---|---|---|
| `within` / `contains` | Nokta poligonun içinde mi? | Her müşteriye ilçesini yaz |
| `intersects` | İki geometri kesişiyor mu? | Hangi teslimat bölgeleri bu yol ile kesişiyor? |
| `sjoin_nearest` | En yakın geometri hangisi, ne kadar uzakta? | Her müşteriye en yakın şube ve mesafesi |
| buffer + `within` | Bir mesafe içinde mi? | Her mağazanın 1 km çevresindeki rakip sayısı |

**Nokta poligonun içinde mi? (ray casting)** Noktadan sağa doğru yatay bir ışın çiz ve poligonun kenarlarını kaç kez kestiğini say. **Tek** sayı: içeride; **çift**: dışarıda. Köşeleri (0,0), (4,0), (4,3), (0,3) olan dikdörtgen için (2, 1) noktasının ışını yalnız sağ kenarı keser (1, tek): içeride. (5, 1) noktasının ışını hiçbir kenarı kesmez (0, çift): dışarıda. İçbükey poligonlarda ışın 2, 3, 4 kenar kesebilir; kural yine çalışır.

**Buffer** bir geometrinin etrafına sabit mesafede bir bölge çizer. Mesafe metre cinsinden olacağı için buffer'dan önce metrik bir CRS'e (UTM) geç; 4326'da `buffer(0.01)` "0,01 derece" demektir, İstanbul'da doğu-batı 840 m, kuzey-güney 1.113 m'lik bir elips çizer.

**Hız:** 1 milyon müşteriyi 1.000 ilçe poligonuyla tek tek kıyaslamak 1 milyar test eder. Kütüphaneler önce bir **mekânsal indeks** (R-tree) ile her noktanın yalnız sınır kutusu kesişen poligonlarını aday alır, sonra tam testi onlarla yapar. En yakın komşu için `BallTree(metric='haversine')` her sorguyu $O(\log n)$'de yanıtlar.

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

# En yakın şube: BallTree, radyan girdi, sonuç × R
sube = np.radians([[41.037, 28.985], [40.991, 29.030]])
musteri = np.radians([[41.0082, 28.9784], [41.02, 29.01]])
dist, idx = BallTree(sube, metric='haversine').query(musteri, k=1)
dist[:, 0] * 6371                                  # km

# geopandas: müşteri → ilçe (within), müşteri → en yakın şube
# m = gpd.GeoDataFrame(..., crs=4326).to_crs(32635); ilce = ilce.to_crs(32635)
# gpd.sjoin(m, ilce, predicate='within', how='left')
# gpd.sjoin_nearest(m, subeler, distance_col='mesafe_m')
# Buffer: m.buffer(1000) → 1 km (metrik CRS'te!)
```

## Sık yapılan hatalar

- **Derece farklarından mesafe hesaplamak:** doğu-batı yönünde İstanbul'da %32'ye kadar hata.
- **Haversine'e derece vermek:** fonksiyon radyan bekler; `np.radians` unutulursa sonuç saçma.
- **4326'da buffer ya da alan:** birimler derece, sonuçlar elips ve yanlış.
- **Kuş uçuşu ile yol mesafesini eş tutmak:** erişim, teslimat süresi ve "yürüme mesafesi" analizleri routing ister.
- **Join'den önce CRS'leri eşitlememek:** geopandas uyarı verir ya da sessizce yanlış eşler.

## Kendini dene

<details><summary><b>1. Aynı boylamda, enlemi 1° farklı iki nokta arası haversine mesafesi yaklaşık kaç km?</b></summary>

$\Delta\lambda = 0$, yalnız ilk terim kalır: $d = R \cdot \Delta\varphi = 6371 \cdot \pi/180 \approx $ **111,2 km**.
</details>

<details><summary><b>2. Enlem 60°'de, aynı enlemde 1° boylam farklı iki nokta için ham derece Öklid ve gerçek mesafe kaç km?</b></summary>

Ham: $1 \cdot 111{,}32 = $ **111,3 km**. Gerçek: $111{,}32 \cdot \cos 60° \approx $ **55,7 km**. Ham hesap iki kat abartıyor.
</details>

<details><summary><b>3. Bir noktadan sağa çizilen ışın poligonun kenarlarını 4 kez kesiyor. Nokta içeride mi?</b></summary>

**Dışarıda**: çift sayıda kesişim.
</details>

<details><summary><b>4. 4326'daki bir noktaya buffer(0.01) uyguladın. Neden yanlış?</b></summary>

Birim derece: İstanbul'da doğu-batı ≈ 840 m, kuzey-güney ≈ 1.113 m'lik bir **elips** çıkar ve "1 km" de değildir. Önce UTM'e çevirip `buffer(1000)` yap.
</details>

<details><summary><b>5. BallTree haversine sorgusu 0,0005 döndürdü. Kaç metre?</b></summary>

Sonuç radyan cinsinden açı: $0{,}0005 \cdot 6{.}371.000 \approx $ **3.186 m**.
</details>

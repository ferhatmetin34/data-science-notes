## Bu konu neden var?

Coğrafyanın birinci kanunu (Tobler): **"Her şey her şeyle ilişkilidir, ama yakın şeyler uzak şeylerden daha çok ilişkilidir."** Kira fiyatları, suç oranları, hastalık vakaları, satışlar mekânda rastgele dağılmaz: komşu bölgeler birbirine benzer. Buna **spatial autocorrelation** denir. Bunu ölçmek iki iş görür:
1. **Bilgi:** "Yüksek değerler kümeleniyor mu, nerede?" sorusuna cevap.
2. **Uyarı:** komşu gözlemler bağımsız değilse sıradan regresyonun standart hataları fazla küçük, rastgele bölünmüş cross-validation fazla iyimser çıkar ([Spatial CV](#geo-ml)).

> **Gerçek hayatta:** bir belediye 900 mahallede trafik kazası oranını inceliyor. Haritada kırmızı bölgeler "göze" dağınık görünüyor. Global Moran's I = 0,31 (p < 0,001) kazaların gerçekten kümelendiğini söylüyor; LISA ise kümelerin büyük kavşak çevresindeki 14 mahallede yoğunlaştığını gösteriyor. Kaynaklar bütün şehre eşit dağıtılmak yerine bu kümeye yönlendiriliyor.

## Komşuluk: ağırlık matrisi W

Önce "kim kimin komşusu" tanımlanır. $w_{ij}$, $j$ bölgesinin $i$ için ne kadar komşu sayıldığıdır:

| Tanım | Kural | Ne zaman |
|---|---|---|
| Rook contiguity | Kenar paylaşanlar komşu | Izgara, düzenli poligonlar |
| Queen contiguity | Kenar ya da köşe paylaşanlar | İlçe, mahalle poligonları |
| k en yakın komşu | En yakın $k$ nokta | Noktalar, düzensiz yoğunluk |
| Mesafe bandı | $d$ km içindekiler | Etkinin bir mesafede bittiği bilinen olaylar |
| Ters mesafe | $w_{ij} = 1/d_{ij}$ | Etki mesafeyle azalıyorsa |

**Satır standartlaştırma:** her satır toplamı 1 olacak şekilde $w_{ij}$'leri böl. O zaman $\sum_j w_{ij} x_j$, $i$'nin komşularının **ortalaması** olur: buna **spatial lag** denir.

## Global Moran's I

$$I = \frac{n}{S_0} \cdot \frac{\sum_i \sum_j w_{ij}\, z_i z_j}{\sum_i z_i^2}, \qquad z_i = x_i - \bar x, \qquad S_0 = \sum_i\sum_j w_{ij}$$

**Terimler:**
- $n$: bölge sayısı.
- $x_i$: $i$. bölgenin değeri (kira, kaza oranı...); $\bar x$: bütün bölgelerin ortalaması.
- $z_i$: ortalamadan sapma. Pozitif: ortalamanın üstünde, negatif: altında.
- $w_{ij}$: $j$ bölgesi $i$'nin komşusuysa pozitif (çoğunlukla 1), değilse 0.
- $z_i z_j$: iki komşu **aynı tarafta** (ikisi de yüksek ya da ikisi de düşük) ise pozitif, zıt tarafta ise negatif.
- $\sum_i\sum_j w_{ij} z_i z_j$: bütün komşu çiftleri üzerinden bu çarpımların toplamı, yani "komşular ne kadar benzer" ölçüsü.
- $\sum_i z_i^2$: toplam değişkenlik; bölerek ölçeği nötrler.
- $S_0$: bütün ağırlıkların toplamı (satır standartlaştırılmışsa $S_0 = n$ ve ilk çarpan 1 olur).

**Okunuşu:** $I > 0$ benzerler kümeleniyor, $I \approx -1/(n-1)$ rastgele, $I < 0$ komşular birbirine zıt (dama tahtası). Korelasyon katsayısına benzer ama tam olarak −1 ile 1 arasında sınırlı değildir.

**Elle örnek: 3 × 3 ızgara, rook komşuluk.** 9 hücrede 12 komşu kenar var; her kenar iki yönde sayıldığı için $S_0 = 24$.

| Desen | Değerler (satır satır) | $\sum z_i^2$ | $\sum\sum w_{ij}z_iz_j$ | $I$ |
|---|---|---|---|---|
| Kümelenmiş (sol üst yüksek, sağ alt düşük) | 9 8 7 / 8 6 4 / 5 3 1 | 56 | 74 | $\frac{9}{24}\cdot\frac{74}{56} = $ **0,50** |
| Rastgele | 3 7 2 / 8 5 1 / 4 9 6 | 60 | −22 | **−0,14** |
| Dama tahtası | 9 1 9 / 1 9 1 / 9 1 9 | 142,2 | −379,3 | **−1,00** |

Rastgelede beklenen değer $-1/(n-1) = -1/8 = -0{,}125$: ikinci desenin −0,14'ü buna çok yakın.

**Anlamlılık: permütasyon testi.** Değerleri bölgeler arasında rastgele karıştır, $I$'yı yeniden hesapla, bunu 999 kez yap. Gerçek $I$'dan büyük ya da ona eşit çıkanların oranı p-value'dur. Kümelenmiş desende 999 karıştırmanın yalnızca 1'i 0,50'ye ulaşıyor: $p = (1+1)/1000 = 0{,}002$.

## Moran saçılım grafiği ve LISA

Her bölgenin $z_i$'sini yatay eksene, komşularının ortalamasını ($Wz$, spatial lag) dikey eksene koy. Satır standartlaştırılmış W ile en küçük kareler doğrusunun eğimi **tam olarak Moran's I**'dır. Dört çeyrek:

| Çeyrek | Bölge | Komşuları | Anlamı |
|---|---|---|---|
| HH | Yüksek | Yüksek | Sıcak küme (hot spot) |
| LL | Düşük | Düşük | Soğuk küme (cold spot) |
| HL | Yüksek | Düşük | Aykırı: düşüklerin arasında yüksek |
| LH | Düşük | Yüksek | Aykırı: yükseklerin arasında düşük |

**LISA (Local Moran's I)** global sayıyı bölge bölge ayırır:

$$I_i = \frac{z_i}{m_2} \sum_j w_{ij} z_j, \qquad m_2 = \frac{1}{n}\sum_k z_k^2$$

**Terimler:**
- $I_i$: $i$. bölgenin yerel Moran değeri; global $I$ bunların (ölçekli) ortalamasıdır.
- $z_i$: bölgenin kendi sapması.
- $\sum_j w_{ij} z_j$: komşuların sapmalarının (ağırlıklı) toplamı; satır standartlaştırılmışsa ortalaması.
- $m_2$: sapmaların karesinin ortalaması (varyans); değeri ölçekten bağımsız yapar.
- Pozitif $I_i$: bölge komşularına benziyor (HH ya da LL); negatif: zıt (HL ya da LH).

Kümelenmiş 3 × 3 örnekte sol üst köşe (9, sapma +3,33, komşuları 8 ve 8) $I_i = 2{,}5$; sağ alt köşe (1, sapma −4,67, komşuları 4 ve 3) $I_i = 3{,}25$: biri HH, öteki LL çekirdeği. Ortadaki 6'nın $I_i$'si 0,02: komşuları karışık.

Her bölgenin anlamlılığı yine permütasyonla (komşuları rastgele değerlerle değiştirerek) test edilir. **Dikkat:** 225 bölgede 225 ayrı test yapılır; %5 eşikte rastgele veride bile yaklaşık 11 "anlamlı" bölge çıkar. FDR düzeltmesi ya da daha katı eşik (0,01) kullan.

<!-- sim -->

## Global mi, yerel mi?

Global I tek bir sayı ve ortalama bir resim verir: şehrin çoğu rastgele, tek bir köşesi çok yoğunsa global I küçük çıkabilir (simülasyonda "tek sıcak bölge" seçeneği). LISA nerede olduğunu gösterir ama çoklu test riski taşır. İkisini birlikte raporla. Hotspot için alternatif yerel istatistik Getis-Ord Gi\* ([Hotspot analizi](#geo-kume)).

## Python

```python
import numpy as np
# PySAL: libpysal (ağırlıklar) + esda (Moran, LISA)
# import libpysal, esda
# w = libpysal.weights.Queen.from_dataframe(gdf); w.transform = 'r'
# mi = esda.Moran(gdf['kira'], w, permutations=999); mi.I, mi.p_sim
# lisa = esda.Moran_Local(gdf['kira'], w, permutations=999)
# gdf['kume'] = np.where(lisa.p_sim < 0.05, lisa.q, 0)   # 1 HH, 2 LH, 3 LL, 4 HL

# Elle: 3 × 3 ızgara, rook komşuluk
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

## Sık yapılan hatalar

- **Komşuluk tanımını sorgulamamak:** queen, rook, k-NN ve mesafe bandı farklı I verebilir; sonucun bu seçime ne kadar duyarlı olduğunu raporla.
- **Global I'yı "yok" diye okuyup yerel kümeleri kaçırmak.**
- **LISA'da çoklu testi görmezden gelmek.**
- **Nüfusu çok farklı bölgelerde oranlarla çalışmak:** küçük nüfuslu bölgelerin oranları çok oynaktır ve sahte HL/LH üretir; empirical Bayes düzeltmesi yap ([Mixed models](#mixed-models)).
- **Mekânsal otokorelasyonu fark edip regresyonda görmezden gelmek:** spatial lag/error modelleri ya da mekânsal feature'lar ve spatial CV gerekir.

## Kendini dene

<details><summary><b>1. 101 bölgeli bir haritada rastgele dağılım altında beklenen Moran's I kaç?</b></summary>

$-1/(n-1) = -1/100 = $ **−0,01**.
</details>

<details><summary><b>2. Bir bölgenin z'si +2, komşularının ortalama z'si −1,5. Moran saçılım grafiğinde hangi çeyrekte?</b></summary>

**HL**: kendisi yüksek, komşuları düşük; mekânsal bir aykırı değer.
</details>

<details><summary><b>3. Moran's I = 0,45 ve 999 permütasyonun 3'ü 0,45'e eşit ya da büyük çıktı. p kaç?</b></summary>

$(3 + 1)/(999 + 1) = $ **0,004**.
</details>

<details><summary><b>4. 400 bölgede LISA yaptın, rastgele veride %5 eşikte kaç "anlamlı" bölge beklersin?</b></summary>

Yaklaşık $400 \times 0{,}05 = $ **20**.
</details>

<details><summary><b>5. Satır standartlaştırılmış W ile Moran saçılım grafiğindeki doğrunun eğimi 0,62. Moran's I kaç?</b></summary>

**0,62**: satır standartlaştırılmış W'de eğim Moran's I'ya eşittir.
</details>

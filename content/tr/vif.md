## Bu konu neden var?

Bir regresyon modeli kurdun. Model fiyatları çok iyi tahmin ediyor, ama katsayılara bakınca garip şeyler görüyorsun: "oda sayısı" anlamsız çıkmış, bir başka denemede işareti ters dönmüş, veriden tek bir satırı çıkarınca katsayı dörtte birine inmiş. Kodda hata yok. Sorun, iki değişkenin neredeyse aynı bilgiyi taşıması: **multicollinearity** (çoklu doğrusal bağlantı).

**VIF (Variance Inflation Factor)**, bu sorunun her değişken için ne kadar büyük olduğunu tek bir sayıyla söyler: "Bu değişkenin katsayısındaki belirsizlik, diğer değişkenlerle benzerliği yüzünden kaç kat büyüdü?"

> **Gerçek hayatta:** İki arkadaş her gün aynı saatte, aynı yoldan, birlikte işe gidiyor ve ikisi de her gün 10 dakika geç kalıyor. Gecikmenin ne kadarının birinden, ne kadarının diğerinden kaynaklandığını söyleyemezsin, çünkü onları hiç ayrı görmedin. Bir gün biri tek başına gelirse ilk kez bir şey öğrenirsin. Regresyon da katsayıları değişkenlerin birbirinden **ayrı** hareket ettiği anlardan öğrenir.

Modelin genel uyumunu ölçen $R^2$, AIC ve BIC [R², adjusted R², AIC ve BIC](#model-secimi) sayfasında anlatılıyor. Bu sayfa yalnızca multicollinearity'yi ve VIF'i işliyor.

## Multicollinearity

İki kişi bir arabayı birlikte itiyor ve araba ilerliyor. Toplam itiş gücünü kolayca ölçersin, ama hep **yan yana** ittilerse kimin ne kadar ittiğini ayırmanın yolu yok. Regresyon da katsayıları değişkenlerin **birbirinden bağımsız** değiştiği anlardan öğrenir. İki değişken hep birlikte hareket ediyorsa öğrenecek bilgi azdır.

**Örnek: 8 ev**

| m² | Oda | Yaş | Fiyat (milyon TL) |
|---|---|---|---|
| 60 | 2 | 30 | 2,1 |
| 75 | 3 | 5 | 3,4 |
| 80 | 3 | 22 | 2,9 |
| 95 | 3 | 12 | 3,6 |
| 110 | 4 | 8 | 4,6 |
| 120 | 4 | 25 | 4,2 |
| 140 | 5 | 3 | 6,0 |
| 160 | 6 | 15 | 6,3 |

m² ile oda sayısının korelasyonu **0,98**. Üç değişkenli model:

| | Katsayı | Std hata | p |
|---|---|---|---|
| m² | 0,0243 | 0,0091 | 0,055 |
| Oda | 0,376 | 0,247 | 0,203 |
| Yaş | −0,0319 | 0,0069 | 0,010 |

$R^2 = 0{,}993$ ve modelin bütünü için F testinin p-value'su 0,00008. **Belirti:** model bütün olarak çok güçlü, ama m² ve oda tek tek "anlamsız". Oysa m² tek başına (yaşla birlikte) modelde olsa katsayısı 0,0378, standart hatası 0,0021: 18 kat standart hata, son derece kesin.

**İkinci belirti, kararsızlık:** 95 m²'lik evi veriden çıkarıp modeli yeniden kur. Oda katsayısı **0,376 → 0,094** (dörtte birine), m² katsayısı 0,0243 → 0,0339. Tek bir ev, "bir oda fiyatı ne kadar artırır?" sorusunun cevabını 4 kat değiştiriyor.

Multicollinearity:
- Katsayıları **yanlı yapmaz**, ama varyanslarını şişirir.
- Tahminleri bozmaz (değişkenler aynı birlikte hareket etmeye devam ettikçe).
- Katsayıların **işaretinin** ters dönmesine yol açabilir: "oda sayısı artınca fiyat düşüyor" gibi saçma sonuçlar.

## VIF

$$VIF_k = \frac{1}{1-R_k^2}$$

$R_k^2$: $k$. değişkenin diğer değişkenlerle regresyonundan gelen $R^2$. VIF = 1,9 ise katsayının varyansı, çoklu bağlantı olmasaydı olacağından %90 büyüktür.

| VIF | Yorum |
|---|---|
| 1 | İlişki yok |
| 1 – 5 | Orta |
| 5 – 10 | Yüksek |
| > 10 | Ciddi sorun |

Yüksek VIF her zaman sorun değildir: $x$ ile $x^2$ birlikteyse, 3+ seviyeli dummy'lerde veya yalnızca tahminle ilgileniyorsan genelde göz ardı edilebilir.

**Elle hesap (ev verisi):** m²'yi oda ve yaşla açıklayan bir regresyon kur. $R^2_{m^2} = 0{,}963$:

$$VIF_{m^2} = \frac{1}{1 - 0{,}963} = \frac{1}{0{,}037} = 27{,}1$$

| Değişken | $R_k^2$ | VIF | Yorum |
|---|---|---|---|
| m² | 0,963 | 27,1 | Ciddi |
| Oda | 0,965 | 28,5 | Ciddi |
| Yaş | 0,226 | 1,29 | Sorun yok |

**Standart hataya etkisi:** VIF varyansı çarpar, standart hata ise karekökü kadar büyür. $\sqrt{27{,}1} = 5{,}2$: m²'nin standart hatası, oda sayısı modelde olmasaydı olacağından yaklaşık 5 kat büyük. Güven aralığı 5 kat geniş.

**$x$ ve $x^2$ örneği:** $x = 1, 2, \dots, 10$ için $x$ ile $x^2$'nin korelasyonu 0,975, VIF yaklaşık 20. Ama $x$'i önce ortalamasından çıkarırsan ($x - 5{,}5$) korelasyon 0'a, VIF 1'e iner. Model aynı tahminleri verir; yalnızca katsayıların yorumu değişir. Bu yüzden polinom terimlerinde yüksek VIF genelde dert değildir.

<!-- sim -->

## En basit durum: iki değişken

Modelde yalnızca iki açıklayıcı değişken varsa, birini diğeriyle açıklayan regresyonun $R^2$'si ikisinin korelasyonunun karesidir: $R_k^2 = r^2$. Bu yüzden VIF doğrudan korelasyondan hesaplanır:

$$VIF = \frac{1}{1 - r^2}$$

- $r$: iki değişken arasındaki korelasyon.

**Elle hesap:** ev verisinde yaşı modelden çıkar, yalnızca m² ve oda kalsın. Korelasyon $r = 0{,}980$, $r^2 = 0{,}960$:

$$VIF = \frac{1}{1 - 0{,}960} = \frac{1}{0{,}040} \approx 25$$

Korelasyon ile VIF arasındaki ilişki doğrusal değildir; korelasyon 1'e yaklaştıkça VIF hızla patlar:

| Korelasyon $r$ | $r^2$ | VIF | Standart hata kaç kat? ($\sqrt{VIF}$) |
|---|---|---|---|
| 0,50 | 0,25 | 1,33 | 1,15 |
| 0,70 | 0,49 | 1,96 | 1,40 |
| 0,90 | 0,81 | 5,26 | 2,29 |
| 0,95 | 0,9025 | 10,3 | 3,20 |
| 0,99 | 0,9801 | 50,3 | 7,09 |

0,7'lik bir korelasyon göründüğü kadar korkutucu değildir (standart hata yalnızca %40 büyür). 0,95'in üstü ise ciddi bir sorundur.

## İkili korelasyon yetmez: gizli bağlantı

Üç ya da daha fazla değişken birlikte bir başkasını açıklayabilir. Bu durumda ikili korelasyonların hiçbiri yüksek görünmez, ama VIF yüksek çıkar.

**Örnek:** 6 hane için aylık kira, market ve fatura harcaması (bin TL) ile toplam harcama. Toplam başka bir sistemden yuvarlanarak geldiği için kalemlerin toplamından birkaç yüz lira farklı.

| Hane | Kira | Market | Fatura | Toplam |
|---|---|---|---|---|
| 1 | 5 | 4 | 2 | 11,3 |
| 2 | 7 | 3 | 3 | 12,8 |
| 3 | 6 | 6 | 2 | 14,1 |
| 4 | 9 | 5 | 1 | 14,7 |
| 5 | 8 | 7 | 3 | 18,2 |
| 6 | 10 | 4 | 2 | 15,9 |

Toplamın kalemlerle korelasyonu: kira 0,67, market 0,69, fatura 0,20. Hiçbiri 0,9'un yakınında değil; korelasyon tablosuna bakan biri sorun görmez. VIF'ler ise:

| Değişken | VIF |
|---|---|
| Kira | 140 |
| Market | 116 |
| Fatura | 31 |
| Toplam | 270 |

Çünkü toplam, üç kalemle birlikte neredeyse tam olarak açıklanır ($R^2 \approx 0{,}996$). Toplamı modelden çıkarınca kalan üç kalemin VIF'i 1,0 ile 1,05 arasına iner.

## Tam bağlantı: VIF sonsuz

Bir değişken diğerlerinin **tam** doğrusal birleşimiyse $R_k^2 = 1$ olur ve $VIF = 1/0$, yani sonsuzdur. Bu durumda model katsayıları tek bir şekilde hesaplanamaz: aynı tahmini veren sonsuz sayıda katsayı seti vardır.

En sık görülen örneği **dummy variable trap**'tir. Şehir değişkeninde üç seviye var: İstanbul, Ankara, İzmir. Üçü için de 0/1 sütunu oluşturup modele sabit terimle birlikte koyarsan, her satırda üç sütunun toplamı 1'dir ve bu, sabit terimin kendisidir. Çözüm: bir seviyeyi referans olarak dışarıda bırakmak (`pd.get_dummies(..., drop_first=True)`). Kalan iki dummy'nin katsayıları "referans şehre göre fark" olarak okunur.

Diğer tipik örnekler: hem "gelir", hem "harcama", hem de "tasarruf = gelir − harcama" sütununu koymak; aynı ölçümün hem cm hem inç halini koymak.

## Çözümler

| Çözüm | Ne yapar | Ev örneğinde |
|---|---|---|
| Birini çıkar | Bilgiyi tek değişkene bırakır | m² + yaş: m² katsayısı 0,0378, std hata 0,0021, $R^2$ = 0,990 |
| Birleştir | İki değişkenden tek bir "büyüklük" skoru yapar | Standartlaştırılmış m² ve odanın ortalaması: katsayı 1,23, std hata 0,056, $R^2$ = 0,993 |
| Ridge | Katsayılara ceza ekler, birbirine yaklaştırır | Standartlaştırılmış katsayılar α = 0'da m² 0,78 / oda 0,45; α = 1'de 0,60 / 0,56 |
| PCA | Değişkenleri ilişkisiz bileşenlere çevirir | "Birleştir"in genel hâli ([PCA](#pca)) |
| Daha fazla veri | Değişkenlerin ayrıştığı gözlemler ekler | Küçük ama çok odalı evler ne kadar çoksa o kadar iyi |
| Hiçbir şey yapma | Amaç yalnızca tahminse | Tahminler zaten iyi |

**Birini çıkarmanın bedeli:** çıkardığın değişkenin etkisi kalana yüklenir. m² katsayısı 0,0243'ten 0,0378'e çıktı, çünkü artık "m² ve onunla gelen ekstra odalar" etkisini taşıyor. Tahmin için sorun yok; "bir metrekarenin saf etkisi" diye yorumlamak yanlış olur ([Nedensellik](#nedensellik)).

## Python ile

```python
import pandas as pd, statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor

def vif_table(df):
    X = sm.add_constant(df)                     # sabit terim eklenmeli
    return pd.Series([variance_inflation_factor(X.values, i) for i in range(1, X.shape[1])],
                     index=df.columns).round(2)

ev = pd.DataFrame({'m2':  [60, 75, 80, 95, 110, 120, 140, 160],
                   'oda': [2, 3, 3, 3, 4, 4, 5, 6],
                   'yas': [30, 5, 22, 12, 8, 25, 3, 15]})
vif_table(ev)                                   # m2 27.1, oda 28.5, yas 1.29
vif_table(ev[['m2', 'oda']])                    # ikisi de ≈ 25.2  (= 1 / (1 - r²))

# Gizli bağlantı: ikili korelasyonlar orta, VIF çok yüksek
h = pd.DataFrame({'kira':   [5, 7, 6, 9, 8, 10],
                  'market': [4, 3, 6, 5, 7, 4],
                  'fatura': [2, 3, 2, 1, 3, 2],
                  'toplam': [11.3, 12.8, 14.1, 14.7, 18.2, 15.9]})
h.corr().round(2)['toplam']                     # 0.67, 0.69, 0.20
vif_table(h)                                    # ≈ 140, 116, 31, 270
vif_table(h.drop(columns='toplam'))             # ≈ 1.05, 1.00, 1.05

# Dummy variable trap'ten kaçınmak
sehir = pd.Series(['İstanbul', 'Ankara', 'İzmir', 'Ankara'])
pd.get_dummies(sehir, drop_first=True)          # 3 seviye için 2 sütun
```

## Sık yapılan hatalar

- **p-value'su büyük diye değişkeni hemen atmak.** Multicollinearity varsa iki değişken birlikte çok önemli olabilir, ama tek tek "anlamsız" görünür. *Nasıl fark edilir:* modelin F testi çok anlamlı, tek tek katsayılar anlamsız. *Çözüm:* önce VIF'e bak.
- **Yalnızca korelasyon tablosuna bakmak.** Üç değişkenin birlikte bir dördüncüyü açıklaması ikili korelasyonlarda görünmez. *Çözüm:* VIF hesapla.
- **Yüksek VIF'i her zaman düzeltmeye çalışmak.** $x$ ile $x^2$, etkileşim terimleri ve 3+ seviyeli dummy'ler doğal olarak yüksek VIF verir; model yalnızca tahmin içinse bu da önemsizdir. *Çözüm:* VIF'i katsayıları yorumlayacaksan dert et.
- **Değişkeni çıkarıp kalanın katsayısını "saf etki" sanmak.** Çıkarılan değişkenin etkisi kalan değişkene yüklenir. *Çözüm:* katsayıyı "m² ve onunla birlikte gelen her şeyin etkisi" diye oku.
- **Ağaç tabanlı modellerde VIF'e takılmak.** Random forest ya da gradient boosting'de katsayı yoktur; multicollinearity tahmini bozmaz, ama feature importance'ı benzer değişkenler arasında böler. *Çözüm:* importance'ı yorumlarken benzer değişkenleri grup olarak düşün.

## Kendini test et

<details><summary><b>1. Bir değişkenin diğerleriyle regresyonundan R² = 0,90 çıkıyor. VIF kaç ve standart hata kaç kat büyümüş?</b></summary>

$VIF = 1 / (1 - 0{,}90) = $ **10**. Standart hata $\sqrt{10} \approx$ **3,2 kat** büyük; güven aralığı da 3,2 kat geniş.
</details>

<details><summary><b>2. Modelde yalnızca iki değişken var ve korelasyonları 0,8. VIF kaç?</b></summary>

$r^2 = 0{,}64$, $VIF = 1 / 0{,}36 \approx$ **2,8**. Standart hata yaklaşık $\sqrt{2{,}8} = 1{,}67$ kat büyümüş. Dikkat edilmesi gereken ama ciddi olmayan bir düzey.
</details>

<details><summary><b>3. Korelasyon tablosunda hiçbir çift 0,7'yi geçmiyor, ama bir değişkenin VIF'i 40. Bu nasıl olabilir?</b></summary>

O değişken, diğer **birkaç** değişkenin birlikte oluşturduğu bir birleşimle neredeyse tam açıklanıyor (ör. toplam harcama ve kalemleri). İkili korelasyonlar bunu göremez; VIF her değişkeni diğerlerinin hepsiyle birlikte açıkladığı için görür.
</details>

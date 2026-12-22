## Bu konu neden var?

Bir regresyon kurduktan sonra iki soru gelir: **Model ne kadar iyi?** ve **Hangi değişkenler modelde kalmalı?** $R^2$ ilk soruya, AIC ve BIC ikinci soruya cevap vermeye çalışır. VIF ise sinsi bir sorunu ölçer: değişkenler birbirine çok benzediğinde model iyi tahmin ettiği hâlde katsayılar anlamsızlaşır.

> **Gerçek hayatta:** bir emlak sitesi ev fiyatını metrekare ve oda sayısıyla açıklayan bir model kuruyor. Model fiyatları çok iyi tahmin ediyor ($R^2 = 0{,}99$), ama raporda "oda sayısının etkisi anlamlı değil" yazıyor. Bir sonraki ay birkaç ev eklenince oda katsayısı dörtte birine iniyor. Sorun oda sayısının önemsiz olması değil; metrekare ile oda sayısının neredeyse aynı bilgiyi taşıması (**multicollinearity**).

## R² ve düzeltilmiş R²

$$R^2 = 1 - \frac{\sum (y_i-\hat{y}_i)^2}{\sum (y_i-\bar{y})^2} \qquad R^2_{adj} = 1-(1-R^2)\frac{n-1}{n-p-1}$$

Modelini "her zaman ortalamayı tahmin eden" modelle kıyaslar:

- $R^2 = 0$: ortalama model kadar iyi
- $R^2 < 0$: ortalama modelden kötü
- $R^2 = 1$: kusursuz

Değer aralığı $(-\infty, 1]$. Değişken ekledikçe $R^2$ düşmez, işe yaramayan değişkende bile. Bu yüzden düzeltilmiş $R^2$'ye bak. Yüksek $R^2$ tek başına iyi model demek değildir, artık grafiğini de incele.

**Sezgi:** $\sum (y - \bar y)^2$ (SST) "hiç model kurmasaydım, herkese ortalamayı söyleseydim ne kadar yanılırdım?" sorusunun cevabı. $\sum (y - \hat y)^2$ (SSE) ise modelle kalan hata. $R^2$, hatanın ne kadarını yok ettiğini söyler.

**Örnek:** [Doğrusal regresyon](#dogrusal-regresyon) sayfasındaki reklam-satış verisinde SST = 12.452, SSE = 864,7: $R^2 = 1 - 864{,}7 / 12.452 = 0{,}931$. $n = 7$, $p = 1$ olduğu için:

$$R^2_{adj} = 1 - (1 - 0{,}931) \cdot \frac{6}{5} = 0{,}917$$

**Anlamsız bir sütun eklemek:** veriye satışla hiç ilgisi olmayan $z = (2, 5, 3, 1, 4, 4, 2)$ sütununu ekleyelim.

| | Yalnız reklam | Reklam + z |
|---|---|---|
| SSE | 864,7 | 858,1 |
| $R^2$ | 0,9306 | 0,9311 (biraz **arttı**) |
| Düzeltilmiş $R^2$ | 0,9167 | 0,8966 (**düştü**) |
| z'nin p-value'su | | 0,87 |

$R^2$ arttı, çünkü en küçük kareler $z$'yi gürültünün küçük bir kısmını açıklamak için kullanabildi. Düzeltilmiş $R^2$ ise $\frac{n-1}{n-p-1}$ çarpanı $6/5$'ten $6/4$'e çıktığı için düştü: bir parametre harcadın, karşılığında neredeyse hiçbir şey almadın.

**Dikkat:** başka bir rastgele sütun, $(4, 1, 3, 2, 5, 3, 4)$, aynı veride düzeltilmiş $R^2$'yi 0,951'e **çıkarıyor** (p = 0,10). 7 gözlemle şans eseri işe yarıyor gibi görünen sütunlar bulmak kolay. Düzeltilmiş $R^2$ bir düzeltmedir, garanti değildir; asıl test modelin görmediği veridir ([Cross-validation](#capraz-dogrulama)).

**$R^2$ ne zaman negatif olur?** Eğitim verisinde OLS için olmaz (sabit terim varsa). Test verisinde ise olabilir: gerçek değerler $(10, 20, 30)$, tahminler $(30, 10, 20)$ olsun. SSE $= 400 + 100 + 100 = 600$, SST $= 100 + 0 + 100 = 200$, $R^2 = 1 - 600/200 = -2$. Herkese 20 demek bu modelden iyi olurdu.

<!-- sim:r2lab -->

## AIC ve BIC

$$AIC = 2k - 2\ln(\hat{L}) \qquad BIC = k\ln(n) - 2\ln(\hat{L})$$

- $k$: modeldeki parametre sayısı; $n$: gözlem sayısı.
- $\hat L$: modelin en iyi parametrelerle ulaştığı likelihood (veriyi ne kadar iyi açıkladığı). $-2\ln\hat L$ küçüldükçe uyum artar.
- $2k$ ve $k\ln(n)$: karmaşıklık cezası. Küçük AIC/BIC daha iyi modeldir.

Normal hatalı regresyonda: $AIC = n\ln(SSE/n) + 2k$ (sabitler hariç).

İkisi de uyumu ödüllendirir, parametre sayısını cezalandırır. **Düşük olan seçilir.** BIC, $n \ge 8$ olduğunda daha ağır ceza verir ve daha sade modelleri tercih eder. Değerler yalnızca aynı veri üzerindeki modeller arasında kıyaslanır.

**Sezgi:** $-2\ln\hat L$ "model veriyi ne kadar iyi açıklıyor" kısmı; her parametre için bir **fiyat** ödüyorsun. AIC'de fiyat 2, BIC'de $\ln n$ (n = 100 için 4,6). Yeni bir değişken ancak uyumu fiyatından fazla iyileştirirse modele girer.

**Örnek (aynı veri, $k$ = sabit dahil parametre sayısı):**

| | Yalnız reklam ($k = 2$) | Reklam + z ($k = 3$) |
|---|---|---|
| $n \ln(SSE/n)$ | $7 \ln(864{,}7/7) = 33{,}72$ | $7 \ln(858{,}1/7) = 33{,}66$ |
| AIC (+ 2k) | **37,72** | 39,66 |
| BIC (+ k ln 7) | **37,61** | 39,50 |

$z$ uyumu yalnızca 0,05 iyileştirdi ama 2 (AIC) ya da 1,95 (BIC) fiyatı var: ikisi de yalnız reklam modelini seçiyor. statsmodels'taki `m.aic` sabitleri de eklediği için 57,58 ve 59,53 gibi farklı sayılar verir; **farklar aynıdır** (1,94).

**Farkı nasıl okumalı?** Mutlak değerin anlamı yok; en iyi modele göre fark ($\Delta$) önemli. Yaygın kural: $\Delta < 2$ modeller pratikte denk, $4$-$7$ arası belirgin şekilde daha zayıf, $> 10$ neredeyse hiç destek yok.

**Küçük örnekte AICc:** parametre sayısı $n$'ye yaklaşınca AIC'nin cezası yetersiz kalır. Düzeltilmiş versiyon:

$$AICc = AIC + \frac{2k(k+1)}{n - k - 1}$$

- $k$: parametre sayısı; $n$: gözlem sayısı. $n$ büyüdükçe ek terim sıfıra iner ve AICc, AIC'ye eşit olur.

Örnekte $n = 7$ için AICc 40,72'ye karşı 47,66: fark 1,94'ten 6,95'e çıkıyor. Kabaca $n / k < 40$ ise AICc kullan.

**AIC mi BIC mi?** AIC tahmin performansını hedefler, gerektiğinde biraz fazla değişken almayı göze alır. BIC "gerçek modeli" bulmayı hedefler, büyük $n$'de daha sade model seçer. İkisi farklı model seçerse bu, aradaki değişkenlerin sınırda olduğunu söyler; cross-validation ile karar ver.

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

## Python

```python
import pandas as pd, statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor

d = pd.DataFrame({'m2':   [60, 75, 80, 95, 110, 120, 140, 160],
                  'oda':  [2, 3, 3, 3, 4, 4, 5, 6],
                  'yas':  [30, 5, 22, 12, 8, 25, 3, 15],
                  'fiyat':[2.1, 3.4, 2.9, 3.6, 4.6, 4.2, 6.0, 6.3]})

X = sm.add_constant(d[['m2', 'oda', 'yas']])
pd.Series([variance_inflation_factor(X.values, i) for i in range(1, X.shape[1])],
          index=X.columns[1:]).round(2)       # m2 27.1, oda 28.5, yas 1.29

m = sm.OLS(d.fiyat, X).fit()
m.rsquared, m.rsquared_adj, m.aic, m.bic     # aic/bic statsmodels sabitleriyle

# İki modeli karşılaştır: düşük AIC/BIC
m2 = sm.OLS(d.fiyat, sm.add_constant(d[['m2', 'yas']])).fit()
pd.DataFrame({'AIC': [m.aic, m2.aic], 'BIC': [m.bic, m2.bic],
              'adjR2': [m.rsquared_adj, m2.rsquared_adj]}, index=['m2+oda+yas', 'm2+yas'])

# Ridge (önce standartlaştır)
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge
Z = StandardScaler().fit_transform(d[['m2', 'oda', 'yas']])
Ridge(alpha=1).fit(Z, d.fiyat).coef_          # [0.60, 0.56, -0.28]
```

## Sık yapılan hatalar

- **Yüksek $R^2$'yi iyi model sanmak:** artık grafiği eğri olabilir, test verisinde çökebilir.
- **Farklı $y$'li modellerin $R^2$'sini veya AIC'sini kıyaslamak:** $y$ ile $\log y$ modelinin AIC'leri doğrudan kıyaslanmaz; farklı veri üzerindeki AIC'ler de.
- **p-value'su büyük diye değişkeni hemen atmak:** multicollinearity varsa önce VIF'e bak; iki değişken birlikte çok önemli olabilir.
- **Yüksek VIF'i her zaman düzeltmeye çalışmak:** polinom, dummy veya saf tahmin işlerinde gerek yok.
- **VIF'i yalnızca ikili korelasyondan okumak:** üç değişkenin birlikte bir dördüncüyü açıklaması (örneğin harcama kalemleri ve toplam harcama) ikili korelasyonlarda görünmeyebilir; VIF bunu yakalar.

## Kendini dene

<details><summary><b>1. n = 50, p = 4 bir modelde R² = 0,80. Düzeltilmiş R² kaç?</b></summary>

$R^2_{adj} = 1 - 0{,}20 \cdot \frac{49}{45} = 1 - 0{,}2178 = $ **0,782**.
</details>

<details><summary><b>2. Bir değişkenin diğerleriyle regresyonundan R² = 0,90 çıkıyor. VIF kaç ve standart hata kaç kat büyümüş?</b></summary>

$VIF = 1 / (1 - 0{,}90) = $ **10**. Standart hata $\sqrt{10} \approx$ **3,2 kat** büyük.
</details>

<details><summary><b>3. Model A: AIC = 1.204, BIC = 1.230. Model B (2 değişken fazla): AIC = 1.199, BIC = 1.234. Hangisi seçilir?</b></summary>

AIC B'yi (5 düşük), BIC A'yı (4 düşük) seçiyor. Eklenen iki değişken sınırda: uyumu biraz artırıyor ama BIC'in ağır cezasını karşılamıyor. Amaç tahminse cross-validation ile karar ver; amaç sade ve yorumlanabilir modelse A.
</details>

<details><summary><b>4. Bir modelin F testi p < 0,001 veriyor ama hiçbir katsayı tek başına anlamlı değil. En olası açıklama?</b></summary>

**Multicollinearity.** Değişkenler birlikte y'yi açıklıyor ama birbirine çok benzedikleri için model katkıyı aralarında paylaştıramıyor; her birinin standart hatası şişiyor. VIF'lere bak.
</details>

<details><summary><b>5. Test setinde R² = −0,3 çıktı. Ne demek?</b></summary>

Model test verisinde, herkese test ortalamasını söyleyen basit tahminden **daha kötü**: hatası ortalama modelinkinden %30 fazla. Genelde ciddi overfitting ya da eğitim ile test arasında dağılım farkı işaretidir.
</details>

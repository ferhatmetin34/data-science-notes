## Bu konu neden var?

Bir müşteri tablosunda yaş 18 ile 80 arasında, aylık gelir 5.000 ile 500.000 TL arasında, sahip olunan ürün sayısı 0 ile 8 arasında. Bir model bu üç sayıyı yan yana koyduğunda, büyüklükleri **anlamlarından bağımsız olarak** sonucu etkileyebilir: gelirdeki 1.000 TL'lik bir fark, yaştaki 30 yıllık bir farktan "daha büyük" görünür. Ölçekleme bu sayıları ortak bir ölçeğe getirir.

İkinci sorun **şekil**: gelir, işlem tutarı, süre gibi değişkenler genelde sağa çarpıktır. Çoğu müşteri düşük değerlerde toplanır, az sayıda müşteri çok uzakta durur. Lineer modeller, ortalamaya dayalı istatistikler ve mesafe tabanlı modeller bu uzun kuyruktan çok etkilenir. **Dönüşümler** (log, Box-Cox, Yeo-Johnson) dağılımın şeklini değiştirir.

> **Gerçek hayatta:** Ekonomide gelir ve fiyat neredeyse her zaman log ile modellenir. Bunun nedeni sadece çarpıklık değil: insanların gelir farkını **oransal** algılaması. 5.000 TL'lik bir zam, 20.000 TL kazanan için büyük, 500.000 TL kazanan için önemsizdir. Log, bu oransal farkları eşit mesafelere çevirir: 20.000'den 40.000'e çıkmak ile 250.000'den 500.000'e çıkmak log ölçeğinde aynı uzunluktadır.

## Çözümlü örnek: ölçeklemesiz mesafe

Üç müşteri:

| | Yaş | Gelir (TL) |
|---|---|---|
| A | 30 | 20.000 |
| B | 60 | 20.500 |
| C | 31 | 25.000 |

Sezgimiz: C, A'ya çok benziyor (bir yaş fark, biraz daha yüksek gelir); B ise 30 yaş büyük. Ama Euclidean mesafeyle:

- A-B: $\sqrt{30^2 + 500^2} = \sqrt{900 + 250.000} = $ **500,9**
- A-C: $\sqrt{1^2 + 5.000^2} = $ **5.000,0**

Ham değerlere göre B, A'ya **10 kat daha yakın**. Yaş farkı neredeyse hiç önemsenmiyor, çünkü gelirin birimi (TL) yaşın birimine (yıl) göre çok küçük ve sayıları çok büyük.

**Standartlaştırma** ile (veri setinde yaşın standart sapması 12 yıl, gelirinki 8.000 TL olsun), her farkı kendi standart sapmasına bölelim:

- A-B: yaş farkı $30/12 = 2{,}5$, gelir farkı $500/8.000 = 0{,}06$ → $\sqrt{2{,}5^2 + 0{,}06^2} = $ **2,50**
- A-C: yaş farkı $1/12 = 0{,}08$, gelir farkı $5.000/8.000 = 0{,}63$ → $\sqrt{0{,}08^2 + 0{,}63^2} = $ **0,63**

Artık C en yakın komşu. Ölçekleme, "bir birimlik fark" yerine "**tipik bir farka göre ne kadar fark**" sorusunu sorar.

## Ölçekleme yöntemleri

$$x_{\text{minmax}} = \frac{x-x_{\min}}{x_{\max}-x_{\min}} \qquad x_{\text{std}} = \frac{x-\mu}{\sigma} \qquad x_{\text{robust}} = \frac{x - \text{median}}{Q_3 - Q_1}$$

- $x$: ölçeklenecek değer; $x_{\min}$, $x_{\max}$: sütundaki en küçük ve en büyük değer.
- $\mu$: sütunun ortalaması; $\sigma$: standart sapması.
- $\text{median}$: ortanca değer; $Q_1$, $Q_3$: birinci ve üçüncü çeyrek (verinin %25'i ve %75'i bu değerlerin altında). $Q_3 - Q_1$ = IQR.

Aynı 5 değer üzerinde: $10,\ 20,\ 30,\ 40,\ 1.000$ (son değer aykırı).

| Yöntem | Formül | 10 | 20 | 30 | 40 | 1.000 |
|---|---|---|---|---|---|---|
| **Min-max** | min = 10, aralık = 990 | 0 | 0,010 | 0,020 | 0,030 | 1 |
| **Standardization** | $\mu = 220$, $\sigma = 390{,}1$ | −0,54 | −0,51 | −0,49 | −0,46 | 2,00 |
| **Robust** | median = 30, IQR = 20 | −1,0 | −0,5 | 0 | 0,5 | 48,5 |

Okuma:
- **Min-max** aykırı değeri 1'e koydu ve diğer dört değeri 0-0,03 arasına **sıkıştırdı**: aralarındaki farklar neredeyse kayboldu.
- **Standardization**'da da ortalama ve standart sapma aykırı değerden etkilendi; ilk dört değer −0,54 ile −0,46 arasında birbirine yapıştı.
- **Robust scaler** median ve IQR kullandığı için ilk dört değer −1 ile 0,5 arasına anlamlı biçimde yayıldı; aykırı değer 48,5'te açıkça ayrı duruyor.

| Yöntem | Ne zaman |
|---|---|
| **StandardScaler** | Varsayılan seçim: lineer modeller, lojistik regression, SVM, PCA, sinir ağları |
| **MinMaxScaler** | Sınırlı bir aralık gerektiğinde: görüntü pikselleri (0-255 → 0-1), bazı sinir ağı girdileri. Aykırı değer yoksa |
| **RobustScaler** | Aykırı değerler var ve silinmeyecek |
| **MaxAbsScaler** | Sparse veri (TF-IDF gibi): sıfırları bozmadan $x / \max\lvert x\rvert$ |
| **Normalizer** | **Satır** bazında: her örneği uzunluğu 1 olan bir vektöre çevirir. Metin vektörlerinde cosine benzerliği için. Diğerlerinden farklı olarak kolonlara değil satırlara uygulanır |

### Hangi modellerin ölçeklemeye ihtiyacı var?

| Model grubu | Gerekli mi? | Neden |
|---|---|---|
| Gradient descent kullananlar (lineer regression, lojistik regression, sinir ağları) | Evet | Ölçekler çok farklıysa loss yüzeyi çok uzamış bir vadi olur, gradient descent zikzak yapar ve yavaş yakınsar |
| Mesafe kullananlar (kNN, K-Means, SVM, DBSCAN) | Evet | Büyük ölçekli değişken mesafeyi domine eder (yukarıdaki örnek) |
| L1/L2 cezalı modeller (Ridge, Lasso) | Evet | Ceza, katsayının büyüklüğüne bakar; katsayının büyüklüğü de feature'ın birimine bağlıdır |
| PCA | Evet | Varyansı en büyük yönleri bulur; ölçeği büyük olan değişken varyansı domine eder |
| Ağaç tabanlılar (decision tree, random forest, gradient boosting) | Hayır | Split sadece sıralamaya bakar: "gelir < 30.000" ile "gelir_std < −0,2" aynı müşterileri ayırır |

**Gradient descent örneği:** yaş (ortalama ~40) ve TL cinsinden gelir (ortalama ~30.000) ile bir lineer regression. Loss'un eğriliği her yönde feature'ın karesiyle orantılıdır: yaş yönünde ~$40^2 = 1.600$, gelir yönünde ~$30.000^2 = 9 \times 10^8$. Oran (condition number) yarım milyonun üstünde. Learning rate, en dik yönde patlamamak için çok küçük seçilmek zorunda; o zaman yaş katsayısı neredeyse hiç hareket etmez. Standartlaştırınca iki yönün eğriliği de ~1 olur ve aynı learning rate ikisinde de işe yarar (bkz. [Optimizasyon](#optimizasyon), condition number).

**Regularization örneği:** Ridge, $\lambda \sum \beta_j^2$ ile cezalandırır. Gelir TL cinsindeyse katsayısı belki 0,002; bin TL cinsindeyse 2. Aynı bilgi, ama ilk durumda ceza $0{,}002^2 = 0{,}000004$, ikincisinde $4$: bir milyon kat fark. Ölçeklemeden Ridge, hangi feature'ı ne kadar küçülteceğine birimlere göre karar verir.

## Dönüşümler: dağılımın şeklini değiştirmek

Ölçekleme **konumu ve yayılımı** değiştirir, şekli değiştirmez: standartlaştırılmış çarpık bir dağılım hâlâ çarpıktır. Şekli değiştirmek için doğrusal olmayan bir dönüşüm gerekir.

### Log

$$x' = \log(x) \quad \text{ya da sıfır varsa} \quad x' = \log(1 + x)$$

- $x$: ham değer; $x'$: dönüştürülmüş değer. $\log(1 + x)$, 0'ın logaritması tanımsız olduğu için kullanılır: $x = 0$ iken sonuç 0 olur.

**Örnek:** 1, 10, 100, 1.000 → $\log_{10}$: 0, 1, 2, 3. Ham veride son değer ilk üçün toplamından 9 kat büyükken, log ölçeğinde değerler eşit aralıklı. Log **çarpımsal** farkları **toplamsal** farka çevirir.

**Yorum avantajı:** log-log bir regression'da katsayı **esneklik**tir. $\log(\text{satış}) = a + b \log(\text{fiyat})$ ve $b = -1{,}5$ ise: fiyat %1 artarsa satış yaklaşık %1,5 düşer. Sadece hedef log'lu ise ($\log y = a + b x$), $x$'teki bir birim artış $y$'yi yaklaşık $100 \cdot b$ yüzde değiştirir.

### Box-Cox ve Yeo-Johnson

Log, bir dönüşüm ailesinin özel bir durumu. **Box-Cox**:

$$x^{(\lambda)} = \begin{cases} \dfrac{x^\lambda - 1}{\lambda} & \lambda \neq 0 \\[4pt] \log x & \lambda = 0 \end{cases}$$

- $x$: pozitif bir değer; $x^{(\lambda)}$: dönüştürülmüş değer.
- $\lambda$: dönüşümün gücünü ayarlayan parametre. Veriden, sonuç normal dağılıma en çok benzeyecek şekilde seçilir.

| $\lambda$ | Dönüşüm |
|---|---|
| 1 | Dönüşüm yok (sadece kaydırma) |
| 0,5 | Karekök |
| 0 | Log |
| −1 | $1/x$ |

$\lambda$, veriyi **en çok normal dağılıma benzetecek** şekilde maximum likelihood ile seçilir. Box-Cox sadece **pozitif** değerlerle çalışır. **Yeo-Johnson** aynı fikri sıfır ve negatif değerlere genişletir (pozitif değerler için $x + 1$ üzerinde Box-Cox gibi davranır).

### Quantile transformer

Her değeri sırasına çevirip sonra normal (ya da uniform) dağılımın o sıradaki değerine eşler. Sonuç her zaman tam bir normal dağılımdır ve aykırı değerlerden etkilenmez. Bedeli: değerler arasındaki **mesafe bilgisi kaybolur** (sadece sıra kalır), ve train aralığının dışındaki yeni değerler sınıra yapışır.

### Hedef değişkeni dönüştürmek ve geri çevirme tuzağı

Ev fiyatı, harcama tutarı gibi sağa çarpık bir hedefte genelde $\log y$ üzerinde model kurulur. Tahmini geri çevirirken $e^{\widehat{\log y}}$ almak **ortalamayı değil median'ı** tahmin eder ve ortalamayı sistematik olarak düşük tahmin eder.

**Örnek:** log ölçeğinde residual'ların standart sapması $\sigma = 0{,}8$ olsun. Düzeltme çarpanı $e^{\sigma^2/2} = e^{0{,}32} = $ **1,38**. Yani düzeltme yapılmazsa toplam harcama tahmini (örneğin bütçe planlaması için bütün müşterilerin toplamı) yaklaşık %28 eksik kalır ($1 - 1/1{,}38$). Toplamlar önemliyse düzeltme çarpanı (ya da Duan'ın smearing tahmincisi) kullanılır. sklearn'de `TransformedTargetRegressor` dönüşümü ve geri dönüşümü otomatik yapar (düzeltme çarpanını sen eklemelisin).

## Simülasyonlar

**1. Ölçekleme ve kNN:** ölçeklemesiz mesafede gelir her şeyi belirliyor ve en yakın komşular yatay bir şerit oluşturuyor. Ölçeklemeyi değiştirince komşular hem yaşça hem gelirce yakın olanlara dönüşüyor. Çok yüksek gelirli birkaç müşteri ekleyip min-max ile robust scaler'ı karşılaştır.

<!-- sim -->

**2. Dönüşümler:** çarpık bir harcama değişkenini log, karekök, Box-Cox, Yeo-Johnson ve quantile ile dönüştür. Sıfır değerler ekleyince hangi dönüşümlerin çalışmadığına bak.

<!-- sim:skewlab -->

## Altın kural: ölçekleme parametreleri sadece train'den

Ortalama, standart sapma, min, max, median, IQR, Box-Cox'un $\lambda$'sı: hepsi **train setinden** öğrenilir ve test setine, canlı veriye **aynen** uygulanır. Test setini kendi ortalamasıyla standartlaştırmak test bilgisini kullanmak demektir (bkz. [Data leakage](#leakage)). Pratikte scaler'ı bir `Pipeline`'ın içine koymak, cross-validation'da da her fold'un kendi train kısmından öğrenmesini garanti eder.

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Ölçeklemeden kNN / K-Means | Kümeler ya da komşular tek bir değişkene göre oluşuyor | StandardScaler ya da RobustScaler |
| Min-max + aykırı değer | Değerlerin çoğu 0'a yakın sıkışmış | RobustScaler, ya da önce winsorize |
| Test setini kendi istatistiğiyle ölçeklemek | CV skoru canlıdan iyi | Pipeline, fit sadece train'de |
| log(0) | `-inf` değerler, model hatası | log1p, Yeo-Johnson, ya da sıfırı ayrı bir 0/1 feature yapmak |
| Log hedefin tahmini geri çevrilince toplamlar düşük | Toplam tahminler sistematik olarak eksik | $e^{\sigma^2/2}$ düzeltmesi ya da smearing |
| One-hot kolonları ölçeklemek | Sparse matris yoğunlaşıyor, yorum zorlaşıyor | Sadece numerik kolonları ölçekle (ColumnTransformer) |
| Ağaç modeline gereksiz dönüşüm | Fark yok, ama pipeline karmaşıklaştı | Ağaç modellerinde ölçekleme gerekmez |

## ML'de nerede karşına çıkar

- **Her lineer model ve sinir ağı:** standardization neredeyse her zaman ilk adımdır.
- **Kümeleme:** K-Means ve DBSCAN ile müşteri segmentasyonunda ölçekleme, segmentleri tamamen değiştirir.
- **Finansal feature'lar:** gelir, bakiye, işlem tutarı için log ya da log1p standarttır.
- **Görüntü:** piksel değerleri 0-255'ten 0-1'e (min-max) ya da kanal bazında standartlaştırılır.
- **Metin:** TF-IDF vektörleri satır bazında normalize edilir (L2 normalizer), cosine benzerliği için.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.preprocessing import (StandardScaler, MinMaxScaler, RobustScaler,
                                   PowerTransformer, QuantileTransformer, FunctionTransformer)
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.pipeline import Pipeline
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import Ridge

x = np.array([[10], [20], [30], [40], [1000]])
MinMaxScaler().fit_transform(x).ravel()      # [0, .01, .02, .03, 1]
StandardScaler().fit_transform(x).ravel()    # [-.54, -.51, -.49, -.46, 2.0]
RobustScaler().fit_transform(x).ravel()      # [-1, -.5, 0, .5, 48.5]

# Kolona göre farklı işlem: çarpıklara log1p + standard, diğerlerine sadece standard
skewed = ["gelir", "bakiye", "tutar"]; normal = ["yas", "urun_sayisi"]
pre = ColumnTransformer([
    ("skew", Pipeline([("log", FunctionTransformer(np.log1p)), ("sc", StandardScaler())]), skewed),
    ("num", StandardScaler(), normal),
], remainder="passthrough")
model = Pipeline([("pre", pre), ("knn", KNeighborsClassifier(n_neighbors=7))])
model.fit(X_train, y_train)                 # bütün parametreler sadece train'den

# Box-Cox (pozitif) ve Yeo-Johnson (her değer); lambda'lar train'den
pt = PowerTransformer(method="yeo-johnson")  # standardize=True varsayılan
pt.fit(X_train[skewed]); pt.lambdas_

QuantileTransformer(output_distribution="normal", n_quantiles=1000).fit_transform(X_train[skewed])

# Log hedef: tahmin otomatik geri çevrilir (median tahmini!)
reg = TransformedTargetRegressor(regressor=Ridge(), func=np.log1p, inverse_func=np.expm1)
reg.fit(X_train, y_train)
# Ortalama/toplam gerekiyorsa: resid = np.log1p(y_val) - np.log1p(reg.predict(X_val))
# pred_mean = reg.predict(X_new) * np.exp(resid.var() / 2)
```

## Sık yapılan hatalar

- **Ağaç modellerinden önce ölçeklemenin şart olduğunu sanmak:** zarar vermez ama gerekmez.
- **Ölçeklemeyi split'ten önce bütün veride yapmak:** leakage.
- **Aykırılı veride min-max:** değerlerin çoğu tek bir noktaya sıkışır.
- **log(0):** sıfır içeren veride log yerine log1p ya da Yeo-Johnson.
- **Log hedefin tahminini düzeltmeden geri çevirmek:** median'ı tahmin edersin, ortalamayı değil.
- **Ölçeklemenin şekli değiştirdiğini sanmak:** standartlaştırılmış çarpık veri hâlâ çarpıktır.

## Kendini test et

<details><summary><b>1. Yaş: 20, 30, 40, 50, 60. Min-max ve standardization (popülasyon standart sapması, $\sigma = 14{,}14$) ile 30'un ölçeklenmiş değeri nedir?</b></summary>

Min-max: $(30 - 20)/(60 - 20) = $ **0,25**. Standardization: ortalama 40, $(30 - 40)/14{,}14 = $ **−0,71**.
</details>

<details><summary><b>2. Bir K-Means modeli müşterileri "yaş" ve "yıllık gelir (TL)" ile kümeledi. Kümelerin hepsi gelir aralıklarına göre ayrılmış, yaşın hiçbir etkisi yok gibi. Neden?</b></summary>

K-Means Euclidean mesafe kullanır. Gelir on binlerce TL, yaş onlarca yıl oynadığı için mesafeyi neredeyse tamamen gelir belirliyor. İki değişkeni de standartlaştır (aykırı gelir varsa RobustScaler ya da önce log), sonra yeniden kümele.
</details>

<details><summary><b>3. Box-Cox, bir değişken için $\lambda = 0{,}02$ buldu. Bu ne anlama gelir? Pratikte ne yaparsın?</b></summary>

$\lambda \approx 0$, dönüşümün neredeyse tam olarak **log** olduğu anlamına gelir: değişken yaklaşık lognormal. Pratikte doğrudan log (ya da sıfır varsa log1p) kullanmak hem yorumu kolaylaştırır hem de neredeyse aynı sonucu verir.
</details>

<details><summary><b>4. Bir ev fiyatı modeli log fiyat üzerinde eğitildi, residual'ların log ölçeğindeki standart sapması 0,5. Model bir evin log fiyatı için 15 tahmin ediyor. Median ve ortalama fiyat tahmini nedir?</b></summary>

Median tahmini: $e^{15} \approx 3{,}27$ milyon. Ortalama tahmini: $e^{15} \times e^{0{,}5^2/2} = 3{,}27 \times e^{0{,}125} = 3{,}27 \times 1{,}133 \approx $ **3,71 milyon**. Tek bir ev için median genelde daha iyi bir "tipik" tahmindir; ama bir portföyün toplam değeri isteniyorsa ortalamayı (düzeltilmiş tahmini) kullanmak gerekir.
</details>

<details><summary><b>5. Bir ekip test setini kendi ortalaması ve standart sapmasıyla standartlaştırıyor: "Böylece test de ortalaması 0, standart sapması 1 olur." Ne söylersin?</b></summary>

Bu yanlış. Model, train setinin ölçeğinde öğrendi: "standartlaştırılmış gelir 1" demek, "train ortalamasının bir standart sapma üstü" demek. Test ve canlı veri **train'in** ortalaması ve standart sapmasıyla dönüştürülmelidir. Kendi istatistiğiyle ölçeklemek hem leakage'dır (test bilgisi kullanılıyor), hem de canlıda tek tek gelen müşteriler için imkânsızdır (tek bir müşterinin standart sapması yoktur). Ayrıca test dağılımı kaymışsa bu kayma gizlenir.
</details>

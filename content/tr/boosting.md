## Bu konu neden var?

Bir sınava hazırlanan öğrenciyi düşünelim. İlk deneme sınavından sonra bütün konuları baştan çalışmak yerine, sadece yanlış yaptığı sorulara odaklanır. İkinci denemede hâlâ yanlış yaptıklarına, üçüncüde ise geriye kalan inatçı hatalara çalışır. Her tur, bir öncekinin bıraktığı eksikleri kapatır. **Boosting** de böyle çalışır: modelleri birbirinin ardından, her biri bir öncekinin hatalarını düzeltecek şekilde eğitir ve sonunda hepsini toplar.

Bu, [bagging](#bagging) ve random forest'tan çok farklı bir fikirdir. Bagging'de ağaçlar birbirinden habersiz, paralel olarak eğitilir ve ortalamaları alınır; amaç tek tek ağaçların rastgele hatalarını (varyansı) azaltmaktır. Boosting'de ise her ağaç ötekilerin ne yaptığını bilir ve sistematik hataları (bias) adım adım giderir. Bu yüzden boosting genellikle çok sığ, tek başına zayıf ağaçlarla (**weak learner**, zayıf öğrenici) başlar ve onları güçlü bir modele dönüştürür.

| | Bagging | Boosting |
|---|---|---|
| Ağaçlar | Paralel, bağımsız | Sıralı, öncekinin hatasını düzeltir |
| Azalttığı | Varyans | Bias (ve varyans) |
| Temel öğrenici | Derin ağaç | Sığ ağaç |
| Fazla ağaç | Overfit riski düşük | Overfit olabilir, early stopping gerekir |
| Örnek | Random Forest | AdaBoost, GBM, XGBoost, LightGBM |

![Boosting](gorseller/12_boosting.png)

> **Gerçek hayatta:** gradient boosting, tablo şeklindeki verilerde (müşteri kayıtları, işlem verileri, sensör özetleri) en güçlü yöntemlerden biridir; kredi riski skorlamasından talep tahminine, tıklama tahmininden sigorta hasar tahminine kadar birçok üretim sisteminin arkasında bir boosting modeli vardır. Kaggle gibi yarışmalarda tablo verisinde kazanan çözümlerin büyük kısmı XGBoost, LightGBM veya CatBoost kullanır.

**Kısaca:** boosting, zayıf modelleri sırayla eğitip her birinin öncekilerin hatalarını düzeltmesini sağlar ve hepsini toplayarak güçlü bir model kurar; bagging varyansı, boosting ise öncelikle bias'ı azaltır.

## Gradient boosting adım adım: artıklara ağaç kurmak

Fikri en kolay, karesel hatalı regresyonda görürüz. Model bir başlangıç tahminiyle başlar; sonra her adımda, şimdiye kadarki modelin **artıklarını** (gerçek değer eksi tahmin) tahmin eden küçük bir ağaç kurar ve bu ağacın tahmininin küçük bir kısmını modele ekler. Bu sayfadaki notasyonla:

$$r_i = y_i - F_{m-1}(x_i), \qquad F_m(x) = F_{m-1}(x) + \eta\, h_m(x)$$

**Terimler:**
- $F_{m-1}(x)$: $m-1$ ağaçtan sonraki modelin, özellikleri $x$ olan bir gözlem için tahmini. $F_0$ başlangıç tahminidir; karesel hatada bütün hedeflerin ortalaması.
- $r_i$: gözlem $i$'nin **artığı** (residual): gerçek değer $y_i$ ile mevcut tahmin arasındaki fark. Pozitifse model az tahmin etmiş, negatifse fazla.
- $h_m(x)$: $m$. adımda artıkları tahmin etmek üzere kurulan küçük regresyon ağacı. Her yaprağın değeri, o yaprağa düşen artıkların ortalamasıdır.
- $\eta$ (eta): **learning rate** (öğrenme oranı), 0 ile 1 arasında. Her ağacın düzeltmesinin ne kadarının modele ekleneceğini belirler; 0,1 ise düzeltmenin onda biri eklenir.
- $m$: ağaç sayısı, yani adım numarası; toplam ağaç sayısı $M$ bir hiperparametredir.

**El örneği: ev fiyatları.** Altı evin metrekaresi ve fiyatı (bin TL) şöyle olsun: 90 m² 480, 160 m² 1.090, 70 m² 350, 180 m² 1.310, 80 m² 400, 100 m² 500.

Altı evi metrekareye göre sıralayıp her adımı tabloda izleyelim. Başlangıç tahmini bütün fiyatların ortalamasıdır: $F_0 = (350 + 400 + 480 + 500 + 1090 + 1310)/6 \approx 688{,}3$. Bu tahminin karesel hata toplamı (SSE) 824.283'tür.

**İlk ağaç.** Önce her evin artığı hesaplanır ($r_1 = y - F_0$). Derinliği 2 olan bir ağaç bu artıklara kurulur: önce 130 m²'den, sonra küçüklerde 85 m²'den, büyüklerde 170 m²'den böler. Her yaprağın değeri, o yaprağa düşen artıkların ortalamasıdır; örneğin 85 m² ve altı için $(-338{,}3 - 288{,}3)/2 = -313{,}3$. Sonra her eve ağacın değerinin onda biri eklenir ($\eta = 0{,}1$).

| m² | Fiyat $y$ | $F_0$ | Artık $r_1$ | Yaprak | Ağacın değeri $h_1$ | $F_1 = F_0 + 0{,}1 \cdot h_1$ | Yeni artık $r_2$ |
|---|---|---|---|---|---|---|---|
| 70 | 350 | 688,3 | −338,3 | ≤ 85 | −313,3 | 657,0 | −307,0 |
| 80 | 400 | 688,3 | −288,3 | ≤ 85 | −313,3 | 657,0 | −257,0 |
| 90 | 480 | 688,3 | −208,3 | 85–130 | −198,3 | 668,5 | −188,5 |
| 100 | 500 | 688,3 | −188,3 | 85–130 | −198,3 | 668,5 | −168,5 |
| 160 | 1.090 | 688,3 | 401,7 | 130–170 | 401,7 | 728,5 | 361,5 |
| 180 | 1.310 | 688,3 | 621,7 | > 170 | 621,7 | 750,5 | 559,5 |

Bütün artıklar sıfıra doğru küçüldü: 70 m²'lik evin artığı −338,3'ten −307,0'a indi. SSE 824.283'ten 667.945'e düştü. (Elle yuvarlanmış hesapta 657,0 yerine 656,7 çıkabilir; fark $F_0$'ın 688'e yuvarlanmasından gelir.)

**Üç ağaç.** Aynı işlem yeni artıklarla tekrarlanır. Ağaçların bölme noktaları aynı kalır, sadece yaprak değerleri küçülür. Her sütun bir ağaç daha eklenmiş modeldir:

| m² | Fiyat $y$ | $F_0$ | $F_1$ (1 ağaç) | $F_2$ (2 ağaç) | $F_3$ (3 ağaç) |
|---|---|---|---|---|---|
| 70 | 350 | 688,3 | 657,0 | 628,8 | 603,4 |
| 80 | 400 | 688,3 | 657,0 | 628,8 | 603,4 |
| 90 | 480 | 688,3 | 668,5 | 650,6 | 634,6 |
| 100 | 500 | 688,3 | 668,5 | 650,6 | 634,6 |
| 160 | 1.090 | 688,3 | 728,5 | 764,6 | 797,2 |
| 180 | 1.310 | 688,3 | 750,5 | 806,4 | 856,8 |
| **SSE** | | 824.283 | 667.945 | 541.311 | 438.737 |

Tahminler her ağaçta gerçek fiyatlara biraz daha yaklaşıyor ve SSE düzenli olarak azalıyor. Üç ağaçtan sonraki tahminler scikit-learn'ün `GradientBoostingRegressor`'ı ile birebir aynıdır.

**Neden küçük adımlar?** Aynı örnekte $\eta = 1$ kullansaydık, ilk ağaçtan sonra tahminler 490, 1.090, 375, 1.310, 375, 490 olurdu ve SSE 1.450'ye düşerdi: model tek adımda eğitim verisini neredeyse ezberlerdi. Bu, yeni evlerde kötü sonuç verebilecek aşırı uyuma (overfitting) giden yoldur. Küçük bir learning rate, her ağacın sadece biraz düzeltme yapmasını sağlar; daha fazla ağaç gerekir ama model verideki gürültüyü değil, genel yapıyı öğrenir. Friedman bu tekniğe **shrinkage** (büzme) adını vermiştir.

**Kısaca:** gradient boosting ortalamadan başlar, her adımda mevcut modelin artıklarına küçük bir ağaç kurar ve bu ağacın tahmininin η katını ekler; küçük η daha fazla ağaç gerektirir ama aşırı uyumu azaltır.

## Neden "gradient"? Herhangi bir kayıp fonksiyonu için genelleme

Karesel hata için "artığa ağaç kurmak" sezgiseldir. Ama mutlak hata veya sınıflandırma için log-loss gibi başka kayıp fonksiyonlarında artık ne olacak? Cevap şudur: her adımda, kaybın mevcut tahmine göre **negatif gradyanını** hesaplayıp ağacı ona kurarız. Bu değerlere **sözde artık (pseudo-residual)** denir:

$$r_i = -\left[\frac{\partial L(y_i, F(x_i))}{\partial F(x_i)}\right]_{F = F_{m-1}}$$

**Terimler:**
- $L(y, F)$: kayıp fonksiyonu; gerçek değer $y$ iken $F$ tahmin etmenin cezası.
- $\partial L / \partial F$: tahmin biraz artırılırsa kaybın ne kadar değişeceği (eğim). Negatifini almak, kaybı en hızlı azaltan yönü verir; bu, [gradyan inişindeki](#optimizasyon) mantığın aynısıdır, sadece parametre yerine tahminlerin kendisi güncellenir.
- $r_i$: gözlem $i$ için sözde artık; ağaç bunları tahmin edecek şekilde kurulur.

Yaygın kayıplar için sözde artıklar şunlardır:

| Kayıp | Formül | Sözde artık $r_i$ | Yaprak değeri | Kullanım |
|---|---|---|---|---|
| Karesel hata | $\frac12 (y - F)^2$ | $y - F$ (sıradan artık) | artıkların ortalaması | regresyon |
| Mutlak hata | $\lvert y - F\rvert$ | $\text{işaret}(y - F)$ | artıkların medyanı | aykırı değerli regresyon |
| Log-loss | $-[y\log p + (1-y)\log(1-p)]$ | $y - p$ | Newton adımı | ikili sınıflandırma |

İstatistiksel öğrenme kitaplarında bu yöntem **forward stagewise additive modeling** (ileriye doğru aşamalı toplamsal modelleme) olarak anlatılır: her adımda yeni bir terim eklenir ve önceki terimler bir daha değiştirilmez. Notasyon kaynaklar arasında farklıdır: bazı kitaplar learning rate için $\nu$ ve temel fonksiyonlar için $\phi$ kullanırken, bu sayfa $\eta$ ve $h_m$ kullanır; anlam aynıdır.

**Sınıflandırmada küçük bir örnek.** Log-loss ile model olasılık yerine **log-odds** tahmin eder; olasılık $p = 1/(1 + e^{-F})$ ile bulunur. 10 müşteriden 3'ü ayrılmış olsun. Başlangıç $F_0 = \log(3/7) \approx -0{,}847$, yani herkes için $p = 0{,}3$. Ayrılanların sözde artığı $1 - 0{,}3 = 0{,}7$, kalanlarınki $0 - 0{,}3 = -0{,}3$. Bir yaprağa 2 ayrılan ve 1 kalan müşteri düşmüş olsun. Log-loss'ta yaprak değeri artıkların ortalaması değil, bir Newton adımıdır: $\sum r_i / \sum p_i(1-p_i) = (0{,}7 + 0{,}7 - 0{,}3)/(3 \times 0{,}21) \approx 1{,}746$. $\eta = 0{,}1$ ile bu müşterilerin log-odds'u $-0{,}847 + 0{,}175 = -0{,}673$ olur ve olasılıkları 0,30'dan 0,338'e çıkar. Sadece kalan müşterilerden oluşan iki kişilik bir yaprakta ise olasılık 0,271'e düşer.

**Kısaca:** gradient boosting her adımda kaybın negatif gradyanına (sözde artıklara) bir ağaç kurar; karesel hatada bu sıradan artıktır, log-loss'ta $y - p$'dir, böylece aynı yöntem regresyon ve sınıflandırma için çalışır.

## AdaBoost: yanlış bilinenlere daha fazla ağırlık

Boosting'in ilk başarılı örneği, Freund ve Schapire'in 1990'ların ortasında önerdiği **AdaBoost**'tur (Adaptive Boosting). Gradient boosting artıklara ağaç kurarken, AdaBoost **gözlemlerin ağırlıklarını** değiştirir: her turda yanlış sınıflandırılan gözlemlerin ağırlığı artar, böylece bir sonraki zayıf öğrenici onlara daha çok dikkat eder. Sonuçta her öğrenici, başarısına göre bir oy ağırlığıyla toplanır.

$$\text{err}_m = \sum_{i:\ h_m(x_i) \neq y_i} w_i, \qquad \alpha_m = \log\frac{1 - \text{err}_m}{\text{err}_m}, \qquad w_i \leftarrow w_i\, e^{\alpha_m \cdot \mathbb{1}[h_m(x_i) \neq y_i]}$$

**Terimler:**
- $w_i$: gözlem $i$'nin ağırlığı; başta herkes için $1/N$, her turdan sonra toplamları 1 olacak şekilde yeniden ölçeklenir.
- $h_m$: $m$. turun zayıf öğrenicisi; genellikle tek bölmeli bir ağaç (**stump**). Sınıfları $-1$ ve $+1$ olarak tahmin eder.
- $\text{err}_m$: ağırlıklı hata, yani yanlış sınıflandırılan gözlemlerin ağırlıklarının toplamı.
- $\alpha_m$: öğrenicinin oy ağırlığı. Hata küçükse büyük, hata 0,5'e (yazı tura) yaklaştıkça sıfıra yakındır.
- $\mathbb{1}[\cdot]$: gösterge fonksiyonu; içindeki koşul doğruysa 1, değilse 0. Sadece yanlış bilinenlerin ağırlığı $e^{\alpha_m}$ ile çarpılır.
- Son tahmin: $\text{işaret}\left(\sum_m \alpha_m h_m(x)\right)$, yani ağırlıklı oyların toplamının işareti.

**El örneği.** Bir eksende 1'den 6'ya kadar altı nokta ve etiketleri: $+, +, -, -, +, -$. Hiçbir tek eşik bunları ayıramaz (5 numaralı $+$, $-$'lerin arasında).

| Tur | Ağırlıklar (1–6) | Seçilen stump | Ağırlıklı hata | $\alpha$ | Yanlış bilinenler |
|---|---|---|---|---|---|
| 1 | herkes 0,167 | $x < 2{,}5$ ise $+$ | 0,167 | 1,609 | 5 |
| 2 | 0,1, 0,1, 0,1, 0,1, **0,5**, 0,1 | $x < 5{,}5$ ise $+$ | 0,200 | 1,386 | 3, 4 |
| 3 | 0,0625, 0,0625, **0,25**, **0,25**, **0,3125**, 0,0625 | $x < 4{,}5$ ise $-$ | 0,1875 | 1,466 | 1, 2, 6 |

İlk stump 5 numarayı yanlış bilir; ikinci turda bu noktanın ağırlığı 0,5'e çıkar, yani diğer beşinin toplamı kadardır. İkinci stump 5'i doğru bilmek için eşiği sağa kaydırır ama 3 ve 4'ü yanlış bilir; onların ağırlığı da artar. Üç turdan sonra ağırlıklı oyların işareti altı noktanın hepsini doğru sınıflandırır, hiçbir stump tek başına bunu yapamadığı hâlde. Bu sayılar scikit-learn'ün `AdaBoostClassifier`'ı ile aynıdır.

**Kaynaklar arasındaki fark.** Yaygın ders kitaplarında ve scikit-learn'de oy ağırlığı yukarıdaki gibi $\alpha = \log\frac{1-\text{err}}{\text{err}}$'dir. Üstel kaybı adım adım en küçükleyen türetimde ise $\frac12 \log\frac{1-\text{err}}{\text{err}}$ çıkar; iki tanım bütün oyları aynı sabitle çarptığı için aynı sınıflandırmayı verir. Çok sınıflı SAMME algoritması bu değere $\log(K-1)$ ekler; iki sınıfta bu terim sıfırdır.

**AdaBoost ile gradient boosting arasındaki bağ.** Friedman, Hastie ve Tibshirani 2000'de AdaBoost'un aslında **üstel kayıp** $e^{-y F(x)}$ ile yapılan aşamalı toplamsal modelleme olduğunu gösterdiler. Bu kaybın en iyi çözümü, log-loss'ta olduğu gibi log-odds'un yarısıdır. Fark şudur: üstel kayıp, çok yanlış bilinen gözlemleri üstel olarak cezalandırır. Bu yüzden AdaBoost **yanlış etiketlere ve aykırı değerlere duyarlıdır**: hatalı etiketli bir gözlem her turda yanlış bilinir, ağırlığı katlanarak büyür ve sonraki öğrenicileri kendine çeker. *Çözüm:* gürültülü etiketlerin olduğu durumlarda log-loss ile gradient boosting kullanmak (log-loss çok yanlış bilinen gözlemleri doğrusal, üstel olmayan biçimde cezalandırır), learning rate'i küçültmek ve ağaç sayısını early stopping ile sınırlamak.

**Kısaca:** AdaBoost her turda yanlış sınıflandırılan gözlemlerin ağırlığını artırır ve öğrenicileri başarılarına göre oylatır; üstel kayıp kullandığı için yanlış etiketlere duyarlıdır, bu durumda log-loss tabanlı gradient boosting daha sağlamdır.

### Base learner ağaç olmak zorunda değil

Boosting'in her adımında artıklara uydurulan küçük modele **base learner** (temel öğrenici) denir. Pratikte neredeyse hep küçük ağaçlar kullanılır, ama yöntem başka modellerle de çalışır:

- **Lineer model:** her adımda artıklara bir doğru uydurulur. Örnek: $x = 1, 2, 3$ ve $y = 2, 4, 6$. Başlangıç tahmini ortalama, yani 4; artıklar $-2, 0, 2$. Artıklara uyan doğru $h_1(x) = 2x - 4$. Learning rate 0,5 ile yeni model $F_1(x) = 4 + 0{,}5(2x - 4) = x + 2$ olur ve artıklar $-1, 0, 1$'e iner. Bir adım daha: $F_2(x) = 1{,}5x + 1$, artıklar $-0{,}5, 0, 0{,}5$. Her adımda artıklar yarıya iner ve model $y = 2x$'e yaklaşır. Lineer modellerin toplamı yine lineer olduğu için sonuç sonunda sıradan bir lineer regresyondur; erken durdurulursa katsayılar sıfıra doğru küçülmüş (regularize edilmiş) olur. XGBoost'ta `booster='gblinear'` bu seçenektir.
- **Tek değişkenli (componentwise) base learner:** her adımda yalnızca artığı en iyi açıklayan **tek bir değişken** seçilir. Hiç seçilmeyen değişkenlerin katsayısı sıfır kalır, yani boosting aynı zamanda değişken seçimi yapar; sonuç lasso'ya çok benzer.
- **Spline:** her adımda tek bir değişkene esnek bir eğri (spline) uydurulur. Sonuç, her değişkenin etkisini ayrı bir eğriyle gösteren, yorumlanabilir bir toplamsal modeldir (GAM).

Ağaçlar çoğu zaman en iyi seçenektir, çünkü değişkenler arasındaki etkileşimleri ve eşik etkilerini kendiliğinden yakalar. Yorumlanabilirlik ön plandaysa lineer ya da spline base learner düşünülebilir.

## Hiperparametreler ve aşırı uyum

Bagging'de ağaç eklemek neredeyse hiç zarar vermez; boosting'de ise her ağaç eğitim verisine biraz daha uyar ve bir noktadan sonra gürültüyü öğrenmeye başlar. Bu yüzden boosting'in ayarları önemlidir.

- **`n_estimators` ($M$) ve `learning_rate` ($\eta$):** birlikte ayarlanır. Küçük $\eta$ daha fazla ağaç gerektirir ama genellikle daha iyi genelleme sağlar. Pratik yol: $\eta$'yı küçük tutmak (0,05 ile 0,1) ve ağaç sayısını early stopping ile belirlemek.
- **`max_depth`:** her ağacın derinliği. Derinliği $d$ olan bir ağaç en fazla $d$ özellik arasındaki etkileşimi yakalayabilir; stump'lar (derinlik 1) sadece toplamsal etkiler öğrenir. 3 ile 6 arası tipiktir.
- **`subsample`:** her ağacın verinin rastgele bir kısmıyla eğitilmesi (**stochastic gradient boosting**, Friedman 2002). 0,5 ile 0,8 gibi değerler hem hızı artırır hem de bagging'deki gibi varyansı azaltır.
- **`min_samples_leaf`:** bir yapraktaki en az gözlem sayısı; küçük gruplara aşırı uyumu engeller.
- **Early stopping:** verinin bir kısmı doğrulama için ayrılır ve doğrulama hatası belirli bir sayıda turdur iyileşmezse eğitim durur.

Aşağıdaki Python örneğinde, gürültü varyansı 1 olan sentetik bir regresyon probleminde (yani ulaşılabilecek en düşük test MSE yaklaşık 1) derinliği 3 olan ağaçlarla:

| Learning rate | En iyi test MSE | En iyi ağaç sayısı | 1.500 ağaçtan sonra test MSE |
|---|---|---|---|
| 1,0 | 3,481 | 17 | 4,288 |
| 0,3 | 1,925 | 112 | 1,999 |
| 0,1 | 1,576 | 487 | 1,636 |
| 0,03 | 1,549 | 1.500 | 1,549 |

$\eta = 1$ hızla en iyi noktasına ulaşıp sonra kötüleşiyor; $\eta$ küçüldükçe en iyi sonuç iyileşiyor ama gereken ağaç sayısı artıyor. Early stopping ($\eta = 0{,}1$, `subsample=0.8`) 250 ağaçta durup 1,601 test MSE veriyor; aynı veride 500 ağaçlık random forest 3,103'te kalıyor. Bu problemde boosting'in üstünlüğü, verideki düzgün toplamsal yapıyı sığ ağaçların adım adım yakalayabilmesinden geliyor.

**Kısaca:** boosting ağaç eklendikçe aşırı uyabilir; küçük learning rate, sığ ağaçlar, alt örnekleme ve early stopping bu riski kontrol eder.

## Simülasyon: artıklar nasıl küçülüyor?

<!-- sim -->

**Grafikler nasıl okunur?** Bir aracın hızına göre yakıt tüketimini 80 ölçümden öğreniyoruz; gerçek ilişki eğri (orta hızlarda tüketim en düşük) ve ölçümlerde gürültü var (gürültünün varyansı 0,25, yani hiçbir model bunun altında test MSE elde edemez).

*Model ve artıklar görünümünde* üstteki grafikte yatay eksen hız (km/sa), dikey eksen tüketim (L/100 km); gri noktalar ölçümler, kesikli çizgi gerçek ilişki, kırmızı çizgi $m$ ağaçtan sonraki model. Alttaki grafik, mevcut modelin artıklarını (gri noktalar) ve bir sonraki ağacın bu artıklara uydurduğu basamaklı fonksiyonu (mavi) gösterir. Ağaç sayısını 0'dan başlatıp artır: model düz bir çizgiden (ortalama) eğriye doğru adım adım kıvrılır, artıklar sıfır etrafında toplanır.

*Eğitim ve test hatası görünümünde* yatay eksen ağaç sayısı, dikey eksen ortalama karesel hatadır; mavi eğitim, kırmızı test hatasıdır; yeşil dikey çizgi test hatasının en düşük olduğu ağaç sayısını, yeşil kesikli yatay çizgi gürültü tabanını (0,25) gösterir. Eğitim hatası hep düşer; test hatası önce düşer, sonra yükselir. Kutucuklarda seçilen $m$ için iki hata ile en iyi test hatası ve ona ulaşılan ağaç sayısı yazar. $\eta = 1$ ile en iyi test MSE 8 ağaçta 0,340'tır ve sonra hızla bozulur; $\eta = 0{,}1$ ile 50 ağaçta 0,320; $\eta = 0{,}05$ ve stump'larla 296 ağaçta 0,315. Derinliği 4 yapınca eğitim hatasının çok hızlı sıfıra yaklaştığını ve test hatasının erken yükseldiğini gör.

## Sık görülen sorunlar ve nasıl çözülür?

**Aşırı uyum.** Çok sayıda ağaç ve büyük learning rate, gürültünün öğrenilmesine yol açar. *Çözüm:* küçük $\eta$ ile early stopping; `subsample`, `min_samples_leaf` ve sığ ağaçlarla modeli sınırlamak; test hatasını ağaç sayısına göre izlemek (`staged_predict`).

**Aykırı değerler.** Karesel hata büyük artıkları kare alarak büyütür; birkaç aykırı değer, sonraki ağaçların çoğunu onları düzeltmeye harcatır. Python örneğinde eğitim hedeflerinin %3'üne 40 birim eklenince karesel kayıplı modelin test MAE'si 2,117 oluyor; **Huber kaybı** (küçük hatalarda karesel, büyüklerde doğrusal) ile 1,130'a, **mutlak hata** kaybıyla 1,017'ye iniyor. *Çözüm:* aykırı değer şüphesi varsa `loss="huber"` veya `"absolute_error"` kullanmak, ya da hedefi logaritma gibi dönüşümlerle sıkıştırmak.

**Ekstrapolasyon.** Boosting de ağaçlardan oluştuğu için, eğitimde görülen hedef aralığının dışına çıkamaz; tahminler eğitimdeki en uç değerlerin ötesinde düzleşir. *Çözüm:* [bagging sayfasında](#bagging) anlatılan yöntemler burada da geçerlidir: hedefi bir oran veya fark olarak tanımlamak, trendi doğrusal bir modelle ayırıp artıklara boosting uygulamak, yaprakları doğrusal model olan ağaçlar (LightGBM `linear_tree`) kullanmak.

**Yavaş eğitim.** Ağaçlar sırayla kurulduğu için klasik gradient boosting büyük veride yavaştır; her bölmede bütün değerler taranır. *Çözüm:* özellikleri kutulara ayırarak çok hızlanan [histogram tabanlı boosting](#hist-boosting) veya [XGBoost, LightGBM, CatBoost](#xgboost) gibi optimize edilmiş kütüphaneler.

**Çok sayıda hiperparametre.** *Çözüm:* makul varsayılanlarla başlamak ($\eta = 0{,}1$, derinlik 3 ile 6, `subsample` 0,8, early stopping), önce ağaç sayısını early stopping'e bırakıp sonra derinlik ve yaprak boyutunu ayarlamak, son olarak $\eta$'yı küçültüp ağaç sayısını artırmak ([hiperparametre ayarı](#hiperparametre)).

**Sınıflandırmada olasılıklar.** Boosting modellerinin olasılıkları, özellikle çok sayıda ağaçla, aşırı uçlara kayabilir. *Çözüm:* olasılıklar karar için kullanılacaksa ayrı bir doğrulama kümesiyle [kalibrasyon](#kalibrasyon).

**Kısaca:** boosting'in başlıca sorunları aşırı uyum, aykırı değer duyarlılığı, ekstrapolasyon yapamama ve yavaşlıktır; early stopping, Huber veya mutlak kayıp, hedef dönüşümleri ve histogram tabanlı kütüphaneler bunları çözer.

## Python ile

Aşağıdaki kod önce iki el örneğini scikit-learn ile doğruluyor, sonra sentetik bir regresyon probleminde learning rate'in, early stopping'in ve random forest'ın karşılaştırmasını, en son da aykırı değerler varken farklı kayıp fonksiyonlarını gösteriyor.

```python
import numpy as np
from sklearn.datasets import make_friedman1
from sklearn.model_selection import train_test_split
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor, AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import mean_squared_error, mean_absolute_error

# 1) El örneği: 6 ev, derinliği 2 olan 3 ağaç, learning rate 0,1
X_h = np.array([[90], [160], [70], [180], [80], [100]]); y_h = np.array([480, 1090, 350, 1310, 400, 500])
gb_h = GradientBoostingRegressor(n_estimators=3, learning_rate=0.1, max_depth=2).fit(X_h, y_h)
print("houses after 3 trees:", gb_h.predict(X_h).round(1))

# 2) Elle yapılan AdaBoost ile scikit-learn (SAMME, stump'lar)
x_a = np.arange(1, 7).reshape(-1, 1); y_a = np.array([1, 1, -1, -1, 1, -1])
ada = AdaBoostClassifier(DecisionTreeClassifier(max_depth=1), n_estimators=3).fit(x_a, y_a)  # SAMME
print("AdaBoost alphas:", ada.estimator_weights_.round(3), " training accuracy:", ada.score(x_a, y_a))

# 3) Daha büyük bir problem: learning rate, ağaç sayısı ve early stopping
X, y = make_friedman1(n_samples=3000, noise=1.0, random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0)
for eta in [1.0, 0.3, 0.1, 0.03]:
    gb = GradientBoostingRegressor(n_estimators=1500, learning_rate=eta, max_depth=3, random_state=0).fit(X_tr, y_tr)
    errs = [mean_squared_error(y_te, p) for p in gb.staged_predict(X_te)]
    print(f"eta={eta:<4} best test MSE {min(errs):.3f} at {int(np.argmin(errs)) + 1:4d} trees, after 1500 trees {errs[-1]:.3f}")

es = GradientBoostingRegressor(n_estimators=5000, learning_rate=0.1, max_depth=3, subsample=0.8,
                               validation_fraction=0.15, n_iter_no_change=30, random_state=0).fit(X_tr, y_tr)
print("early stopping: trees used", es.n_estimators_, " test MSE", round(mean_squared_error(y_te, es.predict(X_te)), 3))
rf = RandomForestRegressor(n_estimators=500, random_state=0, n_jobs=-1).fit(X_tr, y_tr)
print("random forest test MSE", round(mean_squared_error(y_te, rf.predict(X_te)), 3))

# 4) Eğitim hedefinde aykırı değerler: karesel kayıp, Huber ve mutlak kayıp
y_bad = y_tr.copy(); idx = np.random.default_rng(1).choice(len(y_bad), 60, replace=False); y_bad[idx] += 40
for loss in ["squared_error", "huber", "absolute_error"]:
    m = GradientBoostingRegressor(loss=loss, n_estimators=400, learning_rate=0.1, max_depth=3, random_state=0).fit(X_tr, y_bad)
    print(f"{loss:14s} test MAE {mean_absolute_error(y_te, m.predict(X_te)):.3f}")
```

Çıktının ilk iki satırı el örneklerini doğruluyor: evlerin üç ağaçtan sonraki tahminleri 634,6, 797,2, 603,4, 856,8, 603,4, 634,6 ve AdaBoost'un oy ağırlıkları 1,609, 1,386, 1,466 ile eğitim doğruluğu 1,0. Learning rate tablosu ve early stopping sonuçları yukarıdaki "Hiperparametreler" bölümündeki gibi. Aykırı değer deneyinde test MAE'leri karesel kayıp 2,117, Huber 1,130, mutlak hata 1,017.

## Kendini sına

<details><summary>1. Hedefler 10, 20, 30 ve F₀ ortalama. η = 0,5 ve ilk ağaç artıkları mükemmel tahmin ediyorsa, birinci adımdan sonra tahminler ne olur?</summary>

$F_0 = 20$; artıklar −10, 0, 10. Ağaç bunları tam tahmin eder; güncelleme $20 + 0{,}5 \times (-10, 0, 10)$ = 15, 20, 25. Learning rate yüzünden model yolu yarıya kadar gelir.
</details>

<details><summary>2. Boosting'de ağaçlar neden genellikle sığ (derinlik 1 ile 6) tutulur, bagging'de ise derin?</summary>

Boosting bias'ı adım adım azaltır; her ağacın sadece küçük bir düzeltme yapması yeterlidir ve sığ ağaçlar aşırı uyumu sınırlar. Bagging ise varyansı ortalamayla azaltır; düşük bias'lı ama yüksek varyanslı derin ağaçların ortalaması en iyi sonucu verir.
</details>

<details><summary>3. Log-loss ile gradient boosting'de bir müşterinin mevcut olasılığı 0,2 ve gerçekte ayrılmış (y = 1). Sözde artığı nedir?</summary>

$y - p = 1 - 0{,}2 = 0{,}8$. Pozitif ve büyük olduğu için sonraki ağaç bu müşterinin log-odds'unu artırmaya çalışır.
</details>

<details><summary>4. AdaBoost'ta bir stump'ın ağırlıklı hatası 0,5 çıktı. Oy ağırlığı nedir ve bu ne anlama gelir?</summary>

$\alpha = \log(0{,}5/0{,}5) = 0$. Öğrenici yazı tura kadar iyidir, oy hakkı sıfırdır ve sonucu etkilemez.
</details>

<details><summary>5. Eğitim verisinde birkaç yanlış etiket var. AdaBoost mu, log-loss ile gradient boosting mi daha çok etkilenir, neden?</summary>

AdaBoost. Üstel kayıp kullandığı için yanlış etiketli gözlemler her turda yanlış bilinir ve ağırlıkları katlanarak büyür; sonraki öğreniciler bunlara odaklanır. Log-loss çok yanlış bilinen gözlemleri daha ılımlı cezalandırır.
</details>

<details><summary>6. Boosting modelinde eğitim hatası sürekli düşüyor, test hatası 200. ağaçtan sonra yükseliyor. Ne yapmalısın?</summary>

Model 200. ağaçtan sonra aşırı uyuyor. Early stopping ile ağaç sayısını doğrulama hatasına göre belirlemek; ayrıca learning rate'i küçültmek, `subsample` ve `min_samples_leaf` ile modeli sınırlamak ya da ağaç derinliğini azaltmak gerekir.
</details>

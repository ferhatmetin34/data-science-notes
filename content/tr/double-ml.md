## Bu konu neden var?

Bir banka bazı müşterilere daha çok kampanya teklifi gönderiyor ve şunu soruyor: **"Bir teklif daha göndermek, müşterinin aylık harcamasını ne kadar artırıyor?"** Sorun şu ki teklifler rastgele gitmiyor: CRM ekibi, zaten çok harcayan, geliri yüksek, uygulamayı sık açan müşterilere daha çok teklif gönderiyor. Bu müşteriler teklif almasa da çok harcardı. Teklif sayısı ile harcama arasındaki ham ilişkiye bakan biri, müşteri profilinin etkisini de teklife yazar.

Klasik çözüm, bu farkları (confounder'ları) regression'a kontrol değişkeni olarak koymaktır. Ama gerçek bir CRM verisinde **yüzlerce** confounder vardır ve harcamayla ilişkileri doğrusal değildir: yaş ile harcama ters U, gelir ile harcama logaritmik, mevsim ile etkileşim... Bunları doğru fonksiyonel biçimde regression'a yazmak imkânsıza yakındır.

**Double Machine Learning** (DML, Chernozhukov ve arkadaşları, 2018) şunu söyler: confounder'ların karmaşık etkisini **ML modellerine öğret** (random forest, gradient boosting, ne istersen), ama treatment etkisini ML modelinden okumaya çalışma. Onun yerine:

1. ML ile **harcamayı** confounder'lardan tahmin et ve tahmin edilemeyen kısmı (residual) al.
2. ML ile **teklif sayısını** confounder'lardan tahmin et ve residual'ı al.
3. Harcama residual'ını teklif residual'ına regress et. Eğim, treatment etkisidir.

Adı buradan gelir: **iki** ML modeli (double), bir de basit bir regression. Yöntemin iki küçük ama önemli parçası var: **Neyman orthogonality** (ML modelleri biraz hatalı olsa da sonuç bozulmaz) ve **cross-fitting** (modeller ezberlese de sonuç bozulmaz). İkisini de aşağıda sayılarla göreceğiz.

> **Gerçek hayatta:** Fiyat esnekliği DML'in en yaygın kullanımlarından biri. Bir e-ticaret şirketi fiyatı rastgele değiştiremez; fiyatlar talebe, mevsime, rakiplere, stoğa göre belirlenir. Bu yüzden "fiyat %1 artarsa satış yüzde kaç düşer?" sorusu, fiyatı belirleyen bütün bu değişkenleri ML ile ayıklamayı gerektirir. Microsoft'un **EconML** kütüphanesi ve **DoubleML** paketi bu iş için yazıldı.

## Temel fikir: "kontrol etmek" residual almaktır

Önce DML'in dayandığı eski bir teoremle başlayalım: **Frisch-Waugh-Lovell (FWL)**. Diyor ki: $Y$'yi hem $D$'ye hem $X$'e regress ettiğinde $D$'nin katsayısı, şu iki adımın sonucuyla **tamamen aynıdır**:

1. $Y$'yi $X$'e regress et, residual'ı al: $\tilde Y = Y - \hat E[Y\mid X]$.
2. $D$'yi $X$'e regress et, residual'ı al: $\tilde D = D - \hat E[D\mid X]$.
3. $\tilde Y$'yi $\tilde D$'ye regress et.

Sezgisi şu: "$X$'i kontrol etmek", **$X$'in açıklayabildiği her şeyi** hem $Y$'den hem $D$'den çıkarmak demektir. Geriye kalan $\tilde D$, teklif sayısının müşteri profiliyle **açıklanamayan** kısmıdır: aynı profildeki iki müşteriden birine şans eseri bir teklif fazla gitmesi. Bu kısım, küçük bir doğal deney gibidir.

### Çözümlü örnek: 6 müşteri, 2 segment

Banka müşterileri iki segmente ayırıyor: **A** (standart) ve **B** (premium). Son ay gönderilen teklif sayısı $D$ ve aylık harcama $Y$ (yüz TL):

| Müşteri | Segment | Teklif $D$ | Harcama $Y$ |
|---|---|---|---|
| A1 | A | 0 | 100 |
| A2 | A | 1 | 130 |
| A3 | A | 1 | 120 |
| B1 | B | 2 | 350 |
| B2 | B | 3 | 380 |
| B3 | B | 3 | 370 |

**Naive tahmin.** Bütün müşterilerde $Y$'yi $D$'ye regress edersen eğim **106,8** çıkar: "Bir teklif, harcamayı 10.680 TL artırıyor." Bu saçma büyük, çünkü B segmenti hem daha çok teklif alıyor hem de zaten çok daha fazla harcıyor. Eğim, segment farkını da içine almış.

**FWL ile tahmin.** Burada tek confounder segment. "$Y$'nin $X$'ten tahmini" segment ortalaması, "$D$'nin $X$'ten tahmini" de segmentin ortalama teklif sayısı:

- Segment A: $\bar D_A = 2/3 \approx 0{,}67$, $\bar Y_A = 116{,}7$
- Segment B: $\bar D_B = 8/3 \approx 2{,}67$, $\bar Y_B = 366{,}7$

Residual'lar:

| Müşteri | $\tilde D = D - \bar D_{seg}$ | $\tilde Y = Y - \bar Y_{seg}$ | $\tilde D \cdot \tilde Y$ | $\tilde D^2$ |
|---|---|---|---|---|
| A1 | −0,67 | −16,7 | 11,1 | 0,44 |
| A2 | 0,33 | 13,3 | 4,4 | 0,11 |
| A3 | 0,33 | 3,3 | 1,1 | 0,11 |
| B1 | −0,67 | −16,7 | 11,1 | 0,44 |
| B2 | 0,33 | 13,3 | 4,4 | 0,11 |
| B3 | 0,33 | 3,3 | 1,1 | 0,11 |
| **Toplam** | | | **33,3** | **1,33** |

$$\hat\theta = \frac{\sum \tilde D_i \tilde Y_i}{\sum \tilde D_i^2} = \frac{33{,}3}{1{,}33} = \mathbf{25}$$

Yani **segment içinde** bir teklif fazla alan müşteri, yaklaşık 2.500 TL daha fazla harcıyor. Segment farkı residual alırken çıkarıldı; 106,8 → 25.

### DML'in tek yaptığı: segment ortalaması yerine ML

Gerçek hayatta "segment" yok; $X$ yaş, gelir, şehir, ürün sahipliği, geçmiş harcama, uygulama kullanımı gibi 200 değişkendir ve "aynı profildeki müşterilerin ortalaması" doğrudan hesaplanamaz. DML burada FWL'deki iki ortalamanın yerine **ML modellerini** koyar:

- $\hat\ell(X)$: harcamayı $X$'ten tahmin eden model (örneğin LightGBM). Bu, $E[Y\mid X]$'tir.
- $\hat m(X)$: teklif sayısını $X$'ten tahmin eden model. Bu, $E[D\mid X]$'tir. Binary treatment'ta bu, **propensity score**'dur.

Modelin varsaydığı yapı (**partially linear model**):

$$Y = \theta D + g(X) + \varepsilon, \qquad D = m(X) + v$$

- $Y$: sonuç; $D$: treatment (ör. indirim oranı); $X$: diğer bütün değişkenler; $\theta$: aradığımız etki.
- $g(X)$: $X$'in sonuca etkisi; $m(X)$: $X$'in treatment'ı nasıl belirlediği; $\varepsilon$, $v$: açıklanamayan kısımlar.

$g$ ve $m$ istediği kadar karmaşık olabilir; sadece $D$'nin etkisinin sabit ($\theta$) olduğu varsayılır. Tahmin:

$$\hat\theta = \frac{\sum_i \big(D_i - \hat m(X_i)\big)\big(Y_i - \hat\ell(X_i)\big)}{\sum_i \big(D_i - \hat m(X_i)\big)^2}$$

- $\hat m(X_i)$: ML modelinin $D$ için tahmini; $\hat\ell(X_i)$: ML modelinin $Y$ için tahmini.
- $D_i - \hat m(X_i)$ ve $Y_i - \hat\ell(X_i)$: iki residual; $\hat\theta$, bu iki residual'ın birbirine regression eğimidir.

## Neden iki model? Neyman orthogonality

"Neden sadece $Y$'yi ML ile tahmin edip residual'ını $D$'ye regress etmiyoruz?" Deneyelim. Yukarıdaki örnekte $\tilde Y$'yi ham $D$'ye regress edersen eğim **4,5** çıkar: gerçek 25'in çok altında. Çünkü segment ortalaması $\bar Y_{seg}$, B segmentinin fazla teklif almasının etkisini de **emmiş durumda**: B'nin ortalama harcamasının bir kısmı zaten tekliflerden geliyordu. Sadece $Y$ tarafını temizlersen, treatment etkisinin bir kısmını da silersin. İki tarafı da temizlemek (FWL) bunu düzeltir.

İkinci ve daha derin neden: ML modelleri **hiçbir zaman mükemmel değildir**. DML'in formülü öyle kurulmuştur ki, modellerin hatası $\hat\theta$'ya **tek başına değil, çarpım olarak** girer:

$$\hat\theta - \theta \approx \frac{1}{n}\sum_i \underbrace{\big(m(X_i)-\hat m(X_i)\big)}_{D\text{ modelinin hatası}} \cdot \underbrace{\big(\ell(X_i)-\hat\ell(X_i)\big)}_{Y\text{ modelinin hatası}} \Big/ \text{Var}(v)$$

Buna **Neyman orthogonality** denir: $\theta$'yı tahmin eden denklem, yardımcı modellerdeki (nuisance) küçük hatalara karşı **duyarsızdır**; birinci dereceden etkileri sıfırdır.

**Sayılarla.** Aynı 6 müşteride, B segmenti için modellerin hatalı olduğunu varsayalım (A segmenti doğru tahmin ediliyor):

| $\hat\ell$ hatası (B) | $\hat m$ hatası (B) | DML $\hat\theta$ | Sapma |
|---|---|---|---|
| 0 | 0 | 25,00 | 0 |
| +10 | 0 | 25,00 | **0** |
| 0 | −0,1 | 24,45 | 0,55 |
| +10 | −0,1 | 22,25 | 2,75 |
| +20 | −0,2 | 14,68 | 10,32 |

Üç ders:

- **Sadece $Y$ modeli hatalıysa** sonuç hiç değişmedi. Çünkü $\tilde D$'nin segment içi ortalaması sıfır; segment düzeyinde sabit bir hata, $\tilde D$ ile çarpılınca toplamda sıfırlanıyor.
- **Sadece $D$ modeli hatalıysa** sapma küçük (0,55): bu hata kare olarak giriyor.
- **İki hata birlikte** gerçek sapmayı üretiyor ve hatalar iki katına çıkınca sapma yaklaşık **dört katına** çıkıyor (2,75 → 10,32). Tersi de geçerli: veri arttıkça iki model de iyileşir ve sapma, hataların çarpımı hızında küçülür. Her model %10 hatalıysa, sapma kabaca %10 × %10 = **%1** düzeyindedir.

Bu, DML'in asıl gücüdür: ML modelleri regularization yüzünden hep biraz sapmalıdır (ridge katsayıları küçültür, ağaçlar ortalama alır), ama bu sapma $\hat\theta$'ya ancak ikinci dereceden sızar. Böylece $\hat\theta$ için **normal dağılımlı, geçerli güven aralıkları** kurulabilir.

## Cross-fitting: model kendi müşterisini tahmin etmesin

İkinci tehlike **overfitting**. Diyelim $\hat\ell$ olarak 1-nearest-neighbor kullandık ve modeli bütün veriyle eğittik. Her müşterinin en yakın komşusu **kendisidir**, yani $\hat\ell(X_i) = Y_i$ ve bütün $\tilde Y$'ler sıfır olur. $\hat\theta = 0/\ldots = 0$. Model, harcamadaki gürültüyü ve treatment'ın etkisini ezberleyip residual'dan silmiştir. Daha az uç durumlarda (derin ağaçlar, çok esnek boosting) aynı şey kısmen olur ve $\hat\theta$ sıfıra doğru çekilir.

Çözüm, cross-validation'daki fikrin aynısı: **her müşterinin tahmini, o müşteriyi hiç görmemiş bir modelden gelsin.**

1. Veriyi $K$ parçaya böl (genelde $K = 5$).
2. Her parça için: modelleri **diğer** $K-1$ parçada eğit, bu parçanın residual'larını hesapla.
3. Bütün residual'ları birleştir, $\hat\theta$'yı tek seferde hesapla.
4. Tüm $K$ parça sırayla tahmin edildiği için hiç veri kaybedilmez.

### Çözümlü örnek: 2-fold cross-fitting

Aynı 6 müşteriyi ikiye bölelim: **Fold 1** = {A1, A2, B1}, **Fold 2** = {A3, B2, B3}. "Model" yine segment ortalaması, ama **diğer** fold'dan hesaplanıyor.

- Fold 1'i tahmin etmek için Fold 2'den: A'da sadece A3 → $\hat m = 1$, $\hat\ell = 120$; B'de B2, B3 → $\hat m = 3$, $\hat\ell = 375$.
- Fold 2'yi tahmin etmek için Fold 1'den: A'da A1, A2 → $\hat m = 0{,}5$, $\hat\ell = 115$; B'de B1 → $\hat m = 2$, $\hat\ell = 350$.

| Müşteri | Fold | $\tilde D$ | $\tilde Y$ | $\tilde D\tilde Y$ | $\tilde D^2$ |
|---|---|---|---|---|---|
| A1 | 1 | 0 − 1 = −1 | 100 − 120 = −20 | 20 | 1 |
| A2 | 1 | 1 − 1 = 0 | 130 − 120 = 10 | 0 | 0 |
| B1 | 1 | 2 − 3 = −1 | 350 − 375 = −25 | 25 | 1 |
| A3 | 2 | 1 − 0,5 = 0,5 | 120 − 115 = 5 | 2,5 | 0,25 |
| B2 | 2 | 3 − 2 = 1 | 380 − 350 = 30 | 30 | 1 |
| B3 | 2 | 3 − 2 = 1 | 370 − 350 = 20 | 20 | 1 |
| **Toplam** | | | | **97,5** | **4,25** |

$$\hat\theta = 97{,}5 / 4{,}25 = \mathbf{22{,}9}$$

Sadece 6 müşteriyle bile gerçeğe (25) yakın. Fold'lar küçük olduğu için segment ortalamaları gürültülü; binlerce müşteride bu gürültü kaybolur. Sonuç fold bölmesine biraz bağlı olduğu için pratikte bölme birkaç kez (örneğin 5 farklı rastgele bölme) tekrarlanır ve $\hat\theta$'ların medyanı alınır.

## Simülasyon: dört yöntem yan yana

Aşağıda 400 müşterilik bir veri 200 kez üretiliyor. Confounder $X$, hem treatment'ı hem sonucu **doğrusal olmayan** biçimde etkiliyor ($x^2 + \sin 3x$). Gerçek etki $\theta = 1$ (kırmızı çizgi). Dört yöntem:

- **naive:** $Y \sim D$
- **linear kontrol:** $Y \sim D + X$ (confounder var ama yanlış biçimde, doğrusal)
- **sadece Y residual'ı:** ML ile $Y$'yi temizle, ham $D$'ye regress et
- **DML:** iki residual, 2-fold cross-fitting, ML olarak k-nearest-neighbors

Denemeler:
- **k küçük (5-10):** DML ≈ 1. Diğerleri sapmalı. Linear kontrol neredeyse naive kadar kötü: confounder'ı yanlış biçimde kontrol etmek, hiç kontrol etmemekten pek farklı değil.
- **k büyük (100+):** kNN çok fazla ortalama alır (underfit) ve $x^2$'nin eğrisini yakalayamaz. Modellerin **ikisi de** hatalı olunca DML de kayar: orthogonality, sapmayı küçültür ama sıfırlamaz. ML modellerinin makul derecede iyi olması gerekir.
- **non-linear gücü 0:** confounding yok. Bütün yöntemler 1 civarında buluşur.

<!-- sim -->

## Binary treatment: DML ile ATE

Treatment evet/hayır ise ("müşteriye kampanya SMS'i gitti mi?"), $\theta$'nın sabit olduğunu varsaymak gerekmez. DML burada **AIPW** (augmented inverse propensity weighting) skorunu kullanır. Üç ML modeli gerekir:

- $\hat\mu_1(X)$: treatment alanlarda sonucu tahmin eden model
- $\hat\mu_0(X)$: treatment almayanlarda sonucu tahmin eden model
- $\hat e(X)$: propensity score, $P(D=1\mid X)$

Her müşteri için bir skor hesaplanır:

$$\psi_i = \underbrace{\hat\mu_1(X_i) - \hat\mu_0(X_i)}_{\text{modelin tahmini}} + \underbrace{\frac{D_i\big(Y_i - \hat\mu_1(X_i)\big)}{\hat e(X_i)} - \frac{(1-D_i)\big(Y_i - \hat\mu_0(X_i)\big)}{1-\hat e(X_i)}}_{\text{modelin hatasının düzeltmesi}}$$

ve $\widehat{\text{ATE}} = \frac{1}{n}\sum_i \psi_i$.

**Sayılarla iki müşteri:**

- Müşteri 1 SMS aldı ($D=1$), harcaması $Y = 150$. Modeller: $\hat\mu_1 = 140$, $\hat\mu_0 = 100$, $\hat e = 0{,}5$. Skor: $(140 - 100) + (150 - 140)/0{,}5 = 40 + 20 = $ **60**. Model bu müşteri için 40 birim etki tahmin etmişti, ama müşteri modelden 10 birim fazla harcadı; bu sürpriz, propensity ile ölçeklenerek eklendi.
- Müşteri 2 SMS almadı ($D=0$), $Y = 95$. Modeller: $\hat\mu_1 = 130$, $\hat\mu_0 = 100$, $\hat e = 0{,}25$. Skor: $(130 - 100) - (95 - 100)/0{,}75 = 30 + 6{,}7 = $ **36,7**.

Bu skor **doubly robust**'tır: outcome modelleri ($\hat\mu$) doğruysa düzeltme terimi ortalamada sıfırdır; propensity modeli doğruysa düzeltme terimi outcome modelinin hatasını tam olarak giderir. İkisinden biri doğruysa sonuç tutarlıdır, ve yine sapma iki hatanın **çarpımıdır**. Propensity score'lar 0'a ya da 1'e çok yakınsa bölme patlar; bu yüzden overlap kontrolü (bkz. [Propensity score](#propensity)) burada da şarttır ve $\hat e$ genelde [0,01, 0,99] aralığına kırpılır.

## Güven aralığı

Orthogonality sayesinde $\hat\theta$ yaklaşık normal dağılır ve standart hata her müşterinin skorundan hesaplanır. Partially linear modelde:

$$\hat\psi_i = \big(\tilde Y_i - \hat\theta\,\tilde D_i\big)\tilde D_i, \qquad \text{SE}(\hat\theta) = \frac{\sqrt{\tfrac1n \sum_i \hat\psi_i^2}}{\tfrac1n\sum_i \tilde D_i^2 \cdot \sqrt n}$$

- $\tilde Y_i$, $\tilde D_i$: $i$'nci müşterinin $Y$ ve $D$ residual'ları; $\hat\psi_i$: o müşterinin tahmine katkısı (score).
- $n$: müşteri sayısı; $\text{SE}(\hat\theta)$: tahminin standard error'u.

ve %95 güven aralığı $\hat\theta \pm 1{,}96 \cdot \text{SE}$. Binary treatment'ta daha da basit: $\text{SE} = \text{sd}(\psi_i)/\sqrt n$.

**Örnek:** 10.000 müşteride AIPW skorlarının ortalaması 42, standart sapması 300 ise $\text{SE} = 300/\sqrt{10.000} = 3$ ve %95 CI $42 \pm 5{,}9 = [36{,}1;\ 47{,}9]$.

## DML'in varsaydıkları ve varsaymadıkları

DML bir **tahmin** yöntemidir, bir **tanımlama** (identification) yöntemi değildir. Yani:

- **Hâlâ gerekli:** bütün confounder'ların $X$'te olması (unconfoundedness), overlap, ve $X$'in treatment'tan etkilenmemiş olması. DML, gözlenmeyen bir confounder'ı bulamaz. Bu varsayımlar [Propensity score](#propensity) sayfasındakilerle aynıdır.
- **Artık gerekmeyen:** confounder'ların etkisinin biçimini bilmek. Doğrusal, etkileşimli, eşik etkili: ML öğrenir.
- **Partially linear modelde ek varsayım:** treatment etkisi sabit ($\theta$). Etki müşteriden müşteriye değişiyorsa $\hat\theta$, varyansla ağırlıklı bir ortalama etki olur. Etkinin kime göre değiştiğini görmek için [Uplift modelling](#uplift) sayfasındaki CATE yöntemlerine (Causal Forest, DML tabanlı R-learner) bak.

DML, [IV](#iv-rdd) ile de birleşir (partially linear IV modeli): instrument da, treatment da, sonuç da $X$'ten ML ile temizlenir.

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| ML modelleri zayıf (underfit) | $\hat\theta$ naive tahmine yakın | Daha esnek model, hiperparametre tuning, feature engineering. Her iki modelin out-of-fold $R^2$'sini raporla |
| Overfit + cross-fitting yok | $\hat\theta$ sıfıra çekilmiş | Her zaman cross-fitting ($K$ = 5) |
| $\tilde D$'nin varyansı çok küçük | SE çok büyük | Treatment neredeyse tamamen $X$ ile belirleniyor: overlap yok. Veriyi daralt ya da başka bir tasarım (deney, IV) düşün |
| Propensity 0 / 1'e yakın (binary) | AIPW skorlarında uç değerler | Propensity'yi kırp, overlap'i kontrol et, trimming yap |
| Fold bölmesine bağlılık | Farklı seed'lerde farklı $\hat\theta$ | Bölmeyi 5-10 kez tekrarla, medyanı al |
| Bad control | $X$'te treatment'tan sonra oluşan değişken | Sadece treatment öncesinde ölçülen değişkenleri kullan |

## ML'de nerede karşına çıkar

- **Fiyat ve faiz esnekliği:** faiz oranının kredi kullanımına etkisi; oranı belirleyen risk skoru, gelir, kanal ML ile temizlenir.
- **Kampanya etkisi:** kampanya sayısının ya da yoğunluğunun (sürekli treatment) harcamaya etkisi; CRM'in hedefleme kuralları confounder'dır.
- **Ürün özelliklerinin etkisi:** uygulamada bir özelliği kullanmanın churn'e etkisi.
- **Feature importance'ı nedensel okumamak için:** bir modelde "teklif sayısı" önemli bir feature çıktıysa bu korelasyondur. Nedensel etkiyi DML ile ayrıca tahmin et.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.model_selection import cross_val_predict, KFold

# Simüle veri: X teklif sayısını ve harcamayı doğrusal olmayan biçimde etkiliyor, gerçek etki 1
rng = np.random.default_rng(0)
n = 5000
X = rng.uniform(-2, 2, size=(n, 5))
h = X[:, 0] ** 2 + np.sin(3 * X[:, 1])
D = h + rng.normal(0, 1, n)                     # treatment: teklif yoğunluğu
Y = 1.0 * D + 2 * h + rng.normal(0, 1, n)       # sonuç: harcama

# Naive ve linear kontrol
import statsmodels.api as sm
sm.OLS(Y, sm.add_constant(D)).fit().params[1]                       # ~2.3, sapmalı
sm.OLS(Y, sm.add_constant(np.column_stack([D, X]))).fit().params[1] # hâlâ sapmalı

# 1) Elle DML: 5-fold cross-fitting
kf = KFold(n_splits=5, shuffle=True, random_state=0)
rf = RandomForestRegressor(n_estimators=300, min_samples_leaf=20, n_jobs=-1)
l_hat = cross_val_predict(rf, X, Y, cv=kf)      # E[Y|X], her müşteri kendi görmediği modelden
m_hat = cross_val_predict(rf, X, D, cv=kf)      # E[D|X]
Yt, Dt = Y - l_hat, D - m_hat
theta = (Dt @ Yt) / (Dt @ Dt)
psi = (Yt - theta * Dt) * Dt
se = np.sqrt(np.mean(psi ** 2)) / (np.mean(Dt ** 2) * np.sqrt(n))
theta, (theta - 1.96 * se, theta + 1.96 * se)   # ~1.0

# 2) DoubleML paketi (pip install doubleml)
import doubleml as dml
data = dml.DoubleMLData.from_arrays(X, Y, D)
plr = dml.DoubleMLPLR(data, ml_l=RandomForestRegressor(min_samples_leaf=20),
                      ml_m=RandomForestRegressor(min_samples_leaf=20), n_folds=5, n_rep=5)
plr.fit()
plr.summary                                     # coef, std err, %95 CI

# 3) Binary treatment: AIPW skoru ile ATE
Db = (h + rng.normal(0, 1, n) > 0.8).astype(int)
Yb = 1.0 * Db + 2 * h + rng.normal(0, 1, n)
irm = dml.DoubleMLIRM(dml.DoubleMLData.from_arrays(X, Yb, Db),
                      ml_g=RandomForestRegressor(min_samples_leaf=20),
                      ml_m=RandomForestClassifier(min_samples_leaf=20),
                      n_folds=5, trimming_threshold=0.01)
irm.fit().summary                               # ATE ~1

# EconML alternatifi: from econml.dml import LinearDML, CausalForestDML
```

## Sık yapılan hatalar

- **Cross-fitting yapmamak:** modeli bütün veride eğitip aynı veride residual almak. Esnek modellerde $\hat\theta$ sıfıra doğru çekilir.
- **Sadece $Y$'yi temizlemek:** $Y$ residual'ını ham $D$'ye regress etmek. Treatment etkisinin bir kısmı da silinir (örnekte 25 → 4,5).
- **ML modelinin feature'larına $D$'yi de koymak:** $\hat\ell(X)$ modeli $E[Y\mid X]$'tir, $D$ girdi olmamalı.
- **DML'i gözlenmeyen confounder'a çözüm sanmak:** DML sadece **gözlenen** confounder'ların karmaşık etkisini çözer.
- **Nuisance modellerin kalitesine bakmamak:** iki modelin out-of-fold performansı kötüyse, orthogonality kurtarmaz (simülasyonda büyük k).
- **Tek bir bölmeyle yetinmek:** küçük verilerde $\hat\theta$ seed'e göre oynar; n_rep ile tekrarla.

## Kendini test et

<details><summary><b>1. 4 müşteri, 2 segment: A'da (D, Y) = (0, 50) ve (2, 70); B'de (1, 200) ve (3, 220). Naive eğim ve FWL eğimi nedir?</b></summary>

**FWL:** A'da $\bar D = 1$, $\bar Y = 60$ → residual'lar $(-1, -10)$, $(1, 10)$. B'de $\bar D = 2$, $\bar Y = 210$ → $(-1, -10)$, $(1, 10)$. $\hat\theta = (10 + 10 + 10 + 10)/(1+1+1+1) = $ **10**.

**Naive:** $\bar D = 1{,}5$, $\bar Y = 135$. $\sum(D-\bar D)(Y - \bar Y) = (-1{,}5)(-85) + (0{,}5)(-65) + (-0{,}5)(65) + (1{,}5)(85) = 127{,}5 - 32{,}5 - 32{,}5 + 127{,}5 = 190$; $\sum(D-\bar D)^2 = 2{,}25+0{,}25+0{,}25+2{,}25 = 5$. Eğim $= 190/5 = $ **38**. Segment farkı (B çok daha yüksek) eğime karışmış.
</details>

<details><summary><b>2. Bir ekip DML çalıştırdı ama ML modeli olarak derinliği sınırsız bir decision tree kullandı ve cross-fitting yapmadı. Sonuç 0,02 çıktı. Ne oldu?</b></summary>

Sınırsız derinlikteki ağaç eğitim verisini ezberledi: $\hat\ell(X_i) \approx Y_i$, yani $\tilde Y_i \approx 0$. Treatment'ın etkisi de gürültüyle birlikte residual'dan silindi ve $\hat\theta$ sıfıra çöktü. Çözüm: cross-fitting (her müşterinin tahmini, onu görmemiş bir modelden) ve daha az overfit eden bir model (min_samples_leaf, max_depth).
</details>

<details><summary><b>3. $\hat\ell$ modelinin hatası yarıya indi, $\hat m$ modelinin hatası değişmedi. DML sapması kabaca nasıl değişir? Sadece $Y$ residual'ını kullanan bir yöntemde ne olurdu?</b></summary>

DML'de sapma iki hatanın çarpımıyla orantılı: yarıya × aynı = **yaklaşık yarıya** iner. Sadece tek modele dayanan (orthogonal olmayan) bir yöntemde sapma doğrudan o modelin hatasıyla, birinci dereceden orantılıdır; üstelik o yöntem mükemmel modelle bile yanlış bir şeyi tahmin eder (örnekte 4,5). Asıl fark şu: DML'de iki model de %10 hatalıysa sapma ~%1, tek modelli yöntemde ~%10.
</details>

<details><summary><b>4. Binary treatment, AIPW: müşteri kampanya aldı ($D=1$), $Y = 80$, $\hat\mu_1 = 100$, $\hat\mu_0 = 70$, $\hat e = 0{,}8$. Skor nedir? $\hat e = 0{,}02$ olsaydı?</b></summary>

$\psi = (100 - 70) + (80 - 100)/0{,}8 = 30 - 25 = $ **5**. Model 30 birim etki bekliyordu, ama müşteri modelden 20 birim az harcadı; düzeltme etkiyi aşağı çekti.

$\hat e = 0{,}02$ ise: $30 + (-20)/0{,}02 = 30 - 1.000 = $ **−970**. Tek bir müşteri ortalamayı uçurur. Bu yüzden propensity kırpılır ve overlap kontrol edilir: kampanya alma olasılığı %2 olan bir müşterinin kampanya alması, veride çok az örneği olan bir durumdur.
</details>

<details><summary><b>5. "Modelimiz 300 feature kullanıyor, DML ile bütün confounder'ları kontrol ettik, sonuç kesinlikle nedenseldir." Bu cümlede ne eksik?</b></summary>

DML, **gözlenen** feature'ların etkisini esnek biçimde ayıklar; gözlenmeyen bir confounder'ı (müşterinin yakında taşınacak olması, bir rakibin teklifi) yakalayamaz. 300 feature, unconfoundedness'ın sağlandığını kanıtlamaz. Ayrıca bu 300 feature'ın hiçbiri treatment'tan sonra ölçülmemiş olmalı (bad control) ve overlap kontrol edilmeli. Sonuç "gözlenen değişkenler verildiğinde" nedenseldir; bir sensitivity analizi (gözlenmeyen bir confounder ne kadar güçlü olsa sonucu sıfırlardı?) eklemek iyi olur.
</details>

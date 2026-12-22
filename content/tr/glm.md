## Bu konu neden var?

Doğrusal regresyon iki şeyi varsayar: $y$ normal dağılır (sabit varyansla) ve $x$ ile ilişkisi bir doğrudur. Gerçek hayatta ikisi de sık sık bozulur:
- **Hedefin türü:** sipariş sayısı negatif olamaz ve tam sayıdır; bir müşterinin ayrılıp ayrılmayacağı 0 ya da 1; sigorta hasar tutarı pozitif ve sağa çarpık. Bunlara düz bir doğru uydurmak negatif sayım ya da %130 olasılık tahmin edebilir.
- **İlişkinin şekli:** gelir yaşla bir noktaya kadar artar, sonra düzleşir; satış mevsime göre dalgalanır.

Bu sayfa iki çözümü anlatıyor: hedefin türüne uyan **GLM** (Generalized Linear Model) ve eğri ilişkiler için **spline** ve **GAM**.

> **Gerçek hayatta:** bir sigorta şirketi yıllık hasar sayısını tahmin ediyor. OLS ile kurulan model genç ve yaşlı sürücüleri aynı "artı şu kadar hasar" mantığıyla ele alıyor ve bazı düşük riskli gruplara negatif hasar öngörüyor. Poisson GLM ile etkiler çarpımsal oluyor ("genç sürücülerin hasar oranı 1,8 katı"), tahminler hiçbir zaman negatif olmuyor ve farklı sürelerde sigortalı kalan poliçeler offset ile adil biçimde kıyaslanıyor.

## GLM'in üç parçası

1. **Dağılım:** $y$ hangi aileden geliyor? (Normal, Bernoulli, Poisson, Gamma...)
2. **Doğrusal tahminleyici:** $\eta = \beta_0 + \beta_1 x_1 + \dots$ (OLS'deki gibi)
3. **Link fonksiyonu:** ortalamayı doğrusal tahminleyiciye bağlar, $g(\mu) = \eta$.

| Hedef | Dağılım | Link | Katsayının anlamı |
|---|---|---|---|
| Sürekli, simetrik | Normal | identity: $\mu = \eta$ | +1 birim x → +β |
| 0 / 1 | Bernoulli | logit: $\log\frac{p}{1-p} = \eta$ | odds × $e^\beta$ ([Lojistik regresyon](#lojistik)) |
| Sayım (0, 1, 2, ...) | Poisson | log: $\log\mu = \eta$ | ortalama × $e^\beta$ |
| Pozitif, çarpık (tutar, süre) | Gamma | log | ortalama × $e^\beta$ |
| Çok sıfır + pozitif tutar | Tweedie | log | ortalama × $e^\beta$ |

OLS, normal dağılım ve identity link'li bir GLM'dir. GLM'ler en küçük kareler yerine **maksimum likelihood** ile kurulur ([MLE](#tahmin)) ve SSE yerine **deviance** raporlar.

## Log link: etkiler çarpımsal

$\log\mu = 0{,}5 + 0{,}3x$ olsun.
- $x = 0$: $\mu = e^{0{,}5} = 1{,}65$
- $x = 1$: $\mu = e^{0{,}8} = 2{,}23$
- $x = 2$: $\mu = e^{1{,}1} = 3{,}00$

Her ek birim ortalamayı $e^{0{,}3} = $ **1,35** ile çarpıyor (%35 artış). Mutlak artış ise büyüyor (0,58 sonra 0,78). Bu, birçok gerçek olaya OLS'nin "her birimde sabit artış" varsayımından daha uygun: 10 siparişlik bir günde %35 artış 3,5 sipariş, 100'lük bir günde 35 sipariş.

## Poisson regresyonu: elle okunan bir örnek

10 gün boyunca gönderilen e-posta (bin adet) ve gelen sipariş sayısı:

| E-posta (bin) | 0 | 1 | 1 | 2 | 2 | 3 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|---|---|---|
| Sipariş | 3 | 3 | 7 | 7 | 5 | 9 | 5 | 9 | 10 | 23 |

Poisson regresyonu: $\log\hat\mu = 1{,}133 + 0{,}300 \cdot \text{eposta}$

| | Değer | Okunuşu |
|---|---|---|
| $e^{1{,}133}$ | 3,10 | E-posta yokken beklenen sipariş |
| $e^{0{,}300}$ | **1,35** | Her bin e-posta siparişleri %35 artırıyor |
| %95 güven aralığı | [1,20; 1,52] | Artış %20 ile %52 arasında |
| Tahmin, 3 bin | $e^{1{,}133 + 0{,}9} = 7{,}63$ | |
| Tahmin, 6 bin | 18,76 | |
| Dispersion | 0,75 | ≈ 1, Poisson varsayımı makul |

Aynı veriye OLS: $\hat y = 1{,}26 + 2{,}53 \cdot \text{eposta}$. Her bin e-postaya sabit 2,5 sipariş veriyor; 6 bin e-postada 16,5 tahmin ediyor (gerçek 23). Artış hızlanırken düz doğru geride kalıyor.

**Offset: farklı sürelerde gözlenen sayımlar.** A grubu sürücüler 400 poliçe-yılında 20 hasar, B grubu 300 poliçe-yılında 30 hasar yapmış. Ham sayılar (20 ve 30) kıyaslanamaz, çünkü süreler farklı. Modele $\log(\text{poliçe-yılı})$ katsayısı 1'e sabitlenmiş bir terim olarak (offset) girer:

$$\log\mu = \log(\text{süre}) + \beta_0 + \beta_1 \cdot B$$

- $\mu$: beklenen hasar sayısı; $\text{süre}$: gözlem süresi (poliçe-yılı). $\log(\text{süre})$ offset'tir: katsayısı tahmin edilmez, 1'e sabitlenir.
- $\beta_0$: A grubunun yıllık hasar oranının log'u; $\beta_1$: B grubunun A'dan farkı (log ölçeğinde); $B$: B grubundaysa 1, değilse 0.

Sonuç: $e^{\beta_0} = 0{,}05$ (A'nın yıllık hasar oranı = 20/400), $e^{\beta_1} = $ **2,0** (B'nin oranı 30/300 = 0,10, A'nın iki katı).

## Aşırı yayılım (overdispersion)

Poisson'da varyans ortalamaya eşittir. Gerçek sayım verisinde varyans çoğu zaman daha büyüktür: bazı günler bir kampanya, bir haber, gözlenmeyen bir etken her şeyi uçurur. Kontrol: **dispersion = Pearson χ² / serbestlik derecesi**. ≈ 1 ise sorun yok; 2-3'ün üstündeyse Poisson'un standart hataları fazla küçük, p-value'lar fazla iyimser.

Çözümler:
- **Quasi-Poisson:** aynı katsayılar, standart hataları $\sqrt{\text{dispersion}}$ ile büyütür.
- **Negative binomial:** varyansı $\mu + \alpha\mu^2$ olarak modeller.
- **Çok fazla sıfır varsa:** zero-inflated ya da hurdle modeller.

<!-- sim:poislab -->

## Eğri ilişkiler: polinomdan spline'a

**Polinom** ($x, x^2, x^3, \dots$) ilk akla gelen çözüm, ama iki sorunu var: her terim bütün $x$ aralığını etkiler ve yüksek dereceli polinomlar veri az olan uçlarda vahşice salınır.

**Spline** $x$ aralığını **düğümlerle** (knot) parçalara böler ve her parçaya ayrı, ama birbirine bağlı bir eğri uydurur.

**Doğrusal spline (kırık doğru):** "hinge" terimi $\max(0, x - k)$, $x$ düğümü geçince devreye girer. Yaş ($x$) ile bir harcama skoru arasında, düğüm 40'ta:

$$\hat y = 10 + 2x - 2{,}5\max(0, x - 40)$$

| Yaş | Hesap | $\hat y$ |
|---|---|---|
| 30 | $10 + 60$ | 70 |
| 40 | $10 + 80$ | 90 |
| 50 | $10 + 100 - 2{,}5 \cdot 10$ | 85 |
| 60 | $10 + 120 - 2{,}5 \cdot 20$ | 80 |

40'a kadar eğim 2, sonra $2 - 2{,}5 = -0{,}5$. Hâlâ doğrusal bir model: yalnızca yeni bir sütun ($\max(0, x - 40)$) ekledin, OLS ya da GLM ile kurulur. (Sinir ağlarındaki ReLU aynı fikir: [Aktivasyon fonksiyonları](#aktivasyon-loss).)

**Kübik spline:** her parça kübik, düğümlerde birinci ve ikinci türev de sürekli, göze pürüzsüz. **Natural spline** uçlarda doğrusal kalmaya zorlanır, uç patlamalarını azaltır. Düğümler genelde $x$'in yüzdeliklerine (örneğin 25., 50., 75.) konur; düğüm sayısı karmaşıklık ayarıdır.

<!-- sim -->

## GAM: her değişkene kendi eğrisi

**Generalized Additive Model**, GLM'deki $\beta_j x_j$ terimlerini esnek eğrilerle değiştirir:

$$g(\mu) = \beta_0 + f_1(x_1) + f_2(x_2) + \dots$$

- $\mu$: hedefin beklenen değeri; $g$: link function (ör. sayımlar için $\log$, olasılık için logit).
- $\beta_0$: sabit terim; $f_j(x_j)$: $j$'inci değişkenin etkisini gösteren esnek eğri.

Her $f_j$ çok düğümlü bir spline; aşırı kıvrılmayı bir pürüzlülük cezası ($\lambda$) engeller ve $\lambda$ cross-validation ile seçilir. Sonuç:
- **Esnek:** her değişkenin şekli veriden öğrenilir.
- **Yorumlanabilir:** etkiler toplamsal olduğu için her $f_j$ ayrı çizilip okunabilir ("sıcaklık 25°C'ye kadar satışı artırıyor, sonra düşürüyor").
- **Sınırı:** etkileşimleri kendiliğinden yakalamaz; gerekirse $f(x_1, x_2)$ gibi terimler elle eklenir. Etkileşimlerin çok olduğu yerde ağaç tabanlı modeller daha güçlüdür.

## Python

```python
import numpy as np, pandas as pd
import statsmodels.api as sm, statsmodels.formula.api as smf

d = pd.DataFrame({'eposta':  [0, 1, 1, 2, 2, 3, 3, 4, 5, 6],
                  'siparis': [3, 3, 7, 7, 5, 9, 5, 9, 10, 23]})
m = smf.glm('siparis ~ eposta', d, family=sm.families.Poisson()).fit()
np.exp(m.params)                       # Intercept 3.10, eposta 1.35
np.exp(m.conf_int())                   # eposta [1.20, 1.52]
m.pearson_chi2 / m.df_resid            # dispersion 0.75

# Offset ile oran modeli
h = pd.DataFrame({'grup': ['A', 'B'], 'hasar': [20, 30], 'yil': [400, 300]})
smf.glm('hasar ~ grup', h, family=sm.families.Poisson(),
        offset=np.log(h.yil)).fit().params.pipe(np.exp)   # 0.05, B: 2.0

# Aşırı yayılım varsa
smf.glm('siparis ~ eposta', d, family=sm.families.NegativeBinomial()).fit()

# Spline: scikit-learn (cezalı spline ≈ GAM'ın tek değişkenli hâli)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import SplineTransformer
from sklearn.linear_model import RidgeCV
spline = make_pipeline(SplineTransformer(n_knots=10, degree=3),
                       RidgeCV(alphas=np.logspace(-4, 2, 20)))
# spline.fit(X[['yas']], y)

# Formülde spline: statsmodels / patsy
# smf.ols('gelir ~ bs(yas, df=5) + cinsiyet', df).fit()
```

## Sık yapılan hatalar

- **Sayım verisine OLS kurmak:** negatif tahminler, artan varyans, toplamsal yanlış etki.
- **Poisson katsayısını doğrudan yorumlamak:** 0,3 "+0,3 sipariş" değil, $e^{0{,}3} = 1{,}35$ kat.
- **Farklı gözlem sürelerini görmezden gelmek:** sayım farkı süre farkından geliyor olabilir; offset kullan.
- **Dispersion'a bakmamak:** aşırı yayılımda p-value'lar fazla iyimser.
- **Yüksek dereceli polinom:** uçlarda tahminler patlar; spline kullan.
- **Çok düğümlü spline'ı cezasız kurmak:** ezber; ya düğüm sayısını CV ile seç ya da cezalı spline/GAM kullan.

## Kendini dene

<details><summary><b>1. Poisson modelinde bir değişkenin katsayısı −0,2. Yorumu ne?</b></summary>

Bu değişken 1 birim artınca beklenen sayım $e^{-0{,}2} = $ **0,82** ile çarpılır: yaklaşık **%18 azalma**.
</details>

<details><summary><b>2. Mağaza A 200 günde 50 şikâyet, mağaza B 50 günde 25 şikâyet almış. Günlük şikâyet oranlarının oranı kaç?</b></summary>

A: 50/200 = 0,25; B: 25/50 = 0,5. Oran **2**: B'nin oranı A'nın iki katı. Poisson + offset ($\log$ gün) modeli de $e^{\beta_B} = 2$ verir.
</details>

<details><summary><b>3. Poisson modelinde Pearson χ² = 240, serbestlik derecesi 60. Ne yaparsın?</b></summary>

Dispersion = 240/60 = **4**: ciddi aşırı yayılım. Standart hatalar yaklaşık $\sqrt 4 = 2$ kat küçük. Negative binomial ya da quasi-Poisson kullan.
</details>

<details><summary><b>4. $\hat y = 5 + 3x - 4\max(0, x - 10)$ modelinde x = 8 ve x = 14 için tahmin ne, 10'dan sonra eğim kaç?</b></summary>

x = 8: $5 + 24 = $ **29**. x = 14: $5 + 42 - 16 = $ **31**. 10'dan sonra eğim $3 - 4 = $ **−1**.
</details>

<details><summary><b>5. Sigorta hasar tutarı verisinde poliçelerin %90'ı sıfır, kalanı pozitif ve çok çarpık. Hangi GLM ailesi?</b></summary>

**Tweedie** (1 ile 2 arasında güç parametresiyle): sıfırda bir yığın ve pozitif, çarpık bir kısım birlikte modellenir. Alternatif: iki parçalı model (hasar olur mu: lojistik; olursa tutar: Gamma).
</details>

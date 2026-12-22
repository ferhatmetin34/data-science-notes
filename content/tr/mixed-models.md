## Bu konu neden var?

Veri çoğu zaman **gruplu** gelir: öğrenciler okullarda, müşteriler mağazalarda, aynı hastanın birçok ölçümü, aynı kullanıcının birçok oturumu. Aynı gruptaki gözlemler birbirine benzer. Bunu görmezden gelmek iki sorun yaratır:
1. **Küçük grupların tahminleri güvenilmez:** 2 müşterisi olan bir mağazanın ortalaması çoğunlukla şanstır.
2. **Standart hatalar fazla küçük:** 1.000 gözlem var gibi görünür ama aslında 50 okuldan gelen bilgi var.

**Mixed model** (hiyerarşik model, multilevel model) gruplar arasındaki farkı ayrı bir varyans olarak modeller ve her grubun tahminini, verisinin ne kadar güvenilir olduğuna göre genel ortalamaya doğru çeker: **partial pooling**.

> **Gerçek hayatta:** bir zincir yeni açılan 3 günlük bir şubenin ortalama sepetini 180 TL ölçüyor, zincir ortalaması 110 TL. "Yeni şube harika" demek için erken: 3 günde 40 müşteri, sepetler de çok oynak. Mixed model bu şubenin tahminini zincir ortalamasına doğru çeker; ne kadar çekeceği şubeler arasındaki gerçek farka ve sepetlerin oynaklığına bağlı. Veri biriktikçe tahmin şubenin kendi ortalamasına yaklaşır. Böylece ilk haftanın şansına göre kampanya bütçesi dağıtılmaz.

## Üç strateji

| | Ne yapar | Sorun |
|---|---|---|
| Complete pooling | Grupları yok say, herkese tek ortalama | Gerçek farkları siler |
| No pooling | Her grubu ayrı tahmin et (dummy değişkenler) | Küçük gruplarda gürültüyü gerçek fark sanar |
| **Partial pooling** | Grup ortalamasını genel ortalamaya **güvenilirliği oranında** çek | Gruplar arası varyansı tahmin etmek gerekir |

## Shrinkage formülü

En basit mixed model, rastgele kesişimli (random intercept) model:

$$y_{ij} = \beta_0 + u_j + \varepsilon_{ij}, \qquad u_j \sim N(0, \tau^2), \quad \varepsilon_{ij} \sim N(0, \sigma^2)$$

- $y_{ij}$: $j$'inci gruptaki (ör. mağaza) $i$'inci gözlem (ör. bir müşterinin sepeti).
- $\beta_0$: bütün grupların ortalaması; $u_j$: $j$'inci grubun bu ortalamadan sapması; $\varepsilon_{ij}$: bireyin kendi grubunun ortalamasından sapması.
- $N(0, \tau^2)$: ortalaması 0, varyansı $\tau^2$ olan normal dağılım.

$\tau$: grupların gerçek ortalamaları birbirinden ne kadar farklı. $\sigma$: grup içinde bireyler ne kadar dağınık. $j$. grubun tahmini:

$$\hat\theta_j = w_j \bar y_j + (1 - w_j)\hat\mu, \qquad w_j = \frac{\tau^2}{\tau^2 + \sigma^2 / n_j}$$

- $\hat\theta_j$: $j$'inci grubun tahmini ortalaması; $\bar y_j$: grubun kendi verisinin ortalaması; $\hat\mu$: bütün grupların ortalaması.
- $n_j$: gruptaki gözlem sayısı.

$w_j$ grubun **kendi verisine** verilen ağırlık. $\sigma^2/n_j$, grup ortalamasının gürültüsü: $n_j$ büyüdükçe küçülür, $w_j$ 1'e yaklaşır.

**Örnek:** genel ortalama $\mu = 110$ TL, $\tau = 15$, $\sigma = 40$.

| Mağaza | Müşteri ($n_j$) | Kendi ortalaması | $w_j$ | Mixed model tahmini |
|---|---|---|---|---|
| A | 200 | 120 | $\frac{225}{225 + 8} = 0{,}97$ | **119,7** |
| B | 5 | 180 | $\frac{225}{225 + 320} = 0{,}41$ | **138,9** |
| C | 50 | 95 | 0,88 | **96,9** |
| D | 2 | 40 | $\frac{225}{225 + 800} = 0{,}22$ | **94,6** |

A'nın 200 müşterisi var, tahmini neredeyse kendi ortalaması. B'nin 180'i 5 müşteriden geliyor, yarıdan fazlası ortalamaya doğru çekiliyor. D'nin 40'ı 2 müşteriden; model ona pek inanmıyor. Sıralama da değişiyor: ham ortalamalarda B birinci, D sonuncu; mixed modelde fark çok daha ölçülü.

Bu, [Target encoding](#kodlama)'daki smoothing'in ve Bayesçi [hiyerarşik modellerin](#bayes-cikarim) aynı fikri: az veriye az güven.

<!-- sim -->

## ICC: gruplar ne kadar önemli?

**Intraclass correlation**, toplam varyansın ne kadarının gruplar arasından geldiğini söyler:

$$ICC = \frac{\tau^2}{\tau^2 + \sigma^2}$$

Yukarıdaki örnekte $225 / (225 + 1600) = 0{,}12$: sepet farklarının %12'si mağazadan, %88'i müşteriden kaynaklanıyor. Aynı mağazadan iki müşterinin sepetleri arasındaki korelasyon da 0,12.

**Design effect:** grupları yok sayarsan, her biri $m$ gözlemli gruplarda varyans

$$DEFF = 1 + (m - 1) \cdot ICC$$

kat küçük hesaplanır. $m = 20$, $ICC = 0{,}1$ ise $DEFF = 2{,}9$: 50 gruptaki 1.000 gözlem, bağımsız 345 gözlem kadar bilgi taşır. Standart hatalar $\sqrt{2{,}9} = 1{,}7$ kat fazla küçük olur; "anlamlı" sonuçların bir kısmı aslında değildir.

## Random slope: her grubun kendi eğimi

Random intercept her gruba farklı bir seviye verir. **Random slope** ayrıca bir değişkenin etkisinin de gruptan gruba değişmesine izin verir:

$$y_{ij} = (\beta_0 + u_{0j}) + (\beta_1 + u_{1j}) x_{ij} + \varepsilon_{ij}$$

Örnek: fiyat artışının satışa etkisi bölgeden bölgeye farklı. Model hem ortalama fiyat etkisini ($\beta_1$) hem de bölgelerin bu etkiden ne kadar saptığını ($u_{1j}$, varyansı $\tau_1^2$) öğrenir. Az verisi olan bölgenin eğimi yine ortalama eğime doğru çekilir.

## Fixed mi, random mı?

| Grupları random effect yap | Grupları fixed effect (dummy) yap |
|---|---|
| Gruplar daha büyük bir kitleden bir örnek (mağazalar, okullar) | Grupların kendisi ilgi konusu ve az sayıda (3 bölge) |
| Yeni, görülmemiş gruplar için de tahmin lazım | Yalnız bu gruplar için tahmin yeterli |
| Bazı grupların verisi az | Her grubun verisi bol |
| Grup sayısı yeterli (kabaca 5+, ideal 20+) | Grup sayısı çok az; $\tau$ güvenilir tahmin edilemez |

Ekonometride "fixed effects" çoğu zaman grup dummy'leri demektir ve grup seviyesindeki gözlenmeyen confounder'ları temizlemek için kullanılır ([Difference-in-differences](#did)). İsim aynı, amaç biraz farklı.

## Python

```python
import pandas as pd, statsmodels.formula.api as smf

# Shrinkage'ı elle hesaplamak (τ, σ, μ biliniyor varsayalım)
mu, tau, sigma = 110, 15, 40
m = pd.DataFrame({'magaza': list('ABCD'), 'n': [200, 5, 50, 2], 'ort': [120, 180, 95, 40]})
m['w'] = tau**2 / (tau**2 + sigma**2 / m.n)
m['tahmin'] = m.w * m.ort + (1 - m.w) * mu          # 119.7, 138.9, 96.9, 94.6

# Mixed model: bireysel satırlardan (df: her satır bir müşteri)
# Random intercept
# r = smf.mixedlm('sepet ~ 1', df, groups=df['magaza']).fit()
# r.summary(); r.cov_re (τ²); r.scale (σ²); r.random_effects (u_j)

# Değişkenli ve random slope'lu
# r = smf.mixedlm('satis ~ fiyat + kampanya', df, groups=df['bolge'],
#                 re_formula='~fiyat').fit()
```

R'daki `lme4` sözdizimi aynı modeli `satis ~ fiyat + kampanya + (1 + fiyat | bolge)` diye yazar. Lojistik ya da Poisson hedeflerde generalized linear mixed model (GLMM) kullanılır.

## Sık yapılan hatalar

- **Gruplu veride sıradan OLS:** standart hatalar fazla küçük; en azından cluster-robust standart hata kullan.
- **Küçük grupların ham ortalamalarını sıralamak:** en iyi ve en kötü listeleri hep küçük grupların şansıyla dolar.
- **Grup sayısı 3-4 iken random effect:** $\tau$ tahmin edilemez, sonuç kararsız.
- **Shrinkage'ı "veriyi bozmak" sanmak:** amaç tek tek grupların değil, gerçeğe ortalama hatanın en küçük olması; simülasyonda partial pooling'in toplam hatası en düşük.
- **Train ve test'e aynı grubu bölmek:** grubun etkisini ezberleyen model testte fazla iyi görünür; [GroupKFold](#capraz-dogrulama) kullan.

## Kendini dene

<details><summary><b>1. τ = 10, σ = 30. Bir grupta 9 gözlem var. Kendi ortalamasına verilen ağırlık kaç? 90 gözlem olsaydı?</b></summary>

$\sigma^2/n = 900/9 = 100$, $w = 100/(100+100) = $ **0,5**. 90 gözlemde $900/90 = 10$, $w = 100/110 = $ **0,91**.
</details>

<details><summary><b>2. Genel ortalama 50, bir grubun ortalaması 80 ve w = 0,25. Mixed model tahmini kaç?</b></summary>

$0{,}25 \cdot 80 + 0{,}75 \cdot 50 = $ **57,5**.
</details>

<details><summary><b>3. τ = 10, σ = 30 için ICC kaç? 25'er öğrencili sınıflarda design effect kaç?</b></summary>

$ICC = 100/(100+900) = $ **0,1**. $DEFF = 1 + 24 \cdot 0{,}1 = $ **3,4**: standart hatalar grupları yok sayınca $\sqrt{3{,}4} \approx 1{,}8$ kat küçük çıkar.
</details>

<details><summary><b>4. Gruplar arası varyans τ² neredeyse 0 tahmin edildi. Mixed model ne yapar?</b></summary>

Bütün $w_j$'ler 0'a yaklaşır: model **complete pooling**'e döner, her gruba genel ortalamayı söyler. Veri gruplar arasında gerçek bir fark göstermiyor.
</details>

<details><summary><b>5. Yalnız 3 fabrikanın üretim verisi var ve soru "bu üç fabrika arasında fark var mı?". Random mı fixed mı?</b></summary>

**Fixed** (fabrika dummy'leri). İlgi konusu bu üç fabrikanın kendisi ve 3 grupla $\tau$ güvenilir tahmin edilemez.
</details>

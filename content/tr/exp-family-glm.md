[GLM, splines ve GAM](#glm) sayfası GLM'i üç parçayla (dağılım, doğrusal tahmin, link function) kurdu ve Poisson regresyonunu okudu. Bu sayfa bir adım geri çekilip şu soruları cevaplar: Neden normal, Bernoulli, Poisson ve gamma dağılımlarının hepsi aynı GLM çerçevesine sığar? Neden logistic regression'da logit, Poisson'da log link "doğal" seçimdir? Model nasıl eğitilir? Logit yerine probit ya da cloglog ne zaman seçilir ve çıktıları nasıl yorumlanır? Cevabın merkezinde **exponential family** vardır: GLM'de kullanılan dağılımların ortak bir matematiksel kalıbı ve bu kalıbın verdiği hazır sonuçlar.

**Kısaca:** exponential family, GLM'de kullanılan dağılımların ortak kalıbıdır; ortalama, varyans, doğal link ve eğitim algoritması (IRLS) bu kalıptan doğrudan çıkar.

## Exponential family nedir?

**Exponential family**, olasılık fonksiyonu şu biçimde yazılabilen dağılımların ailesidir:

$$
p(y \mid \theta, \phi) = \exp\!\left( \frac{y\,\theta - A(\theta)}{\phi} + c(y, \phi) \right)
$$

**Terimler:**
- $y$: gözlenen değer (0/1, bir sayım, bir tutar).
- $\theta$: **natural parameter** (doğal parametre); dağılımın konumunu belirler ve $y$ ile doğrusal olarak çarpılır.
- $A(\theta)$: **log-partition function**; olasılıkların toplamının 1 olmasını sağlayan terim. Dağılımın bütün momentleri bundan türetilir.
- $\phi$: **dispersion parameter**; yayılımın ölçeği. Bernoulli ve Poisson'da 1'dir, normalde $\sigma^2$'dir.
- $c(y, \phi)$: $\theta$'ya bağlı olmayan, normalizasyon için gereken kalan terim.

Bu kalıbın gücü, $A(\theta)$'nın türevlerinin ortalamayı ve varyansı vermesidir. Olasılıkların integrali 1 olduğu için integralin $\theta$'ya göre türevi sıfırdır; bundan

$$
\mathbb{E}[y] = \mu = A'(\theta), \qquad \operatorname{Var}(y) = \phi\, A''(\theta) = \phi\, V(\mu)
$$

- $A'(\theta)$: $A$'nın birinci türevi, ortalamayı verir; $A''(\theta)$: ikinci türevi, varyansı ($\phi$ ile çarpılınca) verir.
- $\phi$: dispersion parameter, varyansı büyüten ya da küçülten ölçek (Poisson ve Bernoulli'de 1).

çıkar. $V(\mu)$'ye **variance function** denir: varyansın ortalamaya nasıl bağlı olduğunu söyler. GLM'de doğru dağılımı seçmek, aslında verideki varyans-ortalama ilişkisini seçmektir.

**Elle örnek: Bernoulli'yi kalıba sokmak.** Bir müşterinin kartı onaylanır ($y = 1$) ya da onaylanmaz ($y = 0$); onay olasılığı $p$.

| Adım | Hesap | Sonuç |
|---|---|---|
| 1 | Olasılık fonksiyonu | $p^y (1-p)^{1-y}$ |
| 2 | Logaritmayı alıp üsse yaz | $\exp\big(y \log p + (1-y)\log(1-p)\big)$ |
| 3 | $y$'li terimleri topla | $\exp\big(y \log\frac{p}{1-p} + \log(1-p)\big)$ |
| 4 | Natural parameter | $\theta = \log\frac{p}{1-p}$ (logit!) |
| 5 | $p$'yi $\theta$ cinsinden yaz, $A(\theta) = -\log(1-p)$ | $A(\theta) = \log(1 + e^\theta)$ |
| 6 | $A'(\theta)$ | $\frac{e^\theta}{1+e^\theta} = p$ (ortalama) |
| 7 | $A''(\theta)$ | $p(1-p)$ (varyans) |

Logit'in logistic regression'da neden "doğal" olduğu 4. adımda görünür: Bernoulli'nin natural parameter'ı tam olarak log-odds'tur.

Aynı işlem diğer dağılımlar için yapılınca şu tablo çıkar:

| Dağılım | Ne için? | Natural parameter $\theta$ | $A(\theta)$ | Variance function $V(\mu)$ | Canonical link |
|---|---|---|---|---|---|
| Normal | Sürekli, simetrik | $\mu$ | $\theta^2/2$ | 1 (sabit) | identity |
| Bernoulli / binomial | Evet-hayır, oran | $\log\frac{p}{1-p}$ | $\log(1+e^\theta)$ | $\mu(1-\mu)$ | logit |
| Poisson | Sayım | $\log\mu$ | $e^\theta$ | $\mu$ | log |
| Gamma | Pozitif, sağa çarpık tutar | $-1/\mu$ | $-\log(-\theta)$ | $\mu^2$ | inverse (pratikte log) |
| Inverse Gaussian | Pozitif, çok çarpık süre | $-1/(2\mu^2)$ | $-\sqrt{-2\theta}$ | $\mu^3$ | $1/\mu^2$ |

Variance function sütunu pratikte en önemli sütundur. Sayım verisinde varyans ortalamayla birlikte artar (Poisson); sigorta hasar tutarında standart sapma ortalamayla orantılı büyür (gamma, sabit coefficient of variation); normal dağılım ise varyansın sabit olduğunu varsayar.

**Kısaca:** exponential family'de ortalama $A'(\theta)$, varyans $\phi A''(\theta)$'dır; her dağılımın kendine özgü bir varyans-ortalama ilişkisi ve doğal bir linki vardır.

## Exponential family'nin hazır sonuçları

Bu kalıba uyan bir dağılım seçmek birkaç önemli özelliği bedavaya verir:

- **Sufficient statistic:** veri hakkında bilinmesi gereken her şey $\sum y_i$ (ve GLM'de $X^\top y$) içindedir; tek tek gözlemleri saklamaya gerek yoktur.
- **MLE moment eşleştirmedir:** log-likelihood'un türevi sıfıra eşitlenince canonical link ile $X^\top y = X^\top \hat\mu$ çıkar. Yani tahmin edilen ortalamalar, gözlenen değerlerle "her değişken yönünde" dengelenir. Sabit terimli bir logistic regression'da tahmin edilen olasılıkların ortalaması gözlenen oranın tam kendisidir.
- **Log-likelihood concave'dir:** canonical link ile tek bir global optimum vardır; local optimum sorunu yoktur.
- **Conjugate prior vardır:** [Bayesian ML](#bayesian-ml) sayfasındaki beta-binomial ve gamma-Poisson eşleşmeleri buradan gelir.
- **Maximum entropy:** belirli momentleri sabit tutan dağılımlar içinde en az varsayım yapan dağılım bir exponential family üyesidir (Jaynes).

**Kısaca:** exponential family yeterli istatistik, concave log-likelihood, moment eşleştirme ve conjugate prior'ı birlikte getirir; GLM'in bu kadar sağlam olmasının nedeni budur.

## GLM nasıl eğitilir: IRLS

GLM'de $g(\mu_i) = \eta_i = x_i^\top \beta$. Log-likelihood'u en büyük yapmak için Newton yöntemi (Fisher scoring) kullanılır. Exponential family yapısı sayesinde her Newton adımı bir **ağırlıklı en küçük kareler** problemine dönüşür; bu yüzden algoritmaya **iteratively reweighted least squares** (IRLS) denir:

$$
\beta^{(k+1)} = \big(X^\top W X\big)^{-1} X^\top W z, \qquad z_i = \eta_i + (y_i - \mu_i)\, g'(\mu_i), \qquad W_{ii} = \frac{1}{V(\mu_i)\, g'(\mu_i)^2}
$$

**Terimler:**
- $z_i$: **working response**; mevcut tahmin etrafında doğrusallaştırılmış yanıt.
- $W_{ii}$: gözlem ağırlığı. Varyansı büyük gözlemlerin ağırlığı küçüktür; canonical link'te $W_{ii} = V(\mu_i)$ olur (logit'te $\mu_i(1-\mu_i)$).
- $g'(\mu)$: link function'ın türevi.
- Her iterasyonda $\mu$ güncellenir, ağırlıklar yeniden hesaplanır ve yeni bir ağırlıklı regresyon çözülür.

Kart onayı verisinde (3000 başvuru, gelir ve gecikme sayısı) IRLS'in ilerleyişi:

| İterasyon | Sabit | Gelir | Gecikme | Log-likelihood |
|---|---|---|---|---|
| 1 | −0,217 | 0,786 | −0,379 | −1666,73 |
| 2 | −0,238 | 1,012 | −0,517 | −1646,96 |
| 3 | −0,239 | 1,045 | −0,540 | −1646,64 |
| 4 | −0,239 | 1,046 | −0,540 | −1646,64 |

Dört iterasyonda yakınsar; Newton yöntemi optimuma yakınken her adımda doğru basamak sayısını yaklaşık ikiye katlar (quadratic convergence). Statsmodels ve R'nin glm fonksiyonu tam olarak bu algoritmayı kullanır.

**Kısaca:** IRLS her adımda ağırlıklı bir regresyon çözer; ağırlıklar varyans fonksiyonundan gelir ve yakınsama genellikle birkaç iterasyon sürer.

## Probit, logit ve cloglog: aynı soru, farklı link

Evet-hayır bir sonucu modellemenin sezgisel bir yolu **latent variable** düşüncesidir: her başvurunun görünmeyen bir "onay skoru" vardır, $y^* = x^\top \beta + \varepsilon$, ve skor sıfırı geçerse başvuru onaylanır. Olasılık $P(y = 1) = P(\varepsilon > -x^\top\beta) = F(x^\top \beta)$ olur; link function, gizli hatanın dağılımı $F$'nin tersidir.

| Model | Gizli hata $\varepsilon$ | $P(y = 1)$ | Katsayının yorumu |
|---|---|---|---|
| Logit | Logistic (sd ≈ 1,81) | $\frac{1}{1 + e^{-\eta}}$ | $e^{\beta}$ = **odds ratio** |
| Probit | Standart normal (sd 1) | $\Phi(\eta)$ | $\beta$ = gizli skorda kaç standart sapmalık kayma |
| Cloglog | Gumbel (asimetrik) | $1 - e^{-e^\eta}$ | $e^{\beta}$ = **hazard ratio** |

**Terimler:**
- $\eta = x^\top \beta$: doğrusal tahmin.
- $\Phi$: standart normal CDF.
- Odds ratio: değişken bir birim artınca olasılık oranı $p/(1-p)$ kaç katına çıkar.
- Hazard ratio: cloglog, belirli bir sürede en az bir olayın gerçekleşme olasılığını modeller; katsayılar Cox modelindeki gibi olay hızının çarpanıdır ([survival analysis](#survival)).

Logit ve probit eğrileri ortada neredeyse aynıdır, yalnızca ölçekleri farklıdır. Logistic dağılımın standart sapması $\pi/\sqrt3 \approx 1{,}81$ olduğundan logit katsayıları probit katsayılarından yaklaşık 1,6-1,8 kat büyük çıkar. Bu yüzden katsayıları modeller arasında doğrudan karşılaştırmak yanlıştır. Karşılaştırılabilir olan, olasılık ölçeğindeki etkidir: **average marginal effect**, yani değişken biraz artınca tahmin edilen olasılığın ortalama ne kadar değiştiği.

Kart onayı verisinde üç modelin sonucu:

| | Logit | Probit | Cloglog |
|---|---|---|---|
| Gelir katsayısı | 1,046 | 0,622 | 0,777 |
| Gecikme katsayısı | −0,540 | −0,313 | −0,409 |
| AIC | 3299,3 | 3301,4 | 3300,9 |
| Gelirin ortalama marginal effect'i | 0,194 | 0,194 | 0,190 |

Katsayılar çok farklı görünür (logit/probit oranı 1,68 ve 1,72), ama gelirin olasılık üzerindeki etkisi üç modelde de neredeyse aynıdır: gelir bir standart sapma artınca onay olasılığı ortalama yaklaşık 19 puan artar. AIC farkları 2'nin altındadır; veri üç linki birbirinden ayırt edemez.

**Yorum: hangisini seçmeli?**
- **Logit:** odds ratio yorumu iş birimlerine anlatması en kolay olanıdır; kredi skorlamada (WoE + logistic) standarttır. Kuyrukları probit'ten biraz kalındır.
- **Probit:** gizli değişken normal varsayıldığında doğaldır. Ekonometride, Heckman seçim modelinde ve birden çok ilişkili ikili sonucun birlikte modellendiği durumlarda (multivariate probit) tercih edilir. Katsayısı doğrudan odds olarak okunamaz; marginal effect raporlanmalıdır.
- **Cloglog:** olay nadirse ya da bir dönemde "en az bir kez" olma olasılığı modelleniyorsa (ayrık zamanlı survival, bir ay içinde temerrüt) uygundur. Asimetriktir: olasılık 0'dan yavaş kalkar, 1'e hızlı yaklaşır.

**Kısaca:** logit, probit ve cloglog gizli hatanın dağılımında ayrılır; katsayıları farklı ölçektedir, bu yüzden modelleri marginal effect ve AIC ile karşılaştırmak gerekir.

<!-- sim -->

**Grafik nasıl okunur?** Mavi düz çizgi logit, pembe kesikli çizgi probit, siyah noktalı çizgi cloglog eğrisidir. Probit katsayılarını "logit ile aynı" bırakınca probit çok daha dik görünür. "Logit / 1,7" seçilince logit ile probit neredeyse üst üste biner; farkları yalnızca uçlardadır. Cloglog her iki durumda da asimetrik kalır. Alttaki kutular seçilen $x$'teki olasılığı ve eğimi, yani marginal effect'i gösterir.

## GLM çıktısını okumak

| Çıktı | Ne söyler? | Nasıl yorumlanır? |
|---|---|---|
| Katsayı ve link | $\eta$ ölçeğinde etki | Log link'te $e^\beta$ çarpan (rate ratio), logit'te odds ratio, probit'te gizli skorda sd kayması. |
| Standard error, z, p-value | Katsayının belirsizliği | Wald testine dayanır. Aşırı yayılım varsa SE'ler küçük çıkar, p-value'lar fazla iyimser olur. |
| Deviance | Modelin doymuş modele göre ne kadar kötü uyduğu | İç içe iki model arasındaki deviance farkı yaklaşık $\chi^2$ dağılır (likelihood ratio test). |
| Pearson $\chi^2$ / df | Dispersion tahmini | 1 civarında olmalı. Belirgin şekilde büyükse aşırı yayılım vardır: quasi-Poisson ya da negative binomial kullan. |
| AIC | Uyum ve karmaşıklık dengesi | Aynı veri üzerinde küçük olan tercih edilir; 2'den küçük farklar anlamlı değildir. |

**Aşırı yayılım örneği.** Gecikme sayılarını gelirle modelleyelim; veri aslında Poisson'dan daha değişken (negative binomial):

| | Poisson | Negative binomial ($\alpha = 0{,}5$) |
|---|---|---|
| Gelir katsayısı | 0,427 | 0,420 |
| Gelirin SE'si | 0,016 | 0,021 |
| Pearson $\chi^2$/df | 1,669 | 1,000 |
| AIC | 9632,9 | 9192,9 |

Katsayılar neredeyse aynıdır, yani Poisson ortalamayı doğru tahmin eder. Ama Pearson oranı 1,67'dir: varyans Poisson'ın varsaydığından %67 büyüktür ve Poisson standart hatayı yaklaşık %25 küçük gösterir. Negative binomial dispersion'ı 1'e getirir, SE'yi düzeltir ve AIC'yi 440 puan düşürür.

**Kısaca:** GLM çıktısında katsayıyı linke göre yorumla, dispersion'ı kontrol et ve modelleri deviance farkı ya da AIC ile karşılaştır.

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş |
|---|---|---|
| Canonical link şart mı? | McCullagh ve Nelder canonical link'in istatistiksel avantajlarını (yeterli istatistik, concave likelihood) vurgular. | Uygulamada gamma için log link, binomial için probit gibi canonical olmayan linkler yorumlanabilirlik için sıkça tercih edilir; seçim veriye uyuma göre yapılmalıdır. |
| Logit mi probit mi? | Ekonometri kitapları probit'i latent variable yorumu nedeniyle sıkça kullanır. | Biyoistatistik ve ML literatürü logit'i odds ratio yorumu ve hesaplama kolaylığı nedeniyle varsayılan alır; Agresti farkın pratikte nadiren önemli olduğunu belirtir. |
| Aşırı yayılıma çözüm | Quasi-likelihood (quasi-Poisson) yalnızca SE'leri düzeltir, en basit çözümdür. | Negative binomial tam bir olasılık modeli verdiği için AIC ve tahmin aralıkları kullanılabilir; Ver Hoef ve Boveng ikisinin ağırlıklandırmasının farklı olduğunu gösterir. |
| Marginal effect ya da katsayı | Ekonometri marginal effect raporlamayı standart sayar. | Epidemiyoloji odds ratio ve rate ratio'yu doğrudan raporlar, çünkü bunlar kovaryat değerlerinden bağımsızdır. |

## Python ile

Kod üç adımdan oluşuyor. İlk adım 3000 kart başvurusundan oluşan bir veride onay kararını logit, probit ve cloglog ile modeller; katsayıları, AIC'yi ve gelirin ortalama marginal effect'ini karşılaştırır. İkinci adım logit modelini IRLS ile elle eğitir ve iterasyonları gösterir. Üçüncü adım gecikme sayılarını Poisson ve negative binomial ile modelleyip dispersion'ı karşılaştırır.

```python
import numpy as np, pandas as pd
import statsmodels.api as sm
from scipy.stats import norm
pd.set_option("display.width", 200, "display.max_columns", None)

# 1) Kredi kartı başvurusu onayı: logit, probit ve cloglog ile aynı veri
rng = np.random.default_rng(7)
n = 3000
gelir = rng.normal(0, 1, n)                                     # standartlaştırılmış gelir
gecikme = rng.poisson(0.8, n)                                   # son bir yıldaki gecikme sayısı
z = -0.3 + 1.1 * gelir - 0.6 * gecikme + rng.logistic(size=n)   # latent "onay skoru"
y = (z > 0).astype(int)
X = sm.add_constant(np.column_stack([gelir, gecikme]))
B = sm.families.Binomial
modeller = {"logit": sm.GLM(y, X, family=B()).fit(),
            "probit": sm.GLM(y, X, family=B(sm.families.links.Probit())).fit(),
            "cloglog": sm.GLM(y, X, family=B(sm.families.links.CLogLog())).fit()}
tablo = pd.DataFrame({k: m.params for k, m in modeller.items()}, index=["sabit", "gelir", "gecikme"])
tablo.loc["AIC"] = [m.aic for m in modeller.values()]
tablo.loc["deviance"] = [m.deviance for m in modeller.values()]
print(tablo.round(3))
print("logit / probit katsayı oranı:", (modeller["logit"].params[1:] / modeller["probit"].params[1:]).round(2))

# ortalama marginal effect: gelir 1 sd artınca onay olasılığı kaç puan artar?
for k, m in modeller.items():
    eta = X @ m.params
    if k == "logit": dens = np.exp(eta) / (1 + np.exp(eta)) ** 2
    elif k == "probit": dens = norm.pdf(eta)
    else: dens = np.exp(eta - np.exp(eta))
    print(f"{k:8s} gelirin ortalama marginal effect'i: {np.mean(dens * m.params[1]):.3f}")

# 2) IRLS'i elle yaz: logit için Newton = ağırlıklı en küçük kareler
beta = np.zeros(3)
adimlar = []
for it in range(6):
    eta = X @ beta; mu = 1 / (1 + np.exp(-eta))
    W = mu * (1 - mu)                                           # varyans fonksiyonu V(μ) = μ(1-μ)
    zt = eta + (y - mu) / W                                     # çalışma yanıtı (working response)
    beta = np.linalg.solve(X.T @ (W[:, None] * X), X.T @ (W * zt))
    ll = np.sum(y * (X @ beta) - np.log1p(np.exp(X @ beta)))
    adimlar.append({"iterasyon": it + 1, "sabit": beta[0], "gelir": beta[1], "gecikme": beta[2], "log-likelihood": ll})
print(pd.DataFrame(adimlar).round(4))

# 3) Gecikme sayısı: Poisson mu negative binomial mı? Pearson dispersion ile karar
mu_true = np.exp(0.2 + 0.4 * gelir)
k_ = rng.negative_binomial(2, 2 / (2 + mu_true))                # aşırı yayılımlı sayım verisi
Xp = sm.add_constant(gelir)
po = sm.GLM(k_, Xp, family=sm.families.Poisson()).fit()
nb = sm.GLM(k_, Xp, family=sm.families.NegativeBinomial(alpha=0.5)).fit()
print(pd.DataFrame({"Poisson": [*po.params, po.bse[1], po.pearson_chi2 / po.df_resid, po.aic],
                    "NegBin (α=0.5)": [*nb.params, nb.bse[1], nb.pearson_chi2 / nb.df_resid, nb.aic]},
                   index=["sabit", "gelir", "gelir SE", "Pearson χ²/df", "AIC"]).round(3))
```

Çıktı:

```
             logit    probit   cloglog
sabit       -0.239    -0.148    -0.606
gelir        1.046     0.622     0.777
gecikme     -0.540    -0.313    -0.409
AIC       3299.280  3301.357  3300.911
deviance  3293.280  3295.357  3294.911
logit / probit katsayı oranı: [1.68 1.72]
logit    gelirin ortalama marginal effect'i: 0.194
probit   gelirin ortalama marginal effect'i: 0.194
cloglog  gelirin ortalama marginal effect'i: 0.190
   iterasyon   sabit   gelir  gecikme  log-likelihood
0          1 -0.2166  0.7860  -0.3786      -1666.7292
1          2 -0.2380  1.0123  -0.5171      -1646.9621
2          3 -0.2394  1.0453  -0.5398      -1646.6403
3          4 -0.2394  1.0459  -0.5403      -1646.6401
4          5 -0.2394  1.0459  -0.5403      -1646.6401
5          6 -0.2394  1.0459  -0.5403      -1646.6401
                Poisson  NegBin (α=0.5)
sabit             0.222           0.223
gelir             0.427           0.420
gelir SE          0.016           0.021
Pearson χ²/df     1.669           1.000
AIC            9632.913        9192.852
```

Elle yazılan IRLS dördüncü iterasyonda statsmodels'in logit katsayılarına (−0,239; 1,046; −0,540) tam olarak ulaşır. Logit ve probit katsayılarının oranı 1,68 ile 1,72 arasındadır ve teorinin söylediği aralıktadır. Üç modelin marginal effect'leri 0,190 ile 0,194 arasındadır: link seçimi yorumu değiştirmez, yalnızca katsayıların ölçeğini değiştirir. Poisson modelinde Pearson oranı 1,67 çıkar ve aşırı yayılımı gösterir; negative binomial bu oranı 1,00'e indirir.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Logit ve probit katsayılarını doğrudan karşılaştırmak | Probit etkisi "daha küçük" sanılıyor | Average marginal effect ya da olasılık ölçeğinde tahminler karşılaştır. |
| Aşırı yayılım | Pearson $\chi^2$/df belirgin şekilde 1'den büyük, p-value'lar çok küçük | Quasi-Poisson, negative binomial ya da robust (sandwich) standart hatalar kullan. |
| Yanlış variance function | Artıklar ortalamayla birlikte açılıyor | Varyans-ortalama ilişkisine bak: sabitse normal, $\mu$ ile artıyorsa Poisson, $\mu^2$ ile artıyorsa gamma. |
| Complete separation | Logit katsayıları sonsuza gidiyor, IRLS yakınsamıyor | Firth penalized regression, L2 regularization ya da kategorileri birleştirmek. |
| Nadir olay | Logit olasılıkları sistematik olarak sapıyor | Cloglog dene, King ve Zeng düzeltmesini ya da regularization kullan. |
| Sıfırların fazlalığı | Sayım verisinde gözlenen sıfır sayısı modelin tahmininden çok fazla | Zero-inflated ya da hurdle model kullan. |
| Link yanlış seçilmiş | Kalibrasyon eğrisi uçlarda bükülüyor | Alternatif linkleri AIC ve kalibrasyon grafiğiyle karşılaştır. |

## Kendini sına

1. Bir dağılımın exponential family'den olduğunu nasıl gösterirsin? Poisson için natural parameter'ı ve $A(\theta)$'yı bul.
2. $A'(\theta) = \mu$ eşitliği neden doğrudur? Türetmenin ana fikrini bir cümleyle açıkla.
3. Sigorta hasar tutarlarını modellerken neden normal yerine gamma dağılımı seçersin? Variance function açısından açıkla.
4. IRLS'te gözlem ağırlıkları nereden gelir? Logit'te hangi gözlemler daha az ağırlık alır?
5. Bir probit katsayısı 0,6 ise bunu nasıl yorumlarsın? Logit'te benzer bir katsayı kaç civarında olur?
6. Bir ay içinde temerrüde düşme olasılığını modellerken cloglog neden mantıklı bir seçimdir?
7. Poisson modelinde Pearson $\chi^2$/df = 2,5 çıktı. Bu neyi gösterir ve ne yaparsın?

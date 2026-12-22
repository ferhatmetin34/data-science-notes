## Neden bu konu?

Olasılık bölümündeki "Bayesian ve frequentist" konusu fikri gösterdi: prior, Bayes teoremi, posterior. Bu konu ise Bayesian inference'ı pratikte **yapmak** hakkında:

- Prior nasıl seçilir ve cevabı onun belirlemediğinden nasıl emin olunur
- Posterior nasıl özetlenir: point estimate'ler, credible interval'lar, tahminler
- Sadece "P(B > A)" değil, gerçek bir karar kuralıyla (expected loss) Bayesian A/B test
- Bayes factor'ler ve neden p-value'larla çelişebilecekleri
- Formül olmadığında bilgisayarlar posterior'ı nasıl bulur (MCMC, PyMC) ve hierarchical model'ler

> **Gerçek hayatta:** Bir doktor öksüren bir hasta görüyor. Hiçbir testten önce bir inancı zaten var: kışın öksürüklerin çoğu soğuk algınlığıdır (**prior**). Test sonucu (**veri**) bu inancı bir **posterior**'a günceller: "muhtemelen grip, %70". Sonra her hatanın bedelini tartarak tedaviye karar verir. Bu döngünün tamamı (prior, veri, posterior, karar) Bayesian inference'tır.

## Bayesian iş akışı

```mermaid
flowchart LR
    A[1. Model: veri nasıl üretildi?] --> B[2. Prior: önceden neye inanıyorduk?]
    B --> C[3. Posterior: veriyle güncelle]
    C --> D[4. Kontrol: simüle edilen veri gerçeğe benziyor mu?]
    D --> E[5. Karar: özetle, tahmin et, expected loss'u en küçük aksiyonu seç]
    D -- hayır --> A
```

$$\underbrace{p(\theta \mid \text{data})}_{\text{posterior}} \;\propto\; \underbrace{p(\text{data} \mid \theta)}_{\text{likelihood}} \times \underbrace{p(\theta)}_{\text{prior}}$$

- $\theta$: bilinmeyen parametre (ör. conversion oranı); $p(\theta)$: prior; $p(\text{data} \mid \theta)$: likelihood; $p(\theta \mid \text{data})$: posterior.

Likelihood, MLE konusundakiyle aynı. Tek yeni malzeme prior ve çıktı tek bir sayı yerine θ için bütün bir **dağılım**.

## Prior seçmek

| Tür | Örnek | Ne zaman |
|---|---|---|
| **Flat / uniform** | Bir oran için Beta(1, 1) | Gerçekten hiçbir şey bilmiyorsan; çok veriyle sorun olmaz. Sınırsız parametrelerde kötü davranabilir |
| **Weakly informative** | Beta(2, 8); standardize edilmiş bir coefficient için Normal(0, 2,5²) | Varsayılan seçim: saçma değerleri (%90 conversion rate, 1.000'lik coefficient) dışlar ama cevabı dayatmaz |
| **Informative** | 20 geçmiş deneyden ~%5 civarı için Beta(50, 950) | Sağlam ön bilgi varsa ve savunabiliyorsan |
| **Conjugate** | Binomial için Beta, Poisson için Gamma, normal mean için Normal | Kapalı formda posterior istediğinde (güncellemeler sadece toplama) |

**Prior'ı sanal veri gibi düşün.** Beta(α, β), α tanesi başarı olan yaklaşık α + β sanal gözlem gibi davranır. Beta(50, 950) yaklaşık 1.000 ziyaretçi değerindedir. Gerçek testinde 200 ziyaretçi varsa prior baskın çıkar: bu, açıklayabilmen gereken bir seçimdir.

**Prior sensitivity analysis:** analizi 2–3 makul prior ile çalıştır. Sonuç değişmiyorsa hikâyeyi prior yazmıyor demektir. Değişiyorsa veri tek başına karar vermek için çok ince demektir ve bunu raporlamak önemlidir.

<!-- fig:priorsens -->

> **Gerçek hayatta:** Yeni bir restoranın iki tane 5 yıldızlı yorumu var. Flat prior "muhtemelen mükemmel" der. Şehirdeki bütün restoranlara (çoğu 4,1 civarında) dayanan weakly informative bir prior ise "muhtemelen iyi, söylemek için erken" der. Yorum siteleri yerleri adil sıralamak için tam olarak bu tür bir shrinkage ("Bayesian average") kullanır.

### Çözümlü örnek: normal prior ile normal mean

Ortalama teslimat süresi μ. Geçen yıldan prior: μ ~ N(4,0 ; 0,5²) gün. Bu ay: n = 25 teslimat, $\bar x$ = 3,5 gün, σ = 1,5, yani SE = 1,5/5 = 0,3.

Toplanan şey precision'dır (1 / variance):
- Prior precision: 1 / 0,25 = 4. Veri precision: 1 / 0,09 = 11,1. Posterior precision: 15,1 → posterior SD = $1/\sqrt{15,1}$ = **0,257**.
- Posterior mean = precision ağırlıklı ortalama: $(4 \times 4,0 + 11,1 \times 3,5) / 15,1$ = **3,63** gün.

Veri tahmini 4,0'dan 3,5'e doğru yolun büyük kısmı kadar çekiyor, çünkü prior'ın neredeyse 3 katı precision taşıyor. %95 credible interval: 3,63 ± 1,96 × 0,257 = **[3,13 ; 4,13]**.

## Posterior'ı özetlemek

| Özet | Anlamı | Kullanım |
|---|---|---|
| Posterior mean | Posterior'ın ortalaması | Beklenen kare hatayı minimize eder |
| Posterior median | Her iki yanda %50 | Robust, mutlak hatayı minimize eder |
| MAP (mode) | Tepe noktası | Regularize edilmiş MLE'ye denk |
| Credible interval (equal-tailed) | Her kuyruktan %2,5 kesilir | "θ %95 olasılıkla burada" |
| HDI (highest density interval) | %95'i içeren en dar aralık | Çarpık posterior'lar için daha iyi |
| P(θ > eşik) | Doğrudan bir olasılık | "Churn'ün %10'un üstünde olma olasılığı" |
| Posterior predictive | **Yeni** verinin dağılımı | Tahminler, model kontrolleri |

**Aynı veriyle confidence ve credible interval.** Landing page: 40'ta 12 conversion.
- Frequentist %95 CI (Wilson): [0,18 ; 0,45]. Anlamı: yöntem gerçeği zamanın %95'inde yakalar.
- Flat prior ile Bayesian %95 credible interval, Beta(13, 29): [0,18 ; 0,46]. Anlamı: veri ve prior verildiğinde P(0,18 < θ < 0,46) = 0,95.
- Sektör prior'ı Beta(2, 18) ile → Beta(14, 46): [0,14 ; 0,35]. Daha dar ve daha aşağıda, çünkü prior %10'luk 20 sanal ziyaretçi ekliyor.

Flat prior ile iki aralık neredeyse aynı sayılar; fark, onlar hakkında ne **söyleyebildiğinde**. Informative bir prior ile sayılar da kayar.

**Posterior predictive check.** Posterior'dan yeni veri setleri simüle et ve gerçeğiyle karşılaştır. Gerçek verinde simüle edilen hiçbir veri setinde olmayan kadar çok sıfır ya da uzun bir kuyruk varsa, prior ne olursa olsun **model** yanlıştır.

## Bayesian A/B testing

<!-- sim:bayesab -->

Tek başına "P(B > A) = %97" bir karar değildir. B anlamsız bir 0,01 puanla daha iyi olabilir. Daha iyi bir kural **expected loss** kullanır:

$$\text{B'yi seçmenin expected loss'u} = E[\max(p_A - p_B, 0)]$$

- $p_A, p_B$: A ve B'nin gerçek (bilinmeyen) conversion oranları; $\max(p_A - p_B, 0)$: A daha iyiyse kaybedilen miktar, değilse 0; $E[\cdot]$: posterior üzerinden ortalama.

"B'yi yayınlarsam ve aslında A daha iyiyse, belirsizliğim üzerinden ortalamada ne kadar conversion kaybederim?" Bir **umursama eşiği** ε seç (ör. 0,1 puan conversion) ve:
- B'nin expected loss'u < ε ise B'yi yayınla.
- A'nın expected loss'u < ε ise A'da kal.
- Değilse veri toplamaya devam et.

**Çözümlü örnek (standard error konusundaki verinin aynısı).** A: 4.000'de 200 (%5,0), B: 4.000'de 240 (%6,0), flat prior'lar.

| Büyüklük | Değer |
|---|---|
| Posterior'lar | A ~ Beta(201, 3801), B ~ Beta(241, 3761) |
| P(B > A \| data) | **%97,5** |
| B − A için %95 credible interval | [0,00 ; 2,00] puan |
| P(B, 0,5 puandan fazla daha iyi) | %84 |
| B'yi yayınlarsak expected loss | **0,005 puan** |
| A'da kalırsak expected loss | 1,00 puan |

ε = 0,1 puan ile B'nin expected loss'u (0,005) eşiğin çok altında: **B'yi yayınla**. Aynı veride frequentist z-test ile karşılaştır: p ≈ 0,05, "sınırda". Bayesian versiyon sihirli şekilde daha fazla kanıt bulmuyor; farklı bir soru soruyor (hangi seçimde yanılmak daha ucuz?) ve buton rengi gibi geri alınabilir bir karar için genelde doğru soru budur.

**ROPE** (region of practical equivalence), "umursamaya değer bir fark var mı?" sorusu için benzer bir iş görür: B − A posterior'ının %95'i ±ε içindeyse versiyonları pratikte eşit ilan et.

> **Gerçek hayatta:** Bir mağaza iki ödeme sayfasını test ediyor. Bir hafta sonra P(B > A) = %80, ama B'yi seçmenin expected loss'u 0,02 puan conversion, yani ayda yaklaşık 3 sipariş. Ekip bunun umursadıkları seviyenin altında olduğuna karar veriyor, B'yi yayınlıyor ve "significance" için bir ay daha beklemek yerine sıradaki teste geçiyor.

## Bayes factor ve p-value

Bir **Bayes factor**, iki hipotezin veriyi ne kadar iyi tahmin ettiğini karşılaştırır:

$$BF_{10} = \frac{p(\text{data} \mid H_1)}{p(\text{data} \mid H_0)}$$

- $H_0$: "fark yok" hipotezi; $H_1$: "fark var" hipotezi; $p(\text{data} \mid H)$: o hipotez doğruysa bu veriyi görme olasılığı.

| $BF_{10}$ | $H_1$ lehine kanıt |
|---|---|
| 1 – 3 | Bahse değmez |
| 3 – 10 | Orta |
| 10 – 30 | Güçlü |
| > 100 | Kesin |

p-value'dan farklı olarak Bayes factor $H_0$ **lehine** de kanıt verebilir ($BF_{10} < 1/3$).

**Çözümlü örnek (yazı-tura).**
- $H_0$: para adil, p = 0,5. $H_1$: p bilinmiyor, 0 ile 1 arası her değer eşit olası (uniform prior).
- Veri: 100 atışta 62 tura.
- p-value (iki yönlü binomial test): **0,021**, "%5'te significant".
- Bayes factor: $p(\text{data} \mid H_0) = \binom{100}{62}0,5^{100}$, $p(\text{data} \mid H_1) = 1/101$ (uniform prior altında 0'dan 100'e her sayı eşit olası). $BF_{10}$ ≈ **2,2**: zayıf kanıt.

İkisi çelişiyor çünkü farklı sorular soruyorlar. p-value şunu sorar: "$H_0$ doğruysa veri şaşırtıcı mı?". Bayes factor şunu sorar: "hangi hipotez bu veriyi daha iyi tahmin etti?". $H_1$ bahislerini 0,05 ve 0,95 gibi saçma değerler dahil bütün p'lere dağıttı, bu yüzden 62'yi $H_0$'dan sadece biraz daha iyi tahmin etti.

**Lindley paradoksu (uç versiyon).** 100.000 atışta 50.500 tura. p-value = **0,0016**, "çok significant". Ama $BF_{10}$ ≈ 0,6, yani veri hafifçe adil parayı destekliyor. Devasa n ile küçücük sapmalar küçücük p-value'lar verir, oysa etki (%50,5 vs %50) gerçek hayatta önemsizdir. Ders: her zaman **effect size**'a bak; büyük veride "significant" anlamsız olabilir. (p-value tartışması hypothesis testing bölümünde devam ediyor.)

**Uyarı:** Bayes factor'ler $H_1$ altındaki prior'a çok bağlıdır. Daha geniş bir prior $H_1$'i daha kötü gösterir. Prior'ı raporla; kararlar için posterior aralıklarını ve expected loss'u tercih et.

## Bilgisayarlar posterior'ı nasıl hesaplar

| Yöntem | Fikir | Ne zaman |
|---|---|---|
| Conjugate formüller | Posterior aynı ailede; sadece parametreleri güncelle | Beta-binomial, Gamma-Poisson, Normal-normal |
| Grid approximation | prior × likelihood'u θ değerlerinden oluşan bir grid'de hesapla ve normalize et | 1–2 parametre, öğretim |
| **MCMC** (Metropolis, HMC, NUTS) | Uğradığı noktalar posterior'dan örnek olan bir random walk | Genel iş atı (PyMC, Stan) |
| Variational inference | Posterior'a yakın basit bir dağılımı optimizasyonla fit et | Çok büyük modeller, Bayesian deep learning |
| Laplace approximation | MAP etrafında bir normal | Hızlı, büyük n |

<!-- fig:mcmc -->

**MCMC diagnostics:** farklı başlangıç noktalarından birkaç chain çalıştır; trace plot'larının üst üste bindiğini ("tüylü tırtıllar"), $\hat R$ (R-hat) < 1,01 olduğunu ve effective sample size'ın (ESS) yüzlerce ya da daha fazla olduğunu kontrol et.

## Hierarchical model'ler: partial pooling

Beş mağaza, conversion sayıları: A 3/10, B 30/200, C 0/5, D 12/60, E 45/300.
- **No pooling** (her mağaza tek başına): A = %30, C = %0. Uç değerler, çünkü A ve C'nin örneklemleri çok küçük.
- **Complete pooling** (herkes için tek oran): her yerde 90/575 = %15,7. Gerçek farkları yok sayar.
- **Partial pooling** (hierarchical): her mağazanın oranı, kendisi bütün mağazalardan öğrenilen ortak bir dağılımdan geliyor, diyelim Beta(3, 17) (mean %15, 20 ziyaret değerinde). Posterior mean'ler:

| Mağaza | Ham | Partial pooling | Ne kadar kayıyor |
|---|---|---|---|
| A (3/10) | %30,0 | 6/30 = **%20,0** | Çok (az veri) |
| B (30/200) | %15,0 | 33/220 = **%15,0** | Hiç (zaten ortalamada) |
| C (0/5) | %0,0 | 3/25 = **%12,0** | Çok |
| D (12/60) | %20,0 | 15/80 = **%18,8** | Biraz |
| E (45/300) | %15,0 | 48/320 = **%15,0** | Hiç |

Küçük gruplar genel ortalamaya çekilir; büyük gruplar kendi tahminlerini korur. Bu **shrinkage**, hierarchical model'lerin çok sayıda küçük segment için (mağazalar, ürünler, ülkeler, birçok sayfadaki A/B testleri) neden bu kadar iyi olduğunu açıklar. ML'deki smoothing'li target encoding de aynı fikirdir.

## ML'de nerede karşımıza çıkar

| Yer | Bayesian fikir |
|---|---|
| Ridge / Lasso, weight decay | Gaussian / Laplace prior ile MAP |
| Naive Bayes smoothing, target encoding smoothing | Conjugate prior'lar, shrinkage |
| Thompson sampling (bandit'ler, öneriler) | Her kolun posterior'ından örnek çek, en iyi örneği oyna |
| Bayesian optimization (hyperparameter tuning) | Skor yüzeyi üzerinde Gaussian process (ya da TPE) posterior'ı |
| Deep learning'de belirsizlik | MC dropout, deep ensemble'lar, variational Bayesian ağlar |
| Probabilistic forecasting | Posterior predictive aralıkları (ör. Bayesian structural time series) |
| Marketing mix model'leri | Informative prior'lı hierarchical Bayesian regression |

## Problemler ve nasıl çözülür

**1. Cevabı prior belirliyor.**
- *Tespit:* sonuç makul prior'lar arasında tersine dönüyor; prior'ın efektif örneklem büyüklüğü (α + β), n ile kıyaslanabilir ya da ondan büyük.
- *Çözüm:* prior sensitivity analysis; weakly informative prior'lar; daha çok veri; sonuçları her prior altında raporla.
- *Örnek:* 40'ta 12 conversion. Flat prior: mean 0,31; Beta(2, 18): 0,23; Beta(50, 950): 0,06. Güçlü prior 40 gerçek ziyaretçiye karşı 1.000 ziyaretçi değerinde.

**2. Veriye uymayan bir model (posterior kesin ama yanlış).**
- *Tespit:* posterior predictive check'ler: simüle edilen veri gerçekten farklı görünüyor (çok az sıfır, çok ince kuyruklar, overdispersion).
- *Çözüm:* likelihood'u değiştir (Poisson yerine negative binomial, normal yerine Student-t), yapı ekle (gruplar, zaman).

**3. MCMC yakınsamamış.**
- *Tespit:* chain'ler üst üste binmiyor, R-hat > 1,01, düşük ESS, PyMC/Stan'de divergence uyarıları.
- *Çözüm:* daha çok tuning adımı, yeniden parametreleme (hierarchical model'ler için non-centered parameterization), scale'ler için daha güçlü prior'lar, modeli sadeleştirmek.

**4. Sadece P(B > A) ile karar vermek.**
- *Tespit:* P(B > A) üzerinde %95 eşiği, farkın büyüklüğünden bağımsız olarak bir p-value gibi kullanılıyor.
- *Çözüm:* umursama eşiğiyle expected loss ya da ROPE kullan. Durma kuralını testten önce belirle.

**5. Bayes factor'leri sağlam sanmak.**
- *Tespit:* $H_1$ altındaki prior genişliği değişince BF çok değişiyor.
- *Çözüm:* prior'ı raporla, bir duyarlılık aralığı göster, test etmek yerine tahmini (etkinin posterior'ı) tercih et.

## Python

```python
import numpy as np
from scipy import stats

# Expected loss ile conjugate A/B test
rng = np.random.default_rng(0)
a = rng.beta(1 + 200, 1 + 3800, 200_000)
b = rng.beta(1 + 240, 1 + 3760, 200_000)
d = b - a
print("P(B>A):", (d > 0).mean())
print("95% CrI:", np.percentile(d, [2.5, 97.5]))
print("Expected loss ship B:", np.maximum(-d, 0).mean(), " keep A:", np.maximum(d, 0).mean())

# Beta(14, 46) için credible interval
post = stats.beta(14, 46)
print(post.ppf([0.025, 0.975]))

# 100'de 62 tura için Bayes factor (H1 altında uniform prior)
k, n = 62, 100
bf10 = (1 / (n + 1)) / stats.binom.pmf(k, n, 0.5)
print(bf10, stats.binomtest(k, n, 0.5).pvalue)

# PyMC: mağaza conversion oranları için hierarchical model
import pymc as pm
import arviz as az
k_obs = np.array([3, 30, 0, 12, 45]); n_obs = np.array([10, 200, 5, 60, 300])
with pm.Model() as m:
    mu = pm.Beta("mu", 2, 8)                     # genel oran
    kappa = pm.Gamma("kappa", 2, 0.1)            # mağazalar ne kadar benzer
    theta = pm.Beta("theta", mu * kappa, (1 - mu) * kappa, shape=5)
    pm.Binomial("y", n=n_obs, p=theta, observed=k_obs)
    idata = pm.sample(2000, tune=1000, chains=4, random_seed=0)
print(az.summary(idata, var_names=["mu", "theta"]))   # r_hat ve ess_bulk'a bak
```

## Sık yapılan hatalar

- **"Bayesian cevabın varsayımı yok."** Frequentist cevabın bütün model varsayımları artı bir prior vardır.
- **Daha hoş bir sonuç için prior'ı veriyi gördükten sonra seçmek.**
- **Karmaşık bir modelde her şeye flat prior koymak:** kütlesinin çoğunu saçma değerlere verebilir.
- **Farkın büyüklüğü olmadan P(B > A) raporlamak.**
- **MCMC uyarılarını görmezden gelmek** (divergence'lar, R-hat).

## Kendini test et

<details><summary><b>1. Versiyon başına 30 ziyaretçiyle güçlü bir prior Beta(50, 950) P(B > A) = %55, flat prior ise %90 veriyor. Hangisini raporlarsın?</b></summary>

İkisini de, artı verinin tek başına karar vermek için çok ince olduğu sonucunu. Güçlü prior 30 gerçek ziyaretçiye karşı 1.000 sanal ziyaretçi değerinde, bu yüzden iki versiyonu da ~%5'e çekiyor ve farkı gizliyor. O prior gerçekten gerekçeliyse (çok sayıda geçmiş test) cevabı savunulabilir; değilse weakly informative bir prior kullan. Her iki durumda da geri alması pahalı bir karardan önce daha çok veri topla.
</details>

<details><summary><b>2. Bir A/B test P(B > A) = %99,9 veriyor, ama B'yi yayınlamanın expected loss'u çok küçük ve artışın credible interval'ı [0,01 ; 0,04] puan. B büyük bir kazanç mı?</b></summary>

Hayır. B'nin daha iyi olduğundan neredeyse eminiz, ama sadece önemsiz bir miktarla (0,01 ile 0,04 puan). Maliyeti yoksa yayınla; kutlama ve ciroyu oynatmasını bekleme. Bir farktan emin olmak, farkın büyüklüğü demek değildir.
</details>

<details><summary><b>3. 2 satışı ve 2 iadesi olan bir mağaza dashboard'da "%100 iade oranı" gösteriyor. Hierarchical bir model bunu nasıl değiştirir ve bu neden adil?</b></summary>

Mağazanın oranını, ne kadar az verisi olduğuna bağlı bir miktarda, bütün mağazaların ortalama iade oranına doğru büzer. 2 satışla tahmin genel ortalamanın yakınına düşer (ör. %10–20); 2.000 satışla mağazanın kendi oranı baskın olurdu. Adildir çünkü 2 satış kötü bir mağazayı kötü şanstan ayıramaz; model, verinin grup ortalamasını ancak yeterince veri olduğunda geçersiz kılmasına izin verir.
</details>

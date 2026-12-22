Sıradan bir model eğitildiğinde her parametre için tek bir sayı bulunur: regresyon eğimi $-0{,}92$, ağırlık matrisi şu değerler. **Bayesian ML**, parametreleri bilinmeyen sabitler olarak değil, belirsizliği olan rastgele değişkenler olarak ele alır ve eğitimin sonunda tek bir değer yerine bir **posterior dağılım** verir: "eğim büyük olasılıkla $-1{,}3$ ile $-0{,}5$ arasında". [Bayesian çıkarım](#bayes-cikarim) sayfası bu düşünceyi tek parametreli istatistik problemlerinde kurdu; bu sayfa onu makine öğrenmesi modellerine taşır ve posterior'un pratikte nasıl hesaplandığını anlatır: kapalı formül, **MCMC** (örnekleme), **variational inference** (yaklaşık optimizasyon), **Laplace approximation** ve fonksiyonlar üzerinde prior olan **Gaussian process**.

Bunun pratik değeri tahminlerin yanında güvenilir bir belirsizlik ölçüsü olmasıdır. Bir kredi modeli "bu müşterinin temerrüt olasılığı %3" dediğinde, bunun 30 benzer müşteriden mi yoksa 30.000'den mi öğrenildiği önemlidir. Bayesian model az veride ve verinin görmediği bölgelerde "emin değilim" diyebilir; tek değerli model aynı güvenle yanılır.

**Kısaca:** Bayesian ML parametrelerin ve tahminlerin dağılımını öğrenir; asıl iş posterior'u hesaplamaktır ve bunun için kapalı formül, MCMC, variational inference ve Laplace approximation kullanılır.

## Model üzerinde Bayes teoremi

Veri $\mathcal{D}$, model parametreleri $w$ olsun. Bayes teoremi:

$$
p(w \mid \mathcal{D}) = \frac{p(\mathcal{D} \mid w)\, p(w)}{p(\mathcal{D})}, \qquad p(\mathcal{D}) = \int p(\mathcal{D} \mid w)\, p(w)\, dw
$$

**Terimler:**
- $p(w)$: **prior**; veriyi görmeden önce parametreler hakkındaki inanç (örneğin "ağırlıklar sıfıra yakındır").
- $p(\mathcal{D} \mid w)$: **likelihood**; parametreler $w$ iken verinin görülme olasılığı. Sıradan eğitimde en büyük yapılan budur.
- $p(w \mid \mathcal{D})$: **posterior**; veriden sonra parametreler hakkındaki inanç.
- $p(\mathcal{D})$: **evidence** (marginal likelihood); bütün parametre değerleri üzerinden ortalama likelihood. Model karşılaştırmada kullanılır ve hesaplanması zor olan kısım budur.

Tahmin yaparken tek bir $w$ kullanılmaz; bütün olası $w$'ler posterior olasılıklarıyla ağırlıklandırılır. Buna **posterior predictive distribution** denir:

$$
p(y_* \mid x_*, \mathcal{D}) = \int p(y_* \mid x_*, w)\, p(w \mid \mathcal{D})\, dw
$$

**Terimler:**
- $x_*$, $y_*$: yeni girdi ve onun bilinmeyen çıktısı.
- $p(y_* \mid x_*, w)$: belirli bir $w$ ile modelin tahmini.
- İntegral: bütün parametre değerlerinin tahminlerinin ortalaması; parametre belirsizliği tahmin belirsizliğine böyle taşınır.

Tek değerli eğitimle bağlantı şudur: posterior'un modu **MAP** (maximum a posteriori) tahminidir ve $-\log p(w)$ terimi bir regularization cezasıdır. Gaussian prior L2 regularization'a (ridge), Laplace prior L1 regularization'a (lasso) karşılık gelir. Yani regularized bir model, posterior'un yalnızca tepe noktasını kullanan bir Bayesian modeldir; Bayesian yaklaşım tepenin çevresindeki genişliği de hesaba katar.

**Kısaca:** posterior prior ile likelihood'un çarpımıdır; tahmin bütün parametre değerlerinin ortalamasıdır ve MAP, regularized eğitimin Bayesian karşılığıdır.

## Kapalı form: Bayesian linear regression

Likelihood Gaussian ($y = w^\top x + \varepsilon$, $\varepsilon \sim \mathcal{N}(0, \sigma^2)$) ve prior Gaussian ($w \sim \mathcal{N}(0, \alpha^{-1} I)$) ise posterior da Gaussian'dır (conjugacy). Üsteki ikinci dereceden terimler toplanıp kare tamamlanınca şu çıkar:

$$
p(w \mid \mathcal{D}) = \mathcal{N}(m_N, S_N), \qquad S_N = \left(\alpha I + \tfrac{1}{\sigma^2} X^\top X\right)^{-1}, \qquad m_N = \tfrac{1}{\sigma^2} S_N X^\top y
$$

ve yeni bir noktada tahmin:

$$
p(y_* \mid x_*, \mathcal{D}) = \mathcal{N}\!\left(m_N^\top x_*,\; \sigma^2 + x_*^\top S_N x_*\right)
$$

**Terimler:**
- $X$: girdilerin $n \times d$ tasarım matrisi; $y$ çıktı vektörü.
- $\alpha$: prior precision (1 / prior varyansı); büyük $\alpha$ ağırlıkları sıfıra daha güçlü çeker. $m_N$ tam olarak ridge regresyon çözümüdür ve ceza katsayısı $\lambda = \alpha \sigma^2$'dir.
- $S_N$: posterior kovaryansı; veri arttıkça $X^\top X$ büyür ve $S_N$ küçülür.
- $\sigma^2$: gürültüden gelen, veriyle azalmayan belirsizlik (aleatoric uncertainty).
- $x_*^\top S_N x_*$: parametre belirsizliğinden gelen kısım (epistemic uncertainty); verinin seyrek olduğu yerlerde büyür.

**Elle örnek: tek parametreli model.** $y = w x + \varepsilon$, $\sigma = 1$, prior $w \sim \mathcal{N}(0, 1)$ ($\alpha = 1$). Üç gözlem: $(1;\, 2{,}1)$, $(2;\, 3{,}9)$, $(3;\, 6{,}2)$.

| Adım | Hesap | Sonuç |
|---|---|---|
| 1 | $\sum x_i^2 = 1 + 4 + 9$ | 14 |
| 2 | $\sum x_i y_i = 2{,}1 + 7{,}8 + 18{,}6$ | 28,5 |
| 3 | Posterior precision $= \alpha + \sum x_i^2/\sigma^2 = 1 + 14$ | 15 |
| 4 | $m_N = (\sum x_i y_i / \sigma^2) / 15$ | 1,90 |
| 5 | $s_N = 1/\sqrt{15}$ | 0,258 |
| 6 | Karşılaştırma: OLS $= 28{,}5 / 14$ | 2,036 |
| 7 | $x_* = 4$'te tahmin: $1{,}90 \times 4$ ve sd $\sqrt{1 + 16/15}$ | 7,60 ± 1,44 |

Prior eğimi sıfıra doğru biraz çeker (2,036 yerine 1,90). Precision'lar toplanır: prior bir gözlem değerinde bilgi katar, üç gözlem 14 değerinde. $x_* = 4$'teki tahminin belirsizliği gürültüden (1) ve eğim belirsizliğinden ($16/15$) gelir; $x_*$ büyüdükçe ikinci terim büyür.

**Kısaca:** Gaussian prior ve likelihood ile posterior kapalı formda Gaussian'dır; ortalaması ridge çözümüdür ve tahmin belirsizliği gürültü ile parametre belirsizliğinin toplamıdır.

<!-- sim -->

**Grafik nasıl okunur?** Pembe noktalar gözlemler, kesikli çizgi gerçek ilişki, ince mavi çizgiler posterior'dan çekilmiş 25 doğru, gölge bant %95 predictive aralıktır. Açık mavi zemin verinin bulunduğu bölgedir. Gözlem sayısını 1'e indirince doğrular geniş bir yelpaze çizer; veri aralığını daraltınca bant verinin dışında hızla genişler. Prior sd'sini 3'e indirince prior güçlenir, parametreleri sıfıra çeker ve doğru veriden uzaklaşır.

## MCMC: posterior'dan örnek çekmek

Logistic regression ya da bir sinir ağı gibi modellerde posterior kapalı forma sahip değildir; evidence integrali hesaplanamaz. **Markov chain Monte Carlo** (MCMC), posterior'u normalize etmeden ondan örnek çeken yöntemlerin genel adıdır. Fikir, durağan dağılımı (stationary distribution) posterior olan bir Markov zinciri kurmak ve zinciri uzun süre çalıştırıp ziyaret ettiği noktaları örnek olarak kullanmaktır.

**Metropolis-Hastings** en temel MCMC algoritmasıdır. Mevcut nokta $w$ iken bir aday $w'$ önerilir (örneğin $w' = w + \text{gürültü}$) ve aday şu olasılıkla kabul edilir:

$$
A(w \to w') = \min\!\left(1,\; \frac{p(\mathcal{D} \mid w')\,p(w')}{p(\mathcal{D} \mid w)\,p(w)} \cdot \frac{q(w \mid w')}{q(w' \mid w)}\right)
$$

**Terimler:**
- $q(w' \mid w)$: **proposal distribution**; simetrikse (Gaussian random walk) ikinci oran 1 olur.
- Oranda evidence $p(\mathcal{D})$ sadeleşir; posterior'u normalize etmeye gerek kalmaz. MCMC'yi mümkün kılan budur.
- Kabul edilmezse zincir aynı noktada kalır ve o nokta tekrar örnek olarak sayılır.

Neden çalışır? Bu kabul kuralı **detailed balance** koşulunu sağlar: $\pi(w)\,T(w \to w') = \pi(w')\,T(w' \to w)$. Yani posterior $\pi$ altında $w$'den $w'$'ye akış ile ters yöndeki akış eşittir; bu da $\pi$'nin zincirin durağan dağılımı olduğu anlamına gelir.

**Elle örnek: madeni para.** 10 atışta 7 yazı geldi, prior düzgün; posterior $\theta^7(1-\theta)^3$ ile orantılıdır (Beta(8, 4)). Başlangıç $\theta = 0{,}30$:

| Adım | Mevcut $\theta$ | Aday $\theta'$ | Oran $p(\theta')/p(\theta)$ | Kabul olasılığı | Uniform $u$ | Karar | Yeni $\theta$ |
|---|---|---|---|---|---|---|---|
| 1 | 0,30 | 0,45 | 8,288 | 1 | 0,62 | kabul | 0,45 |
| 2 | 0,45 | 0,62 | 3,108 | 1 | 0,80 | kabul | 0,62 |
| 3 | 0,62 | 0,95 | 0,045 | 0,045 | 0,30 | ret | 0,62 |
| 4 | 0,62 | 0,55 | 0,718 | 0,718 | 0,50 | kabul | 0,55 |
| 5 | 0,55 | 0,70 | 1,603 | 1 | 0,90 | kabul | 0,70 |

Daha olası bir noktaya her zaman gidilir (adım 1, 2, 5); daha az olası bir noktaya olasılık oranıyla gidilir (adım 4 kabul, adım 3 ret). Bu sayede zincir posterior'un yoğun bölgesinde daha çok zaman geçirir ama kuyrukları da ziyaret eder.

**Daha iyi örnekleyiciler.** Random walk yüksek boyutta yavaş ilerler. **Gibbs sampling** her parametreyi diğerleri verilmişken kendi koşullu dağılımından çeker; koşullu dağılımlar biliniyorsa kabul oranı 1'dir. **Hamiltonian Monte Carlo** (HMC) log-posterior'un gradient'ini kullanarak uzak ama olası noktalara atlar; **NUTS** onun adım sayısını kendi ayarlayan sürümüdür ve Stan ile PyMC'nin varsayılanıdır.

**Teşhis.** MCMC'nin sonucu ancak zincir yakınsadıysa güvenilirdir. İlk örnekler başlangıç noktasının etkisini taşıdığı için atılır (**burn-in**). Birkaç zincir farklı noktalardan başlatılır; zincirler arası ve zincir içi varyansı karşılaştıran **R-hat** 1,01'in altında olmalıdır. Ardışık örnekler birbirine bağımlı olduğu için **effective sample size** (ESS) gerçek örnek sayısından küçüktür ve tahminlerin standart hatası ESS'ye göre hesaplanır.

```mermaid
flowchart LR
  A["4 zinciri farklı noktalardan başlat"] --> B["Her adım: aday öner, kabul/ret"]
  B --> C["Burn-in örneklerini at"]
  C --> D{"R-hat < 1,01 ve ESS yeterli mi?"}
  D -->|hayır| E["Daha uzun çalıştır, adım boyunu ayarla, modeli yeniden parametrize et"]
  E --> B
  D -->|evet| F["Örneklerden ortalama, aralık ve tahmin hesapla"]
```

**Kısaca:** MCMC normalize edilmemiş posterior'dan örnek çeker; Metropolis-Hastings kabul oranıyla detailed balance'ı sağlar, HMC ve NUTS gradient ile hızlanır, R-hat ve ESS yakınsamayı kontrol eder.

## Variational inference: posterior'u optimizasyonla yaklaşık bulmak

MCMC kesin ama yavaştır; milyonlarca parametreli modellerde ve büyük verilerde pratik değildir. **Variational inference** (VI), posterior'u basit bir dağılım ailesinden (örneğin bağımsız Gaussian'lar) bir $q_\phi(w)$ ile yaklaşık temsil eder ve $\phi$'yi posterior'a en yakın olacak şekilde optimize eder. Yakınlık KL divergence ile ölçülür. Doğrudan $\mathrm{KL}(q \,\|\, p(w \mid \mathcal{D}))$ hesaplanamaz, çünkü içinde evidence vardır; ama log-evidence şöyle ayrışır:

$$
\log p(\mathcal{D}) = \underbrace{\mathbb{E}_{q}\big[\log p(\mathcal{D} \mid w)\big] - \mathrm{KL}\big(q(w) \,\|\, p(w)\big)}_{\text{ELBO}(\phi)} + \mathrm{KL}\big(q(w) \,\|\, p(w \mid \mathcal{D})\big)
$$

**Terimler:**
- **ELBO** (evidence lower bound): son KL terimi sıfırdan büyük olduğu için log-evidence'ın alt sınırıdır.
- $\mathbb{E}_{q}[\log p(\mathcal{D} \mid w)]$: veriye uyum terimi; $q$'dan çekilen parametrelerle verinin ortalama log-likelihood'u.
- $\mathrm{KL}(q \,\|\, p(w))$: $q$'yu prior'a yakın tutan regularization terimi.
- Sol taraf $\phi$'ye bağlı olmadığı için ELBO'yu en büyük yapmak, $q$ ile gerçek posterior arasındaki KL'yi en küçük yapmakla aynıdır.

ELBO'nun gradient'i **reparameterization trick** ile hesaplanır: $w = \mu + \sigma \odot \epsilon$, $\epsilon \sim \mathcal{N}(0, I)$ yazılınca rastgelelik $\epsilon$'a taşınır ve $\mu$, $\sigma$ üzerinden sıradan backpropagation yapılabilir. Mini-batch ile birleşince VI büyük veriye ölçeklenir (stochastic VI). Aynı ELBO, [generative models](#generative) sayfasındaki VAE'nin de kayıp fonksiyonudur.

KL'nin yönü önemlidir. $\mathrm{KL}(q \,\|\, p)$, $p$'nin küçük olduğu yerde $q$'nun büyük olmasını ağır cezalandırır; bu yüzden VI **mode-seeking** davranır ve posterior'un yayılımını küçümseme eğilimindedir. Ters yön $\mathrm{KL}(p \,\|\, q)$ **mass-covering** davranır ve momentleri eşler (expectation propagation bu yönü kullanır).

**Kısaca:** VI posterior'u basit bir $q$ ile yaklaşık temsil eder ve ELBO'yu en büyük yaparak bulur; hızlı ve ölçeklenebilirdir ama belirsizliği küçümseyebilir.

## Laplace approximation ve Gaussian process

**Laplace approximation** en basit yaklaşımdır: posterior'un modunu (MAP) bulur ve orada log-posterior'un ikinci türevinden (Hessian) bir Gaussian kurar: $p(w \mid \mathcal{D}) \approx \mathcal{N}(w_{\text{MAP}}, H^{-1})$. Ucuzdur ve posterior simetrik, tek tepeli olduğunda iyi çalışır; çarpık posterior'larda ortalamayı yanlış yere koyar.

**Gaussian process**, parametreler yerine doğrudan fonksiyonlar üzerine prior koyar: herhangi noktalardaki fonksiyon değerleri birlikte normal dağılır ve aralarındaki ilişkiyi bir kernel belirler. Regresyonda posterior kapalı formdadır ve Bayesian linear regression'ın sonsuz sayıda özelliğe genelleşmiş hâli olarak görülebilir. Formüller ve bir uygulama [Bayesian optimization](#bayesian-opt) sayfasında ayrıntılı anlatılır. GP'nin maliyeti gözlem sayısıyla $O(n^3)$ büyür, bu yüzden büyük veride sparse GP ya da inducing point yöntemleri kullanılır.

**Bayesian neural networks.** Sinir ağlarında tam posterior pratik değildir; yaygın yaklaşımlar VI (Bayes by Backprop), **MC dropout** (test sırasında dropout'u açık bırakıp birden çok tahmin almak, Gal ve Ghahramani bunun bir VI yaklaşımı olduğunu gösterir), **deep ensembles** (farklı başlangıçlardan eğitilmiş birkaç ağın ortalaması) ve son katmana Laplace approximation'dır.

**Kısaca:** Laplace approximation modda bir Gaussian kurar, GP fonksiyonlar üzerinde prior koyar; sinir ağlarında belirsizlik çoğunlukla MC dropout, deep ensembles ya da VI ile yaklaşık bulunur.

## Yöntemleri karşılaştırmak: fayda, zarar, kullanım alanı

| Yöntem | Nasıl çalışır? | Fayda | Zarar | Tipik kullanım |
|---|---|---|---|---|
| Kapalı form (conjugate) | Formülle | Kesin ve anında | Yalnızca uygun prior-likelihood çiftlerinde | Bayesian linear regression, beta-binomial A/B test |
| MCMC (NUTS) | Örnekleme | Asimptotik olarak kesin, çarpık ve çok tepeli posterior'ları yakalar | Yavaş; büyük veri ve çok parametrede pahalı; yakınsama kontrolü gerekir | Hierarchical modeller, risk modelleri, bilimsel analiz (Stan, PyMC) |
| Variational inference | Optimizasyon | Hızlı, mini-batch ile büyük veriye ölçeklenir | Belirsizliği küçümser, yaklaşım ailesine bağlı | VAE, topic model (LDA), büyük ölçekli Bayesian modeller |
| Laplace | Modda Gaussian | Çok ucuz, mevcut eğitimin üstüne eklenir | Çarpık posterior'da yanlış | Hızlı belirsizlik, GLM'ler, son katman Laplace |
| Gaussian process | Fonksiyon prior'ı | İyi kalibre belirsizlik, az veride güçlü | $O(n^3)$; yüksek boyutta zayıf | Bayesian optimization, zaman serisi, uzamsal veri |

**Ne zaman Bayesian ML?** Veri azsa, belirsizlik kararın parçasıysa (kredi limiti, tıbbi karar, stok), önceki bilgi varsa (önceki kampanyaların sonuçları) ya da gruplar arasında bilgi paylaşmak gerekiyorsa (hierarchical model). Veri çok büyük ve yalnızca nokta tahmini gerekiyorsa sıradan eğitim genellikle yeterlidir ve çok daha ucuzdur.

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş |
|---|---|---|
| Prior seçimi | Gelman ve ark. zayıf bilgilendirici (weakly informative) prior'ları önerir; prior bir modelleme kararıdır. | Objective Bayes okulu (Jeffreys, reference priors) prior'un veriden bağımsız ve olabildiğince "bilgisiz" olmasını savunur. |
| VI'ya güven | Blei ve ark. VI'yı büyük ölçek için pratik ve yeterli görür. | Yao ve ark. (2018) VI'nın varyansı sistematik olarak küçümsediğini, sonuçların PSIS gibi tanılarla kontrol edilmesi gerektiğini gösterir. |
| Sinir ağlarında Bayes | Wilson ve Izmailov Bayesian deep learning'in kalibrasyon ve genellemeyi iyileştirdiğini savunur. | Lakshminarayanan ve ark. basit deep ensembles'ın çoğu Bayesian yaklaşımdan daha iyi kalibre olduğunu gösterir. |
| MAP ve tam posterior | Bazı ML kitapları MAP'i Bayesian çerçevenin pratik bir kısayolu olarak sunar. | Diğerleri MAP'in parametre dönüşümüne bağlı olduğunu ve belirsizliği tamamen attığını vurgular. |

## Python ile

Kod üç adımdan oluşuyor. İlk adım altı gözlemli bir kahve satışı-sıcaklık verisinde Bayesian linear regression posterior'unu kapalı formla hesaplar ve verinin içinde ve dışında predictive aralığı karşılaştırır. İkinci adım 40 gözlemli bir logistic regression'ın posterior'unu kendi yazdığımız Metropolis-Hastings ile dört zincirde örnekler, R-hat ve ESS'yi hesaplar ve sonucu Laplace approximation ile karşılaştırır. Üçüncü adım bir Beta(2, 8) posterior'una iki farklı KL yönüyle Gaussian uydurur.

```python
import numpy as np, pandas as pd
pd.set_option("display.width", 200, "display.max_columns", None)
from scipy.stats import norm, beta
from scipy.optimize import minimize
from scipy.special import expit

# 1) Bayesian linear regression: kahve satışı ~ sıcaklık (az veri)
rng = np.random.default_rng(3)
x = rng.uniform(0, 30, 6); y = 50 - 1.2 * x + rng.normal(0, 4, 6)
X = np.column_stack([np.ones_like(x), x])
alpha, sigma = 1 / 10000, 4.0                     # zayıf prior: w ~ N(0, 100² I), gürültü σ = 4
S = np.linalg.inv(alpha * np.eye(2) + X.T @ X / sigma ** 2)   # posterior kovaryansı
m = S @ X.T @ y / sigma ** 2                                  # posterior ortalaması
ols = np.linalg.lstsq(X, y, rcond=None)[0]
print("OLS:", ols.round(3), "| posterior ortalama:", m.round(3), "| eğim sd:", np.sqrt(S[1, 1]).round(3))
for x0 in [15, 45]:                                # veri içinde ve dışında tahmin
    f = np.array([1, x0]); sd = np.sqrt(sigma ** 2 + f @ S @ f)
    print(f"x = {x0}: tahmin {f @ m:.1f}, %95 predictive aralık ±{1.96 * sd:.1f}")

# 2) MCMC: Metropolis-Hastings ile logistic regression posterior'u
rng = np.random.default_rng(0)
xs = rng.normal(0, 1, 40); ys = (rng.random(40) < expit(-0.5 + 1.5 * xs)).astype(float)
def log_post(w):                                   # prior N(0, 5²) + Bernoulli likelihood
    z = w[0] + w[1] * xs
    return -np.sum(w ** 2) / 50 + np.sum(ys * z - np.logaddexp(0, z))
def mh(seed, n=6000, step=0.5):
    r = np.random.default_rng(seed); w = r.normal(0, 2, 2); lp = log_post(w); out = []; acc = 0
    for _ in range(n):
        w2 = w + step * r.normal(size=2); lp2 = log_post(w2)
        if np.log(r.random()) < lp2 - lp:          # kabul olasılığı min(1, p(w')/p(w))
            w, lp = w2, lp2; acc += 1
        out.append(w.copy())
    return np.array(out[1000:]), acc / n           # ilk 1000 örnek burn-in
chains = [mh(s) for s in range(4)]
draws = np.array([c[0] for c in chains])          # (zincir, örnek, parametre)
def rhat(d):                                       # Gelman-Rubin
    n = d.shape[1]; B = n * d.mean(1).var(ddof=1); W = d.var(1, ddof=1).mean()
    return np.sqrt(((n - 1) / n * W + B / n) / W)
def ess(c):                                        # otokorelasyondan etkin örneklem
    c = c - c.mean(); ac = np.correlate(c, c, "full")[len(c) - 1:] / (c.var() * len(c))
    k = np.argmax(ac < 0.05); return len(c) / (1 + 2 * ac[1:k].sum())
# Laplace yaklaşımı: mod + Hessian
mode = minimize(lambda w: -log_post(w), [0, 0]).x
p = expit(mode[0] + mode[1] * xs); H = np.array([[np.sum(p * (1 - p)), np.sum(p * (1 - p) * xs)],
                                                 [np.sum(p * (1 - p) * xs), np.sum(p * (1 - p) * xs ** 2)]]) + np.eye(2) / 25
lap_sd = np.sqrt(np.diag(np.linalg.inv(H)))
print(pd.DataFrame({"parametre": ["w0 (sabit)", "w1 (eğim)"],
                    "MCMC ortalama": draws.reshape(-1, 2).mean(0), "MCMC sd": draws.reshape(-1, 2).std(0),
                    "Laplace mod": mode, "Laplace sd": lap_sd,
                    "R-hat": [rhat(draws[:, :, j]) for j in range(2)],
                    "ESS (zincir 1)": [ess(draws[0, :, j]) for j in range(2)]}).round(3))
print("kabul oranı:", round(np.mean([c[1] for c in chains]), 3))

# 3) Variational inference: Beta(2, 8) posterior'una Gaussian q uydur, iki KL yönü
grid = np.linspace(1e-4, 1 - 1e-4, 20001); p_ = beta.pdf(grid, 2, 8); dx = grid[1] - grid[0]
def kl_qp(t):                                      # KL(q || p): VI'nın kullandığı yön
    q = norm.pdf(grid, t[0], np.exp(t[1])); q = q / (q.sum() * dx)
    return np.sum(q * (np.log(q + 1e-300) - np.log(p_ + 1e-300))) * dx
def kl_pq(t):                                      # KL(p || q): EP benzeri yön
    q = norm.pdf(grid, t[0], np.exp(t[1])); q = q / (q.sum() * dx)
    return np.sum(p_ * (np.log(p_ + 1e-300) - np.log(q + 1e-300))) * dx
a = minimize(kl_qp, [0.2, np.log(0.1)], method="Nelder-Mead").x
b = minimize(kl_pq, [0.2, np.log(0.1)], method="Nelder-Mead").x
def ozet(dens):                                    # ızgarada ortalama, sd, mod
    w = dens / (dens.sum() * dx); mu = np.sum(grid * w) * dx
    return mu, np.sqrt(np.sum((grid - mu) ** 2 * w) * dx), grid[np.argmax(w)]
rows = [ozet(p_), ozet(norm.pdf(grid, a[0], np.exp(a[1]))), ozet(norm.pdf(grid, b[0], np.exp(b[1])))]
print(pd.DataFrame(rows, columns=["ortalama", "sd", "mod"],
                   index=["gerçek Beta(2,8)", "q: KL(q||p) en küçük (VI)", "q: KL(p||q) en küçük"]).round(3))
```

Çıktı:

```
OLS: [46.955 -0.923] | posterior ortalama: [46.917 -0.92 ] | eğim sd: 0.208
x = 15: tahmin 33.1, %95 predictive aralık ±8.6
x = 45: tahmin 5.5, %95 predictive aralık ±16.2
    parametre  MCMC ortalama  MCMC sd  Laplace mod  Laplace sd  R-hat  ESS (zincir 1)
0  w0 (sabit)         -0.295    0.375       -0.302       0.365  1.000         645.308
1   w1 (eğim)          1.778    0.624        1.609       0.596  1.002         325.395
kabul oranı: 0.524
                           ortalama     sd    mod
gerçek Beta(2,8)              0.200  0.121  0.125
q: KL(q||p) en küçük (VI)     0.203  0.117  0.173
q: KL(p||q) en küçük          0.200  0.121  0.162
```

Zayıf prior ile posterior ortalaması OLS'ye neredeyse eşittir; fark, predictive aralığın verinin içinde (x = 15) ±8,6 iken verinin dışında (x = 45) ±16,2'ye çıkmasıdır. Logistic regression'da R-hat 1,00 ve ESS yüzlercedir, zincirler yakınsamıştır. MCMC'nin eğim ortalaması 1,78 iken Laplace'ın modu 1,61'dir: posterior sağa çarpıktır ve modda kurulan simetrik Gaussian bunu kaçırır. VI yönündeki KL ($q \,\|\, p$) standart sapmayı 0,117 bulur, gerçek değer 0,121'dir; ters yön momentleri tam eşler. Fark küçük ama yönü teorinin söylediği gibidir: VI belirsizliği küçümser.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Fazla güçlü ya da yanlış prior | Sonuç veriden çok prior'u yansıtıyor | Prior predictive check yap (prior'dan veri üretip makul mü bak), zayıf bilgilendirici prior kullan, duyarlılık analizi yap. |
| Zincir yakınsamadı | R-hat > 1,01, zincirler farklı bölgelerde | Daha uzun çalıştır, NUTS kullan, modeli yeniden parametrize et (non-centered parametrization), değişkenleri ölçekle. |
| Düşük ESS | Örnekler çok bağımlı, aralıklar oynak | Adım boyunu ayarla (kabul oranı random walk için yaklaşık 0,23, HMC için 0,65-0,8), HMC ya da Gibbs kullan. |
| Divergent transitions (HMC) | Stan ya da PyMC uyarı veriyor | Hierarchical modellerde non-centered parametrization, target_accept'i artır. |
| VI belirsizliği küçümsüyor | Aralıklar çok dar, kalibrasyon kötü | Daha esnek bir aile (full-rank Gaussian, normalizing flow) kullan, sonucu MCMC ile küçük bir alt problemde karşılaştır. |
| Çok tepeli posterior | Farklı zincirler farklı modlarda kalıyor | Birden çok başlangıç, tempering yöntemleri; modelin tanımlanabilirliğini (label switching) kontrol et. |
| Hesaplama maliyeti | Büyük veride MCMC günler sürüyor | Stochastic VI, Laplace ya da deep ensembles; GP için sparse yöntemler. |

## Kendini sına

1. MAP tahmini ile ridge regresyon arasındaki bağlantı nedir? Prior varyansı küçülünce ne olur?
2. Tek parametreli örnekte prior varyansı 1 yerine 100 olsaydı posterior ortalama ve sd ne olurdu?
3. Predictive varyanstaki $\sigma^2$ ve $x_*^\top S_N x_*$ terimlerinden hangisi daha çok veriyle azalır? Neden?
4. Metropolis-Hastings'te evidence neden hesaplanmak zorunda değildir?
5. R-hat neyi ölçer ve 1,2 değeri ne anlama gelir?
6. ELBO'yu en büyük yapmak neden gerçek posterior'a yaklaşmak anlamına gelir?
7. Bir kredi temerrüt modelinde belirsizliği ölçmek için MCMC, VI ve deep ensembles arasında hangisini seçersin? Veri büyüklüğüne göre tartış.

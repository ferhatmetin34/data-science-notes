Bazı amaç fonksiyonlarının formülü yoktur; yalnızca bir girdi verip sonucu ölçebiliriz. Bir modelin hiperparametrelerini seçip doğrulama hatasını ölçmek saatler sürebilir; bir kahve kavurma süresini denemek bir parti kahve harcar; bir reklam kampanyasının bütçe dağılımını denemek bir hafta alır. Bu problemlere **black-box optimization** denir: fonksiyonun gradient'i bilinmez, her değerlendirme pahalıdır ve çoğu zaman gürültülüdür. **Bayesian optimization** (BO), şimdiye kadarki ölçümlerden fonksiyon hakkında olasılıksal bir model (**surrogate model**) kurup, bir sonraki ölçümü bu modelin "en çok bilgi ve kazanç vaat ettiği" yere yaparak az sayıda değerlendirmeyle en iyiye ulaşmaya çalışan yöntemdir.

BO iki parçadan oluşur. **Surrogate model**, çoğunlukla bir **Gaussian process** (GP), ölçülen noktalardan fonksiyonun her yerdeki değeri için bir tahmin ve bir belirsizlik verir. **Acquisition function** bu tahmin ile belirsizliği tek bir puana çevirir ve bir sonraki noktayı seçer. Bu seçimde iki istek birbiriyle yarışır: iyi bildiğimiz bölgenin yakınında aramak (**exploitation**) ve hiç bilmediğimiz bölgelere bakmak (**exploration**).

**Kısaca:** Bayesian optimization pahalı ve formülsüz fonksiyonları, ölçümlerden bir olasılık modeli kurup bir sonraki denemeyi bu modelle akıllıca seçerek az değerlendirmeyle en iyi yapar.

## Neden grid search ya da random search yetmez?

[Hiperparametre optimizasyonu](#hiperparametre) sayfasında gördüğümüz grid search ve random search her denemeyi öncekilerden bağımsız seçer: 20. deneme ilk 19'dan hiçbir şey öğrenmez. Değerlendirme ucuzsa bu sorun değildir. Ama her deneme bir saatlik model eğitimi ise, kötü olduğu belli olan bölgelere deneme harcamak pahalıdır. Gradient tabanlı yöntemler ([gradient descent](#optimizasyon)) ise türev ister ve gürültüye duyarlıdır. BO bu boşluğu doldurur: her yeni değerlendirme, önceki bütün değerlendirmelerden öğrenilenlerle seçilir.

Biçimsel olarak problem şudur:

$$
x^* = \arg\max_{x \in \mathcal{X}} f(x), \qquad y_i = f(x_i) + \varepsilon_i,\; \varepsilon_i \sim \mathcal{N}(0, \sigma_n^2)
$$

**Terimler:**
- $f$: bilinmeyen amaç fonksiyonu (doğrulama doğruluğu, tat puanı); yalnızca ölçülebilir.
- $\mathcal{X}$: arama uzayı; genellikle birkaç boyutlu bir kutu (her hiperparametre için bir aralık).
- $x_i$: $i$. denemede seçilen nokta; $y_i$ ölçülen değer.
- $\varepsilon_i$: ölçüm gürültüsü; $\sigma_n^2$ onun varyansı (gürültüsüz durumda 0).

**Kısaca:** grid ve random search öncekilerden öğrenmez, gradient yöntemleri türev ister; BO her denemeyi geçmiş bütün ölçümleri kullanarak seçer.

## Surrogate model: Gaussian process

**Gaussian process**, bir fonksiyon üzerine konan olasılık dağılımıdır: herhangi sonlu sayıda noktadaki fonksiyon değerlerinin birlikte çok değişkenli normal dağıldığını söyler. Bir GP iki şeyle tanımlanır: bir ortalama fonksiyonu $m(x)$ (çoğunlukla sabit) ve iki noktanın değerlerinin ne kadar birlikte hareket ettiğini söyleyen bir **kernel** $k(x, x')$. Kernel "birbirine yakın noktaların değerleri de yakındır" sezgisini sayıya çevirir. En yaygın iki kernel şunlardır:

$$
k_{\text{RBF}}(x, x') = \sigma_f^2 \exp\!\left(-\frac{\|x - x'\|^2}{2\ell^2}\right), \qquad
k_{\text{Matérn 5/2}}(r) = \sigma_f^2\left(1 + \frac{\sqrt5 r}{\ell} + \frac{5r^2}{3\ell^2}\right)\exp\!\left(-\frac{\sqrt5 r}{\ell}\right)
$$

**Terimler:**
- $\sigma_f^2$: signal variance; fonksiyonun ortalamadan ne kadar sapabildiği.
- $\ell$: **length scale**; fonksiyonun ne kadar uzaklıkta "unuttuğu". Küçük $\ell$ hızlı değişen, büyük $\ell$ düzgün bir fonksiyon varsayar.
- $r = \|x - x'\|$: iki nokta arasındaki uzaklık.
- RBF sonsuz kez türevlenebilir, çok düzgün fonksiyonlar varsayar; Matérn 5/2 iki kez türevlenebilir fonksiyonlar varsayar ve gerçek problemlerde daha gerçekçi olduğu için BO'da varsayılandır (Snoek ve ark., 2012).

**Posterior.** $n$ gözlem $(X, y)$ alındıktan sonra yeni bir $x$ noktasındaki değer de normal dağılır. Çok değişkenli normalin koşullu dağılım formülü doğrudan şunu verir:

$$
\mu(x) = m + k_*^\top (K + \sigma_n^2 I)^{-1}(y - m), \qquad
\sigma^2(x) = k(x, x) - k_*^\top (K + \sigma_n^2 I)^{-1} k_*
$$

**Terimler:**
- $K$: gözlem noktaları arasındaki $n \times n$ kernel matrisi, $K_{ij} = k(x_i, x_j)$.
- $k_*$: yeni nokta ile gözlem noktaları arasındaki kernel değerlerinin vektörü, $(k_*)_i = k(x, x_i)$.
- $\mu(x)$: posterior mean; $x$'teki en iyi tahmin. Gözlemlerin $k_*$ ile ağırlıklandırılmış bir birleşimidir.
- $\sigma^2(x)$: posterior variance; önceki belirsizlikten ($k(x,x)$) gözlemlerin açıkladığı kısım çıkarılır. Gözlem noktasında sıfıra yakındır, gözlemlerden uzaklaştıkça önceki değere döner.
- $\sigma_n^2 I$: gürültü terimi; gözlemlerin tam güvenilir olmadığını hesaba katar ve matrisin tersini sayısal olarak kararlı yapar.

Kernel parametreleri ($\ell$, $\sigma_f$, $\sigma_n$) elle seçilmez; **marginal likelihood** $\log p(y \mid X, \theta)$ en büyük yapılarak verilerden öğrenilir. Bu terim veriye uyumu ödüllendirir, gereksiz karmaşıklığı ($\log |K|$ terimi) cezalandırır; yani GP kendi içinde bir Occam's razor taşır (Rasmussen ve Williams, 2006).

**Kısaca:** GP her noktada bir tahmin $\mu(x)$ ve bir belirsizlik $\sigma(x)$ verir; ölçülen noktalarda belirsizlik sıfıra iner, uzaklaştıkça büyür ve kernel length scale'i bu büyümenin hızını belirler.

## Acquisition functions

Acquisition function, $\mu(x)$ ve $\sigma(x)$'i "bu noktayı ölçmek ne kadar değerli?" sorusunun cevabına çevirir. Şimdiye kadarki en iyi değer $f^+ = \max_i y_i$ olsun (en büyükleme).

**Probability of Improvement (PI)**, $x$'teki değerin $f^+$'yı geçme olasılığıdır:

$$
\text{PI}(x) = \Phi\!\left(\frac{\mu(x) - f^+ - \xi}{\sigma(x)}\right)
$$

- $\mu(x)$, $\sigma(x)$: $x$ noktasındaki tahmin ve belirsizlik; $f^+$: şimdiye kadarki en iyi değer.
- $\xi$: küçük bir pay (ör. 0,01); keşfi teşvik eder. $\Phi$: standart normal dağılımın birikimli dağılım fonksiyonu.

**Expected Improvement (EI)**, iyileşmenin büyüklüğünü de hesaba katar. İyileşme $I(x) = \max(f(x) - f^+, 0)$ rastgele bir değişkendir; $f(x) \sim \mathcal{N}(\mu, \sigma^2)$ altında beklenen değeri kapalı biçimde hesaplanır. $z = (\mu - f^+)/\sigma$ ile

$$
\mathbb{E}[I] = \int_{f^+}^{\infty} (t - f^+)\, \frac{1}{\sigma}\varphi\!\left(\frac{t - \mu}{\sigma}\right) dt
= (\mu - f^+)\,\Phi(z) + \sigma\,\varphi(z)
$$

olur (integralde $t = \mu + \sigma u$ değişken değişimi yapılır; birinci terim $\Phi$'yi, ikinci terim $\int u\varphi(u)\,du = \varphi$ özelliğini verir).

**Upper Confidence Bound (UCB)** iyimser bir tahmindir:

$$
\text{UCB}(x) = \mu(x) + \kappa\, \sigma(x)
$$

**Terimler:**
- $\Phi$, $\varphi$: standart normalin CDF'i ve yoğunluk fonksiyonu.
- $\xi \ge 0$: PI ve EI'da küçük bir pay; büyütülürse exploration artar.
- $(\mu - f^+)\Phi(z)$: EI'nın exploitation kısmı; tahminin en iyiden ne kadar iyi olduğu.
- $\sigma\varphi(z)$: EI'nın exploration kısmı; belirsizlik büyükse büyür.
- $\kappa$: UCB'nin keşif ağırlığı; Srinivas ve ark. (2010) uygun seçilen $\kappa_t$ ile GP-UCB'nin regret'inin alt-doğrusal büyüdüğünü, yani ortalama kaybın sıfıra gittiğini kanıtlar.

PI yalnızca olasılığa baktığı için $f^+$'nın hemen yanındaki küçük ama kesin iyileşmeleri tercih eder ve kolayca exploitation'a sıkışır. EI ve UCB, belirsizliği açıkça ödüllendirdiği için daha dengelidir; pratikte EI varsayılan seçimdir.

**Kısaca:** acquisition function tahmini ve belirsizliği tek bir puana çevirir; PI exploitation'a kayar, EI ve UCB exploration ile exploitation'ı dengeler.

## Elle bir örnek: üç tadımla sıradaki kavurma süresi

Bir kahveci ek kavurma süresini ($x$, dakika) seçiyor; her deneme bir parti kahve harcıyor. Tat puanları ortalamadan sapma olarak ölçülmüş: $x = 0$'da 1,0, $x = 2$'de 2,0, $x = 4$'te 0,5. RBF kernel ($\ell = 1$, $\sigma_f = 1$), gürültüsüz ve $m = 0$ kabul edelim. Sıradaki deneme için $x = 1$ adayını adım adım değerlendirelim:

| Adım | Hesap | Sonuç |
|---|---|---|
| 1 | Kernel matrisi $K_{ij} = e^{-(x_i - x_j)^2/2}$ | köşegen 1; $e^{-2} = 0{,}135$; $e^{-8} \approx 0{,}0003$ |
| 2 | $\alpha = K^{-1} y$ | $(0{,}747;\; 1{,}865;\; 0{,}247)$ |
| 3 | $k_* = (e^{-1/2}, e^{-1/2}, e^{-9/2})$ | $(0{,}607;\; 0{,}607;\; 0{,}011)$ |
| 4 | $\mu(1) = k_*^\top \alpha$ | 1,588 |
| 5 | $\sigma^2(1) = 1 - k_*^\top K^{-1} k_*$ | $1 - 0{,}652 = 0{,}348$, yani $\sigma = 0{,}590$ |
| 6 | $z = (1{,}588 - 2{,}0)/0{,}590$ | $-0{,}699$ |
| 7 | $\text{EI} = -0{,}412 \times \Phi(-0{,}699) + 0{,}590 \times \varphi(-0{,}699)$ | $-0{,}100 + 0{,}184 = 0{,}084$ |

Aynı hesabı başka adaylar için yapınca:

| Aday $x$ | $\mu(x)$ | $\sigma(x)$ | EI | UCB ($\kappa = 2$) |
|---|---|---|---|---|
| 1,0 | 1,588 | 0,590 | **0,084** | **2,768** |
| 2,5 | 1,759 | 0,416 | 0,073 | 2,591 |
| 3,0 | 1,290 | 0,590 | 0,033 | 2,470 |
| 5,0 | 0,171 | 0,792 | 0,003 | 1,754 |

$x = 2{,}5$ en yüksek tahmine sahip ama belirsizliği düşük; $x = 1$ tahminde biraz geride ama belirsizliği daha yüksek ve EI onu seçer. $x = 5$ en belirsiz nokta ama tahmini o kadar düşük ki iyileşme vaat etmiyor. EI'nın iki teriminin dengesi tam olarak budur.

```mermaid
flowchart LR
  A["Başlangıç: birkaç rastgele nokta ölç"] --> B["GP'yi gözlemlere uydur<br/>(kernel parametreleri marginal likelihood ile)"]
  B --> C["Acquisition function'ı arama uzayında en büyük yap"]
  C --> D["Seçilen noktayı ölç (pahalı adım)"]
  D --> E{"Bütçe bitti mi?"}
  E -->|hayır| B
  E -->|evet| F["Ölçülen en iyi noktayı döndür"]
```

**Kısaca:** GP posterior'u birkaç matris işlemiyle hesaplanır; EI, tahmini yüksek ama kesin nokta ile tahmini biraz düşük ama belirsiz nokta arasında seçim yapar.

<!-- sim -->

**Grafik nasıl okunur?** Üstteki grafikte gri kesikli eğri bilinmeyen fonksiyon, mavi eğri GP'nin tahmini $\mu(x)$, açık mavi bant $\mu \pm 2\sigma$, siyah noktalar ölçümler, pembe dikey çizgi sıradaki ölçümdür. Alttaki eğri acquisition function'dır; pembe nokta onun en büyük olduğu yerdir. Değerlendirme sayısını artırınca bant ölçülen noktaların çevresinde daralır. EI ya da UCB ile $\ell = 0{,}5$'te 12 değerlendirmede 3,94'teki dar tepe bulunur; $\ell$ büyükken GP fonksiyonu fazla düzgün sanır ve tepeyi kaçırır; PI ise bilinen en iyinin yanında küçük adımlarla ilerler.

## Pratikte Bayesian optimization

**Ne zaman uygun?** BO, değerlendirmenin pahalı olduğu, boyutun düşük olduğu (genellikle 20'nin altı) ve bütçenin onlar ya da yüzlerle ölçüldüğü problemlerde parlar. GP'nin maliyeti gözlem sayısıyla $O(n^3)$ büyüdüğü için binlerce değerlendirme yapılabiliyorsa daha basit yöntemler yeterlidir.

**Kategorik ve koşullu parametreler.** GP sürekli uzaylarda doğaldır. "Optimizer adam ise learning rate şu aralıkta" gibi koşullu yapılarda **Tree-structured Parzen Estimator** (TPE) kullanılır: iyi ve kötü denemelerin yoğunluklarını ayrı ayrı modelleyip $\ell(x)/g(x)$ oranını en büyük yapar (Bergstra ve ark., 2011). Optuna'nın varsayılan sampler'ı TPE'dir; [hiperparametre optimizasyonu](#hiperparametre) sayfası onu ayrıntılı anlatır. Random forest surrogate kullanan SMAC da aynı ihtiyacı karşılar.

**Paralel ve erken durdurma.** Aynı anda birkaç deneme çalıştırmak için **batch BO** (örneğin q-EI ya da "kriging believer") kullanılır. Kötü denemeleri erken kesmek için BO, Hyperband ya da successive halving ile birleştirilir (BOHB).

**Diğer black-box yöntemleri.** Gürültüsüz ve ucuz değerlendirmelerde Nelder-Mead simplex ya da Powell; orta boyutlu sürekli problemlerde CMA-ES (evolution strategy); çok büyük ve kombinatoryal uzaylarda [metaheuristic](#heuristik-temel) yöntemler kullanılır. Simülasyonla ölçülen amaçlar ([stochastic optimization](#stochastic-or)) BO'nun tipik kullanım alanıdır.

**Kısaca:** BO düşük boyutlu, pahalı problemler içindir; koşullu uzaylar için TPE, paralellik için batch BO, erken durdurma için BOHB kullanılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş |
|---|---|---|
| Varsayılan acquisition | Snoek ve ark. (2012) ve çoğu kütüphane EI'yı varsayılan alır. | Srinivas ve ark. (2010) teorik garantisi olan GP-UCB'yi önerir; Hernández-Lobato ve ark. bilgi tabanlı yöntemleri (entropy search) savunur. |
| Kernel | Rasmussen ve Williams RBF'yi temel örnek olarak kullanır. | Snoek ve ark. RBF'nin gerçek problemler için fazla düzgün olduğunu, Matérn 5/2'nin daha iyi olduğunu gösterir. |
| GP mi TPE mi? | GP tabanlı BO sürekli ve düşük boyutlu uzaylarda daha örnek verimlidir. | Bergstra ve ark. TPE'nin kategorik, koşullu ve yüksek boyutlu uzaylarda daha pratik olduğunu savunur. |
| Random search'ün yeri | BO literatürü random search'ü yenilmesi gereken taban çizgisi olarak görür. | Li ve ark. (Hyperband) iki kat bütçeli random search'ün birçok BO yöntemiyle başa baş olduğunu gösterir. |

## Python ile

Kod iki adımdan oluşuyor. İlk adım kahve örneğindeki GP posterior'unu NumPy ile elle hesaplar, EI ve UCB'yi bulur ve sonucu scikit-learn'ün GaussianProcessRegressor'ı ile karşılaştırır. İkinci adım iki boyutlu Branin test fonksiyonunda (en küçük değer 0,398) Matérn 5/2 kernel'li GP ve EI ile 25 değerlendirmelik bir BO döngüsü çalıştırır ve sonucu 10 tekrar üzerinden random search ile karşılaştırır. Branin en küçüklenen bir fonksiyon olduğu için EI formülünde işaretler ters çevrilmiştir.

```python
import numpy as np, pandas as pd
from scipy.stats import norm
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, Matern, ConstantKernel
from sklearn.exceptions import ConvergenceWarning
import warnings
warnings.filterwarnings("ignore", category=ConvergenceWarning)   # erken adımlarda kernel sınırı uyarıları

# 1) Elle örnek: 3 tadım, RBF kernel (ℓ = 1, σ_f = 1), gürültüsüz
def rbf(a, b, l=1.0):
    return np.exp(-(a[:, None] - b[None, :]) ** 2 / (2 * l ** 2))
X = np.array([0.0, 2.0, 4.0]); y = np.array([1.0, 2.0, 0.5])
K = rbf(X, X) + 1e-9 * np.eye(3)
def posterior(xs, X=X, y=y, K=K, l=1.0):
    ks = rbf(xs, X, l)
    mu = ks @ np.linalg.solve(K, y)
    var = 1 - np.sum(ks * np.linalg.solve(K, ks.T).T, axis=1)
    return mu, np.sqrt(np.maximum(var, 1e-12))
def ei(mu, sd, best, xi=0.0):
    z = (mu - best - xi) / sd
    return (mu - best - xi) * norm.cdf(z) + sd * norm.pdf(z)
xs = np.array([1.0, 2.5, 3.0, 5.0])
mu, sd = posterior(xs)
print(pd.DataFrame({"x": xs, "μ(x)": mu, "σ(x)": sd, "EI": ei(mu, sd, y.max()),
                    "UCB (κ=2)": mu + 2 * sd}).round(3))

# sklearn ile aynı posterior (kernel sabit tutulur)
gp = GaussianProcessRegressor(kernel=RBF(1.0, "fixed"), alpha=1e-9, optimizer=None).fit(X[:, None], y)
m2, s2 = gp.predict(xs[:, None], return_std=True)
print("sklearn μ:", m2.round(3), "σ:", s2.round(3))

# 2) Bayesian optimization döngüsü: Branin fonksiyonu (min 0.398), 25 değerlendirme
def branin(x):
    a, b, c, r, s, t = 1, 5.1 / (4 * np.pi ** 2), 5 / np.pi, 6, 10, 1 / (8 * np.pi)
    return a * (x[:, 1] - b * x[:, 0] ** 2 + c * x[:, 0] - r) ** 2 + s * (1 - t) * np.cos(x[:, 0]) + s
lo, hi = np.array([-5, 0]), np.array([10, 15])
def bo(seed, n_init=5, n_iter=20):
    r = np.random.default_rng(seed)
    Xo = lo + (hi - lo) * r.random((n_init, 2)); yo = branin(Xo)
    for _ in range(n_iter):
        k = ConstantKernel(1.0, (1e-2, 1e2)) * Matern([3.0, 3.0], (0.3, 30), nu=2.5)
        g = GaussianProcessRegressor(k, alpha=1e-6, normalize_y=True, n_restarts_optimizer=2,
                                     random_state=0).fit(Xo, yo)
        cand = lo + (hi - lo) * r.random((3000, 2))
        m, s = g.predict(cand, return_std=True)
        z = (yo.min() - m) / np.maximum(s, 1e-9)            # minimizasyon için EI
        e = (yo.min() - m) * norm.cdf(z) + s * norm.pdf(z)
        xn = cand[np.argmax(e)][None, :]
        Xo = np.vstack([Xo, xn]); yo = np.append(yo, branin(xn))
    return np.minimum.accumulate(yo)
def random_search(seed, n=25):
    r = np.random.default_rng(seed)
    return np.minimum.accumulate(branin(lo + (hi - lo) * r.random((n, 2))))
B = np.array([bo(s) for s in range(10)]); R = np.array([random_search(s) for s in range(10)])
print(pd.DataFrame({"değerlendirme": [5, 10, 15, 25],
                    "BO en iyi (ortalama)": B[:, [4, 9, 14, 24]].mean(0).round(3),
                    "random search en iyi (ortalama)": R[:, [4, 9, 14, 24]].mean(0).round(3)}))
for n in [100, 400]:
    print(f"random search {n} değerlendirme, en iyi (ortalama):",
          round(np.mean([random_search(s_, n)[-1] for s_ in range(10)]), 3))
```

Çıktı:

```
     x   μ(x)   σ(x)     EI  UCB (κ=2)
0  1.0  1.588  0.590  0.084      2.768
1  2.5  1.759  0.416  0.073      2.591
2  3.0  1.290  0.590  0.033      2.470
3  5.0  0.171  0.792  0.003      1.754
sklearn μ: [1.588 1.759 1.29  0.171] σ: [0.59  0.416 0.59  0.792]
   değerlendirme  BO en iyi (ortalama)  random search en iyi (ortalama)
0              5                10.767                           10.767
1             10                 3.174                            7.226
2             15                 1.197                            3.941
3             25                 0.432                            2.263
random search 100 değerlendirme, en iyi (ortalama): 0.839
random search 400 değerlendirme, en iyi (ortalama): 0.547
```

Elle bulduğumuz değerler (μ = 1,588, σ = 0,590, EI = 0,084) NumPy'da ve scikit-learn'de aynı çıkar. Branin'de iki yöntem aynı 5 rastgele başlangıç noktasını paylaştığı için 5. değerlendirmede ikisi de 10,767'dedir. Sonrasında BO hızla ayrılır: 25 değerlendirmede ortalama 0,432'ye, yani gerçek minimumun (0,398) çok yakınına ulaşır. Random search aynı bütçeyle 2,263'te kalır; 400 değerlendirmeyle bile 0,547'de durur. BO bu örnekte random search'ün 16 katı bütçesinden daha iyi sonuç verir.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Yanlış length scale | GP her yerde düz ya da her noktada zikzak çiziyor | Kernel parametrelerini marginal likelihood ile öğren, makul sınırlar koy, girdileri [0, 1] aralığına ölçekle. |
| Aşırı exploitation | Denemeler bilinen en iyinin etrafında toplanıyor | EI'da $\xi$'yi büyüt, UCB'de $\kappa$'yı artır ya da PI yerine EI kullan. |
| Gürültüyü hesaba katmamak | GP gürültüyü sinyal sanıp aşırı uyuyor | Gürültü terimi $\sigma_n^2$'yi (WhiteKernel ya da alpha) modele ekle; en iyiyi tek ölçüm yerine posterior mean'e göre seç. |
| Yüksek boyut | 20'den fazla parametrede BO random search'ü geçemiyor | Önemli parametreleri seç, TPE ya da random embedding (REMBO), trust-region BO (TuRBO) dene. |
| Kategorik ve koşullu parametreler | GP'ye uygun bir kernel tanımlanamıyor | TPE (Optuna) ya da SMAC kullan. |
| Ölçek değişimi (log ölçek) | Learning rate gibi parametrelerde iyi bölge küçük bir köşeye sıkışıyor | Parametreyi log ölçekte ara. |
| GP maliyeti | Yüzlerce gözlemden sonra her adım yavaşlıyor | Sparse GP, random forest surrogate ya da TPE kullan. |

## Kendini sına

1. Bayesian optimization neden pahalı fonksiyonlar için uygundur, ucuz fonksiyonlarda neden gerekli değildir?
2. GP posterior variance'ı neden gözlem noktalarında sıfıra iner? Formüldeki hangi terim bunu sağlar?
3. Length scale $\ell$ çok küçük seçilirse GP'nin tahmini ve belirsizliği nasıl görünür?
4. EI'nın kapalı formundaki iki terimden hangisi exploration'ı, hangisi exploitation'ı temsil eder?
5. Kahve örneğinde $x = 2{,}5$'in tahmini daha yüksekken EI neden $x = 1$'i seçti?
6. PI neden exploitation'a sıkışma eğilimindedir?
7. On iki kategorik ve koşullu hiperparametresi olan bir model için GP tabanlı BO mu, TPE mi seçersin? Neden?

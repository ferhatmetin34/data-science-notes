## Neden bu konu?

Bir population hakkında bilmek istediğimiz her şey bir **parameter**'dır: gerçek conversion rate, ortalama teslimat süresi, bir makinenin arıza oranı. Onu hiç görmeyiz. Sadece bir örneklem görürüz ve ondan yakın olmasını umduğumuz bir sayı hesaplarız. Bu konu iki soruya cevap veriyor:

1. Bir parametreyi tahmin etmek için kullanılan bir "tarif"i **iyi** yapan nedir? (unbiasedness, consistency, efficiency, MSE)
2. Neredeyse her model için çalışan genel bir tarif var mı? (evet: **maximum likelihood**; linear regression, logistic regression ve deep learning'in büyük kısmının arkasındaki motor)

> **Gerçek hayatta:** Bir aşçı koca bir tencerenin tuzunu anlamak için bir kaşık tadar. Tenceredeki tuz seviyesi **parameter**'dır. "Karıştır, sonra bir kaşık tat" **estimator**'dır (tarif). Bugün "biraz tuzlu" demek **estimate**'tir (tarifin bugünkü kaşığa uygulanmış sonucu). Kötü bir tarif "karıştırmadan sadece üstten tat" olurdu: ne kadar dikkatli tadarsan tat, sistematik olarak yanlıştır.

## Üç kelime: parameter, estimator, estimate

| Kelime | Sembol | Nedir | Örnek |
|---|---|---|---|
| Parameter | $\theta$ (ör. $\mu$, $p$, $\lambda$) | Population hakkında sabit, bilinmeyen bir sayı | Churn eden müşterilerin gerçek oranı |
| Estimator | $\hat{\theta}$ = örneklemin bir fonksiyonu | Bir tarif: "veriyi al, şunu yap" | "Örneklemdeki churn edenleri say, n'e böl" |
| Estimate | bir sayı, ör. 0,21 | Tarifin tek bir örnekleme uygulanması | 200'de 42 = 0,21 |

Estimator bir **random variable**'dır: farklı örneklem farklı tahmin verir. Bu yüzden onun ortalamasından, yayılımından ve dağılımından (önceki konulardaki sampling distribution) bahsedebiliriz.

## Bir estimator'ı iyi yapan nedir?

<!-- fig:dartboard -->

**Bias.** Çok sayıda örneklem üzerinden ortalamada estimator gerçek değeri tutturuyor mu?
$$\text{Bias}(\hat\theta) = E[\hat\theta] - \theta$$

- $\theta$: gerçek (bilinmeyen) parametre; $\hat\theta$: veriden hesaplanan tahmini; $E[\hat\theta]$: çok sayıda örneklemde tahminlerin ortalaması.

Bias 0 ise estimator **unbiased**'dır. Sample mean, $\mu$ için unbiased bir estimator'dır.

**Variance.** Tahmin örneklemden örnekleme ne kadar zıplıyor? Karekökü önceki konudaki **standard error**'dır.

**MSE (mean squared error).** İkisini birleştirir:
$$\text{MSE}(\hat\theta) = E[(\hat\theta - \theta)^2] = \text{Bias}^2 + \text{Variance}$$

**Consistency.** n büyüdükçe tahmin gerçeğe istediğin kadar yaklaşır. (Bias ve variance ikisi de 0'a gider.) Bu asgari şarttır: daha çok veriyle iyileşmeyen bir estimator bozuktur.

**Efficiency.** Unbiased estimator'lar arasında variance'ı en küçük olan en efficient olandır: aynı veriden en çok bilgiyi sıkıp çıkarır.

> **Gerçek hayatta:** İki banyo tartısı. Tartı A her zaman 2 kg fazla gösteriyor ama neredeyse hiç oynamıyor (biased, düşük variance). Tartı B ortalamada doğru ama her çıktığında ±3 kg zıplıyor (unbiased, yüksek variance). Kilonu haftadan haftaya takip etmek için A aslında daha faydalı: 2 kg'ı çıkarırsın. Daha düşük MSE, sıfır bias'ı yenebilir.

Aynı fikirler, estimator'lar arasında bir yarış olarak:

<!-- fig:estrace -->

**Çözümlü örnek (neden n − 1).** Örneklem 4, 7, 9, 12. Mean = 8. Sapmaların kareleri: 16, 1, 1, 16, toplam = 34.
- n'e böl: 34 / 4 = **8,5**
- n − 1'e böl: 34 / 3 = **11,33**

÷n neden ortalamada çok küçük? Sapmalar **örneklem** ortalamasından ölçülüyor; o da tam bu noktaların ortasında oturuyor, gerçek μ'den onlara daha yakın. Bu yüzden sapma kareleri biraz küçük kalıyor; n yerine n − 1'e bölmek tam olarak bunu düzeltiyor. Ortalamada ÷n, $\frac{n-1}{n}\sigma^2$ verir: n = 4 ile %25 küçük.

## Maximum likelihood: genel tarif

Tek cümlede fikir: **gerçekten gördüğün veriyi en olası kılan parametre değerini seç.**

**Likelihood**, gözlenen verinin olasılığıdır, ama parametrenin bir fonksiyonu olarak görülür:
$$L(\theta) = P(\text{data} \mid \theta) = \prod_{i=1}^{n} f(x_i \mid \theta)$$

- $f(x_i \mid \theta)$: parametre $\theta$ iken $i$'nci gözlemi görme olasılığı (ya da yoğunluğu); $\prod$: bütün gözlemler için çarp (gözlemler bağımsız varsayılır).

Veri sabit; θ hareket ediyor. **Maximum likelihood estimate** şudur:
$$\hat\theta_{MLE} = \arg\max_\theta L(\theta) = \arg\max_\theta \log L(\theta)$$

- $\arg\max_\theta$: "fonksiyonu en büyük yapan $\theta$ değeri"; $\hat\theta_{MLE}$: o değer.

Neredeyse her zaman **log-likelihood**'u maksimize ederiz: log çarpımı toplama çevirir (türev almak kolay), bilgisayarların 0'a yuvarladığı $10^{-300}$ gibi sayılardan kurtarır ve log artan bir fonksiyon olduğu için tepe noktası aynı θ'dadır.

> **Gerçek hayatta:** Sabah sokakları ıslak buluyorsun. Hipotezler: "yağmur yağdı", "temizlik aracı geçti", "boru patladı". Likelihood şunu sorar: hangi hipotez altında "şehrin bütün sokakları ıslak" en olasıdır? Yağmur kazanır. Bu maximum likelihood düşüncesidir. (Her sebebin önceden ne kadar yaygın olduğunu hesaba katmaz; onu eklemek Bayesian adımdır, ilerideki konular.)

**Çözümlü örnek 1 (yazı-tura).** 10 atış, 7 tura. Tura olasılığı p ile:
$$L(p) = p^7 (1-p)^3, \qquad \log L(p) = 7\log p + 3\log(1-p)$$
Türevi 0'a eşitle: $\frac{7}{p} - \frac{3}{1-p} = 0 \Rightarrow 7(1-p) = 3p \Rightarrow p = 0,7$.
Kontrol: $L(0,5) = 0,5^{10} = 0,00098$, $L(0,7) = 0,7^7 \times 0,3^3 = 0,00222$. Veri, p = 0,7 altında adil bir paraya göre yaklaşık 2,3 kat daha olası. Genel olarak MLE $\hat p = k/n$'dir: gözlenen oran. Tarif sağduyuyu doğruluyor.

**Çözümlü örnek 2 (Poisson).** 12 saat boyunca saatlik çağrı sayısı: 3, 5, 2, 4, 6, 3, 1, 4, 5, 2, 4, 3 (toplam 42). Oranı λ olan bir Poisson için:
$$\log L(\lambda) = \sum x_i \log\lambda - n\lambda - \sum \log(x_i!)$$

- $x_i$: $i$'nci saatteki çağrı sayısı; $n$: saat sayısı (12); $\lambda$: saatlik ortalama çağrı oranı.

Türev: $\frac{\sum x_i}{\lambda} - n = 0 \Rightarrow \hat\lambda = \bar x = 42/12 = 3,5$ çağrı/saat.

İki örneği kendin dene:

<!-- sim:mlelab -->

**Çözümlü örnek 3 (normal).** Normal dağılım için $\mu$'nün MLE'si $\bar x$'tir, $\sigma^2$'nin MLE'si ise $\frac{1}{n}\sum(x_i - \bar x)^2$: **÷n** versiyonu. Yani MLE her zaman unbiased değildir. Consistent'tır ve büyük n'de fark kaybolur.

### MLE neden bu kadar popüler

| Özellik | Anlamı |
|---|---|
| Consistent | n büyüdükçe gerçeğe yakınsar (model doğruysa) |
| Asymptotically normal | Büyük n'de $\hat\theta \approx N(\theta, SE^2)$: confidence interval neredeyse bedavaya gelir |
| Asymptotically efficient | Büyük n'de hiçbir unbiased estimator daha küçük variance'a sahip değildir (Cramér–Rao alt sınırına ulaşır) |
| Invariant | $g(\theta)$'nın MLE'si $g(\hat\theta)$'dır. Odds'un MLE'si = $\hat p/(1-\hat p)$ |
| Genel | $P(\text{data} \mid \theta)$'yı yazabildiğin her modelde çalışır |

Diğer klasik tarif **method of moments**'tır: örneklem momentlerini teorik olanlara eşitle (sample mean = μ, sample variance = σ²) ve çöz. Basittir, çoğu zaman iyi bir başlangıç değeri verir, genelde MLE'den daha az efficient'tır.

## ML'de nerede karşımıza çıkar

Çoğu loss function kılık değiştirmiş bir negative log-likelihood'dur:

| Model | Veri hakkındaki varsayım | Negative log-likelihood = |
|---|---|---|
| Linear regression | $y = X\beta + \varepsilon$, $\varepsilon \sim N(0, \sigma^2)$ | Hata karelerinin toplamı (OLS = MLE) |
| Logistic regression | $y \sim \text{Bernoulli}(\sigma(X\beta))$ | Log loss / binary cross-entropy |
| Softmax classifier, neural net | $y \sim \text{Categorical}(\text{softmax}(z))$ | Categorical cross-entropy |
| Poisson regression | sayımlar $\sim \text{Poisson}(e^{X\beta})$ | Poisson deviance |
| Language model | sonraki token $\sim$ Categorical | Token başına cross-entropy (perplexity = onun üsteli) |
| Naive Bayes, Gaussian mixture, HMM | Her birinin kendi likelihood'u var | MLE ile fit edilir (sayımlar ya da EM algorithm) |

**MLE + prior = MAP.** Log-likelihood'a $\log P(\theta)$ eklemek maximum a posteriori tahmini verir. Ağırlıklar üzerinde Gaussian prior $-\lambda\|\beta\|^2$ ekler: bu **L2 regularization (Ridge)**'dır. Laplace prior **L1 (Lasso)** verir. Regularization, "küçük bir örnekleme tamamen güvenmeyen MLE"dir.

> **Gerçek hayatta:** Bir classifier'ı `log_loss` ile eğittiğinde maximum likelihood yapıyorsun: "gördüğüm label'ları en olası kılan ağırlıklar hangileri?" diye soruyorsun. scikit-learn'ün LogisticRegression'ında `C=0.1` verdiğinde ise "ağırlıklar muhtemelen küçük" diyen bir prior ekliyorsun.

## Problemler ve nasıl çözülür

**1. Sıfır sayımlar imkânsız tahminler verir.**
- *Tespit:* tam 0 ya da 1 olan bir MLE (10 gösterimde 0 tıklama CTR'yi %0 yapar; spam'de hiç görülmemiş bir kelime Naive Bayes'te 0 olasılık alır ve bütün çarpımı sıfırlar).
- *Çözüm:* prior / smoothing ekle. Laplace (add-one) smoothing: $\hat p = \frac{k+1}{n+2}$.
- *Örnek:* 10 gösterimde 0 tıklama: MLE = 0, smoothed = 1/12 ≈ 0,083. 10.000 gösterimde 0 tıklama ile smoothed = 0,0001: veri arttıkça prior'ın etkisi kaybolur.

**2. Çok parametreyle overfitting.**
- *Tespit:* training likelihood iyileşmeye devam ediyor, validation likelihood (log loss) kötüleşiyor; devasa coefficient'lar; logistic regression'da perfect separation uyarıları.
- *Çözüm:* regularization (MAP), daha az parametre, daha çok veri, early stopping.

**3. Küçük örneklem bias'ı.**
- *Tespit:* n küçük ve estimator'ın biased olduğu biliniyor (variance ÷n, σ'nın MLE'si).
- *Çözüm:* unbiased versiyonu kullan (`ddof=1`) ya da bias düzeltmesi yap; veya MSE'si daha düşükse bilerek kabul et.

**4. Numerical underflow.**
- *Tespit:* likelihood = 0, optimizer'da `nan` ya da `-inf`.
- *Çözüm:* her zaman log-likelihood ile çalış; `logsumexp` kullan; olasılıkları 0 ve 1'den uzak tut (`np.clip(p, 1e-12, 1-1e-12)`).

**5. Birden fazla tepe ya da düz bir likelihood.**
- *Tespit:* farklı başlangıç noktaları farklı cevaplar veriyor (mixture'lar, neural net'ler); çok düz bir log-likelihood (devasa SE).
- *Çözüm:* birden çok random start, daha iyi başlangıç değerleri (method of moments), daha basit ya da yeniden parametrelenmiş model, daha çok veri.

**6. Model yanlış (misspecified).**
- *Tespit:* MLE dağılımı varsayar; residual plot'lar, QQ-plot'lar ve goodness-of-fit kontrolleri uymadığını gösterir (heavy tail, overdispersion: "Poisson" sayımlarında variance'ın mean'den çok büyük olması).
- *Çözüm:* daha iyi bir dağılım (Student-t, negative binomial), robust estimator'lar (median, Huber loss), robust standard error'lar.

## Python

```python
import numpy as np
from scipy import stats, optimize

# Yazı-tura: kapalı form vs sayısal maksimizasyon
k, n = 7, 10
nll = lambda p: -(k * np.log(p) + (n - k) * np.log(1 - p))
res = optimize.minimize_scalar(nll, bounds=(1e-6, 1 - 1e-6), method="bounded")
print(res.x, k / n)                                  # 0.7, 0.7

# Poisson: MLE = mean
calls = np.array([3, 5, 2, 4, 6, 3, 1, 4, 5, 2, 4, 3])
print(calls.mean())                                   # 3.5

# Normal: scipy'nin .fit'i MLE'dir (dikkat: scale ÷n kullanır)
x = np.array([4, 7, 9, 12])
mu, sigma = stats.norm.fit(x)
print(mu, sigma**2, x.var(ddof=0), x.var(ddof=1))     # 8.0, 8.5, 8.5, 11.33

# Herhangi bir dağılım: negative log-likelihood'u kendin minimize et
waits = np.array([2.0, 4.0, 6.0, 1.5, 3.2])           # otobüsler arası dakika
nll_exp = lambda lam: -np.sum(stats.expon.logpdf(waits, scale=1 / lam[0]))
print(optimize.minimize(nll_exp, x0=[1.0], bounds=[(1e-6, None)]).x, 1 / waits.mean())

# Logistic regression = MLE; log-likelihood'u statsmodels yazdırır
import statsmodels.api as sm
rng = np.random.default_rng(0)
X = sm.add_constant(rng.normal(size=(300, 2)))
y = rng.binomial(1, 1 / (1 + np.exp(-(X @ [0.5, 1.0, -2.0]))))
fit = sm.Logit(y, X).fit(disp=0)
print(fit.params, fit.llf)                            # tahminler ve MLE'deki log L
```

## Sık yapılan hatalar

- **Likelihood'u θ üzerinde bir olasılık dağılımı sanmak.** $L(\theta)$ θ üzerinde integrali 1 olan bir şey değildir. "p'nin 0,7 olma olasılığı" Bayesian bir ifadedir; prior gerektirir.
- **MLE'nin unbiased olduğunu varsaymak.** Küçük n'de çoğu zaman değildir (σ², birçok oran). Consistent'tır.
- **Log-likelihood yerine ham likelihood'u maksimize etmek** (underflow).
- **MLE'nin modele güvendiğini unutmak.** Dağılım yanlışsa, yanlış bir modelin "en iyi" parametresi yanıltıcı olabilir.
- **Regularize edilmiş coefficient'ları düz MLE gibi okumak.** Penalty ile bilerek 0'a doğru büzülmüşlerdir.

## Kendini test et

<details><summary><b>1. Tembel bir analistin estimator'ı veriyi yok sayıp hep "ortalama 50" diyor. Unbiased mı? Variance'ı ne? Consistent mi?</b></summary>

Variance'ı 0 (hiç değişmiyor). Sadece gerçek ortalama tam 50 ise unbiased'dır; değilse bias'ı 50 − μ'dür ve hiç küçülmez, yani **consistent değildir**. Tek başına düşük variance hiçbir şey ifade etmez. Bu, dart tahtasının "yüksek bias, sıfır variance" köşesinin uç hâlidir.
</details>

<details><summary><b>2. Otobüsler arası bekleme süreleri (exponential, oran λ): 2, 4 ve 6 dakika. λ'nın MLE'si nedir? Ortalama bekleme süresininki?</b></summary>

$\log L(\lambda) = n\log\lambda - \lambda\sum x_i$. Türev: $n/\lambda - \sum x_i = 0 \Rightarrow \hat\lambda = n/\sum x_i = 3/12 = 0,25$ / dakika. Ortalama bekleme süresi $1/\lambda$'dır ve invariance sayesinde MLE'si $1/0,25 = 4$ dakika, yani örneklem ortalaması.
</details>

<details><summary><b>3. Bir iş arkadaşın "logistic regression istatistik değil, sadece log loss'u minimize ediyor" diyor. Ne cevap verirsin? L2 regularization eklediğinde ne değişir?</b></summary>

Log loss'u minimize etmek Bernoulli log-likelihood'u maksimize etmek **demektir**, yani düz logistic regression bir maximum likelihood tahminidir. $\lambda\|\beta\|^2$ şeklinde bir L2 penalty eklemek, her ağırlığa $N(0, \frac{1}{2\lambda})$ Gaussian prior koyup posterior'ın modunu almaya denktir: MAP estimation. Aynı makine, artı "ağırlıklar küçüktür" inancı.
</details>

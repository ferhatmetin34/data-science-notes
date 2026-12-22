## Neden bu konu?

Boy, bekleme süresi, gelir, bir sensörün ölçüm hatası, bir reklamın gerçek tıklanma oranı: bunlar **continuous** değişkenlerdir. Discrete dağılımlarda olduğu gibi burada da her dağılım bir **hikâye** anlatır. Bu konuda en önemli aileleri tanıyacağız: **uniform**, **exponential**, **normal**, **lognormal**, **gamma**, **beta** ve istatistiksel testlerin üç büyük yardımcısı **t**, **χ²** ve **F**.

> **Gerçek hayatta:** Bir giyim markası, hangi bedenden kaç tane üreteceğine boy ve kilonun normal dağılımına bakarak karar verir. Bir banka, müşteri gelirinin lognormal olduğunu bildiği için "ortalama gelir"e değil median'a bakar. Bir e-ticaret ekibi, iki sayfa tasarımından hangisinin daha iyi olduğunu beta dağılımıyla ifade eder: "B'nin daha iyi olma olasılığı %94".

## Uniform: her değer eşit olasılıklı

**Hikâye:** $a$ ile $b$ arasındaki her değer eşit derecede olası.

$$f(x) = \frac{1}{b - a} \quad (a \le x \le b), \qquad E[X] = \frac{a+b}{2}, \qquad \operatorname{Var}(X) = \frac{(b-a)^2}{12}$$

Metro her 10 dakikada bir geliyor ve istasyona rastgele bir anda varıyorsun. Bekleme süren Uniform(0, 10)'dur. 7 dakikadan fazla bekleme olasılığı $3/10 = 0{,}3$. Ortalama bekleme 5 dakika.

Uniform, simülasyonların başlangıç noktasıdır: bilgisayarın ürettiği rastgele sayılar Uniform(0, 1)'dir ve diğer bütün dağılımlar bundan türetilir (**inverse transform sampling**: $X = F^{-1}(U)$).

> **Gerçek hayatta:** Bir mutfak terazisi 0,1 g'a yuvarlıyor. Yuvarlama hatası Uniform(−0,05 ; 0,05): mean 0, SD $0,1/\sqrt{12} \approx 0,029$ g. Uniform dağılım, bir kararı rastgele bir sayının verdiği her yerde de çıkar: kullanıcıları A ya da B'ye atamak, bir hyperparameter aralığında random search (ör. dropout 0,1 ile 0,5 arasında uniform), bir veri setini karıştırmak.

Aşağıdaki simülasyon galerisinde **Uniform**'u seç: PDF düz bir kutudur ve CDF (gölgeli alan) doğrusal büyür.

## Exponential: bir sonraki olaya kadar geçen süre

**Hikâye:** olaylar sabit hızla ve bağımsız gerçekleşiyor (Poisson süreci). $X$ = bir sonraki olaya kadar geçen süre. Ortalama süre $\beta$ (hız $\lambda = 1/\beta$).

$$f(x) = \frac{1}{\beta} e^{-x/\beta}, \qquad P(X > t) = e^{-t/\beta}, \qquad E[X] = \beta, \qquad \operatorname{Var}(X) = \beta^2$$

Bir dükkana ortalama 10 dakikada bir müşteri geliyor. Bir sonraki müşteri için 15 dakikadan fazla bekleme olasılığı: $e^{-15/10} \approx 0{,}223$.

**Poisson ile ilişkisi:** saatte ortalama 6 müşteri geliyorsa, saatlik müşteri sayısı Poisson(6), iki müşteri arasındaki süre ise ortalaması 10 dakika olan exponential'dır. Aynı sürecin iki farklı sorusu.

**Memorylessness:** Geometric gibi exponential da hafızasızdır: $P(X > s + t \mid X > s) = P(X > t)$. 10 dakikadır müşteri gelmediyse, kalan beklemenin dağılımı yine aynıdır. Bu, ampullerin "yaşlanmadan" bozulduğu varsayımıdır. Gerçek makineler ise yaşlandıkça daha sık bozulur; onlar için **Weibull** dağılımı kullanılır.

> **Gerçek hayatta:** Destek talepleri arasındaki süre, bir bölgedeki depremler arası süre, bir sunucunun arızaları arası süre, tarifesiz çalışan iki otobüs arası süre. Ortalama ömrü 1.000 saat olan (ve yaşlanmayan) bir ampulün 2.000 saatten fazla dayanma olasılığı $e^{-2} \approx 0,135$, ilk 100 saatte bozulma olasılığı $1 - e^{-0,1} \approx 0,095$: erken arızalar insanları şaşırtacak kadar sık.

Galeride **Exponential**'ı seç: en yüksek yoğunluk 0'da, kısa beklemeler en yaygın olanlar.

## Normal: çan eğrisi

**Hikâye:** birçok küçük, bağımsız etkinin **toplamı**. Boy (yüzlerce gen + beslenme), ölçüm hatası (birçok küçük hata kaynağı), bir sınavın toplam puanı. **Central limit theorem** sayesinde, ne tür değişkenleri toplarsan topla, toplam normale yaklaşır. Normal'ın her yerde olmasının sebebi budur.

$$f(x) = \frac{1}{\sigma\sqrt{2\pi}} \exp\!\left(-\frac{(x - \mu)^2}{2\sigma^2}\right), \qquad E[X] = \mu, \qquad \operatorname{Var}(X) = \sigma^2$$

- $x$: bakılan değer; $\mu$: ortalama; $\sigma$: standard deviation.
- $\pi \approx 3{,}14$; $\exp(\cdot)$: $e$ üzeri (e tabanlı üstel fonksiyon). Önündeki kesir, eğrinin altındaki alanın 1 olmasını sağlar.

İki parametre: $\mu$ merkezi, $\sigma$ genişliği belirler. Simetriktir: mean = median = mode.

### 68-95-99,7 kuralı

- $\mu \pm \sigma$ aralığında verinin yaklaşık **%68**'i,
- $\mu \pm 2\sigma$ aralığında **%95**'i,
- $\mu \pm 3\sigma$ aralığında **%99,7**'si bulunur.

Boyları $\mu = 170$, $\sigma = 8$ cm olan bir toplulukta insanların %95'i 154 ile 186 cm arasındadır.

### Z-score: her normali standart normale çevirmek

Her normal dağılım, **z-score** ile aynı **standard normal**'e ($\mu = 0$, $\sigma = 1$) dönüştürülebilir:

$$z = \frac{x - \mu}{\sigma}$$

z-score "bu değer ortalamadan kaç standard deviation uzakta?" sorusunun cevabıdır. Sonra tek bir tabloyla (ya da $\Phi$ fonksiyonuyla) her olasılığı okuruz: $P(X \le x) = \Phi(z)$.

### Worked example: boy

$\mu = 170$, $\sigma = 8$.

1. **186 cm'den uzun olma olasılığı:** $z = (186 - 170)/8 = 2$. $P(X > 186) = 1 - \Phi(2) = 1 - 0{,}977 = 0{,}023$. Yaklaşık 44 kişiden biri.
2. **160 ile 180 cm arası:** $z_1 = -1{,}25$, $z_2 = 1{,}25$. $\Phi(1{,}25) - \Phi(-1{,}25) = 0{,}894 - 0{,}106 = 0{,}789$.
3. **En uzun %5'e girmek için gereken boy:** $\Phi(z) = 0{,}95 \Rightarrow z = 1{,}645$. $x = 170 + 1{,}645 \times 8 \approx 183{,}2$ cm.

> **Gerçek hayatta:** Farklı ölçekteki sonuçları karşılaştırmak için z-score kullanılır. Ali matematikten 80 aldı (sınıf ortalaması 70, SD 5), fizikten 85 aldı (ortalama 80, SD 10). Matematikte $z = 2$, fizikte $z = 0{,}5$. Ham puan fizikte yüksek olsa da Ali matematikte sınıfına göre çok daha iyi. ML'de **standardization** (StandardScaler) tam olarak her feature'ı z-score'a çevirmektir.

<!-- sim:contdist -->

Simülasyonda dene:

- **Normal**'de x'i oynat ve z-score'u izle. σ'yı büyütünce eğri yayılır ve tepesi alçalır (alan hep 1).
- **Student t**'de ν = 1'den 30'a çık: kalın kuyruklar inceldikçe turuncu normal eğriye yaklaşır.
- **Lognormal**'de σ'yı artır: mean, median'dan uzaklaşır ve skewness büyür.
- **Beta**'da α ve β'yı birlikte 3 katına çıkar: ortalama aynı kalır, eğri daralır.

### Normal yaklaşımı ve continuity correction

$n$ büyükken binomial, ortalaması $np$ ve variance'ı $np(1-p)$ olan bir normale benzer (genel kural: $np \ge 10$ ve $n(1-p) \ge 10$).

Ama binomial discrete, normal continuous'tur. $P(X \ge 60)$'ı normalle hesaplarken 60 çubuğunun tamamını dahil etmek için sınırı **yarım birim** kaydırırız: $P(X \ge 59{,}5)$. Buna **continuity correction** denir.

Örnek: adil bir parayı 100 kez atınca en az 60 tura gelme olasılığı ($\mu = 50$, $\sigma = 5$):

| Yöntem | Hesap | Sonuç |
|---|---|---|
| Kesin binomial | $\sum_{k=60}^{100} \binom{100}{k} 0{,}5^{100}$ | 0,0284 |
| Normal, düzeltmesiz | $1 - \Phi((60 - 50)/5) = 1 - \Phi(2)$ | 0,0228 |
| Normal, continuity correction ile | $1 - \Phi((59{,}5 - 50)/5) = 1 - \Phi(1{,}9)$ | 0,0287 |

Yarım birimlik küçük bir düzeltme, hatayı %20'den %1'e indiriyor.

## Lognormal: çarpımların dağılımı

**Hikâye:** birçok küçük etkinin **çarpımı**. Bir maaş her yıl yüzde bir şey artar; bir hisse senedi her gün yüzde bir şey değişir; bir şehir yüzdesel olarak büyür. Toplamlar normale, çarpımlar lognormale gider, çünkü çarpımın logaritması bir toplamdır.

$X$ lognormal ise $\log X$ normaldir. Her zaman pozitiftir ve **sağa çarpıktır**: mean > median.

Median geliri 30 bin TL ve log ölçeğinde $\sigma = 0{,}6$ olan bir toplulukta ortalama gelir $30 \cdot e^{0{,}6^2/2} \approx 35{,}9$ bin TL'dir. Çoğu kişi ortalamanın altında kazanır.

**ML ipucu:** sağa çarpık bir target'ı (fiyat, gelir, süre) tahmin ederken $\log(y)$'yi modellemek çoğu zaman çok daha iyi sonuç verir. Ama tahmini geri çevirirken $e^{\hat{y}}$ median'ı verir, mean'i değil.

> **Gerçek hayatta:** Ev fiyatları, bir uygulamadaki session süreleri, dosya boyutları, bir destek talebinin çözülme süresi, sigorta hasar tutarları: hepsi pozitif ve uzun sağ kuyruklu. Böyle bir değişkenin logaritmasını alınca histogram çan gibi görünüyorsa lognormal iyi bir modeldir.

Galeride **Lognormal**'i seç ve σ'yı artır: median ile mean arasındaki fark büyür.

## Gamma: k tane bekleyişin toplamı

**Hikâye:** $k$ tane bağımsız exponential bekleyişin toplamı. "3. müşteri ne zaman gelir?" Shape $k$, scale $\theta$:

$$E[X] = k\theta, \qquad \operatorname{Var}(X) = k\theta^2$$

$k = 1$ iken exponential'dır, $k$ büyüdükçe normale benzer. Pozitif ve sağa çarpık her şey için (hasar tutarı, yağış miktarı, servis süresi) esnek bir modeldir. Ayrıca Poisson'ın $\lambda$'sı için Bayesian **prior** olarak kullanılır.

**Çözümlü örnek.** Müşteriler ortalama her 2 dakikada bir geliyor (exponential beklemeler, θ = 2). **3.** müşteriye kadar geçen süre Gamma(3, 2): ortalama 6 dakika. 10 dakikadan uzun sürme olasılığı ≈ **0,125**.

> **Gerçek hayatta:** Bir aydaki toplam yağış, bir sigortacının bir yılda ödediği toplam tutar, birkaç adımdan oluşan bir işin bitme süresi, k. olaya kadar bekleme süresi. Bayesian modeller gamma'yı bir Poisson oranının (saatte müşteri) prior'ı olarak kullanır.

## Weibull: bozulmasına ne kadar var?

**Hikâye:** aşınabilen bir şeyin ömrü. Şekil parametresi $k$, arıza riskinin yaşla nasıl değiştiğini söyler:
- $k < 1$: risk zamanla **azalır** (kusurlu birimler erken bozulur, "bebek ölümü")
- $k = 1$: sabit risk: bu exponential'dır
- $k > 1$: risk yaşla **artar** (aşınma: rulmanlar, lastikler, bataryalar)

$$F(x) = P(X \le x) = 1 - e^{-(x/\lambda)^k}, \qquad E[X] = \lambda\,\Gamma(1 + 1/k)$$

λ "karakteristik ömür"dür: k ne olursa olsun, λ'ya kadar birimlerin %63,2'si bozulmuştur.

**Çözümlü örnek.** Rulmanlar $k = 2$, $\lambda = 8$ yıllık bir Weibull'a uyuyor.
- 3 yıllık garanti içinde bozulma olasılığı $= 1 - e^{-(3/8)^2} \approx$ **0,131**: rulmanların yaklaşık %13'ü garanti masrafı çıkaracak.
- 10 yıl sonra hâlâ çalışma olasılığı $= e^{-(10/8)^2} \approx$ **0,21**.

> **Gerçek hayatta:** Birçok ürün bir "küvet eğrisi" izler: erken arızalar ($k < 1$), sonra rastgele arızaların olduğu sakin bir dönem ($k \approx 1$), sonra aşınma ($k > 1$). Mühendisler garanti sürelerine ve bakım takvimlerine karar vermek için Weibull fit eder (**predictive maintenance**). Rüzgâr hızları da Weibull ile iyi tanımlanır; rüzgâr santrali planlamacıları bunu kullanır.

Galeride **Weibull**'u seç ve k'yı 1'in iki yanında oynat.

## Beta: bir oran hakkındaki belirsizlik

**Hikâye:** 0 ile 1 arasındaki bilinmeyen bir **oran** hakkındaki inancımız. Bir reklamın gerçek tıklanma oranı, bir oyuncunun gerçek isabet yüzdesi.

$$f(p) \propto p^{\alpha - 1}(1 - p)^{\beta - 1}, \qquad E[p] = \frac{\alpha}{\alpha + \beta}$$

Sezgisel okuma: $\alpha - 1$ = gördüğümüz başarı sayısı, $\beta - 1$ = gördüğümüz başarısızlık sayısı. 2 tıklama ve 8 tıklamama gördüysek Beta(3, 9). 20 tıklama ve 80 tıklamama gördüysek Beta(21, 81): ortalama yine yaklaşık 0,2 ama eğri çok daha dar. Veri arttıkça belirsizlik azalır.

Beta, Bayesian istatistiğin ve **Bayesian A/B testing**'in temel taşıdır (bir sonraki konular: bayes-frekansci). Ayrıca Thompson sampling ile **multi-armed bandit** problemlerinde kullanılır.

> **Gerçek hayatta:** Bir oyuncu 10 atışın 2'sini sokmuş: Beta(3, 9), %95 credible interval yaklaşık [0,06 ; 0,52]: çok az şey biliyoruz. 100'de 20 sonra: Beta(21, 81), aralık [0,13 ; 0,29]: çok daha keskin. Tıklanma oranları, conversion rate'ler, hatalı ürün oranı, bir hastalığın yaygınlığı: büyüklüğün bir oran olduğu ve ondan ne kadar emin olduğumuzu ifade etmek istediğimiz her yerde beta çıkar.

## Pareto: power law

**Hikâye:** "zengin daha zengin olur". Birkaç değer devasa, çoğu küçük ve tipik bir ölçek yok. Bir minimum $x_m$'nin üstünde:

$$P(X > x) = \left(\frac{x_m}{x}\right)^{\alpha}, \qquad E[X] = \frac{\alpha x_m}{\alpha - 1}\ (\alpha > 1)$$

- $x_m$: dağılımın başladığı en küçük değer; $x$: bakılan eşik.
- $\alpha$: kuyruk üssü; küçükse kuyruk kalın, yani çok büyük değerler daha sık görülür.

Kuyruk $x$'in bir kuvveti gibi düşer, normal'in ya da exponential'ın kuyruğundan çok daha yavaş. **Log-log grafikte** kuyruk eğimi −α olan düz bir çizgidir; onu böyle tanırsın. α ≤ 2 iken variance sonsuzdur; α ≤ 1 iken mean bile yoktur.

**Çözümlü örnek.** 20 bin TL'nin üstündeki gelirler α = 2,5 olan bir Pareto'ya uyuyor.
- Gelirin 40 binden fazla olma olasılığı $= (20/40)^{2,5} \approx$ **0,177**.
- En zengin %20, toplamın $0,2^{1 - 1/\alpha} = 0,2^{0,6} \approx$ **%38**'ini kazanıyor. α ≈ 1,16 ile bu meşhur **80/20 kuralı**na dönüşür.

> **Gerçek hayatta:** Servet, şehir nüfusları, sosyal medyadaki takipçi sayıları, web sitesi trafiği, kitap ve uygulama satışları, sayfa başına link ya da kişi başına arkadaş sayısı (ağlarda degree distribution, Graph bölümüne bak), kelime frekansları (Zipf yasası). Birkaç hub ya da gişe rekortmeni her şeye hâkimdir.

**Problemler.** Power law bir değişkende devasa bir değer geldikçe örneklem ortalaması zıplar ve örneklem SD'si hiç oturmaz. *Tespit:* kuyruğun log-log grafiği kabaca düz; mean median'ın çok üstünde; maximum toplamın büyük bir kısmı. *Çözüm:* median ve percentile raporla, log(x)'i modelle, robust ya da sıralama tabanlı yöntemler kullan ve en üstteki değerleri ayrıca ele al.

Galeride **Pareto**'yu seç ve α'yı düşür.

## Test dağılımları: t, χ² ve F

Bu üçü doğada pek görülmez; **istatistik hesaplarından** doğarlar. Hypothesis testing bölümünde sürekli karşımıza çıkacaklar.

| Dağılım | Nereden doğar? | Nerede kullanılır? |
|---|---|---|
| **Student t** (ν) | Küçük bir sample'ın ortalamasını, **tahmin edilen** SD ile standardize edince | t-test, regression katsayılarının testi, küçük sample'larda confidence interval |
| **χ²** (k) | $k$ bağımsız standard normal'in karelerinin toplamı | Chi-square bağımsızlık testi, goodness of fit, variance için confidence interval |
| **F** ($d_1$, $d_2$) | İki bağımsız χ²'nin (kendi df'lerine bölünmüş) oranı | ANOVA, regression'da modelin bütününün testi, iki variance'ı karşılaştırma |

**t neden var?** Gerçek $\sigma$'yı bilmiyoruz, sample'dan tahmin ediyoruz. Küçük sample'larda bu tahmin de belirsizdir ve ekstra belirsizlik, kuyrukları kalınlaştırır. %95 confidence interval için kritik değer:

| | ν = 4 (n = 5) | ν = 29 (n = 30) | Normal |
|---|---|---|---|
| Kritik değer | 2,776 | 2,045 | 1,960 |

5 kişilik bir sample'da normal yerine t kullanmamak, confidence interval'ı %30 dar ve yanıltıcı derecede iddialı yapar.

**Çözümlü örnekler.**
- **t:** n = 10'luk bir örneklem 2,5'lik bir t statistic veriyor (df = 9). İki yönlü p-value P(|T| > 2,5) ≈ **0,034**. Normal ile 0,012 olurdu: normal kullanmak küçük örneklemleri olduğundan daha ikna edici gösterir.
- **χ²:** 3 × 3'lük bir tablo (df = 4) χ² = 9,49 veriyor. Bu tam olarak %5'lik kritik değer: p ≈ **0,05**.
- **F:** 4 grup ve 40 gözlemli bir ANOVA: df = (3, 36). %5'lik kritik değer yaklaşık **2,87**; 5'lik bir F, grup ortalamalarının farklı olduğuna dair güçlü bir kanıt olur.

> **Gerçek hayatta:** t, χ² ve F'yi ham veride nadiren görürsün, ama her istatistik çıktısında görürsün: bir regression özetinin `t` ve `P>|t|` sütunları, bir çapraz tablonun χ²'si, bir OLS raporunun en üstündeki F-statistic. Galeride her birini seçip şekillerinin degrees of freedom'a nasıl bağlı olduğunu görebilirsin.

## Moment'ler: skewness ve kurtosis

Bir dağılımı birkaç sayıyla özetleriz. Bunlara **moment** denir:

1. **Mean** (1. moment): merkez.
2. **Variance** (2. merkezi moment): yayılım.
3. **Skewness** (3. standardize moment): asimetri. $E\left[\left(\frac{X - \mu}{\sigma}\right)^3\right]$
   - 0: simetrik (normal).
   - Pozitif: uzun **sağ** kuyruk (gelir, bekleme süresi, ev fiyatı). Mean > median.
   - Negatif: uzun **sol** kuyruk (kolay bir sınavın notları, ömür uzunluğu). Mean < median.
4. **Kurtosis** (4. standardize moment): kuyrukların kalınlığı. Genelde **excess kurtosis** (kurtosis − 3) raporlanır, böylece normal = 0 olur.
   - Pozitif: kalın kuyruklar, uç değerler normale göre daha sık (finansal getiriler, t dağılımı).
   - Negatif: ince kuyruklar (uniform: −1,2).

> **Gerçek hayatta:** Borsa getirilerinin excess kurtosis'i genelde 5-10 arasıdır. Normal dağılım varsayan bir risk modeli "%5'lik düşüş 100 yılda bir olur" der; gerçekte her birkaç yılda bir olur. 2008 krizinde birçok bankanın risk modeli bu yüzden çöktü.

**Kurtosis türlerinin adları.**
- **Platykurtic** (excess kurtosis < 0): daha basık, ince kuyruklar. Uniform: −1,2.
- **Mesokurtic** (≈ 0): normal gibi.
- **Leptokurtic** (> 0): daha sivri tepe ve kalın kuyruklar. Az df'li Student t, Laplace dağılımı (+3), finansal getiriler.

## Multivariate normal: birden fazla değişken birlikte

Boy ve kiloyu birlikte düşün. İkisi de normal, ama aralarında pozitif correlation var. **Multivariate normal**, bir ortalama vektörü $\boldsymbol{\mu}$ ve bir covariance matrix $\Sigma$ ile tanımlanır:

$$f(\mathbf{x}) = \frac{1}{(2\pi)^{d/2}|\Sigma|^{1/2}} \exp\!\left(-\tfrac{1}{2}(\mathbf{x} - \boldsymbol{\mu})^\top \Sigma^{-1} (\mathbf{x} - \boldsymbol{\mu})\right)$$

- $\mathbf{x}$: $d$ değişkenli bir nokta (ör. boy ve kilo, $d = 2$); $\boldsymbol{\mu}$: ortalama vektörü.
- $\Sigma$: covariance matrix; $|\Sigma|$: onun determinant'ı; $\Sigma^{-1}$: inverse'ü. Üstteki ifade, noktanın ortalamadan correlation'ı da hesaba katan uzaklığıdır (Mahalanobis distance).

Geometrik olarak: eş-yoğunluk eğrileri **elips**tir. Elipsin eksenleri $\Sigma$'nın eigenvector'larıdır (PCA tam olarak bunları bulur), uzunlukları eigenvalue'ların karekökü ile orantılıdır. Exponent'teki ifade, **Mahalanobis distance**'ın karesidir: correlation'ı hesaba katan bir uzaklık.

Kullanışlı özellikler:

- Her marginal normaldir; her conditional da normaldir.
- $E[Y \mid X = x]$ doğrusal bir fonksiyondur: **linear regression**, multivariate normal'den doğal olarak çıkar.
- Multivariate normal'de (ve sadece orada) correlation 0 ise değişkenler bağımsızdır.

Gaussian mixture models, LDA/QDA, Gaussian processes, Kalman filter ve anomaly detection (Mahalanobis distance ile) hepsi multivariate normal'e dayanır.

## Hangi dağılım nerede?

| Dağılım | Hikâye | ML / veri bilimindeki yeri |
|---|---|---|
| Uniform | Her değer eşit olası | Random sayı üretme, random search ile hyperparameter tuning, weight initialization |
| Exponential | Sabit hızla olan olaylar arası süre | Survival analysis, kuyruk modelleri, müşteri gelişleri |
| Normal | Birçok küçük etkinin toplamı | Linear regression'ın hata varsayımı, standardization, CLT, Gaussian noise |
| Lognormal | Birçok etkinin çarpımı | Fiyat, gelir; log transform |
| Gamma | k bekleyişin toplamı; pozitif çarpık değerler | Gamma regression (GLM), Poisson için prior |
| Weibull | Aşınabilen bir şeyin ömrü | Survival analysis, predictive maintenance, garanti planlaması |
| Pareto | Power law: birkaç devasa değer | Ağlarda degree distribution, long-tail öneri sistemleri, ciro yoğunlaşması |
| Beta | Bir oran hakkındaki belirsizlik | Bayesian A/B testi, Thompson sampling, oran tahmini |
| Student t | Küçük sample'da ortalama | t-test, robust regression (kalın kuyruklu hata) |
| χ² | Normallerin karelerinin toplamı | Chi-square testleri, feature selection (`chi2`) |
| F | İki variance'ın oranı | ANOVA, regression F testi |
| Multivariate normal | Birlikte hareket eden normaller | GMM, LDA/QDA, Gaussian process, Mahalanobis anomaly detection |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Her şeyi normal varsaymak.**
- *Nasıl fark edilir:* histogram çarpık ya da kuyrukları kalın; mean ile median çok farklı; **Q-Q plot**'ta noktalar düz çizgiden uçlarda sapıyor; skewness |1|'den, excess kurtosis 3'ten büyük.
- *Nasıl çözülür:* log ya da Box-Cox / Yeo-Johnson transform uygula; nonparametric yöntemler (Mann-Whitney, bootstrap) kullan; uygun bir aile seç (lognormal, gamma, t).
- *Mini örnek:* ev fiyatlarında skewness 2,8. $\log(\text{fiyat})$ alınca skewness 0,2'ye iniyor ve linear regression'ın residual'ları çok daha düzgün görünüyor.

**2. Kalın kuyrukları hafife almak.**
- *Nasıl fark edilir:* "3σ" olaylar beklenenden çok daha sık oluyor (normal için 370 gözlemde bir).
- *Nasıl çözülür:* t dağılımı ya da extreme value theory kullan; riski quantile'larla (VaR, expected shortfall) ve geçmiş verilerle (historical simulation) ölç.

**3. Küçük sample'da t yerine z kullanmak.**
- *Nasıl fark edilir:* $n < 30$ ve $\sigma$ sample'dan tahmin edilmiş.
- *Nasıl çözülür:* t dağılımının kritik değerini kullan (`stats.t.ppf(0.975, df=n-1)`).

**4. Log ölçeğindeki tahmini geri çevirirken bias.**
- *Nasıl fark edilir:* $\log(y)$ ile eğitilmiş bir model, toplam satışı sistematik olarak düşük tahmin ediyor.
- *Nasıl çözülür:* $e^{\hat{y}}$ median'ı verir. Mean için $e^{\hat{y} + \hat{\sigma}^2/2}$ (smearing düzeltmesi) kullan.

## Python

```python
from scipy import stats
import numpy as np

# Normal: boy
H = stats.norm(loc=170, scale=8)
print(H.sf(186))                    # P(X > 186) = 0.023
print(H.cdf(180) - H.cdf(160))      # 0.789
print(H.ppf(0.95))                  # en uzun %5 için 183.2 cm

# Exponential: ortalama 10 dk (scale = ortalama)
print(stats.expon(scale=10).sf(15)) # 0.223

# Normal yaklaşımı ve continuity correction
print(stats.binom(100, 0.5).sf(59))           # kesin: 0.0284
print(stats.norm(50, 5).sf(59.5))             # düzeltmeli: 0.0287

# t kritik değerleri
print(stats.t.ppf(0.975, df=[4, 29]), stats.norm.ppf(0.975))   # 2.776, 2.045, 1.960

# Skewness ve kurtosis
x = np.random.default_rng(0).lognormal(mean=np.log(30), sigma=0.6, size=100_000)
print(np.mean(x), np.median(x))               # ~35.9, ~30
print(stats.skew(x), stats.kurtosis(x))       # pozitif, pozitif (excess)
print(stats.skew(np.log(x)))                  # ~0: log alınca simetrik

# Multivariate normal: boy ve kilo
mu = [170, 70]; S = [[64, 40], [40, 100]]     # corr = 40 / (8*10) = 0.5
mvn = stats.multivariate_normal(mu, S)
sample = mvn.rvs(5, random_state=0)
print(sample)
```

## Sık yapılan hatalar

- **PDF değerini olasılık sanmak.** $f(170) = 0{,}05$, "boyun tam 170 olma olasılığı %5" demek değildir. Olasılık her zaman bir aralık için, alan olarak hesaplanır.
- **scipy'de scale ile rate'i karıştırmak.** `stats.expon(scale=10)` ortalaması 10 olan exponential'dır, hızı 10 olan değil. Gamma için de aynı.
- **Kurtosis ile excess kurtosis'i karıştırmak.** scipy `kurtosis()` varsayılan olarak excess döndürür (normal = 0), bazı yazılımlar ham kurtosis döndürür (normal = 3).
- **"68-95-99,7"yi normal olmayan veride kullanmak.** Çarpık bir dağılımda ortalamanın ±2 SD'si %95'i kapsamayabilir. Chebyshev eşitsizliği her dağılım için en az %75 garanti eder; gerisi şekle bağlıdır.
- **z-score ile outlier ararken outlier'ların SD'yi şişirdiğini unutmak.** Büyük outlier'lar SD'yi büyütür ve kendi z-score'larını küçültür. Robust z-score (median ve MAD ile) kullan.

## Kendini test et

<details><summary><b>1. Bir fabrikada üretilen vidaların uzunluğu normal, μ = 50 mm, σ = 0,4 mm. Uzunluk 49,2 ile 50,8 mm arasında olmalı. Vidaların yüzde kaçı hatalıdır?</b></summary>

Sınırların z-score'ları: $(49{,}2 - 50)/0{,}4 = -2$ ve $(50{,}8 - 50)/0{,}4 = 2$.

$\mu \pm 2\sigma$ aralığı yaklaşık %95,4'ü kapsar, yani hatalı oranı $1 - 0{,}954 \approx \%4{,}6$.

σ 0,2 mm'ye indirilirse sınırlar $\pm 4\sigma$ olur ve hatalı oranı milyonda 63'e iner. "Six Sigma" kalite yaklaşımı bu fikre dayanır.
</details>

<details><summary><b>2. Bir web servisine istekler ortalama 2 saniyede bir geliyor (Poisson süreci). 5 saniye boyunca hiç istek gelmeme olasılığı nedir? Zaten 3 saniyedir istek gelmediyse, en az 5 saniye daha gelmeme olasılığı nedir?</b></summary>

İstekler arası süre exponential, ortalama 2 sn: $P(X > 5) = e^{-5/2} \approx 0{,}082$.

Memorylessness: $P(X > 8 \mid X > 3) = P(X > 5) = 0{,}082$. Geçen 3 saniye hiçbir şeyi değiştirmez.

Aynı sonuç Poisson'dan da çıkar: 5 saniyedeki istek sayısı Poisson(2,5), hiç gelmeme olasılığı $e^{-2{,}5}$.
</details>

<details><summary><b>3. Bir veri setinde sipariş tutarının mean'i 420 TL, median'ı 180 TL. Dağılım hakkında ne söyleyebilirsin? Bir linear regression modeli bu target için iyi çalışır mı?</b></summary>

Mean, median'ın 2 katından fazla: dağılım güçlü şekilde **sağa çarpık** (pozitif skewness). Birkaç çok büyük sipariş ortalamayı yukarı çekiyor. Büyük olasılıkla lognormal'e benzer.

Linear regression'ı doğrudan bu target'a uygulamak sorunludur: büyük siparişler loss'a hâkim olur ve residual'lar çarpık olur. $\log(\text{tutar})$ modellenmeli; tahmin geri çevrilirken $e^{\hat{y}}$ median'ı verir, toplam ciro tahmini için smearing düzeltmesi gerekir. Alternatif: Gamma ya da Tweedie loss ile GLM / gradient boosting.
</details>

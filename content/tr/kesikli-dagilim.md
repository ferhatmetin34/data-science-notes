## Neden bu konu?

Veri biliminde en sık sorulan sorular **sayma** sorularıdır: kaç müşteri tıklar, bir saatte kaç sipariş gelir, ilk satışa kadar kaç arama gerekir, bir partide kaç hatalı ürün vardır. Bunların her biri için her seferinde sıfırdan olasılık hesaplamak yerine, hazır **discrete distribution** ailelerini kullanırız. Her aile, belirli bir **hikâyeyi** anlatır. Hikâyeyi tanırsan dağılımı ve formülünü hemen bilirsin.

> **Gerçek hayatta:** Bir çağrı merkezi yöneticisi "saat 14:00-15:00 arasında kaç temsilciye ihtiyacım var?" diye sorar. Gelen çağrı sayısı bir Poisson dağılımıdır; yönetici "saatlerin %95'inde yetecek" sayıyı bu dağılımdan okur. Bir fabrikada kalite kontrol mühendisi "50'lik partiden 10 ürün test ettim, hiç hata yok; partiyi kabul edeyim mi?" diye sorar: bu da hypergeometric dağılımın sorusudur.

## Hepsinin atası: Bernoulli

Tek bir deneme, iki sonuç: başarı (1) ya da başarısızlık (0). Başarı olasılığı $p$.

$$P(X = 1) = p, \quad P(X = 0) = 1 - p, \qquad E[X] = p, \quad \operatorname{Var}(X) = p(1-p)$$

Örnekler: bir müşteri reklama tıklar mı, bir işlem fraud mu, bir hasta iyileşir mi, bir e-posta spam mi. **Binary classification** modelinin her tahmini aslında bir Bernoulli dağılımıdır: "bu e-posta $p = 0{,}92$ ile spam". Log loss (binary cross-entropy), Bernoulli dağılımının likelihood'undan gelir.

Variance $p(1-p)$, $p = 0{,}5$'te en büyüktür: sonuç en belirsiz olduğunda. $p$ 0'a ya da 1'e yaklaştıkça sonuç neredeyse kesinleşir.

> **Gerçek hayatta:** Bir sigorta şirketi her araç poliçesinin bu yıl yaklaşık %5 olasılıkla hasar bildirdiğini ve bir hasarın ortalama 20.000 TL tuttuğunu biliyor. Her poliçe bir Bernoulli(0,05) "parası"dır. Poliçe başına beklenen maliyet: $0,05 \times 20.000 = 1.000$ TL, primin çekirdeği. Tek bir poliçenin maliyetinin SD'si $20.000 \times \sqrt{0,05 \times 0,95} \approx 4.360$ TL: tek bir poliçe tamamen öngörülemez, sigortacıların binlerce poliçeye ihtiyaç duymasının sebebi de bu.

**Çözümlü örnek.** Kart işlemlerinin %3'ü fraud. Tek bir işlem için: $E[X] = 0,03$, $\operatorname{Var}(X) = 0,03 \times 0,97 = 0,0291$. Bu label'a sahip bir veri seti **imbalanced**'dır: hep "fraud değil" diyen bir model %97 accuracy alır ve işe yaramaz.

Aşağıdaki simülasyonda **Bernoulli**'yi seç ve p'yi oynat: iki bar boy değiştirir, yayılım p = 0,5'te en büyüktür.

## Binomial: n denemede kaç başarı?

**Hikâye:** $n$ tane bağımsız Bernoulli denemesi, her birinin başarı olasılığı aynı $p$. $X$ = başarı sayısı.

$$P(X = k) = \binom{n}{k} p^k (1-p)^{n-k}, \qquad E[X] = np, \qquad \operatorname{Var}(X) = np(1-p)$$

- $n$: deneme sayısı; $k$: başarı sayısı; $p$: tek denemede başarı olasılığı.
- $\binom{n}{k}$: $n$ denemeden $k$ tanesini seçmenin yol sayısı ("n'den k seçme").

Formülün okunuşu: "$k$ başarı ve $n-k$ başarısızlığın belli bir sırası $p^k(1-p)^{n-k}$ olasılıklıdır; bu sıralardan $\binom{n}{k}$ tane vardır."

Ortalama ve variance formülleri, önceki konudaki toplam kurallarından doğrudan çıkar: binomial, $n$ bağımsız Bernoulli'nin **toplamıdır**. Her birinin ortalaması $p$ ve variance'ı $p(1-p)$; toplarsak $np$ ve $np(1-p)$.

### Worked example: reklam tıklamaları

Bir reklamın tıklanma oranı %30. 20 kişiye gösteriliyor.

- Beklenen tıklama: $20 \times 0{,}3 = 6$.
- Tam 6 tıklama olasılığı: $\binom{20}{6} 0{,}3^6\, 0{,}7^{14} \approx 0{,}192$. En olası değer bile sadece %19 olasılıklı.
- En az 10 tıklama olasılığı: $\sum_{k=10}^{20} P(X = k) \approx 0{,}048$.

Yani bir gün 20 gösterimden 10 tıklama alırsan, bu "%30 oranlı bir reklam için" sadece %5 ihtimalle olur. Ya şanslı bir gündür ya da reklamın gerçek oranı %30'dan yüksektir. Bu düşünce biçimi, ileride göreceğimiz **hypothesis test**'in ta kendisidir.

> **Gerçek hayatta:** Bir havayolu 180 koltuklu bir uçağa 190 bilet satar, çünkü her yolcunun gelme olasılığı yaklaşık %94'tür. Gelen yolcu sayısı Binomial(190, 0,94)'tür; havayolu 180'den fazla yolcu gelme olasılığını (overbooking riski) bu dağılımdan hesaplar.

<!-- sim:discdist -->

## Poisson: belli bir sürede kaç olay?

**Hikâye:** olaylar rastgele, birbirinden bağımsız ve sabit bir ortalama hızla gerçekleşiyor. $X$ = belli bir zaman aralığında (ya da alanda) olan olay sayısı. Tek parametre $\lambda$: aralık başına ortalama olay sayısı.

$$P(X = k) = \frac{e^{-\lambda} \lambda^k}{k!}, \qquad E[X] = \lambda, \qquad \operatorname{Var}(X) = \lambda$$

- $\lambda$: aralıktaki ortalama olay sayısı; $k$: olasılığını sorduğumuz olay sayısı.
- $e \approx 2{,}718$; $k!$: $k$ faktöriyel ($1 \cdot 2 \cdots k$).

Poisson'ın imzası: **ortalama ve variance eşittir**.

Örnekler: bir saatte gelen çağrı/sipariş sayısı, bir web sitesine bir dakikada gelen istek sayısı, bir sayfadaki yazım hatası sayısı, bir yol kesiminde bir ayda olan kaza sayısı.

### Worked example: çağrı merkezi

Bir çağrı merkezine saatte ortalama 4 çağrı geliyor ($\lambda = 4$). Bir temsilci saatte en fazla 1 çağrıyla ilgilenebiliyor.

- Hiç çağrı gelmeme olasılığı: $e^{-4} \approx 0{,}018$.
- 7 ya da daha az çağrı: $P(X \le 7) \approx 0{,}949$.
- 8 ya da daha az çağrı: $P(X \le 8) \approx 0{,}979$.

Saatlerin en az %95'inde yetecek kapasite için 8 temsilci gerekir. Ortalama 4 olsa da 4 temsilci, saatlerin yaklaşık %37'sinde yetmez. **Ortalamaya göre kapasite planlamak, kuyruklara davetiyedir.**

### Binomial'dan Poisson'a: nadir olaylar

$n$ çok büyük ve $p$ çok küçükken binomial'ı hesaplamak zordur, ama $\lambda = np$ ile Poisson'a çok yaklaşır.

Örnek: bir bankada günde 1.000 işlem var ve her işlemin fraud olma olasılığı 0,002. Günlük fraud sayısı Binomial(1000, 0,002)'dir, ama Poisson(2) ile neredeyse aynıdır:

| k | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Binomial(1000, 0,002) | 0,1351 | 0,2707 | 0,2709 | 0,1806 | 0,0902 |
| Poisson(2) | 0,1353 | 0,2707 | 0,2707 | 0,1804 | 0,0902 |

Poisson'ın ortaya çıkışı budur: "çok sayıda fırsat, her birinde küçük bir şans". Simülasyonda Binomial'ı seç ve "Poisson yaklaşımını göster"i aç. p'yi küçültüp n'i büyütünce turuncu noktalar çubukların tepesine oturur.

## Geometric: ilk başarıya kadar kaç deneme?

**Hikâye:** başarı olasılığı $p$ olan bağımsız denemeler yapıyorsun. $X$ = ilk başarının geldiği deneme numarası.

$$P(X = k) = (1-p)^{k-1} p, \qquad E[X] = \frac{1}{p}, \qquad \operatorname{Var}(X) = \frac{1-p}{p^2}$$

Bir satış temsilcisinin her aramada satış yapma olasılığı %10 ise, ilk satış ortalama 10. aramada gelir. Ama ilk 10 aramanın hepsinin başarısız olma olasılığı $0{,}9^{10} \approx 0{,}35$'tir: temsilcilerin üçte biri 10 aramada hiç satış yapamaz. Bu kötü performans değil, sadece şanstır.

### Memorylessness: geçmiş geleceği değiştirmez

Geometric dağılımın özel bir özelliği vardır:

$$P(X > s + t \mid X > s) = P(X > t)$$

- $s$: şimdiye kadar başarısız geçen deneme sayısı; $t$: bundan sonra beklenecek ek deneme sayısı.

Yani 20 arama başarısız geçtiyse, "artık sıra bende, satış yakındır" diye düşünmek yanlıştır. Kalan arama sayısının dağılımı, sıfırdan başlamakla aynıdır. Rulette 10 kez kırmızı geldi diye siyahın "gelmesi gerekmez": buna **gambler's fallacy** denir. Discrete dağılımlar içinde memoryless olan tek dağılım Geometric'tir. (Continuous karşılığı exponential dağılımdır; bir sonraki konuda göreceğiz.)

> **Gerçek hayatta:** Kararsız bir API çağrısı %80 olasılıkla başarılı oluyor, bu yüzden kodun başarana kadar tekrar deniyor. Deneme sayısı Geometric(0,8): ortalamada $1/0,8 = 1,25$ deneme ve 3'ten fazla deneme gerekme olasılığı $0,2^3 = 0,008$. En fazla 3 deneme izin verirsen 125 çağrıdan yaklaşık biri yine başarısız olur: retry limitini böyle seçersin.

**Çözümlü örnek (17. yüzyıldan bir kumar bahsi).** Bahis: "iki zarı 24 kez atınca en az bir kez çift altı gelir". Her atışta çift altı olasılığı $p = 1/36$. 24 atışta hiç çift altı gelmemesi $= (35/36)^{24} = 0,509$, yani bahis sadece **%49,1** kazanır ve uzun vadede para kaybettirir, "avantajlı gibi hissettirse" de.

Simülasyonda **Geometric**'i seç: küçük p'de bar'lar uzun, yavaş düşen bir kuyruk oluşturur.

## Negative binomial: r başarıya kadar kaç deneme?

**Hikâye:** Geometric'in genellemesi. $X$ = $r$'inci başarının geldiği deneme numarası. $r$ tane bağımsız Geometric bekleyişin toplamıdır:

$$E[X] = \frac{r}{p}, \qquad \operatorname{Var}(X) = \frac{r(1-p)}{p^2}$$

Satış temsilcisinin aylık hedefi 3 satışsa ve $p = 0{,}2$ ise, ortalama 15 arama gerekir.

Negative binomial'ın asıl önemli kullanımı **overdispersion**'dır. Gerçek sayım verilerinde (müşteri başına sipariş sayısı, bir genin okunma sayısı, sigorta hasar sayısı) variance çoğu zaman ortalamadan çok büyüktür; çünkü bazı müşteriler doğal olarak çok daha aktiftir. Poisson bu durumu yakalayamaz. Negative binomial, ekstra bir parametreyle variance'ın ortalamadan büyük olmasına izin verir.

> **Gerçek hayatta:** Bir e-ticaret sitesinde müşteri başına aylık sipariş sayısının ortalaması 1,2, variance'ı 6. Poisson modeli "5'ten fazla sipariş veren müşteri neredeyse yok" der, ama veride yüzlerce var. Negative binomial bu "sadık çok alıcıları" doğru modeller.

## Hypergeometric: geri koymadan çekmek

**Hikâye:** $N$ nesneden oluşan bir havuzda $K$ tanesi "özel" (ör. hatalı). Geri koymadan $n$ tane çekiyorsun. $X$ = çekilenler içindeki özel nesne sayısı.

$$P(X = k) = \frac{\binom{K}{k}\binom{N-K}{n-k}}{\binom{N}{n}}, \qquad E[X] = n\frac{K}{N}$$

Binomial'a benzer, ama denemeler bağımsız değildir: her çekiliş havuzu değiştirir. Variance binomial'dan $\frac{N-n}{N-1}$ çarpanı kadar küçüktür (**finite population correction**).

### Worked example: kalite kontrol

50 ürünlük bir partide 5 hatalı ürün var. Rastgele 10 ürün test ediliyor. Hiç hatalı bulamama olasılığı:

$$P(X = 0) = \frac{\binom{5}{0}\binom{45}{10}}{\binom{50}{10}} \approx 0{,}311$$

Partinin %10'u hatalı olsa bile, 10 ürünlük test %31 ihtimalle "temiz" der. Örneklem büyüklüğünü seçerken bu olasılık hesaplanmalıdır. (Binomial yaklaşımı $0{,}9^{10} \approx 0{,}349$ verirdi: havuz küçükken fark önemli.)

Hypergeometric, **Fisher's exact test**'in de temelidir: küçük örneklemlerde iki oranı karşılaştırmak için kullanılır.

> **Gerçek hayatta:** Sayısal loto hypergeometric'tir: 49 sayıdan 6'sı geri konmadan çekilir, sen de 6 sayı seçmişsin. Tam 3 bilme olasılığı $= \binom{6}{3}\binom{43}{3}/\binom{49}{6} \approx 0,0177$ (yaklaşık 57'de 1). 6'sını da bilme $\approx 7,2 \times 10^{-8}$: yaklaşık **14 milyonda 1**. Kart oyunları da aynı şekilde çalışır: 5 kartlık bir elde en az bir as çekme olasılığı.

Simülasyonda **Hypergeometric**'i seç ve aynı p'li bir binomial ile karşılaştır: örneklem havuzun büyük bir kısmı olduğunda hypergeometric daha dardır.

## Categorical ve multinomial: ikiden fazla sonuç

- **Categorical:** Bernoulli'nin ikiden fazla sonuçlu hali. Tek bir zar atışı, bir görüntünün "kedi / köpek / kuş" sınıfı. Bir multi-class classifier'ın **softmax** çıktısı bir categorical dağılımdır.
- **Multinomial:** binomial'ın ikiden fazla sonuçlu hali. 60 zar atışında her yüzün kaç kez geldiği; bir metinde her kelimenin kaç kez geçtiği (bag of words, Multinomial Naive Bayes).

- **Discrete uniform:** categorical'ın, $k$ sonucun hepsinin eşit olasılıklı olduğu özel hâli: adil bir zar (her biri $1/6$), haftanın rastgele bir günü, bir tablodan rastgele bir satır.

<!-- fig:dice -->

**Çözümlü örnek.** Adil bir zarı 60 kez at. Yüz başına beklenen sayı: $60 \times 1/6 = 10$. Ama **her** yüzün tam 10 kez gelme olasılığı sadece yaklaşık 0,00007. Kusursuz bir zarda bile tamamen eşit sayılar neredeyse imkânsız; asıl soru sapmaların ne kadar büyük olduğu ve buna chi-square test cevap verir.

> **Gerçek hayatta:** Bir anket 1.000 kişiye 4 markadan hangisini tercih ettiklerini soruyor. Her cevap categorical'dır; dört sayı birlikte multinomial'dır. Pazar payları, seçim anketleri, bir veri setinin sınıf dağılımı (kaç kedi, köpek, kuş resmi) ve bir dokümandaki kelime sayıları (bag of words) hep multinomial sayımlardır.

## Hangi dağılımı ne zaman kullanırım?

| Soru | Dağılım | Ortalama | Variance |
|---|---|---|---|
| Tek deneme başarılı mı? | Bernoulli($p$) | $p$ | $p(1-p)$ |
| $n$ bağımsız denemede kaç başarı? | Binomial($n, p$) | $np$ | $np(1-p)$ |
| Sabit hızla olan olaylardan bir aralıkta kaç tane? | Poisson($\lambda$) | $\lambda$ | $\lambda$ |
| İlk başarıya kadar kaç deneme? | Geometric($p$) | $1/p$ | $(1-p)/p^2$ |
| $r$ başarıya kadar kaç deneme? / Overdispersed sayım | Negative binomial | $r/p$ | $r(1-p)/p^2$ |
| Sonlu havuzdan geri koymadan çekişte kaç özel nesne? | Hypergeometric | $nK/N$ | binomial × $\frac{N-n}{N-1}$ |
| İkiden fazla sonuçtan hangisi? / Her biri kaç kez? | Categorical / Multinomial | $np_i$ | $np_i(1-p_i)$ |

## Machine learning'de nerede?

| Dağılım | ML'deki yeri |
|---|---|
| Bernoulli | Binary classification, logistic regression, binary cross-entropy loss, dropout (her nöron Bernoulli ile kapatılır) |
| Binomial | A/B testinde dönüşüm sayısı, conversion rate'in confidence interval'ı |
| Poisson | Sayım verisi için **Poisson regression** (GLM), talep tahmini, LightGBM/XGBoost'ta `objective='poisson'` |
| Negative binomial | Overdispersed sayım verisi, genomik (RNA-seq), sigorta hasar frekansı |
| Hypergeometric | Fisher's exact test, gen seti zenginleştirme analizi |
| Categorical / Multinomial | Softmax çıktısı, LLM'in sonraki token seçimi, Multinomial Naive Bayes, topic modeling (LDA) |
| Geometric | Müşterinin ilk satın almaya kadar ziyaret sayısı, retry/backoff analizi |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Sayım verisine Poisson uydurmak ama overdispersion'ı görmemek.**
- *Nasıl fark edilir:* verinin variance'ı ortalamasından çok büyük (variance / mean oranı > 1,5 gibi). Poisson modelinin standard error'ları şüpheli derecede küçük; çok fazla "anlamlı" sonuç çıkıyor.
- *Nasıl çözülür:* Negative binomial regression ya da quasi-Poisson kullan. Sıfırlar çok fazlaysa zero-inflated model dene.
- *Mini örnek:* müşteri başına sipariş: mean 1,2, variance 6. Oran 5: Poisson uygun değil.

**2. Bağımsızlık varsayımı bozukken binomial kullanmak.**
- *Nasıl fark edilir:* denemeler birbirini etkiliyor: aynı evdeki kişiler, viral yayılan içerik, aynı müşterinin tekrar eden ziyaretleri. Gözlenen variance $np(1-p)$'den çok büyük.
- *Nasıl çözülür:* gözlem birimini değiştir (ziyaret yerine müşteri), beta-binomial ya da hierarchical model kullan, cluster-robust standard error hesapla.

**3. Küçük havuzdan geri koymadan çekişte binomial kullanmak.**
- *Nasıl fark edilir:* örneklem, havuzun %5-10'undan büyük.
- *Nasıl çözülür:* hypergeometric kullan ya da variance'ı $\frac{N-n}{N-1}$ ile düzelt.

**4. Ortalamaya göre kapasite planlamak.**
- *Nasıl fark edilir:* ortalama talebe göre ayarlanmış kaynak, zamanın büyük kısmında yetmiyor; kuyruklar ve stok tükenmeleri.
- *Nasıl çözülür:* dağılımın bir **quantile**'ına göre planla (ör. 95. percentile). Poisson için `poisson.ppf(0.95, lam)`.

## Python

```python
from scipy import stats
import numpy as np

# Binomial: 20 gösterim, p = 0.3
X = stats.binom(n=20, p=0.3)
print(X.mean(), X.var())          # 6.0, 4.2
print(X.pmf(6))                   # 0.192
print(X.sf(9))                    # P(X >= 10) = 0.048  (sf = 1 - cdf)

# Poisson: çağrı merkezi, lambda = 4
C = stats.poisson(4)
print(C.cdf(7), C.cdf(8))         # 0.949, 0.979
print(C.ppf(0.95))                # 8.0 -> %95 için 8 temsilci

# Binomial -> Poisson yaklaşımı
k = np.arange(5)
print(stats.binom.pmf(k, 1000, 0.002).round(4))
print(stats.poisson.pmf(k, 2).round(4))

# Geometric: ilk 10 aramada hiç satış olmaması
print(stats.geom(0.1).sf(10))     # 0.349

# Hypergeometric: N=50, K=5 hatalı, n=10 test
H = stats.hypergeom(M=50, n=5, N=10)   # scipy parametre adlarına dikkat!
print(H.pmf(0))                   # 0.311

# Overdispersion kontrolü
siparis = np.random.default_rng(0).negative_binomial(n=0.3, p=0.2, size=5000)
print(siparis.mean(), siparis.var())   # variance >> mean -> Poisson uygun değil
```

## Sık yapılan hatalar

- **Geometric'te "deneme sayısı" ile "başarısızlık sayısı"nı karıştırmak.** Bazı kütüphaneler (numpy) ilk başarıya kadarki **deneme** sayısını, bazı kaynaklar **başarısızlık** sayısını sayar. Ortalama $1/p$ ile $(1-p)/p$ arasında fark eder. Dokümantasyona bak.
- **scipy'nin hypergeom parametre adlarını karıştırmak.** `M` = havuz büyüklüğü, `n` = özel nesne sayısı, `N` = çekiliş sayısı. Matematik kitaplarındaki harflerle aynı değil.
- **Poisson'ı sabit olmayan bir hızla kullanmak.** Gece ve gündüz sipariş hızı farklıysa tek bir $\lambda$ yanlıştır. Saat dilimine göre ayrı $\lambda$ kullan.
- **Bir binomial sonucunu "kesin" sanmak.** 20 gösterimde 6 tıklama, oranın tam olarak %30 olduğunu göstermez; aynı veri %15 ile %50 arasındaki oranlarla da uyumludur. Confidence interval hesapla.
- **Gambler's fallacy.** Bağımsız denemelerde uzun bir başarısızlık serisi, başarının "yaklaştığı" anlamına gelmez.

## Kendini test et

<details><summary><b>1. Bir web sitesine dakikada ortalama 3 istek geliyor. Bir dakikada 6 ya da daha fazla istek gelme olasılığı nedir? Bir saatteki toplam istek sayısının dağılımı nedir?</b></summary>

$X \sim \text{Poisson}(3)$.

$P(X \ge 6) = 1 - P(X \le 5) = 1 - e^{-3}\left(1 + 3 + \frac{9}{2} + \frac{27}{6} + \frac{81}{24} + \frac{243}{120}\right) \approx 1 - 0{,}916 = 0{,}084$.

Bağımsız Poisson'ların toplamı yine Poisson'dur ve $\lambda$'lar toplanır: bir saatte $\text{Poisson}(60 \times 3) = \text{Poisson}(180)$. Ortalama 180, SD $\sqrt{180} \approx 13{,}4$.
</details>

<details><summary><b>2. Bir sınavda 10 tane 4 şıklı soru var ve öğrenci hepsini rastgele işaretliyor. En az 5 doğru yapma olasılığı nedir? Beklenen doğru sayısı nedir?</b></summary>

$X \sim \text{Binomial}(10, 0{,}25)$. $E[X] = 2{,}5$.

$P(X \ge 5) = \sum_{k=5}^{10} \binom{10}{k} 0{,}25^k 0{,}75^{10-k} \approx 0{,}078$.

Rastgele işaretleyen öğrencilerin yaklaşık %8'i yarıyı geçer. 100 kişilik bir sınıfta tamamen tahminle bile yaklaşık 8 kişi 5+ doğru yapar.
</details>

<details><summary><b>3. Bir mobil oyunda bir sandıktan nadir eşya çıkma olasılığı %5. Ortalama kaç sandık açılır? 40 sandık açıp hâlâ nadir eşya bulamayan bir oyuncu, 41. sandıkta daha yüksek bir şansa sahip mi?</b></summary>

Geometric(0,05): ortalama $1/0{,}05 = 20$ sandık.

40 sandıkta hiç bulamama olasılığı $0{,}95^{40} \approx 0{,}129$: oyuncuların yaklaşık %13'ü bu kadar şanssızdır.

Hayır, 41. sandıkta şans yine %5'tir (memorylessness). Oyun tasarımcıları bu yüzden bazen bir **pity timer** ekler: belli sayıda başarısızlıktan sonra olasılığı yapay olarak artırırlar. O zaman dağılım artık geometric değildir.
</details>

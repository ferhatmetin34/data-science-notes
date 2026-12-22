## Bu konu neden var?

İstatistiği mümkün kılan iki teorem var. **Law of large numbers (LLN, büyük sayılar yasası)**, çok sayıda gözlemin ortalamasının gerçek değerin yakınına oturduğunu söyler. **Central Limit Theorem (CLT, merkezi limit teoremi)** bunun **nasıl** olduğunu söyler: bir ortalamanın hatası, genişliğini hesaplayabildiğimiz bir çan eğrisini izler. Göreceğin neredeyse her confidence interval, her A/B test ve her p-value bu iki fikre dayanır.

Şaşırtıcı kısım: verinin kendisinin normal olması gerekmez. Bekleme süreleri, alışveriş tutarları, tıklamalar (0 ya da 1), zar atışları: hepsinin ortalamaları çan şekline gelir.

> **Gerçek hayatta:** Bir sigorta şirketi **senin** arabanın bu yıl kaza yapıp yapmayacağını tahmin edemez. Ama 1 milyon araba için toplam ne kadar ödeyeceğini çok kesin tahmin edebilir. Tek tek sonuçlar çılgınca değişir; ortalamaları sakin ve tahmin edilebilirdir. Bütün iş modeli budur, ve LLN artı CLT'dir.

## Law of large numbers

Bağımsız gözlemlerin sayısı arttıkça örneklem ortalaması population ortalamasına gittikçe yaklaşır:

$$\bar{X}_n = \frac{1}{n}\sum_{i=1}^{n} X_i \;\longrightarrow\; \mu \quad (n \to \infty)$$

- $X_i$: $i$'nci gözlem; $\bar{X}_n$: ilk $n$ gözlemin ortalaması; $\mu$: population ortalaması; ok: "$n$ büyüdükçe yaklaşır".

<!-- fig:lln -->

**Söylemediği** iki şey:
- **Gambler's fallacy (kumarbaz yanılgısı):** üst üste 10 yazıdan sonra tura "sırası gelmiş" **değildir**. Paranın hafızası yoktur. Yazı oranı %50'ye yaklaşır, çünkü baştaki seri sonraki binlerce atış içinde **seyrelir**, telafi edildiği için değil.
- **"Büyük" değişkenliğe bağlıdır:** hilesiz bir para birkaç yüz atışta oturur; piyango kazançlarının ortalaması milyonlarca bilet ister, çünkü nadir ve devasa değerler baskındır.

Ve sonlu bir mean ister. Cauchy dağılımının (sağ panel) mean'i yoktur, ve koşan ortalaması asla oturmaz.

> **Gerçek hayatta:** Bir kumarhane bazı geceler para kaybeder. Milyonlarca bahisli bir yılda bahis başına kârı neredeyse tam olarak kasa avantajıdır (ör. Avrupa ruletinde %2,7). Kumarhane için LLN bir garantidir; tek bir oyuncu için birkaç düzine bahis saf şanstır.

## Sampling distribution

Inferential statistics'in anahtar fikri, üç adımda:

1. n büyüklüğünde bir örneklem çek ve bir istatistik hesapla (ör. ortalama $\bar{x}$).
2. Bunu her seferinde **yeni** bir örneklemle birçok kez tekrarladığını hayal et.
3. İstatistik örneklemden örnekleme değişecek. Bütün bu hayali tekrarlar boyunca dağılımı **sampling distribution**'dır.

Pratikte elimizde hep **tek** bir örneklem vardır. Sampling distribution, o tek tahminin gerçekten ne kadar uzak olabileceğini söyler. Standard deviation'ının bir adı var: **standard error** (sonraki konu).

## Central Limit Theorem

$X_1, \dots, X_n$, mean'i μ ve **sonlu** standard deviation'ı σ olan herhangi bir population'dan bağımsız çekilişlerse, büyük n için:

$$\bar{X}_n \;\approx\; N\!\left(\mu,\; \frac{\sigma^2}{n}\right) \qquad \text{yani} \qquad \frac{\bar{X}_n - \mu}{\sigma/\sqrt{n}} \approx N(0, 1)$$

- $N(\mu, \sigma^2/n)$: ortalaması $\mu$, variance'ı $\sigma^2/n$ olan normal dağılım; $N(0, 1)$: standard normal.
- $\sigma/\sqrt{n}$: örneklem ortalamasının standard error'u.

Tek formülde üç gerçek:
- **Merkez:** örneklem ortalamaları μ etrafında toplanır (ortalama unbiased'dır).
- **Genişlik:** yayılımları $\sigma/\sqrt{n}$'dir. Dört kat veri → yarı yayılım.
- **Şekil:** normal, **population'ın şekli ne olursa olsun**.

Aynısı **toplamlar** ($\sum X_i \approx N(n\mu, n\sigma^2)$) ve **oranlar** için de geçerlidir (bir oran, 0/1 değerlerin ortalamasıdır).

<!-- sim:cltlab -->

Denemen gerekenler:
- "Bekleme süresi", n = 1: ortalamalar tıpatıp çarpık population'a benziyor. n = 5: hâlâ çarpık. n = 30: neredeyse çan.
- "Zar": n = 5'te bile çan şeklinde, çünkü uniform simetrik.
- "Tıklama (p = 0,1)", n = 10: kesik kesik (sadece 11 olası ortalama). n = 100: pürüzsüz çan.
- "Sepet tutarı (lognormal)": n = 30 bile gözle görülür çarpıklık bırakıyor. Yaygın "n ≥ 30" kuralı kaba bir rehber, kanun değil.

> **Gerçek hayatta:** Her müşterinin sepet tutarı çok çarpık (çoğu az alır, birkaçı çok). Ama günde 5.000 sipariş alan bir online mağazanın **günlük ortalama sepeti** dar, çan şeklinde bir bantta hareket eder. Bu yüzden günlük ortalamalar basit kontrol sınırlarıyla (mean ± 3 SE) izlenebilir, tek tek siparişler izlenemez.

## Çözümlü örnekler

**1. Teslimat süreleri.** Teslimat süreleri μ = 5 gün ve σ = 5 gün olan exponential dağılıyor (çok çarpık). 50 teslimatlık bir örneklem alıyoruz. Örneklem ortalamasının 6 günün üstünde olma olasılığı nedir?

- CLT ile: $\bar{X} \approx N(5,\; 5^2/50)$, yani $SE = 5/\sqrt{50} = 0{,}707$.
- $z = (6 - 5)/0{,}707 = 1{,}41$.
- $P(\bar{X} > 6) = P(Z > 1{,}41) \approx$ **0,079**.

**Tek** bir teslimatın 6 günden uzun sürme olasılığı $e^{-6/5} = 0{,}30$. 50 teslimatın ortalaması ise bunu sadece %8 ihtimalle yapar: ortalamalar tek tek değerlerden çok daha sakindir.

**2. Conversion rate.** Gerçek conversion rate p = 0,10. Bir günde n = 400 ziyaretçi var. Gözlenen oran ne kadar oynayabilir?

- Bir ziyaretçi σ = $\sqrt{p(1-p)} = 0{,}3$ olan bir 0/1 değişkendir.
- $SE = 0{,}3/\sqrt{400} = 0{,}015$.
- Günlerin yaklaşık %95'i $0{,}10 \pm 1{,}96 \times 0{,}015$ aralığına, yani **%7,1 ile %12,9** arasına düşer. %12'lik bir gün "başarı" değil; normal gürültü.

**3. Toplam sigorta talepleri.** 10.000 poliçe, her talebin mean'i 300 TL ve SD'si 2.000 TL. Toplamın mean'i 3.000.000 TL, SD'si $2.000 \times \sqrt{10.000} = 200.000$ TL. Sigortacı toplamı ~%99 olasılıkla karşılamak için 3.000.000 + 2,33 × 200.000 ≈ **3,47 milyon** TL ayırır.

## ML'de nerede çıkar?

| Yer | LLN / CLT'nin rolü |
|---|---|
| Confidence interval'lar ve testler | $\bar{x} \pm 1{,}96\,SE$ ve z/t testleri, ortalamanın yaklaşık normal olduğunu varsayar |
| A/B testing | İki conversion rate'in farkı yaklaşık normaldir → oranlar için z-test |
| Model değerlendirme | Test set'teki accuracy, 0/1 değerlerin ortalamasıdır: SE'si $\sqrt{acc(1-acc)/n}$. 200 test satırında %90 accuracy ±4 puandır |
| Cross-validation | K fold skorunun ortalaması tek bir split'ten daha az gürültülüdür |
| SGD | Bir mini-batch gradient'i, örnek başına gradient'lerin örneklem ortalamasıdır: unbiased, gürültüsü ∝ $1/\sqrt{batch}$ |
| Ensemble / bagging | Birçok modelin tahminlerinin ortalaması variance'ı düşürür |
| Monte Carlo | Bir integrali ya da beklenen değeri rastgele çekilişlerin ortalamasıyla tahmin etmek; hata ∝ $1/\sqrt{çekiliş}$ |

## Sorunlar ve çözümleri

**1. Çok çarpık bir population'da küçük n.**
- *Nasıl anlarsın:* verinin skewness'i büyük (> 2) ya da nadir, devasa değerleri var; ortalamanın bootstrap dağılımı (ileriki konu) gözle görülür şekilde çarpık.
- *Çözüm:* daha çok veri kullan; log ölçeğinde çalış; normal interval'lar yerine bootstrap interval'ları kullan; ya da median raporla.
- *Örnek:* bir tanesi 15.000 TL olan 20 müşterinin sepet tutarları. Ortalama için normal interval simetrik ve sağda çok dar; bir bootstrap interval'ı açıkça asimetrik.

**2. Gözlemler bağımsız değil.**
- *Nasıl anlarsın:* zaman sıralı veri (autocorrelation), müşteri ya da mağaza başına birkaç satır, cluster'lar hâlinde toplanmış veri.
- *Çözüm:* etkili n satır sayısından küçüktür; cluster-robust standard error'lar kullan, grup başına topla, ya da block bootstrap kullan.
- *Örnek:* 500 kullanıcıdan 10.000 sayfa görüntüleme. Kullanıcılar tutarlı davranıyorsa, kullanıcı seviyesindeki sonuçlar için "n" 10.000'e değil 500'e daha yakındır.

**3. Ağır kuyruklar / sonsuz variance.**
- *Nasıl anlarsın:* yeni bir uç değer geldikçe koşan ortalama zıplıyor; QQ plot'un kuyrukları aşırı ağır.
- *Çözüm:* median ya da trimmed mean kullan; robust yöntemler; uç değerlerin hata olup olmadığını kontrol et.

**4. CLT'nin veriyi normal yaptığını sanmak.**
- *Nasıl anlarsın:* biri CLT'yi, **tek tek** değerler için normal'e dayalı outlier kurallarını ya da prediction interval'larını haklı çıkarmak için kullanıyor.
- *Çözüm:* CLT **ortalamalar** (ve toplamlar) hakkındadır. Tek tek değerler kendi dağılımlarını korur.

## Python

```python
import numpy as np
from scipy import stats

rng = np.random.default_rng(0)

# LLN: koşan yazı oranı
flips = rng.integers(0, 2, 10_000)
running = flips.cumsum() / np.arange(1, 10_001)
print(running[[9, 99, 999, 9999]])

# CLT: exponential'dan (mean 5) n=30 çekilişin ortalamaları
n, reps = 30, 10_000
means = rng.exponential(5, size=(reps, n)).mean(axis=1)
print(means.mean(), means.std(ddof=1), 5 / np.sqrt(n))      # ~5, ~0.91, 0.913
print(stats.skew(rng.exponential(5, 100_000)), stats.skew(means))   # ~2 -> ~0.37

# Çözümlü örnek 1
se = 5 / np.sqrt(50)
print(1 - stats.norm.cdf(6, loc=5, scale=se))              # ~0.079

# Küçük bir test set'te accuracy
acc, n_test = 0.90, 200
se_acc = np.sqrt(acc * (1 - acc) / n_test)
print(acc - 1.96 * se_acc, acc + 1.96 * se_acc)            # ~0.858 ile 0.942
```

## Sık yapılan hatalar

- **"CLT verimin normal olduğunu söylüyor."** Tek tek değerler değil, ortalamalar hakkında.
- **"n ≥ 30 her zaman yeter."** Çok çarpık ya da ağır kuyruklu veride yetmez; simetrik veride çok daha azı yeter.
- **Gambler's fallacy:** LLN'in bir seriyi "düzeltmesini" beklemek.
- **Bağımlılığı görmezden gelmek:** CLT'nin $\sqrt{n}$'i bağımsız gözlemleri varsayar.
- **CLT'nin sonlu bir variance istediğini unutmak** (Cauchy, bazı power law'lar).

## Kendini test et

<details><summary><b>1. Kullanıcı başına günlük uygulama oturumu çok sağa çarpık (mean 4, SD 8). Rastgele 1.600 kullanıcının ortalamasını alıyorsun. Bu ortalamanın yaklaşık dağılımı ve %95 aralığı nedir?</b></summary>

CLT ile: $\bar{X} \approx N(4,\; 8^2/1600)$, yani SE = 8/40 = 0,2. %95 aralığı: 4 ± 1,96 × 0,2 = **3,61 ile 4,39** oturum. Tek tek kullanıcılar çarpık, ama n = 1.600 ile ortalama normal'e çok yakın (ortalamanın çarpıklığı $1/\sqrt{n}$ gibi küçülür).
</details>

<details><summary><b>2. Bir model 150 satırlık bir test set'te %92 accuracy'ye ulaşıyor; ikinci bir model aynı satırlarda %89. Birincinin daha iyi olduğunu söyleyebilir misin?</b></summary>

n = 150 ile 0,9 civarındaki bir accuracy'nin SE'si $\sqrt{0{,}9 \times 0{,}1/150} \approx 0{,}024$, yani her accuracy yaklaşık ±5 puan belirsiz (%95). 3 puanlık bir fark gürültünün rahatça içinde. (İki model **aynı** satırlarda değerlendirildiği için McNemar test gibi eşleştirilmiş bir karşılaştırma daha güçlüdür, ama 150 satırla 3 puanlık bir farkın ikna edici olması yine pek olası değil.) Daha büyük bir test set ya da cross-validation kullan.
</details>

<details><summary><b>3. Bir rulet oyuncusu "kırmızı"da üst üste 8 kez kaybetmiş. Arkadaşı: "Büyük sayılar yasasına göre kırmızı yakında gelmek zorunda." diyor. Yanlış olan ne?</b></summary>

Dönüşler bağımsızdır: bir sonraki dönüşte kırmızı olasılığı her zamanki gibidir (Avrupa ruletinde 18/37). LLN, çok uzun vadede kırmızıların **payının** 18/37'ye yaklaştığını söyler, **seyrelme** yoluyla (8 kayıp binlerce dönüş içinde önemsizleşir), telafi yoluyla değil. Bu gambler's fallacy. Ve her bahsin beklenen değeri negatif olduğu için LLN aslında uzun süre oynayan bir oyuncunun yatırdığı her şeyin yaklaşık %2,7'sini kaybedeceğini garanti eder.
</details>

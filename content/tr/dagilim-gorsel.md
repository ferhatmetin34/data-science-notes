## Bu konu neden var?

Mean, median ve standard deviation bütün bir sütunu üç sayıya sıkıştırır. Bu işe yarar, ama **şekli** çöpe atar: tek tepe mi var, iki mi? Uzun bir kuyruk var mı? Boşluklar var mı? Şekli görmek için **distribution**'ın resmine ihtiyacın var: değerler nerede duruyor, her bölge ne kadar kalabalık.

Bu resmi çizmenin birçok yolu var ve her biri farklı bir soruya cevap veriyor. Bu sayfada her gün kullanacağın beş tanesini görüyoruz: **histogram**, **KDE**, **ECDF**, **QQ plot** ve grupları karşılaştıran **violin / strip / swarm** ailesi. Her birinin seni yanıltmanın kendine özgü bir yolu da var, o tuzaklara da bakacağız.

> **Gerçek hayatta:** Bir kafe sahibi "ortalama giriş saati: 10:36" raporuna bakıp en çok personeli 10:30 civarına koyuyor. Oysa müşteriler iki dalga hâlinde geliyor: 8:30 (sabah kahvesi) ve 13:00 (öğle arası). 10:30'da kafe neredeyse boş. Tek bir histogram bunu bir saniyede gösterirdi.

## Histogram: değerleri kovalara saymak

Fikir en basitinden: sayı doğrusunu eşit **bin**'lere (kovalara) böl, her kovaya kaç gözlem düştüğünü say ve her sayı için bir çubuk çiz.

- Çubuğun **yüksekliği** sayıdır (ya da oran, ya da **density**).
- **Density** = oran ÷ bin genişliği. Density ölçeğinde çubukların toplam alanı 1 olur. Böylece üstüne bir eğri (KDE, normal) çizebilir ve farklı bin genişlikli histogramları karşılaştırabilirsin. Örnek: 300 müşterinin 60'ı 2 saat genişliğindeki bir bin'de. Oran 60/300 = 0,2, density 0,2/2 = 0,1.

### Bin genişliği tuzağı

Histogramın tek bir düğmesi var, bin sayısı (ya da bin genişliği), ve bu düğme hikâyeyi değiştirir:

- **Çok az bin** (oversmoothing): her şey 3-4 geniş çubuğa dolar. İki tepe bire karışır, bir boşluk kaybolur.
- **Çok fazla bin** (undersmoothing): her çubukta 0, 1 ya da 2 nokta olur. Onlarca "tepe" görürsün ve hepsi gürültüdür.

Başlangıç noktası için pratik kurallar:

| Kural | Formül | Ne zaman |
|---|---|---|
| Sturges | $k = \lceil \log_2 n \rceil + 1$ | Küçük, yaklaşık normal veri. Büyük n için çok az bin verir |
| Karekök | $k = \lceil \sqrt{n} \rceil$ | Hızlı varsayılan |
| Freedman-Diaconis | bin genişliği $= 2 \cdot \text{IQR} \cdot n^{-1/3}$ | Çarpık ya da outlier'lı veri (IQR kullandığı için robust) |

$k$: bin sayısı; $n$: gözlem sayısı; $\lceil\;\rceil$: yukarı yuvarla; $\log_2 n$: 2'yi kaçıncı kuvvete alırsan $n$ eder; IQR: ortadaki %50'nin genişliği. Örnek: $n = 300$ için $\log_2 300 \approx 8{,}2$, yukarı yuvarla 9, 1 ekle: Sturges 10 bin önerir. Karekök kuralı $\sqrt{300} \approx 17{,}3$, yani 18 bin önerir.

Bunlar cevap değil, başlangıç noktası. **Her zaman 2-3 farklı bin sayısı dene.** Gördüğün şekil hepsinde ayakta kalıyorsa gerçektir.

> **Gerçek hayatta:** Bir veri analisti teslimat sürelerini varsayılan 10 bin ile çizip "teslimatların çoğu 20-40 dakika sürüyor" diye raporluyor. Bir iş arkadaşı 50 bin deniyor ve 55. dakikada ikinci bir tepe görüyor: köprünün karşısındaki bir ilçeden gelen siparişler. Varsayılan bin sayısı operasyonel bir sorunu saklamıştı.

## KDE: her noktanın üstüne küçük bir tepe

**KDE (Kernel Density Estimation)** çubuklar yerine yumuşak bir eğri çizer. Sezgisi şöyle:

1. Her gözlemin üstüne küçük, çan şeklinde bir tepe koy (**kernel**, genelde Gaussian).
2. Bütün tepeleri topla.
3. Toplamı, altındaki alan 1 olacak şekilde ölçekle.

Noktaların kalabalık olduğu yerde tepeler üst üste biner ve eğri yükselir. Noktaların seyrek olduğu yerde eğri alçak kalır.

$$\hat{f}(x) = \frac{1}{n h} \sum_{i=1}^{n} K\!\left(\frac{x - x_i}{h}\right)$$

- $x_i$: veri noktaları; $n$: nokta sayısı; $x$: yoğunluğun hesaplandığı yer.
- $K$: kernel, her noktaya konan küçük tepenin şekli (genellikle normal eğri); $h$: bandwidth, tepenin genişliği.

**Elle örnek.** Veri 1, 2, 4 ve $h = 1$. $x = 2$'de üç tepenin yüksekliği: 1'den gelen 0,242, 2'den gelen 0,399, 4'ten gelen 0,054. Toplam 0,695, üçe böl: 0,23. $x = 6$'da ise yalnızca 4'ün tepesi biraz ulaşır: 0,054/3 ≈ 0,02. Eğri noktaların yanında yüksek, uzağında alçaktır.

Her tepenin genişliği **bandwidth** $h$'dir. Histogramdaki bin genişliğinin rolünün aynısını oynar:

- **Küçük h:** her nokta kendi sivri tepesini alır. Gürültülü.
- **Büyük h:** her şey tek bir yumuşak tepeye erir. Gerçek tepeler kaybolur.
- Varsayılan (Silverman kuralı): $h = 0{,}9 \cdot \min(s, \text{IQR}/1{,}34) \cdot n^{-1/5}$. Burada $s$ standard deviation, IQR ortadaki %50'nin genişliği, $n$ nokta sayısı, $\min$ ikisinden küçük olanı seç demektir. IQR'yi 1,34'e bölmek onu normal veride standard deviation ile aynı ölçeğe getirir.

KDE'nin bir tuzağı daha var: eğri verinin sınırlarının dışına "taşar". Teslimat sürelerinin KDE'si 0 dakikanın altında, sınav notlarının KDE'si 100'ün üstünde density gösterebilir. Veri orada olamaz, sadece tepeler taşmıştır. (Çözüm: seaborn'da `cut=0`, sınır düzeltmeli bir KDE, ya da o bölgeyi yok saymayı bilmek.)

> **Gerçek hayatta:** Bir emlak sitesi her mahalle için daire fiyatlarının yumuşak bir KDE'sini gösteriyor. Bir mahallede eğrinin iki hörgücü var: eski daireler ve yeni lüks projeler. KDE bunu histogramdan daha temiz çizer, ve 5 mahalleyi üst üste 5 eğri olarak koymak 5 histogramdan çok daha kolay okunur.

## ECDF: "en fazla x olanlar ne kadar?" eğrisi

**ECDF (Empirical Cumulative Distribution Function)** her x için tek bir soruya cevap verir: **verinin ne kadarı ≤ x?**

$$\hat{F}(x) = \frac{\#\{x_i \le x\}}{n}$$

- $\#\{x_i \le x\}$: $x$'ten küçük ya da ona eşit olan veri noktalarının sayısı; $n$: toplam nokta sayısı.

Çizmek için veriyi sırala ve her noktada $1/n$ kadar yukarı çık. Sonuç 0'dan 1'e çıkan bir merdivendir.

**Elle örnek.** Beş teslimat: 12, 15, 15, 20, 30 dakika. 15 dakika ya da daha kısa süren 3 teslimat var: $\hat{F}(15) = 3/5 = 0{,}6$. 20 dakikada bu 4/5 = 0,8 olur.

Nasıl okunur:
- **Percentile'lar doğrudan eğriden:** y ekseninde 0,5'ten yatay git, eğriye değince aşağı in: bu median. 0,9'dan: 90. percentile (P90).
- **Dik bölge** = o aralıkta çok nokta var (histogramda tepe olacak yer).
- **Düz bölge** = boşluk, orada veri yok.
- **Grupları karşılaştırmak:** iki ECDF birlikte çizildiğinde **sağda** kalan eğri, değerleri daha büyük olan gruba aittir. Kesişiyorlarsa karşılaştırma, dağılımın hangi kısmını önemsediğine bağlıdır.

Neden kullanılır? **Bin ya da bandwidth seçimi yok**: her nokta olduğu gibi çizilir. Çok az veride bile bilgi kaybetmezsin.

> **Gerçek hayatta:** Bir web ekibi sayfa yükleme sürelerini ölçüyor. Yönetim "kullanıcıların ne kadarı 2 saniyeden az bekliyor?" diye soruyor. ECDF'in x ekseninde 2 s'yi bul ve y değerini oku: 0,83. Cevap bu, %83. "P95 < 3 s" SLA'sı da aynı şekilde kontrol edilir: 0,95'ten yatay git ve nereye düştüğüne bak.

ECDF aynı zamanda **Kolmogorov-Smirnov test**'inin temelidir: test istatistiği iki ECDF (ya da bir ECDF ile teorik bir CDF) arasındaki en büyük dikey farktır. Bunu hypothesis testing bölümünde göreceğiz.

## QQ plot: verim normal'e uyuyor mu?

Birçok yöntem (t-test, linear regression'ın confidence interval'ları, bazı anomali kuralları) normallik varsayar. Bir histograma gözlerini kısarak bakmak kötü bir testtir. **QQ plot (quantile-quantile plot)** bu karşılaştırmayı kesinleştirir.

Nasıl yapılır:
1. Veriyi sırala: $x_{(1)} \le x_{(2)} \le \dots \le x_{(n)}$.
2. Her $i$ sırası için, standart bir normal'in $n$ noktanın $i$.'sini nereye koyacağını hesapla: $z_i = \Phi^{-1}\!\left(\frac{i - 0{,}5}{n}\right)$. $\Phi^{-1}$, "verinin bu kadarı hangi z değerinin altında kalır?" sorusunun cevabıdır. Örnek: 10 noktanın en küçüğü için $(1 - 0{,}5)/10 = 0{,}05$ ve $\Phi^{-1}(0{,}05) = -1{,}64$.
3. $(z_i, x_{(i)})$ çiftlerini çiz.

Veri normalse noktalar **düz bir çizgi** üzerine düşer (eğim SD'dir, kesişim mean). Çizgiden her sapmanın bir anlamı var:

<!-- fig:qqzoo -->

| QQ plot'taki şekil | Anlamı |
|---|---|
| Düz çizgi | Normal'e yakın |
| Yukarı kıvrılıyor (convex, "muz") | Sağa çarpık: sağ kuyruk çok uzun |
| Aşağı kıvrılıyor (concave) | Sola çarpık |
| S şekli: sağ uç yukarı, sol uç aşağı | Ağır kuyruk (yüksek kurtosis): uç değerler normal'den sık |
| Ters S: uçlar çizgiye doğru içe kıvrılıyor | Hafif kuyruk (ör. uniform) |
| Ortada bir basamak / düzlük | İki tepeli, ya da veride boşluklar |
| Bir uçta çok uzakta birkaç nokta | Outlier'lar |

Küçük örneklemlerde en uçlardaki oynama normaldir (uç değerler gürültülüdür). 2-3 noktaya değil, **genel desene** bak.

> **Gerçek hayatta:** Bir risk ekibi, "kötü bir günde en fazla ne kadar kaybederiz?" sorusuna normal dağılımla cevap vermeden önce günlük getirilerin normal olup olmadığını kontrol ediyor. Histogram çan şeklinde görünüyor, ama QQ plot'ta sol alttaki noktalar çizginin çok altına dalıyor. Kötü günler normal'in tahmin ettiğinden daha kötü, yani model riski olduğundan düşük gösteriyor. Ekip, uç günlere daha çok yer veren bir dağılıma geçiyor.

QQ plot sadece normal için değildir: herhangi bir dağılımla karşılaştırabilirsin (ör. bekleme süreleri için exponential), ya da iki örneklemi birbiriyle karşılaştırabilirsin (A grubunun quantile'ları B grubununkilere karşı).

## Dene: aynı veri, dört bakış

<!-- sim:distview -->

Denemen gerekenler:
- "Kafeye giriş saati", bin = 3: tek geniş bir hörgüç. Bin = 20: iki tepe. n = 30 ile bin = 80: rastgele dişler.
- Bandwidth'i 0,2×'e, sonra 3×'e getir. Aynı veri, üç farklı hikâye.
- "Günlük hisse getirisi": histogram oldukça normal bir çan gibi görünüyor, ama QQ plot'ta iki uç da çizgiden kaçıyor.
- ECDF ve QQ plot'un yumuşatma düğmesi yok. O yüzden onlar "dürüst" bakışlar.

## Violin, strip ve swarm: grupları karşılaştırmak

Boxplot birçok grubu yan yana karşılaştırmak için harikadır, ama sadece 5 sayı gösterir. **İki tepeliliğe kördür**:

<!-- fig:violin -->

- **Violin plot:** her iki yana aynalanmış bir KDE, her grup için bir keman. Şekli gösterir (iki göbek = iki tepe). KDE'nin bandwidth ve sınırdan taşma tuzaklarını da miras alır.
- **Strip plot:** her gözlem bir nokta, noktalar üst üste binmesin diye biraz rastgele dikey **jitter** eklenir. Dürüsttür, ama n büyükse kalabalıklaşır.
- **Swarm plot (beeswarm):** strip plot gibi, ama noktalar hiçbiri çakışmayacak şekilde yana itilir. Sürünün genişliği yoğunluğu gösterir. Grup başına birkaç yüz noktaya kadar ideal; binlerce noktada okunmaz.
- **Birleşik:** yaygın ve çok iyi bir seçim **box + strip** (ya da violin + strip) üst üste: özet ve ham veri birlikte.

| Grup başına nokta sayısı | İyi seçim |
|---|---|
| < 30 | Strip ya da swarm (her noktayı göster; özet güvenilmez) |
| 30 – 500 | Box + strip, swarm ya da violin |
| > 500 | Violin, boxplot ya da grup başına histogram/KDE |

> **Gerçek hayatta:** İki çağrı merkezi ekibinin median memnuniyeti aynı (50) ve kutuları da aynı. Violin, A ekibinin iki göbeği olduğunu gösteriyor: müşteriler ya çok memnun ya çok öfkeli. Biraz kazınca ekibin iki vardiyası olduğu çıkıyor: gece vardiyası 30 saniyede açıyor, gündüz vardiyası insanları 15 dakika bekletiyor. Tek başına boxplot "ekipler aynı" derdi.

## Hangi soru için hangi grafik?

| Soru | Grafik |
|---|---|
| Bir sütun neye benziyor? | Histogram (birkaç bin sayısı dene) + KDE |
| Yüzde kaçı x'in altında? P90 ne? | ECDF |
| Normal mi? Kuyruklar ağır mı? | QQ plot |
| 2-5 grubun şeklini karşılaştır | Üst üste KDE'ler ya da ECDF'ler |
| Çok sayıda grubu karşılaştır | Yan yana boxplot / violin |
| Çok az veri | Strip / swarm ya da ECDF |

## ML'de nerede çıkar?

Bu tablo ileriki konulara köprü. Buradaki model adlarını henüz bilmiyorsan şimdilik atlayabilirsin.

| Yer | Distribution'a neden bakılır |
|---|---|
| EDA | Her sayısal feature'a histogram/KDE: çarpıklık, outlier'lar, imkânsız değerler (yaş = 250), 0'da ya da −999'da sivrilikler (missing kodları) |
| Feature engineering | Uzun sağ kuyruk → log dönüşümü; iki tepe → belki gizli bir kategori |
| Train vs test / drift | Bir feature'ın training ve production'daki KDE'leri ya da ECDF'leri üst üste; KS istatistiği farkı ölçer |
| Regression teşhisi | Residual'ların QQ plot'u: ağır kuyruk → loss'a outlier'lar hâkim |
| Classification | Her sınıf için tahmin edilen olasılıkların KDE'si: ne kadar iyi ayrışıyorlar? |
| Anomaly detection | KDE'nin kendisi bir density modelidir: düşük density = alışılmadık nokta |

## Sorunlar ve çözümleri

**1. Bin genişliği bir şekli saklıyor ya da uyduruyor.**
- *Nasıl anlarsın:* histogramı 3 farklı bin sayısıyla çiz (ör. Sturges, √n, Freedman-Diaconis). Hikâye değişiyorsa şekil kesin değil.
- *Çözüm:* bin sayılarında ayakta kalan şekli raporla; yanına kontrol olarak bir ECDF ekle.
- *Örnek:* 300 giriş saati, 4 bin → 10-12 civarında tek hörgüç. 20 bin → 8:30 ve 13:00'te net tepeler. ECDF: iki dik bölüm. Sonuç: iki tepeli, 4 binlik grafik yanlıştı.

**2. KDE imkânsız sınırların dışına taşıyor.**
- *Nasıl anlarsın:* eğri 0'ın altında (süre, fiyat, sayım) ya da 100'ün üstünde (yüzde) density gösteriyor.
- *Çözüm:* `sns.kdeplot(x, cut=0)` (eğriyi veri aralığında keser), ya da log(x) üzerinde KDE yapıp geri dönüştür, ya da histogram kullan.

**3. Ağır kuyruklar "normal görünen" bir histogramın içinde saklanıyor.**
- *Nasıl anlarsın:* QQ plot S şekli gösteriyor; excess kurtosis > 1.
- *Çözüm:* normal kuyruk varsayan yöntemleri kullanma; robust istatistikler (median, IQR), ağır kuyruklu bir dağılım (Student t) ya da robust bir loss (Huber) kullan.

**4. Overplotting: binlerce nokta tek bir lekeye dönüşüyor.**
- *Nasıl anlarsın:* strip/scatter plot düz bir renk bloğu.
- *Çözüm:* saydamlık (`alpha=0.1`), noktaların bir örneklemi, ya da violin/KDE/hexbin'e geç.

**5. Histogramdaki bir sivrilik aslında bir missing value kodu.**
- *Nasıl anlarsın:* 0, −1, 999 ya da 9999'da tek, yüksek bir çubuk.
- *Çözüm:* veri sözlüğüne bak, kodu NaN ile değiştir, sonra yeniden çiz.
- *Örnek:* "gelir" sütununda satırların %12'si tam olarak 0. Bunlar alanı boş bırakan müşteriler; NaN ile değiştirince median 14.000'den 18.500'e çıkıyor.

## Python

```python
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats

rng = np.random.default_rng(0)
arrive = np.where(rng.random(300) < 0.55, rng.normal(8.6, 0.7, 300), rng.normal(13, 0.9, 300))

# Histogram: bin kurallarını karşılaştır
fig, ax = plt.subplots(1, 3, figsize=(12, 3))
for a, b in zip(ax, [4, "sturges", "fd"]):
    a.hist(arrive, bins=b, density=True)
    a.set_title(f"bins={b}")

# Farklı bandwidth'lerle KDE (bw_adjust varsayılanı çarpar)
for bw in [0.2, 1, 3]:
    sns.kdeplot(arrive, bw_adjust=bw, label=f"bw x{bw}", cut=0)
plt.legend()

# ECDF ve percentile okumak
sns.ecdfplot(arrive)
print(np.percentile(arrive, [50, 90]))
print((arrive <= 10).mean())          # 10:00'dan önce gelen müşterilerin payı

# Normal'e karşı QQ plot
stats.probplot(arrive, dist="norm", plot=plt)

# Grupları karşılaştırmak
df = pd.DataFrame({"team": np.repeat(["A", "B"], 70),
                   "score": np.r_[np.where(np.arange(70) % 2, 30, 70) + rng.normal(0, 5.5, 70),
                                  rng.uniform(10, 90, 70)]})
sns.violinplot(data=df, x="score", y="team", inner="quartile")
sns.stripplot(data=df, x="score", y="team", color="k", alpha=0.4, jitter=0.2)
# sns.swarmplot(data=df, x="score", y="team")

# İki örneklem KS test: iki ECDF arasındaki en büyük fark
print(stats.ks_2samp(df.score[df.team == "A"], df.score[df.team == "B"]))
```

## Sık yapılan hatalar

- **Kütüphanenin varsayılan bin sayısına güvenmek.** Varsayılan (çoğu zaman 10 bin) bir tahmindir. Birkaç tane dene.
- **Boyutları farklı grupların count histogramlarını karşılaştırmak.** 10.000 satırlık bir grup, 500 satırlık bir gruptan hep "daha yüksek" görünür. `density=True` kullan (seaborn'da `stat="density"`, `common_norm=False`).
- **KDE'nin y değerini olasılık sanmak.** O bir density'dir: 1'den büyük olabilir (ör. 0 ile 0,1 arasındaki veri). Olasılık, eğrinin altındaki **alandır**.
- **Histogram çana benziyor diye veriye "normal" demek.** Ağır kuyruklar histogramın kenarlarında saklanır. QQ plot'a bak.
- **Küçük örneklemde QQ plot'un son 2-3 noktası için paniğe kapılmak.** Uçlar hep oynar. Genel desene göre karar ver.
- **Grup başına 8 noktayla violin plot kullanmak.** KDE neredeyse hiçbir şeyden yumuşak bir şekil uydurur. Küçük n'de noktaları göster.

## Kendini test et

<details><summary><b>1. 10 bin ile histogramın tek tepesi var. 40 bin ile iki net tepesi var. 200 bin ile (n = 500) tırtıklı. Hangisine inanırsın, nasıl kontrol edersin?</b></summary>

200 binlik hâli gürültü (bin başına ≈ 2,5 nokta). Asıl soru 1 tepe mi 2 tepe mi. 10 bin oversmoothing yapıp iki tepeyi birleştiriyor olabilir. Bin'siz bir bakışla kontrol et: ECDF'te daha düz bir bölümle ayrılmış iki dik bölüm iki tepe demektir; QQ plot'ta ortadaki basamak da aynı anlama gelir. Varsayılan bandwidth'le bir KDE de dene. İki tepe 25, 40 ve 60 bin'de ve ECDF'te ayakta kalıyorsa gerçektir.
</details>

<details><summary><b>2. Teslimat sürelerinin ECDF'inde eğri 28. dakikada 0,5'e, 61. dakikada 0,95'e ulaşıyor. 45. dakikadaki noktanın y'si 0,8. Bunlar ne anlama gelir?</b></summary>

- Median teslimat süresi = 28 dakika (siparişlerin yarısı 28 dakika ya da daha kısa sürede geliyor).
- P95 = 61 dakika (%95'i 61 dakika içinde geliyor; %5'i daha uzun sürüyor).
- Siparişlerin %80'i 45 dakika içinde geliyor, yani %20'si 45 dakikadan uzun sürüyor.

Median (28) ile P95 (61) arasındaki fark uzun bir sağ kuyruğu gösteriyor: distribution sağa çarpık.
</details>

<details><summary><b>3. Bir regression'ın residual'ları, ortası düz ama sağ ucu çizginin çok üstüne çıkan, sol ucu çizginin çok altına inen bir QQ plot veriyor. Bu model için ne anlama gelir, ne yaparsın?</b></summary>

Bu **S şekli**: ağır kuyruklar. Normal'in tahmin ettiğinden daha çok büyük hata var (iki yönde de). Sonuçları: OLS'in MSE loss'una bir avuç büyük residual hâkim olur, ve normal'e dayalı confidence ve prediction interval'lar çok dar çıkar.

Ne yapmalı: en büyük residual'lı satırlara bak (veri hatası mı? eksik bir feature mı? ayrı bir segment mi?); robust bir loss dene (Huber, quantile regression); target'ı dönüştürmeyi düşün (ör. log); interval'ları bootstrap ile ya da ağır kuyruklu bir dağılımla raporla.
</details>

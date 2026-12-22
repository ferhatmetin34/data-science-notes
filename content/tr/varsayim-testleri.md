## Bu konu neden var?

t-test, ANOVA ve linear regression hep küçük harflerle yazılmış şartlarla gelir: "veri yaklaşık **normal** olmalı", "grupların **variance**'ı eşit olmalı", "gözlemler **independent** olmalı". Bu konu o küçük harfleri okumakla ilgili: her varsayım nasıl **kontrol** edilir, hangi kontrole güvenilir, biri bozulunca ne yapılır.

Kısa özet (sayfanın geri kalanı bunu açıklıyor):

1. **Test etmeden önce bak.** Bir histogram ve bir **Q-Q plot**, herhangi bir p-value'dan çok daha fazlasını söyler.
2. **Normality testleri dar bir soruyu cevaplar** ve n'ye çok bağlıdır. Küçük örneklemde gerçek sorunları kaçırır, büyük örneklemde zararsız sapmaları yakalar.
3. **Eşit olmayan variance** ucuza çözülür: Welch (iki grup) ya da Welch's ANOVA (daha çok grup).
4. **Independence** en önemli varsayımdır ama en az kontrol edilen de odur.

> **Gerçek hayatta:** Arabanın kılavuzu "95 oktan benzin, lastik basıncı 2,3 bar" der. Her depodaki benzinin oktanını virgülden sonra üç basamağa kadar ölçmen gerekmez. Ama benzinli arabaya dizel koymak üzereyken bunu fark etmen gerekir. Varsayım kontrolleri de böyledir: her küçük kusuru değil, büyük hataları yakalamak içindir.

## Varsayımlar sade dille

| Varsayım | Gerçekte ne demek | Kimin ihtiyacı var | Gerçek hayat örneği |
|---|---|---|---|
| **Normality** | Ortalamanın **sampling distribution**'ı (ya da regression **residual**'ları) normale yakın. Ham verinin kusursuz bir çan olması gerekmez. | t-test, ANOVA, regression CI'ları | 40 siparişin ortalama teslimat süresi: tek tek teslimatlar çarpık olsa bile 40'ın ortalaması normale yakın davranır (CLT). |
| **Equal variance** (homoscedasticity) | Grupların (ya da x'in her bölgesindeki residual'ların) yayılımı aynı. | Student's t, klasik ANOVA, OLS standard error'ları | Sakin bir şubede bekleme süresi 2 dk oynuyor, kalabalık birinde 9 dk: yayılımlar eşit değil. |
| **Independence** | Bir gözlemi bilmek, başka bir gözlem hakkında bir şey söylemiyor. | Neredeyse her test | Aynı kullanıcıdan gelen 50 tıklama, 50 bağımsız fikir değildir. |

> **Gerçek hayatta:** "Normality" çoğu zaman "verim çan gibi görünmeli" diye yanlış anlaşılır. Grup başına n = 200 olan bir t-test için açıkça çarpık veri bile genelde sorun olmaz, çünkü 200 değerin **ortalaması** neredeyse normaldir. CLT konusunda bunu görmüştük. n = 8 iken ise verinin şekli gerçekten önemlidir.

## Önce bak: Q-Q plot

Histogram, bin genişliğine bağlıdır ve küçük n'de tamamen normal veri için bile pürüzlü görünür. **Q-Q plot** (quantile-quantile plot) daha keskindir. Fikir şu:

1. Veriyi küçükten büyüğe sırala.
2. Sor: "bu veri normal bir dağılımdan gelseydi, 1., 2., …, n. en küçük değerler nerede olurdu?" Bunlar **teorik quantile**'lardır.
3. Gerçek değeri (y) beklenen değere (x) karşı çiz. Veri normalse noktalar **düz bir çizgi** üstünde durur.

<!-- fig:qqbuild -->

Çizgiden her sapmanın tipik bir şekli, her şeklin de kendi hikâyesi var:

| Q-Q şekli | Ne anlama gelir | Tipik gerçek hayat sebebi | Ne yapılır |
|---|---|---|---|
| Düz çizgi | Normale benzer | Ölçüm hatası, boy, sınav puanları | Hiçbir şey |
| Sağ ucu yukarı kıvrılan **muz** | Sağa çarpık (uzun sağ kuyruk) | Gelir, ev fiyatı, süreler, sayfa yüklenme süresi | Log transform ya da median üzerine test / non-parametric |
| Sol ucu aşağı kıvrılan muz | Sola çarpık | Tavanı olan sınav (çok kişi 100'e yakın), emeklilik yaşı | Yansıt ve log al ya da non-parametric |
| **Ters S** (sol uç altta, sağ uç üstte) | İki yanda kalın kuyruk | Hisse getirileri, ani sıçramalı sensör gürültüsü | Robust yöntemler, trimmed mean, bootstrap |
| **S** (uçlar düzleşiyor) | İnce kuyruk | Uniform'a benzer veri, yuvarlanmış ya da sınırlanmış değerler | t-test için genelde zararsız |
| Ortada bir **basamak** | İki grup karışmış (bimodal) | Hafta içi ve hafta sonu trafiği, iki farklı makine | Grupları ayır, sebebi modelle |
| Uçta tek başına kalan birkaç nokta | Outlier | Veri girişi hatası, fraud sıçraması, sensör sıfırlanması | Önce araştır; outlier konusuna bak |

> **Gerçek hayatta:** Bir analist sayfa yüklenme sürelerini çizer ve bir muz görür. Daha hiçbir test yapmadan üç şey bilir: veri sağa çarpık, ortalama yavaş sayfalar yüzünden yukarı çekilecek, log transform ya da median daha dürüst bir hikâye anlatacak.

## Normality testleri

Bütün normality testlerinin hipotezleri aynıdır:

- $H_0$: veri normal bir dağılımdan geliyor.
- $H_1$: gelmiyor.

Farkları, **hangi tür sapmayı daha iyi fark ettikleridir**. Her biri, ne zaman seçileceğine dair bir örnekle:

| Test | Neyi ölçer | Güçlü yanı | Ne zaman kullanılır (örnek) |
|---|---|---|---|
| **Shapiro-Wilk** | Sıralı verinin, normalden beklenen sıralı değerlerle ne kadar iyi hizalandığı (Q-Q çizgisini tek bir sayıya, 0 ile 1 arası $W$'ye indirir) | Küçük ve orta n (3 ile 5.000 arası) için en güçlü genel amaçlı test | t-test öncesi 25 laboratuvar ölçümü |
| **Anderson-Darling** | Verinin CDF'i ile normal CDF arasındaki mesafe, **kuyruklara ekstra ağırlık** vererek | Kalın kuyrukları ve outlier'ları yakalamada iyi | Risk ekibi, normal VaR kullanmadan önce günlük kayıpların normal olup olmadığına bakar (önemli olan kuyruklardır) |
| **Kolmogorov-Smirnov (Lilliefors)** | Verinin CDF'i ile normal CDF arasındaki **en büyük dikey boşluk** | Basit, tamamen belirlenmiş her dağılım için çalışır; kuyruklarda zayıf | Simüle edilen değerlerin bilinen N(0, 1)'e uyup uymadığına bakmak (sabit parametreli KS) |
| **D'Agostino-Pearson / Jarque-Bera** | **Skewness** ve **kurtosis**'i tek bir istatistikte birleştirir | *Neden* başarısız olduğunu söyler (çarpık mı, kalın kuyruklu mu); ekonometride popüler | Bir fiyat modelinin regression residual'larını kontrol etmek |

> **Dikkat (KS):** Düz Kolmogorov-Smirnov testi, ortalama ve SD'yi **önceden** bildiğini varsayar. Bunları aynı veriden tahmin edersen (genelde öyle yaparız) p-value'lar çok büyük çıkar. **Lilliefors** düzeltmesi bunu çözer. Python'da `scipy.stats.kstest(x, 'norm')`, parametre vermezsen N(0, 1) ile karşılaştırır; neredeyse hiçbir zaman istediğin bu değildir.

<!-- sim:qqlab -->

## Çözümlü örnek 1: sayfa yüklenme sürelerinde Shapiro-Wilk

Bir web ekibi 10 sayfa görüntülemesinin yüklenme süresini (saniye) ölçüyor: 2,1; 3,4; 1,9; 5,6; 2,2; 2,8; 3,1; 9,5; 2,6; 3,0. Ortalama 3,62 sn, SD 2,31 sn. Ortalama için t tabanlı bir CI istiyorlar. Normality makul mü?

- **Bak:** Q-Q plot bir muz. Bir görüntüleme 9,5 sn sürmüş, skewness 1,87.
- $H_0$: yüklenme süreleri normal dağılıyor. $H_1$: dağılmıyor.
- **Test istatistiği:** Shapiro-Wilk $W$ = **0,707**. Kusursuz bir çizgi $W$ = 1 verirdi.
- **p-value:** **0,0011**. Anderson-Darling de aynı şeyi söylüyor ($A^2$ = 1,24, %1 kritik değeri 0,94'ün üstünde). Lilliefors da öyle (D = 0,34, p = 0,002).
- **Karar:** 0,0011 < 0,05, $H_0$ reddedilir.
- **Sonuç:** "Yüklenme süreleri açıkça sağa çarpık, bir görüntüleme çok yavaş. Sadece 10 değerle CLT bizi kurtaramaz, ham saniyeler üzerine t-interval yanıltıcı olur."
- **Çözüm:** log al. log(saniye) üzerinde $W$ = 0,862, p = 0,081. Çok daha iyi, ama 9,5 sn'lik görüntüleme hâlâ göze batıyor. Dürüst seçenekler: **median** için bir CI (bootstrap) ya da log ölçeğinde t-interval. Log ölçeğindeki CI geri çevrilince **geometric mean** için bir CI olur. Bir de o tek görüntülemenin neden 9,5 sn sürdüğünü araştır.

> **Gerçek hayatta:** Süreler (yüklenme süresi, telefon görüşmesinin uzunluğu, tamir süresi) neredeyse her zaman sağa çarpıktır: 0'a yakın bir tabanı var ama gerçek bir tavanı yok. Baştan bir muz bekle, log ölçeği ya da median planla.

## Büyük n paradoksu: çok küçük bir p-value neden hiçbir şey ifade etmeyebilir

Normality testi de diğerleri gibi bir hipotez testidir, gücü n ile artar. Gerçek veri ise **hiçbir zaman tam olarak** normal değildir. Bu yüzden:

- **Küçük n (10 ile 20 gibi):** testin gücü düşüktür. Açıkça çarpık veri için bile çoğu zaman "reddedilemedi" der. Üstelik normality'nin en çok önemli olduğu durum tam da budur.
- **Büyük n (binlerce):** test, bir t-test'e zarar veremeyecek kadar küçük sapmaları bile yakalar. 10 df'li t dağılımından n = 5.000 değerle yapılan bir simülasyonda Shapiro-Wilk p ≈ 7 × 10⁻¹⁰ verdi. Skewness 0,03, excess kurtosis 0,7 idi: bu veri üzerinde bir t-test gayet iyi çalışır.

Yani test, ona en az ihtiyaç duyduğun anda en hassastır. Bu yüzden dikkatli analistler **kararı grafiklere ve sapmanın büyüklüğüne** (skewness, kurtosis, outlier'lar) göre verir; testi yardımcı bir ses olarak kullanır. Yukarıdaki laboratuvarda dene: "Neredeyse normal"i seç ve n'yi 30'dan 5.000'e kaydır.

> **Gerçek hayatta:** Mutfak yanarken hiç ötmeyen ama her kızarmış ekmekte çığlık atan bir duman dedektörü pek işe yaramaz. Çok küçük ya da çok büyük n ile yapılan normality testi o dedektördür.

## Equal variance: Levene, Brown-Forsythe ve Bartlett

Üçünün de hipotezleri aynı:

- $H_0$: $\sigma_1^2 = \sigma_2^2 = \dots = \sigma_k^2$ (bütün grupların variance'ı aynı).
- $H_1$: en az bir grubun variance'ı farklı.

| Test | Fikir | Ne zaman | Örnek |
|---|---|---|---|
| **Levene** (mean merkezli) | Her değerin **kendi grup ortalamasına** uzaklığını al, $\lvert x - \bar x_g\rvert$, sonra bu uzaklıklar üzerinde one-way ANOVA yap. Ortalama uzaklık büyükse yayılım büyüktür. | Kabaca simetrik veri | Üç dolum hattının şişe hacimleri |
| **Brown-Forsythe** (median ile Levene) | Aynısı, ama **grup median**'ına uzaklık. Çarpıklığa ve outlier'lara dayanıklı. | Gerçek veride **varsayılan seçim** | Üç şubedeki bekleme süreleri (çarpık, bazı uzun beklemeler) |
| **Bartlett** | Her grubun variance'ının log'unu pooled variance'ın log'u ile karşılaştırır; istatistik chi-square dağılır. | Sadece veri gerçekten normalse: o zaman en güçlüsüdür | Gaussian gürültülü kalibre cihazlar |
| **İki variance için F-test** | $F = s_1^2 / s_2^2$ | İki grup ve gerçekten normal veri; aksi halde çok kırılgan | Ders kitabı alıştırmaları; pratikte Brown-Forsythe'ı tercih et |

<!-- fig:levene -->

## Çözümlü örnek 2: üç şubede bekleme süresi (Brown-Forsythe)

Dakika cinsinden bekleme süreleri:

- Şube 1 (7 müşteri): 12, 15, 11, 9, 14, 13, 10. SD 2,2.
- Şube 2 (7 müşteri): 12, 22, 5, 18, 8, 25, 3. SD 8,6.
- Şube 3 (8 müşteri): 11, 12, 12, 13, 11, 12, 14, 10. SD 1,2.

Müdür ortalama beklemeleri ANOVA ile karşılaştırmak istiyor. Önce: yayılımlar eşit mi?

- $H_0$: üç şubede bekleme süresinin variance'ı eşit. $H_1$: en az biri farklı.
- **Adım 1, median'lar:** 12, 12 ve 12 dakika.
- **Adım 2, median'a uzaklıklar, $|x - \text{median}|$:**
  - Şube 1: 0, 3, 1, 3, 2, 1, 2. Ortalama **1,71**.
  - Şube 2: 0, 10, 7, 6, 4, 13, 9. Ortalama **7,00**.
  - Şube 3: 1, 0, 0, 1, 1, 0, 2, 2. Ortalama **0,88**.
- **Adım 3:** bu uzaklıklar üzerinde one-way ANOVA: $F$ = **12,60**, df = (2, 19). Burada 3 − 1 = 2 ve 22 − 3 = 19.
- **p-value:** **0,0003**. Levene (mean merkezli) F = 17,81, p = 0,00004 veriyor. Bartlett $\chi^2$ = 21,67, p = 0,00002 veriyor.
- **Karar:** $H_0$ reddedilir.
- **Sonuç:** "Şube 2'deki bekleme süreleri diğerlerinden çok daha tahmin edilemez. Klasik ANOVA burada güvenilmez olur, o yüzden eşit variance varsaymayan **Welch's ANOVA** kullanılmalı. Yayılımın kendisi de bir bulgu: şube 2'de müşteri bazen 25 dakika bekliyor."

> **Gerçek hayatta:** İki pizzacı da ortalama 30 dakikada teslim ediyor. Biri hep 28 ile 32 dakika arası, diğeri 10 ile 60 dakika arası herhangi bir sürede. Ortalamalar aynı, deneyim değil. Variance çoğu zaman sadece can sıkıcı bir varsayım değil, işin asıl sorusudur.

## Independence: unutulan varsayım

Normality ve equal variance'ın resmi testleri var ve bütün ilgiyi onlar topluyor. **Independence**'ın bozulması ise genelde çok daha tehlikelidir. Standard error'ları küçültür, yani p-value'lar çok küçük, CI'lar çok dar çıkar. Hiçbir transform da bunu düzeltmez.

| Nerede bozulur | Nasıl fark edilir | Nasıl düzeltilir | Örnek |
|---|---|---|---|
| Birim başına çok satır (kullanıcı, hasta, mağaza) | ID başına satır say; satır sayısını birim sayısıyla karşılaştır | Birim başına topla, ya da cluster-robust SE / mixed model kullan | 300 kullanıcıdan 10.000 tıklama: gerçek n 300'e daha yakın |
| Zaman sırası | Residual'ları zamana göre çiz; **ACF** grafiği; **Durbin-Watson** testi (≈ 2 iyi, 0'a yakın pozitif autocorrelation demek) | Time series modelleri, block bootstrap, HAC (Newey-West) SE | Günlük satış: iyi bir günün ardından genelde yine iyi bir gün gelir |
| Mekân / gruplar | Residual'ları haritada göster; komşuların benzer olup olmadığına bak | Spatial modeller, bölgeye göre cluster | Aynı sokaktaki ev fiyatları |

> **Gerçek hayatta:** Aynı kişiye aynı anket sorusunu 100 kez sormak sana 100 fikir vermez. Bu hatanın gizli halleri (tekrarlı ölçümler, kullanıcı başına oturumlar, her saniye okunan sensör değerleri), "çok anlamlı" bir sonucun tekrarlanamamasının en yaygın sebebidir.

## Bir varsayım bozulunca: alet çantası

Her seçenek, doğru olduğu bir örnekle:

| Seçenek | Neyi düzeltir | Örnek |
|---|---|---|
| **Transform** (log, karekök, Box-Cox, Yeo-Johnson) | Sağa çarpıklığı, çoğu zaman aynı anda eşit olmayan variance'ı da (yayılım ortalamayla büyüdüğünde) | İki bölgeyi karşılaştırmadan önce gelirin log'u |
| **Welch t / Welch ANOVA** | Eşit olmayan variance | Yukarıdaki üç şube |
| **Robust yöntemler** (trimmed mean, Yuen testi, robust regression, HC3 SE) | Kalın kuyruklar, outlier'lar, heteroscedastic regression | İki sektörün ortalama hisse getirilerini karşılaştırmak |
| **Non-parametric testler** (Mann-Whitney, Wilcoxon, Kruskal-Wallis) | Çarpık küçük n ya da ordinal veri | 1 ile 5 arası memnuniyet puanları |
| **Bootstrap** | n çok küçük değilse neredeyse her şey; her istatistik (median, p90) | Latency'nin 90. percentile'ı için CI |
| **Daha iyi bir model** (GLM: Poisson, gamma, logistic) | Verinin bilinen bir non-normal şekli var | Günlük destek talebi sayısı: Poisson regression |
| **Hiçbir şey yapma** | Büyük n ile hafif sapmalar | Grup başına n = 2.000, hafif çarpıklık: CLT sayesinde t-test sorunsuz |

> **Gerçek hayatta:** Doktor, bir tahlil değeri referans aralığının biraz dışında diye tedaviyi bırakmaz. Ne kadar saptığını ve tedaviyi değiştirip değiştirmediğini sorar. Varsayımlarda da aynısını yap: sapma ne kadar büyük ve sonucu değiştiriyor mu?

## ML'de nerede karşına çıkar

| Yer | Varsayım | Neye bakılır |
|---|---|---|
| **Linear regression** | Residual'lar: normale yakın, sabit variance, independent | Residual vs fitted grafiği (huni şekli heteroscedasticity demek), residual'ların Q-Q'su, **Breusch-Pagan** testi |
| **LDA vs QDA** | LDA, sınıflar arasında **eşit covariance matrix** varsayar (çok boyutlu equal variance) | Sınıfların yayılımı farklıysa QDA ya da esnek bir model genelde kazanır (Box's M testi ya da doğrudan validation skorları) |
| **Gaussian Naive Bayes** | Her feature, her sınıfın içinde normal | Feature ve sınıf başına Q-Q; çarpık feature'ları dönüştür |
| **z-score ile anomaly detection** | "3 SD nadirdir" sadece normale benzer veride geçerli | Kalın kuyrukta 3-SD kuralı sürekli alarm verir: robust z (median ve MAD) ya da IQR sınırları kullan |
| **Feature scaling** | Birçok model simetrik feature'larla daha iyi eğitilir | `PowerTransformer` (Yeo-Johnson / Box-Cox), `QuantileTransformer` |
| **Model karşılaştırma** | CV fold skorları **independent değildir** | Corrected resampled t-test (önceki konu) |

## Problemler ve çözümleri

**1. Yöntem normal residual isterken ham veride normality testi yapmak.**
- *Fark et:* biri regression'dan önce ev **fiyatlarının** normal olup olmadığını test ediyor.
- *Çöz:* modeli kur, **residual**'lara bak. Fiyatın büyüklüğe göre regression'ının residual'ları, fiyatlar çarpık olsa bile tamamen normal olabilir.
- *Örnek:* fiyatlar birkaç büyük ev yüzünden çarpık. Büyüklük modele girince çizgi etrafındaki hatalar simetrik olabilir.

**2. Çok küçük n ile "p > 0,05, demek ki normal" demek.**
- *Fark et:* n < 20, grafik muz ya da outlier gösteriyor ama Shapiro-Wilk p = 0,2 diyor.
- *Çöz:* grafiğe inan. Küçük n'de normality gerektirmeyen bir yöntemi tercih et (non-parametric test ya da exact/permutation test).
- *Örnek:* 8 teslimat süresi, biri 60 dakika. Shapiro-Wilk geçebilir ama t-interval yine o tek değerin etkisi altında.

**3. Çok büyük n ile normality'yi reddedip boşuna yöntem değiştirmek.**
- *Fark et:* n binlerce, p çok küçük, ama skewness ve kurtosis küçük, Q-Q plot neredeyse düz.
- *Çöz:* t-test ya da regression ile devam et, effect size'ı raporla. CLT seni korur.
- *Örnek:* yukarıdaki n = 5.000 simülasyonu.

**4. Varsayımı test edip testi seçmek, hepsini aynı veride ("iki aşamalı" test).**
- *Fark et:* "Levene p < 0,05 ise Welch, değilse Student" gibi bir akış.
- *Çöz:* ilk testin hataları ikinciye sızar ve hata oranlarını bozar. **Her zaman Welch kullan**: variance'lar eşitken neredeyse hiçbir şey kaybettirmez.

**5. Heteroscedastic regression'da sıradan standard error kullanmak.**
- *Fark et:* residual vs fitted grafiği bir **huni**; Breusch-Pagan p < 0,05.
- *Çöz:* robust (HC3) standard error kullan, log(y) modelle ya da weighted least squares kullan.
- *Örnek:* gelire karşı harcama. Zengin müşterilerin harcaması çok daha fazla oynar, OLS SE'leri onlar için fazla iyimserdir.

## Python

```python
import numpy as np
from scipy import stats
import statsmodels.api as sm
from statsmodels.stats.diagnostic import lilliefors, het_breuschpagan
import matplotlib.pyplot as plt

x = np.array([2.1, 3.4, 1.9, 5.6, 2.2, 2.8, 3.1, 9.5, 2.6, 3.0])

# Önce bak
sm.qqplot(x, line='s'); plt.show()                 # 's' = verinin mean ve SD'sinden geçen çizgi
print(stats.skew(x), stats.kurtosis(x))            # 1.87, 2.30 (excess)

# Normality testleri
print(stats.shapiro(x))                            # W = 0.707, p = 0.0011
print(stats.anderson(x, dist='norm'))              # A2 = 1.24, kritik değerlerle karşılaştır
print(lilliefors(x, dist='norm'))                  # mean/SD tahmin edilmiş KS
print(stats.shapiro(np.log(x)))                    # log sonrası: p = 0.081

# Equal variance
b1 = [12, 15, 11, 9, 14, 13, 10]
b2 = [12, 22, 5, 18, 8, 25, 3]
b3 = [11, 12, 12, 13, 11, 12, 14, 10]
print(stats.levene(b1, b2, b3, center='median'))   # Brown-Forsythe: F = 12.60, p = 0.0003
print(stats.levene(b1, b2, b3, center='mean'))     # Levene:         F = 17.81
print(stats.bartlett(b1, b2, b3))                  # Bartlett:  chi2 = 21.67

# Regression residual'ları: heteroscedasticity ve independence
rng = np.random.default_rng(0)
inc = rng.uniform(20, 200, 300)
spend = 0.3 * inc + rng.normal(0, 0.05 * inc)      # yayılım gelirle büyüyor
X = sm.add_constant(inc)
fit = sm.OLS(spend, X).fit()
print(het_breuschpagan(fit.resid, X))              # küçük p: heteroscedastic
print(sm.stats.durbin_watson(fit.resid))           # 2 civarı: autocorrelation yok
robust = sm.OLS(spend, X).fit(cov_type='HC3')      # robust standard error
```

## Sık yapılan hatalar

- Residual'lar ya da sampling distribution yerine **ham sonuç değişkeninin normality'sini test etmek**.
- Küçük n'de **"anlamlı değil"i "normal" diye okumak**.
- Grafik neredeyse düz bir çizgiyken **n = 10.000'de çok küçük bir p-value'ya panik yapmak**.
- **Standartlaştırılmamış veride `kstest(x, 'norm')` kullanmak**: N(0, 1) ile karşılaştırır.
- **Student ile Welch arasında Levene testiyle seçim yapmak.** Doğrudan Welch kullan.
- Tek bir ünlü testi yok diye **independence'ı görmezden gelmek**.

## Kendini test et

<details><summary><b>1. 3.000 müşterinin yaşı var ve Shapiro-Wilk p = 0,0001 veriyor. Q-Q plot neredeyse düz, iki uçta hafif düzleşme var. İki müşteri segmentinin ortalama yaşını t-test ile karşılaştırabilir misin?</b></summary>

Evet. Binlerce değerle test çok küçük sapmaları bile yakalar. Hafif ince kuyruklar (yaş sınırlıdır) burada önemli değil, büyük grupların ortalamaları CLT sayesinde normale çok yakındır. Welch's t-test kullan ve farkı yıl cinsinden bir CI ile raporla.
</details>

<details><summary><b>2. Bir Q-Q plot'ta ortada belirgin bir basamak var: alt yarı çizginin altında, üst yarı üstünde, arada bir sıçrama. Ne yaparsın?</b></summary>

Veri büyük ihtimalle iki grubun karışımı (bimodal). Örneğin sipariş tutarları iki farklı müşteri tipinden, süreler iki farklı sunucudan geliyor. Bunu transform ile yok etmeye çalışma. Grupları ayıran değişkeni bul ve onları ayrı analiz et, ya da o değişkeni modele ekle.
</details>

<details><summary><b>3. Grup başına n = 6 olan iki grup için Levene p = 0,30 veriyor, bu yüzden bir arkadaşın Student's t kullanıyor. Bu mantıkta ne yanlış?</b></summary>

İki şey. n = 6 iken Levene'in gücü çok düşüktür, yani "reddedilemedi" eşit variance hakkında neredeyse hiçbir şey söylemez. Ayrıca ikinci testi birinci testin sonucuna göre seçmek hata oranlarını bozar. Welch's t, variance'lar eşit olsa da olmasa da çalışır ve neredeyse hiç güç kaybettirmez. Bu yüzden daha güvenli varsayılan seçimdir.
</details>

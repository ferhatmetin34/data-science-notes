## Neden bu konu?

Şimdiye kadarki formüller (SE = s/√n, t interval'lar, proportion formülü) birkaç "uysal" istatistik için çalışır. Ama gerçek sorular çoğu zaman **median** teslimat süresi, **P95 latency**, iki mean'in **oranı**, bir modelin **AUC**'si ya da **F1**'i, iki grup arasındaki **median farkı** hakkındadır. Bunların standard error'ları için basit bir formül yoktur.

**Bootstrap** evrensel cevaptır: sampling distribution'ı matematikle türetmek yerine, zaten elinde olan veriyi yeniden örnekleyerek onu **simüle et**. **Permutation test** de hypothesis testing için kardeşidir: etiketleri karıştırarak "etki yok" dünyasını simüle eder. İkisi de bir bilgisayar ister ve neredeyse hiç varsayım gerektirmez.

> **Gerçek hayatta:** Bir bahçedeki elmaların ortalama ağırlığının ne kadar değişebileceğini bilmek istiyorsun, ama sadece 50 elmalık bir sepet toplayabiliyorsun. Bootstrap şunu der: sepetini bir mini bahçe gibi düşün. **Kendi sepetinden** 50 elma seç, yerine koyarak (her elmayı tarttıktan sonra geri koy), ortalamayı hesapla ve 10.000 kez tekrarla. Bu ortalamaların ne kadar oynadığı, gerçek yeni bir sepetin ortalamasının ne kadar oynayacağının iyi bir tahminidir.

## Dört adımda fikir

1. Elinde n büyüklüğünde tek bir örneklem var.
2. Bir **bootstrap sample** çek: ondan **yerine koyarak** n değer. Bazı değerler iki ya da daha fazla kez gelir, bazıları hiç gelmez (ortalamada orijinal satırların yaklaşık %63'ü en az bir kez gelir).
3. İstatistiğini onun üzerinde hesapla (mean, median, AUC, ne istersen).
4. B kez tekrarla (1.000–10.000). B değer **bootstrap distribution**'ı oluşturur.

- Standard deviation'ı **bootstrap SE**'dir.
- 2,5. ve 97,5. percentile'lar **%95 percentile confidence interval** verir.

Bu neden çalışıyor? Population hakkında elimizdeki en iyi resim örneklemin kendisi. Örneklemden yeniden örneklemek, population'dan örneklemeyi taklit eder. Bootstrap yeni bilgi yaratmaz; elindeki bilginin ne kadar belirsizlik içerdiğini ortaya çıkarır.

<!-- sim:bootlab -->

**Çözümlü örnek.** 10 günün destek talebi sayısı: 12, 15, 9, 22, 17, 14, 30, 11, 16, 13. Mean = 15,9.

**Elle birkaç resample.** Bu 10 değerden, yerine koyarak 10'ar değer çekelim. Her çekilişte bazı günler iki kez gelir, bazıları hiç gelmez:

| Resample | Çekilen 10 değer (sıralı) | Hiç gelmeyen değerler | Mean | Median |
|---|---|---|---|---|
| 1 | 9, 11, 12, 13, 14, 16, 16, 22, 30, 30 | 15, 17 | 17,3 | 15 |
| 2 | 9, 11, 12, 13, 15, 15, 16, 16, 17, 17 | 14, 22, 30 | 14,1 | 15 |
| 3 | 9, 9, 11, 13, 14, 16, 17, 17, 22, 22 | 12, 15, 30 | 15,0 | 15 |
| 4 | 11, 11, 13, 13, 14, 14, 14, 16, 22, 30 | 9, 12, 15, 17 | 15,8 | 14 |
| 5 | 9, 12, 12, 15, 15, 16, 16, 17, 17, 30 | 11, 13, 14, 22 | 15,9 | 15,5 |

Beş mean 14,1 ile 17,3 arasında oynuyor ve standart sapmaları 1,19. Bu oynama, "başka 10 gün gözleseydik ortalama ne kadar değişirdi?" sorusunun kaba bir cevabıdır. En çok oynatan değer 30: iki kez gelen 1. resample'da mean 17,3'e çıkıyor, hiç gelmeyen 2.'de 14,1'e iniyor.

Beş tekrar çok az. Aynı işi 10.000 kez yapıp 10.000 mean'i sıralarsak, standart sapmaları **bootstrap SE**'yi (≈ 1,83) verir. Sıralı listede 250'nci değer (%2,5) ile 9.750'nci değer (%97,5) arasında kalan bölge de **%95 percentile interval**'dır. Sonuç aşağıdaki tabloda:

| Yöntem | SE | %95 aralık |
|---|---|---|
| Formül + t ($s/\sqrt{n}$, $t^{*}_9$ = 2,262) | 1,93 | [11,5 ; 20,3] |
| Bootstrap, percentile (10.000 resample) | ≈ 1,83 | ≈ [12,8 ; 19,9] |
| **Median** (14,5) için bootstrap | ≈ 1,66 | ≈ [12 ; 19] |

Mean için ikisi kabaca uyuşuyor (n = 10'da bootstrap biraz fazla dar, bilinen bir zayıflığı). Median için ise cevap verebilen tek yöntem bootstrap.

> **Gerçek hayatta:** Bir platform ekibi dünkü 2.000 istekten "P95 latency = 420 ms" raporluyor. Bugünkü 455 ms bir gerileme mi? Dünkü istekleri bootstrap etmek P95 için diyelim [395 ; 450] ms'lik bir %95 CI veriyor. 455 hemen dışarıda: bakmaya değer, ama henüz yangın değil.

## Bootstrap interval türleri

| Interval | Nasıl | Notlar |
|---|---|---|
| **Percentile** | Bootstrap değerlerinin 2,5. ve 97,5. percentile'ları | Basit, olağan varsayılan |
| **Basic (reverse percentile)** | $2\hat\theta - q_{97,5}$, $2\hat\theta - q_{2,5}$ | Bir miktar bias düzeltir, mantıklı aralıkların dışına taşabilir |
| **Normal** | $\hat\theta \pm 1,96 \times SE_{boot}$ | Bootstrap dağılımı normal görünüyorsa yeterli |
| **BCa** (bias-corrected and accelerated) | Percentile'ları bias ve skew için ayarlar | En iyi genel seçim; `scipy.stats.bootstrap` varsayılan olarak bunu kullanır |

## Gerçek veri için varyantlar

| Veri | Bootstrap | Neden |
|---|---|---|
| Bağımsız satırlar | Sıradan (satır) bootstrap | Temel versiyon |
| Kullanıcı / mağaza / hasta başına çok satır | **Cluster bootstrap**: cluster'ları bütün olarak yeniden örnekle | Bir cluster içindeki satırlar koreledir; satırları yeniden örneklemek belirsizliği olduğundan küçük gösterir |
| Time series | **Block bootstrap**: ardışık günlerden oluşan blokları yeniden örnekle | Autocorrelation'ı korur |
| Bir modelin test set metriği | Test satırlarını yeniden örnekle, metriği yeniden hesapla (yeniden eğitim yok) | Bu model verildiğinde metriğin belirsizliği |
| Aynı test set'te iki model | Her turda satırları **bir kez** yeniden örnekle ve iki metriği de aynı resample'da hesapla (**paired**) | Paired fark çok daha hassastır |
| Regression | (x, y) çiftlerini ya da residual'ları yeniden örnekle | Çiftler heteroscedasticity'ye karşı daha robust'tır |

## Permutation test: "etki yok"u simüle etmek

<!-- fig:permtest -->

Bootstrap belirsizliği tahmin eder. **Permutation test** ise bir hipotezi test eder: işlemin hiçbir etkisi olmasaydı grup etiketleri keyfi olurdu, yani onları karıştırmak bir şey değiştirmemeli.

**Çözümlü örnek.** Ödeme sayfasında geçen süre (saniye):
- Eski tasarım: 48, 52, 61, 45, 58, 66, 50, 55 (mean 54,38)
- Yeni tasarım: 41, 47, 39, 52, 44, 49, 38, 46 (mean 44,50)

- $H_0$: tasarımın süreye hiçbir etkisi yok; iki grup aynı dağılımdan geliyor. Sembollerle: $F_{eski} = F_{yeni}$.
- $H_1$: tasarım süreyi değiştiriyor. $F_{eski} \ne F_{yeni}$ (mean farkına bakıyoruz).
- Test statistic: $\bar x_{eski} - \bar x_{yeni}$ = **9,875 saniye**.
- $H_0$ altında 16 sayıyı 8'erli iki gruba bölmenin her yolu eşit olasıdır: $\binom{16}{8}$ = 12.870 bölünme. Bunların sadece 88'inde fark en az bu kadar uç (±9,875).
- p-value = 88 / 12.870 = **0,0068**. (Welch/Student t-test 0,0058 veriyor: benzer, çünkü bu veri uysal.)
- Karar: 0,0068 < 0,05, $H_0$ reddedilir.
- Sonuç: "Kullanıcılar ödemeyi yeni tasarımla yaklaşık 10 saniye daha hızlı bitiriyor; tasarımın hiçbir etkisi olmasaydı bu kadar büyük bir fark şans eseri neredeyse hiç ortaya çıkmazdı."

Daha büyük gruplarda her bölünmeyi listeleyemezsin, bunun yerine 10.000 kez rastgele karıştırırsın: aynı fikir, yaklaşık p-value.

| | Bootstrap | Permutation test |
|---|---|---|
| Soru | Tahminim ne kadar belirsiz? | Bu fark sadece şans olabilir mi? |
| Yeniden örnekleme | Örneklem içinde, yerine koyarak | Yerine koymadan, etiketleri gruplar arasında karıştırarak |
| Çıktı | SE, confidence interval | p-value |
| Simüle ettiği | Çalışmayı tekrarlamak | $H_0$'ın doğru olduğu bir dünya |

## ML'de nerede karşımıza çıkar

| Yer | Nasıl |
|---|---|
| **Bagging ve random forest** | Her ağaç bir bootstrap sample üzerinde eğitilir ("bootstrap aggregating") |
| **Out-of-bag (OOB) error** | Bir ağacın görmediği ~%37'lik satırlar onun validation set'i olur |
| AUC, F1, precision@k için confidence interval | Test satırlarını bootstrap et |
| İki modeli karşılaştırmak | Metrik farkının paired bootstrap'i ya da paired tahminler üzerinde permutation test |
| **Permutation feature importance** | Bir feature'ın sütununu karıştır ve skorun ne kadar düştüğünü ölç: aynı karıştırma fikri |
| Ciro, median, oran üzerine A/B test | Formül olmayan yerlerde bootstrap CI |
| Herhangi bir pipeline için belirsizlik | "Her şeyi bootstrap et": yeniden örnekle, yeniden fit et, tahmin et (pahalı ama dürüst) |

## Problemler ve nasıl çözülür

**1. Çok küçük örneklemler.**
- *Tespit:* n yaklaşık 15–20'nin altında; az sayıda farklı değeri olan "dişli" bir bootstrap histogramı.
- *Çözüm:* bootstrap hiç görmediği kuyrukları uyduramaz. Varsayımlar tutuyorsa exact yöntemler ya da t interval'lar, BCa interval'lar kullan ya da daha çok veri topla. Aralığın yaklaşık olduğunu raporla.
- *Örnek:* 10 talep sayısıyla percentile aralık [12,8 ; 19,9], t aralığından [11,5 ; 20,3] daha dar; n = 10'da t aralığı daha güvenilir.

**2. Uç istatistikler (max, min, uç percentile'lar).**
- *Tespit:* istatistik 1–2 gözleme bağlı (max, n = 200 ile P99).
- *Çözüm:* bootstrap max için başarısız olur: bir resample örneklem maksimumunu asla aşamaz. Daha çok veri, daha az uç bir percentile ya da extreme value theory kullan.

**3. Bağımlı satırlar.**
- *Tespit:* tekrar eden kullanıcılar, session'lar, mağazalar; time series.
- *Çözüm:* cluster ya da block bootstrap. Daha geniş aralıklar bekle.

**4. Bir modelleme pipeline'ını bootstrap ederken data leakage.**
- *Tespit:* preprocessing (scaling, feature selection, target encoding) yeniden örneklemeden önce bütün veri üzerinde fit edilmiş.
- *Çözüm:* bütün pipeline'ı bootstrap döngüsünün içine koy (her resample'da her şeyi yeniden fit et).

**5. Çok az resample.**
- *Tespit:* başka bir seed ile tekrar çalıştırınca aralık gözle görülür şekilde değişiyor.
- *Çözüm:* SE için B = 1.000 yeterli; %95 aralıklar ve küçük p-value'lar için 10.000+ kullan.

**6. Null "exchangeable" değilken permutation test.**
- *Tespit:* grupların yayılımları çok farklı ya da veri paired/cluster'lı, ama etiketler serbestçe karıştırılıyor.
- *Çözüm:* paired veride karıştırmak yerine çiftlerin içinde işaret çevir; strata/cluster içinde karıştır; test'in sadece "aynı mean"i değil "aynı dağılım"ı kontrol ettiğini unutma.

## Python

```python
import numpy as np
from scipy import stats

x = np.array([12, 15, 9, 22, 17, 14, 30, 11, 16, 13])

# Elle: median için percentile bootstrap
rng = np.random.default_rng(42)
boot = np.median(rng.choice(x, size=(10_000, len(x)), replace=True), axis=1)
print(boot.std(ddof=1), np.percentile(boot, [2.5, 97.5]))

# scipy: varsayılan olarak BCa interval
res = stats.bootstrap((x,), np.median, n_resamples=10_000, random_state=0)
print(res.confidence_interval, res.standard_error)

# Mean farkı için permutation test
old = np.array([48, 52, 61, 45, 58, 66, 50, 55])
new = np.array([41, 47, 39, 52, 44, 49, 38, 46])
diff = lambda a, b, axis: np.mean(a, axis=axis) - np.mean(b, axis=axis)
pt = stats.permutation_test((old, new), diff, n_resamples=np.inf,   # np.inf -> exact, bütün bölünmeler
                            alternative="two-sided")
print(pt.statistic, pt.pvalue)                                       # 9.875, ~0.0068

# Paired bootstrap: aynı test set'te B modelinin AUC'si gerçekten A'nınkinden yüksek mi?
from sklearn.metrics import roc_auc_score
def paired_auc_diff(y, pa, pb, B=2000, seed=0):
    r = np.random.default_rng(seed); n = len(y); d = []
    for _ in range(B):
        i = r.integers(0, n, n)
        if y[i].min() == y[i].max():
            continue                      # tek sınıflı bir resample'ın AUC'si olmaz
        d.append(roc_auc_score(y[i], pb[i]) - roc_auc_score(y[i], pa[i]))
    return np.percentile(d, [2.5, 97.5])
```

## Sık yapılan hatalar

- **Bootstrap'in bilgi yarattığını sanmak.** Sadece örnekleminde zaten olan belirsizliği gösterir.
- **Birim kullanıcı, mağaza ya da gün iken satırları yeniden örneklemek.**
- **"Yerine koyarak"ı unutmak** (yerine koymadan, aynı örneklemi karışık sırayla elde edersin).
- **Küçük bir örneklemden maximum ya da P99'u bootstrap etmek.**
- **Preprocessing'i bootstrap döngüsünün dışında fit etmek.**
- **İki modeli, farkın paired bootstrap'i yerine ayrı ayrı bootstrap aralıklarıyla karşılaştırmak.**

## Kendini test et

<details><summary><b>1. Bir bootstrap sample neden yerine koyarak çekilmeli ve neden orijinalle aynı n büyüklüğünde olmalı?</b></summary>

Yerine koymadan, n değerden n büyüklüğünde bir çekim sadece orijinal örneklemin yeniden sıralanmış hâlidir: her istatistik aynı çıkar ve ölçülecek bir değişkenlik kalmaz. Yerine koyarak çekince her resample, population'dan yeni bir çekim gibi, biraz farklı bir "olası örneklem" olur. Aynı n çünkü SE n'e bağlıdır: daha küçük bir resample belirsizliği abartır, daha büyüğü küçümser.
</details>

<details><summary><b>2. Bir random forest 500 ağaç kullanıyor. Her ağaç için satırların yaklaşık ne kadarı "out of bag"dir ve bu ne işe yarar?</b></summary>

Belirli bir satırın n çekimde, yerine koyarak, hiç seçilmeme olasılığı $(1 - 1/n)^n \approx e^{-1} \approx 0,37$'dir. Yani her ağaç satırların yaklaşık **%37**'sini görmez. Her satırı sadece onu görmemiş ağaçlarla tahmin etmek OOB error'ı verir: ayrı bir hold-out set olmadan neredeyse bedava bir validation tahmini.
</details>

<details><summary><b>3. On kullanıcı uygulamanın hem eski hem yeni versiyonunu denedi (paired veri). Bir permutation test'te 20 süreyi neden gruplar arasında serbestçe karıştırmamalısın, onun yerine ne yaparsın?</b></summary>

$H_0$ altında versiyon etiketleri kullanıcılar arasında değil, **her kullanıcının içinde** değiştirilebilirdir: 3. kullanıcının iki süresi birbirine aittir. Kullanıcılar arasında karıştırmak eşleşmeyi bozar ve kullanıcıdan kullanıcıya değişimi gürültüye ekler, bu da test'i çok zayıflatır. Bunun yerine her kullanıcının farkını (yeni − eski) hesapla ve $H_0$ altında her farkın işaretini rastgele çevir ($2^{10}$ = 1.024 olasılık); gözlenen ortalama farkı bu dağılımla karşılaştır.
</details>

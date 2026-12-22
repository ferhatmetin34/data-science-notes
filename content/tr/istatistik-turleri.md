## Neden bu konu?

"İstatistik" tek bir şey değildir. İki farklı ayrım, bu sitedeki istatistik konularının neredeyse hepsine yön verir:

1. **Descriptive ve inferential:** Elindeki veriyi mi anlatıyorsun, yoksa görmediğin bir bütün hakkında mı konuşuyorsun?
2. **Frequentist ve Bayesian:** "Olasılık" kelimesi ne anlama geliyor? Uzun vadede bir sıklık mı, yoksa bir inanç derecesi mi?

Bu iki ayrımı baştan anlamak, ileride confidence interval, p-value, posterior gibi kavramlarla karşılaştığında "bu hangi dünyanın kavramı?" sorusunu cevaplamanı sağlar.

## Descriptive ve inferential statistics

**Descriptive statistics** elindeki veriyi özetler: ortalama, median, standard deviation, grafikler. Söylediği her şey **o veri için** doğrudur; tahmin yoktur, belirsizlik yoktur.

**Inferential statistics** elindeki veriden (bir **sample**) daha büyük bir bütün (bir **population**) hakkında sonuç çıkarır. Burada belirsizlik vardır: başka bir sample alsaydın sonuç biraz farklı çıkardı. Bu yüzden inferential statistics her sonucun yanına "ne kadar emin olduğunu" ekler.

| | Descriptive | Inferential |
|---|---|---|
| Soru | Bu veride ne var? | Bu veriden bütün hakkında ne söyleyebiliriz? |
| Örnek | "Bu sınıfın not ortalaması 72" | "Türkiye'deki bütün 10. sınıfların ortalaması 68 ile 74 arasında" |
| Araçlar | Ortalama, yüzdeler, histogram, boxplot | Confidence interval, hypothesis test, regression katsayıları |
| Belirsizlik | Yok | Merkezde |

> **Gerçek hayatta:** Çorba pişiren biri bir kaşık tadar ve "tuzu az" der. Kaşıktaki çorbanın tadını anlatmak descriptive'dir. O bir kaşıktan bütün tencere hakkında karar vermek inferential'dır. Bunun işe yaraması için çorbanın iyi karıştırılmış olması gerekir: istatistikte buna **random sampling** denir. Tencerenin sadece üstünden tadarsan (dipte tuz birikmişse) yanılırsın: **sampling bias**.

## Olasılık ne demek? İki felsefe

Aynı formüller iki farklı anlamla kullanılır:

**Frequentist bakış:** Olasılık, bir olayın **çok sayıda tekrarda** ne sıklıkta gerçekleştiğidir. "Yazı gelme olasılığı 0,5" demek, parayı milyon kez atarsan yaklaşık yarısının yazı geleceği demektir. Bilinmeyen parametre (paranın gerçek yazı olasılığı $p$) **sabit bir sayıdır**; onun hakkında "olasılık" konuşulmaz. Olasılık sadece verinin nasıl değişeceği hakkındadır.

**Bayesian bakış:** Olasılık bir **inanç derecesidir**. Tekrarlanamayan olaylar hakkında da konuşabilirsin: "yarın yağmur yağma olasılığı %70", "bu hastanın hasta olma olasılığı %15". Bilinmeyen parametre de belirsiz olduğu için onun hakkında bir olasılık dağılımı kurulur. Veri gelmeden önceki inanç **prior**, veriden sonraki güncellenmiş inanç **posterior**'dur:

$$\underbrace{P(\theta \mid \text{veri})}_{\text{posterior}} \propto \underbrace{P(\text{veri} \mid \theta)}_{\text{likelihood}} \times \underbrace{P(\theta)}_{\text{prior}}$$

- $\theta$: bilinmeyen parametre, yani öğrenmek istediğimiz sayı (ör. bir hastalığın yaygınlığı).
- $P(\theta)$, **prior**: veriyi görmeden önce $\theta$ hakkındaki inancımız.
- $P(\text{veri} \mid \theta)$, **likelihood**: $\theta$ belli bir değerdeyse elimizdeki veriyi görme olasılığı.
- $P(\theta \mid \text{veri})$, **posterior**: veriyi gördükten sonra güncellenmiş inancımız.
- $\propto$: "orantılıdır". Sağ taraf hesaplanır, sonra toplamı 1 olacak şekilde ölçeklenir.

> **Gerçek hayatta:** Bir hava durumu sunucusu "yarın %70 yağmur" diyor. Frequentist yorum: "bugüne benzeyen günlerin %70'inde ertesi gün yağmur yağdı." Bayesian yorum: "elimizdeki bütün bilgiye göre yağmura %70 güveniyoruz." Pratikte ikisi de aynı sayıya varabilir; fark, sayının **ne anlama geldiğindedir**.

## Aynı para, iki bakış

Bir arkadaşın parayı 10 kez attı, 8 kez yazı geldi. Para hileli mi?

**Frequentist cevap:**

- Tahmin: $\hat p = 8/10 = 0{,}8$.
- 95% confidence interval (Wilson): yaklaşık [0,49; 0,94].
- Hypothesis test. $H_0$: para adil ($p = 0{,}5$). $H_1$: para adil değil ($p \neq 0{,}5$). Adil bir parada 10 atışta 8 ya da daha uç (0, 1, 2, 8, 9, 10 yazı) gelme olasılığı **p-value = 0,109**.
- Karar: $0{,}109 > 0{,}05$, $H_0$ reddedilemez. "Paranın hileli olduğuna dair yeterli kanıt yok." Dikkat: bu "para adil" demek değildir.

**Bayesian cevap** (prior: "paraların çoğu adildir", Beta(20, 20)):

- Posterior: Beta(20 + 8, 20 + 2) = Beta(28, 22).
- Posterior ortalaması 0,56; 95% credible interval [0,42; 0,69].
- $P(p > 0{,}5 \mid \text{veri}) \approx$ **%80**.
- Yorum: "Paranın yazıya biraz eğilimli olması olasılığı %80, ama 8/10 tek başına bizi 'bu para çok hileli' demeye ikna etmiyor; çünkü paraların çoğunun adil olduğuna inanıyorduk."

Aynı veri, flat prior ile (Beta(1, 1)): posterior Beta(9, 3), ortalama 0,75, $P(p > 0{,}5) \approx$ %97. Prior ne kadar zayıfsa sonuç o kadar veriye yakın çıkar.

Aşağıda bunu kendin dene. Atış sayısını artır: 100 atışta 80 yazı geldiğinde hem p-value hem posterior aynı yönü, çok net biçimde gösterir.

<!-- sim:twolens -->

## Bir klinikte: Bayes teoreminin gücü

Nadir bir hastalık nüfusun %1'inde var. Test hastaların %90'ını yakalıyor (sensitivity), sağlıklıların %5'inde yanlışlıkla pozitif çıkıyor (false positive rate). Testin pozitif çıktı. Hasta olma olasılığın nedir?

Çoğu kişi "%90" der. Bayes teoremiyle hesaplayalım (10.000 kişi düşün):

- 100 hasta: 90'ı pozitif (TP).
- 9.900 sağlıklı: 495'i pozitif (FP).
- Toplam pozitif: 585. Bunların hasta olanı: 90.

$$P(\text{hasta} \mid +) = \frac{90}{585} \approx \mathbf{\%15{,}4}$$

Prior (hastalığın nadirliği, %1) sonucu büyük ölçüde belirliyor. Bu, Bayesian düşüncenin en sağlam ve tartışmasız kullanımıdır: hem frequentist hem Bayesian istatistikçi bu hesabı aynı şekilde yapar, çünkü buradaki prior gerçek bir sıklıktır.

> **Gerçek hayatta:** Havalimanında bir alarm çalıyor. Alarmın yanlış çalma ihtimali düşük görünse bile, gerçek tehdit çok nadir olduğu için alarmların ezici çoğunluğu yanlış alarmdır. Doktorlar pozitif bir tarama testinden sonra hemen tanı koymaz, ikinci bir test ister: posterior yeni prior olur.

## Bir A/B testinde: iki farklı cümle

Eski sayfa (A): 1.000 ziyaretçi, 100 satış (%10). Yeni sayfa (B): 1.000 ziyaretçi, 120 satış (%12).

**Frequentist:** $H_0$: iki sayfanın dönüşüm oranı eşit ($p_A = p_B$). $H_1$: eşit değil ($p_A \neq p_B$). İki oran z-testi: $z = 1{,}43$, **p-value = 0,153**. 0,05'ten büyük: "farkın gerçek olduğunu söyleyecek kadar kanıt yok."

**Bayesian (flat prior):** Posterior'lar Beta(101, 901) ve Beta(121, 881). **$P(p_B > p_A \mid \text{veri}) \approx \%92$**. Farkın 95% credible interval'ı yaklaşık [−0,7; +4,7] puan.

Bir yönetici için ikinci cümle ("B'nin daha iyi olma olasılığı %92") çoğu zaman daha anlaşılırdır. Ama iki yaklaşım aynı veriye bakıyor ve aynı belirsizliği görüyor: fark henüz kesin değil.

## Confidence interval ve credible interval

| | Confidence interval (frequentist) | Credible interval (Bayesian) |
|---|---|---|
| Ne söyler? | Bu yöntemi çok kez tekrarlasan, aralıkların %95'i gerçek değeri içerir | Elimdeki bilgiyle, gerçek değerin bu aralıkta olma olasılığı %95 |
| Rastgele olan | Aralık (veriye bağlı) | Parametre (inanç olarak) |
| Prior gerekir mi? | Hayır | Evet |

İnsanların confidence interval'a yüklediği anlam ("%95 olasılıkla bu aralıkta") aslında credible interval'ın anlamıdır.

## İki yaklaşım ne zaman parlar?

| Frequentist | Bayesian |
|---|---|
| Düzenleyici kurumların istediği standart testler (ilaç onayı gibi) | Az veri, ama güçlü bir önceki bilgi var |
| Çok büyük veri, prior'a gerek yok | Belirsizliği bir olasılık olarak raporlamak isteniyor ("B'nin daha iyi olma olasılığı") |
| Hesaplaması hızlı, alışılmış araçlar | Hiyerarşik yapı (çok sayıda mağaza, okul, hasta grubu) |
| "Prior'u kim seçti?" tartışmasından kaçınmak | Karar analizi: beklenen kazanç ya da kayıp hesapları |

Veri büyüdükçe iki yaklaşımın sonuçları birbirine yaklaşır. Pratik bir data scientist ikisini de bir araç kutusundaki iki alet gibi kullanır.

## Bu sitede nerede?

- **Descriptive statistics ve EDA** bölümü: descriptive dünyası.
- **Inferential statistics** ve **Hypothesis testing** bölümleri: çoğunlukla frequentist (confidence interval, p-value, testler), artı Bayesian inference konusu.
- **Probability** bölümündeki Bayes teoremi ve "Frequentist vs Bayesian" konusu: prior'dan posterior'a.
- **Advanced ML**'deki Bayesian ML: MCMC, variational inference, Gaussian process.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Descriptive bir sonucu inferential gibi sunmak.**
"Anketimize katılanların %70'i ürünü beğendi, demek ki müşterilerin %70'i beğeniyor." Anketi sadece memnun müşteriler doldurmuş olabilir.
- *Fark etme:* sample'ın nasıl seçildiği belli değil; gönüllü katılım; belirsizlik aralığı verilmemiş.
- *Çözüm:* random sampling, katılmayanların analizi, ağırlıklandırma; sonucu bir confidence interval ile ver.

**2. Confidence interval'ı ya da p-value'yu Bayesian gibi yorumlamak.**
"p = 0,03, yani $H_0$'ın doğru olma olasılığı %3." Yanlış.
- *Fark etme:* cümlede "hipotezin doğru olma olasılığı" ya da "parametrenin bu aralıkta olma olasılığı" geçiyor.
- *Çözüm:* doğru cümleyi kullan ("$H_0$ doğru olsaydı bu kadar uç bir sonuç görme olasılığı %3"); o soruyu gerçekten soruyorsan Bayesian bir analiz yap.

**3. Az veride prior'un sonucu domine etmesi.**
- *Fark etme:* prior'u biraz değiştirince sonuç tamamen değişiyor.
- *Çözüm:* **prior sensitivity analysis**: birkaç makul prior ile sonucu raporla; prior'u gerekçelendir (geçmiş veriler, uzman görüşü); daha fazla veri topla.

**4. Base rate'i (prior'u) yok saymak.**
Klinik örneğindeki gibi, nadir olaylarda pozitif bir sonucu "neredeyse kesin" sanmak.
- *Fark etme:* olay nadir ve test "çok doğru" deniyor.
- *Çözüm:* 10.000 kişilik bir tablo kur ve sayarak hesapla; precision (positive predictive value) raporla.

## Sık yapılan hatalar

- **"Bayesian = subjektif, frequentist = objektif" sanmak.** Frequentist analizde de seçimler vardır (hangi test, hangi eşik, ne zaman durulacak). Bayesian'da bu seçimler prior olarak açıkça yazılır.
- **"$H_0$ reddedilemedi" sonucunu "$H_0$ doğru" diye okumak.** Kanıt yokluğu, yokluğun kanıtı değildir.
- **Sample'daki her şeyin population'a genellenebileceğini sanmak.** Sample nasıl seçildiyse sonuç o kadar genellenebilir.

## Kendini test et

<details><summary><b>1. "Şirketimizde geçen yıl işe giren 50 kişinin yaş ortalaması 29." Bu descriptive mi, inferential mi?</b></summary>

Descriptive: tam olarak o 50 kişi hakkında, belirsizlik yok. "Sektördeki yeni çalışanların yaş ortalaması 27–31 arası" deseydik inferential olurdu.
</details>

<details><summary><b>2. Bir 95% confidence interval [2,1; 4,5]. "Gerçek değerin bu aralıkta olma olasılığı %95" demek frequentist açıdan neden yanlış?</b></summary>

Frequentist bakışta gerçek değer sabittir; ya aralıktadır ya değildir. %95, yöntemin uzun vadeli başarı oranıdır: aynı yöntemle kurulan aralıkların %95'i gerçek değeri içerir. "Bu aralıkta olma olasılığı %95" bir credible interval cümlesidir.
</details>

<details><summary><b>3. Bir spam filtresi spam'lerin %99'unu yakalıyor ve normal e-postaların sadece %1'ini yanlışlıkla spam sayıyor. Gelen e-postaların %50'si spam. Filtre "spam" dedi. Gerçekten spam olma olasılığı nedir? Spam oranı %1 olsaydı?</b></summary>

%50 spam: 10.000 e-postada 4.950 TP, 50 FP; $4.950/5.000 = \%99$. %1 spam: 99 TP, 99 FP; $99/198 = \%50$. Aynı filtre, farklı base rate, çok farklı sonuç.
</details>

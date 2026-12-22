## Neden bu konu?

İki veri setinin ortalaması ve standard deviation'ı aynı olabilir, ama biri simetrik bir çan, diğeri uzun kuyruklu bir kaydırak gibi görünebilir. **Skewness** (çarpıklık) ve **kurtosis** (kuyruk kalınlığı) dağılımın **şeklini** anlatır. **Boxplot** ise bütün bunları (merkez, yayılım, çarpıklık, outlier) tek bir küçük resimde gösterir. Birçok kolonu yan yana karşılaştırmanın en hızlı yolu budur.

> **Gerçek hayatta:** Bir İK analisti 12 departmanın maaşlarını karşılaştırmak istiyor. 12 histogram çizmek yerine 12 boxplot'u yan yana koyar: hangi departmanın maaşları daha yüksek (median), hangisinde eşitsizlik daha fazla (kutunun boyu), hangisinde çok uçta maaş alan biri var (outlier noktaları) tek bakışta görünür.

## Skewness: hangi yöne çarpık?

<!-- fig:skew3 -->

- **Simetrik** (skewness ≈ 0): iki taraf birbirinin aynası. Mean ≈ median. Boy, sınav notları (normal zorlukta), ölçüm hataları.
- **Sağa çarpık / pozitif skew** (skewness > 0): uzun **sağ** kuyruk. Çoğu değer düşük, birkaç değer çok yüksek. **Mean > median.** Gelir, ev fiyatı, bekleme süresi, bir sitede kullanıcı başına harcama, şirket büyüklüğü.
- **Sola çarpık / negatif skew** (skewness < 0): uzun **sol** kuyruk. Çoğu değer yüksek, birkaç değer çok düşük. **Mean < median.** Kolay bir sınavın notları, emeklilik yaşı, gelişmiş ülkelerde ölüm yaşı.

**Hatırlatma kuralı:** kuyruk hangi taraftaysa çarpıklık o taraftır, ve **mean her zaman kuyruğa doğru çekilir**. (Tepe değil, kuyruk ismi verir: sağa çarpık bir dağılımın tepesi solda durur.)

Formül, her değerin z-score'unun küpünü alıp ortalamasını hesaplar:

$$g_1 = \frac{1}{n}\sum \left(\frac{x_i - \bar{x}}{s}\right)^3$$

- $x_i$: $i$'nci değer; $\bar{x}$: ortalama; $s$: standard deviation (burada $n - 1$'e değil, $n$'e bölünerek hesaplanır); $n$: değer sayısı. Parantezin içi, değerin ortalamadan kaç standard deviation uzakta olduğudur (z-score).

**Elle örnek.** Değerler: 1, 2, 3, 4, 10. Ortalama 4. Sapmalar −3, −2, −1, 0, 6. Karelerinin ortalaması 50/5 = 10, yani $s = 3{,}16$. Küplerinin ortalaması (−27 − 8 − 1 + 0 + 216)/5 = 36. Skewness = 36 / 3,16³ ≈ 1,14: güçlü sağa çarpık. Bunu yapan tek değer 10.

Küpü almak işareti korur: ortalamanın sağındaki büyük sapmalar pozitif, solundakiler negatif katkı verir. Kaba bir rehber: |skewness| < 0,5 yaklaşık simetrik, 0,5–1 orta, > 1 güçlü çarpıklık.

> **Gerçek hayatta:** Bir e-ticaret sitesinde "ortalama sepet tutarı 850 TL" ama median 320 TL. Birkaç kurumsal müşterinin 50.000 TL'lik siparişleri ortalamayı yukarı çekiyor. Pazarlama ekibi "tipik müşteri" için 850 TL'ye göre kampanya tasarlarsa, müşterilerin çoğuna uymayan teklifler yapar.

## Kurtosis: kuyruklar ne kadar kalın?

**Kurtosis**, uç değerlerin ne kadar sık olduğunu ölçer (yaygın bir yanlış inanışın aksine "tepenin sivriliği" değil, esas olarak **kuyrukların ağırlığı**dır). Genelde **excess kurtosis** raporlanır (normal = 0):

$$g_2 = \frac{1}{n}\sum \left(\frac{x_i - \bar{x}}{s}\right)^4 - 3$$

- Semboller skewness'takiyle aynı; burada z-score'lar dördüncü kuvvete yükseltilir. Normal dağılımda bu ortalama 3 çıktığı için 3 çıkarılır; böylece normal dağılım 0 alır.

**Elle örnek.** 10 değer: bir −10, sekiz 0, bir 10. Ortalama 0, variance 200/10 = 20. Dördüncü kuvvetlerin ortalaması 20.000/10 = 2.000. Excess kurtosis = 2.000/20² − 3 = **2**: çoğu değer ortada, ama uçlar çok uzakta. Beşi −10, beşi 10 olsaydı sonuç 1 − 3 = **−2** olurdu: hiç kuyruk yok.

Parantez içindeki isimler yalnızca etikettir, ezberlemen gerekmez:

- **≈ 0 (mesokurtic):** normal dağılım gibi.
- **> 0 (leptokurtic):** kalın kuyruklar. Uç olaylar normalden çok daha sık. Finansal getiriler, sigorta hasarları, ağ trafiği.
- **< 0 (platykurtic):** ince kuyruklar, uç değerler nadir. Uniform dağılım (−1,2).

> **Gerçek hayatta:** Borsa getirileri normal dağılsaydı, bir günde %20'lik bir düşüş evrenin yaşı boyunca bir kez bile olmazdı. Oysa 1987'de (Kara Pazartesi) oldu. Getirilerin kurtosis'i yüksektir: "imkânsız" görünen günler gerçekte birkaç yılda bir yaşanır. Risk modelleri bu yüzden kalın kuyruklu dağılımlar (ör. Student t) kullanır.

## Boxplot'u adım adım okumak

Bir boxplot, five-number summary'nin resmidir, artı outlier'lar:

1. **Kutu:** $Q_1$'den $Q_3$'e. Kutunun boyu **IQR**'dir: verinin ortadaki %50'si buradadır.
2. **Kutunun içindeki çizgi:** median.
3. **Fence'ler** (çizilmez, hesaplanır): $Q_1 - 1{,}5 \cdot \text{IQR}$ ve $Q_3 + 1{,}5 \cdot \text{IQR}$.
4. **Bıyıklar (whiskers):** kutudan, fence'lerin **içinde kalan en uç gözleme** kadar uzanır. (Fence'e kadar değil!)
5. **Noktalar:** fence'lerin dışındaki gözlemler: **outlier** adayları.

### Worked example: 17 gözlem

Veri: 30, 34, 36, 38, 40, 41, 42, 43, 44, 45, 46, 48, 50, 52, 55, 88, 97.

1. $Q_1 = 40$, median $= 44$, $Q_3 = 50$. (Önceki konudaki ikinci yöntem: $0{,}25 \times 16 = 4$, en küçükten 4 adım ilerle: 40. $0{,}75 \times 16 = 12$ adım: 50.)
2. $\text{IQR} = 50 - 40 = 10$.
3. Alt fence: $40 - 1{,}5 \times 10 = 25$. Üst fence: $50 + 1{,}5 \times 10 = 65$.
4. Fence'lerin içindeki en küçük değer 30, en büyük 55: bıyıklar 30 ve 55'e uzanır.
5. 88 ve 97 üst fence'in (65) dışında: iki outlier.
6. Mean $= 48{,}8$, median'dan (44) büyük: outlier'lar mean'i yukarı çekiyor.

Neden 1,5? John Tukey'in seçimi: veri normalse, fence'ler yaklaşık $\pm 2{,}7\sigma$'ya denk gelir ve gözlemlerin sadece ~%0,7'si "outlier" işaretlenir. $k = 3$ ile sadece **aşırı** (extreme) outlier'lar işaretlenir.

<!-- sim:boxbuild -->

Simülasyonda dene:

- **İki outlier'lı** veride 97'deki noktayı sola sürükle: 65'i (üst fence) geçtiği anda kırmızıdan siyaha döner ve bıyık ona kadar uzar.
- Kutunun içindeki bir noktayı sürükle: Q1, median ve Q3 biraz kayar, ama 97'yi 100'e çekmek IQR'yi hiç değiştirmez.
- **Sağa çarpık** veriye geç: median kutunun sol tarafında, sağ bıyık uzun. **Sola çarpık** veride tersi.
- k'yı 3'e çıkar: outlier sayısı azalır.
- Boş bir yere tıklayarak 3-4 nokta ekle ve boxplot'un nasıl tepki verdiğini izle.

### Boxplot'tan şekil okumak

| Görüntü | Anlamı |
|---|---|
| Kısa kutu | Ortadaki değerler birbirine yakın, düşük yayılım |
| Median kutunun sol (alt) tarafına yakın, sağ bıyık uzun | Sağa çarpık |
| Median kutunun sağ (üst) tarafına yakın, sol bıyık uzun | Sola çarpık |
| Çok sayıda outlier noktası, tek tarafta | Kalın kuyruk ya da çarpıklık; log transform düşün |
| İki boxplot'un kutuları hiç çakışmıyor | Gruplar arasında belirgin fark (ama test etmeden kesin konuşma) |

**Boxplot'un sınırı:** bimodal (iki tepeli) bir dağılımı göremez. İki tepeli bir veri ile düz bir veri aynı boxplot'u verebilir. Bu yüzden histogram, violin plot ya da strip plot ile birlikte kullan (bir sonraki konu).

## Çarpık veriyi düzeltmek: log ve Box-Cox

Birçok yöntem (linear regression'ın residual varsayımları, t-test, mesafe tabanlı modeller) simetrik veriyle daha iyi çalışır. Sağa çarpık veriyi düzeltmenin yolları:

| Dönüşüm | Formül | Ne zaman |
|---|---|---|
| Log | $\log(x)$ ya da $\log(1 + x)$ | Pozitif, çarpımsal büyüyen veriler (gelir, fiyat, sayım); en yaygın |
| Karekök | $\sqrt{x}$ | Hafif çarpıklık, sayım verileri |
| **Box-Cox** | $\frac{x^\lambda - 1}{\lambda}$ ($\lambda = 0$ ise $\log x$) | Sadece pozitif veri; en iyi $\lambda$ veriden seçilir |
| **Yeo-Johnson** | Box-Cox'un genellemesi | Sıfır ve negatif değerler de olabilir |

Box-Cox'taki $\lambda$ (lambda), dönüşümün gücünü ayarlayan sayıdır. $\lambda = 1$ şekli değiştirmez, $\lambda = 0{,}5$ karekök gibi, $\lambda = 0$ log gibi davranır. Program birçok $\lambda$ dener ve veriyi normal dağılıma en çok benzeteni seçer.

<!-- fig:boxcox -->

> **Gerçek hayatta:** Ev fiyatı tahmininde target'ı $\log(\text{fiyat})$ olarak modellemek çok yaygındır. Bir modelin 100.000 TL'lik bir evde 50.000 TL hata yapmasıyla 10 milyon TL'lik bir evde 50.000 TL hata yapması aynı değildir. Log ölçeğinde hatalar **yüzdesel** hale gelir, bu da genelde iş tarafının umursadığı şeydir.

## Machine learning'de nerede?

Bu tablo ileriki konulara köprü. Buradaki model adlarını henüz bilmiyorsan şimdilik atlayabilirsin.

| Kavram | ML'deki yeri |
|---|---|
| Skewness | Hangi feature'a log/Box-Cox uygulanacağına karar vermek; target transformation |
| Kurtosis | Kalın kuyruklu hatalar için robust loss (Huber); risk modelleri |
| IQR kuralı | Outlier tespiti ve clipping, data cleaning |
| Boxplot | EDA'da feature'ları ve grupları karşılaştırma, model hatalarının segmentlere göre dağılımı |
| Box-Cox / Yeo-Johnson | `PowerTransformer` (scikit-learn), `TransformedTargetRegressor` |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Her outlier'ı hata sanıp silmek.**
- *Nasıl fark edilir:* IQR kuralıyla işaretlenen noktalar silinmiş, ama bunlar gerçek ve önemli gözlemler (büyük müşteriler, gerçek fraud vakaları).
- *Nasıl çözülür:* önce **neden** outlier olduğunu sor: veri girişi hatası mı (yaş 999), gerçek ama nadir mi (milyarder), yoksa ilgilendiğin olayın kendisi mi (fraud)? Hatalıları düzelt ya da sil, gerçek olanları tut ve robust yöntemler kullan ya da clipping/winsorizing uygula. (Preprocessing bölümündeki outlier konusunda ayrıntılı.)
- *Mini örnek:* bir kredi kartı veri setinde IQR kuralı işlemlerin %4'ünü outlier işaretliyor; bunların içinde fraud oranı %30. Silmek, modelin tam da öğrenmesi gereken örnekleri atmak olurdu.

**2. Çarpık bir feature'ı dönüştürmeden mesafe tabanlı modele vermek.**
- *Nasıl fark edilir:* KNN ya da k-means sonuçlarında birkaç uç değer kümeleri belirliyor; skewness > 1.
- *Nasıl çözülür:* log / PowerTransformer, sonra scaling. Tree-based modeller (random forest, gradient boosting) monoton dönüşümlerden etkilenmez; onlar için gerek yoktur.

**3. Log dönüşümünde sıfır ve negatif değerler.**
- *Nasıl fark edilir:* `log(0) = -inf`, negatif değerlerde `nan`.
- *Nasıl çözülür:* $\log(1 + x)$ (`np.log1p`), Yeo-Johnson ya da sign-log: $\text{sign}(x)\log(1 + |x|)$.

**4. Tahmini geri dönüştürmeyi unutmak.**
- *Nasıl fark edilir:* $\log(y)$ ile eğitilen modelin tahminleri doğrudan raporlanıyor (ör. "tahmini fiyat 13,2").
- *Nasıl çözülür:* `np.expm1` ile geri çevir ya da `TransformedTargetRegressor` kullan; geri çevrilen tahmin ortalamayı biraz düşük gösterir. Ortalama önemliyse tahminleri, eğitim hatalarından hesaplanan bir düzeltme çarpanıyla çarp (buna **smearing** denir).

## Python

```python
import numpy as np
import pandas as pd
from scipy import stats
import matplotlib.pyplot as plt

x = np.array([30, 34, 36, 38, 40, 41, 42, 43, 44, 45, 46, 48, 50, 52, 55, 88, 97])
q1, med, q3 = np.percentile(x, [25, 50, 75])
iqr = q3 - q1
alt, ust = q1 - 1.5 * iqr, q3 + 1.5 * iqr
print(q1, med, q3, iqr, alt, ust)          # 40 44 50 10 25 65
print(x[(x < alt) | (x > ust)])            # [88 97]

print(stats.skew(x), stats.kurtosis(x))    # pozitif skew, pozitif excess kurtosis

# Boxplot (gruplara göre)
df = pd.DataFrame({"departman": np.repeat(["A", "B"], 50),
                   "maas": np.r_[np.random.default_rng(0).lognormal(3.4, 0.3, 50),
                                 np.random.default_rng(1).lognormal(3.6, 0.5, 50)]})
df.boxplot(column="maas", by="departman")

# Dönüşümler
gelir = np.random.default_rng(0).lognormal(np.log(30), 0.7, 1000)
print(stats.skew(gelir), stats.skew(np.log(gelir)))       # ~2.5 -> ~0
from sklearn.preprocessing import PowerTransformer
pt = PowerTransformer(method="box-cox")                   # ya da "yeo-johnson"
g_t = pt.fit_transform(gelir.reshape(-1, 1))
print(pt.lambdas_)                                        # ~0 (log)
```

## Sık yapılan hatalar

- **"Sağa çarpık" = tepe sağda sanmak.** Tam tersi: sağa çarpık dağılımın tepesi solda, **kuyruğu** sağdadır.
- **Bıyıkların fence'e kadar uzandığını sanmak.** Bıyıklar fence'lerin içindeki son gerçek gözlemde biter. Bıyığın ucunda her zaman bir veri noktası vardır.
- **Boxplot'a bakıp "veri normal" demek.** Simetrik bir boxplot normal dağılımı garanti etmez (uniform ya da bimodal veri de simetrik görünebilir). QQ plot kullan.
- **Küçük sample'da skewness ve kurtosis'e güvenmek.** 20 gözlemle hesaplanan kurtosis çok gürültülüdür; tek bir nokta onu tamamen değiştirir.
- **Outlier'ları sildikten sonra IQR kuralını tekrar uygulamak.** Her turda yeni "outlier"lar çıkar ve veri eriyip gider. Kuralı bir kez, bilinçli olarak uygula.

## Kendini test et

<details><summary><b>1. Bir veri setinde Q1 = 20, median = 24, Q3 = 40. Dağılım hangi yöne çarpık? Fence'ler nedir? 75 bir outlier mı?</b></summary>

Median, Q1'e (4 birim) Q3'ten (16 birim) çok daha yakın: **sağa çarpık**.

IQR = 40 − 20 = 20. Alt fence: 20 − 30 = −10. Üst fence: 40 + 30 = 70.

75 > 70, yani 75, 1,5·IQR kuralına göre outlier'dır. k = 3 ile üst fence 100 olurdu ve 75 outlier sayılmazdı.
</details>

<details><summary><b>2. Bir sınıfın sınav notlarında mean 78, median 84. Sınav kolay mıydı, zor mu? Dağılımın şekli nedir?</b></summary>

Mean < median: **sola çarpık**. Çoğu öğrenci yüksek not almış, birkaç öğrenci çok düşük not alarak ortalamayı aşağı çekmiş. Bu, genelde **kolay** bir sınavın işaretidir (tavan etkisi: notlar 100'ün üstüne çıkamaz, yığılma üstte olur).
</details>

<details><summary><b>3. Bir model ev fiyatlarını tahmin ediyor ve target'ın skewness'i 3,1. Ne yaparsın? Model bir random forest olsaydı bir şey değişir miydi?</b></summary>

Target'ı $\log(1 + \text{fiyat})$ ile dönüştürüp modeli bu ölçekte eğitmek mantıklı: büyük evlerin hataları loss'a hâkim olmaz ve hatalar yüzdesel olarak yorumlanır. Tahminleri `expm1` ile geri çevirmeyi unutma.

Random forest için **feature**'ları dönüştürmeye gerek yoktur (ağaçlar monoton dönüşümlerden etkilenmez). Ama **target** dönüşümü yine de fark eder: loss (MSE) farklı ölçekte hesaplandığı için ağaçların bölünmeleri ve yaprak ortalamaları değişir. Genelde çok çarpık target'larda log dönüşümü random forest için de yardımcı olur.
</details>

## Neden bu konu?

Elinde 10.000 satırlık bir müşteri tablosu var. Kimse 10.000 sayıyı tek tek okuyamaz. **Descriptive statistics** bir veri setini birkaç sayıyla özetler: **tipik değer ne?** (central tendency) ve **değerler ne kadar dağınık?** (dispersion). Bu iki soru, EDA'nın, raporların ve neredeyse her ML pipeline'ının ilk adımıdır.

Ama dikkat: özetler bilgi kaybettirir ve yanlış özet yanıltır. "Ortalama maaş" haberleri, "ortalama teslim süresi" sözleri ve "ortalama müşteri" persona'ları bu yüzden çoğu zaman yanlış resim çizer. Bu konuda hangi ölçünün **ne zaman yalan söylediğini** de göreceğiz.

> **Gerçek hayatta:** Bir kafede 12 kişi oturuyor, gelirleri 28 ile 45 bin TL arasında, ortalama 35 bin TL. Kapıdan bir milyarder giriyor. Kafedekilerin "ortalama geliri" bir anda 417 bin TL oluyor. Kimse zenginleşmedi, ama ortalama öyle diyor. Median ise 35'te kalıyor.

## Central tendency: tipik değer

### Mean (aritmetik ortalama)

$$\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i$$

- $x_i$: $i$'nci değer; $n$: değer sayısı; $\sum_{i=1}^{n}$: birinciden $n$'inciye kadar bütün değerleri topla; $\bar{x}$: ortalama.

Bütün değerlerin toplamının, değer sayısına bölümü. Fiziksel yorumu: değerleri bir cetvelin üstüne ağırlık olarak koyarsan, cetvelin **dengede durduğu nokta**. Bu yüzden uzaktaki tek bir ağırlık (outlier) denge noktasını kendine doğru çeker.

**Güçlü yanı:** bütün veriyi kullanır, toplamla doğrudan ilişkilidir (mean × n = toplam), matematiksel olarak çok kullanışlıdır.
**Zayıf yanı:** outlier'lara ve çarpıklığa çok duyarlıdır.

### Median

Değerleri sıraladığında **tam ortadaki** değer. $n$ çiftse ortadaki iki değerin ortalaması. Verinin yarısı median'ın altında, yarısı üstündedir.

**Güçlü yanı:** outlier'lara dayanıklıdır (robust). En büyük değeri 1.000 katına çıkarsan da median değişmez.
**Zayıf yanı:** değerlerin büyüklüğünü kullanmaz, sadece sırasını kullanır; toplamlarla ilgili hesaplarda kullanılamaz.

### Mode

En sık görülen değer. Kategorik veride (en çok satan renk, en sık şikâyet konusu) tek anlamlı merkez ölçüsüdür. Sürekli veride genelde histogramın tepesi olarak düşünülür. Bir veride birden fazla tepe olabilir: **bimodal** dağılım (ör. bir restoranın öğle ve akşam yoğunluğu), çoğu zaman iki farklı grubun karıştığının işaretidir.

### Hangisi ne zaman yalan söyler?

| Değişken tipi / durum | Uygun merkez ölçüsü | Neden |
|---|---|---|
| Nominal (renk, şehir) | Mode | Sıralama ya da toplama yok |
| Ordinal (memnuniyet 1-5) | Median | Sıra var ama aralıklar eşit değil |
| Sayısal, simetrik (boy, sınav notu) | Mean | Mean = median, mean daha verimli |
| Sayısal, çarpık (gelir, ev fiyatı, bekleme süresi) | Median | Mean kuyruğa çekilir |
| Toplam önemliyse (bütçe, ciro) | Mean | Mean × n = toplam |
| Bimodal | Hiçbiri tek başına; grupları ayır | Ortalama, iki tepenin arasındaki boşluğu gösterebilir |

<!-- sim:dragmean -->

Simülasyonda dene:

- **Milyarder içeri girdi**'ye bas: mean 35'ten 417'ye fırlıyor, median ise 35'te kalıyor. Değerlerin ortalamadan tipik uzaklığı olan standard deviation (SD) da 5'ten 1.377'ye çıkıyor. IQR ve MAD de dağınıklığı ölçer, onları birazdan göreceğiz. Şimdilik yerlerinden pek oynamadıklarını gör.
- **Yazım hatası**'na bas: tek bir hatalı kayıt (35 yerine 350) bile mean'i ve SD'yi bozuyor. Gerçek veri setlerinde bu tür hatalar çok sık.
- Bir noktayı tutup yavaşça sağa sürükle: mean seninle birlikte gelir, median ise nokta ortayı geçene kadar hiç kıpırdamaz.

## Mean'in akrabaları

### Weighted mean

Bazı değerler daha önemliyse:

$$\bar{x}_w = \frac{\sum w_i x_i}{\sum w_i}$$

- $x_i$: $i$'nci değer; $w_i$: onun ağırlığı (ör. dersin kredisi). Ağırlıklı toplam, ağırlıkların toplamına bölünür.

> **Gerçek hayatta:** Not ortalaman: 3 kredilik dersten 90, 4 kredilikten 70, 3 kredilikten 50 aldın. Basit ortalama 70, ağırlıklı ortalama $(3 \cdot 90 + 4 \cdot 70 + 3 \cdot 50)/10 = 70$. Burada tesadüfen aynı; ama 4 kredilik dersten 70 yerine 90 alsaydın basit ortalama 76,7, ağırlıklı ortalama ise 78 olurdu. Bir portföyün getirisi, bir enflasyon sepeti ve bir anketin ağırlıklandırılmış sonuçları hep weighted mean'dir.

### Trimmed mean

En küçük ve en büyük değerlerin belli bir yüzdesini (ör. %10) atıp kalanların ortalamasını almak. Mean ile median arasında bir uzlaşma. Örnek: kafedeki 12 gelirin %10'u 1,2 eder, aşağı yuvarlanır ve her uçtan 1 değer atılır (28 ve 45). Kalan 10 değerin toplamı 352, trimmed mean 35,2. Jimnastik ve artistik patinajda hakem puanlarının en yükseği ve en düşüğü bu yüzden atılır.

### Geometric mean: büyüme oranları için

Bir yatırım ilk yıl %50 kazandı, ikinci yıl %50 kaybetti. Aritmetik ortalama getiri 0%. Ama 100 TL → 150 TL → 75 TL: paranın %25'i gitti!

Doğru ortalama **çarpımsal** olmalı:

$$\bar{x}_g = \left(\prod x_i\right)^{1/n} = \sqrt{1{,}5 \times 0{,}5} = 0{,}866$$

- $x_i$: her dönemin büyüme çarpanı (%50 artış 1,5; %50 düşüş 0,5); $\prod$: hepsini çarp; $1/n$ üssü: $n$'inci kök.

0,866 çarpanı, paranın her yıl ortalama %86,6'ya indiğini söyler: 0,866 − 1 = −0,134. Yani yıllık ortalama **−%13,4**. Büyüme oranları, faiz, nüfus artışı, model performansındaki yüzdesel iyileşmeler için geometric mean kullanılır.

### Harmonic mean: oranlar için

<!-- fig:meanzoo -->

120 km'yi 60 km/sa ile gidip 30 km/sa ile dönersen ortalama hızın 45 değil, **40** km/sa'dir:

$$\bar{x}_h = \frac{n}{\sum 1/x_i} = \frac{2}{1/60 + 1/30} = 40$$

- $x_i$: her bölümdeki hız; $n$: bölüm sayısı; $\sum 1/x_i$: hızların terslerinin toplamı.

Yavaş giderken yolda daha uzun zaman geçirirsin; o yüzden yavaş hız daha çok "ağırlık" alır. ML'deki en ünlü harmonic mean: **F1 score** = precision ve recall'un harmonic mean'i. Precision, modelin "var" dediklerinin ne kadarının doğru olduğudur. Recall, gerçekten var olanların ne kadarının bulunduğudur. Biri çok düşükse F1 de düşük olur; aritmetik ortalama bunu gizlerdi.

Her zaman: **harmonic ≤ geometric ≤ arithmetic** (bütün değerler eşitse üçü de eşittir).

## Dispersion: değerler ne kadar dağınık?

İki sınıfın not ortalaması 70 olabilir. Birinde herkes 65-75 arası, diğerinde yarısı 40, yarısı 100. Merkez ölçüsü bu farkı göremez. **Dispersion** ölçüleri görür.

### Range

$\max - \min$. Hesaplaması en kolay, ama sadece iki uç değere bakar; tek bir outlier onu tamamen değiştirir.

### Variance ve standard deviation

Her değerin ortalamadan uzaklığının karesinin ortalaması:

$$\sigma^2 = \frac{1}{N}\sum (x_i - \mu)^2 \;\;(\text{population}) \qquad s^2 = \frac{1}{n-1}\sum (x_i - \bar{x})^2 \;\;(\text{sample})$$

- $\mu$, $N$: bütün population'ın ortalaması ve büyüklüğü; $\bar{x}$, $n$: örneklemin ortalaması ve büyüklüğü.
- $\sigma^2$: population variance'ı; $s^2$: örneklemden hesaplanan variance. $n - 1$'e bölmek, örneklem ortalamasının veriye fazla yakın olmasını telafi eder.

**Standard deviation** ($s$ ya da $\sigma$), variance'ın kareköküdür ve verinin kendi birimindedir. "Tipik bir değer ortalamadan aşağı yukarı ne kadar uzakta?" sorusunun cevabıdır.

**Neden kare?** Farkların toplamı her zaman 0 çıkar (pozitif ve negatif sapmalar birbirini götürür). Kare almak hepsini pozitif yapar, büyük sapmaları vurgular ve fonksiyonu türevlenebilir tutar (optimization için önemli).

**Neden $n - 1$?** (**Bessel's correction**) Sample'daki değerler, sample'ın **kendi** ortalamasına, population ortalamasından daha yakın durur (çünkü $\bar{x}$ tam o değerlerin ortasına yerleşir). $n$'e bölersek variance'ı sistematik olarak küçük tahmin ederiz. $n - 1$ sayısına **degree of freedom** denir: serbestçe seçilebilen değerlerin sayısı. Örnek: üç sayının ortalaması 5 olsun. İlk ikisini istediğin gibi seçebilirsin, diyelim 4 ve 8. Üçüncüsü artık 3 olmak zorundadır, çünkü toplam 15 etmeli. Üç değerden yalnızca ikisi serbesttir.

### Worked example: elle variance

Değerler: 2, 4, 4, 4, 5, 5, 7, 9.

1. Ortalama: $40 / 8 = 5$.
2. Sapmalar: −3, −1, −1, −1, 0, 0, 2, 4. (Toplamları 0. ✓)
3. Kareler: 9, 1, 1, 1, 0, 0, 4, 16. Toplam: 32.
4. Population variance: $32 / 8 = 4$, $\sigma = 2$.
5. Sample variance: $32 / 7 = 4{,}57$, $s = 2{,}14$.

### IQR (interquartile range)

Ortadaki %50'nin genişliği: $\text{IQR} = Q_3 - Q_1$. Uçlardaki %25'leri tamamen görmezden gelir, bu yüzden **robust**'tır, yani uç değerlerden az etkilenir. Yukarıdaki 8 değerde (2, 4, 4, 4, 5, 5, 7, 9) $Q_1 = 4$ ve $Q_3 = 5{,}5$, yani IQR = 1,5. Çeyreklerin elle nasıl bulunduğunu bir sonraki konuda göreceğiz. Boxplot'un kutusudur (çarpıklık konusunda ayrıntılı göreceğiz).

### MAD (median absolute deviation)

Her değerin median'dan uzaklığının median'ı:

$$\text{MAD} = \text{median}\big(|x_i - \text{median}(x)|\big)$$

Aynı 8 değerde median 4,5'tir. Median'dan uzaklıklar küçükten büyüğe 0,5, 0,5, 0,5, 0,5, 0,5, 2,5, 2,5, 4,5 olur. Bunların ortası 0,5, yani MAD = 0,5.

MAD, standard deviation'ın robust karşılığıdır. Normal dağılımda $\sigma \approx 1{,}4826 \times \text{MAD}$. Outlier tespitinde **robust z-score** için kullanılır: $(x - \text{median}) / (1{,}4826 \cdot \text{MAD})$.

### Coefficient of variation (CV)

Farklı ölçekteki değişkenlerin dağınıklığını karşılaştırmak için: $\text{CV} = s / \bar{x}$.

> **Gerçek hayatta:** Fillerin ağırlığının SD'si 500 kg, farelerin 5 g. Filler mi daha "değişken"? Ham SD'ye bakarsan evet. Ama fillerin ortalaması 5.000 kg (CV = %10), farelerin 20 g (CV = %25). Göreceli olarak fareler daha değişken. Bir üretim hattında farklı ürünlerin kalite tutarlılığını karşılaştırmak için CV kullanılır. (Ortalama 0'a yakınsa ya da değerler negatif olabiliyorsa CV anlamsızdır.)

## Robust ve sensitive: kafedeki milyarder

Simülasyondaki iki durumun özeti:

Değerler bin TL cinsindendir: 5.000, ayda 5 milyon TL demek.

| Ölçü | 12 kişi | + milyarder (5.000) | Değişim |
|---|---|---|---|
| Mean | 35,4 | 417,3 | 12 kat |
| Median | 35,0 | 35,0 | Yok |
| Trimmed mean (%10) | 35,2 | 36,1 | Çok az |
| Standard deviation | 5,1 | 1.376,9 | 270 kat |
| IQR | 6,75 | 8,0 | Çok az |
| MAD | 3,5 | 4,0 | Çok az |

Bir istatistiğin kaç tane "bozuk" veriye dayanabildiğine **breakdown point** denir. Mean'in breakdown point'i 0'dır: tek bir değer onu sonsuza götürebilir. Median'ınki %50'dir: verinin yarısı bozulmadan median sınırsız kayamaz.

## Machine learning'de nerede?

Bu tablo ileriki konulara köprü. Buradaki model adlarını henüz bilmiyorsan şimdilik atlayabilirsin.

| Kavram | ML'deki yeri |
|---|---|
| Mean ve SD | StandardScaler (z-score), batch normalization, eksik değerleri mean ile doldurma |
| Median ve IQR | RobustScaler, eksik değerleri median ile doldurma, outlier tespiti |
| Mean vs median | MSE'yi minimize eden sabit tahmin mean'dir, MAE'yi minimize eden median'dır |
| Mode | Kategorik eksik değerleri doldurma, classification'da baseline (en sık sınıf) |
| Weighted mean | Ensemble'larda ağırlıklı oylama, sample weights, class weights |
| Harmonic mean | F1 score, F-beta |
| Geometric mean | Büyüme oranları, G-mean metriği (dengesiz veride sensitivity ve specificity'nin geometric mean'i) |
| MAD | Robust z-score ile anomaly detection |
| Coefficient of variation | Feature'ların göreceli değişkenliği; bir modelin farklı veri parçalarındaki skorlarının ne kadar oynadığı |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Çarpık veriyi mean ile özetlemek.**
- *Nasıl fark edilir:* mean ve median arasında büyük fark (ör. mean, median'ın 1,5 katından fazla); histogramda uzun kuyruk.
- *Nasıl çözülür:* median ve quantile'ları raporla; mean'i de vereceksen yanında median'ı ver. Modellemede log transform düşün.
- *Mini örnek:* bir şirkette 9 çalışan 30.000, CEO 300.000 TL kazanıyor. Mean 57.000, median 30.000. "Ortalama maaş 57.000" ifadesi 10 kişiden 9'u için yanlış.

**2. Eksik değerleri körü körüne mean ile doldurmak.**
- *Nasıl fark edilir:* doldurulan kolonun dağılımında ortalamada yapay bir tepe oluşuyor; SD küçülüyor; outlier'lı kolonlarda doldurulan değer gerçekçi değil.
- *Nasıl çözülür:* çarpık kolonlarda median kullan, gruplara göre doldur (ör. şehir bazında median), "eksik" bilgisini ayrı bir 0/1 kolonu olarak ekle, ya da KNN/iterative imputer kullan. (Preprocessing bölümünde ayrıntılı.)

**3. Population ve sample variance'ı karıştırmak.**
- *Nasıl fark edilir:* numpy ve pandas farklı sonuç veriyor: `np.std` varsayılan olarak $n$'e, `pandas.Series.std` $n - 1$'e böler.
- *Nasıl çözülür:* parametreyi açıkça yaz: `np.std(x, ddof=1)`. Küçük sample'larda fark önemlidir; büyük veride ihmal edilebilir.

**4. Tek bir hatalı kayıt yüzünden yanlış özet.**
- *Nasıl fark edilir:* SD beklenenden çok büyük; max değeri anlamsız (yaş 999, fiyat −1); mean ile trimmed mean çok farklı.
- *Nasıl çözülür:* önce `describe()` ile min/max'a bak, iş kurallarıyla imkânsız değerleri yakala, robust ölçüler kullan.

## Python

```python
import numpy as np
import pandas as pd
from scipy import stats

gelir = pd.Series([28, 30, 31, 32, 33, 35, 35, 36, 38, 40, 42, 45])
print(gelir.describe())                     # count, mean, std (n-1), min, quartiles, max

g2 = pd.concat([gelir, pd.Series([5000])])  # milyarder geldi
print(g2.mean(), g2.median())               # 417.3, 35.0
print(stats.trim_mean(g2, 0.1))             # 36.1
print(g2.std(), stats.iqr(g2))              # 1376.9, 8.0
print(stats.median_abs_deviation(g2))       # 4.0

# Population vs sample
x = np.array([2, 4, 4, 4, 5, 5, 7, 9])
print(np.var(x), np.var(x, ddof=1))         # 4.0, 4.57

# Weighted, geometric, harmonic
print(np.average([90, 70, 50], weights=[3, 4, 3]))    # 70.0
print(stats.gmean([1.5, 0.5]))              # 0.866 -> yıllık %-13.4
print(stats.hmean([60, 30]))                # 40.0 km/sa

# Mode (kategorik)
renk = pd.Series(["mavi", "kırmızı", "mavi", "yeşil", "mavi"])
print(renk.mode()[0])                       # mavi

# Coefficient of variation
print(stats.variation(gelir))               # s / mean (ddof=0)
```

## Sık yapılan hatalar

- **"Ortalama" kelimesini her zaman aritmetik mean sanmak.** Medyada "ortalama ev fiyatı" çoğu zaman median'dır; dikkatli bir rapor hangisi olduğunu yazar.
- **Ordinal veride mean almak.** "Memnuniyet ortalaması 3,7" demek, 1 ile 2 arasındaki farkın 4 ile 5 arasındaki farka eşit olduğunu varsayar. Median ve dağılım (her puanın yüzdesi) daha dürüsttür.
- **SD'yi çarpık veride yorumlamak.** "Ortalama ± 2 SD" aralığı çarpık veride negatif değerler (ör. negatif bekleme süresi) içerebilir. Quantile'lara bak.
- **Yüzdelerin aritmetik ortalamasını almak.** %10 ve %50 dönüşüm oranlarının ortalaması %30 değildir, eğer gruplar farklı büyüklükteyse. Ağırlıklı ortalama kullan: toplam dönüşüm / toplam ziyaretçi.
- **Bimodal veride tek bir ortalama vermek.** İki grup karışmışsa (hafta içi ve hafta sonu satışları gibi), ortalama ikisini de temsil etmez. Önce grupları ayır.

## Kendini test et

<details><summary><b>1. Bir mağazanın 7 günlük satışları: 12, 15, 14, 13, 16, 14, 98 (son gün kampanya). Mean, median ve trimmed mean (her uçtan 1 değer atarak) nedir? Raporda hangisini kullanırsın?</b></summary>

Sıralı: 12, 13, 14, 14, 15, 16, 98.

- Mean: $182 / 7 = 26$.
- Median: 14.
- Trimmed mean (12 ve 98 atılır): $(13 + 14 + 14 + 15 + 16)/5 = 14{,}4$.

"Tipik bir gün" için median (14) ya da trimmed mean. Haftalık toplam ciro için mean doğrudur (26 × 7 = 182), ama kampanya gününü ayrıca belirtmek gerekir: "normal günlerde ~14, kampanya gününde 98".
</details>

<details><summary><b>2. Bir hisse senedi 3 yılda +20%, −10%, +30% getirdi. Ortalama yıllık getiri nedir?</b></summary>

Aritmetik ortalama: $(20 - 10 + 30)/3 = 13{,}3\%$. Yanlış.

Çarpanlar: 1,2, 0,9, 1,3. Toplam büyüme: $1{,}2 \times 0{,}9 \times 1{,}3 = 1{,}404$.

Geometric mean: $1{,}404^{1/3} \approx 1{,}120$, yani yıllık ortalama **%12,0**. Kontrol: $1{,}12^3 \approx 1{,}405$. ✓ (Finans'ta buna CAGR, compound annual growth rate denir.)
</details>

<details><summary><b>3. İki makinenin ürettiği vidaların uzunluğu: A makinesi mean 50 mm, SD 0,5 mm; B makinesi mean 10 mm, SD 0,2 mm. Hangisi daha tutarlı?</b></summary>

Ham SD'ye bakılırsa B (0,2 < 0,5). Ama ölçekleri çok farklı.

- A: CV = $0{,}5 / 50 = \%1$
- B: CV = $0{,}2 / 10 = \%2$

Göreceli olarak A daha tutarlı. Ancak tolerans mutlak olarak tanımlanmışsa (ör. "±0,5 mm"), mutlak SD önemlidir; hangi ölçünün kullanılacağı, sorulan soruya bağlıdır.
</details>

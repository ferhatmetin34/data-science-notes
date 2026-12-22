## Neden bu konu?

"Sınavdan 72 aldım" bir şey söylemez. Sınıf ortalaması 50 miydi, 90 mı? "Bebeğim 8 kilo" da tek başına anlamsızdır: kaç aylık? **Konum ölçüleri** (measures of position), bir değerin **dağılımın içinde nerede durduğunu** söyler: "sınıfın %85'inden iyi", "ortalamanın 1,5 SD üstünde", "akranlarının 30. percentile'ında". Ayrıca **frequency table**'lar, büyük bir veri setini tek bakışta okunabilir bir tabloya çevirir.

> **Gerçek hayatta:** Çocuk doktorları bebeklerin boy ve kilosunu **büyüme eğrileri** (growth charts) üzerinde işaretler. "Kızınız kilo olarak 40. percentile'da" demek, aynı yaştaki kız bebeklerin %40'ının ondan hafif olduğu anlamına gelir. Doktor tek bir ölçüme değil, bebeğin percentile'ının zaman içinde sabit kalıp kalmadığına bakar.

## Percentile ve quantile

**p. percentile**, verinin %p'sinin altında kaldığı değerdir. **Quantile** aynı şeyin 0-1 ölçeğindeki adıdır: 90. percentile = 0,90 quantile.

Özel isimleri olanlar:

| İsim | Quantile | Anlamı |
|---|---|---|
| $Q_1$ (birinci çeyrek) | 0,25 | Verinin dörtte biri altında |
| $Q_2$ = **median** | 0,50 | Yarısı altında |
| $Q_3$ (üçüncü çeyrek) | 0,75 | Dörtte üçü altında |
| Decile'lar | 0,1, 0,2, … | Veriyi 10 eşit parçaya böler |

**Percentile rank** ise ters sorudur: "Bu değer, verinin yüzde kaçından büyük?" Sınavda 80 alan biri, sınıfın %90'ından yüksekse 90. percentile'dadır.

Elle örnek: 10 öğrencinin notları 45, 52, 60, 64, 66, 70, 72, 80, 85, 94. 80 alan öğrencinin altında 7 kişi var: 7/10 = %70. Bazı programlar eşit notları yarım sayar: (7 + 0,5)/10 = %75. Aşağıdaki simülasyon ve kod bu ikinci yolu kullanıyor.

### Worked example: çeyrekleri elle bulmak

Değerler (sıralı, $n = 9$): 11, 12, 13, 16, 16, 17, 18, 21, 22.

- **Median:** ortadaki 5. değer = 16.
- **$Q_1$ ($(n+1)$ yöntemi):** pozisyon $0{,}25 \times (9 + 1) = 2{,}5$, yani 2. ve 3. değerin ortası: $(12 + 13)/2 = 12{,}5$.
- **$Q_3$:** pozisyon $0{,}75 \times 10 = 7{,}5$: $(18 + 21)/2 = 19{,}5$.

**Dikkat: tek bir "doğru" yöntem yok.** numpy ve pandas'ın varsayılan yöntemi (linear interpolation, pozisyon $p \times (n-1)$) burada $Q_1 = 13$ ve $Q_3 = 18$ verir. Hesabı şöyle: $0{,}25 \times 8 = 2$, yani en küçük değerden 2 adım ilerle ve 13'e gel. $0{,}75 \times 8 = 6$, yani 6 adım ilerle ve 18'e gel. Excel, R ve ders kitapları farklı yöntemler kullanabilir. Büyük veride fark önemsizdir; küçük veride rapora hangi yöntemi kullandığını yaz.

> **Gerçek hayatta:** Web servislerinde hız genelde ortalamayla değil, percentile'larla ölçülür: **p50, p95, p99 latency**. "Ortalama yanıt süresi 120 ms" iyi görünür, ama p99 = 3 saniye ise her 100 kullanıcıdan biri sayfanın donduğunu yaşıyor. SLA'lar (hizmet seviyesi anlaşmaları) çoğu zaman "isteklerin %99'u 500 ms'nin altında" diye yazılır.

## Five-number summary

Bir dağılımı beş sayıyla özetlemenin klasik yolu:

$$\text{min}, \quad Q_1, \quad \text{median}, \quad Q_3, \quad \text{max}$$

Yukarıdaki örnek için ($(n+1)$ yöntemiyle): 11, 12,5, 16, 19,5, 22. Bu beş sayı, bir sonraki konudaki **boxplot**'un iskeletidir. pandas'ın `describe()` çıktısı bunları (artı count, mean ve std) verir.

## z-score: elmalarla armutları karşılaştırmak

**z-score**, bir değerin ortalamadan kaç standard deviation uzakta olduğunu söyler:

$$z = \frac{x - \bar{x}}{s}$$

- $x$: baktığın değer; $\bar{x}$: ortalama; $s$: standard deviation.

- $z = 0$: tam ortalamada.
- $z = +2$: ortalamanın 2 SD üstünde.
- $z = -1{,}5$: ortalamanın 1,5 SD altında.

z-score'un birimi yoktur. Bu yüzden **farklı ölçekleri** karşılaştırmanın en basit yoludur.

### Worked example: iki iş başvurusu

İki aday farklı üniversitelerden geliyor:

- **Ayşe:** not ortalaması 3,4 / 4. Üniversitesinde ortalama 2,9, SD 0,4. $z = (3{,}4 - 2{,}9)/0{,}4 = 1{,}25$.
- **Mehmet:** not ortalaması 82 / 100. Üniversitesinde ortalama 70, SD 8. $z = (82 - 70)/8 = 1{,}5$.

Ham sayılar karşılaştırılamaz (3,4 ile 82). z-score'lar karşılaştırılabilir: Mehmet kendi okulunda göreceli olarak biraz daha iyi. (Elbette okulların zorluğu farklıysa bu karşılaştırma da eksik kalır: z-score sadece "kendi grubuna göre" konumu söyler.)

**Standardization:** bir kolonun bütün değerlerini z-score'a çevirmeye standardization denir. Sonuçta kolonun ortalaması 0, SD'si 1 olur. ML'de **StandardScaler** budur ve değerler arasındaki mesafeye bakan modeller için çok önemlidir (bunları ileride göreceğiz): yoksa birimi büyük olan feature (ör. maaş, TL cinsinden) küçük olanı (ör. yaş) ezer.

**z-score ve percentile ilişkisi:** veri yaklaşık normal ise z-score'dan percentile'a geçebilirsin: $z = 1$ ≈ 84. percentile, $z = 2$ ≈ 97,7. percentile. Veri çarpıksa bu dönüşüm yanlıştır; doğrudan percentile hesapla.

## Frequency table: veriyi saymak

**Frequency table**, değerlerin (ya da aralıkların) kaç kez görüldüğünü gösterir:

- **Frequency:** sayı.
- **Relative frequency:** oran (frequency / n). Farklı büyüklükteki grupları karşılaştırmak için.
- **Cumulative frequency:** o satıra kadarki toplam. "Kaç kişi 60'ın altında?" sorusunu doğrudan cevaplar.
- **Cumulative relative frequency:** cumulative oran. Bu sütun, **ECDF**'in (empirical CDF) ta kendisidir.

### Worked example: teslimat süreleri

Bir kargo firmasının 200 teslimatı:

| Süre (gün) | Frequency | Relative | Cumulative | Cumulative % |
|---|---|---|---|---|
| 1 | 46 | %23 | 46 | %23 |
| 2 | 78 | %39 | 124 | %62 |
| 3 | 44 | %22 | 168 | %84 |
| 4 | 20 | %10 | 188 | %94 |
| 5+ | 12 | %6 | 200 | %100 |

Tablodan hemen okunanlar:

- Mode: 2 gün.
- Median: cumulative % ilk kez %50'yi geçtiği satır: 2 gün.
- "%90 ihtimalle kaç günde?" Cumulative %, 4. günde %94: firma "teslimatların %90'ı 4 gün içinde" diyebilir, "3 gün içinde" diyemez (%84).

**Sürekli veride** önce aralıklar (bin'ler) belirlenir. Bin genişliği seçimi tabloyu (ve histogramı) çok değiştirir: çok geniş bin'ler detayı gizler, çok dar bin'ler gürültü üretir. Bunu dağılımı görmek konusunda bir simülasyonla inceleyeceğiz.

<!-- sim:percentile -->

Simülasyonda dene:

- Notunu 64'e (median'a yakın) getir: percentile rank ~50, z ≈ 0.
- Notunu 94'e çıkar: z ≈ +2,2. 60 kişilik sınıfta senden yüksek sadece 1 kişi var.
- Bin genişliğini 5, 10 ve 20 arasında değiştir: aynı veri, farklı tablo ve histogram. Hangi bin genişliğinde 18 alan öğrenci (bir outlier) en net görünüyor?

## Machine learning'de nerede?

Bu tablo ileriki konulara köprü. Buradaki model adlarını henüz bilmiyorsan şimdilik atlayabilirsin.

| Kavram | ML'deki yeri |
|---|---|
| Quantile | **Quantile transformer**, quantile binning (`KBinsDiscretizer(strategy='quantile')`), quantile regression, tahmin aralıkları |
| Percentile | Outlier eşikleri (ör. 1. ve 99. percentile ile **winsorizing / clipping**), latency izleme (p95, p99), anomaly skorları için eşik |
| z-score | StandardScaler, z-score tabanlı outlier tespiti, feature karşılaştırma |
| Five-number summary | `describe()`, ilk EDA kontrolü, data validation (ör. "max yaş 120'yi geçemez") |
| Frequency table | `value_counts()`, sınıf dengesi kontrolü, kategorik feature'ların kardinalitesi |
| Cumulative % | Lift ve gain chart'lar, Pareto analizi ("müşterilerin %20'si cironun %80'i") |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Çarpık veride z-score ile outlier aramak.**
- *Nasıl fark edilir:* sağa çarpık bir kolonda (gelir) |z| > 3 kuralı çok fazla "outlier" buluyor ya da büyük outlier'lar SD'yi şişirip diğerlerini gizliyor.
- *Nasıl çözülür:* percentile tabanlı eşikler (ör. 1. ve 99. percentile), IQR kuralı ya da robust z-score (median ve MAD ile) kullan; önce log transform düşün.

**2. Test verisini train'in istatistikleriyle değil kendi istatistikleriyle standardize etmek.**
- *Nasıl fark edilir:* `scaler.fit(X_test)` ya da bütün veri üzerinde `fit` sonra split; test skoru gerçekte olduğundan iyi çıkıyor (**data leakage**).
- *Nasıl çözülür:* scaler'ı **sadece train** üzerinde `fit` et, test'e `transform` uygula. En güvenlisi scikit-learn **Pipeline** kullanmak.

**3. Farklı percentile yöntemlerinin farklı sonuç vermesi.**
- *Nasıl fark edilir:* Excel, numpy ve SQL aynı veride farklı Q1/Q3 veriyor.
- *Nasıl çözülür:* yöntemi açıkça seç ve yaz (`np.percentile(x, 25, method='linear')`); raporlar arasında tutarlı ol.

**4. Ortalamayla SLA ya da hedef koymak.**
- *Nasıl fark edilir:* ortalama hedefte ama kullanıcı şikâyetleri artıyor; dağılımın kuyruğu uzun.
- *Nasıl çözülür:* p95/p99 gibi percentile hedefleri koy ve izle.

## Python

```python
import numpy as np
import pandas as pd

x = np.array([11, 12, 13, 16, 16, 17, 18, 21, 22])
print(np.percentile(x, [25, 50, 75]))                    # [13. 16. 18.] (linear)
print(np.percentile(x, [25, 75], method="weibull"))      # [12.5 19.5] ((n+1) yöntemi)

s = pd.Series(x)
print(s.describe())                                      # five-number summary + mean, std

# Percentile rank
from scipy import stats
notlar = np.array([45, 52, 60, 64, 66, 70, 72, 80, 85, 94])
print(stats.percentileofscore(notlar, 80, kind="mean"))  # 75.0 (eşit not yarım sayılır)

# z-score ve standardization
z = (notlar - notlar.mean()) / notlar.std(ddof=1)
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
X = notlar.reshape(-1, 1)
X_tr, X_te = train_test_split(X, random_state=0)
sc = StandardScaler().fit(X_tr)                          # sadece train!
X_te_z = sc.transform(X_te)

# Frequency table
teslim = pd.Series([1]*46 + [2]*78 + [3]*44 + [4]*20 + [5]*12)
ft = teslim.value_counts().sort_index().to_frame("frequency")
ft["relative"] = ft["frequency"] / ft["frequency"].sum()
ft["cumulative"] = ft["frequency"].cumsum()
ft["cumulative %"] = ft["relative"].cumsum()
print(ft)

# Sürekli veride bin'ler
pd.cut(notlar, bins=range(40, 101, 10), right=False).value_counts().sort_index()
```

## Sık yapılan hatalar

- **Percentile ile yüzdeyi karıştırmak.** Sınavda "%80 doğru" ile "80. percentile" farklı şeylerdir: zor bir sınavda %55 doğru bile 90. percentile olabilir.
- **Percentile'lar arasındaki farkları eşit sanmak.** 50. ile 60. percentile arasındaki puan farkı, 90. ile 99. arasındakinden çok daha küçük olabilir (normal dağılımda uçlar seyrektir).
- **z-score'u normal olmayan veride percentile'a çevirmek.** $z = 2$'nin %97,7 demesi sadece normal dağılımda doğrudur.
- **Kategorik veride cumulative frequency'yi anlamsız bir sırayla hesaplamak.** Cumulative sütunu sadece sıralanabilir (ordinal ya da sayısal) veride anlamlıdır. Renkler için cumulative frequency anlamsızdır.
- **Yuvarlanmış percentile'ları toplamak.** Relative frequency'ler yuvarlandığında toplamı %99 ya da %101 çıkabilir; bu bir hata değil, ama raporda not düş.

## Kendini test et

<details><summary><b>1. Bir koşucu 100 m'yi 11,2 saniyede (kulüp ortalaması 12,0, SD 0,4) koşuyor; bir maratoncu maratonu 190 dakikada (kulüp ortalaması 220, SD 20) bitiriyor. Kulübüne göre hangisi daha iyi?</b></summary>

Dikkat: süre ne kadar **küçükse** o kadar iyi.

- Koşucu: $z = (11{,}2 - 12{,}0)/0{,}4 = -2{,}0$. Ortalamadan 2 SD hızlı.
- Maratoncu: $z = (190 - 220)/20 = -1{,}5$. Ortalamadan 1,5 SD hızlı.

Kulübüne göre 100 m koşucusu daha iyi. ("Daha iyi" yönü işarete göre yorumlanmalı: burada daha negatif z daha iyi.)
</details>

<details><summary><b>2. Bir web servisinin 1.000 isteğinin yanıt süreleri: ortalama 150 ms, median 90 ms, p95 400 ms, p99 2.100 ms. Ekip "ortalama 150 ms, hedefimiz 200 ms, her şey yolunda" diyor. Ne dersin?</b></summary>

Ortalama hedefin altında, ama dağılım çok sağa çarpık (mean > median, p99 çok büyük). Her 100 istekten 1'i 2 saniyeden uzun sürüyor; her 20 istekten 1'i 400 ms'yi geçiyor. Bir sayfa 20 istek yapıyorsa, kullanıcıların büyük kısmı en az bir yavaş istekle karşılaşır.

Hedef p95 ya da p99 olarak konmalı (ör. "p99 < 500 ms") ve uzun kuyruğun nedeni (yavaş sorgular, cold start, timeout) araştırılmalı.
</details>

<details><summary><b>3. 20 değerlik bir veri setinde Q1 = 30, Q3 = 50. Veriye 1.000.000 değerinde tek bir kayıt eklenirse Q1, Q3 ve standard deviation ne olur?</b></summary>

Q1 ve Q3 neredeyse hiç değişmez: yeni değer sıralamanın en sonuna gider ve çeyreklerin pozisyonu sadece biraz kayar. Quantile'lar robust'tır.

Standard deviation ise devasa büyür (yüz binler mertebesinde), çünkü bu değer ortalamadan çok uzaktır ve sapmanın karesi alınır. Bu yüzden outlier şüphesi olan veride dağınıklığı IQR ile ölçmek daha güvenlidir.
</details>

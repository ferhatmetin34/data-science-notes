## Bu konu neden var?

"Daha çok çalışan öğrenciler daha yüksek not alıyor mu?", "Daire eskidikçe fiyatı düşüyor mu?", "Müşteri hizmetlerini daha sık arayan müşteriler ayrılıyor mu?" Bunların hepsi iki değişkenin **birlikte hareket edip etmediğini** soruyor. **Covariance** ve **correlation** bu soruyu bir sayıya çevirir.

Correlation, data science'ta muhtemelen en çok kullanılan ve en çok yanlış kullanılan sayıdır. Feature selection'da, gereksiz feature'ları bulmakta, leakage yakalamakta ve her EDA raporunda kullanılır. Aynı zamanda sayısız yanlış manşetin de arkasındadır, çünkü correlation iki şeyin **neden** birlikte hareket ettiği hakkında hiçbir şey söylemez.

> **Gerçek hayatta:** Bir dizi-film platformu, daha çok film puanlayan kullanıcıların ayda daha çok saat izlediğini buluyor (r = 0,6). Etkileşim dashboard'ları için bilmesi güzel. Ama "kullanıcıları film puanlamaya zorlayalım ki daha çok izlesinler" sonucu çıkmaz: çok izleyenlerin puanlayacak daha çok filmi vardır, o kadar.

## Covariance: "birlikte hareket etmek"

Her gözlemi al ve iki soru sor: x ortalamasının üstünde mi altında mı? y ortalamasının üstünde mi altında mı?

- İkisi de üstte ya da ikisi de altta → $(x_i - \bar{x})(y_i - \bar{y})$ çarpımı **pozitif**: bu nokta "birlikte hareket" yönünde oy veriyor.
- Biri üstte biri altta → çarpım **negatif**: bu nokta ters yönde hareket için oy veriyor.

**Covariance** bu oyların ortalamasıdır:

$$\text{Cov}(X,Y) = \frac{1}{n-1}\sum_{i=1}^{n} (x_i - \bar{x})(y_i - \bar{y})$$

- $x_i, y_i$: $i$'nci gözlemin iki değişkendeki değerleri; $\bar{x}, \bar{y}$: ortalamalar; $n$: gözlem sayısı.

Resimle düşün: noktadan iki ortalama çizgisinin kesiştiği yere bir **dikdörtgen** çiz. Alanı, çarpımın büyüklüğüdür. Birlikte hareket eden noktalarda alan artı, ters hareket edenlerde eksi sayılır. Aşağıdaki simülasyonda bu dikdörtgenleri göreceksin.

**Çözümlü örnek.** 5 öğrenci, çalışma saati ve sınav notu:

| Öğrenci | Saat $x$ | Not $y$ | $x - \bar{x}$ | $y - \bar{y}$ | Çarpım |
|---|---|---|---|---|---|
| 1 | 1 | 50 | −2 | −14 | 28 |
| 2 | 2 | 55 | −1 | −9 | 9 |
| 3 | 3 | 65 | 0 | 1 | 0 |
| 4 | 4 | 70 | 1 | 6 | 6 |
| 5 | 5 | 80 | 2 | 16 | 32 |

$\bar{x} = 3$, $\bar{y} = 64$. Çarpımların toplamı = 75. Cov = 75 / 4 = **18,75** (saat × puan).

**Covariance'ın sorunu:** büyüklüğü birimlere bağlıdır. Çalışma süresini saat yerine dakika olarak ölç, covariance 1.125 olur, oysa ilişki hakkında hiçbir şey değişmedi. Yani bir covariance'ın **işaretini** okuyabilirsin, ama **büyüklüğünü** okuyamazsın.

Not: bir değişkenin kendisiyle covariance'ı variance'ıdır: $\text{Cov}(X,X) = s_X^2$.

## Pearson correlation: birimsiz covariance

Covariance'ı iki standard deviation'a böl, birimler sadeleşir:

$$r = \frac{\text{Cov}(X,Y)}{s_X \, s_Y}, \qquad -1 \le r \le 1$$

Öğrenciler için: $s_X = 1{,}58$, $s_Y = 11{,}94$, yani $r = 18{,}75 / (1{,}58 \times 11{,}94) = $ **0,99**. Dakika cinsinden de 0,99.

$r$ nasıl okunur:
- **+1:** bütün noktalar yükselen düz bir çizgi üzerinde. **−1:** hepsi alçalan düz bir çizgi üzerinde. **0:** **doğrusal** bir ilişki yok.
- |r| için kaba bir rehber: < 0,1 önemsiz, 0,1-0,3 zayıf, 0,3-0,7 orta, > 0,7 güçlü. (Alana çok bağlı: sosyal bilimlerde 0,3 dikkat çekicidir, fizikte 0,9 hayal kırıklığı olabilir.)
- $r^2$, y'nin variance'ının x'teki düz bir çizgiyle "açıklanan" payıdır. r = 0,5 → sadece %25.
- **r eğim değildir.** Gürültülü noktalı dik bir çizginin r'si, sıkı noktalı yatık bir çizginin r'sinden düşük olabilir.

<!-- sim:corrlab -->

Denemen gerekenler:
- "Pozitif doğrusal": bir noktayı sağ alta doğru uzağa sürükle. Tek bir pembe dikdörtgenin r'yi nasıl aşağı çektiğini izle.
- "İlişki yok + 1 outlier": Pearson ilişki var diyor, Spearman ve Kendall neredeyse kıpırdamıyor. Sağ üstteki noktayı bulutun içine sürükle, Pearson çöker.
- "Monoton ama eğri": Spearman ≈ 1, Pearson daha küçük.
- "U şekli": üçü de 0'a yakın, oysa y neredeyse x'in bir fonksiyonu.

## Spearman ve Kendall: sıraların correlation'ı

**Spearman ρ** her değeri **sırasıyla** (1., 2., 3., ...) değiştirir ve sıralar üzerinde Pearson hesaplar. Yani ilişkinin düz bir çizgi olup olmadığını değil, **monoton** olup olmadığını (hep artan ya da hep azalan) ölçer.

$$\rho = 1 - \frac{6 \sum d_i^2}{n(n^2 - 1)} \quad (d_i = \text{sıra farkı, eşitlik yoksa})$$

- $\rho$: Spearman correlation; $d_i$: $i$'nci gözlemin iki sıralamadaki sıra farkı; $n$: gözlem sayısı.

**Elle örnek.** İki jüri 5 şarabı sıralıyor. Birincinin sırası 1, 2, 3, 4, 5; ikincinin sırası 2, 1, 3, 5, 4. Sıra farklarının kareleri 1, 1, 0, 1, 1, toplamı 4. $\rho = 1 - \frac{6 \times 4}{5 \times 24} = 0{,}8$: jüriler büyük ölçüde aynı fikirde.

Avantajları: outlier'lara karşı robust (en uç nokta ne kadar uzakta olursa olsun sadece "n. sıra"dır), **ordinal** veride çalışır (memnuniyet 1-5, eğitim seviyesi), ve eğri ama monoton ilişkileri yakalar (ör. maaş ile deneyim yılı, zamanla düzleşir).

**Kendall τ** gözlem **çiftlerine** bakar. Bir çift, x'i büyük olanın y'si de büyükse **concordant** (uyumlu), değilse **discordant** (uyumsuz) sayılır.

$$\tau = \frac{(\#\text{concordant}) - (\#\text{discordant})}{n(n-1)/2}$$

**Elle örnek.** Aynı 5 şaraptan $5 \times 4 / 2 = 10$ çift çıkar. Jüriler yalnızca iki çiftte ters düşüyor: 1 ile 2 ve 4 ile 5. Uyumlu 8, uyumsuz 2: $\tau = (8 - 2)/10 = 0{,}6$.

Doğrudan bir olasılık olarak okunur: τ = 0,4, rastgele seçilen bir çiftin uyumlu olma olasılığının uyumsuz olma olasılığından 40 puan fazla olduğu demektir. Genelde Spearman'dan küçük çıkar, ve küçük örneklemlerde ve çok sayıda eşit değerde daha iyi davranır.

> **Gerçek hayatta:** İki jüri üyesi 10 şarabı sıralıyor. Puanlarına Pearson uygulamak doğru araç değil: biri 60-70 arası puan veriyor, diğeri 20-95 arası. Önemli olan şarapları aynı **sıraya** koyup koymadıkları. Spearman ya da Kendall buna cevap verir. Arama motorları da iki sonuç sıralamasını karşılaştırmak için Kendall τ'yu aynı şekilde kullanır.

| | Pearson | Spearman | Kendall |
|---|---|---|---|
| Ölçtüğü | Doğrusal ilişki | Monoton ilişki | Monoton ilişki (çiftler) |
| Veri | Sayısal | Sayısal ya da ordinal | Sayısal ya da ordinal |
| Outlier'lar | Çok hassas | Robust | Robust |
| Yorum | $r^2$ = açıklanan variance | Sıraların Pearson'ı | P(uyumlu) − P(uyumsuz) |

## Categorical değişkenler için correlation

| Değişkenler | Ölçü | Fikir |
|---|---|---|
| Sayısal – ikili (0/1) | **Point-biserial** | 0/1 değişkenle Pearson. İki grubun ortalamaları yayılıma göre çok farklıysa büyük çıkar |
| İkili – ikili | **Phi (φ)** | İki 0/1 değişkende Pearson. Confusion matrix için adı **MCC** |
| Categorical – categorical (istenen sayıda seviye) | **Cramér's V** | χ² test'e dayanır: crosstab "bağımsız" durumdan ne kadar uzak. 0 ile 1 arası, yönü yok |
| Sayısal – categorical (çok seviye) | **Correlation ratio η** | Karesi (η²), sayısal değişkenin variance'ının gruplarca açıklanan payıdır |

**Çözümlü örnek (phi ve Cramér's V).** Önceki konudaki churn tablosu:

| | Kaldı | Ayrıldı | Toplam |
|---|---|---|---|
| Aylık | 420 | 180 | 600 |
| Yıllık | 380 | 20 | 400 |
| Toplam | 800 | 200 | 1000 |

$$\varphi = \frac{ad - bc}{\sqrt{(a+b)(c+d)(a+c)(b+d)}} = \frac{420 \cdot 20 - 180 \cdot 380}{\sqrt{600 \cdot 400 \cdot 800 \cdot 200}} = \frac{-60.000}{195.959} = -0{,}31$$

- $a, b, c, d$: 2×2 tablonun dört hücresi (üst satır $a, b$; alt satır $c, d$). Paydadaki toplamlar, satır ve sütun toplamlarıdır.

İşaret, kategorileri nasıl kodladığına bağlıdır (burada: yıllık olmak ile ayrılmak negatif ilişkili). 2×2 bir tablo için Cramér's V = |φ| = **0,31**, orta bir ilişki. Ayrıca $\chi^2 = N \varphi^2 = 1000 \times 0{,}094 = 94$.

> **Gerçek hayatta:** Bir banka, hangi categorical alanların kredi temerrüdüyle ilişkili olduğunu bilmek istiyor: il (81 seviye), meslek (40 seviye), medeni durum (4 seviye). Her alan için "temerrüt evet/hayır"a karşı bir Cramér's V, alanların seviye sayıları farklı olsa da hepsini tek bir tabloda sıralar.

## Correlation matrix ve heatmap

Çok sayıda sayısal sütun varsa **her çiftin** correlation'ını hesapla ve bir matrise koy. Matris simetriktir, köşegeninde 1'ler vardır. Bir **heatmap** hücreleri renklendirir, desenler göze çarpar.

<!-- fig:corrheat -->

Neye bakılır:
- **Hangi feature'lar target'la en çok ilişkili?** (İlk, kaba bir feature sıralaması.)
- **Hangi feature'lar birbiriyle güçlü ilişkili?** (|r| > 0,8 → aynı bilgiyi taşıyorlar: **multicollinearity**.)
- **Target'la şüpheli derecede yüksek correlation** (r = 0,98)? Çoğu zaman **leakage**: feature target'tan hesaplanmış ya da ondan sonra kaydedilmiş.

## Anscombe dörtlüsü: önce her zaman çiz

<!-- fig:anscombe -->

Mean'leri, variance'ları, correlation'ı (0,816) ve regression doğrusu aynı olan dört veri seti. Sadece biri "r = 0,82" ile iyi özetleniyor. **Bir correlation katsayısı asla bir scatter plot'un yerini tutmaz.**

## Correlation gerçek mi? (bir test)

Bağımsız değişkenler için bile bir örneklem correlation'ı asla tam 0 çıkmaz. Gözlenen bir r'nin sadece şans olup olamayacağını görmek için test et.

Bu bölümdeki H0, α ve p kavramlarını ileride, hypothesis testing bölümünde baştan anlatacağız. Şimdilik şu yeter: H0 "ilişki yok" varsayımıdır. p, ilişki gerçekten yokken bu kadar güçlü bir sonucun şansla çıkma olasılığıdır. p, α sınırından (burada %5) küçükse H0'dan vazgeçeriz.

**Örnek.** 30 müşteri için, müşteri hizmetlerini arama sayısı ile kaç aydır müşteri oldukları arasındaki correlation r = −0,40. Bu gerçek mi?

- **H0:** popülasyonda doğrusal bir ilişki yok. $\rho = 0$.
- **H1:** doğrusal bir ilişki var. $\rho \neq 0$.
- **Test istatistiği:** $t = \dfrac{r\sqrt{n-2}}{\sqrt{1-r^2}} = \dfrac{-0{,}40 \times \sqrt{28}}{\sqrt{1 - 0{,}16}} = \dfrac{-2{,}117}{0{,}917} = -2{,}31$, serbestlik derecesi $n - 2 = 28$.
- **Karar:** α = 0,05'te (çift yönlü, df = 28) kritik değer ±2,048. |−2,31| > 2,048, yani p ≈ 0,029 < 0,05: **H0 reddedilir**.
- **Sonuç:** daha çok arayan müşteriler daha az aydır müşteri olma eğiliminde. n = 30 ile bunun saf şans olması pek olası değil. (Yine de hangisinin hangisine yol açtığını söylemez.)

Öbür taraf: n = 10.000 ile r = 0,03 bile "anlamlı" çıkar (p < 0,01), ama variance'ın %0,09'unu açıklar. **Anlamlı, önemli demek değildir.** Sadece p'yi değil, her zaman r'yi (effect size) ve bir confidence interval'ı raporla.

## Doğrusalın ötesi: mutual information

Pearson, Spearman ve Kendall bir U şeklini, bir çemberi ya da bir sinüs dalgasını kaçırır. Bilgi teorisinden gelen **mutual information (MI)** **her türlü** bağımlılığı ölçer: X'i bilmek Y hakkındaki belirsizliği ne kadar azaltıyor. MI = 0 sadece değişkenler gerçekten bağımsızsa olur.

- `sklearn.feature_selection.mutual_info_regression` / `mutual_info_classif` bunu veriden tahmin eder (k-nearest neighbours ile).
- Dezavantajları: işareti yok ("pozitif/negatif" yok), sürekli değişkenler için sabit bir üst sınırı yok, ve daha çok veri ister.
- Diğer seçenekler: **distance correlation** (sadece bağımsızlıkta 0), ya da basitçe çizmek.

> **Gerçek hayatta:** Enerji talebi için bir model: sıcaklık ile elektrik tüketimi arasında r ≈ 0,05. Ama tüketim soğuk günlerde (ısıtma) **ve** sıcak günlerde (klima) yüksek: bir U şekli. Pearson "işe yaramaz feature" der, MI "en önemlilerden biri" der. Bir tree modeli ya da |sıcaklık − 18°C| feature'ı bunu yakalar.

## Correlation, causation değildir

Dondurma satışları ile boğulma vakaları güçlü şekilde ilişkilidir. Dondurma boğulmaya yol açmaz: ikisini de **sıcak hava** tetikler.

```mermaid
graph TD
  T[Sıcak hava] --> I[Dondurma satışı]
  T --> D[Denize girme → boğulma]
  I -. correlation, ok yok .- D
```

A ile B ilişkiliyse olası açıklamalar:
1. **A, B'ye yol açıyor.**
2. **B, A'ya yol açıyor** (ters nedensellik): polisi çok olan şehirlerde suç da çok. Daha olası: çok suç → çok polis.
3. **Üçüncü bir C değişkeni ikisine de yol açıyor** (**confounder**): dondurma, boğulma ve yaz.
4. **Seçilim:** veride sadece filtrelenmiş bir grup var (ör. sadece kabul edilen öğrenciler, sadece şikâyet eden müşteriler). Buna "Veri tuzakları"nda bakacağız.
5. **Şans:** birbiriyle ilgisiz 1.000 değişken çiftini test et, bazıları güçlü correlation verir. Trendi olan iki zaman serisi (ör. her yıl büyüyen iki miktar) neredeyse her zaman ilişkili çıkar (**spurious correlation**).

Causation iddia etmek için bir deney (A/B test, randomization) ya da causal inference yöntemleri gerekir. Onların ileride kendi bölümleri var.

## ML'de nerede çıkar?

Bu tablo ileriki konulara köprü. Buradaki model adlarını henüz bilmiyorsan şimdilik atlayabilirsin.

| Yer | Correlation nasıl kullanılır |
|---|---|
| Feature selection (filter) | Feature'ları target'la \|r\|, Spearman ya da MI'a göre sırala; hızlı bir ilk eleme |
| Multicollinearity | Yüksek ilişkili feature'lar linear model katsayılarını kararsız yapar; heatmap ya da **VIF** ile kontrol et |
| Gereksizlik | \|r\| > 0,95 olan iki feature'dan birini at, model daha basit ve hızlı olur |
| Leakage avı | Target'la r ≈ 1 olan bir feature şüphelidir |
| PCA | PCA, covariance (ya da correlation) matrisinin eigen-decomposition'ıdır |
| Model değerlendirme | Sıralama görevleri için tahmin ile gerçek değer arasında Spearman; classification için MCC (phi) |
| Zaman serisi | Autocorrelation: bir serinin kendi geçmişiyle correlation'ı |

## Sorunlar ve çözümleri

**1. Tek bir outlier bir correlation yaratıyor (ya da saklıyor).**
- *Nasıl anlarsın:* scatter plot; Pearson ile Spearman çok farklı; en uç nokta olmadan r'yi yeniden hesapla.
- *Çözüm:* noktayı incele (hata mı gerçek mi?); Spearman/Kendall raporla; robust yöntemler kullan.
- *Örnek:* 29 rastgele nokta (r ≈ 0) artı köşede uzak bir nokta → r ≈ 0,4. Spearman 0,1 civarında kalır. Noktayı çıkarınca r ≈ 0.

**2. Güçlü ama doğrusal olmayan bir ilişki "ilişki yok" gibi görünüyor.**
- *Nasıl anlarsın:* r ≈ 0 ama scatter plot bir desen gösteriyor; MI yüksek.
- *Çözüm:* elemede MI ya da distance correlation kullan; feature'ı dönüştür (ör. kare, |x − c|); doğrusal olmayanı yakalayan modeller kullan (tree'ler, spline'lar).

**3. Kısıtlı aralık (restricted range) bir correlation'ı saklıyor.**
- *Nasıl anlarsın:* veri olası aralığın sadece dar bir kısmını kapsıyor (ör. sadece kabul edilen öğrenciler, sadece onaylanan krediler).
- *Çözüm:* grup içindeki r'nin bütün popülasyondaki r'yi olduğundan düşük gösterdiğini bil; mümkünse bütün aralıktan veri topla.
- *Örnek:* giriş sınavı puanı ile üniversite not ortalaması arasında bütün adaylarda r ≈ 0,5, ama kabul edilen öğrencilerde (hepsi yüksek puanlı) sadece ≈ 0,2.

**4. Multicollinearity.**
- *Nasıl anlarsın:* feature'lar arasında |r| > 0,8; VIF > 5-10; bir feature'ı çıkarınca linear model katsayıları işaret değiştiriyor ya da çok değişiyor.
- *Çözüm:* feature'lardan birini at ya da birleştir (ör. oda başına m²), Ridge regularization ya da PCA kullan.

**5. Trendli zaman serileri arasında sahte (spurious) correlation.**
- *Nasıl anlarsın:* iki serinin de trendi var; ham değerlerde r yüksek ama değişimlerde küçük.
- *Çözüm:* **farkların** (aydan aya değişimlerin) ya da trendi çıkarılmış serilerin correlation'ına bak.

**6. Çok sayıda karşılaştırma.**
- *Nasıl anlarsın:* yüzlerce çift için correlation hesapladın ve en yükseğini raporluyorsun.
- *Çözüm:* bazı büyük r'lerin şans eseri çıkacağını bekle; yeni veride doğrula ya da multiple testing düzeltmesi yap (hypothesis testing bölümünde).

## Python

```python
import numpy as np
import pandas as pd
from scipy import stats
import seaborn as sns

hours = np.array([1, 2, 3, 4, 5])
score = np.array([50, 55, 65, 70, 80])
print(np.cov(hours, score)[0, 1])             # 18.75
print(np.corrcoef(hours, score)[0, 1])        # 0.993

r, p = stats.pearsonr(hours, score)
rho, p_s = stats.spearmanr(hours, score)
tau, p_k = stats.kendalltau(hours, score)

# Correlation matrix ve heatmap
df = pd.DataFrame(np.random.default_rng(0).normal(size=(200, 4)), columns=list("abcd"))
df["e"] = df.a * 0.9 + np.random.default_rng(1).normal(0, 0.3, 200)
corr = df.corr(method="pearson")              # ya da "spearman", "kendall"
mask = np.triu(np.ones_like(corr, dtype=bool), k=1)
sns.heatmap(corr, mask=mask, annot=True, fmt=".2f", cmap="RdBu_r", vmin=-1, vmax=1)

# Point-biserial (sayısal vs 0/1)
discount = np.array([0, 0, 1, 1, 0, 1, 1, 0])
basket = np.array([120, 90, 210, 180, 100, 240, 160, 130])
print(stats.pointbiserialr(discount, basket))

# Crosstab'tan Cramér's V
table = np.array([[420, 180], [380, 20]])
chi2 = stats.chi2_contingency(table, correction=False)[0]
V = np.sqrt(chi2 / (table.sum() * (min(table.shape) - 1)))
print(round(V, 2))                            # 0.31

# Mutual information U şeklini yakalar
from sklearn.feature_selection import mutual_info_regression
x = np.linspace(-3, 3, 500); y = x**2 + np.random.default_rng(2).normal(0, 0.5, 500)
print(np.corrcoef(x, y)[0, 1], mutual_info_regression(x.reshape(-1, 1), y))

# Multicollinearity için VIF
from statsmodels.stats.outliers_influence import variance_inflation_factor
X = df.assign(const=1)
print([variance_inflation_factor(X.values, i) for i in range(X.shape[1] - 1)])
```

## Sık yapılan hatalar

- **r = 0'ı "ilişki yok" diye okumak.** **Doğrusal** bir ilişki yok demektir. Çiz.
- **r'yi eğim diye okumak.** r = 0,9, "x'in her birimi için y 0,9 artar" demek değildir.
- **Farklı değişken çiftlerinin covariance'larını karşılaştırmak.** Büyüklükleri birimlere bağlı; correlation'ları karşılaştır.
- **Farklı gruplardan gelen correlation'ların doğrudan ortalamasını almak**, ya da toplulaştırılmış veride (il ortalamaları) r hesaplayıp bireylere uygulamak (**ecological fallacy**).
- **Az seviyeli ordinal kodlarda (1-5) Pearson kullanmak:** Spearman ya da Kendall kullan.
- **Correlation'dan causation sonucu çıkarmak**, özellikle kulağa makul gelen bir hikâye varsa.

## Kendini test et

<details><summary><b>1. Bir ev fiyatı veri setinde fiyat ile m² arasında r = 0,85. m²'yi square feet'e çeviriyorsun (1 m² = 10,76 ft²). Covariance'a ve r'ye ne olur?</b></summary>

Covariance 10,76 ile çarpılır (m²'nin birimini taşır). r 0,85'te kalır: doğrusal bir birim değişikliği (pozitif bir sabitle çarpmak, bir sabit eklemek) correlation'ı asla değiştirmez. **Negatif** bir sabitle çarpsaydın r'nin işareti dönerdi.
</details>

<details><summary><b>2. Bir veri setinde Pearson r = 0,65, Spearman ρ = 0,12. Scatter plot muhtemelen neye benziyor?</b></summary>

Pearson, Spearman'dan çok büyük: sıralar neredeyse uyuşmuyor, ama ham değerler uyuşuyor. Tipik sebep köşedeki **birkaç uç nokta** (ör. iki değişkende de çok büyük bir ya da iki müşteri), verinin büyük kısmında ise neredeyse hiç ilişki yok. Çizerek ve o noktalar olmadan r'yi yeniden hesaplayarak kontrol et. Ters desen (Spearman, Pearson'dan çok büyük) eğri ama monoton bir ilişkiye işaret ederdi.
</details>

<details><summary><b>3. Bir şehirde ilçe başına hastane sayısı ile ilçe başına ölüm sayısı pozitif ilişkili (r = 0,7). Bir meclis üyesi hastaneleri kapatmayı öneriyor. Yanlış olan ne, hangi değişkenlere bakarsın?</b></summary>

"Hastaneler ölüme yol açıyor" dışında birkaç açıklama var:
- **Confounder:** nüfus. Büyük ilçelerde hem daha çok hastane **hem** daha çok ölüm var. Sayıları değil oranları (1.000 kişi başına ölüm) karşılaştır.
- **Ters nedensellik / seçilim:** hastalar hastanesi olan ilçelere gider, yani ölümler hastanelerin olduğu yerde kaydedilir.
- Bakılacaklar: nüfus, yaş yapısı, ölüm yerine göre değil **ikamet yerine** göre 1.000 kişi başına ölüm, ve ideal olarak benzer vakalarda hasta başına ölüm.
</details>

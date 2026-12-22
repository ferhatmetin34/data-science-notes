## Bu konu neden var?

**Exploratory data analysis (EDA)**, bir veri setiyle yaptığın ilk sohbettir. Herhangi bir modelden önce tabloda gerçekte ne olduğuna bakarsın: ne kadar büyük, her sütun ne anlama geliyor, ne eksik, ne bozuk, ne şaşırtıcı, ve sütunlar tahmin etmek istediğin şeyle nasıl ilişkili.

EDA'yı atlamak data science'taki en pahalı kestirmedir. Modeller tekrar eden satırlarla, imkânsız değerlerle, "bilinmiyor" anlamına gelen 999 gibi kodlarla ve cevabı gizlice içeren sütunlarla seve seve eğitilir. Harika validation skorları verirler, sonra gerçek kullanımda (production) çuvallarlar. EDA, bu sorunları hâlâ ucuzken yakalamanın yoludur.

> **Gerçek hayatta:** Bir ekip, hangi hastane hastalarının yoğun bakıma ihtiyaç duyacağını tahmin eden bir model kuruyor. Bir haftada %99 AUC'ye ulaşıyor. (AUC, modelin iki grubu ne kadar iyi ayırdığını ölçer; %100 kusursuz demektir.) Geç yapılan bir EDA sırasında biri, "verilen ilaç sayısı" feature'ının yoğun bakımın **içinde** verilen ilaçları da kapsadığını fark ediyor. Model sonucu tahmin etmiyor, okuyormuş. Başta on dakikalık bir EDA iki ayı kurtarırdı.

## EDA kontrol listesi

Dışarıdan içeriye pratik bir sıra:

1. **Bağlamı anla.** Bir satır neyi temsil ediyor (bir müşteri mi? bir işlem mi? bir gün mü)? Veri nasıl ve ne zaman toplandı? Target ne, ve tahmin **ne zaman** yapılıyor?
2. **İlk bakış.** Boyut (satır × sütun), ilk satırlar, veri tipleri, bellek boyutu.
3. **Veri kalitesi.**
   - Missing value'lar: kaç tane, hangi sütunlarda, ve hangi **desende**?
   - **Duplicate** satırlar (birebir aynı olanlar ve ID'ye göre).
   - **Yanlış tipler:** metin olarak saklanmış sayılar ("1.250,00"), string olarak tarihler, sayı olarak ID'ler.
   - **İmkânsız değerler:** 250 yaş, negatif fiyatlar, gelecekteki tarihler, −1 / 999 / 9999 gibi kodlar.
   - **Tutarsız kategoriler:** "İstanbul", "istanbul", "IST".
   - **Cardinality:** unique değer sayısı. 1 → sabit sütun. Satır sayısına eşit → bir ID.
4. **Univariate analiz.** Her seferinde bir sütun: dağılım, merkez, yayılım, çarpıklık, outlier'lar (sayısal); frekanslar ve nadir seviyeler (categorical).
5. **Target analizi.** Target'ın dağılımı (sınıf dengesi, çarpıklık). Her feature'ın target'a karşı durumu. **Leakage** ara: tahmin anında elde olmayacak bilginin veriye sızması.
6. **Bivariate ve multivariate analiz.** Feature'lar arası ilişkiler: correlation matrix, scatter plot'lar, crosstab'lar, groupby tabloları. Gereksiz feature'lar, etkileşimler, segmentler.
7. **Soruları ve kararları yaz.** Her bulgu bir aksiyona dönüşür: çıkar, düzelt, dönüştür, veri sahibine sor ya da bir feature üret.

> **Gerçek hayatta:** Bir e-ticaret analistine 2 milyon sipariş geliyor. Sadece 1. adım her şeyi değiştiriyor: bir satırın bir siparişin bir **ürün kalemi** olduğu, bir siparişin kendisi olmadığı ortaya çıkıyor. Satırlar üzerinden hesaplanan "ortalama sipariş tutarı" 3 kat yanlış olurdu. Bir satırın ne olduğunu anlamak her istatistikten önce gelir.

## Univariate, bivariate, multivariate

| Seviye | Soru | Sayısal | Categorical |
|---|---|---|---|
| **Univariate** (1 değişken) | Bu sütun neye benziyor? | Histogram, boxplot, describe(), skewness | Frequency table, bar chart, seviye sayısı |
| **Bivariate** (2 değişken) | İki sütun nasıl ilişkili? | Scatter, correlation (sayısal–sayısal); grup başına boxplot (sayısal–categorical) | Crosstab, satır %, Cramér's V |
| **Multivariate** (3+) | İlişkiler gruplara göre değişiyor mu? Kümeler var mı? | Pair plot, correlation heatmap, üçüncü bir değişkene göre renk/facet, PCA | İki gruplama değişkenli pivot table'lar, mosaic |

Sürprizler multivariate analizdedir: genelde geçerli olan bir ilişki her grubun içinde tersine dönebilir (Simpson paradoksu, sonraki konu), ve tek başına zararsız görünen iki feature birlikte bir segmenti ortaya çıkarabilir.

## Missing value'lar: desen önemlidir

Missing value'ları saymak yetmez. Bir değerin **neden** eksik olduğu, onunla ne yapabileceğine karar verir:

| Tür | Anlamı | Örnek | Sonucu |
|---|---|---|---|
| **MCAR** (missing completely at random) | Eksiklik hiçbir değişkenle ilgili değil | Bir sensör ölçümlerin %2'sini rastgele kaçırıyor | Satırları silmek veri kaybettirir ama sonuçları yanlı yapmaz |
| **MAR** (missing at random) | Eksiklik **gözlenen başka** değişkenlere bağlı | Genç müşteriler gelir sorusunu daha sık atlıyor | Satırları silmek veriyi yanlı yapar (daha az genç); boşlukları diğer değişkenlere bakarak tahmini değerlerle doldur (**impute** et) |
| **MNAR** (missing not at random) | Eksiklik **eksik değerin kendisine** bağlı | Yüksek gelirliler gelirlerini söylemek istemiyor | Zor: hiçbir imputation tam düzeltmez; bir "eksikti" flag'i çoğu zaman yardımcı olur |

Nasıl bakılır: bir **missingness matrix** (satır × sütun, boş hücreler renkli), gruba göre missing % (ör. yaş bandına göre, target'a göre), ve farklı sütunların "boş mu" göstergeleri arasındaki correlation.

> **Gerçek hayatta:** Bir kredi veri setinde "şu anki işyerindeki yıl" başvuranların %18'inde boş. Bir crosstab, dolu olanlarda temerrüt oranının %3, boş olanlarda %11 olduğunu gösteriyor. Burada "boş" bir sinyal (çoğu zaman serbest çalışanlar ya da işsizler). Median ile doldurmak bu sinyali siler; bir `employer_years_missing` flag'i eklemek onu korur.

## Target analizi ve leakage ipuçları

Önce target'a bak: nasıl dağılmış? %95/%5'lik bir bölünme, accuracy'nin işe yaramayacağı ve split'lerin stratified olması, yani train ve test'te aynı sınıf oranının korunması gerektiği anlamına gelir. Çok çarpık sayısal bir target (fiyatlar, süreler) log dönüşümü isteyebilir.

Sonra her feature'a target'a **karşı** bak (kategori başına churn oranı, bin başına target ortalaması). Aranacak iki şey:
- **Faydalı sinyal:** target oranı genel orandan net şekilde farklı olan, yeterli n'e sahip gruplar.
- **Leakage:** tahmin anında var olmayacak bilgi. Uyarı işaretleri:
  - Tek bir feature target'ı neredeyse mükemmel tahmin ediyor (AUC > 0,95, %0 ya da %100'lük bir kategori).
  - Sadece bir sınıf için dolu olan bir sütun (ör. "iptal nedeni", "iade tarihi").
  - Tahmin anından sonraki zaman damgaları (müşteri ayrıldıktan sonra güncellenen "son giriş").
  - Target'tan türetilmiş sütunlar (ör. "temerrüde düştü mü" tahmin edilirken "toplam ödenen").

## Dene: bir EDA turu

<!-- sim:edatour -->

Denemen gerekenler:
- Adımları 1'den 5'e sırayla gez ve alttaki "Bulunan sorunlar" listesinin 8'e ulaşmasını izle.
- 3. adımda önce `age`, sonra `city` sütununu seç: imkânsız yaşları ve aynı şehrin farklı yazımlarını bul.
- 4. adımda `cancel_reason` sütununu seç: neden modele giremeyeceğini düşün.

## Baştan sona bir EDA

Simülasyondaki veri seti, yazılı bir EDA raporu olarak: 306 satır, her satır bir müşteri, target `churn` (1 = sonraki 3 ay içinde ayrıldı).

| Adım | Bulgu | Karar |
|---|---|---|
| İlk bakış | 306 × 11; 6 birebir duplicate satır | Duplicate'leri sil (300 satır). Veri ekibine export'un neden satır tekrarladığını sor |
| İlk bakış | `customer_id` her satırda unique | Feature olarak çıkar (index olarak tut) |
| İlk bakış | `country`'nin 1 unique değeri var | Çıkar |
| İlk bakış | Churn oranı ≈ %22 | Stratified train/test split; precision, recall, PR-AUC ile değerlendir |
| Missing | `income` %25 boş: 30 yaş altında %50, 30 ve üstünde %15 (MAR) | Satırlar silinmemeli. `income_missing` ekle, yaş bandına göre impute et |
| Missing | `cancel_reason` tam olarak churn = 0 olduğunda boş | **Leakage**: feature'lardan çıkar |
| Univariate | `age`'de 250, 999, −1 var | NaN yap; impute et; veri sahibine bildir |
| Univariate | `city`'de "istanbul", "IST" var | "İstanbul"a eşle |
| Univariate | `bill`, `income` sağa çarpık | Linear modeller için log dönüşümü; tree'lerin ihtiyacı yok |
| Target | Aylık sözleşme, çok destek araması, kısa süre → yüksek churn | Güçlü aday feature'lar; `calls_per_month = calls / tenure` düşün |
| Multivariate | Feature'lar arasında \|r\| > 0,8 yok | Multicollinearity için bir şey yapmaya gerek yok |

Bu tablonun her satırı, başka birinin kontrol edip itiraz edebileceği bir cümle. EDA'yı faydalı yapan budur: sadece grafiklerle değil, **kararlarla** biter.

## Otomatik profiling raporları

**ydata-profiling** (eski adıyla pandas-profiling), **sweetviz** ve **dtale** gibi kütüphaneler tek satırla tam bir HTML raporu üretir: tipler, missing value'lar, dağılımlar, correlation'lar, duplicate'ler, uyarılar.

Harika bir **başlangıçtır**, ve mekanik sorunları hızla yakalarlar (sabit sütunlar, yüksek cardinality, yüksek missing %, çarpıklık). Sınırları:
- Bir satırın ne anlama geldiğini, tahminin ne zaman yapıldığını ya da hangi sütunların leakage olacağını bilmezler. **Leakage istatistik değil, zaman ve süreç sorusudur.**
- Her şeyi aynı ağırlıkla raporlarlar; neyin önemli olduğuna yine sen karar verirsin.
- Büyük veride yavaştırlar; bir örneklem üzerinde çalıştır.
- Çok sayıda ikili correlation → bazıları şans eseri yüksek çıkar.

## Bir ML projesinde EDA

| An | Ne yapılır |
|---|---|
| Split'ten önce | Yapıya, kaliteye, ID'lere, zaman aralığına bak: **nasıl** split edileceğine karar veren şeyler (zamana göre mi? müşteriye göre mi?) |
| Split'ten sonra | Ayrıntılı EDA **sadece training set** üzerinde: dağılımlar, target ilişkileri, outlier eşikleri. Test set'e dayanan kararlar modele bilgi sızdırır |
| Feature engineering | Her dönüşüm ve yeni feature bir EDA bulgusuna dayanmalı |
| Eğitimden sonra | **Hataların** EDA'sı: model nerede (hangi segmentlerde) çuvallıyor? |
| Production'da | Yeni veride aynı univariate kontroller: drift izleme |

## Sorunlar ve çözümleri

**1. Missing value'lar körü körüne siliniyor.**
- *Nasıl anlarsın:* sileceğin satırları geri kalanlarla karşılaştır (yaş, target oranı, bölge).
- *Çözüm:* satırları tut; ilişkili değişkenleri kullanarak impute et; bir "eksikti" flag'i ekle.
- *Örnek:* income'u boş olan satırları silmek 30 yaş altı müşterilerin yarısını, büyüklerin ise sadece %15'ini atar. "Temizlenmiş" veri gerçek müşteri tabanından daha yaşlıdır, ve yaşla ilgili her desen kayar.

**2. Missing value kodları sayı gibi kullanılıyor.**
- *Nasıl anlarsın:* histogramda 0, −1, 99, 999, 9999'da sivrilikler; anlamsız max ya da min değerler.
- *Çözüm:* veri sözlüğünü kontrol ettikten sonra NaN ile değiştir (`df.replace({-1: np.nan, 999: np.nan})`).

**3. Leakage feature'ların arasına sızıyor.**
- *Nasıl anlarsın:* tek bir feature tek başına neredeyse mükemmel skor veriyor; bir sütun sadece bir sınıf için dolu; tahmin anından sonraki zaman damgaları.
- *Çözüm:* her feature için "tahmin anında bu değeri bilir miydim?" diye sor; çıkar ya da sadece geçmiş veriyle yeniden kur.

**4. Duplicate'ler değerlendirmeyi şişiriyor.**
- *Nasıl anlarsın:* `df.duplicated().sum()`, ID sütununda duplicate'ler; aynı müşteri hem train'de hem test'te.
- *Çözüm:* birebir duplicate'leri sil; satırları değil müşterileri böl (`GroupKFold`), aynı müşteri asla iki tarafta birden olmasın.

**5. Test dahil bütün veri üzerinde EDA.**
- *Nasıl anlarsın:* outlier eşikleri, encoding'ler ya da feature seçimleri bütün veri setinin istatistiklerine göre yapıldı.
- *Çözüm:* önce split et; preprocessing'de kullanılan her istatistiği training set'te, pipeline'ın içinde hesapla.

## Python

```python
import numpy as np
import pandas as pd
import seaborn as sns
import matplotlib.pyplot as plt

df = pd.read_csv("customers.csv")

# 1. İlk bakış
print(df.shape)
df.info()
print(df.head())
print(df.nunique().sort_values())                 # 1 -> sabit, = len(df) -> ID
print(df.duplicated().sum(), df.customer_id.duplicated().sum())

# 2. Kalite
print(df.isna().mean().sort_values(ascending=False))
print(df.describe().T)                             # min/max 250, -1, 999'u yakalar
print(df.city.value_counts(dropna=False))
df["age"] = df["age"].where(df["age"].between(15, 110))         # imkânsız -> NaN
df["city"] = df["city"].str.strip().replace({"istanbul": "İstanbul", "IST": "İstanbul"})
df = df.drop_duplicates()

# Missingness deseni
print(df.assign(young=df.age < 30).groupby("young")["income"].apply(lambda s: s.isna().mean()))
sns.heatmap(df.isna(), cbar=False)                 # missingness matrix

# 3. Univariate
df.hist(figsize=(10, 6), bins=30)

# 4. Target analizi
print(df.churn.value_counts(normalize=True))
for col in ["contract", "city"]:
    print(df.groupby(col)["churn"].agg(rate="mean", n="size"))
print(pd.crosstab(df.cancel_reason.isna(), df.churn))         # leakage kontrolü
df["tenure_bin"] = pd.qcut(df.tenure, 5)
print(df.groupby("tenure_bin", observed=True)["churn"].agg(["mean", "size"]))

# 5. Multivariate
sns.heatmap(df.select_dtypes("number").corr(), annot=True, fmt=".2f", cmap="RdBu_r", center=0)
sns.pairplot(df[["age", "tenure", "calls", "bill", "churn"]], hue="churn", corner=True)

# Otomatik rapor (büyük veride bir örneklem üzerinde)
# from ydata_profiling import ProfileReport
# ProfileReport(df.sample(min(len(df), 50_000)), minimal=True).to_file("eda.html")
```

## Sık yapılan hatalar

- **Modelle başlamak.** Önce bir satırın ne olduğunu ve tahminin ne zaman yapıldığını anla.
- **Sadece `describe()`'a bakmak.** Özet sayılar şekilleri saklar (Anscombe). Çiz.
- **Missing'i gürültü saymak.** Desene bak; "boş" çoğu zaman bilgi taşır.
- **Otomatik raporun correlation'larına** zaman ve süreç hakkında düşünmeden güvenmek (leakage).
- **Train + test birlikte EDA yapıp** gördüklerini preprocessing kararlarında kullanmak.
- **Kararlarla değil grafiklerle bitirmek.** Her bulgu bir aksiyona ya da bir soruya varmalı.

## Kendini test et

<details><summary><b>1. Bir kredi veri setinde "son 12 aydaki geç ödeme sayısı", temerrüdü tek başına 0,97 AUC ile tahmin ediyor. Neyi kontrol edersin?</b></summary>

Tek bir feature'dan bu kadar yüksek skor bir **leakage uyarısıdır**. 12 ayın **ne zaman** sayıldığını kontrol et: kredi verildikten **sonraki** 12 aysa, feature temerrüdün kendisini içerir (temerrüt geç ödemelerle başlar). Başvuru anında karar veren bir model için sadece başvuru tarihinden **önceki** ödemeler kullanılabilir. Sütunun production'da nasıl hesaplandığını da kontrol et; karar anında aynı şekilde hesaplanamıyorsa feature olamaz.
</details>

<details><summary><b>2. "Son alışveriş tarihi" sütununun %30'u boş. Tam olarak bu müşterilerde churn oranı %60, geri kalanlarda %15. Bu muhtemelen ne tür bir eksiklik, ne yaparsın?</b></summary>

Eksiklik target'la güçlü şekilde ilişkili, yani MCAR değil. Büyük olasılıkla bu müşteriler **hiç alışveriş yapmamış** (boş = "henüz alışveriş yok"), ve bu gerçek bir bilgi. Muhtemelen MNAR (değer, olacağı şey yüzünden eksik). Bu satırları silmek yanlış olur. Boş tarihleri median bir tarihle doldurmak da yanlış olur. `has_purchased` (0/1) ve hiç alışveriş yapmamış grup için anlamlı bir değerle (ör. kayıttan bu yana gün) `days_since_last_purchase` gibi feature'lar üret, sonra flag'i modelin kullanmasına izin ver.
</details>

<details><summary><b>3. Bir iş arkadaşın bütün veri seti üzerinde otomatik bir profiling raporu çalıştırıyor, bütün satırların 1.-99. percentile'larını kullanarak outlier'ları çıkarıyor, sonra train ve test'e bölüyor. Yanlış olan ne?</b></summary>

Percentile eşikleri test satırları da kullanılarak hesaplandı, yani test set'ten gelen bilgi preprocessing'i etkiledi (hafif bir leakage), ve test set artık geleceğin görülmemiş verisine benzemiyor. Doğru sıra: önce split et (gerekirse zamana ya da müşteriye göre), eşikleri ve diğer bütün istatistikleri sadece training set'te hesapla, ve aynı fit edilmiş dönüşümleri test set'e uygula, ideal olarak bir `Pipeline` içinde. Profiling raporunun kendisini ilk bakış için bütün veride çalıştırmak sorun değil, yeter ki test kısmına göre bir karar ayarlanmasın.
</details>

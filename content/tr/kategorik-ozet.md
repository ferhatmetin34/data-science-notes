## Bu konu neden var?

Mean ve standard deviation **categorical** veride işe yaramaz. "Ortalama şehir" ya da "ödeme yönteminin standard deviation'ı" ne olabilir ki? Kategoriler için temel araç **saymaktır**: her kategoride kaç kişi var, ve iki kategorinin her **kombinasyonunda** kaç kişi var.

Bu basit görünüyor, ama tek bir sayım tablosu **üç farklı şekilde** yüzdeye çevrilebilir ve her biri tamamen farklı bir soruya cevap verir. Bunları karıştırmak raporlarda ve dashboard'larda en sık yapılan hatalardan biridir.

> **Gerçek hayatta:** Bir haber başlığı: "Kazaya karışan sürücülerin %70'i alkolsüzdü, demek ki ayık sürücüler daha tehlikeli!" Haber "kaza yapanların ne kadarı ayıktı?" sorusunun cevabını vermiş, ama "ayık sürücülerin ne kadarı kaza yapıyor?" sorusunun cevabı gibi okumuş. Bunlar iki ayrı soru. Yoldaki sürücülerin çoğu ayık olduğu için kazaların çoğunda doğal olarak ayık sürücü vardır. Asıl soru, her grubun kendi içindeki kaza **oranı**.

## Frequency table ve bar chart: tek değişken

Tek bir categorical değişken için her kategoriyi say:

| Ödeme yöntemi | Sayı | Pay |
|---|---|---|
| Kredi kartı | 412 | %51,5 |
| Havale/EFT | 180 | %22,5 |
| Kapıda ödeme | 128 | %16,0 |
| Dijital cüzdan | 80 | %10,0 |
| **Toplam** | **800** | **%100** |

İyi çizmek için:
- Sayıya göre **sıralı bar chart** (en büyük önce). Kategorilerin doğal bir sırası varsa (eğitim seviyesi, memnuniyet 1-5, aylar) o sırayı koru.
- Kategori adları uzunsa **yatay bar**: okunur kalır.
- **Çok kategori mi var?** İlk 8-10'u göster, kalanları "Diğer" olarak grupla.
- **Mode** (en sık kategori), nominal veri için anlamlı olan tek "ortalamadır".

### Neden pie chart değil?

<!-- fig:piebar -->

Göz **ortak bir başlangıç çizgisinden uzunlukları** çok hassas karşılaştırır, ama **açıları ve alanları** kötü karşılaştırır. Pie chart sadece boyutları çok farklı 2-3 dilim için uygundur ("çeyrek ile dörtte üç gibi"). Geri kalan her durumda sıralı bar chart kazanır.

> **Gerçek hayatta:** Bir product manager sunuma "trafik kaynağı" için 9 dilimli bir pie chart koyuyor. Kimse "Instagram" mı "Google Ads" mi daha büyük anlayamıyor. Sıralı yatay bir bar chart bunu anında cevaplar, ve "Diğer" çubuğu küçük kaynakların toplamda ne kadar trafik getirdiğini gösterir.

## Contingency table (crosstab): iki değişken

**Contingency table** (**crosstab**) iki categorical değişkenin her kombinasyonunu sayar. Örnek: bir telekom şirketinin 1.000 müşterisi, sözleşme tipine ve ayrılıp ayrılmadığına (**churn**) göre:

| Sözleşme \ Churn | Kaldı | Ayrıldı | Toplam |
|---|---|---|---|
| Aylık | 420 | 180 | 600 |
| Yıllık | 380 | 20 | 400 |
| **Toplam** | 800 | 200 | 1000 |

**Toplam** satırı ve sütunu **margin**'lerdir (marginal totals): her değişkenin tek başına dağılımı.

### Yüzdeye çevirmenin üç yolu

**Satır %** (row %, her satır %100): *her sözleşme tipinin içinde ne kadarı ayrıldı?*

| | Kaldı | Ayrıldı |
|---|---|---|
| Aylık | %70 | **%30** |
| Yıllık | %95 | **%5** |

→ Aylık müşteriler yıllık müşterilerden **6 kat** daha sık ayrılıyor (%30'a %5). İki grubun adil karşılaştırması budur.

**Sütun %** (column %, her sütun %100): *ayrılanların içinde ne kadarı hangi sözleşmedeydi?*

| | Kaldı | Ayrıldı |
|---|---|---|
| Aylık | %52,5 | **%90** |
| Yıllık | %47,5 | **%10** |

→ Ayrılanların %90'ı aylık sözleşmeliydi. "Kaybettiğim müşteriler kim?" sorusu için faydalıdır (ör. bir elde tutma kampanyasını hedeflemek), ama tek başına aylık müşterilerin riskli olduğunu söylemez: aylık müşteri sayısına da bağlıdır.

**Toplam %** (total %, bütün hücreler %100): *bütün müşterilerin ne kadarı her kombinasyonda?*

| | Kaldı | Ayrıldı |
|---|---|---|
| Aylık | %42 | **%18** |
| Yıllık | %38 | %2 |

→ Bütün müşterilerin %18'i "aylık ve ayrıldı". Bu, olasılık bölümündeki **joint probability** tablosudur.

Olasılık diliyle: satır % = $P(\text{churn} \mid \text{sözleşme})$, sütun % = $P(\text{sözleşme} \mid \text{churn})$, toplam % = $P(\text{sözleşme}, \text{churn})$. Bayes teoremiyle birbirlerine bağlılar, ama **aynı sayı değiller**.

**Pratik kural:** **açıklayıcı** değişkeni (diğerini etkilediğini düşündüğün: sözleşme, tedavi, grup) satırlara koy ve **satır %** hesapla. Böylece sonuç oranını gruplar arasında karşılaştırırsın.

> **Gerçek hayatta:** Bir hastane "yoğun bakımdaki COVID hastalarının %65'i aşılıydı" diye raporluyor. Ürkütücü geliyor, ama bu bir sütun %. Nüfusun %90'ı aşılıysa aşılı grup çok büyüktür. Satır % gerçek hikâyeyi anlatır: 100.000 kişi başına yoğun bakım oranı aşılılarda birkaç kat daha düşük.

## Dene: kendi crosstab'ını kur

<!-- sim:crosstab -->

Simülasyondaki 500 müşteri ayrı bir örnektir, bu yüzden yüzdeleri yukarıdaki 1.000 kişilik tablodan farklıdır.

Denemen gerekenler:
- Satırlar = Sözleşme, sütunlar = Churn. Satır % ile sütun % arasında geçiş yap: aynı hücrenin anlamı değişiyor.
- Satırlar = Bölge, sütunlar = Paket: Cramér's V 0'a yakın. Cramér's V, iki kategorinin ne kadar ilişkili olduğunu 0 (hiç) ile 1 (tam) arasında söyler; hesabı bir sonraki konuda. İkisi neredeyse bağımsız, o yüzden satır %'de bütün satırlar birbirine benziyor.
- Grafik = mosaic plot: sütun genişlikleri grup boyutlarını, renk yükseklikleri satır %'yi gösteriyor. Bütün sütunlarda renk yükseklikleri aynıysa değişkenler bağımsızdır.

## Stacked bar ve mosaic plot

- **Stacked bar (sayılar):** grup boyutlarını ve bileşimi gösterir, ama üstteki parçaları karşılaştırmak zordur çünkü ortak bir başlangıç çizgileri yoktur.
- **%100 stacked bar:** her çubuk aynı yükseklikte, yani doğrudan satır %'yi gösterir. Grup boyutlarını kaybedersin. (Her çubuğun altına n yaz.)
- **Mosaic plot:** **genişlikleri** grup boyutuyla orantılı bir %100 stacked bar. Alan = sayı. İki bilgiyi birden gösterir.
- **Gruplu (yan yana) bar:** belirli bir kategoriyi gruplar arasında hassas karşılaştırmak istediğinde en iyisi.
- **Tablonun heatmap'i:** iki değişkenin de çok seviyesi varsa faydalı (ör. 12 ay × 20 ürün kategorisi).

## groupby ve pivot table

Pratikte nadiren sayımda kalırsın. **Grup başına bir sayı** istersin: paket başına churn oranı, bölge başına ortalama fatura, ay × ürün başına toplam gelir. Bu **split → apply → combine**'dır:

1. Satırları gruplara **böl** (bir ya da daha fazla categorical sütuna göre).
2. Her gruba bir özet **uygula** (count, mean, sum, median, oran).
3. Sonuçları bir tabloda **birleştir**.

**Pivot table** aynı şeyin, bir gruplama değişkeni satırlarda diğeri sütunlarda olacak şekilde dizilmiş hâlidir, tıpkı Excel'in pivot table'ı gibi.

| Paket \ Bölge | İstanbul | Ankara | İzmir |
|---|---|---|---|
| Basic | %24 (n=180) | %21 (n=110) | %26 (n=90) |
| Standard | %15 (n=140) | %14 (n=85) | %17 (n=70) |
| Premium | %7 (n=80) | %9 (n=45) | %5 (n=40) |

*Paket × bölge başına churn oranı. Bir oranın yanında her zaman n'i göster: 4 müşteriden çıkan %50 hiçbir şey ifade etmez.*

> **Gerçek hayatta:** Bir perakende zincirinin haftalık raporu tek bir pivot table'dır: satırlarda mağazalar, sütunlarda ürün kategorileri, hücrelerde ciro, kenarlarda toplamlar. Bölge müdürü hangi mağazanın hangi kategoriden diğerlerinden daha az sattığını tek bakışta görür.

## ML'de nerede çıkar?

Bu tablo ileriki konulara köprü. Buradaki model adlarını henüz bilmiyorsan şimdilik atlayabilirsin.

| Yer | Ne yaparsın |
|---|---|
| EDA | Her categorical feature'ın frequency table'ı: nadir seviyeler, yazım hataları ("istanbul", "Istanbul", "İST"), kendi kategorisi olarak missing |
| Target analizi | Her feature'ın target ile crosstab'ı (satır %): hangi kategorilerde pozitif oran yüksek? |
| Class imbalance | Target'ın kendi frequency table'ı: %98 / %2 → accuracy işe yaramaz, başka metrikler kullan |
| Feature engineering | Nadir kategorileri "Diğer"de topla; target encoding = target'ın satır %'si, dikkatle (CV içinde) hesaplanmış |
| Hata analizi | Tahmin edilen ve gerçek sınıfın crosstab'ı = **confusion matrix**; modelin nerede çuvalladığını bulmak için segment başına hata oranı (pivot) |
| Fairness | Grup başına (cinsiyet, yaş bandı, bölge) pozitif tahmin oranı ve hata oranı |

## Sorunlar ve çözümleri

**1. Boyutları farklı grupların sayılarını karşılaştırmak.**
- *Nasıl anlarsın:* grupların toplamları (margin'ler) çok farklı ve sonuç sayılara dayanıyor.
- *Çözüm:* satır %'yi (oranları) karşılaştır ve n'i göster.
- *Örnek:* "İstanbul'da 120 şikâyet var, İzmir'de sadece 40, demek ki İstanbul'un hizmeti daha kötü." Ama İstanbul'da 4.000 müşteri var (%3), İzmir'de 800 (%5). İzmir'in şikâyet oranı daha yüksek.

**2. Çok küçük gruplardan çıkan oranlar.**
- *Nasıl anlarsın:* küçük n'li bir kategoride %0 ya da %100 oran, ya da diğerlerinden çok uzak bir oran.
- *Çözüm:* n'i ve bir confidence interval'ı (ör. Wilson) göster, nadir kategorileri birleştir, ya da oranı genel orana doğru çek (**smoothing**, Bayesian average'daki gibi).
- *Örnek:* "X şubesinin conversion rate'i %100!" 3 ziyaretçisi var ve 3'ü de almış. Smoothing ile genel oranla davranan 10 hayali ziyaretçi eklenir. Genel oran %12 ise bunların 10 × 0,12 = 1,2'si almış sayılır. Yeni oran (3 + 1,2) / (3 + 10) = 4,2 / 13 = %32. Hâlâ yüksek, ama artık saçma değil.

**3. Çok fazla kategori (high cardinality).**
- *Nasıl anlarsın:* frequency table'da yüzlerce satır var, çoğunun sayısı 1-5.
- *Çözüm:* ilk N + "Diğer", daha üst bir seviyede grupla (ilçe → il), ya da buna uygun yöntemlere geç (target encoding, embedding'ler).

**4. Sütun %'yi satır % gibi okumak (tersini karıştırmak).**
- *Nasıl anlarsın:* "[sonuç]'ların %X'i [grup]" kalıbında bir cümle, "[grup] [sonuç]'a yol açıyor" iddiası için kullanılıyor.
- *Çözüm:* "bu hangi grubun yüzdesi?" diye sor ve her grubun içindeki oranı hesapla.

**5. Genel tablo her alt grubun tersini söylüyor (Simpson paradoksu).**
- *Nasıl anlarsın:* üçüncü bir değişken ekle (ör. bölge, hastalığın ağırlığı) ve karşılaştırmanın yönü tersine dönüyor.
- *Çözüm:* alt grupların içinde karşılaştır (stratify). Bunu "Veri tuzakları" konusunda ayrıntılı göreceğiz.

## Python

```python
import pandas as pd

df = pd.DataFrame({
    "contract": ["Monthly"] * 600 + ["Yearly"] * 400,
    "churn":    ["Left"] * 180 + ["Stayed"] * 420 + ["Left"] * 20 + ["Stayed"] * 380,
})

# Tek değişken
print(df["contract"].value_counts())
print(df["contract"].value_counts(normalize=True))     # paylar

# Crosstab: margin'lerle sayılar
print(pd.crosstab(df.contract, df.churn, margins=True))

# Satır %, sütun %, toplam %
print(pd.crosstab(df.contract, df.churn, normalize="index"))     # satır %
print(pd.crosstab(df.contract, df.churn, normalize="columns"))   # sütun %
print(pd.crosstab(df.contract, df.churn, normalize="all"))       # toplam %

# groupby: grup başına oran, her zaman n ile
df["left"] = (df.churn == "Left").astype(int)
print(df.groupby("contract")["left"].agg(rate="mean", n="size"))

# pivot table: iki gruplama değişkeni, bir değer
# sales.pivot_table(index="store", columns="category", values="revenue", aggfunc="sum", margins=True)

# Nadir kategoriler -> "Other"
# top = s.value_counts().nlargest(8).index
# s = s.where(s.isin(top), "Other")

# Grafikler
ct = pd.crosstab(df.contract, df.churn, normalize="index")
ct.plot(kind="barh", stacked=True)                     # %100 stacked bar
# from statsmodels.graphics.mosaicplot import mosaic; mosaic(df, ["contract", "churn"])
```

## Sık yapılan hatalar

- **Yüzdeyi yanlış yönde hesaplamak.** Bir % yazmadan önce "___'ların %X'i" cümlesini kur. Boşluğa gelen kelime %100'dür.
- **n'i yazmamak.** Grup büyüklüğü olmayan bir orana güvenilemez ve karşılaştırılamaz.
- **Birbirine yakın çok dilimli pie chart kullanmak.** Sıralı bar chart kullan.
- **Sıralı (ordinal) kategorileri alfabetik dizmek.** "Düşük, Orta, Yüksek" doğal sırasını koru; alfabetik sıra anlamı bozar.
- **"Missing"i yok saymak.** Frequency table'da missing'i kendi kategorisi yap; çoğu zaman bilgi taşır (ör. gelir sorusunu atlayanlar farklı davranır).
- **Sırf sayılar farklı diye iki değişkeni ilişkili sanmak.** Ham sayılara değil, satır %'ye ve Cramér's V'ye ya da χ² test'e bak (sonraki konular).

## Kendini test et

<details><summary><b>1. Bir mağazada mobildeki 4.000 ziyaretçiden 1.200'ü, masaüstündeki 2.000 ziyaretçiden 900'ü bir şey almış. Rapor "mobil daha çok satış getiriyor" diyor. Daha iyi kanal mobil mi?</b></summary>

Sayı olarak mobilde daha çok alıcı var (1.200'e 900). Ama conversion **oranı** (satır %): mobil 1.200 / 4.000 = %30, masaüstü 900 / 2.000 = %45. Masaüstü çok daha iyi dönüştürüyor; mobilin sadece trafiği fazla. "Daha çok satış" doğru, "daha iyi kanal" değil. İyi bir sonraki adım: mobil neden daha az dönüştürüyor (yavaş sayfa? zor ödeme adımı?) bulmak.
</details>

<details><summary><b>2. "Sigara içen" × "akciğer hastalığı" crosstab'ında, hastalığı olanların %80'i sigara içiyor. "Sigara içenlerin %80'i akciğer hastası olur" diyebilir misin?</b></summary>

Hayır. "Hastalığı olanların %80'i sigara içiyor" bir sütun %: $P(\text{sigara} \mid \text{hastalık})$. "Sigara içenlerin %X'i hasta olur" bir satır %: $P(\text{hastalık} \mid \text{sigara})$. Bunu bulmak için satır toplamlarına ihtiyacın var. Ör. 2.000 sigara içen varsa ve 100 hastanın 80'i sigara içiyorsa, $P(\text{hastalık} \mid \text{sigara}) = 80/2000 = \%4$, %80'den çok uzak.
</details>

<details><summary><b>3. Bir modelin hata oranını 25 şehir için göstermek istiyorsun. Bazı şehirlerde 5.000 test satırı var, bazılarında sadece 12. Tabloyu nasıl kurar ve sunarsın?</b></summary>

Şehre göre bir groupby: her biri için hata oranı ve n. Sonra:
- Hata oranına göre sırala, ama n'i bir sütunda göster (tercihen bir confidence interval ile, ör. Wilson).
- Çok küçük şehirleri "Diğer (n < 50)" altında birleştir ya da oranlarını genel hata oranına doğru çek, böylece 12 satırda 3 hatası olan bir şehir şans eseri listenin tepesine çıkmaz.
- Hata çubuklu bir dot plot (y ekseninde şehir, x ekseninde CI'lı oran) bunu bar chart'tan daha iyi sunar.
</details>

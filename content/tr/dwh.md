## Bu konu neden önemli?

Bir şirkette veri onlarca farklı yerde doğar: sipariş veritabanı, müşteri ilişkileri sistemi (CRM), web sitesinin log'ları, muhasebe programı, pazarlama araçları, Excel dosyaları. Yönetici "geçen ay hangi şehirde, hangi kampanyadan gelen müşteriler en çok harcadı?" diye sorduğunda bu sorunun cevabı tek bir sistemde yoktur.

**Data warehouse (veri ambarı)**, analiz için kurulmuş, şirketin farklı kaynaklarından gelen verinin temizlenip birleştirildiği merkezi bir veritabanıdır. Dashboard'lar, raporlar, analistlerin SQL sorguları ve ML modellerinin eğitim verisi çoğunlukla buradan beslenir.

Bu sayfada şunları göreceğiz:

- Veri ambarını sıradan bir veritabanından ayıran özellikler
- Veri ambarının katmanları (staging, core, data mart)
- Bulut veri ambarlarının mimarisi: depolama ile hesaplamanın ayrılması
- Partitioning, clustering ve maliyet: bir sorgu neden 5 &#36;, başka bir sorgu neden 0,01 &#36; tutar?

İlgili konular başka sayfalarda: satır ve sütun tabanlı depolama [OLTP vs OLAP](#oltp-olap) sayfasında, star schema ile Kimball ve Inmon yaklaşımlarının ayrıntısı [Dimensional modeling](#boyutsal-model) sayfasında, dağıtık sorgu motorları [Trino ve MPP](#trino-mpp) sayfasında.

> **Gerçek hayatta:** Bir şirketin veri kaynaklarını farklı dillerde tutulmuş defterler gibi düşün: satış defteri, müşteri defteri, depo defteri. Her biri kendi işini iyi yapar ama birlikte okunamaz. Veri ambarı, bütün defterlerin ortak bir dile çevrilip tek bir büyük kütüphanede, konu konu düzenlenmiş halidir. Kütüphaneye yeni sayfalar eklenir ama eski sayfalar silinmez: geçmiş hep okunabilir.

## 1. Veri ambarını ne farklı kılar?

Veri ambarı fikrini ilk tanımlayanlar, onu dört özellikle anlatır:

**Subject-oriented (konu odaklı):** veri uygulamalara göre değil, iş konularına göre düzenlenir: müşteri, ürün, satış.
- *Örnek:* sipariş uygulamasının 60 tablosu ambarda "satış" konusu altında birkaç tabloya iner.

**Integrated (bütünleşik):** farklı kaynaklardaki aynı şey tek bir şekilde temsil edilir.
- *Örnek:* Ayşe Yılmaz CRM'de `C-17`, sipariş veritabanında `9912` numaralı müşteri. Bir sistemde cinsiyet `K/E`, diğerinde `0/1`. Para birimi bir yerde TL, bir yerde kuruş. Ambarda Ayşe'nin tek bir müşteri anahtarı, tek bir cinsiyet kodu, tek bir para birimi vardır.

**Time-variant (zamana bağlı):** geçmiş saklanır.
- *Örnek:* Ayşe 2025'te Ankara'da, 2026'da İstanbul'da yaşıyor. Sipariş veritabanında sadece güncel şehir (İstanbul) durur. Ambar ise "2025 satışları hangi şehirden geldi?" sorusunun doğru cevaplanabilmesi için eski şehri de tutar. Bunun teknikleri [Dimensional modeling](#boyutsal-model) sayfasındaki SCD bölümünde anlatılır.

**Non-volatile (kalıcı):** veri yüklendikten sonra genelde değiştirilmez ya da silinmez; yeni veri eklenir.
- *Örnek:* bir sipariş iptal edilirse sipariş satırı silinmez; "iptal" diye yeni bir kayıt ya da durum eklenir.

### OLTP veritabanından neden ayrı?

| | uygulama veritabanı (OLTP) | veri ambarı (OLAP) |
|---|---|---|
| tipik soru | "8812 numaralı sipariş nerede?" | "son 2 yılda şehir başına aylık ciro nedir?" |
| okunan satır | birkaç satır | milyonlarca, milyarlarca satır |
| yazma | sürekli, küçük yazmalar | genelde toplu yüklemeler |
| geçmiş | çoğunlukla sadece güncel durum | yıllarca geçmiş |
| kullanıcı | uygulama, müşteri | analist, yönetici, data scientist, BI aracı |

Analizi doğrudan uygulama veritabanında yapmak hem yavaştır hem de müşteriye hizmet veren sistemi yavaşlatır. Ağır bir rapor sorgusu yüzünden ödeme sayfasının yavaşlaması istenmez.

## 2. Veri ambarının katmanları

Veri kaynaklardan kullanıcıya gelene kadar genelde birkaç katmandan geçer:

<!-- fig:dwhlayers -->

- **Staging:** kaynaklardan gelen verinin ham, dokunulmamış kopyası. Bir şey ters giderse buradan baştan hesaplanabilir.
- **Core (ya da integration, warehouse):** temizlenmiş, tipleri düzeltilmiş, farklı kaynaklardan gelen aynı varlıkların birleştirildiği katman. Geçmiş burada tutulur.
- **Data marts:** belli bir ekip ya da konu için hazırlanmış, kullanımı kolay tablolar. Satış ekibinin mart'ı, finans ekibinin mart'ı gibi. Genelde star schema şeklindedir.
- **Kullanım:** BI araçları (Power BI, Tableau, Looker), analistlerin SQL'i, ML feature'ları.

Modern dünyada bu katmanlar farklı adlarla da anılır: **bronze, silver, gold** (bunu [Lakehouse](#lakehouse) sayfasında göreceğiz) ya da dbt projelerinde **staging, intermediate, marts**. Fikir aynıdır: ham veriden kullanılabilir veriye adım adım ilerlemek.

### Kimball mı, Inmon mu? (kısa özet)

İki klasik yaklaşım vardır. Ayrıntısı [Dimensional modeling](#boyutsal-model) sayfasındadır; burada sadece farkı özetleyelim:

- **Inmon (yukarıdan aşağı):** önce bütün şirketin verisini normalize edilmiş (3NF) merkezi bir ambarda topla, sonra her ekip için bundan data mart'lar türet. Tutarlıdır ama kurulması uzun sürer.
- **Kimball (aşağıdan yukarı):** her iş süreci için doğrudan star schema'lar kur ve bunları ortak dimension'larla (müşteri, ürün, tarih) birbirine bağla. Daha hızlı değer üretir.

Bugün çoğu şirket ikisinin karışımını kullanır: ham ve temizlenmiş katmanlar Inmon'a benzer, kullanıcıya sunulan katman Kimball tarzı star schema'lardan oluşur.

## 3. Bulut veri ambarları

Eskiden veri ambarı şirketin kendi sunucularında çalışan pahalı bir sistemdi (Teradata, Oracle Exadata). Bugün en yaygın olanlar bulut hizmetleridir: **Snowflake, Google BigQuery, Amazon Redshift, Azure Synapse, Databricks SQL**.

### Depolama ile hesaplamanın ayrılması

Bulut veri ambarlarının en önemli fikri, verinin **saklandığı** yer ile sorguların **çalıştığı** makinelerin ayrılmasıdır.

- **Depolama:** veri ucuz ve neredeyse sınırsız bir object storage'da (S3 gibi) sütun tabanlı ve sıkıştırılmış dosyalar halinde durur.
- **Hesaplama:** sorgu geldiğinde makineler (Snowflake'te "virtual warehouse", BigQuery'de "slot") çalışır, veriyi okur, işler ve iş bitince kapatılabilir.

Bunun iki büyük faydası vardır.

**1. Sadece kullandığın kadar ödersin.**
- *Elle hesap:* gece ETL işi 1 saat boyunca 64 makine gerektiriyor. Gündüz raporlar için 10 saat boyunca 8 makine yetiyor. Gece işine göre boyutlandırılmış, sürekli açık bir küme günde 64 × 24 = **1.536 makine-saat** harcar. Esnek bir sistem ise 64 × 1 + 8 × 10 = **144 makine-saat** harcar: yaklaşık **10 kat** daha az.

**2. İş yükleri birbirini yavaşlatmaz.**
- *Örnek:* sabah 9'da 200 analist dashboard açarken ETL işi de büyük bir tabloyu yeniden yüklüyor. Aynı küme üzerinde çalışsalar dashboard'lar yavaşlar. Bulutta ETL için bir, BI için ayrı bir hesaplama grubu açılır; ikisi aynı veriyi okur ama birbirinin CPU'sunu kullanmaz.

### Fiyatlandırma modelleri

| model | neye göre ödersin | örnek |
|---|---|---|
| okunan veriye göre | sorgunun taradığı TB miktarı | BigQuery on-demand |
| hesaplama süresine göre | hesaplama grubunun açık kaldığı saniye | Snowflake, Databricks SQL |
| sabit küme | ayda belli sayıda makine | Redshift provisioned, BigQuery kapasite rezervasyonu |
| depolama | saklanan TB miktarı (genelde ucuz) | hepsi |

Okunan veriye göre ödenen sistemlerde **bir sorgunun ne kadar veri okuduğu doğrudan para** demektir. Hesaplama süresine göre ödenen sistemlerde de az veri okuyan sorgu daha kısa sürer, dolayısıyla yine daha ucuzdur. Bu yüzden bir sonraki bölüm çok önemlidir.

## 4. Partitioning, clustering ve maliyet

### Partitioning

Tablo, bir sütunun değerine göre (genelde tarih) ayrı parçalara bölünür. Sorguda o sütuna bir filtre varsa sistem ilgisiz partition'ları **hiç okumaz**. Buna **partition pruning** denir.

- *Örnek:* sipariş tablosu aylara göre partition'lı. "Aralık 2026 siparişleri" sorgusu 24 aydan sadece 1'ini okur.

### Clustering

Her partition'ın içinde veri bir ya da birkaç sütuna göre **sıralı** tutulur. Sistem her blok için o sütunun en küçük ve en büyük değerini bilir. Filtreye uymayan blokları atlar.

- *Örnek:* tablo ülkeye göre cluster'lı. Türkiye satırları her partition'da birkaç blokta toplanır. `WHERE ulke = 'TR'` sorgusu diğer blokları atlar.

### Elle hesap: aynı soru, farklı maliyet

Sipariş tablosu 1 TB, 20 sütun, 24 ay. Örnek fiyat: okunan TB başına 5 &#36;. Soru: "Aralık ayında Türkiye'deki siparişlerin tarihini, tutarını ve şehrini getir." (3 sütun, 1 ay, 1 ülke)

| durum | okunan veri | sorgu başına | günde 100 kez, ayda |
|---|---|---|---|
| `SELECT *`, partition yok | 1.000 GB | 5,00 &#36; | **15.000 &#36;** |
| 3 sütun, partition yok | 1.000 × 3/20 = 150 GB | 0,75 &#36; | 2.250 &#36; |
| 3 sütun, aylık partition | 150 × 1/24 = 6,25 GB | 0,031 &#36; | 94 &#36; |
| 3 sütun, partition + ülkeye göre clustering (Türkiye blokların ~%12'si) | 6,25 × 0,12 = 0,75 GB | 0,004 &#36; | **11 &#36;** |

Aynı soru, aynı cevap: aylık maliyet 15.000 &#36;'dan 11 &#36;'a iniyor. Fark tamamen tablonun nasıl düzenlendiğinden ve sorgunun nasıl yazıldığından geliyor. Aşağıdaki simülasyonda bunu kendin dene.

<!-- sim:scanlab -->

### Hangi sütuna göre partition?

- **En sık filtrelenen** sütun, genelde tarih.
- **Çok fazla küçük partition'dan kaçın.** Partition'lar çok küçük olursa (örneğin her biri birkaç MB) sistem her birini ayrı yönetmek zorunda kalır ve yavaşlar. 10 yıllık veriyi gün × 81 şehir diye bölmek 3.650 × 81 = **295.650** partition demektir. Bunun yerine güne göre partition, şehre göre clustering daha iyidir.
- **Clustering** için partition'ın içinde sık filtrelenen ya da join yapılan sütunları seç (müşteri, ülke, ürün).

### Diğer hız ve maliyet araçları

- **Materialized view:** sık çalışan bir özet sorgunun sonucu önceden hesaplanıp saklanır ve kaynak tablo değiştikçe güncellenir.
  - *Örnek:* 1 milyar satırlık sipariş tablosundan "gün ve şehir başına ciro" özeti 730 gün × 81 şehir = **59.130** satırdır. Dashboard 1 milyar satır yerine 59 bin satır okur.
- **Result cache:** aynı sorgu kısa süre içinde tekrar çalışırsa ve veri değişmediyse sonuç önbellekten gelir, ücret alınmaz.
- **Hesaplama grubunun otomatik kapanması:** 5 dakika boyunca sorgu gelmezse makineler kapanır. Gece boyunca açık unutulan bir grup, hiçbir iş yapmadan para harcar.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| veri ambarı | model eğitimi için feature tablolarının üretilmesi; tahmin sonuçlarının raporlanması |
| time-variant veri | eğitim verisini "o tarihte bilinen" değerlerle kurmak (geleceği sızdırmamak); SCD ile point-in-time join |
| katmanlar | dbt projelerinde staging → intermediate → marts; feature'ların gold katmanında tutulması |
| depolama ve hesaplama ayrımı | büyük bir feature hesaplaması için hesaplama grubunu birkaç saatliğine büyütüp sonra küçültmek |
| partitioning | eğitim verisini tarih aralığıyla çekmek; günlük tahmin tablolarını tarihe göre bölmek |
| maliyet | notebook'tan `SELECT *` ile çekilen eğitim verisinin beklenmedik bir fatura çıkarması |
| BigQuery ML, Snowflake Cortex, Databricks | modeli veriyi ambardan çıkarmadan, SQL ile eğitmek |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Fatura beklenenin çok üstünde.**
- *Tespit:* sorgu geçmişinde (query history) okunan veriye göre sırala. Genelde birkaç sorgu faturanın büyük kısmını oluşturur.
- *Çözüm:* `SELECT *` yerine gereken sütunları seç; partition filtresi ekle; sık çalışan sorgular için materialized view kur; tabloya "partition filtresi zorunlu" ayarı koy.
- *Örnek:* her 5 dakikada yenilenen bir dashboard, 2 TB'lık tablonun tamamını tarıyordu: günde 288 × 2 TB = 576 TB. Partition filtresi eklenince her yenileme 10 GB okudu.

**2. Partition pruning çalışmıyor.**
- *Tespit:* sorgunun sadece bir ayı istemesine rağmen sorgu planı bütün partition'ların okunduğunu gösteriyor.
- *Çözüm:* filtreyi partition sütununun kendisine uygula; sütunu bir fonksiyonun içine sokma.
- *Örnek:* `WHERE CAST(siparis_tarihi AS STRING) LIKE '2026-12%'` bütün tabloyu taradı. `WHERE siparis_tarihi BETWEEN '2026-12-01' AND '2026-12-31'` sadece 1 partition okudu.

**3. Çok sayıda küçük partition ya da dosya.**
- *Tespit:* sorgular küçük olmasına rağmen yavaş; sistem dosya listeleme ve açma işine çok zaman harcıyor.
- *Çözüm:* daha kaba bir partition seç (gün yerine ay, ya da gün + clustering); küçük dosyaları düzenli olarak birleştir (compaction).
- *Örnek:* her saat 81 şehir için ayrı dosya yazan bir pipeline 1 yılda 700 binden fazla küçük dosya üretti.

**4. ETL ile raporlar birbirini yavaşlatıyor.**
- *Tespit:* sabah dashboard'lar çok yavaş; aynı saatte büyük bir yükleme çalışıyor.
- *Çözüm:* ETL ve BI için ayrı hesaplama grupları kullan; ağır işleri gece çalıştır.
- *Örnek:* ETL ve 200 BI kullanıcısı aynı warehouse'u paylaşıyordu; ETL için ayrı bir warehouse açılınca dashboard'ların ortalama süresi 40 saniyeden 4 saniyeye indi.

**5. Aynı metriğin farklı raporlarda farklı çıkması.**
- *Tespit:* satış ekibinin "ciro"su ile finans ekibinin "ciro"su tutmuyor.
- *Çözüm:* metrik tanımlarını core ya da semantic layer'da tek bir yerde yap; mart'lar bu tanımı kullansın.
- *Örnek:* bir ekip iadeleri düşüyor, diğeri düşmüyordu. Tek bir `net_ciro` tanımı yazılınca fark ortadan kalktı.

## Python ve SQL ile

**BigQuery'de partition'lı ve cluster'lı tablo oluşturmak:**

```sql
CREATE TABLE satis.siparisler
PARTITION BY DATE(siparis_zamani)
CLUSTER BY ulke, sehir
OPTIONS (require_partition_filter = TRUE)   -- partition filtresi olmayan sorguyu reddeder
AS SELECT * FROM staging.siparisler_ham;
```

**Bir sorguyu çalıştırmadan önce ne kadar veri okuyacağını görmek (dry run):**

```python
from google.cloud import bigquery

client = bigquery.Client()
sorgu = """
SELECT siparis_zamani, tutar, sehir
FROM satis.siparisler
WHERE DATE(siparis_zamani) BETWEEN '2026-12-01' AND '2026-12-31'
  AND ulke = 'TR'
"""
ayar = bigquery.QueryJobConfig(dry_run=True, use_query_cache=False)
is_ = client.query(sorgu, job_config=ayar)
gb = is_.total_bytes_processed / 1e9
print(f"Okunacak veri: {gb:.2f} GB, tahmini maliyet: {gb / 1000 * 5:.3f} $ (TB başına 5 $ ile)")
```

**Materialized view:**

```sql
CREATE MATERIALIZED VIEW satis.gunluk_ciro AS
SELECT DATE(siparis_zamani) AS gun, sehir, SUM(tutar) AS ciro, COUNT(*) AS siparis_sayisi
FROM satis.siparisler
GROUP BY gun, sehir;
```

## Sık yapılan hatalar

- **`LIMIT 10` ile maliyetin düşeceğini sanmak.** Okunan veriye göre ödenen sistemlerde `SELECT * ... LIMIT 10` yine bütün sütunları tarar. Veriye göz atmak için önizleme (preview) özelliğini kullan.
- **Veri ambarını uygulama veritabanı gibi kullanmak.** Tek tek satır güncellemek ve sık küçük yazmalar yapmak bulut ambarlarında yavaş ve pahalıdır.
- **Her şeyi partition'lamak.** Küçük tablolar (birkaç GB) partition'dan fayda görmez.
- **Hesaplama grubunu açık unutmak.** Otomatik kapanmayı (auto-suspend) her zaman aç.
- **Ham katmanı atlamak.** Ham veriyi saklamazsan, bir dönüşüm hatası fark edildiğinde geçmişi yeniden hesaplayamazsın.

## Kendini test et

<details><summary><b>1. 2 TB'lık, 40 sütunlu, 10 yıllık (aylık partition'lı) bir tabloda bir sorgu 4 sütun ve son 3 ayı kullanıyor. Yaklaşık kaç GB okunur? TB başına 5 &#36; ile maliyet nedir?</b></summary>

2.000 GB × 4/40 × 3/120 = 2.000 × 0,1 × 0,025 = **5 GB**. Maliyet 5/1.000 × 5 &#36; = **0,025 &#36;**.
</details>

<details><summary><b>2. Gece ETL'i 2 saat boyunca 32 makine, gündüz raporlar 12 saat boyunca 4 makine istiyor. Sürekli açık 32 makinelik bir küme ile esnek bir sistem arasında günlük makine-saat farkı nedir?</b></summary>

Sürekli açık: 32 × 24 = **768** makine-saat. Esnek: 32 × 2 + 4 × 12 = 64 + 48 = **112** makine-saat. Esnek sistem yaklaşık **6,9 kat** daha az harcar.
</details>

<details><summary><b>3. `WHERE EXTRACT(YEAR FROM siparis_tarihi) = 2026` filtresi partition pruning'i her sistemde kullanabilir mi? Daha güvenli yazım nedir?</b></summary>

Bazı sistemler bu tür ifadeleri anlayıp pruning yapabilir, ama partition sütununu bir fonksiyonun içine sokmak pruning'i bozabilir. Daha güvenli yazım sütunun kendisine aralık vermektir: `WHERE siparis_tarihi >= '2026-01-01' AND siparis_tarihi < '2027-01-01'`.
</details>

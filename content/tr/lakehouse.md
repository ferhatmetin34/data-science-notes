## Bu konu neden önemli?

Önceki iki sayfada iki dünyayı gördük:

- **Veri ambarı:** güvenilir, hızlı, `UPDATE` ve `DELETE` yapılabilir; ama pahalı ve sadece tablo verisi için uygun.
- **Data lake:** ucuz, her türlü veriyi kabul eder; ama dosyalar değiştirilemez, aynı anda yazan iki iş birbirini bozabilir ve kolayca bataklığa döner.

Uzun yıllar şirketler ikisini birlikte kullandı: veri önce lake'e, sonra temizlenip ambara kopyalandı. Bu, aynı verinin iki kez saklanması, iki sistemin senkron tutulması ve iki fatura demektir.

**Lakehouse**, data lake'in ucuz depolaması üzerine veri ambarının güvenilirliğini getirme fikridir. Bunu mümkün kılan teknoloji **open table format**'lardır: **Delta Lake, Apache Iceberg, Apache Hudi**. Bu formatlar sıradan Parquet dosyalarının yanına küçük bir "kayıt defteri" ekler ve böylece object storage'daki dosyalar bir veritabanı tablosu gibi davranır.

Data scientist için lakehouse'un en somut faydası şudur: "Bu model hangi veriyle eğitildi?" sorusunun cevabı `VERSION AS OF 42` ile bulunabilir. Data engineer için ise `MERGE`, `UPDATE`, `DELETE` ve güvenli eşzamanlı yazmalar lake'te de mümkün olur.

> **Gerçek hayatta:** Bir kütüphanenin rafları (object storage) çok büyük ve ucuz, ama kimin hangi kitabı ne zaman eklediği ya da çıkardığı yazılmıyor. Open table format, kapıya bir **kayıt defteri** koymaktır: "3 Aralık: şu 5 kitap eklendi, şu 2 kitap çıkarıldı." Defter sayesinde rafların her an neye benzediğini bilirsin; hatta defteri geriye okuyarak "geçen ay raflarda ne vardı?" sorusunu da cevaplayabilirsin.

## 1. Data lake'te neyin eksik olduğu

Bir pipeline object storage'daki bir klasöre 50 Parquet dosyası yazıyor. Tam o sırada bir analist aynı klasörü sorguluyor. Ne olur?

- Analist 50 dosyanın sadece 23'ünü görür: **yarım yazılmış veri** okur. (atomiklik yok)
- Pipeline 30. dosyada çöker. Klasörde 30 dosya kalır; kimse hangilerinin geçerli olduğunu bilmez. (geri alma yok)
- İki pipeline aynı anda aynı klasöre yazar ve birbirinin dosyalarını ezer. (eşzamanlılık kontrolü yok)
- Bir müşteri KVKK kapsamında verisinin silinmesini istiyor. Müşterinin satırları 4.000 dosyaya dağılmış. Hangi dosyaları yeniden yazacağını bulmak ve bunu güvenle yapmak çok zor. (güvenilir `DELETE` yok)
- Kaynak sistem bir sütunun tipini değiştirdi; yeni dosyalar eskilerle uyumsuz. (şema kontrolü yok)

Open table format'lar bunların hepsini aynı fikirle çözer: **dosyaların listesini tutan bir log.**

## 2. Open table format nasıl çalışır?

Bir Delta tablosu klasöre bakınca şöyle görünür:

```
siparisler/
  _delta_log/
    00000000000000000000.json
    00000000000000000001.json
    00000000000000000002.json
  part-000.parquet
  part-001.parquet
  part-002.parquet
```

Veri yine sıradan **Parquet** dosyalarındadır. Fark, `_delta_log` klasöründedir. Her JSON dosyası bir **commit**'tir ve şunu söyler: "Bu sürümde şu dosyalar tabloya **eklendi**, şu dosyalar tablodan **çıkarıldı**."

Tabloyu okumak isteyen bir motor (Spark, Trino, DuckDB...) önce log'u okur ve **şu anda geçerli olan dosyaların listesini** çıkarır. Klasörde başka dosyalar da olabilir (yarım kalmış bir yazmadan ya da eski sürümlerden), ama log'da geçerli olmadıkları için okunmazlar.

Iceberg aynı fikri biraz farklı bir yapıyla uygular: **metadata dosyası → snapshot → manifest list → manifest → veri dosyaları** şeklinde bir ağaç. Hudi ise buna **timeline** der. Ayrıntılar farklı, ana fikir aynı.

### Bu basit fikir neleri mümkün kılar?

**1. Atomik yazma (ACID).** Pipeline önce 50 dosyanın hepsini yazar, sonra log'a **tek bir** commit dosyası ekler. Commit dosyası yazılana kadar okuyanlar yeni dosyaları görmez; yazıldığı anda 50'sinin hepsini birden görür. Pipeline 30. dosyada çökerse commit hiç yazılmaz ve yarım veri hiç görünmez.

**2. Eşzamanlı yazma (optimistic concurrency).** İki iş aynı anda sürüm 5'i okuyup sürüm 6'yı yazmaya çalışır. `00006.json` dosyasını **ilk** oluşturan kazanır (object storage "bu ad yoksa yaz" işlemini atomik yapar). İkinci iş başarısız olur, yeni durumu okur: eğer iki iş farklı partition'lara dokunduysa çakışma yoktur ve ikinci iş sürüm 7 olarak tekrar dener. Aynı dosyalara dokunduysa hata verir.

**3. UPDATE, DELETE, MERGE.** Parquet dosyaları değiştirilemez, ama log sayesinde "eski dosyayı çıkar, yerine yenisini ekle" işlemi tek bir atomik commit olur.

**4. Time travel.** Eski dosyalar hemen silinmez. Log'u sürüm 42'ye kadar okursan, o anda geçerli dosyaları bulursun ve tablonun o anki halini sorgulayabilirsin.

**5. Schema enforcement ve evolution.** Tablonun şeması log'da yazılıdır. Uymayan veri yazılmak istenirse reddedilir. Yeni bir sütun eklemek ise bilinçli bir işlemle (`ALTER TABLE ADD COLUMN` ya da `mergeSchema`) yapılır.

Aşağıdaki simülasyonda bu log'un nasıl büyüdüğünü kendin dene.

<!-- sim:txlog -->

## 3. Güncelleme nasıl yapılır? Copy-on-write ve merge-on-read

Bir dosyadaki birkaç satırı değiştirmenin iki yolu vardır.

**Copy-on-write (CoW):** satırın bulunduğu dosyanın tamamı, değişiklikle birlikte yeniden yazılır.
- Okuma hızlıdır: dosyalar her zaman "temiz"dir.
- Yazma pahalıdır: tek satır için koca dosya yeniden yazılır.

**Merge-on-read (MoR):** dosyaya dokunulmaz. Değişiklik (ya da "şu satırlar silindi" bilgisi) küçük ayrı bir dosyaya yazılır. Okurken ana dosya ile bu küçük dosyalar birleştirilir. Delta Lake'teki **deletion vector**'ler ve Iceberg'deki **delete file**'lar bu yaklaşımı kullanır.
- Yazma hızlıdır.
- Okuma biraz yavaşlar: her okumada birleştirme yapılır. Bu yüzden düzenli **compaction** ile küçük dosyalar ana dosyalara işlenir.

**Elle hesap.** Tablo 100 dosyadan oluşuyor, her dosya 128 MB. Bir güncelleme 1.000 satırı değiştiriyor ve bu satırlar 40 farklı dosyaya dağılmış.

- **CoW:** 40 dosya yeniden yazılır: 40 × 128 MB = **5,12 GB** yazma.
- **MoR:** sadece değişen 1.000 satırın bilgisi yazılır: satır başına yaklaşık 200 byte ise 1.000 × 200 byte = **0,2 MB**. Ama sonraki her okuma 40 dosya için ek bir birleştirme yapar.

Hangisini seçmeli?

| iş yükü | öneri | neden |
|---|---|---|
| günde bir kez büyük toplu yükleme, çok okuma | CoW | okumalar hızlı kalır, yazma zaten seyrek |
| her dakika küçük güncellemeler (CDC, streaming upsert) | MoR | her küçük değişiklik için GB'larca yeniden yazma kabul edilemez |
| KVKK/GDPR silme talepleri | MoR + düzenli compaction | silme hemen görünür, fiziksel temizlik sonra yapılır |

## 4. Time travel, schema evolution ve bakım

### Time travel

```sql
SELECT * FROM siparisler VERSION AS OF 42;
SELECT * FROM siparisler TIMESTAMP AS OF '2026-12-01 00:00:00';
```

Ne işe yarar?

- **ML'de tekrarlanabilirlik:** model eğitilirken tablonun sürüm numarasını kaydet. Altı ay sonra "bu model neden böyle tahmin ediyor?" sorusunda aynı veriyi tekrar çekebilirsin.
- **Hata geri alma:** yanlış bir `UPDATE` çalıştıysa `RESTORE TABLE siparisler TO VERSION AS OF 41` ile bir önceki duruma dönülebilir.
- **Denetim:** "geçen ayın raporu hangi veriyle üretildi?"

**Sınırı:** time travel sonsuza kadar sürmez. Eski dosyalar yer kaplar ve **VACUUM** onları siler (Delta'da varsayılan olarak 7 günden eski, artık kullanılmayan dosyalar). Silinen dosyalara ihtiyaç duyan sürümlere artık dönülemez. Bir modelin eğitim verisini yıllarca saklamak gerekiyorsa, o sürüm ayrı bir tabloya kopyalanmalıdır.

### Schema evolution

- **Sütun eklemek:** genelde güvenlidir; eski dosyalarda o sütun NULL olarak okunur.
- **Sütun adını değiştirmek ya da silmek:** Iceberg sütunları adla değil **id** ile takip ettiği için bunu dosyaları yeniden yazmadan yapabilir. Delta'da bunun için "column mapping" özelliğinin açık olması gerekir.
- **Tip genişletmek** (ör. `int` → `long`): genelde desteklenir. **Tip daraltmak** (ör. `string` → `int`): desteklenmez, çünkü eski veri yeni tipe sığmayabilir.

### Partition evolution ve hidden partitioning

Iceberg'de partition sütunu kullanıcıdan gizlenebilir (**hidden partitioning**): tablo `days(siparis_zamani)` ile bölünür, ama kullanıcı sadece `WHERE siparis_zamani >= '2026-12-01'` yazar ve Iceberg doğru partition'ları kendisi bulur. Ayrıca partition şeması sonradan değiştirilebilir (aylıktan günlüğe), eski veriyi yeniden yazmadan.

### Bakım işleri

| işlem | ne yapar | ne zaman |
|---|---|---|
| OPTIMIZE / compaction | küçük dosyaları büyük dosyalarda birleştirir | sık küçük yazmalardan sonra, ör. her gece |
| Z-ORDER / clustering | veriyi sık filtrelenen sütunlara göre yakınlaştırır | filtreli sorgular yavaşsa |
| VACUUM / expire snapshots | artık kullanılmayan eski dosyaları siler | düzenli olarak; time travel ihtiyacını düşünerek |

## 5. Medallion architecture: bronze, silver, gold

Lakehouse'larda veri genelde üç katmanda ilerler. Bu, [Data warehouse](#dwh) sayfasındaki staging → core → mart ve [Data lake](#data-lake) sayfasındaki raw → clean → curated fikrinin aynısıdır, sadece adları farklıdır.

- **Bronze:** kaynaktan gelen ham veri, olduğu gibi. Tekrarlar, bozuk değerler, tutarsız yazımlar burada kalır. Amaç: hiçbir şey kaybolmasın ve gerekirse her şey baştan hesaplanabilsin.
- **Silver:** temizlenmiş, tekrarları atılmış, tipleri düzeltilmiş, farklı kaynaklarla birleştirilmiş veri. "Şirketteki tek doğru sipariş tablosu."
- **Gold:** belli bir iş sorusu için hazırlanmış özet tablolar: günlük ciro, müşteri segmentleri, ML feature tabloları.

<!-- fig:medallion -->

**Elle örnek (yukarıdaki şekil):** bronze'da 5 kayıt var. Silver'a geçerken:

- id 2 iki kez gelmiş: **1 tekrar** silinir.
- id 3'ün tutarı `"abc"`: sayıya çevrilemez, kayıt **karantina** tablosuna gider.
- `istanbul` ve `ISTANBUL` → `İstanbul` olarak düzeltilir.

Silver'da 3 kayıt kalır. Gold'da bunlar gün ve şehir başına toplanır: 21 Aralık'ta İstanbul 120, Ankara 85,5; 22 Aralık'ta İstanbul 40.

> **Gerçek hayatta:** Medallion, bir maden işletmesine benzer. Bronze, madenden çıkan taş ve toprak karışımıdır. Silver, yıkanıp ayıklanmış cevherdir. Gold ise kuyumcuya satılmaya hazır külçedir. Hiçbir aşama atlanmaz ve madenden çıkan ham malzeme her zaman saklanır: ayıklama yönteminde bir hata bulunursa baştan işlenebilir.

## 6. Delta Lake, Iceberg ve Hudi

| | Delta Lake | Apache Iceberg | Apache Hudi |
|---|---|---|---|
| ilk geliştiren | Databricks | Netflix | Uber |
| metadata yapısı | `_delta_log` (JSON commit'ler + checkpoint'ler) | metadata → snapshot → manifest ağacı | timeline |
| güçlü yanı | Spark ve Databricks ile çok sıkı entegrasyon | motor bağımsızlığı, hidden partitioning, partition evolution | sık upsert'ler ve CDC için tasarlanmış |
| yaygın motorlar | Spark, Databricks, Trino, DuckDB | Spark, Trino, Flink, Snowflake, BigQuery, Athena, DuckDB | Spark, Flink, Trino |

Üçü de aynı problemi çözer ve aradaki farklar giderek azalıyor. Delta UniForm ve Apache XTable gibi projeler, bir formatta yazılmış tabloyu diğer formatlarda da okunabilir yapar. Seçim genelde şirketin kullandığı platforma göre yapılır: Databricks kullanan Delta'yı, çok sayıda farklı motorla çalışan Iceberg'i seçme eğilimindedir.

**Catalog:** lakehouse'ta da tabloların listesini, şemalarını ve erişim izinlerini tutan bir catalog gerekir: Unity Catalog, AWS Glue, Polaris, Nessie, Hive Metastore. Iceberg için "REST catalog" adında ortak bir standart da vardır.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| time travel | eğitim verisinin sürüm numarasını MLflow'a kaydetmek; modeli aynı veriyle yeniden üretmek |
| MERGE / upsert | CDC ile gelen değişiklikleri silver tablosuna işlemek; feature tablolarını güncellemek |
| ACID | aynı anda yazan streaming ve batch işlerinin birbirini bozmaması |
| DELETE | KVKK/GDPR kapsamında bir kişinin verisini bütün tablolardan silmek |
| schema enforcement | kaynak sistemdeki beklenmedik bir değişikliğin feature tablosunu sessizce bozmasını engellemek |
| medallion | feature'ların gold katmanında, ham event'lerin bronze'da tutulması |
| change data feed | bir tablodaki değişiklikleri bir sonraki adıma (ör. online feature store'a) aktarmak |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Çok sayıda küçük dosya.**
- *Tespit:* tablo detaylarında (`DESCRIBE DETAIL`) dosya sayısı çok yüksek, ortalama dosya boyutu birkaç MB.
- *Çözüm:* düzenli `OPTIMIZE`/compaction; streaming yazmalarda auto-compaction veya daha uzun trigger aralığı.
- *Örnek:* her 10 saniyede bir yazan bir stream günde 8.640 commit ve 8.640 küçük dosya üretiyordu. Gece çalışan bir `OPTIMIZE` ile bunlar 20 dosyaya indi ve sorgular 15 kat hızlandı.

**2. Time travel beklenmedik şekilde çalışmıyor.**
- *Tespit:* `VERSION AS OF 30` sorgusu "dosya bulunamadı" hatası veriyor.
- *Çözüm:* VACUUM saklama süresini time travel ihtiyacına göre ayarla; uzun süre saklanması gereken sürümleri ayrı bir tabloya kopyala.
- *Örnek:* bir ekip yer açmak için saklama süresini 0 saate indirip VACUUM çalıştırdı; bir haftalık denetim sorgusu artık çalışmadı.

**3. Eşzamanlı yazma çakışmaları.**
- *Tespit:* işler `ConcurrentModificationException` gibi hatalarla başarısız oluyor.
- *Çözüm:* aynı tabloya yazan işlerin farklı partition'lara dokunmasını sağla; MERGE koşullarına partition filtresi ekle; işleri sıraya koy.
- *Örnek:* iki MERGE işi bütün tabloyu tarıyordu ve her seferinde çakışıyordu. Koşula `AND tarih = bugun` eklenince çakışmalar bitti.

**4. MERGE çok yavaş.**
- *Tespit:* küçük bir güncelleme dakikalarca sürüyor; neredeyse bütün dosyalar yeniden yazılıyor.
- *Çözüm:* MERGE koşuluna partition filtresi ekle; eşleşme sütununa göre Z-ORDER/clustering yap; sık küçük güncellemelerde merge-on-read'e geç (deletion vector'ler).
- *Örnek:* 1.000 satırlık bir güncelleme 2 TB'lık tablonun 900 dosyasını yeniden yazıyordu. `musteri_id`'ye göre clustering sonrası sadece 12 dosya etkilendi.

**5. Bronze'daki bozuk verinin gold'a kadar akması.**
- *Tespit:* dashboard'da imkânsız değerler (negatif ciro, gelecekteki tarihler).
- *Çözüm:* silver'a geçerken veri kalitesi kuralları ve karantina tablosu; Delta'da `CHECK` constraint'leri.
- *Örnek:* `ALTER TABLE siparisler ADD CONSTRAINT pozitif_tutar CHECK (tutar >= 0)` eklendikten sonra negatif tutarlı kayıtlar yazılamadı.

## Python ile

**Delta tablosu yazmak, güncellemek ve time travel (PySpark + delta-spark):**

```python
from delta.tables import DeltaTable

df.write.format("delta").mode("append").save("s3://lake/silver/siparisler")

tablo = DeltaTable.forPath(spark, "s3://lake/silver/siparisler")

# MERGE: yeni gelen değişiklikleri işle (upsert)
(tablo.alias("t")
   .merge(degisiklikler.alias("d"), "t.id = d.id")
   .whenMatchedUpdateAll()
   .whenNotMatchedInsertAll()
   .execute())

# tablonun geçmişi: hangi sürümde hangi işlem yapıldı?
tablo.history().select("version", "timestamp", "operation").show()

# time travel: modeli eğittiğimiz sürüm
egitim = spark.read.format("delta").option("versionAsOf", 42).load("s3://lake/silver/siparisler")
```

**Spark olmadan, sadece Python ile (deltalake paketi):**

```python
from deltalake import DeltaTable, write_deltalake
import pandas as pd

write_deltalake("data/siparisler", pd.DataFrame({"id": [1, 2], "tutar": [120.0, 85.5]}))
dt = DeltaTable("data/siparisler")
print(dt.version())                         # 0
print(dt.files())                           # geçerli Parquet dosyaları
eski = DeltaTable("data/siparisler", version=0).to_pandas()
```

**Iceberg tablosunu okumak (pyiceberg):**

```python
from pyiceberg.catalog import load_catalog

catalog = load_catalog("default")
tablo = catalog.load_table("satis.siparisler")
df = tablo.scan(row_filter="tarih >= '2026-12-01'").to_pandas()
for s in tablo.snapshots():
    print(s.snapshot_id, s.timestamp_ms)
```

## Sık yapılan hatalar

- **Lakehouse'u "sadece Parquet" sanmak.** Log'u atlayıp Parquet dosyalarını doğrudan okumak, silinmiş ya da yarım kalmış verinin de okunması demektir. Tabloyu her zaman table format'ı anlayan bir motorla oku.
- **Delta/Iceberg klasöründeki dosyaları elle silmek ya da taşımak.** Log ile dosyalar arasındaki uyum bozulur ve tablo okunamaz hale gelebilir.
- **VACUUM'u hiç çalıştırmamak.** Eski dosyalar birikir ve depolama faturası sürekli büyür.
- **VACUUM saklama süresini çok kısaltmak.** Time travel ve uzun süren okumalar bozulur.
- **Bronze'u atlamak.** Kaynaktan gelen veriyi doğrudan temizleyip silver'a yazmak, temizleme kuralında hata çıktığında geçmişi yeniden üretmeyi imkânsız hale getirir.

## Kendini test et

<details><summary><b>1. Bir tablo 200 dosyadan oluşuyor, her biri 256 MB. Bir güncelleme 25 dosyadaki satırları değiştiriyor. Copy-on-write ile kaç GB yeniden yazılır?</b></summary>

25 × 256 MB = 6.400 MB = **6,4 GB**. Merge-on-read ile sadece değişen satırların bilgisi yazılır; bu genelde birkaç MB'tır.
</details>

<details><summary><b>2. İki iş aynı anda bir Delta tablosunun 7. sürümünü okuyup 8. sürümü yazmaya çalışıyor. Biri 2026-12-21 partition'ına, diğeri 2026-12-22 partition'ına append yapıyor. Ne olur?</b></summary>

`00008.json`'ı ilk yazan kazanır. Diğer iş commit'inin başarısız olduğunu görür, 8. sürümü okur ve iki işin farklı partition'lara dokunduğunu, yani çakışma olmadığını anlar. Commit'ini **9. sürüm** olarak tekrar dener ve başarılı olur.
</details>

<details><summary><b>3. Bir model 3 ay önce `siparisler` tablosunun 120. sürümüyle eğitildi. Bugün aynı veriyi okumak istiyorsun ama sorgu hata veriyor. Olası neden nedir ve gelecekte nasıl önlenir?</b></summary>

120. sürümün ihtiyaç duyduğu dosyalar **VACUUM** ile silinmiş olabilir (saklama süresi 3 aydan kısa). Önlemek için eğitim verisi, eğitim anında ayrı bir tabloya ya da snapshot'a kopyalanmalı (ya da o tablonun saklama süresi uzatılmalı) ve sürüm bilgisi modelle birlikte kaydedilmelidir.
</details>

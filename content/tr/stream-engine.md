## Bu konu neden önemli?

[Stream processing kavramları](#streaming-temel) sayfasında event time, pencereler, watermark, state ve teslim garantilerini gördük. [Kafka](#kafka) sayfasında olayların nasıl taşındığını gördük. Bu sayfa iki soruyu cevaplıyor:

1. Akan veriyi **hangi motor** işler ve bu motorlar arasındaki farklar nelerdir? (Flink, Spark Structured Streaming, Kafka Streams ve diğerleri)
2. İşlenmiş taze veriyi kullanıcılar **saniyenin altında nasıl sorgular**? (real-time OLAP: Pinot, Druid, ClickHouse)

> **Gerçek hayatta:** Bir yemek siparişi uygulaması düşün. Restoran sahibi kendi panelinde "son 15 dakikada kaç sipariş aldım, ortalama hazırlama süresi ne?" görüyor. Bu sayı her birkaç saniyede güncelleniyor ve on binlerce restoran aynı anda kendi panelini açıyor. Arkada bir akış motoru siparişleri Kafka'dan okuyup her restoran için pencere hesapları yapıyor, sonuçları da on binlerce eşzamanlı sorguya milisaniyeler içinde cevap verebilen bir real-time OLAP veritabanına yazıyor.

## 1. İki yaklaşım: micro-batch ve olay olay işleme

| | micro-batch | olay olay (record at a time) |
|---|---|---|
| nasıl çalışır | gelen olayları kısa aralıklarla (örneğin her 1 saniye) küçük bir batch olarak işler | her olayı geldiği anda işler |
| tipik gecikme | yüzlerce milisaniye ile saniyeler | milisaniyeler |
| örnek | Spark Structured Streaming | Apache Flink, Kafka Streams |
| güçlü yanı | batch koduyla aynı API, yüksek throughput, basit hata kurtarma | çok düşük gecikme, zengin state ve zaman kontrolü |

**Elle hesap: micro-batch'in kararlılık sınırı.** Saniyede 20.000 olay geliyor, motor saniyede 50.000 olay işleyebiliyor, her batch'in sabit başlatma maliyeti 0,2 saniye.

- **Trigger 1 saniye:** batch'te 20.000 olay birikir; işlemesi 0,2 + 20.000 / 50.000 = **0,6 saniye**. 1 saniyeden kısa, sistem yetişiyor. Bir olay en çok 1 saniye batch'in kapanmasını, sonra 0,6 saniye işlenmesini bekler: en çok **1,6 saniye** gecikme.
- **Trigger 0,5 saniye:** 10.000 olay, işlemesi 0,2 + 0,2 = 0,4 saniye. Yetişiyor, en çok **0,9 saniye** gecikme.
- **Trigger 0,3 saniye:** 6.000 olay, işlemesi 0,2 + 0,12 = **0,32 saniye**. Bu, 0,3 saniyeden uzun! Her batch bir sonrakini geciktirir; gecikme sürekli büyür.

Sınır: T × (1 − 20.000 / 50.000) > 0,2, yani **T > 0,33 saniye**. Aralığı küçültmek gecikmeyi azaltır, ama sabit maliyet yüzünden bir noktadan sonra sistemi geride bırakır. Olay olay işleyen bir motorda bu sabit maliyet olmadığı için gecikme milisaniyeler düzeyinde kalabilir.

<!-- sim:latencylab -->

## 2. Apache Flink

Flink, baştan akış için tasarlanmış bir motordur. Batch'i de "sonu olan bir akış" olarak görür.

- **Gerçek event time desteği:** watermark'lar, sırasız olaylar, geç olaylar için ayrı çıkış (side output).
- **Büyük state:** state, her makinenin yerel diskinde (RocksDB) tutulabilir; yüzlerce GB state mümkündür.
- **Checkpoint ile exactly-once:** Flink belli aralıklarla akışa özel işaretler (**barrier**) gönderir. Bir operatör, bütün girişlerinden aynı barrier'ı alınca o anki state'inin bir anlık görüntüsünü kalıcı depolamaya yazar. Çökme olursa bütün operatörler aynı tutarlı noktaya döner ve Kafka'dan o noktadaki offset'ten okumaya devam eder.
- **Savepoint:** elle alınan checkpoint. Kodu güncellemek, işi başka bir kümeye taşımak ya da bir hatayı düzelttikten sonra geçmişi yeniden işlemek için kullanılır.
- **Hedeflere exactly-once yazma:** Kafka gibi transaction destekleyen hedeflere **two-phase commit** ile yazar: sonuçlar checkpoint tamamlanınca "onaylanır".
- **Flink SQL:** akış işlerini SQL ile yazmak mümkündür.

**Elle hesap: checkpoint aralığı.** Checkpoint her 60 saniyede bir alınıyor ve iş 45. saniyede çöküyor. Flink son checkpoint'e döner ve son 45 saniyenin olaylarını Kafka'dan yeniden işler. Saniyede 20.000 olay için bu **900.000 olay** demektir; motor saniyede 50.000 olay işleyebiliyorsa yeniden işleme yaklaşık 18 saniye sürer. Aralığı 10 saniyeye indirmek kurtarmayı hızlandırır, ama sık checkpoint almanın da bir maliyeti vardır.

## 3. Spark Structured Streaming

Spark Structured Streaming, akışı **sürekli büyüyen bir tablo** olarak görür. Aynı DataFrame ve SQL kodu batch'te ve akışta çalışır (bkz. [Apache Spark](#spark)).

- **Trigger:** batch'lerin ne sıklıkla çalışacağı: `processingTime="1 second"`; ya da birikmiş veriyi bir kez işleyip duran `availableNow=True`, saatlik çalışan "akış" işleri için idealdir.
- **Output mode:** `append` (sadece yeni satırlar), `update` (değişen satırlar), `complete` (bütün sonuç tablosu).
- **Exactly-once:** kaynak offset'leri ve state'i checkpoint'e yazar; idempotent ya da transactional bir hedefle (Delta Lake gibi) birlikte uçtan uca exactly-once sağlar.
- **Güçlü yanı:** ekip zaten Spark kullanıyorsa yeni bir sistem öğrenmeden akış işi yazmak.

## 4. Diğer seçenekler

| araç | ne zaman |
|---|---|
| **Kafka Streams** | ayrı bir küme istemeyen, Java/Kotlin uygulamasının içine gömülen hafif bir kütüphane; girdi ve çıktı Kafka |
| **ksqlDB** | Kafka üzerinde SQL ile akış işleri |
| **Apache Beam / Google Dataflow** | aynı kodu farklı motorlarda çalıştırmak; Dataflow yönetilen ve otomatik ölçeklenen servis |
| **AWS Managed Service for Apache Flink** | sunucu yönetmeden Flink |
| **Materialize, RisingWave** | streaming database: SQL ile tanımlanan ve sürekli güncellenen materialized view'lar |

**Ne zaman hangisi?** Milisaniye gecikme, karmaşık event time mantığı ve büyük state → **Flink**. Ekip Spark biliyor ve birkaç saniye gecikme yeterli → **Spark Structured Streaming**. Basit dönüşümler ve her şey zaten Kafka'da → **Kafka Streams** ya da **ksqlDB**.

## 5. Akışta join

- **Stream–table join (zenginleştirme):** her sipariş olayına müşterinin segmentini eklemek. Müşteri tablosu küçükse belleğe alınır ya da bir CDC akışından sürekli güncellenir.
- **Stream–stream join:** iki akışı birleştirmek, örneğin reklam gösterimleri ve tıklamalar. Bir tıklama, gösterimden saatler sonra da gelebilir; sonsuza kadar beklenemeyeceği için join'e bir **zaman sınırı** konur: "tıklama, gösterimden en fazla 1 saat sonra gelmelidir". Watermark bu sınırla birlikte eski state'in silinmesini sağlar.

**Elle hesap:** saniyede 5.000 gösterim geliyor ve 1 saat bekleniyor. State'te 5.000 × 3.600 = **18 milyon** gösterim tutulur. Gösterim başına 200 byte ile yaklaşık **3,6 GB** state. Sınır 24 saat olsaydı state 24 katına, yaklaşık 86 GB'a çıkardı.

## 6. Real-time OLAP: taze veriyi hızlı sorgulamak

Akış motoru sonuçları bir yere yazmalıdır. Klasik bir veri ambarı dakikalar ya da saatler gecikmeli yüklenir ve binlerce eşzamanlı küçük sorgu için tasarlanmamıştır. **Real-time OLAP** veritabanları bu boşluğu doldurur:

- Veriyi doğrudan Kafka'dan, saniyeler içinde alır (**ingest**).
- Sütunlu saklama, indeksler ve ön toplama ile **saniyenin altında** sorgu cevaplar.
- Binlerce **eşzamanlı** sorguyu kaldırır: kullanıcıya dönük paneller ve uygulama içi analitik için.

| araç | öne çıkan |
|---|---|
| **Apache Pinot** | kullanıcıya dönük analitik, çok yüksek eşzamanlılık; LinkedIn'in "profilimi kim görüntüledi" gibi özellikleri |
| **Apache Druid** | zaman serisi ve olay verisi, ingest sırasında rollup |
| **ClickHouse** | çok hızlı sütunlu SQL veritabanı, geniş kullanım alanı |

**Rollup (ön toplama):** sorgular genelde tek tek olaylarla değil, özetlerle ilgilenir: "dakika başına ülke ve cihaz türüne göre sipariş sayısı". Veriyi ingest sırasında bu düzeyde toplamak satır sayısını büyük ölçüde azaltır.

**Elle hesap:** günde 1 milyar olay. Dakika × ülke (200) × cihaz türü (3) düzeyinde toplanırsa en fazla 1.440 × 200 × 3 = **864.000 satır** kalır. Bu, yaklaşık **1.157 kat** azalma demektir. Bedeli: tek tek olaylara artık bakılamaz; ham veri lakehouse'ta saklanmalıdır.

<!-- fig:rtarch -->

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| Flink ile pencere hesapları | dolandırıcılık modelinin "son 5 dakikadaki işlem sayısı" gibi feature'larını canlı üretmek |
| online feature store | akış motorunun yazdığı taze feature'ları modelin milisaniyelerde okuması |
| stream–table join | her olayı kullanıcı profili ile zenginleştirip modele göndermek |
| stream–stream join | reklam gösterimi ile tıklamayı eşleyip tıklama tahmini modelinin etiketini üretmek |
| savepoint ve replay | yeni bir feature tanımını geçmiş olaylar üzerinde yeniden hesaplamak |
| real-time OLAP | modelin canlı performansını (tahmin dağılımı, onay oranı) dakika dakika izlemek |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Backpressure: motor yetişemiyor.**
- *Tespit:* Flink arayüzünde operatörler "backpressured" görünüyor; Kafka lag'i büyüyor.
- *Çözüm:* darboğaz operatörü bul (genelde yavaş bir dış çağrı ya da skew); paralelliği artır; dış çağrıları asenkron yap (Flink async I/O).
- *Örnek:* her olay için bir REST API'yi senkron çağıran zenginleştirme adımı olay başına 20 ms bekliyordu: tek bir paralel görev saniyede en fazla 50 olay işleyebiliyordu. Async I/O ile aynı anda 100 istek gönderilince throughput 100 kat arttı.

**2. Checkpoint'lerin uzaması ya da başarısız olması.**
- *Tespit:* checkpoint süresi checkpoint aralığına yaklaşıyor; zaman aşımı hataları var.
- *Çözüm:* state'i küçült (TTL, watermark); artımlı (incremental) checkpoint kullan; backpressure'ı çöz, çünkü barrier'lar da kuyrukta bekler.
- *Örnek:* 400 GB state'in tamamı her 60 saniyede yazılmaya çalışılıyordu. Artımlı checkpoint'e geçilince her seferinde sadece değişen yaklaşık 3 GB yazıldı.

**3. Micro-batch'in geride kalması.**
- *Tespit:* Spark arayüzünde batch süresi trigger aralığından uzun; "falling behind" uyarısı.
- *Çözüm:* trigger aralığını büyüt, kaynak ekle ya da her batch'te okunacak en fazla veri miktarını sınırla (`maxOffsetsPerTrigger`).
- *Örnek:* yukarıdaki elle hesapta 0,3 saniyelik trigger sistemi geride bıraktı; 1 saniyeye çıkarılınca sistem kararlı hale geldi.

**4. Hedefte çift kayıtlar.**
- *Tespit:* çökme ve yeniden başlatmadan sonra hedef tabloda aynı olay iki kez var.
- *Çözüm:* transactional hedef (Kafka transactions, Delta Lake) ya da idempotent yazma (`MERGE`, upsert); her olayın benzersiz id'si.
- *Örnek:* PostgreSQL'e `INSERT` ile yazan bir iş, çökmeden sonra son checkpoint'ten beri yazılmış 900.000 satırı yeniden yazdı. `ON CONFLICT (event_id) DO NOTHING` ile tekrar yazmalar etkisiz hale geldi.

**5. Akış ve batch sonuçlarının farklı çıkması.**
- *Tespit:* gerçek zamanlı panel ile ertesi günün batch raporu aynı metrik için farklı sayı gösteriyor.
- *Çözüm:* iki yerde de aynı tanımı kullan (event time, aynı pencere, aynı filtreler); mümkünse aynı kodu (Spark ya da Flink SQL) iki modda çalıştır; geç olayları izle.
- *Örnek:* panel processing time'a, rapor event time'a göre hesaplıyordu; gece yarısına yakın siparişler farklı günlere düşüyordu. Panel event time'a geçirilince fark %0,1'in altına indi.

## Python ile

**PyFlink ile SQL: Kafka'dan okuyup dakikalık pencere sayımı:**

```python
from pyflink.table import EnvironmentSettings, TableEnvironment

t = TableEnvironment.create(EnvironmentSettings.in_streaming_mode())

t.execute_sql("""
CREATE TABLE siparisler (
    restoran_id STRING,
    tutar       DOUBLE,
    olay_zamani TIMESTAMP(3),
    WATERMARK FOR olay_zamani AS olay_zamani - INTERVAL '30' SECOND
) WITH ('connector' = 'kafka', 'topic' = 'orders',
        'properties.bootstrap.servers' = 'broker:9092',
        'scan.startup.mode' = 'latest-offset', 'format' = 'json')
""")

t.execute_sql("""
SELECT restoran_id, window_start, COUNT(*) AS siparis, SUM(tutar) AS ciro
FROM TABLE(TUMBLE(TABLE siparisler, DESCRIPTOR(olay_zamani), INTERVAL '1' MINUTE))
GROUP BY restoran_id, window_start, window_end
""").print()
```

**Spark Structured Streaming: trigger ve kaynak sınırı:**

```python
sorgu = (spark.readStream.format("kafka")
         .option("kafka.bootstrap.servers", "broker:9092")
         .option("subscribe", "orders")
         .option("maxOffsetsPerTrigger", 200_000)        # bir batch'te en fazla 200 bin olay
         .load()
         .selectExpr("CAST(value AS STRING) AS json")
         .writeStream
         .trigger(processingTime="1 second")             # her saniye bir micro-batch
         .option("checkpointLocation", "s3://lake/chk/orders")
         .format("delta").start("s3://lake/bronze/orders"))
```

## Sık yapılan hatalar

- **Gerçekte gerekmeyen düşük gecikme için Flink kurmak.** Birkaç dakika yetiyorsa sık çalışan bir batch ya da `availableNow` trigger'ı çok daha basittir.
- **State'i sınırlamamak.** Watermark ve TTL olmadan state, sonunda belleği ve diski doldurur.
- **Checkpoint'i kapatmak ya da test etmemek.** Kurtarmanın gerçekten çalıştığını, işi bilerek çökerterek dene.
- **Hedefin teslim garantisini unutmak.** Motor exactly-once olsa da hedef idempotent değilse çift kayıt oluşur.
- **Real-time OLAP'ı veri ambarının yerine koymak.** Real-time OLAP taze ve önceden bilinen sorgular içindir; karmaşık, keşif amaçlı analizler için ambar ya da lakehouse daha uygundur.

## Kendini test et

<details><summary><b>1. Saniyede 30.000 olay geliyor, motor saniyede 60.000 olay işliyor ve her micro-batch'in sabit maliyeti 0,5 saniye. En kısa kararlı trigger aralığı nedir?</b></summary>

Batch süresi 0,5 + 30.000 T / 60.000 = 0,5 + 0,5 T olur. Bunun T'den kısa olması gerekir: 0,5 + 0,5 T < T → 0,5 < 0,5 T → **T > 1 saniye**.
</details>

<details><summary><b>2. Bir Flink işi her 30 saniyede checkpoint alıyor. Saniyede 8.000 olay geliyor. İş en kötü durumda çökerse en fazla kaç olay yeniden işlenir?</b></summary>

En kötü durum, çökmenin bir sonraki checkpoint'ten hemen önce olmasıdır: yaklaşık 30 saniyelik olay yeniden işlenir, yani 8.000 × 30 = **240.000 olay**. Hedef idempotent ya da transactional olduğu sürece bu, sonucu bozmaz.
</details>

<details><summary><b>3. Günde 500 milyon tıklama olayı var. Saat × ülke (150) × kampanya (40) düzeyinde rollup yapılırsa günde en fazla kaç satır kalır? Kaç kat azalma olur?</b></summary>

24 × 150 × 40 = **144.000 satır**. 500.000.000 / 144.000 ≈ **3.472 kat** azalma.
</details>

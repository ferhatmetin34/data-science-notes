## Bu konu neden önemli?

[MapReduce](#mapreduce) büyük veriyi birçok makineye bölerek işlemeyi mümkün kıldı, ama iki büyük sorunu vardı: her adım sonucunu diske yazıyordu ve her şeyi map ve reduce fonksiyonlarıyla yazmak zordu. **Apache Spark** bu iki sorunu çözdü:

- **Bellekte çalışır.** Ara sonuçlar mümkün olduğunca bellekte tutulur. Aynı veriyi defalarca okuyan işler (makine öğrenmesi, tekrarlı analizler) bu yüzden çok daha hızlıdır.
- **Kullanımı kolaydır.** Python (PySpark), SQL, Scala, Java ve R ile yazılır. `filter`, `groupBy`, `join` gibi tanıdık işlemler vardır; pandas'a benzer bir DataFrame API'si sunar.
- **Tek motor, birçok iş:** toplu işleme (batch), SQL, akış işleme (Structured Streaming) ve makine öğrenmesi (MLlib).

Bugün Spark, büyük veride en yaygın kullanılan işleme motorudur. Databricks, AWS EMR, Google Dataproc ve Azure Synapse gibi platformların merkezinde çalışır.

> **Gerçek hayatta:** Büyük bir restoran mutfağı düşün. **Şef (driver)** siparişi alır, tarifi adımlara böler ve işleri dağıtır; kendisi yemek pişirmez. **Aşçılar (executor'lar)** tezgâhlarında işleri yapar; her aşçının birkaç eli (**core**) vardır ve her el aynı anda bir işi yapar. 100 kilo patates (**veri**) 50 kasaya (**partition**) bölünür ve her kasa bir iş (**task**) olur. Bazı işler kasadan kasaya bağımsızdır: soymak, doğramak (**narrow**). Ama "bütün patatesleri boyuna göre ayır" gibi bir iş, kasaların içeriğini birbirine karıştırmayı gerektirir (**shuffle**). Bu, mutfağın en yavaş ve en karmaşık işidir.

## 1. Spark'ın mimarisi

| parça | görevi |
|---|---|
| **driver** | programını çalıştırır, planı kurar, işi task'lara böler ve executor'lara dağıtır |
| **cluster manager** | makineleri ve kaynakları sağlar: YARN, Kubernetes ya da Spark'ın kendi standalone yöneticisi |
| **executor** | worker makinelerde çalışan süreçler; task'ları çalıştırır ve veriyi bellekte tutar |
| **core** | bir executor'un aynı anda çalıştırabildiği task sayısı |
| **partition** | verinin bir parçası; her partition bir task tarafından işlenir |

**Elle hesap:** 4 executor, her birinde 4 core → aynı anda **16 task** çalışabilir. 200 partition'lık bir veri 200 / 16 = 12,5, yani **13 dalgada** (wave) işlenir. Partition sayısı 16'nın tam katı olsaydı son dalga yarı boş kalmazdı.

## 2. DataFrame, transformation ve action

Spark'ta veri çoğu zaman bir **DataFrame** olarak tutulur: sütunları ve tipleri olan, birçok makineye dağılmış bir tablo. (Eski API olan RDD hâlâ vardır ama yeni kodda nadiren kullanılır.)

DataFrame işlemleri iki türdür:

- **Transformation:** yeni bir DataFrame tarifi üretir. `filter`, `select`, `withColumn`, `groupBy`, `join`. **Hemen çalışmaz.**
- **Action:** bir sonuç ister ve işi başlatır. `count`, `show`, `collect`, `write`, `toPandas`.

Buna **lazy evaluation** (tembel değerlendirme) denir. Spark, bir action görene kadar sadece plan kurar. Bunun büyük bir avantajı vardır: Spark bütün planı bir arada gördüğü için onu **optimize edebilir**. Spark'ın **Catalyst** optimizer'ı örneğin:

- sadece gereken sütunları okur (**column pruning**),
- filtreleri dosya okumaya kadar indirir (**predicate pushdown**), böylece Parquet dosyalarının ilgisiz parçaları hiç okunmaz (bkz. [Veri formatları](#veri-formatlari)),
- join sırasını ve join stratejisini seçer.

### Narrow ve wide transformation

- **Narrow:** her çıktı partition'ı sadece bir girdi partition'ına bağlıdır. `filter`, `select`, `withColumn`. Veri makineler arasında taşınmaz.
- **Wide:** bir çıktı partition'ı birçok girdi partition'ından veri ister. `groupBy`, `join`, `distinct`, `orderBy`. Veri ağ üzerinden yeniden dağıtılır: buna **shuffle** denir.

Spark planı shuffle noktalarından **stage**'lere böler. Bir action bir **job** başlatır, job stage'lerden, stage'ler task'lardan oluşur.

<!-- fig:sparkstages -->

`df.explain()` ile planı görebilirsin. Planda `Exchange` yazan her satır bir shuffle'dır.

## 3. Partition'lar: ne kadar büyük, kaç tane?

Paralellik partition sayısıyla belirlenir. Çok az da kötüdür, çok fazla da.

**Elle hesap:** 100 GB veri, 16 core. Bir core saniyede 50 MB işliyor, her task'ın başlatılması 0,3 saniye.

| partition | partition boyutu | bir task | dalga | toplam |
|---|---|---|---|---|
| 8 | 12,8 GB | 256 + 0,3 ≈ 256 sn | 1 (8 core boş) | **≈ 256 sn** |
| 200 | 512 MB | 10,24 + 0,3 ≈ 10,5 sn | 13 | **≈ 137 sn** |
| 2.000 | 51 MB | 1,02 + 0,3 ≈ 1,3 sn | 125 | **≈ 165 sn** |

- **8 partition:** core'ların yarısı boş kalıyor.
- **2.000 partition:** her task'ın sabit başlatma maliyeti toplamda büyüyor.
- Ortası en iyisi. Genel kural: partition başına **100–200 MB** ve partition sayısı core sayısının **2–4 katı**.

Partition'ları değiştirmek için:

- `repartition(n)`: veriyi n partition'a **shuffle ederek** eşit dağıtır. Sayıyı artırmak ya da bir sütuna göre dağıtmak için.
- `coalesce(n)`: partition'ları shuffle **etmeden** birleştirir. Sadece sayıyı azaltmak için, örneğin yazmadan önce çok sayıda küçük dosya oluşmasın diye.
- `spark.sql.shuffle.partitions`: shuffle sonrası partition sayısı, varsayılan **200**. Küçük veride fazla, çok büyük veride az olabilir.
- **AQE (Adaptive Query Execution):** Spark 3'ten beri varsayılan olarak açık. Shuffle sonrası gerçek veri boyutlarına bakıp küçük partition'ları birleştirir, skew'lu partition'ları böler ve join stratejisini değiştirebilir.

<!-- sim:sparklab -->

## 4. Shuffle, skew ve broadcast join

**Shuffle** Spark'taki en pahalı işlemdir: veri diske yazılır, ağdan gönderilir, karşı tarafta okunur. Bir Spark işini hızlandırmanın ilk yolu genelde shuffle'ı azaltmaktır.

### Skew ve salting

Bir `groupBy` ya da `join`'de aynı anahtara sahip bütün satırlar aynı partition'a gider. Bir anahtar çok sıksa (örneğin `customer_id = 'misafir'` satırların %20'si) o partition'ı işleyen task diğerlerinden çok uzun sürer.

**Elle hesap:** 100 GB veri, 100 partition. Eşit dağılımda her task 1 GB işler: 1.024 / 50 ≈ **20 saniye**. Ama "misafir" anahtarı 20 GB ise tek bir task 20.480 / 50 ≈ **410 saniye** sürer. Bütün stage bu tek task'ı bekler.

**Salting:** sıcak anahtara rastgele bir son ek eklenir: `misafir_0`, `misafir_1`, … `misafir_9`. Böylece 20 GB, 2'şer GB'lık 10 partition'a bölünür ve her biri yaklaşık **41 saniye** sürer. Join'de diğer tablodaki "misafir" satırı da 10 kez kopyalanmalıdır ki her parça eşini bulabilsin. Spark 3'te AQE'nin **skew join** özelliği bunun benzerini otomatik yapar.

### Broadcast join

Büyük bir tabloyu küçük bir tabloyla join'lerken iki tabloyu da shuffle etmek yerine, küçük tablonun tamamı her executor'a kopyalanır. Büyük tablo hiç hareket etmez. Spark, boyutu `spark.sql.autoBroadcastJoinThreshold` değerinin (varsayılan **10 MB**) altındaki tabloları otomatik broadcast eder; daha büyük ama belleğe sığan tablolar için `broadcast()` ipucu verilebilir.

**Elle hesap:** 200 GB sipariş tablosu, 5 MB'lık şehir tablosu, 20 executor. Broadcast: 5 MB × 20 = **100 MB** ağ trafiği. Shuffle join'de ise 200 GB'ın neredeyse tamamı ağdan geçer. İki stratejinin ayrıntılı maliyet hesabı için bkz. [Trino ve MPP](#trino-mpp).

## 5. Cache ve persist

Aynı DataFrame'i birden çok kez kullanacaksan, `cache()` ile belleğe alabilirsin. Yoksa Spark her action'da bütün planı baştan çalıştırır.

**Elle hesap:** 100 GB'lık bir eğitim verisiyle 20 iterasyonluk bir model eğitiliyor. Cache olmadan her iterasyon veriyi S3'ten okur: 20 × 100 GB = **2 TB okuma**. `cache()` ile ilk iterasyon okur, sonraki 19 iterasyon bellekten çalışır: **100 GB okuma**.

Dikkat: cache bellek harcar. Sadece tekrar tekrar kullanılan ve hesaplaması pahalı DataFrame'leri cache'le, işin bitince `unpersist()` ile bırak.

## 6. PySpark ve Spark SQL

Aynı işi DataFrame API'si ya da SQL ile yazabilirsin; ikisi de aynı optimizer'dan geçer ve aynı hızda çalışır.

```python
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("ciro").getOrCreate()
siparisler = spark.read.parquet("s3://lake/orders")

# DataFrame API
ciro = (siparisler
        .filter(F.col("status") == "paid")
        .groupBy("city")
        .agg(F.sum("amount").alias("ciro"), F.countDistinct("customer_id").alias("musteri")))

# Aynı iş Spark SQL ile
siparisler.createOrReplaceTempView("orders")
ciro_sql = spark.sql("""
    SELECT city, SUM(amount) AS ciro, COUNT(DISTINCT customer_id) AS musteri
    FROM orders WHERE status = 'paid' GROUP BY city
""")

ciro.write.mode("overwrite").parquet("s3://lake/revenue_by_city")
```

**UDF uyarısı:** sıradan bir Python fonksiyonunu `udf` ile kullanmak yavaştır: her satır JVM'den Python'a gönderilir ve geri alınır, üstelik optimizer fonksiyonun içini göremez. Önce `pyspark.sql.functions` içindeki hazır fonksiyonları dene. Gerçekten Python gerekiyorsa, veriyi Arrow ile toplu halde taşıyan **pandas UDF**'leri kullan; genelde satır satır UDF'den kat kat hızlıdır.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| DataFrame ve Spark SQL | milyarlarca satırdan feature tabloları üretmek |
| window fonksiyonları | müşteri başına son 30 günün harcaması, kayan ortalamalar |
| broadcast join | büyük işlem tablosunu küçük ürün ve şehir tablolarıyla zenginleştirmek |
| cache | aynı eğitim verisiyle birçok model denemek, hiperparametre araması |
| MLlib | dağıtık logistic regression, random forest, ALS ile öneri sistemi |
| pandas UDF | her müşteri grubu için ayrı bir küçük modeli paralel eğitmek |
| Structured Streaming | aynı DataFrame kodunu akan veride çalıştırmak (bkz. [Stream processing engines](#stream-engine)) |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Driver'ın belleğinin dolması.**
- *Tespit:* `OutOfMemoryError` driver'da oluşuyor; hata `collect()` ya da `toPandas()` satırında.
- *Çözüm:* büyük veriyi driver'a çekme; önce filtrele ya da topla, sonuç küçükse çek; sonucu dosyaya yaz.
- *Örnek:* 50 GB'lık bir DataFrame'e `toPandas()` çağrıldı, 8 GB'lık driver çöktü. Önce `groupBy` ile 10.000 satıra indirildi, sonra `toPandas()` sorunsuz çalıştı.

**2. Skew.**
- *Tespit:* Spark UI'da bir stage'in task süreleri: medyan 20 saniye, en uzun 7 dakika; o task'ın okuduğu shuffle verisi diğerlerinin onlarca katı.
- *Çözüm:* AQE'nin skew join özelliğini aç; sıcak anahtarı salting ile böl; mümkünse sıcak anahtarı ayrı işle.
- *Örnek:* yukarıdaki "misafir" anahtarı 10 parçaya bölündü; stage süresi 410 saniyeden yaklaşık 45 saniyeye indi.

**3. Spill: belleğe sığmayan partition'lar.**
- *Tespit:* Spark UI'da "Spill (Memory)" ve "Spill (Disk)" değerleri yüksek; task'lar beklenenden yavaş.
- *Çözüm:* partition sayısını artır (`spark.sql.shuffle.partitions`), executor belleğini artır, skew varsa onu çöz.
- *Örnek:* 500 GB'lık bir shuffle varsayılan 200 partition'la yapılıyordu: partition başına 2,5 GB. Partition sayısı 2.500'e çıkarılınca partition başına 200 MB'a indi ve spill kayboldu.

**4. Çok sayıda küçük çıktı dosyası.**
- *Tespit:* bir yazma işi on binlerce küçük dosya üretti; sonraki okumalar yavaş.
- *Çözüm:* yazmadan önce `coalesce` ya da `repartition` ile dosya sayısını ayarla; tablo formatlarının compaction özelliğini kullan.
- *Örnek:* 200 shuffle partition'ı × 365 tarih partition'ı = 73.000 dosya. Tarih sütununa göre `repartition("date")` yapılınca her tarih için tek dosya, toplam 365 dosya oluştu.

**5. Python UDF'lerin yavaşlığı.**
- *Tespit:* Spark UI'da `BatchEvalPython` ya da `PythonUDF` adımı zamanın çoğunu alıyor.
- *Çözüm:* hazır Spark fonksiyonlarını kullan; gerekiyorsa pandas UDF'e geç.
- *Örnek:* telefon numarası temizleyen satır satır bir UDF, `regexp_replace` ile değiştirildi; iş 40 dakikadan 3 dakikaya indi.

## Python ile

**Partition, broadcast, cache ve planı görmek:**

```python
from pyspark.sql import functions as F
from pyspark.sql.functions import broadcast

spark.conf.set("spark.sql.adaptive.enabled", "true")          # AQE (Spark 3'te varsayılan)
spark.conf.set("spark.sql.shuffle.partitions", "400")

siparisler = spark.read.parquet("s3://lake/orders")
sehirler = spark.read.parquet("s3://lake/cities")              # küçük tablo

print(siparisler.rdd.getNumPartitions())                       # kaç partition okundu?

zengin = siparisler.join(broadcast(sehirler), "city_id")       # broadcast join
zengin.cache()                                                 # birkaç kez kullanılacak
zengin.count()                                                 # action: cache'i doldurur

zengin.groupBy("region").agg(F.sum("amount")).explain()        # planda Exchange = shuffle

# Salting: sıcak anahtarı 10 parçaya bölmek
N = 10
sol = zengin.withColumn("salt", (F.rand() * N).cast("int"))
sag = (spark.read.parquet("s3://lake/customers")
       .withColumn("salt", F.explode(F.array([F.lit(i) for i in range(N)]))))
birlesik = sol.join(sag, ["customer_id", "salt"])

(zengin.repartition("date")                                    # her tarih için bir dosya
       .write.partitionBy("date").mode("overwrite").parquet("s3://lake/enriched"))
```

## Sık yapılan hatalar

- **`collect()` ve `toPandas()` ile büyük veriyi driver'a çekmek.**
- **Bir DataFrame'i birçok kez kullanıp cache'lememek**, ya da her şeyi cache'leyip belleği doldurmak.
- **Satır satır Python UDF yazmak.** Önce hazır fonksiyonlara bak.
- **Partition sayısını hiç düşünmemek.** Varsayılan 200, 5 GB için de 5 TB için de aynıdır.
- **Bir döngü içinde `count()` çağırmak.** Her `count()` bir action'dır ve bütün planı baştan çalıştırır.
- **Küçük veride Spark kullanmak.** Birkaç GB'lık veri için pandas ya da Polars tek makinede çoğu zaman daha hızlıdır; Spark'ın dağıtık çalışmanın kendi maliyeti vardır.

## Kendini test et

<details><summary><b>1. 6 executor, her birinde 5 core var. 400 partition'lık bir stage kaç dalgada çalışır? Bir task 8 saniye sürüyorsa stage ne kadar sürer?</b></summary>

Aynı anda 6 × 5 = 30 task çalışır. 400 / 30 = 13,3, yani **14 dalga**. 14 × 8 = **112 saniye**. Son dalgada sadece 10 task olduğu için 20 core boş kalır; 420 partition (30'un katı) aynı sürede daha iyi bir kullanım sağlardı.
</details>

<details><summary><b>2. Aşağıdaki kodda kaç action var ve veri kaç kez okunur? `df = spark.read.parquet(p).filter(...)`, sonra `df.count()`, sonra `df.write.parquet(q)`.</b></summary>

**2 action** var: `count()` ve `write`. Cache olmadığı için her action planı baştan çalıştırır, yani veri **2 kez** okunur. `df.cache()` eklenirse ilk action veriyi okuyup belleğe alır, ikinci action bellekten çalışır.
</details>

<details><summary><b>3. 300 GB'lık bir işlem tablosunu 50 MB'lık bir ürün tablosuyla join'liyorsun. Spark otomatik broadcast yapar mı? Ne yapardın?</b></summary>

Varsayılan eşik 10 MB olduğu için **otomatik broadcast yapmaz** (AQE çalışma sırasında gerçek boyuta bakıp stratejiyi yine de değiştirebilir). 50 MB executor belleğine rahatça sığar, bu yüzden `broadcast(urunler)` ipucu vermek ya da eşiği artırmak mantıklıdır. Böylece 300 GB'lık tablo shuffle edilmez.
</details>

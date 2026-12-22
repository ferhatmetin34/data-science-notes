# Cost optimization (FinOps)

Bulutta her şey birkaç tıklamayla açılır ve bu harikadır. Ama aynı kolaylık faturaya da yansır: bir hafta sonu açık unutulan GPU makinesi, her gün bütün tabloyu tarayan bir dashboard sorgusu ya da kimsenin okumadığı yıllarca birikmiş log dosyaları ayın sonunda büyük bir sürpriz olarak gelir.

**FinOps** (Financial Operations), bulut maliyetini mühendislik, finans ve iş ekiplerinin birlikte yönetmesidir. Amaç "en ucuzu" değil, **harcanan her liranın karşılığını almaktır**. Bazen daha pahalı bir makine işi 4 kat hızlı bitirdiği için toplamda daha ucuza gelir.

> **Gerçek hayatta:** Bir evin elektrik faturasını düşün. Faturayı düşürmek için buzdolabını kapatmazsın. Ama boş odalarda yanan ışıkları söndürürsün (boşta duran makineler), çamaşır makinesini gece tarifesinde çalıştırırsın (spot ve gece işleri), kullanmadığın eşyaları bodruma kaldırırsın (soğuk depolama). FinOps, şirketin bulut evinde bu alışkanlıkları kurmaktır.

<!-- fig:finopscycle -->

## 1. Fatura nereden geliyor?

Bir veri platformunun faturası çoğunlukla üç kalemden oluşur:

| kalem | neye göre ödenir | tipik israf |
|---|---|---|
| **depolama** | ayda GB/TB başına | kimsenin okumadığı eski veri en pahalı katmanda duruyor |
| **sorgu / tarama** | taranan TB başına ya da warehouse'un açık kaldığı saat | her sorgu bütün tabloyu okuyor |
| **compute** | makine başına saat (node-saat) | gece boş duran cluster, gereğinden büyük makine |

Bunlara ek olarak **network egress** (veriyi buluttan dışarıya ya da başka bir region'a taşımak) çoğu zaman gözden kaçan ama pahalı bir kalemdir.

### İlk adım: görünürlük

Ölçmediğin şeyi iyileştiremezsin. Her kaynağa **tag** (etiket) konur: `team=fraud`, `project=churn-model`, `env=dev`. Böylece fatura "bulut: &#36;40.000" diye tek satır gelmez; "fraud ekibi: &#36;12.000, bunun &#36;7.000'ı dev ortamı" diye okunur. Çoğu şirkette ilk tasarruf, kimsenin hatırlamadığı dev ortamlarının bu tabloda görünmesiyle gelir.

Daha da faydalı olan **birim maliyettir (unit economics)**: "1.000 tahmin başına &#36;0,40" ya da "işlenen 1 GB başına &#36;0,02". Fatura iki katına çıktı ama trafik de üç katına çıktıysa birim maliyet düşmüştür; bu kötü haber değildir.

## 2. Storage tier'ları: soğuk veri soğuk rafa

Bulut depolamanın birkaç katmanı (tier) vardır. Hızlı erişilen katman pahalıdır, yavaş erişilen katman ucuzdur:

| tier | ayda TB başına (örnek) | erişim | ne için |
|---|---|---|---|
| hot (standard) | &#36;23 | anında | son haftaların verisi, sık okunan tablolar |
| infrequent access | &#36;12,5 | anında, ama okuma başına ücret | ayda birkaç kez okunan veri |
| archive | &#36;1 | saatler, geri getirme ücreti | yasal saklama, eski loglar |

**Elle örnek:** 3 yıllık (1.095 gün) toplam 100 TB veri var, her gün eşit miktarda geliyor. Hepsi hot'ta dursa: 100 × &#36;23 = **&#36;2.300/ay**.

Bir **lifecycle policy** yazalım: 30 günden eski veri infrequent'a, 180 günden eski veri archive'a.

- Son 30 gün: 100 × 30 / 1.095 ≈ 2,7 TB → 2,7 × &#36;23 ≈ &#36;63
- 30–180 gün arası: 100 × 150 / 1.095 ≈ 13,7 TB → 13,7 × &#36;12,5 ≈ &#36;171
- 180 günden eski: ≈ 83,6 TB → 83,6 × &#36;1 ≈ &#36;84

Toplam ≈ **&#36;318/ay**. Aynı veri, aynı güvenlik, faturanın yaklaşık 7'de 1'i. Bedeli: archive'daki eski bir dosyaya acil ihtiyaç olursa saatlerce beklemek ve geri getirme ücreti ödemek. Bkz. [Data lake](#data-lake).

## 3. Partition pruning ve sütun seçimi: daha az tara

Birçok warehouse ve sorgu motoru taranan veri miktarına göre ücret alır. Sorgunun ne kadar veri okuduğu, tablonun nasıl düzenlendiğine bağlıdır.

- **Partitioning:** tablo tarih gibi bir sütuna göre klasörlere bölünür (`date=2026-12-01/`, `date=2026-12-02/`…). Sorgu `WHERE date >= '2026-12-15'` derse motor sadece ilgili klasörleri okur. Buna **partition pruning** denir.
- **Columnar format:** Parquet gibi formatlarda sadece istenen sütunlar okunur. 30 sütunlu bir tablodan 3 sütun istemek, okunan veriyi kabaca 10'da 1'e indirir. Bkz. [Veri formatları](#veri-formatlari) ve [OLTP vs OLAP](#oltp-olap).

**Elle örnek:** 2 TB'lık bir olay tablosu 3 yıllık veri tutuyor. Bir dashboard her seferinde son 7 günü gösteriyor ve ayda 300 kez yenileniyor. Fiyat: taranan TB başına &#36;5.

| durum | sorgu başına taranan | aylık |
|---|---|---|
| partition yok, `SELECT *` | 2 TB | 300 × 2 × &#36;5 = **&#36;3.000** |
| tarihe göre partition | 2 TB × 7 / 1.095 ≈ 12,8 GB | 300 × 0,0128 × &#36;5 ≈ **&#36;19** |
| partition + 30 sütundan 3'ü | ≈ 1,3 GB | ≈ **&#36;1,9** |

Sorgu aynı sonucu veriyor; fark sadece tablonun düzeni ve sorgunun yazılışı. Bu yüzden `SELECT *` warehouse'larda en pahalı alışkanlıktır.

Diğer teknikler:
- **Clustering / sorting:** partition içinde sık filtrelenen sütuna göre sıralamak; motor min/max istatistikleriyle dosya atlar.
- **Materialized view / aggregate tablo:** her seferinde milyarlarca satırı toplamak yerine günlük özet tabloyu bir kez hesaplamak.
- **Result cache:** aynı sorgu tekrar gelirse sonucu yeniden hesaplamamak.
- **Küçük dosya problemi:** milyonlarca küçük dosya hem yavaş hem pahalıdır; dosyaları birleştirmek (compaction) gerekir. Bkz. [Trino ve MPP](#trino-mpp).

## 4. Compute: autoscaling, rightsizing, spot ve reserved

### Autoscaling ve kapatmak

Bir Spark cluster'ı gündüz 8 saat yoğun, gece neredeyse boş. Sabit 10 node, node-saat başına &#36;0,5:

- **Sabit:** 10 node × 730 saat × &#36;0,5 = **&#36;3.650/ay**
- **Autoscaling** (gündüz 8 saat 10 node, kalan 16 saat 2 node): (10 × 8 + 2 × 16) × 30 gün × &#36;0,5 = 112 × 30 × 0,5 = **&#36;1.680/ay**

Yarıdan fazla tasarruf, sadece gece makineleri küçülttüğü için. Dev ve test ortamlarında daha da basit bir kural işe yarar: mesai dışında tamamen kapat. Bkz. [Kubernetes](#kubernetes) (HPA ve cluster autoscaler).

### Rightsizing

Makine tipi işe göre seçilmelidir. CPU kullanımı hep %10'da kalan 32 çekirdekli bir makine, 8 çekirdekliyle de aynı işi yapar ve yaklaşık 4'te 1 fiyatına gelir. Monitoring'den son 2–4 haftanın CPU ve bellek kullanımına bakmak yeterlidir.

### Spot instance

Bulut sağlayıcının boşta kalan kapasitesi büyük indirimle (çoğu zaman %60–90) satılır. Bedeli: sağlayıcı makineyi birkaç dakika önceden haber vererek geri alabilir.

**Elle örnek:** Yukarıdaki autoscaling cluster'ında node-saatlerin %60'ını spot'a taşıyalım. Spot %70 indirimli, ama kesintiler yüzünden spot kısmında işin %10'u tekrar yapılıyor:

$$\text{maliyet} = 1.680 \times \big(0{,}4 + 0{,}6 \times 0{,}3 \times 1{,}1\big) = 1.680 \times 0{,}598 \approx \$1.005$$

Spot neye uygun, neye değil:

| uygun | uygun değil |
|---|---|
| Spark executor'ları (iş kaybolursa yeniden hesaplanır) | Spark driver'ı (giderse bütün iş düşer) |
| batch eğitim, checkpoint alan derin öğrenme eğitimi | veritabanı, Kafka broker gibi stateful servisler |
| CI job'ları, hiperparametre denemeleri | düşük gecikme isteyen canlı tahmin API'si (tamamı spot olmamalı) |

### Reserved instance ve savings plan

7/24 çalışacağı kesin olan yük için 1 ya da 3 yıllık taahhüt verilir ve karşılığında genellikle %30–60 indirim alınır. Kural basit: **taban yük için reserved, dalgalı yük için autoscaling, kesintiye dayanıklı yük için spot.**

<!-- sim:billlab -->

Simülasyonda bütün ayarları açınca fatura yaklaşık &#36;8.950'den &#36;1.325'e iniyor (yaklaşık %85). Gerçekte bu kadar büyük bir düşüş, ancak hiç optimizasyon yapılmamış bir platformda görülür; ama ilk turda %30–50 tasarruf çok yaygındır.

## 5. ML tarafında maliyet

| durum | tasarruf yolu |
|---|---|
| GPU eğitimi | spot + checkpoint; bitince makineyi otomatik kapat; önce küçük örnekle dene |
| hiperparametre araması | grid yerine random / Bayesian search; erken durdurma (early stopping) |
| notebook makineleri | belli süre boşta kalınca otomatik kapanma (idle shutdown) |
| canlı tahmin | doğru boyutlu instance, autoscaling, batch inference mümkünse ucuzdur |
| LLM API kullanımı | kısa prompt, cache, işe uygun daha küçük model |
| feature store / tablo kopyaları | aynı verinin 5 kopyası yerine tek kaynak, lineage ile takip |

**Elle örnek (GPU):** &#36;3/saat bir GPU makinesi deney bittikten sonra cuma akşamı açık unutuldu ve pazartesi sabahı kapatıldı: yaklaşık 62 saat × &#36;3 = **&#36;186** hiçbir işe yaramadan harcandı. Bir yıl boyunca ayda iki kez olursa ≈ &#36;4.500. 30 dakikalık idle shutdown kuralı bunu neredeyse sıfıra indirir.

## 6. Problemler: nasıl fark edilir, nasıl çözülür?

**1. Faturada ani sıçrama.**
- *Nasıl fark edilir:* günlük maliyet, son 30 günün ortalamasının 3 standart sapma üstünde (bkz. [Data quality](#data-quality) içindeki z-skoru mantığı); bütçe alarmı.
- *Çözüm:* bütçe ve anomali alarmları; tag'lerle hangi ekip ve kaynak olduğunu bulmak.
- *Örnek:* bir gecede &#36;900 artış; sonsuz döngüde retry eden bir job her denemede bütün tabloyu tarıyordu. Retry sayısı sınırlandı.

**2. Etiketsiz (tag'siz) kaynaklar.**
- *Nasıl fark edilir:* faturanın büyük bir kısmı "untagged" görünüyor.
- *Çözüm:* tag'i zorunlu kılan bir politika; [Terraform](#terraform) modüllerinde tag'leri varsayılan yapmak.
- *Örnek:* faturanın %35'i sahipsizdi; tag zorunlu olunca 14 tane unutulmuş test cluster'ı bulundu.

**3. Tam tablo tarayan sorgular.**
- *Nasıl fark edilir:* sorgu geçmişinde "taranan TB"ye göre sıralama; en pahalı 10 sorgu çoğu zaman faturanın yarısıdır.
- *Çözüm:* partition, clustering, `SELECT *` yerine sütun listesi, aggregate tablolar; partition filtresini zorunlu kılmak.
- *Örnek:* bir dashboard ayda &#36;3.000 tarıyordu; tarihe göre partition sonrası &#36;19.

**4. Cross-region ve egress maliyeti.**
- *Nasıl fark edilir:* faturada "data transfer" kalemi büyüyor.
- *Çözüm:* compute ile veriyi aynı region'a koymak; gereksiz kopyalardan kaçınmak.
- *Örnek:* Spark cluster'ı Frankfurt'ta, veri İrlanda'daydı; her iş veriyi region'lar arasında taşıyordu. Cluster veriyle aynı region'a alındı.

**5. "Ucuz" seçimin aslında pahalı olması.**
- *Nasıl fark edilir:* birim maliyete bakmak (iş başına &#36;), saat başına fiyata değil.
- *Çözüm:* toplam maliyeti ölçerek karşılaştırmak.
- *Örnek:* &#36;1/saat makinede iş 8 saat sürüyor (&#36;8), &#36;3/saat makinede 2 saat (&#36;6). Pahalı makine daha ucuz.

## 7. Python ile

Lifecycle policy (AWS S3, boto3) ve bir maliyet anomali kontrolü:

```python
import boto3, statistics

s3 = boto3.client("s3")
s3.put_bucket_lifecycle_configuration(
    Bucket="company-datalake",
    LifecycleConfiguration={"Rules": [{
        "ID": "raw-events-tiering",
        "Filter": {"Prefix": "raw/events/"},
        "Status": "Enabled",
        "Transitions": [
            {"Days": 30, "StorageClass": "STANDARD_IA"},
            {"Days": 180, "StorageClass": "DEEP_ARCHIVE"},
        ],
        "Expiration": {"Days": 1095},          # 3 yıl sonra sil (saklama politikası)
    }]},
)

def storage_cost(total_tb, days=1095, ia_after=30, arc_after=180, p=(23, 12.5, 1)):
    hot = total_tb * ia_after / days
    ia = total_tb * (arc_after - ia_after) / days
    arc = total_tb - hot - ia
    return hot * p[0] + ia * p[1] + arc * p[2]

print(round(storage_cost(100)))                # 318

def cost_anomaly(daily_costs, today, z=3):
    m, s = statistics.mean(daily_costs), statistics.stdev(daily_costs)
    return (today - m) / s > z

history = [410, 395, 430, 405, 420, 400, 415]
print(cost_anomaly(history, 1310))             # True: alarm
```

PySpark'ta partition'lı yazmak ve partition pruning'den yararlanmak:

```python
(events.write.mode("overwrite")
       .partitionBy("event_date")
       .parquet("s3://company-datalake/curated/events/"))

recent = (spark.read.parquet("s3://company-datalake/curated/events/")
               .where("event_date >= date_sub(current_date(), 7)")   # sadece 7 klasör okunur
               .select("user_id", "event_type", "amount"))           # sadece 3 sütun
```

## 8. Sık yapılan hatalar

- **Tasarrufu tek seferlik proje sanmak.** Fatura her ay yeniden büyür; döngü sürekli olmalı.
- **Sadece saat başına fiyata bakmak.** Önemli olan iş başına ya da tahmin başına maliyettir.
- **Her şeyi archive'a atmak.** Sık okunan veriyi archive'a atarsan geri getirme ücretleri tasarruftan büyük olabilir.
- **Kritik servisi tamamen spot'a koymak.** Spot geri alındığında canlı servis düşer.
- **Partition sütununu yanlış seçmek.** `user_id` gibi milyonlarca değeri olan bir sütunla partition yapmak milyonlarca küçük klasör üretir; genellikle tarih seçilir.
- **Maliyeti sadece platform ekibinin işi saymak.** Sorguyu yazan analist ve modeli eğiten data scientist de maliyeti görebilmeli.

## Kendini test et

<details><summary>1. 2 TB'lık, 3 yıllık bir tabloda son 1 günü okuyan bir sorgu partition olmadan ve tarihe göre partition'la kaç GB tarar?</summary>

Partition olmadan bütün tablo: 2 TB = 2.000 GB. Günlük partition'la sadece 1 günlük klasör: 2.000 / 1.095 ≈ 1,8 GB. Yaklaşık 1.000 kat daha az.
</details>

<details><summary>2. 10 node'luk bir cluster gündüz 10 saat tam, gece 14 saat 3 node ile çalışırsa, sabit 10 node'a göre ayda kaç node-saat tasarruf edilir? (30 gün)</summary>

Sabit: 10 × 24 × 30 = 7.200 node-saat. Autoscaling: (10 × 10 + 3 × 14) × 30 = 142 × 30 = 4.260 node-saat. Tasarruf: 2.940 node-saat, yani yaklaşık %41.
</details>

<details><summary>3. Bir Spark işinin driver'ını ve executor'larını spot makinelere koymak istiyorsun. Neden driver'ı on-demand bırakmak daha iyidir?</summary>

Executor kaybolursa Spark o executor'ın task'larını başka bir makinede yeniden çalıştırır; iş biraz uzar ama devam eder. Driver ise işin planını ve durumunu tutar; driver'ın makinesi geri alınırsa bütün iş baştan başlar. Bu yüzden driver on-demand, executor'lar spot olur.
</details>

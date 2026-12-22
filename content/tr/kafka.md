## Bu konu neden önemli?

Bir e-ticaret sitesinde her sipariş verildiğinde beş ayrı sistemin bundan haberdar olması gerekir: stok, ödeme, e-posta, kargo ve veri ambarı. En basit yol, sipariş servisinin bu beş sistemi tek tek çağırmasıdır. Ama:

- E-posta servisi 10 dakika çökerse ne olur? Sipariş servisi ya hata verir ya da bekler. Müşteri sipariş veremez.
- Altıncı bir sistem (örneğin bir öneri modeli) eklenince sipariş servisinin kodunu değiştirmek gerekir.
- Kampanya günü saniyede 10 kat sipariş gelince yavaş olan sistem herkesi yavaşlatır.

Sistem sayısı arttıkça bu bağlantılar bir örümcek ağına döner: 5 üretici ve 5 tüketici varsa 5 × 5 = **25 ayrı bağlantı** gerekir.

**Message queue** (mesaj kuyruğu) ya da **event streaming platform** bu sorunu çözer: sipariş servisi olayı **bir kez**, ortak bir yere yazar ("sipariş 42 verildi"). İlgilenen her sistem oradan kendi hızında okur. Üreticiler ve tüketiciler birbirini tanımaz. 5 üretici ve 5 tüketici için 5 + 5 = **10 bağlantı** yeterlidir. Bu alanda en yaygın araç **Apache Kafka**'dır.

> **Gerçek hayatta:** Bir apartmanın girişindeki posta kutularını düşün. Postacı (producer) mektupları bırakır ve gider; kimsenin evde olmasını beklemez. Her daire (consumer) postasını istediği zaman alır. Kafka bunun biraz farklı bir halidir: mektuplar alınınca kutudan çıkmaz, bir deftere sırayla yazılır ve herkes defteri kendi kaldığı sayfadan okumaya devam eder. Bir haftalık kayıt defterde durur; yeni taşınan biri isterse geçmiş haftayı da okuyabilir.

## 1. Kuyruk mu, log mu?

| | klasik kuyruk (RabbitMQ, SQS) | log tabanlı (Kafka, Kinesis) |
|---|---|---|
| mesaj okununca | kuyruktan silinir | silinmez, saklama süresi boyunca durur |
| birden çok tüketici | her mesajı genelde bir tüketici alır | her consumer group bütün mesajları kendisi okur |
| geçmişi tekrar okumak | mümkün değil | mümkün: offset'i geri al ve yeniden oku |
| sıra | çoğu zaman yaklaşık | partition içinde kesin |
| tipik kullanım | görev dağıtmak (e-posta gönder, resmi küçült) | olay akışı, veri pipeline'ları, CDC |

## 2. Kafka'nın temel kavramları

- **Broker:** Kafka sunucusu. Bir Kafka kümesi birkaç broker'dan oluşur.
- **Topic:** aynı türden olayların yazıldığı kanal: `orders`, `clicks`, `payments`.
- **Partition:** bir topic birkaç parçaya bölünür. Her partition **sadece sonuna eklenen** (append-only), sıralı bir log'dur. Paralellik partition'lardan gelir.
- **Offset:** bir mesajın partition içindeki sıra numarası: 0, 1, 2, …
- **Producer:** topic'e mesaj yazan uygulama.
- **Consumer:** topic'ten mesaj okuyan uygulama.
- **Consumer group:** aynı işi paylaşan consumer'lar. Group'taki her partition'ı **en fazla bir** consumer okur. Farklı group'lar birbirinden bağımsızdır ve her biri bütün mesajları okur.
- **Retention:** mesajların ne kadar saklanacağı, örneğin 7 gün ya da 500 GB.

<!-- fig:kafkalog -->

## 3. Key, partition ve sıra

Producer bir mesaja bir **key** (anahtar) verebilir. Kafka mesajı `hash(key) mod partition_sayısı` ile bir partition'a yazar. Sonuç: **aynı key'e sahip bütün mesajlar aynı partition'a gider** ve o partition içinde yazıldıkları sırayla okunur.

**Elle çözülmüş örnek:** sipariş 42 için üç olay var: `created`, `paid`, `shipped`. Topic'in 6 partition'ı var.

- Key olarak `order_id` verilirse: hash("42") mod 6 = örneğin 4. Üç olay da partition 4'e gider ve consumer onları doğru sırayla okur.
- Key verilmezse olaylar farklı partition'lara dağılabilir. Consumer `shipped` olayını `paid` olayından önce görebilir ve "ödenmemiş sipariş kargoya verildi" diye yanlış bir alarm üretebilir.

**Kafka sadece partition içinde sıra garanti eder, topic genelinde garanti etmez.** Sıranın önemli olduğu her şey için doğru key'i seç.

Key seçiminin bir bedeli de var: çok sık geçen bir key (örneğin bütün olayların %30'unu üreten büyük bir müşteri) tek bir partition'ı aşırı yükler. Buna **hot partition** denir ve [Spark'taki skew](#spark) ile aynı sorundur.

## 4. Consumer group, paralellik ve lag

Bir consumer group'taki consumer sayısı partition sayısından fazla olamaz; olursa fazlası boşta bekler. Yani bir topic'in **partition sayısı, onu okuyan bir group'un en fazla paralelliğidir.**

**Lag**, bir partition'a yazılmış son offset ile consumer'ın okuduğu son offset arasındaki farktır. Lag sürekli büyüyorsa consumer'lar yetişemiyor demektir.

**Elle hesap:** saniyede 1.200 mesaj yazılıyor, 6 partition var, bir consumer saniyede 300 mesaj işleyebiliyor.

- 3 consumer: 3 × 300 = 900 mesaj/sn okunur. Her saniye 300 mesaj birikir; 1 saatte lag 300 × 3.600 = **1.080.000** mesaj olur.
- 4 consumer: 4 × 300 = 1.200 mesaj/sn, kapasite tam yetiyor. Ama 6 partition 4'e eşit bölünemez: iki consumer 2'şer, ikisi 1'er partition alır. 2 partition alan consumer her partition'a 150 mesaj/sn ayırabilir, oysa her partition'a 200 mesaj/sn geliyor. O partition'larda lag yine büyür.
- 6 consumer: her biri bir partition alır, 200 mesaj/sn gelir, 300 kapasite var. Lag sıfır kalır.
- 8 consumer: 2'si boşta bekler; 6 consumer'dan daha hızlı değildir.

**Rebalance:** bir consumer çöktüğünde ya da yeni biri eklendiğinde group partition'ları yeniden dağıtır. Bu sırada okuma kısa bir süre durabilir.

<!-- sim:kafkalab -->

### Partition sayısını seçmek

**Elle hesap:** topic'e saniyede 50 MB veri gelecek; bir consumer saniyede 5 MB işleyebiliyor. En az 50 / 5 = **10 partition** gerekir. Büyümeye yer bırakmak için 12–20 seçilir. Partition sayısını sonradan artırmak mümkündür ama key → partition eşleşmesini değiştirir: aynı key'in eski mesajları bir partition'da, yenileri başka bir partition'da kalır ve sıra garantisi bozulabilir. Bu yüzden baştan biraz fazla seçmek daha güvenlidir.

## 5. Dayanıklılık: replication ve acks

Her partition'ın birkaç kopyası farklı broker'larda tutulur (**replication factor**, genelde **3**). Kopyalardan biri **leader**'dır: bütün yazma ve okumalar ona gider. Diğerleri **follower**'dır ve leader'ı takip eder. Leader'ın broker'ı çökerse güncel bir follower leader olur.

Producer, bir yazmanın ne zaman "başarılı" sayılacağını `acks` ayarıyla seçer:

- `acks=0`: hiç beklemez. En hızlısı, ama mesaj kaybolabilir.
- `acks=1`: sadece leader yazınca başarılı sayar. Leader, follower'lar kopyalamadan çökerse mesaj kaybolur.
- `acks=all`: güncel kopyaların hepsi yazınca başarılı sayar. En güvenlisi.

**Elle hesap:** replication factor 3 ve `min.insync.replicas=2` ile `acks=all`: bir yazma en az 2 kopyaya ulaşmadan başarılı sayılmaz. 1 broker çökerse yazmalar devam eder (2 kopya hâlâ var). 2 broker çökerse yazmalar durur ama veri kaybolmaz: Kafka bu durumda kaybetmek yerine hata vermeyi seçer.

Ayrıca:

- **Idempotent producer** (`enable.idempotence=true`): ağ hatasından sonra yeniden gönderilen mesajın iki kez yazılmasını önler.
- **Log compaction:** bir topic, her key için sadece **en son** mesajı saklayacak şekilde ayarlanabilir. Örneğin `customer_profile` topic'inde her müşterinin sadece son durumu kalır; topic, sürekli güncellenen bir tablo gibi davranır.
- Offset commit ve teslim garantileri için bkz. [Stream processing kavramları](#streaming-temel).

## 6. Schema registry

Kafka mesajları kendi içinde sadece byte'lardır; Kafka içeriğin ne olduğunu bilmez. Producer bir gün `amount` alanını `price` yaparsa bütün consumer'lar bozulur. **Schema registry** bunu önler:

- Mesajın şeması (Avro, Protobuf ya da JSON Schema) merkezi bir kayıtta saklanır ve bir numara alır.
- Her mesajın başına sadece bu şema numarası eklenir (Confluent biçiminde 1 byte "magic byte" + 4 byte şema id). Şemanın tamamı her mesajda taşınmaz.
- Yeni bir şema sürümü kaydedilirken **uyumluluk kuralı** kontrol edilir. Örneğin **backward** uyumlulukta yeni şemayla okuyan consumer eski mesajları da okuyabilmelidir: varsayılan değeri olan yeni bir alan eklemek serbesttir, zorunlu bir alanı silmek ya da tipini değiştirmek reddedilir.

Bu, [data contract](#data-quality) fikrinin Kafka'daki uygulamasıdır.

## 7. Kafka ekosistemi ve alternatifler

- **Kafka Connect:** veritabanlarından, S3'ten ve başka sistemlerden Kafka'ya, Kafka'dan da onlara kod yazmadan veri taşıyan hazır bağlayıcılar. **Debezium** ile veritabanı değişikliklerini (CDC) Kafka'ya akıtmak için bkz. [Data ingestion](#ingestion).
- **Kafka Streams ve ksqlDB:** Kafka üzerinde akış işleme (bkz. [Stream processing engines](#stream-engine)).

| araç | model | not |
|---|---|---|
| Apache Kafka (Confluent, AWS MSK) | partition'lı log | en yaygın; kendi kümeni yönetebilir ya da yönetilen servis kullanabilirsin |
| AWS Kinesis Data Streams | **shard**'lı log | her shard saniyede 1 MB ya da 1.000 kayıt yazma, 2 MB okuma kapasitesi verir |
| Google Pub/Sub | sunucusuz yayın/abonelik | partition yönetimi yok; her **subscription** mesajları ayrı alır ve onaylar (ack) |
| Azure Event Hubs | partition'lı log | Kafka protokolünü de konuşur |
| Redpanda, Apache Pulsar | Kafka benzeri | Redpanda Kafka API'siyle uyumlu; Pulsar depolamayı ayrı katmanda tutar |
| RabbitMQ, AWS SQS | klasik kuyruk | görev dağıtmak için; geçmişi tekrar okuma yok |

**Elle hesap (Kinesis):** saniyede 3.500 kayıt, kayıt başına ortalama 0,5 KB, yani 1,75 MB/sn yazılacak. Kayıt sınırına göre 3.500 / 1.000 = 3,5 → **4 shard**; boyut sınırına göre 1,75 / 1 = 1,75 → 2 shard. İkisinin büyüğü: **4 shard**.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| topic'ler ve consumer group'lar | aynı tıklama akışını hem gerçek zamanlı modele hem veri gölüne beslemek |
| key ile sıra | bir kullanıcının olaylarını doğru sırayla işleyip oturum feature'ları üretmek |
| retention ve replay | yeni bir modelin feature'larını son 7 günün olaylarıyla yeniden hesaplamak |
| log compaction | bir feature store'un "son değer" tablosunu Kafka'da tutmak |
| schema registry | model girdisi olan olayların alanlarının sessizce değişmesini önlemek |
| lag izleme | gerçek zamanlı skorlamanın geride kalıp kalmadığını görmek |
| tahmin olayları | modelin her tahminini bir topic'e yazıp izleme ve yeniden eğitim için saklamak |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Sürekli büyüyen lag.**
- *Tespit:* consumer lag metriği saatlerdir artıyor; gerçek zamanlı dashboard dakikalarca geride.
- *Çözüm:* consumer sayısını partition sayısına kadar artır; gerekirse partition sayısını artır; consumer'ı hızlandır (toplu işleme, daha az dış çağrı).
- *Örnek:* her mesaj için bir veritabanına tek tek yazan consumer saniyede 300 mesaj işliyordu. 500'lük gruplar halinde yazmaya geçince 4.000'e çıktı.

**2. Hot partition.**
- *Tespit:* bir partition'ın lag'i ve boyutu diğerlerinin çok üstünde.
- *Çözüm:* daha dengeli bir key seç; sıra gerekmiyorsa key'e bir son ek ekle (salting); büyük müşterileri ayrı topic'e al.
- *Örnek:* key olarak `country` kullanılınca olayların %60'ı `TR` partition'ına düştü. `user_id`'ye geçilince yük dengelendi; kullanıcı başına sıra korundu.

**3. Zehirli mesaj (poison message).**
- *Tespit:* consumer aynı offset'te sürekli hata verip yeniden başlıyor; lag o partition'da donmuş.
- *Çözüm:* belli sayıda denemeden sonra mesajı bir **dead-letter queue** (DLQ) topic'ine yaz ve devam et; DLQ'yu izle.
- *Örnek:* bozuk JSON içeren tek bir mesaj bir partition'ı 6 saat kilitledi. DLQ eklendikten sonra bu tür mesajlar ayrı topic'e gitti ve akış durmadı.

**4. Rebalance fırtınası.**
- *Tespit:* group sürekli rebalance ediyor; loglarda sık sık "partitions revoked/assigned" görünüyor; okuma sık sık duruyor.
- *Çözüm:* bir mesaj grubunu işleme süresini kısalt ya da `max.poll.interval.ms`'i artır; cooperative (artımlı) rebalance kullan; consumer'lara sabit kimlik ver (static membership).
- *Örnek:* her poll'da 500 mesaj alıp her birine 2 saniyelik bir API çağrısı yapan consumer 1.000 saniye meşgul kalıyordu; varsayılan 5 dakikalık sınırı aşınca group'tan atılıyordu. Poll başına mesaj sayısı 50'ye indirilince sorun bitti.

**5. Çok büyük mesajlar.**
- *Tespit:* producer "message too large" hatası veriyor.
- *Çözüm:* büyük içeriği (resim, model girdisi dosyası) object storage'a yaz, Kafka'ya sadece yolunu gönder.
- *Örnek:* 5 MB'lık görüntüler Kafka'nın varsayılan yaklaşık 1 MB'lık sınırına takıldı. Görüntüler S3'e yazıldı, mesajda sadece `s3://...` yolu kaldı.

## Python ile

**Key'li, güvenli bir producer:**

```python
import json
from confluent_kafka import Producer

p = Producer({"bootstrap.servers": "broker:9092",
              "acks": "all",                     # bütün güncel kopyalar yazınca başarılı say
              "enable.idempotence": True})       # yeniden göndermede çift yazma olmasın

def teslim(err, msg):
    if err:
        print("yazılamadı:", err)
    else:
        print(f"partition={msg.partition()} offset={msg.offset()}")

for olay in [{"order_id": 42, "status": "created"},
             {"order_id": 42, "status": "paid"},
             {"order_id": 42, "status": "shipped"}]:
    p.produce("orders", key=str(olay["order_id"]), value=json.dumps(olay), callback=teslim)
p.flush()    # üç olay da aynı partition'a ve doğru sırayla yazılır
```

**Elle offset commit eden ve DLQ kullanan bir consumer:**

```python
from confluent_kafka import Consumer, Producer

c = Consumer({"bootstrap.servers": "broker:9092", "group.id": "kargo-servisi",
              "enable.auto.commit": False, "auto.offset.reset": "earliest"})
dlq = Producer({"bootstrap.servers": "broker:9092"})
c.subscribe(["orders"])

while True:
    msg = c.poll(1.0)
    if msg is None or msg.error():
        continue
    try:
        isle(json.loads(msg.value()))            # idempotent olmalı: aynı mesaj iki kez gelebilir
    except Exception as e:
        dlq.produce("orders.dlq", key=msg.key(), value=msg.value(),
                    headers={"hata": str(e)})    # zehirli mesajı ayır, akışı durdurma
    c.commit(message=msg, asynchronous=False)    # işledikten SONRA commit: at-least-once
```

## Sık yapılan hatalar

- **Key vermeyip sıra beklemek.** Sıra sadece aynı partition içinde garanti edilir.
- **Partition sayısını çok az seçmek.** Consumer eklemek bir noktadan sonra işe yaramaz.
- **Consumer'ı idempotent yazmamak.** At-least-once teslimde aynı mesaj tekrar gelebilir.
- **Kafka'yı veritabanı gibi kullanmak.** Kafka bir key'e göre hızlı arama yapmaz; sorgu için veriyi bir veritabanına ya da lakehouse'a aktar.
- **Lag'i izlememek.** Lag, akış sistemlerinin en önemli sağlık göstergesidir.
- **Şema kontrolü olmadan JSON göndermek.** Bir alanın adı ya da tipi değişince bütün consumer'lar bozulur.

## Kendini test et

<details><summary><b>1. Bir topic'in 8 partition'ı var. Aynı group'ta 12 consumer çalıştırırsan kaçı iş alır? Ayrı bir group'taki 2 consumer'ı da hesaba katarsan, toplam kaç consumer okuma yapar?</b></summary>

İlk group'ta en fazla 8 consumer iş alır, **4'ü boşta** bekler. İkinci group bağımsızdır: 2 consumer 8 partition'ı aralarında paylaşır (4'er tane). Toplam **8 + 2 = 10** consumer okuma yapar.
</details>

<details><summary><b>2. Saniyede 2.000 mesaj geliyor, bir consumer saniyede 250 mesaj işliyor. En az kaç partition gerekir? 5 consumer ile 1 saat sonra lag ne olur?</b></summary>

2.000 / 250 = **8 partition** ve 8 consumer gerekir. 5 consumer ile kapasite 5 × 250 = 1.250 mesaj/sn; her saniye 750 mesaj birikir. 1 saatte 750 × 3.600 = **2.700.000** mesaj lag.
</details>

<details><summary><b>3. Replication factor 3, `min.insync.replicas=2`, `acks=all`. Aynı anda kaç broker çökerse yazmalar durur? Bu durumda veri kaybolur mu?</b></summary>

1 broker çökünce 2 güncel kopya kalır ve yazmalar devam eder. **2 broker** çökünce tek kopya kalır, `min.insync.replicas=2` sağlanmaz ve yazmalar **hata verir**. Ama onaylanmış bir yazma zaten en az 2 kopyaya ulaşmış olduğu için **veri kaybolmaz**; Kafka kaybetmek yerine yazmayı reddeder.
</details>

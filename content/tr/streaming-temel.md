## Bu konu neden önemli?

Şimdiye kadarki işlerin çoğu **batch** (toplu) işlerdi: gece bir kez çalış, dünün verisini işle, sabah rapor hazır olsun. Bu birçok iş için yeterlidir. Ama bazı sorular beklemeyi kaldırmaz:

- Bir kredi kartıyla 2 dakika içinde üç farklı ülkede alışveriş yapıldı. **Dolandırıcılık mı?** Cevap sabah değil, ödeme onaylanmadan önce, birkaç yüz milisaniye içinde gerekir.
- Bir e-ticaret sitesinde stok **şu anda** bitti mi?
- Bir fabrikadaki makinenin sıcaklığı son 30 saniyede tehlikeli biçimde arttı mı?

**Stream processing** (akış işleme), veriyi geldikçe, olay olay ya da çok küçük gruplar halinde işlemektir. Veri bir "tablo" değil, hiç bitmeyen bir **olay akışıdır**: tıklamalar, ödemeler, sensör ölçümleri, konum bilgileri.

| | batch | stream |
|---|---|---|
| veri | sınırlı (bounded): dünün dosyası | sınırsız (unbounded): sürekli gelen olaylar |
| gecikme | dakikalar ile saatler | milisaniyeler ile saniyeler |
| soru | "dün ne oldu?" | "şu anda ne oluyor?" |
| örnek | günlük satış raporu | anlık dolandırıcılık tespiti |

Bu sayfa akış işlemenin temel kavramlarını anlatır. Olayların taşındığı sistemler için bkz. [Kafka](#kafka), onları işleyen motorlar için bkz. [Stream processing engines](#stream-engine).

> **Gerçek hayatta:** Bir köprüdeki gişeyi düşün. Batch işleme, günün sonunda bütün fişleri toplayıp "bugün kaç araç geçti?" diye saymaktır. Stream işleme ise her araç geçtikçe sayacı bir artırmak ve "son 5 dakikada 300'den fazla araç geçtiyse yeni bir gişe aç" kararını anında vermektir.

## 1. Event time ve processing time

Akış işlemede iki farklı saat vardır:

- **Event time:** olayın **gerçekleştiği** zaman. Ödeme 23:58'de yapıldı.
- **Processing time:** olayın sisteme **ulaştığı** ya da işlendiği zaman. Ödeme kaydı sisteme 00:03'te geldi.

İkisi arasındaki fark çoğu zaman küçüktür (milisaniyeler), ama bazen çok büyür:

- Bir mobil oyuncu uçakta, internetsiz oynuyor; olaylar telefonda birikiyor ve uçak inince hepsi birden gönderiliyor. Fark: **saatler**.
- Bir ağ sorunu yüzünden bir sunucunun logları 10 dakika gecikiyor.
- Olaylar sırasız gelebilir: 10:01'deki olay, 10:00'daki olaydan önce ulaşabilir.

**Elle çözülmüş örnek:** 23:58'deki 500 TL'lik ödeme sisteme 00:03'te ulaştı. Günlük ciroyu **processing time**'a göre hesaplarsan bu 500 TL yanlış güne, ertesi güne yazılır. Dün 120.000 TL ciro yapıldıysa raporda 119.500 TL görünür. Bu yüzden iş sorularının çoğu **event time** ile cevaplanmalıdır: "dün ne kadar satış yapıldı?" sorusu olayların ne zaman yapıldığıyla ilgilidir, ne zaman ulaştığıyla değil.

Event time kullanmanın bedeli şudur: sistem "dünün bütün olayları geldi mi?" sorusuna asla kesin bir cevap veremez. Her zaman daha geç bir olay gelebilir. Bu soruyu yönetmenin yolu **watermark**'tır.

## 2. Pencereler (windows)

Sınırsız bir akışta "toplam" diye bir şey yoktur; akış hiç bitmez. Bu yüzden hesaplar **pencereler** üzerinde yapılır: "her dakikadaki tıklama sayısı", "son 5 dakikadaki ortalama sıcaklık".

| pencere | nasıl çalışır | örnek kullanım |
|---|---|---|
| **tumbling** | sabit boyutlu, üst üste binmeyen parçalar | her saatin sipariş sayısı |
| **sliding / hopping** | sabit boyutlu, belli aralıklarla kayan, üst üste binen pencereler | her dakika güncellenen "son 10 dakikanın ortalaması" |
| **session** | olaylar arasında belli bir süre sessizlik olunca kapanan, boyutu değişken pencereler | bir kullanıcının bir ziyaretinde kaç sayfa gezdiği |

**Elle hesap:** olaylar 0,3; 0,7; 1,2; 1,5; 3,4; 3,7; 4,1; 5,6; 5,9. dakikalarda.

- **2 dakikalık tumbling:** [0, 2) → 4 olay, [2, 4) → 2 olay, [4, 6) → 3 olay. Toplam 9; her olay tam bir kez sayılır.
- **2 dakikalık, 1 dakikada bir kayan sliding:** [0, 2) → 4, [1, 3) → 2, [2, 4) → 2, [3, 5) → 3, [4, 6) → 3. Toplam 14; çünkü pencereler üst üste biniyor ve olayların çoğu iki pencerede sayılıyor.
- **1 dakika boşlukla kapanan session:** 0,3–1,5 arası (4 olay, aralarındaki boşluklar 1 dakikadan kısa), 1,5 ile 3,4 arasında 1,9 dakika sessizlik var, yeni oturum: 3,4–4,1 (3 olay), sonra 1,5 dakika sessizlik, yeni oturum: 5,6–5,9 (2 olay).

<!-- fig:windowtypes -->

## 3. Watermark: "bu pencere artık bitti" demek

10:00–10:01 penceresinin sonucunu ne zaman yazmalıyız? Saat 10:01'de mi? Ama geç gelecek olaylar olabilir. Sonsuza kadar bekleyemeyiz de; hem sonuç hiç çıkmaz hem de her pencereyi bellekte tutmak gerekir.

**Watermark**, sistemin "bu andan önceki event time'a ait olayların (neredeyse) hepsini gördüm" tahminidir. En yaygın tanımı:

> watermark = şimdiye kadar görülen en büyük event time − izin verilen gecikme

Watermark bir pencerenin bitişini geçince pencere kapanır: sonuç yazılır, pencerenin durumu bellekten silinir. Sonradan o pencereye ait bir olay gelirse **geç olay** (late event) sayılır: atılır ya da ayrı bir yere yazılır.

**Elle hesap:** izin verilen gecikme 30 saniye. Sistemin şimdiye kadar gördüğü en büyük event time 10:01:40. Watermark = 10:01:40 − 0:30 = **10:01:10**. Bu, 10:01:00'da biten [10:00, 10:01) penceresinin bitişini geçti, yani o pencere kapanır. Şimdi event time'ı 10:00:45 olan bir olay gelirse, penceresi kapanmış olduğu için atılır.

**Değiş tokuş:**

- **Kısa gecikme:** sonuçlar hızlı çıkar, bellek az kullanılır, ama daha çok geç olay kaybolur.
- **Uzun gecikme:** daha az olay kaybolur, ama sonuçlar geç çıkar ve daha çok pencere bellekte bekler.

Aşağıdaki simülasyonda 21 olay var (6. dakikadan sonrakiler gri). Gecikme 0 iken 3 olay atılıyor ve sonuçlar pencere bitişinden ortalama 0,3 dakika sonra çıkıyor. Gecikme 2,5 dakika olunca hiçbir olay kaybolmuyor ama her sonuç ortalama 2,9 dakika gecikiyor.

<!-- sim:windowlab -->

Bazı motorlar üçüncü bir yol da sunar: pencereyi watermark'ta kapatıp **erken bir sonuç** yazmak, sonra geç olay gelirse sonucu **güncellemek**. Bu, sonucu okuyan tarafın güncellemeleri kaldırabilmesini gerektirir (örneğin `MERGE` ile yazılan bir tablo).

## 4. State: akışın hafızası

"Her kullanıcının son 1 saatteki tıklama sayısı" gibi bir hesap için sistemin her kullanıcı için bir sayaç tutması gerekir. Buna **state** (durum) denir. State'li işleme (stateful processing) akış işlemenin hem en güçlü hem en zor kısmıdır:

- State büyüyebilir: 10 milyon kullanıcı × kullanıcı başına 1 KB = **10 GB** state.
- Makine çökerse state kaybolmamalıdır. Bu yüzden motorlar state'i düzenli olarak kalıcı bir yere yazar: buna **checkpoint** denir. Çökme sonrası en son checkpoint'ten devam edilir.
- Watermark ve pencereler state'in sınırsız büyümesini önler: kapanan pencerenin state'i silinir.

## 5. Teslim garantileri (delivery semantics)

Bir şey bozulduğunda (bir makine çöker, ağ kopar) bir olay kaç kez işlenir? Üç seviye vardır:

| garanti | ne demek | nasıl olur | sonucu |
|---|---|---|---|
| **at-most-once** | en fazla bir kez | olay "işlendi" diye işaretlenir, sonra işlenir; çökme olursa kaybolur | kayıp olabilir, tekrar olmaz |
| **at-least-once** | en az bir kez | önce işlenir, sonra işaretlenir; çökme olursa yeniden işlenir | kayıp olmaz, tekrar olabilir |
| **exactly-once** | tam bir kez (etkisi açısından) | at-least-once + idempotent ya da transactional yazma | kayıp ve tekrar yok |

**Elle çözülmüş örnek:** bir consumer 1.000 ödeme olayını işliyor ve her 100 olayda bir "buraya kadar işledim" diye kaydediyor (offset commit; bkz. [Kafka](#kafka)). 650. olayı işledikten sonra çöküyor. Son kayıt 600'de.

- **At-least-once:** consumer yeniden başlayınca 601'den devam eder. 601–650 arası **50 olay iki kez** işlenir. Ödemeleri sayan bir sayaç 1.000 yerine **1.050** gösterir.
- **At-most-once:** "işledim" kaydı olaylar işlenmeden önce yapılsaydı, 700'e kadar kayıt yapılmış ama sadece 650'ye kadar işlenmiş olurdu: **50 olay hiç işlenmez**, sayaç **950** gösterir.
- **Exactly-once:** her ödemenin benzersiz `payment_id`'si ile yazılır (aynı id ikinci kez gelirse üzerine yazılır, eklenmez) ya da sonuç ve offset aynı transaction'da kaydedilir. Sayaç **1.000** gösterir.

Pratikte "exactly-once" çoğu zaman şöyle sağlanır: **at-least-once teslim + idempotent işlem**. Bu yüzden ona bazen "effectively once" (etkisi bakımından bir kez) denir. Idempotency fikri için bkz. [ETL vs ELT](#etl-elt).

## 6. Backpressure ve diğer kavramlar

- **Backpressure:** olaylar işlenebildiğinden hızlı geliyorsa ne olur? İyi bir sistem kaynağı yavaşlatır ya da olayları güvenli bir kuyrukta biriktirir (örneğin Kafka'da); kötü bir sistem belleği doldurup çöker.
- **Sırasız olaylar (out-of-order):** event time'a göre işlem yapan sistemler, olayların geliş sırasına güvenmez.
- **Lambda ve kappa mimarileri:** batch ve stream'in birlikte nasıl kullanıldığı için bkz. [Veri mimarileri](#veri-mimarileri).

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| sliding window | gerçek zamanlı feature'lar: "kartın son 10 dakikadaki işlem sayısı" |
| event time | eğitim verisinde ve canlı sistemde feature'ın aynı zaman tanımıyla hesaplanması |
| watermark | geç gelen etiketler ya da olaylar yüzünden feature'ın eksik hesaplanması |
| state | kullanıcı başına kayan istatistikler, oturum özellikleri |
| exactly-once | sayaç tipi feature'ların (toplam harcama) tekrar yüzünden şişmemesi |
| session window | oturum bazlı öneri ve churn feature'ları |

> **Gerçek hayatta:** Bir dolandırıcılık modeli "kartın son 1 saatteki işlem sayısı" feature'ıyla eğitildi. Eğitimde bu feature batch'te, event time'a göre ve eksiksiz veriyle hesaplandı. Canlı sistemde ise processing time'a göre ve geç gelen olaylar olmadan hesaplandı. İki değer birbirinden farklı çıktı ve model canlıda beklenenden kötü çalıştı. Bu, **training-serving skew**'un klasik bir örneğidir.

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Geç olayların sessizce kaybolması.**
- *Tespit:* akış sonuçları, aynı günün batch ile hesaplanan sonuçlarından düzenli olarak düşük.
- *Çözüm:* atılan geç olayları say ve izle; watermark gecikmesini gerçek gecikme dağılımına göre seç (örneğin olayların %99,9'unun geldiği süre); geç olayları ayrı bir tabloya yaz ve batch ile düzelt.
- *Örnek:* mobil olayların %2'si 5 dakikadan fazla gecikiyordu ama watermark 1 dakikaydı. Gecikme 10 dakikaya çıkarılınca kayıp %0,05'e indi.

**2. State'in sınırsız büyümesi.**
- *Tespit:* işin bellek kullanımı ve checkpoint boyutu her gün artıyor, sonunda iş çöküyor.
- *Çözüm:* her state'li işlemde watermark kullan; state'e bir yaşam süresi (TTL) ver; anahtar sayısını sınırla.
- *Örnek:* watermark'sız bir `groupBy(user_id)` aylar boyunca her kullanıcının state'ini tuttu; watermark ve 2 saatlik pencere eklenince state sabit kaldı.

**3. Tekrar eden olaylar.**
- *Tespit:* sayaçlar ve toplamlar gerçekten yüksek; aynı `event_id` birden çok kez görünüyor.
- *Çözüm:* her olaya benzersiz bir id ver; consumer tarafında bu id'ye göre tekrarları ele (deduplication); hedefe idempotent yaz.
- *Örnek:* yukarıdaki çökme örneğinde sayaç 1.050 gösterdi; `payment_id` ile `MERGE` yapılınca 1.000'e döndü.

**4. Cihaz saatlerinin yanlış olması (clock skew).**
- *Tespit:* bazı olayların event time'ı gelecekte ya da yıllar öncesinde.
- *Çözüm:* olayda hem cihaz zamanını hem sunucunun alma zamanını tut; mantıksız zamanları düzelt ya da karantinaya al (bkz. [Data quality](#data-quality)).
- *Örnek:* saati 2030'a ayarlı tek bir telefon, en büyük event time'ı ileri atarak watermark'ı da ileri itti ve o andan sonra gelen bütün normal olaylar "geç" sayılıp atıldı.

**5. Stream'i gereksiz yere kullanmak.**
- *Tespit:* gerçek zamanlı pipeline kurulmuş ama sonuçlara günde bir kez bakılıyor.
- *Çözüm:* ihtiyaç duyulan gecikmeyi iş birimine sor; dakikalar yetiyorsa sık çalışan bir batch (micro-batch) çok daha basit ve ucuzdur.
- *Örnek:* sabah raporu için kurulmuş 7/24 çalışan bir akış işi, saatte bir çalışan bir batch işiyle değiştirildi; maliyet %80 azaldı.

## Python ile

**Tumbling window ve watermark'ı sade Python ile taklit etmek:**

```python
from collections import defaultdict

# (event_time, arrival_time), dakika cinsinden
olaylar = [(0.2, 0.3), (0.5, 0.8), (1.4, 3.6), (1.6, 1.8), (2.2, 2.3), (3.3, 3.7)]
PENCERE, GECIKME = 1.0, 0.0        # GECIKME = 1.0 ile 1,4. dakikadaki olay da sayılır

sayac, kapanan, en_buyuk = defaultdict(int), set(), float("-inf")
for et, at in sorted(olaylar, key=lambda x: x[1]):      # geliş sırasıyla
    p = int(et // PENCERE)
    if p in kapanan:
        print(f"geç olay atıldı: event_time={et}, geldi={at}")
    else:
        sayac[p] += 1
    en_buyuk = max(en_buyuk, et)
    watermark = en_buyuk - GECIKME
    for k in list(sayac):
        if (k + 1) * PENCERE <= watermark and k not in kapanan:
            kapanan.add(k)
            print(f"pencere [{k}, {k+1}) kapandı: {sayac[k]} olay (an: {at})")
```

**Aynı fikir PySpark Structured Streaming ile:**

```python
from pyspark.sql import functions as F

olaylar = (spark.readStream.format("kafka")
           .option("kafka.bootstrap.servers", "broker:9092")
           .option("subscribe", "clicks").load()
           .select(F.from_json(F.col("value").cast("string"),
                               "user_id STRING, event_time TIMESTAMP").alias("e"))
           .select("e.*"))

sayim = (olaylar
         .withWatermark("event_time", "10 minutes")             # 10 dakikaya kadar geç gelene tolerans
         .groupBy(F.window("event_time", "5 minutes", "1 minute"), "user_id")   # sliding window
         .count())

(sayim.writeStream.outputMode("append")
      .option("checkpointLocation", "s3://lake/checkpoints/clicks")   # çökmeden kurtulmak için
      .format("delta").start("s3://lake/click_counts"))
```

## Sık yapılan hatalar

- **Processing time ile iş sorusu cevaplamak.** "Dün ne kadar sattık?" event time sorusudur.
- **Watermark kullanmadan state'li işlem yapmak.** State sonsuza kadar büyür.
- **Exactly-once'ı bedava sanmak.** Kaynak, motor ve hedefin hepsinin desteklemesi gerekir; en kolay yol idempotent yazmaktır.
- **Geç olayları saymamak.** Atılan olayların sayısı izlenmezse veri kaybı fark edilmez.
- **Her şeyi gerçek zamanlı yapmak istemek.** Gerçek zamanlı sistemler daha pahalı ve daha zor işletilir; önce gerçekten ne kadar hızlı sonuç gerektiğini sor.

## Kendini test et

<details><summary><b>1. İzin verilen gecikme 2 dakika. Şimdiye kadar görülen en büyük event time 14:07:30. [14:04, 14:05) penceresi kapandı mı? Event time'ı 14:05:20 olan bir olay şimdi gelirse ne olur?</b></summary>

Watermark = 14:07:30 − 2:00 = **14:05:30**. [14:04, 14:05) penceresinin bitişi 14:05:00, watermark bunu geçti: **pencere kapandı**. 14:05:20'deki olay [14:05, 14:06) penceresine aittir; bu pencerenin bitişi 14:06:00 ve watermark henüz oraya ulaşmadı, yani olay **hâlâ sayılır**.
</details>

<details><summary><b>2. 10 dakikalık bir sliding window her 2 dakikada bir kayıyor. Bir olay kaç pencerede sayılır?</b></summary>

10 / 2 = **5 pencerede**. Her 2 dakikada yeni bir pencere başlar ve her pencere 10 dakika açık kalır, yani herhangi bir anda 5 pencere aynı anda açıktır.
</details>

<details><summary><b>3. Bir consumer her 50 olayda bir offset kaydediyor ve at-least-once çalışıyor. 1.230. olayı işledikten sonra çöküyor. Kaç olay iki kez işlenir? Bunun sonucu bozmaması için ne yapılmalı?</b></summary>

Son kayıt 1.200'de yapıldı. Yeniden başlayınca 1.201'den devam eder: 1.201–1.230 arası **30 olay** iki kez işlenir. Sonucun bozulmaması için işlem **idempotent** olmalı: her olayın benzersiz id'si ile yazmak (aynı id'yi ikinci kez eklememek) ya da sonucu ve offset'i aynı transaction'da kaydetmek.
</details>

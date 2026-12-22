## Bu konu neden önemli?

Bir veri platformundaki her şey bir soruyla başlar: **veri kaynaktan buraya nasıl gelecek?** Buna **data ingestion** (veri alımı) denir. Ingestion bozuksa, ondan sonra gelen bütün temizleme, modelleme ve analiz yanlış veri üzerine kurulur.

Kaynaklar çok farklıdır:

- **Uygulama veritabanları:** PostgreSQL, MySQL, Oracle, SQL Server. Siparişler, müşteriler, stoklar.
- **API'ler:** ödeme sağlayıcısı, reklam platformları, CRM, hava durumu servisi.
- **Dosyalar:** iş ortaklarının her gece SFTP'ye bıraktığı CSV'ler, Excel raporları, log dosyaları.
- **Event'ler:** mobil uygulamadan ve web sitesinden saniyede binlerce gelen tıklama ve işlem event'i.
- **SaaS araçları:** Salesforce, HubSpot, Google Analytics, Zendesk.

Bu sayfada her kaynak türü için yaygın ingestion yöntemlerini, özellikle de veritabanlarından değişiklikleri yakalamanın en güçlü yolu olan **Change Data Capture (CDC)**'yi göreceğiz.

Full load ve incremental load, high-water mark, idempotent yazma ve geç gelen veri konuları [ETL vs ELT](#etl-elt) sayfasında; API'den sayfalama ve rate limit ile veri çekmek [Python for data engineering](#python-de) sayfasında anlatılır. Burada bunları tekrar etmeyeceğiz.

> **Gerçek hayatta:** Bir kargo deposunu düşün. Bazı tedarikçiler malı kendisi getirir (push), bazılarından malı sen gidip almalısın (pull). Bazıları her gün tek bir büyük teslimat yapar (batch), bazıları gün boyu küçük paketler gönderir (streaming). Depo görevlisinin işi, gelen her şeyi kaybetmeden, iki kez saymadan ve neyin nereden geldiğini kaydederek içeri almaktır. Ingestion, veri platformunun bu depo görevlisidir.

## 1. Push ve pull

**Pull:** veri platformu kaynağa gidip veriyi ister. "Her saat başı siparişler tablosuna bak", "her gece API'den dünün verisini çek".
- *Artısı:* zamanlamayı ve hızı sen kontrol edersin.
- *Eksisi:* kaynağa yük bindirir; sorgu aralıkları arasında olan biteni kaçırabilirsin.

**Push:** kaynak, veri değiştiğinde bunu kendisi gönderir. Bir **webhook** ("ödeme tamamlandı" olduğunda bizim adresimize bir HTTP isteği), bir event stream'e yazılan mesajlar ya da bir iş ortağının bizim bucket'ımıza dosya bırakması.
- *Artısı:* veri hemen gelir, kaynağı sorgularla yormazsın.
- *Eksisi:* senin sistemin o an kapalıysa mesaj kaybolabilir. Bu yüzden push alan tarafta gelen veri önce dayanıklı bir yere (kuyruk, object storage) yazılır ve hemen "aldım" denir; işleme sonra yapılır.

## 2. Veritabanlarından veri almak ve CDC

Uygulama veritabanlarından veri almanın üç yolu vardır.

**1. Full load (tam kopya):** her seferinde bütün tablo kopyalanır. Küçük tablolar için en basit ve güvenilir yoldur. Büyük tablolarda pahalıdır.

**2. Query-based CDC (sorgu ile değişiklik yakalama):** tabloda bir `updated_at` sütunu varsa, her çalışmada sadece son okumadan sonra değişen satırlar alınır:

```sql
SELECT * FROM urunler WHERE updated_at > '2026-12-22 10:00:00';
```

Bu yöntem [ETL vs ELT](#etl-elt) sayfasındaki "high-water mark" yaklaşımıdır. Basittir ama üç zayıf yanı vardır:

- **Silmeleri göremez.** `DELETE` edilen satır artık tabloda yoktur; hiçbir sorgu onu döndürmez.
- **Ara durumları kaçırır.** Bir satır iki sorgu arasında üç kez değişirse sadece son hali görülür.
- **Kaynağa yük bindirir ve `updated_at`'e güvenmek zorundadır.** Uygulama bir güncellemede `updated_at`'i değiştirmeyi unutursa o değişiklik hiç görülmez.

**3. Log-based CDC (log tabanlı değişiklik yakalama):** her veritabanı, yaptığı her değişikliği çökme durumunda kurtarma ve replication için bir log'a yazar: PostgreSQL'de **WAL** (write-ahead log), MySQL'de **binlog**, SQL Server'da transaction log. Log-based CDC bu log'u okur ve her `INSERT`, `UPDATE`, `DELETE`'i ayrı bir event olarak dışarı aktarır.

- Silmeler dahil **her değişiklik**, gerçekleştiği **sırayla** yakalanır.
- Tabloyu sorgulamadığı için kaynağa çok az yük bindirir.
- Değişiklikler saniyeler içinde hedefe ulaşabilir.

Aşağıdaki simülasyonda aynı 60 dakikalık değişiklikleri iki yöntemle yakalamayı dene.

<!-- sim:cdclab -->

### Bir CDC event'i neye benzer?

**Debezium** en yaygın açık kaynak log-based CDC aracıdır. Bir ürünün fiyatı 110'dan 120'ye çıktığında şuna benzer bir event üretir:

```json
{
  "op": "u",
  "before": {"id": 1, "ad": "Latte", "fiyat": 110},
  "after":  {"id": 1, "ad": "Latte", "fiyat": 120},
  "source": {"db": "dukkan", "table": "urunler", "lsn": 24023128},
  "ts_ms": 1797933600000
}
```

- `op`: işlemin türü. `c` (create, insert), `u` (update), `d` (delete), `r` (snapshot sırasında okunan satır).
- `before` ve `after`: satırın değişiklikten önceki ve sonraki hali. Silmede `after` boştur.
- `lsn`: log'daki konum. Event'leri sıralamak ve aynı event'in iki kez işlenmesini önlemek için kullanılır.

Bu event'ler genelde **Kafka**'ya yazılır ve oradan lakehouse'a, veri ambarına, arama motoruna ya da önbelleğe dağıtılır. Hedefte `MERGE` ile işlenir: `op = d` ise satır silinir, değilse `after` hali yazılır (upsert).

### Log-based CDC nasıl başlar? Snapshot + stream

Log sadece son değişiklikleri tutar; tablonun bütün geçmişini değil. Bu yüzden CDC iki adımla başlar:

1. **Initial snapshot:** tablonun o anki hali bir kez baştan sona okunur.
2. **Streaming:** snapshot'ın başladığı log konumundan itibaren değişiklikler okunmaya devam eder. Böylece snapshot sırasında olan değişiklikler de kaçmaz.

**Elle hesap:** 200 milyon satırlık bir tablo saniyede 50.000 satır hızla okunursa snapshot 200.000.000 / 50.000 = 4.000 saniye ≈ **67 dakika** sürer. Bu sürede kaynakta olan değişiklikler log'da bekler ve snapshot bitince sırayla işlenir.

### Log-based CDC'nin bedeli

- **Kurulum ve yetki:** veritabanında log'un dışarı açılması gerekir (PostgreSQL'de `wal_level = logical` ve bir **replication slot**). Bu, veritabanı yöneticisinin onayını ister.
- **Log birikmesi:** PostgreSQL, replication slot'u okuyan tüketici bir değişikliği "aldım" demeden ilgili WAL dosyalarını silmez.
  - *Elle hesap:* veritabanı saatte 2 GB WAL üretiyor. CDC tüketicisi bir arıza yüzünden 10 saat çalışmadı: kaynağın diskinde **20 GB** WAL birikti. Diskte 50 GB boş yer varsa, tüketici 25 saat çalışmazsa disk dolar ve **üretim veritabanı durur**. Bu yüzden replication slot'ların gecikmesi mutlaka izlenmeli ve alarm kurulmalıdır.
- **Şema değişiklikleri:** kaynakta bir sütun eklenir, silinir ya da tipi değişirse event'lerin şekli de değişir. Hedefin buna hazır olması gerekir (schema registry, schema evolution).

## 3. Dosyalardan veri almak

İş ortakları, bankalar ve eski sistemler hâlâ çok sık dosya gönderir: CSV, Excel, sabit genişlikli metin dosyaları, XML.

Dosya ingestion'ında en sık sorunlar ve çözümleri:

- **Yarım dosya okumak.** Gönderen taraf 2 GB'lık dosyayı yazarken sen okumaya başlarsan dosyanın yarısını alırsın.
  - *Çözüm:* dosya bittiğinde gönderenin ayrıca boş bir işaret dosyası bırakmasını iste (`_SUCCESS`, `siparisler_20261222.done`). Ya da dosyayı önce geçici bir adla yazıp bitince yeniden adlandırmasını iste. Sen sadece işaret dosyası olanları oku.
- **Aynı dosyayı iki kez işlemek.** Gönderen bir dosyayı yanlışlıkla tekrar yükledi.
  - *Çözüm:* işlenen her dosyanın adını, boyutunu ve **checksum**'ını (ör. MD5) bir tabloya kaydet. Aynı checksum tekrar gelirse işleme.
- **Eksik ya da bozuk satırlar.** 
  - *Çözüm:* gönderenle bir **manifest** üzerinde anlaş: "bu dosyada 1.284.553 satır var, toplam tutar 48.211.904,50 TL". Yükledikten sonra kendi saydığın değerlerle karşılaştır.
- **Karakter kodlaması ve format farkları.** Türkçe karakterler bozuk geliyor (`ÅŸ`), ondalık ayırıcı virgül, tarih `22.12.2026`.
  - *Çözüm:* kodlamayı (UTF-8, Windows-1254) ve formatı açıkça belirt; raw bölgeye dosyayı olduğu gibi koy, dönüşümü sonraki adımda yap.

## 4. Event'lerden veri almak

Web ve mobil uygulamalar kullanıcı davranışlarını **event** olarak gönderir: `sayfa_goruntulendi`, `sepete_eklendi`, `odeme_tamamlandi`. Bunlar genelde:

1. Uygulamadan bir **collector**'a (ör. bir HTTP endpoint, Snowplow, Segment) gönderilir,
2. bir mesaj kuyruğuna (Kafka, Kinesis, Pub/Sub) yazılır,
3. oradan data lake'e ve gerçek zamanlı sistemlere dağıtılır.

Event ingestion'ında dikkat edilecekler:

- **Tekrarlar:** mobil uygulama ağ kesilince aynı event'i tekrar gönderebilir. Her event'in benzersiz bir `event_id`'si olmalı ve hedefte tekrarlar bu id ile atılmalı.
- **Geç gelen event'ler:** telefon uçak modundayken oluşan event'ler saatler sonra gelir. Event'in **oluştuğu zaman** (event time) ile **geldiği zaman** (ingestion time) ayrı ayrı saklanmalı.
- **Şema:** her event türünün beklenen alanları bir **schema registry**'de tanımlanmalı; uymayan event'ler ayrı bir yere (dead letter queue) yazılmalı.

Bunların ayrıntısı [Stream processing kavramları](#streaming-temel) ve [Kafka](#kafka) sayfalarında.

## 5. Ingestion araçları

| araç türü | örnekler | ne zaman |
|---|---|---|
| yönetilen ELT servisleri | Fivetran, Airbyte Cloud, Stitch | çok sayıda SaaS kaynağı, küçük ekip, hazır connector isteniyor |
| açık kaynak ELT | Airbyte, Meltano, dlt | maliyet kontrolü, kendi altyapında çalıştırmak |
| log-based CDC | Debezium, AWS DMS, Fivetran HVR, Striim | veritabanından düşük gecikmeli ve silmeleri de içeren değişiklik akışı |
| kendi kodun | Python + Airflow, Spark | özel bir API, çok özel kurallar, hazır connector yok |
| bulut yerel | AWS Glue, Azure Data Factory, Google Datastream | zaten o bulut kullanılıyorsa |

**Hazır araç mı, kendi kodun mu?** 50 farklı SaaS kaynağı için her birine kendi connector'ını yazmak ve bakımını yapmak (API'ler değişir, alanlar eklenir) bir ekibin bütün zamanını alabilir. Hazır araçlar bu yükü alır ama satır ya da hacim başına ücret ister. Kaynak sayısı azsa ve özel kurallar çoksa kendi kodun daha mantıklıdır.

## 6. Data contract: kaynakla anlaşma

Ingestion'daki sorunların çoğu teknik değil, **iletişim** sorunudur: kaynak ekip bir sütunun adını değiştirir ve veri ekibinin pipeline'ı sabah kırılmış olarak bulunur.

**Data contract**, veriyi üreten ekip ile kullanan ekip arasında yazılı bir anlaşmadır:

- hangi alanlar gelecek, tipleri ne, hangileri boş olamaz,
- veri ne sıklıkla ve en geç ne zaman gelecek,
- değişiklikler nasıl ve ne kadar önceden duyurulacak,
- sorun olunca kime ulaşılacak.

**Örnek:** `siparisler` sözleşmesi: `siparis_id` (metin, boş olamaz, benzersiz), `tutar` (ondalık, ≥ 0), `durum` (5 değerden biri). Yeni alan eklemek serbest; bir alanı silmek ya da tipini değiştirmek 30 gün önceden duyurulur. Sözleşme kaynak ekibin CI sürecinde otomatik test edilir: sözleşmeyi bozan bir değişiklik deploy edilemez.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| log-based CDC | online feature store'u kaynak veritabanıyla saniyeler içinde güncel tutmak |
| CDC'deki `before`/`after` | "fiyat değişikliği" gibi feature'ları doğrudan event'ten üretmek |
| silmelerin yakalanması | silinen ya da KVKK kapsamında kaldırılan kayıtların eğitim verisinden de çıkması |
| event ingestion | tıklama ve oturum verisinden öneri modelleri için feature üretmek |
| dosya ingestion | iş ortağından gelen etiketli verinin (ör. dolandırıcılık bildirimleri) eğitim setine eklenmesi |
| data contract | modelin kullandığı alanlarda beklenmedik değişikliklerin önceden yakalanması |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Silinen kayıtların hedefte durması.**
- *Tespit:* hedef tablodaki satır sayısı kaynaktan sürekli fazla; kaynakta olmayan id'ler hedefte var.
- *Çözüm:* log-based CDC'ye geç; mümkün değilse kaynakta soft delete (`silindi = true`) kullan ya da periyodik olarak bütün id listesini karşılaştır.
- *Örnek:* iptal edilen siparişler kaynakta fiziksel olarak siliniyordu; query-based CDC kullanan ambarda ciro her ay %3 fazla görünüyordu.

**2. Replication slot yüzünden kaynak diskin dolması.**
- *Tespit:* kaynak veritabanının disk kullanımı sürekli artıyor; `pg_replication_slots` tablosunda bir slot'un gecikmesi saatler.
- *Çözüm:* slot gecikmesi için alarm kur; uzun süre okunmayan slot'ları kaldırma prosedürü belirle; `max_slot_wal_keep_size` ile üst sınır koy.
- *Örnek:* bir CDC testi için açılan slot unutuldu; 3 hafta sonra üretim veritabanının diski doldu.

**3. Yarım ya da tekrar işlenen dosyalar.**
- *Tespit:* bazı günlerin satır sayısı manifestten az; bazı günlerin verisi iki kat.
- *Çözüm:* işaret dosyası, checksum kaydı, manifest kontrolü, idempotent yükleme.
- *Örnek:* iş ortağı aynı dosyayı farklı adla tekrar gönderdi; checksum kontrolü ikinci yüklemeyi durdurdu.

**4. Şema değişikliğiyle kırılan pipeline.**
- *Tespit:* pipeline sabah "sütun bulunamadı" hatasıyla durmuş; ya da daha kötüsü, hata vermeden bir sütun NULL gelmeye başlamış.
- *Çözüm:* data contract, schema registry, raw katmanında esnek şema ve clean katmanında açık doğrulama; şema değişikliği için alarm.
- *Örnek:* kaynak ekip `musteri_id` sütununu `customer_id` olarak yeniden adlandırdı; contract testi bu değişikliği deploy edilmeden yakaladı.

**5. Kaynak sistemi yavaşlatan ingestion.**
- *Tespit:* her saat başı uygulama yavaşlıyor; o saatte büyük bir `SELECT` çalışıyor.
- *Çözüm:* sorguları read replica'dan çalıştır; `updated_at` sütununa index ekle; log-based CDC'ye geç.
- *Örnek:* `updated_at` üzerinde index olmadığı için her incremental sorgu 300 milyon satırlık tabloyu baştan sona tarıyordu.

## Python ile

**Query-based CDC (high-water mark):**

```python
import pandas as pd, sqlalchemy as sa

kaynak = sa.create_engine("postgresql://okuyucu@replica/dukkan")
son = okunan_son_zaman()                         # ör. bir durum tablosundan
df = pd.read_sql(sa.text("SELECT * FROM urunler WHERE updated_at > :son ORDER BY updated_at"),
                 kaynak, params={"son": son})
if len(df):
    hedefe_upsert(df)                            # MERGE ile
    son_zamani_kaydet(df["updated_at"].max())
```

**Debezium event'lerini Kafka'dan okuyup hedefe uygulamak:**

```python
import json
from confluent_kafka import Consumer

c = Consumer({"bootstrap.servers": "kafka:9092", "group.id": "cdc-urunler",
              "enable.auto.commit": False, "auto.offset.reset": "earliest"})
c.subscribe(["dukkan.public.urunler"])

while True:
    msg = c.poll(1.0)
    if msg is None or msg.error():
        continue
    ev = json.loads(msg.value())["payload"]
    if ev["op"] == "d":
        sil(ev["before"]["id"])
    else:                                        # c, u, r
        upsert(ev["after"])
    c.commit(msg)                                # ancak işlendikten sonra "aldım" de
```

**Dosyayı checksum ile bir kez işlemek:**

```python
import hashlib, pathlib

def md5(yol):
    h = hashlib.md5()
    with open(yol, "rb") as f:
        for parca in iter(lambda: f.read(1 << 20), b""):
            h.update(parca)
    return h.hexdigest()

for dosya in pathlib.Path("/gelen").glob("*.csv"):
    if not dosya.with_suffix(".done").exists():
        continue                                 # gönderen henüz yazmayı bitirmedi
    ozet = md5(dosya)
    if daha_once_islendi_mi(ozet):
        continue                                 # aynı dosya tekrar gelmiş
    yukle(dosya)
    islendi_olarak_kaydet(dosya.name, ozet)
```

## Sık yapılan hatalar

- **`updated_at`'e körü körüne güvenmek.** Uygulamanın her güncellemede bu sütunu değiştirdiğinden emin ol; toplu güncelleme script'leri bunu sık unutur.
- **Silmeleri düşünmemek.** "Sadece yeni ve değişen satırları alıyoruz" diyen her pipeline'a "silinenler ne olacak?" diye sor.
- **Üretim veritabanına doğrudan ağır sorgular göndermek.** Read replica ya da log-based CDC kullan.
- **CDC slot'larını izlememek.**
- **Raw veriyi saklamamak.** Ingestion sırasında dönüşüm yapıp ham hali atarsan bir hata bulunduğunda geri dönemezsin.

## Kendini test et

<details><summary><b>1. Query-based CDC her 15 dakikada çalışıyor. 10:02'de bir ürün eklendi, 10:07'de fiyatı değişti, 10:11'de silindi. 10:15'teki sorgu ne görür?</b></summary>

**Hiçbir şey.** Ürün 10:15'te artık tabloda yok; sorgu onu döndüremez. Ekleme, güncelleme ve silme üçü de kaçırıldı. Log-based CDC üç event'i de sırasıyla yakalardı.
</details>

<details><summary><b>2. Kaynak saatte 3 GB WAL üretiyor, diskte 60 GB boş yer var. CDC tüketicisi durursa disk ne kadar sürede dolar?</b></summary>

60 / 3 = **20 saat**. Bu yüzden slot gecikmesi için çok daha erken (ör. 2 saatte) alarm kurulmalı.
</details>

<details><summary><b>3. 450 milyon satırlık bir tablonun initial snapshot'ı saniyede 75.000 satır hızla alınıyor. Ne kadar sürer ve bu sırada kaynakta olan değişiklikler ne olur?</b></summary>

450.000.000 / 75.000 = 6.000 saniye = **100 dakika**. Bu sürede olan değişiklikler log'da bekler; snapshot bitince CDC, snapshot'ın başladığı log konumundan itibaren onları sırayla işler. Hiçbiri kaybolmaz.
</details>

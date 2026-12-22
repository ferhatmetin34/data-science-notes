## Bu konu neden önemli?

Bir veri platformunda her gece onlarca, hatta yüzlerce iş çalışır: kaynaklardan veri çekmek, dbt modellerini çalıştırmak, feature tablolarını güncellemek, modeli yeniden eğitmek, rapor göndermek. Bu işler belli bir **sırayla** çalışmalıdır: dönüşüm, veri çekme bitmeden başlamamalıdır. Bir iş hata verirse tekrar denenmeli, hâlâ başarısızsa birine haber verilmelidir.

İlk akla gelen çözüm **cron**'dur (bkz. [Linux](#linux)): "her gece 02:00'de extract, 03:00'te transform çalışsın." Ama cron'un ciddi eksikleri vardır:

- **Bağımlılık bilmez.** Extract bir gece 02:00'den 03:30'a kadar sürerse transform 03:00'te eksik veriyle çalışır.
- **Tekrar denemez.** Geçici bir ağ hatası bütün geceyi boşa çıkarır.
- **Haber vermez.** İş sessizce başarısız olur; sabah dashboard boş açılır.
- **Geçmişi bilmez.** "Geçen hafta salı günü hangi işler çalıştı, ne kadar sürdü?" sorusunun cevabı yoktur.
- **Geriye dönük çalıştıramaz.** "Bu işi geçen yılın her günü için tekrar çalıştır" demek için elle script yazmak gerekir.

**Workflow orchestrator**'lar bu sorunları çözer. En yaygını **Apache Airflow**'dur. Dagster, Prefect ve Kestra da sık kullanılır.

> **Gerçek hayatta:** Bir düğün organizasyonu düşün. Çiçekçi, pastacı, müzisyen ve yemek firması ayrı ayrı işini iyi yapar. Ama biri **sırayı** yönetmelidir: salon süslenmeden masalar kurulmaz, yemek gelmeden servis başlamaz. Pastacı gecikirse biri onu arar (retry), hâlâ gelmezse gelin ve damada haber verilir (alert). Orchestrator, veri işlerinin düğün organizatörüdür. Kendisi pasta yapmaz; işleri doğru sırayla, doğru zamanda başlatır ve takip eder.

## 1. DAG: işlerin bağımlılık grafiği

Orchestrator'larda bir iş akışı **DAG** (directed acyclic graph, yönlü döngüsüz graf) olarak tanımlanır:

- **Düğümler (task'lar):** tek tek işler. `extract_db`, `transform`, `train_model`.
- **Oklar:** bağımlılıklar. `extract_db >> transform` "transform, extract_db bittikten sonra çalışır" demektir.
- **Döngü yoktur:** A, B'yi bekler; B de A'yı beklerse hiçbiri başlayamaz. DAG bu durumu yasaklar.

Airflow'da bir DAG Python koduyla yazılır:

```python
from datetime import datetime, timedelta
from airflow.decorators import dag, task          # Airflow 3'te: from airflow.sdk import dag, task

@dag(schedule="@daily", start_date=datetime(2026, 1, 1), catchup=False,
     default_args={"retries": 2, "retry_delay": timedelta(minutes=3)})
def gunluk_satis():

    @task
    def extract_db(): ...

    @task
    def extract_api(): ...

    @task
    def transform(db, api): ...

    @task
    def train_model(tablo): ...

    train_model(transform(extract_db(), extract_api()))

gunluk_satis()
```

Bu kod hiçbir veriyi işlemez; sadece **ne çalışacağını, hangi sırayla ve ne zaman** çalışacağını tanımlar. Airflow bu dosyayı okur ve DAG'ı arayüzde gösterir.

## 2. Airflow'un parçaları

| parça | görevi |
|---|---|
| scheduler | DAG dosyalarını okur, zamanı gelen run'ları oluşturur, bağımlılıkları biten task'ları kuyruğa koyar |
| executor ve worker'lar | task'ları gerçekten çalıştırır (aynı makinede, Celery worker'larında ya da her task için ayrı bir Kubernetes pod'unda) |
| metadata veritabanı | her DAG run'ın ve task'ın durumunu, süresini, deneme sayısını saklar |
| web arayüzü | DAG'ları, çalıştırmaları ve log'ları gösterir; elle tetikleme ve yeniden çalıştırma yapılır |
| triggerer | uzun beklemeleri (deferrable operator'lar) worker tutmadan yönetir |

**Önemli kural:** Airflow bir **orchestrator**'dır, veri işleme motoru değil. 50 GB'lık veriyi bir Airflow task'ının içinde pandas ile işlemek worker'ı çökertir. Ağır iş Spark'a, veri ambarına ya da dbt'ye gönderilir; Airflow onu başlatır ve bitmesini izler.

## 3. Zamanlama: schedule, data interval ve catchup

- `schedule="@daily"` (ya da cron ifadesi `"0 2 * * *"`): DAG'ın ne sıklıkla çalışacağı.
- `start_date`: ilk run'ın hesaplanmaya başlandığı tarih.
- `catchup`: `start_date` ile bugün arasında kaçırılmış run'lar varsa hepsi çalıştırılsın mı?

**Kafa karıştıran nokta: hangi günün verisi işleniyor?** Günlük bir DAG'ın 22 Aralık 00:00'da başlayan run'ı genelde **21 Aralık**'ın verisini işler, çünkü 21 Aralık'ın verisi ancak gün bittiğinde tamamlanır. Airflow buna **data interval** der: bu run'ın aralığı 21 Aralık 00:00 – 22 Aralık 00:00'dır. Airflow'un sürümüne ve zamanlama ayarına göre bu run'ın "logical date"i arayüzde 21 ya da 22 Aralık olarak görünebilir. Bu, en sık karışıklıklardan biridir.

**Öneri:** sorgularda tarihi asla `datetime.now()` ile hesaplama. İşlenecek aralığı her zaman run'ın kendi değişkenlerinden al (`data_interval_start`, `data_interval_end`) ve yeni bir DAG yazdığında hangi günü işlediğini bir kez kontrol et.

```sql
-- Airflow'un şablon değişkenleri ile: her run kendi gününü işler
DELETE FROM gunluk_ciro WHERE gun = '{{ data_interval_start | ds }}';
INSERT INTO gunluk_ciro
SELECT DATE(zaman), SUM(tutar) FROM siparisler
WHERE zaman >= '{{ data_interval_start }}' AND zaman < '{{ data_interval_end }}'
GROUP BY 1;
```

Bu yazım hem **idempotent**'tir (aynı run iki kez çalışırsa sonuç değişmez; bkz. [ETL vs ELT](#etl-elt)) hem de **backfill**'e uygundur.

### Backfill: geçmişi yeniden çalıştırmak

Bir dönüşümde hata bulundu ve son 1 yılın verisinin yeniden hesaplanması gerekiyor. Airflow'da bu, aynı DAG'ı geçmiş 365 günün her biri için çalıştırmaktır. Her run kendi `data_interval`'ını işlediği için kod değişmeden çalışır.

**Elle hesap:** her run 20 dakika sürüyor. 365 run tek tek çalışırsa 365 × 20 = 7.300 dakika ≈ **5 gün**. `max_active_runs=4` ile aynı anda 4 run çalışırsa 7.300 / 4 = 1.825 dakika ≈ **30 saat**. Ama aynı anda çalışan run'lar veri ambarını da 4 kat yükler; paralelliği kaynakların kaldırabileceği kadar seç.

## 4. Hatalarla başa çıkmak: retry, timeout, trigger rule

### Retry

Geçici hatalar (ağ kopması, API'nin 503 dönmesi, ambarın bir anlık yoğunluğu) için task otomatik olarak tekrar denenir: `retries=2`, `retry_delay=timedelta(minutes=3)`. `retry_exponential_backoff=True` ile bekleme süresi her denemede katlanır (bkz. [CAP ve fault tolerance](#cap)).

**Elle hesap:** bir task'ın her denemede %5 geçici hata olasılığı var.

- Retry yoksa task'ın başarısız olma olasılığı **%5**. 20 böyle task'lı bir DAG'ın hatasız bitme olasılığı $0{,}95^{20} \approx$ **%36**. Yani DAG çoğu gece kırılır.
- 2 retry ile bir task'ın tamamen başarısız olma olasılığı $0{,}05^3 = 0{,}000125$. DAG'ın hatasız bitme olasılığı $(1 - 0{,}000125)^{20} \approx$ **%99,75**.

**Dikkat:** retry sadece **idempotent** task'larda güvenlidir. "Müşterilere e-posta gönder" task'ı retry ile iki kez çalışırsa müşteri iki e-posta alır.

### Timeout

`execution_timeout=timedelta(hours=1)`: bir task takılı kalırsa sonsuza kadar beklenmez, 1 saat sonra başarısız sayılır. Bu olmadan donmuş bir task bütün sonraki run'ları da bekletebilir.

### Trigger rule

Varsayılan kural `all_success`'tir: bir task, bütün upstream task'ları başarılı olduysa çalışır. Diğer kurallar:

- `all_done`: upstream'ler başarılı ya da başarısız, hepsi bittiyse çalış. Temizlik ve bildirim task'ları için.
- `one_failed`: upstream'lerden biri başarısız olursa çalış. Hata bildirimi için.
- `none_failed`: hiçbiri başarısız olmadıysa çalış (atlananlar sorun değil).

Aşağıdaki simülasyonda retry sayısını, bekleme süresini ve sensor modunu değiştirerek bir DAG run'ının nasıl ilerlediğini gör.

<!-- sim:airflowlab -->

## 5. Sensor'lar: bir şeyi beklemek

Bazen bir task, dış dünyada bir şeyin olmasını beklemelidir: partnerin dosyası S3'e düştü mü? Başka bir DAG'ın işi bitti mi? Kaynak tablo bugün güncellendi mi? Bunun için **sensor**'lar kullanılır.

- **poke modu:** sensor bir worker slot'unu tutar ve belli aralıklarla kontrol eder. Bekleme boyunca o slot başka iş çalıştıramaz.
- **reschedule modu:** sensor kontrol eder, koşul sağlanmamışsa slot'u bırakır ve belli bir süre sonra tekrar planlanır.
- **deferrable operator'lar:** bekleme işini **triggerer** adlı hafif bir sürece devreder; worker hiç tutulmaz.

**Elle hesap:** 20 sensor her gece ortalama 6 saat bir dosya bekliyor. poke modunda bu 20 × 6 = **120 slot-saat** demektir; 16 slot'luk bir kümede bütün slot'lar 6 saat boyunca dolu kalır ve başka hiçbir iş çalışamaz. reschedule modunda her sensor 5 dakikada bir yaklaşık 2 saniye çalışır: 6 saatte 72 kontrol × 2 saniye = 144 saniye. 20 sensor için toplam yaklaşık **48 dakika** slot süresi.

## 6. Diğer önemli kavramlar

- **XCom:** task'lar arasında **küçük** bilgi paylaşmak için (bir dosya yolu, bir satır sayısı). Büyük veriyi XCom'la taşımak metadata veritabanını şişirir. Veri object storage'a ya da ambara yazılır, XCom ile sadece yolu geçirilir.
- **Pool:** aynı kaynağı kullanan task'ları sınırlamak. Örneğin "kaynak veritabanına aynı anda en fazla 3 task bağlansın."
- **Dynamic task mapping:** çalışma anında belirlenen sayıda task üretmek. Örneğin her gün kaç dosya geldiyse o kadar paralel işleme task'ı.
- **Asset / dataset tabanlı zamanlama:** bir DAG'ı saate göre değil, bir verinin güncellenmesine göre tetiklemek. "`fct_orders` tablosu güncellenince churn modelini yeniden eğit."
- **Alert:** `on_failure_callback` ile bir task başarısız olunca Slack'e ya da e-postaya mesaj göndermek; SLA ile "bu DAG en geç 06:00'da bitmiş olmalı" kontrolü.

## 7. Airflow'un alternatifleri

| araç | yaklaşım | güçlü yanı |
|---|---|---|
| Apache Airflow | task merkezli; Python ile DAG | en yaygın, çok sayıda hazır operator, geniş topluluk |
| Dagster | **asset** merkezli: "bu tabloyu üret" | veri varlıkları ve lineage birinci sınıf; yerel geliştirme ve test kolay |
| Prefect | sıradan Python fonksiyonlarını akışa çevirir | basit başlangıç, dinamik akışlar |
| Kestra | YAML ile tanımlanan akışlar | kod yazmadan, dil bağımsız |
| bulut yönetilen | AWS Step Functions, Google Cloud Composer (yönetilen Airflow), Azure Data Factory | altyapı yönetimi yok |
| dbt Cloud, Databricks Workflows | kendi platformlarının işleri | platform içi işler için kolay |

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| DAG | feature üretimi → eğitim → değerlendirme → kayıt → deploy adımlarının sırası |
| schedule ve data interval | modeli her hafta son 90 günün verisiyle yeniden eğitmek |
| backfill | yeni bir feature'ı geçmiş 2 yıl için hesaplamak |
| sensor / asset tetikleme | etiketler geldiğinde (ör. dolandırıcılık bildirimleri) modeli değerlendirmek |
| trigger rule | eğitim başarısız olsa bile "model güncellenmedi" bildirimini göndermek |
| retry | GPU kümesinin geçici olarak dolu olması gibi hatalara karşı |
| dynamic mapping | her ürün kategorisi için ayrı bir tahmin modeli eğitmek |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Yanlış günün verisini işlemek.**
- *Tespit:* günlük tablolar bir gün kaymış; pazartesi raporunda pazar günü yok.
- *Çözüm:* tarihleri `datetime.now()` ile değil, `data_interval_start` / `data_interval_end` ile al; yeni DAG'ı bir geçmiş gün için çalıştırıp hangi aralığı işlediğini kontrol et.
- *Örnek:* bir task `date.today()` kullanıyordu; backfill sırasında 365 run'ın hepsi bugünün verisini işledi.

**2. Retry'ın çift işlem yapması.**
- *Tespit:* bir task başarısız olup tekrar denendiğinde veri iki kez eklenmiş.
- *Çözüm:* task'ları idempotent yap: `DELETE + INSERT` ya da `MERGE`; partition'ı baştan yaz.
- *Örnek:* `INSERT INTO` kullanan bir task ilk denemede yazmayı bitirmiş ama cevap dönmeden zaman aşımına uğramıştı; retry ile o günün satırları iki kat oldu.

**3. Worker slot'larının dolması.**
- *Tespit:* task'lar uzun süre "queued" durumda bekliyor; çalışan task'ların çoğu sensor.
- *Çözüm:* sensor'ları reschedule moduna ya da deferrable sürümlerine geçir; pool'larla sınırla; sensor'lara timeout koy.
- *Örnek:* poke modundaki 40 dosya sensor'ü bütün worker'ları tutuyordu; gece işleri sabaha kadar başlayamadı.

**4. Airflow'un kendisinin yavaşlaması.**
- *Tespit:* DAG'lar arayüzde geç görünüyor; scheduler CPU'su yüksek.
- *Çözüm:* DAG dosyasının en üst seviyesinde ağır iş yapma (veritabanı sorgusu, API çağrısı); bu kod scheduler tarafından her birkaç saniyede bir çalıştırılır. Ağır işi task'ların içine taşı.
- *Örnek:* bir DAG dosyası en üstte bir API'den yapılandırma çekiyordu; scheduler dakikada onlarca API çağrısı yaptı ve rate limit'e takıldı.

**5. Sessiz başarısızlık.**
- *Tespit:* DAG "başarılı" ama tablo boş ya da eksik.
- *Çözüm:* her önemli task'tan sonra veri kalitesi kontrolü (satır sayısı, tazelik; bkz. [Data quality](#data-quality)); SLA ve bitiş saati alarmı.
- *Örnek:* kaynak API boş liste döndürdü, extract task'ı "0 satır yazıldı" ile başarılı oldu. Satır sayısı > 0 kontrolü eklendikten sonra bu durum alarm üretti.

## Python ile

**Retry, timeout, sensor ve trigger rule'lu bir DAG:**

```python
from datetime import datetime, timedelta
from airflow.decorators import dag, task
from airflow.providers.amazon.aws.sensors.s3 import S3KeySensor

@dag(schedule="0 2 * * *", start_date=datetime(2026, 1, 1), catchup=False, max_active_runs=1,
     default_args={"retries": 2, "retry_delay": timedelta(minutes=3),
                   "retry_exponential_backoff": True,
                   "execution_timeout": timedelta(hours=1),
                   "on_failure_callback": slack_bildir})
def gunluk_satis():

    dosya = S3KeySensor(task_id="wait_for_file", bucket_name="partner",
                        bucket_key="satis/{{ data_interval_start | ds }}/_SUCCESS",
                        mode="reschedule", poke_interval=300, timeout=6 * 3600)

    @task
    def extract_api(data_interval_start=None, data_interval_end=None):
        return api_cek(data_interval_start, data_interval_end)    # dosya yolunu döndür

    @task
    def transform(api_yolu): ...

    @task(trigger_rule="all_done")
    def notify(): ...

    t = transform(extract_api())
    dosya >> t >> notify()

gunluk_satis()
```

**Komut satırından backfill:**

```bash
# Airflow 2
airflow dags backfill gunluk_satis --start-date 2025-12-01 --end-date 2026-11-30
# Airflow 3
airflow backfill create --dag-id gunluk_satis --from-date 2025-12-01 --to-date 2026-11-30
```

## Sık yapılan hatalar

- **Airflow'un içinde büyük veri işlemek.** Ağır işi dış sistemlere bırak.
- **`datetime.now()` ile tarih hesaplamak.** Backfill ve retry'ı bozar.
- **Idempotent olmayan task'lara retry vermek.**
- **`catchup=True` bırakıp eski bir `start_date` ile DAG açmak.** Açıldığı anda yüzlerce geçmiş run başlar.
- **Her şeyi tek bir dev DAG'a koymak.** Bir parçadaki hata bütün akışı durdurur; mantıklı parçalara ayır ve asset tetiklemeyle bağla.
- **Alarm kurmamak.** Başarısız olan ama kimsenin haberi olmayan DAG, hiç olmayan DAG'dan daha tehlikelidir.

## Kendini test et

<details><summary><b>1. Bir task her denemede %10 olasılıkla geçici hata veriyor. Kaç retry ile tamamen başarısız olma olasılığı %0,01'in altına iner?</b></summary>

$0{,}1^{k+1} < 0{,}0001$ olmalı. $0{,}1^4 = 0{,}0001$ (eşit, yetmez), $0{,}1^5 = 0{,}00001$. Yani $k + 1 = 5$, **4 retry**.
</details>

<details><summary><b>2. Bir DAG run'ı 45 dakika sürüyor. 2 yıllık (730 gün) backfill, `max_active_runs=5` ile ne kadar sürer?</b></summary>

730 × 45 = 32.850 dakika. 5 paralel run ile 32.850 / 5 = 6.570 dakika ≈ **109,5 saat** (yaklaşık 4,6 gün).
</details>

<details><summary><b>3. `cleanup` task'ının, önceki task'lar başarısız olsa bile her zaman çalışması gerekiyor. Hangi trigger rule'u kullanırsın? Ya sadece bir hata olduğunda çalışacak `alarm` task'ı için?</b></summary>

`cleanup` için **`all_done`**: upstream'lerin hepsi bittiğinde, sonuçlarından bağımsız olarak çalışır. `alarm` için **`one_failed`**: upstream'lerden en az biri başarısız olduğunda çalışır.
</details>

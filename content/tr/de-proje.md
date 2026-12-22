# Uçtan uca proje: e-ticaret real-time data platform

Bu sayfa, data engineering bölümlerinde tek tek öğrendiğin parçaları tek bir gerçekçi projede birleştiriyor. Bir e-ticaret şirketi için sıfırdan bir veri platformu kuruyoruz: web sitesindeki tıklamalardan CEO'nun sabah baktığı ciro ekranına ve ML modellerinin feature'larına kadar.

> **Gerçek hayatta:** Bir ev inşaatı düşün. Tuğla, tesisat, elektrik ve boya ayrı ayrı öğrenilebilir; ama bir ev yapmak, hangisinin önce geleceğini, nerede birbirine bağlanacağını ve bir şey bozulunca nereden kapatılacağını bilmektir. Bu proje o evi yapmak.

## 1. İhtiyaçlar: önce sorular, sonra araçlar

İyi bir platform araç seçerek değil, **iş sorularını** yazarak başlar:

| kim | soru | ne kadar taze olmalı |
|---|---|---|
| CEO | Dünkü ciro ne kadar, geçen haftaya göre nasıl? | her sabah 08:00 |
| pazarlama | Ziyaretçilerin yüzde kaçı satın alıyor (funnel)? | günlük |
| operasyon | Hangi ürünün stoku bitmek üzere? | dakikalar |
| data science | Öneri ve churn modelleri için müşteri feature'ları | günlük + bazıları anlık |

Bu tablo iki ayrı yol olduğunu hemen gösteriyor: çoğu ihtiyaç **batch** (günlük) ile çözülür, sadece stok ve fraud gibi birkaç ihtiyaç **streaming** ister. Her şeyi streaming yapmak gereksiz karmaşıklık ve maliyettir.

### Hacmi elle tahmin etmek

- Günde 6 milyon clickstream event'i, her biri yaklaşık 1 KB → günde **6 GB**, yılda yaklaşık **2,2 TB** ham veri. Parquet sıkıştırmasıyla bunun yaklaşık 5'te 1'i kalır.
- Saniyede ortalama 6.000.000 / 86.400 ≈ **69 event**. Akşam yoğunluğu ortalamanın 5 katı olsun: ≈ **350 event/saniye**.
- Günde 120.000 sipariş, ortalama sepet 250 TL → günlük ciro **30 milyon TL**.

Bu sayılar önemli bir şey söylüyor: bu bir "big data" problemi değil. Saniyede 350 event'i tek bir Kafka partition'ı bile taşır; yine de paralel okuma ve büyüme payı için 6 partition seçilir. Günlük 6 GB'ı işlemek için dev bir cluster gerekmez. Araçları ihtiyaca göre boyutlandırmak, [FinOps](#finops) sayfasındaki faturayı baştan küçük tutar.

## 2. Mimari

<!-- fig:deproarch -->

Veri **medallion** katmanlarından geçer (bkz. [Lakehouse](#lakehouse)):

- **bronze:** Kafka'dan gelen ham event'ler, hiç değiştirilmeden. Bir hata olursa her şey buradan yeniden üretilebilir.
- **silver:** temizlenmiş, tekrarları silinmiş, tipleri düzeltilmiş tablolar.
- **gold:** iş sorularına cevap veren tablolar: günlük ciro, funnel, müşteri feature'ları.

## 3. Adım adım kurulum

### Adım 1: Event'leri tanımlamak

Her event'in bir **şeması** olur ve bu şema bir sözleşmedir (data contract). Uygulama ekibi bir alanı değiştirmeden önce veri ekibine haber verir.

```json
{
  "event_id": "e-9f1c",
  "event_type": "add_to_cart",
  "event_time": "2026-12-22T19:41:07Z",
  "user_id": "u-48213",
  "session_id": "s-771",
  "product_id": "p-1204",
  "price": 349.90,
  "app_version": "5.12.0"
}
```

İki zaman alanı vardır: **event_time** (olayın telefonda olduğu an) ve Kafka'ya ulaştığı an. Raporlar her zaman event_time'a göre yapılır; bkz. [Streaming temelleri](#streaming-temel).

### Adım 2: Toplama (Kafka + CDC)

- Web ve app event'leri `clicks` topic'ine yazılır, `user_id` anahtarıyla (aynı kullanıcının event'leri sırasını korusun diye). Bkz. [Kafka](#kafka).
- Siparişler PostgreSQL'de durur. Uygulamanın veritabanına her gece ağır sorgu atmak yerine **CDC** (Debezium) ile her değişiklik `orders` topic'ine akar. Bkz. [Ingestion](#ingestion).

### Adım 3: Bronze

Bir connector, Kafka'daki event'leri birkaç dakikada bir Iceberg tablolarına yazar, `event_date`'e göre partition'lı. Bronze'da hiçbir şey silinmez ve düzeltilmez.

### Adım 4: Silver ve gold (dbt)

Silver'da en önemli iş **tekrarları silmektir**. Producer'lar ağ hatası olunca aynı event'i tekrar gönderebilir (at-least-once):

```sql
-- models/silver/stg_orders.sql
with ranked as (
  select *,
         row_number() over (partition by order_id order by ingested_at desc) as rn
  from {{ source('bronze', 'orders') }}
  where event_date >= current_date - interval '3 day'      -- geç gelenler için 3 gün geriye bak
)
select order_id, user_id, cast(total_amount as decimal(12,2)) as total_amount,
       event_time, event_date
from ranked
where rn = 1
```

Gold'da iş tabloları:

```sql
-- models/gold/fct_daily_revenue.sql
select event_date, count(*) as orders, sum(total_amount) as revenue
from {{ ref('stg_orders') }}
group by event_date
```

### Adım 5: Kalite testleri ve karantina

Testler dbt'de yazılır ve her çalışmada koşar. Bkz. [Data quality](#data-quality).

```yaml
# models/silver/schema.yml
models:
  - name: stg_orders
    columns:
      - name: order_id
        tests: [unique, not_null]
      - name: total_amount
        tests:
          - not_null
          - dbt_utils.accepted_range: {min_value: 0, max_value: 500000}
```

Bir test başarısız olunca üç seçenek var: sadece uyarmak, hatalı satırları **karantina** tablosuna ayırıp gerisiyle devam etmek ya da pipeline'ı durdurmak. Doğru seçim sorunun büyüklüğüne bağlıdır; aşağıdaki simülasyonda üçünü de deneyebilirsin.

### Adım 6: Orchestration (Airflow)

```python
with DAG("daily_platform", schedule="0 2 * * *", catchup=False,
         default_args={"retries": 3, "retry_delay": timedelta(minutes=15)},
         sla_miss_callback=notify_oncall) as dag:
    wait = ExternalTaskSensor(task_id="wait_bronze", external_dag_id="bronze_ingest",
                              mode="reschedule")
    silver = BashOperator(task_id="dbt_silver", bash_command="dbt build --select silver")
    gold = BashOperator(task_id="dbt_gold", bash_command="dbt build --select gold")
    refresh = PythonOperator(task_id="refresh_dashboard", python_callable=refresh_bi)
    wait >> silver >> gold >> refresh
```

İş 02:00'de başlar ve normalde 40 dakika sürer. 08:00'e kadar yaklaşık 5 saatlik pay vardır: başarısız olursa retry'lar ve on-call mühendis için zaman kalır. Bkz. [Orchestration](#orchestration).

### Adım 7: Streaming kolu

Stok uyarısı için Flink, `orders` topic'ini okuyup her ürünün son 10 dakikadaki satışını hesaplar. Stok, son 10 dakikalık satış hızıyla 1 saatten kısa sürede bitecekse operasyona alarm gider. Bkz. [Stream processing engines](#stream-engine).

**Elle örnek:** Bir ürünün stoku 180 adet. Son 10 dakikada 40 adet satılmış: dakikada 4 adet. 180 / 4 = **45 dakika** sonra stok biter; bu 60 dakikalık eşiğin altında olduğu için alarm gider.

### Adım 8: Altyapı ve deploy (Terraform + CI/CD)

Bütün altyapı kodla tanımlanır: Kafka cluster'ı, bucket'lar, warehouse, IAM rolleri. Bkz. [Terraform](#terraform).

```hcl
resource "aws_s3_bucket" "lake" {
  bucket = "shop-lake-prod"
  tags   = { team = "data", env = "prod", project = "platform" }   # FinOps için
}
```

Her pull request'te CI şunları çalıştırır: SQL lint, `dbt build` küçük bir örnek veri üzerinde, `terraform plan`. Merge sonrası CD önce staging'e, sonra production'a çıkarır. Bkz. [CI/CD](#ci-cd).

### Adım 9: Governance, maliyet ve izleme

- **Governance:** Kişisel veriler (e-posta, telefon) silver'da maskelenir; analistler sadece maskeli view'ları görür. Bkz. [Governance](#governance).
- **Maliyet:** bronze 30 günden sonra infrequent, 1 yıldan sonra archive katmanına geçer; dashboard sorguları partition'lı tablolara gider. Bkz. [FinOps](#finops).
- **İzleme:** her gold tablosu için tazelik alarmı ("08:00'de dünün verisi yoksa ara"), satır sayısı anomali alarmı, Kafka consumer lag alarmı.

## 4. Gold'dan bir örnek: funnel

Pazarlamanın funnel tablosu, clickstream'den hesaplanır. Bir günün sayıları:

| adım | oturum | bir önceki adıma göre |
|---|---|---|
| siteye giriş | 100.000 | |
| ürün sayfası görme | 60.000 | %60 |
| sepete ekleme | 12.000 | %20 |
| ödeme sayfası | 4.800 | %40 |
| satın alma | 3.000 | %62,5 |

Toplam dönüşüm oranı 3.000 / 100.000 = **%3**. En büyük kayıp ürün sayfasından sepete geçişte (%80 kayıp); pazarlama ve ürün ekibi oraya odaklanır. Bu tablo, siteye yeni bir "hızlı satın al" butonu eklendiğinde A/B testinin de temelidir (bkz. [A/B testi](#ab-testi)).

## 5. Simülasyon: bir şey bozulunca

<!-- sim:platformlab -->

Simülasyondan çıkan ders: **yanlış sayı, geç gelen sayıdan daha tehlikelidir.** Özellikle iyi haber gibi görünen yanlış sayılar (tekrarlar yüzünden %10 fazla ciro) kimse tarafından sorgulanmaz. Ama her küçük sorunda bütün pipeline'ı durdurmak da rapor alamamak demektir. Karantina, çoğu durumda dengeli çözümdür.

## 6. Problemler: nasıl fark edilir, nasıl çözülür?

**1. Uygulama ekibi şemayı habersiz değiştirdi.**
- *Nasıl fark edilir:* Yeni sürümden sonra `price` alanı boş geliyor ya da adı `unit_price` olmuş; not_null testi başarısız.
- *Çözüm:* Data contract ve schema registry; uyumsuz şemayı Kafka'ya yazmayı reddetmek; app_version'a göre hata oranını izlemek.
- *Örnek:* 5.12.0 sürümünde siparişlerin %5'inde fiyat boştu; karantina + app_version kırılımı hatanın tek sürümde olduğunu 10 dakikada gösterdi.

**2. Tekrarlanan event'ler.**
- *Nasıl fark edilir:* `order_id` için unique testi; bronze ile silver satır sayısı farkı beklenenden (%0,5) büyük.
- *Çözüm:* Silver'da `row_number()` ile dedup; producer'da idempotence.
- *Örnek:* Dedup adımı bir refactor'da kaybolmuştu; ciro %10 fazla görünüyordu.

**3. Geç gelen veri.**
- *Nasıl fark edilir:* Dünün satır sayısı bugün tekrar sayınca artıyor.
- *Çözüm:* event_time'a göre partition, her gece son 3 günü yeniden hesaplamak; raporda "son gün kesinleşmedi" notu.
- *Örnek:* Offline telefonlardaki siparişlerin %3'ü ertesi gün geliyordu; 3 günlük lookback ile rakamlar 2. gün kesinleşti.

**4. Gece işinin gecikmesi.**
- *Nasıl fark edilir:* Airflow SLA alarmı; gold tablosunun tazelik kontrolü.
- *Çözüm:* Retry, yeterli zaman payı, işi küçük adımlara bölmek, on-call nöbeti.
- *Örnek:* Kasım indirim gününde veri 4 katına çıktı ve Spark işi bellek hatası verdi; executor belleği artırıldı ve özel günler için otomatik ölçekleme eklendi.

**5. Kafka consumer lag büyüyor.**
- *Nasıl fark edilir:* Lag alarmı: tüketici yazılanın gerisinde kalıyor.
- *Çözüm:* Partition ve consumer sayısını artırmak, yavaş adımı bulmak.
- *Örnek:* Kampanya akşamı event hızı 350'den 1.500'e çıktı; consumer sayısı 2'den 6'ya çıkarılınca lag eridi.

## 7. Sık yapılan hatalar

- **Araçla başlamak.** "Kafka, Spark, Kubernetes kuralım" demeden önce hangi soruya ne kadar tazelikle cevap verileceği yazılmalı.
- **Her şeyi real-time yapmak.** Günlük cironun saniyelik güncellenmesine kimse ihtiyaç duymaz; maliyet ve hata riski artar.
- **Bronze'u atlamak.** Ham veri saklanmazsa bir hata bulunduğunda geçmişi yeniden hesaplamak imkânsız olur.
- **Testsiz pipeline.** Yanlış sayıyı ilk fark eden CEO olur.
- **Altyapıyı elle kurmak.** Bir gün aynı ortamı staging'de tekrar kurmak gerektiğinde kimse ne yapıldığını hatırlamaz.
- **Sahipsiz alarmlar.** Herkese giden bir alarm kimseye gitmez; her alarmın bir sahibi olmalı.

## Kendini test et

<details><summary>1. Günde 6 milyon event var, akşam yoğunluğu ortalamanın 5 katı. Saniyede en fazla kaç event gelir?</summary>

Ortalama: 6.000.000 / 86.400 ≈ 69 event/saniye. Yoğunlukta 5 katı: ≈ 347, yani yaklaşık 350 event/saniye. Bu, tek bir Kafka partition'ının bile kolayca taşıyabileceği bir hızdır.
</details>

<details><summary>2. Bronze'da 120.600, silver'da 120.000 sipariş var. 600'lük fark bir hata mı?</summary>

Beklenen bir durum. Producer'lar ağ hatasında aynı event'i tekrar gönderir (at-least-once); bronze bunları olduğu gibi tutar, silver'daki dedup adımı siler. Fark %0,5 civarında kaldığı sürece normaldir; birden %10'a çıkarsa dedup ya da producer'da bir sorun vardır.
</details>

<details><summary>3. Bir ürünün stoku 90 adet, son 10 dakikada 30 adet satılmış. Alarm eşiği 60 dakika. Alarm gider mi?</summary>

Satış hızı dakikada 3 adet. 90 / 3 = 30 dakika sonra stok biter. 30 dakika, 60 dakikalık eşiğin altında olduğu için alarm gider.
</details>

## Bu konu neden önemli?

Veri ambara ya da lakehouse'a ham haliyle geldikten sonra onu kullanılabilir tablolara dönüştürmek gerekir: temizlemek, birleştirmek, özetlemek. Bu iş genelde **SQL** ile yapılır. Ama yüzlerce SQL dosyası büyüdükçe şu sorular çıkar:

- Hangi sorgu hangi tablodan besleniyor? Bir tabloyu değiştirirsem neler bozulur?
- Sorgular hangi sırayla çalışmalı?
- Bu tablodaki sayılara nasıl güveneceğim? Test eden var mı?
- "Ciro" sütunu tam olarak ne anlama geliyor? Belgesi nerede?
- Bir değişikliği üretime almadan önce nasıl denerim?

Yazılım mühendisleri bu sorunları yıllar önce sürüm kontrolü, test, kod incelemesi ve otomatik dağıtım ile çözdü. **Analytics engineering**, bu alışkanlıkları SQL ile yapılan veri dönüşümlerine getirir. **dbt (data build tool)** bu işin en yaygın aracıdır.

> **Gerçek hayatta:** Bir restoranın mutfağında her yemeğin bir tarifi vardır ve tarifler birbirine dayanır: "domates sosu" birçok yemeğin içinde kullanılır. Tarifler yazılı değilse, aşçı sos tarifini değiştirdiğinde hangi yemeklerin tadının bozulacağını kimse bilemez. dbt, veri dönüşümleri için yazılı ve birbirine bağlı bir tarif defteridir: her tablo bir tariftir, hangi tarifin hangisine dayandığı bellidir ve her tarifin bir tadım kontrolü (test) vardır.

## 1. dbt nedir, ne değildir?

- dbt veriyi **taşımaz**. Ingestion başka araçların işidir (bkz. [Data ingestion](#ingestion)).
- dbt sorguları **kendisi çalıştırmaz**. SQL'i derler ve veri ambarına (Snowflake, BigQuery, Databricks, Postgres, DuckDB...) gönderir. Hesaplamayı ambar yapar.
- dbt'nin işi **ELT'deki T**'dir: ambarın içindeki veriyi SQL ile dönüştürmek, bunu düzenli, test edilmiş ve belgelenmiş şekilde yapmak.

Bir dbt projesi, bir git deposundaki SQL ve YAML dosyalarından oluşur.

## 2. Model ve ref(): bağımlılıkları dbt bulur

Bir dbt **modeli**, tek bir `SELECT` sorgusu içeren bir `.sql` dosyasıdır. Dosyanın adı, ambarda oluşacak tablonun ya da view'ın adıdır.

```sql
-- models/staging/stg_orders.sql
select
    id            as order_id,
    customer_id,
    cast(amount as numeric) / 100 as amount_tl,   -- kuruştan TL'ye
    lower(status) as status,
    created_at
from {{ source('shop', 'orders') }}
```

```sql
-- models/marts/fct_orders.sql
select o.order_id, o.customer_id, c.city, o.amount_tl, o.created_at
from {{ ref('stg_orders') }} o
join {{ ref('stg_customers') }} c using (customer_id)
where o.status != 'cancelled'
```

Buradaki iki kilit fonksiyon:

- `source('shop', 'orders')`: ham tabloya işaret eder. Kaynakların listesi bir YAML dosyasında tanımlanır.
- `ref('stg_orders')`: başka bir modele işaret eder.

dbt bütün `ref()` çağrılarını okuyarak modeller arasındaki bağımlılık grafiğini, yani **DAG**'ı (directed acyclic graph) kendisi çıkarır. Sırayı sen yazmazsın: `fct_orders`, `stg_orders`'a ref verdiği için dbt önce `stg_orders`'ı çalıştırır. Ayrıca `ref()` ortama göre doğru şemayı kullanır: geliştirme ortamında `dev_ayse.stg_orders`, üretimde `analytics.stg_orders`.

<!-- sim:dbtdag -->

**Elle hesap (simülasyondaki proje):** 8 modelin süreleri toplamı 2 + 1 + 1 + 3 + 4 + 2 + 1 + 3 = **17 dakika**. Tek thread'le hepsi sırayla çalışır: 17 dakika. 2 thread'le birbirine bağlı olmayan modeller aynı anda çalışır ve süre **12 dakikaya** iner. Bu, en uzun bağımlılık zinciridir (critical path): `stg_orders` (2) → `int_order_payments` (3) → `fct_orders` (4) → `ml_churn_features` (3) = 2 + 3 + 4 + 3 = 12. Thread sayısını 4'e çıkarmak süreyi daha fazla kısaltmaz.

## 3. Katmanlar: staging, intermediate, marts

dbt projeleri genelde üç katmanla düzenlenir. Bu, [Data warehouse](#dwh) sayfasındaki katmanlar ve [Lakehouse](#lakehouse) sayfasındaki bronze/silver/gold ile aynı fikirdir.

| katman | ne yapar | kural | örnek |
|---|---|---|---|
| staging (`stg_`) | her kaynak tablo için bir model: ad değiştirme, tip dönüşümü, basit temizlik | bir kaynağa bire bir; join yok | `stg_orders`: kuruş → TL, durumlar küçük harf |
| intermediate (`int_`) | ara hesaplamalar, birleştirmeler | sadece başka modellerin kullanması için | `int_order_payments`: siparişler ve ödemeler birleştirildi |
| marts (`fct_`, `dim_`) | kullanıcıya sunulan tablolar | iş diliyle adlandırılmış, belgelenmiş, test edilmiş | `fct_orders`, `dim_customers`, `mart_daily_revenue` |

**Neden staging?** Ham tablodaki `amount` kuruş cinsinden. Staging'de bunu bir kez TL'ye çevirirsen, sonraki 40 model hep doğru birimi kullanır. Çevirmeyi her modelde ayrı ayrı yaparsan biri mutlaka unutur.

## 4. Materialization: model ambarda nasıl duracak?

Bir modelin sonucu ambarda farklı şekillerde saklanabilir:

| materialization | ne olur | ne zaman |
|---|---|---|
| `view` | sadece sorgu saklanır; her okumada yeniden hesaplanır | hafif dönüşümler, staging modelleri |
| `table` | her çalışmada tablo baştan oluşturulur | sık okunan, orta boy tablolar |
| `incremental` | ilk seferde tablo oluşturulur; sonra sadece yeni/değişen satırlar eklenir | büyük ve sürekli büyüyen tablolar (event'ler, siparişler) |
| `ephemeral` | ambarda hiç oluşmaz; kullanan modelin içine CTE olarak gömülür | çok küçük ara adımlar |

### Incremental model

```sql
-- models/marts/fct_events.sql
{{ config(materialized='incremental', unique_key='event_id') }}

select event_id, user_id, event_type, event_time
from {{ ref('stg_events') }}
{% if is_incremental() %}
  -- sadece son çalışmadan sonraki veriyi al; 3 günlük güvenlik payı ile
  where event_time > (select max(event_time) - interval '3 days' from {{ this }})
{% endif %}
```

- İlk çalışmada `is_incremental()` yanlıştır: bütün veri işlenir.
- Sonraki çalışmalarda sadece yeni event'ler (ve 3 günlük bir geri bakış penceresi) işlenir.
- `unique_key` sayesinde geri bakış penceresinde tekrar gelen satırlar çoğalmaz; mevcut satır güncellenir (merge).

**Elle hesap.** `fct_events` tablosunda 500 milyon satır var ve günde 1 milyon satır ekleniyor.

- `table` materialization: her gece 500 milyon satır baştan işlenir.
- `incremental` (3 günlük geri bakış ile): her gece yaklaşık 3 milyon satır işlenir. Yani **yaklaşık 167 kat** daha az veri.

Bedeli: incremental modeller daha karmaşıktır. Mantık değişirse geçmişi düzeltmek için `dbt run --full-refresh` ile tablo baştan kurulmalıdır. Geri bakış penceresinden daha geç gelen veri kaçırılır (geç gelen veri konusu [ETL vs ELT](#etl-elt) sayfasında).

## 5. Test: sayılara neden güveneyim?

dbt'de testler, sonuçlarında **sorunlu satırları döndüren** sorgulardır. Test sıfır satır döndürürse geçer.

**Generic test'ler** YAML'da tek satırla tanımlanır:

```yaml
# models/marts/_marts.yml
models:
  - name: fct_orders
    columns:
      - name: order_id
        tests: [unique, not_null]
      - name: status
        tests:
          - accepted_values:
              values: ['paid', 'shipped', 'delivered', 'refunded']
      - name: customer_id
        tests:
          - relationships:
              to: ref('dim_customers')
              field: customer_id
```

Her test ne yakalar?

- `unique`: `order_id` iki kez geçiyor mu? (ör. bir join satırları çoğalttı)
- `not_null`: boş `order_id` var mı?
- `accepted_values`: `status` beklenmeyen bir değer aldı mı? (ör. kaynak sisteme yeni bir durum eklendi: `'on_hold'`)
- `relationships`: her siparişin müşterisi `dim_customers`'ta var mı? (ör. müşteri tablosu eksik yüklendi)

**Elle örnek:** `fct_orders` ile `stg_payments` arasındaki join'de bir sipariş için iki ödeme kaydı vardı (taksit). Join sonucunda o sipariş iki satır oldu ve ciro iki kez sayıldı. `unique` testi `order_id = 8812` için 2 satır döndürdü ve hatayı daha dashboard'a ulaşmadan yakaladı.

**Singular test'ler** ise `tests/` klasöründe yazılan özel SQL sorgularıdır:

```sql
-- tests/ciro_negatif_olamaz.sql
select order_date, sum(amount_tl) as ciro
from {{ ref('fct_orders') }}
group by order_date
having sum(amount_tl) < 0
```

`dbt build` komutu modelleri DAG sırasıyla çalıştırır ve her modelden hemen sonra onun testlerini çalıştırır. Bir test başarısız olursa, o modele bağlı (downstream) modeller **çalıştırılmaz**. Böylece bozuk veri yukarıya yayılmaz.

## 6. Belgeleme ve lineage

Her modelin ve sütunun açıklaması YAML'da yazılır:

```yaml
models:
  - name: fct_orders
    description: "İptal edilmemiş her sipariş için bir satır. Tutarlar TL, KDV dahil."
    columns:
      - name: amount_tl
        description: "Sipariş tutarı (TL). İadeler düşülmemiştir; net tutar için mart_net_revenue."
```

`dbt docs generate` komutu bütün modellerden, açıklamalardan ve testlerden bir web sitesi üretir. Bu sitede her tablonun **lineage** grafiği görünür: hangi kaynaklardan beslendiği ve hangi tabloları beslediği. "Bu sütunu silersem ne bozulur?" sorusunun cevabı buradadır.

## 7. Diğer önemli parçalar

- **Seeds:** küçük, elle tutulan CSV'ler (ör. şehir → bölge eşleme tablosu). `dbt seed` ile ambara yüklenir ve `ref()` ile kullanılır.
- **Snapshots:** kaynak tablodaki değişikliklerin geçmişini tutar (SCD Type 2). Müşterinin şehri değiştiğinde eski şehir de `dbt_valid_from` ve `dbt_valid_to` sütunlarıyla saklanır. SCD konusu [Dimensional modeling](#boyutsal-model) sayfasında.
- **Macros ve Jinja:** tekrar eden SQL parçalarını fonksiyon gibi yazmak. Örnek: `{{ kurus_to_tl('amount') }}`.
- **Packages:** başkalarının yazdığı hazır macro ve testler. Örneğin `dbt_utils` ve `dbt_expectations`.
- **Semantic layer:** "ciro", "aktif müşteri" gibi metrikleri bir kez tanımlayıp bütün BI araçlarında aynı şekilde kullanmak.

## 8. Geliştirme akışı: dbt ile yazılım mühendisliği

1. Analist bir git branch'i açar ve kendi geliştirme şemasında (`dev_ayse`) çalışır.
2. Modeli değiştirir, `dbt build --select fct_orders+` ile modeli ve ondan etkilenen her şeyi kendi şemasında çalıştırıp test eder.
3. Pull request açar. Bir arkadaşı SQL'i inceler.
4. **CI** otomatik çalışır. Sadece değişen modelleri ve onların downstream'ini çalıştırır ve test eder: `dbt build --select state:modified+` (**slim CI**). 300 modelin hepsini değil, etkilenen 12 modeli çalıştırmak hem zaman hem para kazandırır.
5. Birleştirildikten sonra üretim işi (Airflow, Dagster ya da dbt Cloud) yeni kodu çalıştırır.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| dbt modelleri | feature tablolarını SQL ile üretmek (`ml_churn_features`) |
| testler | eğitim verisinde tekrar, boş değer ve beklenmeyen kategorileri model eğitilmeden yakalamak |
| incremental | her gün büyüyen event tablolarından feature hesaplamak |
| snapshots | point-in-time doğru feature'lar: "müşteri o tarihte hangi şehirdeydi?" |
| lineage | bir kaynak tablo değişince hangi modelin feature'larının etkileneceğini görmek |
| dbt Python modelleri | Snowflake/Databricks üzerinde pandas veya PySpark kodunu dbt DAG'ının içinde çalıştırmak |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Join yüzünden satırların çoğalması (fan-out).**
- *Tespit:* `unique` testi başarısız; toplamlar beklenenden büyük.
- *Çözüm:* join'den önce "bir-çok" tarafı grupla; mart'larda birincil anahtara her zaman `unique` ve `not_null` testi koy.
- *Örnek:* taksitli ödemelerde her sipariş birden fazla ödeme satırıyla eşleşti ve ciro %14 fazla göründü.

**2. Incremental modelin geç gelen veriyi kaçırması.**
- *Tespit:* incremental tablonun eski günleri, full refresh sonrası değerlerden düşük.
- *Çözüm:* geri bakış penceresi ekle (`max(event_time) - interval 'N days'`), `unique_key` ile merge yap; düzenli aralıklarla (ör. haftada bir) full refresh.
- *Örnek:* mobil event'lerin %2'si 1 günden geç geliyordu; 3 günlük pencere ile kayıp %0,05'e indi.

**3. Çok uzun süren `dbt run`.**
- *Tespit:* gece işi her gün biraz daha uzun sürüyor; birkaç model sürenin çoğunu alıyor.
- *Çözüm:* `run_results.json`'dan en yavaş modelleri bul; büyük tabloları incremental yap; ağır view'ları table'a çevir; thread sayısını artır (critical path'e kadar).
- *Örnek:* 6 katman boyunca view olarak tanımlanmış bir zincir, en üstteki tablo her okunduğunda 6 sorguyu birden çalıştırıyordu. Ortadaki iki model table yapılınca süre 40 dakikadan 9 dakikaya indi.

**4. Kaynak değişince sessizce bozulan modeller.**
- *Tespit:* bir sütun aniden NULL; `accepted_values` testi yeni bir değer yakaladı.
- *Çözüm:* kaynaklara da test yaz; `source freshness` ile kaynak verinin ne kadar eski olduğunu kontrol et; data contract (bkz. [Data ingestion](#ingestion)).
- *Örnek:* `dbt source freshness`, siparişler tablosunun 26 saattir güncellenmediğini gösterdi; ingestion işi durmuştu.

**5. "Spagetti" DAG.**
- *Tespit:* mart modelleri doğrudan `source()` kullanıyor, modeller birbirine çapraz bağlanmış, aynı mantık 5 yerde tekrar yazılmış.
- *Çözüm:* katman kurallarına uy: `source()` sadece staging'de; ortak mantık intermediate modellerde ya da macro'larda.
- *Örnek:* "KDV hariç tutar" hesabı 7 farklı modelde ayrı ayrı yazılmıştı; KDV oranı değişince 2 model güncellenmeyi unuttu.

## Komut satırında dbt

```bash
dbt deps                                  # paketleri yükle
dbt build                                 # bütün modelleri çalıştır + test et (DAG sırasıyla)
dbt build --select fct_orders+            # fct_orders ve ondan etkilenen her şey
dbt build --select +fct_orders            # fct_orders ve beslendiği her şey
dbt test --select stg_orders              # sadece testler
dbt run --select fct_events --full-refresh   # incremental tabloyu baştan kur
dbt source freshness                      # kaynaklar ne kadar güncel?
dbt docs generate && dbt docs serve       # belge sitesi ve lineage
```

**Python'dan dbt çalıştırmak (ör. bir Airflow görevi içinde):**

```python
from dbt.cli.main import dbtRunner

sonuc = dbtRunner().invoke(["build", "--select", "tag:gunluk", "--threads", "4"])
if not sonuc.success:
    raise RuntimeError("dbt build başarısız oldu")
for r in sonuc.result:
    print(r.node.name, r.status, round(r.execution_time, 1), "sn")
```

## Sık yapılan hatalar

- **Tablo adlarını elle yazmak.** `from analytics.stg_orders` yerine her zaman `{{ ref('stg_orders') }}`; yoksa DAG ve ortamlar bozulur.
- **Test yazmamak ya da sadece birkaç test yazmak.** En azından her mart'ın birincil anahtarı `unique` + `not_null` olmalı.
- **Her şeyi `table` yapmak.** Gereksiz maliyet. Staging için genelde `view` yeterli.
- **Her şeyi `view` yapmak.** Uzun view zincirleri her okumada baştan hesaplanır ve yavaşlar.
- **Belgelemeyi sona bırakmak.** Açıklaması olmayan bir mart'ı kimse güvenle kullanamaz.

## Kendini test et

<details><summary><b>1. Bir projede A (3 dk) → B (5 dk) → D (2 dk) ve A → C (4 dk) → D zincirleri var. D, hem B'ye hem C'ye bağlı. 1 thread ve 2 thread ile toplam süre nedir?</b></summary>

1 thread: 3 + 5 + 4 + 2 = **14 dakika**. 2 thread: A (0–3), sonra B (3–8) ve C (3–7) aynı anda, D en yavaşını bekler: 8–10. Toplam **10 dakika**. Critical path A → B → D = 3 + 5 + 2 = 10.
</details>

<details><summary><b>2. 2 milyar satırlık bir tabloya günde 4 milyon satır ekleniyor. Incremental model 2 günlük geri bakış penceresi kullanıyor. Full rebuild'e göre her gece yaklaşık kaç kat az satır işlenir?</b></summary>

Incremental: 2 × 4 milyon = 8 milyon satır. Full: 2 milyar. 2.000 / 8 = **250 kat** daha az.
</details>

<details><summary><b>3. `fct_orders` üzerinde `relationships` testi başarısız oldu: 1.240 siparişin müşterisi `dim_customers`'ta yok. Olası iki neden nedir?</b></summary>

(1) Müşteri tablosu eksik ya da geç yüklendi; siparişler yeni müşterilerden geliyor ama müşteri kaydı henüz ambarda değil. (2) Anahtarlar uyuşmuyor: ör. bir tarafta `customer_id` metin ve başında sıfır var (`"00123"`), diğer tarafta sayı (`123`). Kontrol için o 1.240 siparişin müşteri id'lerine ve müşteri tablosunun son yüklenme zamanına bakılır.
</details>

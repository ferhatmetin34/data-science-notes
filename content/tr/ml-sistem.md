# ML system architecture: feature store, batch vs online serving, vector databases

Bir notebook'ta iyi çalışan bir model ile her gün milyonlarca isteğe cevap veren bir ML sistemi arasında büyük bir fark vardır. Gerçek bir sistemde model kodu küçük bir parçadır; etrafında veriyi toplayan, feature'ları hesaplayan, modeli eğiten, canlıya çıkaran ve izleyen bir sürü bileşen vardır. Bu sayfa bu bileşenlerin nasıl bir araya geldiğini anlatıyor. Data engineering bölümlerinde öğrendiğin her şey (Kafka, data lake, Spark, Airflow, dbt) burada data science ile buluşur.

> **Gerçek hayatta:** Bir kredi kartı fraud sistemi düşün. Müşterinin son 30 gündeki ortalama harcaması her gece hesaplanır (batch). Son 5 dakikada kaç işlem yaptığı anlık hesaplanır (streaming). Kart kasada çekildiğinde model bu iki bilgiyi birleştirip 100 milisaniyeden kısa sürede "onayla", "reddet" ya da "SMS ile doğrula" der. Kasadaki kişi bunu fark etmez bile.

## 1. İki ayrı pipeline: training ve inference

Her ML sisteminde iki ana yol vardır:

| | training pipeline | inference (serving) pipeline |
|---|---|---|
| ne yapar | geçmiş veriden model üretir | modeli yeni veriye uygular |
| ne sıklıkla | günlük, haftalık ya da drift olunca | her istek ya da her batch |
| girdi | geçmiş feature'lar + etiketler | şu anki feature'lar (etiket yok) |
| çıktı | model dosyası, metrikler (registry'ye) | tahmin |
| öncelik | doğruluk, tekrarlanabilirlik | gecikme, erişilebilirlik, maliyet |

İki yolun **aynı feature tanımlarını** kullanması gerekir. Kullanmazsa aşağıda anlatılan training-serving skew ortaya çıkar.

## 2. Batch, online ve streaming inference

Tahminin ne zaman ve nasıl üretildiğine göre üç yol vardır:

| tür | nasıl | gecikme | örnek |
|---|---|---|---|
| **batch** | gece bütün müşteriler için tahmin hesaplanır, bir tabloya yazılır | saatler | churn skoru, ertesi günün e-posta kampanyası |
| **online (real-time)** | istek gelince model çalışır, cevap hemen döner | milisaniyeler | fraud, arama sıralaması, fiyat teklifi |
| **streaming** | event akışı üzerinde sürekli tahmin | saniyeler | sensör arızası, canlı anomali alarmı |

Seçim için basit soru: **"Tahmine ne zaman ihtiyacım var ve girdiler ne zaman belli oluyor?"** Churn skoru yarın sabah lazımsa batch yeterlidir ve çok daha ucuzdur. Kart işleminin tutarı ancak işlem anında belli olduğu için fraud tahmini online olmak zorundadır.

**Elle örnek (maliyet):** 2 milyon müşterinin churn skoru batch ile gece 20 dakikalık bir Spark işiyle hesaplanır. Aynı skorları online bir API ile vermek için 7/24 açık makineler gerekir; ama müşteri sayfaları günde sadece 50.000 kez açılıyorsa her gün skorların %97,5'i hiç istenmez. Burada batch hem ucuz hem basittir. Tersine, fraud için batch işe yaramaz çünkü işlem tutarı ve yeri önceden bilinmez.

## 3. Gecikme bütçesi

Online bir sistemde toplam süre bir **bütçedir**; her bileşen bundan pay alır. Fraud örneğinde bütçe 100 ms olsun:

| adım | süre |
|---|---|
| ağ + API gateway | 20 ms |
| online store'dan feature okuma | 4 ms |
| istek anında hesaplanan feature'lar (tutar / ortalama gibi) | 8 ms |
| model çalıştırma (gradient boosting) | 12 ms |
| kurallar + log | 6 ms |
| **toplam** | **50 ms** |

Bütçe aşılırsa ne olur? Banka işlemi bekletemez; ya varsayılan bir kuralla onaylar (fraud kaçar) ya da reddeder (müşteri kızar). Bu yüzden offline'da biraz daha iyi skor veren ama 10 kat yavaş bir model, canlıda daha kötü bir seçimdir.

<!-- sim:fraudarch -->

## 4. Training-serving skew

**Training-serving skew**, modelin eğitimde gördüğü veriyle canlıda gördüğü verinin farklı olmasıdır. Model kendi başına hatasızdır ama yanlış girdi aldığı için yanlış karar verir. En sık üç sebebi:

1. **Farklı kod:** Eğitimde feature SQL ile, canlıda Java ile ayrı ayrı yazılmıştır ve küçük bir fark vardır.
2. **Farklı veri:** Eğitimde feature'lar temizlenmiş tablodan, canlıda ham event'ten gelir.
3. **Zaman sızıntısı:** Eğitimde feature, tahmin anından sonra öğrenilen bilgiyi içerir.

**Elle örnek (farklı kod):** "Son 30 günlük ortalama harcama" feature'ı:

- Eğitimde SQL: `AVG(amount)` bugünkü işlemi de içeriyor. Müşterinin son 30 gündeki 9 işlemi toplam 900 TL, bugünkü işlem 3.100 TL. Ortalama (900 + 3.100) / 10 = **400 TL**.
- Canlıda Java kodu bugünkü işlemi hariç tutuyor: 900 / 9 = **100 TL**.

Model eğitimde "işlem / ortalama" oranını 3.100 / 400 ≈ 7,8 olarak görmeye alışmıştır. Canlıda aynı işlem için oran 3.100 / 100 = 31 olur. Model bu kadar büyük oranları eğitimde neredeyse hiç görmediği için normal müşterileri de fraud diye işaretlemeye başlar.

- *Nasıl fark edilir:* Canlıda loglanan feature değerlerini, aynı müşteriler için offline hesaplanan değerlerle karşılaştır. Birebir aynı olmalılar.
- *Çözüm:* Feature tanımını **tek yerde** yazmak ve hem eğitimde hem servis ederken aynı kodu çalıştırmak. Feature store'lar tam olarak bunu sağlar.

### Point-in-time correctness

Eğitim verisi hazırlanırken her etiketli satıra, **olay anındaki** feature değeri yazılmalıdır, bugünkü değeri değil. Bu, [Data leakage](#leakage) sayfasındaki sızıntının üretim sistemlerindeki hâlidir.

<!-- fig:pitjoin -->

## 5. Feature store

**Feature store**, feature'ları bir kez tanımlayıp hem eğitimde hem canlıda aynı şekilde kullanmayı sağlayan sistemdir. Üç parçası vardır:

| parça | ne tutar | ne için | örnek teknoloji |
|---|---|---|---|
| **registry** | feature tanımları, sahibi, açıklaması | keşif, tekrar kullanım | Feast, Tecton, Databricks, Vertex AI |
| **offline store** | bütün geçmiş değerler, zaman damgasıyla | eğitim, point-in-time join | Parquet, BigQuery, Snowflake |
| **online store** | her anahtar için en güncel değer | canlı tahmin, milisaniyelik okuma | Redis, DynamoDB, Cassandra |

Akış şöyledir: batch ve stream işleri feature'ları hesaplar, sonucu **hem** offline store'a (geçmiş için) **hem** online store'a (canlı için) yazar. Böylece eğitim ve servis aynı hesaplamadan beslenir.

> **Gerçek hayatta:** Bir restoranın merkezi mutfağı gibi. Soslar bir kez, tek tarifle hazırlanır (feature tanımı); bir kısmı soğuk hava deposunda tarihli kaplarda saklanır (offline store), bir kısmı servis tezgâhında hemen kullanıma hazır bekler (online store). Her aşçı kendi sosunu ayrı yaparsa aynı yemek her masada farklı tadar (skew).

Feature store her zaman gerekli değildir. Tek bir model, tek bir ekip ve sadece batch tahmin varsa, iyi düzenlenmiş dbt tabloları yeterlidir. Birden fazla model aynı feature'ları kullanıyorsa ve online tahmin varsa, feature store kendini çabuk amorti eder.

## 6. Model registry ve modelin yolculuğu

Eğitilen model doğrudan canlıya kopyalanmaz. Önce **model registry**'ye kaydedilir: versiyon numarası, metrikler, eğitildiği veri ve kod versiyonu. Sonra aşamalardan geçer: `staging` (test ortamında denenir) → `production` (canlıya çıkar) → `archived`. Canlıda bir sorun çıkarsa bir önceki versiyona dönmek tek adımdır. Ayrıntılar [MLOps](#mlops) ve [Deployment](#deployment) sayfalarında.

## 7. Vector database ve RAG mimarisi

LLM uygulamalarında feature store'un yerini çoğu zaman **vector database** alır. Belgeler parçalara bölünür, her parça bir **embedding** modeliyle sayı vektörüne çevrilir ve vector database'e yazılır. Soru geldiğinde soru da vektöre çevrilir ve ona en yakın parçalar bulunup LLM'e verilir. Aramanın nasıl hızlandırıldığı (IVF, HNSW) [RAG](#rag) sayfasında anlatılıyor; burada sistem tarafına bakıyoruz.

**Embedding pipeline'ı** bir veri pipeline'ıdır ve aynı kurallara uyar:

| adım | dikkat edilecek |
|---|---|
| belgeleri toplamak | kaynak değişince (CDC) sadece değişen belgeyi yeniden işlemek |
| parçalara bölmek (chunking) | parça boyutu ve örtüşme ayarı sonucu doğrudan etkiler |
| embedding hesaplamak | GPU maliyeti; aynı parçayı iki kez hesaplamamak için hash ile cache |
| vector DB'ye yazmak (upsert) | metadata (belge id, tarih, erişim yetkisi) ile birlikte |
| sorgu anında | önce metadata filtresi (sadece kullanıcının görebileceği belgeler), sonra benzerlik araması |

**Elle örnek (yeniden embedding maliyeti):** 2 milyon parça var, her parça ortalama 300 token. Embedding modeli değişirse **bütün** vektörlerin yeniden hesaplanması gerekir, çünkü farklı modellerin vektörleri birbiriyle karşılaştırılamaz. 2.000.000 × 300 = 600 milyon token. 1 milyon token başına 0,02 dolarlık bir model için bu yaklaşık 12 dolardır; ama kendi GPU'nda saniyede 2.000 parça işleyen bir model için 1.000 saniye, yani yaklaşık 17 dakika sürer. Asıl zor olan maliyet değil, geçiş sırasında eski ve yeni indeksi birlikte tutup sonra tek seferde geçmektir (blue-green index).

Vector database seçenekleri: pgvector (PostgreSQL eklentisi), Elasticsearch / OpenSearch, Qdrant, Weaviate, Milvus, Pinecone. Birkaç milyon vektöre kadar pgvector çoğu zaman yeterlidir ve ayrı bir sistem işletmek gerekmez.

## 8. Uçtan uca: hangi parça nereden geliyor?

| bileşen | bu sitedeki sayfası |
|---|---|
| event toplama | [Kafka](#kafka), [Ingestion](#ingestion) |
| ham veri ve geçmiş | [Data lake](#data-lake), [Lakehouse](#lakehouse) |
| batch feature hesabı | [Spark](#spark), [dbt](#dbt), [Orchestration](#orchestration) |
| stream feature hesabı | [Stream processing engines](#stream-engine) |
| veri kalitesi | [Data quality](#data-quality) |
| model servisi | [Docker](#docker), [Kubernetes](#kubernetes), [Deployment](#deployment) |
| izleme | [Model monitoring](#izleme) |

## 9. Problemler: nasıl fark edilir, nasıl çözülür?

**1. Offline harika, canlıda kötü.**
- *Nasıl fark edilir:* Offline AUC 0,95, canlıda ilk haftanın AUC'si 0,70.
- *Çözüm:* Önce training-serving skew ve point-in-time sızıntısı aranır: canlıda loglanan feature'lar offline değerlerle karşılaştırılır.
- *Örnek:* Yukarıdaki "son 7 gündeki chargeback" feature'ı eğitimde en son değerle doldurulmuştu; point-in-time join ile düzeltilince offline AUC 0,82'ye düştü ama canlıyla tutarlı hâle geldi.

**2. Gecikme bütçesi aşılıyor.**
- *Nasıl fark edilir:* p99 gecikme (en yavaş %1'lik istekler) bütçenin üstünde; ortalama değil p99 izlenir.
- *Çözüm:* Feature'ları önceden online store'a yazmak, modeli küçültmek, ağır modeli sadece şüpheli işlemlerde çalıştırmak (iki aşamalı sistem).
- *Örnek:* Ortalama 45 ms, ama p99 180 ms idi; sebebi bazı müşterilerin 10.000'den fazla işleminin istek anında toplanmasıydı. Bu feature stream job'a taşındı.

**3. Bayat (stale) feature'lar.**
- *Nasıl fark edilir:* Online store'daki değerin zaman damgası beklenenden eski; batch işi başarısız olmuş.
- *Çözüm:* Her feature için bir tazelik sınırı (ör. 26 saat) ve aşılınca alarm; fallback değer.
- *Örnek:* Gece işi 3 gün boyunca sessizce başarısız olmuştu; model 3 gün eski ortalamalarla çalıştı. Tazelik alarmı eklendi.

**4. Online ve offline değerlerin uyuşmaması.**
- *Nasıl fark edilir:* Aynı müşteri, aynı an için iki store'dan okunan değerler farklı.
- *Çözüm:* İki store'u aynı işten beslemek, düzenli tutarlılık kontrolü.
- *Örnek:* Online store'a stream job'dan, offline store'a ayrı bir batch işinden yazılıyordu; saat dilimi farkı yüzünden günler kaymıştı.

**5. Vector DB'de yetkisiz belge dönmesi.**
- *Nasıl fark edilir:* Kullanıcıya göremeyeceği bir belgenin parçası cevap olarak geliyor.
- *Çözüm:* Her parçaya erişim metadata'sı yazmak ve aramadan önce filtrelemek; LLM'e "gösterme" demeye güvenmemek.
- *Örnek:* İK belgeleri ortak indekse girmişti; `department` filtresi eklendi.

## 10. Python ile

Pandas ile point-in-time join (`merge_asof`) ve basit bir skew kontrolü:

```python
import pandas as pd

features = pd.DataFrame({
    "customer_id": [42, 42, 42],
    "ts": pd.to_datetime(["2026-03-01", "2026-03-10", "2026-03-20"]),
    "chargebacks_7d": [0, 1, 3],
})
labels = pd.DataFrame({
    "customer_id": [42, 42, 42],
    "ts": pd.to_datetime(["2026-03-05", "2026-03-12", "2026-03-22"]),
    "is_fraud": [0, 1, 1],
})

# her etiket için, o andan ÖNCEKİ en son feature değeri
train = pd.merge_asof(labels.sort_values("ts"), features.sort_values("ts"),
                      on="ts", by="customer_id", direction="backward")
print(train[["ts", "is_fraud", "chargebacks_7d"]])
#           ts  is_fraud  chargebacks_7d
# 0 2026-03-05         0               0
# 1 2026-03-12         1               1
# 2 2026-03-22         1               3

def skew_report(online_log: pd.DataFrame, offline: pd.DataFrame, key, cols, tol=1e-6):
    m = online_log.merge(offline, on=key, suffixes=("_on", "_off"))
    return {c: float(((m[c + "_on"] - m[c + "_off"]).abs() > tol).mean()) for c in cols}
```

Feast ile aynı fikir: feature tanımı bir kez yazılır, eğitimde `get_historical_features`, canlıda `get_online_features` çağrılır.

```python
from feast import FeatureStore

store = FeatureStore(repo_path=".")
train_df = store.get_historical_features(           # point-in-time join'i Feast yapar
    entity_df=labels.rename(columns={"ts": "event_timestamp"}),
    features=["customer_stats:avg_amount_30d", "customer_stats:chargebacks_7d"],
).to_df()

online = store.get_online_features(                 # canlı istek, milisaniyeler
    features=["customer_stats:avg_amount_30d", "customer_stats:chargebacks_7d"],
    entity_rows=[{"customer_id": 42}],
).to_dict()
```

## 11. Sık yapılan hatalar

- **Feature'ı iki kez yazmak.** Bir kere eğitim için SQL'de, bir kere servis için uygulama kodunda. Skew'in en yaygın sebebi.
- **Her şeyi online yapmak.** Yarın sabah lazım olan tahmin için 7/24 açık API kurmak gereksiz maliyettir.
- **Ortalama gecikmeye bakmak.** Kullanıcıyı en yavaş istekler kızdırır; p95 ve p99 izlenir.
- **Embedding modelini değiştirip eski vektörleri tutmak.** Farklı modellerin vektörleri aynı uzayda değildir; bütün indeks yeniden hesaplanır.
- **Feature store'u erken kurmak.** Tek model, sadece batch tahmin varsa önce düzenli tablolar ve iyi isimlendirme yeterlidir.

## Kendini test et

<details><summary>1. Müşterinin son 30 günde 4 işlemi var, toplamı 400 TL; bugünkü işlem 1.600 TL. Eğitimde ortalama bugünkü işlemi de içeriyor, canlıda içermiyor. "işlem / ortalama" oranı eğitimde ve canlıda kaç olur?</summary>

Eğitim: ortalama (400 + 1.600) / 5 = 400 TL, oran 1.600 / 400 = 4. Canlı: ortalama 400 / 4 = 100 TL, oran 1.600 / 100 = 16. Aynı işlem için model 4 kat büyük bir oran görür; bu training-serving skew'dir.
</details>

<details><summary>2. Bir e-ticaret sitesi her sabah kullanıcılara "size özel ürünler" e-postası gönderiyor. Batch mi online inference mı seçersin?</summary>

Batch. Tahmine ancak e-posta gönderilirken ihtiyaç var ve girdiler (geçmiş davranış) önceden belli. Gece bütün kullanıcılar için öneri hesaplayıp bir tabloya yazmak, 7/24 bir API çalıştırmaktan çok daha ucuz ve basittir.
</details>

<details><summary>3. Gecikme bütçesi 100 ms. Ağ 20 ms, feature okuma 4 ms, istek anı feature'ları 8 ms, kurallar 6 ms. Model en fazla kaç ms sürebilir? Ve neden ortalama değil p99'a bakılır?</summary>

100 − (20 + 4 + 8 + 6) = 62 ms. Ama bu ortalama için değil, en yavaş istekler için de geçerli olmalı: ortalama 50 ms olsa bile isteklerin %1'i 180 ms sürüyorsa her 100 müşteriden biri kasada bekletiliyor demektir. Bu yüzden bütçe p99 gecikmeyle kontrol edilir.
</details>

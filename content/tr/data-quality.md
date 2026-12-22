## Bu konu neden önemli?

"Çöp girerse çöp çıkar" (garbage in, garbage out) veri dünyasının en eski sözlerinden biridir. En iyi model, en güzel dashboard ve en hızlı pipeline bile kötü veriyle yanlış sonuç üretir. Üstelik kötü veri çoğu zaman **sessizdir**: pipeline hata vermez, tablo dolu görünür, ama içindeki sayılar yanlıştır. Sorun ancak bir yönetici "bu ciro neden geçen haftanın yarısı?" diye sorduğunda ortaya çıkar.

Bu sayfada üç soruyu cevaplıyoruz:

1. **Data quality:** "iyi veri" ne demek, nasıl ölçülür ve nasıl test edilir?
2. **Data observability:** veri sistemlerini sürekli izleyip sorunları kullanıcıdan önce nasıl fark ederiz?
3. **Data contracts:** veriyi üreten ekip ile kullanan ekip arasında "bu veri böyle olacak" sözleşmesi nasıl yapılır?

> **Gerçek hayatta:** Bir restoranın mutfağını düşün. Tedarikçiden gelen domatesler kapıda kontrol edilir: çürük mü, sayısı doğru mu, siparişle aynı mı? Çürük kasa ya geri gönderilir (fail), ya ayrı bir yere konup sonra incelenir (karantina), ya da "biraz yumuşak ama kullanılır" diye not düşülür (warn). Bu kontrolü yapmayan mutfak, sorunu ancak müşteri şikâyet edince öğrenir. Veri kalitesi testleri, veri platformunun kapıdaki kontrolüdür. Data contract ise tedarikçiyle yapılan anlaşmadır: "her sabah 08:00'e kadar, en az 20 kg, şu boyutta domates."

## 1. Veri kalitesinin boyutları

"Veri kaliteli mi?" sorusu tek bir soru değildir. Kalite birkaç ayrı **boyutta** ölçülür. Her birinin kendi örneği ve kendi testi vardır.

| boyut | soru | örnek sorun | örnek test |
|---|---|---|---|
| completeness (tamlık) | olması gereken değer var mı? | siparişlerin %8'inde `customer_id` boş | `not_null`, boş oranı < %1 |
| uniqueness (tekillik) | her şey bir kez mi var? | aynı sipariş iki kez yazılmış | `unique(order_id)` |
| validity (geçerlilik) | değer izin verilen biçimde ve aralıkta mı? | `status = 'shipd'`, `amount = -50` | `accepted_values`, aralık kontrolü |
| accuracy (doğruluk) | değer gerçeği yansıtıyor mu? | doğum tarihi 1900-01-01 (varsayılan değer), sipariş tarihi gelecekte | kaynakla karşılaştırma, mantık kuralları |
| consistency (tutarlılık) | aynı bilgi her yerde aynı mı? | CRM'de müşteri İstanbul'da, faturalamada Ankara'da | iki tablo arasında karşılaştırma, `relationships` |
| timeliness / freshness (güncellik) | veri zamanında geldi mi? | dashboard dünün değil, üç gün önceki veriyi gösteriyor | `max(updated_at)` en fazla 2 saat geride |

**Elle hesap: kalite skorları.** 1.000 satırlık bir müşteri tablosunda:

- 40 satırda `email` boş → completeness = 960 / 1.000 = **%96**.
- `customer_id` sütununda 985 farklı değer var → uniqueness = 985 / 1.000 = **%98,5**. Yani 15 satır tekrar.
- Dolu 960 e-postanın 24'ü `@` içermiyor → validity = 936 / 960 = **%97,5**.
- Tablonun son güncellemesi 6 saat önce, sözleşmedeki sınır 2 saat → freshness testi **başarısız**.

Bu sayılar tek başına "iyi" ya da "kötü" değildir. Önemli olan, her tablo için kabul edilebilir eşiği önceden belirlemektir. Pazarlama için %96 dolu e-posta yeterli olabilir; fatura için %100 dolu `customer_id` şarttır.

Eksik ve aykırı değerlerin analizde nasıl ele alınacağı için bkz. [Missing data](#eksik-veri) ve [Outlier handling](#aykiri-deger). Bu sayfa, bu sorunların **pipeline içinde otomatik olarak yakalanmasıyla** ilgilidir.

## 2. Veri kalitesi testleri

Yazılımda unit test nasıl kodu koruyorsa, veri testleri de tabloları korur. Bir test, veri üzerinde çalışan bir sorgudur: **sorunlu satır bulursa test başarısız olur.**

```sql
-- not_null testi: bu sorgu satır döndürürse test başarısız
SELECT * FROM stg_orders WHERE customer_id IS NULL;

-- unique testi
SELECT order_id, COUNT(*) FROM stg_orders GROUP BY order_id HAVING COUNT(*) > 1;
```

[dbt](#dbt)'de bu testler YAML ile birkaç satırda yazılır:

```yaml
models:
  - name: stg_orders
    columns:
      - name: order_id
        tests: [unique, not_null]
      - name: status
        tests:
          - accepted_values:
              values: ['paid', 'shipped', 'cancelled']
      - name: customer_id
        tests:
          - not_null:
              config: {severity: warn}          # sadece uyar, durdurma
          - relationships: {to: ref('dim_customers'), field: customer_id}
```

Kullanılan araçlar: **dbt tests** (SQL tabanlı, en yaygın), **Great Expectations** (Python ile "expectation"lar), **Soda** (YAML ile kontroller), ve bulut platformlarının kendi kalite özellikleri.

### Test nereye konur?

- **Kaynakta / ingestion sonrası:** gelen veri beklenen şemada mı, boş mu? Sorunu en erken burada yakalarsın (bkz. [Data ingestion](#ingestion)).
- **Dönüşümden sonra:** join'ler satırları çoğalttı mı, toplamlar tutuyor mu?
- **Yayınlamadan önce:** kullanıcıların gördüğü tablolar için son kontrol.

**Write-audit-publish (WAP)** deseni: yeni veri önce görünmeyen bir yere yazılır (write), testler çalışır (audit), testler geçerse kullanıcıların gördüğü tabloya taşınır (publish). Böylece kötü veri hiçbir zaman kullanıcıya görünmez. [Lakehouse](#lakehouse) tablo formatlarındaki branch ve snapshot özellikleri bunu kolaylaştırır.

### Bir test başarısız olunca ne yapılır?

Üç seçenek vardır ve her tablo için bilinçli olarak seçilmelidir:

| seçenek | ne olur | ne zaman uygun |
|---|---|---|
| **fail (durdur)** | bütün batch yüklenmez, pipeline durur, alarm gider | fatura, muhasebe, regülasyon raporu: yanlış veri, eksik veriden kötüdür |
| **karantina** | kötü satırlar ayrı bir tabloya gider, sağlam satırlar devam eder | olay (event) verisi, siparişler: az sayıda kötü satır tüm akışı durdurmamalı |
| **warn (uyar)** | her şey yüklenir, sadece uyarı gider | düşük riskli alanlar, yeni eklenen ve eşiği henüz belli olmayan testler |

**Karantina tablosu** genelde orijinal satırı, hangi testten kaldığını ve zamanı saklar:

| order_id | customer_id | amount | failed_test | loaded_at |
|---|---|---|---|---|
| 1004 | NULL | 310 | not_null(customer_id) | 2026-12-22 02:10 |
| 1009 | C30 | 75 | accepted_values(status) | 2026-12-22 02:10 |

Karantinaya düşen satırlar biri tarafından düzenli olarak incelenmelidir; yoksa karantina tablosu bir "veri mezarlığına" dönüşür. Karantina oranı da izlenir: normalde %0,1 olan oran bir gün %15'e çıkarsa kaynakta büyük bir sorun vardır.

Aşağıdaki simülasyonda testleri aç-kapa ve üç seçeneği karşılaştır.

<!-- sim:dqlab -->

## 3. Data observability: veriyi sürekli izlemek

Testler "bildiğin" sorunları yakalar: `status` alanının alabileceği değerleri biliyorsun ve test yazıyorsun. Ama yüzlerce tabloda her sorunu önceden tahmin edemezsin. **Data observability**, veri sistemlerini uygulamaların izlendiği gibi sürekli izleyip **beklenmedik** değişiklikleri yakalamaktır. Genelde beş başlıkta toplanır:

| başlık | ne izlenir | örnek |
|---|---|---|
| freshness | tablo en son ne zaman güncellendi? | her saat güncellenen tablo 5 saattir değişmedi |
| volume | kaç satır geldi? | her gün ~10.000 satır gelirken bugün 6.100 geldi |
| schema | sütunlar değişti mi? | kaynak ekip `price` sütununu `unit_price` yaptı |
| distribution | değerlerin dağılımı değişti mi? | `country` sütununda NULL oranı %1'den %30'a çıktı |
| lineage | bu tablo neye bağlı, neyi besliyor? | bozulan tablo 14 dashboard'u ve 2 modeli besliyor |

**Elle hesap: volume anomaly.** Son 7 günün satır sayıları: 10.200, 9.800, 10.100, 9.900, 10.300, 9.700, 10.000.

- Ortalama: toplam 70.000 / 7 = **10.000**.
- Ortalamadan sapmalar: +200, −200, +100, −100, +300, −300, 0. Karelerinin toplamı 280.000. Örnek standart sapması $\sqrt{280.000 / 6} \approx$ **216**.
- Normal band (ortalama ± 3 standart sapma): 10.000 ± 648 → **9.352 – 10.648**.
- Bugün 6.100 satır geldi: z = (6.100 − 10.000) / 216 ≈ **−18**. Bandın çok dışında, alarm.

Pipeline bu gün hiç hata vermedi; sadece bir kaynak verinin bir kısmını göndermeyi bıraktı. Bu sorunu bir test değil, izleme yakaladı. Gerçek sistemlerde haftanın günü etkisi de hesaba katılır (pazar günü sipariş az gelir), yani ortalama "son 4 pazartesi" gibi benzer günlerden hesaplanır.

<!-- fig:rowband -->

**Lineage** neden önemli? Bir tabloda sorun bulunduğunda iki soru sorulur: "sorun nereden geldi?" (upstream) ve "kimler etkilendi?" (downstream). Lineage grafiği olmadan bu soruların cevabını bulmak saatler sürer. dbt'nin DAG'ı ve OpenLineage gibi standartlar bu bilgiyi otomatik toplar.

Dağılım değişikliğinin ML modellerine etkisi ve PSI ile ölçülmesi için bkz. [Testing, monitoring ve drift](#izleme).

## 4. Data contracts: üreten ile kullanan arasında sözleşme

Veri ambarındaki tabloların çoğu, aslında başka bir ekibin uygulama veritabanından gelir. Uygulama ekibi bir gün `price` sütununu kuruştan liraya çevirir ya da bir sütunu siler. Kendi uygulamaları sorunsuz çalışır, ama analitik pipeline'lar ve ML modelleri sessizce bozulur. Sorunun kökü şudur: **veriyi üreten ekip, kimin bu veriye bağlı olduğunu bilmez.**

**Data contract**, veriyi üreten (producer) ile kullanan (consumer) arasında yazılı, makinenin okuyabileceği bir anlaşmadır. Genelde şunları içerir:

- **Şema:** sütunlar, tipler, hangilerinin boş olamayacağı.
- **Anlam:** `amount` KDV dahil mi, hangi para biriminde? `created_at` hangi saat diliminde?
- **Kalite kuralları:** `order_id` tekil, `status` şu değerlerden biri.
- **SLA:** veri her gün en geç 06:00'da hazır; gecikme en fazla 2 saat.
- **Sahip:** sorun olduğunda kime ulaşılır?
- **Sürüm:** sözleşme değiştiğinde yeni sürüm numarası.

```yaml
# orders.contract.yaml
dataset: orders
owner: checkout-team
version: 2.1.0
sla: {freshness: 2h}
schema:
  - {name: order_id,   type: bigint,        required: true, unique: true}
  - {name: amount,     type: decimal(12,2), required: true, description: "TL, KDV dahil"}
  - {name: status,     type: string,        enum: [paid, shipped, cancelled]}
  - {name: created_at, type: timestamp,     description: "UTC"}
```

### Breaking ve non-breaking değişiklik

| değişiklik | tür | neden |
|---|---|---|
| yeni bir sütun eklemek | non-breaking | eski sorgular çalışmaya devam eder |
| bir sütunu silmek ya da adını değiştirmek | **breaking** | o sütunu okuyan her sorgu hata verir |
| tipi değiştirmek (`int` → `string`) | **breaking** | hesaplamalar bozulur |
| anlamı değiştirmek (kuruş → lira) | **breaking**, ve en tehlikelisi | hiçbir şey hata vermez, sayılar sessizce 100 kat değişir |
| `status`'a yeni bir değer eklemek | genelde breaking | `accepted_values` testleri ve `CASE` ifadeleri bozulur |

**Sözleşme nasıl uygulanır?** En etkili yol, kontrolü producer'ın CI sürecine koymaktır: uygulama ekibi bir şema değişikliği içeren kod gönderdiğinde, otomatik bir kontrol bunu sözleşmeyle karşılaştırır. Breaking bir değişiklikse merge engellenir; ekip ya yeni bir sözleşme sürümü açar ve consumer'larla bir geçiş planı yapar, ya da değişikliği geri uyumlu hale getirir (eski sütunu bir süre koruyup yenisini yanına eklemek gibi).

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| completeness ve validity testleri | eğitim verisinde boş ya da imkânsız değerlerin modele girmesini önlemek |
| uniqueness | aynı müşterinin hem train hem test setinde olması (data leakage) |
| freshness | feature store'daki feature'ların bayat kalmaması |
| volume anomaly | bir kaynağın kesilmesi yüzünden model skorlarının kayması |
| distribution izleme | feature drift'i erken görmek (bkz. [izleme](#izleme)) |
| data contract | modelin kullandığı feature'ların anlamının sessizce değişmesini önlemek |
| karantina | etiket verisindeki hatalı kayıtları eğitimden ayırmak |

> **Gerçek hayatta:** Bir kredi skorlama modelinde "borç/gelir oranı" feature'ı kullanılıyor. Kaynak ekip bir gün geliri aylıktan yıllığa çevirdi. Hiçbir pipeline hata vermedi, ama oran 12 kat küçüldü ve model herkesi "düşük riskli" gördü. Bir data contract (`income: aylık, TL`) ve bir dağılım kontrolü (ortalama oran bir günde 12 kat düştü) bu sorunu ilk gün yakalardı.

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Join'in satırları çoğaltması (fan-out).**
- *Tespit:* join'den sonra satır sayısı arttı; toplam ciro gerçeğin üstünde.
- *Çözüm:* join'den önce ve sonra satır sayısını karşılaştıran test; join anahtarının diğer tabloda `unique` olduğunu test et.
- *Örnek:* `orders` 1.000 satır, `customers` tablosunda bazı müşteriler iki kez var (adres değişikliği). Join sonrası 1.087 satır ve %8,7 şişmiş ciro.

**2. Uyarı yorgunluğu (alert fatigue).**
- *Tespit:* günde onlarca alarm geliyor, ekip artık bakmıyor.
- *Çözüm:* testleri önem derecesine göre ayır (`error` / `warn`); sadece önemli tablolar için anında alarm; eşikleri gerçek veriye göre ayarla; her alarmın bir sahibi olsun.
- *Örnek:* 300 testin hepsi Slack'e yazıyordu. Kritik 20 test ayrı bir kanala alındı; diğerleri günlük özet oldu.

**3. Testlerin sadece "mutlu yolu" kontrol etmesi.**
- *Tespit:* testler hep geçiyor ama kullanıcılar hata buluyor.
- *Çözüm:* geçmişte yaşanan her veri sorunundan sonra o sorunu yakalayacak bir test ekle; iş kurallarını test et (toplam ödeme = toplam sipariş − iadeler).
- *Örnek:* iade edilen siparişler iki kez düşülüyordu; "net ciro ≥ 0" testi bunu yakaladı.

**4. Sessiz anlam değişikliği.**
- *Tespit:* şema aynı, testler geçiyor ama bir metriğin seviyesi bir günde sıçradı.
- *Çözüm:* data contract'ta anlamı yaz; dağılım izleme (ortalama, medyan, yüzdelikler) ekle.
- *Örnek:* `amount` kuruştan liraya geçti; günlük ortalama sipariş tutarı 12.000'den 120'ye düştü. Dağılım kontrolü alarm verdi.

**5. Karantinanın unutulması.**
- *Tespit:* karantina tablosunda aylar önceki binlerce satır duruyor.
- *Çözüm:* karantina için sahip ve inceleme süresi belirle; karantina oranını izle; düzeltilen satırları yeniden işleyen bir adım ekle.
- *Örnek:* ödeme sağlayıcısının yeni bir `status` değeri (`partially_refunded`) üç ay boyunca karantinaya düştü ve o siparişler raporlarda hiç görünmedi.

## Python ile

**pandas ile basit kalite kontrolleri ve karantina:**

```python
import pandas as pd

df = pd.read_parquet("orders_batch.parquet")

kurallar = {
    "not_null(customer_id)":   df["customer_id"].isna(),
    "unique(order_id)":        df["order_id"].duplicated(keep="first"),
    "accepted_values(status)": ~df["status"].isin(["paid", "shipped", "cancelled"]),
    "amount_range":            ~df["amount"].between(0, 100_000),
    "future_date":             df["created_at"] > pd.Timestamp.now(tz="UTC"),
}

kotu = pd.Series(False, index=df.index)
hata = pd.Series("", index=df.index)
for ad, maske in kurallar.items():
    hata[maske & ~kotu] = ad            # ilk yakalayan testin adı
    kotu |= maske

karantina = df[kotu].assign(failed_test=hata[kotu], loaded_at=pd.Timestamp.now(tz="UTC"))
temiz = df[~kotu]

print(f"completeness(customer_id) = {df['customer_id'].notna().mean():.1%}")
print(f"karantina oranı = {kotu.mean():.1%}")
if kotu.mean() > 0.05:                  # %5'ten fazlası kötüyse kaynakta ciddi sorun var
    raise ValueError("Karantina oranı çok yüksek, batch durduruldu")
```

**Volume anomaly kontrolü:**

```python
gecmis = [10200, 9800, 10100, 9900, 10300, 9700, 10000]
bugun = 6100
ort, ss = pd.Series(gecmis).mean(), pd.Series(gecmis).std()   # std: örnek standart sapması
z = (bugun - ort) / ss
print(f"z = {z:.1f}")                  # z = -18.1
if abs(z) > 3:
    print("Volume anomaly: alarm gönder")
```

## Sık yapılan hatalar

- **Test yazmamak, çünkü "pipeline hata vermiyor".** Kötü verinin çoğu hata vermez.
- **Her teste aynı ağırlığı vermek.** Bütün testler `error` olursa pipeline sürekli durur; hepsi `warn` olursa kimse bakmaz.
- **Sadece son tabloyu test etmek.** Sorunu kaynağa en yakın yerde yakalamak, kök nedeni bulmayı kolaylaştırır.
- **Karantinayı çöp kutusu gibi kullanmak.** Karantina incelenmek içindir.
- **Data contract'ı sadece bir belge olarak bırakmak.** CI'da otomatik kontrol edilmeyen sözleşme, kısa sürede gerçekle uyumsuz hale gelir.
- **Anlamı yazmamak.** Tip `decimal` demek, para biriminin ve KDV'nin ne olduğunu söylemez.

## Kendini test et

<details><summary><b>1. 2.000 satırlık bir tabloda `phone` sütununun 150'si boş, dolu olanların 37'si 10 haneden kısa. Completeness ve validity nedir?</b></summary>

Completeness = (2.000 − 150) / 2.000 = 1.850 / 2.000 = **%92,5**. Validity dolu değerler üzerinden hesaplanır: (1.850 − 37) / 1.850 = 1.813 / 1.850 ≈ **%98,0**.
</details>

<details><summary><b>2. Son 5 günün satır sayıları 4.000, 4.100, 3.900, 4.050, 3.950. Bugün 3.600 satır geldi. 3 standart sapma kuralına göre alarm verilir mi?</b></summary>

Ortalama = 20.000 / 5 = 4.000. Sapmalar: 0, +100, −100, +50, −50; kareler toplamı 25.000; örnek varyansı 25.000 / 4 = 6.250; standart sapma ≈ 79. Band: 4.000 ± 237 → 3.763 – 4.237. z = (3.600 − 4.000) / 79 ≈ −5,1. **Evet, alarm verilir.**
</details>

<details><summary><b>3. Ödeme ekibi `amount` sütununu kuruştan liraya çevirmek istiyor. Bu hangi tür bir değişikliktir ve nasıl yapılmalıdır?</b></summary>

**Breaking** bir değişikliktir, üstelik hiçbir sorgu hata vermeyeceği için en tehlikeli türdendir. Doğru yol: sözleşmenin yeni sürümünü açmak, yeni değeri ayrı bir sütunda (`amount_tl`) bir süre eskisiyle birlikte yayınlamak, consumer'lara geçiş için süre vermek, sonra eski sütunu kaldırmak.
</details>

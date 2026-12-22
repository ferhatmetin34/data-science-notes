## Bu konu neden önemli?

Veri ambarı düzenli ve temiz veri için harikadır, ama her veri bu kalıba sığmaz:

- Web sitesinin günde milyarlarca satırlık tıklama log'ları
- Uygulamalardan gelen, alanları sık değişen JSON event'leri
- Resimler, ses kayıtları, PDF'ler, sensör verileri
- Henüz ne işe yarayacağı bilinmeyen ama "belki bir gün lazım olur" denen veriler

Bunların hepsini veri ambarına yüklemek pahalıdır, bazılarını yüklemek ise imkânsızdır. **Data lake (veri gölü)**, her türlü veriyi **ham haliyle**, çok ucuz bir depolamada saklama fikridir. Bu depolama neredeyse her zaman **object storage**'dır: Amazon S3, Google Cloud Storage, Azure Data Lake Storage (ADLS).

Data scientist için data lake çoğu zaman eğitim verisinin, ham log'ların ve resim gibi yapısız verilerin bulunduğu yerdir. Data engineer için ise pipeline'ların hem başladığı hem bittiği yerdir.

Bu sayfada şunları göreceğiz: object storage nasıl çalışır, bir data lake nasıl düzenlenir, schema-on-read ne demek ve bir data lake neden kolayca **data swamp**'a (veri bataklığına) döner.

Dosya formatlarının (CSV, JSON, Avro, Parquet) ayrıntısı [Data formats](#veri-formatlari) sayfasında, küçük dosya sorunu ve sorgu motorları [Trino ve MPP](#trino-mpp) sayfasında anlatılır.

> **Gerçek hayatta:** Veri ambarı, her ürünün etiketlenip doğru rafa dizildiği bir süpermarkettir. Data lake ise büyük bir depodur: gelen her koli olduğu gibi içeri alınır. Depo ucuzdur ve her şeyi kabul eder. Ama kolilerin üzerine ne olduğu, nereden geldiği ve kimin sorumlu olduğu yazılmazsa, bir süre sonra kimse aradığını bulamaz. İşte o zaman depo bataklığa döner.

## 1. Object storage nasıl çalışır?

Object storage, dosyaları (**object**) bir isim (**key**) ile saklayan, neredeyse sınırsız büyüyebilen bir depolama hizmetidir.

- **Bucket:** en üstteki kap. Örneğin `sirket-lake`.
- **Key:** object'in tam adı. Örneğin `raw/siparisler/2026/12/21/part-0001.parquet`.
- **Object:** dosyanın kendisi ve ona eklenmiş birkaç bilgi (boyut, oluşturulma zamanı, içerik türü).

Bilgisayarındaki dosya sisteminden önemli farkları vardır:

**1. Gerçek klasör yoktur.** `raw/siparisler/2026/` bir klasör gibi görünür, ama aslında sadece key'in bir parçasıdır (**prefix**). Arayüzler kolaylık olsun diye klasör gibi gösterir.
- *Sonucu:* bir "klasörü" yeniden adlandırmak tek bir işlem değildir. İçinde 100.000 dosya varsa her biri tek tek kopyalanıp eskisi silinir: **200.000 işlem**. Bu yüzden data lake'te klasör adları baştan iyi seçilmelidir.

**2. Object'ler değiştirilemez.** Bir dosyanın ortasına satır ekleyemez ya da bir satırını güncelleyemezsin. Dosyanın tamamı yeniden yazılır.
- *Sonucu:* "bir müşterinin kaydını sil" gibi işlemler data lake'te zordur. Bunu çözen tablo formatlarını (Delta Lake, Iceberg) [Lakehouse](#lakehouse) sayfasında göreceğiz.

**3. Çok dayanıklıdır.** Büyük bulut sağlayıcıları her object'i birden fazla veri merkezinde kopyalar ve yıllık %99,999999999 (11 tane 9) dayanıklılık hedefler.
- *Elle hesap:* yıllık kayıp olasılığı object başına $10^{-11}$ ise, 10 milyon object saklayan bir şirket yılda ortalama $10^7 \times 10^{-11} = 10^{-4}$ object kaybeder. Yani ortalama **10.000 yılda bir** object.
- *Ama dikkat:* bu, donanım arızasına karşı korumadır. Birinin yanlışlıkla bir klasörü silmesine karşı korumaz. Bunun için **versioning** (eski sürümleri saklama) açılmalıdır.

**4. Her istek ağ üzerinden gider.** Bir dosyayı açmak, yerel diske göre çok daha uzun sürer (onlarca milisaniye). Bu yüzden çok sayıda küçük dosya okumak yavaştır.
- *Elle hesap:* 10 GB veri. 10 KB'lık dosyalar halinde 1.000.000 dosya eder; 128 MB'lık dosyalar halinde sadece **80** dosya. Her dosyayı açmak 20 ms sürüyorsa, sadece açma süresi 1.000.000 × 20 ms = **20.000 saniye** (5,5 saat) ile 80 × 20 ms = **1,6 saniye** arasındadır. Paralel okuma bu süreyi kısaltır ama fark yine çok büyük kalır.

### Depolama sınıfları ve lifecycle kuralları

Object storage'da aynı veri farklı fiyatlarla saklanabilir:

| sınıf | ne zaman | depolama fiyatı | okuma |
|---|---|---|---|
| standard | sık okunan veri | en pahalı | hızlı, ek ücret yok |
| infrequent access (seyrek erişim) | ayda bir okunan veri | yaklaşık yarısı | hızlı, okuma başına ek ücret |
| archive (arşiv) | yılda bir ya da hiç okunmayan veri | çok ucuz | saatler sürebilir, ek ücretli |

**Lifecycle kuralı**, dosyaları yaşlarına göre otomatik olarak daha ucuz sınıfa taşır ya da siler. Örneğin: "30 günden eski log'ları seyrek erişime, 180 günden eskileri arşive taşı, 7 yıldan eskileri sil." Aşağıdaki simülasyonda bunun faturaya etkisini görebilirsin.

<!-- sim:lifecyclelab -->

## 2. Data lake nasıl düzenlenir?

### Bölgeler (zones)

Bir data lake genelde birkaç bölgeye ayrılır:

- **Raw (landing):** kaynaklardan gelen veri, hiç dokunulmadan. Dosya formatı bile değiştirilmez (JSON gelirse JSON kalır).
- **Clean (standardized):** formatı düzeltilmiş (genelde Parquet), tipleri doğru, tekrarları temizlenmiş veri.
- **Curated (consumption):** belli bir amaç için hazırlanmış, birleştirilmiş ve özetlenmiş tablolar: raporlar, ML feature'ları.

Bu, veri ambarındaki staging → core → mart katmanlarının data lake'teki karşılığıdır. [Lakehouse](#lakehouse) sayfasında aynı fikri **bronze, silver, gold** adlarıyla göreceğiz.

### Klasör yapısı ve Hive-style partition

Data lake'te dosyalar genelde şöyle bir yolda durur:

```
s3://sirket-lake/clean/siparisler/yil=2026/ay=12/gun=21/part-0001.parquet
```

`yil=2026/ay=12/gun=21` kısmına **Hive-style partition** denir. Spark, Trino, Athena gibi motorlar bu yolu okuyup `yil`, `ay`, `gun` adında sütunlar varmış gibi davranır. `WHERE yil = 2026 AND ay = 12` filtresi geldiğinde sadece o klasörlerdeki dosyalar okunur (partition pruning). Bu, [Data warehouse](#dwh) sayfasında gördüğümüz maliyet kazancının data lake'teki karşılığıdır.

İyi bir klasör yapısı için birkaç kural:

- **Bölge / kaynak / tablo / partition** sırası: `clean/crm/musteriler/...`
- Küçük harf, boşluksuz, Türkçe karakter olmayan adlar: `siparisler`, `Siparişler 2026` değil.
- Partition için en sık filtrelenen sütun (genelde tarih). Çok ince bölme (saat × şehir × ürün) çok sayıda küçük dosya üretir.

### Catalog: hangi dosya hangi tablo?

Object storage sadece dosyaları bilir. "Bu klasördeki Parquet dosyaları `siparisler` tablosudur, şu sütunları vardır, şu partition'lara bölünmüştür" bilgisi ayrı bir yerde tutulur: **catalog** (metastore). Hive Metastore, AWS Glue Data Catalog, Unity Catalog ve Polaris bunlara örnektir. Spark ya da Trino bir tabloyu sorgularken önce catalog'a sorar, sonra dosyaları okur.

## 3. Schema-on-write ve schema-on-read

Veri ambarı ile data lake'in en temel farkı, şemanın **ne zaman** kontrol edildiğidir.

- **Schema-on-write (veri ambarı):** veri yazılmadan önce şemaya uyup uymadığı kontrol edilir. Uymayan kayıt reddedilir.
- **Schema-on-read (data lake):** veri olduğu gibi yazılır. Şema, veri okunurken uygulanır.

Aşağıdaki örnekte dört kayıt geliyor. İki yöntemin her kayda ne yaptığına bak.

<!-- fig:schemaread -->

| | schema-on-write | schema-on-read |
|---|---|---|
| yazma | yavaş, kontrol var | hızlı, kontrol yok |
| bozuk veri | kapıda durdurulur | içeri girer, okurken sorun çıkarır |
| şema değişikliği | tablo önce değiştirilmeli | yeni alanlar hemen saklanır |
| keşif ve esneklik | düşük | yüksek |
| güvenilirlik | yüksek | dikkat edilmezse düşük |

Hangisi daha iyi? Hiçbiri tek başına değil. Pratikte ikisi birlikte kullanılır: **raw** bölgede schema-on-read (hiçbir şey kaybolmasın), **clean** ve **curated** bölgelerde schema-on-write'a benzer sıkı kontroller (veri kalitesi testleri, şema doğrulama).

> **Gerçek hayatta:** Schema-on-write, sadece eksiksiz doldurulmuş formları kabul eden bir resmi dairedir: içerideki bütün dosyalar düzgündür, ama eksik formla gelen kişi geri gönderilir ve başvurusu kaybolur. Schema-on-read, her kağıdı kabul edip bir kutuya atan bir sekreterdir: hiçbir şey kaybolmaz, ama kutudan bir şey çıkarmak isteyen kişi her kağıdı okuyup anlamlandırmak zorundadır.

## 4. Data swamp: data lake neden bataklığa döner?

Bir data lake kurmak kolaydır: bir bucket aç ve dosyaları içine at. Zor olan, birkaç yıl sonra hâlâ kullanılabilir olmasını sağlamaktır. Şu belirtiler, data lake'in **data swamp**'a döndüğünü gösterir:

- Kimse hangi klasörde ne olduğunu, kimin yüklediğini, hâlâ güncellenip güncellenmediğini bilmiyor.
- Aynı verinin beş farklı kopyası var ve hangisinin doğru olduğu belli değil: `siparisler`, `siparisler_yeni`, `siparisler_v2_final`, `ayse_siparis_test`...
- Dosyaların şeması zamanla değişmiş ama bunu kimse not etmemiş.
- Kişisel veriler (isim, telefon, kimlik numarası) kimin erişebildiği belli olmayan klasörlerde duruyor.

**Önlemler:**

- **Catalog ve metadata:** her tablonun sahibi, açıklaması, güncellenme sıklığı yazılı olsun.
- **Klasör kuralları:** yukarıdaki bölge ve isimlendirme kurallarına uy; kişisel deneme verisini ayrı bir "sandbox" alanında tut.
- **Erişim kontrolü:** kişisel veri içeren klasörlere erişimi sınırla; erişimleri kaydet.
- **Veri kalitesi testleri:** clean bölgeye geçen her veri kontrol edilsin.
- **Lifecycle ve silme kuralları:** artık kullanılmayan veriyi arşivle ya da sil.

Bu konuların ayrıntısı [Data governance](#governance) sayfasında.

## 5. Data lake mi, veri ambarı mı?

| | data lake | veri ambarı |
|---|---|---|
| veri türü | her şey: tablo, JSON, log, resim, ses | çoğunlukla tablo |
| şema | schema-on-read | schema-on-write |
| depolama maliyeti | çok düşük | daha yüksek |
| sorgu performansı | dosya düzenine bağlı, genelde daha düşük | yüksek ve tutarlı |
| güncelleme ve silme | zor (dosyalar değiştirilemez) | kolay (`UPDATE`, `DELETE`) |
| tipik kullanıcı | data engineer, data scientist | analist, BI kullanıcısı |
| ML için | resim, metin, büyük eğitim setleri için doğal yer | tablo şeklindeki feature'lar için uygun |

Uzun süre şirketler ikisini birlikte kullandı: ham veri lake'te, temizlenmiş ve raporlamaya hazır veri ambarda. Bu, verinin iki kez saklanması ve iki sistemin senkron tutulması demektir. **Lakehouse** fikri bu ikiliği tek bir sistemde birleştirmeye çalışır; bir sonraki sayfanın konusu budur.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| object storage | eğitim verisi, model dosyaları (`model.pkl`, ağırlıklar), deney çıktıları, MLflow artifact'ları |
| raw bölge | bir feature hesaplamasında hata bulunduğunda geçmişi baştan hesaplamak |
| Hive-style partition | eğitim verisini tarih aralığıyla okumak: `spark.read.parquet(".../yil=2026/ay=1*")` |
| schema-on-read | yeni event alanlarını hemen saklamak, sonra feature olarak kullanıp kullanmamaya karar vermek |
| yapısız veri | görüntü sınıflandırma için resimler, konuşma tanıma için ses dosyaları, LLM için dokümanlar |
| lifecycle | eski model sürümlerini ve deney çıktılarını arşive taşımak |
| versioning | bir modeli eğitirken kullanılan verinin tam olarak hangi sürüm olduğunu kaydetmek |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Data swamp.**
- *Tespit:* "bu klasörde ne var?" sorusuna kimse cevap veremiyor; aynı verinin birden fazla kopyası var.
- *Çözüm:* catalog, sahiplik, isimlendirme kuralları, sandbox alanı, düzenli temizlik.
- *Örnek:* 3 yıl sonra lake'teki 2.400 klasörün 900'ünün sahibi bilinmiyordu. Sahibi olmayan ve 1 yıldır okunmayan veriler arşive taşınınca depolama faturası %35 düştü.

**2. Çok sayıda küçük dosya.**
- *Tespit:* sorgular küçük veri üzerinde bile yavaş; dosya başına ortalama boyut birkaç KB ya da MB.
- *Çözüm:* yazarken dosyaları birleştir (Spark'ta `coalesce`/`repartition`); düzenli compaction işi çalıştır; dosya boyutu hedefini 128 MB–1 GB arası tut.
- *Örnek:* her dakika küçük bir JSON dosyası yazan bir stream, günde 1.440 dosya üretiyordu. Saatlik birleştirme ile gün başına 24 Parquet dosyasına inildi.

**3. Okurken sessizce bozulan veri (schema drift).**
- *Tespit:* bir sütunun NULL oranı birden artıyor; ortalamalar beklenmedik şekilde değişiyor.
- *Çözüm:* raw → clean geçişinde şema doğrulama yap; uymayan kayıtları ayrı bir "karantina" alanına yaz ve alarm üret.
- *Örnek:* kaynak sistem fiyatı `42.5` yerine `"42,5"` (metin) göndermeye başladı. Okurken NULL oldu ve günlük ciro raporu %18 düşük çıktı.

**4. Yanlışlıkla silinen ya da üzerine yazılan veri.**
- *Tespit:* bir klasör boş; bir pipeline yanlış tarih parametresiyle çalışıp eski veriyi ezmiş.
- *Çözüm:* bucket versioning'i aç; silme yetkisini sınırla; kritik verinin başka bir hesaba ya da bölgeye kopyasını tut.
- *Örnek:* `overwrite` modunda çalışan bir iş, sadece bugünün partition'ını değil bütün tabloyu yeniden yazdı. Versioning açık olduğu için önceki sürüm geri getirildi.

**5. Kişisel verinin kontrolsüz yayılması.**
- *Tespit:* kimlik numarası, telefon gibi alanlar raw bölgeden kopyalanıp onlarca klasöre dağılmış.
- *Çözüm:* kişisel veriyi clean bölgeye geçerken maskele ya da hash'le; raw bölgeye erişimi çok az kişiyle sınırla; hassas sütunları catalog'da etiketle.
- *Örnek:* bir analist test için müşteri tablosunun tamamını herkesin erişebildiği sandbox'a kopyalamıştı.

## Python ile

**S3'e dosya yazmak ve okumak (boto3):**

```python
import boto3

s3 = boto3.client("s3")
s3.upload_file("siparisler.parquet", "sirket-lake",
               "raw/siparisler/yil=2026/ay=12/gun=21/part-0001.parquet")

# bir "klasördeki" dosyaları listelemek (aslında prefix ile filtrelemek)
cevap = s3.list_objects_v2(Bucket="sirket-lake", Prefix="raw/siparisler/yil=2026/ay=12/")
for obj in cevap.get("Contents", []):
    print(obj["Key"], obj["Size"])
```

**Partition'lı Parquet yazmak ve sadece bir partition'ı okumak (pandas + pyarrow):**

```python
import pandas as pd

df = pd.read_json("siparisler.jsonl", lines=True)
df["yil"] = df["tarih"].dt.year
df["ay"] = df["tarih"].dt.month

df.to_parquet("s3://sirket-lake/clean/siparisler/", partition_cols=["yil", "ay"])

# sadece Aralık 2026 okunur, diğer klasörlere dokunulmaz
aralik = pd.read_parquet("s3://sirket-lake/clean/siparisler/",
                         filters=[("yil", "=", 2026), ("ay", "=", 12)])
```

**Lifecycle kuralı tanımlamak:**

```python
s3.put_bucket_lifecycle_configuration(
    Bucket="sirket-lake",
    LifecycleConfiguration={"Rules": [{
        "ID": "eski-loglar",
        "Filter": {"Prefix": "raw/weblog/"},
        "Status": "Enabled",
        "Transitions": [
            {"Days": 30, "StorageClass": "STANDARD_IA"},   # seyrek erişim
            {"Days": 180, "StorageClass": "GLACIER"},      # arşiv
        ],
        "Expiration": {"Days": 2555},                      # 7 yıl sonra sil
    }]},
)
```

## Sık yapılan hatalar

- **"Önce her şeyi lake'e atalım, sonra düşünürüz."** Sahibi ve açıklaması olmayan veri birkaç ay içinde kimsenin güvenmediği veriye dönüşür.
- **Raw veriyi değiştirmek.** Raw bölge "gerçeğin kaydı"dır; dönüşümler her zaman yeni bir bölgeye yazılmalıdır.
- **Object storage'ı dosya sistemi gibi kullanmak.** Sık rename, dosyaya ekleme ve çok sayıda küçük dosya object storage'da yavaş ve pahalıdır.
- **Versioning'i kapalı bırakmak.** Bir `rm -r` ya da hatalı bir `overwrite` geri dönülmez olur.
- **Bucket'ı herkese açık yapmak.** Yanlış bir erişim ayarı yüzünden şirket verisinin internete açılması en sık görülen veri sızıntısı nedenlerinden biridir.

## Kendini test et

<details><summary><b>1. 20 GB veri 64 MB'lık dosyalarla kaç dosya eder? 50 KB'lık dosyalarla kaç dosya eder? Her dosyayı açmak 25 ms sürüyorsa açma sürelerinin toplamı nedir?</b></summary>

20.000 MB / 64 MB ≈ **313** dosya → 313 × 25 ms ≈ **7,8 saniye**. 20.000.000 KB / 50 KB = **400.000** dosya → 400.000 × 25 ms = **10.000 saniye** (yaklaşık 2,8 saat).
</details>

<details><summary><b>2. Bir "klasörde" 30.000 dosya var ve klasörün adı yanlış yazılmış. Object storage'da adı düzeltmek kaç işlem gerektirir?</b></summary>

Gerçek klasör olmadığı için her dosya yeni adla kopyalanıp eskisi silinir: 30.000 kopyalama + 30.000 silme = **60.000 işlem**.
</details>

<details><summary><b>3. Uygulama ekibi event'lere her hafta yeni alanlar ekliyor ve hangi alanların gerekli olacağı henüz belli değil. Raw bölgede schema-on-write mı, schema-on-read mi kullanmalı? Neden?</b></summary>

**Schema-on-read.** Raw bölgede hiçbir veri kaybolmamalı ve yeni alanlar hemen saklanmalı. Hangi alanların kullanılacağına sonra karar verilir. Ama clean bölgeye geçerken şema doğrulama ve kalite testleri yapılmalıdır.
</details>

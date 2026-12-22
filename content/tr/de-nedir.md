## Bu konu neden var?

Bir data scientist'e "geçen ayki müşteri kaybını tahmin eden bir model yap" dendiğini düşün. İşe başlar ve şunları fark eder:

- Siparişler bir veritabanında, uygulama tıklamaları başka bir sistemde, ödemeler bir dış şirketin API'sinde duruyor.
- Bu sistemlerin hiçbiri birbiriyle konuşmuyor.
- Aynı müşteri bir yerde "musteri_id", başka bir yerde "user_id" ile geçiyor.
- Dünkü verinin bir kısmı henüz gelmemiş.

Model yazmaya başlamadan önce haftalar bu verileri bulmak, toplamak ve temizlemekle geçer. **Data engineering**, bu işi bir kez, düzgün ve otomatik yapmaktır: veriyi kaynaklarından alıp güvenilir, zamanında ve kullanılabilir hale getiren sistemleri kurmak ve çalışır tutmak.

> **Gerçek hayatta:** Bir restoran mutfağını düşün. Tedarikçiler malzeme getirir (veri kaynakları). Malzemeler depoya ve buzdolabına yerleştirilir (storage). Aşçılar yıkar, doğrar, sos hazırlar (transformation). Garsonlar tabakları masalara götürür (serving). Şef (data scientist) yeni tarifler geliştirir. Ama mutfağın her sabah çalışır durumda olmasını, malzemenin zamanında gelmesini ve bozuk malzemenin ayıklanmasını sağlayan biri gerekir. Bu kişi data engineer'dır.

## Data lifecycle: verinin beş adımı

Verinin üretildiği andan kullanıldığı ana kadar geçtiği yola **data lifecycle** denir. Bu sayfa boyunca online bir kahve dükkânını örnek alacağız.

### 1. Generation: veri nerede doğar?

Veriyi data engineer üretmez; başka sistemler üretir. Data engineer'ın işi bu kaynakları tanımaktır.

| Kaynak | Kahve dükkânında örnek | Dikkat edilecek nokta |
|---|---|---|
| Uygulama veritabanı | Siparişler tablosu | Canlı sistemi yavaşlatmadan okumak gerekir |
| Event'ler | "Sepete ekledi", "ödeme sayfasını açtı" tıklamaları | Çok hızlı ve çok sayıda gelir |
| Dış API'ler | Ödeme şirketinden gelen ödeme bilgileri | Sorgu sınırları ve format değişiklikleri |
| Dosyalar | Tedarikçinin her hafta gönderdiği Excel fiyat listesi | Format her seferinde biraz farklı olabilir |
| IoT ve sensörler | Kavurma makinesinin sıcaklık verisi | Kesintiler ve hatalı ölçümler |

### 2. Ingestion: veriyi toplamak

Veri kaynaklarından alınıp ortak bir yere taşınır. Temel soru: **ne sıklıkla?**

- **Batch:** belli aralıklarla toplu taşımak. Örnek: her gece 02:00'de dünün tüm siparişlerini almak.
- **Streaming:** veri oluştuğu anda, sürekli taşımak. Örnek: her tıklama birkaç saniye içinde merkeze ulaşır.

**Elle hesap: veri ne kadar taze?** Siparişler her gece 02:00'de toplanıyor. Bir müşteri saat 02:05'te sipariş verirse, bu sipariş bir sonraki gece 02:00'de toplanır. Yönetici dashboard'da bu siparişi en erken ertesi gün görür: veri **en fazla 24 saat** eski olabilir. Saatte bir toplanırsa en fazla 1 saat, streaming ile birkaç saniye eski olur. Daha taze veri, genelde daha karmaşık ve daha pahalı bir sistem demektir.

### 3. Storage: veriyi saklamak

Toplanan veri bir yerde saklanır. Seçim, verinin nasıl kullanılacağına bağlıdır:

| Yer | Ne için iyi? | Kahve dükkânında |
|---|---|---|
| **Data lake** (object storage) | Her türlü ham veriyi ucuza saklamak | Tıklama event'lerinin ham JSON dosyaları |
| **Data warehouse** | Temizlenmiş, tablo halindeki veriyi hızlı sorgulamak | "Hangi ürün hangi şehirde en çok satıyor?" |
| **Operasyonel veritabanı** | Tek tek kayıtları hızlı okuyup yazmak | Uygulamanın kendi sipariş tablosu |

**Elle hesap: ne kadar yer gerekir?** Uygulamayı günde 50.000 kişi açıyor. Her kişi ortalama 30 event üretiyor ve her event yaklaşık 500 byte.

- Günlük: 50.000 × 30 × 500 = 750.000.000 byte ≈ **750 MB**
- Yıllık: 750 MB × 365 ≈ **274 GB**

Bu, bir dizüstü bilgisayarın diskine sığar. Ama kullanıcı sayısı 100 katına çıkarsa yılda yaklaşık 27 TB olur. O zaman tek makine yetmez ve dağıtık sistemler gerekir (Big data bölümü).

### 4. Transformation: veriyi kullanılır hale getirmek

Ham veri doğrudan kullanılmaz. Temizlenir, birleştirilir ve özetlenir.

**Elle çözülmüş örnek.** Ham sipariş verisi:

| order_id | musteri | urun | tutar | zaman |
|---|---|---|---|---|
| 101 | Ayşe | Filtre kahve | 120 | 2026-12-21 09:14 |
| 102 | Mehmet | Espresso çekirdeği | 250 | 2026-12-21 11:02 |
| 102 | Mehmet | Espresso çekirdeği | 250 | 2026-12-21 11:02 |
| 103 | Zeynep | Filtre kahve | −120 | 2026-12-21 15:40 |
| 104 | Ayşe | French press | 480 | 2026-12-22 08:30 |

Bu tabloda iki sorun var:

- **102 numaralı sipariş iki kez gelmiş.** Duplicate kayıt silinir.
- **103'ün tutarı negatif.** Bu bir iade. Ayrı bir iade tablosuna taşınır ya da işaretlenir.

Temizledikten sonra günlük satış tablosu:

| gun | siparis_sayisi | ciro |
|---|---|---|
| 2026-12-21 | 2 | 120 + 250 = **370** |
| 2026-12-22 | 1 | **480** |

Temizlemeseydik 21 Aralık cirosu 120 + 250 + 250 − 120 = **500** görünürdü. Yönetici yanlış bir sayıya bakarak karar verirdi.

### 5. Serving: veriyi kullananlara ulaştırmak

Dönüştürülen veri son kullanıcılara ulaşır:

- **Analitik:** yönetim dashboard'u, raporlar.
- **Makine öğrenmesi:** churn modeli için müşteri feature tablosu.
- **Reverse ETL:** model sonuçlarının operasyonel sistemlere geri gönderilmesi. Örnek: churn riski yüksek müşterilerin listesi, indirim e-postası göndermek için CRM sistemine yazılır.

<!-- sim:delife -->

## Undercurrents: her adımda geçerli olan konular

Bazı konular tek bir adıma ait değildir, lifecycle'ın tamamını etkiler:

| Konu | Ne demek? | Örnek |
|---|---|---|
| **Security** | Herkes sadece ihtiyacı olan veriyi görür (least privilege) | Pazarlama ekibi müşterinin adını görür ama kredi kartı numarasını göremez |
| **Data management** | Hangi veri nerede, ne anlama geliyor, nereden geliyor? | "Aktif müşteri" tanımı tek bir yerde yazılı; her ekip aynı tanımı kullanır |
| **DataOps** | Yazılım mühendisliğindeki test, otomasyon ve izleme alışkanlıklarını veriye uygulamak | Her gece "ciro negatif olamaz" testi çalışır; bozulursa alarm çalar |
| **Orchestration** | Adımların doğru sırada ve doğru zamanda çalışması | Günlük satış tablosu, siparişler yüklenmeden hesaplanmaz |
| **Data architecture** | Bütün parçaların nasıl bir araya geleceğinin planı | Lake mi, warehouse mı, ikisi birden mi? |
| **Software engineering** | Kodun okunabilir, test edilmiş ve versiyonlanmış olması | Pipeline kodu Git'te, değişiklikler code review'dan geçer |

## Roller: kim ne yapar?

Bu roller şirketten şirkete değişir ve sık sık birbirine karışır. Yine de genel bir tablo:

| Rol | Ana soru | Kahve dükkânında tipik bir iş | Sık kullanılan araçlar |
|---|---|---|---|
| **Data engineer** | Veri güvenilir ve zamanında akıyor mu? | Ödeme API'sinden her gece veri çeken pipeline'ı kurmak | Python, SQL, Airflow, Spark, Kafka, cloud |
| **Analytics engineer** | Veri iş birimlerinin anlayacağı tablolara dönüştü mü? | "Günlük satış" ve "aktif müşteri" tablolarını tanımlamak ve test etmek | SQL, dbt |
| **Data analyst** | Veri bize ne söylüyor? | "Hafta sonu satışlar neden düştü?" sorusunu cevaplamak | SQL, Excel, BI araçları |
| **Data scientist** | Gelecekte ne olacak, neyi değiştirirsek ne olur? | Churn modeli kurmak, A/B testi analiz etmek | Python, istatistik, ML kütüphaneleri |
| **ML engineer** | Model production'da güvenilir çalışıyor mu? | Churn modelini her gün otomatik çalıştırıp sonucunu CRM'e yazmak | Docker, MLflow, Kubernetes, cloud |
| **Data architect** | Bütün sistem nasıl tasarlanmalı? | Şirketin lake ve warehouse yapısına ve standartlarına karar vermek | Mimari diyagramlar, cloud servisleri |

> **Gerçek hayatta:** Küçük bir girişimde tek bir kişi bu rollerin hepsini üstlenebilir. Büyük bir bankada ise her rol için ayrı bir ekip vardır. "Data engineer" ilanlarının içeriği bu yüzden çok farklı olabilir. İlanda geçen araçlara bakmak, rolü anlamanın en iyi yoludur.

## Data engineer'ın günü neye benzer?

Sabah 08:30'da bir alarm geliyor: gece çalışan sipariş pipeline'ı hata vermiş. Data engineer şu adımları izler:

1. **Ne bozuldu?** Log'lara bakar: ödeme şirketi API'sindeki `amount` alanı artık sayı değil, metin olarak geliyor (`"120.00"`).
2. **Kim etkilendi?** Lineage'e bakar: günlük satış tablosu ve yönetim dashboard'u. Churn modeli bu veriyi kullanmadığı için etkilenmedi.
3. **Haber ver.** Dashboard'u kullanan ekibe "dünün rakamları öğlene kadar gecikecek" der.
4. **Düzelt.** Kodda metni sayıya çeviren bir adım ekler ve gelecekte benzer değişiklikleri yakalayacak bir şema testi yazar.
5. **Yeniden çalıştır.** Dünün verisini yeniden işler (backfill) ve sonuçları kontrol eder.

Günün geri kalanında yeni bir veri kaynağı ekler, yavaş çalışan bir sorguyu hızlandırır ya da bulut faturasını düşürmeye çalışır.

## Python'da: beş adımlı minik bir pipeline

```python
import pandas as pd, duckdb, datetime as dt, os

# 1. Generation + 2. Ingestion: kaynaktan oku (gerçekte bir API ya da veritabanı)
raw = pd.DataFrame({
    "order_id": [101, 102, 102, 103, 104],
    "musteri":  ["Ayşe", "Mehmet", "Mehmet", "Zeynep", "Ayşe"],
    "tutar":    [120, 250, 250, -120, 480],
    "zaman":    pd.to_datetime(["2026-12-21 09:14", "2026-12-21 11:02", "2026-12-21 11:02",
                                "2026-12-21 15:40", "2026-12-22 08:30"]),
})
raw["_yuklenme"] = dt.datetime.now()          # ne zaman yüklendiğini kaydet

# 3. Storage: ham veriyi değiştirmeden sakla (lake), sorgulanabilir bir yere de yaz (warehouse)
os.makedirs("lake", exist_ok=True)
raw.to_parquet("lake/orders_2026-12-22.parquet")
con = duckdb.connect("warehouse.duckdb")
con.execute("CREATE OR REPLACE TABLE raw_orders AS SELECT * FROM raw")

# 4. Transformation: temizle ve özetle
con.execute("""
CREATE OR REPLACE TABLE daily_sales AS
SELECT CAST(zaman AS DATE) AS gun, COUNT(*) AS siparis_sayisi, SUM(tutar) AS ciro
FROM (SELECT DISTINCT order_id, musteri, tutar, zaman FROM raw_orders)   -- duplicate'leri at
WHERE tutar > 0                                                           -- iadeleri ayır
GROUP BY 1 ORDER BY 1
""")

# Basit bir kalite testi (DataOps)
assert con.execute("SELECT MIN(ciro) FROM daily_sales").fetchone()[0] >= 0, "ciro negatif!"

# 5. Serving: dashboard ya da model bu tabloyu okur
print(con.execute("SELECT * FROM daily_sales").df())
#          gun  siparis_sayisi  ciro
# 0 2026-12-21               2   370
# 1 2026-12-22               1   480
```

## Problemler ve çözümleri

**1. Veri adaları (silo'lar).**
- *Tespit:* her ekip kendi Excel'ini ya da veritabanını tutuyor; aynı soruya farklı ekipler farklı cevap veriyor.
- *Çözüm:* veriyi ortak bir warehouse ya da lake'te topla; ortak tanımlar yaz.
- *Örnek:* pazarlama "geçen ay 12.000 aktif müşteri" diyor, finans "9.500" diyor. Biri "son 30 günde uygulamayı açan", diğeri "son 30 günde sipariş veren" kişiyi sayıyor.

**2. Kaynak değişince pipeline sessizce bozuluyor.**
- *Tespit:* şema testleri (sütun adları ve tipleri beklendiği gibi mi?) ve satır sayısı kontrolleri.
- *Çözüm:* kaynak ekiple data contract yap; değişiklikleri önceden haber almak için bir süreç kur.
- *Örnek:* `amount` alanı sayıdan metne dönünce toplam ciro hesabı hata verdi. Daha kötü senaryo: hata vermeden yanlış hesapladı.

**3. Veri bayat ama kimse fark etmiyor.**
- *Tespit:* her tablo için "en son ne zaman güncellendi?" (freshness) kontrolü.
- *Çözüm:* beklenen süre geçince alarm; dashboard'a "son güncelleme" bilgisi ekle.
- *Örnek:* gece job'u 3 gündür çalışmıyor ama dashboard hata vermediği için yönetici 3 gün önceki rakamlara bakıyor.

**4. Duplicate ve eksik kayıtlar.**
- *Tespit:* benzersiz olması gereken anahtarları (order_id) say; kaynak ile hedefteki satır sayılarını karşılaştır.
- *Çözüm:* pipeline'ı idempotent yap: aynı veri iki kez yüklense de sonuç değişmesin.
- *Örnek:* yukarıdaki tabloda 102 numaralı sipariş iki kez geldiği için ciro 250 TL fazla görünüyordu.

**5. Kişisel veriler yanlış yerlere yayılıyor.**
- *Tespit:* hangi tabloda kişisel veri (ad, telefon, TC kimlik no) olduğunu gösteren bir katalog.
- *Çözüm:* kişisel veriyi ingestion sırasında maskele ya da ayır; erişimi rol bazlı ver.
- *Örnek:* analist bir müşteri tablosunu kendi bilgisayarına indirip bir e-postaya ekliyor. İçinde telefon numaraları da var.

## Sık yapılan hatalar

- **Data engineering'i "sadece veri taşıma" sanmak.** Güvenilirlik, test, izleme ve maliyet de işin büyük bir parçasıdır.
- **Her şeyi streaming yapmak istemek.** Çoğu rapor için günlük ya da saatlik batch yeterlidir; streaming daha pahalı ve daha karmaşıktır.
- **Ham veriyi atmak.** Dönüşümde bir hata bulunursa ham veri olmadan geçmişi yeniden hesaplamak mümkün olmaz.
- **Tanımları yazmamak.** "Aktif müşteri", "ciro" gibi terimler yazılı ve ortak değilse her ekip farklı bir sayı üretir.

## Kendini test et

<details><summary><b>1. Bir pipeline her 6 saatte bir çalışıyor (00:00, 06:00, 12:00, 18:00). 06:01'de verilen bir sipariş dashboard'da en geç ne zaman görünür ve veri en fazla ne kadar eski olabilir?</b></summary>

Sipariş 12:00'deki çalışmada toplanır. Dashboard'da 12:00'de (artı pipeline'ın çalışma süresi) görünür. Veri en fazla yaklaşık **6 saat** eski olabilir.
</details>

<details><summary><b>2. Günde 200.000 kullanıcı, kullanıcı başına 50 event ve event başına 400 byte. Günlük ve yıllık veri hacmi yaklaşık ne kadar?</b></summary>

Günlük: 200.000 × 50 × 400 = 4.000.000.000 byte ≈ **4 GB**. Yıllık: 4 × 365 ≈ **1,46 TB**.
</details>

<details><summary><b>3. "Churn riski yüksek müşterilerin listesini CRM sistemine yazmak" lifecycle'ın hangi adımına girer ve bu işin özel adı nedir?</b></summary>

**Serving** adımına girer. Analitik sonucun operasyonel bir sisteme geri gönderilmesine **reverse ETL** denir.
</details>

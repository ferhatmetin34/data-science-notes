## Bu konu neden önemli?

Önceki sayfalarda veri ambarı, data lake ve lakehouse gibi **depolama** seçeneklerini gördük. Ama bir şirketin veri sistemi sadece nerede saklandığından ibaret değildir. Şu sorular da cevaplanmalıdır:

- Veri **ne kadar taze** olmalı? Dünkü rapor yetiyor mu, yoksa saniyeler içinde mi bilmemiz gerekiyor?
- Toplu işleme (batch) ile anlık işleme (streaming) **birlikte** nasıl yaşar?
- Veriden **kim sorumlu**? Tek bir merkezi ekip mi, yoksa her iş birimi kendi verisinden mi?
- Bütün bu parçalar hangi araçlarla bir araya gelir?

Bu sayfada bu sorulara verilen yaygın cevapları, yani **veri mimarisi desenlerini** göreceğiz: **Lambda, Kappa, data mesh, data fabric** ve **modern data stack**.

Bunlar birer ürün değil, birer **düşünme biçimi**dir. Gerçek şirketler çoğu zaman bunların karışımını kullanır. Amaç, her birinin hangi soruna cevap verdiğini ve bedelinin ne olduğunu anlamaktır.

> **Gerçek hayatta:** Bir şehrin trafik yönetimini düşün. Bazı kararlar için dünün özet verisi yeter: "Hangi kavşakta ışık süresi uzatılmalı?" Bazıları ise anında karar ister: "Şu an köprüde kaza var, trafiği yönlendir." Lambda ve Kappa bu iki ihtiyacı birlikte nasıl karşılayacağımızla ilgilidir. Data mesh ise başka bir soruya cevap verir: her ilçenin trafiğini merkezdeki tek bir ekip mi yönetmeli, yoksa her ilçe kendi trafiğinden mi sorumlu olmalı?

## 1. Lambda mimarisi

Lambda mimarisi, **doğru** sonuç ile **hızlı** sonucu aynı anda elde etmek için iki ayrı yol kurar:

- **Batch layer:** bütün veriyi düzenli aralıklarla (genelde her gece) baştan işler. Yavaştır ama doğrudur: geç gelen event'ler ve düzeltmeler hesaba katılır.
- **Speed layer:** yeni gelen event'leri anında işler. Hızlıdır ama yaklaşıktır: geç gelen event'leri kaçırabilir.
- **Serving layer:** iki sonucu birleştirir. "Dün dahil her şey batch'ten, bugün speed layer'dan."

<!-- fig:lambdakappa -->

**Elle örnek.** Kahve dükkânının dashboard'u "bu ayki toplam sipariş" sayısını gösteriyor. Bugün ayın 22'si, saat 15:00.

- Batch view: 1–21 Aralık arası, dün gece hesaplanmış, kesin sayı **10.000**.
- Real-time view: bugün 00:00'dan beri speed layer'ın saydığı **420**.
- Dashboard: 10.000 + 420 = **10.420**.

Bu gece batch işi 22 Aralık'ı da işleyecek. Speed layer'ın kaçırdığı geç gelen 8 siparişi de bulacak ve 22 Aralık için kesin sayı **428** olacak. Yarın dashboard 10.428 + (23 Aralık'ın anlık sayısı) gösterecek.

**Artısı:** hem tazelik hem doğruluk. Speed layer'da bir hata olsa bile her gece batch onu düzeltir.

**Eksisi:** **aynı iş mantığı iki kez yazılır.** "Ciro" tanımı hem Spark batch kodunda hem Flink streaming kodunda vardır. Biri değişip diğeri unutulursa iki yol farklı sayılar üretir.
- *Örnek:* iadeler batch kodunda ciro hesabından düşülmeye başlandı ama streaming kodu güncellenmedi. Dashboard her gün öğleden sonra ciroyu %2 fazla gösterdi ve gece birden düşürdü. Kimse sebebini anlayamadı.

## 2. Kappa mimarisi

Kappa mimarisi Lambda'nın çift kod sorununa basit bir cevap verir: **her şeyi tek bir streaming yolundan geçir.**

- Bütün event'ler, uzun süre saklanan ve baştan tekrar okunabilen bir **log**'a (genelde Kafka) yazılır.
- Tek bir stream işleme kodu bu log'u okur ve sonuçları üretir.
- İş mantığı değişirse (ya da bir hata bulunursa), yeni kod log'u **en baştan tekrar oynatır (replay)** ve sonuçları yeniden hesaplar. Yeni sonuçlar hazır olunca eskilerin yerine geçer.

**Elle hesap: tekrar oynatma ne kadar sürer?** Kafka 30 günlük event'i saklıyor. Normalde saniyede 1.000 event geliyor. 30 günde 1.000 × 86.400 × 30 = **2,59 milyar** event birikir. Tekrar oynatma sırasında stream işleyici saniyede 20.000 event işleyebiliyorsa, bütün geçmiş 2.592.000.000 / 20.000 = 129.600 saniye ≈ **36 saatte** yeniden işlenir.

**Artısı:** tek kod, tek mantık, tek sonuç. Daha az bakım.

**Eksisi:**
- Çok uzun geçmişi (ör. 5 yıl) log'da tutmak ve tekrar oynatmak pahalı ve yavaştır.
- Bazı hesaplamalar (ör. bütün geçmiş üzerinde karmaşık join'ler ya da ML eğitimi) streaming olarak yazılmaya uygun değildir.
- Stream işleme, batch'e göre daha karmaşık bir beceri gerektirir: event time, watermark, state yönetimi. Bunları [Stream processing kavramları](#streaming-temel) sayfasında göreceğiz.

### Bugün ne kullanılıyor?

Saf Lambda ya da saf Kappa giderek azalıyor. Lakehouse'lar ve modern stream motorları (Flink, Spark Structured Streaming) **aynı kodla** hem batch hem streaming çalıştırabildiği için iki yol arasındaki duvar inceliyor. Örneğin Delta Lake tablosuna hem bir streaming işi sürekli yazar hem de aynı tablo batch olarak sorgulanır. Pratik bir kural:

| ihtiyaç | uygun yaklaşım |
|---|---|
| günlük ya da saatlik raporlar yeterli | sadece batch (en basit, en ucuz) |
| birkaç dakikalık gecikme kabul | micro-batch (ör. her 5 dakikada bir küçük batch) |
| saniyeler içinde karar (dolandırıcılık, öneri) | streaming; geçmişi düzeltmek için tekrar oynatma ya da periyodik batch |

## 3. Data mesh

Lambda ve Kappa **teknik** bir soruya cevap verir. Data mesh ise **organizasyonel** bir soruya cevap verir: **veriden kim sorumlu?**

Klasik yapıda şirketin bütün verisi tek bir **merkezi veri ekibine** gider. Satış, pazarlama, lojistik, finans... Her birinin yeni bir tabloya, yeni bir rapora ihtiyacı olduğunda merkezi ekibe bir istek açar. Şirket büyüdükçe iki sorun çıkar:

1. **Darboğaz:** merkezi ekip yetişemez ve istekler haftalarca bekler.
2. **Bağlam kaybı:** merkezi ekip lojistik verisinin inceliklerini lojistik ekibi kadar bilmez. "Teslim edildi" durumunun hangi durumlarda yanlış olduğunu bilen kişi lojistik ekibindedir.

**Darboğazın matematiği.** Bir kuyrukta işin bitme süresi, doluluk oranı %100'e yaklaştıkça **doğrusal değil, patlayarak** artar. Basit bir kuyruk modelinde (M/M/1) ortalama süre $1/(\mu - \lambda)$'dır: $\mu$ ekibin haftalık kapasitesi, $\lambda$ haftalık istek sayısı.

- *Elle hesap:* merkezi ekip haftada 10 iş bitiriyor. 6 domain ekibinin her biri haftada 1,5 istek açıyor: $\lambda = 9$. Ortalama süre $1/(10-9) =$ **1 hafta**. Bir ekip daha gelince $\lambda = 10{,}5 > 10$: kuyruk her hafta uzar ve **hiç bitmez**. Sadece 4 ekip varken ($\lambda = 6$) süre $1/4 =$ 0,25 hafta, yani 1,25 iş günüdür.

Aşağıdaki simülasyonda ekip sayısını ve kapasiteyi değiştirerek bunu görebilirsin.

<!-- sim:meshlab -->

### Data mesh'in dört ilkesi

**1. Domain ownership (alan sahipliği):** veri, onu üreten ve en iyi bilen iş biriminin sorumluluğundadır. Lojistik ekibi kendi teslimat verisini hazırlar, temizler ve sunar.

**2. Data as a product (ürün olarak veri):** her domain, verisini başkalarının kullanacağı bir **ürün** gibi sunar. İyi bir veri ürünü:
- kolay bulunur (catalog'da kayıtlıdır),
- anlaşılır (açıklaması, sütun tanımları vardır),
- güvenilirdir (kalite testleri, tazelik garantisi, yani bir SLA'sı vardır),
- bir sahibi vardır (sorun olunca kime sorulacağı bellidir).
- *Örnek:* lojistik ekibinin `teslimatlar` veri ürünü: her gün 06:00'ya kadar güncellenir, tekrar içermez, `teslim_durumu` sütununun 5 değerinin anlamı belgelenmiştir, sahibi lojistik veri sorumlusu Zeynep'tir.

**3. Self-serve data platform:** her domain'in kendi altyapısını sıfırdan kurması israf olur. Merkezi bir **platform ekibi**, herkesin kullanabileceği araçları sağlar: depolama, pipeline şablonları, catalog, erişim yönetimi, izleme. Domain'ler bu araçlarla kendi veri ürünlerini kendileri kurar.

**4. Federated computational governance:** her domain özgürdür ama bazı kurallar herkes için ortaktır ve **otomatik** uygulanır: kişisel verinin maskelenmesi, ortak müşteri kimliği, isimlendirme standartları, erişim kuralları.

### Data mesh herkes için mi?

Hayır. Data mesh, **büyük ve çok sayıda iş birimi olan** şirketlerin sorunudur. 3 kişilik bir veri ekibi olan bir şirkette her domain'e veri sorumluluğu vermek sadece karmaşıklık getirir. Simülasyonda da görüldüğü gibi, aynı toplam kapasitede tek bir ortak kuyruk aslında daha verimlidir: boşta kalan kişi başka bir ekibin işini alabilir (pooling). Data mesh'in asıl kazancı, kapasitenin şirketle birlikte büyümesi ve işi verinin bağlamını en iyi bilen kişilerin yapmasıdır. Ayrıca domain ekiplerinde veri becerisi yoksa "herkes kendi verisinden sorumlu" demek, "kimse sorumlu değil" anlamına gelebilir.

> **Gerçek hayatta:** Merkezi veri ekibi, bir şehirdeki tek bir belediye mutfağına benzer: bütün okulların, hastanelerin ve huzurevlerinin yemeği orada pişer. Şehir küçükken iyi çalışır. Şehir büyüdükçe mutfak yetişemez ve aşçılar hastanedeki diyet ihtiyaçlarını hastane kadar bilmez. Data mesh, her kurumun kendi mutfağını kurmasıdır. Ama belediye herkese ortak gıda güvenliği kurallarını (governance) ve ortak tedarik sistemini (self-serve platform) sağlar.

## 4. Data fabric

Data fabric de "veri her yere dağılmış, nasıl yönetiriz?" sorusuna cevap verir, ama farklı bir yönden: **organizasyonu değil, teknolojiyi** merkeze koyar.

- Bütün veri kaynaklarının **metadata**'sı (ne var, nerede, ne anlama geliyor, kim kullanıyor) tek bir katmanda toplanır.
- Bu katman, veriyi taşımadan farklı kaynakları birlikte sorgulamayı (**data virtualization**), veriyi otomatik olarak keşfetmeyi ve etiketlemeyi, erişim kurallarını her yerde uygulamayı sağlar.
- Fikir şudur: kullanıcı verinin hangi sistemde olduğunu bilmek zorunda kalmasın; data fabric onu bulup getirsin.

| | data mesh | data fabric |
|---|---|---|
| ana fikir | sorumluluğu domain'lere dağıt | metadata ile her şeyi birbirine bağla |
| odak | organizasyon ve insanlar | teknoloji ve otomasyon |
| veri nerede durur? | her domain'in kendi ürünlerinde | yerinde; sanal olarak birleştirilir |
| en büyük risk | domain'lerde beceri ve disiplin eksikliği | karmaşık ve pahalı araçlar, satıcıya bağımlılık |

İkisi birbirine rakip değildir. Bir şirket sorumluluğu domain'lere dağıtırken (mesh) ortak catalog ve erişim katmanı için data fabric araçlarını kullanabilir.

## 5. Modern data stack

**Modern data stack**, bulut veri ambarı merkezli ve her işin ayrı, yönetilen bir araçla yapıldığı bir yapının adıdır:

| adım | ne yapar | araç örnekleri |
|---|---|---|
| ingestion | kaynaklardan veriyi ambara kopyalar | Fivetran, Airbyte, dlt |
| depolama ve hesaplama | veriyi saklar ve sorguları çalıştırır | Snowflake, BigQuery, Databricks |
| dönüşüm | SQL ile staging → mart modelleri | dbt |
| orchestration | işleri sırayla ve zamanında çalıştırır | Airflow, Dagster, Prefect |
| BI | dashboard ve raporlar | Looker, Power BI, Tableau, Metabase |
| reverse ETL | ambardaki sonuçları iş araçlarına geri gönderir | Census, Hightouch |
| kalite ve gözlemlenebilirlik | testler, tazelik ve anomali izleme | dbt tests, Great Expectations, Monte Carlo |

Bu yaklaşımın özü **ELT**'dir: veri önce ham olarak ambara yüklenir, dönüşüm ambarın içinde SQL ile yapılır (ayrıntı [ETL vs ELT](#etl-elt) sayfasında).

**Reverse ETL örneği:** data scientist ambarda her müşteri için bir "kaybetme riski" skoru hesapladı. Reverse ETL bu skoru her gece CRM'e yazar. Satış ekibi, riskli müşterileri kendi kullandığı ekranda görür ve onları arar. Model sonucu bir dashboard'da kalmaz, iş sürecine girer.

**Artısı:** hızlı kurulur, her araç işini iyi yapar, küçük bir ekip büyük işler çıkarabilir.

**Eksisi:** araç sayısı ve faturalar hızla artar; araçlar arasındaki bağlantılar bakım ister. "Her şey için bir SaaS" yaklaşımı bazı şirketlerde maliyet sorununa dönüşmüştür.

## Hangisini ne zaman seçmeli?

| durum | öneri |
|---|---|
| küçük ekip, günlük raporlar yeterli | modern data stack + batch |
| dakikalar içinde güncel veri gerekiyor | micro-batch ya da streaming, lakehouse ile birlikte |
| saniyeler içinde karar (dolandırıcılık) | streaming (Kappa benzeri) + geçmişi düzeltmek için periyodik batch |
| çok sayıda iş birimi, merkezi ekip darboğaz | data mesh ilkeleri + self-serve platform |
| çok sayıda farklı sistemde dağınık veri, taşımak zor | data fabric yaklaşımı, ortak catalog |

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| Lambda | feature'ların hem gecelik batch hem anlık streaming olarak hesaplanması; aynı feature'ın iki kodda farklı hesaplanması (training-serving skew) |
| Kappa | feature mantığı değişince Kafka'daki event'leri tekrar oynatıp feature tablosunu yeniden üretmek |
| data mesh | her domain'in kendi feature'larını bir veri ürünü olarak sunması; ML ekibinin bu ürünleri birleştirmesi |
| data as a product | eğitim verisinin bir SLA'sı olması: "her gün 06:00'ya kadar, %99,5 eksiksiz" |
| reverse ETL | model skorlarını CRM'e, pazarlama araçlarına, destek sistemine geri yazmak |
| modern data stack | dbt ile feature tabloları üretmek; Airflow ile eğitim pipeline'ını zamanlamak |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Lambda'da iki yolun farklı sonuç üretmesi.**
- *Tespit:* gün içinde gösterilen değer ile ertesi sabah batch'in hesapladığı değer sistematik olarak farklı.
- *Çözüm:* iş mantığını tek bir yerde tanımla (ortak kütüphane ya da hem batch hem streaming çalışan tek bir motor); iki yolun sonuçlarını her gün karşılaştıran bir test yaz.
- *Örnek:* streaming kodu saat dilimini UTC, batch kodu İstanbul saati kullanıyordu. Gece 00:00–03:00 arasındaki siparişler farklı günlere yazıldı.

**2. Kappa'da tekrar oynatmanın imkânsız olması.**
- *Tespit:* bir hata bulundu ama log sadece 7 gün saklanıyor; 2 ay önceki veriyi düzeltmenin yolu yok.
- *Çözüm:* log'u object storage'a da arşivle (ör. Kafka'dan S3'e sürekli kopya, ya da tiered storage); gerektiğinde arşivden tekrar oynat.
- *Örnek:* Kafka saklama süresi maliyet yüzünden 3 güne indirilmişti; feature hatası fark edildiğinde 3 haftalık geçmiş yeniden üretilemedi.

**3. Merkezi ekip darboğazı.**
- *Tespit:* veri isteklerinin bekleme süresi sürekli artıyor; iş birimleri kendi gizli Excel'lerini ve "gölge" veritabanlarını kurmaya başlamış.
- *Çözüm:* tekrar eden işleri self-serve araçlara dönüştür; olgun domain'lere veri ürünü sorumluluğu ver; merkezi ekibi platform ekibine dönüştür.
- *Örnek:* raporların %60'ı aynı 5 tabloyu farklı filtrelerle istiyordu. Bu 5 tablo iyi belgelenmiş veri ürünlerine dönüştürülünce istek sayısı yarıya indi.

**4. Data mesh'in "kimse sorumlu değil"e dönmesi.**
- *Tespit:* her domain kendi tablolarını kurmuş ama tanımlar birbirini tutmuyor; aynı müşteri farklı domain'lerde farklı kimliklerle duruyor.
- *Çözüm:* federated governance: ortak müşteri kimliği, ortak isimlendirme, otomatik kontroller; her veri ürününün adı geçen bir sahibi olsun.
- *Örnek:* satış ve destek ekiplerinin "aktif müşteri" tanımları farklıydı (son 30 gün ve son 90 gün). Ortak bir tanım ve iki ayrı, açıkça adlandırılmış metrik (`aktif_30g`, `aktif_90g`) belirlendi.

**5. Araç enflasyonu (modern data stack).**
- *Tespit:* 15 farklı SaaS aracı var, bazıları neredeyse hiç kullanılmıyor; faturalar veri ekibinin maaşlarına yaklaşmış.
- *Çözüm:* araç kullanımını ve maliyetini düzenli gözden geçir; benzer işi yapan araçları birleştir; küçük veri için daha basit çözümleri (DuckDB, açık kaynak araçlar) düşün.
- *Örnek:* ingestion aracının faturası satır sayısına göreydi; her gün değişmeyen tabloları da baştan kopyalayan bir ayar yüzünden fatura 4 katına çıkmıştı.

## Python ile

**Aynı iş mantığını batch ve streaming için tek yerde tanımlamak (PySpark):**

```python
from pyspark.sql import functions as F

def net_ciro(df):                                    # tek tanım, iki kullanım
    return (df.filter(F.col("durum") != "iptal")
              .withColumn("net", F.col("tutar") - F.coalesce(F.col("iade"), F.lit(0)))
              .groupBy(F.to_date("zaman").alias("gun"))
              .agg(F.sum("net").alias("net_ciro")))

# batch: bütün geçmiş
net_ciro(spark.read.format("delta").load("s3://lake/silver/siparisler")) \
    .write.format("delta").mode("overwrite").save("s3://lake/gold/gunluk_ciro")

# streaming: aynı fonksiyon, sürekli gelen veri
(net_ciro(spark.readStream.format("delta").load("s3://lake/silver/siparisler"))
    .writeStream.format("delta").outputMode("complete")
    .option("checkpointLocation", "s3://lake/_chk/gunluk_ciro_rt")
    .start("s3://lake/gold/gunluk_ciro_rt"))
```

**Kuyruk hesabı (merkezi ekip darboğazı):**

```python
def ortalama_sure(ekip_sayisi, istek_haftalik, kapasite):
    lam = ekip_sayisi * istek_haftalik
    if lam >= kapasite:
        return float("inf")              # kuyruk hiç bitmez
    return 1 / (kapasite - lam)          # hafta (M/M/1)

for n in range(4, 8):
    print(n, "ekip:", round(ortalama_sure(n, 1.5, 10), 2), "hafta")
# 4 ekip: 0.25, 5 ekip: 0.4, 6 ekip: 1.0, 7 ekip: inf
```

## Sık yapılan hatalar

- **İhtiyaç olmadan streaming kurmak.** Günlük rapor için streaming, maliyeti ve karmaşıklığı katlar.
- **Lambda'da iki kodu ayrı ekiplere bırakmak.** Tanımlar kısa sürede birbirinden uzaklaşır.
- **Data mesh'i bir araç sanmak.** Data mesh satın alınan bir ürün değil, bir organizasyon değişikliğidir.
- **Veri ürününü "bir tablo" sanmak.** Sahibi, açıklaması, kalite garantisi ve SLA'sı olmayan tablo bir veri ürünü değildir.
- **Modern data stack'te her ihtiyaç için yeni bir araç almak.**

## Kendini test et

<details><summary><b>1. Lambda mimarisinde batch view 1–14 Mart için 52.000, speed layer bugün (15 Mart) için 3.100 sipariş gösteriyor. Dashboard ne gösterir? Gece batch 15 Mart için 3.140 bulursa ertesi gün ne olur?</b></summary>

Bugün: 52.000 + 3.100 = **55.100**. Ertesi gün batch view 1–15 Mart için 52.000 + 3.140 = **55.140** olur; speed layer'ın kaçırdığı 40 geç sipariş düzeltilmiş olur ve 16 Mart'ın anlık sayısı bunun üzerine eklenir.
</details>

<details><summary><b>2. Kafka'da 14 günlük veri var, normal hız saniyede 500 event. Tekrar oynatma saniyede 10.000 event hızında yapılabiliyorsa yeniden işleme ne kadar sürer?</b></summary>

Toplam event: 500 × 86.400 × 14 = 604.800.000. Süre: 604.800.000 / 10.000 = 60.480 saniye ≈ **16,8 saat**.
</details>

<details><summary><b>3. Merkezi veri ekibi haftada 12 iş bitiriyor. 8 domain ekibinin her biri haftada 1,25 istek açıyor. Ortalama süre nedir? Bir domain ekibi işlerini kendisi yapmaya başlarsa ne olur?</b></summary>

λ = 8 × 1,25 = 10. Süre = 1 / (12 − 10) = **0,5 hafta**. Bir ekip ayrılınca λ = 8,75 ve süre 1 / (12 − 8,75) ≈ **0,31 hafta** olur. Doluluk %83'ten %73'e iner ve süre yaklaşık %38 kısalır: tek bir ekibin ayrılması kuyruğu belirgin şekilde rahatlatır.
</details>

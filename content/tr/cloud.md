## Bu konu neden önemli?

Bir veri ekibinin ihtiyaçlarını düşün: terabaytlarca veriyi saklayacak disk, gece birkaç saat çalışacak 50 makine, model eğitimi için haftada bir gün GPU, 7/24 açık kalacak bir tahmin API'si. Bunların hepsini satın almak, bir sunucu odasına koymak, soğutmak, bakımını yapmak ve bozulunca değiştirmek hem pahalı hem yavaştır: yeni bir sunucunun gelmesi haftalar sürebilir.

**Cloud computing** (bulut bilişim), bu kaynakları internet üzerinden **kiralamaktır**: ihtiyaç olduğunda dakikalar içinde açılır, iş bitince kapatılır ve sadece kullanılan kadar ödenir. Bugün veri ve ML sistemlerinin büyük çoğunluğu AWS, Google Cloud (GCP) ya da Microsoft Azure üzerinde çalışır.

> **Gerçek hayatta:** Ulaşımı düşün. Kendi arabana sahip olmak (**on-premise**): her şeyi sen kontrol edersin ama araba garajda beklerken de vergisini, sigortasını, bakımını ödersin. Araç kiralamak (**IaaS**): arabayı sen sürersin ama bakımı şirketindir. Şoförlü araç (**PaaS**): sadece nereye gideceğini söylersin. Taksi (**serverless**): sadece bindiğin mesafe kadar ödersin, araç boşken para ödemezsin. Toplu taşıma (**SaaS**): hazır bir hizmeti kullanırsın, hiçbir şeyi sen yönetmezsin.

## 1. Bulutun temel özellikleri

- **İsteğe bağlı (on-demand):** bir makine dakikalar içinde açılır; satın alma süreci yoktur.
- **Esneklik (elasticity):** yük artınca kaynak eklenir, azalınca çıkarılır.
- **Kullandığın kadar öde (pay-as-you-go):** saniye, saat, GB ya da istek başına ödeme.
- **Bölgeler (region) ve availability zone'lar:** sağlayıcının dünyanın farklı yerlerinde veri merkezleri vardır. Bir **region** (örneğin Frankfurt) birkaç bağımsız **availability zone**'dan (AZ) oluşur: ayrı binalar, ayrı elektrik ve ağ. Uygulamayı iki AZ'ye yaymak, bir veri merkezinin çökmesine karşı korur (bkz. [System design](#system-design)).

**Elle hesap: neden kiralamak?** Bir model eğitimi ayda 40 saat GPU istiyor. Bir GPU sunucusunu satın almak 30.000 &#36; ve 3 yıl kullanılacak: ayda yaklaşık 833 &#36;, üstelik ayın yaklaşık 680 saati boş bekliyor. Aynı GPU bulutta saati 4 &#36; ise ayda 40 × 4 = **160 &#36;**. Ama GPU ayda 600 saat kullanılsaydı bulutta 2.400 &#36; tutardı ve satın almak daha mantıklı olurdu. Bulutun asıl avantajı, **kullanım düşük ya da dalgalı olduğunda** ortaya çıkar.

## 2. Servis modelleri: IaaS, PaaS, SaaS ve serverless

| model | sen ne verirsin | sağlayıcı ne yönetir | örnek |
|---|---|---|---|
| **IaaS** (Infrastructure as a Service) | sanal makine kurar, işletim sistemini ve yazılımı yönetirsin | donanım, ağ, sanallaştırma | AWS EC2, Google Compute Engine, Azure Virtual Machines |
| **PaaS** (Platform as a Service) | kodunu ya da verini verirsin | sunucular, işletim sistemi, runtime, ölçekleme | Google App Engine, AWS Elastic Beanstalk, yönetilen veritabanları (RDS, Cloud SQL) |
| **Serverless / FaaS** | sadece bir fonksiyon yazarsın; istek gelince çalışır | her şey; boşta hiç kaynak tutulmaz | AWS Lambda, Google Cloud Functions, Azure Functions |
| **SaaS** (Software as a Service) | sadece kullanırsın | yazılımın tamamı | Gmail, Salesforce, Notion |

"Serverless" sunucu olmadığı anlamına gelmez; sunucuyu **senin görmediğin ve yönetmediğin** anlamına gelir. Veri dünyasında BigQuery, Snowflake ve Athena gibi "serverless" sorgu motorları da vardır: küme açmazsın, sorgu başına ya da taranan veri başına ödersin.

<!-- fig:sharedresp -->

## 3. Temel yapı taşları

### Compute (hesaplama)

- **Sanal makineler (VM):** en esnek seçenek. CPU, bellek ve GPU miktarını seçersin.
- **Container servisleri:** Docker image'larını çalıştıran yönetilen servisler (AWS ECS/Fargate, Google Cloud Run, Azure Container Apps) ve yönetilen Kubernetes (EKS, GKE, AKS). Bkz. [Docker](#docker) ve [Kubernetes](#kubernetes).
- **Serverless fonksiyonlar:** kısa süreli, olay tetiklemeli işler. Örneğin "S3'e yeni dosya düşünce onu işle".

### Storage (depolama)

| tür | ne işe yarar | örnek |
|---|---|---|
| **object storage** | sınırsız büyüklükte dosya deposu; data lake'in temeli | Amazon S3, Google Cloud Storage, Azure Blob Storage |
| **block storage** | bir VM'e takılan disk | AWS EBS, Google Persistent Disk |
| **file storage** | birçok makinenin aynı anda bağlandığı paylaşımlı klasör | AWS EFS, Google Filestore |

Object storage'da maliyetler, verinin ne sıklıkla okunduğuna göre değişen depolama sınıflarıyla düşürülür (bkz. [Data lake](#data-lake)).

### Ağ: VPC

**VPC (Virtual Private Cloud)**, bulut içinde sana ait, dış dünyadan yalıtılmış bir ağdır.

- **Subnet'ler:** VPC'nin parçaları. **Public subnet**'teki makineler internetten erişilebilir (örneğin bir load balancer). **Private subnet**'tekiler erişilemez (veritabanları, işlem makineleri).
- **Security group / firewall kuralları:** hangi makineye hangi porttan, kimin bağlanabileceği. Örneğin "veritabanına sadece uygulama sunucularından, 5432 portundan bağlanılabilir".
- **NAT gateway:** private subnet'teki makinelerin dışarıya (örneğin paket indirmek için) çıkabilmesini, ama dışarıdan içeri girilememesini sağlar.

### IAM: kim, neye, ne yapabilir?

**IAM (Identity and Access Management)** bulutun güvenlik merkezidir. Üç soru sorar: **kim** (kullanıcı, grup, servis hesabı), **neye** (hangi bucket, hangi veritabanı), **ne yapabilir** (okumak, yazmak, silmek).

```json
{
  "Effect": "Allow",
  "Action": ["s3:GetObject"],
  "Resource": "arn:aws:s3:::sirket-lake/raw/orders/*"
}
```

Bu politika sadece `raw/orders/` altındaki dosyaları **okuma** izni verir; yazma, silme ya da başka klasörleri görme izni yoktur.

**En az yetki ilkesi (principle of least privilege):** her kişi ve her uygulama, işini yapmaya **yetecek kadar** yetki almalıdır, fazlasını değil. Uygulamalar insan hesabı değil, **servis hesabı** (service account, IAM role) kullanmalı ve kalıcı anahtarlar yerine kısa ömürlü kimlik bilgileri tercih edilmelidir.

## 4. Üç sağlayıcının karşılıkları

| ihtiyaç | AWS | Google Cloud | Azure |
|---|---|---|---|
| sanal makine | EC2 | Compute Engine | Virtual Machines |
| object storage | S3 | Cloud Storage | Blob Storage / ADLS Gen2 |
| serverless fonksiyon | Lambda | Cloud Functions / Cloud Run functions | Functions |
| container çalıştırma | ECS, Fargate | Cloud Run | Container Apps |
| yönetilen Kubernetes | EKS | GKE | AKS |
| yönetilen ilişkisel veritabanı | RDS, Aurora | Cloud SQL, AlloyDB | Azure SQL Database |
| veri ambarı | Redshift | BigQuery | Synapse Analytics / Fabric |
| Spark | EMR, Glue | Dataproc | HDInsight, Databricks |
| akış (streaming) | Kinesis, MSK | Pub/Sub, Dataflow | Event Hubs, Stream Analytics |
| orchestration | MWAA (Airflow), Step Functions | Cloud Composer (Airflow) | Data Factory |
| ML platformu | SageMaker | Vertex AI | Azure Machine Learning |
| kimlik ve yetki | IAM | Cloud IAM | Entra ID + RBAC |

Kavramlar üç sağlayıcıda da aynıdır; isimler farklıdır. Birini iyi öğrenmek diğerlerine geçişi kolaylaştırır.

## 5. Ödeme modelleri

| model | nasıl | ne zaman |
|---|---|---|
| **on-demand** | saat ya da saniye başına, taahhüt yok | denemeler, düzensiz yükler |
| **reserved / committed use / savings plan** | 1–3 yıl kullanım taahhüdü; on-demand'a göre genelde %30–70 indirim | 7/24 çalışan, sabit yükler |
| **spot / preemptible** | sağlayıcının boş kapasitesi; %60–90 indirim, ama sağlayıcı makineyi kısa bir uyarıyla geri alabilir | kesintiye dayanıklı batch işler, Spark worker'ları, deneme eğitimleri |
| **serverless** | istek ya da kullanılan kaynak başına | düşük ya da dalgalı trafik |

**Veri çıkış ücreti (egress):** buluta veri **girmek** genelde ücretsizdir, ama internete ya da başka bir region'a **çıkan** veri için GB başına ücret alınır. 50 TB'lık bir veriyi her ay başka bir buluta kopyalayan bir pipeline, GB başına 0,09 &#36; ile ayda 50.000 × 0,09 = **4.500 &#36;** çıkış ücreti doğurur. Maliyet optimizasyonu için bkz. [FinOps](#finops).

Aşağıdaki simülasyon bir tahmin API'si için sanal makine ile serverless'ı karşılaştırıyor. Örnek fiyatlarla ve en yoğun an ortalamanın 5 katıyken, ayda yaklaşık **19 milyon** istek civarında iki seçeneğin maliyeti eşitleniyor: altında serverless, üstünde VM daha ucuz.

<!-- sim:cloudcost -->

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| object storage | eğitim verisi, model dosyaları (artifact), data lake |
| GPU VM'ler ve spot | model eğitimi; spot ile denemeleri ucuza çalıştırmak (checkpoint alarak) |
| serverless fonksiyon | yeni dosya gelince veriyi işlemek, düşük trafikli tahmin API'leri |
| yönetilen ML platformu | SageMaker, Vertex AI, Azure ML ile eğitim, model kaydı ve deployment |
| VPC ve private subnet | müşteri verisiyle çalışan modelin internete kapalı ağda çalışması |
| IAM rolleri | eğitim işinin sadece kendi veri klasörünü okuyabilmesi |
| region seçimi | kişisel verinin belli bir ülkede kalması gerekliliği (bkz. [Governance](#governance)) |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Herkese açık bırakılmış bucket.**
- *Tespit:* bulut sağlayıcının güvenlik taraması "public bucket" uyarısı veriyor; bir dosyanın bağlantısı oturum açmadan açılabiliyor.
- *Çözüm:* hesap düzeyinde "public access block" ayarını aç; paylaşım için süreli, imzalı bağlantılar (presigned URL) kullan; düzenli tarama yap.
- *Örnek:* bir test için açılan bucket'ta 2 milyon müşteri kaydı içeren bir CSV unutulmuştu. Public access block hesap genelinde açıldı, dosyalar private yapıldı ve erişim logları incelendi.

**2. Gereğinden geniş yetkiler.**
- *Tespit:* uygulamaların ya da kullanıcıların `*` (her şey) yetkisi var; IAM analiz aracı kullanılmayan yetkileri gösteriyor.
- *Çözüm:* en az yetki ilkesi; kaynak ve işlem bazında politikalar; kullanılmayan yetkileri düzenli olarak kaldırma.
- *Örnek:* bir ETL işinin `s3:*` yetkisi vardı ve bir hata yüzünden yanlış klasörü sildi. Yetki sadece kendi klasörlerine `GetObject` ve `PutObject` olarak daraltıldı.

**3. Unutulan kaynaklar.**
- *Tespit:* fatura beklenenden yüksek; kimsenin bilmediği VM'ler, diskler, GPU'lar çalışıyor.
- *Çözüm:* her kaynağa sahip ve proje etiketi (tag) zorunlu tut; bütçe alarmları kur; geliştirme ortamlarını gece otomatik kapat.
- *Örnek:* bir deneme için açılan 8 GPU'lu makine 3 hafta boyunca boşta çalıştı. Saati 25 &#36; ile 504 saat × 25 = 12.600 &#36;. Bütçe alarmı ve "çalışmayan GPU'yu 2 saat sonra kapat" kuralı eklendi.

**4. Sürpriz veri çıkış ücreti.**
- *Tespit:* faturada "data transfer" kalemi büyük.
- *Çözüm:* hesaplamayı verinin bulunduğu region'da yap; sıkıştır; sık okunan veriyi önbelleğe al; gereksiz kopyalamaları kaldır.
- *Örnek:* Frankfurt'taki veri her gece Virginia'daki bir Spark kümesine okunuyordu. Küme Frankfurt'a taşındı ve çıkış ücreti neredeyse sıfıra indi.

**5. Yanlış region seçimi.**
- *Tespit:* kullanıcılar yüksek gecikme yaşıyor ya da hukuk ekibi verinin ülke dışında olmasından endişeli.
- *Çözüm:* kullanıcılara ve verinin yasal olarak kalması gereken yere yakın region seç; region'ları baştan bilinçli belirle.
- *Örnek:* Türkiye'deki kullanıcılara hizmet veren API ABD'deki bir region'daydı; her istekte yaklaşık 150 ms gidiş-dönüş gecikmesi vardı. Avrupa'daki bir region'a taşınınca gecikme 40 ms civarına indi.

## Python ile

**AWS'de object storage ile çalışmak (boto3):**

```python
import boto3

s3 = boto3.client("s3")    # kimlik bilgileri koda yazılmaz: ortamdan ya da IAM rolünden gelir

s3.upload_file("model.pkl", "sirket-ml", "modeller/churn/v3/model.pkl")

# 1 saat geçerli, imzalı indirme bağlantısı: bucket'ı herkese açmadan paylaşmak için
url = s3.generate_presigned_url("get_object",
                                Params={"Bucket": "sirket-ml", "Key": "modeller/churn/v3/model.pkl"},
                                ExpiresIn=3600)

# Bir klasördeki dosyaları ve boyutlarını listele
for obj in s3.list_objects_v2(Bucket="sirket-lake", Prefix="raw/orders/")["Contents"]:
    print(obj["Key"], obj["Size"])
```

**Aynı iş Google Cloud Storage ile:**

```python
from google.cloud import storage

bucket = storage.Client().bucket("sirket-ml")
bucket.blob("modeller/churn/v3/model.pkl").upload_from_filename("model.pkl")
```

**Serverless fonksiyon örneği (AWS Lambda, S3'e dosya düşünce çalışır):**

```python
def handler(event, context):
    for kayit in event["Records"]:
        bucket = kayit["s3"]["bucket"]["name"]
        anahtar = kayit["s3"]["object"]["key"]
        print(f"yeni dosya: s3://{bucket}/{anahtar}")    # burada dosya işlenir
```

## Sık yapılan hatalar

- **Erişim anahtarlarını koda ya da Git'e yazmak.** IAM rolleri, servis hesapları ve secret manager kullan.
- **Her şeyi on-demand çalıştırmak.** Sabit yükler için reserved, kesintiye dayanıklı işler için spot ciddi tasarruf sağlar.
- **Etiket (tag) kullanmamak.** Fatura geldiğinde hangi kaynağın kime ait olduğu bilinmez.
- **Tek bir availability zone'a güvenmek.** Önemli sistemleri en az iki AZ'ye yay.
- **Veri çıkış ücretini hesaba katmamak.** Hesaplamayı verinin yanına götür.
- **Yönetilen servis varken her şeyi VM'e kurmak.** Veritabanını, Airflow'u ya da Kafka'yı kendin yönetmek, yedekleme, güncelleme ve izleme işini de üstlenmek demektir.

## Kendini test et

<details><summary><b>1. Bir VM on-demand olarak saati 0,40 &#36;. 1 yıllık reserved fiyat %40 indirimli. VM 7/24 çalışacaksa yılda ne kadar tasarruf edilir? Ayda sadece 100 saat çalışacaksa reserved mantıklı mı?</b></summary>

Yılda 8.760 saat. On-demand: 8.760 × 0,40 = 3.504 &#36;. Reserved: 3.504 × 0,60 = 2.102,40 &#36;. Tasarruf **1.401,60 &#36;**. Ayda 100 saat, yılda 1.200 saat çalışacaksa on-demand 1.200 × 0,40 = 480 &#36; tutar; reserved ise kullanılsa da kullanılmasa da 2.102,40 &#36; tutar. **Mantıklı değil.**
</details>

<details><summary><b>2. Bir serverless fonksiyon her istekte 0,5 saniye çalışıyor. Milyon istek 0,20 &#36; ve çalışılan her saniye 0,0000083 &#36;. Ayda 10 milyon istek ne tutar?</b></summary>

İstek ücreti: 10 × 0,20 = 2 &#36;. Çalışma süresi: 10.000.000 × 0,5 = 5.000.000 saniye × 0,0000083 = 41,5 &#36;. Toplam yaklaşık **43,5 &#36;**.
</details>

<details><summary><b>3. Bir veritabanı hangi subnet'te durmalı? Uygulama sunucusu ondan nasıl veri okur?</b></summary>

Veritabanı **private subnet**'te durmalı; internetten doğrudan erişilememeli. Uygulama sunucusu aynı VPC içinde olduğu için ona özel ağ üzerinden bağlanır. Veritabanının security group'u sadece uygulama sunucularının security group'undan, sadece veritabanı portundan (örneğin PostgreSQL için 5432) gelen bağlantılara izin verir.
</details>

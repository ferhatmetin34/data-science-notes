## Bu konu neden önemli?

[Cloud](#cloud) sayfasında bulutta makine, bucket, ağ ve yetki gibi kaynaklar gördük. Bunları bulut sağlayıcının web konsolunda tıklayarak da oluşturabilirsin. Ama:

- Aynı ortamı test için ikinci kez kurman gerekince hangi 47 ayarı nasıl yaptığını hatırlar mısın?
- Biri bir güvenlik ayarını yanlışlıkla değiştirse, ne zaman ve kimin değiştirdiğini nasıl bilirsin?
- Yeni bir ekip arkadaşı altyapının nasıl kurulduğunu nereden öğrenir?

**Infrastructure as Code (IaC)**, altyapıyı tıklayarak değil, **kod yazarak** tanımlamaktır. Kod Git'te durur, gözden geçirilir (code review), geçmişi tutulur ve aynı kodla aynı ortam istenildiği kadar yeniden kurulur. Bu alanda en yaygın araç **Terraform**'dur.

> **Gerçek hayatta:** Bir yemeği "göz kararı" yapmak ile yazılı bir tarifle yapmak arasındaki fark. Göz kararı yapılan yemek her seferinde biraz farklı olur ve sadece onu yapan kişi bilir. Tarif ise herkesin aynı yemeği yapmasını sağlar, düzeltilebilir ve paylaşılabilir. Terraform altyapının tarifidir. Üstelik akıllı bir tariftir: mutfağa bakar, "fırın zaten açık, tuz zaten konmuş" der ve sadece eksik olan adımları yapar.

## 1. Bildirimsel (declarative) yaklaşım

İki farklı yol vardır:

- **Imperative (emir veren):** "bir makine oluştur, sonra bir tane daha oluştur, sonra şu ayarı değiştir." Adımları sen yazarsın. Script iki kez çalışırsa 4 makine olur.
- **Declarative (bildirimsel):** "3 makine olsun." Sadece **istenen sonucu** yazarsın. Terraform şu an kaç makine olduğuna bakar ve farkı kapatır: 2 varsa 1 ekler, 5 varsa 2 siler, 3 varsa hiçbir şey yapmaz.

Terraform bildirimseldir. Bu yüzden aynı kodu tekrar tekrar uygulamak güvenlidir: **idempotent**'tir.

## 2. Terraform'un dili: HCL

Terraform kodları **HCL** (HashiCorp Configuration Language) ile `.tf` dosyalarına yazılır.

```hcl
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
  backend "s3" {                                 # state nerede tutulacak
    bucket = "sirket-terraform-state"
    key    = "data-platform/prod.tfstate"
    region = "eu-central-1"
  }
}

provider "aws" {
  region = var.region
}

variable "region"       { default = "eu-central-1" }
variable "worker_count" { default = 3 }

resource "aws_s3_bucket" "lake" {
  bucket = "sirket-data-lake-prod"
  lifecycle { prevent_destroy = true }           # yanlışlıkla silinmesin
}

resource "aws_s3_bucket_versioning" "lake" {
  bucket = aws_s3_bucket.lake.id                 # bağımlılık: önce bucket oluşur
  versioning_configuration { status = "Enabled" }
}

resource "aws_instance" "worker" {
  count         = var.worker_count
  ami           = "ami-0abc123"
  instance_type = "t3.large"
  tags = { Name = "worker-${count.index}", owner = "data-team" }
}

output "lake_bucket" { value = aws_s3_bucket.lake.bucket }
```

Temel parçalar:

| parça | görevi |
|---|---|
| `provider` | hangi platformla konuşulacağı: `aws`, `google`, `azurerm`, `kubernetes`, `snowflake` … |
| `resource` | yönetilen bir kaynak: bucket, makine, veritabanı, IAM rolü |
| `variable` | dışarıdan verilen değer; aynı kodu farklı ortamlarda kullanmayı sağlar |
| `output` | oluşan kaynaklardan dışarıya verilen bilgi (bucket adı, veritabanı adresi) |
| `data` | Terraform'un yönetmediği ama okuduğu mevcut bir kaynak |
| `count`, `for_each` | aynı kaynaktan birden çok oluşturmak |

Terraform, kaynaklar arasındaki referanslardan (`aws_s3_bucket.lake.id`) bir **bağımlılık grafiği** çıkarır ve kaynakları doğru sırayla, birbirine bağlı olmayanları da paralel oluşturur.

## 3. İş akışı: init, plan, apply

<!-- fig:tfflow -->

- `terraform init`: provider'ları indirir, state'in yerini bağlar.
- `terraform plan`: **ne değişeceğini gösterir, hiçbir şeyi değiştirmez.**
- `terraform apply`: planı uygular.
- `terraform destroy`: koddaki her şeyi siler. (Dikkatli kullanılır.)

**Plan çıktısını okumak**, Terraform'un en önemli becerisidir:

| işaret | anlamı |
|---|---|
| `+` | oluşturulacak |
| `~` | yerinde değiştirilecek |
| `-` | silinecek |
| `-/+` | silinip yeniden oluşturulacak (replace) |

**Elle çözülmüş örnek:** şu an 2 worker var (t3.small). Kodda worker sayısı 3'e çıkarılıyor, tip t3.large yapılıyor ve bucket versioning açılıyor.

- `worker[0]` ve `worker[1]`: tip değişiyor, yerinde değişiklik → **2 change**.
- `worker[2]`: yeni → **1 add**.
- bucket versioning: yerinde değişiklik → **1 change**.
- Sonuç: `Plan: 1 to add, 3 to change, 0 to destroy.`

Ama kodda makine image'ı (AMI) da değiştirilseydi, bu yerinde değiştirilemeyen bir ayar olduğu için iki eski worker **-/+** ile silinip yeniden yaratılırdı: `Plan: 3 to add, 1 to change, 2 to destroy.` (Tek "change" artık bucket versioning.) Aynı görünen iki değişiklik çok farklı sonuçlar doğurabilir. Bu yüzden **plan her zaman okunur**.

<!-- sim:tfplan -->

## 4. State: Terraform'un hafızası

Terraform, kodundaki her kaynağın buluttaki hangi gerçek kaynağa karşılık geldiğini bir **state dosyasında** (`terraform.tfstate`) tutar. Plan sırasında üç şeyi karşılaştırır: **kod** (istenen), **state** (bilinen) ve **bulutun gerçek durumu**.

State ile ilgili kurallar:

- **Ekipte state uzak bir yerde (remote backend) tutulur:** S3, GCS, Azure Storage ya da Terraform Cloud. Herkesin bilgisayarında ayrı bir kopya olursa herkes farklı bir dünya görür.
- **State kilitlenir (locking):** iki kişi aynı anda `apply` yaparsa state bozulabilir. Backend bunu kilitle önler.
- **State Git'e konmaz:** içinde veritabanı şifresi gibi hassas değerler olabilir. Şifrelenmiş bir backend'de tutulur.
- **Elle düzenlenmez:** gerekirse `terraform state mv`, `terraform import` gibi komutlar kullanılır.

### Drift: kod ile gerçeğin ayrışması

Biri konsoldan bir ayarı elle değiştirirse gerçek dünya koddan ayrılır. Buna **drift** denir. Bir sonraki `plan` bu farkı gösterir ve `apply` onu koddaki haline geri döndürür. Elle yapılan değişikliğin kalması gerekiyorsa koda yazılmalıdır. Kural: **Terraform'un yönettiği bir kaynağı elle değiştirme.**

Konsoldan elle oluşturulmuş eski bir kaynağı Terraform'a almak için `terraform import` kullanılır.

## 5. Modüller: tekrar kullanılabilir altyapı

Bir **modül**, birlikte kullanılan kaynakların paketidir: "bir veri gölü = bucket + versioning + şifreleme + yaşam döngüsü kuralları + erişim rolü". Modül bir kez yazılır, farklı yerlerde farklı değişkenlerle kullanılır.

```hcl
module "lake_dev" {
  source       = "./modules/data_lake"
  env          = "dev"
  retention_d  = 30
}

module "lake_prod" {
  source       = "./modules/data_lake"
  env          = "prod"
  retention_d  = 3650
}
```

**Elle hesap:** `data_lake` modülü 12 kaynak oluşturuyor. dev, staging ve prod için 3 kez çağrılınca 3 × 12 = **36 kaynak**, yaklaşık 60 satırlık tek bir modülden. Bir güvenlik ayarını düzeltmek için modülde tek bir satırı değiştirmek, üç ortamın hepsini düzeltir. Elle yapılsaydı 36 kaynağı tek tek kontrol etmek gerekirdi.

Modüller ayrıca herkese açık kayıtlardan (Terraform Registry) hazır olarak da alınabilir: örneğin VPC kurmak için hazır bir modül.

## 6. Ortamlar ve alternatifler

**Ortamları ayırmak:** dev, staging ve prod için ayrı state dosyaları kullanılır. Bunun yaygın iki yolu: her ortam için ayrı klasör (aynı modülü farklı değişkenlerle çağıran), ya da Terraform **workspace**'leri. Ayrı klasörler daha açıktır ve prod'u yanlışlıkla değiştirme riskini azaltır.

| araç | not |
|---|---|
| **Terraform** | en yaygın; çok sayıda provider |
| **OpenTofu** | Terraform'un 2023'teki lisans değişikliğinden sonra oluşturulan açık kaynak çatalı; aynı dil |
| **Pulumi** | altyapıyı Python, TypeScript, Go gibi genel amaçlı dillerle yazmak |
| **AWS CloudFormation, AWS CDK** | sadece AWS; CDK ile TypeScript ya da Python |
| **Azure Bicep, Google Cloud Deployment Manager** | sağlayıcıya özel |

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| tekrar üretilebilir altyapı | eğitim ortamını (GPU kümesi, bucket'lar, roller) her seferinde aynı kurmak |
| modüller | her yeni ML projesine aynı standart veri gölü, feature store ve izleme kurulumunu vermek |
| ortamlar | modeli önce staging'deki aynı altyapıda test etmek |
| IAM kaynakları | eğitim işinin, sadece kendi verisini okuyabilen bir rol ile çalışması |
| kod incelemesi | altyapı değişikliklerinin de pull request ile gözden geçirilmesi |
| `destroy` | deneme ortamlarını iş bitince tek komutla, iz bırakmadan kaldırmak |
| veri platformu provider'ları | Snowflake veritabanları, Databricks kümeleri, Airflow bağlantıları |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Yanlışlıkla silme (destroy).**
- *Tespit:* plan çıktısında `-` ya da `-/+` satırları var ve bunlar önemli kaynaklar.
- *Çözüm:* önemli kaynaklara `prevent_destroy`; CI'da plan çıktısında silme varsa otomatik `apply`'ı durdur; veri tutan kaynakları ayrı state'e koy.
- *Örnek:* bucket'ın bölgesi değiştirilince Terraform onu silip yeniden yaratmak istedi. `prevent_destroy` sayesinde `apply` hata verdi ve veri korundu; taşıma ayrı bir planla yapıldı.

**2. Drift.**
- *Tespit:* kimse kodu değiştirmediği halde `plan` değişiklik gösteriyor.
- *Çözüm:* konsol yetkilerini kısıtla; düzenli (örneğin her gece) `plan` çalıştırıp drift varsa haber ver; gerekli elle değişiklikleri koda taşı.
- *Örnek:* bir mühendis acil durumda bir güvenlik grubuna konsoldan bir port açmıştı. Gecelik drift kontrolü bunu ertesi sabah raporladı.

**3. State çakışması ya da bozulması.**
- *Tespit:* "state lock" hataları; iki kişinin `apply`'ı birbirini ezmiş.
- *Çözüm:* kilit destekleyen remote backend; `apply`'ı sadece CI'dan yapmak; state'in sürümlü yedeklerini tutmak.
- *Örnek:* iki geliştirici kendi bilgisayarlarındaki yerel state ile `apply` yaptı ve aynı isimde iki veritabanı oluşturmaya çalıştı. Remote backend ve kilit eklendi.

**4. State'te gizli bilgiler.**
- *Tespit:* state dosyasında düz metin veritabanı şifresi var.
- *Çözüm:* state'i şifreli bir backend'de, erişimi kısıtlı tut; şifreleri bir secret manager'da üret ve sakla; state'i asla Git'e koyma.
- *Örnek:* `terraform.tfstate` yanlışlıkla Git deposuna eklenmişti; içindeki şifre değiştirildi, dosya geçmişten temizlendi ve `.gitignore`'a eklendi.

**5. Çok büyük tek bir state.**
- *Tespit:* `plan` 15 dakika sürüyor; küçük bir değişiklik için bile binlerce kaynak kontrol ediliyor; ekipler birbirini bekliyor.
- *Çözüm:* state'i alanlara böl: ağ, veri platformu, ML, her ekip ayrı.
- *Örnek:* 3.000 kaynaklık tek bir state 6 parçaya bölündü; her plan 1 dakikanın altına indi.

## Python ile

**CI'da plan'ı otomatik kontrol etmek: silme varsa durdur.**

```python
import json, subprocess, sys

subprocess.run(["terraform", "plan", "-out=plan.out"], check=True)
plan = json.loads(subprocess.run(["terraform", "show", "-json", "plan.out"],
                                 capture_output=True, text=True, check=True).stdout)

silinecek = [r["address"] for r in plan["resource_changes"]
             if "delete" in r["change"]["actions"]]

if silinecek:
    print("Bu plan şu kaynakları siliyor, elle onay gerekli:")
    for adres in silinecek:
        print("  -", adres)
    sys.exit(1)                     # CI adımı başarısız olur, apply çalışmaz
print("Silme yok, apply güvenle çalışabilir.")
```

**Aynı altyapıyı Python ile tanımlamak (Pulumi):**

```python
import pulumi
import pulumi_aws as aws

lake = aws.s3.Bucket("lake", bucket="sirket-data-lake-dev",
                     opts=pulumi.ResourceOptions(protect=True))     # prevent_destroy karşılığı
aws.s3.BucketVersioningV2("lake-versioning", bucket=lake.id,
                          versioning_configuration={"status": "Enabled"})
workers = [aws.ec2.Instance(f"worker-{i}", ami="ami-0abc123", instance_type="t3.large")
           for i in range(3)]
pulumi.export("lake_bucket", lake.bucket)
```

## Sık yapılan hatalar

- **Plan'ı okumadan `apply -auto-approve` çalıştırmak.**
- **State'i yerel bilgisayarda tutmak ya da Git'e koymak.**
- **Terraform'un yönettiği kaynakları konsoldan değiştirmek.**
- **Her şeyi tek bir dev dosyaya ve tek bir state'e koymak.**
- **Provider ve modül sürümlerini sabitlememek.** Yeni bir sürüm, aynı koddan farklı bir plan üretebilir.
- **Şifreleri `.tf` dosyalarına yazmak.** Değişkenler ve secret manager kullan.

## Kendini test et

<details><summary><b>1. Kodda `count = 4` var, state'te 6 worker kayıtlı ve buluttaki 6 worker'ın hepsi çalışıyor. `plan` ne gösterir?</b></summary>

`worker[4]` ve `worker[5]` silinecek: `Plan: 0 to add, 0 to change, 2 to destroy.` Bildirimsel yaklaşımda kod "4 olsun" der ve Terraform fazlasını kaldırır.
</details>

<details><summary><b>2. Bir mühendis Terraform'un yönettiği bir veritabanının yedekleme süresini konsoldan 7 günden 30 güne çıkardı. Kod hâlâ 7 gün diyor. Bir sonraki `apply` ne yapar? Doğru davranış nedir?</b></summary>

Bu bir **drift**'tir. Bir sonraki `apply` ayarı koddaki gibi **7 güne geri döndürür**. Doğrusu: değişiklik isteniyorsa onu koda yazmak (`backup_retention_period = 30`), pull request ile gözden geçirmek ve öyle uygulamak.
</details>

<details><summary><b>3. Bir modül 9 kaynak oluşturuyor. 4 ML projesinin her biri için dev ve prod ortamı kuruluyor. Toplam kaç kaynak oluşur? Modülde bir hata düzeltilince kaç yer güncellenir?</b></summary>

4 proje × 2 ortam = 8 modül çağrısı; 8 × 9 = **72 kaynak**. Hata modülde **tek bir yerde** düzeltilir; her çağrı için `plan` ve `apply` çalıştırılınca 8 kurulumun hepsi güncellenir.
</details>

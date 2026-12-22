# Data governance, security ve compliance

Bir şirkette veri büyüdükçe üç soru her gün sorulmaya başlar:

1. **Bu veri nerede, ne anlama geliyor, kim sorumlu?** (data governance)
2. **Bu veriyi kim görebilir, nasıl korunuyor?** (security)
3. **Bu veriyi işlemeye yasal olarak hakkımız var mı?** (compliance: KVKK, GDPR)

Bu sayfa bu üç sorunun cevabını basit örneklerle anlatıyor. Amaç hukukçu olmak değil; bir data engineer ya da data scientist olarak günlük işte neye dikkat edeceğini bilmek.

> **Gerçek hayatta:** Bir kütüphane düşün. Kitapların bir kataloğu var (hangi kitap hangi rafta, konusu ne), bazı bölümlere sadece kartı olanlar girebiliyor (security) ve nadir el yazmaları için devletin koyduğu kurallar var (compliance). Katalog olmazsa kitap bulunmaz, kart olmazsa kitaplar kaybolur, kurallara uyulmazsa kütüphane kapatılır. Veri platformu da böyle bir kütüphanedir.

## 1. Data governance: veriyi bulunabilir ve güvenilir yapmak

### Data catalog ve metadata

**Metadata**, "veri hakkında veri" demektir. Bir tablonun kendisi veridir; tablonun adı, sütunlarının anlamı, sahibi, ne sıklıkla güncellendiği ve içinde kişisel veri olup olmadığı ise metadata'dır.

**Data catalog**, bütün tabloların metadata'sının toplandığı, aranabilir bir "veri Google'ı"dır. Bir analist "müşteri churn'ü" diye arar ve şunu görür:

| alan | örnek |
|---|---|
| tablo | `marts.fct_churn_monthly` |
| açıklama | Her ay, her müşteri için churn etti mi (1/0) |
| sahibi (owner) | CRM data ekibi |
| güncelleme | her gün 06:00 |
| kalite | son 30 günde 0 başarısız test |
| hassasiyet | PII yok (customer_token kullanılıyor) |
| tanım | "churn = 60 gün boyunca hiç işlem yapmamak" |

Son satır çok önemlidir. Pazarlama "churn"ü 30 gün, finans 90 gün diye hesaplıyorsa iki rapor aynı ayda farklı sayılar gösterir ve toplantı "hangi sayı doğru" tartışmasına döner. Ortak tanımların yazıldığı yere **business glossary** denir.

Katalog araçlarına örnek: DataHub, OpenMetadata, Amundsen, AWS Glue Data Catalog, Unity Catalog, Google Dataplex.

### Data ownership ve stewardship

Her önemli tablonun bir **owner**'ı (iş tarafında sorumlu kişi ya da ekip) ve bir **steward**'ı (tanımları ve kaliteyi takip eden kişi) olmalı. Sahibi olmayan tablo zamanla kimsenin güvenmediği, ama kimsenin silmeye de cesaret edemediği bir "veri çöplüğü" olur.

### Lineage: verinin soy ağacı

**Lineage**, bir verinin nereden gelip hangi adımlardan geçtiğini ve nerelerde kullanıldığını gösteren grafiktir. dbt gibi araçlar bunu SQL kodundan otomatik çıkarır (bkz. [dbt](#dbt)).

<!-- fig:lineagefig -->

Lineage iki yönde işe yarar:

- **Geriye doğru (upstream):** "Dashboard'daki ciro neden düştü?" Ciro sütununu geriye doğru izlersin ve kaynak tablolardan birinin dün yarım yüklendiğini görürsün.
- **İleriye doğru (downstream, impact analysis):** "`crm.customers` tablosundan `phone` sütununu silersem ne bozulur?" İleriye doğru izlersin: 3 tablo, 2 dashboard ve 1 model etkileniyor. Silmeden önce onları uyarırsın.

**Elle örnek:** Lineage'da `crm.customers` tablosundan sonra 4 tablo, onlardan da 6 rapor ve 2 model besleniyor. Lineage olmadan değişikliğin etkisini bulmak için 40 SQL dosyasını tek tek okumak gerekir (dosya başı 5 dakikadan yaklaşık 3,5 saat). Lineage grafiğinde aynı cevap birkaç tıklamayla gelir.

## 2. Security: veriyi kim görebilir?

### Authentication ve authorization

- **Authentication (kimlik doğrulama):** "Sen kimsin?" Kullanıcı adı ve şifre, SSO, iki adımlı doğrulama.
- **Authorization (yetkilendirme):** "Neye erişebilirsin?" Kimliğin doğrulandıktan sonra hangi tabloları okuyup yazabileceğin.

### RBAC: rol tabanlı erişim

Her kişiye tek tek yetki vermek yerine **rol** tanımlanır ve kişiler rollere eklenir. Bu yaklaşıma **RBAC** (Role-Based Access Control) denir.

| rol | staging | marts | PII sütunları | yazma |
|---|---|---|---|---|
| analyst | yok | okur | maskeli görür | yok |
| data_engineer | okur/yazar | okur/yazar | maskeli görür | var |
| data_scientist | okur | okur | maskeli görür | sadece sandbox |
| privacy_officer | okur | okur | açık görür | yok |

**Elle örnek:** 60 kişi ve 50 tablo var. Herkese tablo tablo yetki verilirse 60 × 50 = 3.000 ayrı yetki kaydı yönetmek gerekir. 4 rol tanımlanırsa yetkiler 4 × 50 = 200 kayıt olur, kişileri rollere bağlamak da 60 kayıt; toplam 260. Birisi ekip değiştirdiğinde 50 kaydı değil, 1 kaydı değiştirirsin.

Temel ilke **least privilege (en az yetki)**: herkese işini yapmaya yetecek kadar yetki ver, fazlasını verme. "Herkes admin olsun, sorun çıkmaz" en yaygın güvenlik açığıdır.

Satır ve sütun bazında da kısıt konabilir:

- **Row-level security:** İzmir bölge müdürü sadece `bolge = 'İzmir'` satırlarını görür.
- **Column-level security / dynamic masking:** aynı sorguda analist `a***@mail.com`, gizlilik sorumlusu `ayse@mail.com` görür.

### Encryption: şifreleme

- **At rest (diskte dururken):** Disk çalınsa bile veri okunamaz. Bulut depolama servislerinde genellikle varsayılan olarak açıktır; anahtarlar bir **KMS** (Key Management Service) içinde durur.
- **In transit (ağda giderken):** TLS ile. Veritabanına `sslmode=require` ile bağlanmak, ağı dinleyen birinin şifreleri ve verileri görmesini engeller.
- **Column-level encryption:** TC kimlik no gibi çok hassas sütunlar ayrıca şifrelenir; anahtarı olmayan, tabloya erişse bile anlamsız bir metin görür.

Şifrenin en zayıf yeri anahtardır. Anahtarı kodun içine ya da Git'e yazmak, kapıyı kilitleyip anahtarı paspasın altına koymaya benzer. Anahtarlar ve şifreler **secret manager**'da tutulur.

### PII ve maskeleme yöntemleri

**PII** (Personally Identifiable Information), bir kişiyi tanımlayan bilgidir. İkiye ayrılır:

- **Doğrudan tanımlayıcılar:** ad soyad, TC kimlik no, telefon, e-posta.
- **Dolaylı tanımlayıcılar (quasi-identifiers):** yaş, posta kodu, cinsiyet, meslek. Tek başlarına kimseyi göstermezler ama birleşince gösterebilirler. Bir araştırmada ABD nüfusunun yaklaşık %87'sinin sadece posta kodu, doğum tarihi ve cinsiyetle tek başına tanımlanabildiği gösterilmiştir.

Yöntemler ve her birinin örneği:

| yöntem | ne yapar | örnek |
|---|---|---|
| masking | bir kısmı gizler | `0532 *** ** 17` |
| hashing | geri dönülmez özet | `ayse@mail.com` → `9f2c…` |
| salted hash / HMAC | gizli anahtarlı hash | aynı e-posta, anahtarı bilmeyen eşleştiremez |
| tokenization | rastgele token, eşleşme ayrı kasada | `tok_48213` |
| generalization | ayrıntıyı azaltır | yaş 34 → 30–39; ilçe → il |
| suppression | sütunu ya da nadir satırı kaldırır | sadece 1 kişinin olduğu grup çıkarılır |
| noise / differential privacy | sayılara kontrollü gürültü ekler | bkz. [Differential privacy](#differential-privacy) |

**Pseudonymization** ile **anonymization** farkı önemlidir. Token ya da hash kullanılan veri hâlâ bir anahtarla kişiye bağlanabilir; buna pseudonymization denir ve veri hukuken **hâlâ kişisel veridir**. Anonymization ise geri dönüşü olmayacak şekilde kişiyle bağın koparılmasıdır; ancak o zaman KVKK ve GDPR kapsamından çıkar.

### k-anonymity: elle örnek

Bir tabloda dolaylı tanımlayıcılar aynı olan her grupta **en az k kişi** varsa tablo k-anonimdir. Adı silinmiş şu tabloya bak:

| yaş | ilçe | cinsiyet | harcama |
|---|---|---|---|
| 34 | Kadıköy | K | 1.250 |
| 41 | Kadıköy | E | 830 |
| 33 | Çankaya | K | 975 |
| 32 | Çankaya | E | 540 |

Her satır tek: k = 1. "Çankaya'da oturan 33 yaşında bir kadın" tanıyan biri harcamasını bulur. Şimdi yaşı 10 yıllık aralığa çevirip ilçeyi kaldırıp sadece ili bırakalım ve cinsiyeti silelim:

| yaş | il | harcama |
|---|---|---|
| 30–39 | İstanbul | 1.250 |
| 40–49 | İstanbul | 830 |
| 30–39 | Ankara | 975 |
| 30–39 | Ankara | 540 |

Ankara grubunda 2 kişi var ama İstanbul'da hâlâ tek kişilik gruplar kalıyor; tablo k = 1. Daha büyük bir tabloda gruplar dolar. Aşağıdaki simülasyonda 10 kişiyle bunu dene.

<!-- sim:masklab -->

Simülasyonda göreceğin ders: gizlilik arttıkça analiz için ayrıntı azalır. İyi bir tasarım, analizin gerçekten ihtiyaç duyduğu ayrıntıyı bırakıp gerisini kabalaştırır.

## 3. Compliance: KVKK ve GDPR

> **Gerçek hayatta:** Bir e-ticaret şirketi müşterilerine "kargo takibi için" telefon numarası soruyor. Sonra bu numaraları bir kredi şirketine pazarlama için satıyor. Müşteri numarayı kargo için verdi, satış için değil. İşte yasaların engellemek istediği şey bu: verinin toplandığı amaç dışında kullanılması.

**KVKK** (6698 sayılı Kişisel Verilerin Korunması Kanunu), Türkiye'deki kişisel veri yasasıdır. **GDPR**, Avrupa Birliği'nin yasasıdır ve AB'deki kişilere hizmet veren Türk şirketlerini de kapsar. İkisinin temel fikirleri çok benzer.

### Temel ilkeler

| ilke | anlamı | veri ekibine etkisi |
|---|---|---|
| hukuka uygunluk | bir dayanak olmalı (açık rıza, sözleşme, kanuni yükümlülük, meşru menfaat…) | her veri kümesinin neden tutulduğu yazılı olmalı |
| amaçla sınırlılık | toplandığı amaç için kullanılır | kargo için alınan telefonla pazarlama modeli eğitilmez |
| veri minimizasyonu | gerektiği kadar veri | modele TC no koymak gerekmiyorsa koyma |
| doğruluk | veri güncel ve doğru olmalı | data quality testleri |
| saklama sınırlılığı | amaç bitince silinir ya da anonimleştirilir | tablolara saklama süresi ve otomatik silme job'ı |
| güvenlik | uygun teknik ve idari tedbirler | RBAC, şifreleme, loglama |

### Özel nitelikli (hassas) veriler

Sağlık, biyometrik veri, din, etnik köken, siyasi görüş, cinsel hayat, sendika üyeliği, ceza mahkûmiyeti gibi veriler **özel nitelikli** sayılır ve çok daha sıkı kurallara tabidir. Bir sağlık uygulamasının kullanıcı verisiyle model eğitmek, bir e-ticaret sitesinin sepet verisiyle eğitmekten çok daha fazla izin ve tedbir ister.

### Kişinin hakları ve veri ekibine etkisi

| hak | örnek talep | teknik karşılığı |
|---|---|---|
| bilgi alma / erişim | "Hakkımda hangi verileri tutuyorsunuz?" | catalog + lineage ile kişinin bütün kayıtlarını bul |
| düzeltme | "Adresim yanlış" | kaynak sistemde düzelt, pipeline'lar taşısın |
| silme (unutulma hakkı) | "Verilerimi silin" | data lake, warehouse, yedekler ve feature store'da bul ve sil |
| otomatik karara itiraz | "Kredim bir algoritma yüzünden reddedildi" | modelin kararını açıklayabilmek (bkz. [SHAP ve LIME](#shap-lime)) |
| taşınabilirlik (GDPR) | "Verimi bana makinece okunur ver" | JSON/CSV export |

**Silme talebinin zor tarafı:** Parquet dosyaları değişmez (immutable) olduğu için bir satırı silmek o satırın olduğu dosyayı yeniden yazmak demektir. Lakehouse formatları (Delta, Iceberg) `DELETE` komutunu destekler ama eski versiyonlar time travel için hâlâ diskte durur; onları da temizlemek gerekir (`VACUUM`). Bkz. [Lakehouse](#lakehouse).

Pratik bir çözüm **crypto-shredding**'dir: her müşterinin verisi kendine ait bir anahtarla şifrelenir; silme talebi gelince sadece anahtar silinir ve o müşterinin bütün kopyaları (yedekler dahil) bir anda okunamaz hâle gelir.

### Veri ihlali bildirimi

Veri sızdığında:

- **GDPR:** denetleyici otoriteye **72 saat** içinde bildirim.
- **KVKK:** Kurul'a "en kısa sürede" bildirim; Kurul bunu **72 saat** olarak yorumlamıştır. Etkilenen kişilere de bildirim yapılır.

72 saat kısadır. "Hangi tablolar sızdı, içinde kimler vardı?" sorusunu bu sürede cevaplayabilmek için catalog, lineage ve erişim logları önceden hazır olmalıdır.

### Yurt dışına aktarım

Bulut kullanırken verinin hangi ülkede tutulduğu önemlidir. KVKK'da 2024 değişikliğiyle yurt dışına aktarım yeniden düzenlendi: yeterlilik kararı yoksa **standart sözleşme** gibi uygun güvencelerle aktarım yapılabiliyor ve standart sözleşmenin Kurul'a bildirilmesi gerekiyor. Pratikte veri ekibi için anlamı: bir bulut bölgesi (region) ya da yurt dışındaki bir SaaS aracı seçmeden önce hukuk ekibiyle konuşmak.

### Cezalar

GDPR'da en ağır ihlallerde ceza 20 milyon avroya ya da şirketin dünya çapındaki yıllık cirosunun %4'üne kadar çıkabilir (hangisi büyükse). KVKK'da da idari para cezaları vardır ve tutarları her yıl güncellenir. Ama çoğu şirket için asıl zarar cezadan çok güven kaybıdır.

> **Not:** Bu bölüm hukuki danışmanlık değildir. Kesin kararlar için şirketin hukuk ekibi ve veri sorumlusu (DPO) ile çalışılır. Veri ekibinin işi, bu kuralları sistemde uygulanabilir hâle getirmektir.

## 4. ML ve veri mühendisliğinde nerede karşına çıkar?

| durum | governance / security / compliance karşılığı |
|---|---|
| yeni feature eklemek | feature catalog'da tanım, sahibi ve PII etiketi |
| model eğitim verisi | hangi kişilerin verisi, hangi amaçla toplandı; minimizasyon |
| kredi, işe alım gibi kararlar | otomatik karara itiraz hakkı, açıklanabilirlik, [Fairness](#fairness) |
| silme talebi | eğitim verisinden silinen kişi; model yeniden eğitilir mi? (politikaya göre) |
| LLM'e prompt göndermek | prompt içinde müşteri verisi dışarı çıkıyor mu? Maskeleme |
| analistle veri paylaşmak | k-anonymity, maskeli view'lar |
| bulut seçimi | veri hangi region'da, yurt dışına aktarım var mı |

## 5. Problemler: nasıl fark edilir, nasıl çözülür?

**1. Aynı metrik, farklı sayılar.**
- *Nasıl fark edilir:* İki dashboard aynı ay için farklı churn oranı gösteriyor.
- *Çözüm:* business glossary'de tek tanım, tanımı tek bir dbt modelinde hesaplamak (semantic layer).
- *Örnek:* Pazarlama 30 günlük tanımla %8, finans 90 günlük tanımla %3 buluyor. Ortak tanım 60 gün olarak yazıldı ve iki dashboard da aynı tabloya bağlandı.

**2. Sahipsiz tablolar.**
- *Nasıl fark edilir:* Catalog'da owner alanı boş, son sorgu 1 yıl önce.
- *Çözüm:* owner zorunlu alan olsun; 90 gün sorgulanmayan tablolar arşive taşınsın.
- *Örnek:* 1.200 tablonun 400'ü 6 aydır hiç sorgulanmamış; arşive taşınınca depolama faturası da düştü.

**3. Ham PII'nin yanlış yere sızması.**
- *Nasıl fark edilir:* otomatik PII taraması (e-posta, telefon, TC no desenleri için regex) yeni bir tabloda eşleşme buluyor.
- *Çözüm:* maskelemeyi staging katmanında yapmak, marts'a ham PII taşımamak; CI'da PII taraması.
- *Örnek:* Lineage'da `export_partner.csv` dosyasının ham e-posta içerdiği görüldü; export maskeli tabloya bağlandı.

**4. Fazla yetki.**
- *Nasıl fark edilir:* erişim logları: bir kullanıcının yetkisi olan 50 tablodan son 90 günde sadece 3'ünü kullanması.
- *Çözüm:* least privilege, düzenli yetki gözden geçirme (access review), geçici yetki (just-in-time access).
- *Örnek:* Stajyere verilen admin rolü 6 ay sonra hâlâ duruyordu; çeyreklik access review ile bulundu ve kaldırıldı.

**5. Koda yazılmış şifre.**
- *Nasıl fark edilir:* Git geçmişinde `password=` veya `AKIA…` gibi anahtar desenleri (gitleaks, trufflehog gibi tarayıcılar).
- *Çözüm:* secret manager kullanmak; sızan anahtarı **hemen iptal etmek** (Git geçmişinden silmek yetmez, kopyalanmış olabilir).
- *Örnek:* Public repoya giden bir cloud anahtarı dakikalar içinde botlar tarafından bulunabilir; anahtar iptal edildi ve yenisi secret manager'a kondu.

## 6. Python ile

E-posta için gizli anahtarlı hash (HMAC), PII taraması ve k-anonymity hesabı:

```python
import hmac, hashlib, re
import pandas as pd

SECRET = b"secret-manager-dan-gelen-anahtar"   # koda yazılmaz, örnek amaçlı

def pseudonymize(value: str) -> str:
    """Aynı girdi aynı token'ı verir; anahtarı bilmeyen geri bulamaz."""
    return hmac.new(SECRET, value.lower().encode(), hashlib.sha256).hexdigest()[:16]

PII_PATTERNS = {
    "email": r"[\w.+-]+@[\w-]+\.[\w.]+",
    "tr_phone": r"\b0?5\d{2}[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}\b",
    "tc_no": r"\b[1-9]\d{10}\b",
}

def scan_pii(df: pd.DataFrame, sample=1000):
    """Her sütunda PII desenine uyan değerlerin oranını döndürür."""
    out = {}
    for col in df.select_dtypes("object"):
        s = df[col].dropna().astype(str).head(sample)
        for name, pat in PII_PATTERNS.items():
            share = s.str.contains(pat, regex=True).mean()
            if share > 0.1:
                out[col] = (name, round(share, 2))
    return out

def k_anonymity(df, quasi_ids):
    return int(df.groupby(quasi_ids).size().min())

df = pd.DataFrame({
    "email": ["ayse@mail.com", "mehmet@mail.com", "zeynep@mail.com", "ali@mail.com"],
    "age": [34, 41, 33, 32],
    "city": ["İstanbul", "İstanbul", "Ankara", "Ankara"],
    "spend": [1250, 830, 975, 540],
})
print(scan_pii(df))                              # {'email': ('email', 1.0)}
df["customer_token"] = df["email"].map(pseudonymize)
df["age_band"] = (df["age"] // 10 * 10).astype(str) + "s"
safe = df.drop(columns=["email", "age"])
print(k_anonymity(safe, ["age_band", "city"]))   # 1: İstanbul grupları tek kişilik
```

SQL tarafında maskeli bir view ve rol:

```sql
CREATE VIEW marts.customers_masked AS
SELECT customer_token,
       CONCAT(LEFT(email, 1), '***@', SPLIT_PART(email, '@', 2)) AS email_masked,
       FLOOR(age / 10) * 10 AS age_band,
       city
FROM marts.customers;

CREATE ROLE analyst;
GRANT SELECT ON marts.customers_masked TO analyst;   -- ham tabloya yetki yok
```

## 7. Sık yapılan hatalar

- **"Hash'ledim, artık anonim."** Hash'lenmiş e-posta ya da TC no pseudonymization'dır; tuzsuz hash'ler tahminle geri bulunabilir. Hâlâ kişisel veridir.
- **"Adları sildim, yeter."** Yaş, ilçe ve cinsiyet birleşince kişi bulunabilir. k-anonymity'yi kontrol et.
- **Governance'ı sonraya bırakmak.** 50 tablo varken catalog kurmak kolaydır, 5.000 tablo varken çok zordur.
- **Silme talebini sadece kaynak sistemde yapmak.** Data lake'teki kopyalar, yedekler, feature store ve analistin indirdiği CSV'ler unutulur.
- **Test ortamına production verisi kopyalamak.** Test ortamları genellikle daha az korunur; maskeli ya da sentetik veri kullan.
- **Loglara PII yazmak.** `print(request.json())` gibi bir satır, binlerce e-postayı log sistemine kalıcı olarak yazabilir.

## Kendini test et

<details><summary>1. Bir tabloda e-posta HMAC ile token'a çevrildi, anahtar secret manager'da duruyor. Bu tablo artık KVKK kapsamı dışında mı?</summary>

Hayır. Anahtarı olan biri token'ı kişiyle eşleştirebildiği için bu **pseudonymization**'dır ve veri hâlâ kişisel veridir. Riski azaltır ama yasal kapsamdan çıkarmaz. Kapsamdan çıkmak için gerçek anonymization gerekir: kişiyle bağın geri dönülmez şekilde kopması.
</details>

<details><summary>2. 60 kişi, 50 tablo, 4 rol var. Kişi bazında yetki ile RBAC'ta kaç yetki kaydı yönetilir?</summary>

Kişi bazında: 60 × 50 = 3.000 kayıt. RBAC'ta: 4 rol × 50 tablo = 200 rol-tablo kaydı, artı 60 kişi-rol bağlantısı = 260 kayıt. Biri ekip değiştirince sadece 1 kişi-rol kaydı değişir.
</details>

<details><summary>3. Bir müşteri "verilerimi silin" dedi. Lakehouse'ta `DELETE` çalıştırdın. İş bitti mi?</summary>

Hayır. Time travel için tutulan eski versiyon dosyaları hâlâ diskte; `VACUUM` gibi bir temizlik gerekir. Ayrıca yedekler, feature store, analistlerin indirdiği dosyalar ve partnerlere giden export'lar da lineage ile bulunup temizlenmelidir. Crypto-shredding kullanılıyorsa müşterinin anahtarını silmek bütün kopyaları bir anda okunamaz yapar.
</details>

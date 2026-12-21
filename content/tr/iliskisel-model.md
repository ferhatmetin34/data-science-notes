## Bu konu neden var?

Bir uygulamanın verisini tutmanın en kolay yolu, her şeyi tek bir büyük tabloya yazmaktır: bir veteriner kliniği her muayeneyi tarih, hayvanın adı, sahibinin adı ve telefonu, veterinerin adı ve verilen ilaçlarla birlikte tek satıra yazabilir. Bu tablo ilk hafta işe yarar. Birkaç ay sonra aynı sahibin telefonu otuz satırda tekrar eder; sahip numarasını değiştirdiğinde satırlardan biri unutulur ve klinik aynı kişi için iki farklı numara tutmaya başlar. Hiç muayene olmamış yeni bir veterineri kaydedecek yer yoktur. Son muayene silinince bir ilacın fiyatı da kaybolur.

**Relational modeling**, veriyi bu sorunları baştan önleyecek biçimde tablolara bölme işidir. Her şeyin tek bir yerde tutulmasını, tablolar arasındaki bağların **key**'lerle kurulmasını ve veritabanının bu bağları korumasını sağlar. İkinci yarı ise aynı anda çalışan işlemlerle ilgilidir: iki resepsiyonist aynı anda son aşıyı satarsa ya da iki veteriner aynı anda nöbetten çıkarsa veritabanı ne yapar? Buna **transaction**, **ACID** ve **isolation level** kavramları cevap verir.

Bu sayfa SQL sözdizimine girmez. Amaç, bir tabloyu neden bölüyoruz, hangi bilgiyi nereye koyuyoruz, veritabanı aynı anda gelen işlemleri nasıl yönetiyor ve hangi relational veritabanı aracını ne zaman seçiyoruz sorularını anlamaktır. Sorgu dili [SQL](#sql) sayfasında, analitik ve işlemsel iş yükü farkı [OLTP vs OLAP](#oltp-olap) sayfasında, relational olmayan veritabanları [NoSQL](#nosql) sayfasında, analiz için kurulan star schema ise [Dimensional modeling](#boyutsal-model) sayfasında ele alınır.

## Temel kavramlar: table, row, column, schema

Relational model 1970'te Edgar F. Codd'un önerdiği bir düşüncedir: veri, satırlardan ve sütunlardan oluşan tablolar halinde tutulur ve tablolar birbirine ortak değerler üzerinden bağlanır. Modelin matematikteki adı **relation**'dır, günlük kullanımda buna **table** denir.

- **Table (relation):** Aynı türden şeylerin listesi. Klinikte sahipler bir tablo, hayvanlar başka bir tablodur.
- **Row (tuple, kayıt):** Tablodaki tek bir şey: bir sahip, bir hayvan, bir muayene.
- **Column (attribute):** Her satırın taşıdığı bir özellik: sahibin adı, telefonu.
- **Domain ve data type:** Bir sütunun alabileceği değerler kümesi. Telefon metindir, muayene tarihi tarihtir, ilaç fiyatı sıfırdan büyük bir sayıdır.
- **Schema:** Tabloların, sütunların, türlerin ve tablolar arası bağların tamamı. Veritabanı veri yazılmadan önce bu şemayı bilir; buna **schema-on-write** denir ve NoSQL dünyasındaki schema-on-read yaklaşımından en önemli farklarından biridir.

Relational modelde satırların sırası anlam taşımaz ve her satır kendi değerleriyle tanınabilmelidir. Bu ikinci kural bizi key kavramına götürür.

**Kısaca:** Relational model veriyi tablolarda tutar, her tablo tek bir tür şeyi anlatır ve şema veri yazılmadan önce tanımlanır.

## Keys: bir satırı tanımak ve tabloları bağlamak

**Key**, bir satırı diğerlerinden ayırmaya ya da başka bir tablodaki satıra bağlanmaya yarayan sütun ya da sütunlar grubudur. Klinikte iki sahibin adı Ayşe Kaya olabilir; bu yüzden ad bir key olamaz. Her sahibe verilen bir numara (`owner_id`) ise olabilir.

| Key türü | Ne demek? | Klinik örneği |
|---|---|---|
| **Candidate key** | Satırı tek başına tanımlayabilen, gereksiz sütun içermeyen her sütun grubu | Sahip için `owner_id`; telefon herkes için farklıysa o da adaydır |
| **Primary key (PK)** | Candidate key'ler arasından seçilen asıl kimlik; boş olamaz, tekrar edemez | `owner_id` |
| **Natural key** | Gerçek dünyada zaten var olan bir değer | Hayvanın mikroçip numarası, TC kimlik no |
| **Surrogate key** | Yalnızca tanımlamak için uydurulan, anlamı olmayan değer (sıra numarası, UUID) | `pet_id = 4` |
| **Composite key** | Birden fazla sütunun birlikte oluşturduğu key | Reçete satırı için (`visit_id`, `med_id`) |
| **Foreign key (FK)** | Başka bir tablonun primary key'ini gösteren sütun | Hayvan tablosundaki `owner_id` |

Foreign key'in asıl işi **referential integrity**'dir: hayvan tablosunda `owner_id = 7` yazıyorsa sahip tablosunda 7 numaralı bir sahip bulunmak zorundadır. Veritabanı bu kuralı kendisi denetler; var olmayan bir sahibe hayvan eklemeye ya da hayvanı olan bir sahibi silmeye izin vermez (ya da tanımlanan kurala göre hayvanları da siler, bağlantıyı boşaltır). Bu denetimi uygulama kodunda yapmak da mümkündür, ama veritabanında yapılan denetim farklı uygulamaların, toplu yüklemelerin ve elle yapılan düzeltmelerin hepsine aynı anda uygulanır.

Natural key ile surrogate key arasındaki seçim pratikte sık tartışılır. Natural key anlamlıdır ve fazladan bir sütun gerektirmez, ama gerçek dünyada değişebilir (telefon, e-posta), bazen eksiktir (mikroçipi olmayan kuş) ve uzun olabilir. Surrogate key hiç değişmez ve kısadır, ama tek başına iş kuralını korumaz: aynı mikroçip numarasının iki kez girilmesini engellemek için o sütuna ayrıca bir **unique constraint** koymak gerekir. Yaygın uygulama, surrogate key'i primary key yapmak ve natural key'i unique constraint ile korumaktır.

**Kısaca:** Primary key satırın kimliğidir, foreign key başka bir tablonun kimliğini gösterir ve veritabanı bu bağların kopmamasını garanti eder. Surrogate key'i PK yapıp natural key'i unique tutmak iki dünyanın iyi tarafını birleştirir.

## İlişki türleri ve ER diagram

İki tablo arasındaki bağın türüne **cardinality** denir. Üç temel tür vardır:

- **Bire bir (1:1):** Her A'ya en fazla bir B düşer. Bir veterinerin bir lisans kaydı vardır. Genellikle aynı tabloya konabilir; ayrı tutmanın nedeni çoğu zaman güvenlik ya da seyrek doldurulan sütunlardır.
- **Bire çok (1:N):** Bir A'nın çok sayıda B'si olabilir, her B tek bir A'ya aittir. Bir sahibin birden çok hayvanı vardır, her hayvanın tek sahibi vardır. Foreign key "çok" tarafına, yani hayvan tablosuna konur.
- **Çoka çok (N:M):** Bir muayenede birden çok ilaç verilir, bir ilaç birçok muayenede kullanılır. Relational modelde N:M doğrudan kurulamaz; araya her satırı bir eşleşmeyi anlatan bir **junction table** (bağlantı tablosu, burada `VISIT_MED`) konur ve N:M iki tane 1:N'ye dönüşür.

Bu bağları çizmenin standart yolu **ER diagram**'dır (entity-relationship diagram). Peter Chen'in 1976'da önerdiği gösterimde varlıklar dikdörtgen, ilişkiler eşkenar dörtgen olarak çizilir; bugün yazılım araçlarında daha çok aşağıdaki **crow's foot** gösterimi kullanılır.

```mermaid
erDiagram
    OWNER ||--o{ PET : "sahibidir"
    PET ||--o{ VISIT : "muayene olur"
    VET ||--o{ VISIT : "muayene eder"
    VISIT ||--o{ VISIT_MED : "içerir"
    MEDICATION ||--o{ VISIT_MED : "yazılır"
    OWNER {
        int owner_id PK
        string ad
        string telefon
    }
    PET {
        int pet_id PK
        string ad
        string tur
        int owner_id FK
    }
    VET {
        int vet_id PK
        string ad
        string oda
    }
    VISIT {
        string visit_id PK
        date tarih
        int pet_id FK
        int vet_id FK
    }
    MEDICATION {
        int med_id PK
        string ad
        int fiyat
    }
    VISIT_MED {
        string visit_id PK
        int med_id PK
    }
```

**Grafik nasıl okunur?** Her kutu bir tablodur; içinde sütunlar, türleri ve hangi sütunun primary key (PK) ya da foreign key (FK) olduğu yazar. Çizgilerin uçlarındaki işaretler kaç satırın eşleşebileceğini söyler: çift dikey çizgi (`||`) "tam olarak bir", halka ile kaz ayağı (`o{`) "sıfır ya da daha fazla" demektir. `OWNER ||--o{ PET` satırı şöyle okunur: her hayvanın tam olarak bir sahibi vardır, bir sahibin sıfır ya da daha fazla hayvanı olabilir. `VISIT_MED` tablosunda iki PK vardır; bu, iki sütunun birlikte composite key oluşturduğu anlamına gelir ve aynı ilacın aynı muayeneye iki kez yazılmasını engeller.

Halka (o) **optionality**'yi, yani bağın zorunlu olup olmadığını gösterir. Henüz hiç muayene etmemiş yeni bir veteriner sisteme kaydedilebilir, çünkü `VET` tarafından bakınca muayene sayısı sıfır olabilir. Bu küçük işaret, aşağıda göreceğimiz insert anomaly'nin bu tasarımda neden ortaya çıkmadığını da açıklar.

**Kısaca:** 1:N bağda foreign key "çok" tarafına gider, N:M bağ bir junction table ile iki 1:N'ye bölünür. ER diagram bu kararları kod yazmadan önce görmeyi ve tartışmayı sağlar.

## Normalization: her bilgiyi tek bir yerde tutmak

**Normalization**, bir tabloyu tekrar eden bilgiden arındırmak için adım adım daha küçük tablolara bölme işlemidir. Her adımın bir adı vardır: birinci, ikinci, üçüncü normal form (1NF, 2NF, 3NF) ve onların ötesindekiler. Amaç daha az yer kaplamak değil, **anomali**leri önlemektir: bir bilgi birden çok yerde tutulduğunda, kopyalardan biri güncellenip diğeri unutulabilir.

### Başlangıç: tek tablo ve üç anomali

Kliniğin ilk tablosu şöyle olsun (5 muayene):

| visit_id | tarih | hayvan | tür | sahip | telefon | veteriner | oda | ilaçlar |
|---|---|---|---|---|---|---|---|---|
| V1 | 02.03 | Pamuk | kedi | Ayşe Kaya | 0532-111 | Dr. Demir | Oda 1 | Antibiyotik, Vitamin |
| V2 | 05.03 | Karabaş | köpek | Mehmet Öz | 0533-222 | Dr. Arslan | Oda 2 | Kuduz aşısı |
| V3 | 09.03 | Pamuk | kedi | Ayşe Kaya | 0532-111 | Dr. Arslan | Oda 2 | Vitamin |
| V4 | 12.03 | Zeytin | kedi | Ayşe Kaya | 0532-111 | Dr. Demir | Oda 1 | Antibiyotik, Ağrı kesici |
| V5 | 15.03 | Boncuk | muhabbet kuşu | Elif Can | 0535-333 | Dr. Demir | Oda 1 | Vitamin |

İlaç fiyatları Antibiyotik 180, Vitamin 90, Kuduz aşısı 250, Ağrı kesici 120 TL'dir. Bu tabloda üç tür sorun vardır:

- **Update anomaly:** Ayşe Kaya'nın telefonu üç satırda yazılıdır. Numara değişince üçünün de güncellenmesi gerekir; biri unutulursa veritabanı aynı kişi için iki numara tutar ve hangisinin doğru olduğu artık bilinemez.
- **Insert anomaly:** Kliniğe yeni katılan ve henüz kimseyi muayene etmemiş Dr. Yıldız'ı ve odasını kaydedecek bir satır yoktur, çünkü her satır bir muayenedir.
- **Delete anomaly:** V2 silinirse kliniğin Kuduz aşısını 250 TL'ye sattığı bilgisi de silinir (ilaç yalnızca bu muayenede geçiyor).

Bu üç anomalinin ortak nedeni, bir tablonun birden fazla türde şeyi (muayene, hayvan, sahip, veteriner, ilaç) aynı anda anlatmasıdır.

### Functional dependency

Normal formları tanımlamak için tek bir kavram yeterlidir. Bir sütunun değeri başka bir sütunun değeriyle kesin olarak belirleniyorsa, aralarında bir **functional dependency** (fonksiyonel bağımlılık) vardır:

$$X \rightarrow Y$$

**Terimler:**
- $X$: belirleyen (determinant) sütun ya da sütunlar. Örnekte `sahip`.
- $Y$: belirlenen sütun ya da sütunlar. Örnekte `telefon`.
- $\rightarrow$: "$X$'in her değeri $Y$ için tek bir değere karşılık gelir" demektir. Aynı $X$ değerine sahip iki satırın $Y$ değeri de aynı olmak zorundadır.

Tablomuzda `ilaç → fiyat`, `visit_id → tarih`, `hayvan → sahip`, `sahip → telefon` ve `veteriner → oda` bağımlılıkları vardır; `visit_id → ilaç` yoktur, çünkü bir muayenede birden çok ilaç verilebilir. Bağımlılıklar verinin anlamından gelir, tablodaki değerlere bakarak tahmin edilmez: beş satırlık örnekte her sahibin tek telefonu var diye bu kuralı koymayız, klinik bir sahibe tek iletişim numarası tuttuğu için koyarız. Python bölümündeki kod bu bağımlılıkları satır satır kontrol eder.

**Kısaca:** $X \rightarrow Y$, "$X$'i bilirsem $Y$'yi bilirim" demektir. Normalization, her bağımlılığın belirleyeni key olan bir tabloda yaşamasını sağlar.

### Adım adım 1NF, 2NF, 3NF

Aşağıdaki tablo her adımda neyin neden değiştiğini ve sonucun ne olduğunu gösterir. Sayılar Python bölümündeki kodla hesaplanmıştır.

| Adım | Kural (sade Türkçe) | Bu örnekte ne bozuk? | Ne yapılır? | Sonuç |
|---|---|---|---|---|
| Flat | (kural yok) | `ilaçlar` hücresinde virgülle ayrılmış liste var | – | 1 tablo, 5 satır; Ayşe'nin telefonu 3 hücrede |
| **1NF** | Her hücrede tek bir değer olur, tekrarlayan grup olmaz, satırlar bir key ile tanınır | Liste hücresi | Listeyi satırlara aç; key artık (`visit_id`, `ilaç`) | 1 tablo, 7 satır; Ayşe'nin telefonu 5 hücrede, Vitamin fiyatı 3 hücrede |
| **2NF** | 1NF + key'in bir parçasına bağlı sütun olmaz (partial dependency yok) | `fiyat` yalnızca `ilaç`'a, `tarih`/`hayvan`/`sahip` yalnızca `visit_id`'ye bağlı | İlacı ve muayeneyi ayrı tablolara taşı | VISIT, MEDICATION, VISIT_MED; fiyat 1 hücrede |
| **3NF** | 2NF + key olmayan bir sütun başka bir key olmayan sütuna bağlı olmaz (transitive dependency yok) | `visit_id → hayvan → sahip → telefon` zinciri, `visit_id → veteriner → oda` zinciri | Sahibi, hayvanı ve veterineri ayrı tablolara taşı | 6 tablo; telefon 1 hücrede |

3NF sonunda tablolar şunlardır (satır × sütun): OWNER 3 × 2, PET 4 × 3, VET 2 × 2, MEDICATION 4 × 2, VISIT 5 × 4, VISIT_MED 7 × 2. Bu, yukarıdaki ER diagram'ın ta kendisidir. Üç anomali de ortadan kalkmıştır: telefon tek satırdadır, Dr. Yıldız muayenesi olmadan VET tablosuna eklenebilir, V2 silindiğinde Kuduz aşısının fiyatı MEDICATION tablosunda kalır.

```mermaid
flowchart LR
    A["Flat tablo<br/>liste hücreleri"] -->|"tek değer kuralı"| B["1NF<br/>key: visit_id + ilaç"]
    B -->|"key'in parçasına<br/>bağlı sütunları ayır"| C["2NF<br/>VISIT, MEDICATION,<br/>VISIT_MED"]
    C -->|"key olmayan sütuna<br/>bağlı sütunları ayır"| D["3NF<br/>OWNER, PET, VET,<br/>VISIT, MEDICATION,<br/>VISIT_MED"]
```

Bu süreci hatırlamanın klasik bir yolu vardır: 3NF'teki her key olmayan sütun "key'e, bütün key'e ve key'den başka hiçbir şeye" bağlıdır. "Key'e" 1NF'i, "bütün key'e" 2NF'i, "başka hiçbir şeye" 3NF'i karşılar.

### 3NF'in ötesi: BCNF, 4NF ve 5NF

**BCNF** (Boyce–Codd normal form), 3NF'in biraz daha sıkı hâlidir: her functional dependency'nin sol tarafı bir candidate key olmalıdır. 3NF ile arasındaki fark yalnızca birden fazla candidate key'in birbiriyle örtüştüğü nadir durumlarda ortaya çıkar. Örneğin her veteriner tek bir uzmanlık alanında çalışıyor ve her hayvan her uzmanlık için tek bir veterinere gidiyorsa (`hayvan`, `uzmanlık`) → `veteriner` ve `veteriner` → `uzmanlık` bağımlılıkları vardır; ikincisinin sol tarafı key değildir. Bu tablo 3NF'tir ama BCNF değildir; ayırmak, (`hayvan`, `uzmanlık`) kuralını tek bir tabloda denetleme imkânını kaybettirir. Bu yüzden pratikte çoğu tasarım 3NF'te durur.

**4NF** birbirinden bağımsız iki çok değerli bilginin (bir hayvanın alerjileri ve aşı takvimi gibi) aynı tabloda çapraz çarpılmasını, **5NF** ise üç ya da daha fazla tablonun ancak birlikte doğru bilgiyi verdiği durumları ele alır. Gerçek projelerde bunlarla nadiren karşılaşılır, ama "aynı tabloda birbirinden bağımsız iki liste tutma" kuralı akılda tutulmaya değer.

**Kısaca:** 1NF hücreleri tek değerli yapar, 2NF key'in bir parçasına bağlı sütunları, 3NF key olmayan sütuna bağlı sütunları ayırır. Çoğu işlemsel veritabanı için hedef 3NF'tir.

### Ölçek büyüyünce: hücre sayısı ve güncelleme maliyeti

Küçük örnekte fark birkaç hücredir. Klinik büyüyünce ne olur? 200 sahip, sahip başına 2 hayvan, hayvan başına 3 muayene ve muayene başına 2 ilaç alalım (400 hayvan, 1.200 muayene, 2.400 reçete satırı; 8 veteriner, 40 ilaç):

| Biçim | Saklanan hücre | Bir sahibin telefonu değişince güncellenen satır |
|---|---|---|
| Flat | 12.000 | 6 |
| 1NF | 24.000 | 12 |
| 2NF | 14.520 | 6 |
| 3NF | 11.944 | 1 |

Bu tablo iki şeyi gösterir. Birincisi, 1NF normalization'ın en "pahalı" anıdır: listeyi satırlara açmak her şeyi ilaç sayısı kadar kopyalar, hücre sayısı iki katına çıkar. Flat tablonun az hücre kullanması bir yanılgıdır; o hücreler liste taşıdığı için içlerinde arama yapmak, bir ilaç için toplam satış hesaplamak ya da fiyatı denetlemek zordur. İkincisi, 3NF'te bir bilgiyi güncellemek ölçekten bağımsız olarak tek satırdır. Simülasyonda sahip başına hayvan ve hayvan başına muayene sayısını artırarak 1NF'teki güncelleme sayısının nasıl çarpılarak büyüdüğünü görebilirsin.

## Denormalization: bilerek tekrar etmek

Normalization'ın bir bedeli vardır: bilgiyi okumak için tabloları yeniden birleştirmek (**join**) gerekir. "Ayşe Kaya'nın Mart ayındaki muayenelerinde ödediği toplam tutar" sorusu 3NF'te beş tabloyu birleştirir. Bunu saniyede binlerce kez soran bir ekran ya da milyonlarca satırı tarayan bir rapor için bu birleştirme maliyetli olabilir.

**Denormalization**, okumayı hızlandırmak için bir bilgiyi bilerek birden çok yerde tutmaktır. Normalize edilmemiş bir tasarımdan farkı, bunun bir karar olması ve tekrarın nasıl güncel tutulacağının da tasarlanmasıdır. Yaygın biçimleri şunlardır:

- **Önceden hesaplanmış alanlar:** Muayene tablosunda toplam tutarı tutmak, her seferinde reçete satırlarını toplamamak için.
- **Tarihsel kopya:** Faturaya ilacın o günkü fiyatını yazmak. Bu aslında bir anomali değildir, çünkü faturadaki fiyat "o gün ödenen tutar" anlamına gelir ve fiyat değişince değişmemelidir. Aynı görünen iki değerin farklı anlamları olabilir.
- **Analiz tabloları:** Veri ambarında star schema ya da tek geniş tablo (One Big Table). Bu tablolar çoğunlukla günde bir kez yeniden üretildiği için tekrarın güncel tutulması kolaydır; ayrıntılar [Dimensional modeling](#boyutsal-model) sayfasında.
- **Materialized view ve cache:** Veritabanının ya da uygulamanın birleştirilmiş sonucu saklayıp belirli aralıklarla yenilemesi.

Her denormalization'ın sorusu aynıdır: kopya nasıl ve ne sıklıkla güncellenecek, güncellenmezse ne olur? Toplam tutarı tutan bir sütun, reçeteye ilaç eklendiğinde aynı transaction içinde güncellenmezse yanlış rapor üretir.

**Kısaca:** Önce normalize et, ölçüp yavaşlığı gördüğün yerde bilerek denormalize et ve kopyayı güncel tutacak mekanizmayı da kur. İşlemsel sistemlerde 3NF, analitik sistemlerde denormalize tablolar yaygındır.

## Transaction ve ACID

Bir **transaction**, veritabanında birlikte yapılması gereken işlemlerin tek bir bütün olarak ele alınmasıdır. Klinikte muayene sonunda üç şey birlikte olur: muayene ücreti (600 TL) hasta hesabına yazılır, kullanılan aşı stoktan düşülür ve bir fatura satırı oluşturulur. Bunların yarısının olup yarısının olmaması kabul edilemez: aşı stoktan düşüp fatura kesilmezse para kaybolur, fatura kesilip stok düşmezse stok sayımı yanlış çıkar.

Relational veritabanları transaction'lara dört garanti verir; baş harfleri **ACID**'dir:

| Harf | Ne demek? | Klinik örneği | Veritabanı bunu nasıl sağlar? |
|---|---|---|---|
| **Atomicity** (bölünmezlik) | Transaction ya bütünüyle olur ya hiç olmaz | Stok düştükten sonra sunucu çökerse ücret ve fatura da yazılmamış sayılır, stok geri gelir | Yarım kalan işlemler geri alınır (rollback); bunun için değişiklikler önceden kaydedilir |
| **Consistency** (tutarlılık) | Transaction veritabanını bir geçerli durumdan başka bir geçerli duruma taşır | Stok eksiye düşemez, fatura var olmayan bir muayeneyi gösteremez | Constraint'ler: primary key, foreign key, unique, check (`stok >= 0`) |
| **Isolation** (yalıtım) | Aynı anda çalışan transaction'lar birbirinin yarım kalmış işlerini görmez ve birbirini bozmaz | İki resepsiyonist aynı anda son aşıyı satamaz | Kilitler (locking) ya da çoklu sürüm (MVCC); ne kadar sıkı olacağını isolation level belirler |
| **Durability** (kalıcılık) | Commit edilen değişiklik elektrik kesilse de kaybolmaz | "Ödeme alındı" mesajı gösterildiyse ödeme kayıtlıdır | Write-ahead log (WAL): değişiklik önce diskteki log'a yazılır, commit ancak log diske ulaşınca onaylanır |

**Write-ahead log (WAL)** atomicity ile durability'nin ortak temelidir. Veritabanı bir sayfayı değiştirmeden önce "şu satırı şu değere çevireceğim" kaydını sıralı bir log dosyasına yazar. Çökme sonrası açılışta log okunur: commit kaydı olan transaction'lar yeniden uygulanır (redo), commit kaydı olmayanlar geri alınır (undo). Sıralı yazmak rastgele sayfa güncellemekten çok daha hızlı olduğu için WAL performansa da yardım eder. Replication'ın çoğu da bu log'un başka sunuculara gönderilmesiyle çalışır.

Consistency harfi diğerlerinden farklıdır. Atomicity, isolation ve durability veritabanının kendi garantileridir; consistency ise kısmen uygulamaya aittir. Veritabanı `stok >= 0` kuralını denetleyebilir, ama "nöbette en az bir veteriner kalmalı" gibi birden çok satıra yayılan bir iş kuralını tanımlamak çoğu zaman uygulamanın işidir. Martin Kleppmann bu yüzden C harfinin ACID'e "kısaltma tamamlansın diye" girdiğini söyler. Aşağıda isolation zayıf seçilince bu kuralın nasıl bozulabileceğini göreceğiz.

**Kısaca:** Transaction birlikte olması gereken işleri tek bir bütün yapar. Atomicity ve durability WAL ile, consistency constraint'lerle, isolation kilitler ya da MVCC ile sağlanır.

## Isolation levels: aynı anda çalışan transaction'lar

Tam isolation, transaction'ların sanki sırayla, biri bitip öbürü başlıyormuş gibi çalışmasıdır; buna **serializable** denir. Ama bunu sağlamak bekleme ve iptal demektir, bu yüzden veritabanları daha gevşek seviyeler de sunar ve çoğu varsayılan olarak gevşek bir seviyede çalışır. Bir seviyenin ne kadar gevşek olduğu, hangi **anomali**lere izin verdiğiyle ölçülür.

### Anomaliler

- **Dirty read:** Bir transaction, başka bir transaction'ın henüz commit etmediği bir değeri okur. Yazan transaction sonra geri alınırsa okuyan, hiç var olmamış bir değere göre karar vermiş olur.
- **Non-repeatable read:** Bir transaction aynı satırı iki kez okur ve arada başka bir transaction o satırı değiştirip commit ettiği için iki farklı değer görür.
- **Phantom:** Bir transaction bir koşula uyan satırları sayar ("15 Mart'taki randevular"), arada başka bir transaction o koşula uyan yeni bir satır ekler ve ikinci sayım farklı çıkar. Non-repeatable read'den farkı, değişenin var olan bir satır değil, koşula uyan satırların kümesi olmasıdır.
- **Lost update:** İki transaction aynı değeri okur, ikisi de okuduğu değere göre yeni bir değer hesaplayıp yazar; ikinci yazan, birincinin değişikliğini ezer.
- **Write skew:** İki transaction aynı bilgileri okuyup bir kuralın sağlandığına karar verir, sonra farklı satırlara yazar. Her biri tek başına kuralı korur, ikisi birlikte bozar. Satırlar farklı olduğu için yazma çakışması yoktur ve bu yüzden yakalanması en zor anomalidir.

### Lost update adım adım

Kuduz aşısının stoğu 10 doz. İki resepsiyonist aynı anda birer doz satıyor ve uygulama "stoğu oku, bir eksiğini yaz" mantığıyla çalışıyor.

| Adım | T1 (resepsiyon 1) | T2 (resepsiyon 2) | Commit edilmiş stok |
|---|---|---|---|
| 1 | stoğu okur → 10 | | 10 |
| 2 | | stoğu okur → 10 | 10 |
| 3 | 10 − 1 = 9 yazar | | 10 |
| 4 | commit | | 9 |
| 5 | | 10 − 1 = 9 yazar | 9 |
| 6 | | commit | **9 (doğrusu 8)** |

```mermaid
sequenceDiagram
    participant T1 as T1 resepsiyon 1
    participant DB as Veritabanı (stok)
    participant T2 as T2 resepsiyon 2
    T1->>DB: oku
    DB-->>T1: 10
    T2->>DB: oku
    DB-->>T2: 10
    T1->>DB: 9 yaz, commit
    T2->>DB: 9 yaz, commit
    Note over DB: iki satış, stok yalnızca 1 azaldı
```

Read committed seviyesinde bu tablo aynen gerçekleşir: T2'nin okuduğu 10 commit edilmiş bir değerdir, yani hiçbir kural çiğnenmemiştir, ama sonuç yanlıştır. Repeatable read (PostgreSQL'deki biçimiyle snapshot isolation) 5. adımda T2'nin, okuduğundan beri başka bir transaction'ın değiştirip commit ettiği bir satırı ezmeye çalıştığını fark eder ve T2'yi bir **serialization failure** hatasıyla iptal eder. Uygulama T2'yi baştan çalıştırır, stoğu 9 okur ve 8 yazar.

### Write skew adım adım

Kliniğin kuralı: gece en az bir veteriner nöbette kalmalı. Dr. Demir ve Dr. Arslan nöbette (ikisi de 1). İkisi aynı anda "nöbetten çık" düğmesine basıyor; uygulama önce nöbetçi sayısını kontrol ediyor, iki ya da daha fazlaysa çıkışa izin veriyor.

| Adım | T1 (Dr. Demir) | T2 (Dr. Arslan) | Commit edilmiş durum |
|---|---|---|---|
| 1–2 | Demir 1, Arslan 1 okur → toplam 2 | | Demir 1, Arslan 1 |
| 3–4 | | Demir 1, Arslan 1 okur → toplam 2 | Demir 1, Arslan 1 |
| 5 | Demir = 0 yazar | | Demir 1, Arslan 1 |
| 6 | commit | | Demir 0, Arslan 1 |
| 7 | | Arslan = 0 yazar | Demir 0, Arslan 1 |
| 8 | | commit | **Demir 0, Arslan 0 (nöbetçi yok)** |

T1 yalnızca Demir'in satırına, T2 yalnızca Arslan'ın satırına yazdı; aynı satıra yazan olmadığı için snapshot isolation burada bir çakışma görmez ve iki commit'i de kabul eder. Serializable seviyesi ise T2'nin okuduğu bir satırın (Demir'in) T2 çalışırken T1 tarafından değiştirildiğini fark eder ve T2'yi iptal eder. Aynı sorun bir randevu saatinin iki kez verilmesinde, bir kullanıcı adının iki kişi tarafından alınmasında ya da bir kartın limitinin aşılmasında da karşımıza çıkar.

### Seviyeler ve izin verdikleri anomaliler

Aşağıdaki tablo, simülasyonun ve Python kodunun dört senaryoyu dört seviyede çalıştırdığı sonuçtur. Model PostgreSQL'in davranışını izler.

| Senaryo | read uncommitted | read committed | repeatable read | serializable |
|---|---|---|---|---|
| dirty read | anomali | engellendi | engellendi | engellendi |
| non-repeatable read | anomali | anomali | engellendi | engellendi |
| lost update | anomali (stok 9) | anomali (stok 9) | T2 iptal | T2 iptal |
| write skew | anomali (nöbetçi 0) | anomali (nöbetçi 0) | anomali (nöbetçi 0) | T2 iptal |

**Tablo nasıl okunur?** Sağa gittikçe seviye sıkılaşır ve daha az anomaliye izin verilir. "T2 iptal" sonucu bir hata değil, korumanın kendisidir: veritabanı yanlış sonuç üretmek yerine transaction'lardan birini durdurur ve uygulamanın onu yeniden denemesini bekler. Bu yüzden repeatable read ya da serializable kullanan bir uygulamanın serialization failure hatalarını yakalayıp yeniden deneme mantığı olmak zorundadır. Read uncommitted PostgreSQL'de aslında read committed gibi davranır; tablodaki sütun, seviyenin standartta izin verdiği davranışı göstermek için ayrı tutulmuştur.

### Bu garantiler nasıl sağlanır: locking ve MVCC

Veritabanlarının isolation sağlamak için iki temel yolu vardır.

**Locking (kilitleme)**, özellikle **two-phase locking (2PL)**, bir transaction'ın okuduğu satırlara paylaşımlı, yazdığı satırlara özel kilit koymasına ve bu kilitleri commit'e kadar bırakmamasına dayanır. Yazan, okuyanları; okuyan, yazanları bekletir. Serializable sonucu doğal olarak verir, ama bekleme süresi uzar ve iki transaction birbirinin kilidini beklerse **deadlock** oluşur; veritabanı bunu fark edip birini iptal eder.

**MVCC (multi-version concurrency control)** her satırın birden çok sürümünü tutar. Her transaction başladığı andaki commit edilmiş verinin bir görüntüsünü (**snapshot**) okur; yazanlar yeni sürüm oluşturur. Bu sayede okuyanlar yazanları, yazanlar okuyanları bekletmez. Snapshot isolation lost update'i yakalar (aynı satıra yazan ikinci transaction iptal edilir) ama write skew'u yakalamaz. PostgreSQL 9.1'den beri serializable seviyesinde **Serializable Snapshot Isolation (SSI)** kullanır: snapshot'a ek olarak hangi transaction'ın hangi satırı okuduğunu izler ve tehlikeli bir okuma–yazma örüntüsü görürse birini iptal eder. Eski sürümlerin bir süre sonra temizlenmesi gerekir; PostgreSQL'de bunu `VACUUM` işlemi yapar.

| | Locking (2PL) | MVCC / snapshot |
|---|---|---|
| Okuma ile yazma | Birbirini bekletir | Birbirini bekletmez |
| Çakışmada ne olur? | Bekleme, deadlock'ta iptal | İkinci yazan ya da tehlikeli örüntüdeki transaction iptal |
| Ek maliyet | Kilit yönetimi | Eski sürümleri saklama ve temizleme |
| Kim kullanır? | SQL Server (varsayılan read committed), eski sistemler | PostgreSQL, Oracle, MySQL InnoDB, SQL Server snapshot seçenekleri |

### Pratikte anomalileri önlemenin yolları

Her uygulamayı serializable seviyesinde çalıştırmak gerekmez. Sık görülen sorunlar için daha hafif çözümler vardır:

- **Atomik güncelleme:** "Oku, hesapla, yaz" yerine değişikliği veritabanına tek adımda yaptırmak ("stoğu bir azalt"). Veritabanı bu tek adımı satırı kilitleyerek yaptığı için lost update oluşmaz.
- **Okurken kilitlemek:** Değiştirilecek satırı okurken kilitlemek (explicit lock). İkinci transaction birincinin commit'ini bekler ve güncel değeri okur.
- **Constraint:** Kuralı veritabanına yazmak. `stok >= 0` check constraint'i stok eksiye düşecekse transaction'ı reddeder; bir randevu saati için unique constraint aynı saatin iki kez verilmesini engeller ve write skew'un birçok örneğini çözer.
- **Optimistic concurrency:** Satıra bir sürüm numarası koymak ve "sürüm hâlâ okuduğum sürümse yaz" demek. Sürüm değişmişse uygulama işlemi yeniden dener. Çakışmanın nadir olduğu web uygulamalarında yaygındır.
- **Serializable + yeniden deneme:** Kural birçok satıra yayılıyorsa ve yukarıdakiler yetmiyorsa en güvenli yol.

**Kısaca:** Isolation level, hızla doğruluk arasında bir ayardır. Read committed çoğu veritabanının varsayılanıdır ve lost update ile write skew'a izin verir; bunlar atomik güncelleme, kilit, constraint ya da serializable ile önlenir.

## Relational veritabanı araçları ve farkları

Bütün relational veritabanları aynı modeli kullanır ve SQL konuşur, ama lisans, ölçeklenme biçimi, varsayılan davranış ve ekosistem bakımından birbirinden ayrılır.

| Araç | Lisans ve maliyet | Güçlü yanları | Zayıf yanları | Varsayılan isolation | Tipik kullanım |
|---|---|---|---|---|---|
| **PostgreSQL** | Açık kaynak, serbest lisans | Standartlara bağlılık, zengin veri türleri (JSONB, dizi, coğrafi veri için PostGIS), eklenti sistemi, SSI ile gerçek serializable | Tek sunucuda yazma ölçeği sınırlı; büyük ölçekte VACUUM ve bağlantı yönetimi bilgi ister | read committed | Genel amaçlı uygulama veritabanı, coğrafi veri, yeni projelerde çoğu zaman ilk tercih |
| **MySQL / MariaDB** | Açık kaynak (MySQL'in ticari sürümü de var); MariaDB, MySQL Oracle'a geçince ayrılan topluluk çatalıdır | Okuma ağırlıklı web uygulamalarında hızlı ve yaygın, replication kurulumu kolay, barındırma hizmetlerinde her yerde | Gelişmiş SQL özellikleri ve standartlara uyumda PostgreSQL'in gerisinde kaldığı alanlar var | repeatable read (InnoDB) | Web uygulamaları, içerik yönetim sistemleri, e-ticaret |
| **Oracle Database** | Ticari, lisansı pahalı | Büyük kurumsal iş yüklerinde olgunluk, RAC ile çok sunuculu tek veritabanı, kapsamlı yedekleme ve güvenlik araçları | Maliyet, tedarikçiye bağımlılık | read committed | Bankacılık, telekom, kurumsal kaynak planlama (ERP) |
| **Microsoft SQL Server** | Ticari; ücretsiz Express sürümü sınırlı | Windows ve Microsoft ekosistemiyle (Power BI, Azure) sıkı entegrasyon, iyi araçlar | Lisans maliyeti, Linux desteği görece yeni | read committed (kilit tabanlı; snapshot seçeneği açılabilir) | Kurumsal iç uygulamalar, Microsoft altyapısı olan şirketler |
| **SQLite** | Kamu malı (public domain) | Sunucusuz, tek dosya, sıfır kurulum; telefonlarda ve tarayıcılarda gömülü | Aynı anda tek yazar; çok kullanıcılı sunucu veritabanı değildir | serializable | Mobil uygulamalar, masaüstü uygulamalar, testler, küçük araçlar |
| **Distributed SQL** (CockroachDB, YugabyteDB, Google Spanner) | Açık kaynak çekirdek ve ticari bulut hizmetleri | Birden çok sunucu ve bölgeye yatay ölçeklenme, sunucu kaybında otomatik devam, ACID korunur | Her yazma için sunucular arası uzlaşma gerektiği için tek sunucuya göre daha yüksek gecikme, işletme karmaşıklığı | serializable (çoğunda) | Küresel uygulamalar, tek sunucuya sığmayan işlemsel veri |

Bu tablodaki araçların hepsi **işlemsel** (OLTP) veritabanlarıdır: çok sayıda küçük okuma ve yazmayı tutarlı biçimde yapmak için tasarlanmışlardır. Milyonlarca satırı tarayıp özetleyen analitik sorgular için tasarlanan sütunlu veri ambarları (Snowflake, BigQuery, Redshift) ve sorgu motorları (Trino) da SQL konuşur, ama farklı bir iş yükü için kurulmuştur; bu ayrım [OLTP vs OLAP](#oltp-olap) ve [Trino/Presto](#trino-mpp) sayfalarındadır.

Seçim için birkaç pratik soru yol gösterir. Şirkette zaten bir veritabanı ve onu işleten bir ekip varsa, teknik farklar çoğu zaman bu bilgiden daha az önemlidir. Yeni bir projede belirgin bir neden yoksa PostgreSQL güvenli bir başlangıçtır. Veri tek bir cihazda kalacaksa SQLite yeterlidir. Veri tek sunucuya sığmıyor ya da uygulamanın birden çok bölgede kesintisiz çalışması gerekiyorsa distributed SQL düşünülür; ama ondan önce tek sunucunun dikeyde ve okuma replikalarıyla ne kadar gidebildiğine bakmak gerekir, çünkü çoğu uygulama sanıldığından çok daha uzun süre tek sunucuya sığar.

**Kısaca:** PostgreSQL genel amaçlı varsayılan, MySQL web dünyasının yaygın aracı, Oracle ve SQL Server kurumsal ekosistemlerin tercihi, SQLite gömülü kullanım, distributed SQL ise tek sunucuya sığmayan işlemsel veri içindir.

## Relational model ne zaman, ne zaman başka bir şey?

Relational model, verinin yapısı önceden bilindiğinde, varlıklar arasında çok sayıda bağ olduğunda ve tutarlılığın kritik olduğu durumlarda (para, stok, randevu, sağlık kaydı) en iyi seçimdir. Join ve transaction desteği, verinin farklı açılardan sorgulanabilmesini ve kuralların tek bir yerde korunmasını sağlar.

Başka bir modele bakmanın nedenleri genellikle şunlardır: veri yapısı kayıttan kayda çok değişiyorsa (her ürünün farklı özellik listesi), veri hep bir anahtarla bütün hâlinde okunuyorsa (kullanıcı oturumu, sepet), yazma hacmi tek sunucunun kaldıramayacağı kadar büyükse ve biraz gecikmeli tutarlılık kabul edilebiliyorsa (sensör ölçümleri, tıklama kayıtları) ya da veri esas olarak bağlantılardan oluşuyorsa (sosyal ağ, dolandırıcılık ağı). Bu durumlar için key-value, document, wide-column ve graph veritabanları [NoSQL](#nosql) sayfasında anlatılır. Tam metin arama için [Elasticsearch](#arama-motorlari) gibi arama motorları kullanılır.

Bu seçim çoğu zaman "ya o ya bu" değildir. Bugünkü relational veritabanları JSON sütunlarını da destekler (PostgreSQL'de JSONB), yani yapısı değişken bir alan relational bir tablonun içinde tutulabilir. Büyük sistemlerin çoğu da birden çok veritabanı kullanır: siparişler PostgreSQL'de, ürün araması Elasticsearch'te, oturumlar Redis'te. Buna **polyglot persistence** denir.

## Artıları ve eksileri

| | Artıları | Eksileri |
|---|---|---|
| **Normalization (3NF)** | Her bilgi tek yerde; update, insert ve delete anomalisi yok; şema iş kurallarını belgeler | Okumak için join gerekir; çok tablolu sorgular yazması ve hızlandırması zor olabilir |
| **Denormalization** | Hızlı okuma, basit raporlar | Kopyaları güncel tutma sorumluluğu, tutarsızlık riski, daha fazla depolama |
| **Constraint'ler (PK, FK, unique, check)** | Kurallar her yazma yolunda aynı denetlenir, bozuk veri girmez | Yazma maliyeti biraz artar; toplu yüklemelerde sıralama ve geçici devre dışı bırakma gerekebilir |
| **Güçlü isolation (serializable)** | Anomaliler düşünülmeden doğru sonuç | Daha fazla iptal ve bekleme, yeniden deneme mantığı zorunlu |
| **Gevşek isolation (read committed)** | Yüksek eşzamanlılık, az iptal | Lost update ve write skew için uygulama ayrıca önlem almalı |
| **Relational model genel olarak** | Olgun araçlar, ACID, esnek sorgulama, geniş bilgi birikimi | Şema değişikliği planlama ister; çok büyük yazma hacminde yatay ölçekleme zor |

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş | Bu sayfada |
|---|---|---|---|
| Repeatable read ne garanti eder? | ANSI SQL standardı repeatable read'de phantom'a izin verir | PostgreSQL'in repeatable read'i snapshot isolation'dır ve phantom'ı da engeller; MySQL InnoDB snapshot okumalarında phantom görmez, ama okurken kilitleyen sorgularda farklı davranır | PostgreSQL davranışı esas alındı, farklar belirtildi |
| Lost update hangi seviyede engellenir? | PostgreSQL repeatable read ikinci yazanı iptal eder | MySQL InnoDB repeatable read'de güncelleme en son commit edilmiş değer üzerinden yapılır ve "oku, hesapla, yaz" örüntüsünde lost update oluşabilir | Simülasyon PostgreSQL'i izler; MySQL'de atomik güncelleme ya da kilit önerilir |
| Oracle'ın "serializable" seviyesi | Oracle belgeleri bu seviyeyi serializable olarak adlandırır | Akademik literatür (Berenson ve arkadaşları, 1995; Kleppmann) bunun snapshot isolation olduğunu ve write skew'a izin verdiğini belirtir | Seviye adına değil, izin verdiği anomaliye bakılmalı |
| ACID'deki C | Ders kitapları (Silberschatz, Elmasri–Navathe) consistency'yi veritabanı garantisi olarak sayar | Kleppmann, tutarlılığın büyük ölçüde uygulamanın iş kuralı olduğunu, veritabanının yalnızca tanımlanan constraint'leri koruyabileceğini söyler | İkisi birlikte: constraint'ler veritabanında, çok satırlı kurallar isolation ve uygulama ile korunur |
| Hedef normal form | Klasik metinler (Date, Elmasri–Navathe) BCNF'i ideal hedef olarak sunar | Uygulama odaklı kaynaklar 3NF'te durmayı, bağımlılık korumasını kaybettiren BCNF ayrıştırmasından kaçınmayı önerir | 3NF varsayılan hedef, BCNF farkı örnekle gösterildi |
| Surrogate mı natural key mi? | Bir kesim surrogate key'i her tabloda varsayılan yapar | Diğer kesim anlamlı ve değişmeyen bir natural key varsa onu PK yapmayı, fazladan sütundan kaçınmayı savunur | Surrogate PK + natural key için unique constraint önerildi |

<!-- sim -->

## Python ile

Aşağıdaki kod üç şeyi doğrular: küçük klinik tablosundaki functional dependency'leri ve normal formlara ayrışmayı, büyük ölçekteki hücre sayılarını (formülü rastgele üretilmiş veriyle sınayarak) ve dört eşzamanlılık senaryosunun dört isolation level'daki sonucunu. Son bölüm, PostgreSQL'in kurallarını taklit eden küçük bir modeldir: her satırın sürümleri tutulur, read committed en son commit edilmiş sürümü, repeatable read transaction'ın başladığı andaki sürümü okur, serializable ise okunan bir satır sonradan değiştiyse yazan transaction'ı iptal eder. Gerçek PostgreSQL bu hatayı çoğu zaman commit'te değil yazma anında verir; sonuç aynıdır.

```python
import pandas as pd
import numpy as np

# 1) Küçük klinik örneği: normalize edilmemiş (flat) muayene tablosu
flat = pd.DataFrame({
    "visit_id": ["V1", "V2", "V3", "V4", "V5"],
    "tarih": ["2026-03-02", "2026-03-05", "2026-03-09", "2026-03-12", "2026-03-15"],
    "hayvan": ["Pamuk", "Karabaş", "Pamuk", "Zeytin", "Boncuk"],
    "tur": ["kedi", "köpek", "kedi", "kedi", "muhabbet kuşu"],
    "sahip": ["Ayşe Kaya", "Mehmet Öz", "Ayşe Kaya", "Ayşe Kaya", "Elif Can"],
    "telefon": ["0532-111", "0533-222", "0532-111", "0532-111", "0535-333"],
    "veteriner": ["Dr. Demir", "Dr. Arslan", "Dr. Arslan", "Dr. Demir", "Dr. Demir"],
    "oda": ["Oda 1", "Oda 2", "Oda 2", "Oda 1", "Oda 1"],
    "ilaclar": ["Antibiyotik, Vitamin", "Kuduz aşısı", "Vitamin", "Antibiyotik, Ağrı kesici", "Vitamin"],
})
fiyat = {"Antibiyotik": 180, "Vitamin": 90, "Kuduz aşısı": 250, "Ağrı kesici": 120}

# 1NF: her hücrede tek değer -> ilaç listesi satırlara açılır
nf1 = flat.assign(ilac=flat["ilaclar"].str.split(", ")).explode("ilac").drop(columns="ilaclar").reset_index(drop=True)
nf1["fiyat"] = nf1["ilac"].map(fiyat)

# Functional dependency kontrolü: X -> Y, X'in her değeri tek bir Y değerine gidiyorsa sağlanır
def fd(df, x, y):
    return bool((df.groupby(x)[y].nunique() <= 1).all())

print("1NF satır sayısı:", len(nf1))
for x, y in [("ilac", "fiyat"), ("visit_id", "tarih"), ("hayvan", "sahip"), ("sahip", "telefon"), ("veteriner", "oda"), ("visit_id", "ilac")]:
    print(f"  {x} -> {y}:", fd(nf1, x, y))

# 3NF tabloları
owner = flat[["sahip", "telefon"]].drop_duplicates()
pet = flat[["hayvan", "tur", "sahip"]].drop_duplicates()
vet = flat[["veteriner", "oda"]].drop_duplicates()
med = pd.DataFrame({"ilac": list(fiyat), "fiyat": list(fiyat.values())})
visit = flat[["visit_id", "tarih", "hayvan", "veteriner"]]
visit_med = nf1[["visit_id", "ilac"]]
tablolar = {"owner": owner, "pet": pet, "vet": vet, "medication": med, "visit": visit, "visit_med": visit_med}
print("3NF tabloları (satır x sütun):", {k: v.shape for k, v in tablolar.items()})

# Tekrar sayıları ve update anomaly
print("Ayşe'nin telefonu kaç hücrede? flat:", (flat["telefon"] == "0532-111").sum(),
      " 1NF:", (nf1["telefon"] == "0532-111").sum(), " 3NF:", (owner["telefon"] == "0532-111").sum())
print("Vitamin fiyatı kaç hücrede? 1NF:", (nf1["ilac"] == "Vitamin").sum(), " 3NF:", (med["ilac"] == "Vitamin").sum())
# Telefon güncellenirken bir satır unutulursa: aynı sahibe iki farklı telefon
bozuk = nf1.copy()
idx = bozuk.index[bozuk["telefon"] == "0532-111"]
bozuk.loc[idx[:-1], "telefon"] = "0532-999"   # son satır unutuldu
print("Unutulan satırdan sonra sahip -> telefon sağlanıyor mu?", fd(bozuk, "sahip", "telefon"))

# 2) Büyük ölçek: hücre sayısı ve bir telefon değişikliğinin kaç satıra dokunduğu
def hucre(O, p, v, m, n_vet=8, n_med=40):
    P, V = O * p, O * p * v
    R = V * m
    return {
        "flat": (10 * V, p * v),
        "1NF": (10 * R, p * v * m),
        "2NF": (2 * R + 3 * n_med + 8 * V, p * v),
        "3NF": (2 * R + 3 * n_med + 4 * V + 4 * P + 3 * O + 3 * n_vet, 1),
    }
sonuc = pd.DataFrame(hucre(200, 2, 3, 2), index=["hücre sayısı", "telefon değişince güncellenen satır"]).T
print(sonuc)

# Formülü rastgele üretilmiş veriyle sına
rng = np.random.default_rng(7)
O, p, v, m = 200, 2, 3, 2
rows = []
for o in range(O):
    for j in range(p):
        for k in range(v):
            vid = f"{o}-{j}-{k}"
            vet = f"vet{rng.integers(8)}"
            for med_id in rng.choice(40, m, replace=False):
                rows.append((vid, "t", f"pet{o}-{j}", "tür", f"own{o}", f"tel{o}", vet, "oda", med_id, med_id * 10))
d = pd.DataFrame(rows, columns=["visit_id", "tarih", "hayvan", "tur", "sahip", "telefon", "vet", "oda", "ilac", "fiyat"])
print("Rastgele veri: 1NF hücre", d.size, "| satır sayıları: 1NF", len(d),
      "visit", len(d[["visit_id", "tarih", "hayvan", "vet"]].drop_duplicates()),
      "pet", len(d[["hayvan", "tur", "sahip"]].drop_duplicates()),
      "owner", len(d[["sahip", "telefon"]].drop_duplicates()))

# 3) Isolation levels: iki transaction'ın sırayla işlenmesi (PostgreSQL tarzı basit model)
def calistir(adimlar, baslangic, seviye):
    db = {k: [(v, 0)] for k, v in baslangic.items()}   # her kayıt için sürümler: (değer, commit zamanı)
    tx = {t: {"snap": 0, "w": {}, "r": set(), "loc": {}, "durum": "açık", "okunan": []} for t in ("T1", "T2")}
    saat = 0
    for t, op, *arg in adimlar:
        saat += 1
        T = tx[t]
        if T["durum"] != "açık":
            continue
        if T["snap"] == 0:
            T["snap"] = saat - 0.5
        if op == "oku":
            k, ad = arg
            if k in T["w"]:
                val = T["w"][k]
            elif seviye == "read uncommitted" and any(k in o["w"] for n, o in tx.items() if n != t and o["durum"] == "açık"):
                val = [o["w"][k] for n, o in tx.items() if n != t and o["durum"] == "açık" and k in o["w"]][0]
            elif seviye in ("read uncommitted", "read committed"):
                val = db[k][-1][0]                     # en son commit edilmiş sürüm
            else:   # snapshot: transaction başladığı anda commit edilmiş en son sürüm
                val = [v for v, ts in db[k] if ts < T["snap"]][-1]
            T["loc"][ad] = val; T["r"].add(k); T["okunan"].append((ad, val))
        elif op == "yaz":
            k, f = arg
            T["w"][k] = f(T["loc"])
        elif op == "geri al":
            T["durum"] = "geri alındı"
        elif op == "commit":
            catisma = seviye in ("repeatable read", "serializable") and any(db[k][-1][1] > T["snap"] for k in T["w"])
            if seviye == "serializable" and T["w"] and any(db[k][-1][1] > T["snap"] for k in T["r"]):
                catisma = True
            if catisma:
                T["durum"] = "iptal (abort)"
            else:
                for k, val in T["w"].items():
                    db[k].append((val, saat))
                T["durum"] = "commit"
    return {k: v[-1][0] for k, v in db.items()}, {t: (o["durum"], o["okunan"]) for t, o in tx.items()}

senaryolar = {
    "dirty read": ({"fiyat": 250}, [("T1", "yaz", "fiyat", lambda l: 300), ("T2", "oku", "fiyat", "f"), ("T1", "geri al"), ("T2", "commit")]),
    "non-repeatable read": ({"bos_slot": 5}, [("T1", "oku", "bos_slot", "a"), ("T2", "oku", "bos_slot", "x"), ("T2", "yaz", "bos_slot", lambda l: l["x"] - 1),
                             ("T2", "commit"), ("T1", "oku", "bos_slot", "b"), ("T1", "commit")]),
    "lost update": ({"stok": 10}, [("T1", "oku", "stok", "s"), ("T2", "oku", "stok", "s"), ("T1", "yaz", "stok", lambda l: l["s"] - 1),
                    ("T1", "commit"), ("T2", "yaz", "stok", lambda l: l["s"] - 1), ("T2", "commit")]),
    "write skew": ({"demir": 1, "arslan": 1}, [("T1", "oku", "demir", "a"), ("T1", "oku", "arslan", "b"), ("T2", "oku", "demir", "a"), ("T2", "oku", "arslan", "b"),
                   ("T1", "yaz", "demir", lambda l: 0 if l["a"] + l["b"] >= 2 else l["a"]), ("T1", "commit"),
                   ("T2", "yaz", "arslan", lambda l: 0 if l["a"] + l["b"] >= 2 else l["b"]), ("T2", "commit")]),
}
seviyeler = ["read uncommitted", "read committed", "repeatable read", "serializable"]
tablo = {}
for ad, (bas, adim) in senaryolar.items():
    satir = {}
    for s in seviyeler:
        son, tr = calistir(adim, bas, s)
        if ad == "dirty read":
            sonuc = "anomali" if tr["T2"][1][0][1] == 300 else "engellendi"
        elif ad == "non-repeatable read":
            o = tr["T1"][1]; sonuc = "anomali" if o[0][1] != o[1][1] else "engellendi"
        elif ad == "lost update":
            sonuc = "anomali (stok 9)" if son["stok"] == 9 and tr["T2"][0] == "commit" else "T2 iptal"
        else:
            sonuc = "anomali (nöbetçi 0)" if son["demir"] + son["arslan"] == 0 else "T2 iptal"
        satir[s] = sonuc
    tablo[ad] = satir
pd.set_option("display.width", 200); pd.set_option("display.max_columns", 10)
print(pd.DataFrame(tablo).T)
```

Çıktı:

```
1NF satır sayısı: 7
  ilac -> fiyat: True
  visit_id -> tarih: True
  hayvan -> sahip: True
  sahip -> telefon: True
  veteriner -> oda: True
  visit_id -> ilac: False
3NF tabloları (satır x sütun): {'owner': (3, 2), 'pet': (4, 3), 'vet': (2, 2), 'medication': (4, 2), 'visit': (5, 4), 'visit_med': (7, 2)}
Ayşe'nin telefonu kaç hücrede? flat: 3  1NF: 5  3NF: 1
Vitamin fiyatı kaç hücrede? 1NF: 3  3NF: 1
Unutulan satırdan sonra sahip -> telefon sağlanıyor mu? False
      hücre sayısı  telefon değişince güncellenen satır
flat         12000                                    6
1NF          24000                                   12
2NF          14520                                    6
3NF          11944                                    1
Rastgele veri: 1NF hücre 24000 | satır sayıları: 1NF 2400 visit 1200 pet 400 owner 200
                        read uncommitted       read committed      repeatable read serializable
dirty read                       anomali           engellendi           engellendi   engellendi
non-repeatable read              anomali              anomali           engellendi   engellendi
lost update             anomali (stok 9)     anomali (stok 9)             T2 iptal     T2 iptal
write skew           anomali (nöbetçi 0)  anomali (nöbetçi 0)  anomali (nöbetçi 0)     T2 iptal
```

Çıktıyı nasıl okumalı? İlk blok, functional dependency'lerin küçük tabloda gerçekten sağlandığını (`visit_id -> ilac` hariç) ve 3NF tablolarının boyutlarını gösterir. "Ayşe'nin telefonu" satırı, tekrarın flat tabloda 3, 1NF'te 5 hücreye çıktığını ve 3NF'te 1'e indiğini doğrular. Telefonu bir satırda unutulmuş tablo için `sahip -> telefon` artık sağlanmaz: update anomaly'nin tanımı tam olarak budur. Büyük ölçek tablosu, metindeki hücre sayılarının ve güncelleme maliyetlerinin kaynağıdır; rastgele veriden elde edilen satır sayıları (2.400, 1.200, 400, 200) formülün varsaydığı yapıyla uyuşur. Son tablo, isolation bölümündeki sonuç tablosunun aynısıdır.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Tek tabloda her şey | Aynı müşteri için farklı adres/telefon, rapor tutarsızlıkları | Functional dependency'leri yaz, 3NF'e kadar ayrıştır; eski veriyi temizlerken hangi kopyanın doğru olduğuna karar ver |
| Virgülle ayrılmış liste sütunu | "Bu ilacı alan hayvanlar" gibi sorgular metin aramasıyla yapılıyor, yanlış eşleşiyor | Listeyi junction table'a aç (1NF) |
| Foreign key tanımlanmamış | Sahibi silinmiş hayvanlar, var olmayan ürüne ait sipariş satırları | FK constraint ekle; eklemeden önce yetim satırları bul ve düzelt |
| Değişebilen natural key'i PK yapmak | E-posta değişince onlarca tabloda zincirleme güncelleme | Surrogate PK kullan, natural key'i unique constraint ile koru |
| Aşırı normalization | Basit bir ekran için sekiz tablo birleştiriliyor, sorgular yavaş | Okuma yoğun yerlerde ölçerek denormalize et, materialized view ya da önceden hesaplanmış alan kullan, güncelleme mekanizmasını da tasarla |
| "Oku, hesapla, yaz" ile sayaç ya da stok | Yoğun saatlerde stok ve bakiye tutmuyor | Atomik güncelleme, okurken kilit, optimistic sürüm kontrolü ya da `stok >= 0` check constraint |
| Birden çok satıra yayılan kural (en az bir nöbetçi, çakışmayan randevu) | Nadiren ve yük altında kural bozuluyor (write skew) | Unique ya da exclusion constraint, kilitlenecek tek bir satır üzerinden yazma, ya da serializable + yeniden deneme |
| Serializable'a geçince hatalar | "could not serialize access" hataları, işlemler yarıda kalıyor | Bu hatalar beklenen davranıştır; uygulamaya otomatik yeniden deneme ekle, transaction'ları kısa tut |
| Uzun süren transaction'lar | Kilit beklemeleri, deadlock, MVCC'de eski sürümlerin birikmesi | Transaction içinde kullanıcı girişi ya da ağ çağrısı bekleme, toplu işleri küçük parçalara böl |
| Fiyat gibi zamanla değişen bilgiyi tek yerde tutmak | Geçmiş faturalar yeni fiyatla görünüyor | Faturaya o günkü fiyatı yaz ya da fiyat geçmişini geçerlilik tarihleriyle tut; bu bilinçli bir kopyadır |

## Kendini sına

<details><summary>1. Bir öğrenci kayıt tablosunda (öğrenci_no, ders_kodu, öğrenci_adı, ders_adı, not) sütunları var ve key (öğrenci_no, ders_kodu). Tablo hangi normal formdadır?</summary>

1NF'tedir ama 2NF değildir. `öğrenci_adı` yalnızca `öğrenci_no`'ya, `ders_adı` yalnızca `ders_kodu`'na bağlıdır, yani key'in birer parçasına bağlı sütunlar (partial dependency) vardır. Öğrenci (öğrenci_no, öğrenci_adı), ders (ders_kodu, ders_adı) ve kayıt (öğrenci_no, ders_kodu, not) olarak üçe bölünür. Not, bütün key'e bağlı olduğu için kayıt tablosunda kalır.
</details>

<details><summary>2. Bir sipariş tablosunda (sipariş_no, müşteri_no, müşteri_şehri, şehir_kargo_ücreti) var. 3NF'i bozan nedir?</summary>

`sipariş_no → müşteri_no → müşteri_şehri → şehir_kargo_ücreti` zinciri transitive dependency'dir: key olmayan sütunlar başka key olmayan sütunları belirliyor. Müşteri (müşteri_no, şehir) ve şehir (şehir, kargo_ücreti) ayrı tablolara alınır. Ancak siparişin ödediği kargo ücreti sipariş anındaki tutarsa ve sonradan değişmemesi gerekiyorsa, sipariş tablosunda tarihsel bir kopya olarak kalması doğrudur.
</details>

<details><summary>3. N:M bir ilişki relational modelde neden doğrudan kurulamaz ve nasıl kurulur?</summary>

Bir sütun tek bir değer tutabildiği için bir muayene satırına birden çok ilacın key'ini, bir ilaç satırına birden çok muayenenin key'ini yazamayız (yazarsak 1NF bozulur). Her satırı bir (muayene, ilaç) eşleşmesi olan bir junction table kurulur; bu tablonun iki foreign key'i birlikte composite primary key olur ve ilişkiye ait bilgiler (doz, adet) de buraya yazılır.
</details>

<details><summary>4. Bir banka uygulaması bakiyeyi "oku, tutarı çıkar, yaz" biçiminde güncelliyor ve read committed kullanıyor. Aynı anda iki çekim gelirse ne olabilir? İki çözüm önerin.</summary>

Lost update: iki transaction da aynı bakiyeyi okur ve ikincinin yazdığı değer birincinin çekimini siler; para iki kez çekilmiş ama bakiyeden bir kez düşmüş olur. Çözümler: bakiyeyi tek adımda azaltan atomik güncelleme (ve `bakiye >= 0` check constraint), satırı okurken kilitlemek, sürüm numarasıyla optimistic kontrol ya da repeatable read/serializable seviyesinde yeniden deneme.
</details>

<details><summary>5. Snapshot isolation lost update'i engellerken write skew'u neden engelleyemez?</summary>

Snapshot isolation çakışmayı aynı satıra iki transaction'ın yazmasıyla tanımlar: ikinci yazan iptal edilir. Write skew'da iki transaction aynı satırları okur ama farklı satırlara yazar; yazma kümeleri kesişmediği için çakışma görülmez. Engellemek için okuma kümesini de izleyen serializable (örneğin PostgreSQL'in SSI'ı), ortak bir satırı kilitlemek ya da kuralı bir constraint ile ifade etmek gerekir.
</details>

<details><summary>6. Bir startup yeni bir web uygulaması için veritabanı seçiyor: kullanıcılar, siparişler, ödemeler; ürünlerin özellikleri kategoriden kategoriye değişiyor. Ne önerirsiniz?</summary>

Siparişler ve ödemeler para ve tutarlılık içerdiği için relational bir veritabanı uygundur; belirgin bir kısıt yoksa PostgreSQL makul bir başlangıçtır. Değişken ürün özellikleri ayrı bir NoSQL veritabanına gerek kalmadan PostgreSQL'in JSONB sütununda tutulabilir. Ürün araması büyüyünce Elasticsearch, oturumlar için Redis eklenebilir. Tek sunucu yetmediğinde önce okuma replikaları ve önbellek, gerçekten gerekirse distributed SQL düşünülür.
</details>

<details><summary>7. Faturada ilacın fiyatını tekrar yazmak normalization'a aykırı mıdır?</summary>

Hayır, eğer faturadaki değer "satış anındaki fiyat" anlamına geliyorsa. Bu, ilaç tablosundaki "güncel fiyat"tan farklı bir bilgidir ve fiyat değişince değişmemesi gerekir; ikisi aynı functional dependency'yi paylaşmaz. Aynı görünen iki sütunun farklı anlamlar taşıyabileceğini fark etmek, iyi modellemenin önemli bir parçasıdır.
</details>

## Kaynaklar

- E. F. Codd, "A Relational Model of Data for Large Shared Data Banks", Communications of the ACM, 1970.
- P. P. Chen, "The Entity-Relationship Model: Toward a Unified View of Data", ACM TODS, 1976.
- R. Elmasri, S. B. Navathe, *Fundamentals of Database Systems*, normalization ve ER modeli bölümleri.
- A. Silberschatz, H. F. Korth, S. Sudarshan, *Database System Concepts*, transaction ve concurrency control bölümleri.
- C. J. Date, *An Introduction to Database Systems*.
- H. Berenson ve ark., "A Critique of ANSI SQL Isolation Levels", SIGMOD 1995.
- M. Kleppmann, *Designing Data-Intensive Applications*, Bölüm 7 (Transactions).
- PostgreSQL belgeleri, "Transaction Isolation"; MySQL belgeleri, "InnoDB Transaction Isolation Levels".

## Bu konu neden önemli?

Bir veritabanı tek bir makinede çalıştığı sürece iki büyük riski vardır:

- **O makine bozulursa** bütün sistem durur, hatta veri kaybolabilir.
- **Veri ya da trafik o makineye sığmayacak kadar büyürse** sistem yavaşlar ve sonunda çalışamaz hale gelir.

Bu iki soruna iki temel çözüm vardır:

- **Replication (çoğaltma):** aynı verinin **kopyalarını** birden fazla makinede tutmak. Bir makine bozulursa diğeri devam eder; okumalar kopyalara dağıtılabilir.
- **Sharding (partitioning, bölümleme):** veriyi **parçalara** ayırıp her parçayı farklı bir makineye koymak. Her makine verinin sadece bir kısmını taşır.

Gerçek sistemler ikisini birlikte kullanır: veri parçalara bölünür ve her parçanın birkaç kopyası olur.

Data engineer için bu konular her gün karşına çıkar. Kafka'daki partition'lar ve replication factor, Spark'taki partition'lar, Cassandra, MongoDB, Elasticsearch, BigQuery ve Snowflake'in içindeki dağıtım hep bu fikirlere dayanır. Bir sorgunun neden yavaş olduğunu ya da neden "eski" veri gördüğünü anlamak için bunları bilmek gerekir.

> **Gerçek hayatta:** Bir kütüphane düşün. **Replication**, en çok okunan kitabın 3 kopyasının olmasıdır: biri kaybolursa diğerleri vardır ve aynı anda 3 kişi okuyabilir. **Sharding** ise kitapların konulara göre farklı katlara dağıtılmasıdır: tarih kitapları 1. katta, bilim kitapları 2. katta. Hiçbir kat bütün kitapları taşımak zorunda değildir.

## 1. Replication

### Leader-follower (primary-replica)

En yaygın yöntemdir. Kopyalardan biri **leader**'dır. Bütün **yazmalar** leader'a gider. Leader her değişikliği bir log'a yazar ve bu log'u **follower**'lara gönderir. Follower'lar log'daki değişiklikleri aynı sırayla kendi kopyalarına uygular. **Okumalar** leader'dan ya da follower'lardan yapılabilir.

Replication bize iki şey kazandırır:

**1. Dayanıklılık ve availability.** Leader bozulursa bir follower yeni leader olur (**failover**).
- *Elle hesap:* her makinenin herhangi bir anda bozuk olma olasılığı %1 olsun ve bozulmalar birbirinden bağımsız olsun. Tek kopyada verinin erişilemez olma olasılığı **%1**'dir. 3 kopyada üçünün birden bozuk olma olasılığı $0{,}01^3 = 0{,}000001$, yani **milyonda 1**'dir.

**2. Okuma ölçekleme.** Okumalar follower'lara dağıtılır.
- *Elle hesap:* bir makine saniyede 4.000 okuma kaldırabiliyor. Kahve dükkânının sitesi saniyede 10.000 okuma ve 500 yazma alıyor. Tek makine yetmez. 1 leader ve 2 follower ile okuma kapasitesi 3 × 4.000 = **12.000** olur ve yeter. Yazmalar ise hâlâ tek leader'a gider: replication **yazma** kapasitesini artırmaz. Bunun için sharding gerekir.

### Senkron ve asenkron replication

Leader bir yazmayı aldığında kullanıcıya "tamam" demeden önce follower'ları bekler mi?

| | senkron | asenkron |
|---|---|---|
| leader neyi bekler? | follower'ın da yazdığını | sadece kendi yazmasını |
| yazma süresi | daha uzun (en yavaş follower kadar) | kısa |
| leader bozulursa veri kaybı | yok | son birkaç yazma kaybolabilir |
| bir follower bozulursa | yazmalar durabilir | yazmalar devam eder |

Pratikte çoğu sistem bir ara yol kullanır: follower'lardan **biri** senkron, diğerleri asenkrondur (**semi-synchronous**). Böylece verinin en az iki makinede olduğu garanti edilir ama yavaş bir follower bütün sistemi durdurmaz.

### Replication lag: neden eski veri görüyorum?

Asenkron replication'da follower leader'ın biraz gerisinden gelir. Bu gecikmeye **replication lag** denir. Normalde milisaniyelerdir, ama yoğun anlarda saniyelere, hatta dakikalara çıkabilir.

**Elle örnek.** Ayşe saat 12:00:00,0'da profil fotoğrafını değiştiriyor. Yazma leader'a gidiyor. Replication lag o anda 2 saniye. Ayşe sayfayı 12:00:00,5'te yeniliyor ve okuma bir follower'a gidiyor. Follower değişikliği ancak 12:00:02,0'da alacak. Ayşe **eski fotoğrafı** görüyor ve "kaydetmedi mi?" diye düşünüyor.

Bu tür sorunlar için bilinen çözümler:

- **Read-your-writes:** kullanıcı kendi değiştirdiği veriyi her zaman leader'dan okusun. Örneğin değişiklikten sonraki 1 dakika boyunca o kullanıcının profil okumaları leader'a gitsin.
- **Monotonic reads:** bir kullanıcı hep aynı follower'dan okusun. Yoksa önce yeni veriyi (güncel follower'dan), sonra eski veriyi (geride kalan follower'dan) görüp "zamanda geri gitmiş" gibi bir durum yaşayabilir.

> **Gerçek hayatta:** Replication lag, bir haberin şubelere geç ulaşmasına benzer. Merkez ofis fiyatı değiştirdi ama bir şube e-postayı 10 dakika sonra okudu. O 10 dakikada o şubeye giden müşteri eski fiyatı duyar.

### Diğer replication türleri

**Multi-leader:** birden fazla leader yazma kabul eder. Genelde her veri merkezinde bir leader olur. Avantajı: her bölgedeki kullanıcı yakındaki leader'a yazar. Zorluğu: iki leader aynı veriyi aynı anda farklı şekilde değiştirirse **çakışma (conflict)** olur.
- *Örnek:* Ayşe İstanbul'da ürün fiyatını 40 TL yaptı, Mehmet aynı anda Frankfurt'ta 45 TL yaptı. Hangisi kalacak? Yaygın ama kaba bir kural "son yazan kazanır"dır (**last write wins**); bu kural yazmalardan birini sessizce kaybeder.

**Leaderless (quorum):** leader yoktur. İstemci yazmayı birçok kopyaya birden gönderir ve okurken de birçok kopyaya sorar. Cassandra ve DynamoDB bu yaklaşımı kullanır. Burada üç sayı önemlidir:

- **N:** kopya sayısı
- **W:** yazmanın başarılı sayılması için kaç kopyanın "yazdım" demesi gerekir
- **R:** okurken kaç kopyaya sorulur

Kural: **W + R > N** ise okunan kopyalarla yazılan kopyalar en az bir yerde kesişir, yani okuma en yeni değeri mutlaka görür.

- *Elle örnek:* N = 3, W = 2, R = 2. W + R = 4 > 3. Yazma 1. ve 2. kopyaya ulaştı, okuma en kötü durumda 2. ve 3. kopyaya sordu. 2. kopya ortak: okuma yeni değeri görür.
- *Karşı örnek:* N = 3, W = 1, R = 1. W + R = 2 ≤ 3. Yazma 1. kopyaya gitti, okuma 3. kopyaya sordu: **eski değer** döner. Ama yazma ve okuma çok hızlıdır.

<!-- fig:quorum -->

## 2. Sharding (partitioning)

Veri ya da yazma trafiği tek bir makineye sığmıyorsa veriyi parçalara bölmek gerekir. Her parçaya **shard** ya da **partition** denir.

**Elle hesap: kaç shard gerekir?** Sipariş tablosu 12 TB. Bir makinenin diski 2 TB, ama büyüme ve bakım işleri için diskin yarısını boş bırakmak istiyoruz. Yani her shard en fazla 1 TB taşımalı: **12 shard** gerekir. Veri yılda %50 büyüyorsa bir yıl sonra 18 TB olur ve 18 shard gerekir.

Asıl soru şudur: **hangi satır hangi shard'a gidecek?** Bunu belirleyen sütuna **partition key** (shard key) denir. İki temel yöntem vardır.

### Range partitioning

Her shard bir değer aralığını tutar.

- *Örnek:* müşteri soyadına göre: A–F 1. shard'da, G–M 2. shard'da, N–S 3. shard'da, T–Z 4. shard'da.
- **Artısı:** aralık sorguları hızlıdır. "Soyadı K ile başlayan müşteriler" sorgusu sadece 2. shard'a gider.
- **Eksisi:** veri dengesiz dağılabilir ve **hot partition** oluşabilir.
- *Hot partition örneği:* siparişler tarihe göre bölünmüş: her ay bir shard. Bugün gelen bütün siparişler **aynı shard'a** yazılır. 12 shard varken bütün yazma yükü 1 shard'dadır; diğer 11 shard sadece eski veriyi bekler.

### Hash partitioning

Partition key'in hash'i alınır ve shard ona göre seçilir.

- *Örnek:* 4 shard ve `shard = hash(user_id) mod 4`. Her kullanıcı rastgele gibi görünen ama her seferinde aynı olan bir shard'a gider. Veri dengeli dağılır.
- **Artısı:** veri ve yük dengeli dağılır.
- **Eksisi:** aralık sorguları bütün shard'lara gitmek zorundadır. "Son bir haftanın siparişleri" sorgusu 4 shard'ın hepsine sorulur ve sonuçlar birleştirilir.

**Bileşik anahtar:** iki yöntem birleştirilebilir. Örneğin Cassandra'da `PRIMARY KEY ((user_id), order_date)`: kullanıcı hash ile bir shard'a gider, o kullanıcının siparişleri shard içinde tarihe göre sıralı tutulur. "Ayşe'nin son 10 siparişi" sorgusu tek shard'da ve hızlıdır.

### Hot key: tek bir anahtar çok popülerse

Hash partitioning bile bir sorunu çözemez: tek bir anahtar çok popülerse, o anahtar tek bir shard'dadır.

- *Örnek:* bir sosyal medya uygulamasında 10 milyon takipçili bir ünlü paylaşım yaptı. Bütün beğeniler `post_id = 42` anahtarına yazılıyor ve hepsi aynı shard'a gidiyor.
- *Çözüm:* anahtarın sonuna 0–9 arası rastgele bir sayı ekle: `42#0`, `42#1`, ..., `42#9`. Yazmalar 10 farklı shard'a dağılır, her biri yükün yaklaşık **1/10**'unu alır. Bedeli: okurken 10 parçayı birden okuyup toplamak gerekir. Bu yüzden bu numara sadece gerçekten sıcak anahtarlarda kullanılır.

### Rebalancing ve consistent hashing

Veri büyüdükçe yeni shard eklenir. O zaman bazı veriler yeni shard'a taşınmalıdır. İdeal olan **sadece gerektiği kadar** veriyi taşımaktır.

`hash mod N` kuralı bu konuda kötüdür. 3 shard'dan 4'e geçince anahtarların yaklaşık **3/4**'ü yer değiştirir (önceki konuda bunu 12 ürünle elle hesaplamıştık). Bu, terabaytlarca verinin ağ üzerinden taşınması demektir.

İki yaygın çözüm vardır:

**1. Sabit sayıda çok partition.** Baştan, makine sayısından çok daha fazla partition oluşturulur: örneğin 10 makine için 1.000 partition. Her makine yaklaşık 100 partition taşır. Yeni makine eklenince diğer makinelerden birkaç partition **bütün olarak** ona taşınır. Anahtarların partition'ı hiç değişmez, sadece partition'ın makinesi değişir. Kafka, Elasticsearch ve Couchbase buna benzer bir yol izler.

**2. Consistent hashing.** Hash değerleri bir halka olarak düşünülür. Sunucular halkada hash'lerine göre bir noktaya oturur. Her anahtar halkada saat yönünde ilerler ve karşılaştığı ilk sunucuya gider. Yeni sunucu eklendiğinde sadece onun halkada "araya girdiği" aralıktaki anahtarlar taşınır: N sunucudan N + 1'e geçerken yaklaşık **1/(N + 1)**'i.

Ama bir sorun var: sunucu başına tek nokta olursa noktalar rastgele yerlere düşer ve aralıklar eşit olmaz. Bir sunucu diğerinin iki katı anahtar alabilir. Çözüm **virtual node**'lardır: her sunucu halkada 100 ya da 200 farklı noktaya oturur. Birçok küçük aralık birbirini dengeler ve yük eşitlenir. Aşağıdaki simülasyonda bunu deneyebilirsin.

<!-- sim:ringlab -->

> **Gerçek hayatta:** Bir okulun bahçesini öğretmenler arasında nöbet bölgelerine ayırdığını düşün. Bahçeyi her öğretmen için tek bir büyük parçaya bölersen, şans eseri biri çok büyük, diğeri çok küçük bir bölge alabilir. Bahçeyi 200 küçük kareye bölüp kareleri öğretmenlere karışık dağıtırsan herkesin toplam alanı birbirine çok yakın olur. Virtual node'lar bu küçük karelerdir.

## 3. Veri diskte nasıl tutulur? B-tree ve LSM-tree

Replication ve sharding verinin **hangi makinede** olduğunu belirler. Peki bir makinenin içinde veri diskte nasıl düzenlenir? İki büyük aile vardır.

### B-tree

PostgreSQL, MySQL gibi klasik veritabanlarının index'leri B-tree'dir. Veri, sabit boyutlu **sayfalardan** (genelde 4–16 KB) oluşan bir ağaçta sıralı tutulur. Her sayfa yüzlerce anahtar ve alt sayfaların adresini taşır.

- **Okuma:** kökten başlayıp doğru dala inerek aranan anahtara ulaşılır.
- **Yazma:** doğru sayfa bulunur ve **yerinde** güncellenir.

**Elle hesap: bir milyar satırda kaç adım?** Her sayfada 500 anahtar olsun. 1 seviye 500, 2 seviye 500² = 250.000, 3 seviye 500³ = 125 milyon, 4 seviye 500⁴ = 62,5 milyar anahtara yeter. 1 milyar satır için **4 seviye** yeterlidir. Yani 1 milyar satır içinden bir satırı bulmak için sadece 4 sayfa okunur. Üstteki seviyeler genelde bellekte durduğu için diskten okunan sayfa sayısı daha da azdır.

### LSM-tree (Log-Structured Merge-tree)

Cassandra, RocksDB, HBase ve birçok yeni sistem LSM-tree kullanır. Fikir şudur: diskte bir şeyi yerinde güncellemek yavaştır, dosyanın sonuna eklemek ise hızlıdır.

1. Yazmalar önce bellekteki sıralı bir tabloya (**memtable**) gider. Ayrıca güvenlik için bir log dosyasının sonuna eklenir.
2. Memtable dolunca diske sıralı ve **değiştirilemeyen** bir dosya olarak yazılır (**SSTable**).
3. Zamanla birçok SSTable birikir. Arka planda bunlar birleştirilir, eski sürümler ve silinmiş kayıtlar atılır (**compaction**).

- **Okuma:** önce memtable'a, sonra en yeni SSTable'dan en eskiye doğru dosyalara bakılır. Birçok dosyaya bakmak yavaş olacağı için her SSTable'ın bir **Bloom filter**'ı vardır: "bu anahtar kesinlikle bu dosyada yok" diyebilir.
- *Elle hesap:* 5 seviye SSTable var ve her Bloom filter'ın yanlış alarm oranı %1. Var olmayan bir anahtar arandığında, gereksiz yere açılan dosya sayısı ortalama 5 × 0,01 = **0,05**'tir. Bloom filter olmasaydı 5 dosyanın hepsi açılırdı.

| | B-tree | LSM-tree |
|---|---|---|
| yazma | yerinde güncelleme, rastgele disk erişimi | dosya sonuna ekleme, çok hızlı |
| okuma | hızlı ve tahmin edilebilir | birden fazla dosyaya bakılabilir, biraz daha yavaş |
| en iyi olduğu iş | çok okuma, karışık iş yükü (OLTP) | çok yazma (log, event, sensör verisi) |
| arka plan işi | az | compaction disk ve CPU harcar |
| örnekler | PostgreSQL, MySQL (InnoDB) | Cassandra, RocksDB, HBase, ScyllaDB |

> **Gerçek hayatta:** B-tree düzenli bir dosya dolabıdır: yeni bir belge geldiğinde doğru klasörü bulup belgeyi oraya yerleştirirsin. Bulmak kolaydır ama her yerleştirme biraz zaman alır. LSM-tree ise masadaki "gelen evrak" kutusudur: her yeni belgeyi kutunun en üstüne atarsın, çok hızlıdır. Akşamları kutuyu düzenleyip dolaba yerleştirirsin (compaction). Bir belgeyi ararken önce kutuya, sonra dolaba bakman gerekir.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| replication | Kafka'da `replication.factor=3`; HDFS ve S3'te her bloğun birden fazla kopyası; analiz sorgularını üretim veritabanının follower'ında (read replica) çalıştırmak |
| replication lag | read replica'dan veri çeken bir ETL işinin son birkaç dakikayı kaçırması; CDC (change data capture) gecikmesi |
| partitioning | Kafka topic partition'ları; Spark partition'ları; Hive/Delta/Iceberg tablolarında `PARTITION BY date`; BigQuery'de partition ve clustering |
| partition key seçimi | Kafka'da aynı kullanıcının event'lerinin sırasını korumak için `key = user_id` kullanmak |
| hot partition / skew | Spark'ta bir task'ın diğerlerinden 50 kat uzun sürmesi (data skew); bir Kafka partition'ının geride kalması |
| quorum | Cassandra'da `consistency level` ayarı (ONE, QUORUM, ALL) |
| LSM-tree | feature store'ların ve zaman serisi veritabanlarının çoğu yüksek yazma hızı için LSM kullanır |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Replication lag yüzünden eski veri.**
- *Tespit:* kullanıcılar "kaydettim ama görünmüyor" diyor; follower'larda replication lag metriği yükseliyor.
- *Çözüm:* kullanıcının kendi yazdığı veriyi leader'dan oku (read-your-writes); lag'i izle ve belli bir eşiği geçen follower'ı okuma havuzundan çıkar.
- *Örnek:* gece büyük bir toplu güncelleme çalıştı ve lag 5 dakikaya çıktı. Bu sürede raporlar follower'dan okunduğu için eksik geldi.

**2. Failover sırasında veri kaybı ya da iki leader (split brain).**
- *Tespit:* leader değişiminden sonra son birkaç saniyenin siparişleri kayıp; ya da iki makine aynı anda kendini leader sanıyor.
- *Çözüm:* en az bir follower'ı senkron yap; leader seçimini Raft gibi bir consensus algoritmasıyla yap; eski leader'ın yazmasını engelle (**fencing**).
- *Örnek:* ağ kısa bir süre koptu, follower leader'ı ölü sanıp kendini leader ilan etti. Ağ düzelince iki leader da yazma kabul ediyordu ve veriler çakıştı.

**3. Hot partition.**
- *Tespit:* bir shard'ın CPU ve disk kullanımı diğerlerinin kat kat üstünde; o shard'a giden sorgular yavaş.
- *Çözüm:* partition key'i değiştir (tarih yerine hash); sıcak anahtarlara rastgele bir son ek ekle; bileşik anahtar kullan.
- *Örnek:* sensör verisi `date` ile bölünmüştü ve bütün bugünkü yazmalar tek shard'a gidiyordu. `hash(sensor_id)` ile bölünce yük 12 shard'a eşit dağıldı.

**4. Bütün shard'lara giden sorgular (scatter-gather).**
- *Tespit:* tek bir kullanıcının verisini getiren basit bir sorgu bile yavaş; sorgu planı bütün shard'lara gittiğini gösteriyor.
- *Çözüm:* en sık yapılan sorgunun filtresini partition key yap; gerekiyorsa veriyi farklı bir key ile ikinci bir tabloya da yaz.
- *Örnek:* siparişler `order_id` ile hash'lenmişti. "Ayşe'nin siparişleri" sorgusu 32 shard'ın hepsine gidiyordu. Tablo `user_id` ile bölününce sorgu tek shard'a indi.

**5. Shard eklemek veri taşıma fırtınasına yol açıyor.**
- *Tespit:* yeni makine eklenince ağ trafiği tavan yapıyor, sistem saatlerce yavaşlıyor.
- *Çözüm:* `hash mod N` yerine sabit sayıda çok partition ya da consistent hashing kullan; taşımayı yavaş ve kontrollü yap.
- *Örnek:* 8 shard'dan 9'a geçerken `mod N` yüzünden verinin yaklaşık %89'u taşınmak zorunda kaldı.

**6. Okuma kopyaları kesişmiyor (quorum ayarı yanlış).**
- *Tespit:* aynı veriyi art arda okuyunca bazen yeni, bazen eski değer geliyor.
- *Çözüm:* tutarlılık gereken işlemlerde W + R > N olacak şekilde ayarla (örneğin N = 3 için W = 2, R = 2).
- *Örnek:* hız için bütün okumalar ve yazmalar `ONE` ile yapılıyordu (W = 1, R = 1); stok sayıları arada eski göründü.

## Python ile

**Hash partitioning:**

```python
import hashlib

def shard_bul(anahtar, shard_sayisi):
    h = int(hashlib.md5(str(anahtar).encode()).hexdigest(), 16)
    return h % shard_sayisi

for kullanici in ["ayse", "mehmet", "zeynep"]:
    print(kullanici, "->", shard_bul(kullanici, 4))
```

**Virtual node'lu consistent hashing:**

```python
import bisect, hashlib

def h(s):
    return int(hashlib.md5(s.encode()).hexdigest(), 16)

class Halka:
    def __init__(self, sunucular, vnode=100):
        self.noktalar = sorted((h(f"{s}#{i}"), s) for s in sunucular for i in range(vnode))
        self.hashler = [p for p, _ in self.noktalar]

    def sunucu(self, anahtar):
        i = bisect.bisect(self.hashler, h(anahtar)) % len(self.noktalar)
        return self.noktalar[i][1]

eski = Halka(["s1", "s2", "s3"])
yeni = Halka(["s1", "s2", "s3", "s4"])
anahtarlar = [f"user-{i}" for i in range(10_000)]
tasinan = sum(eski.sunucu(k) != yeni.sunucu(k) for k in anahtarlar)
print(tasinan / len(anahtarlar))   # yaklaşık 0,25
```

**Quorum kontrolü:**

```python
def guncel_okuma_garantili_mi(N, W, R):
    return W + R > N

print(guncel_okuma_garantili_mi(3, 2, 2))   # True
print(guncel_okuma_garantili_mi(3, 1, 1))   # False
```

## Sık yapılan hatalar

- **Replication'ı yedek (backup) sanmak.** Biri yanlışlıkla bir tabloyu silerse silme işlemi de bütün kopyalara anında çoğaltılır. Replication donanım arızasına karşı korur, insan hatasına karşı korumaz. Ayrıca yedek alınmalıdır.
- **Read replica'dan okunan verinin her zaman güncel olduğunu varsaymak.**
- **Partition key'i düşünmeden seçmek.** Partition key sonradan değiştirmesi en zor kararlardan biridir; en sık yapılan sorgulara ve verinin dağılımına bakarak seçilmelidir.
- **Çok erken sharding.** Tek makine ve birkaç read replica çoğu şirket için yıllarca yeter. Sharding uygulamayı çok karmaşıklaştırır.
- **Çok küçük partition'lar.** Spark ya da Delta tablolarında her gün × her şehir × her ürün diye bölmek milyonlarca küçük dosya üretir ve sorguları yavaşlatır.

## Kendini test et

<details><summary><b>1. N = 5 kopya var. Okumaların her zaman en yeni değeri görmesi için W = 3 seçildi. R en az kaç olmalı?</b></summary>

W + R > N olmalı: 3 + R > 5, yani **R ≥ 3**.
</details>

<details><summary><b>2. Siparişler tablosu `order_date` ile range partitioning yapılmış. Gün içindeki yazma yükü nasıl dağılır? Ne önerirsin?</b></summary>

Bütün yeni siparişler bugünün tarihine sahip olduğu için **hepsi aynı shard'a** yazılır: hot partition. Partition key olarak `hash(order_id)` ya da `hash(user_id)` kullanmak yazmaları dengeler. Tarih aralığı sorguları da gerekiyorsa tarih, shard içinde sıralama anahtarı (clustering key) olarak kullanılabilir.
</details>

<details><summary><b>3. Her sayfada 200 anahtar olan bir B-tree'de 1 milyon satır var. Bir satırı bulmak için kaç seviye gerekir?</b></summary>

200² = 40.000 yetmez, 200³ = 8.000.000 ≥ 1.000.000. Yani **3 seviye**.
</details>

## Bu konu neden var?

Bir şirketin verisi çoğu zaman tek bir yerde durmaz. Yıllarca biriken işlem kayıtları bir veri gölünde (data lake) Parquet dosyaları olarak, müşteri bilgileri bir Oracle veritabanında, anlık olaylar Kafka'da, loglar Elasticsearch'te tutulur. Bu verileri tek bir SQL sorgusuyla, birkaç saniye ya da dakika içinde sorgulamak isteriz; terabaytlarca veriyi tek bir makinede taramak ise saatler sürer. **Trino**, veriyi kendisi saklamayan, onu bulunduğu yerden okuyan ve sorguyu birçok makineye bölerek çalıştıran dağıtık bir SQL sorgu motorudur (distributed SQL query engine). Facebook'ta 2012'de Presto adıyla geliştirildi; 2020'de projenin kurucuları kendi çatallarının adını PrestoSQL'den Trino'ya değiştirdi, Facebook'un sürdürdüğü dal ise PrestoDB adıyla devam ediyor. Starburst, Trino'nun ticari dağıtımıdır; Amazon Athena da Presto ve Trino tabanlıdır.

Trino'nun arkasındaki fikir **MPP (massively parallel processing)**, yani büyük ölçekte paralel işlemedir: bir sorgu küçük parçalara bölünür, her parça farklı bir makinede aynı anda çalışır ve ara sonuçlar ağ üzerinden birleştirilir. Bu sayfa önce paralelliğin neden ve ne kadar hızlandırdığını türetir, sonra Trino'nun bir sorguyu nasıl parçaladığını (coordinator, worker, stage, split, exchange), join ve gruplamanın ağ maliyetini, veri çarpıklığını (skew), depolama tarafındaki budamayı (partition pruning, predicate pushdown) ve farklı kaynaklar üzerinde federe sorguları anlatır. Son kısımda Trino'yu Spark ve veri ambarlarıyla karşılaştırır.

**Kısaca:** Trino veriyi saklamaz; veri gölü, ilişkisel veritabanı ya da başka sistemlerdeki veriyi yerinde okuyan ve sorguyu birçok makineye bölen dağıtık bir SQL motorudur. Temelinde MPP, yani işi parçalayıp aynı anda çalıştırma fikri vardır.

## MPP ve paralelliğin sınırı

**Paralel işleme**, bir işi birbirinden bağımsız parçalara bölüp bu parçaları aynı anda farklı işlemcilerde ya da makinelerde yürütmektir. MPP sistemleri **shared-nothing** mimariyle kurulur: her makinenin kendi işlemcisi, belleği ve diski vardır, makineler yalnızca ağ üzerinden mesajlaşır. Bu mimaride makine eklemek kapasiteyi doğrusal olarak artırabilir, çünkü hiçbir ortak kaynak (tek bir disk ya da ortak bellek) darboğaz olmaz.

Paralelliğin bir sınırı vardır, çünkü her işin bir kısmı bölünemez: sorgunun planlanması, sonuçların tek bir yerde birleştirilmesi, en sondaki sıralama gibi adımlar sıralı yürür. **Amdahl yasası** bu sınırı ölçer. Tek makinede $T_1$ süren bir işin $s$ kadarlık kısmı sıralı, $1-s$ kadarlık kısmı mükemmel biçimde paralel olsun. $N$ makinede süre sıralı kısım için değişmez, paralel kısım için $N$'e bölünür:

$$
T_N = s\,T_1 + \frac{(1-s)\,T_1}{N}, \qquad S(N) = \frac{T_1}{T_N} = \frac{1}{s + \dfrac{1-s}{N}}
$$

Terimler:
- $T_1$: işin tek makinedeki süresi.
- $T_N$: işin $N$ makinedeki süresi.
- $s$: işin sıralı (bölünemeyen) kısmının oranı, 0 ile 1 arasında.
- $N$: işçi makine sayısı.
- $S(N)$: hızlanma (speedup), yani tek makineye göre kaç kat hızlı olunduğu.

$N$ sonsuza giderken $(1-s)/N$ sıfıra gider ve hızlanma $1/s$'ye yaklaşır. İşin yalnızca %5'i sıralıysa hiçbir makine sayısı 20 kattan fazla hızlandıramaz. Aşağıdaki tablo bu değerleri verir:

| $N$ | $s = 0{,}05$ için $S(N)$ | $s = 0{,}01$ için $S(N)$ |
|---|---|---|
| 1 | 1,00 | 1,00 |
| 8 | 5,93 | 7,48 |
| 64 | 15,42 | 39,26 |
| 1000 | 19,63 | 90,99 |

Tablo şunu gösterir: 8 makineden 64 makineye geçmek $s = 0{,}05$ iken maliyeti 8 katına çıkarır ama hızı yalnızca 2,6 kat artırır. Gerçek sistemlerde bir sınır daha vardır: makineler arasında taşınan veri. Bir sorgunun ne kadar iyi ölçeklendiği büyük ölçüde ağ üzerinden kaç bayt gönderildiğine bağlıdır; bu sayfanın geri kalanındaki maliyet hesaplarının çoğu bu yüzden ağ trafiği üzerinedir.

**Kısaca:** MPP sistemleri işi kendi diski ve belleği olan makinelere böler; Amdahl yasasına göre işin bölünemeyen $s$ kısmı hızlanmayı $1/s$ ile sınırlar ve pratikte ağ trafiği ikinci büyük sınırdır.

## Trino'nun mimarisi: coordinator ve worker'lar

Bir Trino kümesinde iki tür sunucu vardır. **Coordinator**, istemciden SQL sorgusunu alan, onu ayrıştıran (parse), anlamını ve tabloların varlığını kontrol eden (analyze), bir yürütme planı kuran, bu planı optimize eden ve parçalarını worker'lara dağıtan sunucudur. **Worker**, kendisine verilen plan parçalarını çalıştıran, veriyi kaynağından okuyan ve ara sonuçları diğer worker'larla değiş tokuş eden sunucudur. Bir kümede tek bir coordinator ve onlarca ya da yüzlerce worker bulunabilir.

Trino veriye **connector**'lar aracılığıyla erişir. Connector, belirli bir veri kaynağını (Hive veya Iceberg tablolarını, Oracle'ı, PostgreSQL'i, Kafka'yı, Elasticsearch'ü) Trino'ya tablo olarak tanıtan eklentidir: kaynağın hangi tabloları ve sütunları olduğunu söyler, veriyi okunabilir parçalara böler ve bu parçaları okur. Her connector bir **catalog** olarak yapılandırılır; bir tabloya `catalog.schema.table` biçiminde üç parçalı adla erişilir. Örneğin `hive.satis.siparis` veri gölündeki bir tablodur, `oracle.crm.musteri` ise Oracle'daki bir tablodur. Tablo tanımlarının (hangi dosyaların hangi tabloya ait olduğu, bölümler, sütun türleri) tutulduğu yere **metastore** denir; Hive Metastore ya da AWS Glue bu işi görür.

Bir sorgunun coordinator'daki yolculuğu dört adımdır. Önce SQL metni bir sözdizimi ağacına çevrilir, sonra connector'lardan alınan bilgiyle tablolar ve sütunlar doğrulanır. Ardından mantıksal bir plan (logical plan) kurulur ve optimize edilir: filtreler veriye mümkün olduğunca yakın bir yere itilir, gereksiz sütunlar atılır, tablo istatistikleri varsa join sırası ve dağıtım biçimi maliyete göre seçilir (cost-based optimizer). Son olarak plan, aralarında veri değiş tokuşu gereken noktalardan parçalara ayrılır ve dağıtık bir plana dönüşür.

**Kısaca:** coordinator sorguyu ayrıştırır, planlar, optimize eder ve dağıtır; worker'lar planın parçalarını çalıştırır. Connector'lar her veri kaynağını `catalog.schema.table` adıyla bir tablo gibi gösterir.

## Bir sorgu nasıl parçalanır: stage, task, split ve exchange

Dağıtık plandaki her parçaya **stage** denir. Bir stage, ara sonuçları başka makinelere göndermeden tek bir makinede baştan sona yürütülebilen işlemlerin dizisidir. Stage'ler bir ağaç oluşturur ve aralarındaki bağlantılara **exchange** denir: bir stage'in çıktısı ağ üzerinden bir sonraki stage'e aktarılır. Bir stage aynı anda birçok worker'da çalışır ve her worker'daki örneğine **task** denir. Veri okuyan stage'lerde her task'a **split**'ler verilir; split, bir tablonun ayrı ayrı okunabilen en küçük parçasıdır, örneğin bir Parquet dosyasının bir bölümü ya da bir veritabanı tablosunun bir aralığı. Task'ların içinde veri, sütunlu bellek blokları olan **page**'ler halinde operatörden operatöre (tarama, filtre, join, toplama) akar.

Bu hiyerarşi şöyle özetlenir: bir sorgu stage'lerden, her stage task'lardan, her task operatör hatlarından (pipeline) oluşur ve veriler split'ler halinde okunup page'ler halinde akar. Trino'nun önemli bir özelliği, ara sonuçları diske yazmadan bellekte ve akış halinde (pipelined) bir stage'den diğerine geçirmesidir; ilk satırlar son satırlar okunmadan önce bir sonraki stage'e ulaşabilir. MapReduce gibi her adımın sonucunu diske yazan sistemlerden daha düşük gecikmenin kaynağı budur, bedeli ise bir task çöktüğünde ara sonuçların kaybolmasıdır.

**Çözümlü örnek.** Bir e-ticaret şirketinde aralık ayı cirosunu şehirlere göre hesaplayan şu sorguyu düşünelim:

```sql
SELECT m.sehir, sum(s.tutar) AS ciro
FROM hive.satis.siparis s
JOIN hive.satis.magaza m ON s.magaza_id = m.id
WHERE s.tarih >= DATE '2026-12-01'
GROUP BY m.sehir
```

Sipariş tablosu büyük, mağaza tablosu küçüktür. Trino bu sorgu için aşağıdaki gibi dört stage kurar (stage numaraları `EXPLAIN` çıktısındaki fragment numaralarına karşılık gelir):

```mermaid
flowchart BT
    S3["Stage 3: mağaza taraması"] -- "broadcast exchange: her worker'a tam kopya" --> S2
    S2["Stage 2: sipariş taraması (filtre, split'ler), join probe, partial aggregation"] -- "hash exchange: sehir'e göre" --> S1
    S1["Stage 1: final aggregation"] -- "gather exchange" --> S0
    S0["Stage 0: sonuç, coordinator üzerinden istemciye"]
```

Aşağıdaki tablo her stage'de ne olduğunu sırayla gösterir:

| Adım | Stage | Ne olur? | Ağdan ne geçer? |
|---|---|---|---|
| 1 | 3 | Mağaza tablosu okunur ve join için bir hash tablosu kurulacak satırlar hazırlanır. | Mağaza satırlarının tamamı her worker'a kopyalanır (broadcast). |
| 2 | 2 | Sipariş tablosunun split'leri worker'lar arasında paylaştırılır; tarih filtresi okuma sırasında uygulanır. | Hiçbir şey; sipariş satırları bulundukları worker'da kalır. |
| 3 | 2 | Her sipariş satırı yerel hash tablosunda mağazasıyla eşleştirilir (join probe). | Hiçbir şey. |
| 4 | 2 | Her worker kendi satırlarını şehre göre ön toplar (partial aggregation). | Her worker'dan şehir başına tek bir ara toplam, şehre göre hash ile dağıtılır. |
| 5 | 1 | Aynı şehrin ara toplamları tek worker'da birleştirilir (final aggregation). | 81 şehir için 81 satır coordinator'a toplanır. |

**Kısaca:** bir sorgu, aralarında exchange bulunan stage'lerden oluşan bir ağaca bölünür; her stage birçok worker'da task olarak çalışır, veriyi split'ler halinde okur ve sonuçlarını bellekte akış halinde bir sonraki stage'e geçirir.

## Gruplama: partial ve final aggregation

`GROUP BY` sorgusunda aynı gruba ait satırların sonunda aynı yerde toplanması gerekir. En basit yol bütün satırları grup anahtarına göre hash'leyip ilgili worker'a göndermektir, ama bu her satırı ağa taşır. **Partial aggregation (kısmi toplama)**, her worker'ın önce kendi okuduğu satırları gruplara göre özetlemesi, ağa yalnızca bu özetleri göndermesi ve özetlerin **final aggregation (son toplama)** adımında birleştirilmesidir. Toplam, sayım, en küçük ve en büyük gibi fonksiyonlar parçalara ayrılabilir: iki parçanın toplamlarının toplamı bütünün toplamıdır. Ortalama bile toplam ve sayı ayrı ayrı taşınarak parçalanabilir.

Kısmi toplamanın ne kadar kazandırdığı grup sayısına bağlıdır. $n$ satır $N$ worker'a eşit dağılsın ve $G$ farklı grup olsun. Her worker'ın gönderdiği satır sayısı, kendi verisinde gördüğü farklı grup sayısıdır. Gruplar düzgün dağıldığında $n/N$ satır gören bir worker'da belirli bir grubun hiç görünmeme olasılığı $(1 - 1/G)^{n/N} \approx e^{-n/(NG)}$'dir. Buradan gönderilen toplam satır sayısının beklenen değeri çıkar:

$$
E[\text{gönderilen}] = N \cdot G \left(1 - e^{-n/(N G)}\right)
$$

Terimler:
- $n$: toplam satır sayısı.
- $N$: worker sayısı; her worker yaklaşık $n/N$ satır okur.
- $G$: farklı grup sayısı.
- $e^{-n/(NG)}$: belirli bir grubun bir worker'ın verisinde hiç bulunmama olasılığı.
- $E[\text{gönderilen}]$: kısmi toplamadan sonra ağa gönderilen ara satır sayısının beklenen değeri; kısmi toplama olmadan bu değer $n$'dir.

$G$ küçükse $e^{-n/(NG)}$ sıfıra yakındır ve gönderilen satır sayısı $N \cdot G$ olur, yani her worker her grup için tek satır gönderir. $G$, $n/N$'ye göre büyükse $1 - e^{-x} \approx x$ yaklaşımıyla gönderilen satır sayısı $n$'ye yaklaşır ve kısmi toplama neredeyse hiç kazandırmaz.

**Çözümlü örnek.** Bir taksi uygulamasında 2 milyon yolculuk 10 worker'a dağılmış olsun. İki farklı sorgu düşünelim: biri yolculukları 81 ile göre, diğeri yaklaşık 1,5 milyon farklı yolcuya göre grupluyor.

| Adım | Şehre göre (G = 81) | Yolcuya göre (G = 1,5 milyon) |
|---|---|---|
| Worker başına satır, $n/N$ | 200.000 | 200.000 |
| $x = n/(NG)$ | 2.469 | 0,133 |
| Bir grubun worker'da görünme olasılığı, $1 - e^{-x}$ | 1,000 | 0,125 |
| Gönderilen satır, $N G (1 - e^{-x})$ | 810 | 1.872.400 |
| Kısmi toplama olmadan gönderilen | 2.000.000 | 2.000.000 |
| Azalma | %99,96 | %6,4 |

Kodla yapılan benzetimde şehre göre gruplamada tam 810, yolcuya göre gruplamada 1.872.806 satır gönderildi; formülün tahmini 1.872.400'dü. Şehre göre gruplamada ağ trafiği neredeyse sıfıra iner. Yolcuya göre gruplamada ise kısmi toplama her satırı bir hash tablosuna koymanın bellek ve işlemci bedelini öder ama trafiği yalnızca %6,4 azaltır. Trino bu durumu çalışma sırasında fark edip kısmi toplamayı kendiliğinden kapatabilir (adaptive partial aggregation).

**Kısaca:** partial aggregation her worker'da önce özet çıkarıp ağa yalnızca özetleri gönderir; grup sayısı az olduğunda trafiği neredeyse sıfıra indirir, grup sayısı worker başına satır sayısına yaklaştığında ise neredeyse hiç kazandırmaz.

## Join'ler: broadcast ve partitioned

İki tabloyu birleştirmek için Trino **hash join** kullanır: tablolardan biri (build side) belleğe bir hash tablosu olarak yüklenir, diğerinin (probe side) her satırı bu tabloda aranır. Dağıtık ortamda bir satırın eşini bulabilmesi için ikisinin aynı worker'da olması gerekir. Bunun iki yolu vardır. **Broadcast join**'de build tarafındaki tablonun tamamı her worker'a kopyalanır; probe tarafındaki büyük tablo yerinden kıpırdamaz. **Partitioned join**'de (distributed hash join) iki tablonun satırları da join anahtarının hash değerine göre worker'lara dağıtılır, böylece aynı anahtarlı satırlar aynı worker'da buluşur.

Hangisinin daha az ağ trafiği yarattığını türetelim. Büyük tablonun boyutu $A$, küçük tablonun boyutu $B$ olsun ve veri $N$ worker'a eşit dağılmış olsun. Broadcast'te her worker $B$'nin kendisindeki $B/N$'lik payını diğer $N-1$ worker'a gönderir; toplam trafik $N \cdot (B/N)(N-1) = B(N-1)$'dir. Partitioned join'de her satırın hedef worker'ı hash değeriyle belirlenir ve satır $1/N$ olasılıkla zaten doğru worker'dadır; kalan $(N-1)/N$'lik kısım ağdan geçer:

$$
C_{\text{broadcast}} = B\,(N-1), \qquad C_{\text{partitioned}} = (A+B)\,\frac{N-1}{N}
$$

İkisini eşitleyip $B$ için çözdüğümüzde başabaş noktası bulunur:

$$
B\,(N-1) = (A+B)\,\frac{N-1}{N} \;\Longrightarrow\; N B = A + B \;\Longrightarrow\; B^{*} = \frac{A}{N-1}
$$

Terimler:
- $A$: büyük (probe) tablonun boyutu, örneğin GB cinsinden.
- $B$: küçük (build) tablonun boyutu.
- $N$: worker sayısı.
- $C_{\text{broadcast}}$, $C_{\text{partitioned}}$: iki stratejide makineler arasında taşınan toplam veri.
- $B^{*}$: iki stratejinin aynı trafiği yarattığı küçük tablo boyutu; $B < B^{*}$ ise broadcast daha az trafik yaratır.

Trafiğin yanında bellek de önemlidir. Broadcast'te her worker build tablosunun tamamını, yani $B$'yi bellekte tutar; partitioned join'de her worker yalnızca $B/N$'lik bir parçayı tutar. Bu yüzden $B$ başabaş noktasının altında olsa bile worker belleğine sığmıyorsa broadcast mümkün değildir. Trino'nun `join_distribution_type` ayarı varsayılan olarak `AUTOMATIC`'tir: tablo istatistikleri varsa iki stratejinin maliyetini karşılaştırır ve broadcast'i yalnızca build tablosu belirli bir boyutun altındaysa seçer (`join_max_broadcast_table_size`, varsayılanı 100 MB).

**Çözümlü örnek.** 20 worker'lı bir kümede 200 GB'lık bir sipariş tablosu farklı boyutlarda bir tabloyla birleştiriliyor. Başabaş noktası $B^{*} = 200/19 = 10{,}53$ GB'dır.

| Küçük tablo, $B$ | Broadcast trafiği, $19B$ | Partitioned trafiği, $(200+B) \cdot 19/20$ | Worker başına bellek (broadcast / partitioned) | Daha az trafik |
|---|---|---|---|---|
| 0,05 GB (mağazalar) | 0,95 GB | 190,05 GB | 0,05 / 0,0025 GB | broadcast |
| 1 GB (ürünler) | 19 GB | 190,95 GB | 1 / 0,05 GB | broadcast |
| 10 GB (müşteriler) | 190 GB | 199,50 GB | 10 / 0,5 GB | broadcast, az farkla |
| 10,53 GB | 200 GB | 200 GB | 10,53 / 0,53 GB | eşit |
| 20 GB (kampanya geçmişi) | 380 GB | 209 GB | 20 / 1 GB | partitioned |

Mağaza tablosunda broadcast, trafiği 200 kat azaltır. Müşteri tablosunda iki strateji neredeyse aynı trafiği yaratır, ama broadcast her worker'da 10 GB bellek ister; bu yüzden pratikte partitioned join seçilir.

**Kısaca:** broadcast join küçük tabloyu her worker'a kopyalar ve $B(N-1)$ trafik yaratır, partitioned join iki tabloyu da hash ile dağıtır ve $(A+B)(N-1)/N$ trafik yaratır. Küçük tablo $A/(N-1)$'den küçükse broadcast daha az trafik yaratır, ama her worker'ın belleğine sığması da gerekir.

### Join sırası ve dynamic filtering

Üç ya da daha çok tabloyu birleştiren bir sorguda join'lerin hangi sırayla yapıldığı ara sonuçların boyutunu belirler. Trino'nun cost-based optimizer'ı, tablo istatistikleri (satır sayısı, sütunlardaki farklı değer sayısı, boş değer oranı) varsa farklı sıraların ara sonuç boyutlarını tahmin eder ve en ucuzunu seçer. İstatistik yoksa join'ler sorguda yazıldığı sırayla yapılır ve sağdaki tablo build tarafı olur; büyük tabloyu sağa yazmak bellek hatalarına yol açabilir. İstatistikler Hive ve Iceberg tablolarında `ANALYZE` komutuyla toplanır.

**Dynamic filtering**, join'in build tarafında hangi anahtar değerlerinin bulunduğunu çalışma sırasında toplayıp bu bilgiyi probe tarafının taramasına filtre olarak iletme tekniğidir. Örneğin sipariş tablosu tarih anahtarına göre bölümlenmişse ve tarih tablosundan yalnızca son 7 gün seçilmişse, Trino bu 7 tarih anahtarını sipariş taramasına iletir ve diğer günlerin dosyaları hiç okunmaz. Sorguda sipariş tablosunda doğrudan bir tarih filtresi olmasa bile budama gerçekleşir.

**Kısaca:** istatistikler toplanmışsa Trino join sırasını maliyete göre seçer; dynamic filtering ise build tarafındaki anahtarları probe taramasına ileterek gereksiz veriyi okumadan eler.

## Veri çarpıklığı (skew)

Hash ile dağıtım, anahtarlar arasında yük dengeli olduğunda iyi çalışır. **Veri çarpıklığı (data skew)**, bazı anahtar değerlerinin satırların çok büyük bir kısmına sahip olmasıdır. Aynı anahtarlı bütün satırlar aynı worker'a gittiği için o worker'ın işi diğerlerinden çok daha uzun sürer; diğer worker'lar işini bitirip onu bekler. Sorgunun süresi en yavaş worker'ın süresine eşit olduğu için bu tek worker'a **straggler** denir.

Çarpıklığın hızlanmaya etkisini hesaplayalım. Satırların $h$ kadarı tek bir sıcak anahtara (hot key) ait, kalanı birçok anahtara düzgün dağılmış olsun. Sıcak anahtarın gittiği worker, sıcak satırların hepsini ve diğer satırların $1/N$'lik payını alır. En yüklü worker'ın payı ve buna bağlı en büyük hızlanma şudur:

$$
p_{\max} \ge h + \frac{1-h}{N}, \qquad S \le \frac{1}{p_{\max}}
$$

Terimler:
- $h$: sıcak anahtarın satırlar içindeki payı.
- $N$: worker sayısı.
- $p_{\max}$: en yüklü worker'a düşen satırların toplam içindeki payı.
- $S$: hızlanma; bütün iş tek worker'da yapılsaydı süre 1 olurdu, $N$ worker'da süre $p_{\max}$ olur.

Bu formül Amdahl yasasıyla aynı biçimdedir: sıcak anahtarın payı, bölünemeyen sıralı kısım gibi davranır.

**Salting (tuzlama)**, sıcak anahtarı yapay olarak $k$ alt anahtara bölme tekniğidir. Büyük tablodaki sıcak anahtarlı her satıra 0 ile $k-1$ arasında rastgele bir tuz değeri eklenir, küçük tablodaki eşleşen satır ise her tuz değeri için bir kez olmak üzere $k$ kez çoğaltılır. Join anahtarı (anahtar, tuz) çifti olunca sıcak anahtarın satırları $k$ farklı worker'a dağılabilir. Tuzlar farklı worker'lara düşerse en yüklü payın $h/k + (1-h)/N$'ye inmesi beklenir.

**Çözümlü örnek.** Bir ödeme şirketinde 1 milyon ödemenin %30'u büyük bir pazar yerine, kalanı 20.000 küçük işyerine ait olsun ve işyeri anahtarına göre 16 worker'a dağıtılsın. Kodla ölçülen sonuçlar şunlardır:

| Tuz sayısı, $k$ | Teorik en yüklü pay, $0{,}30/k + 0{,}70/16$ | Ölçülen en yüklü pay | Ölçülen hızlanma (en iyisi 16) |
|---|---|---|---|
| 1 (tuz yok) | 0,3438 | 0,3445 | 2,90 |
| 4 | 0,1188 | 0,1192 | 8,39 |
| 8 | 0,0813 | 0,1193 | 8,38 |
| 16 | 0,0625 | 0,0816 | 12,25 |
| 64 | 0,0484 | 0,0718 | 13,93 |

Tuz yokken 16 worker sorguyu ancak 2,9 kat hızlandırır. 4 tuz teorik değere ulaşır, ama 8 tuz hiç iyileşme getirmez. Bunun nedeni tuzlanmış anahtarların da hash ile dağıtılmasıdır: 8 alt anahtarın 16 worker'a hiç çakışmadan düşme olasılığı $\frac{16 \cdot 15 \cdots 9}{16^8} = 0{,}121$'dir, yani çoğu zaman iki alt anahtar aynı worker'a düşer ve o worker sıcak satırların $2/8$'ini alır ($0{,}075 + 0{,}044 = 0{,}119$). Tuz sayısını worker sayısının birkaç katına çıkarmak her worker'a kabaca eşit sayıda alt anahtar düşürür ve bu çakışmaların etkisini azaltır.

**Kısaca:** sıcak bir anahtar, Amdahl yasasındaki sıralı kısım gibi davranarak hızlanmayı $1/(h + (1-h)/N)$ ile sınırlar. Salting sıcak anahtarı alt anahtarlara böler; alt anahtarlar da hash ile dağıldığı için tuz sayısını worker sayısından büyük seçmek gerekir.

## Depolama: sütunlu dosyalar, partition pruning ve predicate pushdown

Trino'nun en hızlı sorgusu, hiç okumadığı veriyi kullanan sorgudur. Veri gölündeki tablolar çoğunlukla **Parquet** ya da **ORC** gibi sütunlu (columnar) dosya biçimlerinde saklanır. Sütunlu biçimde bir sütunun bütün değerleri diskte yan yana durur; bir sorgu 40 sütundan 3'ünü istiyorsa diğer 37 sütunun baytları hiç okunmaz. Buna **projection pushdown** (sütun budama) denir. Aynı türden değerler yan yana durduğu için sıkıştırma da satır tabanlı biçimlerden çok daha iyi çalışır.

Parquet dosyası **row group** denen satır bloklarına bölünür ve her row group'ta her sütunun en küçük ve en büyük değeri (min/max istatistikleri) saklanır. **Predicate pushdown**, `WHERE` koşulunun veriyi okuyan katmana iletilmesi ve koşulu sağlayamayacağı istatistiklerinden belli olan blokların hiç okunmamasıdır. Örneğin bir row group'ta `kullanici` sütununun en büyük değeri 400.000 ise `kullanici BETWEEN 500000 AND 509999` koşuluyla bu blok atlanır.

**Partition pruning (bölüm budama)**, tablonun bir sütunun değerlerine göre ayrı klasörlere bölünmesinden yararlanır. Günlük bölümlenmiş bir tabloda her gün ayrı bir klasördür; `tarih >= DATE '2026-12-15'` koşulu metastore'daki bölüm listesine uygulanır ve diğer günlerin dosyaları planlama sırasında elenir. Taranan veri miktarı bu iki budamanın çarpımıyla kabaca şöyle tahmin edilir:

$$
V_{\text{taranan}} \approx V \cdot \frac{P_{\text{okunan}}}{P} \cdot \frac{c_{\text{okunan}}}{c} \cdot r
$$

Terimler:
- $V$: tablonun toplam boyutu.
- $P$, $P_{\text{okunan}}$: toplam bölüm sayısı ve filtreden sonra okunan bölüm sayısı.
- $c$, $c_{\text{okunan}}$: toplam sütun sayısı ve sorgunun kullandığı sütun sayısı; burada sütunların boyutlarının yaklaşık eşit olduğu varsayılır.
- $r$: kalan row group'lardan min/max istatistikleriyle atlanamayıp okunanların oranı.

**Çözümlü örnek.** Bir web sitesinin 3 yıllık tıklama logu 10 TB'tır, günlük bölümlenmiştir (1095 bölüm) ve 40 sütunu vardır. Son 7 günün 3 sütununu kullanan bir sorgu:

| Adım | Hesap | Sonuç |
|---|---|---|
| Tablonun tamamı | | 10.000 GB |
| Partition pruning | $10.000 \cdot 7/1095$ | 63,93 GB |
| Projection pushdown | $63{,}93 \cdot 3/40$ | 4,79 GB |
| Toplam azalma | $1095/7 \cdot 40/3$ | yaklaşık 2086 kat |

Min/max istatistikleri ancak dosyadaki değerler belli bir düzene sahipse işe yarar. Kodla 1 milyon satırlık bir logu 20 row group'lu bir Parquet dosyasına iki kez yazdık: biri kullanıcı numarasına göre sırasız, diğeri sıralı. %1'lik bir kullanıcı aralığını soran sorgu sırasız dosyada 20 row group'un 20'sini, sıralı dosyada yalnızca 1'ini okumak zorundaydı. Sırasız dosyada her row group'ta 50.000 rastgele kullanıcı vardır ve bir row group'un bu dar aralıktan hiç kullanıcı içermeme olasılığı $0{,}99^{50000} \approx e^{-500}$, yani pratikte sıfırdır; her row group'un min ve max değeri bütün aralığı kaplar. Bu yüzden sık filtrelenen sütuna göre sıralayarak ya da kümeleyerek yazmak (Iceberg'de sort order, Delta'da Z-order) budamanın etkisini büyük ölçüde artırır.

Aynı deneyde 4 sütundan 2'si okunduğunda baytların %50'si değil, sırasız dosyada %59,8'i, sıralı dosyada %51,6'sı okundu. Sütunlar farklı oranlarda sıkışır: beş farklı değeri olan URL sütunu sözlükle (dictionary encoding) çok küçük yer kaplar, sıralanan kullanıcı sütunu ise sıralandığında daha iyi sıkışır. Formüldeki eşit sütun boyutu varsayımı yalnızca kaba bir tahmin verir.

**Kısaca:** sütunlu dosyalar istenmeyen sütunları, partition pruning istenmeyen bölümleri, min/max istatistikleri ise koşulu sağlayamayacak row group'ları okumadan eler. İstatistiklerin işe yaraması için veri sık filtrelenen sütuna göre sıralanmış ya da kümelenmiş olmalıdır.

## Tablo biçimleri ve küçük dosya sorunu

Veri gölündeki dosyaların hangi tabloya ait olduğunu ve tablonun hangi bölümlerden oluştuğunu bir tablo biçimi (table format) tanımlar. Eski **Hive** biçiminde bir tablo bir klasördür, her bölüm bir alt klasördür ve bölüm listesi metastore'da tutulur; dosyaların listesi ise her sorguda klasörler taranarak bulunur. **Apache Iceberg**, **Delta Lake** ve **Apache Hudi** gibi yeni biçimler tablonun dosya listesini, her dosyanın sütun istatistiklerini ve tablonun geçmiş sürümlerini (snapshot) ayrı metadata dosyalarında tutar. Bu sayede klasör taraması gerekmez, satır düzeyinde silme ve güncelleme yapılabilir, bir tablonun geçmiş bir anına sorgu atılabilir (time travel) ve Iceberg'de bölümleme sütunun bir dönüşümüyle (örneğin bir zaman damgasının günü) tanımlanabilir (hidden partitioning). Hidden partitioning'de kullanıcı `ts >= TIMESTAMP '2026-12-15 00:00'` yazsa bile budama yapılır; Hive biçiminde ise ayrı bir `tarih` bölüm sütununa filtre yazmak gerekir.

**Küçük dosya sorunu**, bir tablonun çok sayıda küçük dosyadan oluşmasıdır. Her dosya en az bir split demektir ve her split için dosyayı açma, metadata'yı okuma ve task'a atama gibi sabit bir maliyet ödenir. $V$ boyutunda bir tablo $f$ ortalama boyutlu dosyalardan oluşuyorsa dosya sayısı $V/f$'dir ve bu sabit maliyetin toplamı dosya boyutuyla ters orantılı büyür. Akış halinde sürekli küçük parçalar yazan işler bu sorunu yaratır. Çözüm dosyaları periyodik olarak birleştirmektir (compaction); Trino'nun Iceberg connector'ında bu `ALTER TABLE ... EXECUTE optimize` komutuyla yapılır. Hedef dosya boyutu genellikle 128 MB ile 1 GB arasında seçilir.

**Kısaca:** Iceberg ve Delta gibi tablo biçimleri dosya listesini ve istatistikleri metadata'da tutarak klasör taramasını, satır düzeyinde güncellemeyi ve time travel'ı mümkün kılar. Çok sayıda küçük dosya her split için sabit bir maliyet ödetir ve compaction ile giderilir.

## Federe sorgular

**Federe sorgu (federated query)**, verisi farklı sistemlerde duran tabloları tek bir SQL sorgusunda birleştirmektir. Trino'da her sistem ayrı bir catalog olduğu için bu sıradan bir join gibi yazılır:

```sql
SELECT c.segment, count(*) AS islem, sum(t.tutar) AS hacim
FROM hive.odeme.islem t
JOIN oracle.crm.musteri c ON t.musteri_id = c.musteri_id
WHERE c.segment = 'VIP' AND t.tarih >= DATE '2026-12-01'
GROUP BY c.segment
```

Trino bu sorguda iki kaynaktan da veri çeker ve join'i kendi worker'larında yapar. Hız, kaynaktan ne kadar veri taşındığına bağlıdır. İlişkisel veritabanı connector'ları (Oracle, PostgreSQL, MySQL, SQL Server) JDBC üzerinden çalışır ve Trino koşulları mümkün olduğunca kaynağa iletir: `segment = 'VIP'` filtresi Oracle'a SQL olarak gönderilir ve yalnızca eşleşen satırlar döner. Bazı connector'lar toplama, `LIMIT` ve hatta aynı kaynaktaki iki tablonun join'ini de kaynağa iletebilir. Hangi işin kaynağa iletildiği `EXPLAIN` çıktısında görülür; iletilmeyen her koşul, satırların önce Trino'ya taşınıp orada elenmesi demektir.

**Çözümlü örnek.** Oracle'daki müşteri tablosunda 50 milyon satır var ve VIP segmenti bunların %1'i.

| Durum | Oracle'dan Trino'ya taşınan satır | Not |
|---|---|---|
| Filtre kaynağa iletilirse | 500.000 | Oracle filtreyi kendi indeksleriyle uygular. |
| Filtre iletilmezse | 50.000.000 | Bütün tablo JDBC üzerinden tek tek satır olarak çekilir ve Trino'da elenir. |

JDBC connector'larında bir tablo genellikle tek bir split olarak okunur, yani bütün veri tek bir bağlantıdan akar ve Trino'nun paralelliğinden yararlanmaz. Bu yüzden federe sorgular keşif, birleştirme ve tek seferlik raporlar için çok kullanışlıdır; düzenli çalışan büyük işler için ise kaynak tabloyu önceden veri gölüne kopyalamak daha hızlı ve kaynağa daha az yük bindiren bir yoldur.

**Kısaca:** federe sorgu farklı sistemlerdeki tabloları tek SQL'de birleştirir; hız, filtrelerin ve toplamaların kaynağa iletilmesine (pushdown) bağlıdır ve büyük, düzenli işler için veriyi önceden göle kopyalamak çoğu zaman daha iyidir.

## Bellek, yaklaşık hesaplar ve hata toleransı

Trino ara sonuçları bellekte tuttuğu için bir sorgunun bellek kullanımı sınırlıdır: `query.max-memory-per-node` bir sorgunun tek worker'da, `query.max-memory` bütün kümede kullanabileceği belleği belirler. Sınır aşıldığında sorgu "Query exceeded per-node memory limit" hatasıyla durur. Belleği en çok kullanan işlemler join'lerin build tarafındaki hash tabloları, çok gruplu toplamalar, `count(DISTINCT ...)` ve büyük sıralamalardır. Bazı işlemler için diske taşma (spill to disk) açılabilir, ama bu sorguyu yavaşlatır.

Kesin farklı değer sayımı her farklı değeri bellekte tutmayı gerektirir. **HyperLogLog**, farklı değer sayısını sabit ve küçük bir bellekle tahmin eden bir algoritmadır ve Trino'nun `approx_distinct` fonksiyonu bunu kullanır. Fikir şudur: her değer düzgün dağılmış bir hash'e çevrilir; hash'in ilk bitleri değeri $m$ kovadan birine atar, kalan bitlerde baştaki sıfırların sayısına bakılır. $k$ tane baştaki sıfır görmek yaklaşık $2^{k+1}$ farklı değerde bir kez olan bir olaydır, bu yüzden her kovada görülen en uzun sıfır dizisi o kovaya düşen farklı değer sayısının logaritmasını tahmin eder. Kovaların harmonik ortalaması birleştirilerek toplam tahmin edilir ve tahminin göreli standart hatası şudur:

$$
\sigma_{\text{göreli}} \approx \frac{1{,}04}{\sqrt{m}}
$$

Terimler:
- $m$: kova (register) sayısı; bellek kullanımı $m$ ile orantılıdır ve farklı değer sayısına bağlı değildir.
- $\sigma_{\text{göreli}}$: tahminin gerçek değere göre standart sapmasının gerçek değere oranı.

Trino'da `approx_distinct`'in varsayılan standart hatası 0,023'tür; $m = (1{,}04/0{,}023)^2 \approx 2045$ olduğundan $2^{11} = 2048$ kova kullanılır. Kodla bir müzik uygulamasının farklı dinleyici sayısını 2048 kovalı bir HyperLogLog ile tahmin ettik: 1.000 gerçek değer için 974 (%−2,6), 50.000 için 49.126 (%−1,75), 400.000 için 404.119 (%+1,03) bulundu. Hatalar bir ya da iki standart hata içindedir ve kullanılan bellek, sayılan değer sayısından bağımsız olarak birkaç kilobayttır.

**Hata toleransı (fault tolerance)**, bir makine ya da task çöktüğünde sorgunun baştan başlamadan devam edebilmesidir. Ara sonuçlar bellekte aktığı için klasik Trino'da bir task'ın çökmesi bütün sorgunun hatayla bitmesi demekti. Bunun ne kadar sık olduğunu hesaplayalım: sorgu $T$ task'tan oluşsun ve her task birbirinden bağımsız olarak $p$ olasılıkla çöksün. Sorgunun başarılı olması için bütün task'ların başarılı olması gerekir:

$$
P(\text{sorgu başarısız}) = 1 - (1-p)^{T}, \qquad P_r(\text{sorgu başarısız}) = 1 - \left(1 - p^{\,r+1}\right)^{T}
$$

Terimler:
- $T$: sorgudaki task sayısı.
- $p$: bir task'ın çökme olasılığı.
- $r$: bir task çöktüğünde o task'ın yeniden denenme sayısı; ikinci formül her task'ın $r$ kez yeniden denenebildiği durumdur.

$p = 10^{-4}$ için kısa bir sorgu (50 task) %0,5 olasılıkla başarısız olur. 2.000 task'lık bir ETL işi %18,1, 20.000 task'lık bir iş %86,5 olasılıkla başarısız olur. Her task bir kez yeniden denenebilirse 2.000 task'lık işte bu olasılık $2 \cdot 10^{-5}$'e iner. Trino'nun fault-tolerant execution özelliği bunu yapar: `retry-policy=TASK` ayarıyla ara sonuçlar bir exchange manager aracılığıyla S3, HDFS ya da yerel diske yazılır ve çöken task başka bir worker'da yeniden çalıştırılır. Bedeli, ara sonuçların diske yazılmasının getirdiği ek gecikmedir; kısa etkileşimli sorgular için `retry-policy=QUERY` ile sorguyu baştan yeniden denemek yeterlidir.

**Kısaca:** Trino ara sonuçları bellekte tuttuğu için sorgu başına bellek sınırları vardır. `approx_distinct` HyperLogLog ile 2048 kova ve %2,3 standart hatayla sayar. Uzun işlerde task sayısı arttıkça başarısızlık olasılığı hızla büyür ve fault-tolerant execution bunu task'ları yeniden deneyerek çözer.

## Trino, Spark ve veri ambarı karşılaştırması

Trino, Apache Spark ve bulut veri ambarları (Snowflake, BigQuery, Redshift) büyük veride SQL çalıştırır, ama farklı ihtiyaçlar için tasarlanmıştır. Aşağıdaki tablo farkları özetler:

| Özellik | Trino | Spark | Veri ambarı (Snowflake, BigQuery) |
|---|---|---|---|
| Veriyi kim saklar? | Saklamaz; veri gölünü ve diğer kaynakları yerinde okur. | Saklamaz; dosyaları ve tabloları okuyup yazar. | Kendisi saklar ve yönetir (Iceberg desteği artıyor). |
| Ara sonuçlar | Bellekte, akış halinde; fault-tolerant modda diske yazılır. | Aşamalar arasında diske yazılır (shuffle dosyaları). | Kendi motoruna özel; kullanıcıya görünmez. |
| Gecikme | Saniyeler ile dakikalar; etkileşimli analiz için iyi. | Başlangıç maliyeti daha yüksek; saatlik toplu işler için iyi. | Saniyeler; eşzamanlı çok kullanıcı için iyi. |
| Uzun işlerde dayanıklılık | Fault-tolerant execution açılırsa iyi. | Doğal olarak iyi; çöken aşamalar yeniden hesaplanır. | İyi; servis sağlayıcı yönetir. |
| Farklı kaynakları birleştirme | En güçlü yanı; onlarca connector. | Mümkün ama kod ve yapılandırma gerektirir. | Sınırlı; veri genellikle önce yüklenir. |
| SQL dışı işler | Yok; yalnızca SQL. | Python, Scala, makine öğrenmesi kütüphaneleri, akış işleme. | Sınırlı (UDF, bazı ML fonksiyonları). |

Özetle Trino veri gölü ve farklı kaynaklar üzerinde etkileşimli SQL analizi için, Spark SQL ile sınırlı kalmayan büyük dönüşüm ve makine öğrenmesi işleri için, veri ambarı ise verinin tek bir yönetilen yerde durduğu ve çok sayıda kullanıcının aynı anda rapor çalıştırdığı durumlar için uygundur. Birçok şirket bunları birlikte kullanır: Spark veriyi göle yazar, Trino aynı tabloları sorgular.

**Kısaca:** Trino veriyi saklamadan ve bellekte akarak hızlı, federe SQL sunar; Spark diske yazdığı aşamalar sayesinde uzun ve karmaşık işlerde dayanıklıdır; veri ambarı veriyi kendisi yönetir ve eşzamanlı raporlamada güçlüdür.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Paralelliğin sınırı | Amdahl (1967) iş boyutu sabitken hızlanmanın $1/s$ ile sınırlandığını söyler; Gustafson (1988) makine sayısıyla birlikte iş de büyüdüğünde paralel kısmın payının arttığını ve hızlanmanın neredeyse doğrusal sürdüğünü savunur. | Aynı sorguyu hızlandırmak istiyorsanız Amdahl'ı, daha büyük veriyi aynı sürede işlemek istiyorsanız Gustafson'u düşünün. |
| Hata toleransı | Presto makalesi (Sethi ve ark., 2019) ve Kleppmann (2017), MPP motorlarının hata toleransı yerine düşük gecikmeyi seçtiğini anlatır; Trino 2022'den beri isteğe bağlı fault-tolerant execution sunar. | Kısa sorgularda varsayılan modu, uzun ETL işlerinde `retry-policy=TASK`'ı kullanın. |
| Broadcast maliyeti | Bazı kaynaklar trafiği $B \cdot N$, bazıları $B \cdot (N-1)$ olarak verir; fark, küçük tablonun kendi worker'ındaki payının sayılıp sayılmamasıdır. | Az sayıda worker'da fark önemlidir; büyük kümelerde iki formül aynı sonucu verir. |
| Partial aggregation | Eski metinler kısmi toplamayı her zaman kazançlı sayar; güncel Trino belgeleri grup sayısı yüksekse onu kapatan uyarlamalı bir mekanizma anlatır. | Çok gruplu toplamalarda kazancı `EXPLAIN ANALYZE` ile ölçün. |
| Trino bir veritabanı mı? | Trino belgeleri onun bir veritabanı olmadığını, yalnızca sorgu motoru olduğunu vurgular; bazı satıcılar Trino tabanlı ürünlerini "lakehouse platformu" olarak sunar. | Veriyi ve tablo biçimini ayrı bir katman olarak tasarlayın; Trino'yu bu katmanın üzerindeki motor olarak görün. |
| Presto ve Trino adları | 2020 öncesi yazılar ikisini aynı ürün olarak anlatır; şimdi PrestoDB ve Trino ayrı projelerdir, yapılandırma adları ve özellikler ayrışmıştır. | Bir yazıyı okurken hangi projeyi ve sürümü anlattığına bakın. |

**Kısaca:** kaynaklar paralelliğin sınırına bakış açısında, MPP motorlarının hata toleransında, broadcast maliyetinin sayımında, kısmi toplamanın her zaman kazandırıp kazandırmadığında ve Trino'nun bir veritabanı sayılıp sayılmadığında ayrışır.

Kaynaklar: Sethi ve ark., "Presto: SQL on Everything" (ICDE 2019); Fuller, Moser ve Traverso, *Trino: The Definitive Guide*, 2. baskı (O'Reilly, 2022); Trino belgeleri (Concepts, Cost-based optimizer, Dynamic filtering, Fault-tolerant execution); DeWitt ve Gray, "Parallel Database Systems" (Communications of the ACM, 1992); Amdahl (1967) ve Gustafson (1988); Kleppmann, *Designing Data-Intensive Applications* (2017), 10. bölüm; Flajolet ve ark., "HyperLogLog" (2007); Apache Parquet ve Apache Iceberg belgeleri.

## Simülasyon: broadcast ve partitioned join, bellek ve skew

Simülasyonda bir büyük ve bir küçük tablonun join'ini değiştirebilirsin: worker sayısını, iki tablonun boyutunu, worker belleğini, büyük tablodaki sıcak anahtarın payını, salting için tuz sayısını ve join stratejisini seçebilirsin. Üstteki grafik her worker'ın ne kadar veri işlediğini, alttaki grafik iki stratejinin ağ trafiğini gösterir.

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (20 worker, 200 GB ve 1 GB'lık tablolar) maliyete göre seçim broadcast'tir: trafik 19 GB'tır ve partitioned join'in 190,95 GB'ının onda biridir. Hızlanma 20 kat yerine 18,27 kattır, çünkü her worker 1 GB'lık küçük tablonun tamamını işler.
- Küçük tabloyu 10 GB'a çıkarınca broadcast hâlâ biraz daha az trafik yaratır (190 GB'a karşı 199,50 GB), ama hızlanma 10,50 kata düşer. 20 GB'ta başabaş noktası olan 10,53 GB aşılır ve seçim partitioned join'e geçer.
- Stratejiyi broadcast'e sabitleyip küçük tabloyu 50 GB yapınca her worker 50 GB'lık bir hash tablosu ister; 16 GB'lık bellek yetmez ve sorgu bellek hatasıyla durur. Aynı tablo partitioned join'de worker başına 2,50 GB tutar.
- Stratejiyi partitioned seçip 16 worker ve %30'luk bir sıcak anahtar verince en yüklü worker işin %34,2'sini yapar ve hızlanma 2,92 kata düşer. Broadcast'e geçince skew etkisini kaybeder, çünkü büyük tablo yeniden dağıtılmaz.
- Tuz sayısını 4 yapınca en yüklü pay %11,8'e iner. 8 tuz hiçbir şey kazandırmaz, çünkü iki alt anahtar aynı worker'a düşer; 64 tuzda pay %8,6'ya iner. Python bölümündeki ölçüm de 4 ve 8 tuz için aynı tabloyu gösterir.

**Kısaca:** küçük tablo başabaş noktasının altında ve worker belleğine sığıyorsa broadcast daha az trafik yaratır ve skew'dan etkilenmez; aksi halde partitioned join gerekir ve sıcak anahtarlar salting ile, tuz sayısı worker sayısından büyük seçilerek dağıtılır.

## Python ile

Aşağıdaki kod çalışan bir Trino kümesi gerektirmez. Trino'nun içindeki maliyetleri ve mekanizmaları pandas, NumPy ve PyArrow ile yeniden üretir: Amdahl hızlanmasını, kısmi toplamanın ağ trafiğini azaltmasını, iki join stratejisinin trafiğini ve başabaş noktasını, sıcak bir anahtarın yükünü ve salting'in etkisini, Parquet dosyasında min/max istatistikleriyle row group atlamayı, partition pruning hesabını, federe sorguda pushdown'ın etkisini, HyperLogLog ile yaklaşık sayımı ve task'ların yeniden denenmesinin hata olasılığına etkisini hesaplar.

```python
import hashlib, math, os, tempfile
import numpy as np, pandas as pd
import pyarrow as pa, pyarrow.parquet as pq

pd.set_option("display.width", 120)
rng = np.random.default_rng(7)

# 1) Amdahl yasası: işin s kadarı sıralı (paralel yapılamaz), kalanı N işçiye bölünür
def amdahl(s, n):
    return 1 / (s + (1 - s) / n)
print(pd.DataFrame({"N": [1, 8, 64, 1000]}).assign(
    hizlanma_s_005=lambda d: d.N.map(lambda n: round(amdahl(0.05, n), 2)),
    hizlanma_s_001=lambda d: d.N.map(lambda n: round(amdahl(0.01, n), 2))).to_string(index=False))

# 2) Kısmi toplama (partial aggregation): her işçi önce kendi verisini özetler, sonra yalnızca özetleri gönderir
n_satir, N = 2_000_000, 10
sehir = rng.zipf(1.3, n_satir) % 81                 # 81 il, birkaç büyük il baskın
yolcu = rng.integers(0, 1_500_000, n_satir)          # 1,5 milyon farklı yolcu
isci = rng.integers(0, N, n_satir)                   # her satır rastgele bir split'te
def karistirilan(anahtar):
    kismi = len(pd.DataFrame({"i": isci, "k": anahtar}).drop_duplicates())
    return kismi
beklenen = N * 1_500_000 * (1 - math.exp(-n_satir / (N * 1_500_000)))   # her işçide beklenen farklı yolcu × N
print("yolcu için beklenen gönderim:", round(beklenen))
print(pd.DataFrame({
    "gruplama": ["sehir (81 grup)", "yolcu (~1,5 milyon grup)"],
    "kismisiz_gonderilen": [n_satir, n_satir],
    "kismi_ile_gonderilen": [karistirilan(sehir), karistirilan(yolcu)]}).assign(
    azalma=lambda d: (1 - d.kismi_ile_gonderilen / d.kismisiz_gonderilen).round(4)).to_string(index=False))

# 3) Join dağıtımı: broadcast ile partitioned arasındaki ağ trafiği (GB), yalnızca düğümler arası
def ag_broadcast(A, B, N):   return B * (N - 1)
def ag_partitioned(A, B, N): return (A + B) * (N - 1) / N
A, N = 200, 20
tablo = pd.DataFrame({"B_GB": [0.05, 1, 10, A / (N - 1), 20]})
tablo["broadcast_ag"] = tablo.B_GB.map(lambda b: round(ag_broadcast(A, b, N), 2))
tablo["partitioned_ag"] = tablo.B_GB.map(lambda b: round(ag_partitioned(A, b, N), 2))
tablo["isci_bellek_broadcast"] = tablo.B_GB.round(3)
tablo["isci_bellek_partitioned"] = (tablo.B_GB / N).round(4)
print(tablo.round(3).to_string(index=False))
print("başabaş noktası B* = A/(N-1) =", round(A / (N - 1), 3), "GB")

# 4) Çarpıklık (skew): ödemelerin %30'u tek bir işyerine aitse hash dağıtımı
n_odeme, N = 1_000_000, 16
isyeri = np.where(rng.random(n_odeme) < 0.30, 0, rng.integers(1, 20_001, n_odeme))
def ozet(x):                                          # kararlı tamsayı karıştırma
    x = (x * 0x9E3779B1) & 0xFFFFFFFF
    return x ^ (x >> 16)
def yuk(anahtar):
    pay = np.bincount(ozet(anahtar) % N, minlength=N) / len(anahtar)
    return pay.max(), 1 / pay.max()
sonuc = []
for k in [1, 4, 8, 16, 64]:                               # salting: sıcak anahtar k alt anahtara bölünür
    tuz = rng.integers(0, k, n_odeme)
    anahtar = np.where(isyeri == 0, isyeri * 1000 + tuz + 1_000_000, isyeri)
    en_cok, hiz = yuk(anahtar)
    sonuc.append({"tuz_k": k, "en_yuklu_isci_payi": round(en_cok, 4), "hizlanma": round(hiz, 2),
                  "teorik_pay": round(0.30 / k + 0.70 / N, 4)})
print(pd.DataFrame(sonuc).to_string(index=False))
print("k=8 tuzun 16 işçiye çakışmadan düşme olasılığı:", round(math.prod((N - i) / N for i in range(8)), 4))

# 5) Parquet row group istatistikleriyle atlama: sırasız ve sıralı yazılmış aynı tablo
n = 1_000_000
log = pd.DataFrame({"kullanici": rng.integers(0, 1_000_000, n), "sure_ms": rng.integers(5, 3000, n),
                    "url": rng.choice(["/", "/sepet", "/odeme", "/urun", "/ara"], n),
                    "bayt": rng.integers(200, 90_000, n)})
dizin = tempfile.mkdtemp()
def okunan_gruplar(df, ad):
    yol = os.path.join(dizin, ad)
    pq.write_table(pa.Table.from_pandas(df, preserve_index=False), yol, row_group_size=50_000)
    md = pq.ParquetFile(yol).metadata
    say = 0
    for g in range(md.num_row_groups):
        st = md.row_group(g).column(0).statistics
        if st.max >= 500_000 and st.min <= 509_999:     # WHERE kullanici BETWEEN 500000 AND 509999
            say += 1
    toplam = sum(md.row_group(g).column(c).total_compressed_size for g in range(md.num_row_groups) for c in range(4))
    sutun = sum(md.row_group(g).column(c).total_compressed_size for g in range(md.num_row_groups) for c in [0, 1])
    return md.num_row_groups, say, round(sutun / toplam, 3)
r1, r2 = okunan_gruplar(log, "sirasiz.parquet"), okunan_gruplar(log.sort_values("kullanici"), "sirali.parquet")
print(pd.DataFrame([("sırasız", *r1), ("kullaniciya göre sıralı", *r2)],
      columns=["yazim", "row_group", "okunan_row_group", "iki_sutunun_bayt_payi"]).to_string(index=False))

# 6) Bölüm budama (partition pruning) ve sütun seçimi: 10 TB, 3 yıl günlük bölüm, 40 sütundan 3'ü, son 7 gün
print("taranan GB:", round(10_000 * (7 / 1095) * (3 / 40), 2), "| azalma katı:", round(1095 / 7 * 40 / 3))
# Federe sorgu: Oracle'daki 50 milyon satırlık müşteri tablosundan %1'lik segment
print("pushdown ile aktarılan satır:", int(50_000_000 * 0.01), "| pushdown olmadan:", 50_000_000)

# 7) approx_distinct: HyperLogLog, m = 2048 kova (Trino varsayılanı, standart hata 1,04/sqrt(m))
def hll(degerler, p=11):
    m = 1 << p; M = np.zeros(m, dtype=np.int64)
    for v in degerler:
        h = int.from_bytes(hashlib.blake2b(str(v).encode(), digest_size=8).digest(), "big")
        j, w = h >> (64 - p), h & ((1 << (64 - p)) - 1)
        M[j] = max(M[j], (64 - p) - w.bit_length() + 1)
    alfa = 0.7213 / (1 + 1.079 / m)
    E = alfa * m * m / np.sum(2.0 ** -M)
    sifir = np.sum(M == 0)
    return m * math.log(m / sifir) if E <= 2.5 * m and sifir else E
print("teorik standart hata:", round(1.04 / math.sqrt(2048), 4))
print(pd.DataFrame([{"gercek": c, "tahmin": round(hll(range(c * 7, c * 8))), } for c in [1_000, 50_000, 400_000]]).assign(
    goreli_hata=lambda d: ((d.tahmin - d.gercek) / d.gercek).round(4)).to_string(index=False))

# 8) Hata toleransı: T görevli bir sorguda her görev bağımsız olarak p olasılıkla çökerse
p = 1e-4
print(pd.DataFrame([{"gorev": T, "yeniden_denemesiz": round(1 - (1 - p) ** T, 4),
                     "gorev_basina_1_tekrar": f"{1 - (1 - p ** 2) ** T:.1e}"} for T in [50, 2_000, 20_000]]).to_string(index=False))
```

Çıktı:

```
   N  hizlanma_s_005  hizlanma_s_001
   1            1.00            1.00
   8            5.93            7.48
  64           15.42           39.26
1000           19.63           90.99
yolcu için beklenen gönderim: 1872400
                gruplama  kismisiz_gonderilen  kismi_ile_gonderilen  azalma
         sehir (81 grup)              2000000                   810  0.9996
yolcu (~1,5 milyon grup)              2000000               1872806  0.0636
  B_GB  broadcast_ag  partitioned_ag  isci_bellek_broadcast  isci_bellek_partitioned
 0.050          0.95          190.05                  0.050                    0.002
 1.000         19.00          190.95                  1.000                    0.050
10.000        190.00          199.50                 10.000                    0.500
10.526        200.00          200.00                 10.526                    0.526
20.000        380.00          209.00                 20.000                    1.000
başabaş noktası B* = A/(N-1) = 10.526 GB
 tuz_k  en_yuklu_isci_payi  hizlanma  teorik_pay
     1              0.3445      2.90      0.3438
     4              0.1192      8.39      0.1187
     8              0.1193      8.38      0.0812
    16              0.0816     12.25      0.0625
    64              0.0718     13.93      0.0484
k=8 tuzun 16 işçiye çakışmadan düşme olasılığı: 0.1208
                  yazim  row_group  okunan_row_group  iki_sutunun_bayt_payi
                sırasız         20                20                  0.598
kullaniciya göre sıralı         20                 1                  0.516
taranan GB: 4.79 | azalma katı: 2086
pushdown ile aktarılan satır: 500000 | pushdown olmadan: 50000000
teorik standart hata: 0.023
 gercek  tahmin  goreli_hata
   1000     974      -0.0260
  50000   49126      -0.0175
 400000  404119       0.0103
 gorev  yeniden_denemesiz gorev_basina_1_tekrar
    50             0.0050               5.0e-07
  2000             0.1813               2.0e-05
 20000             0.8647               2.0e-04
```

Çıktı sayfadaki elle hesapları doğrular. Kısmi toplamada şehre göre gruplama 2 milyon satırı 810 satıra indirir; yolcuya göre gruplamada ölçülen 1.872.806 satır, formülün verdiği 1.872.400 ile uyuşur ve azalma yalnızca %6,4'tür. Join tablosunda iki strateji başabaş noktası olan 10,526 GB'ta tam olarak 200 GB trafik yaratır. Salting satırları en öğretici olanıdır: 4 tuz teorik değere ulaşır, 8 tuz ise 4 tuzdan daha iyi değildir, çünkü 8 alt anahtarın 16 worker'a çakışmadan düşme olasılığı yalnızca 0,1208'dir. Parquet deneyinde aynı veri sıralanarak yazıldığında okunması gereken row group sayısı 20'den 1'e iner. HyperLogLog tahminleri teorik %2,3'lük standart hatanın bir ya da iki katı içindedir.

**Kısaca:** kod Trino'nun hızını belirleyen ağ, bellek ve okuma maliyetlerini çalışan bir küme olmadan ölçer ve özellikle salting'de hash çakışmalarının teorik kazancı nasıl azalttığını gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

- **Sorgu "Query exceeded per-node memory limit" hatasıyla duruyor.** Genellikle büyük bir tablo join'in build tarafındadır ya da çok gruplu bir toplama vardır. Tablolarda `ANALYZE` çalıştırarak optimizer'ın doğru tarafı seçmesini sağlayın, istatistik yoksa küçük tabloyu join'in sağına yazın, `join_distribution_type` ayarını `PARTITIONED` yapın, gereksiz sütunları sorgudan çıkarın ve gerekirse spill to disk'i açın.
- **Bir task diğerlerinden çok uzun sürüyor.** Veride skew vardır. `EXPLAIN ANALYZE` çıktısında task başına satır sayılarına bakın. Sıcak anahtarı salting ile bölün, ya da onu ayrı bir sorguda işleyip sonucu `UNION ALL` ile birleştirin; küçük tablo broadcast edilebiliyorsa broadcast join skew'dan etkilenmez.
- **Tarih filtresi olduğu halde tablonun tamamı taranıyor.** Filtre bölüm sütununa değil, ondan türetilen bir ifadeye yazılmıştır (örneğin `date(ts)` ya da bir `CAST`), ya da sorgu bölüm sütunu yerine başka bir zaman sütununu filtreliyordur. Filtreyi doğrudan bölüm sütununa yazın; Iceberg'de hidden partitioning bu sorunu büyük ölçüde ortadan kaldırır. `EXPLAIN` çıktısında taranan bölümleri kontrol edin.
- **Oracle ya da PostgreSQL ile federe sorgu çok yavaş.** Filtreler kaynağa iletilmiyordur ya da tablo tek bir JDBC bağlantısından okunuyordur. `EXPLAIN` ile pushdown'ı kontrol edin, filtrede kaynağın anlayamayacağı fonksiyonlardan kaçının, büyük tabloları ve düzenli işleri önceden veri gölüne kopyalayın.
- **Küçük bir tabloyu sorgulamak bile yavaş.** Tablo binlerce küçük dosyadan oluşuyordur ve her dosya için ayrı bir split açılıyordur. Iceberg'de `ALTER TABLE ... EXECUTE optimize` ile dosyaları birleştirin ve yazan işlerde hedef dosya boyutunu büyütün.
- **`count(DISTINCT ...)` yavaş ve çok bellek kullanıyor.** Kesin sayım her farklı değeri bellekte tutar. Yaklaşık sonuç yeterliyse `approx_distinct` kullanın; varsayılan standart hata %2,3'tür ve bellek kullanımı sabittir.
- **Uzun bir ETL sorgusu saatler sonra bir worker çöktüğü için başarısız oluyor.** Task sayısı büyüdükçe en az birinin çökme olasılığı hızla artar. Fault-tolerant execution'ı `retry-policy=TASK` ve bir exchange manager ile açın, ya da işi `CREATE TABLE AS` adımlarına bölün.
- **`ORDER BY` ile büyük bir sonuç döndürmek çok yavaş.** Son sıralama tek bir yerde yapılır ve bütün satırlar oraya akar. Yalnızca ilk satırlar gerekiyorsa `LIMIT` ekleyin; Trino bunu her worker'da ilk $n$ satırı tutan bir TopN işlemine çevirir. Sonuç başka bir tabloya yazılacaksa sıralamayı tamamen kaldırın.
- **Satır sayısı beklenmedik biçimde patlıyor.** Join koşulu eksik ya da yanlıştır ve bir cross join'e ya da çoka çok eşleşmeye dönmüştür. Join anahtarlarının her iki tabloda da benzersiz olup olmadığını kontrol edin ve `EXPLAIN` çıktısında `CrossJoin` olup olmadığına bakın.

**Kısaca:** istatistik toplama, doğru join dağıtımı, salting, bölüm sütununa doğrudan filtre, pushdown kontrolü, compaction, `approx_distinct`, fault-tolerant execution, `LIMIT` ve join anahtarlarının denetimi Trino'daki yaygın sorunları çözer.

## Kendini sına

<details><summary>1. Bir işin %2'si sıralı yürüyor. 50 worker'da hızlanma kaç olur ve kaç worker eklenirse eklensin hangi değeri aşamaz?</summary>

$S(50) = 1/(0{,}02 + 0{,}98/50) = 1/0{,}0396 \approx 25{,}25$ kat. Sınır $1/s = 1/0{,}02 = 50$ kattır; 50 worker bu sınırın yalnızca yarısına ulaşır.
</details>

<details><summary>2. 8 worker'da 400 GB'lık bir tablo ile 30 GB'lık bir tablo birleştiriliyor. Broadcast ve partitioned join'in ağ trafiği nedir? Başabaş noktası nerededir?</summary>

Broadcast: $30 \cdot 7 = 210$ GB. Partitioned: $(400 + 30) \cdot 7/8 = 376{,}25$ GB. Başabaş noktası $B^{*} = 400/7 \approx 57{,}1$ GB olduğu için broadcast daha az trafik yaratır, ama her worker'da 30 GB'lık bir hash tablosu gerektirir. Worker belleği buna yetmiyorsa partitioned join seçilmelidir.
</details>

<details><summary>3. 10 worker'da 5 milyon satır gruplanıyor ve 100 grup var. Kısmi toplamayla ağa yaklaşık kaç satır gönderilir? Grup sayısı 10 milyon olsaydı ne olurdu?</summary>

Worker başına 500.000 satır vardır ve $x = 500.000/100 = 5000$ çok büyük olduğu için her worker her grubu görür: $10 \cdot 100 = 1000$ satır. 10 milyon grupta $x = 500.000/10.000.000 = 0{,}05$ olur ve gönderilen satır $10 \cdot 10^7 (1 - e^{-0{,}05}) \approx 4{,}88$ milyondur; 5 milyonluk trafiğin yalnızca %2,5'i kazanılır.
</details>

<details><summary>4. Satırların %40'ı tek bir anahtara ait ve 20 worker'da partitioned join yapılıyor. En iyi durumda hızlanma kaç olur? 4 tuzla, tuzlar ayrı worker'lara düşerse ne olur?</summary>

Tuzsuz en yüklü pay $0{,}40 + 0{,}60/20 = 0{,}43$, hızlanma $1/0{,}43 \approx 2{,}33$ kattır. 4 tuzla pay $0{,}40/4 + 0{,}03 = 0{,}13$ olur ve hızlanma yaklaşık 7,7 kata çıkar. Tuzlar da hash ile dağıtıldığı için iki tanesi aynı worker'a düşerse pay $0{,}20 + 0{,}03 = 0{,}23$ olur; bu yüzden tuz sayısını worker sayısından büyük seçmek daha güvenlidir.
</details>

<details><summary>5. Saatlik bölümlenmiş, 2 yıllık ve 60 sütunlu 30 TB'lık bir tabloda son 24 saatin 5 sütununu okuyan sorgu yaklaşık ne kadar veri tarar?</summary>

İki yılda $2 \cdot 365 \cdot 24 = 17.520$ bölüm vardır. $30.000 \cdot 24/17.520 \cdot 5/60 \approx 3{,}42$ GB taranır. Bu, sütunların eşit boyutlu olduğu varsayımına dayanan kaba bir tahmindir; min/max istatistikleriyle atlanan row group'lar bu miktarı daha da azaltabilir.
</details>

<details><summary>6. Bir Parquet dosyasında row group'larda 100.000 satır var ve sorgu değerlerin %0,1'ini kapsayan bir aralık istiyor. Dosya bu sütuna göre sırasız yazılmışsa bir row group'un atlanma olasılığı nedir? Ne yapılmalı?</summary>

Bir row group'un aralıktan hiç satır içermeme olasılığı $0{,}999^{100.000} \approx e^{-100}$, yani pratikte sıfırdır; her row group okunur. Dosya bu sütuna göre sıralanarak ya da kümelenerek yazılırsa aralığa düşen satırlar bir ya da iki row group'ta toplanır ve diğerleri min/max istatistikleriyle atlanır.
</details>

<details><summary>7. 5.000 task'lık bir sorguda her task $2 \cdot 10^{-5}$ olasılıkla çöküyor. Sorgunun başarısız olma olasılığı nedir? Her task bir kez yeniden denenebilseydi ne olurdu?</summary>

$1 - (1 - 2 \cdot 10^{-5})^{5000} \approx 1 - e^{-0{,}1} \approx 0{,}095$, yani yaklaşık %9,5. Bir yeniden denemeyle bir task'ın iki kez üst üste çökme olasılığı $4 \cdot 10^{-10}$ olur ve sorgunun başarısız olma olasılığı yaklaşık $5000 \cdot 4 \cdot 10^{-10} = 2 \cdot 10^{-6}$'ya iner.
</details>

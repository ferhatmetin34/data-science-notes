## Bu konu neden var?

Bir sistem ilk günlerinde tek bir sunucuda rahatça çalışır. Kullanıcı sayısı arttıkça sorular değişir: sayfa neden bazen 3 saniyede açılıyor, sunucu %90 dolulukta neden her şey yavaşladı, bir sunucu daha eklemek ne kazandırır, "yılda en fazla 9 saat kesinti" sözü verilebilir mi, yeni bir özellik için kaç sunucu ve ne kadar disk gerekir? **System design**, bu sorulara ölçülebilir kavramlarla cevap verme işidir.

Bu sayfa dört temel kavramı anlatır: **latency** (bir isteğin ne kadar sürdüğü), **throughput** (birim zamanda kaç istek işlendiği), **scalability** (yük arttıkça sistemin nasıl büyüdüğü) ve **availability** (sistemin ne kadar süre çalışır durumda olduğu). Bunlara ek olarak SLA/SLO/SLI kavramlarını ve kâğıt kalemle yapılan kapasite tahminlerini (back-of-the-envelope estimates) örneklerle gösterir. Mimari seçenekler [Architecture styles](#mimari-stiller), önbellek ve yük dağıtımı [Load balancing, caching](#cache-lb), verinin sunuculara bölünmesi [Replication, sharding](#replication-sharding), tutarlılık takası [CAP theorem](#cap) sayfasındadır.

## Latency ve throughput

**Latency (gecikme)**, tek bir isteğin başından sonuna geçen süredir: kullanıcı düğmeye bastığından cevap gelene kadar. **Throughput (verim)**, sistemin birim zamanda tamamladığı iş miktarıdır: saniyede istek (QPS, RPS) ya da saniyede megabayt. İkisi farklı şeylerdir: bir otoyolda latency bir arabanın yolculuk süresi, throughput saatte geçen araba sayısıdır. Şerit eklemek throughput'u artırır, ama tek bir arabayı hızlandırmaz.

### Ortalama değil, yüzdelik

Latency tek bir sayı değil, bir dağılımdır. Ortalama yanıltıcıdır, çünkü birkaç çok yavaş istek onu yukarı çeker ya da çok sayıda hızlı istek yavaşları gizler. Bu yüzden **percentile** (yüzdelik) kullanılır:

- **p50 (medyan):** İsteklerin yarısı bundan hızlıdır; tipik kullanıcının deneyimi.
- **p95, p99:** İsteklerin %95'i, %99'u bundan hızlıdır. Geri kalan %1'lik dilime **tail latency** denir.
- **p99.9:** Çok büyük sistemlerde binde bir yavaş istek bile günde milyonlarca kullanıcı demektir.

Tail latency önemlidir, çünkü en çok veri üreten ve en çok istek atan kullanıcılar genellikle en değerli kullanıcılardır ve yavaş isteklerin çoğu onlara denk gelir.

### Tail latency neden büyür: fan-out

Modern bir sayfa tek bir sunucuya değil, aynı anda birçok servise istek atar (profil, öneriler, sepet, reklam). Sayfa, en yavaş cevap gelene kadar bekler. Her servis isteklerin yalnızca %1'inde yavaş olsa bile, N servise aynı anda gidildiğinde en az bir yavaş cevap alma olasılığı:

$$P(\text{en az bir yavaş}) = 1 - (1 - p)^N$$

**Terimler:**
- $p$: tek bir servisin yavaş cevap verme olasılığı (burada p99'un üstü, yani 0,01).
- $N$: sayfanın aynı anda istek attığı servis sayısı.
- $(1-p)^N$: N servisin hepsinin hızlı cevap verme olasılığı; 1'den çıkarınca en az birinin yavaş olma olasılığı kalır.

| N (servis sayısı) | 1 | 5 | 10 | 50 | 100 |
|---|---|---|---|---|---|
| En az bir yavaş cevap | %1,0 | %4,9 | %9,6 | %39,5 | %63,4 |

100 servise dokunan bir sayfada isteklerin %63'ü en az bir servisin p99 gecikmesini yaşar; yani her servisin "nadir" kötü günü, sayfanın sıradan günü olur. Bu yüzden büyük sistemlerde tek tek servislerin p99, hatta p99.9 değerleri izlenir ve yavaş cevaplara karşı aynı isteği bir yedeğe de gönderme (**hedged requests**) ya da zaman aşımı koyma gibi teknikler kullanılır.

### Gecikmenin büyüklük sıraları

Bir tasarımı kafada değerlendirmek için temel işlemlerin yaklaşık sürelerini bilmek gerekir. Kesin değerler donanıma göre değişir, önemli olan büyüklük sıralarıdır:

| İşlem | Yaklaşık süre | Bir saniyeye göre ölçeklersek* |
|---|---|---|
| İşlemci önbelleğinden okuma (L1) | ~1 ns | 1 saniye |
| Ana bellekten okuma | ~100 ns | ~2 dakika |
| SSD'den rastgele okuma | ~100 µs | ~1 gün |
| Aynı veri merkezinde ağ gidiş-dönüşü | ~0,5 ms | ~6 gün |
| Dönen diskte (HDD) arama | ~5–10 ms | ~2–4 ay |
| Kıtalar arası ağ gidiş-dönüşü (İstanbul–ABD doğu kıyısı) | ~100–150 ms | ~3–5 yıl |

\* 1 ns'yi 1 saniye kabul edince diğerlerinin ne kadar süreceği.

Bu tablonun dersleri basittir: bellek diskten, aynı veri merkezi kıtalar arasından kat kat hızlıdır. Bir sayfa için veritabanına 50 ardışık istek atmak, tek bir isteğin süresinin 50 katıdır; önbellek (cache) ve isteklerin toplu yapılması (batching) bu yüzden önemlidir. Kullanıcıya yakın sunucular (CDN, bölgesel veri merkezleri) ise ışık hızının koyduğu sınırı aşmanın tek yoludur.

**Kısaca:** Latency bir isteğin süresi, throughput birim zamandaki iş miktarıdır. Ortalamaya değil p95/p99'a bak; çok servise dokunan sayfalarda tek tek servislerin nadir yavaşlıkları sıradan hale gelir.

## Doluluk ve gecikme: kuyruk etkisi

Bir sunucu saniyede ortalama 100 istek işleyebiliyorsa (istek başına 10 ms), ona saniyede 90 istek göndermek "%90 dolu, hâlâ yer var" gibi görünür. Ama istekler düzenli değil rastgele geldiği için bazı anlarda arka arkaya gelir ve kuyrukta bekler. Rastgele gelişler ve rastgele işlem süreleri varsayan en basit kuyruk modelinde (**M/M/1**) bir isteğin sistemde geçirdiği ortalama süre:

$$W = \frac{1}{\mu - \lambda} = \frac{1/\mu}{1 - \rho}, \qquad \rho = \frac{\lambda}{\mu}$$

**Terimler:**
- $\lambda$ (lambda): gelen istek hızı, saniyede istek.
- $\mu$ (mü): sunucunun işleme kapasitesi, saniyede istek; $1/\mu$ tek bir isteğin ortalama işlem süresidir.
- $\rho$ (ro): doluluk (utilization), gelen yükün kapasiteye oranı; 1'e yaklaştıkça sunucu hiç boş kalmaz.
- $W$: bir isteğin sistemde geçirdiği ortalama toplam süre (kuyrukta bekleme + işlem).

Paydadaki $1 - \rho$ her şeyi açıklar: doluluk %50'den %90'a çıktığında payda 0,5'ten 0,1'e iner ve gecikme beş katına çıkar. 10 ms'lik işlem süresiyle (formül ve 1,5 milyon isteklik simülasyon, Python bölümünde):

| Doluluk | Ortalama (formül) | Ortalama (simülasyon) | p50 (formül) | p99 (formül) | p99 (simülasyon) |
|---|---|---|---|---|---|
| %50 | 20 ms | 20,1 ms | 13,9 ms | 92 ms | 92,5 ms |
| %80 | 50 ms | 49,8 ms | 34,7 ms | 230 ms | 231 ms |
| %90 | 100 ms | 101,8 ms | 69,3 ms | 461 ms | 473 ms |
| %95 | 200 ms | 211,5 ms | 138,6 ms | 921 ms | 1.100 ms |
| %99 | 1.000 ms | 923 ms | 693 ms | 4.605 ms | 4.099 ms |

**Tablo nasıl okunur?** İşlem süresi her satırda aynı (10 ms) olduğu halde kullanıcının gördüğü süre, doluluk arttıkça hızla büyür; %99 dolulukta ortalama 1 saniyeye, p99 4,6 saniyeye çıkar. Simülasyon formülü düşük dolulukta çok iyi tutturur; %95'in üstünde sonuçlar milyonlarca istekte bile kararsızdır, çünkü kuyruk uzun süre birikip boşalır. Bu da yüksek dolulukta sistemin öngörülemez hale geldiğini gösterir. Pratikteki kural buradan gelir: sunucular ortalamada %60–70 dolulukta tutulur, böylece yük artışlarında gecikme "diz" noktasının ötesine geçmez.

Bu modelin yakın akrabası **Little yasası**dır: sistemdeki ortalama iş sayısı $L = \lambda W$. %80 dolulukta $\lambda = 80$ istek/sn ve $W = 0{,}05$ sn olduğundan sunucuda ortalama 4 istek bulunur. Little yasası hiçbir dağılım varsayımı gerektirmez; bir mağazadaki müşteri sayısından bir veritabanındaki açık bağlantı sayısına kadar her kuyrukta geçerlidir. Örneğin saniyede 500 sorgu gelen ve sorgu başına 20 ms süren bir veritabanında aynı anda ortalama 10 sorgu çalışır; bağlantı havuzu en az bu kadar olmalıdır.

**Kısaca:** Gecikme dolulukla doğrusal değil, $1/(1-\rho)$ ile büyür. Sunucuları %100'e yakın çalıştırmak, kapasiteyi verimli kullanmak değil, kullanıcıyı bekletmektir.

## Scalability: yük artınca ne olur?

**Scalability (ölçeklenebilirlik)**, yük arttığında kaynak ekleyerek performansı koruyabilme yeteneğidir. İki yolu vardır:

| | Vertical scaling (dikey, scale up) | Horizontal scaling (yatay, scale out) |
|---|---|---|
| Ne yapılır? | Sunucuyu büyüt: daha çok işlemci, bellek, daha hızlı disk | Daha çok sunucu ekle, yükü aralarında dağıt |
| Avantajı | Uygulama değişmez, tutarlılık kolay, tek makinede işletme basit | Neredeyse sınırsız, bir sunucu çökse de sistem çalışır, sıradan donanım |
| Dezavantajı | Bir üst sınırı var, büyük makineler orantısız pahalı, tek arıza noktası | Uygulama buna göre tasarlanmalı (stateless), dağıtık sistem karmaşıklığı (ağ, tutarlılık) |
| Tipik kullanım | Veritabanları (özellikle başlangıçta), tek sunuculu servisler | Web ve uygulama sunucuları, büyük veri işleme, NoSQL |

Yatay ölçeklemenin ön koşulu **stateless** (durumsuz) servislerdir: bir isteğin hangi sunucuya gittiğinin önemi olmamalıdır. Kullanıcı oturumu gibi durum bilgisi sunucunun belleğinde değil, ortak bir yerde (Redis, veritabanı) tutulur; böylece load balancer istekleri istediği sunucuya gönderebilir. Veritabanı gibi durum tutan bileşenleri yatay ölçeklemek çok daha zordur ve [Replication, sharding](#replication-sharding) sayfasındaki teknikleri gerektirir.

Ölçeklemenin bir sınırı da işin paralel yapılamayan kısmıdır. **Amdahl yasası**na göre bir işin $s$ kadarı sıralıysa, sınırsız sunucuyla bile en fazla $1/s$ kat hızlanma elde edilir: işin %5'i sıralıysa hızlanma 20 katı geçemez. Gerçek sistemlerde sunucular arası koordinasyon maliyeti (kilitler, ağ trafiği) sunucu sayısıyla birlikte artar ve bir noktadan sonra sunucu eklemek sistemi yavaşlatabilir; Neil Gunther'in **Universal Scalability Law** modeli bu etkiyi ölçer. Paralellik ve Amdahl yasası [Trino/Presto](#trino-mpp) sayfasında sayısal örneklerle de anlatılır.

**Kısaca:** Önce dikey ölçekle (basit), sınıra gelince yatay ölçekle. Yatay ölçek için servisleri durumsuz yap; durum tutan katmanlar (veritabanı) en zor ölçeklenen kısımdır.

## Availability: sistem ne kadar ayakta?

**Availability (erişilebilirlik)**, sistemin çalışır durumda olduğu sürenin toplam süreye oranıdır ve genellikle "dokuz" sayısıyla ifade edilir:

| Availability | Yılda kesinti | Ayda kesinti |
|---|---|---|
| %99 ("iki dokuz") | 87,6 saat (~3,65 gün) | 438 dakika (~7,3 saat) |
| %99,9 ("üç dokuz") | 8,76 saat | 43,8 dakika |
| %99,99 ("dört dokuz") | 52,6 dakika | 4,4 dakika |
| %99,999 ("beş dokuz") | 5,3 dakika | 26 saniye |

Her ek dokuz, izin verilen kesintiyi on kat azaltır ve maliyeti çoğu zaman on kattan fazla artırır. Beş dokuz, yılda 5 dakika demektir; bir insanın sorunu fark edip müdahale etmesine bile yetmez, bu yüzden otomatik yedeğe geçiş gerektirir.

Availability iki sayıyla da ifade edilebilir:

$$A = \frac{\text{MTBF}}{\text{MTBF} + \text{MTTR}}$$

**Terimler:**
- **MTBF** (mean time between failures): iki arıza arasındaki ortalama süre.
- **MTTR** (mean time to repair): bir arızanın ortalama düzeltilme süresi.

Ayda bir arıza yaşayan ve her birini 30 dakikada düzelten bir sistemin availability'si %99,931'dir. Düzeltme süresi 5 dakikaya indirilirse %99,988'e çıkar. Bu, availability'yi artırmanın en etkili yollarından birinin arızaları azaltmak değil, **hızlı fark edip hızlı düzeltmek** olduğunu gösterir: iyi izleme ve alarmlar, otomatik yeniden başlatma, tek tuşla geri alınabilen sürümler.

### Bileşenlerden sistem availability'si

Bir istek birden çok bileşenden geçiyorsa sistem ancak hepsi çalışırken çalışır. **Seri** bileşenlerde availability'ler çarpılır; **paralel** (yedekli) bileşenlerde ise hepsinin aynı anda çökmesi gerekir:

$$A_{\text{seri}} = A_1 \times A_2 \times \dots \times A_n, \qquad A_{\text{paralel}} = 1 - (1 - A)^k$$

**Terimler:**
- $A_i$: i'inci bileşenin availability'si.
- $k$: aynı bileşenden kaç yedek kopya olduğu.
- $(1-A)^k$: $k$ kopyanın hepsinin aynı anda çalışmıyor olma olasılığı (kopyaların bağımsız çöktüğü varsayılır).

Bir web uygulaması load balancer (%99,99), uygulama sunucuları (her biri %99,9) ve veritabanından (%99,95) oluşsun:

| Tasarım | Toplam availability | Yılda kesinti |
|---|---|---|
| 1 uygulama sunucusu, 1 veritabanı | %99,840 | 841 dakika (~14 saat) |
| 2 uygulama sunucusu, 1 veritabanı | %99,940 | 316 dakika (~5,3 saat) |
| 3 uygulama sunucusu, 1 veritabanı | %99,940 | 315 dakika |
| 2 uygulama sunucusu, 2 veritabanı kopyası | %99,990 | ~53 dakika |

**Tablo nasıl okunur?** İkinci uygulama sunucusu kesintiyi 841'den 316 dakikaya indirir. Üçüncüsü neredeyse hiçbir şey kazandırmaz, çünkü artık zayıf halka tek veritabanıdır: kesintinin neredeyse tamamı oradan gelir. Veritabanına bir kopya eklemek kesintiyi bir kez daha altı kat azaltır. Ders: availability'yi artırmak için önce en zayıf halkayı bul ve tek arıza noktalarını (**single point of failure**) ortadan kaldır. Hesabın bir uyarısı vardır: kopyaların bağımsız çöktüğü varsayılır. Aynı veri merkezindeki iki sunucu aynı elektrik kesintisinde, aynı yazılım hatasında birlikte düşer; gerçek kazanç bu ortak nedenler kadar azalır. Bu yüzden kopyalar farklı availability zone'lara ya da bölgelere dağıtılır.

**Kısaca:** Seri bileşenler availability'yi düşürür, yedekli bileşenler artırır. Önce tek arıza noktalarını kaldır, sonra düzeltme süresini (MTTR) kısalt.

## SLA, SLO ve SLI

Availability ve latency hedefleri üç katmanlı bir dille konuşulur:

- **SLI (service level indicator):** Ölçülen gösterge. "Son 30 günde başarılı cevap veren isteklerin oranı", "isteklerin p99 gecikmesi".
- **SLO (service level objective):** Ekibin kendine koyduğu hedef. "Başarılı isteklerin oranı %99,9'un üstünde olacak", "p99 gecikme 300 ms'nin altında olacak".
- **SLA (service level agreement):** Müşteriye verilen, yaptırımı olan söz. "Aylık availability %99,5'in altına düşerse ücretin %10'u iade edilir". SLA genellikle SLO'dan daha gevşek tutulur, böylece ekip söz ihlal edilmeden önce sorunu fark eder.

SLO'nun bir de **error budget** (hata bütçesi) tarafı vardır: %99,9'luk bir aylık SLO, ayda 43,8 dakikalık kesinti hakkı demektir. Bütçe harcanmamışsa ekip yeni özellikleri hızlıca yayımlayabilir; bütçe tükenmişse yeni sürümler durdurulur ve güvenilirliğe odaklanılır. Bu yaklaşım Google'ın Site Reliability Engineering (SRE) pratiğinden gelir ve hız ile güvenilirlik arasındaki çatışmayı sayısal bir kurala bağlar. %100 bir hedef değildir: hem imkânsızdır hem de kullanıcının kendi internet bağlantısı zaten %100 değildir.

## Zarf arkası hesap (back-of-the-envelope)

Bir tasarımın uygulanabilir olup olmadığını anlamanın ilk adımı kaba bir kapasite hesabıdır. Amaç kesin sayı değil, büyüklük sırasıdır: 1 sunucu mu, 10 mu, 1.000 mi; gigabayt mı, petabayt mı? Varsayımsal bir örnek: bir şehrin toplu taşıma sisteminde kart okutmalarının kaydedileceği bir servis.

| Adım | Varsayım ya da hesap | Sonuç |
|---|---|---|
| Günlük okutma | varsayım | 8.000.000 |
| Ortalama hız | 8.000.000 / 86.400 sn | ~93 okutma/sn |
| Tepe hız | günlük okutmaların %15'i en yoğun saatte: 1.200.000 / 3.600 | ~333 okutma/sn (ortalamanın 3,6 katı) |
| Kayıt boyutu | varsayım | 200 bayt |
| Yıllık ham veri | 8.000.000 × 200 bayt × 365 | ~584 GB |
| 3 kopya ile | × 3 | ~1,75 TB |
| Tepe yazma bant genişliği | 333 × 200 bayt | ~0,07 MB/sn |
| Gereken sunucu | tepe / (2.000 istek/sn × %60 hedef doluluk) | 1 (yedek için 2) |

**Tablo nasıl okunur?** Hesap birkaç önemli şey söyler. Ortalama değil tepe yük tasarımı belirler; sabah ve akşam saatleri ortalamanın birkaç katıdır. Yazma yükü ve bant genişliği küçüktür, yani iş tek bir iyi sunucuya ve sıradan bir veritabanına sığar; burada dağıtık bir NoSQL kümesi kurmak gereksiz karmaşıklık olurdu. Asıl büyüyen şey zamanla biriken veridir: birkaç yılda terabaytlara ulaşır, bu da eski verinin sıkıştırılmış Parquet dosyalarına ve ucuz depolamaya taşınmasını düşündürür (bkz. [Data formats](#veri-formatlari)). Bu tür hesap, yanlış tahmin edilen bir varsayımın sonucu nasıl değiştirdiğini görmek için de kullanılır: günlük okutma 10 kat fazla olsa bile tepe yazma saniyede 3.333 okutmadır ve yine birkaç sunucuya sığar.

Hesap için birkaç kullanışlı yuvarlama: bir günde yaklaşık 100.000 saniye (86.400) vardır; günde 1 milyon istek ≈ saniyede 12 istek; bir yıl ≈ 3 × 10⁷ saniye.

**Kısaca:** Tasarımdan önce kaba hesap yap: ortalama ve tepe istek hızı, veri büyüklüğü ve büyüme hızı, bant genişliği. Çoğu zaman sistemin sanıldığından küçük olduğunu gösterir ve gereksiz karmaşıklığı önler.

## Kavramlar arasındaki bağlar

Bu dört kavram birbirinden bağımsız değildir. Throughput'u artırmak için sunucuları daha yüksek dolulukta çalıştırmak latency'yi büyütür. Availability için eklenen yedekler maliyeti artırır, ama aynı zamanda yük dağıtarak latency'yi düşürür. Yatay ölçek availability'ye yardım eder (bir sunucunun kaybı sistemi durdurmaz), ama dağıtık sistemlerin tutarlılık sorunlarını getirir; bu takas [CAP theorem](#cap) sayfasının konusudur. İyi bir tasarım, her kararın bu dört boyuttaki etkisini açıkça yazar.

## Artıları ve eksileri

| Karar | Artıları | Eksileri |
|---|---|---|
| **Dikey ölçek** | Basit, uygulama değişmez, tutarlılık kolay | Üst sınır, pahalı, tek arıza noktası |
| **Yatay ölçek** | Sınırsıza yakın büyüme, arızaya dayanıklılık | Stateless tasarım şartı, dağıtık sistem karmaşıklığı |
| **Yedekleme (redundancy)** | Availability'yi katlayarak artırır | Maliyet, kopyalar arasında tutarlılık sorunu, ortak arıza nedenleri |
| **Yüksek doluluk** | Donanım verimli kullanılır | Gecikme ve öngörülemezlik hızla artar, ani yüklere yer kalmaz |
| **Sıkı SLO** | Kullanıcıya güven, net hedef | Maliyet, yeni özellik hızının düşmesi |

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş | Bu sayfada |
|---|---|---|---|
| Hangi doluluk güvenli? | Bazı kapasite kılavuzları %70–80'i hedef gösterir | Kuyruk teorisi ve SRE kaynakları gecikmeye duyarlı servislerde %50–60'ı önerir | %60–70; gecikmeye duyarlılığa göre seçilmeli |
| Ortalama mı yüzdelik mi? | Eski izleme pratikleri ortalama gecikmeyi izler | Dean ve Barroso ("The Tail at Scale") ve SRE kitabı p99 ve üstünü vurgular | Yüzdelikler esas alındı |
| M/M/1 modelinin geçerliliği | Ders kitapları M/M/1'i temel model olarak kullanır | Uygulamacılar gerçek trafiğin daha dalgalı olduğunu, gerçek eğrinin daha erken bükülebileceğini belirtir | Model yön göstermek için kullanıldı, gerçek ölçümle doğrulanmalı |
| Gecikme tabloları | Klasik "her programcının bilmesi gereken sayılar" listesi 2010'ların donanımına göredir | Güncel donanımda SSD ve ağ çok daha hızlıdır; büyüklük sıraları yine de geçerlidir | Yaklaşık büyüklük sıraları verildi |
| Availability hesabı | Formüller bağımsız arızalar varsayar | Gerçek kesintilerin çoğu ortak nedenlerden (yazılım sürümü, yapılandırma, bölge kesintisi) gelir | Formül ve bu sınırlılığı birlikte anlatıldı |

<!-- sim -->

## Python ile

Aşağıdaki kod sayfadaki sayıları üretir: M/M/1 kuyruğunda doluluğa göre ortalama ve p99 gecikme (formül ve 1,5 milyon isteklik simülasyon), Little yasası, fan-out'ta tail latency olasılığı, dokuzların kesinti karşılığı, seri ve yedekli bileşenlerin availability'si, MTBF/MTTR ve toplu taşıma örneğinin kapasite hesabı. Simülasyon sonuçları rastgelelik nedeniyle özellikle yüksek dolulukta biraz değişebilir.

```python
import numpy as np
import pandas as pd
pd.set_option("display.width", 200)
rng = np.random.default_rng(5)

# 1) Kuyruk: bir sunucu saniyede ortalama mu = 100 istek işliyor (ortalama 10 ms).
#    İstekler rastgele (Poisson) geliyor. Doluluk rho = lambda / mu arttıkça bekleme nasıl büyür?
#    M/M/1 modelinde toplam süre (bekleme + işlem) üstel dağılır, ortalaması 1 / (mu - lambda).
mu, n = 100.0, 1_500_000
satir = []
for rho in [0.5, 0.8, 0.9, 0.95, 0.99]:
    lam = rho * mu
    gelis = rng.exponential(1 / lam, n); islem = rng.exponential(1 / mu, n)
    bekleme = np.zeros(n)                                  # Lindley: W_{k+1} = max(0, W_k + S_k - A_{k+1})
    for k in range(n - 1):
        bekleme[k + 1] = max(0.0, bekleme[k] + islem[k] - gelis[k + 1])
    sure = (bekleme + islem)[n // 10:] * 1000              # ms, ısınma dönemi atıldı
    satir.append({"doluluk": rho, "ortalama (formül)": round(1000 / (mu - lam), 1), "ortalama (sim)": round(sure.mean(), 1),
                  "p50 (formül)": round(1000 * np.log(2) / (mu - lam), 1), "p99 (formül)": round(1000 * np.log(100) / (mu - lam), 1),
                  "p99 (sim)": round(np.percentile(sure, 99), 1)})
print(pd.DataFrame(satir).to_string(index=False))

# Little yasası: sistemdeki ortalama istek sayısı L = lambda x W
lam, W = 80.0, 1 / (mu - 80.0)
print("Little yasası, doluluk 0,8: L =", round(lam * W, 2), "istek (M/M/1 formülü rho/(1-rho) =", round(0.8 / 0.2, 2), ")")

# 2) Tail latency büyümesi: bir sayfa N servise aynı anda istek atıyor, her servis %1 olasılıkla yavaş (p99'un üstü)
for N in [1, 5, 10, 50, 100]:
    formul = 1 - 0.99 ** N
    sim = (rng.random((100_000, N)) < 0.01).any(axis=1).mean()
    print(f"N = {N:>3}: en az bir yavaş cevap olasılığı formül {formul:.3f}, simülasyon {sim:.3f}")

# 3) Availability: yılda ne kadar kesinti?
for a in [0.99, 0.999, 0.9999, 0.99999]:
    dk = (1 - a) * 365 * 24 * 60
    print(f"%{a * 100:g}: yılda {dk / 60:.2f} saat ({dk:.1f} dakika), ayda {dk / 12:.1f} dakika")

# Seri ve paralel bileşenler: load balancer -> uygulama sunucuları -> veritabanı
lb, app, db = 0.9999, 0.999, 0.9995
def paralel(a, k): return 1 - (1 - a) ** k
for k in [1, 2, 3]:
    toplam = lb * paralel(app, k) * db
    print(f"{k} uygulama sunucusu: toplam availability {toplam:.5f}, yılda {(1 - toplam) * 525600:.0f} dakika kesinti")
print("Veritabanı da 2 kopya olursa (2 uygulama sunucusuyla):", round(lb * paralel(app, 2) * paralel(db, 2), 5))
# MTBF ve MTTR: ayda bir arıza, her biri 30 dakikada düzeltiliyor
mtbf, mttr = 30 * 24 * 60, 30
print("MTBF/(MTBF+MTTR) =", round(mtbf / (mtbf + mttr), 5), "| MTTR 5 dakikaya inerse:", round(mtbf / (mtbf + 5), 5))

# 4) Zarf arkası hesap (varsayımsal): bir şehrin toplu taşıma kart okutmaları
gunluk = 8_000_000          # günde okutma (varsayım)
kayit_bayt = 200            # bir okutma kaydı
tepe_payi = 0.15            # en yoğun saatte günlük okutmaların payı
ort_qps = gunluk / 86400
tepe_qps = gunluk * tepe_payi / 3600
yillik_gb = gunluk * kayit_bayt * 365 / 1e9
print(f"ortalama {ort_qps:.0f} okutma/sn | en yoğun saatte {tepe_qps:.0f} okutma/sn ({tepe_qps / ort_qps:.1f} kat)")
print(f"yıllık ham veri {yillik_gb:.0f} GB, 3 kopya ile {3 * yillik_gb:.0f} GB | tepe yazma bant genişliği {tepe_qps * kayit_bayt / 1e6:.2f} MB/sn")
sunucu_kapasitesi = 2_000   # bir sunucunun güvenle kaldırdığı istek/sn (varsayım), hedef doluluk %60
print("gereken sunucu (tepe, %60 doluluk):", int(np.ceil(tepe_qps / (sunucu_kapasitesi * 0.6))))
```

Çıktı:

```
 doluluk  ortalama (formül)  ortalama (sim)  p50 (formül)  p99 (formül)  p99 (sim)
    0.50               20.0            20.1          13.9          92.1       92.5
    0.80               50.0            49.8          34.7         230.3      231.2
    0.90              100.0           101.8          69.3         460.5      473.3
    0.95              200.0           211.5         138.6         921.0     1099.5
    0.99             1000.0           923.0         693.1        4605.2     4098.8
Little yasası, doluluk 0,8: L = 4.0 istek (M/M/1 formülü rho/(1-rho) = 4.0 )
N =   1: en az bir yavaş cevap olasılığı formül 0.010, simülasyon 0.011
N =   5: en az bir yavaş cevap olasılığı formül 0.049, simülasyon 0.050
N =  10: en az bir yavaş cevap olasılığı formül 0.096, simülasyon 0.097
N =  50: en az bir yavaş cevap olasılığı formül 0.395, simülasyon 0.397
N = 100: en az bir yavaş cevap olasılığı formül 0.634, simülasyon 0.632
%99: yılda 87.60 saat (5256.0 dakika), ayda 438.0 dakika
%99.9: yılda 8.76 saat (525.6 dakika), ayda 43.8 dakika
%99.99: yılda 0.88 saat (52.6 dakika), ayda 4.4 dakika
%99.999: yılda 0.09 saat (5.3 dakika), ayda 0.4 dakika
1 uygulama sunucusu: toplam availability 0.99840, yılda 841 dakika kesinti
2 uygulama sunucusu: toplam availability 0.99940, yılda 316 dakika kesinti
3 uygulama sunucusu: toplam availability 0.99940, yılda 315 dakika kesinti
Veritabanı da 2 kopya olursa (2 uygulama sunucusuyla): 0.9999
MTBF/(MTBF+MTTR) = 0.99931 | MTTR 5 dakikaya inerse: 0.99988
ortalama 93 okutma/sn | en yoğun saatte 333 okutma/sn (3.6 kat)
yıllık ham veri 584 GB, 3 kopya ile 1752 GB | tepe yazma bant genişliği 0.07 MB/sn
gereken sunucu (tepe, %60 doluluk): 1
```

Çıktıyı nasıl okumalı? İlk tablo kuyruk bölümündeki tablonun kaynağıdır; formül ve simülasyon düşük dolulukta neredeyse aynıdır, %95 ve üstünde simülasyon dalgalanır. Little yasası satırı M/M/1'in kendi formülüyle (4 istek) uyuşur. Fan-out satırlarında formül ve simülasyon üçüncü basamağa kadar örtüşür. Availability satırları dokuzların karşılığını ve üçüncü uygulama sunucusunun neden kazandırmadığını gösterir. Son satırlar zarf arkası hesabın sonuçlarıdır.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Ortalama gecikmeye bakmak | Ortalama iyi görünürken kullanıcılar şikâyet ediyor | p50, p95, p99 izle; panolarda yüzdelik grafikler kullan |
| Yüksek doluluk | Yoğun saatlerde gecikme birden patlıyor | Hedef doluluğu %60–70'te tut, otomatik ölçekleme (autoscaling) kur, tepe yüke göre kapasite planla |
| Tek arıza noktası | Tek veritabanı ya da tek load balancer düşünce her şey duruyor | Her katmanda en az iki kopya; kopyaları farklı availability zone'lara dağıt |
| Sunucuda tutulan oturum bilgisi | Yatay ölçekte kullanıcılar oturumdan düşüyor | Durumu ortak bir yere (Redis, veritabanı) taşı, servisleri stateless yap |
| Çok servise ardışık istek | Sayfa süresi servis sayısıyla birlikte uzuyor | İstekleri paralel at, toplu (batch) sorgu kullan, önbellek ekle |
| Tail latency | Birkaç yavaş servis bütün sayfayı yavaşlatıyor | Zaman aşımı, hedged requests, yavaş bağımlılıklar için yedek cevap (graceful degradation) |
| Uzun düzeltme süresi | Arızalar az ama her biri saatler sürüyor | İzleme ve alarmlar, otomatik yeniden başlatma, hızlı geri alma (rollback) |
| Gereğinden büyük tasarım | Küçük bir iş için karmaşık dağıtık sistem | Önce zarf arkası hesap yap; tek sunucunun yettiği yerde tek sunucu kullan |
| Gerçekçi olmayan SLO | Hedef sürekli ihlal ediliyor ya da maliyet patlıyor | SLO'yu kullanıcı ihtiyacından türet, error budget ile yönet |

## Kendini sına

<details><summary>1. Bir servisin ortalama gecikmesi 80 ms, p99'u 2 saniye. Bu ne anlatır ve neden önemlidir?</summary>

İsteklerin çoğu hızlıdır ama her 100 istekten biri 2 saniyeden uzun sürer. Bu servise aynı anda istek atan bir sayfa ya da bir kullanıcı oturumundaki çok sayıda istek bu yavaş dilime sık sık denk gelir; 10 servise dokunan bir sayfada isteklerin yaklaşık %10'u en az bir yavaş cevap yaşar. Ortalama bu sorunu tamamen gizler.
</details>

<details><summary>2. Bir sunucu saniyede 200 istek işleyebiliyor. Saniyede 180 istek geliyor. M/M/1 modeline göre ortalama gecikme nedir? Bir sunucu daha eklenirse ne olur?</summary>

Doluluk 180/200 = 0,9; ortalama gecikme 1/(200 − 180) = 50 ms (işlem süresi yalnızca 5 ms olduğu halde). İki sunucuya eşit dağıtılırsa her birine 90 istek düşer, doluluk 0,45 olur ve gecikme 1/(200 − 90) ≈ 9,1 ms'ye iner: kapasite iki katına çıkarken gecikme beşte birinin altına düşer.
</details>

<details><summary>3. Bir sistemde load balancer %99,99, uygulama katmanı %99,9 ve veritabanı %99,9 availability'ye sahip. Toplam availability yaklaşık nedir ve hangi iyileştirme en etkilidir?</summary>

Seri bileşenlerde çarpım: 0,9999 × 0,999 × 0,999 ≈ 0,9979, yani yılda yaklaşık 18 saat kesinti. En zayıf iki halka uygulama ve veritabanıdır; ikisine de yedek eklemek (her biri 1 − 0,001² ≈ 0,999999) toplamı load balancer'ın seviyesine, yaklaşık %99,99'a taşır.
</details>

<details><summary>4. Bir veritabanına saniyede 1.200 sorgu geliyor ve her sorgu ortalama 25 ms sürüyor. Bağlantı havuzu en az kaç olmalı?</summary>

Little yasasıyla L = λW = 1.200 × 0,025 = 30. Aynı anda ortalama 30 sorgu çalışır; ani artışlar için havuzu bunun biraz üstünde tutmak gerekir. Havuz 30'un altındaysa istekler havuz için kuyrukta bekler ve gecikme artar.
</details>

<details><summary>5. Aylık %99,95'lik bir SLO'nun error budget'ı nedir? Ayın ilk haftasında 20 dakikalık bir kesinti olduysa ekip ne yapmalıdır?</summary>

30 günlük bir ayda (1 − 0,9995) × 43.200 dakika ≈ 21,6 dakika. 20 dakikalık kesinti bütçenin neredeyse tamamını harcamıştır; ay sonuna kadar riskli sürümler ertelenmeli, kesintinin kök nedeni düzeltilmeli ve güvenilirlik işlerine öncelik verilmelidir.
</details>

<details><summary>6. Bir fotoğraf paylaşım uygulaması günde 2 milyon fotoğraf yüklenmesini bekliyor, fotoğraf başına ortalama 2 MB. Yıllık depolama ve ortalama yükleme bant genişliği kabaca nedir?</summary>

Günde 2 × 10⁶ × 2 MB = 4 TB; yılda yaklaşık 1,46 PB, üç kopya ile 4,4 PB civarı. Ortalama yükleme hızı 4 TB / 86.400 sn ≈ 46 MB/sn, tepe saatlerde bunun birkaç katı. Bu büyüklük, fotoğrafların veritabanında değil object storage'da (S3 gibi) tutulmasını ve sık erişilenlerin CDN ile sunulmasını gerektirir.
</details>

## Kaynaklar

- M. Kleppmann, *Designing Data-Intensive Applications*, Bölüm 1 (reliability, scalability, maintainability; yüzdelikler ve tail latency).
- B. Beyer ve ark. (Google), *Site Reliability Engineering*, SLI/SLO/SLA ve error budget bölümleri.
- J. Dean, L. A. Barroso, "The Tail at Scale", Communications of the ACM, 2013.
- M. Harchol-Balter, *Performance Modeling and Design of Computer Systems* (M/M/1 kuyruğu, Little yasası).
- A. Xu, *System Design Interview*, kapasite tahmini ve ölçekleme bölümleri.
- N. J. Gunther, *Guerrilla Capacity Planning* (Universal Scalability Law).

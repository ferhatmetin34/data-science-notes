## Bu konu neden var?

Bir bankada aynı gün iki çok farklı iş yapılır. Bir müşteri kartını POS cihazına okuttuğunda sistem birkaç milisaniye içinde o kartın bakiyesini okumalı, limiti kontrol etmeli ve işlemi kaydetmelidir; aynı anda binlerce müşteri aynı şeyi yapar. Akşam ise bir analist son bir yılın bütün kart işlemlerini şehre, kanala ve müşteri segmentine göre toplayıp bir kampanya raporu hazırlar. Birinci iş çok sayıda küçük okuma ve yazmadan, ikinci iş az sayıda ama çok büyük okumadan oluşur. Bu iki iş yükü o kadar farklıdır ki veritabanları ikisi için farklı biçimlerde tasarlanır.

**OLTP (online transaction processing, çevrimiçi işlem işleme)**, uygulamaların günlük işlemlerini (kart ödemesi, sipariş, para transferi, kayıt güncelleme) kaydeden iş yüküdür: her sorgu az sayıda satıra dokunur, okuma ve yazma iç içedir ve tutarlılık kritik önemdedir. **OLAP (online analytical processing, çevrimiçi analitik işleme)**, geçmiş veriyi analiz eden iş yüküdür: sorgular milyonlarca satırı tarar ama genellikle az sayıda sütunu kullanır, veri çoğunlukla toplu olarak yüklenir ve nadiren güncellenir. Bu sayfa iki iş yükünün farkını, bu farkın verinin diskte satır satır mı sütun sütun mu saklanmasıyla nasıl ilişkili olduğunu, hangi veritabanı araçlarının hangi iş için tasarlandığını ve hangisinin ne zaman seçileceğini anlatır.

**Kısaca:** OLTP çok sayıda küçük ve tutarlı işlemi kaydeder, OLAP büyük miktarda geçmiş veriyi analiz eder; iş yükleri o kadar farklıdır ki veritabanları ikisi için farklı tasarlanır.

## OLTP ve OLAP: iş yükünün farkları

Aşağıdaki tablo iki iş yükünü özelliklerine göre karşılaştırır:

| Özellik | OLTP | OLAP |
|---|---|---|
| Tipik soru | "Bu kartın bakiyesi ne, işlemi kaydet" | "Geçen yıl kanallara göre toplam harcama ne?" |
| Sorgu başına dokunulan satır | Bir ile birkaç yüz | Milyonlar ile milyarlar |
| Kullanılan sütun | Bir kaydın hemen her sütunu | Yüzlerce sütundan birkaçı |
| Okuma ve yazma | İç içe; her saniye çok sayıda küçük yazma | Çoğunlukla okuma; veri toplu yüklenir |
| Eşzamanlı kullanıcı | Binlerce uygulama isteği | Az sayıda analist ve rapor |
| Önemli ölçü | Gecikme (milisaniye) ve tutarlılık | Tarama hızı (saniyede GB) |
| Veri | Güncel durum | Geçmiş, zaman içinde birikmiş |
| Şema tasarımı | Normalleştirilmiş, tekrarı en aza indiren | Analize uygun, genellikle yıldız şema |

İki iş yükünün en temel farkı, bir sorgunun verinin hangi "dilimine" ihtiyaç duyduğudur. OLTP bir satırın tamamını ister: bir müşterinin bütün bilgileri, bir siparişin bütün alanları. OLAP ise bir sütunun tamamını ister: bütün işlemlerin tutarı, bütün işlemlerin kanalı. Verinin diskte nasıl dizildiği, bu iki dilimden hangisinin ucuza okunabileceğini belirler.

**Kısaca:** OLTP az sayıda satırın bütün sütunlarını, OLAP çok sayıda satırın birkaç sütununu ister; bu fark, verinin diskte satır satır ya da sütun sütun dizilmesinin neden önemli olduğunu açıklar.

## Satır tabanlı depolama ve B-tree index

**Satır tabanlı depolamada (row-oriented storage)** bir satırın bütün sütunları diskte yan yana durur ve satırlar art arda dizilir. Veritabanı diski sabit boyutlu **sayfalar** (page, genellikle 8 KB) halinde okur; bir sayfada onlarca satır bulunur. Oracle, PostgreSQL, MySQL ve SQL Server varsayılan olarak bu düzeni kullanır.

Bir kaydı bütün tabloyu taramadan bulmak için **B-tree index** kullanılır. B-tree, anahtarların sıralı tutulduğu, her düğümü bir sayfa olan ve her düğümden yüzlerce alt düğüme dallanan dengeli bir ağaçtır. Bir anahtarı bulmak için kökten yaprağa inmek gerekir ve okunan sayfa sayısı ağacın yüksekliğidir:

$$
h \approx \lceil \log_f N \rceil
$$

Terimler:
- $N$: tablodaki satır (anahtar) sayısı.
- $f$: dallanma sayısı (fan-out), bir düğümün kaç alt düğüme işaret ettiği; 8 KB'lık bir sayfada yüzlerce anahtar sığdığı için genellikle birkaç yüzdür.
- $h$: ağacın yüksekliği, yani bir kaydı bulmak için okunan index sayfası sayısı.

Logaritmanın tabanı büyük olduğu için ağaç çok yavaş büyür. Dallanma sayısı 500 iken 1 milyon satırlık bir tabloda 3, 1 milyar satırlık bir tabloda yalnızca 4 seviye vardır. Kök ve üst seviyeler genellikle bellekte durduğu için bir milyar satır içinden bir kaydı bulmak bir ya da iki disk okuması gerektirir. Kayıt bulunduktan sonra bütün sütunları aynı sayfadadır ve tek okumayla gelir. Yazma da aynı mantıkla ucuzdur: yeni bir kart işlemi tek bir sayfaya eklenir.

Bu düzenin zayıf yanı analitik sorgulardır. "Bütün işlemlerin tutar toplamı" sorgusu yalnızca tutar sütununa ihtiyaç duyar, ama tutarlar diskte diğer sütunların arasına dağılmıştır; tutarları okumak için bütün sayfaları, yani bütün sütunları okumak gerekir.

**Kısaca:** satır tabanlı depolama bir satırı bütün olarak saklar; B-tree index ile bir kayıt milyarlarca satır arasından birkaç sayfa okunarak bulunur ve yazmalar ucuzdur, ama birkaç sütunu tarayan analitik sorgular bütün sütunları okumak zorunda kalır.

## Sütun tabanlı depolama

**Sütun tabanlı depolamada (column-oriented storage)** her sütunun değerleri diskte ayrı ayrı ve art arda durur: önce bütün tutarlar, sonra bütün kanallar, sonra bütün tarihler. Bir sorgu yalnızca kullandığı sütunları okur. Snowflake, BigQuery, Redshift, ClickHouse, DuckDB ve veri gölündeki Parquet ve ORC dosyaları bu düzeni kullanır. Sütun tabanlı depolamanın gücü dört mekanizmadan gelir.

**Yalnızca gerekli sütunları okumak.** 200 sütunlu bir tabloda 2 sütunu kullanan bir sorgu verinin yaklaşık %1'ini okur.

**Sıkıştırma.** Aynı sütundaki değerler aynı türdendir ve çoğu zaman birbirine benzer. **Dictionary encoding**, az sayıda farklı değeri olan bir sütunda her değeri küçük bir tamsayı koduyla saklar: dört kanalı (mobil, internet, şube, ATM) olan bir sütunda her değer 2 bite iner. **Run-length encoding (RLE)**, art arda tekrarlanan değerleri "değer ve tekrar sayısı" olarak saklar; sıralanmış bir tarih sütununda milyonlarca satır birkaç bin çifte iner. **Delta encoding**, sıralı sayılarda her değeri öncekinden farkıyla saklar.

**Vektörel yürütme (vectorized execution).** Sorgu motoru değerleri tek tek değil, binlerce değerlik bloklar halinde işler; işlemcinin önbelleği ve SIMD komutları çok daha verimli kullanılır.

**Blokları atlamak.** Her sütun bloğu için en küçük ve en büyük değer saklanır; koşulu sağlayamayacağı belli olan bloklar hiç okunmaz. Bu mekanizma [Trino ve MPP](#trino-mpp) sayfasında row group'larla anlatılır.

Bu düzenin zayıf yanı tek kayıt işlemleridir. Bir müşterinin bütün bilgilerini getirmek için her sütunun ayrı bir dosyasından ya da bloğundan bir değer okumak gerekir; bir satır eklemek her sütun dosyasına ayrı ayrı yazmak demektir. Sıkıştırılmış blokların ortasındaki tek bir değeri güncellemek ise bloğun yeniden yazılmasını gerektirebilir. Bu yüzden sütun tabanlı sistemler veriyi toplu yüklemeyi tercih eder; tek tek gelen yazmaları önce bellekte ya da satır tabanlı bir tamponda biriktirip sonra sütun bloklarına toplu olarak dönüştürürler.

**Kısaca:** sütun tabanlı depolama her sütunu ayrı saklar; yalnızca gerekli sütunları okur, aynı türden değerleri çok iyi sıkıştırır, değerleri bloklar halinde işler ve gereksiz blokları atlar. Bedeli, tek bir kaydı okumanın ve yazmanın pahalı olmasıdır.

### Çözümlü örnek: iki sorgu, iki düzen

10 milyon satırlık, 20 sütunlu bir kart işlemleri tablosu düşünelim; her sütun 8 bayt, yani bir satır 160 bayttır ve 8 KB'lık bir sayfaya 51 satır sığar. Sütun tabanlı depoda en küçük okuma biriminin bir sütunun yaklaşık 1 MB'lık bir bloğu olduğunu varsayalım. İki sorguyu karşılaştıralım: bir müşterinin bir işlemini getirmek (OLTP) ve bütün işlemlerde iki sütunu toplamak (OLAP).

| Adım | Satır tabanlı | Sütun tabanlı (sıkıştırmasız) |
|---|---|---|
| Tek işlemi getir: ne okunur? | B-tree'nin 3 seviyesi ve kaydın sayfası | İstenen her sütunun bir bloğu |
| Tek işlemi getir: miktar | $4 \cdot 8 = 32$ KB | 20 sütun istenirse $20 \cdot 1$ MB $= 20$ MB |
| İki sütunun toplamı: ne okunur? | Bütün sayfalar, bütün sütunlar | Yalnızca iki sütun |
| İki sütunun toplamı: miktar | $\lceil 10^7 / 51 \rceil \cdot 8192$ bayt $\approx 1{,}6$ GB | $2 \cdot 10^7 \cdot 8$ bayt $= 160$ MB |

Tek kayıtta satır tabanlı depo yaklaşık 640 kat daha az okur; analitik sorguda ise sütun tabanlı depo sıkıştırma olmadan bile 10 kat daha az okur. Sıkıştırma eklendiğinde fark daha da büyür.

Kodla 1 milyon satırlık, 20 sütunlu bir işlem tablosunu satır tabanlı bir metin dosyası (CSV) ve sütun tabanlı bir Parquet dosyası olarak yazdık. CSV 145,3 MB, Parquet 86,7 MB tuttu. "Kanala göre toplam tutar" sorgusunun ihtiyacı olan iki sütun Parquet'te yalnızca 2,84 MB'tır, yani CSV'nin %1,95'i. Sütunların sıkışması da teoriyle uyuştu:

| Sütun | İçerik | Parquet'teki boyut | Neden? |
|---|---|---|---|
| tarih | Sıralı yazılmış, art arda tekrarlanan değerler | 0,01 MB | RLE ve delta ile milyonlarca değer birkaç bin kayda iner |
| kanal | 4 farklı değer | 0,26 MB | Dictionary ile değer başına 2 bit: $10^6 \cdot 2 / 8 = 0{,}25$ MB |
| şube | 200 farklı değer | 1,01 MB | Dictionary ile değer başına 8 bit: $10^6 \cdot 8 / 8 = 1$ MB |
| rastgele sayı | Sıfır ile bir milyon arası rastgele | 5,18 MB | Düzen yok; sıkıştırma az kazandırır |

**Kısaca:** tek kaydı getirmekte satır tabanlı, birkaç sütunu tarayan sorguda sütun tabanlı depo yüzlerce kat daha az okuyabilir. Sütunların sıkışma oranı içeriklerine bağlıdır: az farklı değerli ve sıralı sütunlar çok iyi, rastgele sütunlar kötü sıkışır.

## Veri OLTP'den OLAP'a nasıl geçer?

Çoğu kurumda iki dünya ayrı sistemlerde yaşar. Uygulamalar OLTP veritabanına yazar; veri düzenli aralıklarla ya da sürekli olarak analitik sisteme taşınır. Analizi canlı OLTP veritabanında yapmak hem yavaştır hem de müşteriye hizmet veren sistemi yavaşlatır.

```mermaid
flowchart LR
    A["Uygulamalar: kart, mobil, şube"] --> B["OLTP veritabanı (satır tabanlı): Oracle, PostgreSQL"]
    B -- "CDC ya da gece toplu aktarım (ETL/ELT)" --> C["Analitik depo (sütun tabanlı): veri ambarı ya da veri gölü"]
    C --> D["Raporlar, dashboard'lar, ML modelleri"]
```

Taşıma iki biçimde yapılır. **Toplu aktarımda (batch ETL/ELT)** veri gece gibi belirli aralıklarla kopyalanır; basittir ama analitik veri her zaman birkaç saat geridedir. **Change Data Capture (CDC)** ise OLTP veritabanının değişiklik günlüğünü (log) okuyarak her değişikliği neredeyse anında analitik sisteme taşır. İki yolun ayrıntıları ileride ETL ve ingestion sayfalarında anlatılacak.

**HTAP (hybrid transactional/analytical processing)**, iki iş yükünü tek bir sistemde çalıştırmayı amaçlar. Çoğu HTAP sistemi aynı veriyi hem satır hem sütun biçiminde tutar: yazmalar satır tabanlı kısma gider, analitik sorgular sütun tabanlı kopyadan okunur ve sistem ikisini senkron tutar. Oracle Database In-Memory, SQL Server'ın columnstore index'leri, SingleStore ve TiDB'nin TiFlash bileşeni bu yaklaşımı kullanır. Faydası, ayrı bir taşıma hattına gerek kalmaması ve analizin güncel veriyle yapılmasıdır; bedeli, ek bellek ve iki biçimi senkron tutmanın getirdiği karmaşıklıktır.

**Kısaca:** OLTP verisi genellikle toplu aktarım ya da CDC ile ayrı bir sütun tabanlı analitik sisteme taşınır; HTAP sistemleri aynı veriyi iki biçimde tutarak ikisini tek sistemde birleştirmeye çalışır.

## Araçlar ve farkları

Aşağıdaki tablo yaygın araçları türlerine göre gruplar. SQL bu araçların neredeyse hepsinin ortak sorgu dilidir; farkları sorgunun yazılışında değil, verinin nasıl saklandığında, nerede çalıştığında ve hangi iş yükü için tasarlandığındadır.

| Tür | Örnekler | Depolama düzeni | Güçlü yanı | Zayıf yanı | Tipik kullanım |
|---|---|---|---|---|---|
| İlişkisel OLTP veritabanı | Oracle, PostgreSQL, MySQL, SQL Server | Satır tabanlı, B-tree index | Tutarlılık (ACID), hızlı tek kayıt okuma ve yazma, olgun araçlar | Büyük taramalarda yavaş; tek makinede ölçeklenir | Bankacılık çekirdek sistemleri, e-ticaret siparişleri, uygulama veritabanları |
| Bulut veri ambarı | Snowflake, BigQuery, Amazon Redshift, Azure Synapse | Sütun tabanlı, depolama ve hesaplama ayrı | Yönetilen hizmet, büyük taramalar, eşzamanlı rapor kullanıcıları | Tek kayıt güncellemeleri pahalı; sorgu ya da hesaplama başına maliyet | Kurumsal raporlama, BI, analitik modelleme |
| Gerçek zamanlı OLAP | ClickHouse, Apache Druid, Apache Pinot | Sütun tabanlı, sürekli veri alımı | Saniyenin altında analitik sorgu, yüksek veri alım hızı | Join'ler ve güncellemeler sınırlı | Canlı dashboard'lar, log ve olay analizi, ürün analitiği |
| Gömülü analitik motor | DuckDB | Sütun tabanlı, tek süreç içinde | Kurulum yok; dizüstünde Parquet ve CSV üzerinde hızlı analiz | Tek makine; çok kullanıcılı sunucu değil | Veri bilimcinin yerel analizi, küçük ve orta boy veri hatları |
| Veri gölü üzerinde sorgu motoru | Trino, Spark SQL, Amazon Athena | Veriyi saklamaz; Parquet ve ORC dosyalarını okur | Ucuz nesne depolama, farklı kaynakları birleştirme | Performans dosya düzenine ve tablo biçimine bağlı | Veri gölü analizi, federe sorgular |
| HTAP | Oracle In-Memory, SQL Server columnstore, SingleStore, TiDB | Satır ve sütun birlikte | İşlem ve analiz tek sistemde, güncel veri | Ek bellek ve karmaşıklık | Operasyonel raporlama, güncel veriyle analiz |
| NoSQL veritabanları | MongoDB, Cassandra, Redis | Belge, geniş sütun ya da anahtar-değer | Esnek şema, yatay ölçekleme, çok yüksek yazma hızı | Join ve karmaşık analiz sınırlı | Ayrı bir sayfada anlatılacak |

Aynı adı taşıyan "sütun" kavramına dikkat etmek gerekir. Cassandra ve HBase gibi **wide-column** NoSQL veritabanları sütun tabanlı analitik depolar değildir: veriyi satır anahtarına göre gruplar ve tek kayıt erişimi için tasarlanmışlardır. Sütun tabanlı (columnar) analitik depolama ile wide-column veri modeli farklı şeylerdir.

**Kısaca:** OLTP için satır tabanlı ilişkisel veritabanları, analiz için sütun tabanlı veri ambarları, gerçek zamanlı OLAP motorları, DuckDB ve veri gölü motorları kullanılır; HTAP ikisini birleştirir. Araçların farkı SQL'in yazılışında değil, depolama düzeninde ve tasarlandıkları iş yükündedir.

## Hangisi ne zaman?

Doğru seçimi iş yükünün soruları belirler:

| İhtiyaç | Seçim | Neden? |
|---|---|---|
| Her saniye binlerce küçük okuma ve yazma, tutarlılık şart | İlişkisel OLTP veritabanı | Satır tabanlı düzen, B-tree index ve işlem (transaction) desteği |
| Yıllık veride milyonlarca satırı toplayan raporlar | Sütun tabanlı veri ambarı ya da veri gölü | Yalnızca gerekli sütunlar okunur ve sıkıştırılır |
| Saniyeler içinde güncellenen canlı dashboard | Gerçek zamanlı OLAP (ClickHouse, Druid, Pinot) | Sürekli veri alımı ve çok hızlı toplama |
| Dizüstünde birkaç GB'lık dosya analizi | DuckDB | Kurulumsuz, sütun tabanlı ve hızlı |
| Analizin dakikalar değil saniyeler kadar güncel olması | HTAP ya da CDC ile beslenen analitik depo | Taşıma gecikmesi ortadan kalkar ya da çok kısalır |
| OLTP veritabanında ara sıra küçük bir rapor | Aynı veritabanında, gerekirse bir okuma kopyası (read replica) ile | Ayrı sistem kurmanın maliyetine değmez |

Bir kural olarak, analitik sorguları canlı OLTP veritabanında çalıştırmak hem raporu yavaşlatır hem de müşteriye hizmet veren işlemleri bekletir. Tersine, sütun tabanlı bir veri ambarını uygulamanın ana veritabanı olarak kullanmak tek kayıt işlemlerinde yüksek gecikme ve maliyet getirir.

**Kısaca:** küçük ve tutarlı işlemler için satır tabanlı OLTP, büyük taramalar için sütun tabanlı analitik sistemler, canlı analiz için gerçek zamanlı OLAP ya da HTAP seçilir; bir sistemi diğerinin işi için kullanmak iki tarafı da yavaşlatır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| "Tek beden herkese uymaz" | Stonebraker ve Çetintemel (2005) farklı iş yükleri için farklı motorların kaçınılmaz olduğunu savundu; HTAP sistemleri ve büyük veritabanı satıcıları iki iş yükünü tek sistemde birleştirmenin mümkün olduğunu savunur. | Veri hacmi ve gecikme ihtiyacı küçükse tek sistem yeterli olabilir; büyük ölçekte ayrı sistemler çoğu zaman daha öngörülebilirdir. |
| OLAP küpü mü, sütun tabanlı depo mu? | Eski kaynaklar OLAP'ı önceden hesaplanmış çok boyutlu küplerle (MOLAP) anlatır; modern kaynaklar sütun tabanlı depoların küpleri büyük ölçüde gereksiz kıldığını söyler. | Önceden hesaplamayı yalnızca çok sık sorulan, ağır toplamalar için kullanın (materialized view). |
| Normalleştirme | OLTP kaynakları tekrarı en aza indiren normalleştirilmiş şemayı önerir; analitik kaynaklar join'leri azaltan yıldız şemayı ya da tamamen düzleştirilmiş geniş tabloları önerir. | Şemayı iş yüküne göre seçin; aynı verinin OLTP ve OLAP tarafında farklı şemaları olması normaldir. |
| Sütun tabanlı depolarda güncelleme | Bazı kaynaklar sütun tabanlı sistemleri yalnızca ekleme (append) için uygun sayar; Iceberg, Delta ve modern veri ambarları satır düzeyinde güncelleme ve silmeyi destekler. | Güncellemelerin sıklığına bakın; sık ve tekil güncellemeler hâlâ OLTP'nin işidir. |

**Kısaca:** kaynaklar tek bir sistemin iki iş yükünü taşıyıp taşıyamayacağında, OLAP küplerinin gerekliliğinde, şema tasarımında ve sütun tabanlı depolarda güncellemenin ne kadar pratik olduğunda ayrışır.

Kaynaklar: Kleppmann, *Designing Data-Intensive Applications* (2017), 3. bölüm; Abadi, Boncz ve Harizopoulos, "The Design and Implementation of Modern Column-Oriented Database Systems" (Foundations and Trends in Databases, 2013); Stonebraker ve Çetintemel, "One Size Fits All: An Idea Whose Time Has Come and Gone" (ICDE 2005); Stonebraker ve ark., "C-Store: A Column-oriented DBMS" (VLDB 2005); Comer, "The Ubiquitous B-Tree" (ACM Computing Surveys, 1979); Kimball ve Ross, *The Data Warehouse Toolkit*, 3. baskı (2013); Özcan ve ark., "Hybrid Transactional/Analytical Processing: A Survey" (SIGMOD 2017); Apache Parquet, DuckDB ve ClickHouse belgeleri.

## Simülasyon: bir sorgu ne kadar veri okur?

Simülasyonda sorgu türünü (tek kayıt ya da bütün satırlarda toplama), tablodaki ve sorgudaki sütun sayısını, satır sayısını ve sütun tabanlı sıkıştırma oranını değiştirerek iki düzenin ne kadar veri okuduğunu görebilirsin. Üstteki ızgaralar hangi hücrelerin okunduğunu, alttaki çubuklar bütün tabloda okunan miktarı gösterir.

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (10 milyon satır, 20 sütun, sorgu 2 sütunu topluyor, 3 kat sıkıştırma) satır tabanlı depo 1,61 GB, sütun tabanlı depo 53,3 MB okur; fark 30 kattır. Sıkıştırmayı 1'e indirince sütun tabanlı depo 160 MB okur ve fark 10 kata düşer; farkın üçte ikisi sıkıştırmadan gelir.
- Tablodaki sütun sayısını 200'e çıkarınca satır tabanlı depo 16,38 GB okur, sütun tabanlı depo hâlâ 53,3 MB okur; fark 307 kata çıkar. Geniş tablolarda sütun tabanlı düzenin üstünlüğü artar.
- Sorgunun bütün 20 sütunu kullandığı durumda fark 3 kata, yani yalnızca sıkıştırmanın kazancına iner.
- Sorgu türünü tek kayda çevirince tablo tersine döner: satır tabanlı depo B-tree'den 4 sayfa (yaklaşık 33 KB) okur, sütun tabanlı depo 2 sütun için 699 KB okur ve 21 kat geride kalır. Sorgu 10 sütun isterse fark 107 kata çıkar.

**Kısaca:** sütun tabanlı düzenin kazancı, sorgunun kullandığı sütun oranı küçüldükçe ve sıkıştırma arttıkça büyür; tek kayıt erişiminde ise satır tabanlı düzen kazanır ve fark istenen sütun sayısıyla artar.

## Python ile

Aşağıdaki kod yalnızca sayfadaki sayıları doğrular. B-tree derinliğini hesaplar, aynı tabloyu satır tabanlı (CSV) ve sütun tabanlı (Parquet) yazıp boyutları ve iki sütunluk bir sorgunun okuduğu payı ölçer, sütunların sıkışmasını karşılaştırır ve çözümlü örnekteki sayfa hesabını yapar.

```python
import io, math
import numpy as np, pandas as pd
import pyarrow as pa, pyarrow.parquet as pq, pyarrow.csv as pcsv

rng = np.random.default_rng(5)

# 1) B-tree derinliği: N satırda bir kaydı bulmak için okunan sayfa sayısı ≈ log_f(N)
for N in [1e6, 1e9]:
    print(f"N={N:.0e}: fan-out 500 ile seviye sayısı {math.ceil(math.log(N, 500))}")

# 2) 20 sütunlu 1 milyon satırlık bir işlem tablosu: satır tabanlı (CSV) ve sütun tabanlı (Parquet)
n = 1_000_000
tablo = pd.DataFrame({f"s{i}": rng.integers(0, 1_000_000, n) for i in range(16)})
tablo["sube"] = rng.choice([f"sube_{i:03d}" for i in range(200)], n)          # 200 farklı şube
tablo["kanal"] = rng.choice(["mobil", "internet", "sube", "atm"], n, p=[.6, .2, .1, .1])
tablo["tutar"] = rng.gamma(2, 150, n).round(2)
tablo["tarih"] = np.sort(rng.integers(20260101, 20261231, n))                 # zamana göre sıralı yazılıyor
t = pa.Table.from_pandas(tablo, preserve_index=False)
csv = io.BytesIO(); pcsv.write_csv(t, csv)
pqb = io.BytesIO(); pq.write_table(t, pqb, compression="snappy"); pqb.seek(0)
md = pq.ParquetFile(pqb).metadata
boyut = {md.schema.column(c).name: sum(md.row_group(g).column(c).total_compressed_size for g in range(md.num_row_groups))
         for c in range(md.num_columns)}
print("CSV (satır tabanlı) toplam MB:", round(csv.tell() / 1e6, 1), "| Parquet toplam MB:", round(sum(boyut.values()) / 1e6, 1))
# "kanala göre toplam tutar" yalnızca 2 sütun okur
iki = boyut["kanal"] + boyut["tutar"]
print("kanal + tutar sütunları MB:", round(iki / 1e6, 2), "| CSV'ye göre okunan pay:", round(iki / csv.tell(), 4))
print(pd.DataFrame({"sutun": ["s0 (rastgele sayı)", "sube (200 değer)", "kanal (4 değer)", "tarih (sıralı)"],
                    "MB": [round(boyut[c] / 1e6, 2) for c in ["s0", "sube", "kanal", "tarih"]]}).to_string(index=False))

# 3) Sayfa modeliyle iki sorgu türü (8 KB sayfa, satır 20 sütun x 8 bayt = 160 bayt)
sayfa, satir_bayt, sutun_bayt = 8192, 160, 8
satir_per_sayfa = sayfa // satir_bayt
N = 10_000_000
print(pd.DataFrame([
    {"sorgu": "tek müşterinin kaydı", "satir_tabanli_KB": (3 + 1) * 8, "sutun_tabanli_KB": 20 * 1024},
    {"sorgu": "2 sütunun toplamı (bütün satırlar)", "satir_tabanli_KB": round(N / satir_per_sayfa * 8),
     "sutun_tabanli_KB": round(2 * N * sutun_bayt / 1024)}]).to_string(index=False))
```

Çıktı:

```
N=1e+06: fan-out 500 ile seviye sayısı 3
N=1e+09: fan-out 500 ile seviye sayısı 4
CSV (satır tabanlı) toplam MB: 145.3 | Parquet toplam MB: 86.7
kanal + tutar sütunları MB: 2.84 | CSV'ye göre okunan pay: 0.0195
             sutun   MB
s0 (rastgele sayı) 5.18
  sube (200 değer) 1.01
   kanal (4 değer) 0.26
    tarih (sıralı) 0.01
                             sorgu  satir_tabanli_KB  sutun_tabanli_KB
              tek müşterinin kaydı                32             20480
2 sütunun toplamı (bütün satırlar)           1568627            156250
```

Çıktı sayfadaki sayıları doğrular: B-tree 1 milyon satırda 3, 1 milyar satırda 4 seviyelidir. Parquet dosyası CSV'nin yaklaşık %60'ı kadardır ve iki sütunluk sorgu verinin yalnızca %1,95'ini okur. Sütun boyutları dictionary encoding'in teorik değerleriyle uyuşur: 4 değerli kanal sütunu 0,26 MB (teori 0,25 MB), 200 değerli şube sütunu 1,01 MB (teori 1 MB), sıralı tarih sütunu ise yalnızca 0,01 MB'tır.

**Kısaca:** kod, sütun tabanlı dosyanın birkaç sütunluk sorguda veriyi neden yüzde birkaç düzeyinde okuduğunu ve hangi sütunların neden iyi sıkıştığını sayılarla gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

- **Raporlar çalışınca canlı uygulama yavaşlıyor.** Analitik sorgular OLTP veritabanında çalışıyor ve müşteri işlemleriyle aynı kaynakları kullanıyor. Raporları bir okuma kopyasına (read replica) ya da ayrı bir analitik sisteme taşıyın; veriyi CDC ya da toplu aktarımla besleyin.
- **Veri ambarında tek tek satır güncellemek çok yavaş ve pahalı.** Sütun tabanlı sistemler tekil güncellemeler için tasarlanmamıştır. Değişiklikleri toplayıp toplu olarak uygulayın (MERGE), tekil ve sık güncellemeleri OLTP tarafında yapın.
- **Sütun tabanlı depoda sorgu yine çok veri tarıyor.** Sorgu `SELECT *` ile bütün sütunları istiyor ya da veri filtre sütununa göre sıralanmadığı için bloklar atlanamıyor. Yalnızca gereken sütunları isteyin, tabloyu sık filtrelenen sütuna göre bölümleyin ve kümeleyin (partition, cluster).
- **Analitik rapor saatler önceki veriyi gösteriyor.** Veri gece toplu aktarımla taşınıyor. Güncellik gerçekten gerekiyorsa CDC ile sürekli aktarım ya da HTAP özelliklerini değerlendirin; gerekmiyorsa raporda verinin hangi ana ait olduğunu açıkça yazın.
- **Sıkıştırma beklenenden az kazandırıyor.** Sütunlar rastgele ya da çok farklı değerli ve sırasız yazılmış. Sık filtrelenen ya da az farklı değerli sütunlara göre sıralayarak yazın; düşük kardinaliteli metinleri dictionary encoding'e bırakın.
- **Wide-column bir NoSQL veritabanında analitik sorgular yavaş.** Wide-column veritabanları adlarına rağmen sütun tabanlı analitik depo değildir; tek anahtar erişimi için tasarlanmıştır. Analiz için veriyi sütun tabanlı bir sisteme ya da Parquet'e taşıyın.

**Kısaca:** analitiği OLTP'den ayırmak, toplu güncelleme, yalnızca gerekli sütunları istemek, bölümleme ve kümeleme, güncellik ihtiyacına göre CDC ya da HTAP ve doğru sıralama yaygın sorunları çözer.

## Kendini sına

<details><summary>1. Bir e-ticaret sitesinin "siparişi kaydet" ve "geçen yılın kategori bazında satışları" işlemleri hangi iş yüküne girer? Her biri için hangi depolama düzeni uygundur?</summary>

Siparişi kaydetmek OLTP'dir: tek bir kayda dokunur, hızlı ve tutarlı olmalıdır; satır tabanlı bir ilişkisel veritabanı uygundur. Geçen yılın kategori bazında satışları OLAP'tır: milyonlarca satırın birkaç sütununu tarar; sütun tabanlı bir veri ambarı ya da veri gölü uygundur.
</details>

<details><summary>2. Dallanma sayısı 300 olan bir B-tree'de 50 milyon satırlık bir tabloda bir kaydı bulmak için kaç seviye inilir?</summary>

$\lceil \log_{300}(5 \cdot 10^7) \rceil$: $300^3 = 2{,}7 \cdot 10^7$ ve $300^4 = 8{,}1 \cdot 10^9$ olduğundan 4 seviye. Üst seviyeler bellekte durduğu için diskten genellikle bir ya da iki sayfa okunur.
</details>

<details><summary>3. 100 sütunlu bir tabloda bir sorgu 4 sütunu kullanıyor ve sütun tabanlı depo 4 kat sıkıştırıyor. Sütun tabanlı depo, satır tabanlı depoya göre verinin yaklaşık yüzde kaçını okur?</summary>

Sütunlar eşit boyutluysa $4/100 = \%4$'ünü, 4 kat sıkıştırmayla da $\%4/4 = \%1$'ini okur; yaklaşık 100 kat daha az.
</details>

<details><summary>4. Dört farklı değeri olan bir "kanal" sütunu 10 milyon satırda dictionary encoding ile yaklaşık ne kadar yer kaplar?</summary>

Dört değer 2 bitle kodlanır: $10^7 \cdot 2 / 8 = 2{,}5 \cdot 10^6$ bayt, yaklaşık 2,5 MB. Aynı sütun metin olarak saklansaydı değer başına birkaç bayt, yani onlarca MB tutardı. Sözlüğün kendisi (dört kelime) ihmal edilebilir.
</details>

<details><summary>5. Bir ekip analitik sorgular için Cassandra kullanmak istiyor, çünkü "sütun tabanlı" olduğunu duymuşlar. Ne dersiniz?</summary>

Cassandra bir wide-column veritabanıdır; veriyi satır anahtarına göre gruplar ve tek anahtar erişimi ile yüksek yazma hızı için tasarlanmıştır. Sütun tabanlı (columnar) analitik depolama farklı bir şeydir. Büyük taramalar ve toplamalar için veriyi bir veri ambarına, ClickHouse gibi bir OLAP motoruna ya da Parquet dosyalarına taşımak gerekir.
</details>

<details><summary>6. Bir bankada risk ekibi gün içindeki işlemleri en fazla birkaç dakika gecikmeyle analiz etmek istiyor. Hangi seçenekler var?</summary>

OLTP veritabanının değişiklik günlüğünü CDC ile sürekli okuyup bir analitik sisteme (veri ambarı ya da ClickHouse gibi gerçek zamanlı bir OLAP motoru) aktarmak, ya da Oracle In-Memory veya SQL Server columnstore gibi HTAP özelliklerini kullanmak. Gece toplu aktarım bu gecikme ihtiyacını karşılamaz; analizi doğrudan canlı OLTP üzerinde yapmak ise müşteri işlemlerini yavaşlatır.
</details>

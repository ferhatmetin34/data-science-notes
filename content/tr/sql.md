## Bu konu neden var?

Bir bankanın müşteri, hesap ve kart işlemi kayıtları, bir e-ticaret sitesinin siparişleri, bir hastanenin randevuları: kurumların en değerli verisi büyük ölçüde **relational database** (ilişkisel veritabanı) içinde, satır ve sütunlardan oluşan tablolarda durur. **SQL** (Structured Query Language), bu verilerle konuşmanın ortak dilidir ve 1970'lerden bu yana hemen her veritabanı tarafından desteklenir. Bu sayfa SQL'in sözdizimini öğretmeye değil, onun arkasındaki fikirleri anlamaya odaklanıyor: SQL neden "ne istediğini söyle, nasıl yapılacağını sistem bulsun" diye çalışır, bir sorgu veritabanının içinde nasıl çalıştırılır, index neden bazen işe yarar bazen yaramaz, NULL neden beklenmedik sonuçlar verir, hangi veritabanı aracı ne için tasarlanmıştır ve SQL ile NoSQL arasındaki temel fark nedir.

**Kısaca:** SQL, tablolardaki veriden ne istendiğini tarif eden declarative bir dildir; veritabanı bu tarifi en ucuz çalıştırma planına çevirir. Farklı veritabanları aynı dili konuşur ama farklı iş yükleri için tasarlanmıştır.

## Declarative bir dil: ne istediğini söyle

Python gibi dillerde bilgisayara adım adım ne yapacağını söyleriz: şu listeyi dolaş, şu koşulu kontrol et, şuraya ekle. Buna **imperative** programlama denir. SQL ise **declarative** bir dildir: yalnızca sonucun ne olması gerektiğini tarif ederiz ("İstanbul'daki müşterilerin son üç aydaki ortalama harcaması"), o sonuca hangi yoldan ulaşılacağına veritabanı karar verir. Hangi tablonun önce okunacağı, index kullanılıp kullanılmayacağı, iki tablonun hangi algoritmayla birleştirileceği sorgu yazanın değil, veritabanının **query optimizer**'ının işidir.

Bu ayrımın teorik kökü Codd'un 1970'te önerdiği **relational model**'dir. Bu modelde tablo matematiksel bir **relation**, yani satırlardan oluşan bir kümedir; satırların bir sırası yoktur. Sorgular da **relational algebra** işlemlerinin bileşimidir: satır seçmek (selection), sütun seçmek (projection), tabloları birleştirmek (join), gruplamak (aggregation). Bu işlemlerin cebirsel kuralları vardır; örneğin bir filtreyi join'den önce ya da sonra uygulamak aynı sonucu verir. Optimizer bu kuralları kullanarak aynı sonucu veren binlerce farklı planı karşılaştırır ve en ucuzunu seçer.

Bir sorgunun yazılış sırası ile mantıksal işlenme sırası farklıdır ve SQL'deki birçok kafa karışıklığı buradan gelir:

<svg viewBox="0 0 460 150" width="100%" style="max-width:600px" role="img" aria-label="SQL sorgusunun mantıksal işlenme sırası: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT">
<g font-size="12" text-anchor="middle" fill="currentColor">
<rect x="5" y="40" width="58" height="34" rx="6" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="34" y="62">FROM</text>
<rect x="70" y="40" width="58" height="34" rx="6" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="99" y="62">WHERE</text>
<rect x="135" y="40" width="64" height="34" rx="6" fill="#2f9e44" fill-opacity=".15" stroke="#2f9e44"/><text x="167" y="62">GROUP BY</text>
<rect x="206" y="40" width="60" height="34" rx="6" fill="#2f9e44" fill-opacity=".15" stroke="#2f9e44"/><text x="236" y="62">HAVING</text>
<rect x="273" y="40" width="58" height="34" rx="6" fill="#f08c00" fill-opacity=".15" stroke="#f08c00"/><text x="302" y="62">SELECT</text>
<rect x="338" y="40" width="64" height="34" rx="6" fill="#f08c00" fill-opacity=".15" stroke="#f08c00"/><text x="370" y="62">ORDER BY</text>
<rect x="409" y="40" width="46" height="34" rx="6" fill="#f08c00" fill-opacity=".15" stroke="#f08c00"/><text x="432" y="62">LIMIT</text>
<text x="66" y="100">satırları al ve süz</text><text x="201" y="100">grupla ve grupları süz</text><text x="370" y="100">sütunları hesapla, sırala, kes</text>
<text x="230" y="25">mantıksal sıra →</text>
<text x="230" y="135" font-size="11">Bu yüzden SELECT'te verilen bir takma ad WHERE içinde kullanılamaz: WHERE çalışırken o sütun henüz yoktur.</text>
</g>
</svg>

Bu sıra **mantıksaldır**; veritabanı sonucu değiştirmediği sürece işlemleri istediği sırada ve biçimde fiziksel olarak çalıştırabilir.

**Kısaca:** SQL'de sonucu tarif ederiz, yolu optimizer seçer. Kökü, tabloyu bir küme ve sorguyu relational algebra işlemleri olarak gören relational modeldir; sorgunun mantıksal işlenme sırası yazılış sırasından farklıdır.

## Bir sorgunun yolculuğu: parser, optimizer, executor

Bir sorgu veritabanına geldiğinde üç aşamadan geçer. **Parser** metni kontrol eder ve bir ağaç yapısına çevirir; tablo ve sütun adlarının var olup olmadığına bakar. **Optimizer** bu ağaç için olası çalıştırma planlarını üretir ve her birinin maliyetini tahmin eder. Bunu yaparken tabloların satır sayısı, sütunlardaki farklı değer sayısı ve değer dağılımları gibi **istatistikleri** kullanır. **Executor** seçilen planı çalıştırır.

Optimizer'ın seçtiği plan **execution plan** olarak görülebilir: PostgreSQL ve SQLite'ta `EXPLAIN`, Oracle'da `EXPLAIN PLAN`, Trino'da `EXPLAIN` komutuyla. Bir plan bir ağaçtır ve şu işlemlerden oluşur: tabloyu baştan sona okumak (**full table scan**) ya da index üzerinden okumak (**index scan**), iki tabloyu birleştirmek için bir join algoritması, gruplamak ve sıralamak.

Join algoritmaları SQL'in görünmeyen ama performansı en çok belirleyen parçasıdır. **Nested loop join**, birinci tablonun her satırı için ikinci tabloda eşleşen satırları arar; küçük bir tablo, ikinci tabloda index olan büyük bir tabloyla birleştiriliyorsa idealdir. **Hash join**, küçük tablodan bellekte bir hash tablosu kurar ve büyük tabloyu bir kez okuyarak eşleştirir; iki büyük tablonun eşitlik koşuluyla birleştirilmesinde genellikle en iyisidir. **Sort-merge join**, iki tabloyu join anahtarına göre sıralayıp yan yana yürür; tablolar zaten sıralıysa ya da sonuç sıralı isteniyorsa avantajlıdır. Optimizer bunlar arasında istatistiklere göre seçim yapar; istatistikler eskiyse yanlış seçim yapar ve sorgu birden çok yavaşlar.

**Kısaca:** Sorgu parser, optimizer ve executor aşamalarından geçer. Optimizer, tablo istatistiklerine göre okuma yöntemini ve join algoritmasını (nested loop, hash, sort-merge) seçer; execution plan bu seçimleri gösterir.

## Index: telefon rehberi gibi

Index olmadan bir tabloda belirli bir müşteriyi bulmak için bütün satırları okumak gerekir. **Index**, bir sütunun değerlerini sıralı tutan ve her değerin tablodaki yerini gösteren ayrı bir veri yapısıdır; telefon rehberindeki alfabetik sıra gibi. İlişkisel veritabanlarında en yaygın index türü **B-tree**'dir (aslında çoğunlukla B+ tree): her düğümü bir disk sayfasıdır ve yüzlerce anahtar tutar, bu yüzden ağaç çok sığdır. Bir düğümde 200 anahtar varsa 3 seviyeli bir ağaç $200^3 = 8$ milyon satırı adresleyebilir.

**Çözümlü örnek.** 1 milyon kart işlemi olan bir tabloda bir müşterinin 12 işlemini arıyoruz. Bir disk sayfasında 100 satır var, yani tablo 10.000 sayfadır. Müşteri numarası üzerinde 200 dallı bir B-tree index var.

<svg viewBox="0 0 460 190" width="100%" style="max-width:580px" role="img" aria-label="Üç seviyeli B-tree: kökten yaprağa inip eşleşen satırlara gitmek">
<g font-size="11" text-anchor="middle" fill="currentColor">
<rect x="180" y="10" width="100" height="30" rx="4" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="230" y="29">kök: 0 … 50.000 …</text>
<rect x="40" y="70" width="110" height="30" rx="4" fill="none" stroke="currentColor" stroke-opacity=".5"/><text x="95" y="89">0 … 4.000 … 4.500</text>
<rect x="175" y="70" width="110" height="30" rx="4" fill="none" stroke="currentColor" stroke-opacity=".4"/><text x="230" y="89">…</text>
<rect x="310" y="70" width="110" height="30" rx="4" fill="none" stroke="currentColor" stroke-opacity=".4"/><text x="365" y="89">…</text>
<rect x="10" y="130" width="130" height="30" rx="4" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="75" y="149">yaprak: 4.240 … 4.242 …</text>
<rect x="160" y="130" width="290" height="30" rx="4" fill="#2f9e44" fill-opacity=".12" stroke="#2f9e44"/><text x="305" y="149">tablo sayfaları: 4.242'nin 12 satırı</text>
<line x1="210" y1="40" x2="110" y2="70" stroke="#1c7ed6" stroke-width="2"/><line x1="230" y1="40" x2="230" y2="70" stroke="currentColor" stroke-opacity=".3"/><line x1="250" y1="40" x2="350" y2="70" stroke="currentColor" stroke-opacity=".3"/>
<line x1="95" y1="100" x2="75" y2="130" stroke="#1c7ed6" stroke-width="2"/><line x1="140" y1="145" x2="160" y2="145" stroke="#2f9e44" stroke-width="2"/>
<text x="230" y="182">3 index sayfası + en çok 12 tablo sayfası = en çok 15 sayfa; full table scan: 10.000 sayfa</text>
</g>
</svg>

| adım | ne yapılır? | okunan sayfa |
|---|---|---|
| 1 | Kök düğümde 4.242'nin hangi aralığa düştüğüne bakılır | 1 |
| 2 | İç düğümde aralık daraltılır | 1 |
| 3 | Yaprakta 4.242'nin 12 satırının adresleri bulunur | 1 |
| 4 | Her adres için tablodan ilgili sayfa okunur | en çok 12 |
| **toplam** | | **en çok 15** (full table scan: 10.000) |

Python bölümündeki SQLite deneyinde bu sorgu index olmadan onlarca milisaniye, index ile milisaniyenin yüzde biri kadar sürüyor: bin kattan fazla hızlanma.

Index her zaman iyi değildir. Index'in maliyeti eşleşen satır sayısıyla birlikte artar, çünkü her eşleşen satır için tablodan bir sayfa, çoğu zaman diskin rastgele bir yerinden, okunur. Sorgu tablonun büyük bir kısmını seçiyorsa (örneğin işlemlerin %60'ını oluşturan POS kanalı), bütün tabloyu sırayla okumak daha ucuzdur. Deneyde bu sorgu index ile, index'siz hâlinden yaklaşık %15 daha yavaş çalışıyor; index burada yavaşlatıyor. Bir sütunun index için uygun olup olmadığını **selectivity** (bir değerin seçtiği satır payı) belirler. Index'in başka bir bedeli de yazmadır: her INSERT ve UPDATE, tablonun yanında bütün index'leri de günceller. Bu yüzden işlem yoğun sistemlerde her sütuna index koymak yazmaları yavaşlatır.

**Kısaca:** B-tree index, sıralı ve sığ bir ağaçla az sayıda sayfa okuyarak satır bulur; az satır seçen sorgularda büyük kazanç sağlar, tablonun büyük kısmını seçen sorgularda full table scan'den pahalı olabilir ve her yazmanın maliyetini artırır.

## NULL ve üç değerli mantık

SQL'de **NULL** "değer yok" ya da "bilinmiyor" anlamına gelir ve sıfır ya da boş metin değildir. Bilinmeyen bir şeyle yapılan her karşılaştırmanın sonucu da bilinmeyendir: `gelir = NULL` doğru ya da yanlış değil, **UNKNOWN**'dır. SQL bu yüzden **üç değerli mantık** (TRUE, FALSE, UNKNOWN) kullanır ve WHERE yalnızca sonucu TRUE olan satırları döndürür.

| ifade | sonuç | yorum |
|---|---|---|
| `NULL = NULL` | UNKNOWN | İki bilinmeyenin eşit olup olmadığı bilinemez; NULL aramak için `IS NULL` kullanılır |
| `TRUE AND UNKNOWN` | UNKNOWN | Birinin bilinmemesi sonucu belirsiz bırakır |
| `FALSE AND UNKNOWN` | FALSE | Biri yanlışsa diğeri ne olursa olsun sonuç yanlış |
| `TRUE OR UNKNOWN` | TRUE | Biri doğruysa sonuç doğru |
| `NOT UNKNOWN` | UNKNOWN | Bilinmeyenin tersi de bilinmeyendir |

Bu kuralların pratikte üç önemli sonucu vardır. Birincisi, aggregate fonksiyonlar NULL'ları atlar: `AVG(gelir)` yalnızca geliri bilinen müşterilerin ortalamasıdır, geliri bilinmeyenleri sıfır saymaz. Deneydeki beş müşterinin üçünün geliri bilinir; `AVG` 55 verirken toplamı bütün müşteri sayısına bölmek 33 verir. Hangisinin doğru olduğu sorunun ne olduğuna bağlıdır ve bu fark raporlarda sık yapılan bir hatadır. İkincisi, `sehir <> 'İstanbul'` koşulu şehri NULL olan müşteriyi döndürmez; "İstanbul dışındakiler" ile "şehri İstanbul olmadığı bilinenler" aynı şey değildir. Üçüncüsü, en sinsi tuzak `NOT IN`'dir: alt sorgunun sonucunda tek bir NULL varsa, `x NOT IN (...)` hiçbir satır için TRUE olamaz ve sorgu boş döner. Deneyde kara listede bir NULL olduğu için `NOT IN` 0 satır, aynı mantığı kuran `NOT EXISTS` 4 satır döndürüyor.

**Kısaca:** NULL bilinmeyen demektir ve onunla yapılan karşılaştırmalar UNKNOWN verir; aggregate fonksiyonlar NULL'ları atlar, eşitsizlik koşulları NULL satırları dışarıda bırakır ve alt sorguda tek bir NULL `NOT IN`'i boşaltır.

### LIKE ile metin arama

Bir sütunda tam eşleşme değil de bir **kalıp** aramak istediğinde `LIKE` kullanılır. İki joker karakter vardır: `%` "herhangi sayıda karakter (hiç olmaması da dahil)", `_` ise "tam bir karakter" demektir. `LIKE` her zaman `WHERE` içinde, bir sütunla birlikte yazılır.

Örnek tablo `Customers`, `ad` sütunu: Ali, Ayşe, Selin, Fatma, Deniz, Burak, Arda.

| Sorgu | Anlamı | Sonuç |
|---|---|---|
| `WHERE ad LIKE 'A%'` | A ile başlayan | Ali, Ayşe, Arda |
| `WHERE ad LIKE '%a'` | a ile biten | Fatma, Arda |
| `WHERE ad LIKE '%e%'` | içinde e geçen | Ayşe, Selin, Deniz |
| `WHERE ad LIKE '_e%'` | ikinci harfi e olan | Selin, Deniz |
| `WHERE ad LIKE '[ASF]%'` | A, S ya da F ile başlayan (SQL Server) | Ali, Ayşe, Arda, Selin, Fatma |
| `WHERE ad LIKE '[A-F]%'` | A ile F arası bir harfle başlayan (SQL Server) | Ali, Ayşe, Arda, Fatma, Deniz, Burak |

```sql
SELECT ad FROM Customers WHERE ad LIKE 'A%';     -- doğru
-- SELECT ad FROM Customers LIKE 'A%';           -- hatalı: WHERE ve sütun adı eksik
```

Dikkat edilecek üç nokta:

- **Köşeli parantez her veritabanında çalışmaz.** `[ASF]` ve `[A-F]` SQL Server'a özgüdür. PostgreSQL'de aynı iş `ad ~ '^[ASF]'` (regular expression) ya da `ad SIMILAR TO '[ASF]%'` ile yapılır.
- **Büyük-küçük harf:** PostgreSQL'de `LIKE` büyük-küçük harfe duyarlıdır, `ILIKE` duyarsızdır. MySQL ve SQL Server'da sonuç, sütunun collation ayarına bağlıdır.
- **Hız:** `'A%'` gibi başı sabit bir kalıp index kullanabilir, çünkü rehberde A ile başlayanların yeri bellidir. `'%a'` ya da `'%e%'` gibi başı joker olan kalıp her satırı tek tek okur (full table scan). Büyük tablolarda bu tür aramalar için full-text search kullanılır.

## GROUP BY ve window function

İki yapı, SQL'de analitik soruların çoğunu çözer. **GROUP BY** satırları gruplara ayırır ve her gruptan **tek bir satır** döndürür: kanal başına işlem sayısı ve ortalama tutar gibi. **Window function** ise hesaplamayı bir grup (pencere) üzerinde yapar ama **satırları korur**: her işlemin yanına o müşterinin ortalama harcamasını ya da işlemin müşterinin işlemleri arasındaki sırasını yazmak gibi. `OVER (PARTITION BY ... ORDER BY ...)` ifadesi pencereyi tanımlar: `PARTITION BY` hangi satırların birlikte değerlendirileceğini, `ORDER BY` pencere içindeki sırayı belirler.

Bu fark analitik işlerde önemlidir. "Her müşterinin en yüksek tutarlı 3 işlemi", "bir önceki aya göre değişim" (LAG), "kümülatif toplam" ve "müşterinin harcamasının kendi ortalamasından sapması" window function ile tek sorguda yazılır; GROUP BY ile yazmak için sonucu tekrar asıl tabloyla birleştirmek gerekir. Deneyde GROUP BY 1 milyon satırı 3 satıra indiriyor; window function ise müşterinin her işlemini koruyup yanına müşteri ortalamasını (283,0) ve sırayı ekliyor.

**Kısaca:** GROUP BY grupları tek satıra indirir; window function aynı hesaplamayı satırları koruyarak yapar ve sıralama, önceki dönemle karşılaştırma ve kümülatif toplam gibi işleri tek sorguda çözer.

## Hangi veritabanı aracı ne için?

Hepsi SQL konuşsa da veritabanları iki ana iş yükü için tasarlanır. **OLTP** (online transaction processing) sistemleri çok sayıda küçük okuma ve yazmayı aynı anda, güvenli biçimde yapar: bir kart işleminin kaydedilmesi, bakiye güncellemesi. **OLAP** (online analytical processing) sistemleri az sayıda ama çok büyük sorguyu hızlı yapar: son iki yılın bütün işlemlerinin kanal ve şehre göre özeti. Bu ayrımın depolama tarafı, yani satır bazlı ve sütun bazlı saklama, [OLTP ve OLAP](#oltp-olap) sayfasında anlatılıyor.

| araç | tür | güçlü yanı | sınırı | tipik kullanım |
|---|---|---|---|---|
| Oracle Database | Ticari OLTP (analitik özellikleri de var) | Olgunluk, güçlü transaction ve kurtarma, PL/SQL, bankacılıkta yaygın | Lisans maliyeti, dikey ölçekleme | Çekirdek bankacılık, ERP |
| PostgreSQL | Açık kaynak OLTP | Standartlara uyum, zengin tipler (JSON, coğrafi veri), eklentiler | Çok büyük analitik sorgularda sınırlı | Web uygulamaları, genel amaçlı |
| MySQL, MariaDB | Açık kaynak OLTP | Basit, hızlı okuma, yaygın barındırma | Gelişmiş SQL özellikleri daha geç geldi | Web siteleri, e-ticaret |
| Microsoft SQL Server | Ticari OLTP | Windows ve Microsoft ekosistemiyle entegrasyon, T-SQL | Lisans maliyeti | Kurumsal uygulamalar |
| SQLite | Gömülü (sunucusuz) | Tek dosya, kurulum yok | Aynı anda tek yazar | Mobil uygulamalar, testler, yerel analiz |
| Trino, Presto | Dağıtık SQL sorgu motoru | Veriyi taşımadan farklı kaynaklarda (S3, Hive, Oracle) sorgu, MPP | Kendi depolaması yok, transaction için değil | Data lake üzerinde analitik ([Trino](#trino-mpp)) |
| Snowflake, BigQuery, Redshift | Bulut data warehouse | Sütun bazlı depolama, otomatik ölçekleme, depolama ile hesaplamanın ayrılması | Sorgu başına maliyet, OLTP için değil | Kurumsal raporlama ve analitik |
| ClickHouse | Sütun bazlı OLAP | Çok hızlı aggregation, gerçek zamanlı analitik | Satır güncelleme ve join'lerde sınırlı | Log ve olay analitiği |
| DuckDB | Gömülü sütun bazlı OLAP | Kurulum yok, Parquet ve CSV'yi doğrudan sorgular, dizüstünde hızlı | Tek makine | Yerel veri analizi, notebook'lar |

Aynı SQL standardı (ANSI SQL) bütün bu araçların temelidir, ama her biri bir **dialect** konuşur. Farklar özellikle bir veritabanından diğerine sorgu taşırken ortaya çıkar:

| konu | Oracle | Trino, Presto | PostgreSQL | dikkat |
|---|---|---|---|---|
| İlk N satır | `FETCH FIRST n ROWS ONLY` (eskiden `ROWNUM`) | `LIMIT n` | `LIMIT n` | `ROWNUM` sıralamadan önce atanır, ORDER BY ile kullanımı yanıltıcıdır |
| Boş metin | `''` NULL sayılır | `''` NULL değildir | `''` NULL değildir | Taşınan filtreler farklı satır sayısı verebilir |
| NULL yerine değer | `NVL`, `COALESCE` | `COALESCE` | `COALESCE` | `COALESCE` taşınabilir olandır |
| Tarih ekleme | `ADD_MONTHS`, tarih + sayı | `date_add('month', 1, d)` | `d + INTERVAL '1 month'` | Ay sonu davranışları farklı olabilir |
| Tam sayı bölme | `5/2 = 2,5` | `5/2 = 2` | `5/2 = 2` | Oran hesaplarında sessizce sonuç değişir |
| Metin birleştirme | `\|\|`, `CONCAT` (2 argüman) | `\|\|`, `concat` | `\|\|`, `concat` | Oracle'da `NULL \|\| 'a' = 'a'`, standartta NULL |

**Kısaca:** OLTP veritabanları (Oracle, PostgreSQL, MySQL, SQL Server) çok sayıda küçük ve güvenli işlem için, OLAP araçları (Snowflake, BigQuery, ClickHouse, DuckDB) ve sorgu motorları (Trino) büyük analitik sorgular için tasarlanır. Hepsi SQL konuşur ama dialect farkları, özellikle NULL, bölme ve tarih işlemlerinde, sorgu taşırken sonuçları sessizce değiştirebilir.

## SQL ve NoSQL: temel fark

**NoSQL** veritabanları ("not only SQL") 2000'lerde, ilişkisel veritabanlarının iki sınırına cevap olarak yaygınlaştı: şemanın önceden sabitlenmesi gerekliliği ve tek bir sunucunun ötesine yatay ölçeklemenin zorluğu. NoSQL tek bir teknoloji değil, bir ailedir: **key-value** (Redis, DynamoDB), **document** (MongoDB), **wide-column** (Cassandra, HBase) ve **graph** (Neo4j) veritabanları. Ayrıntıları [NoSQL](#nosql) sayfasında anlatılıyor; burada temel farkları özetliyoruz.

| boyut | İlişkisel (SQL) | NoSQL |
|---|---|---|
| Veri modeli | Tablolar, satırlar, sütunlar; ilişkiler foreign key ve join ile | Anahtar-değer, JSON belgeleri, geniş sütunlar ya da graf |
| Şema | **Schema-on-write**: yapı önceden tanımlanır, uymayan veri reddedilir | Çoğunlukla **schema-on-read**: her kayıt farklı alanlar taşıyabilir |
| Sorgu | Standart ve güçlü SQL; join, aggregation, karmaşık sorgular | Ürüne özgü API'ler; join'ler genellikle zayıf ya da yok |
| Tutarlılık | **ACID** transaction'lar ([ilişkisel modelleme](#iliskisel-model)) | Çoğunlukla ölçek için gevşetilmiş tutarlılık (eventual consistency); bazıları ACID sunar |
| Ölçekleme | Geleneksel olarak dikey (daha güçlü sunucu) | Yatay (daha çok sunucu, sharding) için tasarlanmış |
| En iyi olduğu yer | Yapısı belli, ilişkileri çok ve tutarlılığın kritik olduğu veri (para, stok) | Çok yüksek hacim, esnek yapı, basit erişim kalıbı (oturum, katalog, sosyal ağ) |

Bugün bu ayrım eskisi kadar keskin değildir. PostgreSQL JSON belgeleri saklayıp index'leyebilir; MongoDB transaction destekler; Google Spanner ve CockroachDB gibi **NewSQL** veritabanları ilişkisel modeli yatay ölçeklemeyle birleştirir. Seçim çoğu zaman "hangi teknoloji daha iyi" değil, "verinin yapısı, erişim kalıbı ve tutarlılık ihtiyacı ne" sorusudur.

**Kısaca:** İlişkisel veritabanları sabit şema, güçlü SQL ve ACID tutarlılık sunar; NoSQL veritabanları esnek şema ve yatay ölçekleme için bunların bir kısmından vazgeçer. Para ve stok gibi tutarlılığın kritik olduğu veride ilişkisel, çok yüksek hacimli ve esnek yapılı veride NoSQL öne çıkar.

## Sınırlamalar ve nasıl çözülür?

- **Optimizer yanlış plan seçebilir.** Eski istatistikler ya da çarpık veri dağılımı yanlış join ya da okuma yöntemi seçtirir. *Nasıl çözülür:* İstatistikleri güncel tutmak (`ANALYZE`, Oracle'da `DBMS_STATS`), execution plan'ı okumak, gerekirse sorguyu yeniden yazmak; hint'leri son çare olarak kullanmak.
- **Dikey ölçekleme sınırı.** Tek bir sunucu belli bir hacmin ötesine geçemez. *Nasıl çözülür:* Okuma için replication, analitik için ayrı bir data warehouse, gerekirse sharding ya da dağıtık SQL veritabanları.
- **Esnek olmayan şema.** Yapısı sık değişen veride şema değişiklikleri zahmetlidir. *Nasıl çözülür:* JSON sütunları, schema migration araçları ya da uygun yerlerde document veritabanları.
- **Dialect farkları.** Aynı sorgu iki veritabanında farklı sonuç verebilir. *Nasıl çözülür:* Taşınabilir fonksiyonlar (`COALESCE`, `CASE`), taşımadan sonra satır sayısı ve toplamlarla sonuçları karşılaştırmak.
- **NULL kaynaklı hatalar.** *Nasıl çözülür:* `NOT IN` yerine `NOT EXISTS`, NULL'ları raporlarda açıkça ele almak (`COALESCE`, `IS NULL` kontrolleri), "bilinmeyen" ile "sıfır" arasındaki farkı belgelemek.

## Kaynaklar nerede ayrışıyor?

| Konu | Relational teori | Veritabanı ders kitapları | Veri yoğun sistemler üzerine kitaplar | Ürün belgeleri (Oracle, PostgreSQL, Trino) |
|---|---|---|---|---|
| Tablo nedir? | Bir küme; satır sırası yok, tekrar eden satır olmamalı | Teori ve uygulama birlikte; SQL'in tekrar eden satırlara (bag) izin verdiğini vurgular | Bir veri modeli seçeneği olarak | Fiziksel nesne: sayfalar, segmentler |
| NULL | Date, NULL ve üç değerli mantığı eleştirir | Üç değerli mantığı kurallarıyla anlatır | Kısaca | Ürüne özgü davranışlar (Oracle'da boş metin) |
| Odak | Mantıksal model ve tutarlılık | Sorgu işleme ve optimizasyon algoritmaları | Ölçek, replication, SQL ve NoSQL karşılaştırması | Söz dizimi, execution plan, ayarlar |
| NoSQL'e bakış | İlişkisel modelin savunusu | Kısa bölüm | Her modelin hangi iş için uygun olduğunu dengeli tartışır | Kendi ürününün özellikleri |

## Simülasyon: index mi, full table scan mi?

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (1 milyon satır, %0,01 seçim, tablo index sırasına göre dizili değil) 100 satır eşleşir; index ile maliyet 416 sayfa, full table scan ile 10.000 sayfadır. Optimizer index'i seçer.
- Seçilen payı %1'e çıkar: 10.000 satır eşleşir ve index maliyeti 40.212 sayfaya çıkar; artık full table scan (10.000) daha ucuzdur. Bu ayarlarda index, seçilen pay %0,3 civarını geçince avantajını kaybeder.
- Tabloyu index sırasına göre dizili (clustered) yap: eşleşen satırlar yan yana durduğu için kesişme noktası %35,5'e kayar; %10 seçen bir sorgu bile index ile 3.012 sayfada biter.
- Rastgele okumanın maliyetini 1'e indir (SSD gibi): kesişme noktası %1'e kayar. Diskin türü, optimizer'ın kararını değiştirir.

## Python ile

Üç deney yaptık: SQLite'ta 1 milyon kart işleminden oluşan bir tabloda seçici ve seçici olmayan iki sorgunun index'siz ve index'li çalıştırma planları ve süreleri; NULL ve üç değerli mantığın aggregate fonksiyonlara, eşitsizlik koşullarına ve `NOT IN`'e etkisi; GROUP BY ile window function'ın farkı. Kodun amacı söz dizimini öğretmek değil, sonuçları yorumlamak.

```python
import sqlite3, time
import numpy as np, pandas as pd
pd.set_option("display.width", 120)
db = sqlite3.connect(":memory:"); rng = np.random.default_rng(16)

# 1) 1 milyon kart işleminden oluşan bir tablo: index olmadan ve index ile aynı sorgu
n = 1_000_000
islem = pd.DataFrame({"islem_id": np.arange(n), "musteri_id": rng.integers(0, 100_000, n),
                      "tutar": np.round(rng.lognormal(5, 1, n), 2), "kanal": rng.choice(["POS", "ECOM", "ATM"], n, p=[.6, .3, .1])})
islem.to_sql("islem", db, index=False)
def olc(sql, tekrar=5):
    plan = " | ".join(r[3] for r in db.execute("EXPLAIN QUERY PLAN " + sql))
    t = time.perf_counter()
    for _ in range(tekrar): sonuc = db.execute(sql).fetchall()
    return plan, round((time.perf_counter() - t) / tekrar * 1000, 2), len(sonuc)
sorgular = {"tek müşteri (seçici)": "SELECT * FROM islem WHERE musteri_id = 4242",
            "bir kanal (seçici değil)": "SELECT tutar FROM islem WHERE kanal = 'POS'"}
satir = []
for ad, sql in sorgular.items(): satir.append([ad, "index yok", *olc(sql)])
db.execute("CREATE INDEX ix_musteri ON islem(musteri_id)"); db.execute("CREATE INDEX ix_kanal ON islem(kanal)"); db.execute("ANALYZE")
for ad, sql in sorgular.items(): satir.append([ad, "index var", *olc(sql)])
print(pd.DataFrame(satir, columns=["sorgu", "durum", "execution plan", "süre (ms)", "dönen satır"]).to_string(index=False))

# 2) NULL ve üç değerli mantık: küçük bir müşteri tablosu
db.executescript("""
CREATE TABLE musteri(id INTEGER, sehir TEXT, gelir REAL);
INSERT INTO musteri VALUES (1,'İstanbul',40),(2,'Ankara',NULL),(3,NULL,55),(4,'İzmir',NULL),(5,'İstanbul',70);
CREATE TABLE kara_liste(sehir TEXT); INSERT INTO kara_liste VALUES ('Ankara'),(NULL);
""")
kontroller = {
    "COUNT(*)": "SELECT COUNT(*) FROM musteri",
    "COUNT(gelir)": "SELECT COUNT(gelir) FROM musteri",
    "AVG(gelir)": "SELECT AVG(gelir) FROM musteri",
    "SUM(gelir) / COUNT(*)": "SELECT SUM(gelir) * 1.0 / COUNT(*) FROM musteri",
    "sehir = NULL olan satır": "SELECT COUNT(*) FROM musteri WHERE sehir = NULL",
    "sehir IS NULL olan satır": "SELECT COUNT(*) FROM musteri WHERE sehir IS NULL",
    "sehir <> 'İstanbul' olan satır": "SELECT COUNT(*) FROM musteri WHERE sehir <> 'İstanbul'",
    "NOT IN (kara liste) satır": "SELECT COUNT(*) FROM musteri WHERE sehir NOT IN (SELECT sehir FROM kara_liste)",
    "NOT EXISTS (kara liste) satır": "SELECT COUNT(*) FROM musteri m WHERE NOT EXISTS (SELECT 1 FROM kara_liste k WHERE k.sehir = m.sehir)"}
print(pd.DataFrame([[k, str(db.execute(v).fetchone()[0])] for k, v in kontroller.items()], columns=["ifade", "sonuç"]).to_string(index=False))

# 3) GROUP BY satırları birleştirir, window function satırları korur
grup = pd.read_sql("SELECT kanal, COUNT(*) AS adet, ROUND(AVG(tutar), 1) AS ort_tutar FROM islem GROUP BY kanal ORDER BY kanal", db)
pencere = pd.read_sql("""SELECT islem_id, musteri_id, tutar,
       ROUND(AVG(tutar) OVER (PARTITION BY musteri_id), 1) AS musteri_ort,
       RANK() OVER (PARTITION BY musteri_id ORDER BY tutar DESC) AS musteri_sira
FROM islem WHERE musteri_id = 4242 ORDER BY musteri_sira LIMIT 5""", db)
print(grup.to_string(index=False)); print(pencere.to_string(index=False))
```

```text
                   sorgu     durum                                     execution plan  süre (ms)  dönen satır
    tek müşteri (seçici) index yok                                         SCAN islem      37.21           12
bir kanal (seçici değil) index yok                                         SCAN islem     303.88       600507
    tek müşteri (seçici) index var SEARCH islem USING INDEX ix_musteri (musteri_id=?)       0.03           12
bir kanal (seçici değil) index var        SEARCH islem USING INDEX ix_kanal (kanal=?)     348.60       600507
                         ifade sonuç
                      COUNT(*)     5
                  COUNT(gelir)     3
                    AVG(gelir)  55.0
         SUM(gelir) / COUNT(*)  33.0
       sehir = NULL olan satır     0
      sehir IS NULL olan satır     1
sehir <> 'İstanbul' olan satır     2
     NOT IN (kara liste) satır     0
 NOT EXISTS (kara liste) satır     4
kanal   adet  ort_tutar
  ATM  99674      244.7
 ECOM 299819      244.7
  POS 600507      244.5
 islem_id  musteri_id  tutar  musteri_ort  musteri_sira
   853120        4242 799.76        283.0             1
   267420        4242 699.92        283.0             2
    86756        4242 620.24        283.0             3
   872822        4242 543.25        283.0             4
   630265        4242 296.77        283.0             5
```

Sonuçlardan çıkanlar (süreler makineye göre değişir):

- **Seçici sorguda index belirleyici.** Tek müşterinin 12 işlemini bulmak index olmadan bütün tabloyu tarıyor (plan: SCAN) ve onlarca milisaniye sürüyor; index ile plan SEARCH USING INDEX oluyor ve süre milisaniyenin altına iniyor, yani bin kattan fazla hızlanma.
- **Seçici olmayan sorguda index kazandırmıyor.** POS kanalı satırların %60'ını oluşturuyor; index ile sorgu, index'siz hâlinden daha yavaş. SQLite'ın optimizer'ı burada index'i seçiyor ama bu seçim kazandırmıyor; maliyet tahmininin her zaman doğru olmadığının bir örneği.
- **NULL sonuçları değiştiriyor.** `COUNT(*)` 5, `COUNT(gelir)` 3; `AVG(gelir)` 55, toplamın müşteri sayısına bölümü 33. `sehir = NULL` hiçbir satır bulmuyor, `IS NULL` bir satır buluyor. `sehir <> 'İstanbul'` şehri bilinmeyeni saymıyor (2). Kara listede NULL olduğu için `NOT IN` 0, `NOT EXISTS` 4 satır döndürüyor.
- **GROUP BY özetler, window function zenginleştirir.** GROUP BY 1 milyon satırı 3 kanala indiriyor; window function müşterinin işlemlerini koruyup yanına müşteri ortalamasını ve sırasını ekliyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Sorgu dün hızlıydı, bugün çok yavaş.** Veri büyüdü ve istatistikler eskidi; optimizer artık yanlış bir plan seçiyor. *Nasıl çözülür:* Execution plan'ı karşılaştırmak, istatistikleri güncellemek.

**Index var ama kullanılmıyor.** Sütuna bir fonksiyon uygulanmıştır (`UPPER(ad) = ...`, `TRUNC(tarih) = ...`), tip dönüşümü vardır ya da sorgu tablonun büyük kısmını seçiyordur. *Nasıl çözülür:* Koşulu sütun çıplak kalacak biçimde yazmak, function-based index kullanmak ya da index'in o sorgu için uygun olmadığını kabul etmek.

**Join sonrası satır sayısı patladı.** Join anahtarı bir tarafta tekil değildir ve satırlar çoğalmıştır. *Nasıl çözülür:* Join'den önce anahtarların tekilliğini kontrol etmek, satır sayılarını join öncesi ve sonrası karşılaştırmak.

**Ortalama ya da oran beklenenden farklı.** NULL'lar sessizce atlanmıştır ya da tam sayı bölmesi yapılmıştır. *Nasıl çözülür:* NULL'ların nasıl ele alınacağını açıkça belirlemek, bölmeden önce sayıyı ondalıklı tipe çevirmek.

**Oracle'dan Trino'ya taşınan sorgu farklı sonuç veriyor.** Boş metin, tam sayı bölme ya da tarih fonksiyonlarındaki dialect farkıdır. *Nasıl çözülür:* Taşımadan sonra satır sayısı, toplam ve NULL sayısını iki sistemde karşılaştırmak; farkları yukarıdaki tablo gibi bir kontrol listesiyle taramak.

## Kendini sına

<details><summary>1. SQL'in declarative olması pratikte ne anlama gelir?</summary>

Sorguda sonucun ne olduğunu tarif ederiz; hangi tablonun önce okunacağı, index kullanılıp kullanılmayacağı ve hangi join algoritmasının seçileceği gibi kararları veritabanının optimizer'ı verir. Aynı sorgu, veri büyüdükçe ya da istatistikler değiştikçe farklı planlarla çalışabilir.
</details>

<details><summary>2. Neden bir sütuna index eklemek bazı sorguları yavaşlatabilir?</summary>

Index ile her eşleşen satır için tablodan bir sayfa, çoğu zaman rastgele bir konumdan, okunur. Sorgu tablonun büyük bir kısmını seçiyorsa bu rastgele okumalar, bütün tabloyu sırayla okumaktan pahalıdır. Ayrıca her index, INSERT ve UPDATE işlemlerini yavaşlatır.
</details>

<details><summary>3. Kara liste tablosunda bir NULL varken `NOT IN` neden hiç satır döndürmez?</summary>

`x NOT IN (a, NULL)`, `x <> a AND x <> NULL` demektir. `x <> NULL` her zaman UNKNOWN olduğu için koşul en iyi ihtimalle UNKNOWN olur, hiçbir zaman TRUE olmaz; WHERE de yalnızca TRUE satırları döndürür. `NOT EXISTS` NULL'u bu şekilde yaymaz.
</details>

<details><summary>4. Müşteri başına toplam harcamayı ve her işlemin bu toplama oranını istiyoruz. GROUP BY mı, window function mı?</summary>

Window function. GROUP BY müşteri başına tek satır döndürür ve işlemleri kaybeder; oranı hesaplamak için sonucu tekrar işlem tablosuyla birleştirmek gerekir. `SUM(tutar) OVER (PARTITION BY musteri_id)` her işlemin yanına müşterinin toplamını yazar ve oran aynı satırda hesaplanır.
</details>

<details><summary>5. Bir bankanın hesap bakiyeleri için ilişkisel bir veritabanı, kullanıcı oturum bilgileri için bir key-value veritabanı önerilir. Neden?</summary>

Bakiye güncellemeleri kesin tutarlılık ister: iki işlem aynı anda aynı hesabı değiştirirken para kaybolmamalıdır, bu da ACID transaction demektir. Oturum bilgileri ise basit anahtar ile erişilen, çok yüksek hacimli ve kısa ömürlü verilerdir; join ya da karmaşık sorgu gerekmez, hız ve yatay ölçekleme daha önemlidir.
</details>

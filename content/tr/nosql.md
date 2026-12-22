## Bu konu neden var?

Bir yemek siparişi uygulaması düşünelim. Siparişler, ödemeler ve restoran hesapları tutarlı olmak zorundadır; bunlar için [relational modeling](#iliskisel-model) sayfasında anlattığımız tablolar, key'ler ve transaction'lar biçilmiş kaftandır. Ama aynı uygulamanın başka ihtiyaçları da vardır: milyonlarca kullanıcının sepeti ve oturumu milisaniyeler içinde okunmalı, her restoranın menüsü farklı alanlar içerir, kuryeler her birkaç saniyede bir konum gönderir ve günde yüz milyonlarca kayıt birikir, "bu restoranı sevenler şunları da sevdi" önerisi ise kullanıcılar ve restoranlar arasındaki bağlantılardan çıkar. Bu işlerin her birini tek bir relational veritabanına yaptırmak mümkündür, ama bazıları için daha uygun tasarlanmış veritabanları vardır.

**NoSQL**, relational modelin dışında kalan bu veritabanlarının ortak adıdır. Bu sayfa sözdizimine ve koda girmez. Amaç, SQL ile NoSQL arasındaki farkları, NoSQL'in hangi türlerden oluştuğunu, her türün veriyi nasıl tuttuğunu ve hangi işte iyi olduğunu, hangi aracın ne zaman seçileceğini ve bu veritabanlarının birden çok sunucuya dağılırken hangi kararları gerektirdiğini anlamaktır. Relational veritabanlarının iç işleyişi [Relational modeling](#iliskisel-model) ve [SQL](#sql) sayfalarında, dağıtık sistemlerin genel kuralları [CAP theorem](#cap) ve [Replication, sharding](#replication-sharding) sayfalarında anlatılır.

## NoSQL ne demek?

"NoSQL" adı yanıltıcıdır: bu veritabanları SQL'e karşı değildir ve bugün birçoğu SQL'e benzeyen sorgu dilleri sunar. Ad, 2009'da dağıtık ve relational olmayan veritabanlarını konuşmak için düzenlenen bir toplantının etiketinden yayıldı ve zamanla "not only SQL", yani "yalnızca SQL değil" diye okunmaya başlandı. Bu ailenin iki öncüsü, Google'ın 2006'da yayımladığı **Bigtable** ve Amazon'un 2007'de yayımladığı **Dynamo** makaleleridir; bugünkü araçların çoğu bu iki tasarımdan birini ya da ikisini temel alır.

NoSQL veritabanlarını ortaya çıkaran ihtiyaçlar dört başlıkta toplanabilir:

- **Yatay ölçekleme (scale-out):** Veri ve trafik tek bir sunucuya sığmadığında daha büyük bir sunucu almak yerine çok sayıda sıradan sunucuya dağıtmak.
- **Esnek şema:** Her kaydın farklı alanlar taşıyabilmesi; yeni bir alan eklemek için bütün tabloyu değiştirmeye gerek kalmaması.
- **Belirli bir erişim örüntüsünde çok yüksek hız:** "Bu anahtarın değerini getir" ya da "bu kuryenin son bir saatteki konumları" gibi tek bir soruyu milisaniyenin altında, saniyede yüz binlerce kez cevaplamak.
- **Kesintisiz çalışma:** Bir sunucu, hatta bir veri merkezi çöktüğünde bile okuma ve yazmaya devam edebilmek; bunun için gerekirse kısa süreli tutarsızlığı kabul etmek.

**Kısaca:** NoSQL tek bir teknoloji değil, relational modelin dışında kalan ve genellikle ölçek, esneklik ya da belirli bir erişim örüntüsü için tasarlanmış veritabanlarının ortak adıdır.

## SQL ve NoSQL arasındaki temel farklar

Aşağıdaki tablo iki dünyayı genel çizgileriyle karşılaştırır. "Genellikle" kelimesi önemlidir: bugün PostgreSQL JSON belgeleri tutabiliyor, MongoDB transaction destekliyor, distributed SQL veritabanları yatay ölçeklenebiliyor. Sınırlar eskisi kadar keskin değildir.

| Boyut | Relational (SQL) | NoSQL |
|---|---|---|
| **Veri modeli** | Satır ve sütunlardan oluşan tablolar, tablolar arası bağlar key'lerle | Türe göre değişir: anahtar–değer çifti, JSON belgesi, partition'a göre gruplanmış satırlar, düğüm ve kenar |
| **Şema** | **Schema-on-write:** şema önceden tanımlanır, uymayan veri reddedilir | Genellikle **schema-on-read:** veritabanı yapıyı zorlamaz, yapıyı okuyan uygulama yorumlar |
| **Tasarım yaklaşımı** | Önce veriyi modelle (normalization), sonra her soruyu sorabilirsin | Önce soruları listele (access patterns), veriyi bu sorulara göre şekillendir (query-first) |
| **Join** | Güçlü ve genel | Çoğunda yok ya da sınırlı; ilişkili veri ya birlikte saklanır ya da uygulamada birleştirilir |
| **Tekrar** | Kaçınılır (3NF) | Okumayı hızlandırmak için bilerek yapılır (denormalization) |
| **Transaction** | Çok satırlı, çok tablolu ACID | Çoğunda tek kayıt düzeyinde atomik; çok kayıtlı transaction bazılarında var ama sınırlı ve pahalı |
| **Tutarlılık** | Varsayılan olarak güçlü (strong consistency) | Çoğu zaman ayarlanabilir; varsayılan çoğunlukla **eventual consistency** |
| **Ölçekleme** | Geleneksel olarak dikey (daha büyük sunucu), okuma için replica | Yatay (daha çok sunucu), veri partition'lara bölünür |
| **Sorgu** | SQL, her veritabanında büyük ölçüde aynı | Her aracın kendi API'si ya da sorgu dili |
| **Güçlü olduğu yer** | Tutarlılığın kritik olduğu, ilişkilerin yoğun olduğu, soruların önceden bilinmediği veri | Çok yüksek hacim, esnek yapı, önceden bilinen ve dar erişim örüntüleri |

Bu farkların arkasındaki ana fikir şudur: relational veritabanı veriyi genel ve tarafsız bir biçimde saklar, her türlü soruyu sorabilmeyi ve tutarlılığı ön plana alır; NoSQL veritabanları ise belirli bir soruyu belirli bir ölçekte en hızlı cevaplamak için bu genellikten vazgeçer. Bir NoSQL tasarımı, önceden düşünülmemiş bir soru geldiğinde genellikle zorlanır; relational tasarım ise çok büyük ölçekte zorlanır.

**ACID ve BASE.** Relational dünyanın garantileri ACID ile özetlenir. NoSQL dünyası için zaman zaman **BASE** kısaltması kullanılır: **B**asically **A**vailable (sistem hemen her zaman cevap verir), **S**oft state (kopyalar bir süre birbirinden farklı olabilir), **E**ventual consistency (yeni yazma olmazsa bütün kopyalar sonunda aynı değere ulaşır). BASE kesin bir tanımdan çok bir tasarım felsefesini anlatır: tutarlılığı biraz gevşeterek erişilebilirlik ve ölçek kazanmak.

**Kısaca:** SQL veriyi önce modeller ve her soruya açık tutar; NoSQL önce soruları belirler ve veriyi onlara göre şekillendirir. Birinin güçlü olduğu yer, diğerinin zorlandığı yerdir.

## NoSQL'in dört temel türü

```mermaid
flowchart TB
    N["NoSQL"] --> KV["Key-value<br/>anahtar → değer<br/>Redis, DynamoDB"]
    N --> DOC["Document<br/>anahtar → JSON belgesi<br/>MongoDB, Couchbase"]
    N --> WC["Wide-column<br/>partition key → sıralı satırlar<br/>Cassandra, HBase, Bigtable"]
    N --> GR["Graph<br/>düğümler ve kenarlar<br/>Neo4j, Neptune"]
    N --> OT["Özel amaçlı<br/>time-series, search, vector"]
```

**Grafik nasıl okunur?** Her kutu bir türdür; ikinci satır o türün veriyi nasıl düzenlediğini, üçüncü satır yaygın araçları söyler. Soldan sağa gidildikçe veri modelinin yapısı zenginleşir: key-value veritabanı değerin içine bakmaz, document veritabanı belgenin alanlarını tanır, wide-column veritabanı satırları partition içinde sıralı tutar, graph veritabanı ise kayıtların kendisinden çok aralarındaki bağlantıları saklar.

### Key-value

**Ne?** Bir **key-value** veritabanı dev bir sözlük gibi çalışır: her kayıt bir anahtar ve bir değerden oluşur. Veritabanı değerin içinde ne olduğuyla ilgilenmez; tek bildiği "bu anahtarın değerini ver", "bu anahtara bu değeri yaz" ve "bu anahtarı sil" işlemleridir. Anahtar bir hash fonksiyonuyla doğrudan bir yere eşlendiği için bu işlemler veri ne kadar büyük olursa olsun sabit sürede yapılır.

**Yemek uygulamasında:** Kullanıcının sepeti (`sepet:84213 → {ürünler, toplam}`), oturum bilgisi, bir restoranın "şu an açık mı" durumu, bir kullanıcının dakikada kaç istek gönderdiğini sayan sayaç (rate limiting) ve sık sorulan sonuçların önbelleği.

**Araçlar:** **Redis** veriyi bellekte tutar ve milisaniyenin altında cevap verir; değer olarak yalnızca metin değil liste, küme, sıralı küme ve sayaç gibi veri yapıları da tutabilir, diske periyodik olarak yazarak kalıcılık sağlar. **Amazon DynamoDB** yönetilen (sunucusunu bulut sağlayıcısının işlettiği) bir key-value ve document veritabanıdır, neredeyse sınırsız ölçeklenir ve bir kaydın boyutu 400 KB ile sınırlıdır. **Memcached** yalnızca önbellek içindir, kalıcılığı yoktur. **etcd** ve benzerleri, küçük ama kritik yapılandırma verisini birden çok sunucuda tutarlı tutmak için kullanılır.

**Güçlü yanı:** En basit ve en hızlı model; yatay ölçeklemek kolaydır, çünkü her anahtar bağımsızdır. **Zayıf yanı:** Değerin içine göre arama yapılamaz ("toplamı 500 TL'den büyük sepetler" sorusu bütün veriyi taramayı gerektirir), anahtarlar arasında ilişki yoktur. Kalıcılık ayarı yapılmamış bir bellek içi veritabanında sunucu yeniden başladığında veri kaybolabilir.

### Document

**Ne?** Bir **document** veritabanı her kaydı JSON benzeri, iç içe alanlar taşıyabilen bir belge olarak saklar. Key-value'dan farkı, veritabanının belgenin içini tanımasıdır: belgenin herhangi bir alanına göre sorgu yapılabilir ve index kurulabilir. Aynı koleksiyondaki belgelerin aynı alanları taşıması gerekmez.

**Yemek uygulamasında:** Restoran menüsü doğal bir belgedir. Bir pizzacının menüsünde boyut ve hamur seçenekleri, bir kebapçınınkinde porsiyon ve acılık, bir tatlıcınınkinde gramaj vardır. Relational modelde bunu tutmak için ya çok sayıda boş sütun ya da karmaşık bir "seçenek" tablosu gerekir; document modelde her menü kendi yapısıyla tek bir belgedir:

```json
{
  "restoran_id": 412,
  "ad": "Köşe Pizza",
  "kategoriler": [
    { "ad": "Pizzalar",
      "urunler": [
        { "ad": "Margarita", "fiyat": 240, "boyutlar": ["küçük", "orta", "büyük"], "hamur": ["ince", "kalın"] }
      ] }
  ],
  "calisma_saatleri": { "hafta_ici": "11:00-23:00", "hafta_sonu": "12:00-01:00" }
}
```

Bu belge restoran sayfası açıldığında tek bir okumayla, birleştirme yapmadan gelir. İç içe yapı, uygulamanın kodundaki nesneyle de birebir örtüşür.

**Embedding mi, referencing mi?** Document modellemenin ana kararı, ilişkili verinin belgenin içine gömülmesi (**embedding**) ya da ayrı bir belgede tutulup kimliğiyle gösterilmesidir (**referencing**). Gömmek okumayı hızlandırır ama belgenin sınırsız büyümesine yol açabilir. Bir müşterinin bütün siparişlerini müşteri belgesinin içine gömdüğümüzü düşünelim (sipariş başına 400 bayt, 3 kalem ve kalem başına 180 bayt; Python bölümünde hesaplandı):

| Yılda sipariş | Bir yılda belge boyutu | 5 yılda belge boyutu |
|---|---|---|
| 50 (sıradan müşteri) | 46 KB | 0,22 MB |
| 500 (sık sipariş veren) | 459 KB | 2,24 MB |
| 5.000 (bir şirketin toplu hesabı) | 4.590 KB | 22,41 MB |

Sıradan bir müşteri için sorun yokken toplu hesap beş yılda MongoDB'nin 16 MB'lık belge sınırını aşar; DynamoDB'nin 400 KB'lık sınırına ise sık sipariş veren müşteri ilk yılda takılır. Sınıra gelmeden önce de her yeni sipariş, büyük bir belgenin yeniden yazılması anlamına gelir. Genel kural şudur: birlikte okunan ve sınırlı sayıda olan veri gömülür (siparişin kalemleri), sınırsız büyüyen ya da ayrı okunan veri referansla tutulur (müşterinin siparişleri).

**Araçlar:** **MongoDB** en yaygın document veritabanıdır; zengin sorgu dili, ikincil index'ler ve 4.0 sürümünden beri çok belgeli transaction desteği vardır. **Couchbase** önbellek ile document veritabanını birleştirir. **Google Firestore** mobil ve web uygulamaları için gerçek zamanlı eşitleme sunar. **Azure Cosmos DB** birden çok modeli aynı hizmette sunan yönetilen bir veritabanıdır.

**Güçlü yanı:** Esnek şema, uygulamadaki nesneyle doğal eşleşme, belgenin tek okumayla gelmesi. **Zayıf yanı:** Belgeler arası ilişki zayıftır; çoka çok ilişkilerde (bir ürün birçok siparişte) ya veri kopyalanır ya da uygulamada birleştirme yapılır. Şemayı veritabanı denetlemediği için aynı alanın farklı belgelerde farklı adla ya da türde yazılması kolaylaşır; bu sorun belge doğrulama kurallarıyla (schema validation) azaltılabilir.

### Wide-column

**Ne?** Bir **wide-column** veritabanında her satır bir **partition key** ile bir partition'a atanır; aynı partition'daki satırlar bir **clustering key**'e göre sıralı olarak birlikte saklanır. Sorgu "bu partition'da, şu aralıktaki satırları getir" biçimindedir. Satırlar farklı sütunlar taşıyabilir, bir partition'da milyonlarca satır olabilir; "geniş sütun" adı buradan gelir.

**Yemek uygulamasında:** Kuryelerin konum kayıtları. Partition key (`kurye_id`, `tarih`), clustering key ise zaman damgasıdır. "Kurye 517'nin bugünkü son 30 dakikadaki konumları" sorusu tek bir partition'da, sıralı bir aralığı okumakla cevaplanır. Günde yüz milyonlarca konum yazılsa da her yazma yalnızca kendi partition'ına dokunur.

| Partition key (kurye_id, tarih) | Clustering key (zaman) | enlem | boylam | hız |
|---|---|---|---|---|
| (517, 22.12) | 19:42:05 | 41,0431 | 29,0062 | 18 |
| (517, 22.12) | 19:42:10 | 41,0436 | 29,0071 | 21 |
| (517, 22.12) | 19:42:15 | 41,0440 | 29,0083 | 19 |
| (902, 22.12) | 19:42:07 | 40,9902 | 29,0288 | 0 |

**Tablo nasıl okunur?** İlk iki sütun birlikte satırın adresidir: ilk üç satır aynı partition'dadır ve zamana göre sıralı durur, dördüncü satır başka bir kuryenin partition'ındadır ve büyük olasılıkla başka bir sunucudadır. "Kurye 517'nin konumları" sorusu tek sunucudan tek bir sıralı okuma yapar; "hızı 20'nin üstünde olan bütün kuryeler" sorusu ise bütün partition'ları taramayı gerektirir ve bu modelin zayıf olduğu yerdir.

Bu tasarım **query-first** yaklaşımın en net örneğidir. Önce "hangi soruyu soracağız" belirlenir, tablo o soruya göre kurulur. Aynı veriye iki farklı soruyla erişilecekse (kuryeye göre ve bölgeye göre) genellikle iki ayrı tablo kurulur ve veri ikisine de yazılır.

Wide-column veritabanları yazmayı çok hızlı yapan **LSM-tree** yapısını kullanır: yeni yazmalar önce bellekte toplanır, sonra diske sıralı ve değişmez dosyalar olarak yazılır, arka planda bu dosyalar birleştirilir (compaction). Rastgele disk güncellemesi olmadığı için yazma hızı çok yüksektir; bedeli, okumanın birden çok dosyaya bakmak zorunda kalabilmesi ve arka plandaki birleştirme işidir.

Adlarındaki benzerliğe rağmen wide-column veritabanları, [OLTP vs OLAP](#oltp-olap) sayfasında anlatılan sütun tabanlı (columnar) analitik depolarla aynı şey değildir. Columnar depolar milyonlarca satırda birkaç sütunu tarayıp özetlemek için, wide-column veritabanları ise bir partition'ı hızlı okuyup yazmak için tasarlanmıştır.

**Araçlar:** **Apache Cassandra** Dynamo'nun dağıtım fikrini Bigtable'ın veri modeliyle birleştirir; lider sunucusu yoktur, her sunucu yazma kabul eder ve birden çok veri merkezine kolayca yayılır. **ScyllaDB** Cassandra ile uyumlu, C++ ile yazılmış daha hızlı bir alternatiftir. **Apache HBase** Hadoop ekosisteminde, **Google Bigtable** ise yönetilen bir hizmet olarak aynı modeli sunar.

**Güçlü yanı:** Çok yüksek yazma hacmi, doğrusal yatay ölçekleme, birden çok veri merkezine yayılma, zamana göre sıralı veride verimli aralık okuması. **Zayıf yanı:** Partition key dışındaki alanlara göre sorgu zayıftır, join yoktur, her yeni soru yeni bir tablo gerektirebilir. Partition key kötü seçilirse yük birkaç sunucuda yığılır; bu konuya aşağıda ayrıca bakacağız.

### Graph

**Ne?** Bir **graph** veritabanı veriyi **düğümler** (node: kullanıcı, restoran, cihaz) ve **kenarlar** (edge: "sipariş verdi", "beğendi", "aynı cihazı kullanıyor") olarak saklar; ikisi de özellik taşıyabilir. Asıl gücü, bağlantıları izleyen sorulardır: "bu hesapla aynı cihazı ya da telefonu paylaşan hesaplar ve onların paylaştıkları". Graph veritabanı her düğümün komşularına doğrudan işaretçi tuttuğu için bir adım ilerlemek, komşu sayısıyla orantılı bir iştir; relational veritabanında aynı soru her adımda büyük bir tabloyu kendisiyle birleştirmek demektir.

**Yemek uygulamasında:** Sahte hesap ağları (aynı cihaz, aynı telefon, aynı adres paylaşan hesaplar kupon suistimali için kullanılır) ve öneri ("bu restorandan sipariş verenlerin sık sipariş verdiği diğer restoranlar").

Bağlantı sorularının neden zorlaştığını sayılarla görelim. Ortalama 4 bağlantısı olan 20.000 hesaplık rastgele bir ağda, bir hesaptan başlayıp adım adım ilerlediğimizde her adımda yeni ulaşılan hesap sayısı (200 başlangıç hesabının ortalaması):

| Adım | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Yeni ulaşılan hesap | 3,9 | 16,0 | 65,0 | 257,3 |

Her adımda sayı yaklaşık dört katına çıkar. Graph veritabanı bu 342 hesabı dolaşarak cevap verir; relational veritabanı ise dört adımlı bir soru için bağlantı tablosunu dört kez kendisiyle birleştirmek zorundadır ve adım sayısı önceden bilinmiyorsa ("aralarında en fazla 6 adım olan iki hesap") soruyu yazmak bile zorlaşır.

**Araçlar:** **Neo4j** en yaygın graph veritabanıdır ve Cypher sorgu dilini kullanır. **Amazon Neptune** yönetilen bir graph hizmetidir. **TigerGraph** büyük ölçekli analitik graph sorguları için tasarlanmıştır. **ArangoDB** gibi çok modelli veritabanları graph'ı document modeliyle birlikte sunar.

**Güçlü yanı:** Çok adımlı bağlantı soruları, yol bulma, topluluk tespiti, dolandırıcılık ağları, öneri, bilgi grafikleri. **Zayıf yanı:** Bütün veriyi tarayan toplu analizlerde ve basit tablo işlerinde avantajı yoktur; çok büyük grafikleri birden çok sunucuya bölmek zordur, çünkü bağlantılar bölünen parçalar arasında gidip gelir.

### Özel amaçlı veritabanları

Dört ana türün yanında belirli bir veri biçimi için tasarlanmış veritabanları da NoSQL başlığı altında anılır:

- **Time-series:** Zaman damgalı ölçümler (sensörler, sunucu metrikleri, kurye hızları). Zaman aralığına göre okuma, otomatik özetleme ve eski veriyi silme konusunda iyidir. Örnekler: **InfluxDB**, **TimescaleDB** (PostgreSQL eklentisi), **Prometheus**.
- **Search:** Tam metin arama, ilgililik sıralaması ve filtreleme. Örnek: **Elasticsearch**, ayrıntıları [Elasticsearch](#arama-motorlari) sayfasında.
- **Vector:** Metin, görsel ya da ürünlerin embedding vektörlerini saklayıp "buna en benzer olanları getir" sorusunu hızla cevaplar; LLM uygulamalarında belgelerin bulunması (retrieval) için kullanılır. Örnekler: **Pinecone**, **Milvus**, **Weaviate** ve PostgreSQL eklentisi **pgvector**.
- **Multi-model:** Birden çok modeli tek bir sistemde sunar (Cosmos DB, ArangoDB). Tek bir aracı işletmenin kolaylığını, her modelde en iyisi olmamakla takas eder.

**Kısaca:** Key-value tek bir anahtarla en hızlı erişim, document esnek ve iç içe kayıtlar, wide-column devasa yazma hacmi ve partition içinde sıralı okuma, graph ise bağlantı soruları içindir. Time-series, search ve vector veritabanları belirli veri biçimlerine özelleşmiştir.

## Aynı uygulama, birden çok veritabanı

Gerçek sistemlerde soru çoğu zaman "SQL mi NoSQL mi" değil, "hangi veri nereye" sorusudur. Yemek uygulamasının olası bir yerleşimi:

| Veri | Erişim örüntüsü | Uygun model | Örnek araç | Neden? |
|---|---|---|---|---|
| Sipariş, ödeme, restoran hesabı | Tutarlı yazma, çok tablolu raporlama | Relational | PostgreSQL | Para ve stok için ACID |
| Sepet, oturum, sayaçlar | Anahtarla milisaniye altı okuma/yazma | Key-value | Redis | Bellek içi hız, kısa ömürlü veri |
| Restoran menüleri | Restoran sayfasında tek okumayla bütün menü | Document | MongoDB | Her restoranın farklı yapısı |
| Kurye konumları | Saniyede on binlerce yazma, kurye ve zamana göre okuma | Wide-column ya da time-series | Cassandra, TimescaleDB | Yazma hacmi, zamana göre sıralı veri |
| Sahte hesap ağı, öneriler | Çok adımlı bağlantı soruları | Graph | Neo4j | Bağlantıları doğrudan izleme |
| Restoran ve yemek araması | Metinle arama, yazım hatası toleransı | Search | Elasticsearch | İlgililik sıralaması |

```mermaid
flowchart LR
    APP["Yemek uygulaması"] --> PG[("PostgreSQL<br/>sipariş, ödeme")]
    APP --> RD[("Redis<br/>sepet, oturum")]
    APP --> MG[("MongoDB<br/>menüler")]
    APP --> CS[("Cassandra<br/>kurye konumları")]
    PG -->|"değişiklikler (CDC)"| ES[("Elasticsearch<br/>arama")]
    PG -->|"değişiklikler (CDC)"| NJ[("Neo4j<br/>öneri, sahte hesap")]
```

**Grafik nasıl okunur?** Uygulama her veriyi en uygun veritabanına yazar. Asıl kayıt sistemi (source of truth) PostgreSQL'dir; Elasticsearch ve Neo4j buradaki değişiklikleri bir akışla (Change Data Capture, CDC) alarak kendi kopyalarını kurar. Bu düzenin adı **polyglot persistence**'tır. Bedeli, her yeni veritabanının ayrı bir işletme, yedekleme, izleme ve bilgi yükü getirmesi ve kopyalar arasında gecikme oluşmasıdır. Küçük bir ekip için PostgreSQL'in JSONB, pgvector ve tam metin arama özellikleriyle başlamak çoğu zaman daha akıllıcadır; ayrı bir veritabanı, ölçülen bir ihtiyaç ortaya çıktığında eklenir.

## Dağıtık NoSQL'in iki kararı: partitioning ve replication

NoSQL veritabanlarının çoğu baştan birden çok sunucuya yayılmak üzere tasarlanmıştır. Bu da her tasarımda iki kararı gündeme getirir: veri sunuculara nasıl bölünecek (**partitioning**, sharding) ve her parça kaç kopya halinde tutulacak (**replication**).

### Partitioning ve partition key

Veri, her kaydın **partition key**'ine göre partition'lara bölünür. İki yaygın yöntem vardır: **hash partitioning** anahtarın hash değerine göre dağıtır ve yükü eşit yayar ama aralık sorgularını zorlaştırır; **range partitioning** anahtarları sıralı aralıklara böler ve aralık sorgularını kolaylaştırır ama yeni anahtarlar hep son aralığa düşüyorsa yük orada yığılır.

Partition key seçimi, bir NoSQL tasarımının belki de en önemli kararıdır. Yemek uygulamasında günde 120.000 sipariş 12 partition'a dağıtılsın. Restoranların sipariş payı çarpıktır: en büyük zincir siparişlerin %17'sini alır. Öğle (11–13) ve akşam (19–22) saatleri yoğundur. Beş farklı partition key'in sonucu (Python bölümünde hesaplandı):

| Partition key | Gün boyu: en yoğun / ortalama | En yoğun saatte: en yoğun / ortalama | Yorum |
|---|---|---|---|
| sipariş no | 1,00 | 1,07 | Yük eşit, ama "bir restoranın siparişleri" sorusu bütün partition'lara gider |
| restoran no | 2,40 | 2,36 | Bir restoranın siparişleri tek yerde, ama büyük zincirin partition'ı ortalamanın 2,4 katı yük taşır |
| restoran no + salt (0–7) | 1,23 | 1,25 | Büyük restoran 8 parçaya bölünür; okumak için 8 partition'a sormak gerekir |
| sipariş saati | 1,47 | 12,00 | Gün toplamında makul görünür, ama her an bütün yazmalar tek partition'a gider |
| tarih | 12,00 | 12,00 | Bütün gün tek partition; en kötü seçim |

**Tablo nasıl okunur?** "En yoğun / ortalama" oranı 1'e ne kadar yakınsa yük o kadar eşittir; 12 partition'da 12, her şeyin tek partition'a gittiği anlamına gelir. Sistemin kapasitesini en yoğun partition belirler: oran 2,4 ise o partition'ın sunucusu dolduğunda diğerleri hâlâ yarı boştur. Sipariş saati satırı, ölçümün hangi zaman aralığında yapıldığının neden önemli olduğunu gösterir: günlük toplam bu key'i masum gösterir, ama yoğun saatte bütün yazmalar o saatin partition'ına gider (**hot partition**). İyi bir partition key hem yükü yayar hem de en sık sorulan soruyu tek partition'da cevaplatır; bu iki hedef çoğu zaman çatışır ve salt gibi teknikler bu çatışmada bir denge kurar.

### Replication ve quorum

Her partition, sunucu çökmelerine karşı birden çok sunucuda kopyalanır. İki temel düzen vardır. **Leader-based replication**'da (MongoDB, HBase, relational veritabanlarının çoğu) yazmalar bir lider kopyaya gider, lider değişiklikleri diğerlerine iletir. **Leaderless replication**'da (Dynamo'dan gelen düzen: Cassandra, ScyllaDB, DynamoDB'nin iç yapısı) istemci yazmayı aynı anda birden çok kopyaya gönderir ve belirli sayıda onay bekler.

Leaderless düzende üç sayı her şeyi belirler: **N** kopya sayısı, **W** bir yazmanın başarılı sayılması için gereken onay sayısı, **R** bir okumanın sorduğu kopya sayısı. Yazma W kopyaya ulaştığında istemciye "tamam" denir, kalan kopyalar değeri biraz sonra alır. Yazmadan hemen sonra okuyan biri, sorduğu R kopyanın hepsi henüz güncellenmemiş kopyalar arasından seçilirse eski değeri görür:

$$P(\text{eski okuma}) = \frac{\binom{N-W}{R}}{\binom{N}{R}}$$

**Terimler:**
- $N$: bir kaydın kaç sunucuda kopyalandığı.
- $W$: yazmanın onaylanması için yeni değeri almış olması gereken kopya sayısı.
- $R$: okumanın cevap beklediği kopya sayısı; okuma bunlardan en yenisini seçer.
- $\binom{a}{b}$: $a$ şeyin içinden $b$ tanesini seçmenin yol sayısı. Pay, R kopyanın hepsini güncellenmemiş $N-W$ kopyadan seçme yollarını; payda, R kopyayı seçmenin bütün yollarını sayar.

| N | W | R | R + W > N? | Eski okuma olasılığı | Yazma kaç çökmeye dayanır | Okuma kaç çökmeye dayanır |
|---|---|---|---|---|---|---|
| 3 | 1 | 1 | hayır | 0,667 | 2 | 2 |
| 3 | 2 | 1 | hayır | 0,333 | 1 | 2 |
| 3 | 1 | 2 | hayır | 0,333 | 2 | 1 |
| 3 | 2 | 2 | evet | 0 | 1 | 1 |
| 3 | 3 | 1 | evet | 0 | 0 | 2 |
| 5 | 2 | 2 | hayır | 0,300 | 3 | 3 |
| 5 | 3 | 3 | evet | 0 | 2 | 2 |

**Tablo nasıl okunur?** $R + W > N$ olduğunda okuma kümesi ile yazma kümesi en az bir kopyada kesişmek zorundadır ve eski okuma olasılığı sıfıra iner; buna **quorum** denir. N = 3 için yaygın ayar W = 2, R = 2'dir: bir sunucu çökse de hem okuma hem yazma devam eder ve okuma en son yazmayı görür. W = 1, R = 1 en hızlı ve en dayanıklı ayardır, ama yazmadan hemen sonraki okumaların üçte ikisi eski değeri görebilir. Son iki sütun tutarlılığın bedelini gösterir: W ya da R büyüdükçe o işlem daha az sunucu kaybına dayanır.

Eski okuma olasılığı zamanla da azalır, çünkü kalan kopyalar değeri kısa sürede alır. Kopyalara yayılma süresi ortalama 50 ms olan bir sistemde N = 3, W = 1, R = 1 için, yazmadan sonra geçen süreye göre:

| Yazmadan sonra geçen süre | 0 ms | 10 ms | 50 ms | 100 ms | 200 ms |
|---|---|---|---|---|---|
| Eski okuma olasılığı | 0,667 | 0,546 | 0,245 | 0,090 | 0,012 |

Formül $\frac{2}{3} e^{-t/50}$'dir: güncellenmemiş bir kopyaya sorma olasılığı (2/3) ile o kopyanın $t$ milisaniye sonra hâlâ güncellenmemiş olma olasılığının çarpımı. Python bölümündeki simülasyon aynı değerleri verir. "Eventual consistency" tam olarak budur: tutarsızlık penceresi gerçektir ama kısadır. Kullanıcının kendi yazdığını hemen görmesi gereken yerlerde (bir yorum gönderip sayfayı yenilemek) **read-your-writes** garantisi ya da quorum okuması kullanılır; birkaç saniye eski bir beğeni sayısının sorun olmadığı yerlerde W = 1, R = 1 hız ve dayanıklılık kazandırır. Cassandra bu ayarı her sorgu için ayrı yapmaya izin verir (tunable consistency).

### CAP ve PACELC

Bu takasın genel adı **CAP theorem**'dir: bir ağ bölünmesi (partition, P) sırasında dağıtık bir sistem ya tutarlılığı (consistency, C) ya da erişilebilirliği (availability, A) korur, ikisini birden koruyamaz. Bölünme dışındaki normal zamanları da hesaba katan **PACELC** daha kullanışlıdır: bölünme varsa (P) erişilebilirlik ile tutarlılık arasında (A ya da C), yoksa (E, else) gecikme ile tutarlılık arasında (L ya da C) seçim yapılır. Cassandra ve DynamoDB varsayılan ayarlarıyla PA/EL (erişilebilirlik ve düşük gecikme), distributed SQL veritabanları ve HBase PC/EC (tutarlılık) tarafındadır. Ayrıntılar [CAP theorem](#cap) sayfasındadır.

**Kısaca:** Partition key yükün nasıl dağılacağını ve hangi sorunun tek yerde cevaplanacağını belirler; replication ayarı (N, W, R) tutarlılık ile hız ve dayanıklılık arasındaki dengeyi kurar. R + W > N, okumanın en son yazmayı görmesini garanti eder.

## B-tree ve LSM-tree: verinin diske yazılış biçimi

Veritabanlarının çoğu iki temel depolama yapısından birini kullanır ve bu seçim, okuma ile yazma arasındaki dengeyi belirler.

| | B-tree | LSM-tree |
|---|---|---|
| Nasıl çalışır? | Veri diskte sıralı sayfalar halinde; güncelleme sayfanın yerinde değiştirilmesi | Yazmalar bellekte toplanır, diske sıralı ve değişmez dosyalar olarak yazılır, arka planda birleştirilir |
| Yazma | Rastgele disk erişimi, görece yavaş | Sıralı yazma, çok hızlı |
| Okuma | Tek bir yere bakılır, hızlı ve öngörülebilir | Birden çok dosyaya bakmak gerekebilir; Bloom filter ile hızlandırılır |
| Arka plan işi | Az | Compaction sürekli disk ve işlemci kullanır |
| Kim kullanır? | PostgreSQL, MySQL, Oracle, SQL Server, MongoDB (WiredTiger varsayılan) | Cassandra, ScyllaDB, HBase, Bigtable, RocksDB tabanlı sistemler |

Yazma hacmi okumadan çok yüksekse (log, sensör, konum) LSM-tree, okumaların öngörülebilir hızda olması gerekiyorsa B-tree avantajlıdır.

## NoSQL'de modelleme: önce sorular

Relational modelde önce varlıklar ve ilişkiler modellenir, sorgular sonra yazılır. NoSQL'de, özellikle wide-column ve key-value veritabanlarında, sıra tersine döner:

1. **Erişim örüntülerini listele:** Uygulama hangi soruları, hangi sıklıkta ve hangi hız beklentisiyle soracak? Örneğin "bir restoranın bugünkü siparişleri, yeniden eskiye", "bir kuryenin son 30 dakikadaki konumları", "bir kullanıcının açık sepeti".
2. **Her soru için partition key ve sıralama belirle:** Soru tek bir partition'da, tek bir sıralı okumayla cevaplanabilmeli.
3. **Gerekirse veriyi çoğalt:** Aynı veri iki farklı soruyla okunacaksa iki farklı biçimde yazılır. Tekrarı güncel tutmak uygulamanın sorumluluğundadır.
4. **Partition boyutunu ve yükünü kontrol et:** Tek bir partition sınırsız büyümemeli ve yükü yığmamalı; gerekirse tarih ya da salt ile bölünür.

DynamoDB topluluğunda yaygın olan **single-table design**, uygulamanın bütün varlıklarını tek bir tabloda, birleşik anahtarlarla tutarak ilişkili kayıtları tek sorguda okumayı hedefler. Etkilidir ama tasarımı okumak ve değiştirmek zorlaşır; yeni bir erişim örüntüsü çoğu zaman yeni bir index ya da verinin yeniden yazılması demektir.

Bu yaklaşımın gizli varsayımı, soruların önceden bilinmesi ve az değişmesidir. Analistlerin her gün yeni sorular sorduğu bir veri için NoSQL tek başına uygun değildir; bu yüzden NoSQL'de tutulan operasyonel veri genellikle analiz için bir veri ambarına ya da data lake'e de aktarılır.

## NoSQL'de transaction ve tutarlılık bugün

NoSQL'in "transaction yok" diye bilinmesi artık tam doğru değildir. MongoDB 4.0'dan beri çok belgeli ACID transaction destekler; DynamoDB birden çok kaydı kapsayan transaction API'si sunar; Cassandra tek bir partition içinde koşullu güncelleme için **lightweight transactions** (Paxos tabanlı) sağlar. Ancak bu özellikler bu sistemlerde genellikle daha yavaştır, belirli sınırlarla gelir ve tasarımın merkezine konmamalıdır. Çok kayıtlı tutarlılık uygulamanın merkezindeyse relational ya da distributed SQL bir veritabanı daha doğal bir seçimdir.

Tersi de geçerlidir: relational veritabanları NoSQL'in güçlü yanlarını almıştır. PostgreSQL JSONB ile document benzeri veri, pgvector ile vektör araması, eklentilerle time-series ve graph sorguları sunar. CockroachDB, YugabyteDB ve Spanner gibi **distributed SQL** veritabanları ise yatay ölçeklemeyi ACID ve SQL ile birleştirir. Bu yüzden bugün seçim çoğu zaman bir veri modeli ve erişim örüntüsü seçimidir, "SQL mi NoSQL mi" seçimi değil.

## Hangi aracı ne zaman?

| Durum | İlk akla gelmesi gereken | Neden? |
|---|---|---|
| Para, stok, rezervasyon; birden çok kaydın birlikte doğru olması | Relational (PostgreSQL, MySQL) | ACID, constraint'ler, join |
| Önbellek, oturum, sepet, sayaç, sıralama tablosu (leaderboard) | Key-value (Redis) | Bellek içi hız, hazır veri yapıları |
| Yönetilen, öngörülebilir gecikmeyle sınırsız ölçeklenen basit erişim | Key-value/document (DynamoDB) | Sunucu işletme yükü yok, anahtarla tek haneli milisaniye |
| Yapısı kayıttan kayda değişen, iç içe veri (katalog, menü, profil, içerik) | Document (MongoDB) ya da PostgreSQL JSONB | Esnek şema, tek okumayla bütün nesne |
| Çok yüksek yazma hacmi, zamana göre sıralı olay ve ölçüm, çok veri merkezli | Wide-column (Cassandra, ScyllaDB) ya da time-series (TimescaleDB, InfluxDB) | LSM-tree, lidersiz replication, partition içinde aralık okuma |
| Çok adımlı bağlantı soruları (dolandırıcılık, öneri, ağ analizi) | Graph (Neo4j, Neptune) | Bağlantıları doğrudan izleme |
| Metinle arama, ilgililik sıralaması | Search (Elasticsearch) | Inverted index |
| Embedding benzerlik araması | Vector (pgvector, Milvus, Pinecone) | Yaklaşık en yakın komşu index'leri |
| Milyonlarca satırı özetleyen analiz | Columnar veri ambarı (BigQuery, Snowflake), Trino | NoSQL analiz için tasarlanmamıştır |

Pratikte iyi bir varsayılan şudur: belirgin bir neden yoksa relational bir veritabanıyla başla, ölçtüğün bir sorun ortaya çıktığında o sorunu çözen özel veritabanını ekle. NoSQL'e erken geçmenin en sık bedeli, önceden düşünülmemiş bir soru geldiğinde verinin yeniden modellenmesi ve tutarlılığın uygulama kodunda elle sağlanmak zorunda kalınmasıdır.

## Artıları ve eksileri

| Tür | Artıları | Eksileri | Tipik kullanım |
|---|---|---|---|
| **Key-value** | En hızlı ve en basit, kolay yatay ölçekleme | Değerin içine göre sorgu yok, ilişki yok | Önbellek, oturum, sepet, sayaç |
| **Document** | Esnek şema, nesneyle doğal eşleşme, alanlara göre index | Belgeler arası ilişki zayıf, sınırsız büyüyen belgeler, şema disiplini uygulamaya kalır | Katalog, menü, içerik yönetimi, kullanıcı profili |
| **Wide-column** | Devasa yazma hacmi, çok veri merkezi, partition içinde sıralı okuma | Sorgu esnekliği düşük, query-first tasarım zorunlu, hot partition riski | Olay kayıtları, IoT, mesajlaşma geçmişi, konum |
| **Graph** | Çok adımlı bağlantı soruları, yol ve topluluk analizi | Toplu taramada avantaj yok, büyük grafikleri bölmek zor | Dolandırıcılık, öneri, bilgi grafiği, ağ yönetimi |
| **NoSQL genel** | Yatay ölçek, erişilebilirlik, belirli erişimde yüksek hız, esnek şema | Join ve çok kayıtlı transaction sınırlı, eventual consistency'yi uygulama yönetmeli, her aracın kendi dili | Bilinen ve dar erişim örüntüleri, çok büyük hacim |

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş | Bu sayfada |
|---|---|---|---|
| "NoSQL" ne demek? | Bazı kaynaklar SQL kullanmayan veritabanları olarak tanımlar | Çoğu güncel kaynak "not only SQL" olarak okur ve modelin relational olmamasını esas alır; bugün birçok NoSQL aracı SQL benzeri dil sunar | Relational olmayan veri modeli esas alındı |
| NoSQL ölçek için gerekli mi? | Erken dönem yazıları NoSQL'i büyük ölçeğin tek yolu olarak sunar | Kleppmann ve distributed SQL'in yükselişi, ölçeğin modelden bağımsız olduğunu, relational sistemlerin de yatay ölçeklenebildiğini gösterir | Seçim veri modeli ve erişim örüntüsüne göre yapılmalı |
| CAP'in kullanışlılığı | Ders kitapları sistemleri CP ya da AP diye sınıflar | Kleppmann ve Abadi, CAP'in yalnızca ağ bölünmesini konuştuğunu, normal zamandaki gecikme–tutarlılık takasının (PACELC) daha önemli olduğunu söyler | İkisi birlikte verildi, PACELC'e ağırlık verildi |
| Wide-column adı | Bazı kaynaklar Cassandra'yı "columnar" olarak anar | Columnar analitik depolarla karıştırılmaması gerektiği, Cassandra'nın partition tabanlı satır deposu olduğu vurgulanır | Ayrım açıkça yapıldı |
| MongoDB'yi ne zaman seçmeli? | Topluluk kaynakları esnek şemayı yeni projeler için güçlü bir neden sayar | Relational savunucuları çoğu verinin aslında ilişkisel olduğunu, JSONB'nin esnekliği relational içinde sunduğunu söyler | Değişken yapı belirgin değilse önce relational önerildi |
| Single-table design | DynamoDB uzmanları tek tabloyu performans için en iyi yol olarak önerir | Diğerleri okunabilirlik ve değişime açıklık için varlık başına tabloyu savunur | İki taraf da anlatıldı, takas belirtildi |

<!-- sim -->

## Python ile

Aşağıdaki kod sayfadaki dört sayısal örneği doğrular: quorum ayarlarına göre eski okuma olasılığı (formül ve Monte Carlo, zamana bağlı hali dahil), beş farklı partition key ile yük dağılımı, siparişler gömüldüğünde müşteri belgesinin büyümesi ve bir graph'ta adım adım ulaşılan hesap sayısı.

```python
import numpy as np
import pandas as pd
from math import comb
pd.set_option("display.width", 200)

# 1) Quorum: N kopya, yazma W kopyaya ulaşınca onaylanır, okuma R kopyaya sorar.
#    Yazmadan hemen sonra (diğer kopyalar henüz güncellenmeden) okuyunca eski veri görme olasılığı:
#    R kopyanın hepsi güncellenmemiş N - W kopyanın içinden seçilmişse okuma eski kalır.
def eski_okuma(N, W, R):
    return comb(N - W, R) / comb(N, R) if R <= N - W else 0.0

satirlar = []
for N, W, R in [(3, 1, 1), (3, 2, 1), (3, 1, 2), (3, 2, 2), (3, 3, 1), (5, 1, 1), (5, 2, 2), (5, 3, 3)]:
    satirlar.append({"N": N, "W": W, "R": R, "R+W>N": R + W > N,
                     "eski okuma olasılığı": round(eski_okuma(N, W, R), 3),
                     "yazma kaç çökmeye dayanır": N - W, "okuma kaç çökmeye dayanır": N - R})
print(pd.DataFrame(satirlar).to_string(index=False))

# Monte Carlo ile sına: N=3, W=1, R=1
rng = np.random.default_rng(1)
N, W, R, deneme = 3, 1, 1, 100_000
eski = 0
for _ in range(deneme):
    guncel = set(rng.choice(N, W, replace=False))      # yazmayı onaylayan kopyalar
    sorulan = set(rng.choice(N, R, replace=False))     # okumanın sorduğu kopyalar
    eski += len(guncel & sorulan) == 0
print("Monte Carlo N=3, W=1, R=1:", round(eski / deneme, 3))

# Zaman boyutu: diğer kopyalara yayılma süresi üstel dağılımlı, ortalama 50 ms.
# Yazmadan t ms sonra okuyan bir istemcinin eski veri görme olasılığı (W=1, R=1, N=3)
def eski_zaman(t, N=3, W=1, R=1, ort=50, n=200_000):
    gecikme = rng.exponential(ort, size=(n, N - W))     # güncellenmemiş kopyaların güncellenme anı
    guncel_mi = np.concatenate([np.ones((n, W), bool), gecikme <= t], axis=1)
    sec = np.argsort(rng.random((n, N)), axis=1)[:, :R]
    return round(float(1 - np.take_along_axis(guncel_mi, sec, axis=1).any(axis=1).mean()), 3)
for t in [0, 10, 50, 100, 200]:
    # formül: güncellenmemiş bir kopyaya sorma olasılığı (2/3) x o kopyanın henüz güncellenmemiş olma olasılığı e^(-t/50)
    print(f"yazmadan {t:>3} ms sonra: simülasyon {eski_zaman(t):.3f}, formül {2 / 3 * np.exp(-t / 50):.3f}")

# 2) Partition key seçimi: yemek siparişi uygulaması, 1 günde 120.000 sipariş, 12 partition
n_part, n_sip, n_rest = 12, 120_000, 2_000
pay = 1 / np.arange(1, n_rest + 1) ** 1.1               # birkaç zincir restoran siparişlerin büyük kısmını alır
restoran = rng.choice(n_rest, n_sip, p=pay / pay.sum())
saat = rng.choice(24, n_sip, p=(w := np.r_[np.full(11, 1), np.full(3, 8), np.full(5, 2), np.full(4, 9), [1]]) / w.sum())
siparis_no = np.arange(n_sip)
def h(x):                                                # basit hash: değeri partition'lara dağıt
    return (np.asarray(x, dtype=np.int64) * 2654435761 % 2**32) % n_part
secenekler = {
    "sipariş no": h(siparis_no),
    "restoran no": h(restoran),
    "restoran no + salt (0-7)": h(restoran * 8 + rng.integers(0, 8, n_sip)),   # write sharding
    "sipariş saati": saat % n_part,                     # 24 saat -> 12 partition: iki saat aynı partition'a
    "tarih (tek gün)": np.zeros(n_sip, int),            # bütün gün aynı anahtar
}
print("En büyük restoranın sipariş payı:", round(float((restoran == 0).mean()), 3))
yuk = pd.DataFrame({k: np.bincount(v, minlength=n_part) for k, v in secenekler.items()})
tepe = saat == np.bincount(saat).argmax()               # en yoğun saatteki siparişler
yuk_tepe = pd.DataFrame({k: np.bincount(v[tepe], minlength=n_part) for k, v in secenekler.items()})
ozet = pd.DataFrame({"gün boyu: en yoğun / ortalama": (yuk.max() / yuk.mean()).round(2),
                     "en yoğun saatte: en yoğun / ortalama": (yuk_tepe.max() / yuk_tepe.mean()).round(2)})
print(ozet)

# 3) Document modeling: siparişin kalemleri içine gömülü (embedding) mi, ayrı koleksiyonda (referencing) mı?
#    Bir müşteri belgesine bütün siparişleri gömülürse belge sınırsız büyür.
kalem_bayt, siparis_bayt = 180, 400
for yil_siparis in [50, 500, 5000]:
    boyut = yil_siparis * (siparis_bayt + 3 * kalem_bayt)
    print(f"Yılda {yil_siparis} sipariş, 3'er kalem: müşteri belgesi {boyut / 1024:.0f} KB, 5 yılda {5 * boyut / 1024**2:.2f} MB")

# 4) Graph sorgusu: "bu hesapla aynı cihazı ya da telefonu paylaşan hesaplar ve onların paylaştıkları"
#    Ortalama derece d olan bir ağda k adımda ulaşılan düğüm sayısı yaklaşık d^k büyür.
G = {}
n_hesap, d = 20_000, 4
kenar = rng.integers(0, n_hesap, size=(n_hesap * d // 2, 2))
for a, b in kenar:
    if a != b:
        G.setdefault(a, set()).add(b); G.setdefault(b, set()).add(a)
def komsular(bas, k):
    gorulen, sinir = {bas}, {bas}
    sayilar = []
    for _ in range(k):
        sinir = {y for x in sinir for y in G.get(x, ())} - gorulen
        gorulen |= sinir
        sayilar.append(len(sinir))
    return sayilar
ornek = [komsular(int(s), 4) for s in rng.choice(n_hesap, 200, replace=False)]
print("Adım başına yeni ulaşılan hesap (200 başlangıcın ortalaması):", np.mean(ornek, axis=0).round(1))
```

Çıktı:

```
 N  W  R  R+W>N  eski okuma olasılığı  yazma kaç çökmeye dayanır  okuma kaç çökmeye dayanır
 3  1  1  False                 0.667                          2                          2
 3  2  1  False                 0.333                          1                          2
 3  1  2  False                 0.333                          2                          1
 3  2  2   True                 0.000                          1                          1
 3  3  1   True                 0.000                          0                          2
 5  1  1  False                 0.800                          4                          4
 5  2  2  False                 0.300                          3                          3
 5  3  3   True                 0.000                          2                          2
Monte Carlo N=3, W=1, R=1: 0.666
yazmadan   0 ms sonra: simülasyon 0.666, formül 0.667
yazmadan  10 ms sonra: simülasyon 0.545, formül 0.546
yazmadan  50 ms sonra: simülasyon 0.244, formül 0.245
yazmadan 100 ms sonra: simülasyon 0.091, formül 0.090
yazmadan 200 ms sonra: simülasyon 0.012, formül 0.012
En büyük restoranın sipariş payı: 0.17
                          gün boyu: en yoğun / ortalama  en yoğun saatte: en yoğun / ortalama
sipariş no                                         1.00                                  1.07
restoran no                                        2.40                                  2.36
restoran no + salt (0-7)                           1.23                                  1.25
sipariş saati                                      1.47                                 12.00
tarih (tek gün)                                   12.00                                 12.00
Yılda 50 sipariş, 3'er kalem: müşteri belgesi 46 KB, 5 yılda 0.22 MB
Yılda 500 sipariş, 3'er kalem: müşteri belgesi 459 KB, 5 yılda 2.24 MB
Yılda 5000 sipariş, 3'er kalem: müşteri belgesi 4590 KB, 5 yılda 22.41 MB
Adım başına yeni ulaşılan hesap (200 başlangıcın ortalaması): [  4.   16.2  64.7 254.3]
```

Çıktıyı nasıl okumalı? İlk tablo quorum bölümündeki tablonun kaynağıdır; Monte Carlo sonucu (0,666) formülün verdiği 0,667 ile uyuşur ve zamana bağlı satırlarda simülasyon ile $\frac{2}{3}e^{-t/50}$ formülü üçüncü basamağa kadar örtüşür. Partition tablosunda sipariş saati satırının iki sütunu arasındaki fark (1,47'ye karşı 12,00) dikkat çekicidir: aynı key, ölçüm penceresine göre masum ya da felaket görünür. Belge boyutu satırları embedding kararının sınırlarını, son satır ise graph'ta her adımda ulaşılan hesap sayısının yaklaşık dört katına çıktığını gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Hot partition | Bir sunucu sürekli dolu, diğerleri boş; yoğun saatlerde zaman aşımı | Partition key'i yeniden seç (yüksek çeşitlilikte ve eşit dağılan bir alan), büyük anahtarlara salt ekle, zaman tabanlı key'lerde zamanı kovalara böl |
| Sınırsız büyüyen belge ya da partition | Yazmalar yavaşlıyor, belge boyutu sınırına çarpılıyor | Sınırsız listeleri ayrı belgeye/tabloya taşı (referencing), partition key'e tarih ekleyerek parçala |
| Önceden düşünülmemiş bir soru | Sorgu bütün veriyi tarıyor, saatler sürüyor | Yeni erişim örüntüsü için yeni tablo ya da ikincil index kur; analiz soruları için veriyi bir veri ambarına aktar |
| Eventual consistency sürprizleri | Kullanıcı yazdığını hemen göremiyor, sayaçlar tutmuyor | Kritik okumalarda quorum ya da güçlü tutarlılık seviyesi, read-your-writes için okumayı lider kopyaya yönlendirme |
| Denormalize kopyaların ayrışması | Aynı restoranın adı iki tabloda farklı | Kopyaları tek bir yerden, olay akışıyla (CDC, mesaj kuyruğu) güncelle; asıl kayıt sistemini belirle |
| Şemasız veride dağınıklık | Aynı alan farklı belgelerde farklı ad ve türde | Belge doğrulama kuralları, uygulama katmanında şema (ör. veri sınıfları), sürüm alanı |
| Para ve stok için NoSQL | Çift satış, kayıp güncelleme | Bu veriyi relational/distributed SQL veritabanına taşı ya da NoSQL'in transaction özelliklerini bilinçli kullan |
| Çok fazla veritabanı | Her ekip farklı araç; işletme ve izleme yükü | Önce PostgreSQL'in JSONB, tam metin arama ve pgvector gibi özellikleriyle başla; ayrı araç ölçülen ihtiyaçla gelsin |
| Bellek içi veritabanında veri kaybı | Redis yeniden başlayınca sepetler kayboldu | Kalıcılık ayarı (snapshot ve append-only log), replica, ya da yalnızca kaybı tolere edilebilen veri için kullanma |

## Kendini sına

<details><summary>1. Bir haber sitesinde her makale farklı alanlar taşıyor (bazılarında video, bazılarında galeri, bazılarında anket) ve makale sayfası tek okumayla açılmalı. Hangi model uygun ve neye dikkat edilmeli?</summary>

Document modeli: her makale kendi yapısıyla tek bir belgedir ve tek okumayla gelir. Dikkat edilmesi gereken, sınırsız büyüyebilen yorumları makale belgesine gömmemektir; yorumlar ayrı bir koleksiyonda, makale kimliğiyle tutulmalıdır. PostgreSQL'in JSONB sütunu da aynı esnekliği relational bir tablonun içinde sağlar.
</details>

<details><summary>2. N = 3 kopyalı bir Cassandra kümesinde W = 1, R = 1 kullanılıyor. Bir kullanıcı profil fotoğrafını değiştirip hemen sayfayı yeniliyor. Ne görebilir? Hangi ayar bunu önler ve bedeli nedir?</summary>

Okuma, yazmayı onaylamamış iki kopyadan birine giderse eski fotoğrafı görür; yazmadan hemen sonra bu olasılık 2/3'tür. W = 2, R = 2 (quorum) ile R + W > N olur ve okuma her zaman en son yazmayı görür. Bedeli, her işlemin iki kopyayı beklemesi (daha yüksek gecikme) ve iki sunucu çöktüğünde hem okuma hem yazmanın durmasıdır; W = 1, R = 1'de iki çökmeye dayanılır.
</details>

<details><summary>3. Bir IoT sisteminde sensör ölçümleri için partition key olarak "tarih" seçilmiş. Sorun nedir ve nasıl düzeltilir?</summary>

O günün bütün yazmaları tek bir partition'a gider (hot partition); diğer sunucular boş kalır ve sistemin yazma kapasitesi tek bir sunucuyla sınırlanır. Partition key (sensör_id, tarih) yapılır: yük sensörlere dağılır ve "bir sensörün bugünkü ölçümleri" sorusu yine tek partition'da cevaplanır. Bütün sensörleri birlikte tarayan sorular için veri ayrıca analitik bir depoya aktarılır.
</details>

<details><summary>4. Neden wide-column veritabanında aynı veriyi iki farklı tabloya yazmak normal karşılanır, relational modelde ise kaçınılır?</summary>

Wide-column veritabanında join yoktur ve verimli okuma ancak partition key ile mümkündür; veriye iki farklı yoldan (örneğin kuryeye göre ve bölgeye göre) erişilecekse her yol için ayrı bir tablo gerekir. Tekrarın bedeli (depolama, kopyaları güncel tutma) okuma hızı için ödenir. Relational modelde ise join ve index'ler aynı veriye farklı yollardan erişmeyi sağladığı için tekrar gereksizdir ve anomalilere yol açar.
</details>

<details><summary>5. "Aralarında en fazla 3 adım olan şüpheli hesapları bul" sorusu relational veritabanında neden zorlaşır?</summary>

Her adım bağlantı tablosunun kendisiyle bir join'idir ve ulaşılan hesap sayısı her adımda ortalama derece kadar katlanır (örnekte 4, 16, 65, 257). Adım sayısı değişken olduğunda sorgu özyinelemeli (recursive) yazılmak zorundadır ve büyük tablolarda maliyetli olur. Graph veritabanı her düğümün komşularını doğrudan tuttuğu için yalnızca ulaşılan düğümler kadar iş yapar.
</details>

<details><summary>6. Bir startup "ölçeklenebilir olsun" diye ilk günden bütün verisini bir NoSQL veritabanına koymak istiyor. Ne önerirsiniz?</summary>

Önce erişim örüntülerine ve tutarlılık ihtiyacına bakmayı. Ödeme ve sipariş gibi tutarlılığın kritik olduğu veri ve henüz belirsiz olan sorular için relational bir veritabanı (çoğu zaman PostgreSQL) daha güvenli bir başlangıçtır ve tek sunucu çoğu uygulamaya sanıldığından uzun süre yeter. Belirli bir ihtiyaç ölçüldüğünde (önbellek için Redis, yüksek hacimli olaylar için Cassandra, arama için Elasticsearch) uygun araç eklenir.
</details>

<details><summary>7. DynamoDB'de bir kaydın boyutu 400 KB ile sınırlı. Bir müşterinin bütün siparişlerini müşteri kaydına gömmek neden kötü bir fikirdir?</summary>

Sipariş sayısı sınırsız büyür; örnekteki varsayımlarla yılda 500 sipariş veren bir müşterinin kaydı ilk yıl içinde 400 KB'ı aşar. Sınıra gelmeden önce de her yeni sipariş büyük bir kaydın yeniden yazılması demektir ve okuma maliyeti artar. Siparişler ayrı kayıtlar olarak, müşteri kimliğini partition key ve sipariş zamanını sıralama anahtarı olarak kullanan bir düzende tutulmalıdır.
</details>

## Kaynaklar

- F. Chang ve ark., "Bigtable: A Distributed Storage System for Structured Data", OSDI 2006.
- G. DeCandia ve ark., "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007.
- M. Kleppmann, *Designing Data-Intensive Applications*, Bölüm 2 (veri modelleri), 3 (depolama), 5 (replication) ve 6 (partitioning).
- P. J. Sadalage, M. Fowler, *NoSQL Distilled*.
- E. Brewer, "CAP Twelve Years Later: How the Rules Have Changed", IEEE Computer, 2012; D. Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design", IEEE Computer, 2012.
- Apache Cassandra, MongoDB, Amazon DynamoDB, Redis ve Neo4j belgeleri (veri modeli, tutarlılık seviyeleri, boyut sınırları).

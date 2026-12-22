## Bu konu neden var?

Bir online market uygulamasının siparişleri bir PostgreSQL veritabanında, ödemeleri bir ödeme sağlayıcısının API'sinde, uygulama içi tıklamaları bir olay akışında, kampanya listeleri de pazarlama ekibinin tablolarında durur. "Hangi kampanya hangi semtte sepet tutarını artırdı?" sorusunu cevaplamak için bu verilerin bir araya getirilmesi, temizlenmesi, birbirine bağlanması ve analize uygun bir biçime sokulması gerekir. Bunu her gün elle yapmak mümkün değildir. **Data pipeline (veri hattı)**, veriyi kaynaklarından alıp dönüştürerek hedef sisteme taşıyan ve bunu düzenli, otomatik ve tekrarlanabilir biçimde yapan süreçtir.

Bir pipeline'ın üç temel adımı vardır. **Extract (çekme)** veriyi kaynaktan okur. **Transform (dönüştürme)** veriyi temizler, birleştirir, hesaplar ve hedefin istediği biçime sokar. **Load (yükleme)** veriyi hedef sisteme, genellikle bir veri ambarına ya da veri gölüne yazar. Bu sayfa bu adımların hangi sırayla yapıldığını (ETL ve ELT), ne sıklıkla çalıştığını (batch ve streaming), her çalışmada ne kadar veri taşındığını (full ve incremental load) ve bir pipeline'ı güvenilir kılan desenleri (idempotency, geç gelen veri, yeniden deneme) anlatır, sonra araçları ve ne zaman hangisinin seçileceğini karşılaştırır.

```mermaid
flowchart LR
    S1["Sipariş veritabanı"] --> E["Extract"]
    S2["Ödeme API'si"] --> E
    S3["Tıklama olayları"] --> E
    E --> T["Transform: temizle, birleştir, hesapla"]
    T --> Lo["Load"]
    Lo --> D["Veri ambarı / veri gölü"]
    D --> R["Raporlar, dashboard'lar, ML modelleri"]
```

**Kısaca:** data pipeline veriyi kaynaklardan çekip dönüştürerek hedef sisteme düzenli ve otomatik olarak taşıyan süreçtir; temel adımları extract, transform ve load'dur.

## ETL ve ELT: dönüştürme nerede yapılır?

**ETL (extract, transform, load)**, veriyi kaynaktan çekip hedefe yazmadan önce ayrı bir sunucuda ya da araçta dönüştürmektir; hedefe yalnızca temizlenmiş ve hazır veri ulaşır. **ELT (extract, load, transform)** ise ham veriyi önce olduğu gibi hedefe yükleyip dönüştürmeyi hedef sistemin içinde, genellikle SQL ile yapmaktır.

ETL, veri ambarlarının pahalı ve kapasitesinin sınırlı olduğu dönemin yaklaşımıdır: ambarın değerli işlemci gücünü ham veriyle harcamamak için dönüştürme önceden, Informatica, SSIS ya da Talend gibi ayrı ETL sunucularında yapılırdı. Bulut veri ambarları ve veri gölleri depolamayı ucuzlatıp hesaplamayı depolamadan ayırınca denge değişti. Sütun tabanlı bir ambar büyük dönüşümleri ETL sunucusundan çok daha hızlı yapabilir, ham veriyi saklamak da ucuzdur. Bu yüzden modern veri yığınlarında ELT yaygınlaştı ve dönüştürme adımı dbt gibi araçlarla, ambarın içinde SQL modelleri olarak yazılmaya başlandı.

| Özellik | ETL | ELT |
|---|---|---|
| Dönüştürme nerede? | Hedeften önce, ayrı bir araçta | Hedefin içinde, SQL ile |
| Hedefe ne yüklenir? | Yalnızca temizlenmiş veri | Ham veri, sonra dönüştürülmüş tablolar |
| Ham veri saklanır mı? | Genellikle hayır | Evet; dönüşüm yeniden çalıştırılabilir |
| Güçlü yanı | Hassas veri hedefe hiç ulaşmadan maskelenebilir; hedefin yükü az | Esnek, hızlı, dönüşümler değiştirilip baştan çalıştırılabilir |
| Zayıf yanı | Dönüşüm mantığı değişince veriyi yeniden çekmek gerekir; ayrı sunucu bakımı | Ham ve hassas veri hedefte durur; ambar maliyeti artabilir |
| Tipik araçlar | Informatica, SSIS, Talend, Oracle Data Integrator | Fivetran veya Airbyte ile yükleme, dbt ile dönüştürme |

İki yaklaşım arasında net bir çizgi yoktur. Pratikte çoğu pipeline hafif bir ön işlemle (kişisel verilerin maskelenmesi, biçim düzeltmeleri) veriyi yükleyip asıl dönüşümleri hedefte yapar; buna bazen ETLT denir. **Reverse ETL** ise ters yöndeki akıştır: ambarda hesaplanan müşteri skorları ya da segmentler CRM ve pazarlama araçlarına geri gönderilir.

**Kısaca:** ETL veriyi hedefe yazmadan önce ayrı bir araçta dönüştürür, ELT ham veriyi yükleyip hedefin içinde dönüştürür. Bulut ambarlarının ucuz depolaması ve güçlü hesaplaması ELT'yi yaygınlaştırdı; hassas verinin hedefe hiç ulaşmaması gerektiğinde ETL hâlâ tercih edilir.

## Batch ve streaming: ne sıklıkla?

**Batch processing (toplu işleme)**, veriyi belirli aralıklarla, örneğin her gece ya da her saat, birikmiş bir yığın olarak işlemektir. **Stream processing (akış işleme)** ise her olayı geldiği anda ya da saniyeler içinde işlemektir. İkisinin arasında **micro-batch** vardır: veri birkaç saniye ya da dakikalık küçük yığınlar halinde işlenir.

Seçimin anahtarı **veri tazeliği (data freshness)**, yani bir sorguyu çalıştırdığımızda en yeni verinin ne kadar eski olduğudur. Her $\Delta$ dakikada bir çalışan ve işlemesi $p$ dakika süren bir batch iş düşünelim. Bir sorgu iki çalışma arasında rastgele bir anda gelirse, gördüğü verinin yaşı ortalama olarak aralığın yarısı artı işlem süresi, en kötü durumda ise aralığın tamamı artı işlem süresidir:

$$
\bar{a} \approx \frac{\Delta}{2} + p, \qquad a_{\max} \approx \Delta + p
$$

Terimler:
- $\Delta$: iki çalışma arasındaki süre (zamanlama aralığı).
- $p$: bir çalışmanın işlem süresi.
- $\bar{a}$: verinin ortalama yaşı; sorgunun iki çalışma arasında düzgün dağılmış bir anda geldiği varsayılır.
- $a_{\max}$: verinin en kötü durumdaki yaşı, bir çalışma başlamadan hemen önceki an.

| Çalışma sıklığı | $\Delta$ | $p$ | Ortalama yaş | En kötü yaş |
|---|---|---|---|---|
| Günlük | 1440 dk | 60 dk | 780 dk (13 saat) | 1500 dk (25 saat) |
| Saatlik | 60 dk | 10 dk | 40 dk | 70 dk |
| 15 dakikada bir | 15 dk | 5 dk | 12,5 dk | 20 dk |
| Streaming | yok | saniyeler | saniyeler | saniyeler |

Tazelik bedelsiz değildir. Streaming sistemler sürekli çalışır, sıralama dışı gelen olayları, tekrar eden mesajları ve durum (state) yönetimini ele almak zorundadır; kurulmaları, izlenmeleri ve hata ayıklamaları batch işlere göre çok daha zordur. Bu yüzden doğru soru "ne kadar hızlı olabilir?" değil, "bu veriye dayanan karar ne kadar hızlı verilmeli?" sorusudur. Aylık kampanya raporu için günlük batch yeterlidir; kart dolandırıcılığını işlem anında yakalamak ya da teslimat kuryesinin konumunu canlı göstermek streaming gerektirir.

**Kısaca:** batch veriyi aralıklarla toplu, streaming geldiği anda işler. Batch bir işte verinin ortalama yaşı yaklaşık aralığın yarısı artı işlem süresidir; streaming tazeliği saniyelere indirir ama çok daha karmaşık ve pahalıdır, bu yüzden kararın gerektirdiği hız seçimi belirler.

## Full load ve incremental load: ne kadar veri taşınır?

**Full load (tam yükleme)**, her çalışmada kaynak tablonun tamamını yeniden kopyalamaktır. **Incremental load (artımlı yükleme)** yalnızca son çalışmadan beri yeni eklenen ya da değişen satırları kopyalamaktır. Full load basittir ve her zaman doğrudur, ama tablo büyüdükçe pahalılaşır. Kaynak tablo $N$ satırsa ve günde satırların $c$ kadarı değişiyorsa, iki yaklaşımın günlük taşıdığı satır sayısı ve kazanç oranı şöyledir:

$$
V_{\text{full}} = N, \qquad V_{\text{inc}} = c\,N, \qquad \frac{V_{\text{full}}}{V_{\text{inc}}} = \frac{1}{c}
$$

Terimler:
- $N$: kaynak tablonun satır sayısı.
- $c$: bir günde eklenen ya da değişen satırların oranı.
- $V_{\text{full}}$, $V_{\text{inc}}$: iki yaklaşımın bir çalışmada taşıdığı satır sayısı.

**Çözümlü örnek.** Online marketin sipariş tablosunda 200 milyon satır var ve günde satırların %0,5'i yeni ya da güncellenmiş.

| Strateji | Günlük taşınan satır | 30 günde taşınan satır |
|---|---|---|
| Full load | 200.000.000 | 6.000.000.000 |
| Incremental load | 1.000.000 | 30.000.000 |

Incremental load 200 kat daha az veri taşır. Bunun için değişen satırları tanımanın bir yolu gerekir. En yaygın yol bir **high-water mark** kullanmaktır: tabloda her değişiklikte güncellenen bir `updated_at` sütunu varsa, pipeline son çalışmada gördüğü en büyük değeri saklar ve bir sonraki çalışmada yalnızca ondan büyük olanları çeker. Bu yöntemin iki zayıf noktası vardır. Kaynakta fiziksel olarak silinen satırlar artık sorgulanamadığı için fark edilmez; çözüm silmeyi bir bayrakla işaretlemek (soft delete) ya da veritabanının değişiklik günlüğünü okuyan **Change Data Capture (CDC)** kullanmaktır. İkincisi, `updated_at` sütunu her değişiklikte güvenilir biçimde güncellenmiyorsa değişiklikler sessizce kaçar.

**Kısaca:** full load basit ama pahalıdır, incremental load değişen satır oranının tersi kadar ($1/c$) daha az taşır. Incremental load değişiklikleri bir high-water mark ya da CDC ile tanır; silinen satırlar ve güvenilmez zaman damgaları en sık hata kaynağıdır.

## Idempotency: aynı iş iki kez çalışırsa ne olur?

Pipeline'lar hata verir, yeniden denenir ve geçmiş günler için yeniden çalıştırılır (backfill). Bu yüzden en önemli tasarım ilkesi **idempotency**'dir: bir işin bir kez ya da birçok kez çalışması aynı sonucu vermelidir. Matematiksel olarak hedef tabloya uygulanan $f$ işlemi için $f(f(T)) = f(T)$ olmalıdır.

Sonucu belirleyen, verinin hedefe nasıl yazıldığıdır. **Append** yeni satırları tablonun sonuna ekler. **Upsert** (SQL'de MERGE) her satırı bir anahtara göre arar; varsa günceller, yoksa ekler. **Partition overwrite** hedef tablonun ilgili bölümünü (örneğin o günün verisini) silip yeniden yazar.

**Çözümlü örnek.** Hedef tabloda 20 Aralık'a ait üç sipariş var (tutarları 100, 250 ve 80). 21 Aralık yüklemesi üç satır getiriyor: 3 numaralı siparişin tutarı 90'a güncellenmiş, 4 ve 5 numaralı siparişler yeni (40 ve 300). Doğru sonuç beş siparişten ve 780 toplam tutardan oluşmalıdır. Yükleme yanlışlıkla iki kez çalışırsa:

| Yazma biçimi | 1. çalışmadan sonra satır | 2. çalışmadan sonra satır | Tekrar eden kimlik | Toplam tutar | Idempotent mi? |
|---|---|---|---|---|---|
| Append | 6 | 9 | 4 | 1290 | Hayır |
| Upsert (MERGE) | 5 | 5 | 0 | 780 | Evet, ve doğru |
| Partition overwrite | 6 | 6 | 1 | 860 | Evet, ama güncellemeyi yakalamaz |

Append her tekrarda veriyi çoğaltır; toplam tutar 780 yerine 1290 olur. Upsert hem idempotenttir hem de güncellenen siparişi doğru işler. Partition overwrite idempotenttir, çünkü aynı günün bölümünü her seferinde silip yeniden yazar; ama 3 numaralı sipariş hem 20 hem 21 Aralık bölümünde kaldığı için bir tekrar oluşur. Bu yüzden partition overwrite, satırların değişmediği olay verilerinde (tıklamalar, loglar), upsert ise güncellenen kayıtlarda (siparişler, müşteriler) doğru seçimdir.

**Kısaca:** idempotent bir iş kaç kez çalışırsa çalışsın aynı sonucu verir. Append idempotent değildir; upsert anahtara göre güncellediği için güncellenen kayıtlarda, partition overwrite bölümü yeniden yazdığı için değişmeyen olay verilerinde güvenli seçimdir.

## Geç gelen veri: event time ve processing time

Bir olayın iki zamanı vardır. **Event time (olay zamanı)** olayın gerçekte olduğu andır, örneğin müşterinin ödeme butonuna bastığı saniye. **Processing time (işlenme zamanı)** ya da ingestion time, olayın pipeline'a ulaştığı andır. Mobil uygulamalar internet yokken olayları biriktirip sonra gönderdiği, kaynak sistemler gecikmeli aktardığı için ikisi arasında saatlerce fark olabilir.

Günlük raporu olay zamanına göre hazırlayan bir iş, 21 Aralık gece yarısı çalıştığında 21 Aralık'a ait ama henüz ulaşmamış olayları kaçırır. Bunun yaygın çözümü bir **geri bakış penceresi (lookback window)** kullanmaktır: her çalışma son $L$ saatin verisini yeniden tarar ve idempotent biçimde yeniden yazar. Gecikmeler ortalaması $\mu$ olan bir üstel dağılıma uyuyorsa, gecikmesi pencereden uzun olduğu için kaçan olayların oranı:

$$
P(\text{kaçar}) = P(D > L) = e^{-L/\mu}
$$

Terimler:
- $D$: bir olayın gecikmesi, olay zamanı ile işlenme zamanı arasındaki fark.
- $\mu$: ortalama gecikme.
- $L$: geri bakış penceresinin uzunluğu.

| Geri bakış penceresi, $L$ | Teorik kaçan oran ($\mu = 6$ saat) | Benzetimde ölçülen |
|---|---|---|
| 6 saat | %36,8 | %36,9 |
| 12 saat | %13,5 | %13,6 |
| 24 saat | %1,8 | %1,9 |
| 48 saat | %0,03 | %0,03 |

Pencereyi uzatmak kaçan veriyi üstel olarak azaltır ama her çalışmada daha fazla veriyi yeniden işlemek demektir. Gerçek gecikmeler çoğu zaman üstel dağılımdan daha uzun kuyrukludur; bu yüzden pencereyi gecikmelerin gerçek dağılımına bakarak seçmek gerekir. Diğer bir yol, incremental çekmeyi olay zamanına değil, verinin hedefe ulaştığı zamana (ingestion time) göre yapmaktır; böylece hiçbir olay kaçmaz ama geçmiş günlere ait raporlar sonradan değişebilir. Streaming sistemlerde aynı sorun **watermark** kavramıyla ele alınır: watermark, sistemin "bu zamandan önceki olayların hepsi geldi" diye kabul ettiği andır.

**Kısaca:** olayların gerçekleştiği zaman ile pipeline'a ulaştığı zaman farklıdır. Olay zamanına göre çeken işler geç gelen veriyi kaçırır; son $L$ saati yeniden tarayan bir geri bakış penceresi kaçan oranı $e^{-L/\mu}$'ye indirir.

## Pipeline'ın güvenilirliği

Bir pipeline genellikle birbirine bağlı birçok adımdan oluşur: çekme, doğrulama, dönüştürme, yükleme, rapor tablolarını yenileme. Her adım bağımsız olarak $s$ olasılıkla başarılıysa $k$ adımlı bir pipeline'ın tamamının başarılı olma olasılığı $s^k$'dır. Her adım bir kez yeniden denenebiliyorsa bir adımın başarısız olması için iki kez üst üste başarısız olması gerekir ve olasılık $(1-(1-s)^2)^k$'ya çıkar.

| Adım sayısı, $k$ | Yeniden denemesiz ($s = 0{,}99$) | Adım başına 1 yeniden deneme |
|---|---|---|
| 5 | 0,9510 | 0,9995 |
| 20 | 0,8179 | 0,9980 |
| 50 | 0,6050 | 0,9950 |

50 adımlı bir pipeline yeniden deneme olmadan günlerin yaklaşık %40'ında bir yerde kırılır; tek bir yeniden deneme bunu iki yüz günde bire indirir. Ama yeniden deneme ancak adımlar idempotentse güvenlidir; aksi halde her deneme veriyi bozar. Adımların sırasını, bağımlılıklarını, zamanlamasını ve yeniden denemelerini yöneten araçlara **orchestrator** denir; Airflow bunların en yaygınıdır ve adımları bir **DAG (directed acyclic graph)**, yani döngüsü olmayan yönlü bir bağımlılık grafiği olarak tanımlar. Veriyi her adımdan sonra doğrulamak (satır sayısı beklenen aralıkta mı, anahtar sütunlarda boş değer var mı) hatanın sessizce raporlara ulaşmasını önler.

**Kısaca:** adım sayısı arttıkça pipeline'ın kırılma olasılığı hızla artar; idempotent adımlar ve otomatik yeniden deneme bu olasılığı büyük ölçüde düşürür. Orchestrator'lar adımları bir DAG olarak yönetir, veri doğrulamaları hataların raporlara sızmasını önler.

## Araçlar ve farkları

Pipeline'ın her katmanı için farklı araçlar vardır. Aşağıdaki tablo yaygın olanları ne işe yaradıklarına göre gruplar:

| Katman | Araçlar | Ne yapar? | Güçlü yanı | Zayıf yanı |
|---|---|---|---|---|
| Ingestion (yükleme) | Fivetran, Airbyte, Debezium | Kaynaklardan veriyi hedefe taşır; Debezium CDC ile değişiklikleri okur | Hazır connector'lar, kod yazmadan yükleme | Fivetran satır başına ücretli; özel kaynaklar için sınırlı |
| Dönüştürme (SQL) | dbt | Ambarın içindeki SQL dönüşümlerini model, test ve doküman olarak düzenler | Sürüm kontrolü, test, bağımlılık grafiği; ELT'nin standardı | Yalnızca SQL; dönüşümü ambar çalıştırır |
| Dönüştürme (dağıtık) | Apache Spark, Databricks | Büyük veriyi birçok makinede dönüştürür; Python ve SQL | Çok büyük hacim, karmaşık mantık, ML ile birlikte | Küme yönetimi ve maliyet |
| Orchestration | Apache Airflow, Dagster, Prefect | Adımların sırasını, zamanlamasını ve yeniden denemesini yönetir | Bağımlılık yönetimi, izleme, backfill | Kendisi veri işlemez; kurulum ve bakım ister |
| Streaming | Apache Kafka, Apache Flink, Spark Structured Streaming | Kafka olayları taşır ve saklar, Flink ve Spark onları sürekli işler | Saniyeler düzeyinde tazelik, yüksek hacim | Karmaşık; durum yönetimi, sıralama ve tekrar sorunları |
| Klasik ETL | Informatica, SSIS, Talend, Oracle Data Integrator | Görsel arayüzle ETL akışları kurar | Kurumsal ortamlarda olgun, görsel tasarım | Lisans maliyeti, sürüm kontrolüne uygunluk zayıf, ELT'ye göre esneksiz |
| Bulut yönetimli | AWS Glue, Azure Data Factory, Google Dataflow | Bulut sağlayıcısının hazır pipeline hizmetleri | Sunucu yönetimi yok, bulut servisleriyle entegre | Sağlayıcıya bağımlılık; maliyet öngörüsü zor |

Bu araçlar birbirinin rakibi değil, çoğu zaman tamamlayıcısıdır. Modern bir ELT yığınında Airbyte veriyi ambara yükler, dbt ambarın içinde dönüştürür ve Airflow ikisini sırayla çalıştırır. Gerçek zamanlı bir kolda Debezium veritabanı değişikliklerini Kafka'ya yazar, Flink onları işler. Bu sayfadaki desenler (idempotency, incremental load, geri bakış penceresi) hangi araç kullanılırsa kullanılsın geçerlidir.

**Kısaca:** ingestion, dönüştürme, orchestration ve streaming için ayrı araçlar vardır ve genellikle birlikte kullanılırlar. Klasik ETL araçları görsel ve olgundur, modern ELT yığını (Airbyte veya Fivetran, dbt, Airflow) esnek ve sürüm kontrolüne uygundur.

## Hangisi ne zaman?

| Durum | Seçim | Neden? |
|---|---|---|
| Bulut veri ambarı var, dönüşümler sık değişiyor | ELT (dbt ile) | Ham veri saklanır, dönüşüm değiştirilip baştan çalıştırılabilir |
| Kişisel ya da hassas veri hedefe ham olarak ulaşmamalı | ETL ya da yükleme öncesi maskeleme (ETLT) | Veri hedefe ulaşmadan dönüştürülür |
| Günlük ya da haftalık raporlar | Batch | Basit, ucuz, hatası kolay ayıklanır |
| İşlem anında karar (dolandırıcılık, canlı takip) | Streaming | Saniyeler düzeyinde tazelik gerekir |
| Küçük tablolar (birkaç milyon satıra kadar) | Full load | Basit ve her zaman doğru; maliyet önemsiz |
| Büyük ve az değişen tablolar | Incremental load ya da CDC | Taşınan veri $1/c$ kat azalır |
| Güncellenen kayıtlar (siparişler, müşteriler) | Upsert (MERGE) | Idempotent ve güncellemeleri doğru işler |
| Değişmeyen olay verisi (tıklama, log) | Partition overwrite | Idempotent ve basit |

**Kısaca:** ELT esneklik, ETL hassas veri kontrolü, batch basitlik, streaming tazelik için seçilir; küçük tablolarda full load, büyüklerde incremental load, güncellenen kayıtlarda upsert, olay verisinde partition overwrite doğru varsayılanlardır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| ETL öldü mü? | Modern veri yığını yazıları ETL'nin yerini ELT'nin aldığını söyler; Kimball geleneği ve düzenlemeye tabi sektörlerdeki uygulamalar hassas verinin hedefe ham ulaşmaması için dönüşümün önce yapılması gerektiğini vurgular. | Varsayılan olarak ELT, hassas alanlar için yükleme öncesi maskeleme kullanın. |
| Batch mi, streaming mi? | Kreps (2014, Kappa mimarisi) her şeyin bir akış olarak işlenebileceğini savunur; Marz (Lambda mimarisi) batch ve streaming kollarını birlikte önerir; birçok uygulayıcı streaming'in çoğu iş için gereksiz karmaşıklık getirdiğini söyler. | Tazelik ihtiyacını karardan türetin; ancak gerçekten gerekiyorsa streaming kurun. |
| Exactly-once | Kafka ve Flink belgeleri exactly-once işleme garantisi sunar; Kleppmann gibi kaynaklar uçtan uca exactly-once'ın ancak hedef yazmaları da idempotent ya da işlemsel olduğunda gerçek olduğunu vurgular. | Garantiye güvenmek yerine hedef yazmaları idempotent tasarlayın. |
| Full load ne zaman yeterli? | Bazı rehberler her zaman incremental load önerir; diğerleri küçük tablolarda full load'un daha az hataya yol açtığını savunur. | Tablo küçük ve yükleme ucuzsa full load'un basitliğini tercih edin. |

**Kısaca:** kaynaklar ETL'nin hâlâ gerekli olup olmadığında, streaming'in ne kadar yaygın kullanılması gerektiğinde, exactly-once garantilerinin ne kadar güvenilir olduğunda ve full load'un ne zaman yeterli olduğunda ayrışır.

Kaynaklar: Kleppmann, *Designing Data-Intensive Applications* (2017), 10. ve 11. bölümler; Reis ve Housley, *Fundamentals of Data Engineering* (O'Reilly, 2022); Kimball ve Caserta, *The Data Warehouse ETL Toolkit* (2004); Akidau, Chernyak ve Lax, *Streaming Systems* (O'Reilly, 2018); Kreps, "Questioning the Lambda Architecture" (2014); Marz ve Warren, *Big Data* (2015); Apache Airflow, dbt ve Debezium belgeleri.

## Simülasyon: üç pipeline kararı

Simülasyonda kaynak tablonun boyutunu ve günlük değişim oranını, olayların ortalama gecikmesini, geri bakış penceresini ve yazma biçimini değiştirerek full ve incremental load'un taşıdığı veriyi, kaçan geç olayların oranını ve yükleme iki kez çalıştığında hedef tablonun ne olduğunu görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (200 milyon satır, günde %0,5 değişim) incremental load günde 1 milyon satır taşır, full load 200 milyon; kazanç 200 kattır. Değişim oranını %20'ye çıkarınca kazanç 5 kata düşer: tablonun büyük kısmı her gün değişiyorsa incremental load'un avantajı azalır.
- Ortalama gecikme 6 saatken 24 saatlik geri bakış penceresi geç olayların %1,83'ünü kaçırır. Pencereyi 6 saate indirince kaçan oran %36,79'a çıkar, 48 saate uzatınca %0,03'e iner.
- Yazma biçimi append iken yükleme iki kez çalışınca hedefte 9 satır ve 1290 toplam tutar olur; doğrusu 5 satır ve 780'dir. Upsert seçilince sonuç iki çalışmada da doğrudur. Partition overwrite idempotenttir (iki çalışma aynı sonucu verir) ama güncellenen sipariş eski bölümde kaldığı için toplam 860 olur.

**Kısaca:** incremental load'un kazancı değişim oranı küçüldükçe büyür; geri bakış penceresi kaçan geç veriyi üstel olarak azaltır; append tekrarlarda veriyi çoğaltır, upsert güncellenen kayıtlarda güvenli tek seçenektir.

## Python ile

Aşağıdaki kod yalnızca sayfadaki sayıları doğrular: full ve incremental load hesabını yapar, üç yazma biçimini aynı yüklemeyi iki kez çalıştırarak karşılaştırır, geç gelen olayların kaçan oranını benzetimle ölçüp teorik değerle karşılaştırır ve tazelik ile güvenilirlik tablolarını hesaplar.

```python
import numpy as np, pandas as pd

rng = np.random.default_rng(11)

# 1) Full load ve incremental load: 200 milyon satırlık bir sipariş tablosunda günde %0,5 değişiyor
N, c = 200_000_000, 0.005
print(pd.DataFrame([{"strateji": "full load", "gunluk_satir": N, "30_gun": 30 * N},
                    {"strateji": "incremental load", "gunluk_satir": int(c * N), "30_gun": int(30 * c * N)}]).to_string(index=False))

# 2) Idempotency: aynı yükleme iki kez çalışırsa hedef tabloda ne olur?
hedef = pd.DataFrame({"siparis_id": [1, 2, 3], "tutar": [100, 250, 80], "gun": ["12-20"] * 3})
yeni = pd.DataFrame({"siparis_id": [3, 4, 5], "tutar": [90, 40, 300], "gun": ["12-21"] * 3})   # 3 güncellendi, 4 ve 5 yeni
def append(t, y): return pd.concat([t, y], ignore_index=True)
def upsert(t, y): return pd.concat([t[~t.siparis_id.isin(y.siparis_id)], y], ignore_index=True)
def bolum_yaz(t, y): return pd.concat([t[t.gun != y.gun.iloc[0]], y], ignore_index=True)       # o günün bölümünü sil, yeniden yaz
satirlar = []
for ad, f in [("append", append), ("upsert (MERGE)", upsert), ("partition overwrite", bolum_yaz)]:
    bir = f(hedef, yeni); iki = f(bir, yeni)
    satirlar.append({"yazma_bicimi": ad, "1_calisma_satir": len(bir), "2_calisma_satir": len(iki),
                     "tekrar_eden_id": int(iki.siparis_id.duplicated().sum()), "toplam_tutar": int(iki.tutar.sum())})
print(pd.DataFrame(satirlar).to_string(index=False))

# 3) Geç gelen veri: olaylar ortalama 6 saat gecikmeyle geliyor; yükleme son L saati yeniden tarıyor
gecikme = rng.exponential(6, 200_000)
print(pd.DataFrame([{"geri_bakis_saat": L, "kacan_oran_olculen": round((gecikme > L).mean(), 4),
                     "kacan_oran_teorik": round(np.exp(-L / 6), 4)} for L in [6, 12, 24, 48]]).to_string(index=False))

# 4) Tazelik: zamanlanmış bir işte verinin ortalama yaşı ≈ aralık/2 + işlem süresi
print(pd.DataFrame([{"calisma": a, "aralik_dk": i, "islem_dk": p, "ortalama_yas_dk": i / 2 + p, "en_kotu_yas_dk": i + p}
                    for a, i, p in [("günlük", 1440, 60), ("saatlik", 60, 10), ("15 dakikada bir", 15, 5)]]).to_string(index=False))

# 5) Adım sayısı ve güvenilirlik: her adım %99 başarılı, k adımlı pipeline, adım başına r yeniden deneme
print(pd.DataFrame([{"adim": k, "denemesiz": round(0.99**k, 4), "1_tekrar": round((1 - 0.01**2)**k, 6)}
                    for k in [5, 20, 50]]).to_string(index=False))
```

Çıktı:

```
        strateji  gunluk_satir     30_gun
       full load     200000000 6000000000
incremental load       1000000   30000000
       yazma_bicimi  1_calisma_satir  2_calisma_satir  tekrar_eden_id  toplam_tutar
             append                6                9               4          1290
     upsert (MERGE)                5                5               0           780
partition overwrite                6                6               1           860
 geri_bakis_saat  kacan_oran_olculen  kacan_oran_teorik
               6              0.3688             0.3679
              12              0.1358             0.1353
              24              0.0186             0.0183
              48              0.0003             0.0003
        calisma  aralik_dk  islem_dk  ortalama_yas_dk  en_kotu_yas_dk
         günlük       1440        60            780.0            1500
        saatlik         60        10             40.0              70
15 dakikada bir         15         5             12.5              20
 adim  denemesiz  1_tekrar
    5     0.9510  0.999500
   20     0.8179  0.998002
   50     0.6050  0.995012
```

Çıktı sayfadaki tabloları doğrular. Yazma biçimleri tablosu idempotency'nin özünü gösterir: append ikinci çalışmada 9 satıra ve 1290 toplam tutara çıkar, upsert iki çalışmada da 5 satır ve 780'de kalır. Geç veri benzetiminde ölçülen kaçan oranlar (%36,88, %13,58, %1,86, %0,03) üstel dağılımın verdiği $e^{-L/6}$ değerleriyle uyuşur.

**Kısaca:** kod, yazma biçiminin tekrar çalıştırmalardaki etkisini ve geri bakış penceresinin geç gelen veriyi nasıl azalttığını sayılarla doğrular.

## Sık görülen sorunlar ve nasıl çözülür?

- **Bir iş yeniden çalıştırılınca raporlardaki sayılar ikiye katlandı.** Hedefe append ile yazılıyor ve iş idempotent değil. Güncellenen kayıtlar için upsert (MERGE), olay verisi için partition overwrite kullanın; bir işin iki kez çalıştırılmasının sonucu değiştirmediğini test edin.
- **Kaynakta silinen kayıtlar analitik tarafta hâlâ duruyor.** Incremental load `updated_at` ile yapılıyor ve fiziksel silmeler görünmüyor. Kaynakta soft delete kullanın, CDC'ye geçin ya da periyodik olarak anahtarları karşılaştıran bir tam mutabakat (reconciliation) çalıştırın.
- **Dünün rakamları bugün değişiyor ya da eksik kalıyor.** Geç gelen veri olay zamanına göre çekilen pencereyi kaçırıyor. Bir geri bakış penceresi ekleyip son günleri idempotent biçimde yeniden yazın; raporlarda son günlerin geçici olduğunu belirtin.
- **Pipeline her gece bir yerde kırılıyor ve sabah elle düzeltiliyor.** Adım sayısı fazla ve yeniden deneme yok. Orchestrator'da otomatik yeniden denemeyi açın, adımları idempotent yapın, hata durumunda uyarı gönderin.
- **Kaynak tabloda yeni bir sütun ya da değişen bir tür pipeline'ı bozdu.** Şema değişikliği kontrolsüz geldi. Yükleme adımında şemayı doğrulayın, ham katmanda esnek bir şema kullanın ve kaynak ekiplerle bir data contract üzerinde anlaşın.
- **Streaming pipeline kuruldu ama kimse saniyelik veriyi kullanmıyor.** Tazelik ihtiyacı kararın hızından türetilmemiş. Mikro-batch ya da saatlik batch'e dönerek karmaşıklığı ve maliyeti azaltın.
- **Full load her gece saatlerce sürüyor.** Tablo büyüdü. Incremental load'a ya da CDC'ye geçin; büyük tabloları tarihe göre bölümleyip yalnızca değişen bölümleri yeniden yazın.

**Kısaca:** idempotent yazma, silmeler için soft delete veya CDC, geri bakış penceresi, otomatik yeniden deneme, şema doğrulaması, tazeliği karardan türetmek ve büyük tablolarda incremental load yaygın pipeline sorunlarını çözer.

## Kendini sına

<details><summary>1. ETL ile ELT arasındaki temel fark nedir? Bir bankada müşterilerin kimlik numaraları analitik depoya hiç ham olarak ulaşmamalıysa hangisi daha uygundur?</summary>

ETL veriyi hedefe yazmadan önce dönüştürür, ELT ham veriyi yükleyip hedefin içinde dönüştürür. Kimlik numaraları hedefe ham olarak ulaşmamalıysa ya ETL ya da yükleme öncesinde yalnızca bu alanları maskeleyen bir adım (ETLT) gerekir.
</details>

<details><summary>2. 4 saatte bir çalışan ve işlemesi 20 dakika süren bir batch işte verinin ortalama ve en kötü yaşı nedir?</summary>

Ortalama yaş $240/2 + 20 = 140$ dakika, en kötü yaş $240 + 20 = 260$ dakikadır.
</details>

<details><summary>3. 50 milyon satırlık bir müşteri tablosunda günde %2 değişiyor. Incremental load günde kaç satır taşır ve full load'a göre kaç kat azdır?</summary>

$0{,}02 \cdot 5 \cdot 10^7 = 1$ milyon satır; $1/0{,}02 = 50$ kat daha az.
</details>

<details><summary>4. Bir işin idempotent olması ne demektir? Neden önemlidir?</summary>

Bir kez ya da birçok kez çalışmasının aynı sonucu vermesidir. Pipeline'lar hata verip yeniden denenir ve geçmiş günler için yeniden çalıştırılır; idempotent olmayan bir iş her tekrarda veriyi çoğaltır ya da bozar. Otomatik yeniden deneme ve backfill ancak idempotent işlerde güvenlidir.
</details>

<details><summary>5. Olayların ortalama gecikmesi 4 saat ve üstel dağılıyor. Geç olayların en fazla %1'ini kaçırmak için geri bakış penceresi en az kaç saat olmalı?</summary>

$e^{-L/4} \le 0{,}01$ olmalı, yani $L \ge 4 \ln 100 \approx 18{,}4$ saat. Gerçek gecikmeler daha uzun kuyruklu olabileceği için pratikte biraz daha uzun bir pencere seçilir.
</details>

<details><summary>6. Bir pipeline 30 adımdan oluşuyor ve her adım %98 olasılıkla başarılı. Pipeline'ın tamamının başarılı olma olasılığı nedir? Her adım bir kez yeniden denenebilseydi ne olurdu?</summary>

$0{,}98^{30} \approx 0{,}545$. Bir yeniden denemeyle bir adımın başarısız olma olasılığı $0{,}02^2 = 0{,}0004$ olur ve pipeline'ın başarısı $(1 - 0{,}0004)^{30} \approx 0{,}988$'e çıkar.
</details>

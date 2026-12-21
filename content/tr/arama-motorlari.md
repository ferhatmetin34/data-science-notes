## Bu konu neden var?

Bir e-ticaret sitesinde "kırmızı koşu ayakkabısı" yazdığınızda milyonlarca ürün arasından en uygunları milisaniyeler içinde gelir; bir şirketin log sisteminde son bir saatteki bütün "timeout" hatalarını bulmak saniyeler sürer. İlişkisel veritabanları bu işler için tasarlanmamıştır: `WHERE aciklama LIKE '%kırmızı%'` sorgusu her satırın metnini baştan sona tarar, kelime eklerini tanımaz ve sonuçları ilgililiğe göre sıralamaz. **Arama motoru (search engine)**, metinleri önceden kelimelerine ayırıp bir dizin kuran, sorguyu bu dizin üzerinden cevaplayan ve sonuçları ilgililik puanına göre sıralayan bir veri sistemidir. **Elasticsearch**, Apache Lucene kütüphanesi üzerine kurulmuş, dağıtık çalışan, JSON belgeleri saklayan ve REST API ile sorgulanan en yaygın açık kaynak arama motorudur; OpenSearch da aynı koddan türemiş bir çatalıdır.

Elasticsearch üç tür iş için kullanılır: tam metin arama (ürün, belge, destek makalesi araması), log ve olay analizi (gözlemlenebilirlik) ve son sürümlerde vektör araması ile [RAG](#rag) sistemlerinde hibrit arama. Bu sayfa önce tek bir makinedeki arama mantığını kurar (ters indeks, metin analizi, BM25 puanı), sonra bunun birçok makineye nasıl dağıtıldığını (shard, replica, yönlendirme) türetir ve en sonda veri modelleme kararlarını tartışır.

**Kısaca:** arama motoru metinleri önceden kelimelerine ayırıp dizinleyen ve sorguları ilgililiğe göre sıralayan bir veri sistemidir; Elasticsearch, Lucene üzerine kurulmuş, dağıtık ve JSON tabanlı en yaygın örnektir.

## Ters indeks

**Ters indeks (inverted index)**, her terimi o terimi içeren belgelerin listesine eşleyen veri yapısıdır. Bir kitabın sonundaki dizin gibi çalışır: "Ankara" kelimesinin geçtiği sayfaları bulmak için kitabı baştan sona okumak yerine dizine bakarsınız. Adındaki "ters", belgeden kelimelere giden doğal ilişkinin (bu belgede hangi kelimeler var?) tersine çevrilmesinden gelir (bu kelime hangi belgelerde var?).

Ters indeksin iki parçası vardır. **Terim sözlüğü (term dictionary)**, indeksteki bütün farklı terimlerin sıralı listesidir; Lucene bunu bellekte sıkıştırılmış bir sonlu durum dönüştürücüsü (FST) olarak tutar ve bir terimi aramak terim uzunluğuyla orantılı zaman alır. **Gönderim listesi (postings list)**, her terim için onu içeren belge kimliklerinin artan sırada tutulduğu listedir; genellikle terimin belgede kaç kez ve hangi konumlarda geçtiği de saklanır. Konum bilgisi "veri bilimi" gibi ifade (phrase) aramalarını mümkün kılar.

**Çözümlü örnek.** Bir iş ilanı sitesinde dört ilan olsun: (1) "Python ve SQL bilen veri analisti", (2) "Kıdemli veri bilimci, Python ve makine öğrenmesi", (3) "SQL raporlama uzmanı", (4) "Veri mühendisi: Spark, SQL, Python". Küçük harfe çevirip noktalamayı attıktan sonra gönderim listeleri şöyle olur: python → [1, 2, 4], sql → [1, 3, 4], veri → [1, 2, 4], spark → [4]. "python AND sql" sorgusu iki sıralı listenin kesişimidir. İki işaretçi her adımda küçük olanı ilerletir: (1, 1) eşit, 1 sonuca girer; (2, 3) farklı, 2 atlanır; (4, 3) farklı, 3 atlanır; (4, 4) eşit, 4 sonuca girer. Dört adımda sonuç [1, 4] bulunur.

İki sıralı listenin kesişimi $O(m + n)$ adım sürer; $m$ ve $n$ liste uzunluklarıdır. Liste uzunlukları çok farklıysa kısa listedeki her eleman uzun listede atlamalı (skip list) ya da ikili aramayla bulunur ve maliyet $O(m \log n)$'e iner. Bu yüzden arama motorları önce en nadir terimin listesinden başlar. Bütün bu işlemler derlemin toplam boyutuna değil, yalnızca sorgudaki terimlerin liste uzunluklarına bağlıdır; bir milyar belgede bile nadir bir kelimeyi aramak hızlıdır.

**Kısaca:** ters indeks her terimden onu içeren belgelerin sıralı listesine gider; sorgular bu listelerin kesişimi ve birleşimiyle cevaplanır ve maliyet derlemin boyutuna değil liste uzunluklarına bağlıdır.

## Metin analizi: analyzer'lar ve Türkçe

Ters indeksin işe yaraması için belgedeki ve sorgudaki kelimelerin aynı biçime getirilmesi gerekir: "Python", "python," ve "PYTHON" aynı terim olmalıdır. **Analyzer (çözümleyici)**, ham metni indekslenecek terimlere çeviren işlem hattıdır ve üç aşamadan oluşur:

1. **Karakter filtreleri (char filters)** metni bütün olarak düzenler: HTML etiketlerini siler, belirli karakterleri değiştirir.
2. **Ayırıcı (tokenizer)** metni parçalara (token) böler; standart ayırıcı Unicode kelime sınırlarını kullanır.
3. **Token filtreleri (token filters)** her parçayı dönüştürür: küçük harfe çevirme, durak kelimeleri (ve, ile, bir) atma, kök bulma (stemming), eş anlamlı ekleme, n-gram üretme.

Aynı analyzer hem indekslemede hem sorguda uygulanmalıdır; ikisi farklı olursa sorgudaki terim dizindeki terimle hiç eşleşmez.

Türkçe bu aşamalarda iki özel sorun çıkarır. Birincisi **büyük-küçük harf dönüşümüdür.** Çoğu dilde "I"nın küçüğü "i"dir, ama Türkçede "I"nın küçüğü "ı", "İ"nin küçüğü "i"dir. Dile bakmayan standart bir küçük harf filtresi "İSTANBUL"u "i" ve bir birleşik nokta işaretinden oluşan dokuz karakterlik bir diziye çevirir ve bu dizi "istanbul" terimiyle eşleşmez; "IĞDIR" ise yanlışlıkla "iğdir" olur. Elasticsearch'te bu yüzden `turkish_lowercase` filtresi vardır. İkincisi **eklerdir.** "evlerimizden" ile "ev" aynı kökü taşır, ama ek atılmadan eşleşmez. Kök bulucu (örneğin Snowball'un Türkçe kuralı) ekleri kurallarla atar ve bazen hata yapar; alternatif olarak kelimelerin başından n-gram'lar üretmek ya da morfolojik çözümleyici bir eklenti kullanmak mümkündür.

**Kısaca:** analyzer metni karakter filtresi, ayırıcı ve token filtrelerinden geçirip terimlere çevirir; indeksleme ve sorguda aynı olmalıdır ve Türkçede dile özel küçük harf dönüşümü ile ek atma ayrıca gerekir.

## Alan türleri: text ve keyword

Elasticsearch'te bir indeksin her alanının bir türü vardır ve bu türlerin listesine **mapping** denir. Metin içeren alanlar için iki temel tür vardır:

- **`text`**, analyzer'dan geçirilen ve tam metin arama için kullanılan alandır. "Kıdemli veri bilimci" metni [kıdemli, veri, bilimci] terimlerine bölünür; "veri" araması bu belgeyi bulur. Ama bu alana göre sıralama ya da gruplama yapılamaz, çünkü özgün değer parçalanmıştır.
- **`keyword`**, analyzer'dan geçirilmeden tek bir terim olarak saklanan alandır. "İstanbul/Kadıköy" bir bütün olarak tutulur; yalnızca birebir eşleşme ile bulunur, ama filtreleme, sıralama ve **aggregation** (sayma, gruplama) için uygundur.

Yaygın uygulama aynı alanı iki biçimde birden indekslemektir: `sehir` alanı `text`, `sehir.keyword` alt alanı `keyword` olur. Ürün kodları, e-posta adresleri, durum etiketleri (aktif, pasif) ve kimlikler her zaman `keyword` olmalıdır; bunları `text` olarak indekslemek "A-1042" gibi bir kodu "a" ve "1042" terimlerine böler ve yanlış eşleşmeler üretir. Sayısal ve tarih alanları ise aralık sorguları için ayrı ağaç yapılarıyla (BKD ağaçları) indekslenir.

Sıralama ve aggregation için Elasticsearch ters indeksin tersine, belgeden değere giden **sütunlu bir yapı (doc values)** kullanır. Ters indeks "bu terim hangi belgelerde?" sorusunu, doc values ise "bu belgede bu alanın değeri ne?" sorusunu hızlı cevaplar; ikisi aynı verinin iki ayrı dizinidir.

**Kısaca:** text alanları analyzer'dan geçip tam metin arama için terimlere bölünür, keyword alanları bölünmeden saklanıp filtreleme, sıralama ve gruplama için kullanılır; sıralama ve aggregation sütunlu doc values yapısıyla yapılır.

## İlgililik puanı: BM25

Bir sorguyla eşleşen binlerce belge varsa hangisinin önce gösterileceğini **ilgililik puanı** belirler. Elasticsearch 5.0'dan beri varsayılan olarak **BM25** kullanır (öncesinde klasik TF-IDF kullanılıyordu). Formül ve türetilişi [RAG](#rag) sayfasında ayrıntılı anlatılmıştır; burada Elasticsearch'teki biçimini ve iş ilanı örneğini hesaplıyoruz:

$$\text{puan}(q, d) = \sum_{t \in q} \ln\!\left(1 + \frac{N - n_t + 0{,}5}{n_t + 0{,}5}\right) \cdot \frac{f_{t,d}\,(k_1 + 1)}{f_{t,d} + k_1\left(1 - b + b\,\frac{|d|}{\text{avgdl}}\right)}$$

**Terimler:**
- $N$: indeksteki (Elasticsearch'te varsayılan olarak shard'daki) belge sayısı.
- $n_t$: $t$ terimini içeren belge sayısı; nadir terimler büyük ağırlık alır.
- $f_{t,d}$: terimin belgede geçme sayısı.
- $|d|$, $\text{avgdl}$: belgenin ve ortalama belgenin terim sayısı.
- $k_1 = 1{,}2$ ve $b = 0{,}75$: Elasticsearch'ün varsayılan değerleri; alan bazında değiştirilebilir.

**Çözümlü örnek.** "python sql" sorgusunda iki terim de dört ilanın üçünde geçtiği için IDF'leri $\ln(1 + 1{,}5/3{,}5) = 0{,}357$'dir. İlanların terim sayıları 6, 7, 3 ve 5, ortalaması 5,25'tir. İki terimi de içeren 1. ilan (6 terim) $0{,}337 + 0{,}337 = 0{,}674$, yine ikisini de içeren ama daha kısa olan 4. ilan (5 terim) $0{,}364 + 0{,}364 = 0{,}728$ puan alır. Yalnızca "sql" içeren 3. ilan çok kısa olduğu için (3 terim) 0,433, yalnızca "python" içeren 2. ilan 0,314 puan alır. Sıralama 4, 1, 3, 2'dir: iki terimi birden içeren ilanlar öne geçer, aynı terimleri içerenler arasında kısa olan kazanır.

Puanın dağıtık bir indekste ilginç bir sonucu vardır. Elasticsearch IDF'i varsayılan olarak her shard'ın kendi istatistiklerinden hesaplar, çünkü bütün shard'lardan istatistik toplamak ek bir ağ turu gerektirir. Belgeler shard'lara rastgele dağıldığı ve shard'lar büyük olduğu için bu genellikle önemsizdir, ama küçük ya da dengesiz shard'larda sonuçları bozar.

**Çözümlü örnek.** 100 belgelik bir indeks iki shard'a bölünmüş olsun. "spark" terimi A shard'ında 50 belgenin yalnızca 1'inde, B shard'ında 50 belgenin 20'sinde geçsin. Shard'a özgü IDF A'da $\ln(1 + 49{,}5/1{,}5) = 3{,}526$, B'de $\ln(1 + 30{,}5/20{,}5) = 0{,}911$'dir; bütün indeks için doğru değer $\ln(1 + 79{,}5/21{,}5) = 1{,}547$ olurdu. İçeriği birebir aynı iki belge, yalnızca hangi shard'a düştüklerine göre neredeyse 4 kat farklı puan alır. Çözüm, sorgudan önce bütün shard'lardan terim istatistiklerini toplayan `dfs_query_then_fetch` arama türüdür; bedeli ek bir ağ turudur.

**Kısaca:** Elasticsearch BM25 ile terimin nadirliğini, belgedeki sıklığını ve belge uzunluğunu birleştirerek puanlar; IDF varsayılan olarak shard başına hesaplandığı için küçük ya da dengesiz shard'larda puanlar bozulabilir ve `dfs_query_then_fetch` bunu düzeltir.

## Dağıtık mimari: shard, replica ve yönlendirme

Tek bir makinenin diski, belleği ve işlemcisi büyük bir indeks için yetmez; ayrıca o makine çökerse arama durur. Elasticsearch bu iki sorunu iki kavramla çözer:

- **Shard**, bir indeksin parçasıdır; her shard kendi başına tam bir Lucene indeksidir. Bir indeks oluşturulurken birincil (primary) shard sayısı belirlenir ve belgeler bu shard'lara dağıtılır. Shard'lar farklı düğümlere (sunuculara) konarak hem depolama hem sorgu işlemesi yatay olarak ölçeklenir.
- **Replica**, bir birincil shard'ın tam bir kopyasıdır. Bir replica, birincil kopyası ile aynı düğüme hiçbir zaman konmaz. Birincil kopyanın bulunduğu düğüm çökerse replica birincil olur; ayrıca okuma sorguları replica'lara da gönderilebildiği için sorgu kapasitesi artar.

Bir belgenin hangi shard'a gideceği şu kuralla belirlenir:

$$\text{shard} = \text{hash}(\text{\_routing}) \bmod p$$

**Terimler:**
- $\text{\_routing}$: varsayılan olarak belgenin kimliği (`_id`); belirli bir müşterinin bütün belgelerini aynı shard'a koymak için başka bir alan verilebilir.
- $\text{hash}$: Elasticsearch'te Murmur3 özet fonksiyonu; çıktısı düzgün dağılmış bir tamsayıdır.
- $p$: birincil shard sayısı.
- $\bmod$: bölümden kalan.

Bu kural belgeleri shard'lara neredeyse eşit dağıtır, ama $p$ değiştiğinde belgelerin çok büyük kısmının yerini değiştirir. Özet değer $h$ düzgün dağıldığında $h \bmod p$ ile $h \bmod (p+1)$ çifti, $p$ ile $p+1$ aralarında asal olduğu için Çin kalan teoremi gereği $p(p+1)$ olası çiftin hepsine eşit olasılıkla düşer. Bir belgenin yerinde kalması için iki kalanın eşit olması gerekir ve bu $p$ çiftte olur:

$$P(\text{yerinde kalır}) = \frac{p}{p(p+1)} = \frac{1}{p+1}, \qquad P(\text{taşınır}) = \frac{p}{p+1}$$

**Çözümlü örnek.** 5 shard'lı bir indekse altıncı shard eklenseydi belgelerin $5/6 \approx \%83{,}3$'ü başka bir shard'a taşınmak zorunda kalırdı; 10 shard'dan 11'e geçişte oran %90,9'dur. Python bölümünde 100 000 belgeyle bu oranları 0,832 ve 0,909 olarak ölçüyoruz. Bu yüzden Elasticsearch birincil shard sayısının indeks oluşturulduktan sonra değiştirilmesine izin vermez; değiştirmek için indeks yeniden indekslenir (`_reindex`) ya da shard'lar tam katlarına bölünür (`_split`) veya birleştirilir (`_shrink`). Dağıtık sistemlerdeki **tutarlı özetleme (consistent hashing)** bu sorunu düğüm eklendiğinde yalnızca $1/(p+1)$ kadar anahtar taşıyarak çözer; Elasticsearch bunun yerine sabit shard sayısını ve shard'ların düğümler arasında bütün olarak taşınmasını seçmiştir.

### Kümenin sağlığı

Elasticsearch kümesinin durumu üç renkle özetlenir. **Yeşil**, bütün birincil ve replica kopyaların bir düğüme atandığı durumdur. **Sarı**, bütün birincil shard'lar çalışırken bazı replica'ların atanamadığı durumdur; veri tamdır ama bir düğüm daha kaybedilirse veri kaybı olabilir. Tek düğümlü bir kümede replica'lar hiçbir zaman atanamadığı için küme her zaman sarıdır. **Kırmızı**, en az bir shard'ın hiçbir kopyasının kalmadığı durumdur; o shard'daki belgeler aranamaz ve yazılamaz.

Kopyaların bağımsız olarak kaybolduğu basitleştirilmiş bir modelde, her kopyanın kaybolma olasılığı $f$, replica sayısı $r$ ve shard sayısı $p$ ise:

$$P(\text{en az bir shard kaybolur}) = 1 - \left(1 - f^{\,r+1}\right)^{p}$$

**Terimler:**
- $f^{\,r+1}$: bir shard'ın birincil ve $r$ replica olmak üzere $r + 1$ kopyasının hepsinin aynı anda kaybolma olasılığı.
- $\left(1 - f^{\,r+1}\right)^{p}$: $p$ shard'ın hiçbirinin kaybolmama olasılığı.
- Model, düğümlerin bağımsız çöktüğünü varsayar; aynı veri merkezindeki düğümler birlikte çökebildiği için gerçek risk daha yüksektir ve düğümler farklı bölgelere dağıtılır.

**Çözümlü örnek.** 10 shard'lı bir indekste her kopyanın %1 olasılıkla kaybolduğunu varsayalım. Replica yoksa en az bir shard'ın kaybolma olasılığı $1 - 0{,}99^{10} = 0{,}096$'dır; bir replica ile $1 - (1 - 0{,}0001)^{10} \approx 0{,}001$'e, iki replica ile yüz binde bire iner. Her replica riski yaklaşık 100 kat azaltır ve depolama maliyetini bir kat artırır.

**Kısaca:** indeks birincil shard'lara bölünür ve her belge kimliğinin özetinin shard sayısına göre kalanıyla yerleşir; shard sayısı değişirse belgelerin $p/(p+1)$'i taşınacağı için sayı sabittir; replica'lar başka düğümlerde tutulur ve her biri shard kaybı riskini kabaca $f$ çarpanı kadar azaltır.

## Belgenin yolculuğu: yazma ve arama

Bir belge yazıldığında önce yönlendirme kuralıyla bulunan birincil shard'a gider, orada indekslenir ve ardından replica'lara kopyalanır. Lucene indeksi değiştirilemez **segment**'lerden oluşur: yeni belgeler bellekte biriktirilir ve varsayılan olarak her saniye yeni bir segment olarak aranabilir hâle getirilir (**refresh**). Bu yüzden Elasticsearch **neredeyse gerçek zamanlıdır (near real-time)**: yazılan bir belge en fazla yaklaşık bir saniye sonra aramada görünür. Bir belgeyi güncellemek ya da silmek, eski sürümü silinmiş olarak işaretleyip yeni sürümü yeni bir segmente yazmaktır; küçük segmentler arka planda birleştirilir (**merge**) ve silinmiş belgeler bu sırada fiziksel olarak temizlenir. Veri kaybını önlemek için her işlem ayrıca bir işlem günlüğüne (translog) yazılır.

Arama iki aşamada yürür (**query then fetch**). Sorguyu alan düğüm onu indeksin her shard'ına (birincil ya da replica kopyasına) gönderir; her shard kendi içinde en iyi $k$ belgenin yalnızca kimliklerini ve puanlarını döndürür (**query** aşaması). Koordinatör düğüm bu listeleri birleştirip genel en iyi $k$'yı seçer ve yalnızca onların tam içeriğini ilgili shard'lardan ister (**fetch** aşaması). Her arama bütün shard'lara sorulduğu için gereğinden fazla shard sorgu gecikmesini artırır; sayfalamada çok derin sayfalar (örneğin 10 000'inci sonuç) her shard'dan o kadar sonucu toplamayı gerektirdiği için pahalıdır.

**Kısaca:** yazma birincil shard'a gider ve replica'lara kopyalanır, belge yaklaşık bir saniyelik refresh ile aranabilir olur; arama önce her shard'dan kimlik ve puan toplayıp sonra yalnızca kazananların içeriğini getirir.

## Veri modelleme: ilişkisel düşünceden belge düşüncesine

Elasticsearch bir belge deposudur ve ilişkisel veritabanlarındaki gibi tablolar arası birleştirme (join) yapmaz; birleştirme dağıtık bir sistemde farklı shard'lardaki verileri eşleştirmeyi gerektirir ve pahalıdır. Bu yüzden veri modellemenin temel ilkesi **normalizasyondan vazgeçmek (denormalization)**'tir: aramada birlikte gereken bilgiler tek bir belgede tutulur. Bir iş ilanı belgesi, ilanı veren şirketin adını ve şehrini de içerir; şirketin adı değişirse o şirketin bütün ilanları yeniden indekslenir. Bu, okuma hızı için yazma maliyetini ve tekrar eden veriyi kabul etmek demektir.

Birlikte gereken ama birden çok olan alt nesneler için Elasticsearch'te iki seçenek vardır. Varsayılan **nesne dizileri (object array)**, alt nesnelerin alanlarını düzleştirir: bir ilanın iki aranan yeteneği {Python, 3 yıl} ve {SQL, 1 yıl} ise indeks "Python" ve "1 yıl" terimlerini aynı belgede görür ve "1 yıl Python deneyimi" sorgusu yanlışlıkla eşleşir. **`nested`** türü her alt nesneyi ayrı gizli bir belge olarak indeksleyip bu karışmayı önler, ama sorgusu daha pahalıdır. Gerçekten ayrı güncellenmesi gereken ilişkiler için **parent-child (join alanı)** vardır, ama ebeveyn ve çocukların aynı shard'da olmasını gerektirir ve en pahalı seçenektir.

Zamanla büyüyen veri (loglar, olaylar) için tek bir dev indeks yerine **zaman tabanlı indeksler** kullanılır: her gün ya da her hafta için ayrı bir indeks açılır ve bir **alias** bunların hepsini tek bir ad altında gösterir. Eski indeksler bütün olarak silinir ya da daha ucuz donanıma taşınır; bu, milyonlarca belgeyi tek tek silmekten çok daha ucuzdur. Elasticsearch'te bunu otomatikleştiren özellik **Index Lifecycle Management (ILM)**'dir.

Elasticsearch çoğunlukla **birincil veri kaynağı olarak değil**, ilişkisel bir veritabanındaki ya da bir veri gölündeki verinin aranabilir bir kopyası olarak kullanılır. İşlem (transaction) desteği sınırlıdır, şema değişiklikleri yeniden indekslemeyi gerektirir ve neredeyse gerçek zamanlı yapısı yazdığınızı hemen okuyacağınızı garanti etmez. Asıl veri ilişkisel veritabanında tutulur ve değişiklikler bir aktarım hattıyla (örneğin değişiklik verisi yakalama, CDC) Elasticsearch'e yansıtılır.

| | İlişkisel veritabanı | Elasticsearch |
|---|---|---|
| Temel birim | Tablo satırı | JSON belgesi |
| Tam metin arama ve ilgililik sıralaması | Sınırlı | Temel işlevi |
| Join | Güçlü | Yok ya da pahalı (nested, parent-child) |
| İşlem ve tutarlılık | ACID işlemler | Belge düzeyinde; neredeyse gerçek zamanlı |
| Şema değişikliği | `ALTER TABLE` | Yeni alan eklenebilir; tür değişikliği yeniden indeksleme ister |
| Ölçekleme | Genellikle dikey, dağıtık sürümler var | Shard ve replica ile yatay |

**Kısaca:** Elasticsearch'te veri aramada birlikte gerekenler tek belgede olacak biçimde normalizasyondan vazgeçilerek modellenir, alt nesne dizilerinde karışmayı önlemek için nested kullanılır, zamanla büyüyen veri zaman tabanlı indekslere bölünür ve Elasticsearch genellikle asıl veritabanının aranabilir bir kopyası olarak çalışır.

## Vektör araması ve hibrit arama

Güncel Elasticsearch sürümleri `dense_vector` alan türüyle embedding vektörlerini saklayıp yaklaşık en yakın komşu araması yapabilir; Lucene bunun için [RAG](#rag) sayfasında anlatılan **HNSW** grafını kullanır ve vektörleri bellek tasarrufu için nicemleyebilir (örneğin 8 bitlik tamsayılara). Bu sayede aynı sistemde hem BM25 ile kelime araması hem vektör ile anlam araması yapılabilir ve sonuçlar **Reciprocal Rank Fusion** ile birleştirilebilir. Kelime araması ürün kodlarını, hata kodlarını ve özel adları; vektör araması eş anlamlıları ve farklı ifadeleri yakalar. Elasticsearch'ün filtreleme gücü (yalnızca stokta olan ürünler, yalnızca kullanıcının erişebildiği belgeler) vektör aramasıyla birlikte kullanılabildiği için RAG sistemlerinde hem arama hem yetki filtresi aynı yerde uygulanabilir.

**Kısaca:** Elasticsearch HNSW ile vektör araması yapabilir ve bunu BM25 ve filtrelerle aynı sorguda birleştirerek RAG için hibrit bir arama altyapısı sunar.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Shard boyutu | Elastic'in belgeleri shard başına 10–50 GB ve düğüm başına bellek ile orantılı bir shard sayısı önerir; eski rehberler çok daha fazla küçük shard önerirdi | Az sayıda büyük shard ile başlayın; zaman tabanlı veride rollover ile shard boyutunu kontrol edin |
| Varsayılan shard sayısı | Elasticsearch 7'den önce varsayılan 5 birincil shard'dı, 7 ile birlikte 1 oldu | Shard sayısını beklenen veri boyutuna göre bilinçli seçin |
| Puanlama | Eski kaynaklar TF-IDF'i anlatır; Elasticsearch 5'ten beri varsayılan BM25'tir | Güncel sürümde BM25 üzerinden düşünün; puanların sürümler arasında değişebileceğini bilin |
| Türkçe analiz | Bazı kaynaklar Snowball kök bulucuyu yeterli bulur; diğerleri ek atmanın hatalı olduğunu ve morfolojik çözümleyici ya da n-gram önerir | Kendi sorgularınızla analyzer'ları karşılaştırın; en azından `turkish_lowercase` kullanın |
| Birincil veri deposu olarak kullanım | Bazı ekipler Elasticsearch'ü tek veri deposu olarak kullanır; resmî öneri ve çoğu kaynak asıl veriyi başka yerde tutmayı önerir | Asıl veriyi işlem destekli bir veritabanında tutun, Elasticsearch'ü yeniden oluşturulabilir bir dizin olarak görün |

**Kısaca:** kaynaklar shard boyutu ve sayısı, puanlama yöntemi, Türkçe analiz ve Elasticsearch'ün birincil depo olarak kullanılması konusunda ayrışır; güvenli yaklaşım az ve büyük shard, dile özel analyzer ve yeniden oluşturulabilir bir dizin olarak kullanımdır.

## Simülasyon: shard'lar, replica'lar ve düğüm kaybı

Simülasyonda bir indeksin birincil shard ve replica sayısını, küme düğüm sayısını ve çöken düğüm sayısını değiştirerek kopyaların düğümlere nasıl dağıldığını, küme sağlığının nasıl değiştiğini ve kaç belgenin aranabilir kaldığını görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- 5 birincil shard, 1 replica ve 3 düğümle küme yeşildir ve her shard'da yaklaşık 20 bin belge vardır. Bir düğüm çökünce küme sarıya döner ama belgelerin %100'ü aranabilir kalır, çünkü çöken düğümdeki birincil shard'ların yerine replica'lar birincil olur.
- İkinci bir düğüm de çökünce küme kırmızı olur ve belgelerin yalnızca %60,2'si aranabilir kalır. Replica sayısı 2'ye çıkarıldığında aynı iki düğüm kaybında küme sarı kalır ve bütün belgeler aranabilir.
- Düğüm sayısını 1'e indirince replica'lar atanamaz ve küme hiçbir düğüm çökmeden sarı olur.
- Son gösterge bir shard eklense yer değiştirecek belge oranıdır: 3 shard'da %75,3, 5 shard'da %83,4, 10 shard'da %90,9; teorideki $p/(p+1)$ değerleriyle uyuşur.

**Kısaca:** replica'lar düğüm kayıplarında veriyi aranabilir tutar ve her biri bir düğüm kaybına daha dayanıklılık kazandırır; replica sayısı düğüm sayısından fazla olamaz ve shard sayısını değiştirmek belgelerin büyük kısmını taşır.

## Python ile

Aşağıdaki kod çalışan bir Elasticsearch sunucusu gerektirmez; Elasticsearch'ün içinde olan temel işlemleri saf Python ile yeniden kurar. Türkçe büyük-küçük harf kuralını içeren basit bir analyzer ile ters indeks oluşturur, sıralı gönderim listelerini kesiştirir, Elasticsearch'ün varsayılan parametreleriyle BM25 puanı hesaplar, Türkçe küçük harf sorununu ve edge n-gram'ı gösterir, shard sayısı değiştiğinde taşınan belge oranını ölçer, shard'a özgü IDF'i hesaplar ve replica ile kayıp olasılığını benzetimle doğrular. Gerçek Elasticsearch Murmur3 özetini kullanır; burada aynı düzgün dağılım özelliğini taşıdığı için MD5 kullanılmıştır.

```python
import hashlib, math
from collections import defaultdict
import numpy as np

# 1) Ters indeks (inverted index): her terim için onu içeren belgelerin sıralı listesi
ilanlar = {1: "Python ve SQL bilen veri analisti",
           2: "Kıdemli veri bilimci, Python ve makine öğrenmesi",
           3: "SQL raporlama uzmanı",
           4: "Veri mühendisi: Spark, SQL, Python"}

def tr_kucuk(metin):                          # Türkçe büyük-küçük harf kuralı: I -> ı, İ -> i
    return metin.replace("I", "ı").replace("İ", "i").lower()

def analiz(metin):                            # karakter filtresi + ayırıcı + küçük harf filtresi
    for isaret in ",:.":
        metin = metin.replace(isaret, " ")
    return tr_kucuk(metin).split()

indeks = defaultdict(list)
for no, metin in ilanlar.items():
    for terim in sorted(set(analiz(metin))):
        indeks[terim].append(no)
print("python ->", indeks["python"], "| sql ->", indeks["sql"], "| veri ->", indeks["veri"])

def kesisim(a, b):                            # iki sıralı listeyi tek geçişte kesiştir
    i = j = adim = 0; sonuc = []
    while i < len(a) and j < len(b):
        adim += 1
        if a[i] == b[j]: sonuc.append(a[i]); i += 1; j += 1
        elif a[i] < b[j]: i += 1
        else: j += 1
    return sonuc, adim
print("python AND sql ->", kesisim(indeks["python"], indeks["sql"]))

# 2) BM25 (Elasticsearch varsayılanı: k1 = 1.2, b = 0.75)
uzunluk = {no: len(analiz(m)) for no, m in ilanlar.items()}
N, ort = len(ilanlar), sum(uzunluk.values()) / len(ilanlar)
def idf(n, N): return math.log((N - n + 0.5) / (n + 0.5) + 1)
def bm25(sorgu, no, k1=1.2, b=0.75):
    terimler = analiz(ilanlar[no]); puan = 0
    for t in analiz(sorgu):
        f = terimler.count(t)
        puan += idf(len(indeks[t]), N) * f * (k1 + 1) / (f + k1 * (1 - b + b * uzunluk[no] / ort))
    return puan
print("ortalama uzunluk", ort, "|", {no: round(bm25("python sql", no), 3) for no in ilanlar})

# 3) Türkçe küçük harf sorunu
print(repr("İSTANBUL".lower()), "==", repr("istanbul"), ":", "İSTANBUL".lower() == "istanbul",
      "| Türkçe kural:", tr_kucuk("İSTANBUL"), tr_kucuk("IĞDIR"))

# 4) Otomatik tamamlama için edge n-gram (en az 2, en çok 5 karakter)
print("edge n-gram:", [ "python"[:k] for k in range(2, 6)])

# 5) Yönlendirme: shard = özet(kimlik) mod p; shard sayısı değişirse belgeler taşınır
def ozet(kimlik): return int(hashlib.md5(str(kimlik).encode()).hexdigest()[:8], 16)
for p in [3, 5, 10]:
    tasinan = np.mean([ozet(i) % p != ozet(i) % (p + 1) for i in range(100_000)])
    print(f"{p} -> {p + 1} shard: taşınan belge oranı {tasinan:.3f} (teori {p / (p + 1):.3f})")

# 6) Shard'a özgü IDF: aynı belge farklı shard'larda farklı puan alır
print(f"IDF shard A {idf(1, 50):.3f}, shard B {idf(20, 50):.3f}, bütün indeks {idf(21, 100):.3f}")

# 7) Replica ile kullanılabilirlik: her kopya bağımsız olarak f olasılıkla kaybedilirse
rng = np.random.default_rng(0)
for r in [0, 1, 2]:
    teori = 1 - (1 - 0.01 ** (r + 1)) ** 10
    deney = np.mean((rng.random((200_000, 10, r + 1)) < 0.01).all(axis=2).any(axis=1))
    print(f"replica {r}: 10 shard'dan en az birinin kaybolma olasılığı {teori:.5f} (benzetim {deney:.5f})")
```

Çıktı:

```
python -> [1, 2, 4] | sql -> [1, 3, 4] | veri -> [1, 2, 4]
python AND sql -> ([1, 4], 4)
ortalama uzunluk 5.25 | {1: 0.674, 2: 0.314, 3: 0.433, 4: 0.728}
'i̇stanbul' == 'istanbul' : False | Türkçe kural: istanbul ığdır
edge n-gram: ['py', 'pyt', 'pyth', 'pytho']
3 -> 4 shard: taşınan belge oranı 0.749 (teori 0.750)
5 -> 6 shard: taşınan belge oranı 0.832 (teori 0.833)
10 -> 11 shard: taşınan belge oranı 0.909 (teori 0.909)
IDF shard A 3.526, shard B 0.911, bütün indeks 1.547
replica 0: 10 shard'dan en az birinin kaybolma olasılığı 0.09562 (benzetim 0.09527)
replica 1: 10 shard'dan en az birinin kaybolma olasılığı 0.00100 (benzetim 0.00092)
replica 2: 10 shard'dan en az birinin kaybolma olasılığı 0.00001 (benzetim 0.00003)
```

Çıktı elle yaptığımız hesapları doğrular: kesişim dört adımda [1, 4]'ü bulur, BM25 sırası 4, 1, 3, 2'dir ve shard'a özgü IDF değerleri 3,526, 0,911 ve 1,547'dir. İki sonuç özellikle öğreticidir. Python'un standart `lower()` fonksiyonu "İSTANBUL"u "istanbul" ile eşleşmeyen bir diziye çevirir; Türkçe kuralı uygulayan fonksiyon ise doğru sonucu ve "ığdır"ı verir. Shard sayısı arttığında taşınan belge oranları teorik $p/(p+1)$ değerleriyle üç ondalık basamağa kadar uyuşur.

**Kısaca:** kod ters indeksin, BM25'in, Türkçe küçük harf kuralının, yönlendirmenin ve replica güvenilirliğinin ardındaki hesapları çalışan bir sunucu olmadan doğrular.

## Sık görülen sorunlar ve nasıl çözülür?

- **Türkçe aramalarda "İstanbul" ya da "ılık" bulunamıyor.** Dile bakmayan küçük harf filtresi İ ve I harflerini yanlış dönüştürüyor. Analyzer'a `turkish_lowercase` filtresini ekleyin ve indeksi yeniden oluşturun; ekler için Türkçe kök bulucu ya da n-gram deneyin.
- **Ürün kodu ya da e-posta araması yanlış sonuç veriyor.** Alan `text` olarak indekslenmiş ve parçalanmış. Bu alanları `keyword` olarak tanımlayın ya da `.keyword` alt alanı üzerinden birebir eşleşme sorgusu yapın.
- **Küme sarı.** Bazı replica'lar atanamamış; çoğunlukla düğüm sayısı replica sayısından azdır ya da disk dolmuştur. Düğüm ekleyin, replica sayısını düğüm sayısına göre düşürün ya da disk alanını açın; `_cluster/allocation/explain` nedeni söyler.
- **Küme kırmızı.** En az bir shard'ın hiç kopyası yok. Çöken düğümleri geri getirin; mümkün değilse anlık yedekten (snapshot) geri yükleyin. Gelecek için replica sayısını artırın ve düğümleri farklı bölgelere dağıtın.
- **Birincil shard sayısı yanlış seçilmiş.** Sayı sonradan değiştirilemez. Yeni ayarlarla bir indeks açıp `_reindex` ile verileri aktarın, ya da tam katlarına bölmek için `_split`, azaltmak için `_shrink` kullanın; uygulama bir alias üzerinden eriştiği için geçiş kesintisiz yapılabilir.
- **Az belgeli ya da yeni bir indekste puanlar tutarsız.** IDF shard başına hesaplanıyor. Az veri için tek shard kullanın ya da `search_type=dfs_query_then_fetch` ile genel istatistikleri toplayın.
- **Derin sayfalama çok yavaş.** `from` ve `size` ile on binlerce sonucun ötesine gitmek her shard'dan o kadar sonucu toplamayı gerektirir. Sıralı gezinti için `search_after`, toplu dışa aktarım için point-in-time ve kaydırma kullanın.
- **Log indeksi sürekli büyüyor ve silme yavaş.** Tek indeks yerine zaman tabanlı indeksler ve ILM kullanın; eski verileri belge belge değil, bütün indeks olarak silin.

**Kısaca:** dile özel analyzer, doğru alan türleri, düğüm ve replica dengesi, snapshot, alias ile yeniden indeksleme, küçük veride tek shard ya da DFS, search_after ve zaman tabanlı indeksler Elasticsearch'teki yaygın sorunları çözer.

## Kendini sına

<details><summary>1. Gönderim listeleri [2, 5, 9, 14] ve [1, 5, 7, 14, 20] olan iki terim için AND sorgusunun sonucu nedir? İki işaretçili kesişim kaç adım sürer?</summary>

Sonuç [5, 14]'tür. Adımlar: (2, 1) ikinciyi ilerlet; (2, 5) birinciyi ilerlet; (5, 5) eşit; (9, 7) ikinciyi ilerlet; (9, 14) birinciyi ilerlet; (14, 14) eşit. Toplam 6 adım.
</details>

<details><summary>2. Bir alanı hem tam metin aramada hem de gruplamada (aggregation) kullanmak istiyorsunuz. Mapping'i nasıl kurarsınız?</summary>

Alanı `text` olarak tanımlayıp bir `keyword` alt alanı eklersiniz (örneğin `sehir` ve `sehir.keyword`). Tam metin sorguları `sehir`, gruplama ve sıralama `sehir.keyword` üzerinden yapılır; keyword alanı doc values ile sütunlu olarak saklanır.
</details>

<details><summary>3. 8 shard'lı bir indekse dokuzuncu shard eklenseydi belgelerin yaklaşık yüzde kaçı yer değiştirirdi? Neden?</summary>

$8/9 \approx \%88{,}9$'u. Özet değer düzgün dağıldığında $h \bmod 8$ ile $h \bmod 9$ çifti 72 olası çiftin hepsine eşit olasılıkla düşer ve iki kalanın eşit olduğu çift sayısı 8'dir; bir belgenin yerinde kalma olasılığı $8/72 = 1/9$'dur.
</details>

<details><summary>4. 3 düğümlü bir kümede bir indeks 4 birincil shard ve 2 replica ile oluşturuluyor. Küme hangi renktedir? Bir düğüm çökerse ne olur?</summary>

Her shard'ın 3 kopyası vardır ve 3 düğüme birer tane konabilir; küme yeşildir. Bir düğüm çökerse her shard'ın 2 kopyası kalır, birincilleri kaybolanlarda replica birincil olur; bütün veri aranabilir, ama eksik kopyalar başka düğüme konamadığı için (aynı shard'ın iki kopyası aynı düğümde olamaz) küme sarı olur.
</details>

<details><summary>5. Her kopyanın kaybolma olasılığı %2 ise 20 shard'lı ve 1 replica'lı bir indekste en az bir shard'ın kaybolma olasılığı nedir?</summary>

$1 - (1 - 0{,}02^2)^{20} = 1 - 0{,}9996^{20} \approx 0{,}008$, yani yaklaşık binde 8. Replica olmasaydı $1 - 0{,}98^{20} \approx 0{,}332$ olurdu.
</details>

<details><summary>6. Bir ilanın yetenekleri [{ad: Python, yil: 3}, {ad: SQL, yil: 1}] nesne dizisi olarak indekslenmiş. "Python ve yil = 1" sorgusu neden bu ilanı bulur ve nasıl düzeltilir?</summary>

Varsayılan nesne dizisi alanları düzleştirir; indeks `ad` alanında Python ve SQL'i, `yil` alanında 3 ve 1'i birbirinden bağımsız görür ve iki koşul farklı nesnelerden sağlanır. Alanı `nested` türünde tanımlayıp `nested` sorgusu kullanmak her alt nesneyi ayrı tutar ve koşulların aynı nesnede sağlanmasını ister.
</details>

<details><summary>7. Neden Elasticsearch genellikle asıl veritabanı olarak değil, onun aranabilir kopyası olarak kullanılır?</summary>

Çok belgeli işlem desteği ve join yoktur, neredeyse gerçek zamanlıdır, alan türü değişiklikleri yeniden indeksleme gerektirir ve küme kırmızıya düştüğünde veri kaybı riski vardır. Asıl veriyi işlem destekli bir veritabanında tutup değişiklikleri Elasticsearch'e aktarmak, gerektiğinde dizini sıfırdan yeniden oluşturmayı mümkün kılar.
</details>

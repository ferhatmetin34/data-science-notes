## Bu konu neden önemli?

Bir yazılım sistemi büyüdükçe en önemli sorulardan biri şudur: **kodu ve sorumlulukları nasıl parçalara bölmeli?** Bu sorunun cevabı sistemin hızını, güvenilirliğini, ne kadar kolay değiştirilebildiğini ve kaç ekibin aynı anda üzerinde çalışabildiğini belirler.

Data engineer ve data scientist için bu konu iki yönden önemlidir:

- **Veri nereden geliyor?** Şirketin mimarisi, verinin nerede ve hangi biçimde üretildiğini belirler. Tek bir monolith tek bir veritabanı demektir. 30 mikroservis ise 30 ayrı veritabanı ve bir sürü event demektir.
- **Modelin nereye gidecek?** Bir ML modeli, mimarinin içinde bir servis ya da bir event tüketicisi olarak yaşar.

Bu sayfada üç temel mimari stilini, servislerin birbiriyle nasıl konuştuğunu ve API gateway'i inceleyeceğiz. Hep aynı örnek üzerinden ilerleyeceğiz: online bir kahve dükkânı.

> **Gerçek hayatta:** Bir restoran düşün. **Monolith**, her şeyi tek başına yapan bir aşçının mutfağıdır: hızlı başlar, koordinasyon gerektirmez, ama restoran büyüdükçe o aşçı darboğaz olur. **Microservices**, her biri kendi istasyonundan sorumlu aşçıların olduğu büyük bir mutfaktır: salata, ızgara, tatlı. Her istasyon kendi hızında çalışır ama aralarında iyi bir iletişim gerekir. **Event-driven** ise mutfaktaki sipariş fişi sistemidir: garson fişi asar ve gider; her istasyon fişte kendine düşen işi görür ve yapar. Garson, ızgaracının işini bitirmesini beklemez.

## 1. Monolith

Bütün uygulama tek bir kod tabanıdır, tek parça halinde deploy edilir ve genelde tek bir veritabanı kullanır. Kahve dükkânında ürünler, sepet, ödeme, stok, e-posta ve raporlar aynı uygulamanın içindedir.

**Artıları:**
- Başlaması ve anlaşılması kolay. Bütün kod tek yerde.
- Bir fonksiyon başka bir fonksiyonu doğrudan çağırır: ağ gecikmesi yoktur, ağ hatası yoktur.
- Tek veritabanında transaction kolaydır: "ödemeyi al **ve** stoğu düş" ya birlikte olur ya hiç olmaz.
- Test etmek, debug etmek ve deploy etmek basittir.

**Eksileri (büyüdükçe):**
- Küçük bir değişiklik için bile bütün uygulama yeniden deploy edilir.
- Bir bölümdeki hata (örneğin bellek sızıntısı) bütün uygulamayı çökertebilir.
- Sadece bir bölüm yoğunsa, yine bütün uygulamayı çoğaltmak gerekir.
- 50 geliştirici aynı kod tabanında çalışınca birbirlerinin işini bozmaya başlarlar.

## 2. Microservices

Uygulama, her biri tek bir iş alanından sorumlu küçük servislere bölünür: ürün servisi, sepet servisi, ödeme servisi, stok servisi, bildirim servisi. Her servis:

- ayrı deploy edilir,
- **kendi veritabanına** sahiptir (başka servis bu veritabanına doğrudan erişmez),
- diğer servislerle ağ üzerinden, API'ler ya da event'ler aracılığıyla konuşur,
- genelde tek bir ekibe aittir.

**Elle çözülmüş örnek: ölçeklemek.** Kampanya döneminde ürün arama trafiği 10 katına çıkıyor. Diğer bölümlerin yükü değişmiyor.

- *Monolith:* uygulamanın bir kopyası 8 GB bellek kullanıyor. 10 kat arama yükü için 10 kopya gerekir: 10 × 8 = **80 GB**.
- *Microservices:* arama servisinin bir kopyası 1 GB, geri kalan servislerin toplamı 7 GB. Sadece arama servisi 10 kopyaya çıkarılır: 10 × 1 + 7 = **17 GB**.

**Ama bedeli büyüktür.** Microservices şu sorunları getirir:

- **Ağ her şeyi zorlaştırır.** Bir fonksiyon çağrısı artık bir ağ isteğidir: yavaşlayabilir, zaman aşımına uğrayabilir ya da hata verebilir.
- **Availability çarpılır.** Bir istek senkron olarak 5 servisten geçiyorsa ve her biri %99,9 çalışıyorsa, toplam availability $0{,}999^5 \approx 0{,}995$ olur. Ayda 30 gün üzerinden tek servis yaklaşık **43 dakika** kapalı kalırken, 5 servislik zincir yaklaşık **3,6 saat** kapalı kalır.
- **Transaction yoktur.** "Ödemeyi al ve stoğu düş" iki ayrı servisin iki ayrı veritabanındadır. Biri başarılı olup diğeri başarısız olursa ne olacak? (Aşağıda saga konusuna bakacağız.)
- **İzlemek zorlaşır.** Bir sipariş 6 servisten geçiyorsa, hatanın nerede olduğunu bulmak için **distributed tracing** gerekir.

<!-- fig:chainavail -->

**Ne zaman hangisi?** Çoğu proje için iyi bir başlangıç **modular monolith**'tir: tek bir uygulama, ama içinde sınırları net çizilmiş modüller (ürün, sipariş, ödeme). Modüller birbirinin tablolarına doğrudan dokunmaz. Gerçekten gerekirse (bir modül çok farklı ölçeklenmesi gerekiyorsa ya da ayrı bir ekibe geçiyorsa) o modül servis olarak ayrılır.

> **Gerçek hayatta:** Bir sistemin yapısı genelde onu kuran organizasyonun yapısına benzer (bu gözleme **Conway yasası** denir). 4 kişilik bir ekibin 20 mikroservisi yönetmesi genelde kötü bir fikirdir: her kişiye 5 servisin deploy'u, izlenmesi ve nöbeti düşer. Microservices, birçok bağımsız ekibin aynı anda hızlı çalışabilmesi için icat edildi.

## 3. Event-driven architecture

Servisler birbirini doğrudan çağırmak yerine **event** yayınlar. Event, olmuş bir şeyin kaydıdır ve geçmiş zamanla adlandırılır: `SiparisVerildi`, `OdemeAlindi`, `StokBitti`.

- **Producer** event'i yayınlar ve kimin dinlediğini bilmez.
- **Broker** (Kafka, RabbitMQ, bulut kuyrukları) event'leri saklar ve dağıtır.
- **Consumer**'lar ilgilendikleri event'leri dinler ve kendi işlerini yapar.

Örnek: `SiparisVerildi` event'i yayınlanır. Stok servisi stoğu düşer, bildirim servisi e-posta gönderir, puan servisi sadakat puanı ekler, data platformu event'i lake'e yazar. Yarın yeni bir "öneri servisi" eklenirse, sipariş servisinde tek satır değiştirmeden aynı event'i dinlemeye başlar.

## Senkron ve asenkron iletişim

| | Senkron (request-response) | Asenkron (mesaj, event) |
|---|---|---|
| Nasıl? | A, B'yi çağırır ve cevabı bekler (REST, gRPC) | A mesajı bırakır ve yoluna devam eder |
| Benzetme | Telefon görüşmesi | E-posta ya da mektup |
| Bağımlılık | B kapalıysa A da çalışamaz | B kapalıysa mesajlar kuyrukta bekler |
| Gecikme | Zincirdeki bütün sürelerin toplamı | Sadece gerçekten beklenmesi gereken adım |
| Ne zaman? | Cevaba hemen ihtiyaç varsa ("ödeme onaylandı mı?") | Sonuç hemen gerekmiyorsa ("onay e-postası gönder") |
| Zorluk | Basit, ama kırılgan | Dayanıklı, ama izlemesi ve debug etmesi zor |

**Elle çözülmüş örnek.** Siparişi tamamlamak için ödeme (200 ms), stok (50 ms), e-posta (300 ms) ve puan (80 ms) servisleri çalışmalı. Sipariş servisinin kendi işi 10 ms.

- *Hepsi senkron:* müşteri 10 + 200 + 50 + 300 + 80 = **640 ms** bekler. E-posta servisi %10 hata veriyorsa, siparişlerin yaklaşık %10'u sırf bir e-posta yüzünden başarısız olur.
- *Ödeme senkron, gerisi event ile:* müşteri yaklaşık 10 + 200 + event'i yayınlamak için 15 = **225 ms** bekler. E-posta servisi çökse bile sipariş tamamlanır. E-postalar kuyrukta bekler ve servis düzelince gönderilir.

Ödeme neden hâlâ senkron? Çünkü müşteriye "siparişin alındı" demeden önce ödemenin gerçekten alındığını bilmek gerekir. Kural: **sadece cevabı gerçekten gereken şeyi bekle.**

<!-- sim:archlab -->

## Dağıtık sistemlerde transaction: saga

Microservices'te "ödemeyi al ve stoğu düş" tek bir veritabanı transaction'ı olamaz. Çözüm **saga**: işlem adımlara bölünür ve her adımın bir **geri alma (compensation)** adımı tanımlanır.

| Adım | Başarısız olursa geri alma |
|---|---|
| 1. Siparişi "beklemede" olarak oluştur | Siparişi iptal et |
| 2. Ödemeyi al | Ödemeyi iade et |
| 3. Stoğu düş | Stoğu geri ekle |
| 4. Siparişi "onaylandı" yap | — |

**Örnek:** ödeme alındı (2. adım) ama stok bitmiş (3. adım başarısız). Saga, 2. adımın geri alma işini (iade) ve 1. adımın geri alma işini (sipariş iptali) çalıştırır. Müşteri parasını geri alır ve "ürün tükendi" mesajı görür.

Saga iki şekilde yönetilir:

- **Choreography:** merkez yok; her servis bir event'e tepki verir ve yeni bir event yayınlar. Basit akışlar için iyidir, ama akış büyüdükçe takip etmek zorlaşır.
- **Orchestration:** bir orkestratör servis her adımı sırayla çağırır ve hata olunca geri almaları başlatır. Akış tek bir yerde görünür.

**Dual write sorunu ve outbox.** Bir servis hem kendi veritabanına yazıp hem de bir event yayınlıyorsa, ikisinden biri başarısız olabilir. Örneğin sipariş veritabanına yazıldı, ama event yayınlanamadı; stok hiç düşmedi. Çözüm **outbox pattern**: event, siparişle **aynı transaction** içinde veritabanındaki bir `outbox` tablosuna yazılır. Ayrı bir süreç bu tabloyu okuyup event'leri broker'a gönderir. Data engineering'de bu fikir, CDC (change data capture) ile çok yakından ilişkilidir.

## API gateway

Mobil uygulamanın 15 farklı servisin adresini bilmesi istenmez. **API gateway**, dışarıdan gelen bütün isteklerin girdiği tek kapıdır:

| Görev | Örnek |
|---|---|
| **Yönlendirme (routing)** | `/urunler/*` → ürün servisi, `/siparisler/*` → sipariş servisi |
| **Kimlik doğrulama** | Token bir kez kapıda kontrol edilir; servislerin her biri ayrı ayrı yapmaz |
| **Rate limiting** | Her kullanıcıya dakikada en fazla 100 istek |
| **Birleştirme** | Ana sayfa için 3 servisten veri alıp tek cevapta döndürmek |
| **Ortak işler** | Log, metrik, TLS sonlandırma, cache |

Dikkat edilmesi gereken nokta: gateway her isteğin geçtiği yer olduğu için tek başına bir darboğaz ya da tek arıza noktası olmamalıdır. Genelde birden çok kopya halinde ve bir load balancer arkasında çalışır.

## Diğer stiller kısaca

| Stil | Fikir | Örnek |
|---|---|---|
| **Layered (katmanlı)** | Sunum, iş mantığı ve veri katmanları üst üste | Klasik web uygulaması |
| **Serverless** | Kod küçük fonksiyonlar halinde; sunucu yönetimi bulut sağlayıcısında | "Bucket'a dosya gelince çalış" |
| **Service-oriented (SOA)** | Microservices'in öncülü; genelde ortak bir mesaj yolu (ESB) | Büyük kurumsal sistemler |
| **CQRS** | Yazma ve okuma için ayrı modeller | Yazma tarafı normalize, okuma tarafı rapora hazır |

## Data engineering ve ML'de nerede karşına çıkar

| Durum | Mimari kavram |
|---|---|
| Her mikroservisin kendi veritabanı var, analiz için hepsi birleşmeli | CDC ve event'lerle verileri lake ya da warehouse'a toplamak |
| Gerçek zamanlı fraud tespiti | `OdemeAlindi` event'ini dinleyen bir model servisi |
| Modeli production'a almak | Model, API gateway arkasında ayrı bir servis |
| Gece raporu yerine canlı dashboard | Event'leri streaming ile işlemek |
| Bir event'in şeması değişti, pipeline bozuldu | Schema registry ve data contract |

## Problemler ve çözümleri

**1. Dağıtık monolith.**
- *Tespit:* servisler ayrı ama bir özellik eklemek için her seferinde 4 servisi aynı anda değiştirip birlikte deploy etmek gerekiyor; servisler birbirinin veritabanını okuyor.
- *Çözüm:* servis sınırlarını iş alanlarına göre yeniden çiz; servisler arası iletişimi API ve event'lerle sınırla; gerekirse bazı servisleri birleştir.
- *Örnek:* sipariş servisi ödeme servisinin tablosunu doğrudan okuyor. Ödeme ekibi bir sütunun adını değiştirince sipariş servisi çöktü.

**2. Senkron zincir yüzünden sistem kırılgan.**
- *Tespit:* tek bir yan servis (e-posta, öneri) yavaşlayınca bütün sipariş akışı yavaşlıyor ya da hata veriyor.
- *Çözüm:* cevabı gerekmeyen işleri async yap; senkron çağrılara timeout, retry ve **circuit breaker** ekle (arka arkaya hata veren servise bir süre istek atmayı bırakmak).
- *Örnek:* yukarıdaki simülasyonda e-posta servisi %30 hata verince senkron mimaride siparişlerin yaklaşık %30'u kayboluyor; async mimaride hiçbiri.

**3. Event kayboluyor ya da iki kez işleniyor.**
- *Tespit:* stok sayıları siparişlerle tutmuyor; aynı e-posta iki kez gidiyor.
- *Çözüm:* outbox pattern ile event'i güvenle yayınla; consumer'ları **idempotent** yap (her event'in id'sini kaydet ve aynı id gelirse işleme).
- *Örnek:* consumer event'i işledi ama "işledim" bilgisini kaydedemeden çöktü. Yeniden başlayınca aynı event'i tekrar işledi ve müşteriye iki puan yüklendi.

**4. Bir hatanın nerede olduğunu kimse bulamıyor.**
- *Tespit:* "sipariş yavaş" şikâyeti var ama her servisin kendi log'u normal görünüyor.
- *Çözüm:* her isteğe bir **trace id** ver ve bütün servislerde log'la; distributed tracing araçları kullan.
- *Örnek:* trace, gecikmenin aslında puan servisinin çağırdığı eski bir veritabanı sorgusundan geldiğini gösterdi.

**5. Erken microservices.**
- *Tespit:* küçük bir ekip, ürün daha netleşmeden onlarca servis yönetiyor; zamanın çoğu altyapıya gidiyor.
- *Çözüm:* modular monolith ile başla; bir modülü servis olarak ayırmak için somut bir sebep bekle (farklı ölçekleme ihtiyacı, ayrı ekip, farklı teknoloji).
- *Örnek:* 3 kişilik bir girişim 12 servisle başladı; her yeni özellik 3 servisi değiştirmeyi gerektirdi ve deploy'lar haftalar sürdü.

## Sık yapılan hatalar

- **Microservices'i her zaman daha iyi sanmak.** Microservices bir organizasyon ve ölçek çözümüdür; küçük ekipler için genelde yük getirir.
- **Servislerin bir veritabanını paylaşması.** Bu, servisleri gizlice birbirine bağlar.
- **Her şeyi async yapmak.** Kullanıcının hemen cevap beklediği yerde (ödeme onayı) async akış kafa karıştırır.
- **Event'lerin şemasını belgelememek.** Event'ler servisler arasındaki sözleşmedir; değişiklikleri kontrollü yapılmalıdır.

## Kendini test et

<details><summary><b>1. Bir istek senkron olarak 8 servisten geçiyor ve her biri %99,9 availability'ye sahip. Toplam availability yaklaşık nedir?</b></summary>

$0{,}999^8 \approx$ **%99,2**. Ayda 30 gün üzerinden yaklaşık 0,8% × 43.200 dakika ≈ 345 dakika, yani yaklaşık **5,7 saat** kapalı kalma demektir.
</details>

<details><summary><b>2. Kullanıcı "sipariş ver"e bastığında ödeme, stok ve "teşekkür" e-postası çalışmalı. Hangisi senkron, hangisi async olmalı? Neden?</b></summary>

**Ödeme senkron** olmalı, çünkü kullanıcıya "siparişin alındı" demeden önce paranın gerçekten çekildiğini bilmek gerekir. **E-posta async** olabilir, çünkü birkaç saniye gecikmesi sorun değildir ve e-posta servisinin hatası siparişi bozmamalıdır. Stok genelde ödemeyle birlikte rezerve edilir (senkron ya da saga içinde), çünkü tükenmiş bir ürünün satılmaması gerekir.
</details>

<details><summary><b>3. Saga'da 3 adım var: siparişi oluştur, ödemeyi al, kargoyu planla. Kargo planlaması başarısız oldu. Hangi geri alma adımları, hangi sırayla çalışır?</b></summary>

Tersten: önce **ödemenin iadesi** (2. adımın geri alması), sonra **siparişin iptali** (1. adımın geri alması).
</details>

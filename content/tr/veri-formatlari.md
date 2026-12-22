## Bu konu neden var?

Bir veri hattında veri sürekli bir yerden başka bir yere gider: bir uygulama olayları bir mesaj kuyruğuna yazar, bir iş bunları okuyup dosyalara döker, bir sorgu motoru bu dosyaları tarar, bir model eğitimi onları belleğe yükler. Her adımda veri bir **formatta** yazılır ve okunur. Format seçimi göründüğünden çok daha fazlasını belirler: dosyanın ne kadar yer kaplayacağını, bir sorgunun diskten ne kadar okuyacağını, sayıların sayı, tarihlerin tarih olarak kalıp kalmayacağını ve yarın bir sütun eklendiğinde eski programların çalışmaya devam edip etmeyeceğini.

Bu sayfa en yaygın dört formatı (CSV, JSON, Avro, Parquet) ve yakın akrabalarını (Protobuf, ORC) karşılaştırır. Formatların içinde ne olduğunu, sıkıştırmanın nasıl çalıştığını, Parquet'in yalnızca gereken veriyi nasıl okuduğunu ve şema değiştiğinde neyin bozulup neyin bozulmadığını anlatır. Örnekler bir bisiklet paylaşım sisteminin 200.000 yolculuk kaydı üzerinde ölçülmüştür. Satır ve sütun tabanlı depolamanın genel mantığı [OLTP vs OLAP](#oltp-olap), Parquet dosyalarını tablolara dönüştüren Iceberg ve Delta Lake gibi table format'lar [Lakehouse](#lakehouse) sayfasındadır.

## Formatları ayıran dört soru

Her formatı dört soruyla tanımlamak mümkündür:

- **Metin mi, ikili (binary) mi?** Metin formatlar (CSV, JSON) bir editörle açılıp okunabilir ama sayıları ve tarihleri karakter dizisi olarak saklar; hem yer kaplar hem okunurken yeniden çözülmeleri gerekir. İkili formatlar (Avro, Parquet, Protobuf) sayıları makinenin kullandığı biçimde, sıkı paketlenmiş olarak saklar.
- **Satır mı, sütun mu?** Satır tabanlı formatlar (CSV, JSON, Avro) bir kaydın bütün alanlarını yan yana yazar; bir kaydı bütün olarak yazmak ve okumak kolaydır. Sütun tabanlı formatlar (Parquet, ORC) bir sütunun bütün değerlerini yan yana yazar; birkaç sütunu milyonlarca satırda okumak ve aynı türden değerleri sıkıştırmak kolaydır.
- **Şema nerede?** CSV'de şema yoktur (en fazla bir başlık satırı), JSON'da alan adları her kayıtta tekrar eder ama türler belirsizdir. Avro ve Parquet şemayı dosyanın içinde taşır; okuyan program her sütunun adını ve türünü bilir.
- **Bölünebilir (splittable) mi?** Büyük bir dosyanın birden çok işlemci tarafından parçalar halinde okunabilmesi. Düz CSV ve JSON Lines satır sınırından bölünebilir, ama gzip ile sıkıştırılmış bir CSV baştan sona tek parça okunmak zorundadır. Avro ve Parquet içlerindeki bloklar sayesinde sıkıştırılmış halde bile bölünebilir.

| Format | Metin/ikili | Düzen | Şema | Sıkıştırılmış halde bölünebilir | Tipik kullanım |
|---|---|---|---|---|---|
| **CSV** | metin | satır | yok | hayır (gzip ile) | Elle açılan küçük dosyalar, sistemler arası basit aktarım, Excel |
| **JSON / JSON Lines** | metin | satır | örtük (alan adları her kayıtta) | hayır (gzip ile) | API'ler, loglar, iç içe yapılı olaylar |
| **Avro** | ikili | satır | dosyanın başında, zorunlu | evet | Kafka mesajları, akış verisi, ham veri katmanı, şeması değişen kayıtlar |
| **Protobuf** | ikili | satır (tek mesaj) | ayrı `.proto` dosyasında | (dosya formatı değil) | Servisler arası iletişim (gRPC), mesajlar |
| **Parquet** | ikili | sütun | dosyanın sonunda (footer) | evet | Data lake, analitik sorgular, ML eğitim verisi |
| **ORC** | ikili | sütun | dosyanın sonunda | evet | Hive ve Hadoop ekosistemi |

**Kısaca:** Metin formatlar okunabilir ama büyük ve türsüzdür; satır tabanlı ikili formatlar (Avro) kayıt kayıt yazmaya ve akışa, sütun tabanlı ikili formatlar (Parquet) analize uygundur.

## Ölçerek karşılaştırma: aynı veri, dokuz biçim

200.000 bisiklet yolculuğu (yolculuk numarası, başlangıç zamanı, istasyon, süre, üye tipi, elektrikli mi, ücret) dokuz farklı biçimde yazıldı. Boyutlar (Python bölümünde ölçüldü):

| Biçim | Boyut (MB) | CSV'ye göre |
|---|---|---|
| CSV | 12,92 | 1,000 |
| CSV + gzip | 2,62 | 0,203 |
| JSON Lines | 31,12 | 2,409 |
| JSON Lines + gzip | 3,02 | 0,234 |
| Avro | 9,62 | 0,745 |
| Avro + deflate | 3,22 | 0,249 |
| Parquet (sıkıştırmasız) | 5,05 | 0,391 |
| Parquet + snappy | 3,91 | 0,303 |
| Parquet + zstd | 2,74 | 0,212 |

**Tablo nasıl okunur?** JSON Lines en büyüktür (CSV'nin 2,4 katı), çünkü her satırda yedi alan adını yeniden yazar ve zamanı uzun bir metin olarak saklar. Avro alan adlarını yalnızca bir kez, şemada tutar ve sayıları ikili yazdığı için CSV'den küçüktür. Sıkıştırmasız Parquet bile CSV'nin %39'u kadardır, çünkü aynı sütunun değerlerini yan yana koyduğu için onlara türüne uygun kodlamalar uygular (aşağıda). Şaşırtıcı görünen satır CSV + gzip'tir: Parquet + zstd'den bile biraz küçüktür. Ama boyut tek ölçüt değildir: sıkıştırılmış CSV'nin türü yoktur, bölünemez ve tek bir sütun istense bile baştan sona açılıp çözülmek zorundadır. Parquet ise aşağıda göreceğimiz gibi dosyanın yalnızca küçük bir kısmını okuyabilir.

## CSV: herkesin konuştuğu ama hiçbir şeyi garanti etmeyen format

**CSV** (comma-separated values) her satırı bir kayıt, virgülle ayrılmış her değeri bir alan olarak yazar. Her araç okuyabildiği için sistemler arasında ortak dildir. Ama "CSV" tek bir standart değil, bir alışkanlıktır: ayırıcı virgül, noktalı virgül ya da sekme olabilir, metin içinde ayırıcı geçerse tırnak gerekir, satır sonu ve karakter kodlaması (UTF-8 mi, Windows-1254 mü) dosyadan dosyaya değişir.

En büyük sorunu, türlerin dosyada olmamasıdır; okuyan program her değerin ne olduğunu tahmin eder. Aynı iki satırı yazıp pandas ile okuduğumuzda:

| Sütun | Yazılan | Okunan | Ne oldu? |
|---|---|---|---|
| posta_kodu | "06100" | 6100 (int) | Baştaki sıfır kayboldu; Ankara posta kodu artık geçersiz |
| telefon | "05321112233" | 5321112233 (int) | Baştaki sıfır kayboldu, telefon sayıya dönüştü |
| tutar | "1.250,50" | "1.250,50" (metin) | Türkçe ondalık biçimi sayı olarak tanınmadı |
| tarih | "03/04/2026" | "03/04/2026" (metin) | 3 Nisan mı, 4 Mart mı? Dosya bunu söylemiyor |

Bu sorunların her biri okurken tür belirtilerek çözülebilir, ama bu bilgi dosyada değil, okuyan kişinin kafasındadır. Kimlik numaraları, posta kodları ve telefonlar metin olarak; tutarlar nokta ondalıklı olarak; tarihler ISO 8601 biçiminde (2026-04-03) yazılmalıdır.

**Güçlü yanı:** Evrensel, insan tarafından okunabilir, Excel'de açılır. **Zayıf yanı:** Şema ve tür yok, büyük, yavaş çözülür, sütun seçimi yapılamaz, iç içe yapı tutamaz.

## JSON ve JSON Lines

**JSON** her kaydı alan adı–değer çiftleriyle yazar ve iç içe yapıları (liste, nesne) doğal olarak taşır. API'lerin ve web uygulamalarının ortak dilidir. Veri dosyalarında genellikle **JSON Lines** (NDJSON) kullanılır: her satırda bağımsız bir JSON nesnesi. Bu sayede dosya satır satır okunabilir ve sonuna yeni kayıt eklenebilir; tek büyük bir JSON dizisi ise bütünüyle belleğe alınmadan işlenemez.

JSON'un tür sistemi sınırlıdır: metin, sayı, doğru/yanlış, null, liste ve nesne. Tarih türü yoktur (metin olarak yazılır), tamsayı ile ondalıklı sayı ayrılmaz ve çok büyük tamsayılar bazı dillerde hassasiyet kaybeder. Alan adları her kayıtta tekrar ettiği için büyüktür; ölçümde CSV'nin 2,4 katı çıktı.

**Güçlü yanı:** İç içe veri, esneklik, her dilde destek, okunabilirlik. **Zayıf yanı:** Büyük, türleri zayıf, şema yok; analitik sorgular için yavaş.

## Avro: şemalı, satır tabanlı, değişime hazır

**Avro**, Apache Hadoop projesinden çıkmış satır tabanlı bir ikili formattır. Her dosya başında JSON ile yazılmış şemasını taşır; ardından kayıtlar ikili olarak ve bloklar halinde gelir. Alan adları kayıtlarda tekrar etmez, değerler şemadaki sıraya göre yazılır. Bu yüzden okuyucunun şemayı bilmesi zorunludur; şema da zaten dosyadadır.

```json
{"type": "record", "name": "Yolculuk", "fields": [
  {"name": "yolculuk_id", "type": "long"},
  {"name": "baslangic", "type": {"type": "long", "logicalType": "timestamp-millis"}},
  {"name": "istasyon", "type": "string"},
  {"name": "elektrikli", "type": "boolean"},
  {"name": "kask", "type": "boolean", "default": false}
]}
```

Avro'nun asıl gücü **schema evolution**'dır: yazan programın şeması ile okuyan programın şeması farklı olabilir ve Avro ikisini belirli kurallarla eşleştirir (schema resolution). Bu, Kafka gibi akış sistemlerinde çok değerlidir: bir servis mesaj şemasını güncellediğinde, diğer servisler aynı anda güncellenmek zorunda kalmaz. Bu sistemlerde şemalar genellikle merkezi bir **schema registry**'de tutulur; her mesaj şemanın kendisi yerine onun kısa bir numarasını taşır ve registry yeni bir şema sürümünün uyumluluk kurallarına uyup uymadığını kontrol eder.

**Protobuf** (Protocol Buffers) benzer bir amaca hizmet eder: şema ayrı bir `.proto` dosyasında tanımlanır, her alanın bir numarası vardır ve mesajlar çok küçük ve hızlıdır. Daha çok servisler arası iletişimde (gRPC) kullanılır; bir dosya formatından çok bir mesaj formatıdır.

**Güçlü yanı:** Küçük ve hızlı yazma, kayıt kayıt akışa uygun, şema evolution kuralları net, bölünebilir. **Zayıf yanı:** İnsan tarafından okunamaz; satır tabanlı olduğu için analitik sorgularda bütün kaydı okur.

## Parquet: analiz için sütun tabanlı format

**Parquet**, analitik iş yükleri için tasarlanmış sütun tabanlı bir formattır ve bugün data lake'lerin, Spark, Trino, DuckDB ve bulut veri ambarlarının ortak dilidir. Bir Parquet dosyasının iç yapısı katmanlıdır:

```mermaid
flowchart TB
    F["Parquet dosyası"] --> RG1["Row group 1<br/>50.000 satır"]
    F --> RG2["Row group 2"]
    F --> RGn["..."]
    F --> FT["Footer<br/>şema, her row group ve<br/>sütun için min/max, null sayısı"]
    RG1 --> C1["Column chunk: baslangic"]
    RG1 --> C2["Column chunk: istasyon"]
    RG1 --> C3["Column chunk: ucret"]
    C2 --> P1["Page'ler<br/>dictionary + kodlanmış değerler"]
```

**Grafik nasıl okunur?** Dosya önce satır gruplarına (**row group**) bölünür; her row group'un içinde her sütunun değerleri kendi parçasında (**column chunk**) yan yana durur; column chunk'lar da küçük sayfalara (**page**) ayrılır. Dosyanın sonundaki **footer** şemayı ve her row group'taki her sütunun **istatistiklerini** (en küçük ve en büyük değer, null sayısı) tutar. Bir okuyucu önce footer'ı okur ve neyi okuması gerektiğine oradan karar verir.

### Kodlama ve sıkıştırma

Aynı sütunun değerleri yan yana olduğu için Parquet onlara türüne uygun **encoding**'ler uygular, sonra genel amaçlı bir sıkıştırma (codec) ekler:

- **Dictionary encoding:** Az sayıda farklı değeri olan sütunlarda her değer bir kez sözlüğe yazılır, satırlarda yalnızca küçük numarası tutulur. Örnekteki `istasyon` sütununda 150 farklı istasyon adı vardır; 200.000 satırlık sütun snappy ile yalnızca 0,20 MB tutar.
- **Run-length encoding (RLE):** Art arda tekrar eden değerler "değer, kaç kez" olarak yazılır; sıralı ya da az değerli sütunlarda çok etkilidir.
- **Delta encoding:** Art arda gelen değerlerin farkları yazılır; artan kimlikler ve zaman damgaları için uygundur.

Genel amaçlı codec'ler arasında bir hız–boyut takası vardır:

| Codec | Sıkıştırma oranı | Hız | Tipik kullanım |
|---|---|---|---|
| **snappy** | orta | çok hızlı | Parquet'in çoğu araçta varsayılanı; sık okunan veri |
| **zstd** | yüksek | hızlı, seviyesi ayarlanabilir | Depolama maliyetinin önemli olduğu yerler; giderek yeni varsayılan |
| **gzip / deflate** | yüksek | yavaş | Eski sistemlerle uyum, arşiv |
| **lz4** | düşük–orta | en hızlı | Gecikmenin kritik olduğu akışlar |

Ölçümde Parquet + zstd, Parquet + snappy'den %30 daha küçük çıktı (2,74 MB'a karşı 3,91 MB).

### Yalnızca gerekeni okumak: projection ve predicate pushdown

Parquet'in büyük avantajı, sorgunun ihtiyacı olmayan veriyi hiç okumamasıdır. Bunun iki yolu vardır.

**Projection (sütun seçimi):** Sorgu yalnızca `istasyon` ve `ucret` sütunlarını istiyorsa okuyucu yalnızca bu sütunların column chunk'larını okur. Örnek dosyada bütün sütunlar 3,91 MB, bu iki sütun 0,68 MB tutar: dosyanın beşte birinden azı.

**Predicate pushdown (row group atlama):** Sorgunun bir filtresi varsa ("25 Haziran ve sonrası"), okuyucu footer'daki min/max istatistiklerine bakar ve bu aralığa hiç değeri düşmeyen row group'ları atlar. Bunun işe yaraması için verinin filtre sütununa göre sıralı ya da kümelenmiş yazılması gerekir:

| Dosyadaki satır sırası | Okunması gereken row group |
|---|---|
| Zamana göre sıralı | 4'te 1 |
| Karışık | 4'te 4 |

Sıralı dosyada her row group yaklaşık bir haftayı kapsar ve son hafta dışındakiler atlanır. Karışık dosyada her row group ayın bütün günlerinden satır içerdiği için min/max aralığı her zaman filtreyle kesişir ve hiçbir row group atlanamaz. Bu yüzden Parquet dosyaları yazılırken en sık filtrelenen sütuna göre sıralamak (ya da dosyaları o sütuna göre klasörlere bölmek, **partitioning**) büyük kazanç sağlar. Simülasyonun ilk modu bu iki etkinin birlikte nasıl çalıştığını gösterir.

**Row group boyutu** bir takastır: büyük row group'lar daha iyi sıkıştırılır ve daha az footer bilgisi gerektirir, küçük row group'lar daha ince atlamaya izin verir. Spark gibi araçlarda tipik hedef 128 MB civarıdır. Çok sayıda küçük dosya ise her biri için ayrı açma ve footer okuma maliyeti getirdiği için en sık karşılaşılan performans sorunlarından biridir (**small files problem**).

**ORC**, Hive ekosisteminden gelen ve Parquet'e çok benzeyen bir sütun tabanlı formattır (stripe'lar, index'ler, istatistikler). Bugün yeni projelerde Parquet daha yaygındır.

**Güçlü yanı:** Küçük, analitik sorgularda çok hızlı, şema ve türler dosyada, araç desteği geniş. **Zayıf yanı:** Kayıt kayıt eklemeye uygun değildir (dosya bir kez yazılır, değiştirilemez), tek bir satırı güncellemek dosyayı yeniden yazmak demektir; bu sorunları Iceberg ve Delta Lake gibi table format'lar çözer.

**Kısaca:** Parquet veriyi row group, column chunk ve page olarak düzenler, footer'daki istatistiklerle gereksiz row group'ları atlar ve yalnızca istenen sütunları okur. Kazancın büyük kısmı, sorgunun istediği sütunların azlığından ve verinin filtre sütununa göre sıralı yazılmasından gelir.

## Schema evolution: şema değişince ne bozulur?

Veri yıllarca yaşar, şeması ise değişir: yeni bir alan eklenir, bir alan kaldırılır, bir sayının türü genişletilir. Bir şema değişikliğinin güvenli olup olmadığı iki soruyla ölçülür:

- **Backward compatibility:** Yeni şemayı kullanan okuyucu, eski şemayla yazılmış veriyi okuyabilir mi? Raporlama işi güncellendiğinde geçmiş dosyaları okuyabilmesi için gerekir.
- **Forward compatibility:** Eski şemayı kullanan okuyucu, yeni şemayla yazılmış veriyi okuyabilir mi? Mesajı üreten servis güncellendiğinde, henüz güncellenmemiş tüketicilerin çalışmaya devam etmesi için gerekir.
- **Full compatibility:** İkisinin birden sağlanması.

Avro ile her değişiklik iki yönde de denendi (Python bölümünde fastavro ile):

| Değişiklik | Backward (yeni okur eskiyi) | Forward (eski okur yeniyi) | Full |
|---|---|---|---|
| Varsayılanlı alan ekle | evet | evet | evet |
| Varsayılansız alan ekle | hayır | evet | hayır |
| Varsayılanlı alanı sil | evet | evet | evet |
| Varsayılansız alanı sil | evet | hayır | hayır |
| Alan adını değiştir (alias ile) | evet | hayır | hayır |
| int → long | evet | hayır | hayır |
| int → string | hayır | hayır | hayır |
| Enum'a değer ekle | evet | hayır | hayır |

**Tablo nasıl okunur?** Tek bir kural tabloyu büyük ölçüde açıklar: okuyucu, beklediği ama veride bulamadığı her alan için bir varsayılan değere ihtiyaç duyar; veride olup kendisinin beklemediği alanları ise görmezden gelir. Bu yüzden **varsayılan değeri olan alanları eklemek ve silmek** her iki yönde de güvenlidir ve şema tasarımında her yeni alana varsayılan vermek iyi bir alışkanlıktır. Tür değişikliklerinde yalnızca kayıpsız genişletmeler (int → long, float → double) bir yönde izinlidir; anlam değiştiren dönüşümler (int → string) hiçbir yönde otomatik değildir. Bir alanın adını değiştirmek aslında sil-ve-ekle demektir; yeni şemadaki alias eski adı tanıyarak backward uyumu korur.

Diğer formatlarda durum farklıdır. CSV sütunları sırasına ya da başlığına göre eşleştirildiği için ortaya bir sütun eklemek eski okuyucuları sessizce bozabilir. JSON'da eksik alanlar uygulamanın kendi kontrolüne kalır. Parquet her dosyada kendi şemasını taşır; farklı şemalı dosyalar birlikte okunurken araçlar şemaları birleştirebilir (schema merging), ama bir sütunun türünü değiştirmek ya da yeniden adlandırmak eski dosyalarla sorun çıkarır. Iceberg ve Delta Lake gibi table format'lar sütunları kimlik numarasıyla izleyerek ekleme, silme ve yeniden adlandırmayı dosyaları yeniden yazmadan güvenli hale getirir.

**Kısaca:** Her yeni alana varsayılan değer ver, alan silerken varsayılanı olduğundan emin ol, türleri yalnızca genişlet. Hangi yönün (backward, forward) gerektiğini, önce kimin güncelleneceği belirler.

## Hangi format ne zaman?

| Durum | Uygun format | Neden? |
|---|---|---|
| İş biriminden gelen küçük bir liste, Excel'de açılacak çıktı | CSV (UTF-8, ISO tarih, nokta ondalık) | Evrensel ve okunabilir |
| API cevabı, uygulama logları, iç içe olaylar | JSON / JSON Lines | Esnek yapı, her dilde destek |
| Kafka mesajları, servisler arası olay akışı, şeması değişen kayıtlar | Avro (schema registry ile) ya da Protobuf | Küçük, hızlı, şema evolution kuralları |
| Data lake'te analitik tablolar, ML eğitim verisi | Parquet (snappy ya da zstd) | Sütun seçimi, row group atlama, iyi sıkıştırma |
| Güncellenen, silinen, zamanda geriye dönülen data lake tabloları | Parquet + Iceberg / Delta Lake | Transaction, schema evolution, time travel |
| Ham veri katmanı (kaynak geldiği gibi saklanacak) | Avro ya da kaynağın kendi formatı + sıkıştırma | Kayıt kayıt yazma, değişime dayanıklılık |

## Artıları ve eksileri

| Format | Artıları | Eksileri |
|---|---|---|
| **CSV** | Evrensel, okunabilir, basit | Tür ve şema yok, yerel ayar sorunları, büyük, sütun seçimi yok |
| **JSON Lines** | İç içe yapı, esnek, okunabilir | En büyük format, tür sistemi zayıf, analizde yavaş |
| **Avro** | Şema dosyada, net evolution kuralları, kayıt kayıt yazma, bölünebilir | Okunamaz, analizde bütün satırı okur |
| **Parquet** | Küçük, sütun seçimi ve row group atlama, türler dosyada | Kayıt eklemeye ve güncellemeye uygun değil, küçük dosya sorunu |

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş | Bu sayfada |
|---|---|---|---|
| Varsayılan codec | Birçok araç ve kaynak Parquet için snappy'yi önerir (hız) | Güncel kaynaklar ve bazı araçlar zstd'yi önerir; benzer hızda daha iyi sıkıştırma sağladığını belirtir | Ölçümde zstd %30 daha küçük; ikisi de anlatıldı |
| Row group boyutu | Spark ve Parquet belgeleri 128 MB–1 GB gibi büyük row group'lar önerir | DuckDB ve bazı sorgu motorları daha ince atlama ve paralellik için daha küçük gruplarla iyi çalışır | Takas olarak anlatıldı, okuyan motora göre seçilmeli |
| Avro mı Protobuf mu? | Veri mühendisliği kaynakları Avro'yu (Kafka, Hadoop uyumu, şema dosyada) öne çıkarır | Servis odaklı kaynaklar Protobuf'u (hız, gRPC, kod üretimi) öne çıkarır | Avro veri hatları, Protobuf servisler arası iletişim için |
| Uyumluluk modu | Confluent schema registry varsayılan olarak backward modunu kullanır | Bazı ekipler üretici ve tüketicilerin bağımsız güncellenmesi için full uyumluluğu varsayılan yapar | Kimin önce güncelleneceğine göre seçilmeli |
| CSV'nin yeri | Bazı kaynaklar CSV'yi veri hatlarından tamamen çıkarmayı önerir | Pratik kaynaklar dış sistemlerle alışveriş için kaçınılmaz olduğunu, kurallarla kullanılmasını önerir | Sınırlarda kullan, içeride tipli formata çevir |

<!-- sim -->

## Python ile

Aşağıdaki kod sayfadaki ölçümleri üretir: aynı 200.000 satırın dokuz biçimdeki boyutu, CSV'de türlerin nasıl kaybolduğu, Parquet'te sütun seçimi ve row group atlama, Avro'da yeni bir alan eklendiğinde eski ve yeni okuyucuların davranışı ve sekiz şema değişikliğinin iki yöndeki uyumluluğu. Dosya boyutları kütüphane sürümüne göre biraz değişebilir.

```python
import io, gzip, json, time, os, tempfile
import numpy as np
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq
import fastavro
pd.set_option("display.width", 200)

# Bisiklet paylaşım sisteminin yolculuk kayıtları: 200.000 satır
rng = np.random.default_rng(3)
n = 200_000
istasyonlar = np.array([f"İstasyon {i:03d}" for i in range(150)])
df = pd.DataFrame({
    "yolculuk_id": np.arange(n, dtype=np.int64),
    "baslangic": pd.Timestamp("2026-06-01") + pd.to_timedelta(np.sort(rng.integers(0, 30 * 86400, n)), unit="s"),
    "istasyon": istasyonlar[rng.integers(0, 150, n)],
    "sure_dk": np.round(rng.gamma(2.0, 9.0, n), 1),
    "uye_tipi": rng.choice(["abone", "tek seferlik"], n, p=[0.7, 0.3]),
    "elektrikli": rng.random(n) < 0.35,
    "ucret": np.round(rng.gamma(2.0, 9.0, n) * 1.5, 2),
})

d = tempfile.mkdtemp()
def yaz_csv(p, gz=False):
    df.to_csv(p, index=False, compression="gzip" if gz else None)
def yaz_jsonl(p, gz=False):
    df.to_json(p, orient="records", lines=True, date_format="iso", force_ascii=False, compression="gzip" if gz else None)
sema = {"type": "record", "name": "Yolculuk", "fields": [
    {"name": "yolculuk_id", "type": "long"}, {"name": "baslangic", "type": {"type": "long", "logicalType": "timestamp-millis"}},
    {"name": "istasyon", "type": "string"}, {"name": "sure_dk", "type": "double"}, {"name": "uye_tipi", "type": "string"},
    {"name": "elektrikli", "type": "boolean"}, {"name": "ucret", "type": "double"}]}
kayitlar = df.to_dict("records")
def yaz_avro(p, codec="null"):
    with open(p, "wb") as f:
        fastavro.writer(f, fastavro.parse_schema(sema), kayitlar, codec=codec)
tablo = pa.Table.from_pandas(df, preserve_index=False)
def yaz_parquet(p, codec):
    pq.write_table(tablo, p, compression=codec, row_group_size=50_000)

bicimler = [("CSV", "a.csv", lambda p: yaz_csv(p)), ("CSV + gzip", "a.csv.gz", lambda p: yaz_csv(p, True)),
            ("JSON Lines", "a.jsonl", lambda p: yaz_jsonl(p)), ("JSON Lines + gzip", "a.jsonl.gz", lambda p: yaz_jsonl(p, True)),
            ("Avro", "a.avro", lambda p: yaz_avro(p)), ("Avro + deflate", "b.avro", lambda p: yaz_avro(p, "deflate")),
            ("Parquet (sıkıştırmasız)", "a.parquet", lambda p: yaz_parquet(p, "none")),
            ("Parquet + snappy", "b.parquet", lambda p: yaz_parquet(p, "snappy")), ("Parquet + zstd", "c.parquet", lambda p: yaz_parquet(p, "zstd"))]
boyut = {}
for ad, dosya, f in bicimler:
    f(os.path.join(d, dosya)); boyut[ad] = os.path.getsize(os.path.join(d, dosya)) / 1e6
sonuc = pd.DataFrame({"boyut (MB)": boyut}).round(2)
sonuc["CSV'ye göre"] = (sonuc["boyut (MB)"] / sonuc.loc["CSV", "boyut (MB)"]).round(3)
print(sonuc)

# 2) CSV'nin tür sorunu: aynı satırlar yazılıp okununca ne kaybolur?
ham = pd.DataFrame({"posta_kodu": ["06100", "35220"], "telefon": ["05321112233", "05332223344"],
                    "tutar": ["1.250,50", "980,00"], "tarih": ["03/04/2026", "12/05/2026"]})
buf = io.StringIO(); ham.to_csv(buf, index=False); buf.seek(0)
okunan = pd.read_csv(buf)
print(okunan.dtypes.to_dict())
print(okunan.to_dict("records"))

# 3) Parquet içinden yalnızca gerekenleri okumak: sütun seçimi ve row group atlama
pf = pq.ParquetFile(os.path.join(d, "b.parquet"))
print("row group sayısı:", pf.num_row_groups, "| row group başına satır:", pf.metadata.row_group(0).num_rows)
def sutun_bayt(cols):
    return sum(pf.metadata.row_group(i).column(j).total_compressed_size
               for i in range(pf.num_row_groups) for j in range(pf.metadata.num_columns)
               if pf.metadata.row_group(i).column(j).path_in_schema in cols) / 1e6
print(f"bütün sütunlar {sutun_bayt(df.columns):.2f} MB | yalnızca istasyon ve ucret {sutun_bayt(['istasyon', 'ucret']):.2f} MB")
# Filtre: 25 Haziran ve sonrası. Veri zamana göre sıralı yazıldığı için row group'ların min/max istatistiği işe yarar
def okunacak_rg(dosya, kolon, esik):
    m = pq.ParquetFile(dosya).metadata; j = [m.schema.column(k).name for k in range(m.num_columns)].index(kolon)
    return sum(m.row_group(i).column(j).statistics.max >= esik for i in range(m.num_row_groups)), m.num_row_groups
esik = pd.Timestamp("2026-06-25")
karisik = os.path.join(d, "karisik.parquet")
pq.write_table(pa.Table.from_pandas(df.sample(frac=1, random_state=1), preserve_index=False), karisik, row_group_size=50_000)
print("sıralı dosyada okunacak row group:", okunacak_rg(os.path.join(d, "b.parquet"), "baslangic", esik),
      "| karışık dosyada:", okunacak_rg(karisik, "baslangic", esik))

# 4) Schema evolution (Avro): yeni sürüm şema bir alan ekliyor
eski = {"type": "record", "name": "Yolculuk", "fields": [{"name": "yolculuk_id", "type": "long"}, {"name": "sure_dk", "type": "double"}]}
yeni_varsayilanli = {"type": "record", "name": "Yolculuk", "fields": eski["fields"] + [{"name": "kask", "type": "boolean", "default": False}]}
yeni_varsayilansiz = {"type": "record", "name": "Yolculuk", "fields": eski["fields"] + [{"name": "kask", "type": "boolean"}]}
eski_veri = io.BytesIO(); fastavro.writer(eski_veri, fastavro.parse_schema(eski), [{"yolculuk_id": 1, "sure_dk": 12.5}])
def oku(veri, okuyucu):
    veri.seek(0)
    try:
        return list(fastavro.reader(veri, reader_schema=fastavro.parse_schema(okuyucu)))
    except Exception as e:
        return f"hata: {type(e).__name__}"
print("eski veri, yeni şema (varsayılanlı):", oku(eski_veri, yeni_varsayilanli))
print("eski veri, yeni şema (varsayılansız):", oku(eski_veri, yeni_varsayilansiz))
yeni_veri = io.BytesIO(); fastavro.writer(yeni_veri, fastavro.parse_schema(yeni_varsayilanli), [{"yolculuk_id": 2, "sure_dk": 8.0, "kask": True}])
print("yeni veri, eski şema:", oku(yeni_veri, eski))

# 5) Hangi şema değişikliği hangi yönde uyumlu? Her değişiklik için iki yön de denenir:
#    backward = yeni şemayla eski veriyi okumak, forward = eski şemayla yeni veriyi okumak
def kayit(alanlar): return {"type": "record", "name": "Y", "fields": alanlar}
enum3 = {"type": "enum", "name": "Tip", "symbols": ["abone", "tek"]}
enum4 = {"type": "enum", "name": "Tip", "symbols": ["abone", "tek", "kurumsal"]}
degisiklikler = {
    "varsayılanlı alan ekle": (kayit([{"name": "a", "type": "int"}]), kayit([{"name": "a", "type": "int"}, {"name": "b", "type": "int", "default": 0}]), {"a": 1}, {"a": 1, "b": 2}),
    "varsayılansız alan ekle": (kayit([{"name": "a", "type": "int"}]), kayit([{"name": "a", "type": "int"}, {"name": "b", "type": "int"}]), {"a": 1}, {"a": 1, "b": 2}),
    "varsayılanlı alanı sil": (kayit([{"name": "a", "type": "int"}, {"name": "b", "type": "int", "default": 0}]), kayit([{"name": "a", "type": "int"}]), {"a": 1, "b": 2}, {"a": 1}),
    "varsayılansız alanı sil": (kayit([{"name": "a", "type": "int"}, {"name": "b", "type": "int"}]), kayit([{"name": "a", "type": "int"}]), {"a": 1, "b": 2}, {"a": 1}),
    "alan adını değiştir (alias ile)": (kayit([{"name": "a", "type": "int"}]), kayit([{"name": "c", "type": "int", "aliases": ["a"]}]), {"a": 1}, {"c": 1}),
    "int -> long": (kayit([{"name": "a", "type": "int"}]), kayit([{"name": "a", "type": "long"}]), {"a": 1}, {"a": 1}),
    "int -> string": (kayit([{"name": "a", "type": "int"}]), kayit([{"name": "a", "type": "string"}]), {"a": 1}, {"a": "1"}),
    "enum'a değer ekle": (kayit([{"name": "a", "type": enum3}]), kayit([{"name": "a", "type": enum4}]), {"a": "tek"}, {"a": "kurumsal"}),
}
def dene(yazan, okuyan, ornek):
    b = io.BytesIO(); fastavro.writer(b, fastavro.parse_schema(yazan), [ornek]); b.seek(0)
    try:
        list(fastavro.reader(b, reader_schema=fastavro.parse_schema(okuyan))); return "evet"
    except Exception:
        return "hayır"
uyum = {ad: {"backward (yeni okur eskiyi)": dene(e, y, oe), "forward (eski okur yeniyi)": dene(y, e, oy)}
        for ad, (e, y, oe, oy) in degisiklikler.items()}
print(pd.DataFrame(uyum).T)
```

Çıktı:

```
                         boyut (MB)  CSV'ye göre
CSV                           12.92        1.000
CSV + gzip                     2.62        0.203
JSON Lines                    31.12        2.409
JSON Lines + gzip              3.02        0.234
Avro                           9.62        0.745
Avro + deflate                 3.22        0.249
Parquet (sıkıştırmasız)        5.05        0.391
Parquet + snappy               3.91        0.303
Parquet + zstd                 2.74        0.212
{'posta_kodu': dtype('int64'), 'telefon': dtype('int64'), 'tutar': dtype('O'), 'tarih': dtype('O')}
[{'posta_kodu': 6100, 'telefon': 5321112233, 'tutar': '1.250,50', 'tarih': '03/04/2026'}, {'posta_kodu': 35220, 'telefon': 5332223344, 'tutar': '980,00', 'tarih': '12/05/2026'}]
row group sayısı: 4 | row group başına satır: 50000
bütün sütunlar 3.91 MB | yalnızca istasyon ve ucret 0.68 MB
sıralı dosyada okunacak row group: (1, 4) | karışık dosyada: (4, 4)
eski veri, yeni şema (varsayılanlı): [{'yolculuk_id': 1, 'sure_dk': 12.5, 'kask': False}]
eski veri, yeni şema (varsayılansız): hata: SchemaResolutionError
yeni veri, eski şema: [{'yolculuk_id': 2, 'sure_dk': 8.0}]
                                backward (yeni okur eskiyi) forward (eski okur yeniyi)
varsayılanlı alan ekle                                 evet                       evet
varsayılansız alan ekle                               hayır                       evet
varsayılanlı alanı sil                                 evet                       evet
varsayılansız alanı sil                                evet                      hayır
alan adını değiştir (alias ile)                        evet                      hayır
int -> long                                            evet                      hayır
int -> string                                         hayır                      hayır
enum'a değer ekle                                      evet                      hayır
```

Çıktıyı nasıl okumalı? İlk tablo boyut karşılaştırmasının kaynağıdır. İkinci blok CSV'den geri okunan türleri gösterir: posta kodu ve telefon tamsayıya dönmüş, baştaki sıfırlar kaybolmuştur. Parquet satırları dosyanın 4 row group'tan oluştuğunu, iki sütunun bütün dosyanın beşte birinden az yer tuttuğunu ve sıralı dosyada filtre için yalnızca 1 row group'un okunduğunu doğrular. Avro satırları, varsayılanlı yeni alanın eski veride `False` ile doldurulduğunu, varsayılansız alanın ise hata verdiğini gösterir; son tablo uyumluluk bölümündeki tablonun aynısıdır.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| CSV'de baştaki sıfırların kaybolması | Posta kodu, telefon, müşteri no bozuk | Bu sütunları okurken metin türünde belirt; mümkünse tipli bir formata geç |
| Türkçe karakterlerin bozulması | "İstasyon" yerine "Ä°stasyon" | Dosyayı UTF-8 yaz ve oku; kaynağın kodlamasını (ör. Windows-1254) açıkça belirt |
| Ondalık ve tarih biçimi karışıklığı | "1.250,50" metin olarak kalıyor, gün ve ay yer değiştiriyor | Nokta ondalık ve ISO 8601 tarih kullan; okurken biçimi açıkça ver |
| Tek dev gzip CSV | Spark işi tek görevde çalışıyor, paralellik yok | Dosyayı parçalara böl ya da bölünebilir bir formata (Parquet, Avro) çevir |
| Çok sayıda küçük Parquet dosyası | Sorgu süresinin çoğu dosya açmaya gidiyor | Dosyaları birleştir (compaction), yazarken hedef dosya boyutu belirle, table format'ların bakım işlerini kullan |
| Filtre olmasına rağmen bütün dosya okunuyor | Row group atlama çalışmıyor | Veriyi filtre sütununa göre sırala ya da partition'a böl; istatistiklerin yazıldığından emin ol |
| Şema değişikliği tüketicileri bozdu | Eski servisler yeni mesajları okuyamıyor | Schema registry ve uyumluluk kontrolü; yeni alanlara varsayılan ver, alan silmeden önce varsayılan ekle |
| JSON'da büyük tamsayıların bozulması | 19 haneli kimlik numaraları son hanelerde değişiyor | Bu alanları metin olarak yaz ya da tipli bir format kullan |
| Parquet'te tek satırı güncellemek | Bütün dosyanın yeniden yazılması gerekiyor | Iceberg, Delta Lake ya da Hudi gibi bir table format kullan |

## Kendini sına

<details><summary>1. Bir ekip günlük 50 GB'lık olay verisini gzip'li CSV olarak data lake'e yazıyor ve analistler genellikle 40 sütundan 3'ünü kullanıyor. Ne önerirsiniz ve neden?</summary>

Veriyi Parquet'e (snappy ya da zstd) çevirmek. Analistlerin sorguları yalnızca 3 sütunun column chunk'larını okur; gzip'li CSV'de ise her sorgu dosyayı baştan sona açıp bütün satırları çözmek zorundadır. Ayrıca Parquet bölünebilir olduğu için paralel okunur ve türler dosyada durduğu için tür tahmini hataları ortadan kalkar. En sık filtrelenen sütuna (çoğu zaman tarih) göre partition ve sıralama eklemek row group atlamayı da devreye sokar.
</details>

<details><summary>2. Avro şemasına bir alan eklenecek ve önce tüketiciler (okuyucular) güncellenecek, üreticiler sonra. Hangi uyumluluk gerekir ve alan nasıl eklenmeli?</summary>

Okuyucular önce güncelleneceği için yeni şemalı okuyucuların bir süre eski şemalı veriyi okuması gerekir; bu backward uyumluluktur. Yeni alan bir varsayılan değerle eklenmelidir, aksi halde yeni okuyucu eski veride alanı bulamayıp hata verir. Varsayılanla eklenen alan forward yönde de güvenli olduğu için üreticiler hangi sırayla güncellenirse güncellensin sorun çıkmaz.
</details>

<details><summary>3. Bir Parquet dosyasında "şehir = İzmir" filtresi row group atlamaya neden hiç yardım etmeyebilir?</summary>

Satırlar şehre göre sıralı ya da kümelenmiş yazılmadıysa her row group birçok şehirden satır içerir ve min/max aralığı (ör. "Adana"–"Zonguldak") İzmir'i her zaman kapsar; hiçbir row group atlanamaz. Veriyi şehre göre sıralamak, şehre göre partition'lara bölmek ya da bazı motorların desteklediği Bloom filter'ları kullanmak çözüm olabilir.
</details>

<details><summary>4. JSON Lines neden ölçümde CSV'den 2,4 kat büyük çıktı, ama gzip'ten sonra fark neden neredeyse kayboldu?</summary>

JSON Lines her satırda bütün alan adlarını ve tırnakları tekrar yazar, zaman damgasını uzun bir metin olarak saklar. Bu tekrarlar tam da genel amaçlı sıkıştırmanın en iyi yakaladığı örüntülerdir; gzip art arda tekrar eden alan adlarını kısa göndermelerle değiştirdiği için sıkıştırılmış boyutlar birbirine yaklaşır (2,62 MB'a karşı 3,02 MB).
</details>

<details><summary>5. Bir alanın türünü int'ten long'a çevirmek hangi yönde güvenlidir? Ya long'dan int'e?</summary>

int'ten long'a geçişte yeni şemalı okuyucu eski int değerlerini long olarak okuyabilir (backward evet), ama eski şemalı okuyucu yeni long değerlerini int'e sığdıramayabileceği için okuyamaz (forward hayır). long'dan int'e geçişte durum tersine döner: eski okuyucu (long bekleyen) yeni int verisini genişleterek okuyabilir, yeni okuyucu eski long verisini okuyamaz.
</details>

<details><summary>6. Kafka'da mesajlar için JSON yerine Avro ve schema registry kullanmanın üç faydası nedir?</summary>

Mesajlar çok daha küçüktür (alan adları tekrar etmez, değerler ikili yazılır); şema merkezi olarak yönetilir ve her yeni sürüm yayımlanmadan önce uyumluluk kurallarına göre denetlenir, böylece bozucu değişiklikler üretime çıkmadan yakalanır; tüketiciler türleri ve alanları kesin olarak bilir, tarih ve sayı türleri tahmine kalmaz.
</details>

## Kaynaklar

- Apache Parquet belgeleri, "File Format" (row group, column chunk, page, encodings, istatistikler).
- Apache Avro belgeleri, "Specification" (şema, schema resolution kuralları, logical types).
- M. Kleppmann, *Designing Data-Intensive Applications*, Bölüm 4 (encoding ve evolution) ve Bölüm 3 (sütun tabanlı depolama).
- J. Reis, M. Housley, *Fundamentals of Data Engineering*, serialization ve depolama formatları bölümleri.
- Confluent belgeleri, "Schema Evolution and Compatibility" (backward, forward, full modları).
- RFC 4180 (CSV) ve ISO 8601 (tarih ve saat gösterimi).

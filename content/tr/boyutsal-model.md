## Bu konu neden var?

Bir sinema zincirinin işlemsel veritabanı biletleri, seansları, salonları, müşterileri ve ödemeleri [relational modeling](#iliskisel-model) sayfasındaki kurallarla, 3NF'te ve onlarca tabloya bölünmüş olarak tutar. Bu tasarım bilet satarken mükemmeldir: her bilgi tek yerdedir, iki kişi aynı koltuğu alamaz. Ama yönetim "geçen yıl hangi şehirde hangi tür film daha çok kazandırdı, hafta sonları bu nasıl değişti?" diye sorduğunda, aynı tasarım bir analist için labirente dönüşür: soru on tabloyu birleştirmeyi, hangi tarih sütununun kullanılacağını bilmeyi ve milyonlarca satırı taramayı gerektirir. Üstelik müşteri başka şehre taşındığında işlemsel sistem eski şehri siler; geçen yılın şehir raporu sessizce değişir.

**Dimensional modeling**, analiz için kurulan veri ambarlarında veriyi soru sormayı kolaylaştıracak biçimde düzenleme yöntemidir. Ralph Kimball'un 1990'larda yaygınlaştırdığı bu yaklaşım veriyi iki tür tabloya ayırır: olan olayları ve ölçülerini tutan **fact** tabloları ve bu olayların bağlamını (ne, nerede, ne zaman, kim) anlatan **dimension** tabloları. Bu sayfa fact ve dimension tablolarını, en önemli karar olan **grain**'i, star ve snowflake şemalarını, zamanla değişen bilgilerin nasıl tutulacağını (**slowly changing dimensions**) ve modern alternatifleri (Data Vault, One Big Table) anlatır. Analitik ve işlemsel iş yükünün farkı [OLTP vs OLAP](#oltp-olap), veri ambarının mimarisi [Data warehouse](#dwh) sayfasındadır.

## Temel fikir: fact ve dimension

Her iş süreci olaylar üretir: bir bilet satılır, bir sipariş verilir, bir kart harcaması yapılır. Dimensional modeling her olayı iki parçaya ayırır.

- **Fact (olgu):** Olayın kendisi ve ölçülebilen sayıları. Bir bilet satışında adet ve tutar; bir siparişte ürün sayısı, indirim, kargo ücreti. Fact tablosu çok uzundur (her olay bir satır) ama dardır (birkaç key ve birkaç sayı).
- **Dimension (boyut):** Olayın bağlamı; raporda gruplamak ve filtrelemek için kullanılan tanımlayıcı bilgiler. Ne (film, türü, süresi), nerede (sinema, şehir, bölge), ne zaman (tarih, ay, hafta sonu mu, bayram mı), kim (müşteri, üyelik seviyesi). Dimension tabloları kısadır (birkaç yüz ya da birkaç milyon satır) ama geniştir (onlarca açıklayıcı sütun).

Bir rapor sorusunu okumanın basit bir yolu vardır: "**X**'e göre **Y**" kalıbında Y bir fact ölçüsü, X bir dimension niteliğidir. "Şehre ve türe göre gelir" sorusunda gelir fact tablosundan, şehir sinema boyutundan, tür film boyutundan gelir.

**Kısaca:** Fact olayları ve sayılarını, dimension bu olayların bağlamını tutar. Analist dimension'larla filtreler ve gruplar, fact'lerle hesaplar.

## Grain: önce bir satırın neyi anlattığını ilan et

**Grain**, fact tablosundaki tek bir satırın tam olarak neyi temsil ettiğidir: "satılan bir bilet", "bir sipariş", "bir sinemanın bir günlük toplamı". Kimball'un dört adımlı tasarım süreci grain'i ikinci sıraya, dimension ve ölçülerin önüne koyar:

1. **İş sürecini seç:** Bilet satışı, stok hareketi, üyelik yenileme.
2. **Grain'i ilan et:** Bir satır neyi anlatır? Mümkün olan en ince (atomik) grain genellikle en iyisidir: bir bilet satırından günlük toplam her zaman hesaplanabilir, tersi hesaplanamaz.
3. **Dimension'ları belirle:** Bu grain'de her satırı tek değerle niteleyen bağlamlar. Bir biletin tek bir filmi, tek bir seansı, tek bir sineması vardır.
4. **Fact'leri (ölçüleri) belirle:** Bu grain'de doğal olarak var olan sayılar. Bilet grain'inde bilet fiyatı vardır; sipariş başına alınan hizmet bedeli ise bilet grain'inde doğal değildir ve aşağıda göreceğimiz gibi sorun çıkarır.

Grain kararı yanlış verilirse rapor sessizce yanlış sayar. Bu yüzden grain bir cümleyle yazılmalı ve tablonun belgesine konmalıdır.

## Star schema

**Star schema**, ortada bir fact tablosu ve onun etrafında, her biri doğrudan fact tablosuna bağlı dimension tablolarından oluşur. Çizildiğinde bir yıldıza benzer.

```mermaid
erDiagram
    DIM_TARIH ||--o{ FACT_BILET : "ne zaman"
    DIM_FILM ||--o{ FACT_BILET : "ne"
    DIM_SINEMA ||--o{ FACT_BILET : "nerede"
    DIM_MUSTERI ||--o{ FACT_BILET : "kim"
    FACT_BILET {
        int tarih_sk FK
        int film_sk FK
        int sinema_sk FK
        int musteri_sk FK
        string bilet_no "degenerate"
        int adet
        int tutar
    }
    DIM_TARIH {
        int tarih_sk PK
        string ay
        bool hafta_sonu
        bool tatil
    }
    DIM_FILM {
        int film_sk PK
        string film
        string tur
        int sure_dk
    }
    DIM_SINEMA {
        int sinema_sk PK
        string sinema
        string sehir
        string bolge
    }
    DIM_MUSTERI {
        int musteri_sk PK
        string musteri_id
        string sehir
        string uyelik
    }
```

**Grafik nasıl okunur?** Ortadaki `FACT_BILET` tablosunun her satırı satılan bir bilettir; sütunlarının çoğu dimension tablolarına giden foreign key'lerdir (`_sk` ile biten sütunlar), geri kalanı ölçülerdir (adet, tutar). Her dimension tablosu fact tablosuna tek bir adımla bağlanır; bir dimension'dan diğerine geçmek için her zaman fact tablosundan geçilir. `bilet_no` bir **degenerate dimension**'dır: kendi tablosu olmayan, fact satırında duran bir tanımlayıcıdır.

Küçük bir örnek: 8 satırlık bir bilet fact'i, 3 film, 3 sinema ve 4 tarihle. Şehre ve türe göre gelir sorusu şöyle cevaplanır: fact satırları film ve sinema boyutlarıyla birleştirilir, şehir ve türe göre gruplanıp tutar toplanır (sayılar Python bölümündeki kodla hesaplandı):

| Şehir | animasyon | dram | gerilim | toplam |
|---|---|---|---|---|
| Ankara | 0 | 750 | 160 | 910 |
| İstanbul | 1.080 | 0 | 320 | 1.400 |
| İzmir | 240 | 0 | 160 | 400 |
| **toplam** | **1.320** | **750** | **640** | **2.710** |

Her soru aynı kalıbı izler: dimension'larda filtrele, fact'e bağla, grupla, topla. Bu öngörülebilirlik star schema'nın en büyük avantajıdır; hem analistler hem de BI araçları (Power BI, Tableau, Looker) bu kalıbı tanır. Sütun tabanlı veri ambarları da bu kalıp için optimize edilmiştir: küçük dimension tabloları her sunucuya kopyalanır (broadcast join) ve büyük fact tablosu yalnızca gereken sütunlarla okunur.

Relational modelle karşılaştırınca dimension tabloları bilerek **denormalize** edilmiştir: sinema boyutunda şehir ve bölge, her sinema satırında tekrar eder. Bu tekrar işlemsel sistemde anomaliye yol açardı, ama veri ambarında tablolar toplu yükleme işleriyle güncellendiği için risk küçüktür ve kazanç büyüktür: sorgu daha az join ile yazılır.

**Kısaca:** Star schema bir fact tablosu ve ona doğrudan bağlı, denormalize dimension tablolarından oluşur. Her analitik soru "filtrele, bağla, grupla, topla" kalıbına iner.

## Fact tablosu türleri

| Tür | Bir satır neyi anlatır? | Sinema örneği | Ne zaman? |
|---|---|---|---|
| **Transaction** | Tek bir olay, olduğu an | Satılan bir bilet | En yaygın tür; en ince ayrıntı |
| **Periodic snapshot** | Belirli bir anda durumun fotoğrafı, düzenli aralıklarla | Her gün sonunda her sinemadaki aktif üye sayısı, büfe stoğu | Durumun zamanla nasıl değiştiğini izlemek; olaylardan hesaplamak zor ya da pahalıysa |
| **Accumulating snapshot** | Başı ve sonu belli bir sürecin tamamı; süreç ilerledikçe güncellenir | Bir grup rezervasyonu: talep, teklif, onay, ödeme ve gösterim tarihleri aynı satırda | Adımlar arası süreleri ölçmek (teklif ile onay arası kaç gün?) |
| **Factless** | Ölçüsü olmayan, yalnızca bir şeyin olduğunu (ya da olabileceğini) kaydeden satır | Hangi filmin hangi salonda hangi gün gösterimde olduğu | "Gösterimde olup hiç bilet satmayan filmler" gibi olmayanı bulma soruları |

## Ölçü türleri: toplanabilir mi?

Bir ölçüyü bütün dimension'lar boyunca toplamak her zaman anlamlı değildir.

- **Additive (toplanabilir):** Her dimension boyunca toplanabilir. Bilet adedi ve tutarı: şehirler, filmler ve günler boyunca toplamak doğrudur.
- **Semi-additive (yarı toplanabilir):** Bazı dimension'larda toplanabilir, zamanda toplanamaz. Periodic snapshot'lardaki durum ölçüleri bu türdendir: aktif üye sayısı, stok, hesap bakiyesi.
- **Non-additive (toplanamaz):** Hiçbir dimension boyunca toplanamaz. Oranlar ve yüzdeler: salon doluluk oranı, ortalama bilet fiyatı.

Bir haftanın günlük aktif üye sayıları 1.200, 1.210, 1.225, 1.218, 1.240, 1.290 ve 1.305 olsun. Bunları toplamak 8.688 verir, ama haftada 8.688 aktif üye olmamıştır; bu sayının bir anlamı yoktur. Doğru özet sorulan soruya göre ortalama (1.241,1) ya da dönem sonu değeridir (1.305). Oranlar için de benzer bir tuzak vardır: iki salonun doluluk oranlarının ortalaması, büyük ve küçük salonu eşit ağırlıkla sayar. Doğru yol, toplanabilir parçaları (satılan koltuk ve toplam koltuk) ayrı ayrı toplayıp oranı en sonda hesaplamaktır. Bu yüzden fact tablosunda oranlar değil, oranı oluşturan toplanabilir sayılar saklanır.

**Kısaca:** Fact tablosunda mümkün olduğunca additive ölçüler tut; durum ölçülerini zamanda toplama, oranları toplanabilir parçalarından en sonda hesapla.

## Dimension tasarımının araçları

- **Surrogate key:** Dimension tabloları kaynak sistemin key'ini değil, veri ambarının ürettiği anlamsız bir tamsayıyı (`musteri_sk`) primary key olarak kullanır. Bunun üç nedeni vardır: farklı kaynak sistemlerin key'leri çakışabilir, kaynak key değişebilir ve aşağıda göreceğimiz SCD Type 2 aynı müşteri için birden çok satır gerektirir. Kaynak sistemin key'i (`musteri_id`) dimension'da sıradan bir sütun olarak kalır.
- **Date dimension:** Tarih neredeyse her fact tablosunda vardır ve kendi zengin boyutunu hak eder: gün, hafta, ay, çeyrek, hafta sonu mu, resmî tatil mi, okul tatili mi, mali yıl. "Bayram haftalarında satışlar" sorusu böylece tek bir filtreyle cevaplanır.
- **Conformed dimension:** Birden çok fact tablosunun ortak kullandığı, aynı anlamı ve aynı key'leri taşıyan dimension. Bilet satışları ve büfe satışları aynı `DIM_SINEMA` ve `DIM_TARIH` tablolarını kullanırsa iki süreç aynı raporda yan yana konabilir. Hangi süreçlerin hangi dimension'ları paylaştığını gösteren tabloya **bus matrix** denir; bu, kurum çapında tutarlı bir veri ambarının planıdır.
- **Role-playing dimension:** Aynı dimension'ın bir fact'te farklı rollerle kullanılması. Bir biletin satın alma tarihi ve gösterim tarihi aynı `DIM_TARIH` tablosunu iki ayrı key ile gösterir.
- **Degenerate dimension:** Kendi tablosu olmayan, fact satırında duran tanımlayıcı (bilet numarası, sipariş numarası). Aynı siparişe ait satırları gruplamak için kullanılır.
- **Junk dimension:** Az sayıda değer alan çok sayıda küçük bayrağı (indirimli mi, online mı, 3D mi) tek bir küçük dimension'da toplamak; fact tablosunu onlarca bayrak sütunundan kurtarır.
- **Hiyerarşi:** Dimension içindeki doğal seviyeler (sinema → şehir → bölge, gün → ay → yıl). BI araçları bu seviyeler arasında detaya inmeyi (drill-down) sağlar.

## Snowflake schema

**Snowflake schema**, dimension tablolarının kendi içinde normalize edildiği star schema'dır. Sinema boyutundaki şehir ve bölge bilgisi ayrı tablolara taşınır: `DIM_SINEMA → DIM_SEHIR → DIM_BOLGE`.

```mermaid
flowchart LR
    F["FACT_BILET"] --> S["DIM_SINEMA"] --> SH["DIM_SEHIR"] --> B["DIM_BOLGE"]
    F --> FI["DIM_FILM"] --> T["DIM_TUR"]
    F --> D["DIM_TARIH"]
```

Snowflake daha az yer kaplar ve şehir gibi bir bilgiyi tek yerde tutar. Ama her soru daha fazla join gerektirir, iş kullanıcıları için şema daha zor anlaşılır ve sütun tabanlı veri ambarlarında depolama kazancı çok küçüktür, çünkü tekrar eden değerler zaten sıkıştırılır. Kimball star schema'yı önerir; snowflake genellikle çok büyük ve sık değişen dimension'larda ya da kaynak sistemin yapısı aynen korunmak istendiğinde tercih edilir.

## Slowly changing dimensions (SCD)

Dimension bilgileri zamanla değişir: müşteri taşınır, üyelik seviyesi yükselir, bir film yeniden sınıflandırılır, bir sinema başka bir bölgeye bağlanır. Bu değişikliklere **slowly changing dimension** denir ve her değişiklik için bir karar verilmesi gerekir: geçmiş raporlar eski değeri mi, yeni değeri mi göstermeli?

| Tür | Ne yapar? | Geçmiş | Ne zaman? |
|---|---|---|---|
| **Type 0** | Değeri hiç değiştirmez | İlk değer kalır | Doğum tarihi, ilk kayıt kanalı gibi değişmemesi gereken nitelikler |
| **Type 1** | Eski değerin üzerine yazar | Kaybolur; bütün geçmiş yeni değerle görünür | Yazım hatası düzeltmesi, geçmişi önemsiz nitelikler |
| **Type 2** | Değişiklikte yeni bir satır açar (yeni surrogate key, geçerlilik tarihleri) | Tam korunur; her fact kendi dönemindeki satırı gösterir | Şehir, segment, üyelik seviyesi gibi analizde önemli nitelikler |
| **Type 3** | Önceki değeri ayrı bir sütunda tutar | Yalnızca bir önceki değer | "Yeniden yapılanmadan önceki bölge" gibi tek bir değişikliği karşılaştırmak |
| **Type 4** | Sık değişen nitelikleri ayrı bir "mini-dimension"a ya da geçmiş tablosuna taşır | Ayrı tabloda | Çok sık değişen nitelikler (yaş grubu, puan bandı) ana dimension'ı şişirmesin diye |
| **Type 6** | Type 1, 2 ve 3'ü birleştirir: Type 2 satırları ve her satırda güncel değer sütunu | Hem dönemsel hem güncel | Aynı raporda hem "o zamanki" hem "bugünkü" görünüm isteniyorsa |

### Adım adım örnek

Üç müşteri yıl boyunca her ay bilet alıyor: Elif 300, Mert 450, Zeynep 150 TL. Mert İstanbul'da, Zeynep Ankara'da oturuyor. Elif Haziran 2026'da Ankara'dan İzmir'e taşınıyor. Type 2 ile müşteri boyutu şöyle görünür:

| musteri_sk | musteri_id | şehir | geçerli başlangıç | geçerli bitiş | güncel mi |
|---|---|---|---|---|---|
| 1 | Elif | Ankara | 2025-01 | 2026-05 | hayır |
| 2 | Mert | İstanbul | 2025-01 | 9999-12 | evet |
| 3 | Zeynep | Ankara | 2025-01 | 9999-12 | evet |
| 4 | Elif | İzmir | 2026-06 | 9999-12 | evet |

Elif'in Ocak–Mayıs satışları fact tablosunda `musteri_sk = 1`'i, Haziran–Aralık satışları `musteri_sk = 4`'ü gösterir. Bu eşleştirme veri yüklenirken yapılır: yükleme işi her satış için o tarihte geçerli olan boyut satırını bulur. Şehre göre yıllık gelir:

| Şehir | Gerçek (satış anındaki şehir) | Type 1 | Type 2 |
|---|---|---|---|
| Ankara | 3.300 | 1.800 | 3.300 |
| İstanbul | 5.400 | 5.400 | 5.400 |
| İzmir | 2.100 | 3.600 | 2.100 |

**Tablo nasıl okunur?** Type 1, Elif'in taşınmadan önceki 1.500 TL'lik harcamasını da İzmir'e yazar; Ankara'nın geliri olduğundan düşük, İzmir'inki yüksek görünür. Üstelik bu rapor dün farklıydı: Type 1 geçmiş raporları sessizce değiştirir. Type 2 her satışı yapıldığı andaki şehirle eşleştirir ve gerçeği verir. Type 2'nin bir artısı daha vardır: "müşterilerin bugünkü şehrine göre" rapor istenirse, güncel satırın şehri müşteri kimliği üzerinden bağlanarak Type 1 görünümü (Ankara 1.800, İstanbul 5.400, İzmir 3.600) de elde edilir. Yani Type 2 iki soruya da cevap verebilir, Type 1 yalnızca birine.

Type 2'nin bedeli, dimension tablosunun büyümesi ve yükleme işinin karmaşıklaşmasıdır: her değişikliği tespit etmek, eski satırı kapatmak, yeni satır açmak ve fact satırlarını doğru sürüme bağlamak gerekir. Modern araçlar bunu otomatikleştirir; örneğin dbt'nin **snapshot** özelliği kaynak tabloyu düzenli aralıklarla karşılaştırıp Type 2 geçmişini kendisi üretir (bkz. [dbt](#dbt)).

**Kısaca:** Type 1 geçmişi siler, Type 2 her değişiklikte yeni satır açarak geçmişi korur, Type 3 yalnızca bir önceki değeri tutar. Analizde önemli olan nitelikler için varsayılan seçim Type 2'dir.

## Grain hataları ve fan-out

Dimensional modelin en sık ve en sinsi hatası, farklı grain'deki sayıları aynı tabloda ya da aynı sorguda toplamaktır. Sinema online satışlarda sipariş başına 15 TL hizmet bedeli alıyor; dört siparişte sırasıyla 1, 3, 2 ve 4 bilet var.

| Yöntem | Hesap | Raporlanan toplam |
|---|---|---|
| Gerçek | 4 sipariş × 15 TL | 60 TL |
| Bedel her bilet satırına aynen yazılırsa | 10 bilet satırı × 15 TL | 150 TL |
| Bedel bilet sayısına bölünürse (allocation) | her bilete 15 / bilet sayısı | 60 TL |
| Sipariş grain'inde ayrı fact tablosu | 4 satır × 15 TL | 60 TL |

Aynı hata, sipariş grain'indeki bir fact tablosunu bilet grain'indeki bir fact tablosuyla birleştirip toplamak istendiğinde de ortaya çıkar: her sipariş satırı bilet sayısı kadar çoğalır (**fan-out**). Çözüm, her fact tablosunu kendi grain'inde özetleyip ancak ondan sonra ortak dimension'lar üzerinden yan yana getirmektir (Kimball buna **drill-across** der). Simülasyonun ikinci modu bu hatanın bilet sayısıyla nasıl büyüdüğünü gösterir.

## Kimball, Inmon ve Data Vault

Veri ambarı tasarımında üç ana gelenek vardır.

**Kimball (bottom-up):** Her iş süreci için star schema'lar kurulur ve conformed dimension'larla birbirine bağlanır. Hızlı değer üretir, iş kullanıcılarının anlayacağı bir yapıdır.

**Inmon (top-down):** Önce bütün kurumun verisi normalize (3NF) bir merkezi veri ambarında toplanır; analiz için bunun üzerine departman bazında star schema'lar (data mart) kurulur. Tutarlıdır ama ilk değeri üretmesi uzun sürer.

**Data Vault:** Dan Linstedt'in geliştirdiği, değişime ve denetlenebilirliğe odaklanan bir modelleme yöntemidir. Veri üç tür tabloya ayrılır:

```mermaid
flowchart LR
    HM["HUB_MUSTERI<br/>iş anahtarı: musteri_id"] --- L["LINK_SATIS<br/>müşteri, film, sinema bağlantısı"]
    HF["HUB_FILM<br/>iş anahtarı: film_kodu"] --- L
    HS["HUB_SINEMA<br/>iş anahtarı: sinema_kodu"] --- L
    HM --- SM["SAT_MUSTERI<br/>şehir, üyelik, yükleme zamanı"]
    L --- SL["SAT_SATIS<br/>adet, tutar"]
```

**Grafik nasıl okunur?** **Hub**'lar iş anahtarlarının (müşteri numarası, film kodu) listesidir ve neredeyse hiç değişmez. **Link**'ler hub'lar arasındaki ilişkileri, **satellite**'lar ise açıklayıcı bilgileri ve bunların zamanla değişen geçmişini tutar. Her satellite satırı yükleme zamanı ve kaynağıyla birlikte eklenir, hiçbir şey üzerine yazılmaz. Yeni bir kaynak sistem eklemek mevcut tabloları değiştirmeden yeni satellite'lar eklemek demektir. Bedeli, sorgulamanın zorluğudur: bir analiz sorusu çok sayıda join gerektirir. Bu yüzden Data Vault genellikle "ham" katmanda kullanılır ve iş kullanıcıları için üzerine star schema'lar kurulur.

## One Big Table

Sütun tabanlı bulut veri ambarlarında (BigQuery, Snowflake, Redshift) yaygınlaşan bir başka yaklaşım, fact ve dimension'ları önceden birleştirip tek bir geniş tablo (**One Big Table, OBT**) olarak saklamaktır. Her bilet satırında film adı, türü, sinema adı ve şehri doğrudan yazılıdır.

10 milyon bilet satırı, 400 film ve 120 sinema için kaba bir hesap (sıkıştırmasız; film bilgisi 60, sinema bilgisi 50 bayt, key 4 bayt): star schema'da film ve sinema bilgisi için 80 MB yeter (fact'teki key'ler ve küçük dimension tabloları), One Big Table'da aynı bilgi her satırda tekrar ettiği için 1.100 MB tutar, yani 13,7 kat. Ancak sütun tabanlı depolar aynı değerin tekrarını dictionary ve run-length encoding ile çok iyi sıkıştırdığı için gerçek fark bu kabaca hesaptakinden çok daha küçüktür (bkz. [OLTP vs OLAP](#oltp-olap)).

OBT'nin avantajı basitliktir: join yoktur, sorgu hızlıdır, bir BI aracını ya da makine öğrenmesi modelini beslemek kolaydır. Dezavantajları, dimension değişince tablonun yeniden üretilmesi gereği, aynı dimension bilgisinin birçok OBT'de tekrar etmesi ve tutarlılık riskidir. Pratikte en yaygın düzen ikisini birleştirir: star schema asıl model olarak tutulur, sık kullanılan raporlar için onun üzerinden OBT'ler üretilir.

## Hangi yaklaşım ne zaman?

| Durum | Uygun yaklaşım |
|---|---|
| İş kullanıcılarının BI araçlarıyla kendi raporlarını yapması | Star schema |
| Çok sayıda kaynak sistem, sık değişen kaynaklar, denetim ve geçmişin tam korunması | Data Vault ham katman + üzerinde star schema |
| Tek bir dashboard ya da ML özellik tablosu, sütun tabanlı veri ambarı | Star schema'dan üretilen One Big Table |
| Çok büyük ve kendi içinde hiyerarşisi olan dimension'lar | Snowflake (yalnızca o dimension için) |
| Kurum çapında tutarlı tanımlar, uzun vadeli program | Conformed dimension'lar ve bus matrix ile Kimball ya da Inmon |

## Artıları ve eksileri

| | Artıları | Eksileri |
|---|---|---|
| **Star schema** | Anlaşılır, öngörülebilir sorgular, BI araçlarıyla doğal uyum, az join | Dimension'larda tekrar, tasarım için iş bilgisi gerekir, yeni süreç yeni fact tablosu ister |
| **Snowflake** | Daha az tekrar, hiyerarşiler net | Daha çok join, kullanıcılar için daha karmaşık, sütunlu depolarda kazanç küçük |
| **SCD Type 2** | Geçmiş tam ve doğru, hem dönemsel hem güncel rapor mümkün | Dimension büyür, yükleme karmaşıklaşır, fact satırı doğru sürüme bağlanmalı |
| **Data Vault** | Değişime dayanıklı, denetlenebilir, kaynak eklemek kolay | Sorgulaması zor, çok sayıda tablo, ek bir sunum katmanı gerekir |
| **One Big Table** | En basit sorgu, join yok, hızlı | Tekrar, yeniden üretme maliyeti, dimension değişikliklerinde tutarlılık riski |

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş | Bu sayfada |
|---|---|---|---|
| Veri ambarının temel yapısı | Kimball: süreç bazlı star schema'lar, conformed dimension'larla birleşir | Inmon: önce 3NF kurumsal veri ambarı, star schema'lar onun üzerinde data mart olarak | İkisi de anlatıldı; çoğu modern ekip Kimball'a yakın çalışır |
| Star mı snowflake mı? | Kimball star schema'yı açıkça önerir | Bazı kaynaklar ve araçlar depolama ve tutarlılık için snowflake'i savunur | Star varsayılan, snowflake özel durumlarda |
| One Big Table | Bulut veri ambarı topluluğundan yazarlar OBT'nin join maliyetini kaldırdığını ve yeterince hızlı olduğunu savunur | Kimball geleneği OBT'yi star schema'nın yerine değil, üzerine kurulan bir sunum tablosu olarak görür | OBT star schema'dan üretilen bir katman olarak önerildi |
| Data Vault'un yeri | Savunucuları onu kurumsal veri ambarının ana modeli olarak sunar | Eleştirenler küçük ve orta ekipler için fazla karmaşık bulur | Çok kaynaklı, denetim gerektiren ortamlarda ham katman olarak |
| SCD türlerinin numaralandırılması | Kimball Group Type 0'dan 7'ye kadar türler tanımlar | Birçok ders kitabı ve araç yalnızca Type 1, 2, 3'ü anlatır; Type 4 ve 6 farklı kaynaklarda farklı tanımlanabilir | En yaygın altı tür, kısa tanımlarla verildi |

<!-- sim -->

## Python ile

Aşağıdaki kod sayfadaki örnekleri doğrular: küçük star schema'da şehre ve türe göre gelir, SCD Type 1 ve Type 2'nin şehir raporuna etkisi, grain hatasında hizmet bedelinin şişmesi, semi-additive ölçünün yanlış toplanması ve One Big Table ile star schema'nın kaba depolama karşılaştırması.

```python
import pandas as pd
pd.set_option("display.width", 200)

# 1) Küçük bir star schema: sinema zincirinin bilet satışları (grain: satılan tek bir bilet)
dim_tarih = pd.DataFrame({"tarih_sk": [20260110, 20260214, 20260320, 20260705],
                          "ay": ["2026-01", "2026-02", "2026-03", "2026-07"], "hafta_sonu": [True, True, False, False]})
dim_film = pd.DataFrame({"film_sk": [1, 2, 3], "film": ["Kuzey Işığı", "Son Durak", "Kayıp Ada"],
                         "tur": ["dram", "gerilim", "animasyon"]})
dim_sinema = pd.DataFrame({"sinema_sk": [10, 11, 12], "sinema": ["Kızılay", "Alsancak", "Kadıköy"],
                           "sehir": ["Ankara", "İzmir", "İstanbul"]})
fact_bilet = pd.DataFrame({
    "tarih_sk":  [20260110, 20260110, 20260214, 20260214, 20260320, 20260705, 20260705, 20260705],
    "film_sk":   [1, 3, 2, 2, 1, 3, 3, 2],
    "sinema_sk": [10, 12, 11, 12, 10, 12, 11, 10],
    "adet":      [2, 4, 1, 2, 3, 5, 2, 1],
    "tutar":     [300, 480, 160, 320, 450, 600, 240, 160],
})
star = (fact_bilet.merge(dim_tarih, on="tarih_sk").merge(dim_film, on="film_sk").merge(dim_sinema, on="sinema_sk"))
print("Şehir ve türe göre gelir:")
print(star.pivot_table(index="sehir", columns="tur", values="tutar", aggfunc="sum", fill_value=0, margins=True, margins_name="toplam"))

# 2) Slowly changing dimension: Elif Haziran'da Ankara'dan İzmir'e taşınıyor
aylar = pd.period_range("2026-01", "2026-12", freq="M")
satis = pd.DataFrame([(m.strftime("%Y-%m"), c, t) for m in aylar for c, t in [("Elif", 300), ("Mert", 450), ("Zeynep", 150)]],
                     columns=["ay", "musteri", "tutar"])
gercek_sehir = lambda m, c: {"Mert": "İstanbul", "Zeynep": "Ankara"}.get(c, "Ankara" if m < "2026-06" else "İzmir")
satis["satis_anindaki_sehir"] = [gercek_sehir(m, c) for m, c in zip(satis["ay"], satis["musteri"])]

# Type 1: boyuttaki şehir üzerine yazılır, bütün geçmiş yeni şehre gider
tip1 = satis.assign(sehir=satis["musteri"].map({"Elif": "İzmir", "Mert": "İstanbul", "Zeynep": "Ankara"}))
# Type 2: her değişiklik yeni bir boyut satırı (yeni surrogate key) açar; fact satırı satış anındaki sürümü gösterir
dim_musteri_t2 = pd.DataFrame({
    "musteri_sk": [1, 2, 3, 4], "musteri_id": ["Elif", "Mert", "Zeynep", "Elif"],
    "sehir": ["Ankara", "İstanbul", "Ankara", "İzmir"],
    "gecerli_baslangic": ["2025-01", "2025-01", "2025-01", "2026-06"],
    "gecerli_bitis": ["2026-05", "9999-12", "9999-12", "9999-12"],
    "guncel_mi": [False, True, True, True]})
def sk_bul(ay, mid):
    r = dim_musteri_t2[(dim_musteri_t2.musteri_id == mid) & (dim_musteri_t2.gecerli_baslangic <= ay) & (dim_musteri_t2.gecerli_bitis >= ay)]
    return int(r.musteri_sk.iloc[0])
satis["musteri_sk"] = [sk_bul(m, c) for m, c in zip(satis["ay"], satis["musteri"])]
tip2 = satis.merge(dim_musteri_t2[["musteri_sk", "sehir"]], on="musteri_sk")
print(dim_musteri_t2.to_string(index=False))
rapor = pd.DataFrame({"gerçek (satış anındaki şehir)": satis.groupby("satis_anindaki_sehir")["tutar"].sum(),
                      "Type 1": tip1.groupby("sehir")["tutar"].sum(),
                      "Type 2": tip2.groupby("sehir")["tutar"].sum()}).fillna(0).astype(int)
print("Şehre göre yıllık gelir:")
print(rapor)
# Type 2'de "bugünkü şehre göre" rapor da mümkün: güncel satırın şehrini müşteri kimliği üzerinden bağla
guncel = dim_musteri_t2[dim_musteri_t2.guncel_mi].set_index("musteri_id")["sehir"]
print("Type 2, bugünkü şehre göre:", satis.assign(s=satis.musteri.map(guncel)).groupby("s")["tutar"].sum().to_dict())

# 3) Grain hatası: sipariş başına 15 TL hizmet bedeli her bilet satırına yazılırsa
siparis = pd.DataFrame({"siparis_no": [1, 2, 3, 4], "bilet_sayisi": [1, 3, 2, 4], "hizmet_bedeli": [15, 15, 15, 15]})
bilet_satirlari = siparis.loc[siparis.index.repeat(siparis.bilet_sayisi)]
print("Gerçek hizmet bedeli:", siparis.hizmet_bedeli.sum(),
      "| her bilet satırına yazılınca toplam:", bilet_satirlari.hizmet_bedeli.sum(),
      "| bilete bölününce toplam:", round((bilet_satirlari.hizmet_bedeli / bilet_satirlari.bilet_sayisi).sum(), 2))

# 4) Semi-additive ölçü: günlük aktif üye sayısı (periodic snapshot)
uye = pd.Series([1200, 1210, 1225, 1218, 1240, 1290, 1305],
                index=["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"])
print("Haftalık toplam (anlamsız):", uye.sum(), "| ortalama:", round(uye.mean(), 1), "| hafta sonu değeri:", uye.iloc[-1])

# 5) One Big Table ile star schema: 10 milyon bilet satırında kaç bayt tekrar eder? (sıkıştırmasız, kaba hesap)
n_bilet, n_film, n_sinema = 10_000_000, 400, 120
film_bayt, sinema_bayt, anahtar_bayt = 60, 50, 4      # film adı+tür, sinema adı+şehir, tamsayı key
star_bayt = n_bilet * 2 * anahtar_bayt + n_film * (film_bayt + anahtar_bayt) + n_sinema * (sinema_bayt + anahtar_bayt)
obt_bayt = n_bilet * (film_bayt + sinema_bayt)
print(f"Star schema film+sinema bilgisi: {star_bayt / 1e6:.1f} MB | One Big Table: {obt_bayt / 1e6:.1f} MB | oran {obt_bayt / star_bayt:.1f}x")
```

Çıktı:

```
Şehir ve türe göre gelir:
tur       animasyon  dram  gerilim  toplam
sehir                                     
Ankara            0   750      160     910
İstanbul       1080     0      320    1400
İzmir           240     0      160     400
toplam         1320   750      640    2710
 musteri_sk musteri_id    sehir gecerli_baslangic gecerli_bitis  guncel_mi
          1       Elif   Ankara           2025-01       2026-05      False
          2       Mert İstanbul           2025-01       9999-12       True
          3     Zeynep   Ankara           2025-01       9999-12       True
          4       Elif    İzmir           2026-06       9999-12       True
Şehre göre yıllık gelir:
          gerçek (satış anındaki şehir)  Type 1  Type 2
Ankara                             3300    1800    3300
İstanbul                           5400    5400    5400
İzmir                              2100    3600    2100
Type 2, bugünkü şehre göre: {'Ankara': 1800, 'İstanbul': 5400, 'İzmir': 3600}
Gerçek hizmet bedeli: 60 | her bilet satırına yazılınca toplam: 150 | bilete bölününce toplam: 60.0
Haftalık toplam (anlamsız): 8688 | ortalama: 1241.1 | hafta sonu değeri: 1305
Star schema film+sinema bilgisi: 80.0 MB | One Big Table: 1100.0 MB | oran 13.7x
```

Çıktıyı nasıl okumalı? İlk tablo star schema bölümündeki pivotun aynısıdır; toplam gelir 2.710 TL'dir. Müşteri boyutu Elif için iki satır içerir ve şehir raporunda Type 2 sütunu gerçek sütunuyla birebir aynıdır, Type 1 ise 1.500 TL'yi Ankara'dan İzmir'e kaydırır. "Bugünkü şehre göre" satırı, Type 2'nin Type 1 görünümünü de üretebildiğini gösterir. Grain satırında aynı 60 TL'lik bedel, bilet satırlarına kopyalanınca 150 TL görünür. Son iki satır semi-additive ölçünün toplamının anlamsızlığını ve OBT'nin sıkıştırmasız boyutunu verir.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Grain ilan edilmemiş | Aynı tabloda hem bilet hem sipariş satırları, toplamlar tutmuyor | Her fact tablosu için grain'i bir cümleyle yaz; farklı grain'leri ayrı fact tablolarına ayır |
| Fan-out (çift sayım) | İki fact join edilince tutarlar katlanıyor | Her fact'i kendi grain'inde özetle, sonra ortak dimension'larla yan yana getir (drill-across) |
| Geçmiş raporlar değişiyor | Geçen yılın şehir raporu bugün farklı çıkıyor | Analizde önemli nitelikler için SCD Type 2 kullan |
| Type 2 boyutunda yanlış sürüme bağlanma | Taşınmadan önceki satışlar yeni şehirde | Yüklemede fact tarihini geçerlilik aralığıyla eşleştir; geç gelen kayıtlar için aynı mantığı uygula |
| Semi-additive ölçünün zamanda toplanması | Haftalık stok ya da üye sayısı gerçekdışı büyük | BI aracında bu ölçü için ortalama ya da dönem sonu toplamını tanımla |
| Oranların ortalamasının alınması | Bölge doluluk oranı yanlış | Payı ve paydayı ayrı additive ölçüler olarak sakla, oranı en sonda hesapla |
| Her ekibin kendi müşteri tablosu | Aynı müşteri sayısı iki raporda farklı | Conformed dimension ve bus matrix; tanımları tek yerde yönet |
| Fact tablosunda açıklayıcı metinler | Fact tablosu geniş ve yavaş | Metinleri dimension'lara taşı, fact'te yalnızca key'ler ve sayılar kalsın |
| Çok sayıda küçük bayrak sütunu | Fact tablosu onlarca evet/hayır sütunuyla dolu | Junk dimension'da topla |
| Kaynak sistem key'ini primary key yapmak | İki sistemin müşteri numaraları çakışıyor, Type 2 yapılamıyor | Dimension'larda surrogate key kullan, kaynak key'i ayrı sütunda tut |

## Kendini sına

<details><summary>1. Bir e-ticaret şirketinde "sipariş kalemi" grain'inde bir fact tablosu var. Kargo ücreti sipariş başına alınıyor. Bu ücreti nereye koyarsınız?</summary>

İki seçenek vardır. Kargo ücretini sipariş kalemlerine bir kurala göre (eşit ya da tutar oranında) bölüp her kalem satırına payını yazmak; böylece toplam doğru kalır ve ürün bazında kârlılık hesaplanabilir. Ya da sipariş grain'inde ayrı bir fact tablosu kurup ücreti orada tutmak. Ücretin kalem satırlarına aynen kopyalanması toplamı kalem sayısı kadar şişirir.
</details>

<details><summary>2. Bir bankada müşterinin segmenti (bireysel, premium) yılda birkaç kez değişebiliyor ve yönetim "segment bazında yıllık gelir" raporu istiyor. Hangi SCD türünü seçersiniz?</summary>

Type 2. Gelir, işlem anındaki segmente yazılmalıdır; Type 1 bir müşteri premium'a geçtiğinde onun bütün geçmiş gelirini premium segmentte gösterir ve geçmiş raporları değiştirir. Type 2 ayrıca güncel satır üzerinden "müşterilerin bugünkü segmentine göre" raporu da üretebilir. Segment çok sık değişiyorsa Type 4 (mini-dimension) düşünülebilir.
</details>

<details><summary>3. Günlük hesap bakiyesi snapshot'ında bir ayın bakiyelerini toplamak neden yanlıştır? Ne kullanılmalıdır?</summary>

Bakiye bir durum ölçüsüdür (semi-additive): müşteriler ve şubeler boyunca toplanabilir, ama zamanda toplamak aynı parayı her gün yeniden saymak demektir. Soruya göre ay sonu bakiyesi ya da aylık ortalama bakiye kullanılır.
</details>

<details><summary>4. Star schema ile snowflake schema arasındaki fark nedir ve sütun tabanlı bir veri ambarında neden çoğunlukla star tercih edilir?</summary>

Snowflake'te dimension tabloları normalize edilir (sinema, şehir, bölge ayrı tablolar); star'da tek bir denormalize tabloda tutulur. Sütun tabanlı depolar tekrar eden değerleri dictionary ve run-length encoding ile zaten iyi sıkıştırdığı için snowflake'in depolama kazancı küçük kalır, buna karşılık her sorguya ek join'ler eklenir ve şema kullanıcılar için zorlaşır.
</details>

<details><summary>5. "Gösterimde olup hiç bilet satmayan filmleri bul" sorusu bilet fact tablosuyla neden cevaplanamaz? Ne gerekir?</summary>

Bilet fact tablosu yalnızca olan satışları içerir; hiç satılmayan bir gösterimin orada satırı yoktur. Hangi filmin hangi salonda hangi gün gösterimde olduğunu kaydeden bir factless fact tablosu gerekir; gösterim listesinden satış olanlar çıkarılınca satışsız gösterimler bulunur.
</details>

<details><summary>6. Bir ekip bütün raporlarını tek bir One Big Table üzerinden yapıyor. Bir filmin türü değiştirildiğinde ne olur ve bu nasıl yönetilir?</summary>

Tür bilgisi her bilet satırına kopyalandığı için OBT'nin ilgili satırlarının yeniden üretilmesi gerekir; yeniden üretilene kadar rapor eski türü gösterir ve aynı bilgiyi taşıyan başka OBT'ler varsa birbirleriyle tutarsız olabilir. En sağlam yol, asıl modeli star schema olarak tutup OBT'leri ondan otomatik ve düzenli olarak üretmektir.
</details>

## Kaynaklar

- R. Kimball, M. Ross, *The Data Warehouse Toolkit*, 3. baskı (grain, fact türleri, SCD, bus matrix).
- W. H. Inmon, *Building the Data Warehouse*.
- D. Linstedt, M. Olschimke, *Building a Scalable Data Warehouse with Data Vault 2.0*.
- J. Reis, M. Housley, *Fundamentals of Data Engineering*, veri modelleme bölümü (Kimball, Inmon, Data Vault ve geniş tablolar karşılaştırması).
- Kimball Group, "Dimensional Modeling Techniques" (SCD Type 0–7 tanımları).
- dbt belgeleri, "Snapshots" (Type 2 geçmişinin otomatik üretilmesi).

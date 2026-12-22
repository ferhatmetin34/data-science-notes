## Bu konu neden önemli?

Önceki konularda verinin birden fazla makineye kopyalandığını ve bölündüğünü gördük. Bu, sistemi güçlü yapar ama yeni bir soru doğurur: **makineler birbiriyle konuşamadığında ne olacak?** Ağlar kopar, makineler yavaşlar, mesajlar kaybolur ya da iki kez gelir. Dağıtık bir sistemde bunlar "olursa" değil, "ne zaman olursa" sorusudur.

Bu sayfada üç soruyu cevaplayacağız:

- **CAP ve PACELC:** ağ koptuğunda ve kopmadığında hangi seçimleri yapmak zorundayız?
- **Consistency modelleri:** "veri tutarlı" demek tam olarak ne demek? Hangi seviye ne zaman yeterli?
- **Fault tolerance:** hatalara rağmen çalışmaya devam etmek için hangi teknikleri kullanırız? (timeout, retry, backoff, idempotency, circuit breaker, consensus)

Data engineer için bunlar günlük işin parçasıdır. Bir pipeline'ın aynı veriyi iki kez yazması, Kafka'da bir mesajın iki kez işlenmesi, bir API çağrısının zaman aşımına uğrayıp tekrar denenmesi hep bu konunun içindedir.

> **Gerçek hayatta:** İki şubesi olan bir banka düşün. Şubeler arasındaki telefon hattı koptu. Bir müşteri bir şubeden para çekmek istiyor. Banka ya "hat kopuk, şu an işlem yapamıyoruz" der (tutarlılığı seçer), ya da "tamam, çekin" der ve hat düzelince hesapları birleştirmeye çalışır (erişilebilirliği seçer). İkinci durumda müşteri aynı parayı iki şubeden birden çekmiş olabilir. CAP teoremi bu seçimden kaçılamayacağını söyler.

## 1. CAP teoremi

CAP üç özelliğin baş harfleridir:

- **C, Consistency:** her okuma, en son yazılan değeri görür. Bütün kopyalar tek bir kopya gibi davranır.
- **A, Availability:** çalışan her makine her isteğe (hata değil) bir cevap verir.
- **P, Partition tolerance:** makineler arasındaki ağ koptuğunda da sistem çalışmaya devam eder.

Teorem şunu söyler: **ağ koptuğunda (partition), C ile A'dan sadece birini seçebilirsin.**

Sık yapılan bir yanlış anlama, "üçünden ikisini seç" demektir. Oysa dağıtık bir sistemde ağın kopmasını engelleyemezsin; P bir seçim değil, bir gerçekliktir. Asıl seçim şudur: **ağ koptuğu anda ne yapacaksın?**

- **CP:** tutarlılığı korursun. Çoğunluğa ulaşamayan taraf isteği reddeder ya da bekletir. Kullanıcı hata görebilir ama yanlış veri görmez.
- **AP:** erişilebilirliği korursun. Her taraf isteği kabul eder. Kullanıcı hep cevap alır ama taraflar bir süre farklı veriler görebilir. Ağ düzelince farklılıkların birleştirilmesi gerekir.

**Elle örnek.** 3 kopyalı bir stok sistemi var: 2 kopya İstanbul'da, 1 kopya Frankfurt'ta. Stok 5. Ağ koptu ve iki şehirde de birer ürün satılmak isteniyor.

- **CP sistemde:** İstanbul tarafında 3 kopyanın 2'si var, yani çoğunluk orada. Satış kabul edilir, stok 4 olur. Frankfurt tek başına çoğunluk değildir, satışı **reddeder**. Sonuç: stok doğru (4), ama Frankfurt'taki müşteri hata gördü.
- **AP sistemde:** iki taraf da satışı kabul eder. İstanbul "stok 4", Frankfurt da "stok 4" der. Gerçekte 2 ürün satıldı, doğru stok **3**. Ağ düzelince "son yazan kazanır" kuralı kullanılırsa sonuç 4 olur ve bir satış kaybolur. Doğru birleştirme için "stok kaç oldu" değil "kaç tane azaldı" bilgisini saklamak gerekir.

Aşağıdaki şekilde iki senaryoyu kendin dene.

<!-- fig:cpap -->

**Hangisini seçmeli?** Verinin türüne bağlıdır:

| veri | seçim | neden |
|---|---|---|
| banka bakiyesi, ödeme | CP | yanlış bakiye, hatadan çok daha pahalıdır |
| son stoktaki ürün, uçak koltuğu | CP | aynı koltuğu iki kişiye satmamak gerekir |
| sosyal medya beğeni sayısı | AP | 1.203 yerine 1.201 görünmesi kimseyi üzmez |
| alışveriş sepeti | AP | sepete ekleyememek, sepetin bir an eski görünmesinden kötüdür |
| ürün yorumları, öneri listesi | AP | birkaç saniye gecikme önemsizdir |

## 2. PACELC: ağ kopmadığında da bir seçim var

CAP sadece ağ koptuğu anı anlatır. Ama sistem zamanın çoğunda sağlamdır. **PACELC** şunu ekler:

> **P**artition varsa **A** ile **C** arasında seç; **E**lse (yoksa) **L**atency (gecikme) ile **C** arasında seç.

Neden? Çünkü tutarlılık, kopyaların birbirini beklemesi demektir ve beklemek zaman alır.

**Elle hesap.** İstanbul'daki bir veritabanı, kopyasını Frankfurt'ta tutuyor. İki şehir arasında gidiş-dönüş süresi 40 ms. Yerel bir yazma 2 ms sürüyor.

- **Senkron replication (C'yi seç):** her yazma Frankfurt'un "aldım" demesini bekler: 2 + 40 = **42 ms**.
- **Asenkron replication (L'yi seç):** yazma hemen onaylanır: **2 ms**. Ama İstanbul'daki makine o an bozulursa son yazmalar kaybolabilir.

Yazma başına 40 ms fark küçük görünebilir. Ama bir kullanıcı isteği 10 yazma yapıyorsa fark 400 ms olur.

| sistem | partition'da | normalde |
|---|---|---|
| PostgreSQL (senkron replication ile) | C | C (gecikme kabul) |
| Cassandra, DynamoDB (varsayılan ayarlarla) | A | L (düşük gecikme) |
| MongoDB (varsayılan ayarlarla) | C | C'ye yakın |
| Spanner, CockroachDB | C | C (gecikme kabul) |

## 3. Consistency modelleri

"Tutarlı" kelimesi farklı sistemlerde farklı şeyler anlatır. Güçlüden zayıfa doğru en önemlileri:

**Strong consistency (linearizability):** sistem tek bir kopya varmış gibi davranır. Bir yazma bittikten sonra kim okursa okusun yeni değeri görür.
- *Örnek:* Ayşe hesabından 100 TL çekti ve "tamam" mesajını aldı. Bir saniye sonra Mehmet bakiyeye baktığında 100 TL eksik görmelidir.
- *Bedeli:* gecikme ve partition'da erişilemezlik.

**Causal consistency:** sebep-sonuç ilişkisi olan işlemler herkes tarafından aynı sırada görülür.
- *Örnek:* Ayşe "Bu akşam yemek var mı?" diye sordu, Mehmet "Evet" diye cevap verdi. Hiç kimse "Evet"i sorudan önce görmemelidir. Birbiriyle ilgisi olmayan iki mesajın sırası ise farklı görülebilir.

**Read-your-writes:** bir kullanıcı kendi yazdığını her zaman görür. Başkalarının yazdıklarını biraz geç görebilir.
- *Örnek:* Ayşe profil fotoğrafını değiştirdi. Sayfayı yenileyince yeni fotoğrafı mutlaka görmelidir. Mehmet birkaç saniye eski fotoğrafı görebilir.

**Monotonic reads:** bir kullanıcı zamanda geri gitmez. Bir kez yeni değeri gördüyse sonradan eski değeri görmez.
- *Örnek:* bir yorumun 5 beğenisi olduğunu gördün. Sayfayı yenileyince 3 beğeni görmemelisin.

**Eventual consistency:** yeni yazma gelmezse bütün kopyalar **sonunda** aynı değere ulaşır. Ne zaman ulaşacakları garanti edilmez.
- *Örnek:* bir videonun izlenme sayısı farklı ülkelerde birkaç saniye farklı görünebilir, ama sonunda hepsi aynı olur.
- *Bedeli:* uygulama kısa süreli tutarsızlıklara hazırlıklı olmalıdır.

> **Gerçek hayatta:** Strong consistency, bütün sınıfın aynı tahtaya baktığı bir derstir: öğretmen bir şey yazdığı anda herkes görür. Eventual consistency ise öğretmenin notu WhatsApp grubuna atmasıdır: herkes notu alır ama bazısı hemen, bazısı internete bağlanınca alır. Read-your-writes, en azından mesajı gönderenin kendi mesajını hemen görmesidir.

## 4. Fault tolerance: hatalarla yaşamak

Dağıtık sistemde olabilecek hatalar:

- **Crash:** makine durur. En kolay hata türüdür, çünkü en azından cevap gelmediği bellidir.
- **Ağ hataları:** mesaj kaybolur, gecikir, iki kez gelir ya da sırası değişir.
- **Yavaşlık (gray failure):** makine çalışıyor ama 100 kat yavaş. Health check'e "OK" der ama isteklere zamanında cevap veremez. Bu, en sinsi hata türüdür.
- **Saat farkı:** farklı makinelerin saatleri birkaç milisaniye, hatta saniye farklı olabilir. "Son yazan kazanır" kuralı bu yüzden tehlikelidir.

Önemli bir gerçek: **bir isteğe cevap gelmediğinde, karşı tarafta ne olduğunu bilemezsin.** İstek ulaşmamış olabilir, ulaşıp işlenmiş ama cevap kaybolmuş olabilir, ya da karşı taraf hâlâ çalışıyor olabilir. Aşağıdaki tekniklerin hepsi bu belirsizlikle başa çıkmak içindir.

### Timeout

Sonsuza kadar beklememek için her çağrıya bir süre sınırı konur.

- *Nasıl seçilir?* Servisin normal cevap sürelerine bak. Cevapların %99'u 200 ms'nin altında geliyorsa (p99 = 200 ms), timeout'u bunun birkaç katı, örneğin 1 saniye yapmak makuldür. Çok kısa timeout, sağlam istekleri de başarısız sayar. Çok uzun timeout, çökmüş bir servisi beklerken senin servisini de kilitler.

### Retry ve exponential backoff

Geçici hatalar (kısa ağ kopması, yeniden başlayan bir sunucu) için tekrar denemek mantıklıdır. Ama **nasıl** tekrar denendiği çok önemlidir.

- **Exponential backoff:** her başarısız denemeden sonra bekleme süresi katlanır. 1 saniyeden başlarsak: 1, 2, 4, 8 saniye. 5 denemede toplam bekleme 1 + 2 + 4 + 8 = **15 saniye** olur. Bu, servise toparlanması için zaman tanır.
- **Jitter:** bekleme süresine rastgelelik eklenir. Örneğin "4 saniye" yerine "0 ile 4 saniye arasında rastgele bir süre". Yoksa aynı anda hata alan binlerce istemci aynı anda tekrar dener ve servisi yeniden çökertir.
- **Deneme sayısına sınır:** sonsuza kadar denenmez. Belli bir sayıdan sonra hata kullanıcıya iletilir.

**Elle hesap: retry çarpanı.** Bir istek 3 katmandan geçiyor: web → sipariş servisi → stok servisi. Her katman hata alınca 3 kez deniyor. Stok servisi çökmüşse, kullanıcının **tek** isteği stok servisine 3 × 3 × 3 = **27** istek olarak ulaşır. Bu yüzden retry genelde sadece **tek bir katmanda** (çoğunlukla en dışta) yapılır.

Aşağıdaki simülasyonda dört retry stratejisini karşılaştırabilirsin.

<!-- sim:retrylab -->

### Idempotency

Bir işlem **idempotent** ise onu bir kez de yapsan, beş kez de yapsan sonuç aynıdır. Retry'ın güvenli olması için işlemin idempotent olması gerekir.

- `stok = 4` **idempotent**tir: kaç kez çalışırsa çalışsın stok 4 olur.
- `stok = stok - 1` idempotent **değildir**: iki kez çalışırsa stok iki azalır.

**Elle örnek: çift ödeme.** Müşteri 250 TL'lik siparişi onayladı. Sipariş servisi ödeme servisine "250 TL çek" isteği gönderdi. Ödeme servisi parayı çekti ama cevap ağda kayboldu. Sipariş servisi timeout aldı ve tekrar denedi. Ödeme servisi parayı **bir kez daha** çekti. Müşterinin kartından 500 TL çıktı.

**Çözüm: idempotency key.** Sipariş servisi her ödeme isteğine benzersiz bir anahtar ekler: `idempotency-key: siparis-8812`. Ödeme servisi bu anahtarı kaydeder. Aynı anahtarla ikinci istek gelirse parayı tekrar çekmez, ilk işlemin sonucunu döndürür. Ödeme API'lerinin çoğu bu yöntemi kullanır.

Data engineering'de de aynı fikir geçerlidir: bir pipeline adımı yarıda kalıp tekrar çalıştırılırsa aynı veriyi ikinci kez eklememelidir. Bunun için `INSERT` yerine `MERGE`/`UPSERT` kullanılır ya da o günün partition'ı silinip baştan yazılır.

### Circuit breaker

Bir servis çökmüşse ona istek göndermeye devam etmek hem zaman kaybıdır hem de servisin toparlanmasını zorlaştırır. Circuit breaker, evdeki sigorta gibi çalışır:

- **Closed (kapalı):** her şey normal, istekler geçer. Hatalar sayılır.
- **Open (açık):** son 20 isteğin %50'sinden fazlası hata verdiyse sigorta atar. 30 saniye boyunca istekler servise hiç gönderilmeden hemen hata döner (ya da yedek bir cevap verilir: örneğin öneri servisi çöktüyse "en popüler ürünler" gösterilir).
- **Half-open (yarı açık):** 30 saniye sonra birkaç deneme isteği geçirilir. Başarılı olurlarsa devre kapanır, olmazlarsa yine açılır.

### Consensus ve Raft

Birden fazla makinenin bir konuda (örneğin "leader kim?" ya da "log'un 57. kaydı nedir?") **anlaşması** gerekir. Bunu ağ koparken ve makineler çökerken bile doğru yapmak zordur. **Raft**, bu iş için yaygın olarak kullanılan, anlaşılması kolay olsun diye tasarlanmış bir algoritmadır. etcd (dolayısıyla Kubernetes), Consul ve Kafka'nın yeni sürümleri (KRaft) Raft kullanır.

Raft'ın sezgisel özeti:

1. **Leader seçimi.** Her makine bir süre leader'dan haber bekler. Bu süre her makinede rastgeledir (örneğin 150 ile 300 ms arası), böylece genelde biri diğerlerinden önce davranır. Süresi dolan makine kendini aday ilan eder, **term** (dönem) numarasını bir artırır ve oy ister. **Çoğunluğun** oyunu alan leader olur.
2. **Log replication.** Bütün yazmalar leader'a gelir. Leader yazmayı log'una ekler ve follower'lara gönderir. Yazma, **çoğunluk** onu kaydettiğinde kesinleşir (commit).
3. **Güvenlik.** Her term'de en fazla bir leader olabilir. Eski term'den kalan bir leader yeni term'i gördüğünde geri çekilir.

**Neden hep çoğunluk?** İki çoğunluk her zaman en az bir makinede kesişir. Bu yüzden ağ ikiye bölünse bile iki ayrı leader aynı anda yazma kabul edemez (split brain olmaz).

**Elle hesap: kaç makine, kaç hataya dayanır?** $n$ makinelik bir kümede çoğunluk $\lfloor n/2 \rfloor + 1$'dir. Küme en fazla $\lfloor (n-1)/2 \rfloor$ makinenin çökmesine dayanabilir.

| makine sayısı | çoğunluk | dayanabileceği çökme |
|---|---|---|
| 3 | 2 | 1 |
| 4 | 3 | 1 |
| 5 | 3 | 2 |
| 7 | 4 | 3 |

4 makine, 3 makineden daha fazla hataya dayanmaz ama bir makine daha fazla maliyet getirir. Bu yüzden consensus kümeleri hep **tek sayıda** (3, 5, 7) makineyle kurulur.

### Availability'yi sayılarla konuşmak

| availability | yılda kesinti | ayda kesinti |
|---|---|---|
| %99 | 3,65 gün | 7,2 saat |
| %99,9 | 8,8 saat | 43 dakika |
| %99,99 | 53 dakika | 4,3 dakika |
| %99,999 | 5,3 dakika | 26 saniye |

Her "9" eklemek, maliyeti ve karmaşıklığı ciddi şekilde artırır. Bir raporlama dashboard'u için %99,9 genelde yeterlidir; bir ödeme sistemi için %99,99 ve üstü beklenir.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| CAP / PACELC | feature store seçimi: online feature'lar için düşük gecikme (AP/L), finansal veriler için tutarlılık (C) |
| eventual consistency | data lake'e yazılan dosyaların bir süre sonra görünür olması; read replica'dan beslenen raporlar |
| idempotency | pipeline'ların tekrar çalıştırılabilir olması (aynı günü iki kez çalıştırınca veri iki katına çıkmamalı); Kafka'da exactly-once ve idempotent producer |
| retry + backoff | dış API'lerden veri çekmek; bulut depolamaya yazmak; Airflow'da `retries` ve `retry_exponential_backoff` |
| circuit breaker | model servisi çöktüğünde basit bir kural tabanlı tahmine geri dönmek (fallback) |
| Raft / consensus | Kafka (KRaft), etcd ve Kubernetes, ZooKeeper (Zab) |
| timeout | uzun süren bir Spark job'ının ya da SQL sorgusunun zaman aşımına uğraması |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Çift işlem (aynı şey iki kez yapıldı).**
- *Tespit:* aynı sipariş iki kez kaydedilmiş; müşteriden iki kez para çekilmiş; günlük toplamlar beklenenin iki katı.
- *Çözüm:* işlemleri idempotent yap: idempotency key, `MERGE`/`UPSERT`, partition'ı silip yeniden yazma.
- *Örnek:* Airflow görevi yarıda kaldı ve tekrar çalıştı. `INSERT INTO satislar SELECT ...` ikinci kez çalıştığı için o günün satışları iki kez eklendi. `DELETE WHERE tarih = '2026-12-21'` ve ardından `INSERT` ile görev idempotent hale geldi.

**2. Retry fırtınası.**
- *Tespit:* çöken bir servis yeniden başladığı anda tekrar çöküyor; trafik normalin kat kat üstüne çıkıyor.
- *Çözüm:* exponential backoff + jitter, deneme sayısına sınır, retry'ı tek katmanda yapmak, circuit breaker.
- *Örnek:* 3 katmanın her biri 3 kez deniyordu; stok servisine normalin 27 katı istek gitti.

**3. Split brain.**
- *Tespit:* iki makine aynı anda kendini leader sanıyor; veriler çakışıyor.
- *Çözüm:* leader seçimini çoğunluk oyuyla yapan bir consensus algoritması kullan; kümeyi tek sayıda makineyle kur; eski leader'ın yazmalarını term numarasıyla engelle (fencing).
- *Örnek:* 2 makinelik bir kümede ağ koptu; iki taraf da diğerini ölü sanıp leader oldu. 3 makine olsaydı, tek kalan makine çoğunluğu sağlayamadığı için leader olamazdı.

**4. Yanlış timeout.**
- *Tespit:* çok kısa: sağlam istekler bile timeout yüzünden başarısız oluyor ve retry trafiği artıyor. Çok uzun: bir servis yavaşlayınca onu çağıran bütün servislerin thread'leri dolup kilitleniyor.
- *Çözüm:* timeout'u gerçek cevap sürelerine (p99) göre seç; her katmanın timeout'u, çağırdığı katmanınkinden büyük olsun.
- *Örnek:* web katmanının timeout'u 2 saniye, arka servisin timeout'u 5 saniyeydi. Web vazgeçtikten sonra arka servis 3 saniye daha boşuna çalışıyordu.

**5. Eventual consistency'yi hesaba katmamak.**
- *Tespit:* bir işlem az önce yazılan veriyi bulamıyor ve hata veriyor; testlerde her şey düzgün çalışıyor ama üretimde ara sıra hata çıkıyor.
- *Çözüm:* kritik okumalarda strong consistency seçeneğini kullan (leader'dan oku, `QUORUM` ile oku); ya da "veri henüz yoksa biraz bekleyip tekrar dene" mantığı ekle.
- *Örnek:* bir pipeline dosyayı yazdıktan hemen sonra dosyaları listeleyip okuyordu; listeleme birkaç saniye eski olduğu için yeni dosya atlanıyordu.

**6. "Son yazan kazanır" ile kaybolan güncellemeler.**
- *Tespit:* iki kullanıcının aynı anda yaptığı değişikliklerden biri iz bırakmadan kayboluyor.
- *Çözüm:* sürüm numarası ile kontrol et (optimistic locking: "sürüm hâlâ 7 ise güncelle"); sayaçları "değeri yaz" yerine "şu kadar artır" olarak sakla.
- *Örnek:* AP bir sistemde iki şehir aynı anda stoğu 5'ten 4'e indirdi; birleştirilince sonuç 4 oldu, doğrusu 3'tü.

## Python ile

**Exponential backoff + jitter ile retry:**

```python
import random, time

def tekrar_dene(islem, deneme=5, taban=1.0, ust=30.0):
    for i in range(deneme):
        try:
            return islem()
        except ConnectionError:
            if i == deneme - 1:
                raise                                   # son deneme: hatayı ilet
            bekle = random.uniform(0, min(ust, taban * 2 ** i))   # full jitter
            time.sleep(bekle)
```

**Idempotency key ile çift ödemeyi önlemek:**

```python
islenenler = {}   # gerçekte bir veritabanı tablosu olur

def odeme_al(idempotency_key, tutar):
    if idempotency_key in islenenler:          # bu istek daha önce geldi
        return islenenler[idempotency_key]     # parayı tekrar çekme
    sonuc = karttan_cek(tutar)
    islenenler[idempotency_key] = sonuc
    return sonuc

odeme_al("siparis-8812", 250)
odeme_al("siparis-8812", 250)   # retry: para ikinci kez çekilmez
```

**Basit bir circuit breaker:**

```python
import time

class CircuitBreaker:
    def __init__(self, esik=5, bekleme=30):
        self.hata, self.esik, self.bekleme = 0, esik, bekleme
        self.acildi = None

    def cagir(self, islem, yedek):
        if self.acildi and time.time() - self.acildi < self.bekleme:
            return yedek()                     # open: servisi hiç çağırma
        try:
            sonuc = islem()
            self.hata, self.acildi = 0, None   # başarılı: closed
            return sonuc
        except Exception:
            self.hata += 1
            if self.hata >= self.esik:
                self.acildi = time.time()      # sigorta attı
            return yedek()
```

## Sık yapılan hatalar

- **CAP'i "üçünden ikisini seç" diye anlamak.** Ağ kopması bir seçenek değildir; seçim sadece kopma anında C ile A arasındadır.
- **Eventual consistency'yi "sonunda düzelir, sorun yok" diye geçmek.** "Sonunda" ne kadar sürer ve o sürede kullanıcı ne görür, düşünülmelidir.
- **Idempotent olmayan işlemleri körü körüne tekrar denemek.**
- **Jitter'sız retry.** Binlerce istemci aynı anda tekrar dener.
- **Her katmanda retry.** Hata sayısı katlanarak çoğalır.
- **Çift sayıda makineli consensus kümesi.** 4 makine, 3 makineden daha fazla hataya dayanmaz.
- **Saatlere güvenmek.** Farklı makinelerin saatleriyle "hangisi önce oldu?" sorusuna güvenilir cevap verilemez.

## Kendini test et

<details><summary><b>1. 5 makinelik bir Raft kümesinde 2 makine çöktü. Küme yazma kabul edebilir mi? 3 makine çökerse ne olur?</b></summary>

Çoğunluk ⌊5/2⌋ + 1 = 3'tür. 2 makine çökünce 3 makine kalır: çoğunluk var, küme **çalışır**. 3 makine çökünce 2 makine kalır: çoğunluk yok, küme **yeni yazma kabul edemez** (ama tutarlılık korunur).
</details>

<details><summary><b>2. Bir retry politikası 1 saniyeden başlayıp her seferinde ikiye katlanıyor ve en fazla 6 deneme yapıyor. İlk denemeden son denemeye kadar toplam en fazla ne kadar beklenir (jitter yokken)?</b></summary>

6 deneme arasında 5 bekleme vardır: 1 + 2 + 4 + 8 + 16 = **31 saniye**.
</details>

<details><summary><b>3. Aşağıdaki işlemlerden hangileri idempotenttir? (a) `UPDATE kullanici SET email = 'a@b.com' WHERE id = 7` (b) `UPDATE hesap SET bakiye = bakiye + 100 WHERE id = 7` (c) `DELETE FROM sepet WHERE id = 7`</b></summary>

**(a)** idempotenttir: kaç kez çalışırsa çalışsın e-posta aynı olur. **(b)** idempotent **değildir**: her çalışmada bakiye 100 artar. **(c)** idempotenttir: ilk çalışmada kayıt silinir, sonrakilerde silinecek bir şey kalmaz ve sonuç aynıdır.
</details>

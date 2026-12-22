## Bu konu neden önemli?

Bir web sitesi ya da API büyüdükçe dört sorun hemen ortaya çıkar:

- **Tek sunucu yetmez.** İstekleri birden fazla sunucuya dağıtmak gerekir: bu işe **load balancing** denir.
- **Veritabanı yavaştır ve pahalıdır.** Sık istenen sonuçları hızlı bir yerde saklamak gerekir: bu işe **caching** denir.
- **Kullanıcılar dünyanın her yerindedir.** Sabit dosyaları (resim, video, JavaScript) kullanıcıya yakın sunuculardan vermek gerekir: bunu **CDN** yapar.
- **Bazı istemciler aşırı istek gönderir.** Bir kullanıcının ya da hatalı bir script'in bütün sistemi yormasını engellemek gerekir: bu işe **rate limiting** denir.

Data engineer ve data scientist için bu konular doğrudan işin içindedir. Bir modeli API olarak sunduğunda önüne bir load balancer konur. Feature store'lar çoğu zaman Redis gibi bir cache'tir. Dış bir API'den veri çekerken o API'nin rate limit'ine takılırsın.

Bu sayfada hep aynı örnek üzerinden gideceğiz: online bir kahve dükkânı.

> **Gerçek hayatta:** Büyük bir süpermarket düşün. **Load balancer**, kasaların başında duran ve müşteriyi boş kasaya yönlendiren görevlidir. **Cache**, en çok satan ürünlerin depoda değil, kasanın hemen yanındaki rafta durmasıdır. **CDN**, aynı zincirin her mahallede küçük bir şubesinin olmasıdır: herkes merkez depoya gitmek zorunda kalmaz. **Rate limiting** ise "kampanyalı üründen kişi başı en fazla 5 adet" kuralıdır.

## 1. Load balancing

Load balancer, istemci ile sunucular arasında duran bir aracıdır. İstemci tek bir adrese istek gönderir; load balancer bu isteği arkadaki sunuculardan birine iletir.

Load balancer'ın üç işi vardır:

- **Yükü dağıtmak:** hiçbir sunucu aşırı yüklenmesin.
- **Bozuk sunucuyu devre dışı bırakmak:** her sunucuya birkaç saniyede bir **health check** isteği gönderir. Cevap vermeyen sunucuya yeni istek yollamaz.
- **Ölçeklemeyi kolaylaştırmak:** yoğun saatte yeni sunucu eklenir, load balancer onu listeye alır. İstemcinin hiçbir şey değiştirmesi gerekmez.

### Load balancing algoritmaları

**Round robin:** sırayla dağıtır. 1. istek A'ya, 2. istek B'ye, 3. istek C'ye, 4. istek yine A'ya gider.
- *Örnek:* 3 sunucuya 9 istek gelirse her sunucu tam 3 istek alır.
- *Zayıf yanı:* isteklerin süresini hesaba katmaz. A'ya gelen istekler uzun rapor sorgularıysa A tıkanır, B ve C boş bekler.

**Weighted round robin:** güçlü sunucuya daha çok istek verir.
- *Örnek:* A'nın 8 çekirdeği, B ile C'nin 4'er çekirdeği var. Ağırlıklar 2 : 1 : 1 olur. 100 isteğin **50**'si A'ya, **25**'er tanesi B ve C'ye gider.

**Least connections:** o anda en az açık bağlantısı olan sunucuya gönderir.
- *Örnek:* A'da 12, B'de 3, C'de 7 açık bağlantı var. Yeni istek **B**'ye gider. İsteklerin süreleri çok farklıysa round robin'den daha adildir.

**IP hash / sticky session:** aynı kullanıcıyı hep aynı sunucuya gönderir.
- *Örnek:* kullanıcının sepeti sunucunun belleğinde tutuluyorsa, kullanıcı başka sunucuya düşünce sepeti boş görür. Sticky session bunu önler. Daha iyi çözüm, sepeti sunucuda değil ortak bir yerde (Redis gibi) tutmaktır.

### Elle hesap: yeni sunucu eklenince ne olur? (consistent hashing)

Bazen her anahtarın hep aynı sunucuya gitmesi gerekir: örneğin birden fazla cache sunucusu varsa, "ürün 7"nin hangi cache'te olduğunu bilmek isteriz. En basit yol **anahtar mod sunucu sayısı**dır.

3 cache sunucusu ve 0'dan 11'e kadar 12 ürün düşünelim. Ürün $k$, $k \bmod 3$ numaralı sunucuya gider. Şimdi 4. sunucuyu ekleyelim; kural $k \bmod 4$ olur:

| ürün | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mod 3 | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 2 |
| mod 4 | 0 | 1 | 2 | 3 | 0 | 1 | 2 | 3 | 0 | 1 | 2 | 3 |
| yeri değişti mi? | hayır | hayır | hayır | evet | evet | evet | evet | evet | evet | evet | evet | evet |

12 üründen **9'unun** yeri değişti, yani **%75**. Bir anda cache'teki verinin çoğu yanlış sunucuda kalır ve bütün istekler veritabanına yığılır.

**Consistent hashing** bu sorunu çözer. Sunucular ve anahtarlar bir çemberin üzerine yerleştirilir. Her anahtar, çemberde saat yönünde ilerlerken karşılaştığı ilk sunucuya gider. Yeni sunucu eklenince sadece onun çemberde kapladığı aralıktaki anahtarlar taşınır. 4 sunucu varsa bu, anahtarların yaklaşık **1/4**'üdür, yani %75 yerine **%25**.

> **Gerçek hayatta:** Bir okulda öğrencileri soyadının ilk harfine göre sınıflara dağıttığını düşün. "Öğrenci numarası mod sınıf sayısı" kuralını kullansaydın, yeni bir sınıf açıldığında neredeyse herkesin sınıfı değişirdi. Consistent hashing'de yeni sınıf sadece komşu sınıflardan biraz öğrenci alır; geri kalan herkes yerinde kalır.

## 2. Caching

Cache, sık istenen veriyi hızlı bir yerde (genelde bellekte) tutan bir ara katmandır. Veritabanından bir ürünü okumak 50 ms sürebilir, bellekten okumak 1 ms'den azdır.

### Cache-aside: en yaygın kullanım

Uygulama önce cache'e bakar:

1. Veri cache'te varsa (**cache hit**) onu döndürür.
2. Yoksa (**cache miss**) veritabanından okur, sonucu cache'e yazar, sonra döndürür.

Sonraki istekler aynı veriyi cache'ten alır.

### Elle hesap: hit ratio ve ortalama süre

**Hit ratio**, isteklerin ne kadarının cache'ten karşılandığıdır. Kahve dükkânında saniyede 10.000 ürün sayfası isteği gelsin. Cache 1 ms'de, veritabanı 50 ms'de cevap versin. Hit ratio %90 olsun.

- Ortalama süre = 0,90 × 1 + 0,10 × 50 = 0,9 + 5 = **5,9 ms**. Cache olmasaydı 50 ms olurdu: yaklaşık **8,5 kat** hızlanma.
- Veritabanına giden istek: 10.000 × 0,10 = saniyede **1.000** istek. Cache olmasaydı 10.000 olurdu: veritabanının yükü **10'da 1**'ine iner.

Hit ratio'nun küçük farkları bile büyük etki yapar. Hit ratio %90'dan %99'a çıkarsa ortalama süre 0,99 × 1 + 0,01 × 50 = **1,49 ms** olur ve veritabanına giden istek saniyede **100**'e düşer.

### Cache neden bu kadar işe yarar?

Çünkü isteklerin dağılımı eşit değildir. Birkaç ürün çok, ürünlerin çoğu az istenir. Kahve dükkânında 1.000 ürün varsa en popüler 50 ürün isteklerin büyük bir kısmını oluşturur. Bu yüzden bütün ürünleri değil, sadece popüler olanları tutan küçük bir cache bile isteklerin çoğunu karşılar. Aşağıdaki simülasyonda bunu görebilirsin.

<!-- sim:cachelab -->

### Cache dolunca hangisi çıkar? (eviction)

Cache'in yeri sınırlıdır. Yeni bir veri girmesi gerekiyorsa birini çıkarmak gerekir.

- **LRU (Least Recently Used):** en uzun süredir kullanılmayanı çıkarır. En yaygın yöntemdir.
- **LFU (Least Frequently Used):** en az kullanılanı çıkarır.
- **FIFO:** ilk gireni ilk çıkarır. Basittir ama popüler bir veriyi de çıkarabilir.

**Elle LRU örneği.** Cache 3 ürün tutabiliyor. İstek sırası: A, B, A, C, A, D, B, A. Listeyi "en eski kullanılan solda, en yeni sağda" diye yazalım.

| istek | sonuç | cache (eski → yeni) | not |
|---|---|---|---|
| A | miss | A | |
| B | miss | A, B | |
| A | **hit** | B, A | A en yeniye taşındı |
| C | miss | B, A, C | cache doldu |
| A | **hit** | B, C, A | |
| D | miss | C, A, D | B en eski, çıkarıldı |
| B | miss | A, D, B | C çıkarıldı |
| A | **hit** | D, B, A | |

8 istekten 3'ü hit: hit ratio **3/8 = %37,5**. A sık kullanıldığı için hiç çıkarılmadı. LRU'nun mantığı budur: yakın zamanda kullanılan veri, yakında yine kullanılır.

### TTL: veri ne zaman eskir?

Cache'teki veri veritabanındaki verinin bir kopyasıdır. Veritabanında fiyat değişirse cache'teki eski fiyat yanlış olur. Buna **stale data** denir.

**TTL (time to live)**, cache'teki her verinin bir son kullanma süresidir. Ürün fiyatının TTL'i 60 saniye ise fiyat değiştikten sonra en fazla 60 saniye boyunca eski fiyat görünür. Sonra veri cache'ten silinir ve bir sonraki istek veritabanından taze veriyi okur.

TTL seçimi bir dengedir:

- **Kısa TTL:** veri daha taze, ama hit ratio düşer ve veritabanı yorulur.
- **Uzun TTL:** hit ratio yüksek, ama eski veri daha uzun süre görünür.

Bir başka yol, veri değiştiğinde cache'teki kopyayı hemen silmektir (**invalidation**). "Fiyatı güncelle, sonra cache'ten o ürünü sil." Bu daha tazedir ama her güncelleme noktasında unutulmaması gerekir.

### Diğer cache yazma stratejileri

- **Write-through:** uygulama veriyi hem cache'e hem veritabanına aynı anda yazar. Cache hep tazedir ama her yazma biraz daha yavaştır.
- **Write-back (write-behind):** uygulama sadece cache'e yazar; cache veriyi sonra toplu olarak veritabanına aktarır. Yazma çok hızlıdır ama cache çökerse henüz aktarılmamış veri kaybolabilir.

> **Gerçek hayatta:** Garsonun aklında tuttuğu "bugünün çorbası mercimek" bilgisi bir cache'tir. Mutfağa her seferinde sormaz. Ama aşçı çorbayı değiştirirse garsonun bilgisi eskir (stale data). Garson her saat başı mutfağa tekrar sorarsa bu TTL'dir. Aşçı çorba değişince garsona hemen haber verirse bu invalidation'dır.

### Cache nerelerde olur?

| katman | ne tutar | örnek |
|---|---|---|
| tarayıcı | resim, CSS, JavaScript | sayfayı ikinci açışta daha hızlı yüklenmesi |
| CDN | sabit dosyalar, bazen API cevapları | ürün fotoğrafları |
| uygulama içi (in-process) | küçük ve sık kullanılan veri | ülke listesi, ayarlar |
| ortak cache (Redis, Memcached) | birçok sunucunun paylaştığı veri | ürün sayfası, oturum bilgisi, feature değerleri |
| veritabanı | kendi sorgu ve sayfa cache'i | sık okunan tablolar |

## 3. CDN (Content Delivery Network)

CDN, dünyanın birçok şehrinde bulunan sunuculardan (**edge** sunucu) oluşan bir ağdır. Sitenin sabit dosyaları bu sunuculara kopyalanır. Kullanıcı bir dosya istediğinde, ona en yakın edge sunucusu cevap verir.

### Elle hesap: uzak sunucu ve yakın sunucu

Kahve dükkânının ana sunucusu (**origin**) ABD'de olsun. İstanbul'daki bir kullanıcı ile origin arasında bir gidiş-dönüş (**RTT**) 120 ms sürsün. İstanbul'daki bir CDN edge sunucusu ile RTT 10 ms olsun.

Ürün sayfası 20 dosyadan oluşuyor ve tarayıcı bunları 5 tur halinde indiriyor (her tur bir gidiş-dönüş).

- Origin'den: 5 × 120 = **600 ms**
- CDN'den: 5 × 10 = **50 ms**

Sayfa **12 kat** daha hızlı açılır. Üstelik bu istekler origin'e hiç ulaşmadığı için origin'in yükü de azalır.

Edge sunucusunda dosya yoksa (cache miss) edge onu origin'den bir kez alır ve saklar. O şehirden gelen sonraki istekler doğrudan edge'den karşılanır.

**CDN'de dosya güncellemek:** dosya değiştiğinde edge'lerdeki eski kopyalar TTL dolana kadar kalabilir. Yaygın çözüm dosya adına bir sürüm eklemektir: `app.js` yerine `app.v42.js`. Yeni sürüm yeni bir ad olduğu için eski cache'e takılmaz. Bu sitenin kendisi de aynı yöntemi kullanır (`?v=...`).

## 4. Rate limiting

Rate limiting, bir istemcinin belirli bir sürede gönderebileceği istek sayısını sınırlamaktır. Limiti aşan istek **HTTP 429 (Too Many Requests)** cevabı alır.

Neden gerekir?

- Hatalı bir script sonsuz döngüye girip saniyede binlerce istek gönderebilir.
- Bir müşterinin aşırı kullanımı diğer müşterileri yavaşlatmamalı.
- Kötü niyetli denemeleri (örneğin şifre tahmin denemeleri) yavaşlatır.
- Ücretli API'lerde paket sınırlarını uygular ("ücretsiz pakette dakikada 60 istek").

### Algoritmalar

**Fixed window:** her dakika için bir sayaç tutulur. Dakika başında sayaç sıfırlanır.
- *Örnek:* limit dakikada 100. Kullanıcı 00:59'da 100 istek, 01:00'de yine 100 istek gönderir. İki pencere ayrı olduğu için hepsi geçer. Yani **2 saniye içinde 200 istek** geçmiş olur. Fixed window'un zayıf yanı budur.

**Sliding window:** son 60 saniyeye bakar, pencere sabit değildir.
- *Örnek:* aynı durumda 01:00'deki istekler gelirken son 60 saniyede zaten 100 istek var. Hepsi reddedilir. Daha adildir ama biraz daha fazla hesap gerektirir.

**Token bucket:** en yaygın yöntemdir. Bir kova düşün. Kovada en fazla **kapasite** kadar token olabilir. Kovaya her saniye **dolum hızı** kadar token eklenir. Her istek bir token harcar. Kova boşsa istek reddedilir.
- *Elle örnek:* kapasite 10, dolum hızı saniyede 2. Kova başta dolu (10 token). Kullanıcı 0. saniyede 15 istek gönderiyor: **10'u geçer**, **5'i reddedilir** ve kova boşalır. 1. saniyede kovaya 2 token girer. Kullanıcı 3 istek gönderirse **2'si geçer**, 1'i reddedilir. Uzun vadede kullanıcı saniyede ancak 2 istek geçirebilir.
- Token bucket'ın güzelliği şudur: kapasite **kısa patlamalara** izin verir (bir sayfa açılırken aynı anda 10 istek gitmesi normaldir), dolum hızı ise **ortalama hızı** sınırlar.

<!-- fig:tokenbucket -->

**Leaky bucket:** istekler bir kuyruğa girer ve kuyruktan sabit hızda çıkar. Çıkış hızı hep aynıdır. Patlamaları düzleştirir ama istekleri bekletir.

> **Gerçek hayatta:** Token bucket bir metro kartına benzer. Kartına her gün 2 biniş yükleniyor ve kart en fazla 10 biniş biriktirebiliyor. Birkaç gün hiç binmezsen kartında 10 biniş birikir ve bir gün içinde 10 kez binebilirsin (patlama). Ama uzun vadede günde ortalama 2 binişten fazlasını kullanamazsın.

### İstemci tarafı: limite takılınca ne yapmalı?

API'den veri çeken bir data engineer genelde limitin **diğer tarafındadır**. 429 aldığında:

- Cevaptaki `Retry-After` başlığına bak ve o kadar bekle.
- Başlık yoksa **exponential backoff** kullan: 1 saniye, 2 saniye, 4 saniye, 8 saniye bekle. Her bekleme süresine biraz rastgelelik (**jitter**) ekle ki bütün istemciler aynı anda tekrar denemesin.
- Kendi tarafında da hızı sınırla: limit dakikada 60 ise saniyede 1 istekten fazla gönderme.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| load balancing | model API'sini birden fazla sunucuda (ya da pod'da) çalıştırmak; GPU sunucularına istek dağıtmak |
| health check | modeli yüklemeyi bitirmemiş bir sunucuya istek gitmesini engellemek |
| cache | aynı girdi için model tahminini tekrar hesaplamamak; online feature store (Redis); sık çalışan dashboard sorgularının sonucu |
| TTL | feature'ların ne kadar taze olması gerektiğine karar vermek (örneğin "son 1 saatteki işlem sayısı" 5 dakikada bir yenilenir) |
| consistent hashing | dağıtık cache'ler, Kafka partition'ları, veritabanı sharding |
| CDN | model dosyalarını ya da veri setlerini dünyanın her yerinden hızlı indirilebilir yapmak |
| rate limiting | dış API'den veri çekerken limite uymak; kendi model API'ni aşırı kullanıma karşı korumak; LLM API'lerinde token limitleri |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Cache stampede (thundering herd).**
- *Tespit:* popüler bir verinin TTL'i dolduğu anda veritabanının yükü aniden fırlıyor.
- *Çözüm:* aynı anahtar için sadece bir isteğin veritabanına gitmesine izin ver, diğerleri onu beklesin (**lock** ya da **single flight**). TTL'lere rastgelelik ekle ki hepsi aynı anda dolmasın. Eski veriyi gösterip arka planda yenile (**stale-while-revalidate**).
- *Örnek:* ana sayfa saniyede 1.000 kez isteniyor ve veritabanından okunması 50 ms sürüyor. TTL dolduğunda o 50 ms içinde gelen yaklaşık **50 istek** aynı anda veritabanına gider. Lock ile bu sayı **1**'e iner.

**2. Eski veri (stale data).**
- *Tespit:* kullanıcı fiyatı güncelledi ama sitede hâlâ eski fiyat görünüyor.
- *Çözüm:* önemli verilerde güncelleme sırasında cache'i sil (invalidation); TTL'i verinin önemine göre seç.
- *Örnek:* ürün açıklaması için 1 saatlik TTL sorun değildir; stok sayısı için 1 saat çok uzundur, çünkü tükenmiş bir ürün satılabilir.

**3. Hot key (sıcak anahtar).**
- *Tespit:* cache sunucularından biri %100 CPU'da, diğerleri boş. Hepsi aynı anahtara gelen isteklerden.
- *Çözüm:* o anahtarın birkaç kopyasını farklı sunuculara koy (`urun:7#1`, `urun:7#2`) ya da uygulamanın kendi belleğinde de kısa süreli tut.
- *Örnek:* bir ürün televizyonda reklam edildi ve bir dakika içinde istekler 100 katına çıktı. Hepsi aynı cache sunucusuna gitti.

**4. Cache penetration (olmayan veri sorgusu).**
- *Tespit:* veritabanında olmayan anahtarlar için gelen istekler cache'te hiçbir zaman bulunmuyor ve hepsi veritabanına gidiyor.
- *Çözüm:* "bu veri yok" cevabını da kısa bir TTL ile cache'e yaz; ya da var olan anahtarları bir **Bloom filter** ile kontrol et.
- *Örnek:* bir bot sırayla rastgele ürün id'leri deniyor: `urun:999999`, `urun:999998`... Her biri cache miss olup veritabanına gidiyor.

**5. Load balancer bozuk sunucuya istek gönderiyor.**
- *Tespit:* isteklerin yaklaşık 1/3'ü hata veriyor; hatalar hep aynı sunucudan geliyor.
- *Çözüm:* gerçekçi bir health check yaz. Sadece "sunucu ayakta mı?" değil, "model yüklendi mi, veritabanına bağlanabiliyor mu?" diye de kontrol et.
- *Örnek:* sunucu çalışıyordu ve health check'e "OK" diyordu, ama veritabanı bağlantısı kopmuştu. Her isteğe hata döndürüyordu.

**6. Rate limit yüzünden veri çekme işi yarıda kalıyor.**
- *Tespit:* gece çalışan pipeline'ın log'larında çok sayıda 429 hatası var; bazı günlerin verisi eksik.
- *Çözüm:* exponential backoff ile tekrar dene, `Retry-After` başlığına uy, istek hızını limitin altında tut, büyük işleri saatlere yay.
- *Örnek:* limit dakikada 60 istek. Pipeline 10.000 sayfayı paralel çekmeye çalıştı; ilk saniyeden sonra bütün istekler reddedildi.

## Python ile

**Basit bir LRU cache:** Python'da hazır gelir.

```python
from functools import lru_cache
import time

@lru_cache(maxsize=100)          # en fazla 100 farklı sonucu tutar
def urun_getir(urun_id):
    time.sleep(0.05)             # veritabanından okumayı taklit eder (50 ms)
    return {"id": urun_id, "fiyat": 42}

urun_getir(7)                    # ilk çağrı: 50 ms (miss)
urun_getir(7)                    # ikinci çağrı: hemen döner (hit)
print(urun_getir.cache_info())   # CacheInfo(hits=1, misses=1, maxsize=100, currsize=1)
```

**TTL'li cache-aside (Redis ile):**

```python
import json, redis
r = redis.Redis()

def urun_sayfasi(urun_id):
    anahtar = f"urun:{urun_id}"
    veri = r.get(anahtar)
    if veri is not None:                 # cache hit
        return json.loads(veri)
    urun = veritabanindan_oku(urun_id)   # cache miss
    r.setex(anahtar, 60, json.dumps(urun))   # 60 saniye TTL
    return urun
```

**Token bucket:**

```python
import time

class TokenBucket:
    def __init__(self, kapasite, dolum_hizi):
        self.kapasite = kapasite
        self.dolum_hizi = dolum_hizi     # saniyede eklenen token
        self.token = kapasite
        self.son = time.monotonic()

    def izin_ver(self):
        simdi = time.monotonic()
        self.token = min(self.kapasite, self.token + (simdi - self.son) * self.dolum_hizi)
        self.son = simdi
        if self.token >= 1:
            self.token -= 1
            return True
        return False                     # 429 Too Many Requests

kova = TokenBucket(kapasite=10, dolum_hizi=2)
sonuc = [kova.izin_ver() for _ in range(15)]
print(sum(sonuc))                        # 10: patlamanın ilk 10 isteği geçer
```

**Exponential backoff ile API'den veri çekmek:**

```python
import random, time, requests

def cek(url, deneme=5):
    for i in range(deneme):
        cevap = requests.get(url)
        if cevap.status_code != 429:
            return cevap
        bekle = float(cevap.headers.get("Retry-After", 2 ** i))
        time.sleep(bekle + random.uniform(0, 0.5))   # jitter
    raise RuntimeError("rate limit aşılamadı")
```

## Sık yapılan hatalar

- **Her şeyi cache'lemek.** Nadiren okunan ya da her saniye değişen veriyi cache'lemek fayda getirmez, sadece karmaşıklık ekler.
- **Cache'i tek doğru kaynak sanmak.** Cache her an silinebilir; asıl veri her zaman veritabanındadır.
- **TTL koymamak.** TTL'siz cache'te eski veri sonsuza kadar kalabilir.
- **Kullanıcıya özel veriyi herkese açık cache'e koymak.** Bir kullanıcının hesap sayfası CDN'de cache'lenirse başka bir kullanıcı onu görebilir. Bu ciddi bir güvenlik hatasıdır.
- **429 alınca hemen tekrar denemek.** Bu, limiti daha da zorlar. Önce bekle.
- **Bağlantı sayısını hesaba katmayan load balancing.** İstek süreleri çok farklıysa round robin bazı sunucuları tıkar.

## Kendini test et

<details><summary><b>1. Saniyede 5.000 istek geliyor. Cache 2 ms'de, veritabanı 80 ms'de cevap veriyor. Hit ratio %95. Ortalama süre ve veritabanına giden istek sayısı nedir?</b></summary>

Ortalama süre = 0,95 × 2 + 0,05 × 80 = 1,9 + 4 = **5,9 ms**. Veritabanına giden istek = 5.000 × 0,05 = saniyede **250**.
</details>

<details><summary><b>2. Cache 2 ürün tutabiliyor ve LRU kullanıyor. İstek sırası: A, B, A, C, B. Kaç hit olur?</b></summary>

A miss [A]; B miss [A, B]; A **hit** [B, A]; C miss, en eski B çıkar [A, C]; B miss, en eski A çıkar [C, B]. Toplam **1 hit**, hit ratio 1/5 = %20.
</details>

<details><summary><b>3. Token bucket'ın kapasitesi 5, dolum hızı saniyede 1. Kova dolu. Kullanıcı 0. saniyede 8 istek, 3. saniyede 4 istek gönderiyor. Kaç istek geçer?</b></summary>

0. saniyede 5 istek geçer, 3'ü reddedilir ve kova boşalır. 3. saniyeye kadar kovaya 3 token girer. 4 istekten **3'ü** geçer. Toplam 12 istekten **8'i** geçer.
</details>

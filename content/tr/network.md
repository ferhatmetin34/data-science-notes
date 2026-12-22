## Bu konu neden önemli?

Bir data pipeline'ının neredeyse her adımı ağ üzerinden konuşur: API'den veri çekmek, veritabanına bağlanmak, buluttaki depolamaya dosya yazmak, Kafka'ya mesaj göndermek. Bir şey ters gittiğinde hata mesajları da ağın dilindedir: "connection refused", "timeout", "DNS resolution failed", "403 Forbidden", "SSL certificate verify failed".

Bu mesajları anlamak için ağın temel kavramlarını bilmek yeterlidir. Bu sayfada şunlara bakacağız: bir bilgisayar başka bir bilgisayarı nasıl bulur, onunla nasıl bağlantı kurar, isteğini nasıl söyler ve kim olduğunu nasıl kanıtlar.

> **Gerçek hayatta:** Bir kargo göndermeyi düşün. **IP adresi** binanın adresidir. **Port** binadaki daire numarasıdır: aynı binada farklı hizmetler farklı dairelerde oturur. **DNS** bir adres defteridir: "Kahve Dükkânı" adını yazınca sana sokak adresini verir. **HTTP isteği** kargo fişidir: ne istediğini, kimden geldiğini ve içeriğin ne olduğunu yazar. **API anahtarı** ise kapıdaki görevliye gösterdiğin kimliktir.

## Client ve server

İnternetteki konuşmaların çoğu iki taraf arasındadır:

- **Client (istemci):** isteği başlatan taraf. Tarayıcın, Python script'in, mobil uygulama.
- **Server (sunucu):** isteği bekleyen ve cevap veren taraf. Bir web sitesi, bir API, bir veritabanı.

Aynı program bir konuşmada client, başka bir konuşmada server olabilir. Örneğin kahve dükkânının API'si, telefon uygulamasına karşı server'dır; ödeme şirketine soru sorarken client'tır.

## IP adresi: bilgisayarın adresi

Ağdaki her cihazın bir **IP adresi** vardır. En yaygın biçim olan IPv4, noktayla ayrılmış dört sayıdır. Her sayı 0 ile 255 arasındadır: `192.168.1.5`.

- Her sayı 8 bit olduğu için toplam 32 bit vardır: $2^{32} \approx 4{,}3$ milyar adres. Bu dünyaya yetmediği için daha uzun **IPv6** adresleri (`2001:db8::1`) de kullanılır.
- **Private (özel) adresler** sadece bir şirketin ya da evin iç ağında geçerlidir, internetten doğrudan ulaşılamaz: `10.x.x.x`, `172.16.x.x` ile `172.31.x.x` arası ve `192.168.x.x`.
- `127.0.0.1` (**localhost**) her zaman bilgisayarın kendisidir.

**CIDR gösterimi.** Bulutta ağ kurarken `10.0.1.0/24` gibi ifadeler görürsün. Eğik çizgiden sonraki sayı, adresin kaç bitinin sabit olduğunu söyler.

**Elle hesap:** `/24` → 32 bitin 24'ü sabit, 8'i serbest. Serbest bitler $2^{8} = $ **256** adres verir: `10.0.1.0` ile `10.0.1.255` arası. `/16` ise $2^{16} = 65.536$ adres demektir. Sayı küçüldükçe ağ büyür.

## DNS: isimden adrese

İnsanlar `api.kahve.com` gibi isimleri hatırlar, bilgisayarlar IP adresleriyle konuşur. **DNS** (Domain Name System), ismi IP adresine çevirir.

```bash
$ nslookup api.kahve.com
Address: 93.184.216.34
```

Cevaplar bir süre önbellekte tutulur (**TTL**). Bu yüzden bir sunucunun IP'si değiştiğinde, bazı client'lar bir süre eski adrese gitmeye devam edebilir.

## Port: aynı makinede farklı hizmetler

Bir sunucuda birden çok program çalışabilir. Hangisiyle konuşmak istediğini **port** numarası belirler (0 ile 65.535 arası).

| Port | Hizmet | Data engineering'de nerede görürsün? |
|---|---|---|
| 22 | SSH | Sunucuya bağlanmak |
| 80 | HTTP | Şifresiz web |
| 443 | HTTPS | Şifreli web ve neredeyse bütün API'ler |
| 5432 | PostgreSQL | Veritabanı bağlantısı |
| 3306 | MySQL | Veritabanı bağlantısı |
| 6379 | Redis | Önbellek |
| 9092 | Kafka | Mesaj kuyruğu |
| 8080 | Airflow web arayüzü, test sunucuları | Yerel geliştirme |

Bir bağlantı adresi genelde `host:port` şeklinde yazılır: `postgres://kullanici@10.0.1.12:5432/satis`.

**"Connection refused" ile "timeout" farkı:**

- **Connection refused:** makineye ulaştın ama o portta dinleyen bir program yok. Hızlıca hata alırsın. Muhtemelen servis çalışmıyor ya da port yanlış.
- **Timeout:** hiç cevap gelmedi. Genelde araya bir **firewall** girmiştir ya da IP yanlıştır. Bulutta en sık sebep, security group'un o porta izin vermemesidir.

## TCP, TLS ve HTTP: bir isteğin yolculuğu

Python'da `requests.get("https://api.kahve.com/urunler")` yazdığında perde arkasında şunlar olur:

1. **DNS:** `api.kahve.com` adının IP adresi bulunur.
2. **TCP bağlantısı:** client ve server, mesajların sırayla ve eksiksiz iletileceği bir bağlantı kurar. Bu, bir gidiş-dönüş (**round-trip time**, **RTT**) sürer.
3. **TLS el sıkışması:** HTTPS ise, iki taraf bir şifreleme anahtarı üzerinde anlaşır ve sunucu sertifikasıyla kimliğini kanıtlar. Modern TLS'te bu da yaklaşık bir RTT sürer.
4. **HTTP isteği ve cevabı:** istek gönderilir, sunucu işler, cevap döner. Bir RTT artı sunucunun çalışma süresi.

**Elle çözülmüş örnek.** Sunucu başka bir Avrupa şehrinde, RTT = 40 ms. DNS 20 ms, sunucunun işlem süresi 30 ms.

- İlk istek: 20 (DNS) + 40 (TCP) + 40 (TLS) + 40 (istek ve cevap) + 30 (sunucu) = **170 ms**
- Aynı bağlantıyla ikinci istek: 40 + 30 = **70 ms**

1.000 istek için: her seferinde yeni bağlantı açmak yaklaşık 1.000 × 150 = 150 saniye sürer (DNS cevabı önbellekte olsa bile). Bağlantıyı tekrar kullanmak ise yaklaşık 1.000 × 70 = 70 saniye. Python'da bunun yolu `requests.Session()` kullanmaktır.

<!-- sim:netlab -->

**TCP ve UDP.** TCP her paketin ulaştığını kontrol eder, kaybolanı yeniden gönderir ve sırayı korur. Veritabanları, HTTP ve Kafka TCP kullanır. UDP ise kontrol yapmaz; daha hızlıdır ama paket kaybolabilir. DNS sorguları ve görüntülü görüşmeler UDP kullanır.

## HTTP: isteğin dili

Bir HTTP isteği dört parçadan oluşur:

```
POST /urunler HTTP/1.1                  ← method ve adres
Host: api.kahve.com                     ← header'lar (başlıklar)
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{"ad": "Latte", "fiyat": 110}           ← body (gövde)
```

Cevap da benzerdir: bir durum kodu, header'lar ve bir gövde.

### Method'lar

| Method | Ne yapar? | Örnek | Safe? | Idempotent? |
|---|---|---|---|---|
| **GET** | Veriyi oku | `GET /urunler/2` | Evet | Evet |
| **POST** | Yeni kayıt oluştur | `POST /urunler` | Hayır | **Hayır** |
| **PUT** | Kaydın tamamını değiştir | `PUT /urunler/2` | Hayır | Evet |
| **PATCH** | Kaydın bir kısmını değiştir | `PATCH /urunler/2 {"fiyat": 95}` | Hayır | Genelde evet |
| **DELETE** | Kaydı sil | `DELETE /urunler/2` | Hayır | Evet |

- **Safe:** sunucudaki veriyi değiştirmez.
- **Idempotent:** aynı isteği bir kez de göndersen on kez de göndersen sonuç aynıdır.

Bu ayrım retry için çok önemlidir. GET, PUT ve DELETE güvenle tekrar denenebilir. POST tekrar denenirse **iki tane sipariş** oluşabilir. Bu yüzden ödeme gibi API'ler POST isteklerine bir `Idempotency-Key` başlığı ister: aynı anahtarla gelen ikinci isteği yeni bir işlem saymaz.

### Durum kodları

| Grup | Anlamı | Sık görülenler |
|---|---|---|
| **2xx** | Başarılı | 200 OK, 201 Created, 204 No Content |
| **3xx** | Başka yere yönlendirme | 301 Moved Permanently, 304 Not Modified |
| **4xx** | Client'ın hatası | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 429 Too Many Requests |
| **5xx** | Sunucunun hatası | 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout |

Kısa kural: **4xx** ise isteğini düzelt; **5xx** ise (ve 429 ise) bekleyip tekrar dene.

**401 ile 403 farkı:** 401 "seni tanımıyorum" demektir: token yok ya da süresi dolmuş. 403 "seni tanıyorum ama buna iznin yok" demektir.

## REST: kaynakları adreslerle düzenlemek

**REST**, API tasarlamanın en yaygın yoludur. Temel fikir: her şey bir **kaynaktır** (ürün, sipariş, müşteri) ve her kaynağın bir adresi vardır. Ne yapılacağını method söyler.

| İstek | Anlamı |
|---|---|
| `GET /urunler` | Bütün ürünleri listele |
| `GET /urunler/2` | 2 numaralı ürünü getir |
| `POST /urunler` | Yeni ürün ekle |
| `PATCH /urunler/2` | 2 numaralı ürünün bir alanını değiştir |
| `DELETE /urunler/2` | 2 numaralı ürünü sil |
| `GET /musteriler/7/siparisler?durum=acik` | 7 numaralı müşterinin açık siparişleri |

Adreslerde fiil yoktur (`/urunSil` değil, `DELETE /urunler/2`). Filtreleme ve sayfalama query parametreleriyle yapılır (`?durum=acik&page=2`). Veri genelde **JSON** olarak gider ve gelir.

Aşağıda küçük bir REST API ile konuşabilirsin. Var olmayan bir ürünü iste, eksik alanla POST at ya da desteklenmeyen bir method dene ve hangi durum kodunun geldiğine bak.

<!-- fig:restlab -->

### REST'in alternatifleri

| | REST | gRPC | GraphQL | Webhook |
|---|---|---|---|---|
| Nasıl çalışır? | Kaynak adresleri + HTTP method'ları, JSON | Fonksiyon çağırır gibi; ikili (binary) format | Client tek bir adrese "şu alanları istiyorum" diye sorgu yollar | Sunucu, bir olay olunca **senin** adresine istek atar |
| Güçlü yanı | Basit, her yerde destekleniyor | Hızlı, sıkı tipli, streaming | Fazla ya da eksik veri çekmeme | Sürekli sormaya (polling) gerek kalmaz |
| Tipik kullanım | Halka açık API'ler | Şirket içi mikroservisler arası | Mobil ve web arayüzleri | "Ödeme tamamlandı" bildirimi |

**Polling ve webhook örneği.** Ödeme sonucunu öğrenmek için her 10 saniyede bir API'ye sormak, günde 8.640 istek demektir. Ödemelerin çoğu için cevap "henüz bir şey yok" olur. Webhook ile ödeme şirketi, ödeme tamamlandığında senin adresine tek bir istek gönderir.

## Kimlik doğrulama: kim olduğunu kanıtlamak

| Yöntem | Nasıl çalışır? | Ne zaman? |
|---|---|---|
| **API key** | Her istekte sabit bir anahtar gönderilir (`X-API-Key: abc123`) | Basit, sunucudan sunucuya erişim |
| **Basic auth** | Kullanıcı adı ve şifre her istekte gönderilir | Eski sistemler; sadece HTTPS ile |
| **Bearer token** | Kısa ömürlü bir token gönderilir (`Authorization: Bearer ...`) | Modern API'lerin çoğu |
| **OAuth 2.0** | Token'ı almak için standart bir akış | Başka bir kullanıcı adına erişim, büyük platformlar |

**OAuth 2.0'ın iki yaygın akışı:**

- **Client credentials** (makineden makineye): pipeline'ın kendi `client_id` ve `client_secret` bilgisiyle token sunucusundan bir **access token** alır. Token genelde 1 saat geçerlidir. Süresi dolunca yenisini alır.
- **Authorization code** (kullanıcı adına): "Google ile giriş yap" ekranı. Kullanıcı izin verir, uygulama kullanıcının şifresini hiç görmeden onun adına sınırlı bir erişim token'ı alır. İzinlerin kapsamı (**scope**) belirlenir: "sadece takvimi oku" gibi.

```python
import os, requests, time

def token_al():
    r = requests.post("https://auth.odeme.com/oauth/token", timeout=30, data={
        "grant_type": "client_credentials",
        "client_id": os.environ["ODEME_CLIENT_ID"],
        "client_secret": os.environ["ODEME_CLIENT_SECRET"],
        "scope": "payments:read"})
    r.raise_for_status()
    j = r.json()
    return j["access_token"], time.time() + j["expires_in"] - 60   # 1 dk erken yenile

token, bitis = token_al()
oturum = requests.Session()                      # bağlantıyı tekrar kullanır
oturum.headers["Authorization"] = f"Bearer {token}"
if time.time() > bitis:
    token, bitis = token_al()
    oturum.headers["Authorization"] = f"Bearer {token}"
```

**HTTPS neden şart?** Şifresiz HTTP'de aradaki herkes (aynı kafe Wi-Fi'ındaki biri, bir ağ cihazı) isteği okuyabilir ve token'ı çalabilir. TLS hem trafiği şifreler hem de sertifikayla gerçekten doğru sunucuyla konuştuğunu kanıtlar. `verify=False` ile sertifika kontrolünü kapatmak bu korumayı yok eder.

## ML'de ve data engineering'de nerede karşına çıkar

| Durum | Ağ kavramı |
|---|---|
| Model'i bir API olarak sunmak | REST endpoint (`POST /predict`), JSON, durum kodları |
| Buluttaki veritabanına bağlanamamak | IP, port, firewall, security group |
| Pipeline'ın gece yavaşlaması | RTT, bağlantı tekrar kullanımı, rate limit |
| Bir SaaS'tan veri çekmek | OAuth, token yenileme, pagination |
| Mikroservisler arası hızlı iletişim | gRPC |
| Olay bazlı veri toplama | Webhook |

## Problemler ve çözümleri

**1. "Connection timed out".**
- *Tespit:* `nc -zv host 5432` ya da `curl -v` ile bağlantıyı test et; aynı makineden başka bir hosta ulaşılabiliyor mu bak.
- *Çözüm:* firewall ya da security group kurallarında kaynak IP ve portun açık olduğundan emin ol; doğru IP'yi kullandığını kontrol et.
- *Örnek:* buluttaki PostgreSQL'e dizüstünden bağlanılamıyor. Security group 5432 portuna sadece şirket ağından izin veriyor.

**2. Token süresi doluyor, pipeline yarıda 401 alıyor.**
- *Tespit:* job'un ilk saati sorunsuz, sonra bütün istekler 401 veriyor.
- *Çözüm:* token'ın bitiş zamanını takip et ve süresi dolmadan yenile; 401 gelince bir kez token yenileyip tekrar dene.
- *Örnek:* 3 saat süren bir veri çekme işi, 1 saatlik token yüzünden 61. dakikada durdu.

**3. POST tekrar denenince kayıtlar ikileniyor.**
- *Tespit:* hedefte aynı içerikli, farklı id'li kayıtlar.
- *Çözüm:* `Idempotency-Key` başlığı kullan ya da POST'u retry listesinden çıkar; sunucu tarafında benzersiz bir anahtarla kontrol yap.
- *Örnek:* timeout yüzünden tekrar gönderilen bir ödeme isteği, müşteriden iki kez para çekilmesine yol açtı.

**4. Her istekte yeni bağlantı açmak pipeline'ı yavaşlatıyor.**
- *Tespit:* istek başına süre, sunucunun bildirdiği işlem süresinin çok üstünde.
- *Çözüm:* `requests.Session()` ile bağlantıyı tekrar kullan; mümkünse toplu (bulk) endpoint'leri kullan.
- *Örnek:* 50.000 isteklik bir iş, Session kullanılınca 2 saatten 50 dakikaya indi.

**5. Sertifika hatası ("SSL: CERTIFICATE_VERIFY_FAILED").**
- *Tespit:* hata mesajı; `curl -v` ile sertifika zincirini incele.
- *Çözüm:* şirket proxy'sinin sertifikasını güvenilir sertifikalara ekle ya da sistemin sertifika paketini güncelle. `verify=False` kullanma.
- *Örnek:* şirket ağında tüm HTTPS trafiği bir proxy'den geçiyor ve proxy kendi sertifikasını kullanıyor; Python bu sertifikayı tanımıyor.

## Sık yapılan hatalar

- **API anahtarını URL'ye koymak** (`?api_key=...`). URL'ler log'lara yazılır; anahtar header'da gönderilmelidir.
- **Her 4xx hatayı tekrar denemek.** 400, 401, 403 ve 404 tekrar denemekle düzelmez.
- **`verify=False` ile sertifika hatasını "çözmek".** Bu, şifrelemenin sağladığı kimlik korumasını kapatır.
- **localhost'u yanlış anlamak.** Bir Docker container'ının içindeki `localhost`, container'ın kendisidir; bilgisayarın değil.

## Kendini test et

<details><summary><b>1. <code>10.20.0.0/22</code> ağında kaç IP adresi var?</b></summary>

32 − 22 = 10 bit serbest. $2^{10} = $ **1.024** adres.
</details>

<details><summary><b>2. RTT 120 ms, DNS 20 ms, sunucu işlem süresi 50 ms. HTTPS ile ilk istek ve aynı bağlantıdaki ikinci istek ne kadar sürer?</b></summary>

İlk istek: 20 + 120 (TCP) + 120 (TLS) + 120 (istek ve cevap) + 50 = **430 ms**. İkinci istek: 120 + 50 = **170 ms**.
</details>

<details><summary><b>3. Bir API'ye istek atınca 403 alıyorsun. Token'ı yenilemek sorunu çözer mi?</b></summary>

Büyük ihtimalle **hayır**. 403, sunucunun seni tanıdığı ama bu işlem için iznin olmadığı anlamına gelir. Token'ın scope'unu ya da hesabın yetkilerini kontrol etmek gerekir. Token'ı yenilemek 401'de işe yarar.
</details>

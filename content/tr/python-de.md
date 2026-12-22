## Bu konu neden önemli?

Data scientist de, data engineer de Python yazar. Ama yazdıkları kodun yaşadığı ortam farklıdır:

| | Data science kodu | Data engineering kodu |
|---|---|---|
| Nerede çalışır? | Notebook'ta, bir kez, gözünün önünde | Sunucuda, her gece, kimse bakmazken |
| Veri boyutu | Genelde belleğe sığar | Çoğu zaman belleğe sığmaz |
| Hata olunca | Hatayı görürsün, hücreyi tekrar çalıştırırsın | Kimse görmezse eksik veri sessizce birikir |
| Dış dünya | Elindeki bir CSV | API'ler, veritabanları, dosya sistemleri, ağ kesintileri |

Bu yüzden data engineering'de Python yazarken şu sorular önemlidir: **Dış sistem cevap vermezse ne olacak? Veri belleğe sığmazsa ne olacak? Script yarıda kesilirse ne olacak? Gece 03:00'te bir şey bozulursa sabah nasıl anlayacağım?**

> **Gerçek hayatta:** Ev yemeği yapmakla bir restoran mutfağını yönetmek arasındaki fark gibi. Evde bir kez yaparsın, tadına bakarsın. Restoranda aynı yemek her gün yüzlerce kez, farklı aşçılar tarafından, malzeme geç gelse bile aynı kalitede çıkmalıdır. Bunun için tarif, kontrol listeleri ve yedek planlar gerekir.

## 1. API'den veri çekmek

Birçok veri kaynağı bir **REST API** üzerinden veri verir: ödeme şirketleri, CRM sistemleri, döviz kuru servisleri, hava durumu servisleri. Python'da en yaygın araç `requests` kütüphanesidir.

```python
import requests
r = requests.get("https://api.ornek.com/v1/odemeler",
                 params={"tarih": "2026-12-21"},
                 headers={"Authorization": "Bearer <token>"},
                 timeout=30)                 # timeout olmadan sonsuza kadar bekleyebilir!
r.raise_for_status()                          # 4xx/5xx ise hata fırlat
veri = r.json()
```

### Pagination: veri sayfa sayfa gelir

API'ler binlerce kaydı tek seferde vermez; sayfalara böler. Üç yaygın yöntem var:

| Yöntem | Nasıl istenir? | Artısı | Eksisi |
|---|---|---|---|
| **Page number** | `?page=3&size=100` | Çok basit | Veri değişirken kayıt atlanabilir ya da tekrarlanabilir |
| **Offset / limit** | `?offset=200&limit=100` | Basit | Aynı sorun; büyük offset'lerde yavaş |
| **Cursor** | `?cursor=abc123` (bir önceki cevapta gelir) | Veri değişse de tutarlı | Sayfalar arasında atlanamaz |

**Elle çözülmüş örnek.** API'de 2.350 ödeme kaydı var, sayfa başına 100 kayıt veriyor.

- Kaç istek? $\lceil 2.350 / 100 \rceil = \lceil 23{,}5 \rceil = $ **24 istek**. Son sayfada sadece 50 kayıt var.
- 3. sayfanın offset'i: $(3 - 1) \times 100 = 200$. Yani 201. ile 300. kayıtlar.
- API dakikada en fazla 60 isteğe izin veriyorsa, 24 istek en az yaklaşık 23 saniye sürer. 1 milyon kayıt için 10.000 istek gerekir: dakikada 60 istekle yaklaşık **167 dakika**. Bu yüzden her gece tüm veriyi çekmek yerine sadece yeni ve değişen kayıtlar çekilir (`?updated_since=2026-12-21`).

**Offset neden kayıt kaybettirir?** Kayıtlar "en yeni en üstte" sıralı olsun. 1. sayfayı (kayıt 1-100) çektin. Tam o sırada 5 yeni ödeme geldi ve listenin en üstüne eklendi. Şimdi 2. sayfayı (offset 100) istediğinde, eskiden 96-100. sırada olan 5 kayıt 101-105. sıraya kaymıştır. Bu 5 kaydı **iki kez** alırsın. Silme olsaydı bazı kayıtları **hiç** almazdın. Cursor bu sorunu çözer: "en son gördüğüm kayıttan sonrakileri ver" der.

### Rate limit ve retry

API'ler genelde iki tür hata verir:

| Kod | Anlamı | Tekrar denenmeli mi? |
|---|---|---|
| **429** Too Many Requests | Çok hızlı istek attın | Evet, ama bekleyerek (`Retry-After` başlığına bak) |
| **500, 502, 503, 504** | Sunucu tarafında geçici sorun | Evet, bekleyerek |
| **400** Bad Request | İsteğin yanlış | Hayır, kodu düzelt |
| **401 / 403** | Kimlik doğrulama ya da yetki sorunu | Hayır, token'ı ya da izinleri kontrol et |
| **404** Not Found | Böyle bir kaynak yok | Hayır |

**Exponential backoff:** her başarısız denemeden sonra bekleme süresini iki katına çıkar. Böylece sorunlu sunucuyu daha da yormazsın.

**Elle çözülmüş örnek.** İlk bekleme 1 saniye, en fazla 5 deneme:

| Deneme | Sonuç | Sonraki bekleme |
|---|---|---|
| 1 | 503 | 1 s |
| 2 | 503 | 2 s |
| 3 | 503 | 4 s |
| 4 | 503 | 8 s |
| 5 | 200 ✓ | — |

Toplam bekleme 1 + 2 + 4 + 8 = **15 saniye**. Hep aynı süreyi bekleyen yüzlerce istemci sunucu toparlandığı anda aynı saniyede yeniden saldırır. Bunu önlemek için süreye biraz rastgelelik (**jitter**) eklenir: 4 saniye yerine 2 ile 4 arasında rastgele bir süre gibi.

<!-- sim:apilab -->

## 2. Belleğe sığmayan veri: generator ve chunk

**Elle hesap: bir tablo ne kadar bellek kaplar?** 50 milyon satır, 10 sayısal sütun, her sayı `float64` (8 byte):

$$50.000.000 \times 10 \times 8 = 4.000.000.000 \text{ byte} \approx 4 \text{ GB}$$

Metin sütunları çok daha fazla yer kaplar: pandas'ta her metin ayrı bir Python nesnesidir. Ayrıca okuma sırasında geçici kopyalar oluşur. Bu yüzden pandas'ın bir CSV'yi okurken dosya boyutunun birkaç katı bellek kullanması normaldir.

Çözüm, veriyi **parça parça** (chunk) işlemektir:

```python
import pandas as pd

toplam = {}
for chunk in pd.read_csv("odemeler_2026.csv", chunksize=500_000,
                         usecols=["sehir", "tutar"],              # sadece gereken sütunlar
                         dtype={"sehir": "category", "tutar": "float32"}):
    for sehir, t in chunk.groupby("sehir", observed=True)["tutar"].sum().items():
        toplam[sehir] = toplam.get(sehir, 0) + t
```

Burada üç teknik birlikte kullanılıyor:

- **`chunksize`**: dosya 500.000 satırlık parçalar halinde okunur; bellekte aynı anda tek bir parça durur.
- **`usecols`**: 40 sütunlu dosyadan sadece 2 sütun okunur.
- **`dtype`**: `float32` bellek kullanımını yarıya indirir; tekrarlanan şehir adları için `category` çok daha az yer kaplar.

<!-- fig:chunkmem -->

**Generator:** Python'da `yield` kullanan fonksiyonlar, bütün sonucu bir listeye koymak yerine değerleri **tek tek** üretir. API sayfalarını okumak için idealdir:

```python
def tum_odemeler(oturum, url):
    cursor = None
    while True:
        cevap = oturum.get(url, params={"cursor": cursor, "limit": 100}, timeout=30).json()
        yield from cevap["data"]              # kayıtları tek tek ver
        cursor = cevap.get("next_cursor")
        if not cursor:
            break

for odeme in tum_odemeler(oturum, URL):        # bellekte aynı anda sadece bir sayfa var
    isle(odeme)
```

## 3. Logging: print yerine

Gece çalışan bir script'in `print` çıktısını kimse görmez. `logging` modülü mesajları zamanla, seviyeyle ve bir dosyaya ya da merkezi bir sisteme yazar.

| Seviye | Ne zaman? | Örnek |
|---|---|---|
| `DEBUG` | Ayrıntılı iç bilgi | "Sayfa 7 isteniyor, cursor=abc" |
| `INFO` | Normal akış | "2.350 kayıt çekildi, 24 istek, 31 saniye" |
| `WARNING` | Beklenmedik ama devam edilebilir | "503 alındı, 4 saniye sonra tekrar denenecek" |
| `ERROR` | Bir iş başarısız oldu | "Sayfa 12 beş denemede de alınamadı" |
| `CRITICAL` | Sistem çalışamaz durumda | "Veritabanına bağlanılamıyor" |

```python
import logging
logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
                    handlers=[logging.FileHandler("pipeline.log"), logging.StreamHandler()])
log = logging.getLogger("odeme_pipeline")
log.info("Basladi: tarih=%s", "2026-12-21")
```

Sayılar mutlaka log'a yazılmalıdır: kaç kayıt geldi, kaç tanesi reddedildi, ne kadar sürdü. Dün 2.350 kayıt gelirken bugün 12 kayıt geldiyse, bu bir hata olmasa bile bir uyarıdır.

## 4. Sağlam bir pipeline'ın diğer parçaları

**Şifreler kodda değil, environment variable'da:**

```python
import os
TOKEN = os.environ["ODEME_API_TOKEN"]          # yoksa hemen ve açıkça hata verir
```

**Idempotent yazma:** script yarıda kesilip yeniden çalıştırılırsa sonuç bozulmamalı. İki basit kural:

- Her günün verisini kendi dosyasına ya da partition'ına yaz (`odemeler/tarih=2026-12-21/`). Yeniden çalıştırınca sadece o gün üzerine yazılır.
- Önce geçici bir dosyaya yaz, bitince adını değiştir. Yarım kalmış bir dosya asla "tamam" görünmez.

```python
import os, pandas as pd
gecici = "odemeler/tarih=2026-12-21/part.parquet.tmp"
df.to_parquet(gecici)
os.replace(gecici, gecici.removesuffix(".tmp"))   # tek adımda, ya tamamen olur ya hiç
```

**Test:** dönüşüm fonksiyonlarını küçük örneklerle test et.

```python
def temizle(df):
    return df.drop_duplicates("order_id").query("tutar > 0")

def test_temizle():
    df = pd.DataFrame({"order_id": [1, 1, 2], "tutar": [100, 100, -50]})
    assert len(temizle(df)) == 1                  # duplicate ve iade gitti
```

## 5. pandas, Polars ve DuckDB

Tek makinede tablo işlemek için üç popüler araç var:

| | pandas | Polars | DuckDB |
|---|---|---|---|
| Arayüz | Python DataFrame | Python DataFrame (farklı bir API) | SQL (Python'dan da kullanılır) |
| Hız | Orta; çoğunlukla tek çekirdek | Hızlı; bütün çekirdekleri kullanır | Hızlı; bütün çekirdekleri kullanır |
| Bellek | Veri belleğe sığmalı | Lazy mode ve streaming ile daha büyük veriler | Diskten okuyarak belleğe sığmayan veriyi işleyebilir |
| Ekosistem | En büyük; her kütüphane destekler | Hızla büyüyor | SQL bilen herkes kullanabilir |
| En iyi olduğu yer | Keşif, küçük ve orta veri, ML kütüphaneleriyle uyum | Büyük veride DataFrame işleri | Parquet ve CSV dosyaları üzerinde SQL analizi |

Aynı soru üç araçla: **"2026'da şehir başına toplam ödeme"**

```python
# pandas
import pandas as pd
df = pd.read_parquet("odemeler.parquet", columns=["sehir", "tutar", "tarih"])
s1 = df[df.tarih.dt.year == 2026].groupby("sehir")["tutar"].sum()

# Polars (lazy: önce plan kurar, sadece gereken sütun ve satırları okur)
import polars as pl
s2 = (pl.scan_parquet("odemeler.parquet")
        .filter(pl.col("tarih").dt.year() == 2026)
        .group_by("sehir").agg(pl.col("tutar").sum())
        .collect())

# DuckDB (dosyayı doğrudan SQL ile sorgular)
import duckdb
s3 = duckdb.sql("""
    SELECT sehir, SUM(tutar) AS toplam
    FROM 'odemeler.parquet'
    WHERE year(tarih) = 2026
    GROUP BY sehir
""").df()
```

Hangisini seçmeli? Ekip ve veri boyutuna bağlı. Küçük ve orta veride pandas yeterli ve en tanıdık olanıdır. Veri birkaç GB'ı geçip pandas yavaşlamaya ya da belleği doldurmaya başlayınca Polars ya da DuckDB'ye geçmek çoğu zaman kodu az değiştirerek büyük kazanç sağlar. Veri tek makineye hiç sığmıyorsa Spark gibi dağıtık sistemler gerekir (Big data bölümü).

## Hepsi bir arada: sağlam bir API çekme fonksiyonu

```python
import logging, os, random, time, requests

log = logging.getLogger("odeme_pipeline")
TEKRAR_EDILEBILIR = {429, 500, 502, 503, 504}

def guvenli_get(oturum, url, params, max_deneme=5):
    for deneme in range(1, max_deneme + 1):
        try:
            r = oturum.get(url, params=params, timeout=30)
        except requests.ConnectionError as e:
            kod, sebep = None, str(e)
        else:
            if r.status_code == 200:
                return r.json()
            if r.status_code not in TEKRAR_EDILEBILIR:
                r.raise_for_status()                      # 400, 401, 404: tekrar deneme, dur
            kod, sebep = r.status_code, r.text[:100]
        bekle = float(r.headers.get("Retry-After", 0)) if kod == 429 else 0
        bekle = max(bekle, 2 ** (deneme - 1) * random.uniform(0.5, 1.0))   # backoff + jitter
        log.warning("Deneme %d basarisiz (%s), %.1f s bekleniyor", deneme, kod, bekle)
        time.sleep(bekle)
    raise RuntimeError(f"{max_deneme} denemede de alinamadi: {url} {params}")

oturum = requests.Session()
oturum.headers["Authorization"] = f"Bearer {os.environ['ODEME_API_TOKEN']}"
```

## Problemler ve çözümleri

**1. Script sonsuza kadar asılı kalıyor.**
- *Tespit:* job saatlerdir çalışıyor ama log'a yeni satır düşmüyor.
- *Çözüm:* her ağ isteğine `timeout` ver; job'un tamamına da bir süre sınırı koy.
- *Örnek:* `requests.get(url)` timeout'suz çağrıldı; sunucu bağlantıyı açık bırakıp cevap vermedi ve gece job'u sabaha kadar bekledi.

**2. Sessiz veri kaybı.**
- *Tespit:* beklenen ve gelen kayıt sayısını karşılaştır (API genelde `total_count` verir); günlük kayıt sayısını izle.
- *Çözüm:* hataları yutma (`except: pass` yazma); tekrar denenebilen hataları tekrar dene, gerisinde dur ve alarm ver.
- *Örnek:* 24 sayfadan 3'ü 503 verdi, kod hatayı yakalayıp devam etti; o günün raporu 300 kayıt eksik çıktı ve kimse fark etmedi.

**3. Bellek taşıyor.**
- *Tespit:* `MemoryError` ya da sunucunun process'i öldürmesi ("Killed"); `df.info(memory_usage="deep")` ile gerçek kullanımı ölç.
- *Çözüm:* chunk ile oku, sadece gereken sütunları al, uygun dtype kullan; gerekirse DuckDB ya da Polars'a geç.
- *Örnek:* 6 GB'lık CSV pandas ile okunurken 20 GB'ı aştı. `usecols` ve `category` ile 3 GB'a indi.

**4. Rate limit yüzünden API engelliyor.**
- *Tespit:* çok sayıda 429 cevabı; bazı API'ler tekrar eden ihlallerde anahtarı geçici olarak kapatır.
- *Çözüm:* istekleri limite göre aralıkla, `Retry-After` başlığına uy, page size'ı büyüt, sadece değişen veriyi çek.
- *Örnek:* paralel 20 thread ile istek atan script, dakikada 60 limitini ilk saniyede aştı ve 1 saat engellendi.

**5. Aynı veri iki kez yükleniyor.**
- *Tespit:* hedefte benzersiz olması gereken anahtarda tekrarlar.
- *Çözüm:* idempotent yazma (partition'ı komple yeniden yaz ya da `order_id` üzerinden upsert); offset yerine cursor pagination.
- *Örnek:* job yarıda kesilip yeniden başlatıldı ve ilk 10 sayfayı ikinci kez tabloya ekledi.

## Sık yapılan hatalar

- **`except Exception: pass` yazmak.** Hata kaybolur, eksik veri birikir.
- **Şifreyi koda yazmak.** Git'e gittiği anda sızmış sayılır.
- **Her hatayı tekrar denemek.** 401 ya da 400 hatasını tekrar denemek işe yaramaz; sadece süreyi uzatır.
- **Notebook'taki kodu olduğu gibi production'a taşımak.** Fonksiyonlara böl, test yaz, log ekle.

## Kendini test et

<details><summary><b>1. 12.800 kayıt var ve API sayfa başına 250 kayıt veriyor. Kaç istek gerekir? Son sayfada kaç kayıt olur?</b></summary>

12.800 / 250 = 51,2, yukarı yuvarlanınca **52 istek**. İlk 51 sayfada 51 × 250 = 12.750 kayıt var; son sayfada **50 kayıt** kalır.
</details>

<details><summary><b>2. Exponential backoff'ta ilk bekleme 2 saniye. 4 başarısız denemeden sonra toplam ne kadar beklenmiş olur (jitter yok)?</b></summary>

Beklemeler 2, 4, 8, 16 saniye. Toplam 2 + 4 + 8 + 16 = **30 saniye**.
</details>

<details><summary><b>3. 20 milyon satır ve 5 sütunluk bir tablo var. Sütunların hepsi float64. Hepsini float32 yaparsan bellek ne kadar azalır?</b></summary>

float64: 20.000.000 × 5 × 8 = 800 MB. float32: 20.000.000 × 5 × 4 = 400 MB. Bellek **yarıya**, 800 MB'tan 400 MB'a iner. (Bedeli: yaklaşık 7 basamaklık hassasiyet; para hesaplarında dikkat gerekir.)
</details>

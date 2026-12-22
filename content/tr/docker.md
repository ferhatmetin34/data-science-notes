## Bu konu neden önemli?

"Benim bilgisayarımda çalışıyordu" yazılım dünyasının en bilinen cümlelerinden biridir. Bir pipeline senin dizüstünde sorunsuz çalışır, ama sunucuda hata verir. Çünkü:

- Sunucuda Python 3.9 var, sende 3.12.
- Sende pandas 2.2 kurulu, sunucuda 1.5.
- Senin bilgisayarında bir sistem kütüphanesi kurulu, sunucuda yok.
- Bir arkadaşın aynı projeyi kurmaya çalışıyor ve yarım gününü kurulum hatalarıyla geçiriyor.

**Docker** bu sorunu şöyle çözer: uygulamayı, çalışması için gereken **her şeyle birlikte** (işletim sistemi dosyaları, Python sürümü, kütüphaneler, kod, ayarlar) tek bir paket haline getirir. Bu paket her yerde aynı şekilde çalışır: senin bilgisayarında, arkadaşının bilgisayarında, test sunucusunda ve bulutta.

> **Gerçek hayatta:** Docker'ın adı ve logosu yük gemilerindeki **konteynerlerden** gelir. Konteyner icat edilmeden önce her yük (çuval, varil, sandık) gemiye farklı şekilde yüklenirdi ve her limanda ayrı bir iş çıkarırdı. Standart konteynerle içinde ne olursa olsun her vinç, her gemi ve her tır onu aynı şekilde taşır. Docker container'ı da içinde ne olursa olsun her makinede aynı şekilde çalışır.

## Image ve container

İki temel kavram var ve sık karıştırılır:

| | Image | Container |
|---|---|---|
| Nedir? | Hazır, değişmeyen bir paket (şablon) | Image'dan başlatılmış, çalışan bir kopya |
| Benzetme | Kek tarifi ya da kalıbı | O kalıptan çıkan kek |
| Programlama benzetmesi | Class | Object (instance) |
| Kaç tane? | Bir image | Aynı image'dan istediğin kadar container |
| Değişir mi? | Hayır | Evet; ama değişiklikler container silinince kaybolur |

```bash
docker pull postgres:16          # image'ı indir
docker run -d --name db1 postgres:16   # ondan bir container başlat
docker run -d --name db2 postgres:16   # aynı image'dan ikinci bir container
docker ps                        # çalışan container'lar
docker stop db1 && docker rm db1 # durdur ve sil
```

## Container ile sanal makine farkı

Sanal makine (VM) de "her şeyi paketleme" fikrine dayanır. Fark, paketin içinde ne olduğundadır:

| | Sanal makine | Container |
|---|---|---|
| İçinde ne var? | Tam bir işletim sistemi (kendi çekirdeği dahil) | Sadece uygulama ve kütüphaneleri; çekirdeği ana makineyle paylaşır |
| Boyut | Genelde birkaç GB | Genelde onlarca ile yüzlerce MB |
| Açılış süresi | Dakikalar | Saniyeler, hatta daha az |
| Bir makinede kaç tane? | Birkaç tane | Onlarca, yüzlerce |
| İzolasyon | Daha güçlü | Daha zayıf (aynı çekirdek) |

**Elle hesap.** 16 GB belleği olan bir sunucuda 10 servis çalıştıracaksın. Her VM'in işletim sistemi kendi başına yaklaşık 1 GB bellek kullansın: 10 VM, sadece işletim sistemleri için 10 GB eder, servislere 6 GB kalır. Container'larda işletim sistemi çekirdeği tek ve ortak olduğu için bu 10 GB'ın büyük kısmı servislere kalır.

## Dockerfile: image'ın tarifi

Kendi image'ını bir **Dockerfile** ile tarif edersin:

```dockerfile
# 1. Başlangıç noktası: içinde Python 3.12 olan küçük bir Linux
FROM python:3.12-slim

# 2. Container içinde çalışılacak klasör
WORKDIR /app

# 3. Önce sadece kütüphane listesini kopyala ve kur
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 4. Sonra kodun geri kalanını kopyala
COPY . .

# 5. Container başlayınca çalışacak komut
CMD ["python", "pipeline.py"]
```

```bash
docker build -t kahve-pipeline:1.0 .     # image'ı kur ve etiketle
docker run --rm kahve-pipeline:1.0       # çalıştır, bitince container'ı sil
```

### Layer'lar ve önbellek: sıra neden önemli?

Dockerfile'daki her komut bir **layer** (katman) oluşturur. Docker her layer'ı önbellekte tutar. Bir sonraki build'de bir layer'ın girdisi değişmediyse hazır olanı kullanır. Ama bir layer değişirse, **ondan sonraki bütün layer'lar** yeniden kurulur.

**Elle çözülmüş örnek.** Kütüphanelerin kurulumu (`pip install`) 3 dakika sürüyor. Sadece `pipeline.py`'de bir satırı değiştirdin.

*Kötü sıra:* `COPY . .` sonra `RUN pip install`.
- `COPY . .` bütün klasörü kopyalar. Kod değiştiği için bu layer değişti.
- Ondan sonra gelen `pip install` da yeniden çalışır: **yaklaşık 3 dakika**.

*İyi sıra:* `COPY requirements.txt .`, `RUN pip install`, sonra `COPY . .`.
- `requirements.txt` değişmedi, yani kurulum layer'ı önbellekten gelir.
- Sadece son `COPY . .` yeniden çalışır: **yaklaşık 1 saniye**.

Günde 30 kez build eden biri için fark: 30 × 3 dakika = **1,5 saat** bekleme, ya da yarım dakika. Kural: **az değişen şeyleri üste, sık değişen şeyleri alta** koy.

<!-- sim:layerlab -->

**Image'ı küçük tutmak için:**

- `python:3.12` yerine `python:3.12-slim` gibi küçük bir başlangıç image'ı kullan. Tam sürüm yaklaşık 1 GB, slim sürüm bunun küçük bir kısmıdır.
- `.dockerignore` dosyasıyla `.git`, veri dosyaları, `__pycache__` ve `.env` gibi şeyleri image'a koyma.
- `pip install --no-cache-dir` ile pip'in önbelleğini image'da bırakma.

## Volume: container'lar geçicidir, veri değil

Bir container silindiğinde, içine yazılmış her şey de silinir. Bu bir hata değil, tasarımın kendisidir: container'lar istendiği zaman silinip aynı image'dan yeniden oluşturulabilsin diye geçicidir.

Ama bir veritabanı container'ı silindiğinde siparişlerin kaybolmasını istemezsin. Çözüm **volume**: Docker'ın container dışında tuttuğu ve container'a bağladığı bir depolama alanı.

```bash
docker volume create pgdata
docker run -d --name db -e POSTGRES_PASSWORD=gizli \
           -v pgdata:/var/lib/postgresql/data postgres:16
```

`-v pgdata:/var/lib/postgresql/data` şunu der: PostgreSQL'in verilerini yazdığı klasör aslında `pgdata` volume'u olsun. Container silinip yeniden oluşturulsa bile veri yerinde durur.

<!-- fig:volumelab -->

İki tür bağlama vardır:

| | Named volume | Bind mount |
|---|---|---|
| Yazılışı | `-v pgdata:/var/lib/postgresql/data` | `-v $(pwd)/kod:/app` |
| Veri nerede? | Docker'ın yönettiği bir yerde | Bilgisayarındaki belli bir klasörde |
| Ne için? | Veritabanı verisi gibi kalıcı veriler | Geliştirme sırasında kodu container'a canlı bağlamak |

## Network: container'lar birbirini nasıl bulur?

Aynı Docker network'ündeki container'lar birbirine **isimleriyle** ulaşır. Pipeline container'ı veritabanına `localhost` ile değil, veritabanı container'ının adıyla (`db`) bağlanır. Çünkü container içindeki `localhost` o container'ın kendisidir.

Dışarıdan (kendi bilgisayarından) bir container'a ulaşmak için port **yayınlanır**: `-p 5433:5432` "bilgisayarımın 5433 portunu container'ın 5432 portuna bağla" demektir.

## Docker Compose: birden çok container'ı birlikte çalıştırmak

Gerçek bir projede genelde birden çok servis vardır: bir veritabanı, bir pipeline, belki bir arayüz. Hepsini tek tek `docker run` ile başlatmak yerine bir **docker-compose.yml** dosyasına yazarsın:

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: kahve
      POSTGRES_PASSWORD: ${DB_PASSWORD}        # .env dosyasından gelir
      POSTGRES_DB: satis
    volumes:
      - pgdata:/var/lib/postgresql/data        # veri container dışında kalır
    ports:
      - "5433:5432"                            # bilgisayarından bağlanmak için
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U kahve -d satis"]
      interval: 5s
      retries: 10

  pipeline:
    build: .                                   # bu klasördeki Dockerfile
    environment:
      DB_URL: postgresql://kahve:${DB_PASSWORD}@db:5432/satis   # 'db' = servisin adı
    depends_on:
      db:
        condition: service_healthy             # veritabanı hazır olmadan başlama

  adminer:                                     # tarayıcıdan veritabanına bakmak için
    image: adminer
    ports:
      - "8080:8080"

volumes:
  pgdata:
```

```bash
docker compose up -d          # hepsini arka planda başlat
docker compose logs -f pipeline   # pipeline'ın log'larını izle
docker compose down           # durdur ve container'ları sil (volume kalır)
docker compose down -v        # volume'ları da sil (veri gider!)
```

Bu dosyayla yeni bir ekip üyesi projeyi kurmak için sadece iki komut çalıştırır: `git clone` ve `docker compose up`.

Dikkat edilecek nokta: `depends_on` tek başına sadece **başlama sırasını** belirler. Veritabanının bağlantı kabul etmeye hazır olduğunu garanti etmez. Bu yüzden `healthcheck` ve `condition: service_healthy` birlikte kullanılır.

## ML ve data engineering'de nerede karşına çıkar

| Durum | Docker'ın rolü |
|---|---|
| Model'i API olarak sunmak | Model + kod + kütüphaneler tek image'da; her ortamda aynı sonuç |
| Airflow, Spark, Kafka'yı yerelde denemek | Compose ile birkaç dakikada kurulur |
| Pipeline'ı bulutta çalıştırmak | Bulut servisleri doğrudan image çalıştırır |
| Kubernetes | Kubernetes'in çalıştırdığı şey container'dır |
| CI/CD | Testler her seferinde temiz bir container'da çalışır |
| Reproducibility | Bir yıl önceki modeli, aynı image ile aynı ortamda yeniden çalıştırmak |

## Problemler ve çözümleri

**1. Container silinince veri kayboldu.**
- *Tespit:* `docker inspect` ile container'ın volume'u olup olmadığına bak.
- *Çözüm:* kalıcı veri için her zaman volume kullan; `docker compose down -v` komutunu dikkatle kullan.
- *Örnek:* bir haftalık test verisi, volume'suz çalışan bir PostgreSQL container'ı `docker rm` ile silinince gitti.

**2. Pipeline, veritabanına "connection refused" hatası veriyor.**
- *Tespit:* bağlantı adresinde `localhost` mu yazıyor? Veritabanı container'ı hazır mı?
- *Çözüm:* aynı Compose dosyasındaki servise adıyla bağlan (`db:5432`); `healthcheck` ve `service_healthy` kullan.
- *Örnek:* `DB_URL=postgresql://...@localhost:5432/...` pipeline container'ının kendisine bağlanmaya çalışıyordu; `@db:5432` olunca düzeldi.

**3. Her küçük kod değişikliğinde build dakikalar sürüyor.**
- *Tespit:* build çıktısında hangi adımların `CACHED` olmadığına bak.
- *Çözüm:* önce `requirements.txt` dosyasını kopyalayıp kur, kodu en son kopyala; `.dockerignore` ekle.
- *Örnek:* yukarıdaki örnekte build 3 dakikadan 1 saniyeye indi.

**4. Image çok büyük.**
- *Tespit:* `docker images` ile boyutlara, `docker history` ile hangi layer'ın büyük olduğuna bak.
- *Çözüm:* slim başlangıç image'ı, `--no-cache-dir`, `.dockerignore`; gerekiyorsa multi-stage build (derleme araçlarını son image'a taşımamak).
- *Örnek:* proje klasöründeki 4 GB'lık veri dosyası yanlışlıkla `COPY . .` ile image'a girmişti.

**5. Şifreler image'ın içinde kaldı.**
- *Tespit:* Dockerfile'da `ENV PASSWORD=...` ya da image'a kopyalanmış `.env` dosyası.
- *Çözüm:* şifreleri çalışma anında environment variable ya da secret olarak ver; `.env` dosyasını `.dockerignore`'a ekle.
- *Örnek:* image bir registry'ye gönderildi ve image'ı indiren herkes `docker history` ile veritabanı şifresini görebildi.

## Sık yapılan hatalar

- **Container'ı sanal makine gibi kullanmak.** İçine girip elle paket kurmak ve ayar değiştirmek. Container silinince bunlar kaybolur; değişiklikler Dockerfile'a yazılmalıdır.
- **`latest` etiketine güvenmek.** `postgres:latest` bugün başka, yarın başka bir sürüm olabilir. Sürümü sabitle: `postgres:16.4`.
- **Container içinde `localhost`'un ana bilgisayar olduğunu sanmak.**
- **Bir container'a birden çok iş yüklemek.** Genel kural: bir container, bir süreç. Veritabanı ve pipeline ayrı container'larda olmalıdır.

## Kendini test et

<details><summary><b>1. Image ile container arasındaki fark nedir?</b></summary>

Image değişmeyen bir şablondur (tarif ya da kalıp gibi). Container, o image'dan başlatılmış ve çalışan bir kopyadır. Aynı image'dan istediğin kadar container başlatabilirsin. Container'da yapılan değişiklikler, container silinince kaybolur.
</details>

<details><summary><b>2. Bir Dockerfile'da <code>COPY . .</code> satırı <code>RUN pip install</code>'dan önce geliyor. Kurulum 4 dakika sürüyor ve günde 20 kez sadece kodu değiştirip build ediyorsun. Günde ne kadar zaman kaybedersin ve nasıl düzeltirsin?</b></summary>

Her build'de kurulum yeniden çalışır: 20 × 4 = **80 dakika**. Düzeltme: önce `COPY requirements.txt .` ve `RUN pip install`, sonra `COPY . .`. Böylece kurulum layer'ı önbellekten gelir ve build birkaç saniyeye iner.
</details>

<details><summary><b>3. Compose dosyasında pipeline servisi veritabanına <code>localhost:5432</code> ile bağlanmaya çalışıyor ve hata alıyor. Neden?</b></summary>

Pipeline container'ının içindeki `localhost`, pipeline container'ının kendisidir. Orada PostgreSQL çalışmıyor. Veritabanı servisine adıyla bağlanmak gerekir: `db:5432`.
</details>

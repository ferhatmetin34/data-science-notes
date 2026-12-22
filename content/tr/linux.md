## Bu konu neden önemli?

Data engineer'ın kodu genelde kendi bilgisayarında değil, bir sunucuda çalışır: buluttaki bir sanal makinede, bir Docker container'ında ya da bir Kubernetes pod'unda. Bu makinelerin neredeyse hepsi **Linux** kullanır ve çoğunun ekranı, faresi, pencereleri yoktur. Onlarla tek konuşma yolu **command line** (komut satırı) ya da **terminal**dir.

Command line şu işlerde vazgeçilmezdir:

- Uzaktaki bir sunucuya bağlanıp bir log dosyasına bakmak.
- 10 GB'lık bir CSV'yi açmadan ilk satırlarını görmek ya da satır sayısını öğrenmek.
- Her gece aynı işi otomatik yapan küçük bir script yazmak ve zamanlamak.
- Bir dosyanın kimin tarafından okunabileceğini ayarlamak.

> **Gerçek hayatta:** Grafik arayüz bir restoranın menüsü gibidir: seçenekler hazırdır, birini gösterirsin. Command line ise mutfağa girip aşçıya tam olarak ne istediğini söylemek gibidir. Daha çok şey bilmen gerekir, ama istediğin her şeyi, istediğin sırayla ve tekrar tekrar yaptırabilirsin.

## Dosya sistemi: her şey bir ağaç

Linux'ta bütün dosyalar tek bir ağaçta durur. Ağacın kökü `/` (root) klasörüdür.

```
/                      kök
├── home/              kullanıcıların klasörleri
│   └── ayse/          Ayşe'nin ev klasörü (~)
│       ├── satislar.csv
│       └── scripts/
│           └── yedekle.sh
├── etc/               sistem ayarları
├── var/log/           sistem log'ları
└── tmp/               geçici dosyalar
```

**Absolute ve relative path:**

- **Absolute path** kökten başlar: `/home/ayse/scripts/yedekle.sh`. Nerede olursan ol aynı dosyayı gösterir.
- **Relative path** bulunduğun yerden başlar. `/home/ayse` içindeysen aynı dosya `scripts/yedekle.sh` olur.
- `.` bulunduğun klasör, `..` bir üst klasör, `~` ev klasörün demektir.

**Örnek:** `/home/ayse/scripts` içindesin. `../satislar.csv` hangi dosya? `..` seni `/home/ayse`'ye çıkarır, oradan `satislar.csv`: yani `/home/ayse/satislar.csv`.

## En çok kullanılan komutlar

| Komut | Ne yapar? | Örnek |
|---|---|---|
| `pwd` | Neredeyim? | `/home/ayse` |
| `ls -l` | Klasörde ne var? (ayrıntılı) | izinler, boyut, tarih |
| `cd klasor` | Klasöre gir | `cd scripts`, `cd ..` |
| `cat dosya` | Dosyanın tamamını yaz | küçük dosyalar için |
| `head -n 5 dosya` | İlk 5 satır | büyük CSV'nin başlığına bakmak |
| `tail -n 20 dosya` | Son 20 satır | log'un sonuna bakmak (`tail -f` canlı izler) |
| `wc -l dosya` | Satır sayısı | CSV'de kaç kayıt var? |
| `grep kelime dosya` | Kelimeyi içeren satırlar | log'da "ERROR" aramak |
| `sort`, `uniq -c` | Sırala, tekrarları say | en sık görülen değerler |
| `cut -d, -f2` | Virgülle ayrılmış 2. sütun | CSV'den tek sütun almak |
| `cp`, `mv`, `rm` | Kopyala, taşı, sil | `rm` geri alınamaz! |
| `mkdir -p a/b` | Klasör oluştur | |
| `find . -name "*.csv"` | Dosya ara | |
| `du -sh *` | Hangi klasör ne kadar yer kaplıyor? | disk dolduğunda |

## Pipe: küçük araçları birleştirmek

Unix'in temel fikri şudur: her araç tek bir işi iyi yapar. Büyük işler, bu araçları **pipe** (`|`) ile birleştirerek yapılır. Pipe, soldaki komutun çıktısını sağdakinin girdisi yapar.

**Elle çözülmüş örnek.** Bir web sunucusunun `access.log` dosyası 10 satır. Her satır şöyle:

```
192.168.1.5 - - [22/Dec/2026:09:14:02] "GET /urunler HTTP/1.1" 200 512
```

İlk alan isteği atan IP, sondan ikinci alan HTTP durum kodu. Soru: **en çok istek atan IP hangisi?**

```bash
cut -d' ' -f1 access.log | sort | uniq -c | sort -nr
```

Adım adım:

1. `cut -d' ' -f1 access.log`: her satırı boşluklardan böl, 1. parçayı al. Çıktı: 10 tane IP.
2. `sort`: IP'leri alfabetik sırala. Aynı IP'ler artık alt alta.
3. `uniq -c`: alt alta gelen aynı satırları say.
4. `sort -nr`: sayıya göre (`-n`), büyükten küçüğe (`-r`) sırala.

Sonuç:

```
      4 192.168.1.5
      3 10.0.0.7
      2 172.16.0.3
      1 192.168.1.9
```

İkinci soru: **kaç tane 500 (sunucu hatası) var?**

```bash
grep " 500 " access.log | wc -l      # → 3
```

Üçünün de `192.168.1.5`'ten gelen `POST /odeme` istekleri olduğunu görmek için `grep " 500 " access.log` yeterli. Sorun ödeme sayfasında.

**Neden `uniq`'ten önce `sort`?** `uniq` sadece **yan yana** duran aynı satırları birleştirir. Sıralanmamış listede aynı IP üç farklı yerde geçiyorsa, üç ayrı satır olarak sayılır.

**Yönlendirme (redirection):**

- `komut > dosya`: çıktıyı dosyaya yaz (dosya varsa üzerine yazar).
- `komut >> dosya`: dosyanın sonuna ekle.
- `komut 2> hata.log`: hata mesajlarını ayrı bir dosyaya yaz.

Aşağıdaki mini terminalde bu komutları kendin deneyebilirsin.

<!-- sim:shelllab -->

## İzinler: kim ne yapabilir?

`ls -l` çıktısındaki `-rwxr-xr--` gibi ifadeler dosyanın izinleridir. İlk karakter türdür (`-` dosya, `d` klasör). Sonraki 9 karakter, 3'erli üç gruptur:

| Grup | Kim? |
|---|---|
| İlk 3 | Dosyanın sahibi (user) |
| Orta 3 | Dosyanın grubundaki kullanıcılar (group) |
| Son 3 | Diğer herkes (others) |

Her grupta `r` okuma, `w` yazma, `x` çalıştırma iznidir. `-` o izin yok demektir.

**Sayılarla yazmak.** Her izin bir sayıdır: `r = 4`, `w = 2`, `x = 1`. Her grubun sayısı, açık izinlerin toplamıdır.

**Elle çözülmüş örnek:** `rwxr-xr--` hangi sayı?

- Sahip: `rwx` = 4 + 2 + 1 = **7**
- Grup: `r-x` = 4 + 0 + 1 = **5**
- Diğerleri: `r--` = 4 + 0 + 0 = **4**

Yani `chmod 754 dosya`. Ters yön: `chmod 640` = sahip 6 (4 + 2 = `rw-`), grup 4 (`r--`), diğerleri 0 (`---`) → `rw-r-----`.

<!-- fig:chmodlab -->

> **Gerçek hayatta:** Bir veritabanı şifresini içeren `.env` dosyası `644` izinle duruyorsa, sunucudaki her kullanıcı şifreyi okuyabilir. `chmod 600 .env` ile sadece sahibi okuyabilir hale gelir. SSH, özel anahtar dosyanın izinleri fazla açıksa bağlanmayı reddeder.

## Shell script: komutları dosyaya yazmak

Her gün aynı komutları elle yazmak yerine bir **script** dosyasına koyarız:

```bash
#!/bin/bash
# gunluk_rapor.sh: dünün log'undan hata özetini çıkarır
set -euo pipefail                      # hata olursa dur, tanımsız değişkene izin verme

TARIH=$(date -d "yesterday" +%F)       # ör. 2026-12-21
LOG="/var/log/web/access_${TARIH}.log"
CIKTI="/home/ayse/raporlar/hatalar_${TARIH}.txt"

if [ ! -f "$LOG" ]; then
  echo "Log bulunamadi: $LOG" >&2
  exit 1
fi

mkdir -p "$(dirname "$CIKTI")"
TOPLAM=$(wc -l < "$LOG")
HATA=$(grep -c '" 5[0-9][0-9] ' "$LOG" || true)

echo "Tarih: $TARIH  Toplam istek: $TOPLAM  5xx hata: $HATA" > "$CIKTI"
grep '" 5[0-9][0-9] ' "$LOG" | cut -d' ' -f1 | sort | uniq -c | sort -nr | head -5 >> "$CIKTI"
echo "Rapor yazildi: $CIKTI"
```

Önemli parçalar:

- `#!/bin/bash` (shebang): bu dosyayı hangi programın çalıştıracağını söyler.
- `set -euo pipefail`: güvenlik kemeri. `-e` bir komut hata verince script'i durdurur, `-u` tanımsız değişken kullanılınca durdurur, `pipefail` pipe'ın ortasındaki hataları da yakalar. Bu satır olmazsa script hatayı görmezden gelip devam eder ve yanlış bir rapor üretebilir.
- `$(komut)`: komutun çıktısını bir değişkene koyar.
- Değişkenleri her zaman tırnak içinde kullan (`"$LOG"`): dosya adında boşluk varsa tırnaksız hali bozulur.

Çalıştırmak için önce izin ver, sonra çalıştır:

```bash
chmod +x gunluk_rapor.sh
./gunluk_rapor.sh
```

## Cron: işleri zamanlamak

**cron**, Linux'un saat kurmalı görev zamanlayıcısıdır. `crontab -e` ile açılan dosyaya her satıra bir görev yazılır:

```
# dakika saat ayın_günü ay haftanın_günü  komut
0 2 * * *        /home/ayse/scripts/gunluk_rapor.sh >> /home/ayse/cron.log 2>&1
```

Beş alan "ne zaman?" sorusunu cevaplar. `*` "her" demektir.

**Elle çözülmüş örnek:** `0 9 * * 1-5` ne zaman çalışır?

- Dakika `0`, saat `9`: saat 09:00'da.
- Ayın günü `*`, ay `*`: her gün, her ay.
- Haftanın günü `1-5`: Pazartesi (1) ile Cuma (5) arası.

Yani **hafta içi her sabah 09:00**. `*/15 * * * *` ise "dakika 15'e tam bölündüğünde", yani her 15 dakikada bir (:00, :15, :30, :45).

<!-- fig:cronlab -->

Cron basit işler için yeterlidir. Ama adımlar birbirine bağlıysa ("önce siparişleri yükle, bitince raporu hesapla"), bir hata olunca yeniden denemek ya da kimin haberdar edileceği gerekiyorsa, Airflow gibi bir **orchestration** aracı kullanılır (Data pipelines bölümü).

## Diğer günlük araçlar

| Araç | Ne için? | Örnek |
|---|---|---|
| `ssh` | Uzak sunucuya güvenli bağlanmak | `ssh ayse@10.0.0.7` |
| `scp` | Sunucuya ya da sunucudan dosya kopyalamak | `scp rapor.csv ayse@10.0.0.7:/tmp/` |
| `ps`, `top` / `htop` | Çalışan programlar, CPU ve bellek kullanımı | Hangi süreç belleği dolduruyor? |
| `kill PID` | Bir programı durdurmak | Takılmış bir script |
| `df -h` | Disklerde ne kadar yer kaldı? | Pipeline "No space left" hatası verdiğinde |
| `export DEGISKEN=deger` | Environment variable tanımlamak | Şifreleri koda yazmamak için |
| `curl` | Komut satırından HTTP isteği | API'yi test etmek |
| `less dosya` | Büyük dosyayı sayfa sayfa okumak | 2 GB'lık log |

## Python'da

Python'dan da shell komutları çalıştırılabilir. Ama aynı işi saf Python ile yapmak genelde daha güvenli ve taşınabilirdir:

```python
import subprocess, collections, pathlib

# Shell komutunu Python'dan çalıştırmak
out = subprocess.run(["wc", "-l", "access.log"], capture_output=True, text=True, check=True)
print(out.stdout)                         # '10 access.log'

# Aynı pipe'ın saf Python karşılığı: en çok istek atan IP'ler
ips = (line.split(" ")[0] for line in pathlib.Path("access.log").open())
print(collections.Counter(ips).most_common(3))
# [('192.168.1.5', 4), ('10.0.0.7', 3), ('172.16.0.3', 2)]

# Büyük dosyada satır sayısı: dosyayı belleğe almadan, satır satır
with open("buyuk.csv") as f:
    n = sum(1 for _ in f)
```

## Problemler ve çözümleri

**1. Script hata verdiği halde devam ediyor.**
- *Tespit:* script "başarılı" bitiyor ama çıktı boş ya da yanlış.
- *Çözüm:* her script'in başına `set -euo pipefail` yaz; önemli adımların sonucunu kontrol et.
- *Örnek:* `cd /veri/klasor` başarısız oldu (klasör yok) ama script devam etti ve `rm -rf *` komutu yanlış klasörde çalıştı.

**2. Cron'da çalışan script elle çalışınca çalışıyor, cron'da çalışmıyor.**
- *Tespit:* cron çıktısını bir log dosyasına yönlendir (`>> cron.log 2>&1`) ve hatayı oku.
- *Çözüm:* script'te absolute path kullan; gereken environment variable'ları script içinde tanımla. Cron çok kısıtlı bir ortamda çalışır, senin terminalindeki ayarları bilmez.
- *Örnek:* script `python` diyor ama cron'un PATH'inde Python'un kurulu olduğu klasör yok. Çözüm: `/usr/bin/python3` yazmak.

**3. Disk doldu.**
- *Tespit:* `df -h` ile hangi diskin dolduğunu, `du -sh *` ile hangi klasörün büyüdüğünü bul.
- *Çözüm:* eski log'ları sıkıştır ya da sil (logrotate); geçici dosyaları pipeline sonunda temizle.
- *Örnek:* bir pipeline her gece 5 GB'lık geçici dosya bırakıyor; 20 gün sonra 100 GB'lık disk doluyor ve her şey duruyor.

**4. Gizli bilgiler herkese açık.**
- *Tespit:* `ls -l` ile şifre ve anahtar dosyalarının izinlerine bak; script'lerde açık yazılmış şifre ara (`grep -r "password" .`).
- *Çözüm:* `chmod 600`; şifreleri koddan çıkarıp environment variable'a ya da bir secret manager'a taşı.
- *Örnek:* `config.sh` içinde `DB_PASS=Kahve123` yazıyor ve dosya Git'e gönderilmiş.

**5. Büyük dosyayı açmaya çalışınca bilgisayar donuyor.**
- *Tespit:* dosya boyutuna önce `ls -lh` ile bak.
- *Çözüm:* `head`, `tail`, `less`, `wc -l` ve `grep` dosyayı satır satır okur, belleğe almaz. Onları kullan.
- *Örnek:* 8 GB'lık CSV'yi metin editöründe açmak yerine `head -n 5 dosya.csv` ile başlığına bakmak bir saniye sürer.

## Sık yapılan hatalar

- **`rm -rf` komutunu düşünmeden çalıştırmak.** Çöp kutusu yoktur. Silmeden önce `ls` ile neyin silineceğine bak.
- **`uniq`'i `sort` olmadan kullanmak.** Sonuç yanlış sayım verir.
- **`>` ile `>>`'yi karıştırmak.** `>` dosyanın içeriğini siler ve üzerine yazar.
- **Her şeye `chmod 777` vermek.** "İzin hatası gitsin" diye herkese her izni vermek büyük bir güvenlik açığıdır.

## Kendini test et

<details><summary><b>1. <code>rw-r-----</code> izninin sayı karşılığı nedir? Bu dosyayı kim okuyabilir?</b></summary>

Sahip `rw-` = 4 + 2 = 6, grup `r--` = 4, diğerleri `---` = 0. Yani **640**. Sahibi okuyup yazabilir, gruptakiler sadece okuyabilir, diğerleri hiçbir şey yapamaz.
</details>

<details><summary><b>2. <code>satislar.csv</code> dosyasında 2. sütun şehir. Her şehirde kaç satış olduğunu büyükten küçüğe nasıl listelersin? (Başlık satırı dahil olmasın.)</b></summary>

```bash
tail -n +2 satislar.csv | cut -d, -f2 | sort | uniq -c | sort -nr
```

`tail -n +2` 2. satırdan itibaren alarak başlığı atlar. Sonra şehir sütunu alınır, sıralanır, sayılır ve sayıya göre sıralanır.
</details>

<details><summary><b>3. <code>30 23 * * 0</code> ne zaman çalışır?</b></summary>

Dakika 30, saat 23, her gün ve her ay, ama haftanın günü 0 = Pazar. Yani **her Pazar 23:30**.
</details>

## Bu konu neden önemli?

Bir bilgisayarın diski saniyede yaklaşık 200 MB okuyabilir. 10 TB'lık bir log dosyasını sadece **okumak** bile 10.000.000 MB / 200 MB/s = 50.000 saniye, yani yaklaşık **14 saat** sürer. Daha hızlı bir bilgisayar almak (scale up) bir yere kadar işe yarar; sonra hem çok pahalı hem de imkânsız hale gelir.

Diğer yol, işi **birçok sıradan bilgisayara bölmektir** (scale out). Aynı 10 TB'ı 100 makineye eşit dağıtırsan her makine 100 GB okur: 100.000 MB / 200 MB/s = 500 saniye, yani yaklaşık **8 dakika**. Hesap basit, ama arkasında zor sorular var:

- Veriyi makinelere nasıl dağıtırsın ve bir makine bozulunca veri kaybolmaz mı?
- Hesaplamayı nasıl bölersin ve sonuçları nasıl birleştirirsin?
- 100 makineden biri yarı yolda çökerse ne olur?

2000'lerin ortasında Google bu soruları iki fikirle cevapladı: dağıtık bir dosya sistemi ve **MapReduce** programlama modeli. Bu fikirlerin açık kaynak sürümü **Apache Hadoop** oldu. Bugün Hadoop'un kendisi yerini büyük ölçüde Spark'a ve bulut depolamaya bıraktı, ama onun getirdiği fikirler (veriyi bloklara bölmek, kopyalamak, kodu veriye götürmek, map ve reduce) bütün modern veri sistemlerinin temelinde duruyor.

> **Gerçek hayatta:** Bir seçim gecesi düşün. Ülkedeki bütün oy pusulalarını tek bir salonda tek bir kişinin sayması imkânsızdır. Bunun yerine her sandıkta görevliler kendi sandığını sayar (**map**), sonuçlar il seçim kuruluna gönderilir ve aynı partinin oyları bir araya getirilir (**shuffle**), sonra her partinin oyları toplanır (**reduce**). Bir sandıkta sayım hatalı yapılırsa, sadece o sandık yeniden sayılır, bütün ülke değil. MapReduce tam olarak bu fikirdir.

## 1. Hadoop'un parçaları

| parça | görevi |
|---|---|
| **HDFS** (Hadoop Distributed File System) | büyük dosyaları bloklara bölüp birçok makineye dağıtarak saklar |
| **YARN** | kümedeki CPU ve belleği işlere dağıtan kaynak yöneticisi |
| **MapReduce** | hesaplamayı map ve reduce adımlarına bölen programlama modeli |
| Hive | SQL sorgularını MapReduce (daha sonra Tez ve Spark) işlerine çeviren katman |
| HBase | HDFS üzerinde çalışan, satır bazlı hızlı okuma ve yazma yapan NoSQL veritabanı |

## 2. HDFS: bloklar ve replication

HDFS büyük bir dosyayı sabit boyutlu **bloklara** böler (varsayılan **128 MB**). Her blok kümedeki farklı makinelere (**DataNode**) yazılır. Hangi bloğun hangi makinede olduğunu **NameNode** adlı ana sunucu tutar.

**Elle hesap:** 1 GB'lık bir dosya: 1.024 MB / 128 MB = **8 blok**. Varsayılan **replication factor 3**: her bloğun 3 kopyası farklı makinelerde durur. Disk kullanımı 8 × 3 × 128 MB = 3.072 MB, yani dosyanın **3 katı**. Bu, güvenliğin bedelidir.

**Neden 3 kopya?** Yüzlerce makinelik bir kümede her gün bir disk bozulur. Bir makine bozulunca o makinedeki blokların 2 kopyası daha vardır; NameNode eksik kopyaları fark eder ve başka makinelere yeniden kopyalar.

**Rack awareness:** Makineler dolaplara (rack) yerleştirilir ve bir dolabın elektriği ya da ağ anahtarı giderse içindeki bütün makineler birden gider. Bu yüzden HDFS bir bloğun 3 kopyasını şöyle yerleştirir: biri bir rack'te, diğer ikisi başka bir rack'te. Bütün bir rack gitse bile her bloğun en az bir kopyası kalır.

**HDFS'in tasarım tercihleri:**

- **Bir kez yaz, çok kez oku.** Dosyalar yazıldıktan sonra değiştirilmez, sadece sonuna ekleme yapılabilir. Büyük analiz işleri için idealdir, sık güncellenen veri için uygun değildir.
- **Büyük dosyalar için yapılmıştır.** NameNode her dosya ve blok için bellekte yaklaşık 150 byte tutar. 100 milyon küçük dosya (her biri bir dosya ve bir blok nesnesi) 200 milyon nesne × 150 byte ≈ **30 GB** NameNode belleği demektir. Bu, **küçük dosya sorunu**dur (bkz. [Trino ve MPP](#trino-mpp)).

<!-- fig:hdfsrep -->

## 3. Data locality: kodu veriye götür

Veri büyükse onu ağ üzerinden taşımak pahalıdır. Kodun boyutu ise birkaç kilobayttır. Bu yüzden Hadoop'un ana fikri şudur: **veriyi hesaplamanın olduğu yere değil, hesaplamayı verinin olduğu yere götür.**

YARN bir map görevini planlarken, o görevin okuyacağı bloğun bulunduğu makineyi tercih eder. Orada boş yer yoksa aynı rack'teki bir makineyi, o da yoksa herhangi bir makineyi seçer.

**Elle hesap:** 1 TB'lık bir girdi, 10 Gbit/s ağ (yaklaşık 1,25 GB/s). Bütün veri tek bir ağ bağlantısından geçseydi 1.000 GB / 1,25 GB/s = **800 saniye** sadece taşıma için harcanırdı. Data locality ile girdi her makinenin kendi diskinden okunur ve bu trafik neredeyse sıfırdır.

## 4. MapReduce: map, shuffle, reduce

Bir MapReduce işi üç aşamadan oluşur. Programcı sadece iki fonksiyon yazar: `map` ve `reduce`. Gerisini çerçeve halleder.

1. **Map:** her map görevi bir bloğu okur ve her kayıt için `(anahtar, değer)` çiftleri üretir.
2. **Shuffle ve sort:** aynı anahtara sahip bütün çiftler, ağ üzerinden aynı reducer'a gönderilir ve anahtara göre sıralanır. Hangi anahtarın hangi reducer'a gideceğine **partitioner** karar verir: genelde `hash(anahtar) mod reducer_sayısı`.
3. **Reduce:** her reducer, bir anahtarın bütün değerlerini alır ve onları tek bir sonuca indirir.

### Elle çözülmüş örnek 1: kelime sayma

Girdi üç bloğa bölünmüş:

| blok | metin | map çıktısı |
|---|---|---|
| 1 | elma armut elma kiraz | (elma,1) (armut,1) (elma,1) (kiraz,1) |
| 2 | armut kiraz elma üzüm | (armut,1) (kiraz,1) (elma,1) (üzüm,1) |
| 3 | kiraz kiraz armut elma kiraz | (kiraz,1) (kiraz,1) (armut,1) (elma,1) (kiraz,1) |

Map 13 çift üretti. Shuffle sonrası:

- elma → [1, 1, 1, 1] → reduce: **4**
- armut → [1, 1, 1] → **3**
- kiraz → [1, 1, 1, 1, 1] → **5**
- üzüm → [1] → **1**

**Combiner:** Blok 1'deki iki `(elma, 1)` çiftini ağdan ayrı ayrı göndermek yerine, map tarafında önceden toplayıp `(elma, 2)` olarak gönderebiliriz. Buna **combiner** denir, "map tarafında küçük bir reduce"dur. Örnekte shuffle 13 kayıttan 10 kayda iner. Gerçek bir metinde "ve", "bir" gibi kelimeler milyonlarca kez geçtiği için combiner shuffle'ı çoğu zaman yüzlerce kat küçültür.

<!-- sim:mrlab -->

### Elle çözülmüş örnek 2: şehir başına ortalama sipariş tutarı

Siparişler iki bloğa bölünmüş:

| blok | siparişler (şehir, tutar) |
|---|---|
| 1 | (İstanbul, 100), (Ankara, 40), (İstanbul, 200) |
| 2 | (İstanbul, 30), (Ankara, 80) |

Doğru cevap: İstanbul = (100 + 200 + 30) / 3 = **110**, Ankara = (40 + 80) / 2 = **60**.

**Yanlış combiner:** her blokta ortalamayı alıp gönderirsek: İstanbul için blok 1'den 150, blok 2'den 30 gelir. Reducer bunların ortalamasını alırsa (150 + 30) / 2 = **90** bulur. Yanlış! Çünkü "ortalamaların ortalaması", genel ortalama değildir.

**Doğru combiner:** her blokta `(toplam, adet)` gönder. İstanbul: blok 1'den (300, 2), blok 2'den (30, 1). Reducer toplamları ve adetleri toplar: (330, 3) → 330 / 3 = **110**. Doğru.

Ders: combiner sadece **birleşme sırası sonucu değiştirmeyen** işlemler için güvenlidir: toplam, sayma, en büyük, en küçük. Ortalama, medyan gibi işlemler için ya ara değerleri (toplam ve adet) taşı, ya combiner kullanma.

## 5. Hata toleransı

Yüzlerce makinede saatler süren bir işte bir şeylerin bozulması kaçınılmazdır.

- **Bir görev başarısız olursa** sadece o görev başka bir makinede yeniden çalıştırılır. Map girdisi HDFS'te 3 kopya olarak durduğu için başka bir kopyadan okunabilir.
- **Straggler (yavaş görev):** 1.000 map görevinden 999'u 2 dakikada bitti, biri bozuk bir disk yüzünden 30 dakikadır çalışıyor. Bütün iş bu tek görevi bekler. Çözüm **speculative execution**'dır: yavaş görevin bir kopyası başka bir makinede de başlatılır, hangisi önce biterse onun sonucu kullanılır.
- **Ara sonuçlar diske yazılır.** Map çıktısı yerel diske, reduce çıktısı HDFS'e yazılır. Bu, hatadan kurtulmayı kolaylaştırır ama işi yavaşlatır.

## 6. MapReduce'un sınırları ve bugünü

MapReduce'un en büyük zayıflığı **her adımın diske yazmasıdır**. Bu, tek geçişli işler için sorun değildir ama makine öğrenmesi gibi **tekrarlı** işler için çok yavaştır.

**Elle hesap:** bir logistic regression modeli gradient descent ile 20 iterasyonda eğitiliyor. Her iterasyon 100 GB veriyi okuyor. MapReduce ile her iterasyon ayrı bir iştir ve veriyi diskten yeniden okur: 20 × 100 GB = **2 TB disk okuma**. Spark ise veriyi bir kez okuyup kümenin belleğinde tutabilir: diskten sadece **100 GB**, sonraki 19 iterasyon bellekten. Bu yüzden Spark tekrarlı işlerde MapReduce'tan kat kat hızlıdır (bkz. [Apache Spark](#spark)).

**Bugün Hadoop dünyası nereye gitti?**

| eski | bugün genelde |
|---|---|
| HDFS | object storage: S3, GCS, Azure Blob (bkz. [Data lake](#data-lake)) |
| MapReduce | Spark, Flink, SQL motorları (Trino, veri ambarları) |
| YARN | Kubernetes, bulutun yönetilen servisleri |
| Hive tabloları | Iceberg, Delta Lake, Hudi (bkz. [Lakehouse](#lakehouse)) |

Yine de map-shuffle-reduce fikri her yerde yaşıyor: Spark'taki `groupBy`, bir veri ambarının `GROUP BY` sorgusu ve dağıtık bir join, aslında aynı üç adımla çalışır.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| map ve reduce düşüncesi | büyük veride feature hesaplamak: müşteri başına toplam harcama, son 30 günde işlem sayısı |
| combiner mantığı | dağıtık ortalama, varyans, sayma hesaplarında ara sonuç olarak (toplam, adet, kareler toplamı) taşımak |
| shuffle maliyeti | Spark'ta `groupBy` ve join'lerin neden pahalı olduğunu anlamak |
| data locality | eğitim verisini GPU'lara yakın tutmak, bölge ve bölgeler arası veri taşıma maliyeti |
| replication | model artifact'ları ve feature store verisinin kaybolmaması |
| speculative execution | dağıtık eğitimde yavaş bir makinenin bütün işi bekletmesi |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Veri çarpıklığı (skew).**
- *Tespit:* reducer'ların çoğu birkaç dakikada bitiyor, biri saatlerdir çalışıyor.
- *Çözüm:* çok sık geçen anahtarı ayrı işle; anahtara rastgele bir son ek (salt) ekleyip iki aşamada topla; uygunsa combiner kullan.
- *Örnek:* web loglarını ülkeye göre gruplarken kayıtların %70'i tek bir ülkeden geliyordu. O ülkenin anahtarı `TR_0` … `TR_9` diye 10'a bölündü, önce bunlar ayrı toplandı, sonra 10 ara sonuç birleştirildi.

**2. Küçük dosya sorunu.**
- *Tespit:* NameNode belleği doluyor; bir iş binlerce kısa map görevi başlatıyor ve görev başlatma süresi işten uzun sürüyor.
- *Çözüm:* küçük dosyaları düzenli olarak birleştir (compaction); veriyi baştan daha büyük dosyalar halinde yaz.
- *Örnek:* her dakika 1 MB'lık bir dosya yazan bir akış, bir yılda 525.600 dosya üretti. Saatlik birleştirme ile dosya sayısı 8.760'a indi.

**3. Straggler görevler.**
- *Tespit:* işin son %1'i, ilk %99'u kadar sürüyor.
- *Çözüm:* speculative execution'ı aç; sorunlu makineleri kümeden çıkar; skew varsa onu çöz (straggler çoğu zaman aslında skew'dur).
- *Örnek:* bozulmaya başlayan bir disk, o makinedeki map görevlerini 10 kat yavaşlatıyordu. Speculative execution kopyaları başka makinelerde bitirdi.

**4. Yanlış combiner.**
- *Tespit:* sonuç, combiner açıkken ve kapalıyken farklı çıkıyor.
- *Çözüm:* combiner'ı sadece birleşme sırası sonucu değiştirmeyen işlemlerde kullan; ortalama için (toplam, adet) taşı.
- *Örnek:* yukarıdaki şehir ortalaması örneği: combiner ile 90, doğrusu 110.

**5. Tekrarlı işlerin yavaşlığı.**
- *Tespit:* ML eğitimi gibi aynı veriyi defalarca okuyan işler saatler sürüyor, zamanın çoğu disk okumaya gidiyor.
- *Çözüm:* Spark gibi veriyi bellekte tutabilen bir motora geç.
- *Örnek:* 20 iterasyonluk bir eğitim, MapReduce'ta 2 TB okuma yaparken Spark'ta 100 GB okudu.

## Python ile

**MapReduce'un üç adımını sade Python ile taklit etmek:**

```python
from collections import defaultdict

bloklar = ["elma armut elma kiraz",
           "armut kiraz elma üzüm",
           "kiraz kiraz armut elma kiraz"]

def map_fn(metin):
    for kelime in metin.split():
        yield (kelime, 1)

def combiner(ciftler):                 # map tarafında ön toplama
    ara = defaultdict(int)
    for k, v in ciftler:
        ara[k] += v
    return ara.items()

R = 2                                  # reducer sayısı
reducer_kutulari = [defaultdict(list) for _ in range(R)]
for blok in bloklar:                   # map (+ combiner) ve shuffle
    for k, v in combiner(map_fn(blok)):
        reducer_kutulari[hash(k) % R][k].append(v)

for i, kutu in enumerate(reducer_kutulari):   # reduce
    for k in sorted(kutu):
        print(i, k, sum(kutu[k]))
```

**Ortalama için doğru combiner:**

```python
siparisler = [[("İstanbul", 100), ("Ankara", 40), ("İstanbul", 200)],
              [("İstanbul", 30), ("Ankara", 80)]]

ara = defaultdict(lambda: [0, 0])      # şehir → [toplam, adet]
for blok in siparisler:
    yerel = defaultdict(lambda: [0, 0])
    for sehir, tutar in blok:          # combiner: (toplam, adet)
        yerel[sehir][0] += tutar
        yerel[sehir][1] += 1
    for sehir, (t, n) in yerel.items():   # reduce
        ara[sehir][0] += t
        ara[sehir][1] += n

print({s: t / n for s, (t, n) in ara.items()})   # {'İstanbul': 110.0, 'Ankara': 60.0}
```

## Sık yapılan hatalar

- **Her işi MapReduce ile çözmeye çalışmak.** Bugün çoğu iş için Spark ya da bir SQL motoru daha hızlı ve daha kolaydır.
- **Ortalamayı combiner ile almak.** Ortalamaların ortalaması, genel ortalama değildir.
- **Reducer sayısını düşünmeden seçmek.** Çok az reducer, her birine çok fazla veri yükler; çok fazla reducer, çok sayıda küçük çıktı dosyası üretir.
- **Replication'ı yedekleme sanmak.** 3 kopya donanım bozulmasına karşı korur; yanlışlıkla silinen bir dosya 3 kopyasıyla birlikte silinir.
- **Çok sayıda küçük dosya yazmak.** NameNode'u ve sonraki bütün okuma işlerini yavaşlatır.

## Kendini test et

<details><summary><b>1. 3 GB'lık bir dosya, 128 MB blok ve replication factor 3 ile HDFS'e yazılıyor. Kaç blok oluşur ve diskte toplam ne kadar yer kaplar?</b></summary>

3.072 MB / 128 MB = **24 blok**. Her bloğun 3 kopyası olduğu için 24 × 3 = 72 blok kopyası, 72 × 128 MB = 9.216 MB ≈ **9 GB** disk.
</details>

<details><summary><b>2. Bir map görevi "ve ve ve bir ve" metnini işliyor. Combiner yokken ve varken shuffle'a kaç kayıt gider?</b></summary>

Combiner yokken her kelime bir kayıt: **5 kayıt** (`(ve,1)` 4 kez, `(bir,1)` 1 kez). Combiner ile: `(ve,4)` ve `(bir,1)`, yani **2 kayıt**.
</details>

<details><summary><b>3. Her ürün için en yüksek satış fiyatını bulmak istiyorsun. Combiner kullanmak güvenli midir? Ya medyan fiyat için?</b></summary>

**En yüksek fiyat için güvenli:** her blokta en yüksek değeri bulup göndermek, sonra bunların en yükseğini almak doğru sonucu verir; birleşme sırası sonucu değiştirmez. **Medyan için güvenli değil:** blokların medyanlarının medyanı, genel medyan değildir. Medyan için bütün değerleri (ya da yaklaşık sonuç veren bir özet yapı) taşımak gerekir.
</details>

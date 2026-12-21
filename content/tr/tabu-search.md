## Bu konu neden var?

[Hill climbing](#heuristik-temel) iyileştiren bir hamle kalmayınca durur. [Simulated annealing](#simulated-annealing) bu durumda rastgelelikle kaçar: kötü bir hamleyi bir olasılıkla kabul eder. **Tabu search** ise rastgelelik yerine **hafıza** kullanır. 1986'da Fred Glover'ın önerdiği bu yöntem şöyle düşünür: "Yerel bir optimumdaysam yine de en iyi komşuya gideyim, kötü olsa bile. Ama az önce yaptığım hamleyi bir süre geri almayayım; yoksa hemen aynı tepeye dönerim." Son yapılan hamleler bir **tabu listesine** yazılır ve birkaç tur boyunca yasaklanır.

Bir şehirde kaybolduğunuzu düşünün. Hill climbing her kavşakta en çok yokuş yukarı giden sokağa girer ve tepeye varınca durur. Tabu search tepeye varınca yine yürümeye devam eder, ama son geçtiği sokaklara tebeşirle çarpı çizer ve bir süre oralara girmez; böylece aynı meydanın etrafında dönüp durmaz ve şehrin başka mahallelerini keşfeder.

> **Gerçek hayatta:** havayolu şirketleri uçuş ekiplerini çizelgelerken, hastaneler hemşire nöbetlerini planlarken ve üniversiteler sınav takvimi hazırlarken tabu search ve onun akrabası yerel arama yöntemleri sık kullanılır. Bu problemlerde "bir hemşirenin iki gününü değiştir" gibi doğal hamleler vardır ve çok sayıda karmaşık kural, kesin yöntemleri zorlar.

**Kısaca:** tabu search, yerel optimumda durmak yerine en iyi izinli komşuya geçer ve son hamleleri geçici olarak yasaklayarak aynı yerlere geri dönmeyi engeller.

## Problem: matbaada iş sıralama

Bir matbaada tek bir baskı makinesi var ve 12 iş sırayla basılacak. Her iş $j$'nin bir baskı süresi $p_j$ (saat), müşteriye söz verilen bir teslim saati $d_j$ ve geciken her saat için bir ceza ağırlığı $w_j$ var (önemli müşterinin ağırlığı yüksek). Amaç **toplam ağırlıklı gecikmeyi** en aza indirmek:

$$\text{ceza} = \sum_{j} w_j \cdot \max(0,\ C_j - d_j)$$

**Terimler:**
- $C_j$: işin bittiği saat; sıradaki kendisinden önceki işlerin süreleri artı kendi süresi.
- $C_j - d_j$: işin teslim saatinden ne kadar sonra bittiği; negatifse iş zamanında biter.
- $\max(0, \cdot)$: erken biten işin cezası sıfırdır; erken bitmek ödüllendirilmez.
- $w_j$: geciken her saat için ceza puanı.

**Sayılarla.** Üç iş olsun: X (3 saat, teslim 4. saat, ağırlık 2), Y (2 saat, teslim 3. saat, ağırlık 3), Z (4 saat, teslim 9. saat, ağırlık 1). X-Y-Z sırasında işler 3., 5. ve 9. saatlerde biter; sadece Y 2 saat gecikir ve ceza $3 \times 2 = 6$'dır. Y ile X'in yerini değiştirirsek (Y-X-Z) işler 2., 5. ve 9. saatlerde biter; sadece X 1 saat gecikir ve ceza $2 \times 1 = 2$'dir. Bu takas cezayı 4 puan düşürür ($\Delta = -4$).

Bu problem tek makinede bile NP-zordur. 12 iş için $12! \approx 479$ milyon sıra vardır; Python bölümünde en iyi cezayı (23) alt küme dinamik programlamasıyla kesin olarak hesapladık. Komşuluk, **iki işin yerini değiştirmek** (takas) olsun; her sıranın $12 \times 11 / 2 = 66$ komşusu vardır.

Bu problemde ilginç bir zorluk var: zamanında biten işlerin kendi aralarında yer değiştirmesi çoğu zaman cezayı hiç değiştirmez. Yani arama uzayında çok sayıda **plato** vardır. Hill climbing bir platoya vardığında durur; Python deneyinde 30 rastgele başlangıcın sadece 9'unda en iyi sıraya ulaştı, diğerleri 27 ya da 29 cezalı yerel optimumlarda kaldı.

**Kısaca:** tek makinede ağırlıklı gecikme problemi NP-zordur; takas komşuluğunda çok sayıda plato ve yerel optimum vardır.

## Tabu search nasıl çalışır?

Her adımda:

1. Mevcut sıranın bütün komşularını (66 takas) değerlendir.
2. Tabu listesinde **olmayan** komşuların en iyisine geç; cezayı artırsa bile.
3. **Aspirasyon kriteri:** tabu listesindeki bir hamle, şimdiye kadar görülen en iyi sonuçtan daha iyisini veriyorsa yasağı kaldır. Yasak, aramayı tekrara düşmekten korumak içindir; yepyeni bir rekoru engellemesi anlamsızdır.
4. Yapılan hamlenin tersini **tabu süresi** (tenure) kadar tur boyunca yasakla.
5. En iyi bulunan çözümü sakla.

**Ne yasaklanır?** Bütün çözümleri hafızada tutmak pahalıdır; bu yüzden tabu listesi genellikle çözümleri değil, hamlelerin **özelliklerini** (attribute) tutar. Simülasyonda ve Python kodunda yasak şudur: X ile Y yer değiştirdiyse, X eski sırasına ve Y eski sırasına tabu süresi boyunca dönemez. Bu, hamlenin geri alınmasını engeller ama başka birçok hamleye izin verir. Daha kaba bir seçim (örneğin X'in hiç oynatılamaması) aramayı fazla kısıtlar; daha ince bir seçim (sadece aynı takasın yasaklanması) platolarda dönüp durmayı önleyemeyebilir. Doğru özelliği seçmek, tabu search'ün en önemli tasarım kararıdır.

**Tabu süresi.** Kısa süre döngülere izin verir, uzun süre çok fazla hamleyi yasaklar. Yaygın başlangıç değerleri 7 civarı ya da $\sqrt{n}$ gibi problemle büyüyen sayılardır; **reaktif tabu search** ise döngü fark ettiğinde süreyi kendisi uzatır, ilerleme olduğunda kısaltır. Simülasyonda ilginç bir sonuç görülüyor: bu problemde 10'dan uzun süreler daha iyi çalıştı, çünkü platolar geniş ve aramanın oradan çıkması için uzun süre "geri dönmeme" gerekiyor.

**Kısaca:** tabu search her adımda en iyi izinli komşuya geçer, hamlenin tersini bir süre yasaklar ve aspirasyon kriteriyle yeni rekorlara izin verir; neyin ve ne kadar süre yasaklandığı yöntemin başarısını belirler.

## Simülasyon: baskı sırası

<!-- sim -->

**Grafik nasıl okunur?** Üstteki çubuk baskı makinesinin zaman çizelgesidir (Gantt şeması): her renkli blok bir iş, genişliği baskı süresidir. Kırmızı çerçeveli işler gecikir; altlarındaki sayı kaç saat geciktikleridir. Tablo, bu adımda değerlendirilen en iyi altı takası, yeni cezayı, değişimi ($\Delta$) ve durumunu (serbest, tabu ya da aspirasyonla izinli) gösterir; yeşil satır seçilen hamledir. Altında tabu listesi var: "C → 5." C işinin kaç tur daha 5. sıraya dönemeyeceğini gösterir. Grafikte mavi çizgi şu anki ceza, yeşil çizgi en iyi bulunan, gri kesikli çizgi en iyi mümkün cezadır (23).

Her ayarı 30 farklı başlangıç sırasıyla 100'er adım çalıştırdık:

- **Hill climbing:** 30'un 12'si en iyi sıraya ulaştı; ortanca ceza 27.
- **Tabu süresi 0:** yine 12; yerel optimumda cezayı değiştirmeyen bir takas yapıyor, sonraki adımda aynı takası geri alıyor ve iki sıra arasında gidip geliyor (döngü).
- **Tabu süresi 3:** 30'un 13'ü; kısa süre platodan çıkmaya yetmiyor.
- **Tabu süresi 12 (varsayılan):** 30'un 27'si en iyiyi buldu.
- **Tabu süresi 20:** 30'un 30'u.
- **Aspirasyon kapalı (süre 12):** 30'un 26'sı; bu problemde aspirasyonun etkisi küçük.

**Kısaca:** tabu listesi, hill climbing'in takıldığı platolarda geri dönmeyi engelleyerek aramayı yeni sıralamalara iter; tabu süresinin probleme uygun seçilmesi sonucu belirler.

## Hafızanın diğer kullanımları

Yukarıdaki tabu listesi **kısa dönemli hafızadır**. Gelişmiş tabu search uygulamaları iki tür uzun dönemli hafıza da kullanır:

- **Yoğunlaştırma (intensification):** iyi çözümlerde sık görülen özellikleri (örneğin "J işi hep başta") kaydedip aramayı o bölgeye geri döndürmek.
- **Çeşitlendirme (diversification):** çok sık yapılan hamleleri cezalandırıp hiç denenmemiş özellikleri ödüllendirerek aramayı yeni bölgelere itmek; bunun için hangi özelliğin ne sıklıkla kullanıldığını tutan bir **frekans hafızası** kullanılır.

Glover ve Laguna'nın *Tabu Search* (1997) kitabı yöntemin asıl gücünün bu uyarlanabilir hafızada olduğunu vurgular. Daha basit tanıtımlar ise tabu search'ü sadece "tabu listeli hill climbing" olarak anlatır. İkisi arasındaki fark, uygulamada genellikle orta büyüklükteki problemlerde küçük, çok büyük ve zor problemlerde ise büyüktür.

**Kısaca:** kısa dönemli hafıza geri dönmeyi engeller; uzun dönemli hafıza iyi bölgelere geri dönmeyi (yoğunlaştırma) ya da yeni bölgelere gitmeyi (çeşitlendirme) sağlar.

## Akraba yöntemler: ILS, VNS ve GRASP

Tabu search ile aynı aileden, yerel aramayı daha akıllıca tekrarlamaya dayanan üç yöntem daha var:

**İteratif yerel arama (ILS, iterated local search).** Yerel optimuma tırman, çözümü biraz boz (birkaç rastgele takas, "tekme"), yeniden tırman; yeni yerel optimum eskisinden kötü değilse oraya geç. Rastgele yeniden başlatmadan farkı, her seferinde iyi bir bölgenin yakınından başlamasıdır. Lourenço, Martin ve Stützle'nin (2003) belirttiği gibi, uygulaması çok kolay ve şaşırtıcı derecede güçlüdür: Python deneyinde 30 başlangıcın 29'unda en iyi sıraya ulaştı.

**Değişken komşuluk araması (VNS, variable neighbourhood search).** Birden çok komşuluk tanımlanır (örneğin takas, bir işi başka yere taşıma, bir bloğu ters çevirme). Küçük komşulukta takılınca bir sonraki büyük komşuluğa geçilir; iyileşme bulununca tekrar en küçüğe dönülür. Bir komşuluğun yerel optimumu, başka bir komşuluğun yerel optimumu olmak zorunda değildir.

**GRASP (greedy randomized adaptive search procedure).** Her turda rastgeleleştirilmiş bir açgözlü yöntemle yeni bir başlangıç kur (her adımda en iyi değil, en iyi birkaç adaydan rastgele biri) ve onu yerel aramayla iyileştir. Açgözlü yöntemin kalitesini ve rastgeleliğin çeşitliliğini birleştirir.

**Kısaca:** ILS boz ve yeniden tırman, VNS komşuluğu değiştir, GRASP rastgeleleştirilmiş açgözlü başlangıçlardan tırman der; hepsi yerel aramayı tekrar tekrar ve akıllıca kullanır.

## Python ile

```python
import numpy as np, pandas as pd

# Matbaa: 12 iş, baskı süresi (saat), teslim saati, geciken her saat için ceza puanı
p = np.array([6, 1, 2, 2, 2, 6, 7, 5, 1, 1, 3, 4]); due = np.array([18, 18, 23, 22, 12, 25, 26, 30, 26, 14, 15, 23])
w = np.array([4, 3, 2, 1, 4, 4, 1, 1, 3, 2, 5, 3]); n = len(p)
def cost(seq):
    finish = np.cumsum(p[seq]); return int((w[seq] * np.maximum(0, finish - due[seq])).sum())

# 1) Kesin çözüm: alt küme dinamik programlaması (2^12 = 4.096 durum)
total = np.array([p[[j for j in range(n) if S >> j & 1]].sum() for S in range(1 << n)])
dp = np.zeros(1 << n, dtype=np.int64)
for S in range(1, 1 << n):                           # S kümesindeki işler başta bitmiş; sona hangisi konur?
    dp[S] = min(dp[S ^ (1 << j)] + w[j] * max(0, total[S] - due[j]) for j in range(n) if S >> j & 1)
opt = int(dp[-1]); print('best possible total penalty:', opt)

def neighbours(seq):                                  # 66 takas
    for i in range(n):
        for j in range(i + 1, n):
            s = seq.copy(); s[i], s[j] = s[j], s[i]; yield i, j, s

def hill_climb(seq):
    c = cost(seq)
    while True:
        i, j, s = min(neighbours(seq), key=lambda m: cost(m[2]))
        if cost(s) >= c: return seq, c
        seq, c = s, cost(s)

def tabu_search(seq, tenure=12, iters=100, aspiration=True):
    c = best = cost(seq); best_seq = seq.copy(); tabu = {}          # (iş, sıra) -> yasağın bittiği adım
    for it in range(1, iters + 1):
        moves = []
        for i, j, s in neighbours(seq):
            cs = cost(s); forbidden = tabu.get((seq[i], j), 0) >= it or tabu.get((seq[j], i), 0) >= it
            if not forbidden or (aspiration and cs < best): moves.append((cs, i, j, s))
        if not moves: continue
        cs, i, j, s = min(moves, key=lambda m: m[0])                # kötüleştirse bile en iyi izinli hamle
        tabu[(seq[i], i)] = tabu[(seq[j], j)] = it + tenure          # eski yerlerine dönmeleri yasak
        seq, c = s, cs
        if c < best: best, best_seq = c, seq.copy()
    return best_seq, best

def ils(seq, rng, rounds=20, kick=3):                 # iteratif yerel arama: tırman, biraz boz, yeniden tırman
    seq, c = hill_climb(seq); best = c
    for _ in range(rounds):
        s = seq.copy()
        for _ in range(kick):
            i, j = rng.choice(n, 2, replace=False); s[i], s[j] = s[j], s[i]
        s, cs = hill_climb(s)
        if cs <= c: seq, c = s, cs                    # kabul kuralı: daha kötü değilse yeni noktaya geç
        best = min(best, c)
    return best

rng = np.random.default_rng(0); starts = [rng.permutation(n) for _ in range(30)]
res = pd.DataFrame({'hill climbing': [hill_climb(s)[1] for s in starts],
                    'tabu, tenure 3': [tabu_search(s, tenure=3)[1] for s in starts],
                    'tabu, tenure 12': [tabu_search(s)[1] for s in starts],
                    'tabu, tenure 12, no aspiration': [tabu_search(s, aspiration=False)[1] for s in starts],
                    'iterated local search': [ils(s, np.random.default_rng(k)) for k, s in enumerate(starts)]})
pd.set_option('display.width', 120); pd.set_option('display.max_columns', 10)
summary = res.agg(['median', 'max']).T; summary['runs reaching the optimum (of 30)'] = (res == opt).sum()
print(summary)
seq, c = tabu_search(starts[0])
print('a best order:', ''.join('ABCDEFGHIJKL'[j] for j in seq), '| penalty', c)
```

Çıktı:

```
best possible total penalty: 23
                                median   max  runs reaching the optimum (of 30)
hill climbing                     27.0  29.0                                  9
tabu, tenure 3                    27.0  29.0                                  9
tabu, tenure 12                   23.0  29.0                                 24
tabu, tenure 12, no aspiration    23.0  29.0                                 24
iterated local search             23.0  27.0                                 29
a best order: JAKEBLCFIDHG | penalty 23
```

Kodun önemli noktaları: dinamik programlama, işlerin hangi kümesinin önce bittiğini bir bit dizisiyle (0 ile 4.095 arası bir sayı) tutar. Bir kümenin bitiş saati, içindeki işlerin süreleri toplamı olduğu için sonuncu işin cezası hemen hesaplanır; bu sayede 479 milyon sıra yerine 4.096 durum yeterli olur. Tabu sözlüğü (iş, sıra) çiftlerini ve yasağın biteceği adımı tutar. Tabloda tabu süresi 3 hill climbing'den farksızken, 12 ile 30 başlangıcın 24'ü en iyiyi buldu. Bu problemde en başarılı yöntem iteratif yerel arama oldu (29/30), çünkü her tekme platodan çıkmak için yeterince büyük bir sarsıntı yaratıyor. Simülasyondaki sayılar başlangıç sıraları farklı olduğu için biraz farklıdır ama aynı sıralamayı gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

**Arama aynı birkaç çözüm arasında dönüyor.** Tabu süresi çok kısa ya da yanlış özellik yasaklanıyor. *Çözüm:* süreyi uzatmak, hamlenin tersini engelleyen bir özellik seçmek, reaktif tabu search ile süreyi otomatik ayarlamak.

**Neredeyse her hamle yasak.** Süre çok uzun ya da yasak çok kaba. *Çözüm:* süreyi kısaltmak, daha ince bir özellik yasaklamak, aspirasyon kriterini açmak; hepsi yasaksa yasağı en kısa sürede bitecek hamleyi yapmak.

**Her adım çok yavaş.** Bütün komşuları değerlendirmek pahalı. *Çözüm:* $\Delta$'yı artımlı hesaplamak (bir takasta sadece iki iş arasındaki işlerin bitiş saati değişir), komşuluğu aday listesiyle daraltmak, komşuların bir rastgele örneğine bakmak.

**Platolarda uzun süre dolaşıyor.** *Çözüm:* amaç fonksiyonuna ikincil bir ölçüt eklemek (eşit cezalı sıralardan toplam bitiş süresi küçük olanı tercih etmek), çeşitlendirme hafızası, ILS gibi tekmeler.

**Sonuç başlangıca bağlı.** *Çözüm:* birden çok başlangıç, GRASP gibi kurucu bir başlangıç, sonuçların dağılımını raporlamak.

**Problem için kesin bir yöntem var.** Bu sayfadaki 12 işlik problemi dinamik programlama saniyeler içinde kesin çözdü. *Çözüm:* önce kesin yöntemleri ([tam sayılı programlama](#integer-programming), [dinamik programlama](#dynamic-programming), OR-Tools CP-SAT) denemek; sezgisel yöntemleri ölçek büyüyünce kullanmak.

**Kısaca:** tabu search'ün sorunları döngü, aşırı yasak, yavaş adımlar, platolar ve başlangıca bağımlılıktır; çareleri doğru tabu özelliği ve süresi, artımlı hesap, ikincil ölçütler ve çeşitlendirmedir.

## Kendini sına

<details><summary>1. İki iş var: P (4 saat, teslim 5. saat, ağırlık 1) ve R (2 saat, teslim 2. saat, ağırlık 4). P-R ve R-P sıralarının cezası nedir?</summary>

P-R: P 4. saatte biter (zamanında), R 6. saatte biter ve 4 saat gecikir: ceza $4 \times 4 = 16$. R-P: R 2. saatte biter (zamanında), P 6. saatte biter ve 1 saat gecikir: ceza $1 \times 1 = 1$.
</details>

<details><summary>2. Tabu search yerel optimumdayken neden kötüleştiren bir hamleyi kabul eder?</summary>

Çünkü durursa hill climbing'den farkı kalmaz. En iyi izinli komşuya geçerek yerel optimumdan uzaklaşır; tabu listesi de onun hemen aynı noktaya geri dönmesini engeller.
</details>

<details><summary>3. Tabu süresi 0 olursa ne olur?</summary>

Hiçbir hamle yasaklanmaz. Yerel optimumda algoritma en iyi komşuya gider, bir sonraki adımda o komşunun en iyi komşusu genellikle eski noktadır ve oraya döner: iki çözüm arasında sonsuza kadar gidip gelir (döngü).
</details>

<details><summary>4. Aspirasyon kriteri nedir ve neden gereklidir?</summary>

Tabu listesindeki bir hamle şimdiye kadarki en iyi sonuçtan daha iyisini veriyorsa yasağın kaldırılmasıdır. Yasak, geri dönüp aynı yerleri tekrar etmemek içindir; daha önce hiç görülmemiş kadar iyi bir çözüme giden hamle tekrar olamaz, bu yüzden yasaklamak anlamsızdır.
</details>

<details><summary>5. Tabu listesi neden çözümlerin kendisi yerine hamlelerin özelliklerini tutar?</summary>

Bütün ziyaret edilen çözümleri saklamak ve her komşuyu bu listede aramak bellek ve zaman açısından pahalıdır. Hamlenin bir özelliğini (örneğin "X işi 3. sıraya dönemez") tutmak hem ucuzdur hem de geri dönüşü engellemeye yeter. Bedeli, bazen hiç ziyaret edilmemiş iyi çözümlerin de yasaklanmasıdır; aspirasyon kriteri bunu kısmen telafi eder.
</details>

<details><summary>6. ILS ile rastgele yeniden başlatma arasındaki fark nedir?</summary>

Rastgele yeniden başlatma her seferinde tamamen rastgele bir noktadan başlar ve önceki tırmanışlardan hiçbir şey öğrenmez. ILS ise mevcut iyi çözümü biraz bozar ve oradan tırmanır; iyi bir bölgenin yakınında kalarak arar. Tekme çok küçükse aynı yerel optimuma döner, çok büyükse rastgele başlatmaya dönüşür.
</details>

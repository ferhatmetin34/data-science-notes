## Bu konu neden var?

Bir asansör firmasının teknisyeni bugün 40 binadaki asansörlerin bakımını yapacak. Hangi sırayla giderse en az yol yapar? Bu, ünlü **gezgin satıcı problemidir (TSP)**. $n$ durak için farklı tur sayısı $(n-1)!/2$'dir: 10 durakta 181.440 tur var ve bilgisayar hepsini anında dener. 20 durakta $6 \times 10^{16}$, 40 durakta $10^{46}$ tur vardır. Saniyede bir milyar tur deneyen bir bilgisayar 40 durağı bitirmek için evrenin yaşının $10^{19}$ katından fazla çalışmak zorunda kalır.

TSP, iş sıralama, ders programı hazırlama ve sırt çantası gibi problemler **NP-zor** problemler ailesindendir: bugün bilinen hiçbir algoritma bunların en iyi çözümünü her durumda makul bir sürede bulamaz. Bu problemler için üç yol vardır:

- **Kesin yöntemler** (dal-sınır, tam sayılı programlama, dinamik programlama): en iyiyi garanti eder ama büyük örneklerde çok uzun sürebilir ([tam sayılı programlama](#integer-programming)).
- **Yaklaşık algoritmalar:** sonucun en iyinin en fazla belli bir katı olduğunu kanıtlar. Örneğin bazı TSP türleri için "en fazla 1,5 kat uzun" garantisi veren Christofides algoritması.
- **Sezgisel (heuristic) yöntemler:** garanti vermez ama pratikte hızlı ve iyi çözümler bulur. Bu sayfanın ve bu bölümün konusu bunlardır.

"Sezgisel" kelimesi Yunanca *heuriskein*, yani "bulmak" kelimesinden gelir; Arşimet'in "Evreka!" (buldum) sözüyle aynı köktendir. Sezgisel yöntem, deneyimden gelen bir **kestirme kuraldır**: "her seferinde en yakın binaya git" gibi.

> **Gerçek hayatta:** kargo şirketlerinin günlük rota planlama yazılımları on binlerce teslimat noktası için her sabah birkaç dakika içinde rota üretmek zorundadır. Kesin bir çözüm beklemek mümkün değildir; bu yazılımlar açgözlü bir başlangıç rotası kurup onu yerel arama ve metasezgisel yöntemlerle iyileştirir. UPS'in ORION sistemi bu tür bir iyileştirmeyle yılda yaklaşık 100 milyon mil daha az yol yapıldığını açıklamıştır.

**Kısaca:** birçok önemli problemde olasılık sayısı astronomiktir ve en iyiyi garanti eden yöntemler çok yavaştır; sezgisel yöntemler garanti vermeden hızlı ve iyi çözümler bulur.

## Kurucu sezgiseller: açgözlü (greedy) yaklaşım

**Açgözlü algoritma**, bir çözümü parça parça kurar ve her adımda o anda en iyi görünen seçimi yapar; geri dönüp kararını değiştirmez. Günlük hayatta sürekli kullanırız:

**Para üstü vermek.** Kasiyer 68 kuruşu verirken önce en büyük madeni parayı verir: 50 + 10 + 5 + 1 + 1 + 1. Türk lirasının madeni paraları (1, 5, 10, 25, 50 kuruş) için açgözlü kural her zaman en az parayı verir. Ama paralar 1, 3 ve 4 birim olsaydı, 6 birimi açgözlü kural 4 + 1 + 1 (üç para) olarak verirdi; oysa 3 + 3 (iki para) daha iyidir. Açgözlü yöntemin bir problemde en iyiyi bulması, problemin özel bir yapısı olmasına bağlıdır.

**En yakın komşu (nearest neighbour) turu.** Teknisyen her seferinde henüz gitmediği en yakın binaya gider. Python bölümündeki 40 binalık örnekte bu kural 627,8 km'lik bir tur verdi. Rastgele dağılmış noktalarda bu kuralın en iyi turdan genellikle yaklaşık %25 uzun turlar ürettiği bilinir; bu örnekte bulduğumuz en iyi turdan %10 uzun. Neden kötüleşir? Sona doğru kalan binalar dağınıktır ve onlara ulaşmak için uzun dönüş yolları gerekir.

**Sırt çantası.** [Genetik algoritma](#genetic-algorithm) sayfasındaki yardım uçağında kilo başına önem puanı en yüksek malzemeden başlayan açgözlü kural 76 puanda kaldı; en iyi plan 81 puandı.

Açgözlü yöntemler hızlıdır ve çoğu zaman makul bir başlangıç çözümü verir. Bu yüzden genellikle bir sonraki adımın, yani yerel aramanın başlangıç noktası olarak kullanılırlar.

**Kısaca:** açgözlü yöntem her adımda o anki en iyi seçimi yapar; hızlıdır ama bazı problemlerde en iyiyi kaçırır ve çoğu zaman yerel aramanın başlangıç noktası olur.

## Yerel arama ve hill climbing

**Yerel arama**, elimizdeki bir çözümden başlayıp ona küçük değişiklikler yaparak iyileştirmektir. İki kavram belirleyicidir:

- **Komşuluk (neighbourhood):** bir çözüme küçük bir değişiklikle ulaşılabilen çözümler kümesi. Sırt çantasında "bir malzemeyi ekle ya da çıkar", TSP'de "iki kenarı çıkarıp yeniden bağla" (2-opt), haritada "yanındaki hücreye geç".
- **Hamle kuralı:** komşulardan hangisine geçileceği.

**Hill climbing (tepe tırmanma)** en basit kuraldır: daha iyi bir komşu varsa ona geç, yoksa dur. Sisli bir dağda, sadece ayağının altındaki eğime bakarak yukarı çıkmaya çalışan bir yürüyüşçü gibidir. İki çeşidi vardır:

- **En dik tırmanış (steepest ascent):** bütün komşulara bakıp en iyisine geçer.
- **İlk iyileşme (first improvement):** komşulara rastgele sırayla bakar ve ilk daha iyi olana geçer. Komşuluk büyükse her adımda daha az değerlendirme yapar.

(Minimizasyon problemlerinde aynı yönteme "en dik iniş" denir; mantık aynıdır.)

**2-opt ile bir hamle.** Dört nokta düşünelim: A(0, 0), B(4, 3), C(4, 0), D(0, 3). A → B → C → D → A turunda AB ve CD kenarları çaprazlanır: uzunluklar AB = 5, BC = 3, CD = 5, DA = 3, toplam 16 km. 2-opt hamlesi iki kenarı (AB ve CD) çıkarıp aradaki yolu ters çevirerek uçları çapraz bağlar: A → C → B → D → A. Yeni kenarlar AC = 4 ve BD = 4, tur 4 + 3 + 4 + 3 = 14 km. Değişim:

$$\Delta = d(A, C) + d(B, D) - d(A, B) - d(C, D) = 4 + 4 - 5 - 5 = -2$$

**Terimler:**
- $d(\cdot, \cdot)$: iki nokta arasındaki uzaklık.
- $\Delta$: hamlenin tur uzunluğunu ne kadar değiştirdiği; negatifse tur kısalır ve hamle bir iyileşmedir.

Kesişen kenarları çözen her 2-opt hamlesi turu kısaltır; bu yüzden 2-opt'tan sonra hiçbir tur kendini kesmez. Python bölümünde en yakın komşu turu (627,8 km), 6 adet 2-opt hamlesiyle 577,4 km'ye indi.

**Hill climbing nerede takılır?**

- **Yerel optimum:** hiçbir komşu daha iyi değildir ama başka yerde daha iyi bir çözüm vardır. 40 binalık örnekte 30 rastgele turdan başlayan 2-opt tırmanışlarının 30'u da farklı bir yerel optimumda durdu (569,4 ile 639,8 km arası).
- **Plato:** komşuların hepsi aynı değerdedir; algoritma hangi yöne gideceğini bilemez.
- **Sırt (ridge):** yukarı giden yol komşuluğun izin verdiği yönlerle hizalı değildir; her tek hamle aşağı gider ama iki hamlenin birleşimi yukarı çıkar.

**Kısaca:** hill climbing bir komşuluk içinde sürekli daha iyi komşuya geçer ve iyileşme kalmayınca durur; hızlıdır ama yerel optimumda, platoda ya da sırtta takılır.

## Simülasyon: en rüzgârlı tepe

<!-- sim -->

**Grafik nasıl okunur?** Harita 40×40 hücrelik bir bölgenin rüzgâr potansiyelini gösterir; sarı en yüksek, mor en düşük değerdir. Beyaz halkalar başlangıç noktaları, ince çizgiler tırmanış yollarıdır. Kırmızı dolu nokta haritanın en yüksek noktasına varan, turuncu dolu nokta bir yerel tepede duran tırmanışı gösterir. Kutucuklar: bulunan en iyi değer, en yüksek noktaya varan tırmanış sayısı, en yüksek tepenin **çekim havzası** (haritanın her hücresinden tırmanış yapılsaydı en yüksek noktaya varacakların payı), seçtiğin başlangıç sayısıyla en az birinin varma olasılığı, yerel tepe sayısı ve yapılan ölçüm sayısı.

Haritada 6 büyük tepe ve yamaçlarında küçük tümsekler var. Komşuluk yarıçapı 1 iken (sadece bitişik 8 hücreye bakılırken) haritada 23 yerel tepe vardır ve en yüksek tepenin çekim havzası %20,6'dır. Yarıçap 2 olunca küçük tümsekler yerel tepe olmaktan çıkar, sadece 6 gerçek tepe kalır ve havza %23,4'e çıkar. Bedeli şudur: yarıçap 1'de her adımda 8, yarıçap 2'de 24 ölçüm yapılır. Daha büyük bir komşuluk daha az yerel optimum, ama adım başına daha çok iş demektir.

**Kısaca:** yerel arama her zaman bir başlangıç noktasının çekim havzasında kalır; komşuluk büyüdükçe yerel optimumlar azalır ama her adım pahalılaşır.

## Yerel optimumdan kaçmak

Hill climbing'in zayıflığına karşı geliştirilen yöntemlerin hepsi şu soruya farklı bir cevaptır: "yerel bir tepeye takıldığımızda ne yapalım?"

**1. Rastgele yeniden başlatma (random restart).** Tırmanışı farklı rastgele noktalardan birçok kez tekrarla ve en iyisini al. Bir tırmanışın en iyi tepeye varma olasılığı $b$ ise, $k$ bağımsız başlangıçtan en az birinin varma olasılığı:

$$P(\text{en az biri varır}) = 1 - (1 - b)^k$$

**Terimler:**
- $b$: en iyi tepenin çekim havzasının payı, yani rastgele bir başlangıçtan oraya varma olasılığı.
- $k$: bağımsız başlangıç sayısı.
- $(1-b)^k$: $k$ başlangıcın hepsinin kaçırma olasılığı.

Simülasyonda $b = 0{,}206$ (yarıçap 1) iken 8 başlangıçla bu olasılık $1 - 0{,}794^8 = 0{,}84$'tür. %95 güven için $k \ge \ln(0{,}05)/\ln(0{,}794) \approx 13$ başlangıç gerekir. Basit ama güçlü bir yöntemdir ve paralel çalıştırılabilir; zayıf yanı, her başlangıcın önceki tırmanışlardan hiçbir şey öğrenmemesidir.

**2. Daha büyük ya da değişken komşuluk.** Simülasyonda gördüğümüz gibi. Değişken komşuluk araması (VNS), takıldığında daha büyük bir komşuluğa geçer ([tabu search](#tabu-search)).

**3. Kötü hamleleri bazen kabul etmek.** [Simulated annealing](#simulated-annealing), aşağı inen bir hamleyi bir olasılıkla kabul eder; bu olasılık zamanla azalır.

**4. Hafıza kullanmak.** Tabu araması, son ziyaret edilen çözümleri yasaklayarak geri dönmeyi engeller ve aramayı yeni bölgelere iter.

**5. Sarsmak ve yeniden tırmanmak.** İteratif yerel arama (ILS), yerel optimumu biraz bozup oradan yeniden tırmanır; tamamen rastgele bir yerden başlamaktan daha akıllıcadır, çünkü iyi bir bölgenin yakınında kalır.

**6. Popülasyon kullanmak.** [Genetik algoritma](#genetic-algorithm), [PSO](#pso) ve [karınca kolonisi](#ant-colony) aynı anda birçok noktayı taşır ve bilgi paylaşır.

Bunların hepsi aynı dengeyi farklı biçimlerde kurar: **keşif (exploration)**, yani bilinmeyen bölgelere gitmek, ve **sömürü (exploitation)**, yani bilinen iyi bölgenin etrafını iyice araştırmak. Hill climbing tamamen sömürü, rastgele arama tamamen keşiftir. **Metasezgisel (metaheuristic)** yöntemler, bu ikisini dengeleyen ve probleme özel sezgisellerin üzerine kurulan genel stratejilerdir.

**Kısaca:** yerel optimumdan kaçmanın altı temel yolu yeniden başlatma, büyük komşuluk, kötü hamleleri kabul, hafıza, sarsma ve popülasyondur; metasezgiseller bunları keşif ve sömürü dengesi içinde birleştirir.

## Bedava öğle yemeği yok

Wolpert ve Macready'nin (1997) **no free lunch** teoremi, olası bütün problemler üzerinden ortalama alındığında hiçbir arama algoritmasının (rastgele arama dahil) diğerinden daha iyi olmadığını söyler. Bu, sezgisellerin işe yaramadığı anlamına gelmez; gerçek problemler rastgele değildir ve yapıları vardır (yakın şehirler genellikle iyi turda da yan yanadır, iyi bir plan küçük bir değişiklikle de genellikle iyidir). Teoremin pratik mesajı şudur: bir yöntemin başarısı, problemin yapısını ne kadar kullandığına bağlıdır. "Her problemde en iyi" bir metasezgisel yoktur; yöntemi probleme göre seçmek ve [adil bir karşılaştırmayla](#metaheuristik-uygulama) denemek gerekir.

Kaynaklar arasında bir ton farkı da var. Russell ve Norvig'in *Artificial Intelligence: A Modern Approach* kitabı hill climbing'i "sisli havada hafızasını kaybetmiş biri olarak Everest'e tırmanmak" benzetmesiyle anlatır ve yöntemin zayıflıklarını öne çıkarır. Yöneylem araştırması kaynakları ise 2-opt gibi yerel arama yöntemlerinin pratikte en iyiye çok yakın sonuçlar verdiğini vurgular. İkisi de doğrudur: hill climbing'in kalitesi neredeyse tamamen komşuluk tanımına bağlıdır.

**Kısaca:** her probleme uyan en iyi arama yöntemi yoktur; yöntemin başarısı problemin yapısını ne kadar kullandığına, özellikle komşuluğun ne kadar iyi tanımlandığına bağlıdır.

## Python ile

```python
import numpy as np, pandas as pd, math, time

# 1) Kaç olası tur var? n şehirli simetrik gezgin satıcı: (n-1)!/2
for n in (5, 10, 20, 40):
    print(f'{n} sites: {math.factorial(n - 1) // 2:.3e} different tours')

# 2) Açgözlü bozuk para üstü: her zaman en büyük parayı ver
def greedy_change(amount, coins):
    out = []
    for c in sorted(coins, reverse=True):
        while amount >= c: amount -= c; out.append(c)
    return out
print('coins 1,5,10,25,50 for 68:', greedy_change(68, [1, 5, 10, 25, 50]))
print('coins 1,3,4 for 6:', greedy_change(6, [1, 3, 4]), '| best is [3, 3]')

# 3) 40 asansör bakım noktası: en yakın komşu + 2-opt tepe tırmanma + rastgele yeniden başlatma
rng = np.random.default_rng(7)
P = rng.uniform(0, 100, (40, 2))                                   # km cinsinden koordinatlar
D = np.linalg.norm(P[:, None] - P[None], axis=2)
length = lambda t: D[t, np.roll(t, -1)].sum()

def nearest_neighbour(start=0):
    left, t = set(range(len(P))) - {start}, [start]
    while left:
        nxt = min(left, key=lambda j: D[t[-1], j]); t.append(nxt); left.remove(nxt)
    return np.array(t)

def two_opt(t):                                                    # en dik iniş: en iyi 2-opt hamlesini yap, iyileşme bitince dur
    t, n, moves = t.copy(), len(t), 0
    while True:
        best, bi, bj = 0, None, None
        for i in range(n - 1):
            for j in range(i + 2, n if i else n - 1):
                a, b, c, d = t[i], t[i + 1], t[j], t[(j + 1) % n]
                delta = D[a, c] + D[b, d] - D[a, b] - D[c, d]       # iki kenarı çıkar, çaprazını tak
                if delta < best - 1e-12: best, bi, bj = delta, i, j
        if bi is None: return t, moves
        t[bi + 1:bj + 1] = t[bi + 1:bj + 1][::-1]; moves += 1

nn = nearest_neighbour()
opt_nn, m = two_opt(nn)
print(f'nearest neighbour: {length(nn):.1f} km | after 2-opt: {length(opt_nn):.1f} km ({m} moves)')
res = []
for s in range(30):
    t0 = np.random.default_rng(s).permutation(40)
    t, m = two_opt(t0); res.append((length(t0), length(t), m))
res = pd.DataFrame(res, columns=['random start', 'after 2-opt', 'moves'])
print(res.describe().loc[['mean', 'min', 'max']].round(1))
best = res['after 2-opt'].min()
print('distinct local optima among 30 climbs:', res['after 2-opt'].round(3).nunique(),
      '| climbs within 1% of the best one:', (res['after 2-opt'] <= best * 1.01).sum())
```

Çıktı:

```
5 sites: 1.200e+01 different tours
10 sites: 1.814e+05 different tours
20 sites: 6.082e+16 different tours
40 sites: 1.020e+46 different tours
coins 1,5,10,25,50 for 68: [50, 10, 5, 1, 1, 1]
coins 1,3,4 for 6: [4, 1, 1] | best is [3, 3]
nearest neighbour: 627.8 km | after 2-opt: 577.4 km (6 moves)
      random start  after 2-opt  moves
mean        2112.0        593.3   34.5
min         1860.3        569.4   29.0
max         2447.1        639.8   41.0
distinct local optima among 30 climbs: 30 | climbs within 1% of the best one: 5
```

Kodun önemli noktaları: `two_opt` fonksiyonu her turda bütün $(i, j)$ çiftleri için $\Delta$'yı sadece değişen iki kenar üzerinden hesaplar; tüm turu yeniden toplamaz. Bu, yerel aramayı hızlı yapan temel numaradır: 40 durakta bir hamlenin değerlendirmesi 4 sayı toplamaktır. Rastgele turlar ortalama 2.112 km iken 2-opt ortalama 35 hamlede onları yaklaşık 593 km'ye indiriyor. 30 tırmanış 30 farklı yerel optimumda durdu ve sadece 5'i en iyi bulunan turun %1 yakınındaydı. Bu yüzden yeniden başlatma ya da daha güçlü bir metasezgisel gerekir. En yakın komşu turundan başlayan tek bir 2-opt tırmanışının (577,4 km) rastgele başlangıçların ortalamasından (593,3 km) iyi olduğuna da dikkat et: iyi bir başlangıç noktası yerel aramaya yardım eder.

## Sık görülen sorunlar ve nasıl çözülür?

**Algoritma ilk yerel optimumda takılıyor.** *Çözüm:* rastgele yeniden başlatma, daha büyük komşuluk, ya da kötü hamleleri kabul eden bir metasezgisel (simulated annealing, tabu search).

**Her adım çok yavaş.** Her komşunun değerlendirilmesi çözümün tamamını yeniden hesaplıyor. *Çözüm:* değişimi artımlı hesaplamak (2-opt'ta sadece 4 kenar), ilk iyileşme kuralı, komşuluğu aday listelerle sınırlamak (TSP'de her şehrin sadece en yakın 10 komşusu).

**Platoda hareket edilemiyor.** Birçok komşu aynı değerde. *Çözüm:* eşit değerdeki hamlelere sınırlı sayıda izin vermek ya da amaç fonksiyonuna küçük bir ikincil ölçüt eklemek (örneğin eşit uzunlukta turlardan en kısa en uzun kenarı olanı tercih etmek).

**Açgözlü çözüm kötü.** Sona kalan seçimler zorunlu ve pahalı. *Çözüm:* açgözlü çözümü yerel aramanın sadece başlangıç noktası olarak kullanmak ya da daha akıllı bir kurucu (TSP'de en ucuz ekleme, Christofides) seçmek.

**Sonuç başlangıç noktasına çok bağlı.** *Çözüm:* birden çok başlangıç ve sonuçların dağılımını raporlamak (en iyi, ortanca, en kötü).

**Problem aslında kolay.** Bazı problemlerde açgözlü yöntem en iyiyi garanti eder (en kısa yol için Dijkstra, minimum yayılan ağaç için Kruskal) ya da kesin bir çözücü saniyeler içinde çalışır. *Çözüm:* sezgisele geçmeden önce problemin bilinen kesin bir yöntemi olup olmadığına bakmak.

**Kısaca:** yerel aramanın sorunları takılmak, yavaş değerlendirme, platolar, kötü başlangıçlar ve başlangıca bağımlılıktır; çoğunun çaresi yeniden başlatma, artımlı hesap ve iyi bir komşuluk tanımıdır.

## Kendini sına

<details><summary>1. 8 duraklı bir turda kaç farklı tur vardır (yön ve başlangıç farkı sayılmadan)?</summary>

$(8-1)!/2 = 5040/2 = 2520$.
</details>

<details><summary>2. Paralar 1, 6 ve 10 birim. Açgözlü kural 12 birimi nasıl verir? En iyi çözüm nedir?</summary>

Açgözlü: 10 + 1 + 1 (üç para). En iyi: 6 + 6 (iki para).
</details>

<details><summary>3. Bir 2-opt hamlesi uzunlukları 7 ve 9 olan iki kenarı çıkarıp yerine 6 ve 8 uzunluğunda iki kenar koyuyor. Δ nedir? Hamle yapılmalı mı?</summary>

$\Delta = 6 + 8 - 7 - 9 = -2$. Negatif olduğu için tur 2 birim kısalır; hill climbing bu hamleyi yapar.
</details>

<details><summary>4. Bir tırmanışın en iyi tepeye varma olasılığı 0,1. 20 rastgele başlangıçta en az birinin varma olasılığı nedir?</summary>

$1 - 0{,}9^{20} \approx 1 - 0{,}122 = 0{,}878$.
</details>

<details><summary>5. Komşuluğu büyütmek her zaman iyi midir?</summary>

Hayır. Büyük komşuluk yerel optimum sayısını azaltır ama her adımda daha çok çözüm değerlendirmek gerekir. Komşuluk bütün çözüm uzayını kapsarsa yerel arama, hepsini denemekle aynı şey olur. İyi bir komşuluk, küçük ama problemin yapısına uygun olandır.
</details>

<details><summary>6. Hill climbing ile rastgele arama arasındaki fark keşif ve sömürü açısından nedir?</summary>

Hill climbing tamamen sömürüdür: sadece bulunduğu yerin etrafına bakar ve hiç kötü hamle yapmaz. Rastgele arama tamamen keşiftir: önceki iyi çözümlerden hiç yararlanmaz. Metasezgiseller ikisinin arasında bir denge kurar.
</details>

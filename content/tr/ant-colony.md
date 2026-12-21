## Bu konu neden var?

Bir karınca yuvasından yiyeceğe giden iki yol olsun: biri kısa, biri uzun. Tek bir karınca hangisinin kısa olduğunu bilmez; ama birkaç dakika sonra karıncaların neredeyse hepsi kısa yolu kullanır. Bunu sağlayan şey **feromondur**: karıncalar yürürken yere koku bırakır ve yol seçerken daha çok kokan yolu tercih eder. Kısa yoldan giden karıncalar yiyeceğe daha çabuk varıp döner; o yolda birim zamanda daha çok karınca geçer, daha çok feromon birikir ve bu yol giderek daha çekici hale gelir. Koku zamanla buharlaştığı için kullanılmayan yolun izi silinir. Deneubourg ve arkadaşları (1990) bunu Arjantin karıncalarıyla yaptıkları "çift köprü" deneyinde gösterdi.

Marco Dorigo 1992'deki doktora tezinde bu mekanizmayı bir optimizasyon yöntemine çevirdi: **karınca kolonisi optimizasyonu (ACO)**. Sanal karıncalar bir graf üzerinde yol kurar, kısa yollara daha çok sanal feromon bırakır ve koloni, nesiller boyunca iyi yollarda "anlaşmaya" varır. ACO özellikle yol, rota ve sıralama problemleri için doğaldır: gezgin satıcı, araç rotalama, iş sıralama, ağ yönlendirme.

> **Gerçek hayatta:** telekomünikasyon ağlarında veri paketlerinin hangi yoldan gideceğini belirleyen AntNet gibi algoritmalar, ağdaki yoğunluğa göre feromon güncelleyerek trafiği sıkışmayan yollara kaydırır. Lojistik şirketlerinin araç rotalama yazılımlarının bir kısmı da ACO'yu yerel aramayla birlikte kullanır.

**Kısaca:** karınca kolonisi optimizasyonu, karıncaların feromonla en kısa yolu bulmasını taklit eder; iyi yollar daha çok feromon toplar, kötü yolların izi buharlaşır.

## Çift köprü: feromon nasıl öğrenir?

Önce en basit durumu sayılarla görelim. Yuvadan yiyeceğe kısa (1 birim) ve uzun (2 birim) iki yol var; başta ikisinde de 1 birim feromon var. Her turda 10 karınca yola çıkıyor ve her karınca bir yolu feromonla orantılı olasılıkla seçiyor. Tur bitince feromonun %30'u buharlaşıyor ve her karınca kullandığı yola $1/\text{uzunluk}$ kadar feromon bırakıyor (kısa yol için 1, uzun yol için 0,5).

- **Tur 1:** iki yolda feromon eşit, $P(\text{kısa}) = 0{,}5$; ortalama 5 karınca kısa, 5 karınca uzun yoldan gider. Sonra kısa yol: $0{,}7 \times 1 + 5 \times 1 = 5{,}7$; uzun yol: $0{,}7 \times 1 + 5 \times 0{,}5 = 3{,}2$.
- **Tur 2:** $P(\text{kısa}) = 5{,}7 / (5{,}7 + 3{,}2) = 0{,}64$; ortalama 6,4 karınca kısa yolu seçer. Sonra kısa yol: $0{,}7 \times 5{,}7 + 6{,}4 = 10{,}39$; uzun yol: $0{,}7 \times 3{,}2 + 3{,}6 \times 0{,}5 = 4{,}04$.
- **Tur 3:** $P(\text{kısa}) = 10{,}39/14{,}43 = 0{,}72$.

Karıncaların hiçbiri iki yolu karşılaştırmadı; tercih, feromonun bir **pozitif geri besleme** döngüsü kurmasıyla ortaya çıktı. Python bölümünde aynı deney 20 karıncayla rastgele çalıştırıldığında 10 turda kısa yolu seçme olasılığı 0,50'den 0,95'e çıktı. Buharlaşma da en az bunun kadar önemlidir: o olmasaydı ilk turlardaki tesadüfi tercihler sonsuza kadar iz bırakırdı ve koloni yanlış bir yola kilitlenebilirdi.

**Kısaca:** kısa yollar her turda daha çok feromon toplar, bu onları daha olası yapar ve döngü kendini besler; buharlaşma eski ve kötü izleri siler.

## Ant System: gezgin satıcı için ACO

Çift köprüyü bir şehir turuna genelleyelim. Her karınca depodan başlar ve henüz gitmediği bir konteyneri seçerek turunu kurar. Karınca $i$ noktasındayken $j$ noktasını seçme olasılığı:

$$p_{ij} = \frac{\tau_{ij}^{\,\alpha}\ \eta_{ij}^{\,\beta}}{\sum_{k \in \text{kalanlar}} \tau_{ik}^{\,\alpha}\ \eta_{ik}^{\,\beta}}$$

**Terimler:**
- $\tau_{ij}$: $i$ ile $j$ arasındaki yoldaki feromon miktarı; koloninin geçmiş deneyimi.
- $\eta_{ij} = 1/d_{ij}$: **sezgisel bilgi**; yakın noktalar daha çekicidir. Bu, açgözlü "en yakına git" kuralının yumuşak halidir.
- $\alpha$: feromona verilen önem; $\beta$: yakınlığa verilen önem.
- Payda: karıncanın henüz gitmediği tüm noktalar üzerinden toplam; olasılıkların toplamı 1 olsun diye.

Bütün karıncalar turlarını bitirince feromon güncellenir:

$$\tau_{ij} \leftarrow (1 - \rho)\,\tau_{ij} + \sum_{k} \Delta\tau_{ij}^{k}, \qquad \Delta\tau_{ij}^{k} = \begin{cases} 1/L_k & k. \text{ karınca } (i, j) \text{ yolunu kullandıysa} \\ 0 & \text{aksi halde} \end{cases}$$

**Terimler:**
- $\rho$: buharlaşma oranı (0 ile 1 arası); her turda feromonun bu kadarı kaybolur.
- $L_k$: $k$. karıncanın tur uzunluğu; kısa tur, yollarına daha çok feromon bırakır.

**Bir seçim, sayılarla.** Karınca A noktasında ve geriye üç aday kaldı. $\alpha = 1$, $\beta = 2$ olsun:

| Aday | Uzaklık $d$ | Feromon $\tau$ | $\tau^1 \cdot (1/d)^2$ | Olasılık |
|---|---|---|---|---|
| B | 2 km | 0,5 | $0{,}5 \times 0{,}25 = 0{,}125$ | 0,49 |
| C | 4 km | 1,6 | $1{,}6 \times 0{,}0625 = 0{,}100$ | 0,40 |
| D | 5 km | 0,7 | $0{,}7 \times 0{,}04 = 0{,}028$ | 0,11 |

Toplam ağırlık 0,253'tür. C, B'nin iki katı uzakta olduğu halde üç kat fazla feromon taşıdığı için neredeyse onunla yarışıyor: geçmiş karıncalar C'den geçen turların iyi olduğunu "öğretmiş". D hem uzak hem az feromonlu, seçilme olasılığı düşük ama sıfır değil; bu da keşfi korur.

**Kısaca:** her karınca turunu feromon ve yakınlığı birleştiren olasılıklarla kurar; tur bitince feromon buharlaşır ve kısa turlar yollarına daha çok feromon bırakır.

## Simülasyon: geri dönüşüm kamyonu

<!-- sim -->

**Grafik nasıl okunur?** Turuncu kare depo, beyaz noktalar 15 konteyner. Mor çizgilerin kalınlığı ve koyuluğu o yoldaki feromon miktarıdır (en güçlü yolun %6'sından zayıf olanlar gösterilmez). Yeşil kesikli çizgi o ana kadarki en iyi rotadır. "Bir seçim" ile tek bir karıncanın yolunu kurarken turuncu çizgi karıncanın yolunu, açık turuncu noktalar ziyaret ettiği konteynerleri, sayılar en olası üç adayın seçilme olasılığını gösterir. Grafikte yeşil çizgi en iyi rota, turuncu çizgi her turun en iyisi, mavi çizgi o turdaki karıncaların ortalaması ve gri kesikli çizgi mümkün olan en kısa rotadır (73,0 km; dinamik programlamayla kesin olarak hesaplandı).

Her ayarı 30 tohumla 100'er tur çalıştırdık:

- **Varsayılan (10 karınca, $\alpha = 1$, $\beta = 3$, $\rho = 0{,}3$):** 30 çalıştırmanın 25'i en kısa rotayı buldu, ortanca 7. turda.
- **$\beta = 0$ (mesafeyi görmezden gel):** hiçbiri bulamadı; ortanca en iyi rota 112 km. Feromon tek başına, başlangıçta hiçbir şey bilmediği için çok yavaş öğrenir.
- **$\alpha = 0$ (feromonu görmezden gel):** 30'dan 7'si; her tur birbirinden bağımsız, yakınlığa dayalı rastgele bir açgözlü aramaya döner ve koloni hiç öğrenmez.
- **$\alpha = 2$ (feromon çok güçlü):** 30'dan 9'u; koloni ortanca 2. turda bir rotaya kilitlenir ve oradan çıkamaz. Bu, ACO'daki **durgunluk (stagnation)**, yani erken yakınsamadır.
- **Buharlaşma $\rho = 0{,}02$:** 30'dan 29'u buldu ama 100. turda bile karıncaların ortalaması 83 km'ydi: eski izler yavaş silindiği için koloni dağınık kalıyor. **$\rho = 0{,}9$:** 30'dan 18'i; koloni neredeyse sadece son turu hatırlıyor ve hızla tek rotaya kilitleniyor.
- **Karınca sayısı:** 3 karıncayla 30'dan 6'sı, 25 karıncayla 30'un hepsi buldu.

Olası rota sayısı $15!/2 \approx 654$ milyardır; varsayılan koloni en kısa rotayı tipik olarak yaklaşık 70 rota kurduktan sonra buldu.

**Kısaca:** ACO'da feromon (α) ile yakınlık (β) arasındaki ve hatırlama ile unutma (ρ) arasındaki denge belirleyicidir; feromon çok baskın olursa koloni erken kilitlenir, yakınlık hiç kullanılmazsa çok yavaş öğrenir.

## ACO'nun gelişmiş sürümleri

İlk Ant System'in en büyük sorunu durgunluktur: birkaç yol çok güçlenince bütün karıncalar aynı turu kurar ve arama durur. Sonraki sürümler bunu farklı şekillerde çözer:

- **Elitist Ant System:** o ana kadarki en iyi tura her turda ekstra feromon eklenir. Daha hızlı yakınsar, ama durgunluk riskini de artırır. Simülasyondaki "o ana kadarki en iyi rota ekstra" seçeneği budur.
- **Ant Colony System (ACS, Dorigo ve Gambardella, 1997):** karıncalar bir olasılıkla doğrudan en iyi adayı seçer (sömürü); bir yoldan geçen karınca o yolun feromonunu biraz azaltır, böylece sonraki karıncalar farklı yollar dener (keşif); feromonu sadece en iyi karınca bırakır.
- **MAX-MIN Ant System (MMAS, Stützle ve Hoos, 2000):** feromonu sadece en iyi karınca bırakır ve feromon değerleri bir alt ve bir üst sınır arasında tutulur. Alt sınır sayesinde hiçbir yolun olasılığı sıfıra inmez; üst sınır sayesinde hiçbir yol mutlak hakimiyet kuramaz. Durgunluğa karşı en etkili sürümlerden biridir.
- **Yerel arama ile birleştirmek:** pratikte en iyi ACO sonuçları, her karıncanın turu [2-opt](#heuristik-temel) gibi bir yerel aramayla iyileştirildiğinde elde edilir. Dorigo ve Stützle'nin kitabı (Ant Colony Optimization, 2004) da bunu vurgular: ACO iyi bir başlangıç noktaları üreteci, yerel arama da iyi bir cilalayıcıdır.

Kaynaklar arasında bir ton farkı da var: ACO'yu tanıtan metinler çoğu zaman doğadan esinlenmeyi ön plana çıkarır. Yöneylem araştırması tarafı ise büyük TSP örneklerinde özel algoritmaların (Lin-Kernighan sezgiseli, Concorde gibi kesin çözücüler) ACO'dan genellikle daha iyi olduğunu hatırlatır. ACO'nun asıl gücü, problemi graf üzerinde yol kurmak olarak ifade edebildiğimiz ve kısıtların karmaşık olduğu durumlarda (zaman pencereli araç rotalama, sıralı iş planlama) esnekliğidir.

**Kısaca:** ACS ve MMAS gibi sürümler feromonu sınırlayarak ve sadece iyi karıncalara güncelleme yaptırarak durgunluğu azaltır; en iyi sonuçlar ACO'nun yerel aramayla birleştirilmesinden gelir.

## Python ile

```python
import numpy as np, pandas as pd, itertools

# 1) Çift köprü deneyi: yuvadan yiyeceğe kısa (1 birim) ve uzun (2 birim) iki yol
tau = np.array([1.0, 1.0]); length = np.array([1.0, 2.0]); rng = np.random.default_rng(0); rows = []
for it in range(1, 11):
    p = tau / tau.sum()                                        # α = 1: olasılık feromonla orantılı
    choice = rng.random(20) < p[1]                             # 20 karınca; True = uzun yol
    tau *= 1 - 0.3                                             # %30 buharlaşma
    tau += np.bincount(choice.astype(int), minlength=2) / length   # her karınca 1/uzunluk bırakır
    rows.append([it, round(p[0], 3), int((~choice).sum())])
print(pd.DataFrame(rows, columns=['iteration', 'P(short path)', 'ants on short path']).to_string(index=False))

# 2) Geri dönüşüm kamyonu: depo + 15 konteyner, km
P = np.array([[10, 10], [15.8, 15.9], [10.3, 5.9], [1.5, 7.8], [8.3, 1.4], [1.4, 19.5], [12.9, 5], [8.8, 19], [13.4, 1.7],
              [17.2, 1.7], [13.4, 17], [4.8, 17.5], [4.4, 6.7], [15.8, 6.5], [3.3, 13.8], [9, 15.7]])
n = len(P); D = np.linalg.norm(P[:, None] - P[None], axis=2); np.fill_diagonal(D, np.inf)
tour_len = lambda t: sum(D[t[i], t[(i + 1) % n]] for i in range(n))

def held_karp():                                               # kesin en kısa tur: dinamik programlama, O(2^n n^2)
    dp = {(1, 0): 0.0}
    for size in range(2, n + 1):
        for sub in itertools.combinations(range(1, n), size - 1):
            S = 1 | sum(1 << k for k in sub)
            for j in sub:
                prev = S ^ (1 << j)
                dp[(S, j)] = min(dp[(prev, k)] + D[k, j] for k in ([0] if prev == 1 else sub) if k != j and (prev, k) in dp)
    full = (1 << n) - 1
    return min(dp[(full, j)] + D[j, 0] for j in range(1, n))

def ant_system(m=10, alpha=1, beta=3, rho=0.3, iters=100, seed=0):
    rng = np.random.default_rng(seed); tau = np.full((n, n), 1 / (n * 80)); eta = 1 / D; best = np.inf
    for it in range(iters):
        tours = []
        for _ in range(m):
            t = [0]; left = np.ones(n, bool); left[0] = False
            while left.any():
                w = (tau[t[-1]] ** alpha) * (eta[t[-1]] ** beta) * left
                t.append(rng.choice(n, p=w / w.sum())); left[t[-1]] = False
            tours.append(t)
        L = np.array([tour_len(t) for t in tours])
        tau *= 1 - rho                                         # buharlaşma
        for t, l in zip(tours, L):                             # her karınca 1/L kadar feromon bırakır
            for a, b in zip(t, t[1:] + t[:1]): tau[a, b] += 1 / l; tau[b, a] += 1 / l
        best = min(best, L.min())
    return best

opt = held_karp(); print(f'shortest possible tour (Held-Karp): {opt:.2f} km')
settings = {'default (m=10, α=1, β=3, ρ=0.3)': {}, 'β=0 (ignore distance)': {'beta': 0}, 'α=0 (ignore pheromone)': {'alpha': 0},
            'α=2 (pheromone too strong)': {'alpha': 2}, 'ρ=0.9 (fast evaporation)': {'rho': 0.9}, '25 ants': {'m': 25}}
rows = []
for name, kw in settings.items():
    r = np.array([ant_system(seed=s, **kw) for s in range(20)])
    rows.append([name, np.median(r).round(2), r.max().round(2), int((r < opt + 0.01).sum())])
print(pd.DataFrame(rows, columns=['setting', 'median best', 'worst', 'runs finding the optimum (of 20)']).to_string(index=False))
```

Çıktı:

```
 iteration  P(short path)  ants on short path
         1          0.500                  12
         2          0.730                  17
         3          0.844                  16
         4          0.864                  18
         5          0.898                  19
         6          0.927                  15
         7          0.904                  20
         8          0.937                  17
         9          0.932                  20
        10          0.954                  19
shortest possible tour (Held-Karp): 73.01 km
                        setting  median best  worst  runs finding the optimum (of 20)
default (m=10, α=1, β=3, ρ=0.3)        73.01  73.01                                20
          β=0 (ignore distance)       115.01 124.28                                 0
         α=0 (ignore pheromone)        75.62  79.96                                 1
     α=2 (pheromone too strong)        73.01  82.54                                13
       ρ=0.9 (fast evaporation)        73.01  77.82                                16
                        25 ants        73.01  73.01                                20
```

Kodun önemli noktaları: çift köprü bölümü, beklenen değerlerle elle hesapladığımız sürecin rastgele karıncalarla nasıl göründüğünü gösterir; karınca sayıları turdan tura dalgalanır ama olasılık giderek kısa yola kayar. Held-Karp fonksiyonu en kısa turu kesin olarak hesaplar (16 nokta için birkaç saniye; nokta sayısı arttıkça süre üstel büyür, 30 noktada artık mümkün değildir). `ant_system` simülasyondaki algoritmanın aynısıdır. Tablo, simülasyondaki dersleri 20 tohumla tekrarlar: $\beta = 0$ ile koloni hiç öğrenemez (ortanca 115 km), $\alpha = 0$ ile her tur bağımsız bir açgözlü aramaya döner, $\alpha = 2$ ile bazı çalıştırmalar erken kilitlenir (en kötüsü 82,5 km).

## Sık görülen sorunlar ve nasıl çözülür?

**Durgunluk: bütün karıncalar aynı rotayı kuruyor.** *Çözüm:* $\alpha$'yı düşürmek, buharlaşmayı ayarlamak, MMAS gibi feromon sınırları koymak, durgunluk görülünce feromonu sıfırlayıp yeniden başlamak.

**Koloni çok yavaş öğreniyor.** Sezgisel bilgi yok ya da zayıf ($\beta$ küçük), ya da buharlaşma çok düşük. *Çözüm:* $\beta$'yı 2-5 arasına çıkarmak, $\rho$'yu artırmak, elitist güncelleme.

**Her tur çok yavaş.** $n$ nokta ve $m$ karıncada bir tur $O(m\,n^2)$ işlem ister. *Çözüm:* aday listeleri (her noktanın sadece en yakın 10-20 komşusu arasından seçim), daha az karınca, paralel hesaplama.

**Sonuçlar iyi ama en iyiye yakın değil.** *Çözüm:* her karıncanın turuna 2-opt gibi bir yerel arama eklemek; bu genellikle sonucu belirgin şekilde iyileştirir.

**Feromonun başlangıç değeri sonuçları etkiliyor.** Çok büyük başlangıç değeri ilk turlardaki bilgiyi bastırır, çok küçüğü ilk tesadüfi turları fazla önemli yapar. *Çözüm:* yaygın bir seçim $\tau_0 = 1/(n \cdot L_{nn})$'dir, burada $L_{nn}$ en yakın komşu turunun uzunluğudur.

**Problem bir graf üzerinde yol değil.** ACO'nun doğal alanı yol ve sıralama problemleridir. *Çözüm:* sürekli problemler için [PSO](#pso) ya da diferansiyel evrim; ikili seçimler için [genetik algoritma](#genetic-algorithm) genellikle daha uygundur.

**Kısaca:** ACO'nun başlıca sorunları durgunluk, yavaş öğrenme ve hesap maliyetidir; feromon sınırları, sezgisel bilgi, aday listeleri ve yerel arama temel çarelerdir.

## Kendini sına

<details><summary>1. Bir yolda 4 birim feromon var ve buharlaşma oranı 0,25. Bu turda o yoldan uzunlukları 10 ve 20 olan iki tur geçti. Yeni feromon ne olur (Ant System)?</summary>

$0{,}75 \times 4 + 1/10 + 1/20 = 3 + 0{,}1 + 0{,}05 = 3{,}15$.
</details>

<details><summary>2. α = 1, β = 1. İki aday var: X 2 km uzakta ve feromonu 1, Y 4 km uzakta ve feromonu 3. Seçilme olasılıkları nedir?</summary>

X: $1 \times 1/2 = 0{,}5$; Y: $3 \times 1/4 = 0{,}75$. Toplam 1,25; X'in olasılığı 0,4, Y'ninki 0,6. Y iki kat uzak olduğu halde üç kat feromonu sayesinde daha olası.
</details>

<details><summary>3. Buharlaşma hiç olmasaydı (ρ = 0) ne olurdu?</summary>

Feromon hiç azalmaz, sürekli birikir. İlk turlardaki tesadüfi ve kötü turların izleri sonsuza kadar kalır; olasılıklar zamanla birbirine yaklaşmaz ve koloni hem yavaş öğrenir hem de ilk güçlenen yollara kilitlenebilir. Ayrıca feromon değerleri sınırsız büyür.
</details>

<details><summary>4. MAX-MIN Ant System'deki feromon alt sınırı neden önemlidir?</summary>

Alt sınır sayesinde hiçbir yolun feromonu, dolayısıyla seçilme olasılığı sıfıra inmez. Böylece koloni bir rotaya kilitlense bile karıncalar arada bir başka yolları denemeye devam eder; bu, durgunluğa karşı bir güvencedir.
</details>

<details><summary>5. ACO hangi tür problemlere doğal olarak uyar, hangilerine uymaz?</summary>

Bir graf üzerinde adım adım yol ya da sıralama kurmak olarak ifade edilebilen problemlere uyar: gezgin satıcı, araç rotalama, iş sıralama, ağ yönlendirme. Sürekli parametre optimizasyonuna doğal olarak uymaz; orada PSO ya da diferansiyel evrim daha uygundur.
</details>

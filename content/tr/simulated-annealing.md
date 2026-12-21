## Bu konu neden var?

[Sezgisel aramanın temelleri](#heuristik-temel) sayfasında hill climbing'in en büyük zayıflığını gördük: ilk yerel tepede takılır, çünkü hiçbir zaman kötü bir hamle yapmaz. Ama bazen daha yüksek bir tepeye çıkmak için önce biraz aşağı inmek gerekir. **Simulated annealing (SA, benzetilmiş tavlama)** bu fikri ölçülü bir şekilde uygular: kötü hamleleri de kabul eder, ama giderek azalan bir olasılıkla.

İsim metalurjiden gelir. Bir demirci çeliği yüksek sıcaklığa kadar ısıtıp yavaş yavaş soğuttuğunda (tavlama), atomlar sıcakken serbestçe hareket eder ve soğudukça en düzenli, en düşük enerjili kristal yapıya yerleşir. Metal hızla soğutulursa (su verme) atomlar bulundukları düzensiz yerlerde donar ve metal kırılgan olur. SA'da "enerji" amaç fonksiyonudur (rota uzunluğu), "sıcaklık" ise kötü hamlelere ne kadar tolerans gösterildiğidir. Yüksek sıcaklıkta algoritma haritada serbestçe dolaşır, düşük sıcaklıkta sadece iyileştirme yapan bir hill climbing'e dönüşür.

> **Gerçek hayatta:** SA'yı 1983'te Kirkpatrick, Gelatt ve Vecchi IBM'de bilgisayar çiplerinin yerleşim problemini çözmek için önerdi: binlerce devre elemanını çipe, aralarındaki kablo uzunluğu en kısa olacak şekilde yerleştirmek. Bugün de çip tasarım yazılımlarında, uçuş ekibi çizelgelemesinde ve okul ders programı hazırlamada kullanılır.

**Kısaca:** simulated annealing, hill climbing'e "bazen kötü hamleyi de kabul et, ama bunu zamanla azalt" kuralını ekler ve böylece yerel optimumlardan kaçabilir.

## Kabul kuralı: Metropolis kriteri

Mevcut çözümden bir komşu çözüm öneririz ve amaç fonksiyonundaki değişime $\Delta$ deriz (minimizasyonda $\Delta > 0$ kötüleşme demektir). Kural:

$$P(\text{kabul}) = \begin{cases} 1 & \Delta \le 0 \\ e^{-\Delta / T} & \Delta > 0 \end{cases}$$

**Terimler:**
- $\Delta$: önerilen hamlenin amaç fonksiyonunu ne kadar değiştirdiği; fırın örneğinde rotanın kaç km uzadığı ya da kısaldığı.
- $T$: sıcaklık; $\Delta$ ile aynı birimde ölçülür (burada km). Büyükse kötü hamleler sık, küçükse nadiren kabul edilir.
- $e^{-\Delta/T}$: kötü bir hamlenin kabul olasılığı. Uygulamada 0 ile 1 arasında rastgele bir $u$ sayısı çekilir ve $u < e^{-\Delta/T}$ ise hamle kabul edilir.

Bu kural, 1953'te Metropolis ve arkadaşlarının fizik simülasyonları için önerdiği kuraldır ve [MCMC](#bayesian-ml) yöntemlerinin de temelidir. Murphy (Machine Learning: A Probabilistic Perspective, 24.6.1. bölüm) bu bağlantıyı şöyle kurar: SA aslında $p(x) \propto e^{-f(x)/T}$ Boltzmann dağılımından örnek çeken bir Metropolis-Hastings algoritmasıdır; $T$ sıfıra yaklaştıkça bu dağılım tüm olasılığı en düşük $f$ değerine yığar.

**Sayılarla.** Rotayı uzatan bir hamle, farklı sıcaklıklarda hangi olasılıkla kabul edilir?

| Sıcaklık | $\Delta$ = 0,5 km | $\Delta$ = 2 km | $\Delta$ = 5 km |
|---|---|---|---|
| $T = 4$ | 0,88 | 0,61 | 0,29 |
| $T = 1$ | 0,61 | 0,14 | 0,007 |
| $T = 0{,}25$ | 0,14 | 0,0003 | ≈ 0 |

İki şey görülüyor. Birincisi, aynı sıcaklıkta **küçük kötüleşmeler büyüklerden çok daha kolay kabul edilir**: $T = 1$'de yarım km'lik bir uzama %61, 5 km'lik bir uzama %0,7 olasılıkla kabul edilir. İkincisi, sıcaklık düştükçe tüm kötü hamleler nadirleşir: $T = 0{,}25$'te 2 km'lik bir uzama binde birden az kabul edilir. $T = 0$ olduğunda hiçbir kötü hamle kabul edilmez ve SA tam olarak hill climbing olur.

**Kısaca:** iyileştiren hamle her zaman, kötüleştiren hamle $e^{-\Delta/T}$ olasılıkla kabul edilir; küçük kötüleşmeler ve yüksek sıcaklık kabulü kolaylaştırır.

## Soğuma planı

Algoritmanın ikinci bileşeni, sıcaklığın nasıl düşeceğidir:

- **Geometrik soğuma** (en yaygın): her $M$ hamlede bir $T \leftarrow \alpha \cdot T$, tipik olarak $\alpha$ 0,8 ile 0,99 arası. Simülasyonda $M = 100$ ve varsayılan $\alpha = 0{,}99$: 30.000 hamle sonunda sıcaklık $4 \times 0{,}99^{300} \approx 0{,}2$'ye iner.
- **Doğrusal soğuma:** $T_k = T_0 (1 - k/K)$; belli bir hamle bütçesinde sıfıra ulaşır.
- **Logaritmik soğuma:** $T_k = c / \ln(1 + k)$. Geman ve Geman (1984), bu kadar yavaş soğutulursa SA'nın en iyi çözümü bulma olasılığının 1'e gittiğini kanıtladı. Ama bu soğuma o kadar yavaştır ki pratikte kullanılamaz.

Burada kaynaklar arasındaki bir farkı not etmek gerekir. SA'yı tanıtan bazı metinler "SA global optimumu bulur" der ve bu logaritmik soğuma teoremine dayanır. Murphy ise soğuma planının belirlenmesinin zor olduğunu ve bunun SA'nın başlıca zayıflığı olduğunu vurgular; 11.3.2. bölümde de bu tür "global optimum" iddialarının ancak sonsuz yavaş soğutma gibi gerçek dışı varsayımlarla geçerli olduğunu hatırlatır. Pratikteki durum ikincisine yakındır: SA iyi çözümler bulur ama hiçbir garanti vermez.

**Başlangıç sıcaklığı nasıl seçilir?** Yaygın bir kural, başlangıçta kötü hamlelerin yaklaşık %80'inin kabul edileceği sıcaklığı seçmektir: $T_0 = -\bar\Delta_+ / \ln(0{,}8)$, burada $\bar\Delta_+$ rastgele önerilen kötü hamlelerin ortalama büyüklüğüdür. Fırın örneğinde rastgele bir rotadaki kötü 2-opt hamleleri ortalama 5,9 km'dir ve bu kural $T_0 \approx 26$ verir. Ama 30.000 hamlelik bütçemizde $T_0 = 20$ ile başlamak sonucu kötüleştirdi (30 tohumda ortanca 102,9 km). Çünkü hamlelerin büyük kısmı rotayı rastgele karıştırmakla geçti. $T_0 = 4$ ile ortanca 98,0 km oldu. "Tamamen erit" kuralı bütçe bol olduğunda uygundur; bütçe sınırlıysa daha düşük bir başlangıç ve daha yavaş soğuma daha iyi sonuç verebilir.

**Kısaca:** sıcaklık genellikle geometrik olarak düşürülür; çok hızlı soğutmak hill climbing'e, çok yüksek başlamak boşa harcanan hamlelere yol açar ve en iyi ayar hamle bütçesine bağlıdır.

## Simülasyon: fırın minibüsü

<!-- sim -->

**Grafik nasıl okunur?** Haritada turuncu kare fırın, beyaz noktalar 29 market, mavi çizgi şu anki rotadır. "Bir hamle" ile ilerlerken önerilen 2-opt hamlesi gösterilir: kabul edilen hamlede yeşil çizgiler yeni, kırmızı kesikli çizgiler çıkarılan kenarlardır; reddedilen hamlede mavi kalın çizgiler yerinde kalan kenarlar, kırmızı kesikli çizgiler önerilen ama yapılmayan kenarlardır. Alttaki metin $\Delta$'yı, kabul olasılığını ve çekilen rastgele sayıyı gösterir. Üstteki grafikte mavi çizgi şu anki rota uzunluğu, yeşil çizgi o ana kadarki en iyi, gri kesikli çizgi OR-Tools ile bulunan en iyi rotadır (95,8 km). Alttaki grafik sıcaklığın düşüşünü gösterir.

Her ayarı 30 farklı tohumla 30.000'er hamle çalıştırdık:

- **Varsayılan ($T_0 = 4$, $\alpha = 0{,}99$, geometrik):** en iyi rotanın ortancası 98,0 km; 30 çalıştırmanın 7'si 95,8 km'yi buldu.
- **Hill climbing ($T_0 = 0$):** ortanca 103,8 km; 30'dan 1'i buldu. Rastgele bir 2-opt yerel optimumunda takılıyor.
- **Hızlı soğuma ($\alpha = 0{,}95$):** ortanca 100,5 km. Sıcaklık o kadar hızlı düşüyor ki algoritma kısa sürede hill climbing'e dönüşüyor.
- **Sabit ve yüksek sıcaklık ($T = 20$):** ortanca 195 km. Kötü hamleler hep kabul edildiği için rota hiç düzelmiyor; bu rastgele aramaya yakın bir davranış.
- **Sabit ve düşük sıcaklık ($T = 1$):** ortanca 97,7 km ve 30'dan 10'u en iyiyi buldu. Bu, varsayılandan bile iyi.

Son sonuç ilginçtir: algoritma o ana kadarki en iyi rotayı hep sakladığı için, uygun bir sabit düşük sıcaklık da iyi çalışabilir. Bu durumda yöntem bir "soğutma" algoritmasından çok, iyi çözümlerin etrafında dolaşan bir Metropolis örnekleyicisi gibi davranır. Literatürde de sabit sıcaklıklı SA'nın birçok problemde soğumalı versiyon kadar iyi olduğunu bildiren çalışmalar vardır. Ama doğru sabit sıcaklığı bulmak, iyi bir soğuma planı bulmak kadar zordur.

**Kısaca:** SA, kötü hamleleri ölçülü kabul ederek hill climbing'in takıldığı yerel optimumdan çıkar; çok hızlı soğuma ya da çok yüksek sabit sıcaklık bu avantajı yok eder.

## SA'yı tasarlamak: dört karar

Bir SA uygulaması dört karardan oluşur ve her biri probleme göre seçilir:

1. **Çözüm gösterimi ve komşuluk.** Hill climbing'deki gibi: TSP'de 2-opt ya da bir durağı başka yere taşıma (or-opt), ders programında bir dersi başka bir saate kaydırma. Komşuluk küçük ve $\Delta$ hızlı hesaplanabilir olmalı.
2. **Başlangıç sıcaklığı $T_0$.** Yukarıdaki kabul oranı kuralı ya da birkaç deneme.
3. **Soğuma planı ve her sıcaklıktaki hamle sayısı.** Problem büyüdükçe her sıcaklıkta daha çok hamle gerekir; yaygın bir seçim, komşuluk büyüklüğüyle orantılı bir sayıdır.
4. **Durma ölçütü.** Sıcaklığın belli bir eşiğin altına inmesi, belli sayıda hamle boyunca iyileşme olmaması ya da zaman bütçesinin dolması. Sonuç olarak her zaman **bulunan en iyi çözüm** döndürülür, son çözüm değil.

**Yeniden ısıtma (reheating).** Uzun süre iyileşme olmazsa sıcaklığı yeniden yükseltmek; iteratif yerel aramaya ([tabu search](#tabu-search) sayfası) benzer bir fikirdir.

**Kısaca:** SA'yı uygulamak için komşuluk, başlangıç sıcaklığı, soğuma planı ve durma ölçütü seçilir; sonuç her zaman bulunan en iyi çözümdür.

## SA, hill climbing ve diğerleri

| Yöntem | Kötü hamle | Hafıza | Aynı anda kaç çözüm |
|---|---|---|---|
| Hill climbing | Hiç | Yok | 1 |
| Simulated annealing | Olasılıkla, giderek azalarak | Yok (sadece en iyi) | 1 |
| [Tabu search](#tabu-search) | En iyi izinli komşu kötü olsa da | Son hamleler yasak | 1 |
| [Genetik algoritma](#genetic-algorithm) | Seçim ve mutasyonla dolaylı | Popülasyon | Çok |

SA tek bir çözümle çalıştığı için belleği az kullanır ve uygulaması çok kısadır (Python bölümündeki fonksiyon yaklaşık 15 satır). Zayıf yanları, parametre ayarının hassas olması ve çok sayıda hamle gerektirmesidir. Güçlü kesin çözücülerin bulunduğu problemlerde (TSP ve araç rotalama için OR-Tools gibi) bu çözücüler genellikle daha iyi sonucu daha kısa sürede verir: Python bölümünde OR-Tools'un yönlendirilmiş yerel araması 10 saniyede 95,83 km'yi buldu.

Sürekli problemler için SciPy'ın `dual_annealing` fonksiyonu, SA'yı yerel bir optimizasyon yöntemiyle birleştirir; 5 boyutlu Rastrigin fonksiyonunda 10 tohumun 10'unda en iyi değeri (0) buldu.

**Kısaca:** SA tek çözümle çalışan, kısa ve esnek bir metasezgiseldir; parametreleri hassastır ve iyi bir özel çözücü varsa genellikle ondan yavaştır.

## Python ile

```python
import numpy as np, pandas as pd, math
from ortools.constraint_solver import pywrapcp, routing_enums_pb2
from scipy.optimize import dual_annealing, minimize

# Fırın (0. nokta) ve 29 market, km cinsinden koordinatlar
P = np.array([[10, 10], [15.3, 12], [14, 2.2], [12.5, 19.1], [8.5, 2.6], [18.7, 13.3], [4.2, 13.3], [19.4, 4.5], [16.7, 13.8], [4.7, 4],
              [18.6, 7], [8.9, 13], [8.9, 0.5], [5.4, 9.5], [15.4, 4.1], [14.3, 10], [11, 7.8], [12.7, 5.7], [0.8, 4.2], [12.5, 0.7],
              [18, 0.8], [0.7, 2.3], [6.9, 17.3], [11.2, 13.1], [8.5, 5.4], [14.9, 17.5], [15.5, 0.8], [13.6, 12.7], [19.2, 8.7], [18, 15.2]])
n = len(P); D = np.linalg.norm(P[:, None] - P[None], axis=2)
length = lambda t: D[t, np.roll(t, -1)].sum()

# 1) Kabul olasılığı e^(-Δ/T): aynı kötü hamle farklı sıcaklıklarda
print(pd.DataFrame({f'T={T}': [math.exp(-d / T) for d in (0.5, 2, 5)] for T in (4, 1, 0.25)}, index=['Δ=0.5 km', 'Δ=2 km', 'Δ=5 km']).round(4))

# 2) Simulated annealing: rastgele 2-opt hamleleri, geometrik soğuma (her 100 hamlede T ← α·T)
def anneal(seed, T0=4.0, alpha=0.99, moves=30000):
    rng = np.random.default_rng(seed)
    t = np.r_[0, rng.permutation(np.arange(1, n))]; cur = length(t); best = cur
    for k in range(moves):
        T = T0 * alpha ** (k // 100)
        i, j = sorted(rng.choice(n, 2, replace=False))
        if j - i < 2 or (i == 0 and j == n - 1): continue
        a, b, c, d = t[i], t[i + 1], t[j], t[(j + 1) % n]
        delta = D[a, c] + D[b, d] - D[a, b] - D[c, d]
        if delta <= 0 or (T > 0 and rng.random() < math.exp(-delta / T)):  # Metropolis kuralı
            t[i + 1:j + 1] = t[i + 1:j + 1][::-1]; cur += delta; best = min(best, cur)
    return best

runs = pd.DataFrame({'hill climbing (T0 = 0)': [anneal(s, T0=0) for s in range(30)],
                     'annealing T0 = 4, alpha = 0.99': [anneal(s) for s in range(30)],
                     'annealing, cooling too fast (alpha = 0.9)': [anneal(s, alpha=0.9) for s in range(30)]})
pd.set_option('display.width', 120); pd.set_option('display.max_columns', 10)
summary = runs.agg(['min', 'median', 'max']).round(2)
summary.loc['runs reaching 95.83'] = (runs <= 95.835).sum()
print(summary.T)

# 3) Aynı problem OR-Tools ile: açgözlü başlangıç + guided local search (yönlendirilmiş yerel arama)
m = pywrapcp.RoutingIndexManager(n, 1, 0); r = pywrapcp.RoutingModel(m)
cb = r.RegisterTransitCallback(lambda i, j: int(round(D[m.IndexToNode(i), m.IndexToNode(j)] * 1000)))  # metre, tam sayı
r.SetArcCostEvaluatorOfAllVehicles(cb)
prm = pywrapcp.DefaultRoutingSearchParameters()
prm.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
prm.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
prm.time_limit.seconds = 10
sol = r.SolveWithParameters(prm); i, tour = r.Start(0), []
while not r.IsEnd(i): tour.append(m.IndexToNode(i)); i = sol.Value(r.NextVar(i))
print(f'OR-Tools guided local search, 10 s: {length(np.array(tour)):.2f} km')

# 4) Sürekli problem: SciPy dual_annealing ile 5 boyutlu Rastrigin
rastrigin = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
da = [dual_annealing(rastrigin, [(-5.12, 5.12)] * 5, seed=s).fun for s in range(10)]
print(f'dual_annealing, 10 seeds: worst {max(da):.4f}, reached 0 in {sum(d < 1e-6 for d in da)} of 10')
```

Çıktı:

```
             T=4     T=1  T=0.25
Δ=0.5 km  0.8825  0.6065  0.1353
Δ=2 km    0.6065  0.1353  0.0003
Δ=5 km    0.2865  0.0067  0.0000
                                             min  median     max  runs reaching 95.83
hill climbing (T0 = 0)                     97.62  103.82  109.99                  0.0
annealing T0 = 4, alpha = 0.99             95.83   98.31  101.85                  4.0
annealing, cooling too fast (alpha = 0.9)  95.83  101.42  106.17                  1.0
OR-Tools guided local search, 10 s: 95.83 km
dual_annealing, 10 seeds: worst 0.0000, reached 0 in 10 of 10
```

Kodun önemli noktaları: kabul olasılığı tablosu yukarıdaki sayıları doğrular. `anneal` fonksiyonu simülasyondaki algoritmanın aynısıdır ve aynı ayarlar üç farklı şekilde 30'ar tohumla çalıştırılır. Rastgele sayı üreteci simülasyondakinden farklı olduğu için sayılar birebir aynı değildir, ama tablo aynı şeyi söyler. Hill climbing hiçbir çalıştırmada en iyiyi bulamadı (ortanca 103,8 km). Varsayılan SA ortancayı 98,3 km'ye indirdi ve 30'un 4'ünde en iyiyi buldu. Hızlı soğuma ikisinin arasında kaldı. OR-Tools aynı problemi 10 saniyede kesin olmasa da bilinen en iyi değerle çözer; bu yüzden gerçek bir rota projesinde önce OR-Tools gibi özel bir çözücü denenmelidir ([ağ optimizasyonu](#network-opt)).

## Sık görülen sorunlar ve nasıl çözülür?

**Sonuç hill climbing'den farksız.** Sıcaklık çok düşük başlıyor ya da çok hızlı düşüyor. *Çözüm:* $T_0$'ı başlangıçta kötü hamlelerin önemli bir kısmı kabul edilecek şekilde seçmek, $\alpha$'yı 1'e yaklaştırmak, her sıcaklıkta daha çok hamle yapmak.

**Rota hiç düzelmiyor, sonuç rastgele gibi.** Sıcaklık çok yüksek ya da hiç düşmüyor. *Çözüm:* soğumayı kontrol etmek; kabul oranını izlemek (sonlara doğru %5'in altına inmeli).

**Hamle bütçesi yetmiyor.** Büyük problemlerde SA milyonlarca hamle ister. *Çözüm:* $\Delta$'yı artımlı hesaplamak (sadece değişen kenarlar), aday listeleriyle komşuluğu daraltmak, iyi bir başlangıç çözümüyle (örneğin en yakın komşu) daha düşük $T_0$'dan başlamak.

**Parametreler bir problemde çalışıp diğerinde çalışmıyor.** $T$, $\Delta$ ile aynı birimdedir; problem ölçeği değişince sıcaklık da değişmelidir. *Çözüm:* $T_0$'ı her problemde kabul oranından otomatik hesaplamak; amaç fonksiyonunu ölçeklemek.

**Son çözüm en iyi çözümden kötü.** Yüksek sıcaklıkta iyi bir çözümden uzaklaşılmış olabilir. *Çözüm:* her zaman o ana kadarki en iyiyi saklamak ve onu döndürmek; gerekirse sonda en iyi çözümden başlayan kısa bir hill climbing yapmak.

**Sonuçlar çalıştırmadan çalıştırmaya değişiyor.** *Çözüm:* birden çok tohum, sonuçların ortanca ve en kötü değerleriyle raporlanması.

**Kısaca:** SA'nın sorunlarının çoğu sıcaklık ayarından gelir; kabul oranını izlemek, artımlı hesap ve en iyi çözümü saklamak temel çarelerdir.

## Kendini sına

<details><summary>1. T = 2 iken rotayı 1 km uzatan bir hamlenin kabul olasılığı nedir? T = 0,5 iken?</summary>

$e^{-1/2} \approx 0{,}61$ ve $e^{-1/0{,}5} = e^{-2} \approx 0{,}14$.
</details>

<details><summary>2. Bir hamle rotayı 0,3 km kısaltıyor. Sıcaklık ne olursa olsun kabul edilir mi?</summary>

Evet. $\Delta \le 0$ olan, yani iyileştiren ya da değiştirmeyen hamleler her zaman kabul edilir.
</details>

<details><summary>3. Başlangıçta kötü hamlelerin ortalama büyüklüğü 3 birim. Kötü hamlelerin yaklaşık %80'i kabul edilsin istiyorsak T₀ ne olmalı?</summary>

$T_0 = -3/\ln(0{,}8) = 3/0{,}223 \approx 13{,}4$.
</details>

<details><summary>4. T₀ = 10 ve her blokta α = 0,9 ile geometrik soğuma var. Kaç blok sonra sıcaklık 1'in altına iner?</summary>

$10 \times 0{,}9^k < 1 \Rightarrow k > \ln(0{,}1)/\ln(0{,}9) \approx 21{,}9$, yani 22 blok sonra.
</details>

<details><summary>5. SA neden son çözümü değil, bulunan en iyi çözümü döndürmelidir?</summary>

Çünkü SA kötü hamleleri de kabul eder; arama sırasında iyi bir çözümden daha kötü bir çözüme geçmiş olabilir. Özellikle sıcaklık tam sıfıra inmeden durulursa son çözüm, ziyaret edilen en iyi çözümden kötü olabilir.
</details>

<details><summary>6. SA ile hill climbing'i aynı hamle bütçesiyle karşılaştırdın ve SA daha kötü çıktı. Olası nedenler neler?</summary>

Sıcaklık çok yüksek başlamış ve bütçenin çoğu rastgele dolaşmakla geçmiş olabilir; soğuma bütçeye göre çok yavaş olabilir (sona gelindiğinde hâlâ sıcak); ya da problemin yerel optimumları azdır ve hill climbing zaten iyidir. Kabul oranını ve sıcaklık eğrisini çizmek nedeni gösterir.
</details>

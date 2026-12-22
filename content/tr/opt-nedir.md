Hayatın çoğu kararı bir "en iyi"yi arar: en ucuz rota, en kârlı üretim planı, en düşük hata veren model parametreleri. **Optimizasyon**, bir ölçütü en büyük ya da en küçük yapan seçimi, izin verilen seçimler arasından sistematik olarak bulma işidir. Operations research (OR), bu işi gerçek karar problemlerine (üretim, lojistik, çizelgeleme, stok) uygulayan disiplindir. Bu sayfa bölümün girişidir: önce her optimizasyon probleminin ortak dilini kurar, sonra problemleri türlerine ayırır ve bölümdeki sayfaların bu haritada nereye oturduğunu gösterir.

**Kısaca:** optimizasyon, izin verilen seçimler arasından bir ölçütü en iyi yapanı bulmaktır; bu bölüm önce bu ortak dili, sonra linear ve nonlinear yöntemleri anlatır.

## Bir optimizasyon probleminin parçaları

Her optimizasyon problemi üç parçadan oluşur. **Karar değişkenleri (decision variables)** bizim seçtiğimiz büyüklüklerdir: kaç ekmek pişirileceği, hangi kamyonun hangi rotaya gideceği, bir modelin ağırlıkları. **Amaç fonksiyonu (objective function)** bir seçimin ne kadar iyi olduğunu tek bir sayıyla ölçer: kâr, maliyet, süre ya da hata. **Kısıtlar (constraints)** hangi seçimlerin izin verildiğini söyler: un stoğu sınırlıdır, bir işçi aynı anda iki yerde olamaz, ağırlık negatif olamaz. Bütün kısıtları sağlayan seçimlerin kümesine **feasible set** (olurlu küme) denir; bu kümedeki her noktaya **feasible çözüm** denir. Genel yazılışı şöyledir:

$$
\min_{x \in \mathbb{R}^n} \; f(x) \quad \text{öyle ki} \quad g_i(x) \le 0,\; i = 1,\dots,m, \qquad h_j(x) = 0,\; j = 1,\dots,p
$$

**Terimler:**
- $x = (x_1, \dots, x_n)$: karar değişkenlerinin vektörü, yani seçtiğimiz $n$ sayı.
- $f(x)$: amaç fonksiyonu; en küçük yapmak istediğimiz ölçüt (maliyet, hata).
- $g_i(x) \le 0$: eşitsizlik kısıtları; örneğin "kullanılan un 40 kg'ı geçemez" kısıtı $g(x) = \text{un}(x) - 40 \le 0$ diye yazılır.
- $h_j(x) = 0$: eşitlik kısıtları; örneğin "giren akış çıkan akışa eşittir".
- $m, p$: eşitsizlik ve eşitlik kısıtlarının sayısı.

En büyükleme problemi de aynı kalıba girer, çünkü $\max f(x) = -\min\,(-f(x))$'tir: kârı en büyük yapmak, kârın eksisini en küçük yapmakla aynı çözümü verir. Feasible set içinde amaç fonksiyonunu en iyi yapan noktaya **optimal çözüm**, o noktadaki değere **optimal değer** denir. Bir kısıt optimal çözümde tam sınırında tutuluyorsa (örneğin un tamamen bitmişse) ona **active constraint** denir; sınırına ulaşmamış kısıt optimal çözümü etkilemez ve kaldırılsa çözüm değişmez.

**Kısaca:** karar değişkenleri seçtiğimiz şeyler, amaç fonksiyonu seçimin puanı, kısıtlar da kurallardır; kuralları sağlayan seçimlerin kümesi feasible set'tir ve optimizasyon bu kümedeki en iyi puanı arar.

## Elle bir örnek: fırının üretim planı

Küçük bir fırın ekmek ve kek pişiriyor. Bir tepsi ekmek 1 kg un ve 2 saat fırın süresi kullanıyor ve 3 birim kâr getiriyor; bir tepsi kek 2 kg un ve 1 saat fırın kullanıyor ve 4 birim kâr getiriyor. Haftalık un stoğu 40 kg, fırın süresi 50 saat. Problemi kurmak, parçaları tek tek adlandırmaktır:

| Adım | Soru | Bu örnekte |
|---|---|---|
| 1 | Neyi seçiyoruz? (karar değişkenleri) | $x_1$ = ekmek tepsisi, $x_2$ = kek tepsisi |
| 2 | Neyi en iyi yapıyoruz? (amaç) | kârı en büyük yap: $3x_1 + 4x_2$ |
| 3 | Hangi sınırlar var? (kısıtlar) | un: $x_1 + 2x_2 \le 40$, fırın: $2x_1 + x_2 \le 50$ |
| 4 | Doğal sınırlar | $x_1 \ge 0$, $x_2 \ge 0$ |

Amaç ve kısıtların hepsi değişkenlerin doğrusal fonksiyonu olduğu için bu bir [linear program](#linear-programming)'dır. Feasible set dört köşeli bir çokgendir ve linear programming'in temel teoremine göre en iyi çözüm bir köşededir. Köşeleri tek tek deneyelim:

| Köşe | $x_1$ (ekmek) | $x_2$ (kek) | Un ($\le 40$) | Fırın ($\le 50$) | Kâr $3x_1 + 4x_2$ |
|---|---|---|---|---|---|
| A | 0 | 0 | 0 | 0 | 0 |
| B | 25 | 0 | 25 | **50** | 75 |
| C | 0 | 20 | **40** | 20 | 80 |
| D | 20 | 10 | **40** | **50** | **100** |

D köşesi iki kısıt doğrusunun kesişimidir: $x_1 + 2x_2 = 40$ ve $2x_1 + x_2 = 50$ birlikte çözülünce $x_1 = 20$, $x_2 = 10$ çıkar. En yüksek kâr 100 ile D'dedir ve orada iki kısıt da active'dir (kalın değerler sınırda olan kısıtlardır): un da fırın süresi de tamamen kullanılır. Aşağıdaki şekil aynı tabloyu gösterir:

```mermaid
flowchart LR
  A["A (0,0)<br/>kâr 0"] --> B["B (25,0)<br/>kâr 75<br/>fırın dolu"]
  A --> C["C (0,20)<br/>kâr 80<br/>un dolu"]
  B --> D["D (20,10)<br/>kâr 100<br/>un + fırın dolu"]
  C --> D
  style D fill:#2e7d32,color:#fff
```

Oklar, simplex method'un köşeden komşu köşeye nasıl yürüdüğünü gösterir: her adımda kârı artıran bir komşuya geçer ve hiçbir komşu daha iyi değilse durur.

**Kısaca:** problemi kurmak dört soruya cevap vermektir; linear bir problemde köşeleri karşılaştırmak en iyiyi verir ve fırın için en iyi plan 20 tepsi ekmek, 10 tepsi kek, kâr 100'dür.

## Local ve global optimum

Bir noktanın hemen çevresindeki bütün feasible noktalardan daha iyi olması ona **local optimum** dedirtir; bütün feasible set içinde en iyi olması ise **global optimum** dedirtir. Biçimsel olarak, $x^*$ noktası için

$$
f(x^*) \le f(x) \quad \text{her feasible } x \text{ için ve } \|x - x^*\| < \varepsilon
$$

sağlanıyorsa $x^*$ local minimumdur; aynı eşitsizlik $\varepsilon$ kısıtı olmadan bütün feasible $x$'ler için sağlanıyorsa global minimumdur.

**Terimler:**
- $x^*$: aday çözüm.
- $\varepsilon > 0$: "yakın çevre"nin yarıçapı; local optimum yalnızca bu yarıçap içindeki noktalarla karşılaştırılır.
- $\|x - x^*\|$: iki nokta arasındaki uzaklık.

Ayrım önemlidir, çünkü çoğu algoritma yalnızca yakın çevreye bakarak ilerler: eğimin tersine bir adım atar, daha iyiyse devam eder. Böyle bir algoritma bir çukurun dibine indiğinde durur ve o çukurun en derin çukur olup olmadığını bilemez. Örnek olarak $f(x) = 0{,}05(x-2)^2(x-8)^2 + 0{,}3x + 2$ fonksiyonunu farklı başlangıçlardan en küçük yapalım:

| Başlangıç $x_0$ | Algoritmanın vardığı $x$ | $f(x)$ | Sonuç |
|---|---|---|---|
| 0 | 1,92 | 2,588 | global minimum |
| 4,5 | 1,92 | 2,588 | global minimum |
| 5,5 | 7,91 | 4,387 | yalnızca local minimum |
| 9 | 7,91 | 4,387 | yalnızca local minimum |

İki çukur arasındaki tepe yaklaşık $x = 5$ civarındadır; onun sağından başlayan algoritma sağdaki sığ çukura düşer. Fırın problemi gibi **convex** problemlerde bu sorun yoktur: [convex optimization](#convex-opt) sayfasında gösterildiği gibi convex bir problemde her local optimum aynı zamanda global optimumdur. Bu yüzden problem türünü bilmek, hangi algoritmaya ne kadar güvenebileceğimizi söyler.

**Kısaca:** local optimum yalnızca komşularından iyidir, global optimum herkesten; convex problemlerde ikisi aynıdır, nonconvex problemlerde sonuç başlangıç noktasına bağlı olabilir.

<!-- sim -->

**Grafik nasıl okunur?** Kalın eğri amaç fonksiyonudur. Gri bölge kısıtın yasakladığı $x$ değerleridir, gölgesiz bölge feasible set'tir. Pembe noktalar local search'ün adımlarıdır; yeşil yıldız feasible set içindeki global minimumdur. Alt sınırı sağa çektiğinde global minimum yer değiştirir ve bir noktadan sonra çözüm kısıtın sınırına yapışır: o zaman kısıt active olur.

## Problem türleri

Problemleri türlere ayırmak, hangi yöntemin uygun olduğunu seçmenin ilk adımıdır. Ayrımların her biri bir soruya cevap verir:

| Ayrım | Soru | Neden önemli |
|---|---|---|
| Linear / nonlinear | Amaç ve kısıtlar değişkenlerin doğrusal fonksiyonu mu? | Linear problemler simplex ve interior point ile çok büyük boyutlarda kesin çözülür. |
| Continuous / integer | Değişkenler kesirli olabilir mi? | Tam sayı koşulu problemi NP-hard yapar; branch and bound gerekir. |
| Convex / nonconvex | Local optimum global mi? | Convex problemlerde bulunan çözüm kanıtlı en iyidir. |
| Constrained / unconstrained | Kısıt var mı? | Kısıtsız problemlerde gradient sıfırı aranır; kısıtlı problemlerde KKT koşulları gerekir. |
| Deterministic / stochastic | Veriler kesin mi, belirsiz mi? | Belirsizlikte beklenen değer ya da risk ölçüsü en iyi yapılır. |
| Tek aşama / çok aşama | Kararlar zamana yayılıyor mu? | Çok aşamalı kararlarda dynamic programming kullanılır. |

**Linear yöntemler**, amaç ve kısıtların doğrusal olduğu problemleri çözer. Bu yapı çok güçlüdür: feasible set bir çok yüzlüdür (polyhedron), en iyi çözüm bir köşededir ve duality her kaynağın değerini (shadow price) verir. Değişkenlerin tam sayı olması gerektiğinde linear yapı korunur ama problem zorlaşır. Ağ yapısındaki problemler (taşıma, atama, en kısa yol) da linear programdır ve özel algoritmalarla çok hızlı çözülür.

**Nonlinear yöntemler**, amaç ya da kısıtlardan en az biri doğrusal olmadığında devreye girer: bir modelin log-loss'u, bir portföyün varyansı, bir talebin fiyata eğri bağımlılığı. Burada ilk soru problemin convex olup olmadığıdır. Convex ise gradient tabanlı yöntemler ve KKT koşulları global en iyiyi verir; değilse sonuç başlangıca bağlıdır ve heuristic ya da global arama yöntemleri gerekir. Dynamic programming, stochastic optimization ve Bayesian optimization da bu grupta anlatılır: bu yöntemler amacın doğrusal bir formülü olmasını gerektirmez; amacı aşamalara bölerek, olasılıkla ya da yalnızca değerlendirerek (black-box) en iyi yapar.

**Kısaca:** problem türü yöntemi belirler; doğrusal yapı köşe ve duality sonuçlarını verir, nonlinear problemlerde ise asıl soru convexity'dir.

## Bu bölümün haritası

```mermaid
flowchart TD
  O["Optimizasyon nedir?"] --> L["Linear yöntemler"]
  O --> N["Nonlinear yöntemler"]
  L --> LP["Linear programming ve simplex"]
  LP --> IP["Integer ve mixed-integer programming"]
  LP --> NW["Network optimization"]
  N --> CV["Convex optimization ve duality"]
  N --> DP["Dynamic programming"]
  N --> ST["Stochastic optimization"]
  N --> BO["Bayesian optimization"]
  N --> HE["Heuristic ve metaheuristic algoritmalar"]
```

Okuma sırası olarak önce [linear programming](#linear-programming) önerilir: köşe, duality ve shadow price fikirleri bütün bölümde tekrar kullanılır. Sonra [integer programming](#integer-programming) ve [network optimization](#network-opt) gelir. Nonlinear tarafta [convex optimization](#convex-opt) KKT koşullarını ve Lagrange duality'yi kurar; [dynamic programming](#dynamic-programming) zamana yayılan kararları çözer. Kesin çözümün çok pahalı olduğu problemler için [heuristic ve metaheuristic algoritmalar](#heuristik-temel) bölümü vardır.

**Kısaca:** bölüm iki kola ayrılır; linear kol linear programming'den, nonlinear kol convex optimization'dan başlar.

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş |
|---|---|---|
| "Nonlinear programming" kapsamı | Konveks optimizasyon kitapları convex/nonconvex ayrımını asıl ayrım sayar; linear programming convex optimization'ın özel hâlidir. | Klasik OR kitapları linear ve nonlinear programming'i ayrı ana başlıklar olarak anlatır. |
| Integer programming'in yeri | Integer programming ve OR kitapları onu linear programming'in uzantısı olarak verir. | Bazı kaynaklar onu nonconvex (combinatorial) optimization altında anlatır, çünkü feasible set convex değildir. |
| Dynamic programming | Dinamik programlama kitapları onu ayrı bir optimizasyon paradigması olarak görür. | Algoritma kitapları (Cormen ve ark.) onu bir algoritma tasarım tekniği olarak anlatır. |

Bu site klasik OR düzenini izler (linear / nonlinear) ama her sayfada convexity'nin rolünü ayrıca belirtir.

## Python ile

Kod iki şeyi doğrular: fırın problemini OR-Tools'un GLOP çözücüsüyle çözüp elle bulunan köşe tablosuyla karşılaştırır; sonra nonconvex fonksiyonu SciPy ile dört farklı başlangıçtan en küçük yapıp sık bir ızgarayla bulunan global minimumla karşılaştırır.

```python
from ortools.linear_solver import pywraplp
from scipy.optimize import minimize
import numpy as np, pandas as pd

# 1) Fırın: linear program (GLOP)
s = pywraplp.Solver.CreateSolver("GLOP")
ekmek = s.NumVar(0, s.infinity(), "ekmek")
kek = s.NumVar(0, s.infinity(), "kek")
s.Add(ekmek + 2 * kek <= 40)      # un (kg)
s.Add(2 * ekmek + kek <= 50)      # fırın saati
s.Maximize(3 * ekmek + 4 * kek)
s.Solve()
print("ekmek =", round(ekmek.solution_value(), 2), "kek =", round(kek.solution_value(), 2),
      "kâr =", round(s.Objective().Value(), 2))

# köşe noktaları elle
koseler = pd.DataFrame({"ekmek": [0, 25, 0, 20], "kek": [0, 0, 20, 10]})
koseler["un"] = koseler.ekmek + 2 * koseler.kek
koseler["fırın"] = 2 * koseler.ekmek + koseler.kek
koseler["kâr"] = 3 * koseler.ekmek + 4 * koseler.kek
print(koseler)

# 2) Non-convex bir fonksiyon: başlangıca göre farklı local optimum
f = lambda x: 0.05 * (x[0] - 2) ** 2 * (x[0] - 8) ** 2 + 0.3 * x[0] + 2
rows = []
for x0 in [0.0, 4.5, 5.5, 9.0]:
    r = minimize(f, [x0], method="BFGS")
    rows.append({"başlangıç": x0, "bulunan x": round(r.x[0], 3), "f(x)": round(r.fun, 3)})
print(pd.DataFrame(rows))
grid = np.linspace(0, 10, 100001)
print("global (ızgara): x =", round(grid[np.argmin(f([grid]))], 3), "f =", round(f([grid]).min(), 3))
```

Çıktı:

```
ekmek = 20.0 kek = 10.0 kâr = 100.0
   ekmek  kek  un  fırın  kâr
0      0    0   0      0    0
1     25    0  25     50   75
2      0   20  40     20   80
3     20   10  40     50  100
   başlangıç  bulunan x   f(x)
0        0.0      1.920  2.588
1        4.5      1.920  2.588
2        5.5      7.913  4.387
3        9.0      7.913  4.387
global (ızgara): x = 1.92 f = 2.588
```

GLOP elle bulduğumuz D köşesini (20 ekmek, 10 kek, kâr 100) verir. Nonconvex fonksiyonda 0 ve 4,5'ten başlayan çalışmalar global minimuma (x = 1,92) ulaşır; 5,5 ve 9'dan başlayanlar 7,91'deki local minimumda durur. Izgara araması global değerin 2,588 olduğunu doğrular.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Yanlış amaç | Çözüm matematiksel olarak doğru ama işe yaramıyor | Amacın gerçekten istenen şeyi ölçtüğünü kontrol et; gerekirse birden fazla ölçütü ağırlıklandır ya da birini kısıta çevir. |
| Unutulan kısıt | Çözüm uygulanamayacak bir plan öneriyor | Planı uygulayacak kişiyle kontrol et; eksik kuralı kısıt olarak ekle. |
| Infeasible problem | Çözücü "çözüm yok" der | Kısıtları tek tek gevşeterek çelişkiyi bul; bazı kısıtları ceza terimine çevir. |
| Unbounded problem | Amaç sonsuza gidiyor | Bir kaynak kısıtı ya da değişken sınırı eksiktir; ekle. |
| Local optimumda takılma | Farklı başlangıçlar farklı sonuç veriyor | Problemi convex hâle getirmeyi dene, çoklu başlangıç (multi-start) ya da metaheuristic kullan. |
| Yanlış yöntem seçimi | Çözüm çok yavaş ya da garantisiz | Problem türü tablosuna bak; linear ise LP çözücüsü, tam sayılı ise MIP çözücüsü kullan. |

## Kendini sına

1. Bir problemin karar değişkenleri, amaç fonksiyonu ve kısıtları neyi ifade eder? Kendi işinden bir örnekle yaz.
2. En büyükleme problemi neden en küçükleme problemine çevrilebilir?
3. Fırın örneğinde un stoğu 40 yerine 60 kg olsaydı hangi kısıtlar active olurdu? (İpucu: köşeleri yeniden hesapla.)
4. Local ve global optimum arasındaki fark nedir ve convex problemlerde neden önemsizleşir?
5. Bir problemin integer olması onu neden zorlaştırır?
6. Bir modelin log-loss'unu en küçük yapmak linear mi nonlinear mi bir problemdir? Convex midir?
7. Çözücü "infeasible" dediğinde ilk ne yaparsın?

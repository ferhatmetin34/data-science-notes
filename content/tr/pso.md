## Bu konu neden var?

Bir kuş sürüsü yiyecek ararken hiçbir kuş haritayı bilmez. Her kuş kendi gördüğü en iyi yeri hatırlar, komşularının nereye yöneldiğini görür ve ikisinin arasında bir yöne uçar. Sürü, kimse yönetmediği halde yiyeceğin olduğu yere toplanır. 1995'te sosyal psikolog James Kennedy ile mühendis Russell Eberhart bu davranışı bilgisayarda modellemeye çalışırken, modelin aslında bir optimizasyon yöntemi olduğunu fark ettiler: **parçacık sürüsü optimizasyonu (PSO)**.

PSO, sürekli değişkenli ve türevi alınamayan (ya da alınması zor) problemler için tasarlanmıştır: bir simülasyonun çıktısını en iyileyen parametreler, bir modelin veriye uyması için gereken katsayılar, bir mühendislik tasarımının boyutları. [Genetik algoritmanın](#genetic-algorithm) aksine ne çaprazlama ne mutasyon kullanır; her parçacık uzayda hızı olan bir nokta gibi hareket eder ve sürüden öğrenir.

> **Gerçek hayatta:** elektrik dağıtım şirketleri, santrallerin hangi saatte ne kadar üretim yapacağını (ekonomik yük dağıtımı) yakıt maliyetini en aza indirecek şekilde planlarken PSO ve benzeri sürü yöntemlerini kullanır; çünkü santrallerin maliyet eğrileri düzensizdir ve türev tabanlı yöntemler takılır. PSO ayrıca anten tasarımında, robot kontrolcülerinin (PID) ayarlanmasında ve makine öğrenmesi modellerinin hiperparametrelerini aramada kullanılır.

**Kısaca:** PSO, kuş sürülerinden ilham alan bir arama yöntemidir; her parçacık kendi deneyimini ve sürünün deneyimini birleştirerek sürekli bir uzayda hareket eder.

## Parçacık, hız ve iki hafıza

Her parçacık $i$ için dört şey tutulur:

- **Konum** $x_i$: şu anki aday çözüm (haritada bir nokta, bir parametre vektörü).
- **Hız** $v_i$: bir sonraki adımda ne kadar ve hangi yöne gidileceği.
- **Kişisel en iyi** $p_i$ (pbest): bu parçacığın şimdiye kadar bulduğu en iyi konum.
- **Komşuluğun en iyisi** $g$ (gbest): sürünün (ya da parçacığın komşularının) bulduğu en iyi konum.

Her adımda hız ve konum şöyle güncellenir:

$$v_i \leftarrow w\,v_i + c_1 r_1 (p_i - x_i) + c_2 r_2 (g - x_i)$$
$$x_i \leftarrow x_i + v_i$$

**Terimler:**
- $w$: **eylemsizlik ağırlığı**; önceki hızın ne kadarının korunacağı. Büyükse parçacık geniş alan tarar (keşif), küçükse çabuk yavaşlar (sömürü).
- $c_1$: **bilişsel katsayı**; parçacığın kendi en iyisine ne kadar çekildiği ("kendi deneyimime güvenirim").
- $c_2$: **sosyal katsayı**; sürünün en iyisine ne kadar çekildiği ("sürünün bulduğuna güvenirim").
- $r_1, r_2$: her adımda (ve her boyut için) 0 ile 1 arasında yeniden çekilen rastgele sayılar; hareketi çeşitlendirir.
- $p_i - x_i$ ve $g - x_i$: parçacıktan kendi en iyisine ve sürünün en iyisine giden vektörler.
- Hız genellikle bir üst sınırla ($v_{\max}$) kırpılır, yoksa parçacıklar uzaydan fırlayabilir.

**Bir adım, sayılarla.** Bir drone (2, 3) konumunda, hızı (1, 0). Kendi en iyisi (4, 3), sürünün en iyisi (6, 7). $w = 0{,}7$, $c_1 = c_2 = 1{,}5$ ve bu adımda çekilen rastgele sayılar $r_1 = 0{,}5$, $r_2 = 0{,}2$ olsun:

- Eylemsizlik: $0{,}7 \times (1, 0) = (0{,}7;\ 0)$.
- Bilişsel çekim: $1{,}5 \times 0{,}5 \times ((4, 3) - (2, 3)) = 0{,}75 \times (2, 0) = (1{,}5;\ 0)$.
- Sosyal çekim: $1{,}5 \times 0{,}2 \times ((6, 7) - (2, 3)) = 0{,}3 \times (4, 4) = (1{,}2;\ 1{,}2)$.
- Yeni hız: $(0{,}7 + 1{,}5 + 1{,}2;\ 0 + 0 + 1{,}2) = (3{,}4;\ 1{,}2)$, yeni konum: $(2 + 3{,}4;\ 3 + 1{,}2) = (5{,}4;\ 4{,}2)$.

Drone hem kendi bildiği iyi noktaya (sağa) hem sürünün bildiği daha iyi noktaya (sağ yukarı) doğru, ikisinin arasında bir yöne gitti. Bu adımda $r_2$ küçük çıktığı için sosyal çekim zayıf kaldı; bir sonraki adımda tersi olabilir.

**Kısaca:** her parçacığın yeni hızı üç parçanın toplamıdır: eski hızın bir kısmı, kendi en iyisine çekim ve sürünün en iyisine çekim; rastgele katsayılar bu çekimlerin gücünü her adımda değiştirir.

## Simülasyon: yangındaki drone sürüsü

<!-- sim -->

**Grafik nasıl okunur?** Harita, [hill climbing](#heuristik-temel) sayfasındaki haritanın aynısıdır, ama burada bir orman yangınının ısı haritası olarak okunur: sarı en sıcak. Beyaz noktalar drone'lar, beyaz oklar hızlarıdır. İçi boş halkalar her drone'un kendi bulduğu en sıcak noktayı, kırmızı yıldız sürünün en iyisini gösterir. "Adım"a basınca kalın çizilen drone için hızın üç parçası ayrı oklarla çizilir: gri eylemsizlik, mavi kendi en iyisine çekim, turuncu sürünün en iyisine çekim. Altta yeşil çizgi sürünün en iyisi, mavi çizgi drone'ların ortalama ölçümü, mor kesikli çizgi sürünün dağınıklığıdır.

Simülasyonu 30 farklı tohumla 100'er adım çalıştırdık ("en sıcak noktayı buldu" = haritanın en yükseğine 0,5 birimden yakın):

- **Varsayılan (12 drone, $w = 0{,}7$, $c_1 = c_2 = 1{,}5$, global):** 30 çalıştırmanın 16'sı buldu; bulanlar ortanca 7. adımda buldu.
- **Drone sayısı:** 5 drone ile 30'dan 9'u, 25 drone ile 21'i, 40 drone ile 27'si buldu.
- **$c_2 = 0$ (bilgi paylaşımı yok):** hiçbiri bulamadı; sürü dağınık kaldı (ortalama uzaklık 14 hücre).
- **Halka topolojisi:** 30'dan 19'u buldu, sürü daha uzun süre dağınık kaldı.
- **Eylemsizlik 0,4 ya da 0,9:** 30'dan 16-17'si; bu haritada sonucu neredeyse değiştirmiyor, sadece sürünün ne kadar hızlı toplandığını değiştiriyor.

Bu son gözlem önemli bir dersi gösterir: iki boyutlu ve sadece birkaç tepesi olan bu haritada, sonucu belirleyen şey drone'ların başlangıçta en sıcak tepenin yakınına düşüp düşmemesidir; bu yüzden en etkili parametre sürü büyüklüğüdür. Boyut sayısı arttıkça tablo değişir: Python bölümündeki 10 boyutlu problemde eylemsizlik ağırlığı sonucu üç kat değiştirdi.

**Kısaca:** simülasyonda bilgi paylaşımının (c₂) ve sürü büyüklüğünün belirleyici olduğu, eylemsizliğin ise iki boyutta az, çok boyutta çok önemli olduğu görülür.

## Parametreleri seçmek

**Eylemsizlik ağırlığı $w$.** $w$, 1998'de Shi ve Eberhart tarafından eklendi (ilk PSO'da yoktu). İki yaygın görüş vardır. Shi ve Eberhart, $w$'nin arama boyunca 0,9'dan 0,4'e doğru azaltılmasını önerdi: başta keşif, sonda sömürü; bu, [simulated annealing](#simulated-annealing)'deki soğumaya benzer. Clerc ve Kennedy (2002) ise matematiksel bir kararlılık analiziyle sabit değerler türetti (**daraltma katsayısı**, constriction): $w \approx 0{,}729$ ve $c_1 = c_2 \approx 1{,}49$. Bugün birçok kütüphanenin varsayılanı bu değerlerdir. Python deneyinde bu ayar 10 boyutlu Rastrigin'de ortanca 7,0 ile en iyi PSO sonucunu verdi.

**$c_1$ ve $c_2$.** İkisinin dengesi keşif ve sömürüyü ayarlar. $c_1$ büyük, $c_2$ küçükse parçacıklar bağımsız dolaşır (yavaş ama geniş arama). $c_2$ büyükse sürü hızla tek bir noktaya toplanır (hızlı ama erken yakınsama riski). $c_2 = 0$ yapmak sürüyü birbirinden habersiz tek tek aramacılara çevirir ve sonuç çok kötüleşir (Python'da ortanca 86,5'e karşı 9,0).

**Hız sınırı $v_{\max}$.** Genellikle arama aralığının %10-20'si seçilir. Sınır yoksa ve $w$ büyükse parçacıkların hızı patlayabilir.

**Topoloji.** **Global** (gbest) PSO'da herkes sürünün en iyisini bilir: hızlı yakınsar ama ilk bulunan iyi tepeye takılma riski taşır. **Halka** (lbest) PSO'da her parçacık sadece iki komşusunu duyar; iyi bir bilgi sürüye yavaş yayılır, bu yüzden farklı bölgeler daha uzun süre araştırılır. Bratton ve Kennedy (2007), standart PSO için halka topolojisini önerir. Kaynaklar burada da tek sesli değildir: global topoloji tek tepeli ve kolay problemlerde daha hızlıdır.

**Sürü büyüklüğü.** Tipik olarak 20-50 parçacık. Her parçacık her adımda bir fonksiyon değerlendirmesi demektir; uygunluk pahalıysa sürü küçük tutulur.

**Kısaca:** yaygın ve güvenilir bir başlangıç, Clerc'in daraltma değerleridir (w ≈ 0,73, c₁ = c₂ ≈ 1,49) ve halka topolojisidir; c₂'yi sıfırlamak sürünün gücünü yok eder.

## PSO, GA ve DE

| | PSO | [Genetik algoritma](#genetic-algorithm) | Diferansiyel evrim |
|---|---|---|---|
| Doğal alan | Sürekli | İkili ve kombinatoryal | Sürekli |
| Yeni çözüm nasıl üretilir? | Hız güncellemesi | Çaprazlama ve mutasyon | Farklar ve çaprazlama |
| Hafıza | Her parçacığın kendi en iyisi | Sadece popülasyon | Sadece popülasyon |
| Bilgi paylaşımı | Sürünün en iyisi üzerinden | Seçim ve çaprazlama | Rastgele bireylerin farkı |

PSO'nun ikili problemler için de sürümleri vardır (binary PSO: hız, bir bitin 1 olma olasılığına çevrilir), ama orada GA genellikle daha doğaldır. Sürekli problemlerde PSO ile diferansiyel evrim yakın rakiplerdir; Python deneyinde aynı değerlendirme bütçesinde DE biraz daha iyi sonuç verdi (ortanca 4,0'a karşı PSO'nun en iyi ayarı 7,0). [Metasezgiselleri karşılaştırmak](#metaheuristik-uygulama) sayfasında bu tür karşılaştırmaların nasıl adil yapılacağını ele alıyoruz.

**Kısaca:** PSO sürekli problemlerde DE ile yarışır, ikili ve kombinatoryal problemlerde GA genellikle daha uygundur; hepsi aynı keşif ve sömürü dengesini farklı mekanizmalarla kurar.

## Python ile

```python
import numpy as np, pandas as pd
from scipy.integrate import solve_ivp
from scipy.optimize import differential_evolution

def pso(f, lo, hi, n=30, iters=300, w=0.7, c1=1.5, c2=1.5, ring=False, seed=0):
    rng = np.random.default_rng(seed); d = len(lo); vmax = 0.2 * (hi - lo)
    x = rng.uniform(lo, hi, (n, d)); v = rng.uniform(-vmax, vmax, (n, d))
    fx = np.array([f(p) for p in x]); pb, pf = x.copy(), fx.copy()
    for _ in range(iters):
        if ring:                                               # her parçacık iki komşusunun ve kendisinin en iyisini görür
            nb = np.stack([np.roll(pf, 1), pf, np.roll(pf, -1)])
            k = nb.argmin(0); idx = (np.arange(n) + np.array([-1, 0, 1])[k]) % n; g = pb[idx]
        else:
            g = pb[pf.argmin()]                                # sürünün en iyisi (minimizasyon)
        r1, r2 = rng.random((n, d)), rng.random((n, d))
        v = w * v + c1 * r1 * (pb - x) + c2 * r2 * (g - x)     # eylemsizlik + bilişsel + sosyal
        v = np.clip(v, -vmax, vmax); x = np.clip(x + v, lo, hi)
        fx = np.array([f(p) for p in x]); better = fx < pf
        pb[better], pf[better] = x[better], fx[better]
    return pf.min(), pb[pf.argmin()]

# 1) 10 boyutlu Rastrigin (en iyi değer 0): parametrelerin etkisi, her ayar 20 tohum
rastrigin = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
lo, hi = np.full(10, -5.12), np.full(10, 5.12)
settings = {'w=0.7, c1=c2=1.5 (global)': {}, 'w=0.7 ring topology': {'ring': True}, 'w=0.4 (low inertia)': {'w': 0.4},
            'w=0.9 (high inertia)': {'w': 0.9}, 'c2=0 (no sharing)': {'c2': 0}, 'Clerc constriction w=0.729, c=1.49': {'w': 0.729, 'c1': 1.49, 'c2': 1.49}}
rows = []
for name, kw in settings.items():
    r = [pso(rastrigin, lo, hi, seed=s, **kw)[0] for s in range(20)]
    rows.append([name, np.median(r), np.min(r), np.max(r)])
de = [differential_evolution(rastrigin, list(zip(lo, hi)), seed=s, maxiter=300, popsize=3, polish=False).fun for s in range(20)]
rows.append(['differential evolution (similar budget)', np.median(de), np.min(de), np.max(de)])
pd.set_option('display.width', 120)
print(pd.DataFrame(rows, columns=['setting', 'median', 'best', 'worst']).round(2).to_string(index=False))

# 2) Kara kutu kalibrasyonu: bir grip salgınının günlük vaka verisine SIR modeli uydurmak
def sir_cases(beta, gamma, i0, days=60, N=50000):
    sol = solve_ivp(lambda t, y: [-beta * y[0] * y[1] / N, beta * y[0] * y[1] / N - gamma * y[1]],
                    (0, days), [N - i0, i0], t_eval=np.arange(days + 1), rtol=1e-6)
    S = sol.y[0]; return -np.diff(S)                            # günlük yeni vaka
true = (0.42, 0.20, 8)
obs = np.random.default_rng(1).poisson(sir_cases(*true))
loss = lambda p: np.mean((sir_cases(*p) - obs) ** 2)
best, p = pso(loss, np.array([0.1, 0.05, 1]), np.array([1.0, 0.5, 50]), n=20, iters=60, seed=0)
print('true beta, gamma, I0:', true, '| PSO estimate:', p.round(3), '| R0 true', round(true[0] / true[1], 2), 'estimated', round(p[0] / p[1], 2))
```

Çıktı:

```
                                setting  median  best  worst
              w=0.7, c1=c2=1.5 (global)    8.95  2.98  17.91
                    w=0.7 ring topology    9.13  4.02  14.98
                    w=0.4 (low inertia)   14.44  4.97  42.78
                   w=0.9 (high inertia)   24.50 15.53  47.59
                      c2=0 (no sharing)   86.52 63.63 103.04
     Clerc constriction w=0.729, c=1.49    7.00  2.98  13.93
differential evolution (similar budget)    4.02  2.00  12.03
true beta, gamma, I0: (0.42, 0.2, 8) | PSO estimate: [0.433 0.211 7.188] | R0 true 2.1 estimated 2.05
```

Kodun önemli noktaları: `pso` fonksiyonu simülasyondaki algoritmanın vektörleştirilmiş halidir; halka topolojisinde her parçacık kendisi ve iki komşusu arasındaki en iyiyi kullanır. Rastrigin tablosundaki her satır 20 tohumun sonucudur ve her çalıştırma 30 parçacık × 300 adım = 9.000 değerlendirme yapar; DE de yaklaşık aynı bütçeyle çalıştırıldı. Yüksek eylemsizlik (0,9) sürünün toparlanmasını geciktirdi ve ortancayı 24,5'e çıkardı; düşük eylemsizlik (0,4) sürüyü erken topladı (14,4). İkinci bölümde PSO'nun asıl gücü görülür: bir salgın modelinin üç parametresini, modelin türevini hiç kullanmadan, sadece "bu parametrelerle simülasyon veriye ne kadar uyuyor?" sorusunu sorarak buldu. Gerçek $R_0$ 2,1 iken tahmin 2,05 çıktı. Gerçek projelerde `pyswarms` gibi kütüphaneler ya da Optuna'nın örnekleyicileri kullanılabilir.

## Sık görülen sorunlar ve nasıl çözülür?

**Sürü ilk bulduğu tepeye toplanıp kalıyor (erken yakınsama).** *Çözüm:* halka topolojisi, daha büyük sürü, $c_2$'yi biraz azaltmak, dağınıklık çok düşünce parçacıkların bir kısmını rastgele yeniden başlatmak.

**Parçacıklar uzaydan fırlıyor, sürü hiç toplanmıyor.** $w$ çok büyük ya da hız sınırı yok. *Çözüm:* $v_{\max}$ koymak, $w$'yi 1'in altında tutmak ya da Clerc'in daraltma değerlerini kullanmak.

**Parçacıklar sınırlara yığılıyor.** Konum kırpıldığında hız sıfırlanmazsa parçacık duvara "yapışır". *Çözüm:* sınırda hızı sıfırlamak ya da yansıtmak; değişkenleri ölçekleyip arama aralığını probleme göre seçmek.

**Değişkenlerin ölçekleri çok farklı.** Bir parametre 0-1, diğeri 0-10.000 aralığındaysa aynı $v_{\max}$ biri için çok büyük, diğeri için çok küçüktür. *Çözüm:* tüm değişkenleri [0, 1] aralığına ölçeklemek ya da hız sınırını her boyut için aralığa göre ayarlamak (Python koddaki gibi).

**Uygunluk hesabı pahalı.** *Çözüm:* küçük sürü, paralel değerlendirme, ya da bütçe çok sınırlıysa [Bayesçi optimizasyon](#bayesian-opt).

**Kısıtlar var.** PSO doğal olarak sadece kutu sınırlarını bilir. *Çözüm:* ceza fonksiyonu ([genetik algoritma](#genetic-algorithm) sayfasındaki gibi) ya da geçerli çözümleri geçersizlere her zaman tercih eden bir karşılaştırma kuralı.

**Kısaca:** PSO'nun sorunları erken yakınsama, patlayan hızlar, sınırlara yığılma, ölçek farkları, pahalı uygunluk ve kısıtlardır; çareleri topoloji, hız sınırı, ölçekleme ve ceza fonksiyonudur.

## Kendini sına

<details><summary>1. Bir parçacık (1, 1) konumunda, hızı (0, 2). Kendi en iyisi (3, 1), sürünün en iyisi (1, 5). w = 0,5, c₁ = c₂ = 2, r₁ = 0,5, r₂ = 0,25. Yeni hız ve konum nedir?</summary>

Eylemsizlik $0{,}5 \times (0, 2) = (0, 1)$. Bilişsel $2 \times 0{,}5 \times (2, 0) = (2, 0)$. Sosyal $2 \times 0{,}25 \times (0, 4) = (0, 2)$. Hız $(2, 3)$, yeni konum $(3, 4)$.
</details>

<details><summary>2. c₁ = 0 olursa ne olur?</summary>

Parçacıklar kendi en iyilerini unutur ve sadece sürünün en iyisine çekilir. Sürü çok hızlı tek bir noktaya toplanır; bu, erken yakınsama riskini artırır.
</details>

<details><summary>3. Sürünün en iyisi bir parçacığın tam üzerindeyse ve o parçacığın kendi en iyisi de aynı noktaysa, o parçacık nasıl hareket eder?</summary>

İki çekim terimi de sıfırdır ($p_i - x_i = g - x_i = 0$); parçacık sadece eylemsizlikle, yani önceki hızının $w$ katıyla hareket eder ve her adımda yavaşlar. Daha iyi bir nokta bulamazsa geri çekilir. Bu yüzden en iyi parçacık sürünün "yerinde sayan" üyesi olabilir; bazı PSO türleri ona özel bir rastgele arama ekler.
</details>

<details><summary>4. Global ve halka topolojisinden hangisi daha hızlı yakınsar, hangisi çok tepeli problemlerde daha güvenilirdir? Neden?</summary>

Global topoloji daha hızlı yakınsar, çünkü iyi bir bilgi bir adımda bütün sürüye ulaşır. Halka topolojisi çok tepeli problemlerde daha güvenilirdir, çünkü bilgi yavaş yayıldığı için sürünün farklı kısımları farklı tepeleri daha uzun süre araştırır.
</details>

<details><summary>5. Bir parametre 0 ile 1, diğeri 0 ile 1.000 arasında. Hız sınırı her iki boyut için 5 seçilirse ne olur?</summary>

İlk boyutta tek bir adım tüm aralığı aşar, parçacıklar sürekli sınırlara çarpar; ikinci boyutta adım çok küçüktür ve arama yavaş ilerler. Değişkenleri ölçeklemek ya da hız sınırını her boyutun aralığına göre seçmek gerekir.
</details>

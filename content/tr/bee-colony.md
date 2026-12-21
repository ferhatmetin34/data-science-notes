## Bu konu neden var?

Bal arıları yiyecek bulmayı iş bölümüyle çözer. Bir kolonide bazı arılar bilinen çiçek tarlalarında çalışır ve kovana dönünce "sallanma dansı" ile tarlanın yerini ve ne kadar zengin olduğunu anlatır. Kovanda bekleyen arılar bu dansları izler ve daha coşkulu anlatılan, yani daha zengin tarlalara daha sık gider. Bir tarla tükenince terk edilir ve birkaç arı rastgele yeni tarlalar aramaya çıkar. Derviş Karaboğa 2005'te Erciyes Üniversitesi'nde bu davranışı bir optimizasyon yöntemine çevirdi: **yapay arı kolonisi (ABC)**. Türkiye'den çıkan ve dünyada en çok atıf alan metasezgisellerden biridir.

ABC'den sonra doğadan esinlenen onlarca algoritma önerildi: ateş böceği, gri kurt, guguk kuşu, yarasa, balina... Bu sayfanın ikinci yarısı bu "algoritma hayvanat bahçesine" eleştirel bir gözle bakıyor: bir algoritmanın yeni bir hayvan adı taşıması, onun gerçekten yeni bir fikir içerdiği anlamına gelmez.

> **Gerçek hayatta:** ABC; elektrik şebekelerinde kapasitör yerleştirme, yapı elemanlarının ağırlığını en aza indirme, görüntü işlemede eşik değeri seçme ve sinir ağı ağırlıklarını eğitme gibi sürekli optimizasyon problemlerinde kullanılmıştır. Kodu kısa ve ayarlanacak parametresi azdır (tarla sayısı ve limit).

**Kısaca:** ABC, arıların iş bölümünü taklit eden bir sürekli optimizasyon yöntemidir; ardından gelen birçok "doğadan esinlenen" algoritmanın gerçekten yeni olup olmadığı tartışmalıdır.

## Üç tür arı

ABC'de her **besin kaynağı** (çiçek tarlası) bir aday çözümdür ve zenginliği uygunluğudur. Bir tur üç aşamadan oluşur:

**1. İşçi arılar (employed bees).** Her tarlanın bir işçisi vardır. İşçi, kendi tarlasının yakınında yeni bir nokta dener. Yeni nokta, rastgele seçilen başka bir tarla $k$ kullanılarak ve sadece tek bir boyut $j$ değiştirilerek üretilir:

$$v_{ij} = x_{ij} + \phi_{ij}\,(x_{ij} - x_{kj})$$

**Terimler:**
- $x_i$: $i$. tarlanın konumu (parametre vektörü); $x_{ij}$ bu vektörün $j$. bileşeni.
- $x_k$: rastgele seçilen başka bir tarla; adımın yönünü ve büyüklüğünü belirler.
- $\phi_{ij}$: $-1$ ile $1$ arasında rastgele bir sayı.
- $v_i$: aday nokta; sadece $j$. bileşeni $x_i$'den farklıdır.

Yeni nokta daha iyiyse arı oraya geçer (açgözlü seçim) ve tarlanın **deneme sayacı** sıfırlanır; değilse sayaç bir artar.

*Sayılarla:* tarla $x_i = (3, 7)$, rastgele seçilen tarla $x_k = (5, 2)$, değiştirilecek boyut birinci, $\phi = -0{,}4$ olsun. $v_{i1} = 3 + (-0{,}4) \times (3 - 5) = 3 + 0{,}8 = 3{,}8$; yeni aday $(3{,}8;\ 7)$.

**2. Gözcü arılar (onlooker bees).** Kovanda bekleyen gözcüler tarlaları zenginlikleriyle orantılı olasılıkla seçer (rulet tekerleği) ve seçtikleri tarlanın yakınında işçiyle aynı şekilde yeni nokta dener:

$$p_i = \frac{\text{fit}_i}{\sum_{n} \text{fit}_n}, \qquad \text{fit}_i = \frac{1}{1 + f(x_i)} \ \ (\text{minimizasyonda, } f \ge 0 \text{ için})$$

**Terimler:**
- $\text{fit}_i$: tarlanın uygunluğu; minimizasyonda maliyet $f$ küçüldükçe büyür.
- $p_i$: bir gözcünün $i$. tarlayı seçme olasılığı.

*Sayılarla:* üç tarlanın maliyetleri 1, 3 ve 9 ise uygunlukları 0,5, 0,25 ve 0,1; seçilme olasılıkları $0{,}5/0{,}85 = 0{,}59$, $0{,}29$ ve $0{,}12$'dir. İyi tarlalar daha çok gözcü çeker: bu, aramanın **sömürü** bileşenidir.

**3. Kâşif arılar (scout bees).** Deneme sayacı **limit** değerini aşan tarla tükenmiş sayılır ve terk edilir; işçisi kâşif olur ve arama uzayında rastgele yeni bir tarla bulur. Bu, aramanın **keşif** bileşenidir ve koloninin tükenmiş bir yerel tepede takılmasını önler.

**Kısaca:** işçiler her tarlanın yakınını dener, gözcüler zengin tarlalara yoğunlaşır, kâşifler tükenmiş tarlaları bırakıp rastgele yeni yerler bulur; limit ikisi arasındaki dengeyi ayarlar.

## Simülasyon: nektar haritası

<!-- sim -->

**Grafik nasıl okunur?** Harita, [hill climbing](#heuristik-temel) ve [PSO](#pso) sayfalarındaki haritanın aynısıdır; burada nektar zenginliği olarak okunur. Sarı daireler çiçek tarlalarıdır; yanlarındaki sayı deneme sayacıdır (limite bir kala kırmızı yazılır). "Sonraki aşama" ile ilerlerken beyaz çizgiler kabul edilen, kırmızı kesikli çizgiler reddedilen denemelerdir; kâşif aşamasında terk edilen tarla ✕ ile, yeni tarlaya giden yol kesikli siyah çizgiyle gösterilir. Kırmızı yıldız şimdiye kadarki en zengin noktadır.

Simülasyonu 30 tohumla 60'ar tur çalıştırdık:

- **Varsayılan (8 tarla, limit 8):** 30'un 20'si haritanın en zengin noktasını buldu, ortanca 16. turda.
- **Limit 1:** 30'un 21'i, ama ortanca 25. turda; tarlalar o kadar çabuk terk ediliyor ki arama rastgele aramaya yaklaşıyor.
- **Limit 15 ve 40:** 30'un 27 ve 28'i. Bu iki boyutlu haritada kâşifler az çıksa da sonuç iyi, çünkü işçi adımları diğer tarlaların konumunu kullandığı için tarlalar birbirine doğru da hareket edebiliyor.
- **4 tarla:** 30'un 18'i; **16 tarla:** 30'un 26'sı (ama iki kat ölçümle).

Python bölümündeki 10 boyutlu problemde ise limitin etkisi çok daha büyük: limit 5 ile ortanca maliyet 47,8, limit 100 ile 0.

**Kısaca:** simülasyonda üç arı türünün görevleri ayrı ayrı izlenebilir; düşük boyutta limit sonucu az, yüksek boyutta çok etkiler.

## Eleştirel bir bakış: yeni bir hayvan, yeni bir algoritma mı?

2000'lerden sonra doğadan esinlenen metasezgisellerin sayısı patladı: ateş böceği (firefly, 2008), guguk kuşu araması (cuckoo search, 2009), yarasa algoritması (bat, 2010), gri kurt optimizasyonu (grey wolf, 2014), balina optimizasyonu (whale, 2016) ve daha yüzlercesi. Kenneth Sörensen'in 2015'te yayımladığı "Metaheuristics: the metaphor exposed" makalesi, bu eğilime yönelik en bilinen eleştiridir. Temel noktalar şunlardır:

- **Metafor fikirle karıştırılıyor.** Bir algoritmayı "kurtlar avı çevreliyor" ya da "ateş böcekleri parlaklığa çekiliyor" diye anlatmak, onun matematiksel olarak ne yaptığını gizleyebilir. Camacho-Villalón, Dorigo ve Stützle'nin (2023) analizleri, gri kurt, ateş böceği ve yarasa algoritmalarının büyük ölçüde [PSO](#pso)'nun farklı terimlerle yazılmış türevleri olduğunu gösterdi. Weyland (2010) da harmony search'ün bilinen bir evrim stratejisinin özel bir hali olduğunu gösterdi.
- **Karşılaştırmalar adil değil.** Yeni algoritmalar çoğu zaman ayarlanmamış eski algoritmalarla, farklı değerlendirme bütçeleriyle ya da az sayıda tohumla karşılaştırılıyor ([metasezgiselleri karşılaştırmak](#metaheuristik-uygulama)).
- **Test fonksiyonları yanıltabiliyor.** Bazı algoritmalar, en iyi noktası tam merkezde (sıfırda) olan test fonksiyonlarında, aramayı merkeze doğru çeken bir eğilim sayesinde çok iyi görünür; fonksiyon kaydırılınca bu avantaj kaybolur.

ABC'nin kendisi de bu son noktaya güzel bir örnektir. ABC her adımda **tek bir boyutu** değiştirir. Rastrigin gibi **ayrılabilir** (separable) fonksiyonlarda, yani her değişkenin diğerlerinden bağımsız optimize edilebildiği fonksiyonlarda, bu strateji çok güçlüdür. Python deneyinde ABC 10 boyutlu Rastrigin'de 20 tohumun ortancasında tam 0'ı buldu; diferansiyel evrim aynı bütçede 3,98'de kaldı. Ama aynı fonksiyonun eksenleri döndürülünce (değişkenler artık birbirine bağlı) tablo tersine döndü: ABC'nin ortancası 41,4, DE'ninki 35,1 oldu. Tek bir test fonksiyonuna bakarak "ABC DE'den iyidir" demek bu yüzden yanıltıcı olurdu.

Bu eleştiri ABC'nin ya da diğer yöntemlerin işe yaramadığı anlamına gelmez. Pratik ders şudur: yeni bir algoritmaya, ne yaptığını matematiksel olarak anlamadan ve onu iyi ayarlanmış klasik yöntemlerle (DE, CMA-ES, PSO, GA) adil şekilde karşılaştırmadan güvenmemek gerekir.

**Kısaca:** birçok "yeni" doğa esinli algoritma, eski fikirlerin yeni metaforlarla yeniden yazılmış halidir; bir algoritmanın başarısı test fonksiyonunun yapısına bağlı olabilir, bu yüzden adil ve çeşitli karşılaştırma şarttır.

## Diğer sürü algoritmaları kısaca

| Algoritma | Metafor | Matematiksel olarak ne yapıyor? |
|---|---|---|
| Ateş böceği (firefly) | Sönük böcek parlak olana uçar; ışık mesafeyle azalır | Her birey daha iyi bireylere, uzaklıkla azalan bir çekimle yaklaşır; PSO'ya yakın |
| Guguk kuşu (cuckoo search) | Yumurtasını başka kuşun yuvasına bırakır | Lévy uçuşu (ara sıra çok büyük) adımlarla rastgele yürüyüş ve kötü çözümlerin bir kısmının yenilenmesi |
| Gri kurt (grey wolf) | Alfa, beta, delta kurtlar avı çevreler | Her birey en iyi üç bireyin ortalamasına doğru gürültülü bir adım atar |
| Harmony search | Müzisyenlerin doğaçlaması | Popülasyondan bileşen seçip küçük gürültü ekleyen bir evrim stratejisi |

Bu yöntemlerin hepsinde aynı iki bileşen vardır: iyi çözümlere doğru çekim (sömürü) ve rastgele hareketler (keşif). Bir yöntemi değerlendirirken metafora değil, bu iki bileşenin nasıl kurulduğuna bakmak gerekir.

**Kısaca:** ateş böceği, guguk kuşu, gri kurt ve harmony search, iyi çözümlere çekim ile rastgele keşfi farklı biçimlerde birleştiren yöntemlerdir; çoğu PSO ya da evrim stratejilerinin yakın akrabasıdır.

## Python ile

```python
import numpy as np, pandas as pd
from scipy.optimize import differential_evolution

rastrigin = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
d, lo, hi = 10, -5.12, 5.12

def abc(f, sn=20, limit=100, cycles=225, seed=0):
    rng = np.random.default_rng(seed)
    X = rng.uniform(lo, hi, (sn, d)); F = np.array([f(x) for x in X]); trial = np.zeros(sn, int); evals = sn
    def try_near(i):
        nonlocal evals
        k = rng.choice([j for j in range(sn) if j != i]); dim = rng.integers(d)
        v = X[i].copy(); v[dim] = np.clip(X[i, dim] + rng.uniform(-1, 1) * (X[i, dim] - X[k, dim]), lo, hi)
        fv = f(v); evals += 1
        if fv < F[i]: X[i], F[i], trial[i] = v, fv, 0                     # açgözlü seçim
        else: trial[i] += 1
    for _ in range(cycles):
        for i in range(sn): try_near(i)                                    # işçi arılar
        fit = 1 / (1 + F); p = fit / fit.sum()                             # minimizasyonda uygunluk
        for i in rng.choice(sn, sn, p=p): try_near(i)                      # gözcü arılar
        w = trial.argmax()
        if trial[w] > limit:                                               # kâşif arı
            X[w] = rng.uniform(lo, hi, d); F[w] = f(X[w]); trial[w] = 0; evals += 1
    return F.min(), evals

# Aynı fonksiyon, eksenleri döndürülmüş hali: değişkenler artık birbirinden bağımsız değil
Q, _ = np.linalg.qr(np.random.default_rng(42).normal(size=(d, d)))
rotated = lambda x: rastrigin(np.clip(Q @ x, lo, hi))

rows = []
for name, f in [('Rastrigin', rastrigin), ('rotated Rastrigin', rotated)]:
    for limit in (5, 100):
        r = [abc(f, limit=limit, seed=s)[0] for s in range(20)]
        rows.append([name, f'ABC, limit {limit}', np.median(r), np.max(r)])
    de = [differential_evolution(f, [(lo, hi)] * d, seed=s, maxiter=300, popsize=3, polish=False, tol=0, atol=0).fun for s in range(20)]
    rows.append([name, 'differential evolution', np.median(de), np.max(de)])
print('evaluations per run: ABC', abc(rastrigin)[1], '| DE about', 30 * 301)
print(pd.DataFrame(rows, columns=['function (10 dims)', 'method', 'median', 'worst']).round(2).to_string(index=False))
```

Çıktı:

```
evaluations per run: ABC 9020 | DE about 9030
function (10 dims)                 method  median  worst
         Rastrigin           ABC, limit 5   47.77  78.93
         Rastrigin         ABC, limit 100    0.00   1.04
         Rastrigin differential evolution    3.98  11.94
 rotated Rastrigin           ABC, limit 5   76.82  98.49
 rotated Rastrigin         ABC, limit 100   41.38  58.72
 rotated Rastrigin differential evolution   35.14  46.22
```

Kodun önemli noktaları: `abc` fonksiyonu Karaboğa'nın orijinal algoritmasıdır: işçi ve gözcü arılar aynı `try_near` fonksiyonunu kullanır, sadece hangi tarlanın deneneceği farklıdır. Her yöntem aynı bütçeyle (yaklaşık 9.000 değerlendirme) ve 20 tohumla çalıştırıldı; DE'nin erken durmasını önlemek için `tol=0` verdik. Döndürülmüş Rastrigin, aynı fonksiyonun rastgele bir dönme matrisi $Q$ ile çarpılmış koordinatlarda hesaplanmasıdır: tepelerin yeri ve sayısı aynı kalır, sadece eksenlerle hizalı olmaktan çıkar. Limitin etkisi de açık: limit 5 ile tarlalar çok sık terk edildiği için ABC her iki fonksiyonda da kötü kaldı.

## Sık görülen sorunlar ve nasıl çözülür?

**Koloni yavaş yakınsıyor.** Her adımda sadece bir boyut değiştiği için yüksek boyutta ilerleme yavaştır. *Çözüm:* birden çok boyutu aynı anda değiştiren ABC türleri, en iyi çözümü adıma katan "gbest-guided ABC", ya da değişkenler arası bağımlılık güçlüyse DE veya CMA-ES.

**Limit çok küçük.** Tarlalar iyileşme fırsatı bulamadan terk edilir ve arama rastgeleleşir. *Çözüm:* Karaboğa'nın önerisi limit = tarla sayısı × boyut sayısıdır; bu değerden başlayıp ayarlamak.

**Limit çok büyük.** Kâşifler hiç çıkmaz, keşif azalır. *Çözüm:* limiti düşürmek ya da çeşitlilik çok düşünce zorla kâşif göndermek.

**Bir algoritmanın makalesinde çok iyi görünüp kendi problemimde kötü çıkması.** *Çözüm:* algoritmayı kaydırılmış ve döndürülmüş test fonksiyonlarında, aynı bütçeyle ve iyi ayarlanmış klasik yöntemlerle karşılaştırmak; kendi probleminin örnekleri üzerinde birden çok tohumla denemek.

**Hangi sürü algoritmasını seçeceğini bilememek.** *Çözüm:* önce problemin yapısına bakmak (sürekli mi, ayrık mı, kısıtlı mı, değerlendirme pahalı mı); sürekli problemler için DE ve CMA-ES gibi iyi incelenmiş yöntemlerle başlamak, yenilerini ancak adil bir karşılaştırmada üstün çıkarsa kullanmak.

**Kısaca:** ABC'nin sorunları tek boyutlu adımların yavaşlığı ve limit ayarıdır; doğa esinli algoritmalar arasında seçim yaparken metafora değil, adil karşılaştırmaya ve problemin yapısına bakılmalıdır.

## Kendini sına

<details><summary>1. Tarla x = (4, 6), rastgele seçilen tarla x_k = (1, 6), değiştirilen boyut birinci ve φ = 0,5. Aday nokta nedir?</summary>

$v_1 = 4 + 0{,}5 \times (4 - 1) = 5{,}5$; aday $(5{,}5;\ 6)$.
</details>

<details><summary>2. Üç tarlanın maliyetleri 0, 1 ve 4 (minimizasyon). fit = 1/(1 + f) kullanılırsa gözcülerin seçme olasılıkları nedir?</summary>

Uygunluklar 1, 0,5 ve 0,2; toplam 1,7. Olasılıklar $1/1{,}7 \approx 0{,}59$, $0{,}29$ ve $0{,}12$.
</details>

<details><summary>3. Aynı tarlanın yakınında 10 deneme üst üste başarısız oldu ve limit 8. Ne olur?</summary>

Tarlanın deneme sayacı limiti aştığı için tarla terk edilir; o tarlanın işçisi kâşif olur ve arama uzayında rastgele yeni bir tarla bulur. Sayaç sıfırlanır.
</details>

<details><summary>4. ABC neden ayrılabilir fonksiyonlarda çok iyi, döndürülmüş fonksiyonlarda daha zayıf olabilir?</summary>

ABC her adımda tek bir koordinatı değiştirir. Ayrılabilir bir fonksiyonda her koordinat diğerlerinden bağımsız iyileştirilebildiği için bu strateji çok verimlidir. Eksenler döndürülünce iyi yönler artık koordinat eksenleriyle hizalı değildir; tek koordinatlık adımlar bu yönlerde ilerlemekte zorlanır.
</details>

<details><summary>5. Yeni bir makale, "kartal avı optimizasyonu" adlı bir algoritmanın 10 test fonksiyonunda PSO'dan iyi olduğunu söylüyor. Hangi soruları sorarsın?</summary>

Algoritma matematiksel olarak ne yapıyor, bilinen bir yöntemden (örneğin PSO ya da bir evrim stratejisi) farkı ne? Karşılaştırmada iki yöntem aynı değerlendirme bütçesiyle mi çalıştı, PSO iyi ayarlanmış mıydı? Kaç tohum kullanıldı ve fark istatistiksel olarak anlamlı mı? Test fonksiyonlarının en iyi noktası merkezde mi; kaydırılmış ve döndürülmüş fonksiyonlarda da sonuç aynı mı?
</details>

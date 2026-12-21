## Bu konu neden var?

Bu bölümde yedi farklı sezgisel yöntem gördük ve her biri kendi sayfasında "işe yarıyor" görünüyordu. Gerçek bir problemle karşılaştığında hangisini seçeceksin? Yayınlanmış makalelere bakarsan neredeyse her yeni algoritma, karşılaştırıldığı yöntemlerden "daha iyi" çıkar. [Arı kolonisi](#bee-colony) sayfasında bunun nasıl olabildiğini gördük: ABC ayrılabilir Rastrigin'de diferansiyel evrimi açık farkla yendi, ama aynı fonksiyon döndürülünce geride kaldı.

Metasezgisel yöntemler rastgeledir, sonuçları tohuma göre değişir, parametrelerine duyarlıdır ve başarıları problemin yapısına bağlıdır. Bu yüzden iki yöntemi karşılaştırmak, iki makine öğrenmesi modelini karşılaştırmaktan bile daha dikkat ister ([model karşılaştırma](#model-karsilastirma)). Bu sayfa adil bir karşılaştırmanın kurallarını, yöntemleri birleştirmeyi (hibrit ve memetik algoritmalar) ve pratikte hangi problem için hangi araca başvurulacağını anlatıyor.

> **Gerçek hayatta:** bir lojistik şirketinin veri bilimi ekibi depo içi toplama rotaları için iki yöntem deniyor: kendi yazdıkları bir genetik algoritma ve bir tedarikçinin satın alınabilir çözücüsü. Tedarikçi demoda kendi seçtiği 5 örnek gün üzerinde %12 daha kısa rotalar gösteriyor. Ekip kendi geçmiş 60 gününü aynı süre sınırıyla iki yöntemde de 10'ar kez çalıştırınca fark %3'e iniyor ve 60 günün 18'inde GA daha iyi çıkıyor. Satın alma kararı demoya göre değil, bu karşılaştırmaya göre veriliyor.

**Kısaca:** metasezgiseller rastgele, parametreye duyarlı ve probleme bağlı olduğu için karşılaştırmaları ancak aynı bütçe, çok tohum, çeşitli test problemleri ve istatistiksel testlerle güvenilir olur.

## Test fonksiyonları

Yöntemler önce özellikleri bilinen yapay fonksiyonlarda denenir. En iyi değerin nerede olduğu bilindiği için bir yöntemin ne kadar yaklaştığı ölçülebilir. Simülasyonda ve Python bölümünde kullandığımız fonksiyonlar:

$$\text{Sphere: } f(x) = \sum_{i=1}^{d} x_i^2 \qquad \text{Rastrigin: } f(x) = 10d + \sum_{i=1}^{d}\left(x_i^2 - 10\cos(2\pi x_i)\right)$$

$$\text{Rosenbrock: } f(x) = \sum_{i=1}^{d-1}\left(100\,(x_{i+1} - x_i^2)^2 + (1 - x_i)^2\right)$$

**Terimler:**
- $x = (x_1, \dots, x_d)$: $d$ boyutlu aday çözüm; burada her bileşen $[-5{,}12;\ 5{,}12]$ aralığında.
- **Sphere:** tek bir çanak; en iyi değer 0, $x = 0$'da. Yöntemin ne kadar hızlı yakınsadığını ölçer.
- **Rastrigin:** çanağın üstüne eklenen kosinüs terimi her boyutta yaklaşık 10 tane çukur oluşturur; 5 boyutta yaklaşık $10^5$ yerel minimum vardır. En iyi değer yine 0, $x = 0$'da.
- **Rosenbrock:** en iyi nokta $x = (1, \dots, 1)$'de, dar ve kıvrık bir vadinin içindedir; vadiyi bulmak kolay, vadi boyunca ilerlemek zordur.

Fonksiyonları birbirinden ayıran üç özellik vardır:

- **Çok tepelilik (multimodality):** kaç yerel optimum olduğu. Sphere tek, Rastrigin çok tepelidir.
- **Ayrılabilirlik (separability):** her değişkenin diğerlerinden bağımsız optimize edilip edilemeyeceği. Rastrigin ayrılabilir; eksenleri rastgele bir dönme matrisiyle döndürülünce (döndürülmüş Rastrigin) değildir.
- **Koşullanma (conditioning):** fonksiyonun farklı yönlerde ne kadar farklı hızda değiştiği. Rosenbrock'un vadisi kötü koşullanmıştır.

Bir de **kaydırma** vardır: en iyi noktayı merkezden uzağa taşımak. Bazı yöntemler aramayı istemeden merkeze doğru çektiği için en iyisi tam merkezde olan fonksiyonlarda haksız bir avantaj kazanır. Ciddi karşılaştırmalar bu yüzden kaydırılmış ve döndürülmüş fonksiyonlardan oluşan standart takımlar kullanır: Hansen ve arkadaşlarının **COCO/BBOB** platformu ve her yıl düzenlenen **CEC** yarışmalarının test takımları.

**Kısaca:** test fonksiyonları çok tepelilik, ayrılabilirlik ve koşullanma bakımından farklıdır; adil bir karşılaştırma kaydırılmış ve döndürülmüş sürümleri de içeren çeşitli bir takım kullanır.

## Adil karşılaştırmanın kuralları

**1. Aynı bütçe.** Yöntemler aynı sayıda **fonksiyon değerlendirmesiyle** karşılaştırılır; aynı sayıda "iterasyon" ya da "nesil" ile değil. 30 bireylik bir GA'nın bir nesli 30 değerlendirme, tek çözümlü bir SA adımı 1 değerlendirmedir. Simülasyonda diferansiyel evrime 3 kat bütçe verdiğimizde ortalama sırası 3,93'ten 1,40'a çıktı ve "en iyi yöntem" oldu; aynı bütçede ise ortanın altındaydı. Değerlendirme pahalı değilse ve yöntemlerin kendi hesap yükleri çok farklıysa duvar saati süresi de raporlanmalıdır.

**2. Çok tohum.** Tek bir çalıştırma şansa bağlıdır. En az 15, tercihen 25-30 tohum kullanılır ve sonuçların sadece ortalaması değil, dağılımı raporlanır: ortanca, çeyrekler arası aralık ve en kötü sonuç. Ortalama, birkaç çok kötü çalıştırmadan aşırı etkilenebilir.

**3. Herkes eşit ayarlanmalı.** Yeni yöntemini dikkatle ayarlayıp rakiplerini varsayılan parametrelerle çalıştırmak en yaygın haksızlıktır. Bütün yöntemlere aynı ayarlama bütçesi verilir; bunun için **irace** (López-Ibáñez ve arkadaşları), SMAC ya da [Optuna](#hiperparametre) gibi araçlar kullanılır.

**4. Ayarlama ve test ayrı problemlerde yapılmalı.** Parametreleri test problemleri üzerinde ayarlamak, bir modeli test verisinde eğitmek gibidir: sonuçlar iyimser çıkar. Ayarlama için ayrı bir problem kümesi kullanılır.

**5. Çeşitli problemler.** Tek bir fonksiyonda kazanan yöntem başka bir fonksiyonda kaybedebilir. Simülasyonda 5 boyutlu Rastrigin'de PSO (ortalama sıra 1,53) ve GA (1,80) öndeydi; Sphere'de diferansiyel evrim açık ara birinciydi (1,00); Rosenbrock'ta en basit yöntem, yeniden başlatmalı hill climbing en iyiydi (2,00). Bu, "[bedava öğle yemeği yok](#heuristik-temel)" teoreminin somut halidir.

**6. Bütçe boyunca performans.** Sadece son değere değil, yakınsama eğrisine bakılır. Kısa bütçede hızlı yakınsayan yöntemler, uzun bütçede ise keşfi güçlü yöntemler öne geçer. Simülasyonda Sphere'de bütçe 1.000 olunca yeniden başlatmalı hill climbing birinciliğe yükseldi (ortalama sıra 1,00). COCO platformu bu yüzden sonuçları, her bütçede hedeflerin ne kadarına ulaşıldığını gösteren eğrilerle (ECDF) özetler.

**7. İstatistiksel test.** Ortancalardaki fark şans olabilir. Birden çok yöntem ve birden çok problem için Demšar'ın (2006) önerdiği yol: her (problem, tohum) bloğunda yöntemleri sırala, sıralamalara **Friedman testi** uygula; fark anlamlıysa en iyi yöntemi diğerleriyle **eşleştirilmiş Wilcoxon** testiyle karşılaştır ve p değerlerine **Holm düzeltmesi** uygula ([parametrik olmayan testler](#nonparametrik), [çoklu test](#coklu-test)).

**8. Uygulama ayrıntıları da raporlanmalı.** Aynı adı taşıyan iki uygulama farklı sonuç verebilir. Simülasyondaki diferansiyel evrim (F = 0,5, CR = 0,9) 5 boyutlu Rastrigin'de ortanca 5,7'de kaldı; Python bölümündeki SciPy uygulaması (titreşimli F, CR = 0,7) aynı bütçede 0,99'a indi. "DE kötü" demeden önce hangi DE olduğunu söylemek gerekir.

**Kısaca:** adil karşılaştırma için aynı değerlendirme bütçesi, çok tohum, eşit ayar, ayrı ayar ve test problemleri, çeşitli fonksiyonlar, yakınsama eğrileri, istatistiksel test ve uygulama ayrıntılarının açıkça yazılması gerekir.

## Simülasyon: altı yöntem yarışıyor

<!-- sim -->

**Grafik nasıl okunur?** Yatay eksen harcanan fonksiyon değerlendirmesi, dikey eksen o ana kadar bulunan en iyi değerdir (logaritmik ölçek: her çizgi bir önceki değerin 10'da biri). Her renk bir yöntemdir; kalın çizgi bütün tohumların ortancası, açık renkli bant ortadaki %50'dir. Bant genişse yöntemin sonucu tohuma çok bağlıdır. Tablo bütçe sonundaki ortanca ve en kötü sonucu, son sütun ise her tohumda yöntemlerin sıralamasının ortalamasını verir (1 en iyi, 6 en kötü). "Haksız karşılaştırma" ile seçilen yönteme 3 kat bütçe verildiğinde çizgisi kesikli çizilir ve diğerlerinin bittiği yerden sonra da devam eder.

Yukarıdaki kurallar bölümünde verdiğimiz sayılar bu simülasyondan geliyor (15 tohum, 3.000 değerlendirme, 5 boyut). Boyutu 10'a çıkarınca sıralama yine değişir: GA (1,53) ve PSO (1,60) öne geçer, diferansiyel evrim ise 60 bireylik popülasyonu bu bütçede yeterince nesil üretemediği için sona yakın kalır (5,00). Tohum sayısını 1-3'e indirip birkaç kez çalıştırırsan sıralamanın ne kadar oynadığını da görebilirsin.

**Kısaca:** simülasyon, yöntemlerin sıralamasının fonksiyona, boyuta, bütçeye ve tohum sayısına göre nasıl değiştiğini ve bütçe haksızlığının sonucu nasıl çarpıttığını gösterir.

## Hibrit ve memetik algoritmalar

Popülasyon tabanlı yöntemler (GA, DE, PSO) uzayı geniş tarar ama iyi bir noktayı bulduktan sonra onu inceltmekte yavaştır. Yerel arama ([hill climbing](#heuristik-temel), gradyan yöntemleri) ise tam tersidir. İkisini birleştiren algoritmalara **memetik algoritma** denir (Moscato, 1989): popülasyon iyi bölgeleri bulur, yerel arama bu bölgelerin en iyi noktasına iner.

İki tür birleştirme vardır:

- **Lamarckçı:** yerel aramanın bulduğu iyileştirilmiş çözüm popülasyona geri yazılır; sonraki nesiller onu kullanır.
- **Baldwinci:** sadece iyileştirilmiş uygunluk değeri kullanılır, çözüm değiştirilmez; popülasyonun çeşitliliği daha iyi korunur.

Python deneyinde diferansiyel evrimin bütçesinin son 300 değerlendirmesini, en iyi çözümden başlayan bir L-BFGS-B yerel aramasına verdik. Döndürülmüş Rastrigin'de ortanca 5,4'ten 3,0'a, kaydırılmış Rastrigin'de 0,0016'dan neredeyse sıfıra indi. SciPy'ın `dual_annealing` fonksiyonu da aslında bir hibrittir: simulated annealing'in bir türünü yerel aramayla birleştirir. Deneyde ortalama sırası en iyi yöntem oydu (2,13), ama döndürülmüş Rastrigin'de en kötü ikinci sonucu verdi (9,9). Wilcoxon testleri ise ilk üç yöntem arasındaki farkların anlamlı olmadığını gösterdi (memetik DE'ye karşı p = 0,43, CMA-ES'e karşı p = 0,10). Yani "kazanan" demek için kanıt yok.

[Karınca kolonisi](#ant-colony) sayfasında gördüğümüz "ACO + 2-opt" ve iteratif yerel arama da aynı fikrin kombinatoryal örnekleridir. Pratikte en iyi sonuçlar neredeyse her zaman bir genel arama stratejisinin probleme özel bir yerel aramayla birleştirilmesinden gelir.

**Kısaca:** memetik algoritmalar popülasyonla geniş arama ile yerel aramayla inceltmeyi birleştirir; pratikte en güçlü sonuçlar bu tür hibritlerden gelir.

## Hangi problem için hangi araç?

| Problem | İlk denenecek | Neden |
|---|---|---|
| Sürekli, türevli, dışbükey | Gradyan yöntemleri, [dışbükey optimizasyon](#convex-opt) | Global optimum garantili ve çok hızlı |
| Sürekli, türevli, çok tepeli | Çoklu başlangıçlı L-BFGS, dual annealing | Türev bilgisi değerlidir |
| Sürekli, kara kutu, değerlendirme ucuz | CMA-ES, diferansiyel evrim | Kara kutu problemlerinde en çok incelenmiş ve sağlam yöntemler |
| Değerlendirme çok pahalı (saatler) | [Bayesçi optimizasyon](#bayesian-opt) | Az denemeyle en iyi sonucu hedefler |
| Doğrusal amaç ve kısıtlar | [Doğrusal programlama](#linear-programming) | Kesin ve çok hızlı |
| Tam sayılı kararlar | [Tam sayılı programlama](#integer-programming), OR-Tools CP-SAT | Kesin çözüm ya da en iyiye uzaklık garantisi |
| Rota ve araç rotalama | OR-Tools routing, [ağ optimizasyonu](#network-opt) | Özel sezgiseller ve yerel arama içerir |
| İş sıralama, çizelgeleme | OR-Tools CP-SAT, [tabu search](#tabu-search) | Kısıt programlama karmaşık kuralları iyi taşır |
| Çok amaçlı | NSGA-II (pymoo, Optuna) | Pareto cephesini tek çalıştırmada bulur |
| Hiperparametre arama | Optuna (TPE, CMA-ES), [AutoML](#automl) | Hazır, test edilmiş araçlar |

Bu tablo bir başlangıç noktasıdır. Kesin bir yöntem varsa ve problem büyüklüğü izin veriyorsa önce o denenir; metasezgisellere ancak kesin yöntemler ölçeklenmediğinde, amaç fonksiyonu bir kara kutu olduğunda ya da kısıtlar çok karmaşık olduğunda geçilir.

**Python kütüphaneleri.** `scipy.optimize` (differential_evolution, dual_annealing, basinhopping), `cma` (CMA-ES), `DEAP` (GA ve genetik programlama için esnek bir çatı), `pymoo` (çok amaçlı optimizasyon, NSGA-II), `pyswarms` (PSO), `nevergrad` (Meta'nın türevsiz optimizasyon kütüphanesi), Optuna (hiperparametre arama) ve OR-Tools (rota, çizelgeleme, tam sayılı programlama).

**Kısaca:** yöntem seçimi problemin yapısına göre yapılır; kesin ve özel çözücüler varsa önce onlar, sürekli kara kutu problemlerinde CMA-ES ve DE, pahalı değerlendirmede Bayesçi optimizasyon denenir.

## Python ile

```python
import numpy as np, pandas as pd, cma, warnings
from scipy.optimize import differential_evolution, dual_annealing, minimize
from scipy.stats import friedmanchisquare, wilcoxon
warnings.filterwarnings('ignore')

d, lo, hi, BUDGET, SEEDS = 5, -5.12, 5.12, 3000, 15
Q, _ = np.linalg.qr(np.random.default_rng(42).normal(size=(d, d)))
shift = np.random.default_rng(7).uniform(-3.5, 3.5, d)
ras = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
FUNCS = {'sphere': lambda x: np.sum(x ** 2), 'rastrigin': ras,
         'rotated rastrigin': lambda x: ras(np.clip(Q @ x, lo, hi)), 'shifted rastrigin': lambda x: ras(x - shift),
         'rosenbrock': lambda x: np.sum(100 * (x[1:] - x[:-1] ** 2) ** 2 + (1 - x[:-1]) ** 2)}

class Budget:                                         # her yöntem en fazla BUDGET değerlendirme yapabilir
    def __init__(s, f): s.f, s.n, s.best = f, 0, np.inf
    def __call__(s, x):
        if s.n >= BUDGET: return 1e12                 # bütçe bitti: sonraki çağrılar sayılmaz
        s.n += 1; v = float(s.f(np.clip(x, lo, hi))); s.best = min(s.best, v); return v

def random_search(f, seed):
    r = np.random.default_rng(seed)
    for _ in range(BUDGET): f(r.uniform(lo, hi, d))

def de(f, seed):                                      # 6 x 5 = 30 birey: 30 + 99 x 30 = 3.000 değerlendirme
    differential_evolution(f, [(lo, hi)] * d, seed=seed, popsize=6, maxiter=(BUDGET - 30) // 30, tol=0, atol=0, polish=False)

def de_memetic(f, seed):                              # memetik: DE + en iyiden yerel arama (L-BFGS-B)
    r = differential_evolution(f, [(lo, hi)] * d, seed=seed, popsize=6, maxiter=(BUDGET - 330) // 30, tol=0, atol=0, polish=False)
    minimize(f, r.x, method='L-BFGS-B', bounds=[(lo, hi)] * d, options={'maxfun': 300})

def annealing(f, seed):
    dual_annealing(f, [(lo, hi)] * d, seed=seed, maxfun=BUDGET)

def cmaes(f, seed):
    es = cma.CMAEvolutionStrategy(np.random.default_rng(seed).uniform(lo, hi, d), 2.0,
                                  {'bounds': [lo, hi], 'seed': seed + 1, 'verbose': -9, 'maxfevals': BUDGET})
    while not es.stop() and f.n < BUDGET:
        X = es.ask(); es.tell(X, [f(x) for x in X])

METHODS = {'random search': random_search, 'differential evolution': de, 'DE + local search (memetic)': de_memetic,
           'dual annealing': annealing, 'CMA-ES': cmaes}
rows = []
for fname, f in FUNCS.items():
    for m, run in METHODS.items():
        for s in range(SEEDS):
            b = Budget(f); run(b, s); rows.append([fname, m, s, b.best, b.n])
R = pd.DataFrame(rows, columns=['function', 'method', 'seed', 'best', 'evals'])
assert R['evals'].max() <= BUDGET
pd.set_option('display.width', 140); pd.set_option('display.max_columns', 10)
print(R.pivot_table(index='method', columns='function', values='best', aggfunc='median').map(lambda v: f'{v:.2g}'))

# Her (fonksiyon, tohum) çifti bir blok: yöntemleri blok içinde sırala, sonra Friedman testi
wide = R.pivot_table(index=['function', 'seed'], columns='method', values='best')
ranks = wide.rank(axis=1)
print('\naverage rank over 75 blocks:\n', ranks.mean().sort_values().round(2).to_string())
print('Friedman test p =', f'{friedmanchisquare(*[wide[c] for c in wide]).pvalue:.1e}')

# En iyi yöntemi diğerleriyle eşleştirilmiş Wilcoxon testiyle karşılaştır, Holm düzeltmesi uygula
best = ranks.mean().idxmin(); others = [c for c in wide if c != best]
p = np.array([wilcoxon(wide[best], wide[c]).pvalue for c in others]); order = np.argsort(p)
holm = np.maximum.accumulate(np.minimum(1, p[order] * (len(p) - np.arange(len(p)))))
for i, k in enumerate(order): print(f'{best} vs {others[k]}: Holm-adjusted p = {holm[i]:.1e}')
```

Çıktı:

```
function                    rastrigin rosenbrock rotated rastrigin shifted rastrigin   sphere
method                                                                                       
CMA-ES                              4      1e-14                 5                 7  5.9e-15
DE + local search (memetic)      0.99    3.4e-11                 3           3.6e-14  4.4e-14
differential evolution           0.99      0.012               5.4            0.0016  1.3e-15
dual annealing                1.4e-14    2.8e-11               9.9           1.4e-14  2.6e-15
random search                      23    1.7e+02                23                21      1.9

average rank over 75 blocks:
 method
dual annealing                 2.13
DE + local search (memetic)    2.26
CMA-ES                         2.78
differential evolution         2.87
random search                  4.96
Friedman test p = 8.2e-33
dual annealing vs random search: Holm-adjusted p = 4.4e-13
dual annealing vs differential evolution: Holm-adjusted p = 1.6e-02
dual annealing vs CMA-ES: Holm-adjusted p = 1.0e-01
dual annealing vs DE + local search (memetic): Holm-adjusted p = 4.3e-01
```

Kodun önemli noktaları: `Budget` sınıfı her yöntemi aynı sayıda değerlendirmeyle sınırlar ve en iyi değeri kendisi kaydeder. Böylece hiçbir yöntem bütçeyi aşamaz ve "en iyi değer" her yöntem için aynı şekilde ölçülür; `assert` satırı bunu kontrol eder. Diferansiyel evrimin nesil sayısı bütçeye göre hesaplanmıştır (30 bireylik başlangıç popülasyonu + 99 nesil × 30 = 3.000 değerlendirme). Sonuç tablosunda her yöntemin en iyi olduğu bir fonksiyon var: dual annealing ayrılabilir ve kaydırılmış Rastrigin'de neredeyse sıfıra iniyor ama döndürülmüş Rastrigin'de en kötü ikinci; memetik DE döndürülmüş fonksiyonda en iyisi. Friedman testi yöntemler arasında fark olduğunu söylüyor (p ≈ 10⁻³³), ama bu fark çoğunlukla rastgele aramanın çok geride kalmasından geliyor. Holm düzeltmeli Wilcoxon testleri ilk üç yöntemi birbirinden ayıramıyor.

## Sık görülen sorunlar ve nasıl çözülür?

**İterasyon sayısıyla karşılaştırmak.** Bir GA nesli ile bir SA adımı aynı maliyette değildir. *Çözüm:* fonksiyon değerlendirmesi sayısını sabitlemek; gerekirse ayrıca süreyi raporlamak.

**Tek tohum ya da sadece ortalama.** *Çözüm:* 15-30 tohum; ortanca, çeyrekler ve en kötü sonuç; yakınsama eğrileri ve bantlar.

**Rakip yöntemleri varsayılan ayarlarla çalıştırmak.** *Çözüm:* bütün yöntemlere aynı ayarlama bütçesi (irace, Optuna); ayarlama için ayrı problemler.

**Sadece merkezde optimumu olan ya da ayrılabilir fonksiyonlarda test etmek.** *Çözüm:* kaydırılmış ve döndürülmüş fonksiyonlar, COCO/BBOB ya da CEC test takımları ve en önemlisi kendi gerçek probleminin örnekleri.

**Çoklu karşılaştırmada düzeltme yapmamak.** 6 yöntemi ikişer ikişer karşılaştırmak 15 test demektir; bazıları şans eseri anlamlı çıkar. *Çözüm:* Friedman testi, ardından Holm ya da Nemenyi düzeltmeli ikili testler.

**Gerçek problemi unutmak.** Test fonksiyonlarında kazanan yöntem senin probleminde kaybedebilir. *Çözüm:* son karşılaştırmayı kendi probleminin birçok örneği (farklı günler, farklı müşteriler) üzerinde yapmak.

**Kısaca:** karşılaştırma hatalarının çoğu bütçe, tohum, ayar ve test problemi seçimindeki haksızlıklardan gelir; çaresi önceden belirlenmiş, herkese eşit bir deney planı ve doğru istatistiksel testlerdir.

## Kendini sına

<details><summary>1. A yöntemi 50 bireylik bir popülasyonla 100 nesil, B yöntemi tek çözümle 10.000 adım çalıştı. Bütçeleri eşit mi?</summary>

Hayır. A 50 × 100 = 5.000 değerlendirme (başlangıç popülasyonu hariç), B 10.000 değerlendirme yaptı. Adil bir karşılaştırma için ikisi de aynı sayıda fonksiyon değerlendirmesiyle sınırlanmalı.
</details>

<details><summary>2. Bir yöntem 30 tohumda ortalama 12, ortanca 0,5 sonuç veriyor. Bu ne anlatır?</summary>

Çalıştırmaların çoğu çok iyi (yarısı 0,5'in altında), ama birkaç çalıştırma çok kötü sonuç vermiş ve ortalamayı yukarı çekmiş. Yöntem güvenilir değil; en kötü sonuçlar ve dağılım da raporlanmalı, gerekirse yeniden başlatma eklenmeli.
</details>

<details><summary>3. Neden ayrılabilir test fonksiyonları tek başına yanıltıcı olabilir?</summary>

Her değişkeni ayrı ayrı iyileştiren yöntemler (örneğin tek koordinatlık adımlar atan ABC) bu fonksiyonlarda yapay bir avantaj kazanır. Gerçek problemlerde değişkenler genellikle birbirine bağlıdır; fonksiyon döndürülünce bu avantaj kaybolur.
</details>

<details><summary>4. 5 yöntemi 75 blokta karşılaştırdın; Friedman testi anlamlı çıktı. Bu, en iyi sıralı yöntemin diğerlerinden anlamlı biçimde iyi olduğunu gösterir mi?</summary>

Hayır. Friedman testi sadece yöntemlerin hepsinin aynı olmadığını söyler; fark tek bir çok kötü yöntemden (örneğin rastgele arama) gelebilir. En iyi yöntemin diğerlerinden farkı için ikili testler (Wilcoxon) ve çoklu test düzeltmesi gerekir.
</details>

<details><summary>5. Memetik algoritma nedir? Lamarckçı ve Baldwinci türleri arasındaki fark ne?</summary>

Popülasyon tabanlı bir aramayı (GA, DE) yerel aramayla birleştiren algoritmadır. Lamarckçı türde yerel aramanın bulduğu iyileştirilmiş çözüm popülasyona yazılır; Baldwinci türde sadece iyileştirilmiş uygunluk kullanılır, çözümün kendisi değişmez ve popülasyon çeşitliliği daha iyi korunur.
</details>

<details><summary>6. Doğrusal kısıtları ve doğrusal amacı olan, 2.000 değişkenli bir üretim planlama problemin var. Genetik algoritma mı kullanırsın?</summary>

Hayır. Bu bir doğrusal programlama problemidir ve simpleks ya da iç nokta yöntemleri onu saniyeler içinde kesin olarak çözer. Değişkenler tam sayıysa tam sayılı programlama çözücüleri (OR-Tools, HiGHS) kullanılır. Metasezgiseller ancak kesin yöntemler ölçeklenmediğinde düşünülmelidir.
</details>

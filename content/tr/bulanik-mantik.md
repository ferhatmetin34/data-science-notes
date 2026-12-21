## Bu konu neden var?

"Ahmet uzun boylu mu?" Klasik mantıkta cevap ya evet ya hayırdır: sınırı 180 cm koyarsak 181 cm'lik biri uzun, 179 cm'lik biri uzun değildir. Ama 2 cm'lik bir fark bir insanı "uzun"dan "uzun değil"e çevirmez; günlük dilde "biraz uzun", "oldukça uzun" deriz. Lotfi Zadeh 1965'te bu sezgiyi matematiğe taşıdı: **bulanık küme** (fuzzy set) kavramında bir öğe bir kümeye 0 ile 1 arasında bir **derecede** aittir. 179 cm "uzun" kümesine 0,45, 181 cm 0,55 derecesinde ait olabilir.

**Bulanık mantık** bu kümeler üzerinde "EĞER oda sıcaksa VE nem yüksekse O ZAMAN klimayı güçlü çalıştır" gibi insan diliyle yazılmış kurallar kurmamızı ve bunlardan sayısal bir karar çıkarmamızı sağlar. Bir uzmanın deneyimini, onu bir matematik modeline dökmeden, doğrudan kurallar halinde bir kontrolcüye aktarmanın yoludur.

> **Gerçek hayatta:** 1987'de Japonya'da açılan Sendai metrosunun trenleri bulanık mantıkla hızlanıp yavaşlıyordu; makinistlerin deneyiminden çıkarılan kurallar sayesinde duruşlar daha yumuşak ve enerji tüketimi daha düşük oldu. 1990'larda bulanık mantıklı çamaşır makineleri çamaşırın miktarına ve kirliliğine göre su ve süreyi ayarladı. Bugün de klima, kamera odaklama, ABS fren sistemleri ve bazı kredi değerlendirme uzman sistemlerinde kullanılır.

**Kısaca:** bulanık mantık, "sıcak", "uzun", "riskli" gibi keskin sınırı olmayan kavramları 0 ile 1 arasında üyelik dereceleriyle ifade eder ve insan diliyle yazılmış kurallardan sayısal kararlar üretir.

## Keskin ve bulanık kümeler

Klasik (keskin, crisp) bir kümede üyelik fonksiyonu sadece 0 ya da 1 değerini alır. Bulanık bir kümede ise **üyelik fonksiyonu** $\mu_A(x)$, $x$'in $A$ kümesine ne derecede ait olduğunu 0 ile 1 arasında bir sayıyla verir.

En sık kullanılan şekiller:

$$\text{üçgen}(x; a, b, c) = \max\left(0,\ \min\left(\frac{x - a}{b - a},\ \frac{c - x}{c - b}\right)\right)$$

$$\text{yamuk}(x; a, b, c, d) = \max\left(0,\ \min\left(\frac{x - a}{b - a},\ 1,\ \frac{d - x}{d - c}\right)\right)$$

**Terimler:**
- $a$ ve $c$ (üçgende) ya da $a$ ve $d$ (yamukta): üyeliğin sıfırdan büyük olduğu aralığın uçları.
- $b$ (üçgende): üyeliğin tam 1 olduğu tepe noktası; $b$ ile $c$ arası (yamukta): üyeliğin 1 olduğu düz bölge.
- Kesirler: kenarlarda üyeliğin doğrusal olarak arttığı ve azaldığı eğimler.

Gauss şeklinde bir üyelik fonksiyonu $e^{-(x - m)^2 / (2\sigma^2)}$ de sık kullanılır; daha yumuşaktır ama hiçbir zaman tam sıfır olmaz.

*Sayılarla:* simülasyondaki "ılık" kümesi $\text{üçgen}(x; 18, 23, 28)$'dir. 27 °C için $\min((27 - 18)/5,\ (28 - 27)/5) = \min(1{,}8;\ 0{,}2) = 0{,}2$. Yani 27 °C az miktarda ılıktır. Aynı sıcaklık "sıcak" kümesine $(27 - 24)/5 = 0{,}6$ derecesinde aittir. Bir değer birden çok kümeye aynı anda ait olabilir; bulanık mantığın temel farkı budur.

**Dilsel değişken.** "Sıcaklık" değişkeninin değerleri sayı değil, "soğuk, ılık, sıcak, çok sıcak" gibi kelimelerdir; her kelime bir bulanık kümeyle tanımlanır. Böylece bir uzmanın kendi dilinde söylediği bir kural doğrudan hesaplanabilir hale gelir.

**Kısaca:** bulanık kümede üyelik 0 ile 1 arasında bir derecedir; üçgen, yamuk ve Gauss biçimli fonksiyonlar bu dereceyi tanımlar ve bir değer birden çok kümeye aynı anda ait olabilir.

## Bulanık VE, VEYA, DEĞİL

Klasik mantık işlemlerinin bulanık karşılıkları, üyelik dereceleri üzerinde tanımlanır. Zadeh'in önerdiği en yaygın seçim:

$$\mu_{A \wedge B}(x) = \min(\mu_A, \mu_B), \qquad \mu_{A \vee B}(x) = \max(\mu_A, \mu_B), \qquad \mu_{\neg A}(x) = 1 - \mu_A$$

**Terimler:**
- $\wedge$ (VE): iki koşulun birlikte ne kadar sağlandığı; zincir en zayıf halkası kadar güçlüdür.
- $\vee$ (VEYA): koşullardan en az birinin ne kadar sağlandığı.
- $\neg$ (DEĞİL): kümeye ait olmama derecesi.

*Sayılarla:* sıcaklık "sıcak" kümesine 0,6, nem "nemli" kümesine 0,33 derecesinde aitse "sıcak VE nemli" $\min(0{,}6;\ 0{,}33) = 0{,}33$, "sıcak VEYA nemli" $\max(0{,}6;\ 0{,}33) = 0{,}6$'dır.

VE için tek seçenek minimum değildir. **Çarpım** ($\mu_A \cdot \mu_B = 0{,}2$) de sık kullanılır ve iki koşulun ikisi de kısmen sağlandığında sonucu daha çok düşürür. VE işlemlerinin bu ailesine **t-norm**, VEYA işlemlerine **t-conorm** denir.

Bulanık mantığın şaşırtıcı bir sonucu: klasik mantıktaki "bir şey ya A'dır ya değildir" kuralı geçerli değildir. $\mu_A = 0{,}6$ ise "A VE A DEĞİL" $\min(0{,}6;\ 0{,}4) = 0{,}4$'tür, sıfır değil. 27 °C'lik bir oda bir ölçüde sıcak, bir ölçüde sıcak değildir.

**Kısaca:** bulanık VE genellikle minimum (ya da çarpım), VEYA maksimum, DEĞİL 1'den çıkarmadır; bu işlemlerde klasik mantığın bazı kuralları geçerli değildir.

## Bulanık çıkarım: dört adım

Bir bulanık kontrolcü (Mamdani tipi) sayısal girişlerden sayısal bir çıkışa dört adımda gider. 27 °C ve %65 nemli bir odada klimanın kompresör gücünü hesaplayalım:

**1. Bulanıklaştırma (fuzzification).** Her girişin her kümeye üyeliği hesaplanır.
- Sıcaklık 27 °C: soğuk 0, ılık 0,2, sıcak 0,6, çok sıcak 0.
- Nem %65: kuru 0, normal 0,5, nemli 0,33.

**2. Kuralların değerlendirilmesi.** On kuralın her birinin "ateşlenme derecesi", koşullarının VE ile birleştirilmesiyle bulunur. Sıfırdan büyük olanlar:
- EĞER ılık VE normal → düşük: $\min(0{,}2;\ 0{,}5) = 0{,}2$
- EĞER ılık VE nemli → orta: $\min(0{,}2;\ 0{,}33) = 0{,}2$
- EĞER sıcak VE normal → orta: $\min(0{,}6;\ 0{,}5) = 0{,}5$
- EĞER sıcak VE nemli → yüksek: $\min(0{,}6;\ 0{,}33) = 0{,}33$

**3. Birleştirme (aggregation).** Her kuralın çıktı kümesi ateşlenme derecesinde "kesilir" ve aynı çıktıya giden kurallar VEYA (maksimum) ile birleşir. "Düşük" 0,2'de, "orta" $\max(0{,}2;\ 0{,}5) = 0{,}5$'te, "yüksek" 0,33'te kesilir; bu üç kesik şeklin birleşimi tek bir bulanık çıktı oluşturur.

**4. Netleştirme (defuzzification).** Bulanık çıktı tek bir sayıya indirilir. En yaygın yöntem **ağırlık merkezidir** (centroid):

$$y^* = \frac{\int y\ \mu_{\text{çıktı}}(y)\,dy}{\int \mu_{\text{çıktı}}(y)\,dy}$$

**Terimler:**
- $\mu_{\text{çıktı}}(y)$: birleştirilmiş bulanık çıktının $y$ noktasındaki yüksekliği.
- $y^*$: çıktı şeklinin denge noktası; kartondan kesilmiş bu şekli parmağınızın ucunda dengede tutacağınız nokta.

Bu örnekte ağırlık merkezi **%58,2** çıkar; Python bölümünde aynı sonucu hem sıfırdan yazılmış kodla hem scikit-fuzzy kütüphanesiyle doğruladık.

**Sugeno tipi** çıkarımda kuralların çıktısı bir küme değil, bir sabittir (ya da girişlerin doğrusal bir fonksiyonu). Çıktılara kapalı 0, düşük 30, orta 55, yüksek 80 değerleri verilirse sonuç ateşlenme dereceleriyle ağırlıklı ortalamadır:

$$y^* = \frac{0{,}2 \times 30 + 0{,}2 \times 55 + 0{,}5 \times 55 + 0{,}33 \times 80}{0{,}2 + 0{,}2 + 0{,}5 + 0{,}33} = \frac{71{,}2}{1{,}23} \approx 57{,}7$$

İki yöntem bu girişte neredeyse aynı sonucu veriyor.

**Kısaca:** bulanık çıkarım girişleri bulanıklaştırır, kuralları VE ile değerlendirir, çıktıları birleştirir ve sonucu ağırlık merkezi ya da ağırlıklı ortalamayla tek bir sayıya indirir.

## Simülasyon: klima kontrolcüsü

<!-- sim -->

**Grafik nasıl okunur?** Üstteki iki grafik sıcaklık ve nem için üyelik fonksiyonlarıdır; kesikli dikey çizgi şu anki giriş, renkli noktalar ve yanlarındaki sayılar girişin her kümeye üyelik derecesidir. Tablo on kuralın her birini ve ateşlenme derecesini (çubuk) gösterir; hiç ateşlenmeyen kurallar soluktur. Alttaki grafikte kesikli çizgiler beş çıktı kümesidir; mor alan kesilip birleştirilmiş bulanık çıktı, kırmızı çizgi netleştirilmiş sonuçtur. Sugeno seçilirse mor alan yerine her çıktı sabitinin ağırlığını gösteren dikey çubuklar çizilir. En alttaki ısı haritası **kontrol yüzeyidir**: her sıcaklık ve nem için kontrolcünün verdiği güç (mor %0, sarı %100).

Simülasyonda dikkat çeken üç şey var:

- **Yumuşaklık.** Kontrol yüzeyi kesintisizdir. "26 °C'nin üstündeyse aç, altındaysa kapat" gibi keskin bir kural odada sürekli açılıp kapanmaya (salınıma) yol açar; bulanık kontrolcü ise gücü kademeli değiştirir.
- **Ağırlık merkezi uçlara ulaşamaz.** 20 °C ve %30 nemde ateşlenen tek çıktı "kapalı" olduğu halde sonuç %0 değil, %7,7'dir; en sıcak ve nemli köşede de %100 değil %95,1'dir. Çünkü bir üçgenin ağırlık merkezi kenarında olamaz. Çözüm: uçtaki kümeleri aralığın dışına taşan omuzlar (yamuk) olarak tanımlamak, ya da uçlarda Sugeno sabitleri kullanmak (Sugeno'da 20 °C ve %30 nemde sonuç tam %0).
- **Maksimumların ortası basamaklı.** Bu yöntem sadece en yüksek bölgeye baktığı için çıktı girişle birlikte sıçrayabilir; yüzeyde basamaklar görünür. Kontrol için ağırlık merkezi ya da Sugeno daha uygundur.

**Kısaca:** bulanık kontrolcü yumuşak bir kontrol yüzeyi üretir; ağırlık merkezinin uçlara ulaşamaması gibi ayrıntılar kümelerin tasarımıyla düzeltilir.

## Mamdani mi, Sugeno mu?

| | Mamdani | Sugeno (Takagi-Sugeno-Kang) |
|---|---|---|
| Kural çıktısı | Bulanık küme ("güç orta") | Sabit ya da girişlerin doğrusal fonksiyonu |
| Netleştirme | Ağırlık merkezi vb. (sayısal integral) | Ağırlıklı ortalama (tek satır) |
| Yorumlanabilirlik | Çok yüksek; kurallar tamamen insan dilinde | Biraz daha düşük; çıktılar sayı |
| Hız | Daha yavaş | Çok hızlı |
| Veriden öğrenme | Zor | Kolay; ANFIS gibi yöntemlerle katsayılar optimize edilir |

Uzman bilgisini olduğu gibi aktarmak ve açıklamak önemliyse Mamdani, hız ya da veriden ayarlama önemliyse Sugeno tercih edilir.

**ANFIS** (adaptive neuro-fuzzy inference system, Jang 1993), Sugeno tipi bir bulanık sistemi bir sinir ağı gibi katmanlara yazar ve üyelik fonksiyonlarının parametrelerini ve kural çıktılarını veriden gradyan inişi ile öğrenir. Böylece hem veriden öğrenen hem de kuralları okunabilir kalan bir model elde edilir.

**Kısaca:** Mamdani okunabilirlik, Sugeno hız ve veriden öğrenme için uygundur; ANFIS Sugeno sistemlerinin parametrelerini sinir ağı gibi eğitir.

## Bulanıklık ve olasılık aynı şey mi?

İkisi de 0 ile 1 arasında sayılar kullandığı için sık karıştırılır, ama farklı soruları cevaplarlar:

- **Olasılık belirsizliği ölçer:** "Yarın yağmur yağacak mı?" Olay ya olacak ya olmayacak; bilmediğimiz için olasılık veririz. Yarın geldiğinde belirsizlik kaybolur.
- **Bulanıklık muğlaklığı ölçer:** "Bu oda sıcak mı?" Odanın sıcaklığını tam olarak bilsek bile (27 °C) "sıcak" kavramı keskin değildir. Bilgi arttıkça muğlaklık kaybolmaz.

Bir örnek: bir şişedeki suyun "içilebilir" kümesine üyeliği 0,9 ise su neredeyse tamamen içilebilir niteliktedir. İçilebilir olma olasılığı 0,9 ise ondan on şişeden biri gerçekten zehirli olabilir. İki ifade çok farklı kararlara yol açar.

Kaynaklar bu konuda tam bir uzlaşı içinde değildir. Zadeh ve Kosko gibi bulanık mantık savunucuları bulanıklığın olasılıkla ifade edilemeyen bir belirsizlik türü olduğunu savunur. Lindley gibi Bayesçi istatistikçiler ise her türlü belirsizliğin tutarlı biçimde ancak olasılıkla ifade edilebileceğini ve bulanık mantığın bazı durumlarda tutarsız sonuçlar verebileceğini ileri sürmüştür. Pratikte iki araç farklı işlere yarar: bulanık mantık kural tabanlı kontrol ve insan dilindeki kavramları modellemek için, olasılık ise veriden belirsizliği ölçmek ve tahmin yapmak için kullanılır ([olasılığın temelleri](#olasilik-temel)).

**Kısaca:** olasılık bir olayın olup olmayacağına dair bilgi eksikliğini, bulanıklık bir kavramın sınırının muğlaklığını ölçer; ikisinin ilişkisi literatürde hâlâ tartışmalıdır.

## Bulanık kümeleme: fuzzy c-means

Bulanık küme fikri kümelemede de kullanılır. [K-means](#kmeans) her noktayı tek bir kümeye atar. **Bulanık c-ortalamalar** (fuzzy c-means, Bezdek 1981) ise her noktaya her kümeye bir üyelik derecesi verir:

$$u_{ik} = \left( \sum_{j=1}^{c} \left( \frac{\lVert x_i - v_k \rVert}{\lVert x_i - v_j \rVert} \right)^{\frac{2}{m-1}} \right)^{-1}$$

**Terimler:**
- $u_{ik}$: $i$. noktanın $k$. kümeye üyeliği; bir noktanın üyelikleri toplamı 1'dir.
- $v_k$: $k$. kümenin merkezi; üyeliklerle ağırlıklandırılmış ortalama olarak güncellenir.
- $m$: bulanıklık katsayısı (genellikle 2); büyüdükçe üyelikler birbirine yaklaşır, 1'e yaklaştıkça k-means'e döner.
- $c$: küme sayısı.

Python bölümünde bir kahve zincirinin müşterilerini haftalık ziyaret ve ortalama sepet tutarına göre üç gruba ayırdık. Tipik bir küçük sepetli müşterinin üyelikleri (0,82; 0,15; 0,02) çıktı; iki grubun arasında duran bir müşterininki ise (0,19; 0,64; 0,17). K-means bu müşteriyi kesin olarak orta gruba koyardı. Fuzzy c-means ise ne kadar "arada" olduğunu söyler; bu bilgi örneğin pazarlamada sınırdaki müşterilere iki grubun kampanyasını birlikte sunmak için kullanılabilir. [GMM](#gmm) de benzer yumuşak atamalar yapar, ama onlar olasılıktır ve bir dağılım modelinden gelir.

**Kısaca:** fuzzy c-means her noktaya her kümeye bir üyelik derecesi verir; sınırdaki noktaları k-means'ten daha dürüst temsil eder.

## Python ile

```python
import numpy as np, pandas as pd
import skfuzzy as fuzz
from skfuzzy import control as ctrl

# Üyelik fonksiyonları: yamuk (a, b, c, d) ve üçgen (a, b, c) = yamuk (a, b, b, c)
def trap(x, a, b, c, d):
    x = np.asarray(x, float)
    up = np.ones_like(x) if b == a else (x - a) / (b - a)        # yükselen kenar
    down = np.ones_like(x) if d == c else (d - x) / (d - c)      # alçalan kenar
    return np.clip(np.minimum(up, down), 0, 1) * ((x >= a) & (x <= d))
def tri(x, a, b, c): return trap(x, a, b, b, c)

TEMP = {'cold': (trap, 15, 15, 18, 22), 'mild': (tri, 18, 23, 28), 'warm': (tri, 24, 29, 34), 'hot': (trap, 30, 35, 40, 40)}
HUM = {'dry': (trap, 20, 20, 35, 50), 'normal': (tri, 35, 55, 75), 'humid': (trap, 60, 75, 90, 90)}
POWER = {'off': (tri, 0, 0, 20), 'low': (tri, 10, 30, 50), 'medium': (tri, 35, 55, 75), 'high': (tri, 60, 80, 100), 'max': (tri, 85, 100, 100)}
RULES = [('cold', None, 'off'), ('mild', 'dry', 'off'), ('mild', 'normal', 'low'), ('mild', 'humid', 'medium'),
         ('warm', 'dry', 'low'), ('warm', 'normal', 'medium'), ('warm', 'humid', 'high'),
         ('hot', 'dry', 'high'), ('hot', 'normal', 'high'), ('hot', 'humid', 'max')]
mu = lambda spec, x: float(spec[0](x, *spec[1:])) if np.ndim(x) == 0 else spec[0](x, *spec[1:])
y = np.linspace(0, 100, 1001)

def mamdani(t, h, verbose=False):
    agg = np.zeros_like(y); fired = []
    for tt, hh, out in RULES:
        w = mu(TEMP[tt], t) if hh is None else min(mu(TEMP[tt], t), mu(HUM[hh], h))   # VE = min
        if w > 0: fired.append((tt, hh, out, round(float(w), 3)))
        agg = np.maximum(agg, np.minimum(w, mu(POWER[out], y)))                       # kes ve birleştir (max)
    if verbose: print('rules that fire:', fired)
    return (agg * y).sum() / agg.sum()                                                 # ağırlık merkezi

# 1) El örneği: 27 °C, %65 nem
print('temperature memberships:', {k: round(float(mu(s, 27)), 3) for k, s in TEMP.items()})
print('humidity memberships:', {k: round(float(mu(s, 65)), 3) for k, s in HUM.items()})
print(f'Mamdani (centroid) compressor power: {mamdani(27, 65, verbose=True):.1f}%')
CONST = {'off': 0, 'low': 30, 'medium': 55, 'high': 80, 'max': 100}                    # Sugeno: her çıktı bir sabit
w = [(mu(TEMP[a], 27) if b is None else min(mu(TEMP[a], 27), mu(HUM[b], 65)), CONST[o]) for a, b, o in RULES]
print(f'Sugeno (weighted average) power: {sum(a * c for a, c in w) / sum(a for a, c in w):.1f}%')

# 2) Aynı sistem scikit-fuzzy ile (çapraz kontrol)
temp = ctrl.Antecedent(np.arange(15, 40.01, 0.1), 'temp'); hum = ctrl.Antecedent(np.arange(20, 90.01, 0.1), 'hum')
power = ctrl.Consequent(y, 'power')
for var, sets in ((temp, TEMP), (hum, HUM), (power, POWER)):
    for name, (f, *p) in sets.items(): var[name] = (fuzz.trimf if f is tri else fuzz.trapmf)(var.universe, p)
rules = [ctrl.Rule(temp[a] if b is None else temp[a] & hum[b], power[o]) for a, b, o in RULES]
sim = ctrl.ControlSystemSimulation(ctrl.ControlSystem(rules)); sim.input['temp'] = 27; sim.input['hum'] = 65; sim.compute()
print(f'scikit-fuzzy: {sim.output["power"]:.1f}%')

# 3) Kontrol yüzeyi: girişler yavaş değişince çıkış da yavaş değişir
grid = pd.DataFrame([[round(mamdani(t, h)) for t in (20, 24, 27, 30, 33, 36)] for h in (30, 50, 65, 80)],
                    index=['30% hum', '50% hum', '65% hum', '80% hum'], columns=['20°C', '24°C', '27°C', '30°C', '33°C', '36°C'])
print(grid)

# 4) Bulanık c-ortalamalar: bir kahve zincirinin müşterileri (haftalık ziyaret, ortalama sepet TL)
rng = np.random.default_rng(3)
X = np.vstack([rng.normal(c, s, (60, 2)) for c, s in [((1, 60), (0.4, 12)), ((4, 90), (0.6, 15)), ((6, 220), (0.8, 25))]])
X = np.vstack([X, [[3.2, 150]]])                                     # iki grubun arasında bir müşteri
Z = (X - X.mean(0)) / X.std(0)
cntr, U, *_ = fuzz.cluster.cmeans(Z.T, c=3, m=2, error=1e-6, maxiter=500, seed=0)
order = np.argsort(cntr[:, 1]); U = U[order]                         # kümeleri sepet büyüklüğüne göre sırala
print('memberships of the in-between customer (small, medium, large basket):', U[:, -1].round(2))
print('memberships of a typical small-basket customer:', U[:, 0].round(2))
```

Çıktı:

```
temperature memberships: {'cold': 0.0, 'mild': 0.2, 'warm': 0.6, 'hot': 0.0}
humidity memberships: {'dry': 0.0, 'normal': 0.5, 'humid': 0.333}
rules that fire: [('mild', 'normal', 'low', 0.2), ('mild', 'humid', 'medium', 0.2), ('warm', 'normal', 'medium', 0.5), ('warm', 'humid', 'high', 0.333)]
Mamdani (centroid) compressor power: 58.2%
Sugeno (weighted average) power: 57.7%
scikit-fuzzy: 58.2%
         20°C  24°C  27°C  30°C  33°C  36°C
30% hum     8     7    27    30    65    80
50% hum    22    30    48    55    73    80
65% hum    33    40    58    65    74    81
80% hum    38    55    73    80    86    95
memberships of the in-between customer (small, medium, large basket): [0.19 0.64 0.17]
memberships of a typical small-basket customer: [0.82 0.15 0.02]
```

Kodun önemli noktaları: el örneğinin bütün sayıları (üyelikler, ateşlenen kurallar, %58,2 ve %57,7) kodla doğrulanıyor ve scikit-fuzzy aynı sistemi aynı sonuçla hesaplıyor. Kontrol yüzeyi tablosunda iki ayrıntı görülür. Birincisi, 20 °C'de bile güç %0 değil, çünkü ağırlık merkezi uçlara ulaşamaz. İkincisi, %30 nemde 20 °C'den 24 °C'ye çıkarken güç %8'den %7'ye çok az düşüyor. Bu, iki kuralın el değiştirdiği bölgede ağırlık merkezinin yaptığı küçük bir oynamadır. Gerçek bir kontrolcüde yüzeyin böyle ayrıntılarını mutlaka çizip kontrol etmek gerekir.

## Sık görülen sorunlar ve nasıl çözülür?

**Kural sayısı patlıyor.** 3 girişin her biri 5 kümeye bölünürse $5^3 = 125$ kural gerekir; 6 girişte 15.625. *Çözüm:* girişleri azaltmak, hiyerarşik bulanık sistemler (küçük sistemlerin çıktısını başka bir sisteme giriş yapmak), kuralları veriden çıkarmak (ANFIS, bulanık karar ağaçları).

**Kontrolcü uçlara ulaşamıyor.** Ağırlık merkezi en uçtaki kümelerin ortasında kalır. *Çözüm:* uç kümeleri aralığın dışına uzanan omuzlarla tanımlamak, uçlarda tekil (singleton) çıktılar ya da Sugeno sabitleri kullanmak.

**Çıktı basamaklı ya da titrek.** Maksimumların ortası gibi yöntemler ani sıçramalar üretir. *Çözüm:* ağırlık merkezi ya da Sugeno; kümelerin yeterince örtüşmesini sağlamak (komşu kümeler genellikle 0,5 civarında kesişmeli).

**Üyelik fonksiyonlarını kim belirleyecek?** Uzmana sormak öznel ve tutarsız olabilir. *Çözüm:* uzmanın görüşünü başlangıç noktası almak, sonra veriden ayarlamak (ANFIS, genetik algoritma ile parametre optimizasyonu); farklı uzmanların görüşlerini karşılaştırmak.

**Kurallar arasında boşluk var.** Bazı giriş kombinasyonlarında hiçbir kural ateşlenmez ve çıktı tanımsız kalır. *Çözüm:* girdi uzayını tamamen kapsayan, örtüşen kümeler; kontrol yüzeyini çizip boş bölgeleri aramak; varsayılan bir kural eklemek.

**Bulanık mantıkla belirsizliği modellemeye çalışmak.** Veriden öğrenilen bir tahmin ya da risk modeli gerekiyorsa bulanık kurallar istatistiksel bir modelin yerini tutmaz. *Çözüm:* belirsizlik için olasılık ve istatistiksel modeller, uzman kurallarını açıkça kodlamak için bulanık mantık; ikisini birleştiren yöntemler (bulanık kurallardan çıkan özellikleri bir modele vermek).

**Kısaca:** bulanık sistemlerin sorunları kural patlaması, uçlara ulaşamama, basamaklı çıktılar, öznel üyelik fonksiyonları ve kapsanmayan bölgelerdir; çareleri iyi tasarlanmış kümeler, Sugeno, veriden ayarlama ve kontrol yüzeyini incelemektir.

## Kendini sına

<details><summary>1. "Yüksek fiyat" kümesi yamuk(x; 100, 150, 300, 300). 120 TL'lik bir ürünün üyeliği nedir? 200 TL'lik?</summary>

120 TL: $(120 - 100)/(150 - 100) = 0{,}4$. 200 TL: düz bölgede, üyelik 1.
</details>

<details><summary>2. μ_A = 0,7 ve μ_B = 0,4. A VE B (minimum ve çarpımla), A VEYA B ve A DEĞİL nedir?</summary>

Minimum: 0,4; çarpım: 0,28. VEYA (maksimum): 0,7. A DEĞİL: 0,3.
</details>

<details><summary>3. İki kural ateşlendi: ağırlığı 0,6 olan kural çıktıyı 40 diyor, ağırlığı 0,2 olan kural 90 diyor (Sugeno). Sonuç nedir?</summary>

$(0{,}6 \times 40 + 0{,}2 \times 90)/(0{,}6 + 0{,}2) = (24 + 18)/0{,}8 = 52{,}5$.
</details>

<details><summary>4. Bir hastanın "ateşli" kümesine üyeliği 0,8. Bu, hastanın ateşli olma olasılığının %80 olduğu anlamına mı gelir?</summary>

Hayır. Üyelik 0,8, hastanın ölçülen sıcaklığının (örneğin 37,8 °C) "ateşli" kavramına büyük ölçüde uyduğunu söyler; sıcaklık bilindiği için belirsizlik yoktur, kavram muğlaktır. Olasılık ise bilinmeyen bir şey hakkındaki belirsizliği ölçer.
</details>

<details><summary>5. 4 girişli bir bulanık sistemde her giriş 5 kümeye bölünürse tam bir kural tabanında kaç kural olur? Bu sorunu nasıl hafifletirsin?</summary>

$5^4 = 625$ kural. Girişleri azaltmak, hiyerarşik sistemler kurmak, sadece önemli kombinasyonlar için kural yazmak ya da kuralları veriden öğrenmek (ANFIS) bu sorunu hafifletir.
</details>

<details><summary>6. Fuzzy c-means'te bulanıklık katsayısı m çok büyük seçilirse ne olur?</summary>

Üyelikler birbirine çok yaklaşır; $m \to \infty$ iken her noktanın her kümeye üyeliği $1/c$'ye gider ve kümeler ayırt edilemez hale gelir. $m \to 1$ iken ise üyelikler 0 ve 1'e yaklaşır ve yöntem k-means gibi davranır.
</details>

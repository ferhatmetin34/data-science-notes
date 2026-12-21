[Linear programming](#linear-programming) ve [dynamic programming](#dynamic-programming) sayfalarında verilerin bilindiğini varsaydık: talep 30 birimdi, süre 4 saatti. Gerçekte yarınki talep, bir müşterinin ne zaman geleceği ya da bir işin kaç dakika süreceği bugün bilinmez. **Stochastic optimization**, bazı parametreleri rastgele değişken olan problemlerde, olası bütün sonuçları hesaba katarak en iyi kararı bulma işidir. Rastgelelik amaç fonksiyonunu da rastgele yapar, bu yüzden "en iyi" artık tek bir sayı değil, bir dağılımın özetidir: çoğunlukla **beklenen değer** (expected value), bazen bir risk ölçüsü.

Bu sayfa üç aracı birlikte anlatır, çünkü OR'da belirsizlikle uğraşırken üçü yan yana kullanılır. **Newsvendor modeli** ve **two-stage stochastic programming** belirsizlik altında bugün ne kadar kaynak ayıracağımıza karar verir. **Queueing theory** (kuyruk teorisi) rastgele gelen işlerin rastgele sürelerde yapıldığı sistemlerin, örneğin bir banka şubesinin ya da bir çağrı merkezinin, ne kadar bekleteceğini formüllerle hesaplar. **Discrete-event simulation** ise formülün olmadığı ya da varsayımların tutmadığı durumlarda sistemi bilgisayarda binlerce kez çalıştırarak aynı soruları cevaplar.

**Kısaca:** stochastic optimization belirsiz parametreler altında beklenen sonucu en iyi yapar; newsvendor ve two-stage modeller kapasite kararını, queueing theory beklemeyi, simulation ise formülün yetmediği yeri çözer.

## Belirsizlik altında karar: neden ortalama yetmez?

İlk akla gelen yaklaşım rastgele parametreyi ortalamasıyla değiştirip deterministik problemi çözmektir. Bu, **expected value problem** (EV) olarak bilinir ve çoğunlukla yanlış karar verir. Sebep Jensen eşitsizliğidir: maliyet fonksiyonu talebin doğrusal olmayan bir fonksiyonuysa, ortalama talepteki maliyet beklenen maliyete eşit değildir. Eksik kalmanın maliyeti fazla kalmanın maliyetinden farklıysa (birinde müşteri kaybedilir, diğerinde ürün çöpe gider), en iyi karar ortalamadan o yöne kayar.

Biçimsel olarak çözmek istediğimiz problem şudur:

$$
\min_{x \in X} \; \mathbb{E}_\xi\big[F(x, \xi)\big]
$$

**Terimler:**
- $x$: bugün, belirsizlik çözülmeden önce verilen karar (sipariş miktarı, kapasite).
- $X$: $x$ için izin verilen değerler, yani feasible set.
- $\xi$: rastgele parametre (talep, servis süresi); dağılımı bilindiği varsayılır.
- $F(x, \xi)$: karar $x$ iken $\xi$ gerçekleşirse ortaya çıkan maliyet.
- $\mathbb{E}_\xi[\cdot]$: $\xi$'nin dağılımı üzerinden beklenen değer.

**Kısaca:** belirsizlik altında amaç beklenen maliyettir; parametreyi ortalamasıyla değiştirmek maliyet asimetrik olduğunda yanlış karar verir.

## Newsvendor modeli

**Newsvendor modeli**, tek dönemlik bir stok kararıdır: satılmayan ürün dönem sonunda değerini kaybeder, eksik kalan talep kaybolur. Gazete, simit, taze çiçek, bir konser için basılan program ya da bir kampanya için ayrılan bütçe bu yapıdadır. İki maliyet vardır: bir birim eksik kalmanın maliyeti $c_u$ (underage, kaçan kâr) ve bir birim fazla kalmanın maliyeti $c_o$ (overage, çöpe giden ürün). Sipariş $q$'yu bir birim artırmak, talep $q$'dan büyükse $c_u$ kazandırır, küçükse $c_o$ kaybettirir. En iyi noktada bu iki beklenen etki dengelenir:

$$
c_u \, P(D > q^*) = c_o \, P(D \le q^*) \quad\Longrightarrow\quad F(q^*) = \frac{c_u}{c_u + c_o}
$$

**Terimler:**
- $D$: rastgele talep; $F$ onun cumulative distribution function'ı (CDF), yani $F(q) = P(D \le q)$.
- $c_u = p - c$: satış fiyatı $p$ eksi birim maliyet $c$; kaçan her satışın bedeli.
- $c_o = c - s$: birim maliyet eksi hurda değeri $s$; satılmayan her birimin bedeli.
- $\frac{c_u}{c_u + c_o}$: **critical ratio**; en iyi sipariş, talebin bu kantilidir.

Talep normal dağılımlıysa $q^* = \mu + \sigma\, z_{CR}$ olur; $z_{CR}$ standart normalin critical ratio kantilidir. Critical ratio 0,5'ten büyükse sipariş ortalamanın üstüne, küçükse altına çıkar.

**Elle örnek: simitçi.** Bir simit 15 TL'ye satılıyor, maliyeti 5 TL, akşam kalan simit 1 TL'ye hayvan yemi olarak gidiyor. Günlük talep ortalaması 200, standart sapması 40 olan normal dağılım. Adımlar:

| Adım | Hesap | Sonuç |
|---|---|---|
| 1 | $c_u = 15 - 5$ | 10 TL |
| 2 | $c_o = 5 - 1$ | 4 TL |
| 3 | $CR = 10 / (10 + 4)$ | 0,714 |
| 4 | $z_{0{,}714}$ | 0,566 |
| 5 | $q^* = 200 + 40 \times 0{,}566$ | 222,6 simit |

Ortalamayı (200) pişirmek yerine yaklaşık 23 simit fazla pişirmek beklenen kârı 1776'dan 1810 TL'ye çıkarır; çok fazla pişirmek (260) ise 1744'e düşürür. Eksik kalmak fazla kalmaktan 2,5 kat pahalı olduğu için en iyi karar yukarı kayar.

**Kısaca:** newsvendor'da en iyi sipariş talebin critical ratio kantilidir; eksik kalmak pahalıysa sipariş ortalamanın üstüne çıkar.

## Two-stage stochastic programming

Newsvendor tek değişkenli bir örnektir. Genel hâli **two-stage stochastic programming**'dir: ilk aşamada belirsizlik çözülmeden bir karar $x$ verilir (here-and-now); sonra $\xi$ gerçekleşir ve ikinci aşamada eksikleri kapatan bir **recourse** (telafi) kararı $y$ verilir (wait-and-see).

$$
\min_{x} \; c^\top x + \mathbb{E}_\xi\big[Q(x, \xi)\big], \qquad Q(x, \xi) = \min_{y \ge 0} \{\, q^\top y \;:\; W y = h(\xi) - T x \,\}
$$

**Terimler:**
- $c^\top x$: ilk aşama kararının kesin maliyeti.
- $Q(x, \xi)$: **recourse function**; $x$ verilmişken ve $\xi$ gerçekleşmişken telafinin en düşük maliyeti.
- $y$: ikinci aşama kararı (acil alım, fazla mesai, hurdaya çıkarma).
- $q$: telafi kararlarının birim maliyetleri.
- $W, T, h(\xi)$: ikinci aşama kısıtlarının katsayıları; $h(\xi)$ rastgele sağ taraf (talep).

Senaryolar sonluysa (her $\xi_s$ olasılığı $\pi_s$ ile), beklenen değer bir toplama dönüşür ve problem büyük ama sıradan bir linear program olur. Buna **extensive form** (deterministic equivalent) denir: her senaryo için ayrı bir $y_s$ değişkeni tanımlanır, $x$ bütün senaryolarda aynıdır.

```mermaid
flowchart LR
  X["1. aşama: x porsiyon sipariş et<br/>maliyet 4·x"] --> S1["talep 60 (olasılık 0,2)"]
  X --> S2["talep 100 (olasılık 0,3)"]
  X --> S3["talep 140 (olasılık 0,5)"]
  S1 --> R1["2. aşama: artanı 1'den sat"]
  S2 --> R2["2. aşama: eksikse acil al (9), artarsa sat (1)"]
  S3 --> R3["2. aşama: eksiği acil al (9)"]
```

**Elle örnek: ikram firması.** Firma porsiyonları bir gün önceden 4 TL'den sipariş ediyor. Ertesi gün eksik kalırsa acil olarak 9 TL'den alıyor, artanı 1 TL'ye bir hayır kurumuna veriyor. Talep 60, 100 ya da 140 porsiyon; olasılıkları 0,2, 0,3 ve 0,5. Ortalama talep 112'dir. İki adayı karşılaştıralım:

| Senaryo | Olasılık | $x = 112$ (EV kararı): 2. aşama | maliyet | $x = 140$: 2. aşama | maliyet |
|---|---|---|---|---|---|
| Talep 60 | 0,2 | 52 artar | $-52$ | 80 artar | $-80$ |
| Talep 100 | 0,3 | 12 artar | $-12$ | 40 artar | $-40$ |
| Talep 140 | 0,5 | 28 acil alım | $+252$ | 0 | 0 |
| **Beklenen 2. aşama** | | | $-10{,}4 - 3{,}6 + 126 = 112$ | | $-16 - 12 = -28$ |
| **Toplam** | | $448 + 112$ | **560** | $560 - 28$ | **532** |

140 porsiyon sipariş etmek beklenen maliyeti 560'tan 532'ye düşürür. Bu, newsvendor sonucuyla tutarlıdır: $c_u = 9 - 4 = 5$, $c_o = 4 - 1 = 3$, critical ratio $5/8 = 0{,}625$; talebin 0,625 kantili 140'tır.

Bu iki karar üç ölçüyü tanımlar:

$$
\text{VSS} = \text{EEV} - \text{RP}, \qquad \text{EVPI} = \text{RP} - \text{WS}
$$

**Terimler:**
- **RP** (recourse problem): stochastic modelin en iyi beklenen maliyeti; burada 532.
- **EEV** (expected result of the EV solution): ortalama talebe göre verilen kararın gerçek beklenen maliyeti; burada 560.
- **WS** (wait-and-see): her senaryoyu önceden bilseydik ulaşacağımız beklenen maliyet; burada $0{,}2 \cdot 240 + 0{,}3 \cdot 400 + 0{,}5 \cdot 560 = 448$.
- **VSS** (value of the stochastic solution): belirsizliği modellemenin kazancı; 28 TL.
- **EVPI** (expected value of perfect information): mükemmel bir tahminin en fazla değeri; 84 TL. Bir talep tahmin projesine 84 TL'den fazla ödemek anlamsızdır.

Her zaman $\text{WS} \le \text{RP} \le \text{EEV}$ sıralaması geçerlidir (Birge ve Louveaux). Senaryo sayısı çok büyükse ya da dağılım sürekliyse **sample average approximation** (SAA) kullanılır: dağılımdan $N$ örnek çekilir, beklenen değer örneklem ortalamasıyla değiştirilir ve ortaya çıkan senaryolu problem çözülür. $N$ büyüdükçe SAA çözümü gerçek çözüme yakınsar ve sapması kabaca $1/\sqrt{N}$ hızında küçülür.

**Kısaca:** two-stage modelde bugünkü karar bütün senaryoların telafi maliyetine bakılarak verilir; VSS modellemenin, EVPI mükemmel bilginin değerini ölçer.

## Queueing theory

Bir **kuyruk sistemi** gelen müşterilerden, onlara hizmet veren bir ya da birkaç **server**'dan (gişe, çağrı temsilcisi, CPU) ve bekleme alanından oluşur. Kendall gösterimi sistemi üç harfle özetler: $A/S/c$, yani gelişlerin dağılımı, servis süresinin dağılımı ve server sayısı. M (Markovian) üstel dağılım, D sabit süre, G genel dağılım demektir. Gelişler Poisson süreciyse aralarındaki süreler üstel dağılır; bu "hafızasızlık" formülleri mümkün kılar.

**Little yasası** her kararlı kuyruk için geçerli, dağılımdan bağımsız bir eşitliktir:

$$
L = \lambda W
$$

**Terimler:**
- $L$: sistemdeki ortalama müşteri sayısı.
- $\lambda$: birim zamanda gelen ortalama müşteri sayısı (geliş hızı).
- $W$: bir müşterinin sistemde geçirdiği ortalama süre.

Aynı eşitlik yalnızca kuyruk için de yazılır: $L_q = \lambda W_q$. Örneğin bir şubede saatte 30 müşteri geliyor ve içeride ortalama 8 kişi varsa, her müşteri ortalama $8 / 30$ saat yani 16 dakika kalır.

**M/M/1.** Tek server, geliş hızı $\lambda$, servis hızı $\mu$ ve **utilization** $\rho = \lambda/\mu < 1$ için birth-death sürecinin denge denklemleri $\pi_n = (1-\rho)\rho^n$ verir. Buradan:

$$
L = \frac{\rho}{1 - \rho}, \qquad W = \frac{1}{\mu - \lambda}, \qquad W_q = \frac{\rho}{\mu - \lambda}
$$

**Terimler:**
- $\mu$: server'ın birim zamanda bitirebildiği iş sayısı.
- $\rho$: server'ın meşgul olduğu zamanın oranı; 1'i aşarsa kuyruk sonsuza büyür.
- $\pi_n$: sistemde tam $n$ müşteri olma olasılığı.
- $W_q$: kuyrukta bekleme süresi (servis hariç).

$\lambda = 8$, $\mu = 10$ müşteri/saat için $\rho = 0{,}8$, $L = 4$, $W = 30$ dakika, $W_q = 24$ dakikadır. $\rho$ 0,8'den 0,9'a çıkınca $W_q$ 24'ten 54 dakikaya fırlar: bekleme $1/(1-\rho)$ ile büyüdüğü için yüksek kullanım oranında küçük bir talep artışı beklemeyi katlar.

**M/M/c ve Erlang C.** $c$ server ve $a = \lambda/\mu$ (offered load) için bir müşterinin beklemek zorunda kalma olasılığı Erlang C formülüyle verilir:

$$
P(\text{bekleme}) = \frac{\dfrac{a^c}{c!}\dfrac{1}{1-\rho}}{\displaystyle\sum_{k=0}^{c-1}\frac{a^k}{k!} + \frac{a^c}{c!}\frac{1}{1-\rho}}, \qquad W_q = \frac{P(\text{bekleme})}{c\mu - \lambda}
$$

**Terimler:**
- $a = \lambda/\mu$: ortalama kaç server'ın meşgul olduğu (Erlang biriminde yük).
- $\rho = a/c$: server başına kullanım oranı.
- $c\mu - \lambda$: sistemin boş kapasitesi; küçüldükçe bekleme büyür.

**Elle örnek: banka şubesi.** Saatte 50 müşteri geliyor, bir gişe saatte 20 müşteriye bakıyor, yani $a = 2{,}5$. Kaç gişe açılmalı?

| Gişe $c$ | $\rho = 2{,}5/c$ | $P(\text{bekleme})$ | $W_q$ (dk) |
|---|---|---|---|
| 2 | 1,25 | 1 | sonsuz (kararsız) |
| 3 | 0,833 | 0,702 | 4,21 |
| 4 | 0,625 | 0,320 | 0,64 |
| 5 | 0,500 | 0,130 | 0,16 |

Üçüncüden dördüncü gişeye geçmek beklemeyi 4,21'den 0,64 dakikaya, yani altıda birine indirir; beşinci gişenin katkısı yalnızca yarım dakikadır. Kapasite kararlarında bu azalan getiri tipiktir.

**Değişkenliğin bedeli.** Servis süresi üstel değilse G/G/c için **Kingman** (ve Allen-Cuneen) yaklaşımı kullanılır:

$$
W_q^{G/G/c} \approx W_q^{M/M/c} \cdot \frac{c_a^2 + c_s^2}{2}
$$

**Terimler:**
- $c_a$: geliş aralıklarının coefficient of variation'ı (standart sapma / ortalama); Poisson gelişte 1.
- $c_s$: servis süresinin coefficient of variation'ı; üstel serviste 1, sabit serviste 0.

Servis süresi sabitlenirse ($c_s = 0$) bekleme yarıya iner. Kuyruğu kısaltmanın iki yolu vardır: kapasiteyi artırmak ($\rho$'yu düşürmek) ya da değişkenliği azaltmak (işleri standartlaştırmak). Kingman formülü ikisinin etkisini çarpım olarak gösterir.

**Kısaca:** Little yasası her kuyrukta geçerlidir; bekleme $1/(1-\rho)$ ile patlar, Erlang C gişe sayısını, Kingman formülü değişkenliğin bedelini hesaplar.

<!-- sim -->

**Grafik nasıl okunur?** Üstteki grafik simüle edilen 8 saatlik günde kuyrukta bekleyen kişi sayısını gösterir. Alttaki eğri formülle hesaplanan bekleme süresini kullanım oranı $\rho$'ya göre çizer; turuncu nokta şu anki ayardır. Tek bir günün simülasyonu formülden sapabilir, çünkü gün boş bir şubeyle başlar ve tek bir gün rastgeleliği tam yansıtmaz; Python bölümündeki uzun simülasyon formülle uyuşur. Gişe sayısını 3'ten 2'ye indirince $\rho$ 1'i geçer ve kuyruk gün boyunca büyür.

## Discrete-event simulation

Formüller belirli varsayımlar ister: Poisson gelişler, sabit hızlar, sınırsız bekleme alanı, kararlı durum. Gerçek bir şubede öğle saatinde yoğunluk artar, müşteriler uzun kuyruğu görünce vazgeçer, bazı işlemler iki gişe gerektirir. Böyle sistemler için **discrete-event simulation** (DES) kullanılır: sistem yalnızca olayların (geliş, servis başlangıcı, servis bitişi) olduğu anlarda değişir, bu yüzden zaman olaydan olaya atlanarak ilerletilir.

```mermaid
flowchart LR
  A["Olay listesinden en erken olayı al"] --> B{"Olay türü?"}
  B -->|geliş| C["Boş gişe varsa servise başlat, yoksa kuyruğa ekle; sıradaki gelişi planla"]
  B -->|servis bitişi| D["Kuyrukta bekleyen varsa servise al, yoksa gişe boşalır"]
  C --> E["İstatistikleri güncelle"]
  D --> E
  E --> A
```

Simülasyon bir ölçüm deneyidir, bu yüzden istatistiksel dikkat ister. İlk müşteriler boş bir sistemle karşılaştığı için bekleme süreleri düşük çıkar; bu **warm-up** dönemi atılır. Ardışık müşterilerin bekleme süreleri birbirine bağımlıdır, bu yüzden sıradan güven aralığı yanıltır; **batch means** yönteminde gözlemler büyük yığınlara bölünür ve yığın ortalamaları yaklaşık bağımsız kabul edilerek güven aralığı kurulur. İki tasarımı karşılaştırırken aynı rastgele sayıları kullanmak (**common random numbers**) farkın varyansını azaltır.

Simülasyon optimizasyonla birleştiğinde **simulation optimization** adını alır: amaç fonksiyonunun değeri yalnızca simülasyonla ölçülebilir. Her değerlendirme pahalı ve gürültülü olduğu için burada [Bayesian optimization](#bayesian-opt) ya da [metaheuristic](#heuristik-temel) yöntemler kullanılır.

**Kısaca:** DES sistemi olaydan olaya ilerletir; warm-up'ı atmak, batch means ile güven aralığı kurmak ve common random numbers kullanmak sonuçları güvenilir yapar.

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş |
|---|---|---|
| Amaç: beklenen değer mi risk mi? | Birge ve Louveaux beklenen maliyeti standart amaç olarak alır. | Shapiro, Dentcheva ve Ruszczyński riskten kaçınan kararlar için CVaR gibi risk ölçülerini önerir; beklenen değer kötü senaryoları gizleyebilir. |
| Belirsizliği modelleme | Stochastic programming dağılımın bilindiğini varsayar. | Robust optimization (Ben-Tal ve Nemirovski) dağılımı değil, bir belirsizlik kümesini kullanır ve en kötü durumu en iyi yapar. |
| Formül mü simülasyon mu? | Hillier ve Lieberman kapasite planlamasında kapalı formülleri (Erlang C) ilk araç olarak verir. | Law ve Kelton, gerçek sistemlerin varsayımları nadiren sağladığını, simülasyonun asıl araç olduğunu savunur. |
| Kingman yaklaşımı | Hopp ve Spearman (Factory Physics) onu üretim hatlarında pratik bir kural olarak kullanır. | Kuyruk teorisi kitapları onun yalnızca yüksek kullanım oranında doğru olduğunu, düşük $\rho$'da hata yapabildiğini vurgular. |

## Python ile

Kod beş adımdan oluşuyor. İlk adım simitçinin newsvendor kararını hesaplar ve üç sipariş miktarının beklenen kârını Monte Carlo ile karşılaştırır. İkinci adım ikram firmasının two-stage problemini OR-Tools GLOP ile extensive form olarak çözüp RP, EEV, WS, VSS ve EVPI'yı hesaplar. Üçüncü adım SAA çözümünün örneklem büyüklüğüyle nasıl yakınsadığını gösterir. Dördüncü adım banka şubesi için Erlang C tablosunu kurar. Beşinci adım aynı şubeyi heapq ile yazılmış bir discrete-event simulation ile çalıştırıp formülle karşılaştırır.

```python
import heapq, math
import numpy as np, pandas as pd
from scipy.stats import norm
from ortools.linear_solver import pywraplp

# 1) Newsvendor: simitçi (fiyat 15, maliyet 5, akşam kalan simit 1)
p, c, s = 15, 5, 1
cu, co = p - c, c - s                       # eksik kalma ve fazla kalma maliyeti
cr = cu / (cu + co)
mu, sd = 200, 40
q_opt = mu + sd * norm.ppf(cr)
def beklenen_kar(q, n=400_000, seed=0):
    D = np.random.default_rng(seed).normal(mu, sd, n).clip(min=0)
    return (p * np.minimum(q, D) + s * np.maximum(q - D, 0) - c * q).mean()
print("critical ratio:", round(cr, 3), "| q* =", round(q_opt, 1))
print(pd.DataFrame({"q": [200, round(q_opt, 1), 260],
                    "beklenen kâr": [round(beklenen_kar(q), 2) for q in [200, q_opt, 260]]}))

# 2) Two-stage stochastic program: ikram firması porsiyonu önceden sipariş ediyor
senaryo = pd.DataFrame({"talep": [60, 100, 140], "olasılık": [0.2, 0.3, 0.5]})
on_maliyet, acil_maliyet, hurda = 4, 9, 1
def coz(senaryolar, x_sabit=None):
    m = pywraplp.Solver.CreateSolver("GLOP")
    x = m.NumVar(0, 1e4, "x") if x_sabit is None else None
    toplam = on_maliyet * (x if x is not None else x_sabit)
    for i, (d, pr) in enumerate(senaryolar):
        y = m.NumVar(0, 1e4, f"acil{i}"); z = m.NumVar(0, 1e4, f"artan{i}")
        m.Add((x if x is not None else x_sabit) + y - z == d)   # talep karşılanır
        toplam += pr * (acil_maliyet * y - hurda * z)
    m.Minimize(toplam); m.Solve()
    return (x.solution_value() if x is not None else x_sabit), m.Objective().Value()
S = list(zip(senaryo.talep, senaryo.olasılık))
x_rp, RP = coz(S)                                        # recourse problem
x_ev, _ = coz([(float((senaryo.talep * senaryo.olasılık).sum()), 1.0)])  # ortalama talep
_, EEV = coz(S, x_ev)                                    # EV kararının gerçek beklenen maliyeti
WS = sum(pr * coz([(d, 1.0)])[1] for d, pr in S)        # her senaryoyu önceden bilseydik
print(pd.DataFrame({"ölçü": ["x (RP)", "x (EV)", "RP", "EEV", "WS", "VSS = EEV - RP", "EVPI = RP - WS"],
                    "değer": [x_rp, x_ev, RP, EEV, WS, EEV - RP, RP - WS]}).round(2))

# 3) SAA: örneklem büyüdükçe newsvendor kararı q*'a yaklaşır
rng = np.random.default_rng(1)
satir = []
for N in [10, 100, 1000, 10000]:
    qs = [np.quantile(rng.normal(mu, sd, N), cr) for _ in range(200)]   # SAA çözümü = örneklem kantili
    satir.append({"N": N, "ortalama q": round(np.mean(qs), 1), "q std": round(np.std(qs), 2)})
print(pd.DataFrame(satir))

# 4) M/M/c: Erlang C formülü (λ = 50 müşteri/saat, μ = 20 müşteri/saat)
def erlang_c(lam, mu_, c_):
    a = lam / mu_; rho = a / c_
    toplam = sum(a ** k / math.factorial(k) for k in range(c_))
    son = a ** c_ / math.factorial(c_) / (1 - rho)
    pw = son / (toplam + son)
    return pw, pw / (c_ * mu_ - lam)                       # bekleme olasılığı, Wq (saat)
print(pd.DataFrame([{"gişe": k, "ρ": round(50 / (20 * k), 3),
                     "P(bekleme)": round(erlang_c(50, 20, k)[0], 3),
                     "Wq (dk)": round(erlang_c(50, 20, k)[1] * 60, 2)} for k in [3, 4, 5]]))

# 5) Discrete-event simulation: aynı sistem, olay listesi (heapq) ile
def simule(lam, mu_, c_, n_musteri=200_000, isinma=10_000, seed=0):
    r = np.random.default_rng(seed)
    gelis = np.cumsum(r.exponential(1 / lam, n_musteri))
    servis = r.exponential(1 / mu_, n_musteri)
    bos = [0.0] * c_                                       # her gişenin boşalacağı an
    heapq.heapify(bos); bekleme = []
    for t, sv in zip(gelis, servis):
        ilk = heapq.heappop(bos)
        basla = max(t, ilk); bekleme.append(basla - t)
        heapq.heappush(bos, basla + sv)
    w = np.array(bekleme[isinma:]) * 60
    yigin = w[: len(w) // 20 * 20].reshape(20, -1).mean(axis=1)      # 20 batch ile güven aralığı
    return w.mean(), 1.96 * yigin.std(ddof=1) / math.sqrt(20)
for k in [3, 4]:
    m_, h = simule(50, 20, k)
    print(f"{k} gişe: simülasyon Wq = {m_:.2f} ± {h:.2f} dk | Erlang C = {erlang_c(50, 20, k)[1] * 60:.2f} dk")
```

Çıktı:

```
critical ratio: 0.714 | q* = 222.6
       q  beklenen kâr
0  200.0       1776.22
1  222.6       1809.57
2  260.0       1743.67
             ölçü  değer
0          x (RP)  140.0
1          x (EV)  112.0
2              RP  532.0
3             EEV  560.0
4              WS  448.0
5  VSS = EEV - RP   28.0
6  EVPI = RP - WS   84.0
       N  ortalama q  q std
0     10       219.4  15.63
1    100       221.8   5.16
2   1000       222.4   1.76
3  10000       222.6   0.52
   gişe      ρ  P(bekleme)  Wq (dk)
0     3  0.833       0.702     4.21
1     4  0.625       0.320     0.64
2     5  0.500       0.130     0.16
3 gişe: simülasyon Wq = 4.26 ± 0.29 dk | Erlang C = 4.21 dk
4 gişe: simülasyon Wq = 0.64 ± 0.04 dk | Erlang C = 0.64 dk
```

Newsvendor kararı elle bulduğumuz 222,6 simittir. GLOP two-stage problemde 140 porsiyonu seçer; VSS 28 ve EVPI 84 TL, elle yaptığımız tabloyla aynıdır. SAA'da örneklem 10'dan 10.000'e çıkınca kararın standart sapması 15,6'dan 0,5'e iner; 100 kat büyük örneklem sapmayı yaklaşık 10'da birine indirir, $1/\sqrt{N}$ kuralı. 200.000 müşterilik simülasyon üç gişe için 4,26 ± 0,29 dakika verir; Erlang C'nin 4,21 dakikası güven aralığının içindedir.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Ortalamayla planlamak | Gerçek maliyet plandakinden hep yüksek çıkıyor | Senaryolu model kur; VSS'yi hesaplayarak farkın büyüklüğünü göster. |
| Yanlış talep dağılımı | Model sık sık eksik ya da fazla stok bırakıyor | Geçmiş veriye dağılım uydur, kayıp satışları (censored demand) hesaba kat; dağılım belirsizse robust optimization dene. |
| Çok fazla senaryo | Extensive form çözülemeyecek kadar büyük | SAA ile örnekle, senaryo azaltma (scenario reduction) uygula ya da Benders decomposition (L-shaped method) kullan. |
| Ortalama beklemeye bakmak | Ortalama iyi ama müşteriler şikâyet ediyor | Kuyruk süresinin yüzdelik dilimlerine (örneğin %90) ve $P(\text{bekleme})$'ye bak; hizmet seviyesi hedefi koy. |
| $\rho$'yu 1'e çok yakın planlamak | Küçük bir talep artışında kuyruk patlıyor | Kapasiteyi $\rho \approx 0{,}8$ civarında tut ya da değişkenliği azalt. |
| Simülasyonda warm-up ve bağımlılık | Sonuç koşudan koşuya çok değişiyor, güven aralığı dar ama yanlış | Warm-up dönemini at, batch means ya da bağımsız tekrarlar kullan, common random numbers ile karşılaştır. |

## Kendini sına

1. Simitçide hurda değeri 1 TL yerine 4 TL olsaydı critical ratio ve sipariş nasıl değişirdi?
2. Neden her zaman $\text{WS} \le \text{RP} \le \text{EEV}$ olur? Her eşitsizliği bir cümleyle açıkla.
3. İkram firmasında acil alım fiyatı 9 yerine 5 TL olsaydı en iyi sipariş kaç olurdu? (İpucu: critical ratio'yu yeniden hesapla.)
4. Bir çağrı merkezinde saatte 120 çağrı geliyor ve ortalama görüşme 4 dakika. Kararlılık için en az kaç temsilci gerekir?
5. Little yasası neden servis süresinin dağılımından bağımsızdır?
6. Servis süresinin değişkenliğini yarıya indirmek ($c_s$ 1'den 0,5'e) Kingman yaklaşımına göre beklemeyi ne kadar azaltır?
7. Bir simülasyonda ilk müşterilerin bekleme sürelerini atmak neden gerekir?

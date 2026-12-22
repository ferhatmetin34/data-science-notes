## Bu konu neden var?

Bir banka kredi kartı kampanyası için 10.000 kişilik SMS bütçesine sahip ve 1 milyon müşterisi var. Klasik yaklaşım bir **response model** kurmaktır: "Kampanyayı alırsa harcama yapma olasılığı en yüksek 10.000 müşteri kim?" Ama bu soru yanlış soru. Kampanya olmadan da zaten harcayacak bir müşteriye SMS göndermek bütçeyi boşa harcar. Asıl soru şudur:

> **Kampanya, bu müşterinin davranışını ne kadar değiştiriyor?**

Bu farka **uplift** denir, ve tek bir müşteri için:

$$\tau(x) = P(Y=1 \mid T=1, X=x) - P(Y=1 \mid T=0, X=x)$$

- $Y = 1$: müşteri satın aldı; $T = 1$: kampanya gönderildi, $T = 0$: gönderilmedi; $X = x$: müşterinin özellikleri.

Causal inference dilinde bu, **CATE**'dir (conditional average treatment effect): özellikleri $x$ olan müşteriler için ortalama treatment etkisi. [Double ML](#double-ml) bütün müşteriler için **tek bir** etki tahmin ediyordu; bu sayfa etkinin **kime göre değiştiğini** tahmin etmekle ilgili.

> **Gerçek hayatta:** Telekom şirketleri churn riski yüksek müşterileri arayıp "sizi kaybetmek istemiyoruz" kampanyası sunduğunda, bazı müşterilerin bu arama yüzünden sözleşmelerini hatırlayıp **daha çok** ayrıldığı gözlendi. Response modeli bu müşterileri "en riskli" diye en üste koyuyordu. Uplift modelleme bu yüzden pazarlama, retention ve siyasi kampanyalarda (2012 ABD başkanlık seçiminde Obama kampanyasının "persuasion" modelleri) yaygınlaştı.

## Dört müşteri tipi

Her müşterinin iki potansiyel sonucu var: kampanya alırsa alır mı ($Y(1)$), almazsa alır mı ($Y(0)$). Buna göre dört tip ortaya çıkar:

| Tip | Kampanyasız $Y(0)$ | Kampanyalı $Y(1)$ | Uplift | Kampanya göndermeli mi? |
|---|---|---|---|---|
| **Persuadable** (ikna edilebilir) | almaz | alır | **+1** | **Evet**: kampanyanın kazandırdığı tek grup |
| **Sure thing** (kesin alıcı) | alır | alır | 0 | Hayır: boşa maliyet, belki boşa indirim |
| **Lost cause** (kayıp dava) | almaz | almaz | 0 | Hayır: boşa maliyet |
| **Sleeping dog** (uyuyan köpek) | alır | almaz | **−1** | **Kesinlikle hayır**: kampanya zarar veriyor |

"Uyuyan köpeği uyandırma" deyiminden: kampanya bu müşteriyi rahatsız eder, aboneliğini hatırlatır, ya da "beni rahat bırakın" dedirtir.

**Sorun:** Tek bir müşterinin tipini **asla göremeyiz**. Bir müşteri ya kampanya alır ya almaz; iki dünyayı birden gözleyemeyiz (causal inference'ın temel problemi, bkz. [Nedensellik](#nedensellik)). Ama **benzer müşteri gruplarında** iki oranı karşılaştırabiliriz, eğer kampanya rastgele dağıtılmışsa.

## Çözümlü örnek: response model neden yanlış müşteriyi seçer

Banka önce rastgele bir deney yaptı: 8.000 müşteriyi dört segmente ayırdı, her segmentin yarısına kampanya gönderdi.

| Segment | Kampanyalı alım oranı | Kampanyasız alım oranı | Uplift |
|---|---|---|---|
| Sadık, aktif | %30 | %28 | +2 puan |
| Fiyata hassas | %12 | %4 | **+8 puan** |
| Pasif | %2 | %2 | 0 |
| Çok aktif, kampanyadan bıkmış | %25 | %31 | **−6 puan** |

Şimdi asıl kampanya: her segmentte 1.000 müşteri var ve bütçe **2.000 SMS**'e yetiyor.

- **Response model** "kampanya alınca en çok alan" segmentleri seçer: Sadık (%30) ve Bıkmış (%25). Ek satış: $1.000 \times 0{,}02 + 1.000 \times (-0{,}06) = 20 - 60 = $ **−40**. Kampanya, hiç gönderilmemesinden **daha kötü** sonuç verdi.
- **Uplift model** en büyük farkı seçer: Fiyata hassas (+8) ve Sadık (+2). Ek satış: $80 + 20 = $ **+100**.

Aynı bütçe, aynı müşteriler: −40'a karşı +100. Response model "kim alır" sorusunu doğru cevaplıyor; ama sorulması gereken soru "kim **kampanya yüzünden** alır".

## Veri: neden deney gerekir

Uplift'i öğrenmek için her müşteri tipinde hem kampanya alan hem almayan örnek gerekir, ve hangisinin aldığı müşteri özelliklerine bağlı olmamalıdır. En temizi **rastgele bir deney**dir: müşterilerin bir kısmına (genelde %50, bazen %10-20 kontrol) rastgele kampanya gider. Geçmiş kampanya verisi kullanılacaksa, kampanyanın kime gittiği seçilmiştir; o zaman [propensity score](#propensity) ile düzeltme gerekir ve bütün confounder'ların gözlendiği varsayılmalıdır.

**Pratik sonuç:** Uplift modeli kurmak isteyen bir ekip her kampanyada küçük bir **rastgele kontrol grubu** (holdout) ayırmalıdır. Bu hem kampanyanın gerçek etkisini ölçer hem de bir sonraki uplift modelinin eğitim verisini üretir.

## Meta-learners: herhangi bir ML modeliyle uplift

Meta-learner, uplift tahminini sıradan supervised modellere (logistic regression, gradient boosting, ne istersen) bölen bir reçetedir.

### S-learner (single model)

Tek bir model kur, treatment'ı da bir feature olarak ver: $\hat f(X, T)$. Uplift:

$$\hat\tau(x) = \hat f(x, 1) - \hat f(x, 0)$$

**Örnek:** Model, 35 yaşında fiyata hassas bir müşteri için $T=1$ ile 0,12, $T=0$ ile 0,04 tahmin ediyor. Uplift = 0,08.

**Zayıflık:** Treatment, yüzlerce feature'dan sadece biridir. Ağaç tabanlı bir model, etkisi küçük olan $T$'yi split'lerde hiç kullanmayabilir; o zaman bütün uplift'ler sıfır çıkar. Regularization treatment etkisini sıfıra doğru çeker.

### T-learner (two models)

İki ayrı model: biri sadece kampanya alanlarda ($\hat\mu_1$), biri sadece almayanlarda ($\hat\mu_0$).

$$\hat\tau(x) = \hat\mu_1(x) - \hat\mu_0(x)$$

Yukarıdaki segment tablosu tam olarak bir T-learner'dır: "model" segment ortalaması. Simülasyondaki ısı haritası da öyle.

**Zayıflık:** İki model ayrı ayrı hata yapar ve uplift bu iki hatanın **farkıdır**. İki tahmin de %20 civarındaysa ve her biri ±3 puan hatalıysa, aradaki 2 puanlık uplift tahmini gürültünün içinde kaybolabilir. Gruplardan biri küçükse (kampanya alan %10) o grubun modeli zayıf kalır.

### X-learner (gruplar dengesiz olduğunda)

Kampanya 1.000 kişiye gitti, 9.000 kişi kontrol grubunda. X-learner, büyük grubun iyi modelini küçük grubun analizinde kullanır:

1. T-learner gibi $\hat\mu_0$ (9.000 kişiden, iyi) ve $\hat\mu_1$ (1.000 kişiden, zayıf) modellerini kur.
2. Her müşteri için **tahmini bireysel etki** hesapla:
   - Kampanya alan bir müşteri için: $D^1_i = Y_i - \hat\mu_0(X_i)$. "Gerçekte ne yaptı, kampanya almasaydı ne yapardı?"
   - Kontrol grubundaki bir müşteri için: $D^0_i = \hat\mu_1(X_i) - Y_i$.
3. $D^1$'i $X$'ten tahmin eden bir model ($\hat\tau_1$), $D^0$'ı tahmin eden bir model ($\hat\tau_0$) kur.
4. Birleştir: $\hat\tau(x) = e(x)\,\hat\tau_0(x) + (1 - e(x))\,\hat\tau_1(x)$, burada $e(x)$ kampanya alma olasılığı.

**Sayılarla:** Kampanya alan bir müşteri satın aldı ($Y = 1$), kontrol modeli onun için $\hat\mu_0 = 0{,}30$ diyor: $D^1 = 0{,}70$. Kontrol grubundan bir müşteri almadı ($Y = 0$), kampanya modeli onun için $\hat\mu_1 = 0{,}40$ diyor: $D^0 = 0{,}40$. $e = 0{,}1$ ise son tahmin $0{,}1 \cdot \hat\tau_0 + 0{,}9 \cdot \hat\tau_1$: ağırlığın çoğu $\hat\tau_1$'de, çünkü $\hat\tau_1$ iyi modelden ($\hat\mu_0$, 9.000 kişi) gelen etki tahminleriyle eğitildi.

### R-learner ve DR-learner

[Double ML](#double-ml)'in fikirlerini CATE'e taşırlar. **R-learner**, residual'lar üzerinden bir loss minimize eder: $\sum_i \big[(Y_i - \hat\ell(X_i)) - \tau(X_i)(T_i - \hat e(X_i))\big]^2$. **DR-learner**, her müşterinin AIPW skorunu (Double ML sayfasındaki $\psi_i$) hedef değişken yapıp $X$'e regress eder. İkisi de orthogonal'dir: nuisance modellerindeki hatalar sonuca ancak ikinci dereceden sızar.

## Class transformation: tek bir classifier ile uplift

Kampanya %50-%50 rastgele dağıtıldıysa şık bir hile var. Yeni bir hedef tanımla:

$$Z = \begin{cases} 1 & \text{kampanya aldı ve satın aldı} \\ 1 & \text{kampanya almadı ve satın almadı} \\ 0 & \text{diğer durumlar} \end{cases}$$

O zaman $\tau(x) = 2\,P(Z = 1 \mid x) - 1$. Tek bir classifier ile $P(Z=1\mid x)$ tahmin edilir ve uplift'e çevrilir.

**Kontrol edelim:** fiyata hassas segmentte kampanyalı alım %12, kampanyasız %4. $P(Z=1) = 0{,}5 \times 0{,}12 + 0{,}5 \times (1 - 0{,}04) = 0{,}06 + 0{,}48 = 0{,}54$. $2 \times 0{,}54 - 1 = 0{,}08$: tam olarak uplift. Sezgisi: $Z = 1$, "kampanyanın işine yaradığı" iki durumu birleştiriyor.

Kampanya oranı %50 değilse $Z$ yeniden ağırlıklandırılarak genelleştirilebilir (transformed outcome: $Y^* = Y\cdot\frac{T - e}{e(1-e)}$).

## Causal forest

Causal forest (Wager ve Athey), random forest'ı uplift için yeniden kurar. İki fark var:

**1. Split kriteri.** Normal bir regresyon ağacı, hedef değişkenin hatasını en çok azaltan split'i seçer. Causal tree, iki çocuk düğümdeki **treatment etkilerinin en çok farklılaştığı** split'i seçer.

**Örnek:** Bir düğümde iki aday split var.
- Yaşa göre: sol çocukta uplift +5, sağda +5. Etki iki tarafta aynı, bu split işe yaramaz.
- Fiyat hassasiyetine göre: solda +1, sağda +9. Etki çok farklılaşıyor, bu seçilir.

Sıradan bir ağaç, satın alma oranını en iyi ayıran split'i (belki yaş) seçerdi; causal tree etkiyi ayıranı seçer.

**2. Honesty.** Veri ikiye bölünür: bir yarısı split'leri seçmek için, diğer yarısı yapraklardaki etkiyi hesaplamak için. Aynı veriyle hem "nerede etki büyük" diye aranıp hem etki ölçülürse, etki şişirilmiş çıkar (en büyük gürültüyü bulup onu etki sanmak). Honesty sayesinde causal forest her müşteri için **güven aralığı** verebilir.

Pratikte causal forest, nuisance modellerle (Double ML gibi residual'lar üzerinde) birleştirilerek kullanılır: EconML'deki `CausalForestDML`, R'daki `grf` paketi.

## Uplift modelini değerlendirmek

Uplift modelinin zorluğu: test setinde de hiçbir müşterinin gerçek uplift'ini bilmiyoruz. Bu yüzden accuracy, AUC gibi metrikler kullanılamaz. Bunun yerine **gruplar** üzerinden değerlendirilir: modelin en yüksek uplift verdiği müşterilerde, kampanya alanlar ile almayanlar arasındaki fark büyük mü?

### Uplift curve ve Qini curve

Test müşterilerini tahmini uplift'e göre büyükten küçüğe sırala. En üstteki $k$ müşteri için:

$$Q(k) = Y_T(k) - Y_C(k) \cdot \frac{N_T(k)}{N_C(k)}$$

$Y_T(k)$: ilk $k$ içinde kampanya alıp satın alanların sayısı, $N_T(k)$: ilk $k$ içinde kampanya alanların sayısı; $C$ aynısı kontrol için. $Q(k)$, "ilk $k$ müşteriye gönderseydik kaç **ek** satış olurdu" sorusunun tahminidir. Bu eğriye **Qini curve** denir.

**Çözümlü örnek:** 10 test müşterisi, modelin skoruna göre sıralı:

| Sıra | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Kampanya $T$ | 1 | 0 | 1 | 0 | 1 | 0 | 1 | 0 | 1 | 0 |
| Satın alma $Y$ | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 1 | 1 | 1 |

| İlk $k$ | $Y_T$ | $N_T$ | $Y_C$ | $N_C$ | $Q(k)$ |
|---|---|---|---|---|---|
| 2 | 1 | 1 | 0 | 1 | $1 - 0 = 1$ |
| 4 | 2 | 2 | 0 | 2 | $2 - 0 = 2$ |
| 6 | 2 | 3 | 1 | 3 | $2 - 1 = 1$ |
| 8 | 2 | 4 | 2 | 4 | $2 - 2 = 0$ |
| 10 | 3 | 5 | 3 | 5 | $3 - 3 = 0$ |

Okuma: Herkese gönderirsek ek satış **0** (kampanyalı ve kampanyasız oranlar eşit, %60). Ama modelin seçtiği **ilk 4** müşteriye gönderirsek **2** ek satış. Model, persuadable'ları başa, kampanyasız da alanları (6, 8, 10) sona koymuş. Rastgele sıralama (0,0)'dan (10, 0)'a düz bir çizgi olurdu.

**Qini coefficient:** model eğrisi ile rastgele çizgi arasındaki alan (genelde mükemmel bir modelin alanına bölünerek normalize edilir). Büyükse iyi. Simülasyondaki sağ grafik bir uplift curve: dikey eksen, en üstteki pay hedeflenince 10.000 müşteride ek satış.

**Kampanyanın optimal payı:** Eğrinin tepe noktası. Sleeping dog'lar varsa eğri bir noktadan sonra **düşer**: o noktadan sonra gönderilen her kampanya satış kaybettirir. Kampanyanın maliyeti de varsa, ek satış × kâr − gönderim sayısı × maliyet maksimize edilir.

<!-- sim -->

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Kontrol grubu yok | Sadece kampanya alanların verisi var | Uplift öğrenilemez. Bir sonraki kampanyada rastgele holdout ayır |
| Kontrol grubu çok küçük | Uplift tahminleri çok gürültülü | X-learner, daha basit model, daha az feature; kontrolü büyüt |
| Uplift çok küçük (0,5 puan) ama base rate büyük (%20) | Uplift, response'un gürültüsünde kayboluyor | Çok daha büyük deney; R-/DR-learner; uplift'e değil segmentlere bak |
| S-learner treatment'ı kullanmıyor | Bütün uplift'ler ≈ 0 | T-, X- ya da DR-learner; ya da treatment etkileşimlerini açıkça ekle |
| Değerlendirme train setinde | Qini çok iyi, canlıda kötü | Ayrı test seti, ya da yeni bir rastgele deneyle doğrulama |
| Gözlemsel veri, seçilmiş kampanya | Uplift, hedefleme kuralını öğrenir | Propensity ile ağırlıklandırma, DR-learner, overlap kontrolü |

## ML'de nerede karşına çıkar

- **Pazarlama kampanyaları:** kime indirim, kime SMS, kime push bildirimi.
- **Churn önleme:** kimi aramak churn'ü azaltır, kimi aramak artırır (sleeping dog).
- **Fiyatlandırma ve kupon:** kime indirim vermek gerçekten ek satış getirir, kim zaten tam fiyatla alırdı.
- **Tıp:** hangi hasta grubunda tedavinin faydası büyük, hangisinde yan etki faydayı aşıyor (heterogeneous treatment effects).
- **Ürün:** bir özelliği kimin için açmak metrikleri artırır (A/B testinin segment bazlı okunması; bkz. [A/B testing](#ab-testi)).

## Python

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor
from sklearn.model_selection import train_test_split

# Simüle bir deney: aktivite (x1), fiyat hassasiyeti (x2), %50 rastgele kampanya
rng = np.random.default_rng(0)
n = 40000
X = rng.uniform(0, 1, size=(n, 2))
T = rng.integers(0, 2, n)
p0 = 0.04 + 0.30 * X[:, 0]
tau = 0.20 * X[:, 1] * (1 - X[:, 0]) - 0.08 * X[:, 0] ** 2
Y = (rng.uniform(size=n) < np.clip(p0 + T * tau, 0, 1)).astype(int)
Xtr, Xte, Ttr, Tte, Ytr, Yte, tau_tr, tau_te = train_test_split(X, T, Y, tau, test_size=0.5, random_state=0)

clf = lambda: GradientBoostingClassifier(n_estimators=200, max_depth=3, learning_rate=0.05)

# S-learner
s = clf().fit(np.column_stack([Xtr, Ttr]), Ytr)
up_s = s.predict_proba(np.column_stack([Xte, np.ones(len(Xte))]))[:, 1] - \
       s.predict_proba(np.column_stack([Xte, np.zeros(len(Xte))]))[:, 1]

# T-learner
m1 = clf().fit(Xtr[Ttr == 1], Ytr[Ttr == 1])
m0 = clf().fit(Xtr[Ttr == 0], Ytr[Ttr == 0])
up_t = m1.predict_proba(Xte)[:, 1] - m0.predict_proba(Xte)[:, 1]

# Class transformation (P(T=1) = 0.5)
Z = (Ytr == Ttr).astype(int)                 # (1,1) ya da (0,0)
up_z = 2 * clf().fit(Xtr, Z).predict_proba(Xte)[:, 1] - 1

# Qini curve (elle)
def qini(score, t, y):
    o = np.argsort(-score); t, y = t[o], y[o]
    nt, nc = np.cumsum(t), np.cumsum(1 - t)
    yt, yc = np.cumsum(y * t), np.cumsum(y * (1 - t))
    return yt - yc * nt / np.maximum(nc, 1)

for name, sc in [("S", up_s), ("T", up_t), ("Z", up_z), ("response", m1.predict_proba(Xte)[:, 1])]:
    q = qini(sc, Tte, Yte)
    print(name, "ilk %30:", round(q[int(0.3 * len(q))]), "tepe:", round(q.max()), "corr(gerçek uplift):",
          round(np.corrcoef(sc, tau_te)[0, 1], 2))

# Hazır kütüphaneler
# from causalml.inference.meta import BaseXClassifier, BaseTClassifier
# from sklift.metrics import qini_auc_score, uplift_at_k
# from econml.dml import CausalForestDML
# from econml.metalearners import XLearner
```

## Sık yapılan hatalar

- **Response modeli uplift modeli sanmak:** "kampanyaya en çok yanıt veren" ile "kampanya yüzünden yanıt veren" farklıdır.
- **Kontrol grubu ayırmamak:** kampanyayı herkese (ya da modelin seçtiği herkese) göndermek, hem etkinin ölçülmesini hem de bir sonraki modelin eğitilmesini imkânsız kılar.
- **Uplift modelini AUC ile değerlendirmek:** satın alma tahmininin AUC'si uplift sıralamasının kalitesi hakkında bir şey söylemez. Qini / uplift curve kullan.
- **Gürültüyü heterojenlik sanmak:** 20 segmentte uplift hesaplayıp en büyüğünü seçmek, şansa en çok yüklenmiş segmenti seçmek olabilir. Ayrı bir test setinde ya da yeni bir deneyde doğrula (honesty fikri).
- **Sleeping dog'ları görmezden gelmek:** negatif uplift'li müşterileri de raporla; kampanya listesinden çıkar.
- **Maliyeti unutmak:** uplift pozitif ama kampanyanın maliyeti ek kârdan büyükse gönderme.

## Kendini test et

<details><summary><b>1. A segmenti: kampanyalı %40, kampanyasız %38. B segmenti: kampanyalı %15, kampanyasız %5. Her segmentte 5.000 müşteri var, bütçe 5.000 SMS. Response model hangisini seçer, uplift model hangisini? Fark kaç satış?</b></summary>

Response model A'yı seçer (%40 > %15): ek satış $5.000 \times 0{,}02 = 100$. Uplift model B'yi seçer (+10 puan > +2 puan): ek satış $5.000 \times 0{,}10 = 500$. Fark **400 satış**, aynı bütçeyle.
</details>

<details><summary><b>2. Kampanya %50-%50 rastgele dağıtıldı. Bir segmentte $P(Z=1) = 0{,}47$. Uplift nedir ve bu segment ne tür müşteriler içeriyor olabilir?</b></summary>

$\tau = 2 \times 0{,}47 - 1 = -0{,}06$: kampanya alım oranını **6 puan düşürüyor**. Bu segmentte sleeping dog'lar ağırlıkta; bu müşterilere kampanya gönderilmemeli.
</details>

<details><summary><b>3. 6 test müşterisi modele göre sıralı: (T, Y) = (1,1), (0,0), (1,1), (0,1), (1,0), (0,1). İlk 2, ilk 4 ve 6 müşteri için Qini değeri nedir?</b></summary>

- İlk 2: $Y_T = 1$, $N_T = 1$, $Y_C = 0$, $N_C = 1$ → $1 - 0 = 1$.
- İlk 4: $Y_T = 2$, $N_T = 2$, $Y_C = 1$, $N_C = 2$ → $2 - 1 \cdot 2/2 = 1$.
- 6: $Y_T = 2$, $N_T = 3$, $Y_C = 2$, $N_C = 3$ → $2 - 2 = 0$.

İlk 2 müşteriye göndermek bir ek satış getiriyor; daha fazlasına göndermek bir şey kazandırmıyor, hepsine göndermek ek satışı sıfırlıyor.
</details>

<details><summary><b>4. Kampanya alan grup 500, kontrol grubu 50.000 kişi. S-, T- ve X-learner'dan hangisini seçersin, neden?</b></summary>

**X-learner.** T-learner'da kampanya modeli $\hat\mu_1$ sadece 500 kişiyle eğitilir ve çok gürültülü kalır; uplift bu zayıf modelden doğrudan etkilenir. X-learner, kampanya alan 500 müşterinin bireysel etki tahminlerini $Y_i - \hat\mu_0(X_i)$ ile hesaplar; $\hat\mu_0$ 50.000 kişiden gelen güçlü bir modeldir. Kampanya olasılığı $e \approx 0{,}01$ olduğu için son tahminde ağırlığın neredeyse tamamı bu güçlü tarafa gider. S-learner ise treatment'ı, örneklerin %1'inde 1 olan bir feature olarak görür ve büyük ihtimalle görmezden gelir.
</details>

<details><summary><b>5. Bir analist 30 müşteri segmentinde uplift hesapladı ve "18-25 yaş, İzmir, iOS" segmentinde +25 puan buldu. Hemen bu segmente büyük bir kampanya önerdi. Ne söylersin?</b></summary>

30 segmentte uplift hesaplayıp en büyüğünü seçmek, şans eseri en yüksek çıkanı seçmek olabilir (multiple comparisons). Küçük bir segmentte iki oranın farkı çok gürültülüdür. Önce bu segmentin büyüklüğüne ve güven aralığına bak, sonra bulguyu **başka bir veride** (yeni bir küçük deney ya da ayrılmış bir test seti) doğrula. Causal forest'taki honesty fikri tam olarak budur: etkiyi bulduğun veriyle ölçme.
</details>

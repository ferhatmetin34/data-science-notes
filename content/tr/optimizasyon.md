## Neden bu konu?

Önceki konuda gradient'in en dik yokuş yukarı yönü gösterdiğini gördük. **Gradient descent** bu bilgiyi kullanan en basit fikir: loss'u küçültmek istiyorsan, her adımda gradient'in tersine biraz yürü. Linear regression'dan GPT'ye kadar neredeyse her model bu fikrin bir versiyonuyla eğitilir.

## Sisli dağdan iniş

Sisli bir dağdasın ve vadiye inmek istiyorsun. Etrafı göremiyorsun; sadece ayağının altındaki zeminin hangi yöne eğimli olduğunu hissedebiliyorsun. Akıllıca strateji: en dik inen yöne küçük bir adım at, dur, tekrar hisset, tekrar adım at.

Matematikteki karşılığı tek satır:

$$w \leftarrow w - \eta \, \nabla L(w)$$

- $w$: modelin parametreleri (dağdaki konumun).
- $\nabla L(w)$: loss'un gradient'i (ayağının altındaki eğim).
- $\eta$ (eta): **learning rate**, adımının boyu.

Eğim dik olduğunda adım büyük, düzleştikçe küçük olur, çünkü adım eğimle orantılı. Dibe yaklaştıkça yavaşlarsın; bu iyi bir şey.

## Learning rate: en önemli ayar

<!-- sim:gd1 -->

Simulation'dan çıkan dersler:

- **Çok küçük η:** doğru yöne gidiyorsun ama sonsuza kadar sürüyor.
- **İyi η:** birkaç adımda dibe.
- **Büyük η:** çukurun iki yanı arasında zikzak. Sonunda iniyor ama boşa adım harcıyor.
- **Çok büyük η:** her adım bir öncekinden daha yükseğe fırlatıyor; loss patlıyor (**divergence**). Bir modelin loss'u eğitim sırasında `nan` oluyorsa ilk şüpheli budur.
- **Non-convex loss:** nereden başladığın hangi çukura düşeceğini belirler. Gradient descent sadece "yakındaki" çukuru (**local minimum**) bulur, en derinini (**global minimum**) bulacağının garantisi yok.

> **Gerçek hayatta:** Duş suyunun sıcaklığını ayarlamayı düşün. Musluğu her seferinde azıcık çevirirsen doğru sıcaklığa ulaşman uzun sürer. Çok sert çevirirsen bir buz gibi, bir haşlayıcı arasında gidip gelirsin; bu, büyük learning rate'in zikzağıdır. İyi bir ayar, "çok soğuksa çok, biraz soğuksa biraz" çevirmektir: adımın, hatanın büyüklüğüyle orantılı. Gradient descent tam olarak bunu yapar.

## Bir model nasıl "öğrenir"?

Gradient descent soyut bir dağda değil, gerçek bir modelin parametreleri üzerinde yürür. Basit bir örnek: m²'den ev fiyatı tahmini. Model $\hat{y} = b_0 + b_1 x$, loss da hataların karelerinin ortalaması (MSE):

$$L(b_0, b_1) = \frac{1}{n} \sum_{i=1}^{n} (b_0 + b_1 x_i - y_i)^2$$

- $x_i$: $i$'nci evin metrekaresi; $y_i$: gerçek fiyatı; $n$: ev sayısı.
- $b_0$: sabit (kesişim), $b_1$: eğim; $b_0 + b_1 x_i$: modelin tahmini.

Gradient'i chain rule ile çıkar:

$$\frac{\partial L}{\partial b_0} = \frac{2}{n} \sum (\hat{y}_i - y_i) \qquad \frac{\partial L}{\partial b_1} = \frac{2}{n} \sum (\hat{y}_i - y_i)\, x_i$$

- $\hat{y}_i$: $i$'nci ev için tahmin; $\hat{y}_i - y_i$: o evdeki hata.
- $\frac{\partial L}{\partial b_0}$: $b_0$ biraz artınca loss'un değişme hızı ($b_1$ için de aynı).

Okuması kolay: tahminler ortalamada yüksekse ($\hat{y} > y$) $b_0$'ı azalt; büyük evlerde fazla tahmin ediyorsan eğimi ($b_1$) azalt.

<!-- fig:fitline -->

> **Gerçek hayatta:** Bir okçu düşün. Her atıştan sonra okun hedefin ne kadar sağına ya da üstüne gittiğine bakar ve nişanını o hatayla orantılı biraz düzeltir. Kimse ona doğru açıyı söylemez; her atış bir gradient adımıdır. Bir öneri sisteminin, bir spam filtresinin ya da bir dil modelinin "öğrenmesi" de milyonlarca kez tekrarlanan bu küçük düzeltmelerden ibarettir.

## Elle 4 adım: iki parametreli bir örnek

Formül soyut görünüyor; birkaç adımı sayılarla atalım. 3 noktalık küçük bir data:

| $x$ | −1 | 0 | 1 |
|---|---|---|---|
| $y$ | 1 | 2 | 4 |

Model $\hat y = b_0 + b_1 x$, loss MSE. Başlangıç $b_0 = b_1 = 0$, learning rate $\eta = 0{,}25$.

**Adım 1, her şeyi açık açık:**
- Tahminler: hepsi 0. Residual'lar $r = \hat y - y = (-1, -2, -4)$.
- Loss: $(1 + 4 + 16) / 3 = 7$.
- Gradient: $\dfrac{\partial L}{\partial b_0} = \dfrac{2}{3}(-1 - 2 - 4) = -4{,}667$ ve $\dfrac{\partial L}{\partial b_1} = \dfrac{2}{3}\big((-1)(-1) + (-2)(0) + (-4)(1)\big) = -2$.
- Güncelleme: $b_0 = 0 - 0{,}25 \times (-4{,}667) = 1{,}167$ ve $b_1 = 0 - 0{,}25 \times (-2) = 0{,}5$.
- Yeni loss: **2,083**. Tek adımda 7'den 2,08'e.

Gradient'in iki bileşeni de **negatif**: "parametreyi artırırsan loss azalır" diyor. Biz de ikisini de artırdık.

**İlk 4 adım tablo halinde:**

| Adım | $b_0$ | $b_1$ | $\partial L / \partial b_0$ | $\partial L / \partial b_1$ | Loss |
|---|---|---|---|---|---|
| 0 | 0 | 0 | −4,667 | −2,000 | 7,000 |
| 1 | 1,167 | 0,500 | −2,333 | −1,333 | 2,083 |
| 2 | 1,750 | 0,833 | −1,167 | −0,889 | 0,692 |
| 3 | 2,042 | 1,056 | −0,583 | −0,593 | 0,272 |
| 4 | 2,188 | 1,204 | −0,292 | −0,395 | 0,135 |
| ... | | | | | |
| ∞ | **2,333** | **1,500** | 0 | 0 | 0,056 |

Üç şeye dikkat et:
- **Gradient küçüldükçe adımlar da küçülüyor**, çünkü adım = η × gradient. Dibe yaklaşırken otomatik olarak yavaşlıyoruz.
- **$b_0$'ın hedefe uzaklığı her adımda yarıya iniyor:** 2,333 → 1,167 → 0,583 → 0,292. Bu tesadüf değil; aşağıda, "η'nin üst sınırı" bölümünde nedenini göreceğiz.
- Loss hiçbir zaman 0'a inmiyor: üç nokta tam bir doğru üzerinde değil. En iyi doğru $\hat y = 2{,}333 + 1{,}5x$, loss'u 0,056.

<!-- sim:gdcontour -->

## Feature scaling: kaseyi yuvarlak yapmak

Feature'ların ölçekleri çok farklıysa (biri m² ile yüzlerce, biri oda sayısı ile birkaç birim) loss yüzeyi basık bir ellipse olur. Güvenli learning rate dik yöne göre seçilmek zorunda; bu da düz yönde adımların çok küçük kalması demek.

<!-- sim:gd2 -->

Çözüm, eğitimden önce feature'ları aynı ölçeğe getirmek: **standardization** ($\frac{x - \bar{x}}{s}$) ya da **min-max scaling**. Kase yuvarlaklaşır, gradient doğrudan merkeze bakar. Basit bir ön işlem, eğitimi onlarca kat hızlandırabilir. Yukarıdaki ev fiyatı örneğinde m²'yi standardize etmemizin sebebi de buydu.

Teknik adıyla bu basıklığın ölçüsü **condition number**: Hessian'ın en büyük eigenvalue'sunun en küçüğüne oranı. Simulation'daki "ölçek farkı" tam olarak bu sayı. Eigenvalue'lar ne kadar farklıysa iniş o kadar zordur.

> **Gerçek hayatta:** Bir ürün tablosunda fiyat TL ile (binler), ağırlık kg ile (ondalıklar) ölçülüyorsa model, fiyattaki 1 TL'lik değişimle ağırlıktaki 1 kg'lık değişimi aynı adım boyuyla düzeltmeye çalışır. Bu, yaya ile otomobili aynı hız limitine tabi tutmaya benzer. Standardization ikisini de "kendi tipik değişiminin kaç katı" birimine çevirir.

## Learning rate'in üst sınırı: η < 2/L

"Çok büyük η patlar" dedik; sınır tam olarak nerede? Önce tek boyutta: $L(w) = \frac{a}{2} w^2$ (dibi 0'da, eğriliği $a$). Gradient $a w$, güncelleme:

$$w \leftarrow w - \eta a w = (1 - \eta a)\, w$$

- $w$: parametre; $\eta$: learning rate (adım boyu); $a$: eğrilik; $\leftarrow$: "yeni değeri şudur".

Her adımda $w$, $(1 - \eta a)$ ile çarpılıyor. Bu çarpanın mutlak değeri:
- **1'den küçükse** ($0 < \eta < 2/a$) $w$ sıfıra yaklaşır: yakınsar.
- $\eta = 1/a$ ise çarpan 0: **tek adımda** dibe.
- $1/a < \eta < 2/a$ ise çarpan negatif: işaret değiştirerek, **zikzak** çizerek yakınsar.
- $\eta > 2/a$ ise $|1 - \eta a| > 1$: her adımda hata büyür, **patlar**.

Çok boyutta her yönün kendi eğriliği vardır (Hessian'ın eigenvalue'ları). Güvenli olmak için η, **en dik** yöne göre seçilmelidir: en büyük eigenvalue'ya $L$ dersek (gradient'in **Lipschitz sabiti**), koşul

$$\eta < \frac{2}{L}$$

**Örnekte:** yukarıdaki 3 noktalık regression'da loss'un Hessian'ı $\begin{pmatrix} 2 & 0 \\ 0 & 4/3 \end{pmatrix}$ (x'ler ortalanmış olduğu için köşegen). $L = 2$, yani η 1'in altında kalmalı. Biz 0,25 seçtik: $b_0$ yönündeki çarpan $1 - 0{,}25 \times 2 = 0{,}5$. $b_0$'ın hatasının her adımda **yarıya inmesinin** sebebi bu. $b_1$ yönünde çarpan $1 - 0{,}25 \times 4/3 = 0{,}667$: biraz daha yavaş.

**Basık kasenin bedeli:** en düz yönün eğriliğine $\mu$ dersek, o yöndeki çarpan en iyi ihtimalle $1 - 2\mu / (L + \mu)$ civarında kalır. $L / \mu$ (condition number) büyüdükçe bu 1'e yaklaşır ve düz yönde ilerleme sürünmeye döner. Feature scaling bölümündeki zikzağın matematiksel açıklaması bu.

## Convex, non-convex ve saddle point

- **Convex** loss (bir kase): her local minimum aynı zamanda global minimum'dur. Uygun bir η ile gradient descent **her** başlangıç noktasından en iyi çözüme ulaşır. Örnekler: linear regression (MSE), logistic regression (cross-entropy), Ridge, Lasso, SVM.
- **Non-convex** loss: birden çok çukur olabilir; hangisine düşeceğin başlangıç noktasına bağlıdır. Örnek: neural network'ler, k-means, matrix factorization. Simulation'daki "iki çukur" fonksiyonunda $w_1 = 0{,}6$'dan başlarsan sağdaki sığ çukura (loss ≈ 0,29), $w_1 = -0{,}6$'dan başlarsan soldaki derin çukura (loss ≈ −0,30) inersin.
- **Saddle point:** gradient'in sıfır olduğu ama minimum olmayan nokta: bir yönde çukur, diğer yönde tepe (at eyeri gibi). $L = \frac12 w_1^2 - \frac12 w_2^2$'de (0, 0): $w_1$ yönünde minimum, $w_2$ yönünde maksimum. Gradient sıfır olduğu için gradient descent burada **yavaşlar**; tam üstüne başlarsan hiç kıpırdamaz. Yüksek boyutlu modellerde gradient'i sıfır olan noktaların büyük çoğunluğu local minimum değil saddle point'tir. Gürültülü gradient'ler (SGD) ve momentum, saddle'dan kaçmaya yardım eder (sonraki konu).

Bir noktanın ne olduğunu Hessian'ın eigenvalue'ları söyler: hepsi pozitifse minimum, hepsi negatifse maksimum, karışıksa saddle (second-order methods konusu).

## Logistic regression için gradient descent

Linear regression'ın kapalı formu vardı; **logistic regression'ın yoktur**. Gradient descent (ya da Newton gibi iteratif bir yöntem) burada bir zorunluluk.

Model: $p = \sigma(w x + b) = \dfrac{1}{1 + e^{-(wx + b)}}$, yani $y = 1$ olma olasılığı. Loss **binary cross-entropy** (log loss):

$$L(w, b) = -\frac{1}{n} \sum_{i=1}^{n} \Big[ y_i \log p_i + (1 - y_i) \log (1 - p_i) \Big]$$

- $y_i$: $i$'nci örneğin gerçek sınıfı (0 ya da 1); $p_i$: modelin o örnek için verdiği "1 olma" olasılığı; $n$: örnek sayısı.
- Köşeli parantezin içinde $y_i = 1$ ise yalnızca $\log p_i$, $y_i = 0$ ise yalnızca $\log(1 - p_i)$ kalır.

Chain rule ile gradient şaşırtıcı derecede sade çıkar ($\sigma'(z) = \sigma(z)(1 - \sigma(z))$ olduğu için terimler sadeleşir):

$$\frac{\partial L}{\partial w} = \frac{1}{n} \sum_i (p_i - y_i)\, x_i \qquad \frac{\partial L}{\partial b} = \frac{1}{n} \sum_i (p_i - y_i)$$

Linear regression'daki formülle **aynı şekil**: "tahmin − gerçek" çarpı input. Fark, tahminin bir olasılık olması.

**Elle bir adım.** 4 müşteri: $x$ = kampanya e-postasını açma sayısı, $y$ = ürünü aldı mı?

| $x$ | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| $y$ | 0 | 0 | 1 | 1 |

Başlangıç $w = b = 0$, $\eta = 0{,}5$.
- $z = 0$, yani herkes için $p = \sigma(0) = 0{,}5$. Loss $= -\log 0{,}5 = \ln 2 =$ **0,693** ("yazı-tura" modeli).
- $p - y = (0{,}5;\ 0{,}5;\ -0{,}5;\ -0{,}5)$.
- $\partial L / \partial w = \frac14 (0{,}5 \cdot 1 + 0{,}5 \cdot 2 - 0{,}5 \cdot 3 - 0{,}5 \cdot 4) = -0{,}5$. $\partial L / \partial b = \frac14 (0{,}5 + 0{,}5 - 0{,}5 - 0{,}5) = 0$.
- Güncelleme: $w = 0 - 0{,}5 \times (-0{,}5) = 0{,}25$, $b = 0$.
- Yeni olasılıklar: $\sigma(0{,}25) = 0{,}56$, $\sigma(0{,}5) = 0{,}62$, $\sigma(0{,}75) = 0{,}68$, $\sigma(1) = 0{,}73$. Loss **0,625**.

Model, e-postayı daha çok açanlara daha yüksek olasılık vermeye başladı. Birkaç yüz adım sonra $w$ büyür, $b$ negatif olur ve olasılıklar 0 ile 1'e doğru ayrışır.

## Gradient'i kontrol etmek: numerical gradient

Gradient'i elle türetip kodlarken bir işaret ya da bir çarpan hatası yapmak çok kolaydır ve model yine de "bir şeyler öğrenir" gibi görünür. **Gradient checking** bunu yakalar: türevin tanımına geri dön ve gradient'i sayısal olarak hesapla.

$$\frac{\partial L}{\partial w} \approx \frac{L(w + h) - L(w - h)}{2h} \qquad (h \approx 10^{-4} \text{ ile } 10^{-6})$$

- $h$: parametreye eklenen çok küçük sayı; $L(w + h)$ ve $L(w - h)$: parametreyi biraz artırıp azaltınca loss'un değerleri.

Bu **central difference**; tek taraflı $\frac{L(w+h) - L(w)}{h}$ farkından çok daha doğrudur (hatası $h$ yerine $h^2$ ile orantılı).

**Örnek:** logistic regression'da $w = 0{,}5$, $b = -1$ noktasında, $h = 10^{-4}$ ile:
- Sayısal: $\dfrac{L(0{,}5001, -1) - L(0{,}4999, -1)}{0{,}0002} = -0{,}2077118$
- Formülden: $\frac{1}{n}\sum (p_i - y_i) x_i = -0{,}2077118$
- **Relative error** $= \dfrac{|g_{\text{sayısal}} - g_{\text{formül}}|}{\max(|g_{\text{sayısal}}|, |g_{\text{formül}}|)} \approx 1{,}5 \times 10^{-8}$

Kural: relative error $10^{-7}$ civarı ya da altındaysa gradient doğru, $10^{-4}$ civarıysa şüpheli, $10^{-2}$ ve üstüyse kesinlikle hata var. Gradient checking yavaştır (her parametre için loss'u iki kez hesaplar), bu yüzden sadece **kodu test ederken**, küçük bir modelde yapılır, eğitim sırasında yapılmaz. PyTorch'ta `torch.autograd.gradcheck` bunu otomatik yapar.

## Ne zaman durmalı?

Gradient descent kendi kendine durmaz; bir kural koymak gerekir:

- Gradient'in boyu çok küçüldüğünde ($\lVert \nabla L \rVert < \varepsilon$): dibe geldik.
- Loss adımdan adıma neredeyse değişmediğinde.
- Belirli bir adım (epoch) sayısında.
- Validation loss artmaya başladığında (**early stopping**). Model training data'yı ezberlemeye başlamıştır; bunu overfitting konusunda göreceğiz.

### Steepest descent ve line search

Sabit bir η seçmek yerine, her adımda gradient yönünde "en iyi" adım boyunu arayabilirsin: o doğru üzerinde loss'u en küçük yapan $\eta$'yı bul, oraya git. Buna **steepest descent with line search** denir. Kesin line search her adımda ayrı bir küçük optimization problemi çözmek demektir ve pahalıdır; pratikte "yeterince azaldı mı?" diye bakan yaklaşık kurallar (Armijo backtracking: büyük bir adımla başla, loss yeterince düşmezse adımı yarıya indir) kullanılır. scipy'deki pek çok optimizer içeride böyle çalışır. İlginç bir yan etki: kesin line search'te ardışık adımlar birbirine diktir, bu yüzden basık bir kasede yine zikzak çizer.

## Python

```python
import numpy as np

# Ev verisi: m² ve fiyat (milyon TL)
m2 = np.array([60, 75, 90, 110, 130, 150, 85, 120.])
y  = np.array([2.1, 2.6, 3.0, 3.9, 4.3, 5.2, 3.1, 4.0])
x  = (m2 - m2.mean()) / m2.std()          # feature scaling

b0, b1, lr = 0.0, 0.0, 0.1
for epoch in range(200):
    yhat = b0 + b1 * x
    r = yhat - y                          # residual
    g0, g1 = 2 * r.mean(), 2 * (r * x).mean()   # gradient
    b0, b1 = b0 - lr * g0, b1 - lr * g1
    if np.hypot(g0, g1) < 1e-6:           # durma kuralı
        break

print(b0, b1, ((b0 + b1 * x - y) ** 2).mean())

# Aynı sonuç, kapalı formdan (kontrol için)
print(np.polyfit(x, y, 1))                # [b1, b0]

# scikit-learn: gradient descent tabanlı regression
from sklearn.linear_model import SGDRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
model = make_pipeline(StandardScaler(), SGDRegressor(learning_rate='constant', eta0=0.01))
model.fit(m2.reshape(-1, 1), y)

# Logistic regression, sıfırdan gradient descent
import pandas as pd
X = np.array([1, 2, 3, 4.]); t = np.array([0, 0, 1, 1.])
sig = lambda z: 1 / (1 + np.exp(-z))
def bce(w, b):
    p = sig(w * X + b)
    return -np.mean(t * np.log(p) + (1 - t) * np.log(1 - p))

w, b, lr, kayit = 0.0, 0.0, 0.5, []
for step in range(500):
    p = sig(w * X + b)
    gw, gb = np.mean((p - t) * X), np.mean(p - t)   # cross-entropy gradient'i
    if step < 4 or step % 100 == 0:
        kayit.append({"adım": step, "w": w, "b": b, "dL/dw": gw, "dL/db": gb, "loss": bce(w, b)})
    w, b = w - lr * gw, b - lr * gb
pd.DataFrame(kayit).round(4)

# Gradient checking: central difference
h = 1e-4
w0, b0 = 0.5, -1.0
num = (bce(w0 + h, b0) - bce(w0 - h, b0)) / (2 * h)
ana = np.mean((sig(w0 * X + b0) - t) * X)
abs(num - ana) / max(abs(num), abs(ana))            # ~1e-8: gradient doğru
```

## Sık yapılan hatalar

- **Feature'ları ölçeklemeden eğitmek.** Gradient tabanlı her model (linear/logistic regression, SVM, neural network) ölçeğe duyarlıdır. Ağaç tabanlı modeller değildir.
- **Learning rate'i tek bir değerle denemek.** Logaritmik bir aralıkta dene: 0,001, 0,01, 0,1, 1. Loss'un adım adım grafiğini çiz; zikzak ya da patlama hemen görünür.
- **Loss'un grafiğine bakmamak.** Düz bir çizgi (öğrenmiyor), dalgalı bir çizgi (η büyük) ve `nan` (diverge) üç farklı hastalığın belirtisi.
- **Local minimum'dan gereğinden fazla korkmak.** Yüksek boyutlu neural network'lerde asıl engel genellikle local minimum değil, düz bölgeler ve saddle point'lerdir; momentum ve Adam bunun için var (sonraki konu).
- **Kapalı formu olan bir problemde gradient descent'e ısrar etmek.** Küçük bir linear regression için `np.linalg.lstsq` tek adımda kesin cevabı verir. Gradient descent, data büyüdüğünde ya da kapalı form olmadığında parlar.

## Kendini test et

<details><summary><b>1. L(w) = (w − 3)² için w = 0'dan η = 0,1 ile bir adım atarsan yeni w ne olur?</b></summary>

$L'(w) = 2(w - 3)$, $L'(0) = -6$. Yeni $w = 0 - 0{,}1 \cdot (-6) = 0{,}6$. Doğru yöne, 3'e doğru ilerledi.
</details>

<details><summary><b>2. Aynı loss için hangi η değerinden sonra gradient descent diverge eder?</b></summary>

Güncelleme $w - 3 \leftarrow (1 - 2\eta)(w - 3)$. Hata her adımda $|1 - 2\eta|$ ile çarpılıyor. Bu 1'den büyükse hata büyür: $\eta > 1$. $0{,}5 < \eta < 1$ arasında işaret değiştirerek küçülür (zikzak), $\eta = 0{,}5$'te tek adımda dibe iner.
</details>

<details><summary><b>3. Eğitim loss'u ilk birkaç adımda düşüyor, sonra büyük dalgalanmalarla yükselip `nan` oluyor. İlk ne denersin?</b></summary>

Learning rate'i düşürmek (örneğin 10 kat). Ardından feature'ların ölçeklenmiş olduğunu kontrol etmek. Neural network'lerde gradient clipping de bir seçenek.
</details>

<details><summary><b>4. Loss'un Hessian'ının eigenvalue'ları 50 ve 0,5. Güvenli en büyük sabit learning rate ne, ve bu η ile düz yönde ilerleme neden yavaş?</b></summary>

$L = 50$, sınır $\eta < 2/50 = 0{,}04$. Düz yönde (eğrilik 0,5) çarpan $1 - 0{,}04 \times 0{,}5 = 0{,}98$: hata her adımda sadece %2 azalır, %1'e inmek için yaklaşık 230 adım gerekir. Condition number 100; feature scaling, momentum ya da second-order bir yöntem bu farkı kapatır.
</details>

<details><summary><b>5. Kendi yazdığın gradient ile numerical gradient arasında relative error 0,5 çıktı. Ne düşünürsün?</b></summary>

Gradient kodunda kesinlikle bir hata var: bir işaret, bir eksik çarpan (örneğin MSE'deki 2 ya da $1/n$) ya da yanlış bir indeks. Model yine de bir süre loss'u düşürüyor gibi görünebilir, ama yanlış yere yakınsar. Parametreleri tek tek kontrol ederek hangi bileşenin yanlış olduğunu bul.
</details>

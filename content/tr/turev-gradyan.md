## Neden bu konu?

Bir model eğitmek, bir hata sayısını (loss) küçültecek ayarları bulmaktır. Bunun için her ayarı biraz oynatınca hatanın ne kadar değiştiğini bilmek gerekir. Bu "biraz oynatınca ne kadar değişir" sorusunun matematikteki adı **derivative**. Birden fazla ayar varsa hepsinin derivative'lerini bir araya koyduğumuz vector **gradient**. Zincir gibi birbirine bağlı hesaplarda derivative'i bulmanın kuralı da **chain rule**. Deep learning'deki backpropagation bu üç fikrin bir araya gelmesinden ibaret.

## Derivative: anlık değişim hızı

Arabanın kilometre sayacı konumu gösterir, hız göstergesi ise konumun **ne kadar hızlı değiştiğini**. Hız göstergesi, kilometre sayacının derivative'idir. "Şu an saatte 80 km" demek, bu hızla devam edersen bir saatte 80 km daha gideceğin anlamına gelir.

Bir fonksiyonun bir noktadaki derivative'i, grafiğin o noktadaki **eğimidir**. Hesaplamak için iki yakın nokta alırız ve aradaki farkı küçülterek limite gideriz:

$$f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}$$

- $f(x)$: fonksiyonun $x$ noktasındaki değeri; $h$: $x$'ten yapılan küçük adım.
- $\frac{f(x+h) - f(x)}{h}$: iki nokta arasındaki ortalama eğim; $\lim_{h \to 0}$: $h$ sıfıra yaklaşırken bu eğimin vardığı değer.

<!-- sim:tangent -->

> **Gerçek hayatta:** Ekonomide "marginal" kelimesi derivative demektir. Bir kafe günde 200 kahve satıyor. 201'inci kahvenin ek maliyeti (marginal cost) ve getirdiği ek gelir (marginal revenue) derivative'lerdir. İşletme, ek gelir ek maliyetten büyük olduğu sürece üretimi artırır. Simulation'daki "Reklam → gelir" fonksiyonu da azalan getiriyi gösteriyor: ilk reklam liraları çok getiri sağlar, sonrakiler giderek daha az.

Sık kullanılan birkaç kural (ezberlemek gerekmez, kütüphaneler hesaplar ama okumayı kolaylaştırır):

| Fonksiyon | Derivative | Yorum |
|---|---|---|
| $c$ (sabit) | $0$ | Değişmeyen şeyin değişim hızı sıfır |
| $x^n$ | $n x^{n-1}$ | $x^2$'nin eğimi $2x$: sağa gittikçe dikleşir |
| $e^x$ | $e^x$ | Büyüme hızı kendi büyüklüğüne eşit (bileşik faiz) |
| $\ln x$ | $1/x$ | Büyüdükçe yavaşlar |
| $a f + b g$ | $a f' + b g'$ | Toplamın derivative'i derivative'lerin toplamı |

### Tanımdan bir derivative, sayılarla

$f(x) = x^2$'nin $x = 3$'teki derivative'ini tanımdan hesaplayalım. $h$'yi küçülttükçe oran bir sayıya yerleşiyor:

| $h$ | $f(3 + h)$ | $\dfrac{f(3+h) - f(3)}{h}$ |
|---|---|---|
| 1 | 16 | 7 |
| 0,1 | 9,61 | 6,1 |
| 0,01 | 9,0601 | 6,01 |
| 0,001 | 9,006001 | 6,001 |

Oran 6'ya yaklaşıyor: $f'(3) = 6$, kuraldaki $2x$ ile aynı. Anlamı: $x$ 3'ün etrafında küçük bir miktar artarsa, $f$ bunun yaklaşık **6 katı** artar.

### Çarpım kuralı ve ML'in iki önemli derivative'i

İki fonksiyonun çarpımının derivative'i: $(f g)' = f' g + f g'$. Örnek: $x^2 e^x$'in derivative'i $2x e^x + x^2 e^x$; $x = 1$'de $2e + e = 3e \approx 8{,}15$.

ML'de en sık karşılaşacağın iki derivative:

- **Sigmoid:** $\sigma(z) = \dfrac{1}{1 + e^{-z}}$ ise $\sigma'(z) = \sigma(z)\,(1 - \sigma(z))$. 
  - $z = 0$: $\sigma = 0{,}5$, $\sigma' = 0{,}5 \times 0{,}5 =$ **0,25** (en büyük değeri).
  - $z = 2$: $\sigma = 0{,}881$, $\sigma' = 0{,}881 \times 0{,}119 =$ **0,105**.
  - $z = 6$: $\sigma \approx 0{,}9975$, $\sigma' \approx 0{,}0025$. Sigmoid doyunca (çok büyük ya da çok küçük $z$) eğim neredeyse sıfır: öğrenme durur.
- **ReLU:** $\text{ReLU}(z) = \max(0, z)$; derivative $z > 0$ için **1**, $z < 0$ için **0**. Pozitif bölgede eğim hiç küçülmez; deep learning'de sigmoid yerine ReLU kullanılmasının ana sebebi bu.

**Derivative = 0** olan yerler özeldir: grafik orada düzdür. Tepeler, çukurlar ve düzlükler bu noktalardadır. Optimization'ın bütün işi bu noktaları bulmaktır.

### İkinci derivative: eğrilik

Derivative'in derivative'i, $f''(x)$, eğimin **ne kadar hızlı değiştiğini**, yani grafiğin ne kadar kıvrıldığını söyler. Arabada derivative hızsa, ikinci derivative **ivmedir**.

**Örnek:** $f(x) = x^3 - 3x$.
- $f'(x) = 3x^2 - 3$. Sıfır olduğu yerler: $x = 1$ ve $x = -1$.
- $f''(x) = 6x$.
- $x = 1$'de $f'' = 6 > 0$: yukarı kıvrık, **çukur** (local minimum), $f(1) = -2$.
- $x = -1$'de $f'' = -6 < 0$: aşağı kıvrık, **tepe** (local maximum), $f(-1) = 2$.

Bu, "derivative = 0" noktasının ne olduğunu anlamanın en basit yolu: **second derivative test**.

## Taylor approximation: yakından bakınca her şey düz

Bir eğriye yeterince yakından bakarsan düz bir çizgi gibi görünür; Dünya da üzerinde yürürken düz görünür. Bu yüzden bir fonksiyonu bir noktanın yakınında tangent çizgisiyle yaklaşık hesaplayabiliriz:

$$f(x + h) \approx f(x) + f'(x)\, h + \tfrac{1}{2} f''(x)\, h^2$$

- $h$: $x$'ten ne kadar uzaklaştığımız; $f'(x)$: eğim (birinci derivative); $f''(x)$: eğimin değişme hızı, yani eğrilik (ikinci derivative).

İlk iki terim düz çizgi (linear approximation), üçüncü terim eğriliği ekler (quadratic approximation). Gradient descent ilk iki terimi, Newton method üçünü kullanır; bu yüzden Newton daha az adımda sonuca varır.

**Örnek:** $e^{0{,}1}$'i hesaplayalım. $f(x) = e^x$'in $x = 0$'daki değeri ve bütün derivative'leri 1. $h = 0{,}1$ ile:
- Linear: $1 + 0{,}1 = 1{,}1$
- Quadratic: $1 + 0{,}1 + \frac12 (0{,}1)^2 = 1{,}105$
- Gerçek değer: 1,10517. Üçüncü terimi eklemek hatayı 0,005'ten 0,0002'ye indirdi.

> **Gerçek hayatta:** $\sqrt{101}$'i hesap makinesiz bulmak: $\sqrt{100} = 10$, $\sqrt{x}$'in derivative'i $\frac{1}{2\sqrt{x}} = 0{,}05$. Yani $\sqrt{101} \approx 10 + 0{,}05 \cdot 1 = 10{,}05$. Gerçek değer 10,0499. Bankacılıktaki "72 kuralı" (yüzde r faizle paran yaklaşık 72/r yılda ikiye katlanır) da $\ln(1+r) \approx r$ yaklaşımından gelir.

## Convex ve concave fonksiyonlar

- **Convex** (dışbükey): kase şeklinde, yukarı kıvrılır. İkinci derivative $\ge 0$. Herhangi iki noktasını birleştiren çizgi grafiğin üstünde kalır. En güzel özelliği: **tek bir çukuru var**, bulduğun minimum gerçek minimumdur.
- **Concave** (içbükey): ters kase, aşağı kıvrılır. İkinci derivative $\le 0$.

> **Gerçek hayatta:** Azalan getiri concave'dir: ilk saat çalışmak notunu çok artırır, onuncu saat çok az. Linear regression'ın squared error loss'u convex'tir; bu yüzden tek ve kesin bir çözümü vardır. Neural network'lerin loss'u convex değildir, çok sayıda çukuru ve eyeri vardır; bu yüzden eğitimleri daha zordur.

## Partial derivative ve gradient: dağda yürüyüş

Gerçek problemlerde tek değil, yüzlerce değişken vardır. Bir dağın yamacında durduğunu düşün. Konumun iki sayı: doğu-batı (x) ve kuzey-güney (y). Yükseklik bu ikisinin fonksiyonu: $f(x, y)$.

- **Partial derivative** $\frac{\partial f}{\partial x}$: sadece doğuya bir adım atarsan (y sabit) yükseklik ne kadar değişir?
- $\frac{\partial f}{\partial y}$: sadece kuzeye bir adım atarsan?
- **Gradient**, bu ikisini bir vector'de toplar: $\nabla f = \left[\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right]$.

Gradient'in iki sihirli özelliği var: **en dik yokuş yukarı** yönü gösterir ve uzunluğu o yokuşun dikliğidir. Ters yönü, $-\nabla f$, en dik iniş yönüdür. Gradient descent tam olarak "her adımda $-\nabla f$ yönünde biraz yürü" demek.

<!-- sim:gradfield -->

> **Gerçek hayatta:** Yağmur suyu bir yamaçtan her zaman en dik iniş yönünde, yani $-\nabla f$ yönünde akar. Bir ev fiyatı modelinde $\frac{\partial \text{fiyat}}{\partial \text{m}^2}$ ise "oda sayısı, semt, yaş aynı kalırken 1 m² daha büyük bir ev ne kadar pahalı olur" sorusunun cevabıdır. Linear regression'daki her coefficient tam olarak böyle bir partial derivative'dir.

**Örnek:** $f(x, y) = x^2 + 3y^2$ (bir kase).

$$\nabla f = [2x,\; 6y] \qquad \nabla f(1, 1) = [2, 6]$$

(1, 1) noktasında y yönü x yönünden 3 kat daha dik. Gradient descent bu noktadan $[-2, -6]$ yönüne, çoğunlukla y'yi küçültecek şekilde adım atar.

### Directional derivative: başka bir yöne gidersem?

Partial derivative'ler sadece eksen yönlerindeki eğimi verir. Kuzeydoğuya yürüsem? Birim uzunlukta bir yön vector'ü $u$ için eğim, gradient ile o yönün **iç çarpımıdır**:

$$D_u f = \nabla f \cdot u = \lVert \nabla f \rVert \cos\theta$$

- $u$: yürümek istediğimiz yön (uzunluğu 1 olan vector); $D_u f$: o yöndeki eğim.
- $\nabla f$: gradient; $\lVert \nabla f \rVert$: gradient'in uzunluğu; $\theta$: gradient ile $u$ arasındaki açı.

**Örnek:** $f = x^2 + 3y^2$, (1, 1) noktasında $\nabla f = [2, 6]$.
- Doğuya ($u = [1, 0]$): eğim 2.
- Kuzeydoğuya ($u = [1, 1]/\sqrt{2}$): eğim $(2 + 6)/\sqrt 2 = 5{,}66$.
- Gradient yönünde ($u = [2, 6]/\lVert[2,6]\rVert$): eğim $\lVert [2, 6] \rVert = \sqrt{40} = 6{,}32$. **Hiçbir yön bundan dik değil**, çünkü $\cos\theta$ en fazla 1 olabilir ve bu sadece $u$ gradient'le aynı yöndeyken olur.
- Gradient'e dik bir yönde ($u = [3, -1]/\sqrt{10}$): eğim $(6 - 6)/\sqrt{10} = 0$. Kontur çizgisi boyunca yürüyorsun, yükseklik değişmiyor.

Gradient'in "en dik yön" olmasının kanıtı bu kadar kısa.

**Jacobian** ve **Hessian** aynı fikrin genişlemiş hâlleri: birden fazla çıktısı olan bir fonksiyonun bütün partial derivative'lerini bir matrix'e koyarsan Jacobian, gradient'in kendi derivative'lerini (ikinci derivative'leri) bir matrix'e koyarsan Hessian elde edersin. Hessian, bir noktanın kase mi eyer mi olduğunu söyler (önceki konudaki positive definite fikri) ve Newton method'un yakıtıdır.

**Jacobian, örnekle:** $F(x, y) = (xy,\; x + y^2)$ iki çıktılı bir fonksiyon. Her satır bir çıktının gradient'i:

$$J = \begin{pmatrix} \partial_x (xy) & \partial_y (xy) \\ \partial_x (x + y^2) & \partial_y (x + y^2) \end{pmatrix} = \begin{pmatrix} y & x \\ 1 & 2y \end{pmatrix}, \qquad J(1, 2) = \begin{pmatrix} 2 & 1 \\ 1 & 4 \end{pmatrix}$$

Anlamı: (1, 2) noktasından $(\Delta x, \Delta y)$ kadar kayarsan çıktı yaklaşık $J \cdot (\Delta x, \Delta y)$ kadar değişir. Neural network'te her katman bir Jacobian'dır; backpropagation bu matrisleri zincir halinde çarpar.

**Hessian, örnekle:** $f(x, y) = x^2 + xy + y^2 - 3x$.
- Gradient: $\nabla f = [2x + y - 3,\; x + 2y]$. Sıfır yapan nokta: $2x + y = 3$ ve $x + 2y = 0$, yani $(2, -1)$.
- Hessian: $H = \begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$. Eigenvalue'ları 3 ve 1, ikisi de pozitif: her yönde yukarı kıvrık, (2, −1) bir **minimum**, $f(2, -1) = -3$.
- Karşılaştır: $g(x, y) = x^2 - y^2$'nin Hessian'ı $\text{diag}(2, -2)$; bir eigenvalue pozitif, biri negatif: (0, 0) bir **saddle point**.

## Chain rule: oranlar çarpılır

Bir hesap zincir gibi ilerliyorsa, $x \to u \to y$, toplam değişim hızı halkaların hızlarının çarpımıdır:

$$\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$$

- $u$: zincirin ortasındaki ara değer; $\frac{du}{dx}$: $x$ değişince $u$'nun değişme hızı; $\frac{dy}{du}$: $u$ değişince $y$'nin değişme hızı.

<!-- fig:chain -->

> **Gerçek hayatta:** Bisikletin pedalını bir tur çevirdiğinde ön dişli arka dişliyi 3 tur, arka dişli de tekerleği 1 tur döndürüyorsa, pedal başına tekerlek 3 × 1 = 3 tur döner. Döviz çevirmek de böyle: TL → USD kuru ve USD → EUR kuru biliniyorsa, TL → EUR kuru ikisinin çarpımıdır.

**Örnek:** $y = (3x + 1)^2$. İç halka $u = 3x + 1$, $\frac{du}{dx} = 3$. Dış halka $y = u^2$, $\frac{dy}{du} = 2u$. Çarpım: $\frac{dy}{dx} = 2(3x+1) \cdot 3 = 6(3x + 1)$. $x = 1$'de: $6 \cdot 4 = 24$.

### Çok değişkenli chain rule: tek bir nöronda elle

Deep learning'in en küçük parçası: bir nöron ve loss'u.

$$z = w x + b, \qquad a = \sigma(z), \qquad L = (a - y)^2$$

- $x$: girdi; $w$: weight (ağırlık); $b$: bias (sabit terim); $z$: ağırlıklı toplam.
- $\sigma$: sigmoid fonksiyonu, $z$'yi 0 ile 1 arasına sıkıştırır; $a$: nöronun çıktısı.
- $y$: doğru cevap; $L$: loss, yani çıktının doğru cevaptan uzaklığının karesi.

Değerler: $x = 2$, $y = 1$, $w = 0{,}5$, $b = -1$.

**İleri (forward):** $z = 0{,}5 \cdot 2 - 1 = 0$, $a = \sigma(0) = 0{,}5$, $L = (0{,}5 - 1)^2 = 0{,}25$.

**Geri (backward), her halkanın yerel derivative'i:**

| Halka | Yerel derivative | Değer |
|---|---|---|
| $L = (a - y)^2$ | $\partial L / \partial a = 2(a - y)$ | $2(0{,}5 - 1) = -1$ |
| $a = \sigma(z)$ | $\partial a / \partial z = a(1 - a)$ | $0{,}25$ |
| $z = wx + b$ | $\partial z / \partial w = x$, $\partial z / \partial b = 1$ | $2$ ve $1$ |

**Chain rule ile çarp:**
- $\dfrac{\partial L}{\partial w} = (-1) \times 0{,}25 \times 2 =$ **−0,5**
- $\dfrac{\partial L}{\partial b} = (-1) \times 0{,}25 \times 1 =$ **−0,25**

Kontrol: $w$'yu 0,00001 artırıp azaltarak sayısal derivative alınca −0,49999 çıkıyor. İkisi de negatif: $w$ ve $b$'yi artırmak $a$'yı 1'e yaklaştırır ve loss'u düşürür. $\partial L / \partial a$ değeri **bir kez** hesaplandı ve iki parametrenin gradient'inde de kullanıldı; backpropagation'ın verimliliği bu yeniden kullanımdan gelir (deep learning bölümündeki backpropagation konusu).

### Backpropagation'a bir bakış

Bir neural network, girdi ile loss arasında uzun bir zincirdir: girdi → katman 1 → katman 2 → … → tahmin → loss. Her ağırlığın loss'a etkisini bulmak için chain rule'u sondan başa doğru uygularız ve yerel derivative'leri çarparak geri taşırız. Backpropagation, bu çarpımları akıllıca, her ara sonucu bir kez hesaplayarak yapan algoritmadır. PyTorch ve TensorFlow'daki **autograd** bunu otomatik yapar: sen fonksiyonu yazarsın, gradient'i o hesaplar.

Zincir çok uzunsa ve her halkadaki oran 1'den küçükse çarpım sıfıra yaklaşır (**vanishing gradient**); 1'den büyükse patlar (**exploding gradient**). Deep learning'deki pek çok numara (ReLU, residual connection, normalization) bu çarpımı dengede tutmak içindir.

## Python

```python
import numpy as np

# 1) Sayısal derivative (finite difference): tanımın kendisi
f = lambda x: x**2
h = 1e-5
(f(3 + h) - f(3 - h)) / (2 * h)       # ~6.0 (central difference daha doğru)

# 2) Sembolik derivative
import sympy as sp
x, y = sp.symbols('x y')
sp.diff((3*x + 1)**2, x)              # 18*x + 6
g = x**2 + 3*y**2
[sp.diff(g, v) for v in (x, y)]       # [2*x, 6*y]: gradient
sp.hessian(g, (x, y))                 # [[2, 0], [0, 6]]

# 3) Otomatik derivative (autograd), deep learning böyle çalışır
import torch
w = torch.tensor([1.0, 1.0], requires_grad=True)
loss = w[0]**2 + 3 * w[1]**2
loss.backward()
w.grad                                # tensor([2., 6.])
```

## Sık yapılan hatalar

- **Sayısal derivative'de h'yi çok küçük seçmek.** $h = 10^{-15}$ gibi bir değerde bilgisayarın yuvarlama hatası sonucu bozar. $10^{-5}$ civarı ve central difference genelde güvenlidir.
- **Gradient'i iniş yönü sanmak.** Gradient yokuş **yukarı** gösterir. Loss'u küçültmek için eksi işaretiyle, $-\nabla f$ yönünde gidilir.
- **Derivative = 0'ı minimum sanmak.** Tepe, çukur ya da eyer olabilir. Hangisi olduğunu ikinci derivative (Hessian) söyler.
- **Partial derivative'i "diğerleri sabitken" kısmını unutarak yorumlamak.** Gerçek hayatta m² artınca oda sayısı da genelde artar; coefficient bunu değil, sadece m²'nin tek başına etkisini ölçer.
- **Feature'ları ölçeklemeden gradient kullanmak.** Bir feature binlerle, diğeri ondalıklarla ölçülüyorsa gradient bir yönde çok uzun olur ve kase çok basık bir ellipse'e döner. Gradient descent zikzak çizer. Sonraki konuda göreceğiz.

## Kendini test et

<details><summary><b>1. f(x) = x³ fonksiyonunun x = 2'deki derivative'i nedir ve ne anlama gelir?</b></summary>

$f'(x) = 3x^2$, $f'(2) = 12$. x = 2 civarında x'i küçük bir miktar artırırsan f yaklaşık 12 katı kadar artar: x 2,01 olursa f yaklaşık 8 + 0,12 = 8,12 olur (gerçek değer 8,1206).
</details>

<details><summary><b>2. f(x, y) = x² + 3y² için (2, −1) noktasındaki gradient ve en hızlı iniş yönü nedir?</b></summary>

$\nabla f = [2x, 6y] = [4, -6]$. En hızlı iniş yönü bunun tersi: $[-4, 6]$.
</details>

<details><summary><b>3. Bir network'te 10 katman var ve her katmanın yerel derivative'i yaklaşık 0,5. İlk katmana ulaşan gradient sinyali ne olur?</b></summary>

Chain rule'a göre çarpılırlar: $0{,}5^{10} \approx 0{,}001$. Sinyal yaklaşık bin kat zayıflar; ilk katmanlar neredeyse hiç öğrenmez. Bu vanishing gradient problemidir.
</details>

<details><summary><b>4. Sigmoid'in derivative'i en fazla 0,25. 10 sigmoid katmanı üst üste konursa, sadece aktivasyonlardan gelen çarpan en fazla ne olur?</b></summary>

$0{,}25^{10} \approx 9{,}5 \times 10^{-7}$. İlk katmana ulaşan gradient, ağırlıklar 1 civarındaysa milyonda birin altına iner: **vanishing gradient**. ReLU'nun pozitif bölgedeki derivative'i 1 olduğu için bu çarpım küçülmez.
</details>

<details><summary><b>5. f(x, y) = x² + 4xy + y² için (0, 0) ne tür bir nokta?</b></summary>

Gradient $[2x + 4y,\; 4x + 2y]$, (0, 0)'da sıfır. Hessian $\begin{pmatrix} 2 & 4 \\ 4 & 2 \end{pmatrix}$, eigenvalue'ları $2 + 4 = 6$ ve $2 - 4 = -2$. Biri pozitif, biri negatif: **saddle point**. Örneğin $x = y$ doğrusu boyunca $f = 6x^2$ (çukur), $x = -y$ boyunca $f = -2x^2$ (tepe).
</details>

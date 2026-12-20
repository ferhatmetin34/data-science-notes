## Neden bu konu?

Bir model eğitmek, bir hata sayısını (loss) küçültecek ayarları bulmaktır. Bunun için her ayarı biraz oynatınca hatanın ne kadar değiştiğini bilmek gerekir. Bu "biraz oynatınca ne kadar değişir" sorusunun matematikteki adı **derivative**. Birden fazla ayar varsa hepsinin derivative'lerini bir araya koyduğumuz vector **gradient**. Zincir gibi birbirine bağlı hesaplarda derivative'i bulmanın kuralı da **chain rule**. Deep learning'deki backpropagation bu üç fikrin bir araya gelmesinden ibaret.

## Derivative: anlık değişim hızı

Arabanın kilometre sayacı konumu gösterir, hız göstergesi ise konumun **ne kadar hızlı değiştiğini**. Hız göstergesi, kilometre sayacının derivative'idir. "Şu an saatte 80 km" demek, bu hızla devam edersen bir saatte 80 km daha gideceğin anlamına gelir.

Bir fonksiyonun bir noktadaki derivative'i, grafiğin o noktadaki **eğimidir**. Hesaplamak için iki yakın nokta alırız ve aradaki farkı küçülterek limite gideriz:

$$f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}$$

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

**Derivative = 0** olan yerler özeldir: grafik orada düzdür. Tepeler, çukurlar ve düzlükler bu noktalardadır. Optimization'ın bütün işi bu noktaları bulmaktır.

## Taylor approximation: yakından bakınca her şey düz

Bir eğriye yeterince yakından bakarsan düz bir çizgi gibi görünür; Dünya da üzerinde yürürken düz görünür. Bu yüzden bir fonksiyonu bir noktanın yakınında tangent çizgisiyle yaklaşık hesaplayabiliriz:

$$f(x + h) \approx f(x) + f'(x)\, h + \tfrac{1}{2} f''(x)\, h^2$$

İlk iki terim düz çizgi (linear approximation), üçüncü terim eğriliği ekler (quadratic approximation). Gradient descent ilk iki terimi, Newton method üçünü kullanır; bu yüzden Newton daha az adımda sonuca varır.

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

**Jacobian** ve **Hessian** aynı fikrin genişlemiş hâlleri: birden fazla çıktısı olan bir fonksiyonun bütün partial derivative'lerini bir matrix'e koyarsan Jacobian, gradient'in kendi derivative'lerini (ikinci derivative'leri) bir matrix'e koyarsan Hessian elde edersin. Hessian, bir noktanın kase mi eyer mi olduğunu söyler (önceki konudaki positive definite fikri) ve Newton method'un yakıtıdır.

## Chain rule: oranlar çarpılır

Bir hesap zincir gibi ilerliyorsa, $x \to u \to y$, toplam değişim hızı halkaların hızlarının çarpımıdır:

$$\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$$

<!-- fig:chain -->

> **Gerçek hayatta:** Bisikletin pedalını bir tur çevirdiğinde ön dişli arka dişliyi 3 tur, arka dişli de tekerleği 1 tur döndürüyorsa, pedal başına tekerlek 3 × 1 = 3 tur döner. Döviz çevirmek de böyle: TL → USD kuru ve USD → EUR kuru biliniyorsa, TL → EUR kuru ikisinin çarpımıdır.

**Örnek:** $y = (3x + 1)^2$. İç halka $u = 3x + 1$, $\frac{du}{dx} = 3$. Dış halka $y = u^2$, $\frac{dy}{du} = 2u$. Çarpım: $\frac{dy}{dx} = 2(3x+1) \cdot 3 = 6(3x + 1)$. $x = 1$'de: $6 \cdot 4 = 24$.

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

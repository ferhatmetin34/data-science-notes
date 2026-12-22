## Neden bu konu?

Bir neural network'ü eğitmek tek bir soruya cevap aramaktır: **loss'u azaltmak için milyonlarca weight'in her birini hangi yöne, ne kadar oynatmalıyım?** Cevap türevdir. Ama bu weight'ler tek tek sayılar olarak değil, vector'ler ve matrix'ler hâlinde durur. Matrix calculus, türevi bu kalabalığa topluca uygulamanın dilidir.

Calculus bölümünde tek değişkenli türevi ve gradient'i gördük. Burada üç adım ileri gidiyoruz:

1. Birden çok çıktısı olan fonksiyonlar için **Jacobian**.
2. Sık kullanılan türev kuralları ve onların **matrix** hâlleri.
3. Chain rule'un matrix versiyonu ve onun en ünlü uygulaması: **backpropagation**.

## Neyin neye göre türevi? Şekiller tablosu

Matrix calculus'ta ilk soru her zaman şudur: girdi ne şekilde, çıktı ne şekilde?

| Fonksiyon | Türevin adı | Şekli | Örnek |
|---|---|---|---|
| Sayı → sayı | Türev $f'(x)$ | sayı | Hız |
| Vector → sayı | Gradient $\nabla f$ | vector ($n$) | Loss'un weight'lere göre türevi |
| Vector → vector | Jacobian $J$ | matrix ($m \times n$) | Bir layer'ın çıktısının girdisine göre türevi |
| Vector → sayı, ikinci türev | Hessian $H$ | matrix ($n \times n$) | Loss yüzeyinin eğriliği |
| Matrix → sayı | Gradient $\partial L / \partial W$ | $W$ ile aynı şekil | Bir weight matrix'inin gradient'i |

Altın kural: **bir sayının bir şeye göre türevi, o şeyle aynı şekildedir.** $W$ 100×50 ise $\partial L/\partial W$ de 100×50'dir. Kod yazarken bu kural hataların yarısını yakalar.

## Jacobian: her çıktının her girdiye duyarlılığı

$f$ fonksiyonu $n$ girdi alıp $m$ çıktı veriyorsa Jacobian, bütün kısmi türevleri bir tabloya dizer:

$$J = \begin{bmatrix} \dfrac{\partial f_1}{\partial x_1} & \cdots & \dfrac{\partial f_1}{\partial x_n} \\ \vdots & & \vdots \\ \dfrac{\partial f_m}{\partial x_1} & \cdots & \dfrac{\partial f_m}{\partial x_n} \end{bmatrix}$$

- $f_1, \dots, f_m$: fonksiyonun $m$ çıktısı; $x_1, \dots, x_n$: $n$ girdisi.
- $\dfrac{\partial f_i}{\partial x_j}$: $x_j$ biraz değişince $f_i$'nin ne kadar değiştiği (kısmi türev).

Her **satır** bir çıktının gradient'i, her **sütun** bir girdinin bütün çıktılara etkisidir.

> **Gerçek hayatta:** Bir pastanenin kek tarifinde un, şeker ve yumurta miktarı girdiler; lezzet puanı, maliyet ve kalori çıktılar. Jacobian 3×3'lük bir "duyarlılık tablosu"dur: "10 gram daha fazla şeker lezzeti ne kadar, maliyeti ne kadar, kaloriyi ne kadar değiştirir?" Pastacı her sabah bu tabloyu kafasında tutar: şeker kaloriyi çok, maliyeti az etkiler; tereyağı ikisini de çok.

**Asıl fikir: yakından bakınca her şey linear'dır.** Eğri bir dönüşüm, bir noktanın çok yakınında, bir matrix gibi davranır. O matrix Jacobian'dır:

$$f(x + \Delta x) \approx f(x) + J\,\Delta x$$

- $x$: bakılan nokta; $\Delta x$: o noktadan yapılan küçük adım.
- $J$: $x$ noktasındaki Jacobian. Yeni değer, eski değer artı "Jacobian çarpı adım" ile yaklaşık bulunur.

Jacobian'ın determinant'ı ise o noktanın yakınında alanların (hacimlerin) kaç katına çıktığını söyler. Aşağıda küçük kareyi küçült: eğri şekil, Jacobian'ın tahmin ettiği paralelkenara yapışacak.

<!-- sim:jacobian -->

> **Gerçek hayatta:** Bir harita uygulaması dünyayı (enlem, boylam) düz ekrana (x, y) çizer. Bu dönüşümün Jacobian'ının determinant'ı, kutuplara yaklaştıkça büyür. Bu yüzden haritada Grönland neredeyse Afrika kadar büyük görünür, oysa gerçekte Afrika 14 kat daha büyüktür. Determinant "bu bölgede alanlar ne kadar şişiyor?" sorusunun cevabıdır.

## Temel türev kuralları (matrix hâlleri)

Tek değişkenli calculus'taki kuralların matrix karşılıkları. $a$ ve $b$ sabit vector'ler, $A$ sabit bir matrix, $x$ değişken vector'dür.

| Fonksiyon | Gradient | Tek değişkenli karşılığı |
|---|---|---|
| $a^T x$ | $a$ | $(ax)' = a$ |
| $x^T x = \|x\|^2$ | $2x$ | $(x^2)' = 2x$ |
| $x^T A x$ | $(A + A^T)x$, simetrikse $2Ax$ | $(ax^2)' = 2ax$ |
| $\|Ax - b\|^2$ | $2A^T(Ax - b)$ | $((ax-b)^2)' = 2a(ax-b)$ |
| $Ax$ (vector çıktı) | Jacobian $= A$ | $(ax)' = a$ |

Hessian'lar: $x^TAx$'in Hessian'ı $A + A^T$'dir; $\|Ax - b\|^2$'ninki $2A^TA$.

**Elle örnek:** $A = \begin{bmatrix} 2 & 1 \\ 1 & 3 \end{bmatrix}$, $x = (1, 2)$, $f(x) = x^TAx$.

- Açarsak: $f = 2x_1^2 + 2x_1x_2 + 3x_2^2$. $x = (1, 2)$'de $f = 2 + 4 + 12 = 18$.
- Tek tek türev: $\partial f/\partial x_1 = 4x_1 + 2x_2 = 8$; $\partial f/\partial x_2 = 2x_1 + 6x_2 = 14$.
- Formülle: $2Ax = 2 \cdot (2 + 2,\ 1 + 6) = (8, 14)$. ✓

**Least squares'i tek satırda çözmek:** $\|Ax - b\|^2$'nin gradient'ini sıfıra eşitle:

$$2A^T(Ax - b) = 0 \quad\Rightarrow\quad A^TAx = A^Tb$$

Bu, Orthogonality konusunda geometriyle (dik açı) bulduğumuz **normal equations**'ın aynısıdır. Hessian $2A^TA$ positive semidefinite olduğu için bu nokta bir minimum'dur (Positive definite konusu). Üç konu burada birleşiyor.

## Chain rule'un matrix hâli

Tek değişkende $(g(f(x)))' = g'(f(x)) \cdot f'(x)$. Vector'lerde türevler Jacobian olduğu için çarpım bir **matrix çarpımı** olur:

$$J_{g \circ f}(x) = J_g(f(x)) \; J_f(x)$$

- $g \circ f$: önce $f$'yi, sonra $g$'yi uygulayan bileşik fonksiyon.
- $J_f(x)$: $f$'nin $x$'teki Jacobian'ı; $J_g(f(x))$: $g$'nin, $f$'nin çıktısındaki Jacobian'ı. Bileşik fonksiyonun Jacobian'ı bu ikisinin çarpımıdır.

Bir neural network, art arda uygulanan birçok fonksiyondur: $L = \ell(f_k(\dots f_2(f_1(x))))$. Loss'un ilk layer'ın weight'lerine göre türevi, bütün bu Jacobian'ların çarpımıdır.

**Hangi uçtan çarpmalı?** Matrix çarpımı birleşmelidir, yani sırayı seçebilirsin. Loss tek bir sayı olduğu için en sondaki Jacobian aslında bir satır vector'üdür. **Sondan başa** çarparsan her adımda "satır vector'ü × matrix" yaparsın: ucuzdur. Baştan sona çarparsan dev matrix × matrix çarpımları yaparsın. Sondan başa çarpmaya **reverse mode** ya da **backpropagation** denir. Deep learning'in pratikte mümkün olmasının sebebi budur: bir milyon parametrenin gradient'i, aşağı yukarı bir forward pass'in maliyetiyle bulunur.

> **Gerçek hayatta:** Bir restoranda müşteri yemekten şikâyet ediyor (loss). Müdür sorumluluğu geriye doğru dağıtır: garson ne kadar etkiledi? Garson "yemek mutfaktan böyle geldi" der, şef "sebzeler tedarikçiden bayat geldi" der. Her halka, kendisine gelen sorumluluğu kendi payıyla çarparak bir öncekine iletir. Sonunda her çalışan "kötü sonuçta benim payım ne kadar, neyi değiştirmeliyim?" sorusunun cevabını alır. Backpropagation tam olarak budur: hata sondan başa, chain rule ile dağıtılır.

## Backpropagation'ı elle yapmak: tek bir neuron

Bir neuron: $z = wx + b$, $y = \sigma(z)$ (sigmoid), loss $L = (y - t)^2$. Değerler: $x = 1{,}5$, $w = 0{,}8$, $b = -0{,}5$, hedef $t = 1$.

**Forward (ileri):**

- $z = 0{,}8 \cdot 1{,}5 - 0{,}5 = 0{,}7$
- $y = \sigma(0{,}7) = 0{,}668$
- $L = (0{,}668 - 1)^2 = 0{,}110$

**Backward (geri), her adımda yerel türev × sağdan gelen:**

- $\partial L/\partial y = 2(y - t) = -0{,}664$
- $\partial y/\partial z = y(1 - y) = 0{,}222$, yani $\partial L/\partial z = -0{,}664 \cdot 0{,}222 = -0{,}147$
- $\partial z/\partial w = x = 1{,}5$, yani $\partial L/\partial w = -0{,}147 \cdot 1{,}5 = \mathbf{-0{,}221}$
- $\partial z/\partial b = 1$, yani $\partial L/\partial b = \mathbf{-0{,}147}$

İkisi de negatif: $w$ ve $b$'yi **artırmak** loss'u azaltır. Learning rate 0,5 ile bir adım: $w = 0{,}8 + 0{,}5 \cdot 0{,}221 = 0{,}910$, $b = -0{,}5 + 0{,}5 \cdot 0{,}147 = -0{,}426$. Yeni loss **0,079**: azaldı.

Aşağıda aynı hesabı canlı görebilirsin. "Bir gradient descent adımı" düğmesine birkaç kez bas.

<!-- sim:backprop1 -->

## İki çok kullanılan sonuç

**1. Linear layer.** $y = Wx$ ve sağdan gelen gradient $\delta = \partial L/\partial y$ ise:

$$\frac{\partial L}{\partial W} = \delta\, x^T, \qquad \frac{\partial L}{\partial x} = W^T \delta$$

Şekil kontrolü: $W$ $m \times n$, $\delta$ $m$ uzunluğunda, $x$ $n$ uzunluğunda. $\delta x^T$ gerçekten $m \times n$. $W^T\delta$ gerçekten $n$ uzunluğunda. Formülü unutursan şekillerden geri kurabilirsin.

**2. Softmax + cross-entropy.** Sınıflandırmada logit'ler softmax'tan geçer, olasılıklar $p$ olur, loss $-\log p_{\text{doğru}}$. Logit'lere göre gradient şaşırtıcı derecede basittir:

$$\frac{\partial L}{\partial z} = p - y$$

$y$ doğru sınıfın one-hot vector'üdür. Örnek: $p = (0{,}7;\ 0{,}2;\ 0{,}1)$ ve doğru sınıf birincisi ise gradient $(-0{,}3;\ 0{,}2;\ 0{,}1)$: doğru sınıfın logit'ini artır, diğerlerininkini azalt, ne kadar yanlışsa o kadar çok.

## ML'de nerede?

| Nerede | Matrix calculus'un rolü |
|---|---|
| Neural network eğitimi | Backpropagation = reverse mode chain rule |
| Linear ve ridge regression | Gradient'i sıfırla, kapalı form çözüm |
| Newton ve quasi-Newton | Hessian ya da onun yaklaşığı |
| Normalizing flow'lar, değişken dönüşümü | Olasılık yoğunluğu $\lvert\det J\rvert$ ile düzeltilir |
| Sensitivity analysis | Jacobian: hangi girdi çıktıyı en çok etkiliyor? |
| Explainability (saliency map) | Çıktının girdi pikseline göre gradient'i |
| Adversarial örnekler | Girdiyi gradient yönünde azıcık oynatıp modeli yanıltmak |

> **Gerçek hayatta:** Bir görüntü sınıflandırıcısına "bu fotoğrafta neden kedi dedin?" diye sormanın en basit yolu, "kedi" skorunun her piksele göre gradient'ine bakmaktır. Gradient'in büyük olduğu pikseller (kulaklar, bıyıklar) kararı en çok etkileyenlerdir. Bu ısı haritasına **saliency map** denir.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Şekil (shape) hataları ve transpose karışıklığı.**
Bazı kaynaklar gradient'i sütun, bazıları satır vector'ü olarak yazar (numerator ve denominator layout). Formülleri karıştırınca her şey bir transpose kayar.
- *Fark etme:* `shapes not aligned` hataları; gradient'in şekli parametrenin şekliyle aynı değil.
- *Çözüm:* tek bir konvansiyon seç; her ara sonucun şeklini yanına yaz; altın kural: gradient, parametreyle aynı şekilde olmalı.

**2. Elle türetilen gradient yanlış.**
- *Fark etme:* **gradient checking**: her parametreyi $\pm\epsilon$ ($10^{-5}$ gibi) oynat, $(L(w+\epsilon) - L(w-\epsilon)) / 2\epsilon$ ile karşılaştır. Göreli fark $10^{-6}$'dan büyükse bir hata var. (Simülasyondaki "kontrol" satırı bunu yapıyor.)
- *Çözüm:* hatalı adımı bul ya da gradient'i elle yazmak yerine automatic differentiation (PyTorch, JAX) kullan.

**3. Vanishing ve exploding gradient.**
Backprop birçok Jacobian'ı çarpar. Hepsinin "büyüklüğü" 1'den küçükse çarpım sıfıra (vanishing), büyükse sonsuza (exploding) gider. Sigmoid'in türevi en fazla 0,25'tir: 10 layer'da $0{,}25^{10} \approx 10^{-6}$.
- *Fark etme:* ilk layer'ların gradient norm'ları sondakilerden çok küçük (ya da büyük); loss NaN oluyor; ilk layer'lar hiç öğrenmiyor.
- *Çözüm:* ReLU gibi activation'lar, uygun initialization (Xavier, He), batch/layer normalization, residual connection'lar, exploding için gradient clipping. (Deep learning bölümünde ayrıntılı.)

**4. Hessian çok büyük.**
1 milyon parametre için Hessian $10^{12}$ eleman demektir: saklanamaz.
- *Fark etme:* bellek hatası; Newton adımı hesaplanamıyor.
- *Çözüm:* Hessian'ı hiç kurmadan **Hessian-vector product** hesapla (iki kez autodiff); quasi-Newton (L-BFGS); diagonal yaklaşımlar (Adam'ın ikinci moment'i kabaca bunu yapar).

**5. Softmax ve log'da sayısal taşma.**
$e^{1000}$ bilgisayarda sonsuzdur; $\log 0$ eksi sonsuzdur.
- *Fark etme:* loss `inf` ya da `nan`.
- *Çözüm:* softmax'tan önce en büyük logit'i çıkar (sonucu değiştirmez); log-sum-exp hilesi; kütüphanelerin birleşik fonksiyonlarını kullan (`CrossEntropyLoss` logit alır, softmax'ı kendisi kararlı biçimde yapar).

## Python

```python
import numpy as np

# x^T A x gradient'i: formül ve sayısal kontrol
A = np.array([[2., 1.], [1., 3.]]); x = np.array([1., 2.])
f = lambda x: x @ A @ x
grad = (A + A.T) @ x                          # [8, 14]
eps = 1e-6
num = np.array([(f(x + eps * e) - f(x - eps * e)) / (2 * eps) for e in np.eye(2)])
print(grad, num)                              # ikisi de [8, 14]

# Tek neuron'da backprop
sig = lambda z: 1 / (1 + np.exp(-z))
x, w, b, t = 1.5, 0.8, -0.5, 1.0
z = w * x + b; y = sig(z); L = (y - t) ** 2
dy = 2 * (y - t); dz = dy * y * (1 - y)
dw, db = dz * x, dz
print(L, dw, db)                              # 0.110 -0.221 -0.147

# Linear layer gradient'leri
W = np.random.randn(3, 4); xv = np.random.randn(4); delta = np.random.randn(3)
dW = np.outer(delta, xv)                      # (3, 4), W ile aynı şekil
dx = W.T @ delta                              # (4,)

# Aynı şey automatic differentiation ile (PyTorch)
import torch
w_t = torch.tensor(0.8, requires_grad=True); b_t = torch.tensor(-0.5, requires_grad=True)
L_t = (torch.sigmoid(w_t * 1.5 + b_t) - 1.0) ** 2
L_t.backward()
print(w_t.grad, b_t.grad)                     # -0.2207 -0.1471

# Kararlı softmax
def softmax(z):
    z = z - z.max()
    e = np.exp(z)
    return e / e.sum()
print(softmax(np.array([1000., 999., 998.])))  # [0.665 0.245 0.090]
```

## Sık yapılan hatalar

- **$x^TAx$'in gradient'ini her zaman $2Ax$ sanmak.** Bu sadece $A$ simetrikse doğrudur. Genel formül $(A + A^T)x$.
- **Matrix çarpımında sırayı değiştirmek.** Chain rule'da $J_g J_f$, $J_f J_g$ değildir. Şekiller genelde uyuşmaz bile.
- **Backprop'u "sihir" sanmak.** Sadece chain rule ve akıllıca seçilmiş bir çarpım sırasıdır. Küçük bir örneği bir kez elle yapmak, sonraki bütün hataları anlamayı kolaylaştırır.
- **Gradient'i hesaplayıp sıfırlamayı unutmak.** PyTorch'ta gradient'ler birikir; her adımda `optimizer.zero_grad()` çağrılmazsa önceki adımların gradient'leri toplanır.

## Kendini test et

<details><summary><b>1. f(x) = 3x₁ − 2x₂ + 5x₃ ise ∇f nedir? Bu fonksiyon a^T x şeklinde yazılırsa a nedir?</b></summary>

$\nabla f = (3, -2, 5)$. $a = (3, -2, 5)$: $a^Tx$'in gradient'i her yerde $a$'dır, yani gradient sabittir (düz bir eğik düzlem).
</details>

<details><summary><b>2. W 10×20'lik bir matrix, x 20 uzunluğunda, y = Wx. ∂L/∂y verilmiş. ∂L/∂W'nin ve ∂L/∂x'in şekilleri nedir, nasıl hesaplanır?</b></summary>

$\partial L/\partial W$ 10×20'dir (W ile aynı): $\delta x^T$ (10×1 çarpı 1×20). $\partial L/\partial x$ 20 uzunluğundadır: $W^T\delta$ (20×10 çarpı 10).
</details>

<details><summary><b>3. 3 sınıflı bir modelin softmax çıktısı p = (0,1; 0,6; 0,3), doğru sınıf üçüncüsü. Logit'lere göre gradient nedir ve gradient descent ne yapar?</b></summary>

$p - y = (0{,}1;\ 0{,}6;\ -0{,}7)$. Gradient descent bunun tersi yönde adım atar: üçüncü sınıfın logit'ini en çok artırır, en çok yanlışa giden ikinci sınıfın logit'ini en çok azaltır.
</details>

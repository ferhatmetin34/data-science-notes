## Bu konu neden var?

Bir sinir ağını gradient descent ile eğitmek için her adımda loss'un **her parametreye göre türevine** ihtiyaç var (bkz. [Optimizasyon](#optimizasyon)). Küçük bir dil modelinde bile yüz milyonlarca parametre var. Türevleri nasıl hesaplarız?

- **Sayısal türev** (her parametreyi biraz oynatıp loss'un değişimine bakmak): parametre başına bir ileri geçiş. 100 milyon parametre için 100 milyon ileri geçiş, **tek bir adım için**. İmkânsız.
- **Backpropagation:** bir ileri geçiş ve bir geri geçiş ile **bütün** türevler. Maliyeti, ileri geçişin yaklaşık 2-3 katı, parametre sayısından bağımsız.

Backpropagation, zincir kuralının akıllıca uygulanmasıdır: hesaplamayı küçük adımlardan oluşan bir **computational graph** olarak yazar, türevleri sondan başa doğru bir kez geçerek hesaplar ve ara sonuçları tekrar kullanır. PyTorch, TensorFlow ve JAX'teki "autograd" bunun otomatik hâlidir.

> **Gerçek hayatta:** Rumelhart, Hinton ve Williams'ın 1986'da Nature'da yayımladığı makale, backpropagation'ın gizli katmanlı ağlarda yararlı iç temsiller öğrettiğini gösterdi ve sinir ağlarını yeniden canlandırdı. Aynı fikir (reverse-mode automatic differentiation) daha önce de farklı alanlarda bulunmuştu; Seppo Linnainmaa 1970'te yüksek lisans tezinde genel algoritmayı tarif etmişti.

## Computational graph ve zincir kuralı

Her hesaplama basit işlemlere bölünebilir. $f = (x + y) \cdot z$ fonksiyonunu iki düğümle yazalım: $q = x + y$, $f = q \cdot z$.

**İleri geçiş** ($x = 3$, $y = -1$, $z = 2$): $q = 3 + (-1) = 2$, $f = 2 \cdot 2 = $ **4**.

**Geri geçiş:** sondan başla, $\partial f / \partial f = 1$.

- Çarpma düğümü $f = q z$: $\dfrac{\partial f}{\partial z} = q = $ **2**, $\dfrac{\partial f}{\partial q} = z = 2$.
- Toplama düğümü $q = x + y$: $\dfrac{\partial q}{\partial x} = 1$, $\dfrac{\partial q}{\partial y} = 1$. Zincir kuralı: $\dfrac{\partial f}{\partial x} = \dfrac{\partial f}{\partial q} \cdot \dfrac{\partial q}{\partial x} = 2 \cdot 1 = $ **2**, aynı şekilde $\dfrac{\partial f}{\partial y} = $ **2**.

**Kontrol:** $x$'i 3'ten 3,01'e çıkar: $f = (2{,}01)(2) = 4{,}02$; değişim $0{,}02 / 0{,}01 = 2$. Doğru.

Her düğüm sadece kendi **yerel türevini** bilir; zincir kuralı, sağından gelen türevi ("upstream gradient") yerel türevle çarpıp soluna iletmesini söyler:

$$\underbrace{\frac{\partial L}{\partial \text{girdi}}}_{\text{sola giden}} = \underbrace{\frac{\partial L}{\partial \text{çıktı}}}_{\text{sağdan gelen}} \cdot \underbrace{\frac{\partial\, \text{çıktı}}{\partial\, \text{girdi}}}_{\text{yerel türev}}$$

### Düğüm türlerinin davranışı

| Düğüm | İleri | Geri |
|---|---|---|
| **Toplama** $a + b$ | Toplar | Gelen türevi **değiştirmeden** her iki girdiye dağıtır |
| **Çarpma** $a \cdot b$ | Çarpar | $a$'ya "gelen × $b$", $b$'ye "gelen × $a$": girdileri **çaprazlar** |
| **Max** $\max(a, b)$ | Büyüğü seçer | Türevi sadece büyük olana yönlendirir, küçüğe 0 (ReLU ve max pooling böyle çalışır) |
| **Dallanma** (bir değer iki yerde kullanılıyorsa) | Kopyalar | Gelen türevleri **toplar** |
| **Sigmoid** $\sigma(s)$ | $1/(1+e^{-s})$ | Gelen × $\sigma(s)(1 - \sigma(s))$ |
| **ReLU** | $\max(0, s)$ | $s > 0$ ise gelen, değilse 0 |

## Bir nöronda geri geçiş

$\hat y = \sigma(w_1 x_1 + w_2 x_2 + b)$, loss binary cross-entropy. Zincir:

$$\frac{\partial L}{\partial w_1} = \frac{\partial L}{\partial \hat y} \cdot \frac{\partial \hat y}{\partial s} \cdot \frac{\partial s}{\partial w_1}$$

- $L$: loss; $\hat y$: modelin olasılık tahmini; $s = w_1 x_1 + w_2 x_2 + b$: sigmoid'e giren ağırlıklı toplam.
- Her kesir bir yerel türev: "bu ara değer biraz değişirse sonraki ne kadar değişir?" Çarpımları $w_1$'in loss'a toplam etkisini verir.

Sigmoid ve cross-entropy birlikte kullanıldığında ortadaki iki çarpım güzel biçimde sadeleşir:

$$\frac{\partial L}{\partial \hat y} = -\frac{y}{\hat y} + \frac{1-y}{1-\hat y}, \quad \frac{\partial \hat y}{\partial s} = \hat y (1 - \hat y) \quad \Rightarrow \quad \frac{\partial L}{\partial s} = \hat y - y$$

Yani her parametrenin türevi, "tahmin hatası × o parametrenin çarpıldığı girdi": $\partial L / \partial w_1 = (\hat y - y)\, x_1$. Lojistik regression'ın gradient'i tam olarak budur.

Simülasyonda her kutunun ileri değeri ve geri türevi görünüyor; girdileri değiştir, gradient descent adımları at, ve kare hata ile cross-entropy arasındaki farka bak.

<!-- sim -->

## Çözümlü örnek: küçük bir ağda tam backpropagation

[MLP](#mlp) sayfasındaki ağ: 2 girdi → 2 gizli nöron (ReLU) → 1 çıktı (sigmoid), loss binary cross-entropy.

$$W^{(1)} = \begin{bmatrix} 0{,}5 & -1 \\ 1 & 0{,}5 \end{bmatrix}, \quad b^{(1)} = \begin{bmatrix} 0 \\ -1 \end{bmatrix}, \quad w^{(2)} = \begin{bmatrix} 1 \\ -2 \end{bmatrix}, \quad b^{(2)} = 0{,}5$$

Girdi $x = (1, 2)$, gerçek etiket $y = 1$.

**İleri geçiş:**

| Adım | Hesap | Değer |
|---|---|---|
| $z^{(1)}$ | $W^{(1)} x + b^{(1)}$ | $(-1{,}5;\ 1)$ |
| $h$ | ReLU | $(0;\ 1)$ |
| $z^{(2)}$ | $w^{(2)} \cdot h + b^{(2)} = 0 - 2 + 0{,}5$ | $-1{,}5$ |
| $\hat y$ | $\sigma(-1{,}5)$ | **0,182** |
| $L$ | $-\ln 0{,}182$ | **1,701** |

**Geri geçiş** (sağdan sola):

| Adım | Formül | Değer |
|---|---|---|
| $\delta^{(2)} = \partial L / \partial z^{(2)}$ | $\hat y - y$ | $0{,}182 - 1 = $ **−0,818** |
| $\partial L / \partial w^{(2)}$ | $\delta^{(2)} \cdot h$ | $(-0{,}818 \cdot 0;\ -0{,}818 \cdot 1) = (0;\ -0{,}818)$ |
| $\partial L / \partial b^{(2)}$ | $\delta^{(2)}$ | $-0{,}818$ |
| $\partial L / \partial h$ | $\delta^{(2)} \cdot w^{(2)}$ | $(-0{,}818 \cdot 1;\ -0{,}818 \cdot (-2)) = (-0{,}818;\ 1{,}635)$ |
| $\delta^{(1)} = \partial L / \partial z^{(1)}$ | $\partial L / \partial h \odot \text{ReLU}'(z^{(1)})$ | $z_1 = -1{,}5 < 0 \Rightarrow 0$; $z_2 = 1 > 0 \Rightarrow 1{,}635$. Sonuç $(0;\ 1{,}635)$ |
| $\partial L / \partial W^{(1)}$ | $\delta^{(1)} x^\top$ | 1. satır $(0;\ 0)$, 2. satır $1{,}635 \cdot (1;\ 2) = (1{,}635;\ 3{,}270)$ |
| $\partial L / \partial b^{(1)}$ | $\delta^{(1)}$ | $(0;\ 1{,}635)$ |

İki şeye dikkat:
- 1. gizli nöron ReLU'da **kapalı** ($z_1 < 0$) olduğu için ona hiçbir gradient ulaşmadı; bu adımda ağırlıkları değişmeyecek. (Bir nöron her örnekte kapalı kalırsa hiç öğrenmez: "dead ReLU".)
- $w^{(2)}_1$'in gradient'i 0, çünkü çarpıldığı $h_1$ sıfır.

**Güncelleme** ($\eta = 0{,}1$, $w \leftarrow w - \eta \cdot \partial L/\partial w$): $w^{(2)}_2$: $-2 + 0{,}082 = -1{,}918$; $b^{(2)}$: $0{,}582$; $W^{(1)}$'in 2. satırı $(0{,}836;\ 0{,}173)$; $b^{(1)}_2 = -1{,}164$.

**Yeni ileri geçiş:** $z_2 = 0{,}836 + 0{,}173 \cdot 2 - 1{,}164 = 0{,}019$, $h_2 = 0{,}019$; $z^{(2)} = -1{,}918 \cdot 0{,}019 + 0{,}582 = 0{,}545$; $\hat y = \sigma(0{,}545) = $ **0,633**. Loss **1,701 → 0,457**. Tek bir adımda tahmin 0,18'den 0,63'e çıktı.

### Vektör biçimi

Herhangi bir katman $\ell$ için:

$$\delta^{(\ell)} = \left(W^{(\ell+1)\top} \delta^{(\ell+1)}\right) \odot f'\!\left(z^{(\ell)}\right), \qquad \frac{\partial L}{\partial W^{(\ell)}} = \delta^{(\ell)}\, a^{(\ell-1)\top}, \qquad \frac{\partial L}{\partial b^{(\ell)}} = \delta^{(\ell)}$$

- $\ell$: katman numarası; $W^{(\ell)}$: o katmanın ağırlık matrisi; $z^{(\ell)}$: aktivasyondan önceki değerler; $a^{(\ell-1)}$: önceki katmanın çıktısı.
- $\delta^{(\ell)}$: katmanın hata sinyali, yani loss'un $z^{(\ell)}$'ye göre türevi; $f'$: aktivasyon fonksiyonunun türevi; $\odot$: eleman eleman çarpım.

Hata sinyali $\delta$, ağırlık matrisinin transpozuyla geri taşınır ve her katmanda aktivasyonun türeviyle "filtrelenir". Batch'te bu çarpımlar matris çarpımı olur; geri geçiş, ileri geçişle aynı tür işlemleri yapar.

### Vanishing gradient'e ilk bakış

Geri geçişte her katmanda $f'(z)$ ile çarpılıyor. Sigmoid'in türevi en fazla **0,25**'tir. 10 sigmoid katmanında en iyi ihtimalle $0{,}25^{10} \approx 10^{-6}$: ilk katmanlara ulaşan gradient neredeyse sıfır, o katmanlar öğrenmez. ReLU (türevi 1), iyi başlatma ve normalizasyon bu yüzden önemlidir (bkz. [Initialization ve normalization](#normalizasyon)).

## Gradient checking

Kendi backprop kodunu yazdıysan (ya da özel bir katman), türevlerini sayısal türevle karşılaştır:

$$\frac{\partial L}{\partial w} \approx \frac{L(w + \epsilon) - L(w - \epsilon)}{2\epsilon}, \qquad \epsilon \approx 10^{-5}$$

- $L(w + \epsilon)$, $L(w - \epsilon)$: $w$ çok az artırılıp azaltılınca hesaplanan loss; $\epsilon$: bu küçük oynatma miktarı. İkisinin farkının eğimi, türevin sayısal tahminidir.

Yukarıdaki ağda $W^{(1)}_{21}$ için sayısal türev **1,6351**, analitik **1,6351**. Ölçü olarak **relative error** kullanılır: $|g_a - g_n| / \max(|g_a|, |g_n|)$; $10^{-7}$ civarı mükemmel, $10^{-4}$ şüpheli, $10^{-2}$ hata. ReLU'nun kırılma noktası ($z = 0$) yakınında küçük farklar normaldir. Gradient checking yavaştır (parametre başına iki ileri geçiş); sadece hata ayıklarken, küçük bir ağda kullanılır.

## Autograd

PyTorch her işlemi kaydederek graph'ı ileri geçiş sırasında kurar; `loss.backward()` geri geçişi çalıştırır.

```python
import torch

x = torch.tensor([1.0, 2.0])
W1 = torch.tensor([[0.5, -1.0], [1.0, 0.5]], requires_grad=True)
b1 = torch.tensor([0.0, -1.0], requires_grad=True)
w2 = torch.tensor([1.0, -2.0], requires_grad=True)
b2 = torch.tensor(0.5, requires_grad=True)

h = torch.relu(W1 @ x + b1)
y_hat = torch.sigmoid(w2 @ h + b2)
loss = -torch.log(y_hat)                         # y = 1
loss.backward()

y_hat.item(), loss.item()                        # 0.182, 1.701
w2.grad, b2.grad                                 # [0, -0.818], -0.818
W1.grad                                          # [[0, 0], [1.635, 3.270]]
b1.grad                                          # [0, 1.635]

with torch.no_grad():                            # bir gradient descent adımı
    for p in (W1, b1, w2, b2):
        p -= 0.1 * p.grad; p.grad.zero_()

# Gradient checking (float64 ile)
from torch.autograd import gradcheck
f = lambda W: torch.sigmoid(w2.double() @ torch.relu(W @ x.double() + b1.double()) + b2.double())
gradcheck(f, (W1.detach().double().requires_grad_(),))   # True
```

Numpy ile elle:

```python
import numpy as np
x = np.array([1., 2.]); y = 1
W1 = np.array([[0.5, -1], [1, 0.5]]); b1 = np.array([0., -1]); w2 = np.array([1., -2]); b2 = 0.5
z1 = W1 @ x + b1; h = np.maximum(0, z1); z2 = w2 @ h + b2; p = 1 / (1 + np.exp(-z2))
d2 = p - y                                       # dL/dz2
dw2, db2 = d2 * h, d2
d1 = (d2 * w2) * (z1 > 0)                        # dL/dz1
dW1, db1 = np.outer(d1, x), d1
```

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Kendi yazdığın backward'da hata | Loss düşmüyor ya da garip davranıyor | Gradient checking |
| Vanishing gradient | İlk katmanların ağırlıkları hiç değişmiyor | ReLU, He/Xavier başlatma, BatchNorm/LayerNorm, residual bağlantılar |
| Exploding gradient | Loss NaN oluyor | Gradient clipping, daha küçük learning rate, normalizasyon |
| Dead ReLU | Nöronların çoğu hep 0 | Daha küçük learning rate, Leaky ReLU, iyi başlatma |
| Gradient'leri sıfırlamayı unutmak (PyTorch) | Her adımda gradient'ler birikiyor | `optimizer.zero_grad()` her adımda |
| Bellek yetmiyor | Büyük batch'te OOM | Geri geçiş ara aktivasyonları saklar: küçük batch, gradient checkpointing, mixed precision |

## Sık yapılan hatalar

- **Backpropagation'ı ayrı bir öğrenme algoritması sanmak:** sadece türev hesaplama yöntemidir; ağırlıkları güncelleyen optimizer'dır (SGD, Adam).
- **Dallanmada türevleri toplamayı unutmak:** bir değer iki yerde kullanılıyorsa iki yoldan gelen türevler toplanır.
- **Sigmoid + kare hata ile sınıflandırma:** doymuş sigmoid türevi öldürür; cross-entropy kullan.
- **`zero_grad` unutmak.**
- **Gradient checking'i float32 ile yapmak:** yuvarlama hatası sonucu bozar; float64 kullan.

## Kendini test et

<details><summary><b>1. $f = x \cdot y + z$, $x = 2$, $y = -3$, $z = 4$. $f$ ve üç türevi nedir?</b></summary>

$f = -6 + 4 = $ **−2**. $\partial f/\partial z = 1$ (toplama). $\partial f / \partial x = y = $ **−3**, $\partial f / \partial y = x = $ **2** (çarpma girdileri çaprazlar).
</details>

<details><summary><b>2. $f = (x + y) \cdot x$, $x = 1$, $y = 2$. $\partial f / \partial x$ nedir? (İpucu: $x$ iki yerde kullanılıyor.)</b></summary>

$q = x + y = 3$, $f = q \cdot x = 3$. $x$'e iki yoldan türev gelir: çarpmanın sağ girdisi olarak $\partial f / \partial x = q = 3$; toplama üzerinden $\partial f / \partial q \cdot 1 = x = 1$. Toplam **4**. Kontrol: $f = x^2 + xy$, $\partial f / \partial x = 2x + y = 2 + 2 = 4$.
</details>

<details><summary><b>3. Sigmoid çıktılı, cross-entropy loss'lu bir nöronda $\hat y = 0{,}9$, $y = 0$, girdi $x_1 = 2$. $\partial L / \partial w_1$ nedir?</b></summary>

$\partial L / \partial s = \hat y - y = 0{,}9$. $\partial L / \partial w_1 = 0{,}9 \times 2 = $ **1,8**. Pozitif: $w_1$'i azaltmak gerekiyor (gradient descent $w_1 \leftarrow w_1 - \eta \cdot 1{,}8$), böylece bir dahaki sefere $s$ ve $\hat y$ küçülür.
</details>

<details><summary><b>4. Bir ReLU nöronunun ön-aktivasyonu bütün eğitim örneklerinde negatif. Bu nöronun gelen ağırlıkları nasıl güncellenir?</b></summary>

Hiç güncellenmez. ReLU'nun türevi $z < 0$ için 0; geri geçişte bu nörona ulaşan bütün gradient'ler sıfırla çarpılır. Nöron "ölü"dür ve kendiliğinden canlanamaz. Büyük bir learning rate ya da kötü başlatma buna yol açabilir; Leaky ReLU ($z < 0$ için küçük bir eğim) bunu önler.
</details>

<details><summary><b>5. 20 katmanlı, sigmoid aktivasyonlu bir ağda ilk katmanların gradient'leri neden çok küçük olur? Kabaca hesapla.</b></summary>

Geri geçişte her katman, gradient'i aktivasyonun türeviyle çarpar. Sigmoid'in türevi en fazla 0,25'tir (z = 0'da). 20 katmanda en iyi ihtimalle $0{,}25^{20} \approx 9 \times 10^{-13}$ (ağırlıkların büyüklüğü bunu biraz değiştirir). İlk katmanlar pratikte öğrenmez: **vanishing gradient**. Çözümler: ReLU, iyi başlatma, normalizasyon, residual bağlantılar.
</details>

## Bu konu neden var?

Bir sinir ağında iki seçim neredeyse her şeyi belirler:

- **Activation fonksiyonu:** her nöronun ağırlıklı toplamı nasıl bir çıktıya çevirdiği. Gizli katmanlarda doğrusal olmamayı sağlar ([MLP](#mlp) sayfasında gördük: aktivasyonsuz 10 katman = tek bir doğrusal katman). Gradient'in geri geçişte ne kadar söneceğini de belirler.
- **Loss fonksiyonu:** modelin "ne kadar yanlış" olduğunu ölçen ve gradient descent'in küçültmeye çalıştığı sayı. Modelin **neyi** öğrendiğini belirler: MSE ile eğitilen bir model ortalamayı, MAE ile eğitilen median'ı tahmin eder.

Çıktı katmanındaki aktivasyon ile loss birlikte seçilir: görev (regression, ikili sınıflandırma, çok sınıflı sınıflandırma, multi-label) bu ikisini neredeyse tek başına belirler.

> **Gerçek hayatta:** 2012'de ImageNet yarışmasını büyük farkla kazanan AlexNet, gizli katmanlarda sigmoid ve tanh yerine ReLU kullandı. Makalede, ReLU'lu bir ağın aynı eğitim hatasına tanh'lı ağdan yaklaşık 6 kat daha hızlı ulaştığı gösterildi. O günden beri ReLU ve türevleri (GELU, SiLU) gizli katmanların varsayılanı oldu.

## Activation fonksiyonları

Üç noktada değerleri:

| Fonksiyon | Formül | $z = -2$ | $z = 0$ | $z = 2$ | Türevin en büyük değeri |
|---|---|---|---|---|---|
| **Sigmoid** | $\sigma(z) = \dfrac{1}{1+e^{-z}}$ | 0,119 | 0,5 | 0,881 | 0,25 |
| **tanh** | $\dfrac{e^z - e^{-z}}{e^z + e^{-z}}$ | −0,964 | 0 | 0,964 | 1 |
| **ReLU** | $\max(0, z)$ | 0 | 0 | 2 | 1 |
| **Leaky ReLU** | $\max(0{,}01 z, z)$ | −0,02 | 0 | 2 | 1 |
| **ELU** | $z$ ($z>0$), $e^z - 1$ | −0,865 | 0 | 2 | 1 |
| **GELU** | $z \cdot \Phi(z)$ | −0,046 | 0 | 1,954 | ~1,13 |
| **SiLU / Swish** | $z \cdot \sigma(z)$ | −0,238 | 0 | 1,762 | ~1,10 |

### Sigmoid

Çıktı 0 ile 1 arasında: bir **olasılık** gibi okunabilir. Bu yüzden ikili sınıflandırmada **çıktı katmanında** kullanılır. Gizli katmanlarda üç sorunu var:

1. **Doyma (saturation):** $|z|$ büyükse eğri düzleşir ve türev sıfıra yaklaşır: $z = 5$ için $\sigma'(5) = 0{,}0066$. Doymuş bir nöron öğrenmez.
2. **Türev en fazla 0,25:** her sigmoid katmanı gradient'i en az 4'e böler. 10 katmanda $0{,}25^{10} \approx 10^{-6}$ (bkz. [Backpropagation](#backprop), vanishing gradient).
3. **Sıfır merkezli değil:** çıktılar hep pozitif; bir sonraki katmanın ağırlıklarının gradient'leri hep aynı işaretli olur ve öğrenme zikzak yapar.

### tanh

$\tanh(z) = 2\sigma(2z) - 1$: sigmoid'in ölçeklenmiş ve kaydırılmış hâli. Çıktı −1 ile 1 arasında, **sıfır merkezli**, türevi 0'da 1. Sigmoid'den iyidir ama yine doyar. RNN ve LSTM'lerde hâlâ yaygın.

### ReLU ve türevleri

$\text{ReLU}(z) = \max(0, z)$, türevi pozitifte 1, negatifte 0.

- **Avantajları:** pozitif tarafta doyma yok, gradient küçülmeden geçer; hesaplaması çok ucuz; çıktıların bir kısmı tam sıfır olduğu için **seyrek** temsiller.
- **Sorunu: dead ReLU.** Bir nöronun ön-aktivasyonu her örnekte negatifse türevi hep 0'dır, ağırlıkları hiç güncellenmez ve bir daha canlanmaz. Büyük learning rate ya da kötü başlatma birçok nöronu öldürebilir.
- **Leaky ReLU:** negatif tarafta küçük bir eğim (0,01): gradient hiç tam sıfır olmaz.
- **ELU:** negatif tarafta yumuşak bir eğri; çıktı ortalaması sıfıra yaklaşır.
- **GELU** ($z \cdot \Phi(z)$, $\Phi$ standart normal CDF): girdiyi "pozitif olma olasılığıyla" ağırlıklandırır. Yumuşak, her yerde türevlenebilir. BERT, GPT ve çoğu Transformer'ın varsayılanı.
- **SiLU / Swish** ($z \cdot \sigma(z)$): GELU'ya çok benzer; modern CNN'lerde ve LLM'lerde (SwiGLU içinde) yaygın.

**Pratik kural:** gizli katmanlarda ReLU ile başla; Transformer'larda GELU; dead ReLU sorunu görürsen Leaky ReLU ya da GELU.

### Softmax: çok sınıflı çıktı

$K$ sınıf için $K$ tane logit ($z_k$) olasılık dağılımına çevrilir:

$$\text{softmax}(z)_k = \frac{e^{z_k}}{\sum_{j=1}^K e^{z_j}}$$

- $z_k$: $k$ sınıfının logit'i (ağın ham puanı); $K$: sınıf sayısı; $e^{z_k}$: puanı pozitif bir sayıya çevirir.
- Payda bütün sınıfların toplamıdır, bu yüzden çıktılar 0 ile 1 arasında olur ve toplamları 1'dir.

**Çözümlü örnek:** logit'ler $z = (2;\ 1;\ 0{,}1)$ (kedi, köpek, kuş).

- Üsler: $e^2 = 7{,}389$, $e^1 = 2{,}718$, $e^{0{,}1} = 1{,}105$. Toplam $11{,}212$.
- Olasılıklar: $7{,}389 / 11{,}212 = $ **0,659**, $2{,}718 / 11{,}212 = $ **0,242**, $1{,}105 / 11{,}212 = $ **0,099**. Toplam 1.

Softmax "en büyüğü yumuşak biçimde seçer": logit farkları büyüdükçe en büyük sınıfın olasılığı 1'e yaklaşır.

**Temperature:** logit'leri $T$'ye bölmek dağılımı yumuşatır ya da keskinleştirir. $T = 2$ ile $z/T = (1;\ 0{,}5;\ 0{,}05)$ → olasılıklar **(0,502; 0,304; 0,194)**: daha düz. $T \to 0$'da en büyük sınıf 1 olur. LLM'lerde "temperature" parametresi tam olarak budur (bkz. [Prompt engineering](#prompt)).

**Sayısal kararlılık:** $e^{1000}$ taşar. Hesaplamadan önce her logit'ten en büyüğü çıkar: $\text{softmax}(z) = \text{softmax}(z - \max z)$, sonuç aynı, sayılar güvenli.

### Simülasyon: aktivasyonlar ve gradient'in sönmesi

<!-- sim -->

## Loss fonksiyonları

### Regression: MSE, MAE, Huber

$$\text{MSE} = \frac1n \sum (y_i - \hat y_i)^2, \qquad \text{MAE} = \frac1n \sum |y_i - \hat y_i|, \qquad \text{Huber}_\delta(r) = \begin{cases} \tfrac12 r^2 & |r| \le \delta \\ \delta\left(|r| - \tfrac12\delta\right) & |r| > \delta \end{cases}$$

- $y_i$: gerçek değer; $\hat y_i$: tahmin; $n$: örnek sayısı; $r = y - \hat y$: hata.
- $\delta$: Huber'in eşiği. Hata $\delta$'dan küçükse MSE gibi kare alınır, büyükse MAE gibi doğrusal büyür.

**Hangi loss neyi tahmin eder?** Veri: 10, 11, 12, 13, 14 ve bir aykırı değer: **60**. Tek bir sabit $c$ ile tahmin yapalım:

- **MSE**'yi en küçük yapan $c$: **ortalama** = $120 / 6 = $ **20**. Beş noktanın hiçbiri 20'ye yakın değil; tek aykırı değer tahmini sürükledi.
- **MAE**'yi en küçük yapan $c$: **median** = **12,5**. Aykırı değerin ne kadar uzak olduğu önemsiz.
- **Huber** ($\delta = 5$): **13,0**. Küçük hatalarda MSE gibi (pürüzsüz, iyi gradient), büyük hatalarda MAE gibi (aykırıya dayanıklı).

Genel kural: MSE **koşullu ortalamayı**, MAE **koşullu median'ı** tahmin eder. Belirli bir yüzdelik isteniyorsa **quantile (pinball) loss** kullanılır (bkz. [Quantile regression](#quantile-conformal)).

Gradient açısından: MSE'nin gradient'i hatayla orantılı (büyük hata, büyük düzeltme, ama aykırılar baskın); MAE'nin gradient'i hep ±1 (sıfır civarında kararsız, optimum etrafında salınım); Huber ikisinin iyi yanını birleştirir.

### İkili sınıflandırma: binary cross-entropy

$$\text{BCE} = -\big[y \log \hat p + (1 - y)\log(1 - \hat p)\big]$$

- $y$: gerçek etiket (1 ya da 0); $\hat p$: modelin "sınıf 1" için verdiği olasılık.
- $y = 1$ iken yalnızca $\log \hat p$, $y = 0$ iken yalnızca $\log(1 - \hat p)$ terimi kalır.

$y = 1$ iken modelin verdiği olasılığa göre loss:

| $\hat p$ | 0,9 | 0,5 | 0,1 | 0,01 |
|---|---|---|---|---|
| $-\log \hat p$ | 0,105 | 0,693 | 2,303 | **4,605** |

Model emin ve **yanlışken** (0,01) ceza çok büyük; sınırı yok. Kare hata $(1 - \hat p)^2$ ise en fazla 1'dir ve sigmoid ile birlikte kullanıldığında, model çok yanlışken gradient'i söner. Cross-entropy ile sigmoid birlikte gradient'i sadeleştirir: $\partial L / \partial z = \hat p - y$ (bkz. [Backpropagation](#backprop)). Bu yüzden sınıflandırmada kare hata değil cross-entropy kullanılır.

Bir başka bakış: BCE, Bernoulli dağılımının **negative log-likelihood**'udur. Cross-entropy'yi küçültmek, verinin olasılığını maksimize etmektir (bkz. [MLE](#tahmin)).

### Çok sınıflı: categorical cross-entropy

$$\text{CE} = -\sum_{k=1}^K y_k \log \hat p_k = -\log \hat p_{\text{doğru sınıf}}$$

- $K$: sınıf sayısı; $y_k$: doğru sınıf için 1, diğerleri için 0; $\hat p_k$: modelin $k$ sınıfına verdiği olasılık.

Yukarıdaki softmax örneğinde doğru sınıf kediyse: $-\log 0{,}659 = $ **0,417**. Doğru sınıf kuşsa: $-\log 0{,}099 = $ **2,31**.

Softmax ile birlikte gradient yine sade: $\partial L / \partial z = \hat p - y$ (vektör). Kedi doğru sınıfsa $\hat p - y = (0{,}659 - 1;\ 0{,}242;\ 0{,}099) = (-0{,}341;\ 0{,}242;\ 0{,}099)$: kedinin logit'i artar, diğerleri azalır.

**Label smoothing:** hedefi (1, 0, 0) yerine örneğin (0,9; 0,05; 0,05) yapmak. Modelin %100 emin olmasını engeller; büyük sınıflandırma modellerinde ve Transformer'larda kalibrasyonu ve genellemeyi iyileştirir.

### Focal loss

Dengesiz veride (bkz. [Dengesiz veri](#dengesiz-veri)) kolay örnekler (model zaten doğru ve emin) toplam loss'u domine eder. Focal loss bunları bastırır:

$$\text{FL} = -(1 - \hat p)^\gamma \log \hat p$$

- $\hat p$: modelin doğru sınıfa verdiği olasılık; $\gamma$: kolay örnekleri ne kadar bastıracağımız ($\gamma = 0$ ise sıradan cross-entropy).

$\gamma = 2$ ile:
- Kolay örnek, $\hat p = 0{,}9$: çarpan $0{,}1^2 = 0{,}01$, loss $0{,}105 \to $ **0,00105** (100 kat azaldı).
- Zor örnek, $\hat p = 0{,}1$: çarpan $0{,}9^2 = 0{,}81$, loss $2{,}303 \to $ **1,865** (neredeyse aynı).

Model, zor örneklere odaklanır. Nesne tespitinde (RetinaNet) önerildi; arka plan bölgelerinin milyonlarca kolay örneği ezdiği problemler için.

### Diğerleri

- **Hinge loss** $\max(0, 1 - y \cdot z)$, $y \in \{-1, +1\}$: SVM'in loss'u; doğru tarafta ve 1 marjdan uzaktaysa sıfır.
- **Poisson loss:** sayım verisi (günlük işlem sayısı); çıktı katmanı $\exp$ ya da softplus.
- **KL divergence:** iki dağılımı karşılaştırır; distillation ve VAE'lerde (bkz. [Bilgi teorisi](#bilgi-teorisi)).
- **Contrastive / triplet loss:** benzer örnekleri embedding uzayında yaklaştırır (bkz. [Autoencoder ve embedding'ler](#autoencoder)).

### Simülasyon: loss'ların tepkisi

<!-- sim:losslab -->

## Hangi görev, hangi çıktı katmanı, hangi loss?

| Görev | Çıktı katmanı | Loss | PyTorch |
|---|---|---|---|
| Regression | Doğrusal (aktivasyon yok) | MSE / MAE / Huber | `MSELoss`, `L1Loss`, `HuberLoss` |
| Pozitif regression (fiyat, süre) | softplus ya da $\exp$; ya da log hedef | MSE (log ölçekte) / Gamma | |
| Sayım | $\exp$ | Poisson | `PoissonNLLLoss` |
| İkili sınıflandırma | 1 nöron, sigmoid | Binary cross-entropy | `BCEWithLogitsLoss` (logit alır) |
| Çok sınıflı (tek etiket) | $K$ nöron, softmax | Categorical cross-entropy | `CrossEntropyLoss` (logit alır) |
| Multi-label (bir örnekte birden çok etiket) | $K$ nöron, her biri sigmoid | Her etiket için BCE | `BCEWithLogitsLoss` |
| Yüzdelik tahmini | Doğrusal | Pinball (quantile) | elle |
| Çok dengesiz sınıflandırma | sigmoid / softmax | Focal ya da ağırlıklı CE | `weight=`, `pos_weight=` |

**Önemli PyTorch detayı:** `CrossEntropyLoss` ve `BCEWithLogitsLoss` **ham logit** bekler; softmax / sigmoid'i kendi içinde, sayısal olarak kararlı biçimde uygular. Modelin sonuna ayrıca softmax koyarsan softmax iki kez uygulanır ve eğitim bozulur.

## Python

```python
import numpy as np
import torch, torch.nn as nn, torch.nn.functional as F

# Softmax ve temperature
z = np.array([2.0, 1.0, 0.1])
softmax = lambda z, T=1: np.exp((z - z.max()) / T) / np.exp((z - z.max()) / T).sum()
softmax(z), softmax(z, T=2)                     # [.659 .242 .099], [.502 .304 .194]

# Aynı loss'u en küçük yapan sabit
x = np.array([10, 11, 12, 13, 14, 60.])
x.mean(), np.median(x)                          # 20 (MSE), 12.5 (MAE)

# PyTorch: logit'lerle çalışan loss'lar
logits = torch.tensor([[2.0, 1.0, 0.1]]); target = torch.tensor([0])
nn.CrossEntropyLoss()(logits, target)           # 0.417 = -log(0.659)
nn.CrossEntropyLoss(label_smoothing=0.1)(logits, target)
nn.BCEWithLogitsLoss(pos_weight=torch.tensor([10.0]))(torch.tensor([0.3]), torch.tensor([1.0]))
nn.HuberLoss(delta=5.0)(torch.tensor([20.0]), torch.tensor([12.0]))

# Focal loss (ikili)
def focal_loss(logits, y, gamma=2.0):
    p = torch.sigmoid(logits)
    pt = torch.where(y == 1, p, 1 - p)
    return (-(1 - pt) ** gamma * torch.log(pt.clamp_min(1e-8))).mean()

# Activation'lar
z = torch.linspace(-3, 3, 7)
torch.sigmoid(z), torch.tanh(z), F.relu(z), F.leaky_relu(z, 0.01), F.elu(z), F.gelu(z), F.silu(z)

# Gizli katmanlarda ReLU, çıktıda aktivasyon yok (loss logit alıyor)
model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Linear(64, 64), nn.GELU(), nn.Linear(64, 3))
```

## Sık yapılan hatalar

- **Gizli katmanlarda sigmoid kullanmak:** derin ağlarda vanishing gradient.
- **Sınıflandırmada MSE:** emin ve yanlış tahminlerde gradient söner, olasılıklar kötü kalibre olur.
- **`CrossEntropyLoss`'tan önce softmax uygulamak:** softmax iki kez.
- **Multi-label problemde softmax:** softmax olasılıkları 1'e toplanmaya zorlar; bir görüntüde hem kedi hem köpek olabilirse her sınıf için ayrı sigmoid gerekir.
- **Aykırılı regression verisinde MSE'yi sorgulamamak:** model birkaç noktaya göre şekillenir; Huber ya da MAE düşün.
- **Pozitif olması gereken çıktıda doğrusal çıktı katmanı:** negatif fiyat tahminleri.

## Kendini test et

<details><summary><b>1. Logit'ler (1, 1, 1). Softmax ne verir? (3, 1, 1) olursa?</b></summary>

(1, 1, 1): bütün üsler eşit, **(1/3; 1/3; 1/3)**. (3, 1, 1): $e^3 = 20{,}09$, $e^1 = 2{,}718$ iki kez; toplam $25{,}52$. Olasılıklar **(0,787; 0,107; 0,107)**. Softmax sadece **farklara** duyarlıdır: (3, 1, 1) ile (102, 100, 100) aynı sonucu verir.
</details>

<details><summary><b>2. Veri: 2, 4, 6, 8, 100. MSE ve MAE için en iyi sabit tahmin nedir?</b></summary>

MSE: ortalama $= 120 / 5 = $ **24**. MAE: median = **6**. Tek bir aykırı değer MSE'nin tahminini 4 kat büyüttü.
</details>

<details><summary><b>3. $y = 1$, model $\hat p = 0{,}2$ diyor. BCE ve focal loss ($\gamma = 2$) nedir? $\hat p = 0{,}95$ için?</b></summary>

$\hat p = 0{,}2$: BCE $= -\ln 0{,}2 = $ **1,609**; focal $= 0{,}8^2 \times 1{,}609 = $ **1,030**. $\hat p = 0{,}95$: BCE $= -\ln 0{,}95 = $ **0,051**; focal $= 0{,}05^2 \times 0{,}051 = $ **0,00013**. Focal, kolay örneği yaklaşık 400 kat, zor örneği sadece 1,6 kat bastırdı.
</details>

<details><summary><b>4. Bir görüntü etiketleme modelinde bir fotoğrafta "deniz", "güneş", "insan" etiketlerinin birkaçı aynı anda olabilir. Çıktı katmanı ve loss ne olmalı?</b></summary>

**Multi-label:** her etiket için ayrı bir nöron, her biri **sigmoid**, her biri için **binary cross-entropy** (PyTorch'ta `BCEWithLogitsLoss`, $K$ çıktılı). Softmax yanlış olur: olasılıkları 1'e toplanmaya zorlar, "hem deniz hem güneş" gibi durumları ifade edemez.
</details>

<details><summary><b>5. Sigmoid'in türevi $z = 0$'da 0,25. $z = 4$'te kaçtır ve bu neden önemli?</b></summary>

$\sigma(4) = 0{,}982$, $\sigma'(4) = 0{,}982 \times 0{,}018 = $ **0,018**: 0'dakinin 14'te biri. Ön-aktivasyonu büyük olan bir sigmoid nöronu **doymuştur**: girdisi değişse de çıktısı pek değişmez ve geri geçişte gradient'i 0,018 ile çarparak neredeyse yok eder. Derin ağlarda gizli katmanlarda sigmoid yerine ReLU / GELU kullanılmasının sebebi budur.
</details>

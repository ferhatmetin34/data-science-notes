## Bu konu neden var?

Lojistik regression bir **doğru** (ya da yüksek boyutta bir düzlem) çizer: bir tarafı sınıf 1, diğer tarafı sınıf 0. Gerçek problemlerin çoğunda sınır doğru değildir: halkalar, kıvrımlar, "ya bu ya şu ama ikisi birden değil" kuralları. **Sinir ağları**, birçok basit doğrusal birimi katman katman birleştirerek bu eğri sınırları öğrenir. Bu sayfa en basit sinir ağını, **perceptron**'u ve onun katmanlı hâlini, **multilayer perceptron**'u (MLP) adım adım kuruyor; sonraki sayfalar (backpropagation, aktivasyonlar, CNN, Transformer) hep bunun üzerine inşa edilir.

> **Gerçek hayatta:** Frank Rosenblatt 1958'de perceptron'u tanıttığında, New York Times onu "yürüyebilecek, konuşabilecek, görebilecek, yazabilecek, kendini çoğaltabilecek ve varlığının farkında olabilecek" bir bilgisayarın ilk adımı olarak duyurdu. 1969'da Minsky ve Papert, tek katmanlı bir perceptron'un XOR gibi basit bir fonksiyonu bile öğrenemeyeceğini gösterdi; sinir ağlarına ilgi ve fonlar uzun yıllar azaldı. Çözüm (gizli katmanlar ve onları eğitmek için backpropagation) 1986'da yaygınlaştı.

## Perceptron: tek bir nöron

Bir nöron, girdilerin ağırlıklı toplamını alır, bir bias ekler ve bir **aktivasyon fonksiyonundan** geçirir:

$$z = w_1 x_1 + w_2 x_2 + \dots + w_n x_n + b = w^\top x + b, \qquad \hat y = \text{step}(z) = \begin{cases} 1 & z > 0 \\ 0 & z \le 0 \end{cases}$$

- $x_1, \dots, x_n$: girdiler (ör. bir müşterinin özellikleri); $w_1, \dots, w_n$: her girdinin ağırlığı, yani ne kadar önemsendiği.
- $b$: bias, eşiği kaydıran sabit; $z$: ağırlıklı toplam; $\hat y$: nöronun çıktısı (1 ya da 0).

Geometrik olarak: $w^\top x + b = 0$ bir doğrudur, perceptron bir tarafa 1 diğer tarafa 0 der. Step yerine sigmoid koyarsan bu tam olarak **lojistik regression**'dır.

### Perceptron öğrenme kuralı

Her örnek için tahmin yap; yanlışsa ağırlıkları hatanın yönünde düzelt:

$$w \leftarrow w + \eta\,(y - \hat y)\,x, \qquad b \leftarrow b + \eta\,(y - \hat y)$$

- $y$: gerçek etiket; $\hat y$: tahmin; $y - \hat y$: hata (0, +1 ya da −1).
- $\eta$: learning rate, her düzeltmenin büyüklüğü (ör. 0,1); $x$: o örneğin girdileri.

Doğru tahminde $y - \hat y = 0$, hiçbir şey değişmez. Gerçek 1 iken 0 dendiyse ağırlıklar $x$ yönünde artar (bir dahaki sefere $z$ daha büyük olsun); tersinde azalır.

**Çözümlü örnek: AND kapısı.** Hedef: sadece $(1, 1)$ için 1. Başlangıç $w = (0{,}5;\ 0{,}5)$, $b = 0$, $\eta = 0{,}2$.

| Epoch | $x$ | $y$ | $z$ | $\hat y$ | Hata | Güncelleme sonrası $w$, $b$ |
|---|---|---|---|---|---|---|
| 1 | (0, 0) | 0 | 0 | 0 | 0 | (0,5; 0,5), 0 |
| 1 | (0, 1) | 0 | 0,5 | 1 | **−1** | (0,5; 0,3), −0,2 |
| 1 | (1, 0) | 0 | $0{,}5 - 0{,}2 = 0{,}3$ | 1 | **−1** | (0,3; 0,3), −0,4 |
| 1 | (1, 1) | 1 | $0{,}6 - 0{,}4 = 0{,}2$ | 1 | 0 | (0,3; 0,3), −0,4 |
| 2 | dört örnek | | −0,4; −0,1; −0,1; 0,2 | 0, 0, 0, 1 | hepsi 0 | dur |

Sonuç: $0{,}3 x_1 + 0{,}3 x_2 - 0{,}4 > 0$, yani "ikisi de 1 ise". **Perceptron yakınsama teoremi:** veri doğrusal olarak ayrılabiliyorsa bu kural sonlu sayıda adımda bir ayırıcı doğru bulur.

### XOR: tek nöronun yapamadığı

XOR: girdiler farklıysa 1, aynıysa 0.

| $x_1$ | $x_2$ | XOR |
|---|---|---|
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

Tek bir perceptron bunu öğrenebilir mi? Dört satır dört koşul verir:

1. $(0,0) \to 0$: $b \le 0$
2. $(0,1) \to 1$: $w_2 + b > 0$
3. $(1,0) \to 1$: $w_1 + b > 0$
4. $(1,1) \to 0$: $w_1 + w_2 + b \le 0$

2 ve 3'ü topla: $w_1 + w_2 + 2b > 0$, yani $w_1 + w_2 + b > -b$. 1'den $-b \ge 0$, o halde $w_1 + w_2 + b > 0$. Bu, 4 ile **çelişiyor**. Hiçbir $w$, $b$ XOR'u çözemez. Geometrik olarak: (0,1) ve (1,0) bir köşegende, (0,0) ve (1,1) diğerinde; tek bir doğruyla ayrılamazlar.

## MLP: gizli katman eklemek

Çözüm: iki doğru çiz ve sonuçlarını birleştir. XOR = "en az biri 1" VE DEĞİL "ikisi de 1".

- Gizli nöron 1 (OR): $h_1 = \text{step}(x_1 + x_2 - 0{,}5)$
- Gizli nöron 2 (AND): $h_2 = \text{step}(x_1 + x_2 - 1{,}5)$
- Çıktı: $\hat y = \text{step}(h_1 - h_2 - 0{,}5)$

| $x_1$ | $x_2$ | $x_1 + x_2$ | $h_1$ (OR) | $h_2$ (AND) | $h_1 - h_2 - 0{,}5$ | $\hat y$ |
|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | −0,5 | **0** |
| 0 | 1 | 1 | 1 | 0 | 0,5 | **1** |
| 1 | 0 | 1 | 1 | 0 | 0,5 | **1** |
| 1 | 1 | 2 | 1 | 1 | −0,5 | **0** |

Gizli katman, girdiyi **yeni bir temsile** dönüştürdü: $(h_1, h_2)$ uzayında dört nokta (0,0), (1,0), (1,0), (1,1) oldu ve artık tek bir doğruyla ayrılabiliyor. Derin öğrenmenin özü budur: her katman, bir sonraki katmanın işini kolaylaştıran bir temsil öğrenir.

## İleri geçiş (forward pass) sayılarla

Gerçek ağlarda step yerine türevlenebilir aktivasyonlar kullanılır (gradient descent için; bkz. [Backpropagation](#backprop)). 2 girdi → 2 gizli nöron (ReLU) → 1 çıktı (sigmoid):

$$W^{(1)} = \begin{bmatrix} 0{,}5 & -1 \\ 1 & 0{,}5 \end{bmatrix}, \quad b^{(1)} = \begin{bmatrix} 0 \\ -1 \end{bmatrix}, \quad w^{(2)} = \begin{bmatrix} 1 \\ -2 \end{bmatrix}, \quad b^{(2)} = 0{,}5$$

Girdi $x = (1, 2)$:

1. Gizli katman ön-aktivasyonları: $z_1 = 0{,}5 \cdot 1 + (-1) \cdot 2 + 0 = -1{,}5$; $z_2 = 1 \cdot 1 + 0{,}5 \cdot 2 - 1 = 1$
2. ReLU: $h_1 = \max(0, -1{,}5) = 0$; $h_2 = \max(0, 1) = 1$
3. Çıktı: $z = 1 \cdot 0 + (-2) \cdot 1 + 0{,}5 = -1{,}5$
4. Sigmoid: $\hat y = 1/(1 + e^{1{,}5}) = $ **0,182**

Matris biçiminde bütün katman tek satır: $h = \text{ReLU}(W^{(1)} x + b^{(1)})$, $\hat y = \sigma(w^{(2)\top} h + b^{(2)})$. Bir batch'teki bütün örnekler için aynı çarpım bir matris çarpımıdır; GPU'ların bu kadar işe yaramasının sebebi budur.

### Neden aktivasyon fonksiyonu şart?

Aktivasyon olmasaydı: $W^{(2)}(W^{(1)}x + b^{(1)}) + b^{(2)} = (W^{(2)}W^{(1)})x + (W^{(2)}b^{(1)} + b^{(2)})$. Bu yine **tek bir doğrusal katman**. Kaç katman üst üste koyarsan koy, doğrusal fonksiyonların bileşimi doğrusal kalır ve XOR'u çözemez. Doğrusal olmayan aktivasyon (ReLU, tanh, sigmoid) katmanlara anlam veren şeydir (bkz. [Aktivasyon ve loss](#aktivasyon-loss)).

### Parametre sayısı

Bir dense katman: girdi sayısı × çıktı sayısı ağırlık + çıktı sayısı kadar bias. 28×28 piksellik bir rakam görüntüsü için 784 → 128 → 64 → 10:

- $784 \times 128 + 128 = 100.480$
- $128 \times 64 + 64 = 8.256$
- $64 \times 10 + 10 = 650$
- Toplam: **109.386** parametre

İlk katman parametrelerin %92'sini taşıyor. Görüntülerde bu israfı CNN'ler azaltır (bkz. [CNN](#cnn)).

## Universal approximation: neden bu kadar güçlü?

**Universal approximation teoremi:** yeterince çok nöronu olan **tek** gizli katmanlı bir MLP, kapalı bir aralıktaki herhangi bir sürekli fonksiyona istediğin kadar yaklaşabilir.

Sezgisi ReLU ile kolay görülür. Üç ReLU nöronuyla bir "tümsek" yapalım:

$$f(x) = \text{ReLU}(x - 1) - 2\,\text{ReLU}(x - 2) + \text{ReLU}(x - 3)$$

- $\text{ReLU}(u) = \max(0, u)$: negatif değerleri 0 yapar, pozitifleri olduğu gibi bırakır. $\text{ReLU}(x - 1)$, $x$ 1'i geçince yükselmeye başlayan bir rampadır.

| $x$ | 0 | 1 | 1,5 | 2 | 2,5 | 3 | 4 |
|---|---|---|---|---|---|---|---|
| $f(x)$ | 0 | 0 | 0,5 | **1** | 0,5 | 0 | 0 |

$x = 2$'de tepe yapan, 1 ile 3 arasında bir üçgen. Bu tümseklerden farklı yerlerde ve yüksekliklerde yeterince toplarsan, herhangi bir eğriyi kırık çizgilerle istediğin kadar iyi taklit edersin. Teorem "yapılabilir" der; ama kaç nöron gerektiğini, eğitimin o ağırlıkları bulup bulamayacağını ve modelin genelleşip genelleşmeyeceğini söylemez. Pratikte **derin** (çok katmanlı) ağlar, aynı fonksiyonu sığ ve çok geniş bir ağdan çok daha az parametreyle temsil edebilir: her katman bir öncekinin parçalarını yeniden kullanır.

## Simülasyon

XOR'da gizli nöron sayısını 0'dan 2'ye, sonra 8'e çıkar. Kesikli çizgiler her gizli nöronun doğrusu; çıktının bu doğruları nasıl birleştirdiğine bak. Spiral'de daha çok nöron ve daha uzun eğitim gerekiyor.

<!-- sim -->

## MLP ne zaman kullanılır?

- **Tabular veri:** gradient boosting genelde daha iyi ve daha kolaydır. MLP, çok büyük veride, embedding'li kategorik değişkenlerde ya da başka bir ağın parçası olarak (ör. bir öneri sisteminin son katmanları) kullanılır.
- **Diğer ağların parçası olarak:** CNN'lerin sonundaki sınıflandırıcı, Transformer bloklarındaki feed-forward katmanı birer MLP'dir.
- **Embedding üzerine sınıflandırıcı:** bir dil modelinden alınan metin embedding'leri üzerinde küçük bir MLP.

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Gizli katman yok / çok az nöron | Train skoru da düşük (underfit) | Nöron ve katman ekle |
| Çok fazla nöron, az veri | Train mükemmel, validation kötü | Regularization, dropout, early stopping (bkz. [DL'de regularization](#egitim)) |
| Ölçeklenmemiş girdiler | Eğitim yavaş ya da dengesiz | Standartlaştır (bkz. [Ölçekleme](#olcekleme)) |
| Aktivasyon yok | Model lojistik regression gibi davranıyor | ReLU / tanh ekle |
| Bütün ağırlıklar aynı başlatılmış | Bütün nöronlar aynı şeyi öğreniyor | Rastgele başlatma (Xavier / He, bkz. [Initialization](#normalizasyon)) |
| Yerel minimum / kötü başlangıç | Aynı ayarla farklı sonuçlar | Birkaç seed, daha iyi optimizer, daha geniş ağ |

## Python

```python
import numpy as np
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

# XOR: gizli katmanlı MLP çözer
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]]); y = np.array([0, 1, 1, 0])
mlp = MLPClassifier(hidden_layer_sizes=(4,), activation="tanh", solver="lbfgs", random_state=0).fit(X, y)
mlp.predict(X)                                  # [0 1 1 0]

# Gerçek veri: ölçekleme + MLP
clf = make_pipeline(StandardScaler(), MLPClassifier(hidden_layer_sizes=(64, 32), alpha=1e-3,
                                                    early_stopping=True, max_iter=500, random_state=0))

# Perceptron öğrenme kuralı, elle
w, b, eta = np.array([0.5, 0.5]), 0.0, 0.2
for epoch in range(10):
    errors = 0
    for xi, yi in zip(X, np.array([0, 0, 0, 1])):           # AND
        yhat = int(w @ xi + b > 0)
        w += eta * (yi - yhat) * xi; b += eta * (yi - yhat); errors += yi != yhat
    if errors == 0: break
w, b                                            # (0.3, 0.3), -0.4

# PyTorch ile aynı MLP
import torch, torch.nn as nn
model = nn.Sequential(nn.Linear(2, 4), nn.Tanh(), nn.Linear(4, 1))
opt = torch.optim.Adam(model.parameters(), lr=0.05)
Xt, yt = torch.tensor(X, dtype=torch.float32), torch.tensor(y, dtype=torch.float32).unsqueeze(1)
for step in range(500):
    opt.zero_grad(); loss = nn.BCEWithLogitsLoss()(model(Xt), yt); loss.backward(); opt.step()
torch.sigmoid(model(Xt)).round().squeeze()      # tensor([0., 1., 1., 0.])
sum(p.numel() for p in model.parameters())      # 17 = (2*4+4) + (4*1+1)
```

## Sık yapılan hatalar

- **Aktivasyonsuz katmanlar üst üste koymak:** sonuç hâlâ doğrusal.
- **Girdileri ölçeklememek:** eğitim yavaşlar ya da hiç yakınsamaz.
- **Tabular veride varsayılan olarak MLP'ye yönelmek:** gradient boosting genelde daha iyi bir başlangıçtır.
- **Train doğruluğuna bakıp durmak:** yeterince büyük bir MLP her train setini ezberler.
- **Tek bir rastgele başlangıçla sonuç çıkarmak:** küçük ağlar seed'e duyarlıdır.

## Kendini test et

<details><summary><b>1. OR kapısı için ağırlıklar bul: tek bir perceptron, step aktivasyonu.</b></summary>

Örneğin $w = (1, 1)$, $b = -0{,}5$: $(0,0) \to -0{,}5 \to 0$; $(0,1)$ ve $(1,0) \to 0{,}5 \to 1$; $(1,1) \to 1{,}5 \to 1$. OR doğrusal olarak ayrılabilir; tek nöron yeter.
</details>

<details><summary><b>2. Bir ağ: girdi 3 → gizli 5 → gizli 4 → çıktı 2. Kaç parametre var?</b></summary>

$(3 \times 5 + 5) + (5 \times 4 + 4) + (4 \times 2 + 2) = 20 + 24 + 10 = $ **54**.
</details>

<details><summary><b>3. Yukarıdaki forward pass örneğinde girdi $x = (2, 0)$ olsun. Çıktı nedir?</b></summary>

$z_1 = 0{,}5 \cdot 2 + (-1) \cdot 0 + 0 = 1 \to h_1 = 1$; $z_2 = 1 \cdot 2 + 0{,}5 \cdot 0 - 1 = 1 \to h_2 = 1$. Çıktı $z = 1 \cdot 1 + (-2) \cdot 1 + 0{,}5 = -0{,}5$, $\hat y = \sigma(-0{,}5) = 1/(1 + e^{0{,}5}) = $ **0,378**.
</details>

<details><summary><b>4. Bir arkadaşın 10 katmanlı bir ağ kurmuş ama hiçbir katmanda aktivasyon fonksiyonu yok. Bu ağ ne kadar güçlü?</b></summary>

Tek bir doğrusal katman kadar. Doğrusal fonksiyonların bileşimi doğrusaldır: $W_{10} \cdots W_2 W_1 x + \text{sabit}$, tek bir matris çarpımına indirgenir. Bu ağ XOR'u bile çözemez; 10 katmanın getirdiği tek şey daha fazla parametre ve daha zor bir optimizasyondur.
</details>

<details><summary><b>5. $f(x) = \text{ReLU}(x) - \text{ReLU}(x - 1)$ fonksiyonunu çiz. Ne işe yarar?</b></summary>

$x \le 0$: 0. $0 < x < 1$: $x$. $x \ge 1$: $x - (x - 1) = 1$. Yani 0'dan 1'e yükselen ve orada sabit kalan bir **rampa**: yumuşatılmış bir step fonksiyonu. İki ReLU ile bir "eşik" yapılabiliyor; bu tür parçaları toplayarak herhangi bir eğri yaklaşık olarak kurulabilir (universal approximation).
</details>

## Bu konu neden var?

Derin bir ağ, uzun bir **çarpım zinciridir**. İleri geçişte sinyal her katmanda ağırlıklarla çarpılır; geri geçişte gradient her katmanda türevlerle çarpılır ([Backpropagation](#backprop)). Her katman sinyali biraz büyütür ya da biraz küçültürse, 20 katman sonra fark dev olur:

- Katman başına 1,5 kat: $1{,}5^{20} \approx$ **3.325** → **exploding**: sayılar taşar, loss NaN olur.
- Katman başına 0,5 kat: $0{,}5^{20} \approx$ **0,00000095** → **vanishing**: ilk katmanlara neredeyse hiç gradient ulaşmaz, öğrenmezler.

Bu sayfa, sinyalin ve gradient'in katmanlar boyunca **aynı ölçekte** kalmasını sağlayan dört aracı anlatıyor: doğru **başlatma (initialization)**, **gradient clipping**, **normalization** (BatchNorm, LayerNorm) ve **residual bağlantılar**. 2015 civarında bu dördü bir araya gelince 100+ katmanlı ağlar eğitilebilir oldu.

> **Gerçek hayatta:** ResNet (2015) residual bağlantılar ve BatchNorm ile 152 katmanlı bir ağı eğitti ve ImageNet'i kazandı; residual olmadan 56 katmanlı ağ, 20 katmanlıdan **daha kötü** eğitim hatası veriyordu. Bugünkü her Transformer ve LLM'de her alt katman "LayerNorm + residual" ile sarılıdır: bu iki parça olmadan GPT eğitilemezdi.

## Simülasyon

<!-- sim -->

Denemeler: varsayılan ayarda (tanh, küçük ağırlıklar) mavi ve kırmızı çizgiler birkaç katmanda sıfıra çakılıyor. Başlatmayı **Xavier** yap. Sonra aktivasyonu ReLU yap ve Xavier ile **He**'yi karşılaştır. Sonra kötü başlatmayı koru ama **BatchNorm** aç. En sonda ReLU + He ile residual'ı aç, önce normalization'sız (patlıyor), sonra LayerNorm ile.

## Başlatma (initialization)

### Neden sıfırla başlatamayız?

Bütün ağırlıklar 0 (ya da hepsi aynı sayı) olsun. Bir katmandaki iki nöron aynı girdiyi aynı ağırlıklarla alır → aynı çıktıyı üretir → geri geçişte aynı gradient'i alır → aynı miktarda güncellenir. Sonsuza kadar **ikiz** kalırlar; 100 nöronluk katman tek bir nöron gibi davranır. Buna **simetri sorunu** denir. Rastgele başlatma simetriyi kırar. (Bias'lar genelde 0 ile başlatılır; simetriyi ağırlıklar zaten kırar.)

### Ne kadar rastgele?

Bir nöronun ön-aktivasyonu $z = \sum_{i=1}^n w_i x_i$. Ağırlıklar ve girdiler bağımsız, ortalamaları 0 ise:

$$\text{Var}(z) = n \cdot \text{Var}(w) \cdot \text{Var}(x)$$

Yani her katman varyansı $n \cdot \text{Var}(w)$ ile çarpar. $n = 256$ girdili bir katmanda:

- $w \sim N(0, 1)$: varyans ×256, std **×16** her katmanda → patlama (tanh'ta doyma).
- $w \sim N(0, 0{,}01^2)$: std ×$0{,}01 \cdot 16 = $ **0,16** her katmanda → 10 katmanda $0{,}16^{10} \approx 10^{-8}$, sönme.
- İstediğimiz: $n \cdot \text{Var}(w) = 1$, yani $\text{Var}(w) = 1/n$, std $= 1/\sqrt{256} = $ **0,0625**.

**Xavier / Glorot** (tanh, sigmoid için): $\text{Var}(w) = \dfrac{1}{n_{\text{in}}}$ ya da ileri ve geri geçişin ortalaması olarak $\dfrac{2}{n_{\text{in}} + n_{\text{out}}}$. 256 → 128 bir katman için std $= \sqrt{2/384} = 0{,}072$.

**He / Kaiming** (ReLU için): $\text{Var}(w) = \dfrac{2}{n_{\text{in}}}$. ReLU negatif yarıyı sıfırladığı için varyansın yarısı kaybolur; 2 çarpanı bunu telafi eder. 256 girdi için std $= \sqrt{2/256} = 0{,}088$.

**Sayılarla:** 256 nöronlu katmanlardan oluşan 10 katmanlı bir ağa 500 örnek verdik; her katmanın çıktısının standart sapması:

| Aktivasyon + başlatma | 1. katman | 2. katman | 5. katman | 10. katman |
|---|---|---|---|---|
| tanh, $N(0, 0{,}01^2)$ | 0,156 | 0,025 | 0,0001 | **0,00000001** |
| tanh, $N(0, 1)$ | 0,974 | 0,975 | 0,973 | 0,974 (hepsi ±1'de, doymuş) |
| tanh, Xavier | 0,628 | 0,484 | 0,321 | 0,228 |
| ReLU, Xavier | 0,582 | 0,404 | 0,141 | **0,023** |
| ReLU, He | 0,824 | 0,819 | 0,809 | 0,681 |

tanh + $N(0,1)$ satırı aldatıcı: std sabit görünüyor ama bütün nöronlar ±1'de doymuş, türevleri ≈ 0. ReLU + Xavier yavaşça sönüyor; He sabit tutuyor.

PyTorch'un `nn.Linear` varsayılanı Kaiming-uniform'un bir varyantıdır; çoğu durumda iş görür. Çok derin ağlarda ya da özel mimarilerde başlatmayı kendin seçmen gerekir.

## Vanishing ve exploding gradient

**Belirtileri:**

| | Vanishing | Exploding |
|---|---|---|
| Loss | Çok yavaş düşüyor ya da hiç düşmüyor | Sıçrıyor, sonra `NaN` / `inf` |
| İlk katmanların gradient'i | Son katmanlarınkinden binlerce kat küçük | Çok büyük |
| Ağırlıklar | İlk katmanlarda neredeyse hiç değişmiyor | Bir anda dev değerler |
| Tipik sebep | Sigmoid/tanh doyması, küçük başlatma, uzun RNN'ler | Büyük başlatma, yüksek learning rate, RNN'lerde tekrar eden çarpım |

**Çareler:** ReLU/GELU gibi doymayan aktivasyonlar ([Activation ve loss](#aktivasyon-loss)), doğru başlatma, normalization, residual bağlantılar; RNN'lerde LSTM/GRU kapıları ([RNN](#rnn)); exploding için ayrıca **gradient clipping**.

### Gradient clipping

Gradient vektörünün normu bir eşiği aşarsa, yönünü koruyup boyunu eşiğe indir:

$$g \leftarrow g \cdot \min\left(1, \frac{c}{\lVert g \rVert}\right)$$

- $g$: gradient vektörü; $\lVert g \rVert$: uzunluğu (normu); $c$: izin verilen en büyük uzunluk.

**Örnek:** $g = (30, 40)$, normu $\sqrt{30^2 + 40^2} = 50$. Eşik $c = 5$ → $g \cdot 5/50 = $ **(3, 4)**. Yön aynı, adım 10 kat küçük. RNN ve Transformer eğitimlerinde standarttır (tipik eşik 1). Ama clipping sık devreye giriyorsa asıl sorun başka yerdedir (learning rate, başlatma).

## Batch Normalization

### Fikir

Her katmanın girdisinin dağılımı, önceki katmanların ağırlıkları değiştikçe kayar. BatchNorm, her nöronun ön-aktivasyonunu **o anki mini-batch üzerinden** ortalama 0, varyans 1'e çeker, sonra öğrenilen bir ölçek ($\gamma$) ve kaydırma ($\beta$) uygular:

$$\hat z = \frac{z - \mu_B}{\sqrt{\sigma_B^2 + \epsilon}}, \qquad y = \gamma \hat z + \beta$$

**Çözümlü örnek:** bir nöronun 4 örneklik batch'teki değerleri $z = 2, 4, 6, 8$.

- $\mu_B = 5$, $\sigma_B^2 = \frac{9 + 1 + 1 + 9}{4} = 5$, $\sigma_B = 2{,}236$.
- $\hat z = (-1{,}342;\ -0{,}447;\ 0{,}447;\ 1{,}342)$: ortalama 0, std 1.
- $\gamma = 2$, $\beta = 1$ ise $y = (-1{,}683;\ 0{,}106;\ 1{,}894;\ 3{,}683)$.

**Neden $\gamma$ ve $\beta$?** Her şeyi zorla N(0, 1)'e çekmek ağın ifade gücünü kısıtlar (örneğin sigmoid'in sadece doğrusal ortasını kullanmaya zorlar). $\gamma$ ve $\beta$ öğrenilir; ağ isterse ($\gamma = \sigma_B$, $\beta = \mu_B$) normalizasyonu tamamen geri alabilir.

### Eğitim ve tahmin farklı çalışır

Tahmin sırasında tek bir örnek gelebilir; batch istatistiği yoktur. Bu yüzden eğitimde **running mean / running variance** (hareketli ortalama) tutulur, tahminde onlar kullanılır:

$$\mu_{\text{run}} \leftarrow 0{,}9 \cdot \mu_{\text{run}} + 0{,}1 \cdot \mu_B$$

- $\mu_{\text{run}}$: tahminde kullanılacak hareketli ortalama; $\mu_B$: son batch'in ortalaması.
- 0,9 ve 0,1: eski bilgiye %90, yeni batch'e %10 ağırlık (momentum).

Örnek: $\mu_{\text{run}} = 0$ ile başla; ilk batch ortalaması 5 → $\mu_{\text{run}} = 0{,}5$; ikinci batch 7 → $0{,}9 \times 0{,}5 + 0{,}1 \times 7 = 1{,}15$. Binlerce adımda gerçek ortalamaya yakınsar.

PyTorch'ta bu geçiş `model.train()` / `model.eval()` ile olur. **`eval()`'i unutmak**, tahminleri batch'in içeriğine bağımlı hâle getirir: aynı örnek farklı batch'lerde farklı tahmin alır.

### Faydaları ve sınırları

- Daha yüksek learning rate ile kararlı eğitim; başlatmaya daha az duyarlılık (simülasyonda kötü başlatma + BatchNorm).
- Hafif bir regularization etkisi (batch'ten gelen gürültü).
- **Küçük batch'te kötü:** batch 2 ise ortalama ve varyans çok gürültülü. Büyük görüntü modellerinde (GPU başına 1-2 görüntü) sorun.
- **Sıralı veride zor:** farklı uzunluktaki dizilerde "batch boyunca ortalama" anlamsızlaşır. Bu yüzden RNN ve Transformer'larda LayerNorm kullanılır.

## Layer Normalization

BatchNorm her nöronu **örnekler boyunca** normalize eder; LayerNorm her örneği **kendi nöronları boyunca** normalize eder.

**Çözümlü örnek:** bir örneğin 4 nöronluk katmandaki değerleri $(1, 2, 3, 10)$.

- Ortalama $4$, varyans $\frac{9 + 4 + 1 + 36}{4} = 12{,}5$, std $3{,}536$.
- $\hat z = (-0{,}849;\ -0{,}566;\ -0{,}283;\ 1{,}697)$.

Batch'teki diğer örneklere hiç bakmadı: **batch boyutundan bağımsız**, eğitimde ve tahminde **aynı** çalışır, running istatistik gerekmez. Transformer'ların ve RNN'lerin standardı.

**RMSNorm:** ortalamayı çıkarmadan sadece karekök-ortalama-kareye böler. Aynı örnekte RMS $= \sqrt{(1 + 4 + 9 + 100)/4} = 5{,}339$ → $(0{,}187;\ 0{,}375;\ 0{,}562;\ 1{,}873)$. Daha ucuzdur, pratikte aynı iyi çalışır; LLaMA gibi birçok LLM'de kullanılır.

| | Neyin üzerinden normalize eder? | Nerede? |
|---|---|---|
| **BatchNorm** | Bir nöron, batch'teki tüm örnekler | CNN'ler, büyük batch'li MLP'ler |
| **LayerNorm** | Bir örnek, katmanın tüm nöronları | Transformer, RNN |
| **GroupNorm** | Bir örnek, kanal grupları | Küçük batch'li görüntü modelleri (segmentation, detection) |
| **RMSNorm** | LayerNorm gibi, ortalamasız | Modern LLM'ler |

## Residual bağlantılar

Bir bloğun çıktısı $F(x)$ yerine $x + F(x)$ olsun. Blok, girdiyi baştan dönüştürmek yerine girdiye bir **düzeltme** eklemeyi öğrenir.

**Gradient açısından:** $\dfrac{\partial (x + F(x))}{\partial x} = 1 + F'(x)$. Toplamdaki "1", gradient'in bloğu atlayarak geçtiği bir **otoyol**dur.

**Sayılarla:** 20 blok, her bloğun yerel türevi $F' = 0{,}05$ (başlangıçta küçük ağırlıklarla tipik).

- Residual'sız: $0{,}05^{20} \approx 10^{-26}$. İlk katmana gradient ulaşmaz.
- Residual'lı: $(1 + 0{,}05)^{20} = $ **2,65**. Sağlıklı.
- $F' = -0{,}05$ olsa bile: $0{,}95^{20} = 0{,}36$. Yine sağlıklı.

Ayrıca **sıfır blok kolay öğrenilir:** bir katmanın işe yaramadığı durumda $F(x) = 0$ yapmak yeter, ağ kimlik fonksiyonunu korur. Bu yüzden katman eklemek ağı en azından kötüleştirmez; ResNet'in 56 katmanda gördüğü "derinleştikçe kötüleşme" sorunu kalkar.

**Dikkat (simülasyonda gör):** residual tek başına varyansı her blokta büyütür ($x$'in üstüne $F(x)$ eklenir). Bu yüzden her zaman normalization ya da küçük ölçekli başlatma ile birlikte kullanılır. Transformer'daki standart blok (**pre-LN**):

$$x \leftarrow x + \text{Attention}(\text{LayerNorm}(x)), \qquad x \leftarrow x + \text{MLP}(\text{LayerNorm}(x))$$

- $x$: bloğa giren temsil; $\text{LayerNorm}$: her örneği kendi içinde ortalaması 0, varyansı 1 olacak şekilde ölçekler.
- $\text{Attention}$ ve $\text{MLP}$: bloğun iki alt katmanı. Çıktıları $x$'e eklenir (residual), yani $x$ hiç kaybolmaz.

(bkz. [Transformer](#transformer)).

```mermaid
flowchart LR
  X[x] --> N[LayerNorm] --> F[Katman: Attention ya da MLP] --> P((+))
  X -- kısa yol --> P --> Y[x + F]
```

## Python

```python
import torch, torch.nn as nn

# Başlatma
lin = nn.Linear(256, 128)
nn.init.xavier_normal_(lin.weight)                       # tanh / sigmoid için
nn.init.kaiming_normal_(lin.weight, nonlinearity='relu') # ReLU için (He)
nn.init.zeros_(lin.bias)

# BatchNorm (eğitim ve tahmin farklı)
bn = nn.BatchNorm1d(4)
z = torch.tensor([[2.], [4.], [6.], [8.]]).repeat(1, 4)
bn.train(); bn(z)[:, 0]          # [-1.342, -0.447, 0.447, 1.342]
bn.running_mean                  # 0.1 * 5 = 0.5 (momentum 0.1)
bn.eval(); bn(z)                 # artık running istatistiklerle

# LayerNorm ve RMSNorm
ln = nn.LayerNorm(4, elementwise_affine=False)
ln(torch.tensor([[1., 2., 3., 10.]]))       # [-0.849, -0.566, -0.283, 1.697]
x = torch.tensor([1., 2., 3., 10.]); x / x.pow(2).mean().sqrt()   # RMSNorm

# Pre-LN residual blok
class Block(nn.Module):
    def __init__(self, d):
        super().__init__()
        self.norm = nn.LayerNorm(d)
        self.mlp = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))
    def forward(self, x):
        return x + self.mlp(self.norm(x))

# Gradient clipping ve katman başına gradient normu
model = nn.Sequential(*[Block(64) for _ in range(20)])
loss = model(torch.randn(32, 64)).pow(2).mean(); loss.backward()
torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
[(n, p.grad.norm().item()) for n, p in model.named_parameters() if 'weight' in n][:3]
```

Eğitimde ilk ve son katmanların gradient normlarını (ya da TensorBoard histogramlarını) izlemek, vanishing/exploding'i erken yakalamanın en kolay yoludur.

## Sık yapılan hatalar

- **Tahmin öncesi `model.eval()` çağırmamak:** BatchNorm batch istatistiğini kullanmaya devam eder, Dropout açık kalır.
- **Çok küçük batch ile BatchNorm:** gürültülü istatistik; GroupNorm ya da LayerNorm düşün.
- **ReLU ağında Xavier, tanh ağında He:** aktivasyona uygun başlatmayı seç.
- **Bütün ağırlıkları aynı değerle başlatmak:** simetri kırılmaz.
- **Normalization'sız derin residual yığını:** aktivasyonlar katlanarak büyür.
- **Gradient clipping ile asıl sorunu gizlemek:** clipping her adımda devreye giriyorsa learning rate ya da başlatmayı düzelt.
- **BatchNorm'dan önceki Linear katmanda bias kullanmak:** BatchNorm ortalamayı zaten çıkarır, bias boşa gider (`bias=False`).

## Kendini test et

<details><summary><b>1. 100 girdili bir katmanda ağırlıklar N(0, 1). Katman çıktısının std'si girdininkinin kaç katı? Xavier ve He ile std ne olmalı?</b></summary>

$\text{Var}(z) = 100 \times 1 \times \text{Var}(x)$ → std **10 kat**. Xavier: $\text{Var}(w) = 1/100$, std **0,1**. He: $\text{Var}(w) = 2/100$, std $\sqrt{0{,}02} = $ **0,141**.
</details>

<details><summary><b>2. Bir nöronun batch'teki değerleri 10, 20, 30. BatchNorm çıktısı nedir ($\gamma = 1$, $\beta = 0$)?</b></summary>

$\mu = 20$, $\sigma^2 = (100 + 0 + 100)/3 = 66{,}7$, $\sigma = 8{,}16$. Çıktı **(−1,225; 0; 1,225)**.
</details>

<details><summary><b>3. Bir Transformer'da batch boyutu 1 ile tahmin yapacaksın. BatchNorm mu LayerNorm mu, neden?</b></summary>

**LayerNorm.** Her örneği kendi özellikleri üzerinden normalize eder; batch'e bağımlı değildir, eğitimde ve tahminde aynı çalışır. Değişken uzunluklu dizilerde de anlamlıdır. BatchNorm tek örnekte batch istatistiği hesaplayamaz, running istatistiklere muhtaçtır.
</details>

<details><summary><b>4. 30 blokluk bir ağda her bloğun yerel türevi 0,2. Residual'sız ve residual'lı ($1 + F'$) ilk katmana ulaşan gradient çarpanı nedir?</b></summary>

Residual'sız: $0{,}2^{30} \approx 10^{-21}$: tamamen sönmüş. Residual'lı: $1{,}2^{30} \approx 237$: bu kez büyük. Bu yüzden residual her zaman normalization ve uygun başlatmayla birlikte kullanılır; pratikte bloklar başta $F \approx 0$ olacak şekilde başlatılır (örneğin son katmanın ağırlıkları küçük ya da sıfır), böylece çarpan ≈ 1 olur.
</details>

<details><summary><b>5. Gradient (6, 8), clipping eşiği 2. Clipping sonrası gradient ne olur? Eşik 20 olsaydı?</b></summary>

Norm $= 10 > 2$ → $(6, 8) \times 2/10 = $ **(1,2; 1,6)**. Eşik 20 ise norm eşiğin altında, gradient **değişmez**: (6, 8).
</details>

## Bu konu neden var?

Bir görüntüyü sıradan bir [MLP](#mlp)'ye vermek iki sebeple kötü çalışır:

1. **Parametre patlaması:** 224×224 renkli bir fotoğraf $224 \times 224 \times 3 = 150.528$ sayıdır. İlk katmanda 1.000 nöron olsa, sadece bu katman **150 milyon** ağırlık ister.
2. **Konumu umursamaz ama umursamalıydı:** MLP her pikseli bağımsız bir özellik gibi görür. Sol üstteki kediyi tanımayı öğrense, aynı kedi sağ alta kaysa baştan öğrenmesi gerekir. Komşu piksellerin birlikte anlam taşıdığını da bilmez.

**Convolutional Neural Network (CNN)** iki fikirle ikisini de çözer:

- **Yerel bağlantı:** her nöron görüntünün sadece küçük bir bölgesine (ör. 3×3) bakar.
- **Ağırlık paylaşımı:** aynı küçük filtre görüntünün **her yerinde** kullanılır. Bir kenar dedektörü sol üstte de sağ altta da aynı kenarı bulur.

> **Gerçek hayatta:** telefonundaki yüz tanıma kilidi, fotoğraf galerisinde "köpek" araması, tıbbi görüntülerde tümör tespiti, fabrikalarda kusurlu ürünü ayıran kameralar ve otonom araçların yaya tespiti CNN tabanlı modellerle çalışır. 2012'de AlexNet ImageNet'te hata oranını %26'dan %15'e indirince deep learning dalgası başladı.

## Görüntü bir sayı tensörüdür

64×64×3 bir görselde 64×64 yükseklik ve genişlik, 3 renk kanalıdır (RGB). Her hücre 0-255 arası bir parlaklık değeri. Siyah-beyaz bir görüntüde tek kanal vardır.

```mermaid
flowchart LR
    I[Görsel 64×64×3] --> C1[Conv + ReLU]
    C1 --> P1[Pooling]
    P1 --> C2[Conv + ReLU]
    C2 --> P2[Pooling]
    P2 --> F[Flatten]
    F --> D[Fully connected]
    D --> S[Softmax]
```

| Kavram | Görevi |
|---|---|
| Convolution | Küçük bir filtreyi görselde kaydırıp çarpım toplamı alır |
| Edge detection | İlk katmanlardaki filtreler kenarları yakalar |
| Padding | Kenara piksel ekler, boyut küçülmez, kenar bilgisi korunur |
| Stride | Filtrenin adım uzunluğu, büyüdükçe çıktı küçülür |
| Pooling | Bölgenin max veya ortalamasını alır, boyutu düşürür |
| Çok kanal | Filtrenin derinliği girdinin kanal sayısına eşittir |

## Convolution elle

Filtre (kernel), küçük bir ağırlık matrisidir. Görüntünün üstünde kaydırılır; her konumda altındaki piksellerle eleman eleman çarpılır ve toplanır. Sonuçların oluşturduğu yeni matrise **feature map** denir.

**Dikey kenar filtresi:** aşağıdaki filtre solu parlak sağı koyu bölgelerde büyük değer üretir.

$$\begin{bmatrix}1&0&-1\\1&0&-1\\1&0&-1\end{bmatrix}$$

**Çözümlü örnek:** 5×5 bir görüntü; sol üç sütun parlak (10), sağ iki sütun koyu (0):

$$\begin{bmatrix}10&10&10&0&0\\10&10&10&0&0\\10&10&10&0&0\\10&10&10&0&0\\10&10&10&0&0\end{bmatrix}$$

- Filtre sol üstte (sütun 1-3): her satırda $10 \cdot 1 + 10 \cdot 0 + 10 \cdot (-1) = 0$, üç satır toplamı **0**. Düz bölge, kenar yok.
- Bir sağa (sütun 2-4): her satırda $10 \cdot 1 + 10 \cdot 0 + 0 \cdot (-1) = 10$, toplam **30**. Kenar burada.
- Bir sağa daha (sütun 3-5): $10 - 0 = 10$ her satırda, toplam **30**.

Feature map (3×3), her satırı $(0;\ 30;\ 30)$: filtre, parlaktan koyuya geçişin olduğu yeri işaretledi. Filtreyi 90° döndürürsen yatay kenarları bulur.

**Önemli:** gerçek bir CNN'de bu 9 sayıyı kimse elle seçmez. Filtreler rastgele başlatılır ve [backpropagation](#backprop) ile öğrenilir. Eğitilmiş ağların ilk katmanlarında kendiliğinden kenar ve renk dedektörleri ortaya çıkar.

(Teknik not: deep learning kütüphanelerindeki "convolution", matematikteki convolution'dan farklı olarak filtreyi ters çevirmez; aslında **cross-correlation**'dır. Filtreler öğrenildiği için fark etmez.)

<!-- sim -->

## Padding, stride ve çıktı boyutu

Çıktı boyutu ($n$ girdi, $f$ filtre, $p$ padding, $s$ stride):

$$\left\lfloor\frac{n+2p-f}{s}\right\rfloor+1$$

**Örnek:** 64×64 girdi, 3×3 filtre, $p=0$, $s=1$: 62×62. 2×2 pooling ($s=2$): 31×31.

- **Padding:** kenarlara sıfır eklenir. $p = (f-1)/2$ seçilirse ("same" padding) boyut korunur: 3×3 filtre için $p = 1$, $\lfloor(64 + 2 - 3)/1\rfloor + 1 = 64$. Padding olmadan her katman kenardan piksel yer ve köşedeki pikseller hesaba tek bir kez girer.
- **Stride:** filtrenin her seferinde kaç piksel kaydığı. 7×7 girdi, 3×3 filtre, $s = 2$: $\lfloor(7 - 3)/2\rfloor + 1 = $ **3**, yani 3×3 çıktı. Stride 2, boyutu yaklaşık yarıya indirir.

## Pooling

Feature map'i küçültür: her bölgeden tek bir sayı alır. Öğrenilen parametresi yoktur.

**Örnek:** 4×4 feature map, 2×2 pencere, stride 2:

$$\begin{bmatrix}1&3&2&1\\4&6&5&0\\7&2&9&8\\1&0&3&4\end{bmatrix} \xrightarrow{\text{max}} \begin{bmatrix}6&5\\7&9\end{bmatrix} \qquad \xrightarrow{\text{ortalama}} \begin{bmatrix}3{,}5&2\\2{,}5&6\end{bmatrix}$$

**Max pooling** "bu bölgede özellik var mı?" sorusunu sorar; özelliğin tam konumunu biraz önemsizleştirir (küçük kaymalara dayanıklılık). **Global average pooling** bir kanalın tamamının ortalamasını alır: ResNet-50'nin son katmanında 7×7×2048'lik tensör 2.048 sayılık bir vektöre iner. Flatten + dense yerine bunu kullanmak, 1.000 sınıflı bir çıktı katmanında parametreyi $100.352 \times 1.000 \approx 100$ milyondan $2.048 \times 1.000 \approx 2$ milyona indirir.

## Çok kanal ve parametre sayısı

Renkli bir görüntüde filtre de 3 kanallıdır: 3×3×3 = 27 ağırlık. Her konumda 27 çarpım toplanır ve **tek bir** sayı çıkar. $K$ filtre kullanılırsa çıktı $K$ kanallı olur; bir sonraki katmanın filtrelerinin derinliği $K$'dir.

**Parametre sayısı:** $(f\cdot f\cdot \text{kanal}+1)\cdot\text{filtre sayısı}$. 3×3×3 boyutlu 10 filtre: $(27+1)\cdot10 = 280$. Girdi büyüse de değişmez. Aynı 64×64×3 girdiyi 10 nöronlu tam bağlantılı bir katmana verseydik $12.288 \times 10 + 10 = $ **122.890** parametre gerekirdi.

**Küçük bir CNN'in boyutları** (28×28 siyah-beyaz rakam, MNIST):

| Katman | Çıktı | Parametre |
|---|---|---|
| Girdi | 28×28×1 | 0 |
| Conv 3×3, 32 filtre, $p = 1$ + ReLU | 28×28×32 | $(9 + 1) \times 32 = 320$ |
| Max pool 2×2 | 14×14×32 | 0 |
| Conv 3×3, 64 filtre, $p = 1$ + ReLU | 14×14×64 | $(9 \cdot 32 + 1) \times 64 = 18.496$ |
| Max pool 2×2 | 7×7×64 | 0 |
| Flatten | 3.136 | 0 |
| Dense 10 + softmax | 10 | $3.136 \times 10 + 10 = 31.370$ |
| **Toplam** | | **50.186** |

Desen: derine gittikçe uzaysal boyut küçülür, kanal sayısı artar. Parametrelerin çoğu sondaki dense katmandadır.

## Receptive field ve hiyerarşi

Bir nöronun girdi görüntüsünde "gördüğü" bölgeye **receptive field** denir. Tek bir 3×3 conv katmanında 3×3'tür. Üst üste iki 3×3 katman 5×5'lik, üç katman 7×7'lik bölgeyi görür.

Üç tane 3×3 katman, tek bir 7×7 katmanla aynı alanı görür ama daha ucuzdur ve arada 3 ReLU olduğu için daha esnektir. $C$ giriş ve çıkış kanalıyla: $3 \times 9C^2 = 27C^2$ parametre, tek 7×7'de $49C^2$. $C = 64$ için 110.592'ye karşı 200.704. VGG'nin sadece 3×3 filtre kullanmasının sebebi budur.

Sonuç bir **özellik hiyerarşisi**dir: ilk katmanlar kenar ve renk, orta katmanlar doku ve basit şekiller (göz, tekerlek), son katmanlar nesne parçaları ve nesnelerin kendisi.

**1×1 convolution:** uzaysal olarak hiçbir şeye bakmaz ama kanalları karıştırır. 28×28×192'lik bir tensöre 32 tane 1×1 filtre: çıktı 28×28×32, parametre $192 \times 32 + 32 = 6.176$. Kanal sayısını ucuza azaltmak için kullanılır (Inception, ResNet'in bottleneck blokları).

## Klasik mimariler

| Model | Yıl | Parametre | Ne getirdi? |
|---|---|---|---|
| LeNet-5 | 1998 | ~60 bin | İlk başarılı CNN; çek üzerindeki el yazısı rakamlar |
| AlexNet | 2012 | ~60 milyon | ReLU, dropout, GPU'da eğitim; ImageNet top-5 hata %15,3 |
| VGG-16 | 2014 | ~138 milyon | Sadece 3×3 filtreler, düzenli ve derin yapı |
| GoogLeNet (Inception) | 2014 | ~7 milyon | Paralel farklı boyutlu filtreler, 1×1 ile kanal azaltma |
| ResNet-50 | 2015 | ~25,6 milyon | Residual bağlantılar; 152 katmana kadar ([Normalizasyon ve residual](#normalizasyon)) |
| MobileNet | 2017 | ~3-4 milyon | Depthwise separable conv; telefonda çalışır |
| EfficientNet | 2019 | 5-66 milyon | Derinlik, genişlik ve çözünürlüğü birlikte ölçekleme |
| Vision Transformer (ViT) | 2020 | ~86 milyon (Base) | Görüntüyü 16×16 yamalara bölüp [Transformer](#transformer)'a vermek |

**Depthwise separable convolution** (MobileNet): 64 kanaldan 128 kanala 3×3 normal conv $3 \cdot 3 \cdot 64 \cdot 128 = 73.728$ ağırlık ister. Önce her kanala ayrı bir 3×3 filtre (depthwise, $3 \cdot 3 \cdot 64 = 576$), sonra kanalları 1×1 ile karıştırmak (pointwise, $64 \cdot 128 = 8.192$): toplam **8.768**, yaklaşık **8,4 kat** daha az.

## Transfer learning

ImageNet'te 1,2 milyon görüntüyle eğitilmiş bir ağın ilk katmanlarındaki kenar, doku ve şekil dedektörleri neredeyse her görüntü problemi için işe yarar. Elinde sadece birkaç bin görüntü varsa sıfırdan eğitmek yerine:

1. **Feature extraction:** önceden eğitilmiş ağı dondur, sadece son sınıflandırma katmanını kendi sınıflarınla değiştirip eğit.
2. **Fine-tuning:** sonra son birkaç bloğu da çöz ve küçük bir learning rate ile (ör. 10 kat küçük) birlikte eğit.

Az veride bu, sıfırdan eğitmekten neredeyse her zaman çok daha iyidir. Ayrıntı: [Transfer learning](#transfer).

## Görüntünün ötesinde

- **1D CNN:** zaman serileri, sensör verisi, ses dalgası, metin (kelime embedding'leri üzerinde kayan filtreler). Örneğin işlem dizilerinde kısa desenleri yakalamak.
- **3D CNN:** video (zaman bir boyut) ve tıbbi hacimsel görüntüler (MR, BT).
- **Diğer görüntü görevleri:** nesne tespiti (YOLO, Faster R-CNN: kutu + sınıf), segmentation (U-Net: her piksele sınıf), görüntü üretimi.

## Python

```python
import torch, torch.nn as nn

# Elle convolution: dikey kenar
img = torch.tensor([[10, 10, 10, 0, 0]] * 5, dtype=torch.float32).view(1, 1, 5, 5)
k = torch.tensor([[1, 0, -1]] * 3, dtype=torch.float32).view(1, 1, 3, 3)
nn.functional.conv2d(img, k)                     # her satır [0, 30, 30]

# Küçük CNN (MNIST), toplam 50.186 parametre
model = nn.Sequential(
    nn.Conv2d(1, 32, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Conv2d(32, 64, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Flatten(), nn.Linear(7 * 7 * 64, 10))
sum(p.numel() for p in model.parameters())      # 50186
model(torch.randn(8, 1, 28, 28)).shape           # (8, 10): logit'ler, CrossEntropyLoss'a

# Transfer learning: ResNet-50, 5 sınıf
from torchvision import models
net = models.resnet50(weights=models.ResNet50_Weights.DEFAULT)
for p in net.parameters(): p.requires_grad = False   # dondur
net.fc = nn.Linear(net.fc.in_features, 5)            # yeni çıktı katmanı (eğitilebilir)
opt = torch.optim.AdamW(net.fc.parameters(), lr=1e-3)
# Fine-tuning aşaması: son bloğu çöz
for p in net.layer4.parameters(): p.requires_grad = True
opt = torch.optim.AdamW([{'params': net.layer4.parameters(), 'lr': 1e-4},
                         {'params': net.fc.parameters(), 'lr': 1e-3}])
```

Önceden eğitilmiş modellerle çalışırken girdiyi modelin eğitildiği şekilde ön işlemek gerekir (aynı boyut, aynı ortalama/std ile normalizasyon); `weights.transforms()` bunu verir.

## Sık yapılan hatalar

- **Çıktı boyutunu hesaplamadan Flatten sonrası Linear katmanı yazmak:** boyut uyuşmazlığı hatası. Formülü katman katman uygula ya da bir örnek tensörle `shape`'e bak.
- **Önceden eğitilmiş modele farklı ön işleme:** ImageNet normalizasyonunu unutmak doğruluğu ciddi düşürür.
- **Etiketi değiştiren augmentation:** rakamları çevirmek, röntgenleri yansıtmak ([Eğitim ve regularization](#egitim)).
- **Az veriyle sıfırdan büyük model eğitmek:** transfer learning ile başla.
- **Kanal sırasını karıştırmak:** PyTorch (N, C, H, W), TensorFlow/Keras varsayılan olarak (N, H, W, C) bekler; OpenCV görüntüleri BGR okur.
- **Fine-tuning'de yüksek learning rate:** önceden öğrenilmiş filtreler bozulur.

## Kendini test et

<details><summary><b>1. 32×32 girdi, 5×5 filtre, padding 0, stride 1. Çıktı boyutu? Sonra 2×2 max pooling?</b></summary>

$\lfloor(32 - 5)/1\rfloor + 1 = $ **28×28**. Pooling sonrası **14×14**.
</details>

<details><summary><b>2. 3 kanallı bir girdiye 3×3 boyutlu 16 filtre uygulanıyor. Parametre sayısı ve çıktının kanal sayısı?</b></summary>

$(3 \cdot 3 \cdot 3 + 1) \times 16 = 28 \times 16 = $ **448** parametre. Çıktı **16 kanallı** (her filtre bir kanal).
</details>

<details><summary><b>3. Feature map $\begin{bmatrix}2&8\\5&1\end{bmatrix}$. 2×2 max pooling ve average pooling ne verir?</b></summary>

Max: **8**. Ortalama: $(2 + 8 + 5 + 1)/4 = $ **4**.
</details>

<details><summary><b>4. Filtre $\begin{bmatrix}1&1&1\\0&0&0\\-1&-1&-1\end{bmatrix}$ ne tür kenarları bulur? Tamamen aynı renkte bir bölgede çıktı ne olur?</b></summary>

**Yatay** kenarları: üstü parlak altı koyu geçişlerde büyük pozitif değer. Düz bir bölgede üst satırın toplamı alt satırınkini götürür: çıktı **0**.
</details>

<details><summary><b>5. 400 tane etiketli ürün fotoğrafın var, 4 sınıf. Nasıl başlarsın?</b></summary>

**Transfer learning:** ImageNet'te önceden eğitilmiş bir ağ (ResNet, EfficientNet) al, gövdesini dondur, son katmanı 4 sınıflı yeni bir katmanla değiştir ve sadece onu eğit. Güçlü data augmentation (kırpma, çevirme, renk değişimi) ekle. Doğrulama performansı yeterli değilse son blokları küçük bir learning rate ile fine-tune et. 400 görüntüyle sıfırdan bir CNN eğitmek neredeyse kesin overfit eder.
</details>

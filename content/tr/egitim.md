## Bu konu neden var?

Bir sinir ağının parametre sayısı çoğu zaman eğitim örneği sayısından fazladır: [MLP](#mlp) sayfasındaki küçük bir ağın bile 100 bini aşkın parametresi vardı. Bu kadar esnek bir model, yeterince uzun eğitilirse eğitim verisini **ezberler**: gerçek örüntüyle birlikte gürültüyü de öğrenir. Eğitim hatası sıfıra yaklaşırken yeni verideki hata yükselir (bkz. [Bias-varyans](#bias-varyans)).

Bu sayfa iki şeyi anlatıyor: önce eğitimin temel kavramlarını (epoch, iterasyon, batch size, momentum, learning rate), sonra deep learning'de overfitting'e karşı kullanılan dört ana aracı: **dropout**, **weight decay**, **early stopping** ve **data augmentation**.

> **Gerçek hayatta:** 2012'de AlexNet'in ImageNet'te büyük fark atmasının sebeplerinden ikisi tam bu sayfanın konusu: ilk tam bağlantılı katmanlarda %50 dropout ve görüntüleri rastgele kırpıp yansıtarak eğitim verisini yapay olarak çoğaltmak (data augmentation). Makalede, augmentation olmadan ağın ciddi biçimde overfit ettiği yazıyor.

## Eğitim kavramları

**Epoch:** tüm eğitim verisinin ağdan bir kez geçmesi. **Iterasyon (adım):** bir batch'in işlenmesi ve ağırlıkların bir kez güncellenmesi.

$$\text{iterasyon / epoch} = \lceil \text{satır} / \text{batch size} \rceil$$

- 1.000 satır, batch 500: **2** iterasyon.
- 8.000 satır, batch 32: **250** iterasyon.
- 1.000 satır, batch 300: $\lceil 3{,}33 \rceil = $ **4** iterasyon (son batch 100 satır).

**Batch size:** büyük batch daha doğru (daha az gürültülü) gradient verir ve GPU'yu verimli kullanır, ama daha çok bellek ister ve çoğu zaman biraz daha kötü genelleşir: küçük batch'lerin gürültüsü hafif bir regularization gibi çalışır. 2'nin katları donanım verimliliği için yaygındır, zorunlu değildir. Batch'i büyütürken learning rate'i de orantılı büyütmek yaygın bir kuraldır (linear scaling rule). Ayrıntı: [SGD ve mini-batch](#sgd).

**Momentum:** önceki adımların üstel ortalamasını tutarak salınımı azaltır:

$$v_t = \beta v_{t-1} + (1 - \beta)\nabla L \qquad w \leftarrow w - \eta v_t$$

- $\nabla L$: loss'un gradient'i; $v_t$: gradient'lerin üstel ortalaması (hız); $\beta$: eski adımlara verilen ağırlık.
- $w$: ağırlıklar; $\eta$: learning rate.

$\beta$ genelde 0,9 civarıdır. **Örnek:** gradient her adımda yön değiştiriyor (+1, −1, +1, ...; zikzak). $\beta = 0{,}9$ ile $v$: 0,1; −0,01; 0,091; −0,018; ... sıfır civarında kalır: zikzak bastırılır. Gradient hep +1 ise $v$: 0,1; 0,19; 0,27; ...; 10 adımda 0,65 ve 1'e yaklaşır: tutarlı yönde hız birikir. Adam gibi uyarlamalı optimizer'lar bunu her parametre için ayrı ölçeklemeyle birleştirir ([SGD, momentum, Adam](#sgd)).

**Ağırlık başlatma:** hepsi sıfır (ya da eşit) olursa aynı katmandaki nöronlar aynı gradient'i alır ve hep aynı şeyi öğrenir (**simetri sorunu**). Çok küçük ya da çok büyük değerler gradient'i söndürür ya da patlatır. Pratikte Xavier (tanh/sigmoid) ya da He (ReLU) kullanılır; diğer seçenek önceden eğitilmiş ağırlıklardır. Ayrıntı ve simülasyon: [Başlatma ve normalization](#normalizasyon).

**Learning rate schedule:** learning rate eğitim boyunca sabit kalmak zorunda değil. Yaygın desen: ilk birkaç yüz adımda sıfırdan hedef değere **warmup** (Transformer'larda standart, başta büyük adımların ağı bozmasını engeller), sonra **cosine decay**:

$$\eta_t = \eta_{\min} + \tfrac12(\eta_{\max} - \eta_{\min})\left(1 + \cos\frac{\pi t}{T}\right)$$

- $\eta_t$: $t$'inci adımdaki learning rate; $T$: toplam adım sayısı.
- $\eta_{\max}$, $\eta_{\min}$: başlangıçtaki en büyük ve sondaki en küçük learning rate.

$\eta_{\max} = 0{,}001$, $\eta_{\min} = 0$ ise eğitimin yarısında $\eta = 0{,}0005$, sonunda 0. Başta büyük adımlarla hızlı ilerleme, sonda küçük adımlarla ince ayar.

## Overfitting'i görmek

<!-- sim -->

Simülasyonda hiç regularization yokken eğitim MSE'si 0,001'e iniyor ama gürültünün kendi varyansı 0,09: model gürültüyü ezberlemiş. Validation MSE'si birkaç on epoch'tan sonra yükselmeye başlıyor. Aşağıdaki araçları tek tek açıp farkı kapatanları bul.

**Teşhis için iki eğri yeter:**
- Eğitim loss'u düşüyor, validation loss'u bir noktadan sonra **yükseliyor** → overfitting. Regularization ekle, veri çoğalt, modeli küçült.
- İkisi de yüksek ve birbirine yakın → **underfitting**. Modeli büyüt, daha uzun eğit, regularization'ı azalt.

## Dropout

Eğitimde her adımda her nöron $p$ olasılıkla **kapatılır** (çıktısı 0 yapılır). Ağ tek bir nörona güvenemez; aynı bilgiyi birden çok nörona dağıtmayı öğrenir. Tahminde tüm nöronlar açıktır. Oran katmandan katmana değişebilir (tipik: gizli katmanlarda 0,1-0,5).

**Çözümlü örnek (inverted dropout):** bir katmanın çıktıları $(2, 4, 6, 8)$, $p = 0{,}5$.

- Rastgele maske: $(1, 0, 1, 0)$ → $(2, 0, 6, 0)$.
- Kalanlar $1/(1 - p) = 2$ ile ölçeklenir → **(4, 0, 12, 0)**.
- Neden ölçek? Her nöronun beklenen çıktısı değişmesin: $0{,}5 \times 2x + 0{,}5 \times 0 = x$. Böylece tahmin anında (dropout kapalıyken) hiçbir düzeltme gerekmez. PyTorch'un `nn.Dropout`'u bunu yapar.

**Neden işe yarıyor?** 100 nöronlu bir katmanda $2^{100} \approx 10^{30}$ farklı alt ağ var; her adımda biri eğitiliyor ve hepsi ağırlıkları paylaşıyor. Tahminde tam ağı kullanmak, bu dev ensemble'ın ortalamasına yaklaşır (bkz. [Bagging](#bagging)).

**MC dropout:** tahmin anında da dropout'u açık bırakıp aynı girdiyi 50 kez geçirirsen, tahminlerin dağılımı modelin **belirsizliği** hakkında kabaca bir fikir verir.

**Dikkat:** CNN'lerin konvolüsyon katmanlarında ve BatchNorm'lu ağlarda dropout daha az kullanılır; Transformer'larda attention ve residual çıkışlarında 0,1 civarı yaygındır.

## Weight decay

Ağırlıkların büyümesini cezalandırır: büyük ağırlıklar keskin, dalgalı fonksiyonlar demektir. L2 ceza ($\frac{\lambda}{2}\lVert w \rVert^2$) eklenince güncelleme:

$$w \leftarrow w(1 - \eta\lambda) - \eta \nabla L$$

- $w$: bir ağırlık; $\eta$: learning rate; $\lambda$: weight decay gücü; $\nabla L$: loss'un gradient'i.
- $(1 - \eta\lambda)$: her adımda ağırlığı küçülten çarpan (ör. 0,999).

Her adımda ağırlık önce biraz **küçültülür** ("decay"), sonra normal gradient adımı atılır. **Örnek:** $w = 2$, $\eta = 0{,}1$, $\lambda = 0{,}01$, loss'un gradient'i 0 olsun. Her adımda $w \times 0{,}999$; 1.000 adım sonra $2 \times 0{,}999^{1000} = $ **0,735**. Loss'a katkısı olmayan bir ağırlık yavaşça sıfıra çekilir; işe yarayan ağırlık ise gradient'le ayakta kalır. Klasik modellerdeki Ridge'in aynısı ([Regularization](#regularization)).

**Adam ve AdamW:** SGD'de "loss'a L2 cezası eklemek" ile "weight decay" aynı şeydir. Adam'da değildir: Adam gradient'i her parametre için ölçeklediğinden, L2 cezasının gradient'i de ölçeklenir ve büyük gradient'li ağırlıklar daha az küçülür. **AdamW** decay'i gradient'ten ayırıp doğrudan ağırlığa uygular; bugünkü standart budur (tipik $\lambda$: 0,01-0,1). PyTorch'ta `torch.optim.AdamW`. Bias'lara ve normalization parametrelerine genelde weight decay uygulanmaz.

## Early stopping

Validation loss'unu her epoch izle; en iyi değer belirli sayıda epoch (**patience**) boyunca iyileşmezse eğitimi durdur ve **en iyi epoch'taki ağırlıklara** geri dön.

**Örnek:** patience = 3. Validation loss'ları:

| Epoch | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Val loss | 0,90 | 0,70 | 0,58 | 0,52 | 0,50 | **0,49** | 0,50 | 0,52 | 0,51 |

En iyi değer 6. epoch'ta (0,49). 7, 8 ve 9. epoch'larda iyileşme yok → 9. epoch'tan sonra dur, 6. epoch'un ağırlıklarını yükle. 9. epoch'taki 0,51 küçük bir düşüş ama 0,49'u geçemedi; patience'ı çok küçük seçmek bu tür gürültülü dalgalanmalarda erken durdurmaya yol açar.

Early stopping'in iki faydası: overfit başlamadan durur ve boşa eğitim süresi harcanmaz. Ama validation setine bakarak karar verdiği için, son raporlanan performans ayrı bir **test** setinde ölçülmeli (bkz. [Leakage](#leakage)).

## Data augmentation

Etiketi değiştirmeyen dönüşümlerle eğitim verisini yapay olarak çoğaltmak. Model aynı nesneyi farklı açılardan, ışıklarda, konumlarda görür ve bu değişimlere karşı **dayanıklı** olmayı öğrenir.

| Veri | Tipik augmentation |
|---|---|
| Görüntü | Yatay çevirme, rastgele kırpma, döndürme, renk/parlaklık değişimi, bulanıklaştırma |
| Metin | Eş anlamlı kelime değişimi, geri çeviri (TR → EN → TR), kelime silme |
| Ses | Hız/perde değişimi, arka plan gürültüsü ekleme, zaman maskeleme |
| Tablo verisi | Küçük gürültü ekleme, azınlık sınıfı için SMOTE ([Dengesiz veri](#dengesiz-veri)) |
| Zaman serisi | Pencere kaydırma, ölçekleme, gürültü (sızıntı riskine dikkat) |

**Etiketi koru:** bir rakam görüntüsünü 180° döndürmek 6'yı 9 yapar; bir röntgeni yatay çevirmek kalbi sağa taşır. Augmentation alan bilgisiyle seçilmelidir.

**Mixup:** iki örneği ve etiketlerini karıştırmak. $\lambda = 0{,}7$ ile $x = 0{,}7 \cdot x_{\text{kedi}} + 0{,}3 \cdot x_{\text{köpek}}$, etiket $(0{,}7;\ 0{,}3)$. Modeli sınıflar arasında daha yumuşak geçişlere zorlar; label smoothing'e benzer bir etki ([Activation ve loss](#aktivasyon-loss)).

Augmentation sadece **eğitim** setine uygulanır; validation ve test verisi olduğu gibi kalır.

## Hangisini ne zaman?

- **Önce daha fazla gerçek veri:** hiçbir regularization gerçek verinin yerini tutmaz. Simülasyonda örnek sayısını 16'dan 80'e çıkar.
- **Early stopping:** neredeyse her zaman aç; maliyeti yok.
- **AdamW + weight decay:** modern varsayılan.
- **Data augmentation:** görüntü, ses ve metinde en büyük kazancı genelde bu verir.
- **Dropout:** büyük tam bağlantılı katmanlarda ve Transformer'larda; küçük veri setlerinde etkili.
- **Önceden eğitilmiş model (transfer learning):** az veride en güçlü araç ([Transfer learning](#transfer)).

## Python

```python
import math, torch, torch.nn as nn

model = nn.Sequential(nn.Linear(20, 128), nn.ReLU(), nn.Dropout(0.3),
                      nn.Linear(128, 128), nn.ReLU(), nn.Dropout(0.3),
                      nn.Linear(128, 1))

# AdamW: weight decay sadece ağırlıklara
decay = [p for n, p in model.named_parameters() if p.dim() > 1]
no_decay = [p for n, p in model.named_parameters() if p.dim() <= 1]
opt = torch.optim.AdamW([{'params': decay, 'weight_decay': 0.05},
                         {'params': no_decay, 'weight_decay': 0.0}], lr=1e-3)

# Warmup + cosine schedule
total, warm = 10_000, 500
sched = torch.optim.lr_scheduler.LambdaLR(
    opt, lambda t: min(1, (t + 1) / warm) * 0.5 * (1 + math.cos(math.pi * min(t, total) / total)))

# Early stopping döngüsü
best, wait, patience = float('inf'), 0, 10
for epoch in range(200):
    model.train()                                   # dropout açık
    for xb, yb in train_loader:
        opt.zero_grad(); loss = nn.functional.mse_loss(model(xb), yb)
        loss.backward(); opt.step(); sched.step()
    model.eval()                                    # dropout kapalı
    with torch.no_grad():
        val = sum(nn.functional.mse_loss(model(xb), yb, reduction='sum') for xb, yb in val_loader) / len(val_loader.dataset)
    if val < best:
        best, wait = val, 0
        torch.save(model.state_dict(), 'best.pt')
    else:
        wait += 1
        if wait >= patience: break
model.load_state_dict(torch.load('best.pt'))

# Görüntü augmentation (torchvision)
from torchvision import transforms as T
train_tf = T.Compose([T.RandomResizedCrop(224), T.RandomHorizontalFlip(),
                      T.ColorJitter(0.2, 0.2, 0.2), T.ToTensor()])
val_tf = T.Compose([T.Resize(256), T.CenterCrop(224), T.ToTensor()])   # augmentation yok
```

Keras'ta karşılıkları: `layers.Dropout(0.3)`, `optimizers.AdamW(weight_decay=0.05)`, `callbacks.EarlyStopping(patience=10, restore_best_weights=True)`.

## Sık yapılan hatalar

- **Tahminde `model.eval()` çağırmamak:** dropout açık kalır, tahminler her seferinde farklı ve kötü olur.
- **Augmentation'ı validation/test setine de uygulamak:** performans ölçümü bozulur.
- **Etiketi değiştiren augmentation:** 6 → 9, sol → sağ.
- **Adam ile `weight_decay` parametresini AdamW sanmak:** `torch.optim.Adam(weight_decay=...)` L2 cezasıdır, decoupled decay değildir.
- **Early stopping'de son epoch'un ağırlıklarını kullanmak:** en iyi epoch'a geri dönmeyi unutma (`restore_best_weights=True`).
- **Early stopping'e bakılan validation setinde son performansı raporlamak:** iyimser sonuç; ayrı test seti kullan.
- **Underfitting eden modele regularization eklemek:** iki eğri de yüksekse sorun ezber değil, kapasite.

## Kendini test et

<details><summary><b>1. 50.000 satır, batch size 128, 10 epoch. Toplam kaç ağırlık güncellemesi olur?</b></summary>

$\lceil 50.000 / 128 \rceil = \lceil 390{,}6 \rceil = 391$ iterasyon/epoch. 10 epoch: **3.910** güncelleme.
</details>

<details><summary><b>2. Dropout $p = 0{,}2$ ile bir nöronun çıktısı 5. Eğitimde bu nöron açık kalırsa çıktı ne olur? Tahminde?</b></summary>

Eğitimde (inverted dropout) $5 / (1 - 0{,}2) = $ **6,25**; kapatılırsa 0. Beklenen değer $0{,}8 \times 6{,}25 = 5$. Tahminde dropout kapalı, çıktı **5**.
</details>

<details><summary><b>3. $w = 1$, $\eta = 0{,}01$, $\lambda = 0{,}1$, loss gradient'i 0. 500 adım sonra $w$ kaç olur?</b></summary>

Her adımda $w \times (1 - 0{,}001) = w \times 0{,}999$. $0{,}999^{500} \approx$ **0,61**.
</details>

<details><summary><b>4. Validation loss'ları: 1,0; 0,8; 0,7; 0,72; 0,69; 0,71; 0,73; 0,75. Patience 2 ile hangi epoch'ta durulur, hangi ağırlıklar kullanılır?</b></summary>

En iyi değerler: epoch 3 (0,70), sonra epoch 5 (0,69). Epoch 4'te iyileşme yok (bekleme 1), epoch 5'te yeni en iyi (sayaç sıfırlanır). Epoch 6 ve 7'de iyileşme yok → **7. epoch'tan sonra dur**, **5. epoch'un** ağırlıklarını yükle. Patience 1 olsaydı 4. epoch'ta durup 0,69'u kaçırırdık.
</details>

<details><summary><b>5. Eğitim loss'u 0,40, validation loss'u 0,42 ve ikisi de yavaşça düşüyor. Dropout'u artırmalı mısın?</b></summary>

**Hayır.** İki eğri birbirine yakın ve ikisi de yüksek: bu overfitting değil, **underfitting** ya da eğitimin henüz bitmemesi. Dropout'u artırmak durumu kötüleştirir. Daha uzun eğit, learning rate'i kontrol et, modeli büyüt ya da regularization'ı azalt.
</details>

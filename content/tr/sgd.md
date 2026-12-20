## Neden bu konu?

Önceki konudaki gradient descent her adımda **bütün** data'ya bakıyordu. 8 ev için sorun değil. Ama 10 milyon fotoğraflı bir data set'te tek bir adım için hepsinden geçmek saatler sürer. Bu konu, gerçek hayatta modelleri eğiten üç fikri anlatıyor: **SGD/mini-batch** (data'nın bir kısmına bakarak adım atmak), **momentum** (hız biriktirmek) ve **adaptive optimizer**'lar (her parametreye kendi adım boyunu vermek, Adam gibi).

## Mini-batch: çorbayı kaşıkla tatmak

Çorbanın tuzunu anlamak için bütün tencereyi içmezsin, bir kaşık tadarsın. Kaşıktaki tat tencerenin ortalamasından biraz farklı olabilir ama yön için yeterlidir ve çok daha hızlıdır.

**Stochastic gradient descent (SGD)** aynı fikir: gerçek gradient bütün data üzerindeki ortalamadır; onun yerine rastgele seçilmiş küçük bir grubun (mini-batch) ortalamasını kullanırız:

$$w \leftarrow w - \eta \, \frac{1}{B} \sum_{i \in \text{batch}} \nabla L_i(w)$$

| Tür | Adım başına data | Karakter |
|---|---|---|
| Batch (full) gradient descent | Hepsi | Kararlı, ama her adım pahalı |
| Stochastic (B = 1) | 1 örnek | Çok ucuz, çok gürültülü |
| Mini-batch | Genelde 32-512 | Pratikteki standart: GPU'yu verimli kullanır, gürültü makul |

Data'nın tamamından bir kez geçmeye **epoch** denir. 2.000 satır ve batch size 32 ise bir epoch 63 adımdır.

<!-- fig:batch -->

> **Gerçek hayatta:** Seçim anketleri bütün seçmenlere değil, birkaç bin kişilik bir örnekleme sorulur. Örneklem 4 katına çıkınca hata payı sadece yarıya iner; 1.000 kişiden 4.000 kişiye geçmek maliyeti 4 katına çıkarır ama tahmini sadece 2 kat iyileştirir. Mini-batch'te de aynı ekonomi var: çok büyük batch'ler adım başına pahalıdır ve getirisi azalır.

Gürültünün sürpriz bir faydası da var: gürültülü adımlar modeli sığ çukurlardan ve eyerlerden sarsıp çıkarabilir. Küçük batch'lerle eğitilen modellerin genelde daha iyi **generalize** ettiği gözlenir.

## Momentum: yokuş aşağı yuvarlanan top

Düz gradient descent her adımda sadece o anki eğime bakar; bir önceki adımı hatırlamaz. Dar bir vadide bu, duvardan duvara sekip vadi boyunca çok yavaş ilerlemek demektir.

**Momentum** bir topun yuvarlanması gibi davranır: geçmiş gradient'lerin ağırlıklı bir ortalamasını (hız) taşır.

$$v \leftarrow \beta v + \nabla L(w) \qquad w \leftarrow w - \eta v$$

$\beta$ (genelde 0,9) hafızanın uzunluğudur. Sürekli aynı yöne işaret eden gradient'ler birikir ve hız artar; sağa sola değişen gradient'ler birbirini sönümler. Sonuç: vadi boyunca hızlanma, duvarlar arasında daha az sekme.

> **Gerçek hayatta:** Dolu bir market arabasını düşün. Bir kez hareket ettirdikten sonra küçük engeller onu durdurmaz, yön değiştirmesi de zaman alır. Momentum'un hem gücü hem riski budur: tümsekleri aşar ama hedefi biraz geçip geri dönebilir.

## RMSProp ve Adam: her parametreye kendi adımı

Önceki konuda gördük: bir yön dik, bir yön düzse tek bir learning rate ikisine birden uymaz. **Adaptive optimizer**'lar her parametre için gradient'in tipik büyüklüğünü takip eder ve adımı ona böler.

- **AdaGrad:** geçmiş gradient karelerini toplar. Sık güncellenen parametrelerin adımı küçülür. Sorunu: toplam hep büyüdüğü için adımlar zamanla sıfıra gider.
- **RMSProp:** toplam yerine **hareketli ortalama** kullanır, bu yüzden adımlar ölmez:

$$s \leftarrow \beta s + (1-\beta)\, g^2 \qquad w \leftarrow w - \eta \, \frac{g}{\sqrt{s} + \epsilon}$$

- **Adam** = momentum + RMSProp. Hem gradient'in ortalamasını ($m$, yön) hem karesinin ortalamasını ($s$, ölçek) takip eder, başlangıçtaki sıfır yanlılığını düzeltir (bias correction):

$$m \leftarrow \beta_1 m + (1-\beta_1) g \quad s \leftarrow \beta_2 s + (1-\beta_2) g^2 \quad w \leftarrow w - \eta \frac{\hat m}{\sqrt{\hat s} + \epsilon}$$

Varsayılan ayarlar ($\eta = 0{,}001$, $\beta_1 = 0{,}9$, $\beta_2 = 0{,}999$) çoğu problemde iyi çalışır; deep learning'in "önce bunu dene" optimizer'ı budur.

<!-- sim:optrace -->

> **Gerçek hayatta:** Dağ yürüyüşünde düz patikada uzun, kaygan kayalıkta kısa adım atarsın. Her ayağın zemini kendi hisseder. Adam her parametre için bunu yapar: gradient'i sürekli büyük ve dalgalı olan parametrede temkinli, küçük ve tutarlı olanda cesur adımlar. Bir öneri sisteminde nadir görülen ürünlerin embedding'leri seyrek gradient alır; adaptive optimizer'lar onlara, sık görülen ürünlerden daha büyük adımlar verir.

### Optimizer'ların sınav kâğıtları: klasik test fonksiyonları

Yeni bir optimizer geliştiren araştırmacılar onu önce, zorluğu bilinen birkaç "kötü niyetli" fonksiyon üzerinde dener. Her biri farklı bir tuzağı temsil eder. Yukarıdaki simulation'da **Arazi** menüsünden hepsini seçip dört optimizer'ın nasıl davrandığını görebilirsin:

| Fonksiyon | Minimum | Test ettiği tuzak |
|---|---|---|
| **Rosenbrock** (muz) $(1-x)^2 + 100(y-x^2)^2$ | (1, 1), değer 0 | Dar, kavisli, tabanı neredeyse düz vadi. Dibi bulmak kolay, tabanda ilerlemek zor. |
| **Himmelblau** $(x^2+y-11)^2 + (x+y^2-7)^2$ | 4 eşit minimum, ör. (3, 2) | Birden fazla doğru cevap: hangisine gideceğin başlangıca bağlı. |
| **Beale** | (3, 0,5), değer 0 | Köşelerde aşırı dik duvarlar, ortada düz plato. Tek bir learning rate her yere uymaz. |
| **Rastrigin** $20 + \sum (x_i^2 - 10\cos 2\pi x_i)$ | (0, 0), değer 0 | Yumurta kolisi: yüzlerce local minimum. Gradient yöntemleri en yakın çukura takılır. |
| **Ackley** | (0, 0), değer 0 | Dalgalı, neredeyse düz bir ova ve ortada tek derin kuyu. Uzaktan gradient yanıltıcı. |

Çıkan ders: **her arazide en iyi olan tek bir optimizer yok** ("no free lunch"). Dar vadilerde adaptive yöntemler, çok çukurlu yüzeylerde ise ancak çok sayıda başlangıç noktası ya da metaheuristic'ler (genetic algorithm, simulated annealing; Operations Research bölümünde) işe yarar.

> **Gerçek hayatta:** Bir otomobil üreticisi yeni bir lastiği sadece düz asfaltta değil; ıslak zemin, buz, çakıl ve dik yokuşta da dener, çünkü her zemin farklı bir zayıflığı ortaya çıkarır. Test fonksiyonları optimizer'lar için bu test pistleridir.

## Saddle point ve düzlükler

Yüksek boyutta "kötü local minimum" sanıldığı kadar yaygın değildir. Daha sık karşılaşılan engel **saddle point**'tir: bir yönde çukur, diğer yönde tepe olan, gradient'in sıfıra yakın olduğu noktalar. Milyonlarca boyutta bir noktanın her yönde çukur olması zordur, bazı yönlerde mutlaka aşağı yol vardır. Ama gradient orada çok küçük olduğu için düz SGD yavaş ilerler. Gürültü, momentum ve Adam'ın ölçekleme mekanizması bu düzlüklerden çıkmaya yardım eder. Simulation'daki "Eyer + iki çukur" arazisinde gürültüyü 0'a indirip dene.

## Learning rate schedule: park ederken yavaşla

Eğitimin başında büyük adımlar hızlı ilerletir, sonunda küçük adımlar dibe hassas yerleşmeyi sağlar. Bu yüzden learning rate genelde zamanla değiştirilir:

- **Step decay:** belirli epoch'larda η'yı 10'a böl.
- **Cosine decay:** η yumuşak bir eğriyle sıfıra iner.
- **Warmup:** ilk birkaç yüz adımda η'yı sıfırdan yavaşça artır. Transformer'larda standarttır; başlangıçtaki rastgele ağırlıklarla büyük adım atmak eğitimi bozabilir.

> **Gerçek hayatta:** Otoparka girerken gaza basmazsın: yolda hızlı gidersin, otoparka girince yavaşlarsın, park yerine girerken santim santim ilerlersin. Learning rate schedule da bunu yapar.

## Python

```python
import torch
from torch import nn

model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Linear(64, 1))
loss_fn = nn.MSELoss()

# Optimizer seçimi
opt = torch.optim.SGD(model.parameters(), lr=0.01, momentum=0.9)
opt = torch.optim.Adam(model.parameters(), lr=1e-3)      # deep learning varsayılanı
opt = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)

# Learning rate schedule
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=50)

loader = torch.utils.data.DataLoader(dataset, batch_size=64, shuffle=True)  # mini-batch
for epoch in range(50):
    for xb, yb in loader:
        opt.zero_grad()                 # önceki gradient'i sil
        loss = loss_fn(model(xb), yb)
        loss.backward()                 # backpropagation
        opt.step()                      # bir optimizer adımı
    sched.step()
```

scikit-learn'de `SGDClassifier` ve `SGDRegressor` aynı fikri linear modellere uygular; `partial_fit` ile hafızaya sığmayan data parça parça öğretilebilir.

## Sık yapılan hatalar

- **Data'yı karıştırmamak (`shuffle=False`).** Data tarihe ya da sınıfa göre sıralıysa her mini-batch yanlı bir örneklem olur ve model zikzak çizer.
- **`zero_grad()`'ı unutmak.** PyTorch gradient'leri biriktirir; her adımda sıfırlanmazsa önceki adımların gradient'leri de eklenir.
- **Batch size'ı değiştirip learning rate'i aynı bırakmak.** Batch büyüyünce gürültü azalır ve genelde daha büyük learning rate kaldırılabilir. İkisi birlikte ayarlanmalı.
- **Adam'ı her zaman en iyi sanmak.** Adam hızlı başlar ama bazı görüntü problemlerinde iyi ayarlanmış SGD + momentum daha iyi generalize eder. Weight decay için Adam yerine AdamW kullan.
- **Validation loss'a bakmadan epoch sayısını artırmak.** Training loss düşmeye devam ederken validation loss artabilir: overfitting. Early stopping kullan.

## Kendini test et

<details><summary><b>1. 50.000 satırlık bir data set'te batch size 100 ile 10 epoch eğitim kaç optimizer adımıdır?</b></summary>

Bir epoch 50.000 / 100 = 500 adım; 10 epoch 5.000 adım.
</details>

<details><summary><b>2. Batch size'ı 16'dan 256'ya çıkarırsan gradient tahminindeki gürültü (standart sapma) yaklaşık ne olur?</b></summary>

Batch 16 katına çıktı; gürültü √16 = 4 kat azalır.
</details>

<details><summary><b>3. Momentum'lu bir optimizer'da β = 0,9 ve gradient sürekli aynı (g). Uzun vadede hız v ne olur?</b></summary>

$v = 0{,}9v + g$ dengesinde $v = g / (1 - 0{,}9) = 10g$. Momentum, tutarlı bir yönde efektif adımı yaklaşık 10 katına çıkarır.
</details>

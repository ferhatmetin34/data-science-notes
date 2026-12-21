## Neden bu konu?

Önceki konuda gradient'in en dik yokuş yukarı yönü gösterdiğini gördük. **Gradient descent** bu bilgiyi kullanan en basit fikir: loss'u küçültmek istiyorsan, her adımda gradient'in tersine biraz yürü. Linear regression'dan GPT'ye kadar neredeyse her model bu fikrin bir versiyonuyla eğitilir.

## Sisli dağdan iniş

Sisli bir dağdasın ve vadiye inmek istiyorsun. Etrafı göremiyorsun; sadece ayağının altındaki zeminin hangi yöne eğimli olduğunu hissedebiliyorsun. Akıllıca strateji: en dik inen yöne küçük bir adım at, dur, tekrar hisset, tekrar adım at.

Matematikteki karşılığı tek satır:

$$w \leftarrow w - \eta \, \nabla L(w)$$

- $w$: modelin parametreleri (dağdaki konumun).
- $\nabla L(w)$: loss'un gradient'i (ayağının altındaki eğim).
- $\eta$ (eta): **learning rate**, adımının boyu.

Eğim dik olduğunda adım büyük, düzleştikçe küçük olur, çünkü adım eğimle orantılı. Dibe yaklaştıkça yavaşlarsın; bu iyi bir şey.

## Learning rate: en önemli ayar

<!-- sim:gd1 -->

Simulation'dan çıkan dersler:

- **Çok küçük η:** doğru yöne gidiyorsun ama sonsuza kadar sürüyor.
- **İyi η:** birkaç adımda dibe.
- **Büyük η:** çukurun iki yanı arasında zikzak. Sonunda iniyor ama boşa adım harcıyor.
- **Çok büyük η:** her adım bir öncekinden daha yükseğe fırlatıyor; loss patlıyor (**divergence**). Bir modelin loss'u eğitim sırasında `nan` oluyorsa ilk şüpheli budur.
- **Non-convex loss:** nereden başladığın hangi çukura düşeceğini belirler. Gradient descent sadece "yakındaki" çukuru (**local minimum**) bulur, en derinini (**global minimum**) bulacağının garantisi yok.

> **Gerçek hayatta:** Duş suyunun sıcaklığını ayarlamayı düşün. Musluğu her seferinde azıcık çevirirsen doğru sıcaklığa ulaşman uzun sürer. Çok sert çevirirsen bir buz gibi, bir haşlayıcı arasında gidip gelirsin; bu, büyük learning rate'in zikzağıdır. İyi bir ayar, "çok soğuksa çok, biraz soğuksa biraz" çevirmektir: adımın, hatanın büyüklüğüyle orantılı. Gradient descent tam olarak bunu yapar.

## Bir model nasıl "öğrenir"?

Gradient descent soyut bir dağda değil, gerçek bir modelin parametreleri üzerinde yürür. Basit bir örnek: m²'den ev fiyatı tahmini. Model $\hat{y} = b_0 + b_1 x$, loss da hataların karelerinin ortalaması (MSE):

$$L(b_0, b_1) = \frac{1}{n} \sum_{i=1}^{n} (b_0 + b_1 x_i - y_i)^2$$

Gradient'i chain rule ile çıkar:

$$\frac{\partial L}{\partial b_0} = \frac{2}{n} \sum (\hat{y}_i - y_i) \qquad \frac{\partial L}{\partial b_1} = \frac{2}{n} \sum (\hat{y}_i - y_i)\, x_i$$

Okuması kolay: tahminler ortalamada yüksekse ($\hat{y} > y$) $b_0$'ı azalt; büyük evlerde fazla tahmin ediyorsan eğimi ($b_1$) azalt.

<!-- fig:fitline -->

> **Gerçek hayatta:** Bir okçu düşün. Her atıştan sonra okun hedefin ne kadar sağına ya da üstüne gittiğine bakar ve nişanını o hatayla orantılı biraz düzeltir. Kimse ona doğru açıyı söylemez; her atış bir gradient adımıdır. Bir öneri sisteminin, bir spam filtresinin ya da bir dil modelinin "öğrenmesi" de milyonlarca kez tekrarlanan bu küçük düzeltmelerden ibarettir.

## Feature scaling: kaseyi yuvarlak yapmak

Feature'ların ölçekleri çok farklıysa (biri m² ile yüzlerce, biri oda sayısı ile birkaç birim) loss yüzeyi basık bir ellipse olur. Güvenli learning rate dik yöne göre seçilmek zorunda; bu da düz yönde adımların çok küçük kalması demek.

<!-- sim:gd2 -->

Çözüm, eğitimden önce feature'ları aynı ölçeğe getirmek: **standardization** ($\frac{x - \bar{x}}{s}$) ya da **min-max scaling**. Kase yuvarlaklaşır, gradient doğrudan merkeze bakar. Basit bir ön işlem, eğitimi onlarca kat hızlandırabilir. Yukarıdaki ev fiyatı örneğinde m²'yi standardize etmemizin sebebi de buydu.

Teknik adıyla bu basıklığın ölçüsü **condition number**: Hessian'ın en büyük eigenvalue'sunun en küçüğüne oranı. Simulation'daki "ölçek farkı" tam olarak bu sayı. Eigenvalue'lar ne kadar farklıysa iniş o kadar zordur.

> **Gerçek hayatta:** Bir ürün tablosunda fiyat TL ile (binler), ağırlık kg ile (ondalıklar) ölçülüyorsa model, fiyattaki 1 TL'lik değişimle ağırlıktaki 1 kg'lık değişimi aynı adım boyuyla düzeltmeye çalışır. Bu, yaya ile otomobili aynı hız limitine tabi tutmaya benzer. Standardization ikisini de "kendi tipik değişiminin kaç katı" birimine çevirir.

## Ne zaman durmalı?

Gradient descent kendi kendine durmaz; bir kural koymak gerekir:

- Gradient'in boyu çok küçüldüğünde ($\lVert \nabla L \rVert < \varepsilon$): dibe geldik.
- Loss adımdan adıma neredeyse değişmediğinde.
- Belirli bir adım (epoch) sayısında.
- Validation loss artmaya başladığında (**early stopping**). Model training data'yı ezberlemeye başlamıştır; bunu overfitting konusunda göreceğiz.

### Steepest descent ve line search

Sabit bir η seçmek yerine, her adımda gradient yönünde "en iyi" adım boyunu arayabilirsin: o doğru üzerinde loss'u en küçük yapan $\eta$'yı bul, oraya git. Buna **steepest descent with line search** denir. Kesin line search her adımda ayrı bir küçük optimization problemi çözmek demektir ve pahalıdır; pratikte "yeterince azaldı mı?" diye bakan yaklaşık kurallar (Armijo backtracking: büyük bir adımla başla, loss yeterince düşmezse adımı yarıya indir) kullanılır. scipy'deki pek çok optimizer içeride böyle çalışır. İlginç bir yan etki: kesin line search'te ardışık adımlar birbirine diktir, bu yüzden basık bir kasede yine zikzak çizer.

## Python

```python
import numpy as np

# Ev verisi: m² ve fiyat (milyon TL)
m2 = np.array([60, 75, 90, 110, 130, 150, 85, 120.])
y  = np.array([2.1, 2.6, 3.0, 3.9, 4.3, 5.2, 3.1, 4.0])
x  = (m2 - m2.mean()) / m2.std()          # feature scaling

b0, b1, lr = 0.0, 0.0, 0.1
for epoch in range(200):
    yhat = b0 + b1 * x
    r = yhat - y                          # residual
    g0, g1 = 2 * r.mean(), 2 * (r * x).mean()   # gradient
    b0, b1 = b0 - lr * g0, b1 - lr * g1
    if np.hypot(g0, g1) < 1e-6:           # durma kuralı
        break

print(b0, b1, ((b0 + b1 * x - y) ** 2).mean())

# Aynı sonuç, kapalı formdan (kontrol için)
print(np.polyfit(x, y, 1))                # [b1, b0]

# scikit-learn: gradient descent tabanlı regression
from sklearn.linear_model import SGDRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
model = make_pipeline(StandardScaler(), SGDRegressor(learning_rate='constant', eta0=0.01))
model.fit(m2.reshape(-1, 1), y)
```

## Sık yapılan hatalar

- **Feature'ları ölçeklemeden eğitmek.** Gradient tabanlı her model (linear/logistic regression, SVM, neural network) ölçeğe duyarlıdır. Ağaç tabanlı modeller değildir.
- **Learning rate'i tek bir değerle denemek.** Logaritmik bir aralıkta dene: 0,001, 0,01, 0,1, 1. Loss'un adım adım grafiğini çiz; zikzak ya da patlama hemen görünür.
- **Loss'un grafiğine bakmamak.** Düz bir çizgi (öğrenmiyor), dalgalı bir çizgi (η büyük) ve `nan` (diverge) üç farklı hastalığın belirtisi.
- **Local minimum'dan gereğinden fazla korkmak.** Yüksek boyutlu neural network'lerde asıl engel genellikle local minimum değil, düz bölgeler ve saddle point'lerdir; momentum ve Adam bunun için var (sonraki konu).
- **Kapalı formu olan bir problemde gradient descent'e ısrar etmek.** Küçük bir linear regression için `np.linalg.lstsq` tek adımda kesin cevabı verir. Gradient descent, data büyüdüğünde ya da kapalı form olmadığında parlar.

## Kendini test et

<details><summary><b>1. L(w) = (w − 3)² için w = 0'dan η = 0,1 ile bir adım atarsan yeni w ne olur?</b></summary>

$L'(w) = 2(w - 3)$, $L'(0) = -6$. Yeni $w = 0 - 0{,}1 \cdot (-6) = 0{,}6$. Doğru yöne, 3'e doğru ilerledi.
</details>

<details><summary><b>2. Aynı loss için hangi η değerinden sonra gradient descent diverge eder?</b></summary>

Güncelleme $w - 3 \leftarrow (1 - 2\eta)(w - 3)$. Hata her adımda $|1 - 2\eta|$ ile çarpılıyor. Bu 1'den büyükse hata büyür: $\eta > 1$. $0{,}5 < \eta < 1$ arasında işaret değiştirerek küçülür (zikzak), $\eta = 0{,}5$'te tek adımda dibe iner.
</details>

<details><summary><b>3. Eğitim loss'u ilk birkaç adımda düşüyor, sonra büyük dalgalanmalarla yükselip `nan` oluyor. İlk ne denersin?</b></summary>

Learning rate'i düşürmek (örneğin 10 kat). Ardından feature'ların ölçeklenmiş olduğunu kontrol etmek. Neural network'lerde gradient clipping de bir seçenek.
</details>

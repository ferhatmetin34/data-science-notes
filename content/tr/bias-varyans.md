## Bu konu neden var?

Bir modelin yeni veride yaptığı hatanın iki ayrı kaynağı vardır ve bunlar birbirine zıt yönde hareket eder:

- **Bias (yanlılık):** model gerçek ilişkiyi temsil edemeyecek kadar **basit**. Ne kadar veri verirsen ver, hep aynı yerde aynı şekilde yanılır. Bir doğruyla dalgalı bir eğriyi anlatmaya çalışmak gibi.
- **Variance (varyans):** model eğitim verisindeki **tesadüflere** aşırı duyarlı. Biraz farklı bir eğitim seti verseydin bambaşka bir model öğrenirdi. Gürültüyü ezberler.

Modeli karmaşıklaştırdıkça bias düşer ama variance artar; sadeleştirdikçe tersi olur. İyi model ikisinin toplamını en küçük yapan **dengededir**. Bu denge, model seçimindeki hemen her kararın arkasındadır: ağaç derinliği, polinom derecesi, regularization gücü, kNN'deki k, sinir ağının boyutu.

> **Gerçek hayatta:** bir hava durumu uygulaması her gün için "yılın bu gününün 30 yıllık ortalaması" sıcaklığını tahmin etsin. Tahminleri istikrarlıdır ama soğuk bir hava dalgasını asla göremez: yüksek bias. Başka bir uygulama sadece dünkü sıcaklığı, dünkü rüzgârı, dünkü nemi ve 40 başka değişkeni geçen ayın verisiyle eşleştirsin; geçen ay için mükemmel, bu ay için tutarsız tahminler verir: yüksek variance. İyi bir tahmin modeli mevsimselliği ve güncel durumu birlikte, ölçülü bir esneklikle kullanır.

## Dart tahtası

| | Düşük variance | Yüksek variance |
|---|---|---|
| **Düşük bias** | Atışlar merkezde ve birbirine yakın: hedef | Atışlar merkezin etrafında ama dağınık |
| **Yüksek bias** | Atışlar birbirine yakın ama merkezden uzakta | Hem dağınık hem merkezden uzak |

Buradaki her "atış", modelin **farklı bir eğitim setiyle** eğitildiğinde aynı nokta için yaptığı tahmindir. Bias ve variance tek bir modelin değil, **bir öğrenme yönteminin** özelliğidir: "bu yöntemi bu büyüklükte veriyle tekrar tekrar eğitsem ne olur?"

## Ayrışım

Kare hata için beklenen test hatası üç parçaya ayrılır:

$$E\big[(y-\hat{f}(x))^2\big] = \text{Bias}^2+\text{Varyans}+\sigma^2_{\varepsilon}$$

![Bias ve varyans](gorseller/07_bias_varyans.png)

- $\text{Bias} = E[\hat f(x)] - f(x)$: ortalama tahminin gerçekten uzaklığı.
- $\text{Varyans} = E\big[(\hat f(x) - E[\hat f(x)])^2\big]$: tahminlerin kendi ortalaması etrafındaki saçılması.
- $\sigma^2_\varepsilon$: verideki gürültü. Son terim gürültüdür, hiçbir model azaltamaz.

**Çözümlü örnek:** bir $x$ noktasında gerçek değer $f(x) = 10$, gürültü varyansı $\sigma^2 = 1$. Üç yöntemi 5 farklı eğitim setiyle eğittik; bu noktadaki tahminleri:

| Yöntem | 5 tahmin | Ortalama | Bias² | Variance | Beklenen hata |
|---|---|---|---|---|---|
| **A (basit)** | 7; 7,5; 6,5; 7; 7 | 7 | $(7 - 10)^2 = 9$ | 0,1 | $9 + 0{,}1 + 1 = $ **10,1** |
| **B (çok esnek)** | 6; 14; 9; 13; 8 | 10 | 0 | 9,2 | $0 + 9{,}2 + 1 = $ **10,2** |
| **C (orta)** | 9; 11; 9,5; 10,5; 9 | 9,8 | 0,04 | 0,66 | $0{,}04 + 0{,}66 + 1 = $ **1,70** |

A istikrarlı ama hep yanlış yerde; B ortalamada doğru ama her seferinde farklı. İkisinin hatası neredeyse aynı (10,1 ve 10,2), oysa sebepleri tamamen zıt. C ikisini de küçük tutuyor. (B'nin variance'ı: ortalamadan sapmalar −4, 4, −1, 3, −2; kareleri toplamı 46, bölü 5 = 9,2.)

<!-- sim -->

## Model karmaşıklığı ve U eğrisi

Simülasyondaki deneyin sayıları ($y = \sin(3x)$, σ = 0,3, $n = 20$, 300 tekrar):

| Polinom derecesi | Bias² | Variance | Test hatası | Eğitim hatası |
|---|---|---|---|---|
| 1 | 0,174 | 0,020 | 0,284 | 0,276 |
| 3 | 0,004 | 0,016 | **0,110** | 0,075 |
| 5 | 0,000 | 0,030 | 0,120 | 0,063 |
| 9 | 0,000 | 0,064 | 0,154 | 0,052 |
| 12 | 0,000 | 0,116 | 0,206 | 0,048 |

- Eğitim hatası derece arttıkça **hep düşer**; 9. dereceden sonra gürültünün kendisinin ($\sigma^2 = 0{,}09$) bile altına iner: ezber.
- Test hatası **U** şeklindedir: önce bias düştüğü için azalır, sonra variance arttığı için yükselir. En iyi nokta 3. derece civarı.

Bu yüzden model, eğitim hatasına bakılarak seçilmez; görmediği veride ölçülür ([Cross-validation](#capraz-dogrulama)).

## Teşhis: eğitim ve doğrulama hatası

| | Train hatası | Validasyon hatası | Ne yapmalı |
|---|---|---|---|
| **Underfit** (yüksek bias) | Yüksek | Yüksek | Daha karmaşık model, yeni değişken. Daha çok veri **işe yaramaz** |
| **Overfit** (yüksek varyans) | Düşük | Yüksek | Daha çok veri, regularization, sadeleştirme, early stopping |
| **İyi** | Düşük | Biraz yüksek | – |

Train kötü, test iyiyse: şans, çok küçük test seti veya leakage araştır ([Leakage](#leakage)).

## Learning curve: daha çok veri işe yarar mı?

Eğitim seti büyüdükçe eğitim ve test hatasının nasıl değiştiğine bakmak, "veri toplamaya değer mi?" sorusunu cevaplar.

| $n$ | 15 | 30 | 100 | 300 |
|---|---|---|---|---|
| **Derece 1** (yüksek bias): eğitim / test | 0,27 / 0,31 | 0,27 / 0,26 | 0,26 / 0,23 | 0,26 / 0,22 |
| **Derece 9** (yüksek variance): eğitim / test | 0,04 / 0,28 | 0,06 / 0,12 | 0,08 / 0,10 | 0,09 / 0,09 |

- **Yüksek bias:** iki eğri hızla birbirine yaklaşır ve **yüksek bir seviyede** takılır (0,22). 300 örnek de 3.000 örnek de aynı: veri değil, model değişmeli.
- **Yüksek variance:** başta büyük bir **açıklık** var (0,04'e karşı 0,28); veri arttıkça açıklık kapanır ve test hatası gürültü tabanına (0,09) iner. Burada veri toplamak çok işe yarar.

## Dengeyi ayarlayan düğmeler

| Model | Karmaşıklığı artıran düğme (bias ↓, variance ↑) |
|---|---|
| Polinom / doğrusal model | Derece, değişken sayısı; regularization $\lambda$'yı **azaltmak** ([Regularization](#regularization)) |
| Karar ağacı | Derinlik, yaprak başına minimum örneği azaltmak ([Karar ağaçları](#karar-agaci)) |
| kNN | **k'yı küçültmek**: $k = 1$ her eğitim noktasını ezberler (eğitim hatası 0), $k = n$ herkese aynı ortalamayı söyler ([kNN](#knn)) |
| Sinir ağı | Katman/nöron sayısı, epoch sayısı; dropout ve weight decay'i azaltmak ([Eğitim ve regularization](#egitim)) |

**Ensemble'lar** iki tarafa ayrı ayrı saldırır:
- **Bagging / random forest** çok sayıda yüksek variance'lı derin ağacın ortalamasını alarak **variance'ı** düşürür ([Bagging](#bagging)).
- **Boosting** çok sayıda yüksek bias'lı sığ ağacı sırayla ekleyerek **bias'ı** düşürür ([Boosting](#boosting)).

## Modern bir not: double descent

Klasik U eğrisi, parametre sayısı veri sayısına yaklaşana kadar geçerlidir. Çok büyük sinir ağlarında parametre sayısı veri sayısını büyük farkla aştığında test hatasının **yeniden düştüğü** görülmüştür (**double descent**): model eğitim verisini tam ezberleyebildiği hâlde iyi genelleşir. Sebebi, optimizasyonun (SGD) ve örtük regularization'ın sonsuz sayıdaki "ezberleyen" çözüm arasından en pürüzsüz olanı seçmesidir. Bu, bias-variance düşüncesini geçersiz kılmaz; "karmaşıklığı" sadece parametre sayısıyla ölçmenin yetmediğini gösterir.

## Python

```python
import numpy as np
from sklearn.preprocessing import PolynomialFeatures
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import learning_curve, validation_curve

rng = np.random.default_rng(0)
X = rng.uniform(-1, 1, (200, 1)); y = np.sin(3 * X[:, 0]) + 0.3 * rng.standard_normal(200)
model = make_pipeline(PolynomialFeatures(), LinearRegression())

# Karmaşıklık eğrisi (U eğrisi)
deg = np.arange(1, 13)
tr, va = validation_curve(model, X, y, param_name='polynomialfeatures__degree', param_range=deg,
                          cv=5, scoring='neg_mean_squared_error')
for d, a, b in zip(deg, -tr.mean(1), -va.mean(1)): print(d, round(a, 3), round(b, 3))

# Learning curve
model.set_params(polynomialfeatures__degree=9)
sizes, tr, va = learning_curve(model, X, y, train_sizes=[15, 30, 60, 120, 160], cv=5,
                               scoring='neg_mean_squared_error')

# Bias ve variance'ı doğrudan ölçmek: aynı yöntem, 300 farklı veri seti
xs = np.linspace(-0.9, 0.9, 91).reshape(-1, 1); preds = []
for _ in range(300):
    Xi = rng.uniform(-1, 1, (20, 1)); yi = np.sin(3 * Xi[:, 0]) + 0.3 * rng.standard_normal(20)
    preds.append(make_pipeline(PolynomialFeatures(3), LinearRegression()).fit(Xi, yi).predict(xs))
preds = np.array(preds)
bias2 = ((preds.mean(0) - np.sin(3 * xs[:, 0])) ** 2).mean(); var = preds.var(0).mean()
```

## Sık yapılan hatalar

- **Modeli eğitim hatasına göre seçmek:** en karmaşık model hep kazanır.
- **Underfit eden modele daha çok veri toplamak:** bias veriyle düzelmez.
- **Overfit eden modeli hemen değiştirmek:** önce regularization, sadeleştirme ve daha çok veri dene.
- **Tek bir train/test bölmesiyle karar vermek:** küçük veride sonuç şansa çok bağlı; cross-validation kullan.
- **Gürültü tabanını unutmak:** test hatası $\sigma^2$'nin altına inemez; "neden hâlâ hata var?" sorusunun cevabı bazen sadece gürültüdür.

## Kendini test et

<details><summary><b>1. Bir noktada gerçek değer 5. Bir yöntemin 4 eğitim setindeki tahminleri 6, 6, 7, 5. Bias², variance ve σ² = 0,5 ise beklenen hata nedir?</b></summary>

Ortalama 6, bias $6 - 5 = 1$, bias² **1**. Sapmalar 0, 0, 1, −1; variance $(0 + 0 + 1 + 1)/4 = $ **0,5**. Beklenen hata $1 + 0{,}5 + 0{,}5 = $ **2**.
</details>

<details><summary><b>2. Eğitim hatası %2, doğrulama hatası %15. Ne var, ne yaparsın?</b></summary>

Büyük açıklık: **yüksek variance (overfitting)**. Regularization ekle (ya da artır), modeli sadeleştir (daha sığ ağaç, daha az değişken), early stopping kullan, mümkünse daha çok veri topla.
</details>

<details><summary><b>3. Eğitim hatası %14, doğrulama hatası %15, iş hedefi %5. Daha çok veri toplamalı mısın?</b></summary>

**Hayır.** İki hata birbirine yakın ve ikisi de hedefin çok üstünde: **yüksek bias (underfitting)**. Daha çok veri açıklığı kapatır ama burada kapatılacak açıklık yok. Daha esnek bir model, daha iyi değişkenler ya da daha az regularization gerekir.
</details>

<details><summary><b>4. kNN'de k = 1 ve k = 200 (n = 1.000) modellerinin bias ve variance'ını karşılaştır.</b></summary>

$k = 1$: her noktanın tahmini tek bir komşuya bağlı; eğitim hatası 0, gürültüye çok duyarlı: **düşük bias, yüksek variance**. $k = 200$: verinin beşte birinin ortalaması; çok pürüzsüz, yerel desenleri kaçırır: **yüksek bias, düşük variance**.
</details>

<details><summary><b>5. Random forest neden tek bir derin karar ağacından genelde daha iyidir?</b></summary>

Tek bir derin ağacın bias'ı düşük ama variance'ı yüksektir. Random forest farklı bootstrap örnekleri ve rastgele değişken alt kümeleriyle eğitilmiş yüzlerce ağacın ortalamasını alır. Ortalama almak bias'ı neredeyse değiştirmez ama ağaçlar birbirinden ne kadar bağımsızsa **variance'ı o kadar düşürür**.
</details>

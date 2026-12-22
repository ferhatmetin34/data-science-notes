## Bu konu neden var?

[ML'in büyük haritası](#ml-haritasi) sayfasında ML'in ailelerini sezgisel olarak tanıdık: supervised, unsupervised, reinforcement. Bu sayfa aynı haritaya bir mühendisin gözüyle bakıyor. Neredeyse her ML yöntemi üç parçadan oluşur:

1. **Model ailesi (hypothesis class) $\mathcal H$:** aranacak fonksiyonların kümesi. Bütün doğrular, en fazla 5 derinlikli bütün ağaçlar, belirli bir mimarideki bütün sinir ağları.
2. **Loss fonksiyonu $L$:** bir tahminin ne kadar kötü olduğunu ölçen sayı.
3. **Optimizasyon:** ailenin içinden loss'u en küçük yapanı bulan yöntem ([Gradient descent](#optimizasyon)).

Paradigmalar (supervised, unsupervised, ...) bu üç parçaya **hangi verinin** girdiğini ve **neyin** loss sayıldığını değiştirir. Bu çerçeveyi bir kez görünce, yeni bir yöntemle karşılaştığında soracağın sorular hep aynı olur: "Model ailesi ne? Loss ne? Nasıl optimize ediliyor?"

> **Gerçek hayatta:** bir teslimat şirketi "paket kaç dakikada gelir?" modelini MSE ile eğitirse model ortalama süreyi tahmin eder. Müşteriye "en geç şu saatte" diye söz verilecekse bu yanlış hedeftir: geç kalmak erken gelmekten çok daha pahalıdır. Aynı veri ve aynı model ailesiyle loss'u 90'ıncı yüzdelik için quantile loss yapmak, modeli "10 paketten 9'u bu süreden önce gelir" diye tahmin etmeye çevirir. Loss seçimi bir iş kararıdır.

## Öğrenme paradigmaları: hangi veri, hangi hedef?

| Paradigma | Elindeki veri | Ne öğrenilir? | Tipik loss / hedef | Örnek |
|---|---|---|---|---|
| **Supervised** | $(x, y)$ çiftleri | $x \to y$ fonksiyonu | Tahmin hatası (MSE, log-loss) | Kredi temerrüdü tahmini |
| **Unsupervised** | Sadece $x$ | Verinin yapısı | Küme içi uzaklık, yeniden kurma hatası, likelihood | Müşteri segmentasyonu, PCA |
| **Semi-supervised** | Az $(x, y)$ + çok $x$ | $x \to y$, etiketsiz veriden de faydalanarak | Supervised loss + tutarlılık cezası | 500 etiketli + 50.000 etiketsiz görüntü |
| **Self-supervised** | Sadece $x$; etiket veriden üretilir | Genel amaçlı temsiller | Gizlenen parçayı tahmin et | Sonraki kelimeyi tahmin (GPT), gizlenen kelime (BERT) |
| **Reinforcement** | Durum, aksiyon, ödül | Bir politika (hangi durumda ne yapılır) | Beklenen toplam ödülü maksimize et | Oyun oynamak, robot kontrolü |
| **Online / bandit** | Veri akış hâlinde gelir, karar her adımda | Zaman içinde iyileşen kararlar | Regret | Reklam seçimi ([Bandit](#bandit)) |

İki tamamlayıcı ayrım:

- **Discriminative vs generative:** discriminative modeller doğrudan $P(y \mid x)$'i öğrenir (logistic regression, gradient boosting). Generative modeller verinin kendisinin nasıl oluştuğunu, $P(x, y)$ ya da $P(x)$'i öğrenir (Naive Bayes, dil modelleri, diffusion). Generative model yeni örnek üretebilir; discriminative model sınıflandırmada genelde daha az veriyle daha iyidir.
- **Active learning:** model hangi örneklerin etiketlenmesi gerektiğini kendisi seçer (en emin olmadığı örnekler). Etiketlemenin pahalı olduğu yerlerde (tıbbi görüntü, hukuki metin) etiket bütçesini en verimli kullanmanın yolu.

## Risk ve empirical risk minimization (ERM)

Supervised öğrenmenin hedefini tek bir cümleyle yazabiliriz: gelecekte göreceğimiz verilerde ortalama loss'u, yani **gerçek riski**, en küçük yapan modeli bul.

$$R(h) = \mathbb{E}_{(x, y) \sim P}\big[L(y, h(x))\big]$$

- $h$: model (girdi $x$'ten tahmin $h(x)$ üreten fonksiyon); $y$: gerçek değer.
- $L(y, h(x))$: loss, tek bir tahminin ne kadar yanlış olduğu.
- $P$: verinin geldiği gerçek dağılım; $\mathbb{E}$: bu dağılım üzerinden ortalama. $R(h)$: modelin yeni verideki ortalama loss'u.

Ama $P$'yi bilmiyoruz; elimizde sadece $n$ eğitim örneği var. O yüzden gerçek riskin yerine eğitim verisindeki ortalamayı, yani **empirical risk**'i küçültürüz:

$$\hat R(h) = \frac{1}{n}\sum_{i=1}^n L\big(y_i, h(x_i)\big), \qquad \hat h = \arg\min_{h \in \mathcal H} \hat R(h)$$

- $n$: eğitim örneği sayısı; $(x_i, y_i)$: $i$'inci örnek; $\hat R(h)$: eğitim verisindeki ortalama loss.
- $\mathcal H$: denenebilecek modellerin ailesi (ör. bütün doğrular); $\hat h$: bu aile içinde $\hat R$'yi en küçük yapan model.

Buna **empirical risk minimization (ERM)** denir. Linear regression, logistic regression, sinir ağları: hepsi ERM'nin örnekleri.

**Çözümlü örnek:** ev büyüklüğü (m²) ve fiyatı (yüz bin TL):

| $x$ | 50 | 60 | 70 | 80 | 90 |
|---|---|---|---|---|---|
| $y$ | 100 | 120 | 130 | 160 | 170 |

Model ailesi: doğrular $h(x) = wx + b$. Loss: kare hata. Üç aday:

| Aday | Tahminler | Hatalar | Empirical risk (MSE) |
|---|---|---|---|
| $h_1 = 2x$ | 100, 120, 140, 160, 180 | 0, 0, −10, 0, −10 | $(100 + 100)/5 = $ **40** |
| $h_2 = 1{,}8x + 12$ | 102, 120, 138, 156, 174 | −2, 0, −8, 4, −4 | $(4 + 0 + 64 + 16 + 16)/5 = $ **20** |
| $h^* = 1{,}8x + 10$ | 100, 118, 136, 154, 172 | 0, 2, −6, 6, −2 | **16** (ailenin en iyisi) |

ERM, ailedeki bütün doğrular arasından riski en küçük olanı ($h^*$) seçer; linear regression'ın OLS çözümü tam olarak budur ([Doğrusal regresyon](#dogrusal-regresyon)).

**ERM'nin büyük sorusu:** eğitim verisinde riski küçük olan model, gerçek riskte de küçük mü? Değilse fark **generalization gap**'tir: $R(\hat h) - \hat R(\hat h)$. Model ailesi çok zenginse (her noktadan geçen polinomlar) empirical risk sıfıra iner ama gerçek risk büyüyebilir: overfitting ([Bias-varyans](#bias-varyans)). Bu farkın ne zaman küçük olduğunu [öğrenme teorisi](#ogrenme-teorisi) inceler. Pratikte iki çare:

- **Regularized ERM:** $\hat R(h) + \lambda \cdot \text{karmaşıklık}(h)$. Ridge, Lasso, weight decay ([Regularization](#regularization)).
- **Doğrulama:** gerçek riski görmediğimiz veride tahmin etmek ([Cross-validation](#capraz-dogrulama)).

<!-- sim -->

## Loss fonksiyonu neyi tahmin ettiğini belirler

Belirli bir $x$ için $Y$'nin dağılımı olsun. Hangi tek sayıyı tahmin edersek beklenen loss en küçük olur? Cevap loss'a göre değişir:

| Loss | En iyi tahmin (Bayes-optimal) | Anlamı |
|---|---|---|
| Kare hata $(y - \hat y)^2$ | $\mathbb{E}[Y \mid x]$, **ortalama** | Ortalama teslimat süresi |
| Mutlak hata $\lvert y - \hat y\rvert$ | **Median** | "Paketlerin yarısı bundan önce gelir" |
| Quantile (pinball) loss, $\tau$ | **$\tau$ yüzdeliği** | "Paketlerin %90'ı bundan önce gelir" |
| 0-1 loss (sınıflandırma) | **En olası sınıf** | "Spam mı değil mi" |
| Log-loss (cross-entropy) | **Gerçek olasılık** $P(Y = 1 \mid x)$ | "%12 ihtimalle temerrüde düşer" |

**Örnek:** belirli bir semtte teslimat süresi %60 ihtimalle 10 dakika, %25 ihtimalle 20 dakika, %15 ihtimalle 100 dakika (trafik sıkışıklığı). MSE ile eğitilen model ortalamayı, $0{,}6 \cdot 10 + 0{,}25 \cdot 20 + 0{,}15 \cdot 100 = $ **26 dakika**yı tahmin eder: bu süre neredeyse hiçbir teslimatın gerçekten sürdüğü bir süre değil. MAE ile eğitilen model median'ı, **10 dakika**yı tahmin eder. %90 quantile loss ise **100 dakika**ya yakın bir değer verir: "en kötü senaryoya hazırlıklı ol". Hangisi doğru? Soruya bağlı. Kurye planlaması için ortalama, müşteriye söz vermek için yüksek bir yüzdelik ([Quantile regression](#quantile-conformal)).

## Surrogate loss: optimize edilebilen vekil

Sınıflandırmada asıl derdimiz hata sayısıdır: **0-1 loss**. Ama 0-1 loss basamaklıdır; türevi neredeyse her yerde 0'dır, gradient descent onunla hiçbir yere gidemez. Bu yüzden yerine düzgün, dışbükey bir **vekil (surrogate)** kullanılır.

Bir modelin skoru $f(x)$ ve gerçek sınıf $y \in \{-1, +1\}$ olsun. **Margin** $m = y \cdot f(x)$: pozitifse doğru taraf, büyükse emin ve doğru.

| Margin $m$ | −1 (emin ve yanlış) | 0 (kararsız) | 0,5 | 1 | 2 (emin ve doğru) |
|---|---|---|---|---|---|
| 0-1 loss | 1 | 1 | 0 | 0 | 0 |
| Logistic loss $\ln(1 + e^{-m})$ | 1,313 | 0,693 | 0,474 | 0,313 | 0,127 |
| Hinge loss $\max(0, 1 - m)$ | 2 | 1 | 0,5 | 0 | 0 |

- **Logistic loss** (logistic regression, sinir ağları): asla tam sıfır olmaz; doğru tarafta olsa bile marjı büyütmeye devam eder. Olasılık tahmini verir.
- **Hinge loss** (SVM): marj 1'i geçince sıfır; sınıra yakın ya da yanlış taraftaki örneklerle ilgilenir. Olasılık vermez.

İkisi de 0-1 loss'un üstünde kalır, dışbükeydir ve küçültüldüklerinde 0-1 hatayı da küçültürler. Deep learning'deki loss'ların ayrıntısı: [Activation ve loss](#aktivasyon-loss).

## Unsupervised ve self-supervised'da "loss" ne?

Etiket yoksa da bir hedef vardır; sadece veriden kurulur:

- **k-means:** her noktanın kendi küme merkezine uzaklığının karesi toplamı (inertia) ([Kümeleme](#kmeans)).
- **PCA / autoencoder:** veriyi sıkıştırıp geri kurmanın hatası ([Autoencoder](#autoencoder)).
- **Yoğunluk tahmini (Gaussian mixture, dil modelleri):** verinin negative log-likelihood'u.
- **Self-supervised:** gizlenen kelimenin, bir sonraki token'ın ya da görüntünün kırpılan parçasının cross-entropy'si.

Reinforcement learning'de ise hedef bir loss değil, maksimize edilen **beklenen toplam ödül**dür; ama pratikte o da bir loss'a çevrilip gradient'le optimize edilir ([Reinforcement learning](#rl)).

## Python

```python
import numpy as np
from sklearn.linear_model import LinearRegression, HuberRegressor, QuantileRegressor

x = np.array([50, 60, 70, 80, 90]).reshape(-1, 1); y = np.array([100, 120, 130, 160, 170])

# Empirical risk elle
for w, b in [(2, 0), (1.8, 12), (1.8, 10)]:
    print(w, b, np.mean((y - (w * x[:, 0] + b)) ** 2))    # 40, 20, 16

# ERM = OLS
ols = LinearRegression().fit(x, y); ols.coef_, ols.intercept_   # (1.8, 10)

# Aynı aile, farklı loss → farklı model
HuberRegressor().fit(x, y)                                  # aykırı değerlere dayanıklı
QuantileRegressor(quantile=0.9, alpha=0).fit(x, y)          # %90 yüzdelik doğrusu

# Loss neyi tahmin eder: tek bir x'te teslimat süreleri
t = np.repeat([10, 20, 100], [60, 25, 15])
t.mean(), np.median(t), np.quantile(t, 0.9)                 # 26, 10, 100

# Surrogate loss'lar
m = np.array([-1, 0, 0.5, 1, 2])
np.log1p(np.exp(-m)).round(3), np.maximum(0, 1 - m)         # logistic, hinge
```

## Sık yapılan hatalar

- **Loss'u varsayılan bırakmak:** iş sorusu "en kötü durum" ya da "olasılık" ise MSE ya da accuracy yanlış hedef olabilir.
- **Eğitim loss'unu başarı ölçüsü sanmak:** düşük empirical risk, düşük gerçek risk demek değil; doğrulama verisine bak.
- **Optimize edilen loss ile raporlanan metriği karıştırmak:** model log-loss ile eğitilir, iş tarafı precision@k'ya bakar. İkisini bilinçli olarak bağla (eşik seçimi, kalibrasyon).
- **Paradigmayı yanlış seçmek:** 50.000 etiketsiz ve 500 etiketli örnek varken sadece 500'le supervised model eğitmek; semi-supervised ya da self-supervised ön eğitim çok fark yaratabilir ([Semi-supervised learning](#semi-supervised)).
- **Unsupervised sonucu "doğru cevap" sanmak:** kümeleme her zaman bir cevap verir; anlamlı olup olmadığını iş bilgisiyle sınamak gerekir.

## Kendini test et

<details><summary><b>1. Veri: $(1, 2)$, $(2, 3)$, $(3, 7)$. $h(x) = 2x$ doğrusunun MSE ve MAE cinsinden empirical risk'i nedir?</b></summary>

Tahminler 2, 4, 6; hatalar 0, −1, 1. MSE $= (0 + 1 + 1)/3 = $ **0,667**. MAE $= (0 + 1 + 1)/3 = $ **0,667**.
</details>

<details><summary><b>2. Bir x için hedef değerler 3, 4, 5, 6, 50. MSE ve MAE ile eğitilen modeller (sınırsız esnek olsalar) bu x için ne tahmin eder?</b></summary>

MSE: ortalama, $(3 + 4 + 5 + 6 + 50)/5 = $ **13,6**. MAE: median, **5**.
</details>

<details><summary><b>3. Margin $m = -2$ olan bir örnek için logistic loss ve hinge loss nedir? Hangisi bu örneği daha çok cezalandırır?</b></summary>

Logistic: $\ln(1 + e^{2}) = \ln(8{,}39) = $ **2,13**. Hinge: $\max(0, 1 + 2) = $ **3**. Hinge daha çok cezalandırır; ikisi de büyük negatif marjda yaklaşık doğrusal büyür.
</details>

<details><summary><b>4. Bir e-posta servisi her gün milyonlarca e-posta alıyor ama sadece birkaç bin tanesi spam/değil diye etiketlenmiş. Hangi paradigmaları düşünürdün?</b></summary>

**Semi-supervised** (etiketli az veri + etiketsiz çok veri; ör. modelin emin olduğu tahminleri sahte etiket olarak kullanmak) ve **self-supervised ön eğitim** (etiketsiz e-postalarda bir dil modeli eğitip onu küçük etiketli veriyle ince ayarlamak). Etiketlemeyi verimli yapmak için **active learning** de eklenebilir.
</details>

<details><summary><b>5. "Eğitim verisinde hata sıfır, demek ki gerçek hata da sıfıra yakın" önermesi ne zaman yanlıştır?</b></summary>

Model ailesi veriye göre çok zengin olduğunda: model eğitim örneklerini (gürültüleri dahil) ezberleyebilir. Empirical risk sıfır olur ama generalization gap büyüktür. Bunu ancak görülmemiş veride (validation, cross-validation) ölçerek anlarsın.
</details>

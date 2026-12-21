## Bu konu neden var?

Sınıflandırma problemlerinin çoğunda asıl istenen "evet mi hayır mı" değil, **"ne kadar olası"** sorusunun cevabı: bu müşteri satın alır mı, bu işlem dolandırıcılık mı, bu hasta tekrar yatar mı. Lojistik regresyon bu olasılığı veren en sade ve en çok kullanılan model. Katsayıları okunabilir, olasılıkları genelde iyi kalibre, eğitimi hızlı. Daha karmaşık modellerin karşılaştırıldığı ilk çizgi (baseline) hep odur.

> **Gerçek hayatta:** bir telekom şirketi aboneliğini bırakacak müşterileri tahmin ediyor. Lojistik regresyon "son 3 ayda arıza kaydı açanların ayrılma odds'u 2,3 kat" gibi doğrudan aksiyona dönüşen bulgular veriyor. Gradient boosting doğrulukta biraz önde, ama yönetime anlatılan ve kampanya kurallarına çevrilen model lojistik regresyon oluyor.

## Neden doğrusal regresyon değil?

Doğrusal regresyon olasılık için uygun değildir: çıktısı $(-\infty, \infty)$ arasındadır. Çözüm, **odds**'un logaritmasını modellemektir:

$$\text{odds} = \frac{p}{1-p} \qquad \ln\frac{p}{1-p} = \beta_0+\beta_1x \qquad p = \frac{1}{1+e^{-(\beta_0+\beta_1x)}}$$

**Terimler:**
- $p$: olayın olma olasılığı (örneğin sınavı geçme), 0 ile 1 arasında. Çalışma saati örneğinde 3 saat için 0,61.
- $1 - p$: olayın olmama olasılığı. Aynı örnekte 0,39.
- $\text{odds} = p/(1-p)$: olma şansının olmama şansına oranı, 0 ile sonsuz arasında. 0,61/0,39 = 1,55: "geçme şansı kalma şansının 1,55 katı".
- $\ln\frac{p}{1-p}$: **log-odds** ya da **logit**, odds'un doğal logaritması; $-\infty$ ile $+\infty$ arasında. Modelin doğrusal olduğu ölçek bu.
- $\beta_0$: **kesişim**, $x = 0$ iken log-odds. Örnekte −4,078: hiç çalışmayan öğrencinin geçme odds'u $e^{-4{,}078} = 0{,}017$.
- $\beta_1$: **eğim**, $x$ 1 birim artınca log-odds'un artışı. Örnekte 1,505 (saat başına).
- $x$: açıklayıcı değişken, burada çalışma saati.
- $e$: doğal logaritmanın tabanı (≈ 2,718). $e^{-(\beta_0 + \beta_1 x)}$ terimi log-odds'u olasılığa geri çevirir.

![Lojistik regresyon](gorseller/10_lojistik.png)

- Logit $x$'te doğrusaldır, olasılık değildir. Bu yüzden "genelleştirilmiş doğrusal model" denir.
- **Katsayı yorumu:** $x$ 1 birim artınca odds $e^{\beta_1}$ katına çıkar. $\beta_1 = 0{,}7$ ise yaklaşık 2 katına.
- Katsayılar EKK ile değil **maximum likelihood** ile bulunur. Minimize edilen fonksiyon log-loss'tur:

$$J = -\frac{1}{n}\sum\big[y_i\ln p_i+(1-y_i)\ln(1-p_i)\big]$$

**Terimler:**
- $J$: **log-loss** (binary cross-entropy), modelin ortalama "şaşkınlığı". 0'a yakın iyi; her şeye 0,5 diyen modelde $\ln 2 = 0{,}693$.
- $n$: gözlem sayısı (örnekte 20 öğrenci).
- $y_i$: $i$. gözlemin gerçek sınıfı, 0 ya da 1.
- $p_i$: modelin $i$. gözlem için verdiği "sınıf 1" olasılığı.
- $y_i \ln p_i$: gerçek sınıf 1 ise devreye giren kısım; $p_i$ küçükse büyük ceza. $(1 - y_i)\ln(1 - p_i)$: gerçek sınıf 0 ise devreye giren kısım.
- Baştaki eksi: $\ln$ 0 ile 1 arasındaki sayılarda negatif olduğu için kaybı pozitif yapar.

**Aranmayanlar:** artıkların normalliği, sabit varyans. **Arananlar:** bağımsız gözlemler, düşük çoklu bağlantı, logit ile doğrusallık, yeterli örneklem (kabaca değişken başına en az 10-15 gözlem).

Sınıflar kusursuz ayrılıyorsa katsayılar sonsuza gider; regularization şarttır.

## Olasılık, odds, log-odds

Üç ölçek aynı bilgiyi taşır:

| Olasılık $p$ | Odds $p/(1-p)$ | Log-odds $\ln$ odds | Okunuşu |
|---|---|---|---|
| 0,9 | 9 | 2,20 | 9'a 1 |
| 0,8 | 4 | 1,39 | 4'e 1 |
| 0,5 | 1 | 0 | yazı tura |
| 0,2 | 0,25 | −1,39 | 1'e 4 |
| 0,1 | 0,11 | −2,20 | 1'e 9 |

Olasılık 0 ile 1 arasında sıkışık; odds 0 ile sonsuz arasında; log-odds bütün sayı doğrusunda ve 0,5 etrafında simetrik. Doğrusal bir model bu son ölçekte rahatça çalışır. **Sigmoid** fonksiyonu $\sigma(z) = 1/(1 + e^{-z})$, log-odds'u tekrar olasılığa çevirir.

## Elle okunan bir örnek: çalışma saati ve sınav

20 öğrencinin sınava çalıştığı saat ve geçip geçmediği:

| Saat | 0,5 | 0,75 | 1 | 1,25 | 1,5 | 1,75 | 1,75 | 2 | 2,25 | 2,5 |
|---|---|---|---|---|---|---|---|---|---|---|
| Geçti | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 0 |

| Saat | 2,75 | 3 | 3,25 | 3,5 | 4 | 4,25 | 4,5 | 4,75 | 5 | 5,5 |
|---|---|---|---|---|---|---|---|---|---|---|
| Geçti | 1 | 0 | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 1 |

Model: $\ln\frac{p}{1-p} = -4{,}078 + 1{,}505 \cdot \text{saat}$ (p = 0,017)

| Soru | Hesap | Cevap |
|---|---|---|
| Her ek saat odds'u kaç kat artırır? | $e^{1{,}505}$ | **4,5 kat** (%95 GA: 1,3 ile 15,4) |
| 2 saat çalışan geçer mi? | $z = -4{,}078 + 3{,}01 = -1{,}07$, $p = \sigma(-1{,}07)$ | **0,26** |
| 3 saat? | $z = 0{,}44$ | **0,61** |
| 4 saat? | $z = 1{,}94$ | **0,87** |
| Olasılık hangi saatte 0,5'i geçer? | $z = 0 \Rightarrow 4{,}078 / 1{,}505$ | **2,71 saat** |

2'den 3 saate odds 0,34'ten 1,55'e çıkıyor (×4,5), olasılık ise 0,26'dan 0,61'e. Odds çarpımsal, olasılık değil: aynı ek saat, olasılığı ortalarda çok, uçlarda az değiştirir (4'ten 5 saate yalnızca 0,87 → 0,97).

## Log-loss: neden MSE değil?

Üç tahmin düşün, hepsinde gerçek sınıf 1:

| Model olasılığı | Log-loss ($-\ln p$) |
|---|---|
| 0,9 | 0,105 |
| 0,6 | 0,511 |
| 0,1 | **2,303** |

Kendinden emin ve yanlış bir tahmin (0,1) ağır cezalanıyor. Bu, olasılıkları dürüst tutar. Örnek veride modelin log-loss'u 0,401; her öğrenciye 0,5 diyen modelinki 0,693 ($\ln 2$). McFadden pseudo-R² $= 1 - 0{,}401/0{,}693 = 0{,}42$.

MSE ise sigmoid ile birleşince dışbükey (convex) olmayan, düz bölgeleri olan bir kayıp verir; gradient descent takılabilir. Log-loss dışbükeydir ve gradyanı çok sadedir:

$$\frac{\partial J}{\partial \beta_j} = \frac{1}{n}\sum (p_i - y_i)\, x_{ij}$$

**Terimler:**
- $\partial J / \partial \beta_j$: $j$. katsayı biraz artınca kaybın ne kadar değiştiği (gradyan). Gradient descent katsayıyı bunun tersi yönünde günceller.
- $p_i - y_i$: $i$. gözlemdeki **hata**. Gerçek 1 iken $p = 0{,}26$ diyen modelde −0,74: katsayıyı olasılığı yükseltecek yöne itiyor.
- $x_{ij}$: $i$. gözlemin $j$. değişkeni. Hata, o değişkenin değeriyle ağırlıklanır: değişkeni büyük olan gözlemler katsayıyı daha çok çeker.

Doğrusal regresyondakiyle aynı biçim: "hata × girdi". (Log-loss neden doğal: [Bilgi teorisi](#bilgi-teorisi).)

## Karar sınırı

Model olasılık verir, karar sen verirsin. Eşik 0,5 ise $p \ge 0{,}5 \iff z \ge 0$: iki değişkenli modelde karar sınırı

$$\beta_0 + \beta_1 x_1 + \beta_2 x_2 = 0$$

**Terimler:** $x_1, x_2$ iki değişken (simülasyonda yatay ve dikey eksen); $\beta_1, \beta_2$ onların katsayıları; $\beta_0$ kesişim. Denklemin sol tarafı log-odds $z$; $z = 0$ demek odds = 1, yani $p = 0{,}5$. Bu denklemi sağlayan noktalar bir doğru üzerinde dizilir. Tek değişkenli örnekte $-4{,}078 + 1{,}505x = 0 \Rightarrow x = 2{,}71$ saat.

Bu sınır bir **doğrudur** (çok boyutta bir düzlem). Eşik $t$ olursa doğru $z = \ln\frac{t}{1-t}$'ye kayar ama yönü değişmez. Burada $t$ seçtiğin olasılık eşiği, $\ln\frac{t}{1-t}$ ise o eşiğin log-odds karşılığı: $t = 0{,}2$ için $\ln(0{,}25) = -1{,}39$, yani sınır log-odds ekseninde 1,39 birim sola kayar ve daha çok gözlem "1" diye sınıflanır. Lojistik regresyon bu yüzden **doğrusal bir sınıflandırıcıdır**; eğri sınırlar için değişken dönüşümleri, etkileşimler ya da spline gerekir ([GLM ve spline](#glm)).

**Eşik 0,5 olmak zorunda değil:** yanlış negatifin maliyeti yanlış pozitifin 4 katıysa, beklenen maliyeti en küçük yapan eşik $1/(1+4) = 0{,}2$. Eşik seçimi bir iş kararıdır ([Confusion matrix](#confusion), [Lift](#lift)).

<!-- sim -->

## Regularization ve separation

- scikit-learn `LogisticRegression` **varsayılan olarak L2 cezalıdır** ($C = 1$). İstatistiksel yorum için `penalty=None` ya da statsmodels kullan; tahmin için cezayı CV ile ayarla ([Regularization](#regularization)).
- Örnek veride $C = 1$ katsayıyı 1,505'ten 1,149'a, $C = 0{,}1$ ise 0,507'ye çeker.
- **Perfect separation:** bir değişken sınıfları kusursuz ayırıyorsa likelihood sonsuz büyük katsayıda en büyük olur; statsmodels hata verir, katsayılar ve standart hatalar patlar. Az veri, nadir sınıf ve çok dummy değişken bunu sık doğurur. Çözüm: regularization ya da Firth düzeltmesi.

## Olasılıklar ne kadar güvenilir?

Log-loss ile eğitilen lojistik regresyonun olasılıkları, model doğru kurulduysa genelde iyi **kalibredir**: 0,3 dediği müşterilerin yaklaşık %30'u satın alır. Ama:
- Güçlü regularization olasılıkları 0,5'e doğru sıkıştırır.
- Eğitimde sınıfları dengelemek (oversampling, `class_weight`) olasılıkları kaydırır; olasılık gerekiyorsa sonradan düzelt ([Calibration](#kalibrasyon), [Dengesiz veri](#dengesiz-veri)).

## Python

```python
import numpy as np, statsmodels.api as sm
from sklearn.linear_model import LogisticRegression

saat = np.array([0.5, 0.75, 1, 1.25, 1.5, 1.75, 1.75, 2, 2.25, 2.5,
                 2.75, 3, 3.25, 3.5, 4, 4.25, 4.5, 4.75, 5, 5.5])
gecti = np.array([0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1])

m = sm.Logit(gecti, sm.add_constant(saat)).fit()
m.params                    # [-4.078, 1.505]
np.exp(m.params[1])         # 4.50: her saat odds × 4.5
np.exp(m.conf_int()[1])     # [1.31, 15.44]
m.predict([[1, 2], [1, 3], [1, 4]])   # 0.26, 0.61, 0.87
-m.params[0] / m.params[1]  # 2.71 saat: karar sınırı
m.prsquared                 # 0.42

# scikit-learn: varsayılan L2 cezalı (C=1)
clf = LogisticRegression(C=1).fit(saat.reshape(-1, 1), gecti)
clf.coef_, clf.intercept_   # [[1.149]], [-3.14]
clf.predict_proba([[3]])[:, 1]
```

## Sık yapılan hatalar

- **Katsayıyı olasılık değişimi sanmak:** 1,5 "olasılık 1,5 artar" değil; odds $e^{1{,}5} = 4{,}5$ katına çıkar. Olasılık etkisi başlangıç noktasına bağlı.
- **Hep 0,5 eşiği kullanmak:** maliyetlere ve sınıf oranına göre seç.
- **sklearn'ün varsayılan cezasını unutmak:** katsayılar küçülmüş gelir; istatistiksel yorum için cezasız modeli kullan.
- **Ölçeklemeden cezalandırmak:** cezalı lojistik regresyonda da değişkenler ölçeklenmeli.
- **Doğrusal logit varsayımını kontrol etmemek:** yaş gibi değişkenlerin etkisi U şeklinde olabilir; binning ya da spline dene.

## Kendini dene

<details><summary><b>1. Olasılık 0,75. Odds ve log-odds kaç?</b></summary>

Odds $= 0{,}75/0{,}25 = $ **3**. Log-odds $= \ln 3 \approx $ **1,10**.
</details>

<details><summary><b>2. Katsayı −0,4. Değişken 1 birim artınca odds'a ne olur?</b></summary>

$e^{-0{,}4} = $ **0,67** ile çarpılır: odds yaklaşık **%33 azalır**.
</details>

<details><summary><b>3. $z = -2 + 0{,}5x$. x = 4 ve x = 8 için olasılık kaç? Karar sınırı (eşik 0,5) nerede?</b></summary>

x = 4: $z = 0$, $p = $ **0,5**. x = 8: $z = 2$, $p = 1/(1+e^{-2}) \approx $ **0,88**. Sınır $z = 0$: **x = 4**.
</details>

<details><summary><b>4. Gerçek sınıf 0 iken model p = 0,95 veriyor. Bu gözlemin log-loss'u kaç?</b></summary>

$-\ln(1 - 0{,}95) = -\ln 0{,}05 \approx $ **3,0**. Emin ve yanlış: çok pahalı.
</details>

<details><summary><b>5. Kaçırılan bir dolandırıcılık, yanlış alarmın 9 katı pahalı. Eşiği kaç seçersin?</b></summary>

$1/(1+9) = $ **0,1**: olasılığı 0,1'in üstündeki işlemleri incelemeye al.
</details>

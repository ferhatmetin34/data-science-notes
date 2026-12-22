## Neden bu konu?

Gerçek dünyada değişkenler tek başına yaşamaz. Boy ile kilo, reklam harcaması ile satış, sıcaklık ile dondurma satışı birlikte hareket eder. Machine learning'in neredeyse tamamı bu "birlikte hareketi" yakalamakla ilgilidir: bir modelin yaptığı iş, X'i bildiğimizde Y hakkında ne söyleyebileceğimizi öğrenmektir. Bu konunun dili tam olarak budur: **joint**, **marginal** ve **conditional** distribution, **independence**, **covariance** ve **correlation**.

> **Gerçek hayatta:** Bir market zinciri "bira alan müşteri cips de alıyor mu?" diye sorar. Bu, iki random variable'ın joint distribution'ı hakkında bir sorudur. Cevap evetse cipsi biranın yanına koyar. Bir bankanın kredi riski modeli de aynı soruyu sorar: "gelir ve borç oranı bilindiğinde, temerrüt olasılığı nedir?" Bu bir conditional distribution'dır.

## Joint distribution: iki değişken birlikte

Bir kafede her müşteri için iki şey kaydediyoruz: $X$ = aldığı kahve sayısı, $Y$ = aldığı tatlı sayısı. **Joint distribution**, her $(x, y)$ çiftinin olasılığıdır:

$$p(x, y) = P(X = x, Y = y), \qquad \sum_x \sum_y p(x, y) = 1$$

Discrete değişkenler için bu bir tablodur. 1.000 müşteriden şu tabloyu çıkardığımızı düşün:

| | Y = 0 tatlı | Y = 1 tatlı | Y = 2 tatlı | **P(X = x)** |
|---|---|---|---|---|
| **X = 0 kahve** | 0,228 | 0,048 | 0,024 | **0,30** |
| **X = 1 kahve** | 0,140 | 0,320 | 0,040 | **0,50** |
| **X = 2 kahve** | 0,032 | 0,032 | 0,136 | **0,20** |
| **P(Y = y)** | **0,40** | **0,40** | **0,20** | 1 |

Örneğin müşterilerin %13,6'sı 2 kahve ve 2 tatlı almış.

Continuous değişkenler için tablo yerine bir **joint density** $f(x, y)$ vardır: iki boyutlu bir "olasılık dağı". Bir bölgenin olasılığı, o bölgenin üzerindeki hacimdir. Boy ve kilo, bir haritada enlem ve boylam gibi düşün: dağın tepesi en sık görülen boy-kilo kombinasyonudur.

**Çözümlü örnek (continuous bir joint density).** Bir $(X, Y)$ noktası $0 \le x$, $0 \le y$, $x + y \le 1$ üçgeninde uniform olarak seçiliyor. Üçgenin alanı 1/2, yani joint density içeride $f(x, y) = 2$ (dışarıda 0) ve integrali $2 \times 1/2 = 1$.
- Uniform bir yoğunlukta **olasılık = bölgenin alanı / support'un alanı**. $P(X + Y \le 1/2)$: küçük üçgenin alanı 1/8, yani olasılık $(1/8)/(1/2) = $ **0,25**.
- X'in marginal'ı: y'yi integralle at: $0 \le x \le 1$ için $f_X(x) = \int_0^{1-x} 2\,dy = 2(1 - x)$. Küçük x daha olası (üçgen orada daha geniş). $E[X] = \int_0^1 x \cdot 2(1-x)\,dx = 1/3$.
- Conditional: $X = x$ verildiğinde Y, $[0, 1 - x]$ üzerinde uniform'dur.
- X ve Y **bağımsız değildir**: X = 0,9 olduğunu bilmek Y ≤ 0,1'i zorunlu kılar. Support'un dikdörtgen olmaması bağımlılığın hızlı bir görsel işaretidir.

## Marginal distribution: birini görmezden gel

Sadece kahveyle ilgileniyorsak, tatlıyı "toplayıp yok ederiz". Her satırı topla:

$$P(X = x) = \sum_y p(x, y)$$

Tablonun sağ sütunu ve alt satırı tam olarak budur; adı da buradan gelir: tablonun **kenarına (margin)** yazılan toplamlar. Continuous durumda toplam yerine integral alırız: $f_X(x) = \int f(x, y)\,dy$.

Dikkat: marginal'lardan joint'i geri elde **edemezsin**. Aynı kenar toplamlarını veren sonsuz farklı tablo vardır. Aşağıdaki simülasyonda λ'yı oynatınca kenarlar hiç değişmez, sadece içerisi değişir.

## Conditional distribution: bir şeyi bildiğinde

"2 kahve alan bir müşterinin tatlı dağılımı nedir?" Bu bir **conditional distribution**'dır. Önceki konudaki conditional probability'nin aynısı, sadece tüm bir dağılım için:

$$P(Y = y \mid X = x) = \frac{p(x, y)}{P(X = x)}$$

Pratikte: ilgili **satırı al ve toplamına böl**, böylece yeniden 1'e toplansın.

X = 2 satırı: 0,032, 0,032, 0,136, toplamı 0,20. Böldüğümüzde:

$$P(Y \mid X = 2) = (0{,}16,\; 0{,}16,\; 0{,}68)$$

Genel müşterilerde 2 tatlı alma olasılığı %20 iken, 2 kahve alanlarda %68. Kahve bilgisi tatlı tahminini çok değiştirdi.

<!-- sim:joint -->

Simülasyonda dene:

- λ = 0 yap ve farklı koşullar seç: pembe çubuklar (conditional) açık pembe çubuklarla (marginal) **aynı** kalır.
- λ'yı 1'e çek ve "X = 2" seç: 2 kahve alanların hepsi 2 tatlı alıyor.
- λ'yı −1'e çek: Cov negatif olur ve Var(X+Y), Var X + Var Y'den küçülür.

### Conditional expectation: regression'ın kendisi

Conditional dağılımın ortalamasına **conditional expectation** denir: $E[Y \mid X = x]$. Tablomuzda:

| | X = 0 | X = 1 | X = 2 |
|---|---|---|---|
| $E[Y \mid X = x]$ | 0,32 | 0,80 | 1,52 |

Bu, "kahve sayısını bildiğimde en iyi tatlı tahminim" demektir. **Regression modelinin öğrenmeye çalıştığı şey tam olarak budur**: $E[Y \mid X = x]$ fonksiyonu. Linear regression bu fonksiyonun bir doğru olduğunu varsayar; random forest ya da neural network ise herhangi bir şekli öğrenmeye çalışır. Squared error'ı minimize eden tahmin her zaman conditional mean'dir.

Faydalı bir kural, **law of total expectation**: conditional ortalamaların ağırlıklı ortalaması, genel ortalamayı verir.

$$E[Y] = \sum_x E[Y \mid X = x]\, P(X = x) = 0{,}32 \cdot 0{,}3 + 0{,}80 \cdot 0{,}5 + 1{,}52 \cdot 0{,}2 = 0{,}80$$

> **Gerçek hayatta:** Bir şirketin ortalama müşteri harcamasını hesaplamak için önce her segmentin (öğrenci, çalışan, emekli) ortalamasını hesaplayıp, segmentlerin payıyla ağırlıklandırarak toplayabilirsin. Law of total expectation budur.

## Independence: bilmek bir şey değiştirmiyorsa

$X$ ve $Y$ **bağımsızdır (independent)**, eğer her hücre iki marginal'ın çarpımıysa:

$$p(x, y) = P(X = x)\,P(Y = y) \quad \text{her } x, y \text{ için}$$

Bu, şuna denktir: $P(Y \mid X = x) = P(Y)$, yani X'i bilmek Y hakkındaki inancını hiç değiştirmez. Bizim tabloda X = 0, Y = 0 hücresi 0,228 ama $0{,}30 \times 0{,}40 = 0{,}12$. Eşit değil, demek ki bağımsız değiller.

> **Gerçek hayatta:** İki farklı şehirde iki zar atan iki kişinin sonuçları bağımsızdır. Ama bir ailenin iki çocuğunun boyları bağımsız değildir (genetik ve beslenme ortak). Birçok model (Naive Bayes, birçok istatistiksel test) gözlemlerin ya da feature'ların bağımsız olduğunu **varsayar**; bu varsayım bozulduğunda sonuçlar yanıltıcı olur.

## Covariance ve correlation: birlikte ne kadar hareket ediyorlar?

**Covariance**, iki değişkenin ortalamalarından birlikte sapıp sapmadığını ölçer:

$$\operatorname{Cov}(X, Y) = E\big[(X - \mu_X)(Y - \mu_Y)\big] = E[XY] - E[X]\,E[Y]$$

- $\mu_X$, $\mu_Y$: $X$ ve $Y$'nin ortalamaları; $E[XY]$: iki değişkenin çarpımının ortalaması.

- İkisi birlikte ortalamanın üstündeyse (ya da birlikte altındaysa), çarpım pozitif olur: Cov > 0.
- Biri üstte, diğeri alttaysa çarpım negatif: Cov < 0.

Covariance'ın birimi garip (kahve × tatlı) ve büyüklüğü ölçeğe bağlı. Kilo yerine gram kullanırsan 1000 katına çıkar. Bu yüzden onu standard deviation'larla bölüp **correlation** elde ederiz:

$$\rho = \operatorname{Corr}(X, Y) = \frac{\operatorname{Cov}(X, Y)}{\operatorname{SD}(X)\,\operatorname{SD}(Y)}, \qquad -1 \le \rho \le 1$$

### Worked example: kafe tablosu

1. $E[X] = 0 \cdot 0{,}3 + 1 \cdot 0{,}5 + 2 \cdot 0{,}2 = 0{,}9$ ve $E[Y] = 0 \cdot 0{,}4 + 1 \cdot 0{,}4 + 2 \cdot 0{,}2 = 0{,}8$.
2. $E[XY]$: sadece $x, y \ge 1$ olan hücreler katkı verir: $1 \cdot 1 \cdot 0{,}32 + 1 \cdot 2 \cdot 0{,}04 + 2 \cdot 1 \cdot 0{,}032 + 2 \cdot 2 \cdot 0{,}136 = 1{,}008$.
3. $\operatorname{Cov} = 1{,}008 - 0{,}9 \times 0{,}8 = 0{,}288$.
4. $\operatorname{Var}(X) = E[X^2] - 0{,}81 = (0{,}5 + 4 \cdot 0{,}2) - 0{,}81 = 0{,}49$, $\operatorname{Var}(Y) = (0{,}4 + 4 \cdot 0{,}2) - 0{,}64 = 0{,}56$.
5. $\rho = 0{,}288 / \sqrt{0{,}49 \times 0{,}56} = 0{,}288 / 0{,}524 \approx 0{,}55$.

Orta güçte pozitif bir ilişki: çok kahve alanlar çok tatlı alma eğiliminde.

### Correlation neyi söylemez?

<!-- fig:corrzoo -->

1. **Correlation 0, bağımsızlık demek değildir.** Correlation sadece **doğrusal** ilişkiyi ölçer. $Y = X^2$ ve X, −1 ile 1 arasında simetrikse, correlation 0'dır ama Y tamamen X'e bağlıdır.
2. **Correlation, causation değildir.** Dondurma satışları ile boğulma vakaları pozitif correlated'dir. Dondurma boğulmaya yol açmaz; ikisinin de ortak nedeni sıcak havadır (**confounder**). Causal inference konusunda bunu ayrıntılı göreceğiz.
3. **Correlation, eğimin büyüklüğünü söylemez.** $\rho = 0{,}9$ hem "1 birim X, Y'yi 0,01 artırır" hem de "1 birim X, Y'yi 100 artırır" için mümkündür. Eğim, regression'ın işidir.

### Covariance matrix

İkiden fazla değişken olduğunda bütün variance ve covariance'ları bir matriste toplarız:

$$\Sigma = \begin{pmatrix} \operatorname{Var}(X_1) & \operatorname{Cov}(X_1, X_2) & \cdots \\ \operatorname{Cov}(X_2, X_1) & \operatorname{Var}(X_2) & \cdots \\ \vdots & & \ddots \end{pmatrix}$$

Bu matris her zaman simetrik ve **positive semi-definite**'tir (Linear algebra bölümünde gördük). PCA bu matrisin eigenvector'larını bulur; multivariate normal dağılım ve Mahalanobis distance bu matrisi kullanır.

## Random variable'ların toplamı

Toplamlar her yerdedir: bir sepetin toplam tutarı, bir portföyün getirisi, bir modelin bir sürü küçük hatasının toplamı.

**Ortalama her zaman toplanır:** $E[X + Y] = E[X] + E[Y]$. Kafede bir müşteri ortalama $0{,}9 + 0{,}8 = 1{,}7$ ürün alır.

**Variance ise covariance'a bağlıdır:**

$$\operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) + 2\operatorname{Cov}(X, Y)$$

Kafe için: $0{,}49 + 0{,}56 + 2 \times 0{,}288 = 1{,}626$. Bağımsız olsalardı 1,05 olurdu. Pozitif bağımlılık, müşteri başına ürün sayısını daha dalgalı yapıyor; stok planlaması buna göre yapılmalı.

**Dağılımın şekli:** bağımsız iki discrete değişkenin toplamının PMF'si, olası bütün yolların toplanmasıyla bulunur (buna **convolution** denir):

$$P(X + Y = s) = \sum_x P(X = x)\, P(Y = s - x)$$

- $s$: ulaşmak istediğimiz toplam; $x$: birinci değişkenin değeri. İkinci değişkenin o zaman tam $s - x$ olması gerekir; bütün $x$'ler üzerinden toplanır.

İki zarın toplamının üçgen şeklindeki dağılımı tam olarak böyle oluşur: 7'ye ulaşmanın 6 yolu var, 2'ye ulaşmanın sadece 1. Çok sayıda değişken toplandığında bu şekil giderek **çan eğrisine** benzer: bu, ileride göreceğimiz central limit theorem'in ön habercisidir.

> **Gerçek hayatta:** Bir yatırımcı hisse senedi ve tahvil karışımı tutar, çünkü ikisi genellikle negatif ya da düşük correlated'dir. Negatif covariance, toplam portföyün variance'ını tek tek varlıklardan daha düşük yapar. "Bütün yumurtaları aynı sepete koyma" sözünün matematiği budur.

## Machine learning'de nerede?

| Kavram | ML'deki yeri |
|---|---|
| Joint distribution | Generative modeller $p(x, y)$'yi öğrenir (Naive Bayes, GMM, diffusion modelleri) |
| Conditional distribution | Discriminative modeller doğrudan $p(y \mid x)$'i öğrenir (logistic regression, neural network'ler) |
| Conditional expectation | Regression'ın hedefi $E[Y \mid X]$'tir |
| Marginal | Bir feature'ın tek başına dağılımı; data drift kontrolünde ilk bakılan şey |
| Independence | Naive Bayes varsayımı; i.i.d. varsayımı; train/test ayrımı |
| Covariance matrix | PCA, multicollinearity tespiti, Mahalanobis distance, Gaussian process'ler |
| Correlation | Feature selection, EDA'da heatmap, leakage arama (target ile şüpheli yüksek correlation) |
| Toplamın variance'ı | Ensemble'ların neden işe yaradığı: correlation'ı düşük modellerin ortalaması daha az dalgalanır |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Correlation'ı causation sanmak.**
- *Nasıl fark edilir:* bir feature'ı değiştirmenin (ör. reklam bütçesini artırmak) sonucu değiştireceği varsayılıyor, ama veride ortak bir neden (mevsim, bölge, gelir) olabilir.
- *Nasıl çözülür:* olası confounder'ları listele ve modele ekle, mümkünse A/B testi yap, yoksa causal inference yöntemlerini (matching, double ML, instrumental variable) kullan.

**2. Correlation 0 diye ilişki yok demek.**
- *Nasıl fark edilir:* scatter plot'ta U, ters U ya da dalga gibi açık bir şekil var ama r ≈ 0.
- *Nasıl çözülür:* her zaman scatter plot'a bak. Doğrusal olmayan ilişkiler için **mutual information**, **Spearman** rank correlation ya da distance correlation kullan.

**3. Multicollinearity: feature'lar birbirine çok bağlı.**
- *Nasıl fark edilir:* iki feature arasındaki correlation 0,9'un üstünde; linear regression katsayıları küçük veri değişikliklerinde işaret değiştiriyor; VIF (variance inflation factor) > 10.
- *Nasıl çözülür:* birini çıkar, birleştir (ör. ortalamasını al), PCA uygula ya da Ridge regularization kullan.
- *Mini örnek:* "metrekare" ve "oda sayısı" correlation 0,95. Modelde ikisi birlikte varken metrekare katsayısı negatif çıkabilir. Ridge ile ikisi de makul pozitif değerlere iner.

**4. Bağımlı gözlemleri bağımsız sanmak.**
- *Nasıl fark edilir:* aynı müşterinin birden fazla satırı, aynı hastanın birden fazla ölçümü ya da zaman serisi verisi var; random split'te test skoru şüpheli derecede yüksek.
- *Nasıl çözülür:* GroupKFold ile grup bazlı split, zaman serisinde TimeSeriesSplit; standard error hesaplarında cluster-robust yöntemler.

## Python

```python
import numpy as np
import pandas as pd

# Joint tablo (kafe örneği)
P = np.array([[0.228, 0.048, 0.024],
              [0.140, 0.320, 0.040],
              [0.032, 0.032, 0.136]])
v = np.array([0, 1, 2])
px, py = P.sum(axis=1), P.sum(axis=0)          # marginal'lar: [0.3 0.5 0.2], [0.4 0.4 0.2]
print(P[2] / px[2])                             # P(Y | X=2) = [0.16 0.16 0.68]
print((P @ v) / px)                             # E[Y | X=x] = [0.32 0.8 1.52]

EX, EY = v @ px, v @ py
cov = v @ P @ v - EX * EY                       # 0.288
r = cov / np.sqrt(((v - EX)**2 @ px) * ((v - EY)**2 @ py))   # 0.55
print(np.allclose(P, np.outer(px, py)))         # False -> bağımsız değil

# Gerçek veriden: crosstab ile joint ve conditional
df = pd.DataFrame({"kahve": [0, 1, 1, 2, 2, 0, 1], "tatli": [0, 1, 0, 2, 2, 0, 1]})
print(pd.crosstab(df.kahve, df.tatli, normalize="all"))     # joint
print(pd.crosstab(df.kahve, df.tatli, normalize="index"))   # P(tatlı | kahve)

# Correlation 0 ama bağımlı
x = np.random.default_rng(0).uniform(-1, 1, 10_000)
y = x**2
print(np.corrcoef(x, y)[0, 1])                  # ~0.0
from sklearn.feature_selection import mutual_info_regression
print(mutual_info_regression(x.reshape(-1, 1), y))   # büyük: ilişki var
```

## Sık yapılan hatalar

- **Marginal'lardan joint'i çıkarmaya çalışmak.** Sadece bağımsızlık varsa $p(x,y) = p(x)p(y)$ olur. Genelde kenar toplamları, içerideki ilişkiyi söylemez.
- **$P(Y \mid X)$ ile $P(X \mid Y)$'yi karıştırmak.** "2 kahve alanların %68'i 2 tatlı alır" ile "2 tatlı alanların yüzde kaçı 2 kahve aldı" farklı sorulardır: ikincisi $0{,}136 / 0{,}20 = 0{,}68$ (burada tesadüfen aynı), ama genelde farklıdır.
- **Correlation'ın büyüklüğünü eğim sanmak.** r = 0,3 "zayıf ama önemli olabilir" demektir; büyük bir veri setinde küçük bir r bile çok değerli olabilir.
- **Covariance'ın büyüklüğünü yorumlamak.** Covariance ölçeğe bağlıdır; karşılaştırma için correlation kullan.
- **Outlier'ların correlation'ı uydurduğunu görmemek.** Tek bir uç nokta r'yi 0'dan 0,8'e çıkarabilir. Scatter plot'a bak, Spearman ile karşılaştır.

## Kendini test et

<details><summary><b>1. Bir e-ticaret sitesinde ziyaretçilerin %40'ı mobilden geliyor. Mobil ziyaretçilerin %2'si, masaüstü ziyaretçilerin %5'i satın alıyor. Joint tabloyu kur, satın alma oranını bul. Cihaz ve satın alma bağımsız mı?</b></summary>

Joint tablo (cihaz × satın alma):

| | Alır | Almaz | Toplam |
|---|---|---|---|
| Mobil | $0{,}4 \times 0{,}02 = 0{,}008$ | 0,392 | 0,40 |
| Masaüstü | $0{,}6 \times 0{,}05 = 0{,}030$ | 0,570 | 0,60 |
| Toplam | **0,038** | 0,962 | 1 |

Genel satın alma oranı %3,8 (law of total probability). Bağımsız olsaydı $P(\text{alır} \mid \text{mobil}) = P(\text{alır}) = 0{,}038$ olurdu; oysa 0,02. Bağımsız değiller: cihaz bilgisi satın alma tahminini değiştiriyor.
</details>

<details><summary><b>2. İki hisse senedinin günlük getirilerinin SD'leri %2 ve %3, correlation 0,5. Her birinden eşit tutar (yarı yarıya) alırsan portföyün SD'si nedir? Correlation −0,5 olsaydı?</b></summary>

Portföy $R = 0{,}5A + 0{,}5B$.

$\operatorname{Var}(R) = 0{,}25 \cdot 2^2 + 0{,}25 \cdot 3^2 + 2 \cdot 0{,}5 \cdot 0{,}5 \cdot \rho \cdot 2 \cdot 3 = 1 + 2{,}25 + 3\rho$

- $\rho = 0{,}5$: $\operatorname{Var} = 4{,}75$, SD ≈ %2,18.
- $\rho = -0{,}5$: $\operatorname{Var} = 1{,}75$, SD ≈ %1,32.

Negatif correlation, portföyün riskini iki hissenin tek tek riskinden bile düşük yapıyor.
</details>

<details><summary><b>3. X, −1, 0, 1 değerlerini eşit olasılıkla alıyor ve Y = X². Cov(X, Y) nedir? X ve Y bağımsız mı?</b></summary>

$E[X] = 0$. $E[XY] = E[X^3] = (-1 + 0 + 1)/3 = 0$. Dolayısıyla $\operatorname{Cov}(X, Y) = 0 - 0 \cdot E[Y] = 0$.

Ama bağımsız değiller: $P(Y = 0) = 1/3$, oysa $P(Y = 0 \mid X = 0) = 1$. X'i bilmek Y'yi tamamen belirliyor. Covariance 0, sadece **doğrusal** ilişkinin olmadığını söyler.
</details>

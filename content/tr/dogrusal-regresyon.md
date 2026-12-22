## Bu konu neden var?

Doğrusal regresyon, bir sayıyı (satış, fiyat, süre) başka sayılarla açıklamanın ve tahmin etmenin en temel yoludur. Basit olduğu için önemsiz değildir; tam tersine:

- **Yorumlanabilir:** her katsayı "bu değişken 1 birim artınca, diğerleri sabitken hedef ortalama ne kadar değişir?" sorusunu cevaplar.
- **Temeldir:** logistic regression, GLM'ler, Ridge/Lasso, hatta sinir ağlarının son katmanı aynı fikrin genişletilmiş hâlleri.
- **İyi bir referanstır:** karmaşık bir model kurmadan önce doğrusal regresyonun ne kadar iyi olduğunu görmek, karmaşıklığın gerçekten bir şey kazandırıp kazandırmadığını söyler.

> **Gerçek hayatta:** emlak değerleme sitelerinin "bu evin tahmini değeri" hesapları uzun yıllar büyük ölçüde çoklu doğrusal regresyona (hedonik fiyat modelleri) dayandı: metrekare, oda sayısı, bina yaşı, semt, kat. Her katsayının bir anlamı vardır: "diğer her şey aynıyken, bir oda fazlası fiyatı ortalama şu kadar artırıyor". Bankalar, sigortacılar ve kamu kurumları regülasyonun açıklanabilir model istediği yerlerde bu yüzden hâlâ regresyon kullanır.

## Basit doğrusal regresyon

$$y = \beta_0 + \beta_1 x + \varepsilon$$

- $y$: tahmin edilen değer (ör. satış); $x$: açıklayıcı değişken (ör. reklam bütçesi).
- $\beta_0$: intercept, $x = 0$ iken $y$'nin değeri; $\beta_1$: eğim, $x$ 1 birim artınca $y$'nin ortalama değişimi.
- $\varepsilon$: hata terimi, doğrunun açıklayamadığı rastgele kısım.

En küçük kareler (OLS) artıkların kareleri toplamını en aza indirir:

$$\min \sum (y_i - b_0 - b_1 x_i)^2 \;\Rightarrow\; b_1 = \frac{\sum (x_i-\bar{x})(y_i-\bar{y})}{\sum (x_i-\bar{x})^2} \qquad b_0 = \bar{y}-b_1\bar{x}$$

- $b_0$, $b_1$: veriden hesaplanan intercept ve eğim ($\beta_0$, $\beta_1$'in tahminleri).
- $x_i$, $y_i$: $i$'inci gözlem; $\bar x$, $\bar y$: ortalamalar. $b_1$'in payı $x$ ile $y$'nin birlikte değişimi, paydası $x$'in kendi değişimidir.

Matris formu: $\hat{\beta} = (X^TX)^{-1}X^Ty$

**Neden mutlak değer değil kare?** $|y-\hat{y}|$ sıfır noktasında türevlenemez; kare türevlenebilir ve kapalı çözüm verir. (Bedeli: kare, aykırı değerlere çok duyarlıdır. Bkz. [Öğrenme türleri ve loss](#ogrenme-turleri).)

**Örnek – reklam ve satış (2001-2007):**

| Reklam (x) | 7 | 11 | 15 | 22 | 26 | 28 | 31 |
|---|---|---|---|---|---|---|---|
| Satış (y) | 223 | 215 | 233 | 264 | 305 | 316 | 320 |

![Regresyon](gorseller/09_regresyon.png)

**Elle hesap:**

1. Ortalamalar: $\bar x = 140 / 7 = 20$, $\bar y = 1876 / 7 = 268$.
2. Sapmalar ve çarpımlar:

| $x - \bar x$ | −13 | −9 | −5 | 2 | 6 | 8 | 11 | Toplam |
|---|---|---|---|---|---|---|---|---|
| $y - \bar y$ | −45 | −53 | −35 | −4 | 37 | 48 | 52 | |
| $(x - \bar x)(y - \bar y)$ | 585 | 477 | 175 | −8 | 222 | 384 | 572 | **2.407** |
| $(x - \bar x)^2$ | 169 | 81 | 25 | 4 | 36 | 64 | 121 | **500** |

3. $b_1 = 2407 / 500 = $ **4,814**, $b_0 = 268 - 4{,}814 \times 20 = $ **171,72**.

$$\hat y = 171{,}72 + 4{,}814\, x$$

Reklam gideri 1 birim artınca satış ortalama 4,81 birim artar. Sonucu gözlenen aralığın (7-31) dışına taşımak risklidir: $x = 60$ için model 460,6 der, ama o bölgede hiç veri yok ve ilişki doyuma ulaşmış olabilir.

**Ne kadar iyi?** Artıklar 17,6; −9,7; −10,9; −13,6; 8,1; 9,5; −1,0. Karelerinin toplamı SSE = 864,7; toplam değişkenlik SST = $\sum (y - \bar y)^2$ = 12.452. $R^2 = 1 - 864{,}7 / 12.452 = $ **0,931**: satıştaki değişkenliğin %93'ü reklamla açıklanıyor ([R² ve model seçimi](#model-secimi)).

**İki kullanışlı gerçek:**
- OLS doğrusu her zaman $(\bar x, \bar y)$ noktasından geçer: $x = 20$ için tahmin tam 268.
- Eğim korelasyonla bağlıdır: $b_1 = r \cdot s_y / s_x$. Burada $r = 0{,}965$. Korelasyon simetrik, eğim değil: $x$'i $y$ ile tahmin eden doğru farklı bir doğrudur.

<!-- sim -->

## Çoklu regresyon: gazete örneği

$$y = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \dots + \beta_p x_p + \varepsilon$$

- $x_1, \dots, x_p$: $p$ tane açıklayıcı değişken (ör. TV, radyo, gazete bütçesi).
- $\beta_j$: diğer değişkenler sabitken $x_j$ 1 birim artınca $y$'nin ortalama değişimi; $\varepsilon$: hata terimi.

Reklam bütçesinin TV, radyo ve gazeteye dağılımıyla satış:

| | Katsayı | Std. hata | t | p |
|---|---|---|---|---|
| Sabit | 2,939 | 0,3119 | 9,42 | < 0,0001 |
| TV | 0,046 | 0,0014 | 32,81 | < 0,0001 |
| Radyo | 0,189 | 0,0086 | 21,89 | < 0,0001 |
| Gazete | −0,001 | 0,0059 | −0,18 | **0,8599** |

Gazete tek başına satışla ilişkili görünür ($r = 0{,}23$) ama radyo ve TV modele girince etkisi kaybolur. Çünkü gazete radyoyla ilişkilidir ($r = 0{,}35$) ve radyonun etkisini ödünç almıştır. **Katsayı, diğer değişkenler sabitken geçerli etkidir.**

Bu, **dışlanan değişken yanlılığı**nın (omitted variable bias) bir örneği: radyoyu modele koymasaydık gazetenin katsayısı pozitif ve "anlamlı" çıkacak, gazeteye boşuna bütçe kaydırılacaktı. Ama tersi de doğru: modele eklenmemiş başka bir değişken, mevcut katsayıları aynı şekilde yanıltıyor olabilir. Regresyon katsayısı, ancak bütün önemli karıştırıcılar modeldeyse nedensel yorumlanabilir ([Causal inference](#nedensellik)).

## Katsayıları yorumlamak

| Model | Katsayının anlamı | Örnek |
|---|---|---|
| $y = \dots + \beta x$ | $x$ 1 birim artınca $y$ ortalama $\beta$ birim değişir | Oda sayısı +1 → fiyat +$\beta$ TL |
| $\log y = \dots + \beta x$ | $x$ 1 birim artınca $y$ yaklaşık %$100\beta$ değişir | $\beta = 0{,}05$: $e^{0{,}05} - 1 = $ **%5,1** artış |
| $\log y = \dots + \beta \log x$ | $x$ %1 artınca $y$ yaklaşık %$\beta$ değişir (**esneklik**) | $\beta = 0{,}8$: $x$ %10 artınca $y$ $1{,}1^{0{,}8} - 1 = $ **%7,9** artar |
| $y = \dots + \beta \log x$ | $x$ %1 artınca $y$ yaklaşık $\beta / 100$ birim değişir | Gelir %1 artınca harcama $\beta/100$ TL |

**Kategorik değişken:** $k$ seviye için $k-1$ dummy kullan. Hepsini sabit terimle birlikte koymak tam çoklu bağlantı yaratır (dummy trap). Örnek: şehir = İstanbul (referans), Ankara, İzmir. Ankara katsayısı −15 ve İzmir katsayısı −8 ise: diğer her şey aynıyken Ankara'daki bir ev İstanbul'dakinden ortalama 15, İzmir'deki 8 birim ucuz. Katsayılar hep **referans kategoriye göre** okunur ([Kodlama](#kodlama)).

**Etkileşim terimi:** bir değişkenin etkisi diğerine bağlıysa. $\text{satış} = 50 + 2\,\text{TV} + 3\,\text{radyo} + 0{,}5\,\text{TV} \times \text{radyo}$: radyo bütçesi 0'ken TV'nin her birimi 2, radyo 10'ken $2 + 0{,}5 \times 10 = 7$ birim satış getirir. İki kanal birbirini güçlendiriyor (sinerji).

**Standartlaştırılmış katsayılar:** değişkenler farklı birimlerdeyse (TL, yıl, m²) katsayıların büyüklüğü karşılaştırılamaz. Değişkenleri standartlaştırıp ($z$-skor) modeli kurarsan katsayılar "1 standart sapma artışın etkisi" olur ([Ölçekleme](#olcekleme)).

## Python

```python
import numpy as np, pandas as pd
import statsmodels.formula.api as smf
from sklearn.linear_model import LinearRegression

x = np.array([7, 11, 15, 22, 26, 28, 31.]); y = np.array([223, 215, 233, 264, 305, 316, 320.])

# Elle
b1 = ((x - x.mean()) * (y - y.mean())).sum() / ((x - x.mean()) ** 2).sum()   # 4.814
b0 = y.mean() - b1 * x.mean()                                                 # 171.72

# Matris formu
X = np.column_stack([np.ones(7), x])
np.linalg.solve(X.T @ X, X.T @ y)          # [171.72, 4.814]

# statsmodels: katsayılar, standart hatalar, p-value'lar, R²
df = pd.DataFrame({'reklam': x, 'satis': y})
m = smf.ols('satis ~ reklam', data=df).fit()
m.params, m.rsquared                       # R² = 0.931
print(m.summary())

# Çoklu regresyon, log hedef, kategorik değişken ve etkileşim
# smf.ols('np.log(fiyat) ~ m2 + oda + C(sehir, Treatment("Istanbul")) + tv * radyo', data=ev).fit()

# sklearn (tahmin odaklı)
LinearRegression().fit(x.reshape(-1, 1), y).coef_
```

## Sık yapılan hatalar

- **Katsayıyı "diğerleri sabitken" diye okumamak:** çoklu regresyonda her katsayı diğer değişkenler kontrol edilmişken geçerlidir.
- **Korelasyonu nedensellik sanmak:** modele girmeyen bir değişken katsayıları yanıltabilir.
- **Gözlenen aralığın dışına tahmin yapmak:** doğrusal ilişki orada geçerli olmayabilir.
- **Bütün dummy'leri sabit terimle birlikte koymak:** dummy trap, model çözülemez.
- **Log dönüşümlü modelde katsayıyı birim değişim sanmak:** log hedefte katsayı yüzde değişimdir.
- **Farklı birimlerdeki katsayıların büyüklüğünü karşılaştırmak:** önce standartlaştır.
- **Varsayımları hiç kontrol etmemek:** artık grafiklerine bak ([Regresyon varsayımları](#regresyon-varsayimlari)).

## Kendini test et

<details><summary><b>1. Veri: x = 1, 2, 3, 4; y = 3, 5, 6, 10. OLS doğrusunu elle hesapla.</b></summary>

$\bar x = 2{,}5$, $\bar y = 6$. Sapmalar $x$: −1,5; −0,5; 0,5; 1,5. $y$: −3; −1; 0; 4. Çarpımlar toplamı $4{,}5 + 0{,}5 + 0 + 6 = 11$; $\sum (x - \bar x)^2 = 2{,}25 + 0{,}25 + 0{,}25 + 2{,}25 = 5$. $b_1 = 11/5 = $ **2,2**, $b_0 = 6 - 2{,}2 \times 2{,}5 = $ **0,5**. $\hat y = 0{,}5 + 2{,}2x$.
</details>

<details><summary><b>2. Model: log(maaş) = 8 + 0,04 × deneyim_yılı. Bir yıl fazla deneyim maaşı yaklaşık ne kadar değiştirir?</b></summary>

$e^{0{,}04} - 1 \approx$ **%4,1** artış (diğer her şey sabitken).
</details>

<details><summary><b>3. Bir regresyonda dondurma satışları boğulma vakalarını "anlamlı" biçimde açıklıyor. Ne eksik?</b></summary>

**Hava sıcaklığı** (ya da mevsim): hem dondurma satışını hem denize girenlerin sayısını artırıyor. Dışlanan bu değişken modele eklenince dondurmanın katsayısı büyük ihtimalle sıfıra yaklaşır.
</details>

<details><summary><b>4. 4 kategorili bir değişken (Kuzey, Güney, Doğu, Batı) modele nasıl girer?</b></summary>

**3 dummy** ile (ör. Güney, Doğu, Batı; Kuzey referans). Her katsayı, ilgili bölgenin Kuzey'e göre farkıdır. 4 dummy ve sabit terim birlikte tam çoklu bağlantı yaratır.
</details>

<details><summary><b>5. $\log(\text{talep}) = 5 - 1{,}2 \log(\text{fiyat})$. Fiyat %10 artarsa talep ne olur?</b></summary>

Fiyat esnekliği −1,2: talep yaklaşık %12 düşer. Kesin hesap: $1{,}1^{-1{,}2} - 1 = $ **−%10,8**. Esneklik mutlak değerce 1'den büyük olduğu için fiyat artışı toplam geliri düşürür.
</details>

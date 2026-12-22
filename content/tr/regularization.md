## Bu konu neden var?

OLS hatayı en küçük yapan katsayıları bulur, ama katsayıların ne kadar büyük olduğuna hiç bakmaz. Değişken çok, veri az ya da değişkenler birbirine benziyorsa OLS gürültüyü de öğrenir: katsayılar şişer, işaret değiştirir, yeni veride tahminler kötüleşir. **Regularization** hataya bir de "katsayıların büyüklüğü" cezası ekler. Model artık iki şeyi dengeler: veriye uymak ve sade kalmak.

$$\text{kayıp} = \underbrace{\sum (y_i - \hat y_i)^2}_{\text{veriye uyum}} + \underbrace{\lambda \cdot \text{ceza}(\beta)}_{\text{sadelik}}$$

- $y_i$: gerçek değer; $\hat y_i$: tahmin; $\beta$: modelin katsayıları.
- $\text{ceza}(\beta)$: katsayıların büyüklüğü. Ridge'de karelerinin toplamı ($\sum \beta_j^2$), Lasso'da mutlak değerlerinin toplamı ($\sum |\beta_j|$).
- $\lambda$: cezanın ağırlığı.

$\lambda = 0$ ise sıradan OLS; $\lambda$ büyüdükçe katsayılar sıfıra doğru çekilir (**shrinkage**).

> **Gerçek hayatta:** bir e-ticaret firması müşterinin aylık harcamasını 300 değişkenle (tıklamalar, kategoriler, saatler) tahmin etmek istiyor, elinde 2.000 müşteri var. OLS eğitimde harika, testte berbat. Lasso aynı doğruluğu 25 değişkenle veriyor: model hem daha iyi genelleşiyor hem de ekip hangi davranışların önemli olduğunu okuyabiliyor.

## Üç ceza

| | Ceza | Etki |
|---|---|---|
| Ridge (L2) | $\lambda\sum\beta_j^2$ | Katsayıları küçültür, çoklu bağlantıya iyi gelir |
| Lasso (L1) | $\lambda\sum\lvert\beta_j\rvert$ | Bazılarını tam sıfır yapar, değişken seçer |
| Elastic Net | İkisi | Korelasyonlu değişken gruplarında dengeli |

Öncesinde mutlaka ölçekle. scikit-learn lojistik regresyonunda $C = 1/\lambda$: küçük C, güçlü ceza.

**Sayısal örnek.** Değişkenler birbirinden bağımsız ve ölçekliyse (her biri ortalama 0, birbiriyle ilişkisiz) cezalı çözümün kapalı formu var. OLS katsayıları $\hat\beta = (3;\ 1;\ 0{,}4;\ -0{,}2)$ ve $\lambda = 0{,}5$ olsun:

| | Kural | Sonuç |
|---|---|---|
| OLS | | 3; 1; 0,4; −0,2 |
| Ridge | $\hat\beta / (1 + \lambda)$: hepsini **aynı oranda** küçültür | 2; 0,667; 0,267; −0,133 |
| Lasso | $\text{sign}(\hat\beta)\max(\lvert\hat\beta\rvert - \lambda, 0)$: hepsinden **aynı miktarı** çıkarır | 2,5; 0,5; **0; 0** |
| Elastic Net (yarı yarıya) | önce 0,25 çıkar, sonra 1,25'e böl | 2,2; 0,6; 0,12; **0** |

(Ridge için kayıp $\tfrac12\text{SSE} + \tfrac{\lambda}{2}\sum\beta^2$, Lasso için $\tfrac12\text{SSE} + \lambda\sum\lvert\beta\rvert$ ölçeklemesiyle.)

Ridge her katsayıyı üçte bir küçültüyor; küçük katsayılar küçük kalıyor ama sıfır olmuyor. Lasso her katsayıdan 0,5 çıkarıyor; 0,5'ten küçük olanlar **tam sıfıra** iniyor, büyükler hayatta kalıyor. Bu işleme **soft thresholding** denir.

## L1 neden sıfır üretir, L2 neden üretmez?

**Türev bakışı:** küçük bir katsayıyı ($\beta = 0{,}1$) düşün, $\lambda = 0{,}5$.
- L2 cezasının türevi $2\lambda\beta = 0{,}1$: katsayı küçüldükçe itiş de küçülüyor. Sıfıra yaklaştıkça ceza "boşver" diyor, katsayı hiç tam sıfıra varmıyor.
- L1 cezasının türevi $\lambda \cdot \text{sign}(\beta) = 0{,}5$: katsayı ne kadar küçük olursa olsun aynı güçle itiyor. Veriden gelen çekiş bundan zayıfsa katsayı sıfırda duruyor.

**Geometri bakışı:** cezalı problem, "katsayılar bir bütçeyi aşmasın" kısıtıyla aynıdır: Ridge için $\beta_1^2 + \beta_2^2 \le t$ (çember), Lasso için $\lvert\beta_1\rvert + \lvert\beta_2\rvert \le t$ (elmas). Çözüm, OLS noktasının etrafındaki eşit hata elipslerinin bu bölgeye ilk değdiği nokta. Elmasın sivri **köşeleri eksenlerin üzerinde**; elips büyük ihtimalle önce bir köşeye değer ve köşede bir katsayı tam 0'dır. Çemberin köşesi yok, temas noktası neredeyse hiç eksene denk gelmez.

<!-- sim -->

## Seyreklik (sparsity) neden değerli?

Lasso'nun sıfırları bir yan etki değil, çoğu zaman asıl amaç:
- **Yorumlanabilirlik:** 300 değişken yerine 25 değişkenli bir model ekipçe okunabilir.
- **Hız ve maliyet:** canlı sistemde 25 değişkeni hesaplamak, toplamak ve izlemek 300'den ucuz.
- **Genelleme:** gürültü değişkenleri sıfırlanınca varyans düşer.

**Uyarı:** Lasso'nun seçtiği değişkenler "gerçekten önemli olanlar" demek değildir. İki değişken birbirine çok benziyorsa Lasso genelde birini rastgeleye yakın seçer, ötekini atar; verinin biraz değişmesi seçimi değiştirebilir. Seçimi yorumlamadan önce bootstrap ile kararlılığına bak ([Feature selection](#ozellik-secimi)).

## Gerçek veriyle: scikit-learn diabetes verisi

442 hasta, 10 ölçeklenmiş değişken (yaş, cinsiyet, BMI, tansiyon ve 6 kan değeri), hedef bir yıl sonraki hastalık ilerlemesi. s1 (toplam kolesterol) ile s2 (LDL) arasındaki korelasyon **0,90**.

| Model | s1 | s2 | Sıfır olmayan katsayı | 5-fold CV RMSE |
|---|---|---|---|---|
| OLS | −37,7 | +22,7 | 10 | 54,53 |
| Ridge, α = 10 | −11,3 | +1,8 | 10 | 54,50 |
| Lasso, α = 1 | −4,8 | 0 | 7 | 54,47 |
| Lasso, α = 10 | 0 | 0 | 4 (BMI, tansiyon, s3, s5) | 57,12 |

OLS'de birbirine çok benzeyen iki kolesterol ölçüsü zıt işaretli, büyük katsayılar alıyor: birbirini götüren iki kuvvet ([multicollinearity](#model-secimi)). Ridge ikisini de küçültüp sakinleştiriyor. Lasso α = 1'de üç değişkeni atıp **aynı doğrulukla** 7 değişkene iniyor. α = 10'da 4 değişken kalıyor ama hata belirgin artıyor: fazla sadelik.

## λ'yı seçmek

$\lambda$ bir hyperparameter: eğitim verisiyle değil **cross-validation** ile seçilir ([Cross-validation](#capraz-dogrulama)). `LassoCV` ve `RidgeCV` bir $\lambda$ ızgarasını tarar. Diabetes verisinde `LassoCV` α ≈ 0,85 seçiyor (8 değişken), `RidgeCV` α ≈ 1,8.

**1-SE kuralı:** en düşük CV hatasını veren $\lambda$ yerine, hatası bundan en fazla bir standart hata büyük olan **en sade** modeli seç. Doğrulukta neredeyse hiç kayıp yok, model daha sade ve daha kararlı.

<!-- sim:regpath -->

## Ölçekleme neden şart?

Ceza katsayıların büyüklüğüne bakar, büyüklük de birime bağlıdır. Gelir TL ile ölçülürse katsayısı çok küçüktür (her 1 TL'nin etkisi), yaş yıl ile ölçülürse büyüktür. Ceza bu yüzden yaşı haksız yere çok, geliri hiç cezalandırmaz. Gelir bin TL'ye çevrilse katsayısı 1.000 kat büyür ve aynı değişken bu kez ağır cezalanır. Standartlaştırma (her değişken ortalama 0, standart sapma 1) herkesi aynı ölçüye getirir ([Ölçekleme](#olcekleme)).

## Bayesçi bakış

Ridge, katsayılara $N(0, \tau^2)$ prior'ı koymakla; Lasso, Laplace prior'ı koymakla aynıdır: regularized çözüm MAP tahminidir. $\lambda$ büyüdükçe prior "katsayılar sıfıra yakındır" inancında daha ısrarcı olur ([Bayesçi ve frekansçı](#bayes-frekansci)).

## Python

```python
from sklearn.datasets import load_diabetes
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge, Lasso, ElasticNet, LassoCV, RidgeCV
from sklearn.model_selection import KFold, cross_val_score
import numpy as np, pandas as pd

X, y = load_diabetes(return_X_y=True, as_frame=True)
cv = KFold(5, shuffle=True, random_state=0)

rows = {}
for name, m in [('ridge_10', Ridge(alpha=10)), ('lasso_1', Lasso(alpha=1)),
                ('enet', ElasticNet(alpha=1, l1_ratio=0.5))]:
    p = make_pipeline(StandardScaler(), m)       # ölçekleme pipeline içinde: leakage yok
    rmse = -cross_val_score(p, X, y, cv=cv, scoring='neg_root_mean_squared_error').mean()
    coef = p.fit(X, y)[-1].coef_
    rows[name] = {'cv_rmse': rmse, 'nonzero': int((coef != 0).sum())}
pd.DataFrame(rows).T

lasso = make_pipeline(StandardScaler(), LassoCV(cv=cv)).fit(X, y)
lasso[-1].alpha_                                   # ≈ 0.85
pd.Series(lasso[-1].coef_, index=X.columns).round(1)
```

scikit-learn'de `alpha` bu sayfadaki $\lambda$'dır (Lasso kaybı $\frac{1}{2n}\text{SSE} + \alpha\sum\lvert\beta\rvert$), Elastic Net'te `l1_ratio` L1 payıdır. Lojistik regresyonda ise ceza `C = 1/λ` ile verilir.

## Sık yapılan hatalar

- **Ölçeklemeden cezalandırmak:** ceza birime bağlı olur; sonuç birim seçimiyle değişir.
- **Scaler'ı bütün veriye fit edip sonra CV yapmak:** test kat'ının bilgisi sızar; pipeline kullan ([Data leakage](#leakage)).
- **Sabit terimi cezalandırmak:** kütüphaneler bunu yapmaz; elle yazılan kodda unutulabilir.
- **Lasso'nun seçimini nedensel önem sanmak:** korelasyonlu değişkenlerden hangisinin seçileceği kararsızdır.
- **Regularized katsayıların p-value'sunu klasik yolla hesaplamak:** shrinkage yanlılık getirir, OLS formülleri geçerli değildir.

## Kendini dene

<details><summary><b>1. Bağımsız ve ölçekli değişkenlerde OLS katsayıları (2; −0,3; 0,8), λ = 0,4. Ridge ve Lasso katsayıları kaç olur?</b></summary>

Ridge: $\hat\beta/1{,}4$ = **(1,43; −0,21; 0,57)**. Lasso: her birinden 0,4 çıkar, işareti koru, 0'ın altına inen sıfır: **(1,6; 0; 0,4)**.
</details>

<details><summary><b>2. Neden Lasso değişken seçebiliyor da Ridge seçemiyor?</b></summary>

L1 cezasının itişi katsayının büyüklüğünden bağımsız (sabit $\lambda$); küçük katsayıları tam sıfıra kadar götürür. L2'nin itişi $2\lambda\beta$, sıfıra yaklaştıkça kaybolur. Geometride: elmasın köşeleri eksenlerde, çemberin köşesi yok.
</details>

<details><summary><b>3. scikit-learn LogisticRegression'da C = 100 ile C = 0,01 arasındaki fark ne?</b></summary>

$C = 1/\lambda$. **C = 100** zayıf ceza (neredeyse cezasız model), **C = 0,01** çok güçlü ceza (katsayılar sıfıra yakın, model çok sade).
</details>

<details><summary><b>4. Birbirine 0,95 korelasyonlu iki değişken var ve ikisinin de modelde kalmasını istiyorsun. Lasso mu, Elastic Net mi?</b></summary>

**Elastic Net.** Lasso korelasyonlu gruptan genelde birini seçer; Elastic Net'in L2 kısmı grubu birlikte tutar ve etkiyi aralarında paylaştırır.
</details>

<details><summary><b>5. CV hatası λ = 0,05'te 10,2 (standart hata 0,4), λ = 0,3'te 10,5. 1-SE kuralı hangisini seçer?</b></summary>

Eşik $10{,}2 + 0{,}4 = 10{,}6$. λ = 0,3'ün hatası (10,5) eşiğin altında ve daha sade: **λ = 0,3**.
</details>

## Bu konu neden var?

Bir müşteri tablosu kolayca 500 feature'a çıkar: 50 ham değişken, her biri için 3 zaman penceresi, oranlar, farklar, kategori payları. Hepsini modele vermek cazip ama birkaç sorunu var:

- **Overfitting:** feature sayısı arttıkça modelin gürültüde örüntü bulma şansı artar. 1.000 rastgele sütun içinde, hedefle şans eseri korele olan birkaç tane her zaman vardır.
- **Maliyet:** her feature canlıda hesaplanmalı, izlenmeli, bozulduğunda düzeltilmeli. Bir feature'ın veri kaynağı değişirse model bozulur.
- **Yorumlanabilirlik:** 15 feature'lı bir modeli bir iş birimine anlatmak mümkün, 500'lü bir modeli değil.
- **Mesafe tabanlı modeller:** yüksek boyutta bütün noktalar birbirine benzer uzaklıkta olur (curse of dimensionality, bkz. [k-NN](#knn)).

Feature selection, bu feature'lardan işe yarayanları seçmenin yöntemleridir. Üç ana aile var: **filter**, **wrapper** ve **embedded**.

> **Gerçek hayatta:** 2002'de genetik verilerle kanser sınıflandırması üzerine yayımlanan birkaç makale, binlerce genden birkaç düzinesini seçerek neredeyse mükemmel doğruluk raporladı. Ambroise ve McLachlan aynı yöntemleri yeniden incelediğinde, gen seçiminin cross-validation'ın **dışında**, bütün veri üzerinde yapıldığını gösterdi: doğru yapıldığında hata oranları çok daha yüksekti. Bu "selection bias", aşağıdaki simülasyonun konusu.

## Üç yaklaşım

| | Filter | Wrapper | Embedded |
|---|---|---|---|
| Mantık | Her feature'a modelden bağımsız bir istatistiksel skor | Farklı feature alt kümeleriyle modeli eğit, en iyisini seç | Model eğitilirken seçim yapar |
| Hız | Çok hızlı | Yavaş | Orta |
| Overfit riski | Düşük | Yüksek | Orta |
| Etkileşimi yakalar mı? | Hayır | Evet | Kısmen |
| Örnek | Variance threshold, korelasyon, ANOVA F, ki-kare, mutual information | Forward, backward, RFE | Lasso, ağaç importance |

Filter yöntemleri modelden bağımsızdır. Bu yüzden seçilen set, kullanacağın algoritma için en iyi set olmayabilir.

## Filter yöntemleri

### Variance threshold

Neredeyse hiç değişmeyen feature'lar bilgi taşımaz. Müşterilerin %99,8'inde 0 olan bir kolon, en fazla 2/1.000 müşteri hakkında bir şey söyler. İlk temizlik adımı: varyansı (ya da en sık değerin oranı) bir eşiğin altında olanları at.

### Hedefle ilişki

| Feature türü | Hedef türü | İstatistik |
|---|---|---|
| Numerik | Numerik | Pearson / Spearman korelasyon, F-test |
| Numerik | Kategorik | ANOVA F-testi |
| Kategorik | Kategorik | Ki-kare testi |
| Her türlü | Her türlü | **Mutual information** |

Korelasyon sadece **doğrusal** ilişkiyi ölçer. $y = x^2$ ve $x$, $-1$ ile $1$ arasında simetrikse korelasyon **0** çıkar, ama $y$ tamamen $x$ tarafından belirleniyor. Korelasyon filtresi bu feature'ı atar.

### Mutual information

$$I(X; Y) = \sum_{x, y} p(x, y)\, \log_2 \frac{p(x, y)}{p(x)\,p(y)}$$

- $X$: bir özellik, $Y$: hedef; $x$, $y$: aldıkları değerler.
- $p(x, y)$: ikisinin birlikte görülme olasılığı; $p(x)$, $p(y)$: her birinin tek başına olasılığı.
- $I(X; Y)$: mutual information, bit cinsinden. 0 ise $X$, $Y$ hakkında hiçbir şey söylemez.

"$X$'i bilmek, $Y$ hakkındaki belirsizliği kaç bit azaltır?" X ile Y bağımsızsa $p(x,y) = p(x)p(y)$ ve her terim sıfırdır. Doğrusal olmayan ilişkileri de yakalar.

**Çözümlü örnek:** 200 müşteri; X = "son 3 ayda şikâyet etti mi", Y = churn.

| | Churn yok | Churn | Toplam |
|---|---|---|---|
| Şikâyet yok | 90 | 10 | 100 |
| Şikâyet var | 50 | 50 | 100 |
| Toplam | 140 | 60 | 200 |

Olasılıklar: $p(\text{yok}, \text{yok}) = 0{,}45$, $p(\text{yok}, \text{churn}) = 0{,}05$, $p(\text{var}, \text{yok}) = 0{,}25$, $p(\text{var}, \text{churn}) = 0{,}25$. Marjinaller: $p(X) = 0{,}5 / 0{,}5$, $p(Y) = 0{,}7 / 0{,}3$.

- $0{,}45 \log_2 \frac{0{,}45}{0{,}5 \cdot 0{,}7} = 0{,}45 \log_2 1{,}286 = 0{,}163$
- $0{,}05 \log_2 \frac{0{,}05}{0{,}5 \cdot 0{,}3} = 0{,}05 \log_2 0{,}333 = -0{,}079$
- $0{,}25 \log_2 \frac{0{,}25}{0{,}5 \cdot 0{,}7} = 0{,}25 \log_2 0{,}714 = -0{,}121$
- $0{,}25 \log_2 \frac{0{,}25}{0{,}5 \cdot 0{,}3} = 0{,}25 \log_2 1{,}667 = 0{,}184$

Toplam $I = $ **0,147 bit**. Churn'ün tek başına belirsizliği (entropy) $H(Y) = 0{,}881$ bit; şikâyet bilgisi bunun yaklaşık %17'sini gideriyor.

### Gereksiz (redundant) feature'lar

İki feature hedefle ayrı ayrı güçlü ilişkili olabilir ama birbirinin kopyası olabilir: "ay sonu bakiye" ve "ortalama bakiye" arasında korelasyon 0,98. Filter yöntemleri ikisini de seçer; ikincisi neredeyse hiçbir yeni bilgi getirmez. Basit çözüm: birbiriyle korelasyonu (ya da VIF'i, bkz. [Model seçimi](#model-secimi)) çok yüksek olan çiftlerden, hedefle ilişkisi daha zayıf olanı at. mRMR (minimum redundancy maximum relevance) bunu sistematik yapar.

## Wrapper yöntemleri

### Forward selection

Boş setle başla; her adımda, eklenince CV skorunu en çok artıran feature'ı ekle; artış durunca dur.

**Çözümlü örnek:** üç aday feature: A (gelir), B (yaş), C (ürün sayısı). CV AUC:

| Adım | Denenen setler | CV AUC | Seçilen |
|---|---|---|---|
| 1 | {A}, {B}, {C} | 0,70, 0,65, 0,60 | **A** |
| 2 | {A, B}, {A, C} | 0,74, 0,78 | **C** |
| 3 | {A, C, B} | 0,77 | Dur: B eklenince skor düştü |

Dikkat: 1. adımda C en zayıf feature'dı ama A ile birlikte B'den daha çok katkı yaptı. Muhtemelen B'nin bilgisi A ile örtüşüyor (yaş ve gelir korele), C ise yeni bir bilgi getiriyor. Filter yöntemleri bunu göremez; wrapper'lar feature'ları **birlikte** değerlendirir.

**Backward elimination** tersini yapar: hepsiyle başla, her adımda çıkarılınca skoru en az düşüreni çıkar. **RFE** (recursive feature elimination) her turda modeli eğitip katsayısı ya da importance'ı en düşük olanları atar; **RFECV** kaç feature'da durulacağını CV ile seçer.

**Bedeli:** $p$ feature ile forward selection yaklaşık $p^2/2$ model eğitimi gerektirir ($p = 500$ için ~125.000), ve bu kadar çok karşılaştırma yapınca CV skorunda şans eseri yüksek çıkan setleri seçme (overfitting to the validation set) riski büyür.

## Embedded yöntemler

### Lasso (L1)

Lasso, katsayıların mutlak değerlerinin toplamını cezalandırır: $\text{loss} + \lambda \sum |\beta_j|$. L1 cezasının köşeli şekli yüzünden bazı katsayılar **tam olarak sıfır** olur: o feature'lar modelden çıkar. $\lambda$ büyüdükçe daha çok feature sıfırlanır. (Neden tam sıfır olduğu: [Regularization](#regularization).)

Dikkat edilecekler: feature'lar ölçeklenmiş olmalı (yoksa ceza birimlere göre işler, bkz. [Ölçekleme](#olcekleme)); birbirine çok korele iki feature'dan Lasso genelde birini rastgele seçer, diğerini sıfırlar (Elastic Net ikisini birlikte tutmaya meyillidir).

### Ağaç importance'ları ve tuzağı

Random forest ve gradient boosting her feature için bir **impurity importance** verir: o feature'la yapılan split'lerin toplam kazancı. Hızlı ama **yanlı**: çok sayıda farklı değeri olan feature'lar (müşteri ID, sürekli değişkenler) split için çok fırsat sunduğu için, hiçbir bilgi taşımasalar bile yüksek importance alabilir.

**Permutation importance** bu yanlılığı düzeltir: modeli eğit, sonra **test setinde** bir feature'ın değerlerini karıştır ve skordaki düşüşü ölç.

**Örnek:** modelin test AUC'si 0,80.
- "Gelir" karıştırılınca AUC 0,72: importance **0,08**.
- "Müşteri ID" karıştırılınca AUC 0,80: importance **0**. Impurity importance'ta üst sıralarda olsa bile modelin test performansına katkısı yok.

Korele feature'larda permutation importance da yanıltabilir: biri karıştırılınca model diğerinden aynı bilgiyi alır ve ikisi de önemsiz görünür. SHAP değerleri bunun bir alternatifidir (bkz. [SHAP ve LIME](#shap-lime)).

## Seçim mutlaka CV'nin içinde

Feature selection da bir **öğrenme** adımıdır: hedefe bakarak karar verir. Bu yüzden imputation ve ölçekleme gibi, sadece train verisinde yapılmalıdır. Bütün veride feature seçip sonra cross-validation yaparsan, test fold'ları seçimi zaten etkilemiş olur.

<!-- sim -->

Simülasyonda hiçbir feature'da sinyal yokken, seçimi CV'nin dışında yapan analist %85-95 doğruluk raporluyor. Doğru yapıldığında (seçim her fold'un içinde) doğruluk %50: yazı tura. Bu fark, feature sayısı örnek sayısından çok büyük olduğunda (genomik, metin, geniş müşteri tabloları) en büyüktür.

## Stabilite

Aynı yöntemi biraz farklı bir veriyle (bootstrap örnekleri) tekrar çalıştırınca farklı feature'lar seçiliyorsa, seçilen set güvenilir değildir. Pratik bir kontrol: seçimi 50 bootstrap örneğinde tekrarla ve her feature'ın kaç kez seçildiğini say. %80'den fazla seçilenler sağlam; %30 seçilenler büyük ihtimalle gürültü. (Stability selection ve Boruta bu fikri sistematik hale getirir.)

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Seçim bütün veride, sonra CV | CV skoru şüpheli derecede yüksek, canlıda düşük | Seçimi pipeline'a koy, her fold'da yeniden yap |
| Korelasyon filtresi doğrusal olmayan ilişkiyi kaçırıyor | Önemli bir feature atıldı | Mutual information, ya da model tabanlı seçim |
| Birbirinin kopyası feature'lar | Model kararsız, importance'lar bölünmüş | Korelasyon / VIF ile ele, mRMR |
| ID benzeri feature'lar impurity importance'ta üst sırada | Anlamsız feature'lar seçiliyor | Permutation importance (test setinde) |
| Wrapper ile yüzlerce aday | Çok yavaş, validation'a overfit | Önce filter ile daralt, sonra wrapper |
| Her çalıştırmada farklı set | Seçim kararsız | Bootstrap stabilite analizi |

## ML'de nerede karşına çıkar

- **Geniş müşteri tabloları:** yüzlerce türetilmiş feature'dan canlıya taşınacak 20-50 tanesini seçmek.
- **Kredi skorlama:** IV ile ön eleme, sonra stepwise lojistik regression (bkz. [Kodlama](#kodlama), WoE ve IV).
- **Genomik ve metin:** feature sayısı örnek sayısından çok büyük; seçim neredeyse zorunlu, selection bias riski en yüksek.
- **Model izleme:** az feature'lı bir model, canlıda hangi verinin bozulduğunu anlamayı kolaylaştırır.

## Python

```python
import numpy as np
from sklearn.feature_selection import (VarianceThreshold, SelectKBest, f_classif, mutual_info_classif,
                                       SequentialFeatureSelector, RFECV, SelectFromModel)
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import cross_val_score, StratifiedKFold

cv = StratifiedKFold(5, shuffle=True, random_state=0)

# Filter: seçim pipeline'ın içinde, her fold'da yeniden yapılır
pipe = Pipeline([("var", VarianceThreshold(0.0)),
                 ("sel", SelectKBest(mutual_info_classif, k=20)),
                 ("sc", StandardScaler()),
                 ("clf", LogisticRegression(max_iter=1000))])
cross_val_score(pipe, X, y, cv=cv, scoring="roc_auc").mean()   # dürüst

# YANLIŞ: önce bütün veride seç, sonra CV (selection bias)
X_sel = SelectKBest(f_classif, k=20).fit_transform(X, y)
cross_val_score(LogisticRegression(max_iter=1000), X_sel, y, cv=cv).mean()   # iyimser

# Wrapper: forward selection, RFECV
sfs = SequentialFeatureSelector(LogisticRegression(max_iter=1000), n_features_to_select="auto",
                                tol=0.002, direction="forward", scoring="roc_auc", cv=cv)
rfecv = RFECV(RandomForestClassifier(n_estimators=200, random_state=0), step=5, cv=cv, scoring="roc_auc")

# Embedded: Lasso ile seçim (ölçekleme şart)
lasso_sel = Pipeline([("sc", StandardScaler()),
                      ("sel", SelectFromModel(LogisticRegression(penalty="l1", C=0.1, solver="liblinear"))),
                      ("clf", LogisticRegression(max_iter=1000))])

# Permutation importance: test setinde
rf = RandomForestClassifier(n_estimators=300, random_state=0).fit(X_train, y_train)
pi = permutation_importance(rf, X_test, y_test, scoring="roc_auc", n_repeats=10, random_state=0)
sorted(zip(pi.importances_mean, feature_names), reverse=True)[:15]

# Stabilite: bootstrap'ta seçilme sıklığı
rng = np.random.default_rng(0); counts = np.zeros(X.shape[1])
for _ in range(50):
    idx = rng.integers(0, len(y), len(y))
    counts += SelectKBest(mutual_info_classif, k=20).fit(X[idx], y[idx]).get_support()
stable = np.where(counts / 50 > 0.8)[0]
```

## Sık yapılan hatalar

- **Seçimi CV'nin dışında yapmak:** en yaygın ve en pahalı hata.
- **Sadece korelasyona bakmak:** doğrusal olmayan ilişkiler kaçar.
- **Impurity importance'a güvenmek:** yüksek kardinaliteli feature'ları kayırır.
- **Lasso'dan önce ölçeklememek:** seçim birimlere göre yapılır.
- **Test setinde seçim yapıp test setinde raporlamak:** test seti artık bağımsız değildir.
- **"Önemli değil" çıkan bir feature'ın nedensel olarak etkisiz olduğunu sanmak:** başka bir feature aynı bilgiyi taşıyor olabilir.

## Kendini test et

<details><summary><b>1. 100 örnek ve 5.000 gen var, hedef rastgele. Bir analist en korele 50 geni bütün veride seçip 10-fold CV ile %92 doğruluk raporluyor. Ne söylersin?</b></summary>

Selection bias. 5.000 gürültü feature'ı içinde, 100 örneğin etiketiyle şans eseri korele olan 50 tane her zaman bulunur; seçim bütün veride yapıldığı için CV'nin test fold'ları da seçime katıldı. Seçimi her fold'un içinde (pipeline ile) tekrarla; gerçek doğruluk büyük ihtimalle %50 civarındadır.
</details>

<details><summary><b>2. $x$, −2 ile 2 arasında simetrik dağılmış, $y = x^2 + \text{küçük gürültü}$. Korelasyon filtresi ve mutual information bu feature için ne der?</b></summary>

Korelasyon ≈ **0** (pozitif ve negatif $x$'ler birbirini götürür), korelasyon filtresi feature'ı atar. Mutual information **yüksek** çıkar, çünkü $x$'i bilmek $y$'yi neredeyse tamamen belirler. Doğrusal olmayan ilişkiler için MI ya da model tabanlı seçim gerekir.
</details>

<details><summary><b>3. Forward selection: {A} 0,72, {B} 0,71, {C} 0,65. İkinci adımda {A, B} 0,73, {A, C} 0,76. Üçüncü adımda {A, C, B} 0,76. Hangi set seçilir, B neden alınmaz?</b></summary>

1. adımda A, 2. adımda C seçilir ({A, C} = 0,76). 3. adımda B eklenince skor artmıyor (0,76): dur. Seçilen set **{A, C}**. B tek başına güçlüydü (0,71) ama bilgisi muhtemelen A ile örtüşüyor; A varken yeni bir şey katmıyor.
</details>

<details><summary><b>4. Bir random forest'ta en önemli feature "müşteri_no" çıktı (impurity importance). Permutation importance'ı test setinde 0,000. Hangisine güvenirsin, neden?</b></summary>

**Permutation importance'a.** Müşteri numarası her müşteride farklı bir değer; ağaç onunla train setinde çok sayıda "kazançlı" split yapabilir (ezber), bu yüzden impurity importance yüksek. Ama test setinde karıştırılınca performans hiç değişmiyor: modelin genelleşen bilgisine katkısı yok. Bu kolonu modelden çıkar.
</details>

<details><summary><b>5. Bir tabloda X = 0 ise Y'nin dağılımı %50 / %50, X = 1 ise de %50 / %50. Mutual information nedir?</b></summary>

$Y$'nin dağılımı $X$'e bağlı değil: $p(x, y) = p(x)p(y)$, her log terimi $\log_2 1 = 0$. **I = 0 bit.** $X$'i bilmek $Y$ hakkında hiçbir şey söylemiyor.
</details>

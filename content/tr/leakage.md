## Bu konu neden var?

**Data leakage**, modelin eğitim sırasında, tahmin anında **gerçekte erişemeyeceği** bir bilgiyi kullanmasıdır. Sonuç her zaman aynıdır: validation skorları harika, canlıdaki performans hayal kırıklığı. En tehlikeli yanı, hiçbir hata mesajı vermemesi: kod çalışır, metrikler güzel görünür, model yayına alınır.

Belirtisi: **"gerçek olamayacak kadar iyi"** skor. Bir churn modelinde AUC 0,99, bir fraud modelinde recall %98, bir satış tahmininde hata %1: bunları görünce ilk soru "hangi feature geleceği biliyor?" olmalı.

> **Gerçek hayatta:** Bir hastanede zatürre hastalarının ölüm riskini tahmin eden bir model üzerine yapılan klasik bir çalışmada (Caruana ve arkadaşları), model "astımı olan hastaların riski daha düşük" diye öğrendi. Sebep: astımlı zatürre hastaları doğrudan yoğun bakıma alınıyordu ve bu yoğun tedavi riskleri düşürüyordu. Veri, tedavinin **sonucunu** içeriyordu; model bunu hastanın özelliği sandı. Bu model triyaj için kullanılsaydı, astımlı hastalar en riskli oldukları halde "düşük riskli" diye eve gönderilebilirdi.

## Sızıntı türleri

### 1. Target leakage: hedefin sonucu olan feature

Feature, hedef olay gerçekleştikten **sonra** (ya da hedefin bir parçası olarak) oluşuyor.

**Örnek:** başvuru anında kredi temerrüdünü tahmin eden bir model için aday feature'lar. Her biri için soru: "Bu bilgi kredi kararı verilirken var mıydı?"

| Feature | Ne zaman bilinir? | Kullanılabilir mi? |
|---|---|---|
| Başvurudaki gelir | Başvuru anında | Evet |
| Son 12 aydaki gecikme sayısı (başvuru öncesi) | Başvuru anında | Evet |
| "Takibe düştü" bayrağı | Temerrütten sonra | **Hayır**: hedefin kendisi |
| Tahsilat ekibinin arama sayısı | Gecikme başladıktan sonra | **Hayır** |
| Hesap kapanış nedeni | Hesap kapandıktan sonra | **Hayır** |
| Son güncellenmiş gelir (tablodaki şu anki değer) | Bugün; başvurudan sonra değişmiş olabilir | **Dikkat**: başvuru anındaki değeri kullan |

Son satır en sinsi olanı: veri tabanında müşterinin **bugünkü** değeri tutuluyorsa ve geçmişe dönük bir eğitim seti kurarken bu değer kullanılıyorsa, model "temerrüde düştükten sonra geliri güncellenmiş" müşterilerden öğrenir.

### 2. Train-test contamination: ön işleme bütün veride

Hedefi ya da test verisini kullanan herhangi bir adım, bütün veride yapılıp sonra bölünürse:

| Adım | Sızıntının büyüklüğü |
|---|---|
| Ölçekleme (ortalama, standart sapma) | Genelde küçük |
| Imputation (median, kNN) | Küçük-orta |
| Feature selection (hedefe bakarak) | **Çok büyük** (bkz. [Feature selection](#ozellik-secimi): gürültüden %90 doğruluk) |
| Target encoding | **Çok büyük** (bkz. [Kodlama](#kodlama)) |
| SMOTE / oversampling | Büyük (bkz. [Dengesiz veri](#dengesiz-veri)) |
| PCA, clustering feature'ları | Küçük-orta |
| Hiperparametre tuning'i test setinde | Orta-büyük: test seti artık bağımsız değil |

### 3. Temporal leakage: gelecekten bilgi

- **Zaman serisinde rastgele split:** 15 Mart'ı tahmin ederken 14 ve 16 Mart train'de. Gerçekte 16 Mart'ı bilemezsin.
- **Agregasyon penceresi:** 1 Ocak'ta yapılacak churn tahmini için "Aralık-Şubat şikâyet sayısı" feature'ı, Ocak ve Şubat'ı da içeriyor.
- **Backward fill:** eksik bir değeri sonraki değerle doldurmak.
- **Hedefin tanımı ile feature penceresinin çakışması:** "önümüzdeki 30 günde churn" hedefi için feature'lar, tahmin tarihinden sonraki günleri içermemeli.

**Doğru zaman düzeni:**

```
|--- feature penceresi ---|  tahmin anı  |--- hedef penceresi ---|
   (örn. son 90 gün)          (t)          (örn. sonraki 30 gün)
```

Feature'lar sadece $t$'den önceki veriden, hedef sadece $t$'den sonrakinden hesaplanır. Bütün eğitim seti, farklı $t$'ler için bu kurala uyarak kurulur (point-in-time correct). Değerlendirme de zamana göre yapılır: geçmiş aylarla eğit, sonraki aylarla test et.

### 4. Group leakage: aynı varlık hem train'de hem test'te

Bir müşterinin 12 aylık snapshot'ı, bir hastanın 30 röntgeni, bir cihazın binlerce sensör okuması. Satırları rastgele bölersen aynı müşterinin bazı kayıtları train'de, bazıları test'te olur. Model **müşteriyi tanımayı** öğrenir (sabit özelliklerinden), hedefi tahmin etmeyi değil. Canlıda yeni müşteriler gelir ve bu bilgi işe yaramaz.

Çözüm: **GroupKFold** / `GroupShuffleSplit`: bir müşterinin bütün kayıtları aynı fold'a gider.

<!-- sim -->

### 5. Diğer kaynaklar

- **Duplicate'ler:** aynı kayıt hem train'de hem test'te (veri birleştirme hataları, tekrar eden işlemler).
- **ID ve sıralama:** satır numarası ya da ID, verinin nasıl toplandığına bağlı olarak hedefle korele olabilir (önce bütün fraud'lar, sonra normaller yüklenmiş).
- **Veri toplama süreci:** bir hastalık görüntü veri setinde hastalıklı görüntülerin hepsi bir hastaneden, sağlıklıların hepsi başka bir hastaneden geliyorsa, model hastaneyi (cihaz markası, görüntü üstündeki işaretler) tanımayı öğrenir.

## Sızıntıyı nasıl yakalarsın?

1. **Şüpheci ol:** beklenenden çok iyi bir skor, önce sızıntı olarak ele alınır.
2. **Feature importance'a bak:** tek bir feature modelin neredeyse bütün gücünü taşıyorsa, o feature'ın nereden geldiğini incele.
3. **Her feature için "ne zaman bilinir?" tablosu yap:** yukarıdaki temerrüt tablosu gibi.
4. **Zamana göre değerlendir:** geçmişle eğit, gelecekle test et. Rastgele split'e göre skor çok düşüyorsa, ya temporal leakage vardır ya da dağılım kayıyordur; ikisi de bilinmesi gereken şeyler.
5. **Adversarial validation:** train ve test satırlarını ayırt eden bir model kur. Kolayca ayırt edebiliyorsa (AUC ≫ 0,5), hangi feature'lar ayırt ediyor ona bak: zaman damgası, ID, değişmiş bir tanım.
6. **Canlı simülasyonu:** modeli, tahmin anındaki veriyle (data warehouse'un o günkü kopyası ya da point-in-time join) yeniden skorla ve karşılaştır.

## Çözüm: pipeline

Dönüşümler her fold'un **yalnızca eğitim kısmında** öğrenilir. sklearn'in `Pipeline`'ı, `fit` sırasında her adımı train verisiyle fit eder, `predict` sırasında öğrenilen parametreleri uygular; cross-validation'da her fold için bunu yeniden yapar.

```python
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV

pipe = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
    ("clf", LogisticRegression(max_iter=1000)),
])
grid = GridSearchCV(pipe, {"clf__C": [0.01, 0.1, 1, 10]}, cv=5, scoring="roc_auc")
grid.fit(X_train, y_train)
```

Ve bir **holdout** test seti: en başta ayır, bütün deneyler bittikten sonra **bir kez** kullan. Test setine bakıp model değiştirdiğin her seferinde, test seti biraz daha validation setine dönüşür.

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Hedefin sonucu olan feature | Tek bir feature'ın importance'ı çok yüksek, AUC ~0,99 | "Ne zaman bilinir?" tablosu; feature'ı çıkar ya da tahmin anındaki değerini kullan |
| Ön işleme split'ten önce | CV canlıdan iyi | Pipeline |
| Zaman serisinde rastgele split | Canlıda performans düşüyor | TimeSeriesSplit, zaman bazlı holdout |
| Aynı müşterinin kayıtları her iki tarafta | Rastgele CV, GroupKFold'dan çok iyi | GroupKFold |
| Bugünkü değerlerle geçmiş eğitim seti | Canlıda bazı feature'ların dağılımı farklı | Point-in-time join, snapshot tabloları, feature store |
| Test setine defalarca bakmak | Test skoru zamanla "iyileşiyor" | Tek kullanımlık holdout; tuning sadece CV ile |
| Veri kaynağı hedefle korele | Model kaynağı (hastane, cihaz) tanıyor | Kaynağa göre grup split; kaynak feature'larını incele |

## ML'de nerede karşına çıkar

- **Churn ve kredi:** hedefin sonucu olan feature'lar (kapanış nedeni, tahsilat), bugünkü değerlerle kurulmuş tarihsel tablolar.
- **Fraud:** chargeback ve inceleme sonucu feature'ları, fraud olarak işaretlendikten sonra oluşan bilgiler.
- **Zaman serisi ve talep tahmini:** rastgele split, gelecekteki fiyat ya da kampanya bilgisi.
- **Tıbbi görüntü ve sağlık:** aynı hastanın birden çok görüntüsü, tedavinin sonucunu içeren değişkenler.
- **Kaggle yarışmaları:** sızıntılar o kadar sık ki "leak" yarışmaların kendi terimi oldu; ama canlıda işe yarayan bir modelde yeri yoktur.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.model_selection import (GroupKFold, TimeSeriesSplit, cross_val_score,
                                     StratifiedKFold, cross_val_predict)
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

model = HistGradientBoostingClassifier()

# Group leakage kontrolü: rastgele CV ile GroupKFold'u karşılaştır
rand = cross_val_score(model, X, y, cv=StratifiedKFold(5, shuffle=True, random_state=0), scoring="roc_auc")
grp = cross_val_score(model, X, y, cv=GroupKFold(5), groups=df["musteri_id"], scoring="roc_auc")
rand.mean(), grp.mean()          # büyük fark = aynı müşteri iki tarafta

# Zaman bazlı değerlendirme (satırlar zamana göre sıralı olmalı)
order = np.argsort(df["tarih"].to_numpy())
tscv = TimeSeriesSplit(n_splits=5)
cross_val_score(model, X.iloc[order], y.iloc[order], cv=tscv, scoring="roc_auc")

# Point-in-time doğru feature: sadece tahmin anından önceki işlemler
def features_at(tx, customer_ids, t, days=90):
    w = tx[(tx["tarih"] < t) & (tx["tarih"] >= t - pd.Timedelta(days=days))]
    return w.groupby("musteri_id")["tutar"].agg(["count", "sum"]).reindex(customer_ids).fillna(0)

# Adversarial validation: train ile test ayırt edilebiliyor mu?
Xa = pd.concat([X_train, X_test]); ya = np.r_[np.zeros(len(X_train)), np.ones(len(X_test))]
p = cross_val_predict(RandomForestClassifier(n_estimators=200, random_state=0), Xa, ya, cv=5,
                      method="predict_proba")[:, 1]
roc_auc_score(ya, p)              # ~0.5 iyi; 0.8+ ise hangi feature ayırıyor, bak
rf = RandomForestClassifier(n_estimators=200, random_state=0).fit(Xa, ya)
sorted(zip(rf.feature_importances_, Xa.columns), reverse=True)[:10]

# Şüpheli tek feature: tek başına AUC'si
{c: roc_auc_score(y, X[c].fillna(X[c].median())) for c in X.columns}
```

## Sık yapılan hatalar

- **"Skor yüksek, demek ki model iyi" demek.** Önce sızıntı ara.
- **Ön işlemeyi (ölçekleme, encoding, seçim, resampling) split'ten önce yapmak.**
- **Zaman serisinde ya da zamana bağlı problemlerde rastgele split.**
- **Tekrar eden varlıkları (müşteri, hasta, cihaz) görmezden gelmek.**
- **Veri tabanının bugünkü hâliyle tarihsel eğitim seti kurmak.**
- **Test setini tuning için kullanmak.**

## Kendini test et

<details><summary><b>1. Churn modeli için "son 30 günde müşteri hizmetlerini arama sayısı" feature'ı var. Hedef "önümüzdeki 30 günde hesabını kapattı mı". Sızıntı var mı?</b></summary>

Feature penceresine bağlı. "Son 30 gün" tahmin tarihinden **önceki** 30 günse sızıntı yok, hatta güçlü ve meşru bir feature. Ama tablo veri ambarından bugünkü hâliyle çekildiyse ve "son 30 gün" bugüne göre hesaplandıysa, geçmiş tahmin tarihleri için **hedef penceresiyle çakışır**: hesap kapatma araması da sayılır. Her tahmin tarihi için pencereyi o tarihe göre hesapla.
</details>

<details><summary><b>2. Bir ekip 5.000 hastanın 50.000 röntgeniyle bir model eğitti; rastgele split ile test AUC 0,97. Başka bir hastanede 0,78. Olası iki neden nedir?</b></summary>

(1) **Group leakage:** aynı hastanın röntgenleri hem train'de hem test'te; model hastayı tanıyor. Hasta bazında split (GroupKFold) ile yeniden değerlendir. (2) **Kaynak / dağılım farkı:** cihaz, çekim protokolü, hasta profili farklı; model ilk hastanenin özelliklerini öğrenmiş olabilir. Hastane bazında (ya da dış veriyle) değerlendirme gerekir.
</details>

<details><summary><b>3. Bir analist bütün veride StandardScaler'ı fit etti, sonra 5-fold CV yaptı. Bu bir sızıntı mı? Ne kadar önemli?</b></summary>

Evet, teknik olarak sızıntı: test fold'larının ortalama ve standart sapması train dönüşümüne girdi. Ama hedefi kullanmadığı ve veri büyükse istatistikler neredeyse aynı olduğu için etkisi genelde **küçüktür**. Aynı hatayı feature selection ya da target encoding ile yapmak çok daha büyük etki yaratır. Yine de doğru alışkanlık her zaman pipeline kullanmaktır.
</details>

<details><summary><b>4. Adversarial validation AUC'si 0,95 çıktı ve en önemli feature "kayit_no". Ne anlarsın?</b></summary>

Train ve test, kayıt numarasıyla neredeyse tamamen ayrılabiliyor: muhtemelen test seti zamana göre ayrılmış (sonraki kayıtlar) ya da farklı bir kaynaktan geliyor. "kayit_no" modelde feature olarak kullanılıyorsa, zamanı ya da kaynağı temsil eden bir **sızıntı ya da drift** taşıyıcısıdır ve canlıda yeni (daha büyük) numaralarla anlamsızlaşır. Modelden çıkar; diğer feature'larda da zamanla kayma var mı, kontrol et.
</details>

<details><summary><b>5. Günlük satış tahmini için rastgele 5-fold CV'de MAPE %3, son 3 ayı test olarak ayırınca %11. Hangisine güvenirsin?</b></summary>

**%11'e.** Rastgele split, her test gününün komşu günlerini (bir gün önce ve sonra) train'e koyuyor; model trendi ve mevsimi enterpolasyonla "görüyor". Canlıda geleceği tahmin edeceksin; zaman bazlı holdout (ya da TimeSeriesSplit) gerçek durumu yansıtır.
</details>

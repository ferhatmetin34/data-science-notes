## Bu konu neden var?

Bir bankada 10.000 kart işleminden 20'si fraud: %0,2. Bir model her işleme "normal" derse doğruluğu (accuracy) **%99,8** olur ve tek bir fraud bile yakalamaz. Bu **accuracy paradoksu**, dengesiz veride ilk karşılaşılan tuzaktır. Fraud, churn, kredi temerrüdü, nadir hastalık, makine arızası, reklam tıklaması: ilgilendiğimiz olayların çoğu nadirdir.

Dengesiz veride üç ayrı sorun birbirine karışır ve hepsine "dengesizlik" denir:

1. **Yanlış metrik:** accuracy, azınlık sınıfı neredeyse hiç saymaz.
2. **Yanlış threshold:** model olasılıkları doğru tahmin edebilir, ama 0,5 threshold'u nadir sınıf için neredeyse hiç aşılmaz.
3. **Az örnek:** 20 fraud'dan bir örüntü öğrenmek zordur. Asıl sorun oran değil, azınlık sınıfın **mutlak** sayısıdır.

Bu sayfa her birinin çözümünü ayırıyor. Kısa özet: önce doğru metriği ve threshold'u seç; resampling çoğu zaman ikinci adımdır, bazen hiç gerekmez.

> **Gerçek hayatta:** Kart fraud'u üzerine yaygın kullanılan açık bir veri seti (Avrupa'daki kart sahiplerinin iki günlük işlemleri) yaklaşık 285.000 işlemde 492 fraud içeriyor: %0,17. Bu veri setinde accuracy ile değerlendirilen her model %99,8'in üstünde görünür. Bu yüzden veri setinin sağlayıcıları sonuçların precision-recall eğrisinin altındaki alanla (PR-AUC) raporlanmasını öneriyor.

## Doğru metrik

| Metrik | Ne ölçer | Dengesiz veride |
|---|---|---|
| Accuracy | Doğru tahminlerin oranı | Yanıltıcı: çoğunluğu tahmin etmek yeter |
| **Recall** | Gerçek fraud'ların yüzde kaçı yakalandı | Kritik: kaçırılan fraud'un bedeli |
| **Precision** | Alarm verilenlerin yüzde kaçı gerçekten fraud | Kritik: yanlış alarmların bedeli |
| F1 | Precision ve recall'un harmonik ortalaması | Tek sayı istenirse |
| ROC-AUC | Rastgele bir pozitif, rastgele bir negatiften yüksek skorlanıyor mu | İyimser olabilir: çok sayıdaki negatif FPR'yi küçük gösterir |
| **PR-AUC** (average precision) | Precision-recall eğrisinin altındaki alan | Dengesiz veride genelde en bilgilendirici tek sayı |

Ayrıntılar: [Confusion matrix metrikleri](#confusion) ve [ROC ve PR eğrileri](#roc-pr).

## Doğru threshold

Bir model olasılık üretir; "fraud" kararı olasılığın bir threshold'u geçip geçmediğidir. Dengesiz veride iyi kalibre edilmiş bir model bile fraud'lara nadiren 0,5'in üstünde olasılık verir, çünkü fraud olasılığı genelde gerçekten düşüktür.

**Çözümlü örnek:** 10.000 işlem, 20 fraud. Aynı model, iki threshold:

| Threshold | TP | FN | FP | Precision | Recall |
|---|---|---|---|---|---|
| 0,5 | 8 | 12 | 4 | 8 / 12 = **%67** | 8 / 20 = **%40** |
| 0,1 | 16 | 4 | 60 | 16 / 76 = **%21** | 16 / 20 = **%80** |

Hangisi daha iyi? İşin maliyetine bağlı. Kaçırılan bir fraud ortalama **2.000 TL**, bir yanlış alarmın incelenmesi **20 TL** olsun:

- Threshold 0,5: $12 \times 2.000 + 4 \times 20 = $ **24.080 TL**
- Threshold 0,1: $4 \times 2.000 + 60 \times 20 = $ **9.200 TL**

Düşük threshold bu maliyetlerle 2,6 kat daha ucuz. Olasılıklar iyi kalibre edilmişse, beklenen maliyeti en aza indiren threshold doğrudan hesaplanabilir:

$$t^* = \frac{C_{FP}}{C_{FP} + C_{FN}} = \frac{20}{20 + 2.000} \approx 0{,}0099$$

- $C_{FP}$: false positive'in maliyeti (normal bir işlemi boşuna incelemek, ör. 20 TL).
- $C_{FN}$: false negative'in maliyeti (bir fraud'u kaçırmak, ör. 2.000 TL).
- $t^*$: modelin olasılığı bu değeri geçince işlemi "fraud" sayan en ucuz threshold.

Yani olasılığı yaklaşık %1'i geçen her işlem incelenmeli. Ayrıntılar: [Cost-sensitive learning](#cost-sensitive). Kapasite sınırı varsa (günde 200 işlem incelenebiliyor), threshold yerine skora göre ilk 200 işlem seçilir; o zaman doğru metrik **precision@200** olur.

**Önemli:** threshold, test setinde değil, ayrı bir validation setinde (ya da CV ile) seçilir.

## Class weight

Loss fonksiyonunda azınlık sınıfın hatalarına daha çok ağırlık verilir. sklearn'deki `class_weight="balanced"`:

$$w_c = \frac{n}{k \cdot n_c}$$

$n$ toplam örnek, $k$ sınıf sayısı, $n_c$ o sınıftaki örnek sayısı. Örnekte $w_{\text{fraud}} = 10.000 / (2 \times 20) = $ **250**, $w_{\text{normal}} = 10.000 / (2 \times 9.980) = $ **0,50**. Her fraud, loss'ta yaklaşık 500 normal işlem kadar ağırlık taşır.

Veriyi değiştirmez, hızlıdır, hemen her modelde (`class_weight`, LightGBM'de `scale_pos_weight`) vardır. Lojistik regression gibi modellerde etkisi büyük ölçüde **threshold'u kaydırmaya** denktir. Bedeli: olasılıklar artık gerçek oranı yansıtmaz (aşağıya bak).

## Resampling

### Random undersampling

Çoğunluk sınıfından rastgele örnekleri at. 9.980 normal işlemden 20'sini tut: 20 fraud + 20 normal. Hızlıdır, büyük veride eğitim maliyetini düşürür. Bedeli: **bilgi kaybı**. 9.960 normal işlemin içinde, modelin normal davranışın çeşitliliğini öğrenmesini sağlayacak bilgi vardı. Genelde tam 1:1'e değil, 1:5 ya da 1:10'a kadar undersample edilir.

### Random oversampling

Azınlık sınıfı kopyalarla çoğalt. Bilgi atmaz, ama yeni bilgi de eklemez: bir örneği 500 kez kopyalamak, ona 500 kat ağırlık vermekle aynıdır. Esnek modellerde (derin ağaçlar, kNN) kopyalar **ezberlenir**.

### SMOTE

Kopyalamak yerine **sentetik** azınlık örnekleri üret. Bir fraud örneği $x_i$ seç, ona en yakın $k$ fraud'dan birini ($x_{nn}$) rastgele al, aralarındaki doğru üzerinde rastgele bir nokta üret:

$$x_{\text{yeni}} = x_i + u \cdot (x_{nn} - x_i), \qquad u \sim \text{Uniform}(0, 1)$$

**Örnek:** $x_i = (2, 3)$, $x_{nn} = (4, 7)$, $u = 0{,}25$ → $x_{\text{yeni}} = (2 + 0{,}25 \times 2,\ 3 + 0{,}25 \times 4) = $ **(2,5, 4)**.

- Avantajı: kopyalamaktan daha çeşitli; azınlık bölgesini doldurur.
- Zayıflıkları: azınlık sınıfı birkaç ayrı kümeden oluşuyorsa, aralarındaki boşluğa (gerçekte normal işlemlerin olduğu bölgeye) sentetik fraud koyabilir; gürültülü ya da yanlış etiketli fraud'ları da çoğaltır; yüksek boyutta ve kategorik feature'larda mesafeler anlamını kaybeder.
- Türevleri: **Borderline-SMOTE** (sadece sınıf sınırına yakın örneklerden üret), **ADASYN** (zor örneklerden daha çok üret), **SMOTE + Tomek links / ENN** (sınırda çakışan örnekleri temizle).

### Resampling sadece train'de, CV'nin içinde

Resampling, imputation ve ölçekleme gibi bir **eğitim adımıdır**. Split'ten önce SMOTE uygularsan, test setindeki fraud'ların komşularından üretilmiş sentetik örnekler train'e girer: test bilgisi sızmış olur ve skor iyimser çıkar. Cross-validation'da her fold'un sadece train kısmı resample edilir; **test ve validation setleri asla resample edilmez**, çünkü canlıda veri dengesiz gelecek. `imblearn.pipeline.Pipeline` bunu otomatik yapar.

## Olasılıkları düzeltmek

Class weight ya da resampling ile eğitilen bir model, eğitim verisindeki fraud oranını öğrenir. Gerçek oran %0,2 iken 1:1 dengelenmiş veriyle eğitilen bir model, ortalamada %50'ye yakın olasılıklar üretir. Sıralama (ROC-AUC) genelde etkilenmez, ama **olasılıklar** artık gerçek riski göstermez. Beklenen kayıp, fiyatlandırma ya da threshold'u maliyetten hesaplama gibi olasılığa ihtiyaç duyan her iş bozulur.

Undersampling için düzeltme: çoğunluk sınıfının $\beta$ oranını tuttuysan,

$$p = \frac{\beta \, p_s}{\beta \, p_s - p_s + 1}$$

- $p_s$: modelin alt örneklenmiş veride verdiği olasılık; $p$: gerçek dünyadaki düzeltilmiş olasılık.
- $\beta$: çoğunluk sınıfından tutulan oran (ör. %1 tutulduysa 0,01).

**Örnek:** normal işlemlerin %1'i tutuldu ($\beta = 0{,}01$). Model, örneklenmiş veride bir işlem için $p_s = 0{,}5$ diyor. Gerçek olasılık: $0{,}005 / (0{,}005 - 0{,}5 + 1) = 0{,}005 / 0{,}505 = $ **%0,99**. Model "yarı yarıya" diyor, gerçekte risk %1. (Odds ölçeğinde: örneklenmiş odds 1, gerçek odds $1 \times \beta = 0{,}01$.)

Genel çözüm: modelin olasılıklarını, dokunulmamış bir validation setinde yeniden **kalibre** et (Platt scaling ya da isotonic regression, bkz. [Kalibrasyon](#kalibrasyon)).

## Simülasyon

Fraud oranını %3'te bırak ve yöntemleri karşılaştır. Dikkat: class weight, undersampling, oversampling ve SMOTE, lojistik regression'da hemen hemen **aynı sınırı** veriyor; sadece threshold'u değiştirmek de benzer bir recall'a ulaşıyor, ve olasılıkları bozmayan tek yöntem o.

<!-- sim -->

## Büyük veride subsampling

Dengesizlikten bağımsız olarak, çok büyük veride denemeleri (feature engineering, hiperparametre araması) bir örneklemle yapıp en iyi modeli tüm veriyle eğitebilirsin. Örneklemin yeterli olup olmadığını anlamak için farklı örneklemlerle skor al: sonuçlar yakınsa örneklem tutarlıdır.

```python
idx = np.random.default_rng(0).permutation(len(X_train))[:3000]
X_sub, y_sub = X_train.iloc[idx], y_train.iloc[idx]
```

Random forest'ta her ağacın göreceği satır sayısı `max_samples` ile ayarlanır. Dengesiz veride örneklemi **stratified** al (fraud oranını koru) ya da fraud'ların hepsini tutup sadece normallerden örnekle; ikinci durumda olasılık düzeltmesini unutma.

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Accuracy ile değerlendirme | %99,8 accuracy, sıfır fraud yakalanıyor | Recall, precision, PR-AUC, maliyet |
| 0,5 threshold | Recall çok düşük | Threshold'u validation'da maliyete ya da F1'e göre seç |
| Resampling split'ten önce | CV skoru canlıdan çok iyi | Resampling sadece train fold'larında (imblearn Pipeline) |
| Test setini dengelemek | Precision olduğundan yüksek görünüyor | Test seti gerçek dağılımda kalmalı |
| Resampling sonrası olasılıklar şişik | Beklenen kayıp tahminleri abartılı | Prior düzeltmesi ya da yeniden kalibrasyon |
| Çok az azınlık örneği (< 50) | Hiçbir yöntem işe yaramıyor | Daha çok veri (daha uzun dönem), basit modeller, anomaly detection |
| Random split'te azınlık dağılımı oynuyor | Fold'lar arasında skorlar çok farklı | Stratified split / StratifiedKFold |

## ML'de nerede karşına çıkar

- **Fraud ve AML:** %0,01-%1 pozitif oranı; precision@k ve inceleme kapasitesi.
- **Churn:** aylık %1-5; hedefleme bütçesiyle birlikte threshold seçimi (bkz. [Uplift](#uplift)).
- **Kredi temerrüdü:** olasılıklar fiyatlamada ve karşılık hesabında kullanıldığı için kalibrasyon kritik; resampling yerine genelde class weight + kalibrasyon ya da hiçbiri.
- **Tıp:** nadir hastalık taraması; kaçırılan vakanın bedeli çok yüksek, recall öncelikli.
- **Reklam tıklaması:** milyarlarca gösterim, %0,1 tıklama; negatiflerden undersampling + olasılık düzeltmesi standart.

## Python

```python
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.metrics import average_precision_score, precision_recall_curve, classification_report
from imblearn.pipeline import Pipeline            # sklearn Pipeline'ı değil
from imblearn.over_sampling import SMOTE
from imblearn.under_sampling import RandomUnderSampler

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)
cv = StratifiedKFold(5, shuffle=True, random_state=0)

# 1) Hiçbir şey + threshold seçimi (çoğu zaman yeterli)
clf = LogisticRegression(max_iter=1000)
p_oof = cross_val_predict(clf, X_tr, y_tr, cv=cv, method="predict_proba")[:, 1]
c_fp, c_fn = 20, 2000
thr_cost = c_fp / (c_fp + c_fn)                           # kalibre olasılıklar için maliyet-optimal threshold
prec, rec, thr = precision_recall_curve(y_tr, p_oof)
thr_f1 = thr[np.argmax(2 * prec[:-1] * rec[:-1] / (prec[:-1] + rec[:-1] + 1e-12))]
clf.fit(X_tr, y_tr)
p_te = clf.predict_proba(X_te)[:, 1]
average_precision_score(y_te, p_te)                       # PR-AUC
print(classification_report(y_te, p_te >= thr_f1))

# 2) Class weight
LogisticRegression(class_weight="balanced", max_iter=1000)
# LightGBM: LGBMClassifier(scale_pos_weight=n_neg / n_pos)

# 3) Resampling: sadece train fold'larında (imblearn Pipeline bunu garanti eder)
pipe = Pipeline([("under", RandomUnderSampler(sampling_strategy=0.1, random_state=0)),  # 1:10
                 ("smote", SMOTE(sampling_strategy=0.5, k_neighbors=5, random_state=0)),
                 ("clf", LogisticRegression(max_iter=1000))])
p_oof_rs = cross_val_predict(pipe, X_tr, y_tr, cv=cv, method="predict_proba")[:, 1]

# 4) Undersampling sonrası olasılık düzeltmesi
def correct(p_s, beta):                                   # beta: tutulan çoğunluk oranı
    return beta * p_s / (beta * p_s - p_s + 1)
correct(0.5, 0.01)                                        # 0.0099
```

## Sık yapılan hatalar

- **Accuracy raporlamak.**
- **Threshold'u 0,5'te bırakıp "model fraud'u bulamıyor" demek.**
- **SMOTE'u split'ten ya da CV'den önce uygulamak:** leakage.
- **Test setini dengelemek:** metrikler canlıdaki gerçek dağılımı yansıtmaz.
- **Dengelenmiş veriyle eğitilmiş modelin olasılıklarını gerçek risk sanmak.**
- **Her dengesiz problemde otomatik olarak SMOTE kullanmak:** çoğu zaman threshold seçimi ya da class weight aynı sonucu daha basit verir; güçlü gradient boosting modelleri genelde resampling'e ihtiyaç duymaz.

## Kendini test et

<details><summary><b>1. 50.000 müşterinin 500'ü churn etti. Herkese "churn etmeyecek" diyen bir modelin accuracy, precision ve recall'u nedir?</b></summary>

Accuracy $= 49.500 / 50.000 = $ **%99**. Recall = 0 / 500 = **%0**. Precision tanımsız (hiç pozitif tahmin yok; sklearn 0 raporlar). Accuracy'nin neden yanıltıcı olduğunun en basit örneği.
</details>

<details><summary><b>2. Kaçırılan bir temerrüdün maliyeti 10.000 TL, iyi bir müşteriye kredi vermemenin (kaçırılan kâr) maliyeti 500 TL. Kalibre olasılıklar için maliyet-optimal threshold nedir?</b></summary>

Burada "pozitif" temerrüt. FP: iyi müşteriyi reddetmek (500 TL), FN: temerrüt edeni onaylamak (10.000 TL). $t^* = 500 / (500 + 10.000) = $ **0,048**. Temerrüt olasılığı yaklaşık %4,8'i aşan başvurular reddedilir.
</details>

<details><summary><b>3. Bir model, normal işlemlerin %5'i tutularak (β = 0,05) eğitildi. Bir işlem için örneklenmiş olasılık 0,8. Gerçek olasılık nedir?</b></summary>

$p = 0{,}05 \times 0{,}8 / (0{,}05 \times 0{,}8 - 0{,}8 + 1) = 0{,}04 / 0{,}24 = $ **0,167**. Odds ile kontrol: örneklenmiş odds $0{,}8 / 0{,}2 = 4$, gerçek odds $4 \times 0{,}05 = 0{,}2$, $p = 0{,}2 / 1{,}2 = 0{,}167$. Model "%80" diyor, gerçek risk yaklaşık %17.
</details>

<details><summary><b>4. Bir analist bütün veriye SMOTE uygulayıp sonra train/test'e böldü; test F1 0,92. Canlıda F1 0,45. Ne oldu?</b></summary>

İki hata bir arada: (1) SMOTE split'ten önce uygulandı: test setindeki sentetik fraud'lar train'deki gerçek fraud'ların arasından üretildi (ve tersi), yani train ile test birbirine çok benzer noktalar paylaşıyor; (2) test seti de dengelendi: canlıdaki gerçek oranda (çok az fraud) precision çok daha düşüktür. Doğrusu: önce split, SMOTE sadece train'de (CV'de her fold'un train kısmında), test seti gerçek dağılımda.
</details>

<details><summary><b>5. SMOTE: $x_i = (1, 5)$, en yakın komşu $x_{nn} = (3, 1)$, $u = 0{,}5$. Yeni örnek nedir?</b></summary>

$x_{\text{yeni}} = (1 + 0{,}5 \times 2,\ 5 + 0{,}5 \times (-4)) = $ **(2, 3)**: iki noktanın tam ortası.
</details>

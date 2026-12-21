## Bu konu neden var?

Bir sınıflandırma modeli "evet" ya da "hayır" der: bu e-posta spam mi, bu işlem dolandırıcılık mı, bu hasta hasta mı? Modelin ne kadar iyi olduğunu tek bir sayıyla, örneğin "%95 doğru" diye özetlemek caziptir. Ama bu sayı iki önemli şeyi gizler. Birincisi, hataların **türünü**: bir hastayı sağlam saymak ile sağlam birini hasta saymak çok farklı sonuçlar doğurur. İkincisi, sınıfların **oranını**: 100 işlemden 1'i dolandırıcılıksa, "hiçbiri dolandırıcılık değil" diyen tembel bir model de %99 doğrudur.

**Confusion matrix** (karışıklık matrisi), modelin tahminlerini gerçek değerlerle karşılaştırıp dört kutuya ayıran basit bir tablodur. Bütün sınıflandırma metrikleri (accuracy, precision, recall, F1, MCC ve diğerleri) bu dört kutudaki sayılardan hesaplanır. Bu sayfa önce dört kutuyu, sonra her metriğin hangi soruyu cevapladığını ve hangi durumda yanılttığını anlatıyor.

> **Gerçek hayatta:** bir bankanın kredi kartı dolandırıcılık modeli her gün 200.000 işlemi puanlıyor ve skoru eşiğin üstündeki işlemleri bloke edip müşteriyi arıyor. Çağrı merkezi günde en fazla 400 arama yapabiliyor. Ekip bu yüzden modeli accuracy ile değil, "bloke ettiğimiz işlemlerin kaçı gerçekten dolandırıcılık?" (precision) ve "dolandırıcılıkların kaçını yakaladık?" (recall) sorularıyla izliyor; eşiği de arama kapasitesine göre ayarlıyor.

**Kısaca:** confusion matrix, tahminleri doğru ve yanlış, pozitif ve negatif olarak dört kutuya ayırır; bütün sınıflandırma metrikleri bu dört sayıdan gelir ve her biri farklı bir soruyu cevaplar.

## Dört kutu: TP, FP, TN, FN

İki sınıflı bir problemde ilgilendiğimiz sınıfa (hastalık, spam, dolandırıcılık) **pozitif**, diğerine **negatif** deriz. "Pozitif" kelimesi "iyi" anlamına gelmez; sadece aradığımız sınıfı gösterir. Her gözlem için gerçek değer ve tahmin birleşince dört durum ortaya çıkar.

**Akılda tutma yolu:** her kısaltmanın **ikinci harfi modelin tahminidir** (P: pozitif dedi, N: negatif dedi), **ilk harfi bu tahminin doğru olup olmadığını** söyler (T: doğru, F: yanlış).

- **TP** (true positive): model "pozitif" dedi ve haklıydı. Hasta olana "hasta" dendi.
- **FP** (false positive): model "pozitif" dedi ve yanıldı. Sağlam olana "hasta" dendi. **Yanlış alarm**, istatistikte **Tip I hata**.
- **TN** (true negative): model "negatif" dedi ve haklıydı. Sağlam olana "sağlam" dendi.
- **FN** (false negative): model "negatif" dedi ve yanıldı. Hasta olana "sağlam" dendi. **Kaçırılan vaka**, istatistikte **Tip II hata**.

Kurs notlarındaki örnek tablo şöyle:

| | Tahmin: Var | Tahmin: Yok |
|---|---|---|
| **Gerçek: Var** | TP = 200 | FN = 10 |
| **Gerçek: Yok** | FP = 20 | TN = 100 |

Satır toplamları gerçek sayıları verir: gerçekte 210 "var", 120 "yok"; toplam 330. Sütun toplamları modelin söylediklerini verir: model 220 kez "var", 110 kez "yok" dedi.

**Kaynaklar tabloyu farklı yönde çizer.** Yukarıdaki tabloda ve scikit-learn'de satırlar gerçeği, sütunlar tahmini gösterir. Murphy'nin kitabında ise tersidir: satırlar tahmin, sütunlar gerçektir. Üstelik scikit-learn'ün `confusion_matrix` fonksiyonu etiketleri küçükten büyüğe sıraladığı için, 0 ve 1 etiketlerinde sol üst köşe TN, sağ alt köşe TP olur; yani pozitif sınıf ikinci satırdadır. Bir confusion matrix'e bakarken ilk iş, satırların ve sütunların neyi gösterdiğini okumaktır. Python örneğinde `labels=[1, 0]` vererek pozitif sınıfı ilk satıra aldım.

**Kısaca:** TP ve TN doğru tahminler, FP yanlış alarm (Tip I), FN kaçırılan vaka (Tip II); kısaltmanın ikinci harfi tahmini, ilk harfi tahminin doğru olup olmadığını söyler; tablonun yönü kaynaktan kaynağa değişir.

## Metrikler: her biri hangi soruyu cevaplar?

Notlardaki tablo, örnekteki değerlerle birlikte:

| Metrik | Formül | Örnek | Sorusu |
|---|---|---|---|
| Accuracy | $(TP+TN)/N$ | 0,91 | Genel isabet |
| Precision | $TP/(TP+FP)$ | 0,91 | Var dediklerimin kaçı doğru? |
| Recall (TPR) | $TP/(TP+FN)$ | 0,95 | Gerçek varların kaçını yakaladım? |
| Specificity | $TN/(TN+FP)$ | 0,83 | Yokların kaçına yok dedim? |
| FPR | $FP/(FP+TN)$ | 0,17 | Yanlış alarm oranı |
| F1 | $2PR/(P+R)$ | 0,93 | Precision-recall dengesi |
| MCC | aşağıda | 0,80 | Dört hücreyi birden dikkate alır |
| Prevalence | $(TP+FN)/N$ | 0,64 | Varların oranı |

Metrikleri tek tek açalım. Her birinin paydasına dikkat etmek, ne ölçtüğünü anlamanın en kolay yoludur.

**Accuracy** (doğruluk), bütün tahminlerin ne kadarının doğru olduğudur: $(200 + 100)/330 = 0{,}909$. Paydası herkestir; bu yüzden büyük sınıfın başarısı sonucu belirler.

**Precision** (kesinlik), modelin "pozitif" dediklerinin ne kadarının gerçekten pozitif olduğudur: $200/220 = 0{,}909$. Paydası modelin pozitif dedikleridir (tablonun ilk sütunu). Sorusu şudur: "alarm çaldığında ona güvenebilir miyim?" Spam filtresinde önemlidir, çünkü spam klasörüne düşen önemli bir iş e-postası pahalı bir hatadır.

**Recall** (duyarlılık, sensitivity, TPR), gerçek pozitiflerin ne kadarının yakalandığıdır: $200/210 = 0{,}952$. Paydası gerçek pozitiflerdir (tablonun ilk satırı). Sorusu şudur: "kaçırdığım var mı?" Kanser taramasında önemlidir.

**Specificity** (özgüllük, TNR), gerçek negatiflerin ne kadarına doğru biçimde "negatif" dendiğidir: $100/120 = 0{,}833$. Bunun tümleyeni **FPR** (yanlış pozitif oranı) $= 1 - 0{,}833 = 0{,}167$'dir ve [ROC eğrisinin](#roc-pr) yatay eksenidir.

**F1**, precision ve recall'un **harmonik ortalamasıdır**:

$$F_1 = \frac{2 \cdot P \cdot R}{P + R}, \qquad F_\beta = \frac{(1 + \beta^2) \cdot P \cdot R}{\beta^2 \cdot P + R}$$

**Terimler:**
- $P$: precision; örnekte 0,909. $R$: recall; örnekte 0,952. İkisi de 0 ile 1 arasıdır.
- $F_1$: 0 ile 1 arası; örnekte $2 \times 0{,}909 \times 0{,}952 / 1{,}861 = 0{,}930$.
- $\beta$: recall'un precision'a göre kaç kat önemli sayıldığını gösteren ağırlık. $\beta = 1$ ise $F_\beta = F_1$; $\beta = 2$ recall'u, $\beta = 0{,}5$ precision'ı öne çıkarır. Örnekte $F_2 = 0{,}943$ (recall daha yüksek olduğu için F1'den büyük), $F_{0,5} = 0{,}917$.

Neden aritmetik değil de harmonik ortalama? Çünkü harmonik ortalama küçük olan değere yakın durur. Precision 1, recall 0,02 olan bir model için aritmetik ortalama 0,51, F1 ise 0,039'dur. Biri çok kötüyse F1 de kötü çıkar; iki metrikten birini feda ederek F1'i yükseltmek mümkün değildir.

**Kısaca:** accuracy herkese, precision modelin pozitif dediklerine, recall gerçek pozitiflere, specificity gerçek negatiflere bakar; F1 precision ile recall'un küçük olanına yakın duran bir dengedir.

## Hangi hata daha pahalı? Altı senaryo

Bir metriği seçmek, aslında hangi hatanın daha pahalı olduğuna karar vermektir. Kurs notlarındaki iki örnek (kanser taraması ve spam filtresi) burada dört yeni senaryoyla birlikte.

| Senaryo | Pozitif | FP ne demek? | FN ne demek? | Daha pahalı hata | İzlenecek metrik |
|---|---|---|---|---|---|
| Kanser taraması | Hasta | Sağlam kişiye ek tetkik | Hasta kişi eve gönderilir | FN | Recall, $F_2$ |
| Spam filtresi | Spam | İş e-postası spam klasörüne düşer | Bir spam gelen kutusuna düşer | FP | Precision, $F_{0,5}$ |
| Kart dolandırıcılığı alarmı | Dolandırıcılık | Müşterinin kartı haksız yere bloke olur, arama maliyeti | Para kaybı | İkisi de; tutara bağlı | Precision ve recall birlikte, maliyet |
| Havalimanı güvenlik taraması | Tehlikeli eşya | Bir yolcunun çantası elle aranır | Tehlikeli eşya uçağa girer | FN (çok) | Recall |
| Mahkeme kararı | Suçlu | Masum biri mahkûm olur | Suçlu biri serbest kalır | Hukuk geleneğine göre FP | Precision ("şüpheden sanık yararlanır") |
| Duman dedektörü | Yangın | Yemek pişerken öter | Yangında ötmez | FN | Recall |

Duman dedektörü ve havalimanı örnekleri, yanlış alarmın ucuz, kaçırılan vakanın felaket olduğu durumlardır; bu yüzden bu sistemler bilerek "fazla hassas" ayarlanır ve sık yanlış alarm verir. Mahkeme örneği ise tersidir: hukuk sistemleri masum birini mahkûm etmeyi (FP) daha ağır bir hata sayar. Hataların maliyetini sayıya döküp eşiği buna göre seçmek [maliyete duyarlı öğrenme](#cost-sensitive) sayfasının konusudur.

**Kısaca:** hangi metriğin önemli olduğu, FP ile FN'nin maliyetine bağlıdır; yanlış alarmın ucuz olduğu yerde recall, yanlış alarmın pahalı olduğu yerde precision öne çıkar.

## Simülasyon: eşiği kaydır

<!-- sim -->

**Grafik nasıl okunur?** Soldaki grafikte yatay eksen modelin verdiği skordur (0 ile 100 arası), dikey eksen o skor civarındaki kişi sayısıdır. Turuncu eğri gerçek pozitiflerin, mavi eğri gerçek negatiflerin skor dağılımıdır; eğrilerin altındaki alan kişi sayısıyla orantılıdır, bu yüzden pozitif oranı küçükken turuncu eğri çok basıktır. Siyah kesikli çizgi eşiktir. Renkli alanlar dört kutudur: yeşil TP, sarı FN, kırmızı FP, açık mavi TN. Sağdaki grafikte yatay eksen eşik, dikey eksen metrik değeridir: gri kesikli accuracy, mor precision, turuncu recall, yeşil F1, pembe MCC. Altındaki tablo 10.000 kişilik confusion matrix'i, kutucuklar seçili eşikteki metrikleri gösterir.

Varsayılan ayarlarda (eşik 50, pozitif oranı %10, ayırma gücü 2) recall 0,841 ama precision 0,371: model 10.000 kişide 841 pozitifi yakalarken 1.428 yanlış alarm veriyor. Accuracy 0,841, yani herkese "negatif" diyen tembel bir modelin %90'ından **düşük**; ama bu model tembel modelden çok daha faydalıdır (MCC 0,489'a karşı 0). Pozitif oranını %1'e indir: recall aynı kalır ama precision 0,051'e düşer. Ayırma gücünü 4'e çıkar: F1 0,896'ya, MCC 0,887'ye çıkar.

## Accuracy paradoksu

Notlardaki örnek: 1.300 e-postanın 150'si spam. Hepsine "spam değil" diyen bir model %88,5 doğru olur, ama hiçbir işe yaramaz. Akbank kurs slaytları aynı örneği bir adım ileri taşır: 100 spam'i ve 1.000 normal e-postayı doğru bilen bir model %84,6 doğruluk alır ve tembel modelden "kötü" görünür. Oysa bu model 150 spam'in 100'ünü yakalıyor (recall 0,667), tembel model hiçbirini.

Python bölümündeki kart dolandırıcılığı örneğinde aynı paradoks daha da keskindir: test kümesinde işlemlerin sadece %1,1'i dolandırıcılık. "Hepsi temiz" diyen kural 0,989 accuracy alıyor; gerçek bir lojistik regresyon modeli 0,5 eşiğinde 0,992 alıyor. Aradaki fark üçüncü basamakta, ama ikinci model 113 dolandırıcılığın 32'sini yakalıyor ve alarm verdiği 34 işlemin 32'si gerçekten dolandırıcılık.

**Ne yapmalı?** Dengesiz veride accuracy yerine precision, recall, F1, MCC ya da **balanced accuracy** (recall ile specificity'nin ortalaması; tembel modelde her zaman 0,5) kullanmak; her zaman "herkese çoğunluk sınıfını söyleyen" modeli bir taban çizgisi olarak tabloya koymak; konunun ayrıntıları için [dengesiz veri](#dengesiz-veri) sayfası.

**Kısaca:** sınıflar dengesizken accuracy, çoğunluk sınıfını söyleyen işe yaramaz bir modeli ödüllendirir; dengesiz veride MCC, F1, balanced accuracy ya da precision ve recall birlikte izlenmelidir.

## Precision taban orana bağlıdır

Recall ve specificity bir modelin özelliğidir: pozitiflerin ve negatiflerin içinde ne kadar başarılı olduğunu ölçerler ve pozitiflerin oranına bağlı değildirler. Precision ise **taban orana** (prevalence) çok bağlıdır. *Probability and Statistics for Computer Science* kitabı bunu nadir bir hastalığın kan testiyle anlatır: hastalık çok nadirse, pozitif çıkan bir testin bile çoğunlukla yanlış alarm olduğu sonucuna varır.

Kendi sayılarımla: 100.000 kişinin 100'ünde (binde 1) bir hastalık var. Test hastaların %99'unu yakalıyor (recall 0,99) ve sağlamların sadece %2'sine yanlışlıkla pozitif diyor (specificity 0,98). Sonuçlar: TP 99, FN 1, FP 1.998, TN 97.902. Testi pozitif çıkan 2.097 kişiden sadece 99'u hasta: precision 0,047. Yani testi pozitif çıkan birinin gerçekten hasta olma olasılığı %5'in altında. Accuracy ise 0,98 görünüyor. Bu, [Bayes teoreminin](#olasilik-bayes) doğrudan bir sonucudur: önsel olasılık çok küçükken iyi bir test bile sonsal olasılığı ancak biraz yukarı taşır.

**Ne yapmalı?** Precision raporlanırken hangi taban oranda ölçüldüğü de yazılmalıdır; eğitim için dengelenmiş (örneğin yarı yarıya) bir veride ölçülen precision, gerçek hayatta çok daha düşük çıkar. Taramalarda iki aşamalı testler (ucuz ve hassas bir ilk test, pozitiflere pahalı ve kesin bir ikinci test) kullanılır.

**Kısaca:** recall ve specificity taban orandan bağımsızdır, precision değildir; nadir olayları ararken çok iyi bir model bile düşük precision verebilir.

## MCC: dört hücreyi birden kullanan metrik

**Matthews korelasyon katsayısı** (MCC), confusion matrix'in dört hücresinin hepsini kullanan ve sınıflar dengesizken de yanıltmayan bir metriktir:

$$MCC = \frac{TP \cdot TN - FP \cdot FN}{\sqrt{(TP+FP)(TP+FN)(TN+FP)(TN+FN)}}$$

**Terimler:**
- $TP \cdot TN$: doğru tahminlerin çarpımı; $FP \cdot FN$: hataların çarpımı. Pay, "doğrular hatalardan ne kadar baskın?" sorusunu sorar.
- Paydadaki dört çarpan: modelin pozitif dedikleri ($TP+FP$), gerçek pozitifler ($TP+FN$), gerçek negatifler ($TN+FP$), modelin negatif dedikleri ($TN+FN$). Payı ölçekleyip sonucu −1 ile 1 arasına getirirler.
- Sonuç: 1 kusursuz tahmin, 0 yazı turadan farksız tahmin, −1 her şeyi ters bilen tahmindir. Paydadaki çarpanlardan biri sıfırsa (örneğin model hiç pozitif demiyorsa) MCC tanımsızdır ve 0 kabul edilir.
- Notlardaki örnekte: $(200 \times 100 - 20 \times 10) / \sqrt{220 \times 210 \times 120 \times 110} = 19.800 / 24.695 = 0{,}802$.

**MCC aslında bir korelasyondur.** Gerçek etiketleri ve tahminleri 0 ve 1'lerden oluşan iki sütun olarak yazıp aralarındaki Pearson korelasyonunu hesaplarsak MCC'yi buluruz. İki ikili değişken arasındaki bu korelasyona istatistikte **phi katsayısı** ($\phi$) denir; [kategorik değişkenlerin ilişkisi](#kategorik-ozet) bağlamında da karşımıza çıkar. Python bölümünde bunu sayısal olarak da kontrol ettim: aşağıdaki örnekte ikisi de 0,1352.

**Accuracy ve F1'in yanıldığı, MCC'nin yanılmadığı örnek.** Bir elektrik şirketi, faturasını zamanında ödeyecek müşterileri tahmin ediyor; burada "zamanında öder" pozitif sınıf ve çoğunluk. 100 müşterinin 95'i öder, 5'i ödemez. Model 94 müşteriye "öder" diyor: TP 90, FN 5, FP 4, TN 1. Yani ödemeyecek 5 müşterinin sadece 1'ini fark ediyor.

- Accuracy 0,91 ve F1 0,952: ikisi de modeli harika gösteriyor.
- Specificity 0,2: ödemeyenlerin %80'ini kaçırıyor.
- MCC $= (90 \times 1 - 4 \times 5)/\sqrt{94 \times 95 \times 5 \times 6} = 70/517{,}6 = 0{,}135$: model ödeyenle ödemeyeni neredeyse ayırt edemiyor.

Herkese "öder" diyen tembel model ise accuracy 0,95, F1 0,974 alırdı; yani bu iki metriğe göre gerçek modelden bile iyi olurdu. MCC tembel modele 0 verir. F1'in sorunu, gerçek negatifleri (TN) hiç kullanmamasıdır: pozitif sınıf çoğunluktayken F1 kolayca yüksek çıkar. Chicco ve Jurman (2020), ikili sınıflandırmada MCC'nin F1 ve accuracy'ye göre daha güvenilir bir özet olduğunu bu tür örneklerle savunur.

**MCC'nin de sınırı vardır.** Tek bir sayıdır ve hangi hatanın pahalı olduğunu bilmez; FP ile FN'yi simetrik sayar. Maliyetler çok farklıysa MCC'nin yanında maliyet hesabı gerekir.

**Kısaca:** MCC dört hücrenin hepsini kullanır, gerçek etiketle tahmin arasındaki korelasyondur ve dengesiz veride accuracy ile F1'in yanıldığı durumları yakalar; ama hataların maliyetini bilmez.

## Python ile

```python
import numpy as np, pandas as pd
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (confusion_matrix, accuracy_score, precision_score, recall_score,
                             f1_score, fbeta_score, matthews_corrcoef, balanced_accuracy_score)

# 1) Notlardaki örnek: dört hücreden etiket vektörleri kurup sklearn'e saydırmak
TP, FN, FP, TN = 200, 10, 20, 100
y_true = np.r_[np.ones(TP + FN), np.zeros(FP + TN)].astype(int)
y_pred = np.r_[np.ones(TP), np.zeros(FN), np.ones(FP), np.zeros(TN)].astype(int)
print(confusion_matrix(y_true, y_pred, labels=[1, 0]))        # satır = gerçek, sütun = tahmin; pozitif önce
print(f"acc {accuracy_score(y_true, y_pred):.3f}  precision {precision_score(y_true, y_pred):.3f}  "
      f"recall {recall_score(y_true, y_pred):.3f}  F1 {f1_score(y_true, y_pred):.3f}  "
      f"F2 {fbeta_score(y_true, y_pred, beta=2):.3f}  MCC {matthews_corrcoef(y_true, y_pred):.3f}")

# 2) MCC = gerçek etiketle tahmin arasındaki Pearson korelasyonu (phi)
y = np.r_[np.ones(95), np.zeros(5)]                            # 95 öder, 5 ödemez
yh = np.r_[np.ones(90), np.zeros(5), np.ones(4), np.zeros(1)]   # TP 90, FN 5, FP 4, TN 1
print("MCC", round(matthews_corrcoef(y, yh), 4), "| Pearson", round(np.corrcoef(y, yh)[0, 1], 4),
      "| accuracy", accuracy_score(y, yh), "| F1", round(f1_score(y, yh), 3))

# 3) Kart dolandırıcılığı: 20.000 işlem, yaklaşık %1'i dolandırıcılık
X, y = make_classification(n_samples=20000, n_features=12, n_informative=6, weights=[0.99], class_sep=1.0,
                           flip_y=0.002, random_state=4)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.5, stratify=y, random_state=0)
p = LogisticRegression(max_iter=1000).fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
print("fraud share in test:", round(y_te.mean(), 4), "| frauds:", y_te.sum())
rows = []
for name, pred in [("everything legit", np.zeros_like(y_te)), ("threshold 0.5", p >= 0.5),
                   ("threshold 0.1", p >= 0.1), ("threshold 0.02", p >= 0.02)]:
    tn, fp, fn, tp = confusion_matrix(y_te, pred, labels=[0, 1]).ravel()
    rows.append(dict(rule=name, TP=tp, FP=fp, FN=fn, TN=tn,
                     accuracy=accuracy_score(y_te, pred), precision=precision_score(y_te, pred, zero_division=0),
                     recall=recall_score(y_te, pred), F1=f1_score(y_te, pred, zero_division=0),
                     MCC=matthews_corrcoef(y_te, pred), balanced_acc=balanced_accuracy_score(y_te, pred)))
print(pd.DataFrame(rows).round(3).to_string(index=False))
```

Çıktı:

```
[[200  10]
 [ 20 100]]
acc 0.909  precision 0.909  recall 0.952  F1 0.930  F2 0.943  MCC 0.802
MCC 0.1352 | Pearson 0.1352 | accuracy 0.91 | F1 0.952
fraud share in test: 0.0113 | frauds: 113
            rule  TP  FP  FN   TN  accuracy  precision  recall    F1   MCC  balanced_acc
everything legit   0   0 113 9887     0.989      0.000   0.000 0.000 0.000         0.500
   threshold 0.5  32   2  81 9885     0.992      0.941   0.283 0.435 0.514         0.641
   threshold 0.1  65  99  48 9788     0.985      0.396   0.575 0.469 0.470         0.783
  threshold 0.02  78 879  35 9008     0.909      0.082   0.690 0.146 0.216         0.801
```

Tablo nasıl okunur: her satır bir karar kuralıdır. Eşik 0,5'te model çok temkinli: 34 alarmın 32'si doğru (precision 0,941) ama 113 dolandırıcılığın sadece 32'sini yakalıyor (recall 0,283). Eşiği 0,1'e indirince yakalanan dolandırıcılık 65'e çıkıyor, yanlış alarm 99'a çıkıyor. 0,02'de 78 dolandırıcılık yakalanıyor ama bunun bedeli 879 yanlış alarm. MCC en yüksek değerini 0,5'te, balanced accuracy ise 0,02'de alıyor: iki metrik farklı eşikleri öneriyor, çünkü balanced accuracy recall'a ve specificity'ye eşit ağırlık verir ve 9.887 temiz işlemin içinde 879 yanlış alarm specificity'yi çok az düşürür. Hangi eşiğin doğru olduğuna metrik değil, bir yanlış alarmın ve kaçırılan bir dolandırıcılığın maliyeti karar verir. Bu, [ROC ve PR eğrileri](#roc-pr) ile [maliyete duyarlı öğrenme](#cost-sensitive) sayfalarının konusudur.

## Sık görülen sorunlar ve nasıl çözülür?

**Dengesiz veride accuracy'ye güvenmek.** Çoğunluk sınıfını söyleyen bir model yüksek accuracy alır. *Çözüm:* MCC, F1, balanced accuracy ya da precision ve recall'u birlikte raporlamak; tabloya her zaman tembel modeli taban çizgisi olarak koymak.

**Tablonun yönünü karıştırmak.** Bir kaynak satırlara gerçeği, diğeri tahmini koyar; scikit-learn pozitif sınıfı ikinci satıra koyar. *Çözüm:* `labels` parametresini açıkça vermek, satır ve sütun başlıklarını yazdırmak (`ConfusionMatrixDisplay` ya da pandas `crosstab`).

**Pozitif sınıfı yanlış seçmek.** Precision, recall ve F1 hangi sınıfın "pozitif" sayıldığına bağlıdır; elektrik faturası örneğinde "ödemez" sınıfını pozitif seçseydik F1 çok düşük çıkardı. *Çözüm:* ilgilenilen, genellikle nadir olan sınıfı pozitif seçmek (`pos_label`); emin değilsek MCC gibi simetrik bir metriğe bakmak.

**Varsayılan 0,5 eşiğini sorgulamamak.** Eşik bir modelin değil, bir kararın parçasıdır; 0,5 sadece sınıflar dengeli ve hata maliyetleri eşitken mantıklıdır. *Çözüm:* eşiği doğrulama verisinde, maliyete ya da kapasiteye (örneğin günde 400 arama) göre seçmek; olasılıklar kalibre değilse önce [kalibrasyon](#kalibrasyon).

**Dengelenmiş veride ölçülen precision'ı gerçek hayata taşımak.** Eğitimde oversampling ya da undersampling yapılmışsa, precision gerçek taban oranda çok daha düşük çıkar. *Çözüm:* metrikleri gerçek sınıf oranını koruyan bir test kümesinde ölçmek.

**Tek bir test bölünmesine güvenmek.** Nadir sınıfta birkaç gözlemin değişmesi recall'u büyük ölçüde oynatır; 113 dolandırıcılıkta tek bir vaka recall'u 0,009 değiştirir. *Çözüm:* katmanlı (stratified) [çapraz doğrulama](#capraz-dogrulama), metrikler için güven aralıkları (bootstrap) ve iki modeli karşılaştırırken [McNemar testi](#model-karsilastirma).

**Kısaca:** confusion matrix metriklerinin sık hataları dengesiz veride accuracy, tablonun yönünü ve pozitif sınıfı karıştırmak, sorgulanmamış 0,5 eşiği, dengelenmiş veride ölçülen precision ve tek bir bölünmeye güvenmektir.

## Kendini sına: TP mi, FP mi, TN mi, FN mi?

<details><summary>1. Bir COVID testi sağlıklı bir kişiye "pozitif" dedi. (Pozitif sınıf: hasta)</summary>

**FP.** Model "pozitif" dedi (ikinci harf P) ve yanıldı (ilk harf F).
</details>

<details><summary>2. Bir spam filtresi gerçek bir spam'i gelen kutusuna bıraktı. (Pozitif sınıf: spam)</summary>

**FN.** Model "negatif" (spam değil) dedi ve yanıldı.
</details>

<details><summary>3. Bir dolandırıcılık modeli normal bir alışverişe dokunmadı. (Pozitif sınıf: dolandırıcılık)</summary>

**TN.** Model "negatif" dedi ve haklıydı.
</details>

<details><summary>4. Bir duman dedektörü gerçek bir yangında öttü. (Pozitif sınıf: yangın)</summary>

**TP.**
</details>

<details><summary>5. Bir modelin TP = 30, FP = 10, FN = 20, TN = 940. Precision, recall, F1 ve accuracy nedir?</summary>

Precision $30/40 = 0{,}75$; recall $30/50 = 0{,}60$; F1 $= 2 \times 0{,}75 \times 0{,}60/1{,}35 = 0{,}667$; accuracy $970/1000 = 0{,}97$. Accuracy yüksek görünüyor, ama pozitiflerin %40'ı kaçırılıyor.
</details>

<details><summary>6. Bir hastalık binde 1 görülüyor. Recall'u 0,99, specificity'si 0,99 olan bir testin precision'ı yaklaşık kaçtır?</summary>

100.000 kişide 100 hasta: TP 99, FP $0{,}01 \times 99.900 \approx 999$. Precision $99/1.098 \approx 0{,}09$. Testi pozitif çıkanların sadece %9'u hasta.
</details>

<details><summary>7. Pozitif sınıfın %95 olduğu bir veride F1 = 0,97 bulundu. Bu modelin iyi olduğu söylenebilir mi?</summary>

Tek başına hayır. Herkese "pozitif" diyen model bile F1 = 0,974 alır. Specificity'ye ve MCC'ye bakmak, taban çizgisiyle karşılaştırmak gerekir.
</details>

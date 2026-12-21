## Bu konu neden var?

[Confusion matrix sayfasında](#confusion) her metriği tek bir eşik için hesapladık. Ama bir modelin çıktısı genellikle bir karar değil, bir **skordur**: "bu makinenin bu hafta arızalanma olasılığı 0,27". Karar, bu skoru bir eşikle karşılaştırınca ortaya çıkar ve eşik değiştikçe bütün confusion matrix değişir. Bir modeli tek bir eşikte değerlendirmek, bir fotoğraf makinesini tek bir ışık koşulunda denemeye benzer: başka bir ışıkta çok farklı sonuç verebilir.

**ROC eğrisi** ve **precision-recall (PR) eğrisi**, bir modelin **bütün eşiklerdeki** davranışını tek bir grafikte gösterir. Bu sayede iki soruyu birbirinden ayırabiliriz: "model pozitiflerle negatifleri ne kadar iyi sıralıyor?" (eşikten bağımsız) ve "hangi eşikte çalışmalıyım?" (iş kararına bağlı).

ROC'un adı (receiver operating characteristic, alıcı işletim karakteristiği) İkinci Dünya Savaşı'ndaki radar operatörlerinden gelir. Bir radar ekranındaki parlak nokta bir uçak da olabilir, bir kuş sürüsü de. Operatörün hassasiyet ayarı yükseldikçe daha çok uçak yakalanır ama daha çok kuş sürüsü de uçak sanılır. ROC eğrisi bu dengeyi bütün ayarlar için çizer.

> **Gerçek hayatta:** bir rüzgâr santrali işletmecisi, türbinlerin önümüzdeki hafta arızalanma riskini tahmin eden bir model kullanıyor. Bakım ekibi haftada en fazla 20 türbini kontrol edebiliyor. Model ROC-AUC ile seçiliyor, ama eşik bakım kapasitesine göre belirleniyor: her hafta en riskli 20 türbin. Ekip bu yüzden "ilk 20'nin kaçı gerçekten arızalandı?" sorusunu, yani belirli bir noktadaki precision'ı da izliyor.

**Kısaca:** bir modelin skorları bütün eşiklerde farklı bir confusion matrix verir; ROC ve PR eğrileri bu eşiklerin hepsini tek bir grafikte gösterir ve sıralama kalitesini eşik seçiminden ayırır.

## ROC eğrisi nasıl çizilir?

ROC eğrisinde yatay eksen **FPR** (yanlış pozitif oranı, $FP/(FP+TN)$), dikey eksen **TPR** (doğru pozitif oranı ya da recall, $TP/(TP+FN)$) olur. Eşiği en yüksekten başlayıp adım adım düşürürüz; her adımda bir (FPR, TPR) noktası çıkar.

**El örneği: on makine.** Bir fabrikada 10 makinenin önümüzdeki hafta arızalanma skorları ve gerçekte ne olduğu şöyle (1: arızalandı):

| Makine | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Skor | 0,95 | 0,85 | 0,80 | 0,70 | 0,60 | 0,55 | 0,40 | 0,30 | 0,20 | 0,10 |
| Arıza | 1 | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 |

4 makine arızalandı (pozitif), 6 makine sağlam kaldı (negatif). Eşiği her makinenin skoruna sırayla indirelim:

- Eşik 0,95: sadece makine 1 "riskli". TP 1, FP 0: TPR $1/4 = 0{,}25$, FPR $0/6 = 0$.
- Eşik 0,85: makine 2 de girdi. TPR 0,50, FPR 0.
- Eşik 0,80: makine 3 sağlamdı, FP oldu. TPR 0,50, FPR $1/6 = 0{,}167$.
- Eşik 0,70: TPR 0,75, FPR 0,167.
- Eşik 0,60 ve 0,55: iki sağlam makine daha girdi: FPR 0,333, sonra 0,50; TPR 0,75.
- Eşik 0,40: son arızalı makine girdi: TPR 1, FPR 0,50.
- Eşik 0,30, 0,20, 0,10: geri kalan sağlam makineler: FPR 0,667, 0,833, 1.

Bu noktaları sırayla birleştirince basamaklı bir eğri çıkar: her pozitif bir adım yukarı, her negatif bir adım sağa demektir. Kusursuz bir model bütün pozitifleri negatiflerden önce sıralar: eğri önce sol kenardan tepeye çıkar, sonra tepeden sağa gider. Rastgele bir model ise köşegen üzerinde ilerler.

**Kısaca:** ROC eğrisi, eşik düştükçe TPR'nin ve FPR'nin birlikte nasıl arttığını gösterir; her pozitif eğriyi yukarı, her negatif sağa taşır.

## AUC: bir olasılık olarak okumak

ROC eğrisinin altındaki alana **AUC** (area under the curve) denir. Notlardaki tanım, AUC'nin en sezgisel okumasıdır: **rastgele seçilen bir pozitifin skorunun, rastgele seçilen bir negatifin skorundan yüksek olma olasılığı**.

$$\text{AUC} = P\big(s(x^{+}) > s(x^{-})\big) = \frac{1}{n_+ \, n_-}\sum_{i \in +}\sum_{j \in -}\Big(\mathbb{1}[s_i > s_j] + \tfrac12\,\mathbb{1}[s_i = s_j]\Big)$$

**Terimler:**
- $s(x)$: modelin gözlem $x$'e verdiği skor; olasılık olması gerekmez, sadece sıralama önemlidir.
- $x^{+}$, $x^{-}$: rastgele seçilmiş bir pozitif ve bir negatif gözlem.
- $n_+$, $n_-$: pozitif ve negatif gözlem sayısı; örnekte 4 ve 6, yani $4 \times 6 = 24$ çift.
- $\mathbb{1}[s_i > s_j]$: çiftteki pozitifin skoru negatifinkinden büyükse 1; eşit skorlar yarım puan alır.

**El örneğinde:** 24 pozitif ve negatif çiftin 20'sinde arızalanan makinenin skoru sağlam makinenin skorundan yüksek. Sıralamayı bozan çiftler şunlar: 0,70'lik arızalı makinenin üstünde 0,80'lik bir sağlam makine var (1 çift), 0,40'lık arızalı makinenin üstünde 0,80, 0,60 ve 0,55'lik üç sağlam makine var (3 çift). AUC $= 20/24 = 0{,}833$; scikit-learn'ün `roc_auc_score` fonksiyonu da 0,833 veriyor. Bu tanım, istatistikteki **Mann-Whitney U** testinin istatistiğinin ölçeklenmiş hâlidir.

AUC 0,5 rastgele, 1 kusursuz sıralamadır. 0,5'in altında bir AUC, modelin sıralamayı ters yaptığını gösterir; skorları ters çevirmek onu 0,5'in üstüne taşır, ama böyle bir sonuç genellikle etiketlerde ya da kodda bir hata işaretidir.

**AUC'nin söylemediği şey:** AUC bir **sıralama** ölçüsüdür, eşikten ve olasılıkların doğruluğundan habersizdir. Bütün skorları ikiye bölen bir model aynı AUC'yi alır, ama olasılıkları artık yanlıştır; bu [kalibrasyonun](#kalibrasyon) konusudur. AUC ayrıca bütün eşikleri eşit önemde sayar; oysa uygulamada genellikle sadece en yüksek skorlu küçük bir dilimle ilgileniriz (örneğin haftada 20 türbin).

**Kısaca:** AUC, rastgele bir pozitifin rastgele bir negatiften yüksek skor alma olasılığıdır; sıralama kalitesini ölçer, olasılıkların doğruluğunu ya da belirli bir eşikteki başarıyı ölçmez.

## Precision-recall eğrisi

PR eğrisinde yatay eksen **recall** (TPR ile aynı), dikey eksen **precision**'dır. ROC ile farkı şudur: ROC'un iki ekseni de gerçek sınıfların **içinde** oranlardır (TPR pozitiflerin içinde, FPR negatiflerin içinde); precision ise modelin pozitif dediklerinin içinde bir orandır ve bu yüzden pozitiflerin oranına doğrudan bağlıdır.

**El örneğinde** eşik düştükçe (recall, precision) noktaları şöyledir: (0,25; 1), (0,50; 1), (0,50; 0,667), (0,75; 0,75), (0,75; 0,60), (0,75; 0,50), (1; 0,571), (1; 0,50), (1; 0,444), (1; 0,40). ROC eğrisi hep yukarı ve sağa giderken PR eğrisi zikzak çizer: her yeni negatif precision'ı düşürür, her yeni pozitif yükseltir.

PR eğrisinin altındaki alan genellikle **average precision** (AP) ile özetlenir: recall'un arttığı her adımda, o adımdaki precision ile recall artışının çarpımı toplanır.

$$\text{AP} = \sum_{n} (R_n - R_{n-1})\, P_n$$

**Terimler:**
- $n$: eşiğin $n$. değeri; eşikler yüksekten düşüğe sıralanır.
- $R_n$, $P_n$: $n$. eşikteki recall ve precision. $R_n - R_{n-1}$ sadece yeni bir pozitif yakalandığında sıfırdan büyüktür.
- Örnekte recall dört kez 0,25 artar ve bu anlardaki precision değerleri 1, 1, 0,75 ve 0,571'dir: AP $= 0{,}25 \times (1 + 1 + 0{,}75 + 0{,}571) = 0{,}830$.

**Kaynaklar burada farklı sayılar verebilir.** PR eğrisinin altındaki alanı noktaları düz çizgilerle birleştirip (yamuk kuralıyla) hesaplamak da mümkündür; el örneğinde bu 0,811 verir. Davis ve Goadrich (2006), PR uzayında noktalar arasında düz çizgiyle enterpolasyon yapmanın yanlış olduğunu, çünkü iki gerçek nokta arasındaki ara eşiklerin bu çizginin üzerinde olmadığını göstermiştir; bu yüzden scikit-learn'ün `average_precision_score` fonksiyonu enterpolasyonsuz AP'yi hesaplar. Rapor okurken "PR-AUC" yazan bir sayının hangisi olduğunu sormak gerekir.

**Rastgele model PR'da nerededir?** ROC'ta rastgele model her zaman köşegendir ve AUC'si 0,5'tir. PR'da rastgele bir modelin precision'ı her eşikte pozitiflerin oranına eşittir; yani "rastgele çizgi" yataydır ve yüksekliği veriye göre değişir. Pozitiflerin %2 olduğu bir veride AP = 0,20 çok iyi bir sonuçtur (rastgeleden 10 kat iyi); pozitiflerin %50 olduğu bir veride ise kötüdür.

**Kısaca:** PR eğrisi, eşik düştükçe recall ile precision'ın değişimini gösterir; average precision onu tek sayıya indirir; rastgele modelin PR değeri pozitif oranına eşittir, bu yüzden AP her zaman bu taban oranla birlikte okunmalıdır.

## Dengesiz veride neden PR'a bakılır?

Notlardaki örnek bunu iki sayıyla gösterir: 10 pozitif ve 100.000 negatifte A modeli 900, B modeli 90 kişiyi işaretliyor; ikisi de 9 pozitifi yakalıyor. TPR ikisinde de 0,9. FPR A'da $891/100.000 = 0{,}0089$, B'de $81/100.000 = 0{,}0008$: ikisi de sıfıra çok yakın ve ROC grafiğinde neredeyse aynı noktada görünürler. Ama precision A'da $9/900 = 0{,}01$, B'de $9/90 = 0{,}10$: B on kat daha iyidir. FPR'nin paydası 100.000 negatiftir ve bu büyük sayı yüzlerce yanlış alarmı "küçük bir oran" gibi gösterir; precision ise yanlış alarmları doğrudan modelin işaretledikleriyle kıyaslar.

Python bölümündeki deneyde aynı etki tek bir modelde görülüyor. Bir boosting modelinin test kümesinden negatifleri rastgele çıkarıp pozitif oranını değiştirdim. Pozitif oranı %5 iken ROC-AUC 0,895, AP 0,683; %20 iken ROC-AUC 0,896, AP 0,823; %50 iken ROC-AUC 0,888, AP 0,914. Model hiç değişmedi; ROC-AUC sabit kaldı, AP ise taban orana göre 0,68'den 0,91'e çıktı.

Bu, iki metriğin birbirinden iyi olduğu anlamına gelmez; farklı soruları cevaplarlar. ROC-AUC, modelin sıralama kalitesini taban orandan bağımsız ölçtüğü için farklı veri setlerindeki ya da farklı dönemlerdeki modelleri karşılaştırmaya uygundur. AP ise "bu taban oranda, alarmlarıma ne kadar güvenebilirim?" sorusunu cevaplar ve nadir olayları aradığımız işlerde (dolandırıcılık, arıza, nadir hastalık) daha bilgilendiricidir. Saito ve Rehmsmeier (2015) dengesiz veride PR grafiğinin ROC'tan daha bilgilendirici olduğunu gösterir; notlar da aynı tavsiyeyi verir.

**Kısaca:** ROC-AUC taban orandan bağımsızdır ve modelleri karşılaştırmaya uygundur; precision ve AP taban orana bağlıdır ve nadir olaylarda alarmların gerçek değerini gösterir; dengesiz veride ikisini birlikte raporlamak gerekir.

## Simülasyon: aynı model, iki eğri

<!-- sim -->

**Grafik nasıl okunur?** Soldaki ROC grafiğinde yatay eksen FPR (negatiflerin ne kadarına yanlışlıkla pozitif dendiği), dikey eksen TPR'dır (pozitiflerin ne kadarının yakalandığı). Mavi eğri modelin bütün eşiklerdeki davranışı, altındaki açık mavi alan AUC'dir; gri kesikli köşegen rastgele bir modeldir. Sağdaki PR grafiğinde yatay eksen recall, dikey eksen precision'dır; yeşil eğri modeldir, gri kesikli yatay çizgi rastgele bir modelin precision'ıdır ve yüksekliği pozitif oranına eşittir. İki grafikteki turuncu nokta seçili eşiktir. Kutucuklar ROC-AUC'yi, AP'yi (yanında rastgele modelin AP'si), seçili eşikteki TPR ve FPR'yi ve precision'ı gösterir.

Varsayılan ayarlarda (ayırma gücü 1,5, pozitifler %5) ROC-AUC 0,856 ile iyi görünür, ama AP sadece 0,331'dir. Pozitif oranını %50'ye çıkarınca ROC-AUC yine 0,856'dır, AP 0,852'ye çıkar. %0,5'e indirince AP 0,065'e düşer; yine de rastgele modelin 0,005'inden 13 kat iyidir. Eşiği 60'tan 40'a indirince turuncu nokta ROC'ta sağa ve yukarı, PR'da sağa ve aşağı kayar.

## Eşik seçimi

Eğri bir modeli değerlendirir; eşik ise bir kararı belirler. Eşik seçmenin dört yaygın yolu vardır ve Python bölümündeki arıza tahmini deneyinde üçü çok farklı sonuçlar verdi (test kümesinde 20.000 makine-gün, 453 arıza).

**1. Youden J istatistiği:** $J = \text{TPR} - \text{FPR}$'yi en büyük yapan eşik; ROC eğrisinin köşegenden en uzak noktasıdır. Pozitif ve negatif hatalara eşit önem verir, taban oranı dikkate almaz. Deneyde eşik 0,022 çıktı: 1.842 makine işaretlendi ve 453 arızanın 349'u yakalandı (recall 0,770), ama precision sadece 0,189.

**2. F1'i en büyük yapan eşik:** precision ile recall'u dengeler. Deneyde eşik 0,088: 443 makine işaretlendi, recall 0,581, precision 0,594.

**3. Kapasiteye göre eşik (top-k):** ekip haftada 200 makineyi kontrol edebiliyorsa, en yüksek skorlu 200 makine seçilir. Deneyde bu 200 makinenin 173'ü gerçekten arızalandı (precision 0,865), ama arızaların sadece %38'i yakalandı.

**4. Maliyete göre eşik:** bir yanlış alarmın ve kaçırılan bir arızanın maliyeti biliniyorsa, beklenen maliyeti en küçük yapan eşik seçilir; olasılıklar kalibre ise bu eşik $C_{FP}/(C_{FP}+C_{FN})$'dir. Ayrıntılar [maliyete duyarlı öğrenme](#cost-sensitive) sayfasında.

Murphy'nin kitabı bir beşinci özet de verir: **eşit hata oranı** (EER), yani FPR'nin FNR'ye ($1 - \text{TPR}$) eşit olduğu nokta; biyometrik doğrulamada (parmak izi, yüz tanıma) yaygın bir raporlama biçimidir.

Hangisinin doğru olduğu bir istatistik sorusu değildir. Youden J nadir olaylarda çok fazla alarm üretir; F1 maliyetleri bilmez; top-k kapasiteye uyar ama kaçırılan vakaları görmez. İş kararını en iyi yansıtan yöntem seçilmeli ve eşik **doğrulama** verisinde belirlenip test verisinde ölçülmelidir.

**Kısaca:** eşik, Youden J, F1, kapasite ya da maliyetle seçilebilir; bu yöntemler aynı modelde çok farklı eşikler verir ve doğru olan iş kararına bağlıdır.

## Python ile

Kod, sentetik bir kestirimci bakım verisi üretiyor: 40.000 makine-gün, yaklaşık %2'si bir hafta içinde arızayla bitiyor. İki modelin ROC-AUC ve AP değerlerini karşılaştırıyor, aynı modelin taban oran değişince nasıl göründüğünü gösteriyor, AUC farkı için bootstrap güven aralığı hesaplıyor ve üç eşik seçme yöntemini karşılaştırıyor.

```python
import numpy as np, pandas as pd
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score, roc_curve, precision_recall_curve

# Kestirimci bakım: 40.000 makine-gün, yaklaşık %2'si bir hafta içinde arızayla bitiyor
X, y = make_classification(n_samples=40000, n_features=15, n_informative=8, n_redundant=2, weights=[0.98],
                           class_sep=0.8, flip_y=0.005, random_state=11)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.5, stratify=y, random_state=0)
models = {"logistic": LogisticRegression(max_iter=2000), "boosting": HistGradientBoostingClassifier(random_state=0)}
scores = {n: m.fit(X_tr, y_tr).predict_proba(X_te)[:, 1] for n, m in models.items()}
print("failure share:", round(y_te.mean(), 4))
for n, s in scores.items():
    print(f"{n:9s} ROC-AUC {roc_auc_score(y_te, s):.3f}  PR-AUC (AP) {average_precision_score(y_te, s):.3f}")

# 1) Aynı model, farklı taban oranlar: negatifleri çıkararak arıza oranını yükseltmek
r = np.random.default_rng(0); s = scores["boosting"]
pos, neg = np.where(y_te == 1)[0], np.where(y_te == 0)[0]
for share in [0.05, 0.20, 0.50]:
    keep = np.r_[pos, r.choice(neg, int(len(pos) * (1 - share) / share), replace=False)]
    print(f"failure share {share:.2f}: ROC-AUC {roc_auc_score(y_te[keep], s[keep]):.3f}  AP {average_precision_score(y_te[keep], s[keep]):.3f}")

# 2) AUC farkı için bootstrap güven aralığı
diffs = []
for _ in range(1000):
    i = r.integers(0, len(y_te), len(y_te))
    diffs.append(roc_auc_score(y_te[i], scores["boosting"][i]) - roc_auc_score(y_te[i], scores["logistic"][i]))
print("AUC difference (boosting - logistic) 95% CI:", np.percentile(diffs, [2.5, 97.5]).round(3))

# 3) Boosting modeli için üç eşik seçme yolu
fpr, tpr, th = roc_curve(y_te, s)
j = np.argmax(tpr - fpr)
prec, rec, th2 = precision_recall_curve(y_te, s)
f1 = 2 * prec[:-1] * rec[:-1] / (prec[:-1] + rec[:-1] + 1e-12); k = np.argmax(f1)
top = np.sort(s)[::-1][199]                                     # kapasite: 200 kontrol
rows = []
for name, t in [("Youden J (max TPR - FPR)", th[j]), ("max F1", th2[k]), ("top 200 machines", top)]:
    pred = s >= t
    tp = (pred & (y_te == 1)).sum(); fp = (pred & (y_te == 0)).sum()
    rows.append(dict(rule=name, threshold=t, flagged=pred.sum(), caught=tp, recall=tp / y_te.sum(), precision=tp / pred.sum()))
print(pd.DataFrame(rows).round(3).to_string(index=False))
```

Çıktı:

```
failure share: 0.0226
logistic  ROC-AUC 0.727  PR-AUC (AP) 0.353
boosting  ROC-AUC 0.897  PR-AUC (AP) 0.599
failure share 0.05: ROC-AUC 0.895  AP 0.683
failure share 0.20: ROC-AUC 0.896  AP 0.823
failure share 0.50: ROC-AUC 0.888  AP 0.914
AUC difference (boosting - logistic) 95% CI: [0.143 0.198]
                    rule  threshold  flagged  caught  recall  precision
Youden J (max TPR - FPR)      0.022     1842     349   0.770      0.189
                  max F1      0.088      443     263   0.581      0.594
        top 200 machines      0.263      200     173   0.382      0.865
```

Çıktı nasıl okunur: test kümesinde 20.000 makine-günün %2,26'sı, yani 453'ü arızayla bitiyor. Boosting modeli lojistik regresyondan hem ROC-AUC'de (0,897'ye karşı 0,727) hem AP'de (0,599'a karşı 0,353) belirgin biçimde iyi; bootstrap güven aralığı (0,143 ile 0,198) sıfırı içermediği için bu fark şansla açıklanamaz. AP'yi okurken taban oranı unutmamak gerekir: rastgele bir modelin AP'si 0,023 olurdu. Eşik tablosunda Youden J 1.842 makineyi işaretleyip 453 arızanın 349'unu yakalıyor ama alarmların sadece %19'u doğru; en yüksek F1 eşiği 443 makine işaretliyor ve alarmların %59'u doğru; kapasiteye göre seçilen ilk 200 makinenin %86,5'i gerçekten arızalanıyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Dengesiz veride sadece ROC-AUC raporlamak.** ROC-AUC yüksek görünürken alarmların çoğu yanlış olabilir. *Çözüm:* AP'yi ve rastgele modelin AP'sini (pozitif oranı) birlikte raporlamak; kullanılacak eşikteki precision'ı da vermek.

**AUC'yi olasılıkların doğruluğu sanmak.** AUC sadece sıralamaya bakar; olasılıklar sistematik olarak yüksek ya da düşük olsa bile AUC değişmez. *Çözüm:* olasılıklar kullanılacaksa [kalibrasyon](#kalibrasyon) eğrisine ve Brier skoruna bakmak.

**Küçük AUC farklarını anlamlı saymak.** 0,005'lik bir AUC farkı, test kümesi değişince kaybolabilir. *Çözüm:* bootstrap ya da DeLong testiyle güven aralığı hesaplamak; iki modelin aynı test kümesindeki tahminlerini karşılaştırmak ([iki modeli kıyaslamak](#model-karsilastirma)).

**Eşiği test verisinde seçmek.** Test verisinde F1'i en büyük yapan eşik seçilirse, aynı veride ölçülen F1 iyimser olur. *Çözüm:* eşiği doğrulama verisinde ya da çapraz doğrulamayla seçip test verisinde bir kez ölçmek.

**PR-AUC'yi yamuk kuralıyla hesaplamak.** Düz çizgiyle enterpolasyon PR alanını olduğundan farklı gösterir (el örneğinde 0,811'e karşı 0,830). *Çözüm:* `average_precision_score` kullanmak ve raporda hangi yöntemin kullanıldığını yazmak.

**Bütün eğriyi özetlemek, ilgilenilen bölgeyi kaçırmak.** Sadece en riskli %1 ile ilgileniyorsak, eğrinin geri kalanı karşılaştırmayı bozar. *Çözüm:* kısmi AUC (örneğin FPR 0 ile 0,05 arası; scikit-learn'de `max_fpr`), precision@k ya da recall@k kullanmak; ayrıntılar [ranking metrikleri](#ranking-metrics) sayfasında.

**Çok sınıflı problemlerde tek bir eğri beklemek.** ROC ve PR iki sınıf için tanımlıdır. *Çözüm:* her sınıf için bire karşı hepsi (one-vs-rest) eğrileri çizip makro ya da ağırlıklı ortalama almak ([çok sınıflı sınıflandırma](#multiclass)).

**Kısaca:** ROC ve PR ile ilgili sık hatalar dengesiz veride sadece ROC-AUC'ye bakmak, AUC'yi kalibrasyon sanmak, küçük farkları anlamlı saymak, eşiği test verisinde seçmek, PR alanını yanlış hesaplamak ve ilgilenilen bölgeyi gözden kaçırmaktır.

## Kendini sına

<details><summary>1. 3 pozitif ve 3 negatif gözlemin skorları: pozitifler 0,9; 0,6; 0,3; negatifler 0,8; 0,4; 0,1. AUC nedir?</summary>

9 çift var. 0,9 her üç negatiften yüksek (3), 0,6 iki negatiften yüksek (0,4 ve 0,1; 2), 0,3 bir negatiften yüksek (0,1; 1). AUC $= 6/9 = 0{,}667$.
</details>

<details><summary>2. Bir modelin AUC'si 0,30 çıktı. Ne düşünmeli?</summary>

Model sıralamayı büyük ölçüde ters yapıyor. Skorlar ters çevrilirse AUC 0,70 olur, ama önce etiketlerin ve skorların doğru eşleştiğini, pozitif sınıfın doğru seçildiğini kontrol etmek gerekir; bu genellikle bir kod hatasıdır.
</details>

<details><summary>3. Pozitiflerin %1 olduğu bir veride bir modelin AP'si 0,15. Bu iyi mi?</summary>

Rastgele bir modelin AP'si 0,01 olurdu; model ondan 15 kat iyi. Aynı 0,15, pozitiflerin %50 olduğu bir veride ise rastgeleden kötü olurdu. AP her zaman taban oranla birlikte okunmalıdır.
</details>

<details><summary>4. İki modelin ROC-AUC'si aynı (0,85), ama birinin AP'si 0,40, diğerininki 0,25. Bu nasıl olabilir?</summary>

AUC bütün sıralamanın özetidir. İlk modelin en yüksek skorlu kısmı daha temiz (ilk sıralarda daha az negatif var), ikincisinin ise sıralamanın ortasında daha iyi. AP, en yüksek skorlara daha çok ağırlık verdiği için bu farkı gösterir.
</details>

<details><summary>5. Bir hastane günde en fazla 50 hastayı ek teste gönderebiliyor. Hangi eşik seçme yöntemi uygundur?</summary>

Kapasiteye göre seçim (top-k): her gün en yüksek skorlu 50 hasta. İzlenecek metrik precision@50 ve bu 50 hastanın yakaladığı hasta oranıdır (recall@50).
</details>

<details><summary>6. Bir modelin skorlarının hepsini 2'ye bölersek ROC-AUC ve AP nasıl değişir?</summary>

İkisi de değişmez, çünkü sıralama aynı kalır. Değişen şey olasılıkların kendisidir: model artık kalibre değildir. Bunu Brier skoru ve kalibrasyon eğrisi gösterir.
</details>

## Bu konu neden var?

Bir tarım teknolojisi şirketi, yaprak fotoğraflarından bitki hastalığını tanıyan iki model geliştirmiş. Aynı 300 fotoğraflık test kümesinde A modeli %91, B modeli %93 doğruluk alıyor. B'yi canlıya almalı mıyız? İki puanlık fark gerçek bir üstünlük mü, yoksa bu 300 fotoğrafın şansı mı? Başka 300 fotoğrafla sıralama tersine dönebilir mi?

Bu soru her model karşılaştırmasında sorulmalıdır, çünkü bir test kümesi sonsuz bir evrenden çekilmiş küçük bir örneklemdir. [Hipotez testleri](#hipotez-mantigi) bu sorunun genel cevabıdır; ama iki model aynı test kümesinde değerlendirildiğinde ölçümler **eşleştirilmiştir** (her fotoğraf iki modelde de var) ve bu yapıyı kullanan testler hem daha doğru hem daha güçlüdür. Bu sayfa önce tek bir test kümesi için **McNemar testini**, sonra çapraz doğrulamayla yapılan karşılaştırmalarda doğru ve yanlış testleri anlatıyor.

> **Gerçek hayatta:** bir bankanın model risk birimi, yeni bir kredi skorlama modelinin eski modelin yerine geçmesini onaylamadan önce, ikisinin aynı 12 aylık geri test verisindeki sonuçlarını karşılaştırıyor. Rapor sadece "yeni model AUC'de 0,012 daha iyi" demiyor; farkın güven aralığını ve eşleştirilmiş bir testin p değerini de veriyor. Fark şansla açıklanabiliyorsa, yeni modelin getirdiği ek karmaşıklık kabul edilmiyor.

**Kısaca:** iki modelin aynı test kümesindeki küçük bir farkı şanstan gelebilir; aynı örneklerde ölçüldükleri için eşleştirilmiş testlerle karşılaştırılmaları gerekir.

## McNemar testi

Tanım: McNemar testi, aynı test kümesinde yalnızca **birinin doğru** bildiği örneklere bakar. İki modelin her örnekteki sonucunu bir 2×2 tabloya yazarız:

| | B doğru | B yanlış |
|---|---|---|
| **A doğru** | ikisi de doğru | $b$ (sadece A doğru) |
| **A yanlış** | $c$ (sadece B doğru) | ikisi de yanlış |

İkisinin de doğru bildiği ya da ikisinin de yanlış bildiği örnekler iki modelin farkı hakkında hiçbir şey söylemez: bu örneklerde modeller "berabere"dir. Fark sadece **ayrıştıkları** örneklerden gelir. İki model eşit iyiyse ($H_0$), ayrıştıkları örneklerin yarısında A'nın, yarısında B'nin haklı çıkmasını bekleriz; yani $b$ ile $c$ yakın olmalıdır.

$$\chi^2 = \frac{(|b-c|-1)^2}{b+c}$$

**Terimler:**
- $b$: sadece 1. modelin (A) doğru bildiği örnek sayısı; $c$: sadece 2. modelin (B) doğru bildiği örnek sayısı.
- $b + c$: iki modelin ayrıştığı örnek sayısı; testin gerçek "örneklem büyüklüğü" budur.
- $-1$: süreklilik düzeltmesi (Edwards); küçük sayılarda, sürekli ki-kare dağılımının kesikli sayımlara daha iyi uyması için. Düzeltmesiz versiyon $(b-c)^2/(b+c)$'dir.
- $\chi^2$: $H_0$ altında yaklaşık olarak 1 serbestlik dereceli ki-kare dağılır; 3,84'ün üstü %5 düzeyinde anlamlıdır.

**Kesin (exact) versiyon.** $b + c$ küçükse (yaklaşık 25'in altında) ki-kare yaklaşımı yerine binom testi kullanılır: $H_0$ altında $b$, $n = b + c$ denemeli ve başarı olasılığı 0,5 olan bir binom dağılımına uyar. Bu, "ayrıştıkları örneklerde yazı tura atıyor olsalardı, bu kadar dengesiz bir sonuç ne kadar olası?" sorusudur. Kaynaklar burada farklı tavsiyeler verir: notlar süreklilik düzeltmeli formülü verir; birçok güncel kaynak ise bilgisayarla kolayca hesaplanabildiği için her durumda kesin binom testini önerir.

**El örneği.** 200 yaprak fotoğrafında: ikisi de doğru 150, sadece A doğru 25, sadece B doğru 10, ikisi de yanlış 15. A'nın doğruluğu $175/200 = 0{,}875$, B'ninki $160/200 = 0{,}80$.

- Düzeltmesiz: $\chi^2 = (25 - 10)^2/35 = 6{,}43$, $p = 0{,}011$.
- Süreklilik düzeltmeli: $\chi^2 = (15 - 1)^2/35 = 5{,}60$, $p = 0{,}018$.
- Kesin binom testi: 35 denemede 25 ya da daha uç bir sonucun iki yönlü olasılığı $p = 0{,}017$.

Üçü de %5 düzeyinde A'nın daha iyi olduğunu söyler. Aynı iki doğruluğu (0,875 ve 0,80) eşleştirmeyi görmezden gelen bir iki oran testiyle karşılaştırsaydık $p = 0{,}042$ bulurduk: sonuç yine anlamlı, ama çok daha sınırda. Eşleştirilmemiş test, 165 "berabere" örneğin varyansını da hesaba katar ve farkı gürültünün içinde daha zor görür.

**Kısaca:** McNemar testi sadece iki modelin ayrıştığı örneklere bakar ve bu örneklerde ikisinin eşit sıklıkla haklı çıkıp çıkmadığını test eder; küçük sayılarda kesin binom versiyonu kullanılır.

## Simülasyon: eşleştirmenin gücü

<!-- sim -->

**Grafik nasıl okunur?** Yatay eksen test kümesindeki örnek sayısı, dikey eksen gerçekte var olan bir doğruluk farkını testin %5 düzeyinde yakalama olasılığıdır (testin **gücü**). Mavi eğri McNemar testi, sarı kesikli eğri eşleştirilmemiş iki oran testidir; gri kesikli çizgi geleneksel %80 güç hedefidir; turuncu dikey çizgi seçtiğin test kümesi büyüklüğüdür. Tablo, o büyüklükte beklenen 2×2 tabloyu gösterir. Kutucuklar iki testin gücünü, %80 güce ulaşmak için gereken örnek sayısını ve beklenen $b$ ile $c$'yi verir.

Varsayılan ayarlarda (doğruluklar %85 ve %87, aynı örneklerde yanılma korelasyonu 0,6) 1.000 örnekle McNemar'ın gücü %53, eşleştirilmemiş testinki %25'tir. %80 güç için McNemar'a 1.900, eşleştirilmemiş teste 4.750 örnek gerekir. Korelasyonu 0,9'a çıkarınca McNemar'ın ihtiyacı 500 örneğe iner: modeller çoğunlukla aynı örneklerde yanıldığında, ayrıştıkları az sayıdaki örnek çok şey söyler. Korelasyonu 0'a indirince iki test eşitlenir. İki doğruluğu eşitleyince güç %5'e iner: fark yokken test yine de şans eseri %5 ihtimalle "anlamlı" der; bu, seçtiğimiz anlamlılık düzeyinin kendisidir.

## İkiden fazla model: Cochran's Q testi

McNemar iki modeli karşılaştırır. Aynı test setinde üç ya da daha fazla model varsa, önce hepsini birlikte sınayan **Cochran's Q testi** kullanılır. Mantık McNemar'la aynıdır: yalnızca modellerin **farklı** sonuç verdiği örnekler bilgi taşır.

- $H_0$: bütün modellerin doğruluk oranı aynıdır ($p_A = p_B = p_C$).
- $H_1$: en az bir modelin doğruluk oranı diğerlerinden farklıdır.

Test istatistiği, $k$ model ve her örnek için "kaç model doğru bildi" sayısı $R_i$ ile:

$$Q = (k-1)\,\frac{k\sum_j C_j^2 - N^2}{kN - \sum_i R_i^2}$$

- $C_j$: model $j$'nin doğru bildiği örnek sayısı.
- $N$: bütün doğru cevapların toplamı ($\sum_j C_j$).
- $R_i$: örnek $i$'yi doğru bilen model sayısı (0 ile $k$ arası).

$H_0$ doğruysa $Q$ yaklaşık $k - 1$ serbestlik dereceli chi-square dağılır.

**Çözümlü örnek:** 12 test örneği, 3 model (1 = doğru).

| Örnek türü | A | B | C | Kaç örnek | $R_i$ |
|---|---|---|---|---|---|
| Hepsi doğru | 1 | 1 | 1 | 5 | 3 |
| Hepsi yanlış | 0 | 0 | 0 | 1 | 0 |
| A ve B doğru | 1 | 1 | 0 | 2 | 2 |
| Sadece A doğru | 1 | 0 | 0 | 2 | 1 |
| A ve C doğru | 1 | 0 | 1 | 1 | 2 |
| Sadece B doğru | 0 | 1 | 0 | 1 | 1 |

- Doğru sayıları: $C_A = 10$, $C_B = 8$, $C_C = 6$ (doğruluk %83, %67, %50). $N = 24$.
- $\sum C_j^2 = 100 + 64 + 36 = 200$.
- $\sum R_i^2 = 5 \cdot 9 + 1 \cdot 0 + 2 \cdot 4 + 2 \cdot 1 + 1 \cdot 4 + 1 \cdot 1 = 60$.
- $Q = 2 \cdot \dfrac{3 \cdot 200 - 576}{3 \cdot 24 - 60} = 2 \cdot \dfrac{24}{12} = 4{,}0$.
- 2 serbestlik dereceli chi-square'de p-value $= e^{-4/2} \approx 0{,}135$.

**Karar:** $0{,}135 > 0{,}05$, $H_0$ reddedilemez. **Sonuç:** doğruluklar %83, %67 ve %50 gibi çok farklı görünse de 12 örnek, farkın şanstan kaynaklanmadığını göstermeye yetmez. Aynı tablo 5 kat büyük olsaydı (60 örnek) $Q = 20$ ve p-value 0,00005 çıkardı: fark gerçek olurdu.

**$H_0$ reddedilirse ne yapılır?** Cochran's Q sadece "en az biri farklı" der, hangisi olduğunu söylemez. Ardından modeller ikişer ikişer McNemar ile karşılaştırılır ve çoklu karşılaştırma için düzeltme yapılır (Bonferroni: 3 karşılaştırmada her biri için eşik $0{,}05/3 = 0{,}017$).

**F-test alternatifi:** aynı soruyu chi-square yerine F dağılımıyla soran bir F-test de vardır; küçük örneklerde biraz daha doğru sonuç verir. Python'da `mlxtend.evaluate` modülünde `cochrans_q` ve `ftest` fonksiyonları ikisini de hesaplar.

**Friedman testinden farkı:** Cochran's Q, **tek bir test setinde** örnek örnek doğru/yanlış sonuçlarına bakar. Friedman testi ise modelleri **birden çok veri setindeki** skorlarının sıralarıyla karşılaştırır.

## Tek bir test kümesi yetmezse: çapraz doğrulama ile karşılaştırma

McNemar testi tek bir eğitim ve tek bir test kümesi varsayar. Model bir kez eğitildiği için, eğitim verisindeki rastlantısallığı (hangi örneklerin eğitime düştüğü, rastgele tohum) hesaba katmaz. Veri küçükse, iki modeli çapraz doğrulamada her katta karşılaştırmak daha cazip görünür. Ama burada yaygın ve tehlikeli bir hata vardır.

**Yanlış yol: katlardaki farklara doğrudan t testi.** 10 kez tekrarlanan 10 katlı çapraz doğrulamada 100 doğruluk farkı elde ederiz ve bunlara bir eşleştirilmiş t testi uygulamak cazip gelir. Ama bu 100 fark birbirinden bağımsız değildir: her katın eğitim kümesi diğer katların eğitim kümeleriyle %89 oranında örtüşür, aynı örnekler defalarca test edilir. t testi farkların varyansını olduğundan küçük tahmin eder ve neredeyse her farkı "anlamlı" bulur. Dietterich (1998) bunun yanlış alarm oranını %5'in çok üstüne çıkardığını göstermiştir.

**Düzeltilmiş t testi (Nadeau ve Bengio, 2003).** Varyansı örtüşmeyi hesaba katarak büyütür:

$$t = \frac{\bar d}{\sqrt{\left(\dfrac{1}{k} + \dfrac{n_{\text{test}}}{n_{\text{eğitim}}}\right)\hat\sigma^2_d}}$$

**Terimler:**
- $\bar d$: $k$ kattaki doğruluk farklarının ortalaması; $\hat\sigma^2_d$: farkların örneklem varyansı.
- $k$: toplam kat sayısı (10 tekrar × 10 kat = 100).
- $n_{\text{test}}/n_{\text{eğitim}}$: test ve eğitim kümelerinin büyüklük oranı; 10 katlı CV'de $1/9$. Bu terim, katlar arasındaki korelasyonun yarattığı ek belirsizliği temsil eder. Naif t testinde bu terim yoktur; sadece $1/k$ vardır.
- $t$: $k - 1$ serbestlik dereceli t dağılımıyla karşılaştırılır.

**5×2 CV paired t testi (Dietterich, 1998).** Veri 5 kez rastgele ikiye bölünür; her bölünmede iki model önce bir yarıda eğitilip diğerinde test edilir, sonra tersi yapılır. İki yarı örtüşmediği için varyans daha dürüst tahmin edilir; istatistik 5 serbestlik dereceli t dağılımına uyar. Yanlış alarm oranı düşüktür, ama her model verinin sadece yarısıyla eğitildiği için güç sınırlıdır.

**Eşleştirilmiş bootstrap.** Tek bir test kümesinde, örnekleri yerine koyarak yeniden örnekleyip her seferinde iki modelin farkını hesaplamak, farkın güven aralığını verir. Doğruluk dışındaki her metrik için (AUC, F1, NDCG) kullanılabilir. AUC farkı için ayrıca DeLong testi de yaygındır ([ROC sayfası](#roc-pr)).

**Birden çok veri setinde karşılaştırma.** Bir yöntemin genel olarak daha iyi olup olmadığı soruluyorsa (örneğin bir makalede), Demšar (2006) veri setleri üzerinden Wilcoxon işaretli sıralar testini ([non-parametrik testler](#nonparametrik)), ikiden çok yöntem için Friedman testini ve ardından Nemenyi karşılaştırmasını önerir.

**Kısaca:** çapraz doğrulama katlarındaki farklara düz t testi uygulamak yanlıştır, çünkü katlar örtüşür; düzeltilmiş t testi, 5×2 CV testi ya da eşleştirilmiş bootstrap kullanılmalıdır.

## Deney: aynı iki model, altı yöntem

Python bölümündeki kod 1.200 yaprak fotoğrafının sentetik özelliklerinde (%30'u hastalıklı) bir random forest (A) ile bir histogram gradient boosting (B) modelini karşılaştırıyor. Sonuçlar:

| Yöntem | Fark (B − A) | p değeri |
|---|---|---|
| Tek test kümesi (300 fotoğraf): McNemar kesin | 0,020 (0,91'e karşı 0,93) | 0,180 |
| Aynı test kümesi: eşleştirilmemiş iki oran testi (yanlış) | 0,020 | 0,367 |
| Aynı test kümesi: eşleştirilmiş bootstrap %95 aralığı | −0,003 ile 0,047 | (aralık 0'ı içeriyor) |
| 10×10 CV: naif eşleştirilmiş t testi (yanlış) | 0,0145 | 1,7 × 10⁻⁹ |
| 10×10 CV: düzeltilmiş t testi | 0,0145 | 0,059 |
| 5×2 CV paired t testi | | 0,270 |

Tablo nasıl okunur: her satır aynı soruyu ("B gerçekten daha iyi mi?") farklı bir yöntemle sorar. Test kümesinde 300 fotoğrafın 286'sında modeller aynı sonucu verdi; ayrıştıkları 14 fotoğrafın 10'unda B, 4'ünde A haklıydı. McNemar bunun şansla açıklanabileceğini söylüyor (p = 0,18). Naif CV t testi ise farkı neredeyse kesin buluyor (p = 1,7 × 10⁻⁹): bu, örtüşen katların yarattığı sahte bir kesinliktir. Düzeltilmiş t testi p = 0,059 veriyor: fark muhtemelen gerçek ama %5 düzeyinde kanıtlanmış değil. Bu durumda dürüst sonuç şudur: B biraz daha iyi görünüyor, ama mevcut veriyle bunu güvenle söyleyemeyiz; daha fazla test verisi toplanmalı ya da karar, farkın büyüklüğü ve B'nin getirdiği maliyetle birlikte verilmelidir.

**İstatistiksel anlamlılık ile pratik önem farklıdır.** Çok büyük bir test kümesinde 0,001'lik bir fark bile "anlamlı" çıkabilir; ama bu fark bir modeli değiştirmenin maliyetine değmeyebilir. Bir p değerinin yanında her zaman farkın büyüklüğü ve güven aralığı da raporlanmalıdır.

## Python ile

```python
import numpy as np, pandas as pd
from scipy import stats
from statsmodels.stats.contingency_tables import mcnemar
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier

# 30 görüntü özelliğine indirgenmiş bitki hastalığı fotoğrafları; 1.200 yaprak, 10'da 3'ü hastalıklı
X, y = make_classification(n_samples=1200, n_features=30, n_informative=10, n_redundant=5, weights=[0.7],
                           class_sep=0.8, random_state=6)
A = RandomForestClassifier(n_estimators=300, random_state=0, n_jobs=-1)
B = HistGradientBoostingClassifier(random_state=0)

# 1) Tek bir test kümesinde McNemar
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, stratify=y, random_state=0)
ra = A.fit(X_tr, y_tr).predict(X_te) == y_te
rb = B.fit(X_tr, y_tr).predict(X_te) == y_te
table = [[np.sum(ra & rb), np.sum(ra & ~rb)], [np.sum(~ra & rb), np.sum(~ra & ~rb)]]
print("accuracy A", ra.mean().round(4), "| B", rb.mean().round(4), "| table [[both right, only A], [only B, both wrong]]:", [[int(v) for v in row] for row in table])
print("McNemar exact p:", round(mcnemar(table, exact=True).pvalue, 4),
      "| chi2 with continuity:", round(mcnemar(table, exact=False, correction=True).statistic, 3),
      "p:", round(mcnemar(table, exact=False, correction=True).pvalue, 4))
n = len(y_te); pa, pb = ra.mean(), rb.mean(); pp = (pa + pb) / 2
z = (pb - pa) / np.sqrt(pp * (1 - pp) * 2 / n)
print("unpaired two-proportion z test p (wrong here):", round(2 * stats.norm.sf(abs(z)), 4))

# 2) Aynı test kümesinde doğruluk farkı için eşleştirilmiş bootstrap
r = np.random.default_rng(0)
d = [(rb[i].mean() - ra[i].mean()) for i in (r.integers(0, n, n) for _ in range(5000))]
print("bootstrap 95% CI for accuracy(B) - accuracy(A):", np.percentile(d, [2.5, 97.5]).round(4))

# 3) Çapraz doğrulama: naif eşleştirilmiş t testi ve düzeltilmiş t testi (Nadeau ve Bengio)
diffs = []
for rep in range(10):                                                    # 10 x 10 katlı CV
    cv = StratifiedKFold(10, shuffle=True, random_state=rep)
    diffs.extend(cross_val_score(B, X, y, cv=cv) - cross_val_score(A, X, y, cv=cv))
diffs = np.array(diffs); k = len(diffs); n_te, n_tr = len(y) / 10, len(y) * 9 / 10
t_naive = diffs.mean() / (diffs.std(ddof=1) / np.sqrt(k))
t_corr = diffs.mean() / np.sqrt((1 / k + n_te / n_tr) * diffs.var(ddof=1))
print(f"mean CV accuracy difference {diffs.mean():.4f} over {k} folds")
print(f"naive t = {t_naive:.2f}, p = {2 * stats.t.sf(abs(t_naive), k - 1):.2e} | "
      f"corrected t = {t_corr:.2f}, p = {2 * stats.t.sf(abs(t_corr), k - 1):.4f}")

# 4) Dietterich'in 5x2 CV paired t testi
p_diff, s2 = [], []
for rep in range(5):
    X1, X2, y1, y2 = train_test_split(X, y, test_size=0.5, stratify=y, random_state=100 + rep)
    pd_ = []
    for (Xa, ya, Xb, yb) in [(X1, y1, X2, y2), (X2, y2, X1, y1)]:
        pd_.append(B.fit(Xa, ya).score(Xb, yb) - A.fit(Xa, ya).score(Xb, yb))
    m = np.mean(pd_); s2.append((pd_[0] - m) ** 2 + (pd_[1] - m) ** 2); p_diff.append(pd_[0])
t52 = p_diff[0] / np.sqrt(np.mean(s2))
print(f"5x2cv t = {t52:.2f}, p = {2 * stats.t.sf(abs(t52), 5):.4f}")
```

Çıktı:

```
accuracy A 0.91 | B 0.93 | table [[both right, only A], [only B, both wrong]]: [[269, 4], [10, 17]]
McNemar exact p: 0.1796 | chi2 with continuity: 1.786 p: 0.1814
unpaired two-proportion z test p (wrong here): 0.3666
bootstrap 95% CI for accuracy(B) - accuracy(A): [-0.0033  0.0467]
mean CV accuracy difference 0.0145 over 100 folds
naive t = 6.64, p = 1.68e-09 | corrected t = 1.91, p = 0.0592
5x2cv t = 1.24, p = 0.2700
```

Kodun önemli noktaları: `statsmodels`'ın `mcnemar` fonksiyonu 2×2 tabloyu alır ve kesin ya da ki-kare versiyonunu hesaplar. Bu tabloda ayrışan örnek sayısı 14 ($b + c$) olduğu için kesin test daha uygundur; ki-kare versiyonu da yakın bir sonuç veriyor. 5×2 CV testinde, Dietterich'in tanımına uygun olarak, pay olarak sadece ilk tekrarın ilk farkı kullanılır; payda bütün tekrarların varyanslarının ortalamasıdır.

## Sık görülen sorunlar ve nasıl çözülür?

**İki modeli farklı test kümelerinde karşılaştırmak.** Farklı kümelerde ölçülen doğruluklar örneklerin zorluğu yüzünden farklı çıkabilir. *Çözüm:* her zaman aynı test kümesi ve aynı katlar; tahminleri saklayıp eşleştirilmiş testlerle karşılaştırmak.

**Çapraz doğrulama katlarına naif t testi.** Deneyde p = 1,7 × 10⁻⁹ verdi, düzeltilmiş test 0,059. *Çözüm:* Nadeau ve Bengio'nun düzeltilmiş t testi, 5×2 CV testi ya da tekrarlı CV'de katlar üzerinde bootstrap.

**Test kümesine bakarak model seçip aynı kümede test etmek.** Birçok model denenip en iyisi aynı test kümesinde "anlamlı" bulunursa, çoklu karşılaştırma sorunu doğar. *Çözüm:* seçimi doğrulama verisinde yapmak, test kümesini sadece son karşılaştırma için kullanmak; çok sayıda karşılaştırma varsa [çoklu test düzeltmesi](#coklu-test).

**Sadece p değeri raporlamak.** Anlamlılık farkın büyüklüğünü söylemez. *Çözüm:* farkı, güven aralığını ve pratik önemini (örneğin yılda kaç hatalı karar daha az) birlikte raporlamak.

**Küçük ayrışma sayısında ki-kare yaklaşımı.** $b + c$ 25'in altındaysa yaklaşım kaba kalır. *Çözüm:* kesin binom versiyonu.

**Doğruluk dışındaki metrikler için McNemar.** McNemar doğru/yanlış sonuçlara göre tasarlanmıştır. *Çözüm:* AUC için DeLong testi ya da bootstrap; F1, NDCG gibi metrikler için eşleştirilmiş bootstrap ya da permütasyon testi.

**Kısaca:** model karşılaştırmasının sık hataları farklı test kümeleri, katlara naif t testi, test kümesine bakarak seçim, sadece p değeri raporlamak, küçük sayılarda ki-kare yaklaşımı ve McNemar'ı uygun olmayan metriklerde kullanmaktır.

## Kendini sına

<details><summary>1. Sadece A doğru: 30, sadece B doğru: 18. Süreklilik düzeltmeli McNemar istatistiği nedir? %5 düzeyinde anlamlı mı?</summary>

$\chi^2 = (|30 - 18| - 1)^2/48 = 121/48 = 2{,}52$. 3,84'ün altında olduğu için %5 düzeyinde anlamlı değil.
</details>

<details><summary>2. İki model 1.000 örnekte aynı doğruluğa (%90) sahip. McNemar tablosunda b ve c hakkında ne söylenebilir?</summary>

Doğruluklar eşitse $b = c$ olmalıdır (A'nın doğru, B'nin yanlış bildiği örnek sayısı, tersinin sayısına eşittir). İstatistik 0'dır. Ama $b$ ve $c$'nin kendisi büyük olabilir: iki model çok farklı örneklerde yanılıyorsa, birleştirilmeleri ([stacking](#stacking)) faydalı olabilir.
</details>

<details><summary>3. Bir test kümesinde ikisi de doğru 900, ikisi de yanlış 80, sadece A doğru 12, sadece B doğru 8. Bir arkadaşın "1.000 örnekte test ettik, sonuç güvenilir" diyor. Ne dersin?</summary>

Farkı belirleyen 1.000 örnek değil, ayrışan 20 örnektir. 12'ye 8'lik bir ayrışma şansla kolayca açıklanabilir (kesin binom p ≈ 0,50). Test kümesinin büyüklüğü değil, ayrışma sayısı önemlidir.
</details>

<details><summary>4. 10 katlı CV'de iki modelin 10 farkına naif t testi uyguladın ve p = 0,003 buldun. Düzeltilmiş t testinde payda nasıl değişir?</summary>

Naif testte varyans çarpanı $1/k = 0{,}1$'dir; düzeltilmiş testte $1/k + 1/9 = 0{,}211$. Payda yaklaşık $\sqrt{2{,}11} \approx 1{,}45$ kat büyür, t istatistiği aynı oranda küçülür ve p değeri büyür.
</details>

<details><summary>5. Yeni bir model eski modelden 0,3 puan daha doğru ve 200.000 örneklik test kümesinde McNemar p = 0,001. Hemen geçiş yapılmalı mı?</summary>

Şart değil. Fark istatistiksel olarak anlamlı ama küçük. Geçişin maliyeti (yeniden eğitim, izleme, açıklanabilirlik, gecikme) ile 0,3 puanlık iyileşmenin değeri (örneğin yılda kaç hatalı karar daha az ve bunun parasal karşılığı) karşılaştırılmalıdır.
</details>

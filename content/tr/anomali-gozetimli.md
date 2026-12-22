## Bu konu neden var?

Önceki anomali sayfalarındaki yöntemler etiket kullanmaz: neyin normal olduğunu verinin kendisinden çıkarır ve ondan sapanları işaretler. Oysa birçok uygulamada geçmişte doğrulanmış aykırı örnekler vardır: incelenip dolandırıcılık olduğu kesinleşmiş işlemler, arıza kaydı düşülmüş makine ölçümleri, onaylanmış siber saldırılar. **Gözetimli anomali tespiti**, bu etiketli örnekleri kullanarak aykırı ve normal gözlemleri ayıran bir sınıflandırıcı kurma işidir. Teknik olarak bir sınıflandırma problemidir, ama üç özelliği onu sıradan sınıflandırmadan ayırır: aykırı sınıf çok nadirdir (çoğu zaman binde birkaç), iki hatanın maliyeti çok farklıdır ve yarın görülecek aykırıların bir kısmı bugünkü etiketlerde hiç yoktur.

Etiket bilgisinin miktarına göre üç durum ayrılır. **Tam gözetimli** durumda hem normal hem aykırı örnekler etiketlidir. **Yarı gözetimli** durumda yalnızca normal örnekler bilinir; bu, [one-class SVM](#anomali-dogrusal) gibi yöntemlerin çalıştığı yenilik tespitidir. **Pozitif ve etiketsiz (PU)** durumda ise yalnızca aykırı örneklerin bir kısmı etiketlidir, geri kalan veri normal ile etiketlenmemiş aykırıların karışımıdır. Bu sayfa birinci ve üçüncü durumu ele alır.

**Kısaca:** gözetimli anomali tespiti etiketli aykırı örneklerle sınıflandırıcı kurmaktır; aşırı nadirlik, farklı hata maliyetleri, yeni aykırı türleri ve eksik etiketler onu sıradan sınıflandırmadan ayırır.

## Maliyete göre karar eşiği

Bir sınıflandırıcı her işlem için dolandırıcılık olasılığı $p$ verir. Karar, bu olasılığın hangi değerinden sonra alarm verileceğidir. Bir işlemi işaretlemenin beklenen maliyeti, işlem normalse yapılan boşuna incelemenin maliyetidir; işaretlememenin beklenen maliyeti ise işlem dolandırıcılıksa uğranılan kayıptır:

$$\underbrace{(1 - p)\,C_{FP}}_{\text{alarm verirsem}} \quad \text{ile} \quad \underbrace{p\,C_{FN}}_{\text{alarm vermezsem}} \quad\Rightarrow\quad \text{alarm ver, eğer } p > p^{*} = \frac{C_{FP}}{C_{FP} + C_{FN}}$$

**Terimler:**
- $p$: modelin bu işlem için tahmin ettiği aykırı olma olasılığı; iyi kalibre edilmiş olması gerekir ([kalibrasyon](#kalibrasyon)).
- $C_{FP}$: yanlış alarmın maliyeti; örneğin müşteriyi arayıp işlemi doğrulamanın maliyeti.
- $C_{FN}$: kaçan bir aykırının maliyeti; örneğin ortalama dolandırıcılık kaybı.
- $p^{*}$: beklenen maliyeti en küçük yapan eşik (Elkan, 2001).

Bir yanlış alarm 5 TL'ye (müşteriyi aramak), kaçan bir dolandırıcılık ortalama 200 TL'ye mal oluyorsa eşik $5/205 = 0{,}024$'tür: dolandırıcılık olasılığı yüzde 2,4'ü aşan her işlem incelenmeye değer. 0,5 eşiği iki hatanın eşit maliyetli olduğunu varsayar ve böyle bir durumda dolandırıcılıkların büyük kısmını kaçırır. Ayrıntılı tartışma [maliyete duyarlı öğrenme](#cost-sensitive) sayfasındadır.

**Kısaca:** alarm eşiği iki hatanın maliyet oranından gelir; maliyetler çok farklıysa doğru eşik 0,5'ten çok uzaktır.

## Sınıf ağırlığı, yeniden örnekleme ve eşiğin düzeltilmesi

Nadir sınıfla başa çıkmanın iki yaygın yolu aykırı örneklere eğitimde $w$ kat ağırlık vermek ya da veriyi yeniden örneklemektir ([oversampling](#oversampling), [undersampling](#undersampling)). İkisi de aynı şeyi yapar: modelin gördüğü sınıf oranını değiştirir. Bunun olasılıklar üzerindeki etkisi Bayes kuralından çıkar. Aykırı sınıfın önsel olasılığı $w$ kat artırılırsa, model doğru öğrendiğinde sonsal oranlar (odds) da $w$ kat büyür:

$$\frac{q(x)}{1 - q(x)} = w\,\frac{p(x)}{1 - p(x)}$$

**Terimler:**
- $p(x)$: gerçek sınıf oranıyla eğitilmiş modelin olasılığı.
- $q(x)$: aykırı sınıfa $w$ ağırlık verilerek (ya da aykırıları $w$ kat çoğaltarak, normalleri $1/w$ oranında azaltarak) eğitilmiş modelin olasılığı.

Bu ilişkinin iki sonucu vardır. Birincisi, ağırlıklı modelin olasılıkları kalibre değildir; gerçek olasılık gerekiyorsa $p = q/(q + w(1 - q))$ ile geri çevrilmelidir (Dal Pozzolo ve arkadaşları, 2015). İkincisi, ağırlıklandırma ile maliyet eşiği aynı işi yapar ve birlikte kullanıldıklarında **maliyet iki kez sayılır**. Ağırlıklı modelde doğru eşik $p^{*}$'ın ağırlığa göre dönüştürülmüş hâlidir:

$$q^{*} = \frac{w\,C_{FP}}{w\,C_{FP} + C_{FN}}$$

- $w$: azınlık (anomali) sınıfına verilen ağırlık; $C_{FP}$: yanlış alarmın maliyeti; $C_{FN}$: kaçırılan anomalinin maliyeti.
- $q^{*}$: ağırlıklı modelin olasılığı için maliyeti en aza indiren threshold.

$w = C_{FN}/C_{FP}$ seçilirse $q^{*} = 0{,}5$ olur; yani maliyet oranında ağırlıklandırma, 0,5 eşiğini maliyet açısından doğru eşik yapar. Aşağıdaki deneyde ağırlıksız model ile $p^{*}$ ve $w = 20$ ağırlıklı model ile düzeltilmiş eşik neredeyse aynı maliyeti verir (23.460 ve 23.515), ama ağırlıklı modele düzeltilmemiş $p^{*}$ uygulanınca yanlış alarm sayısı 892'den 5498'e çıkar.

Boosting yöntemleri nadir sınıfa uyarlanmış sürümlerle kullanılır. **RUSBoost** her turda normal sınıfı rastgele azaltır, **SMOTEBoost** her turda sentetik aykırı örnekler üretir, **AdaCost** ise örnek ağırlıklarını güncellerken yanlış sınıflandırma maliyetini hesaba katar. Gradient boosting kütüphanelerindeki `scale_pos_weight` parametresi yukarıdaki $w$'nin karşılığıdır. Boosting zor örneklere odaklandığı için etiket gürültüsüne duyarlıdır: yanlış etiketlenmiş birkaç "dolandırıcılık" örneği ağırlığın büyük kısmını toplayabilir ([boosting](#boosting)).

**Kısaca:** sınıf ağırlığı ve yeniden örnekleme olasılık oranlarını $w$ kat kaydırır; ya ağırlık kullanıp eşiği buna göre düzelt ya da ağırlıksız modelle maliyet eşiğini kullan, ikisini birden düzeltmeden uygulama.

## Bilinen ve yeni aykırı türleri

Gözetimli bir model yalnızca eğitim verisindeki aykırı türlerini ayırt etmeyi öğrenir. Dolandırıcılar yöntem değiştirir, makineler yeni biçimlerde arızalanır; eğitimde hiç görülmemiş bir tür, modelin karar sınırının normal tarafına düşebilir. Bu, gözetimli ve gözetimsiz yöntemlerin birbirinin yerine değil, birlikte kullanılmasının temel nedenidir.

İki yaygın birleştirme yolu vardır. **Alarm birleştirme**, gözetimli model ya da gözetimsiz model işaretlediğinde alarm verir; bilinen türleri birincisi, yenileri ikincisi yakalar ve bedeli iki modelin yanlış alarmlarının toplanmasıdır. **Skoru özellik yapma**, gözetimsiz skoru (örneğin [Isolation Forest](#anomali-yuksek-boyut) skorunu) gözetimli modele ek bir değişken olarak verir. Bu yol bilinen türlerin tespitini iyileştirebilir, ama yeni türler için güvenilir değildir: eğitimde yüksek gözetimsiz skorun yalnızca bilinen türlerle birlikte görüldüğü bölgelerde anlamı vardır ve model yeni bir türün bulunduğu bölgede bu skora ağırlık vermeyi öğrenmemiştir. Aşağıdaki deneyde yeni türün yakalanma oranı gözetimli modelde 0,14, skoru özellik olarak eklenmiş modelde 0,10, alarm birleştirmede 0,60'tır.

Etiketlerin kendisi de yanlıdır. Çoğu sistemde yalnızca incelenen işlemler etiket alır ve incelenen işlemleri bir önceki model seçmiştir. Model hiç işaretlemediği türleri hiç öğrenemez; bu **geri besleme döngüsü**, etiketlerin bir kısmının rastgele seçilmiş işlemlerden toplanmasıyla kırılır. Etiketler gecikmeli de gelir: bir kart dolandırıcılığı haftalar sonra itirazla ortaya çıkabilir, bu yüzden son haftaların "normal" etiketleri güvenilir değildir.

**Kısaca:** gözetimli model yalnızca gördüğü türleri bilir; yeni türler için gözetimsiz bir modelle alarm düzeyinde birleştir, etiketlerdeki seçim yanlılığını ve gecikmeyi hesaba kat.

## Pozitif ve etiketsiz veriyle öğrenme

**PU öğrenme (positive-unlabeled learning)**, yalnızca bazı pozitif örneklerin etiketli olduğu, geri kalan verinin normal ve etiketlenmemiş pozitiflerin karışımı olduğu durumda sınıflandırıcı kurma işidir. Dolandırıcılıkların yalnızca şikâyet edilenlerinin bilindiği, arızaların yalnızca kayda geçenlerinin görüldüğü durumlar böyledir. Etiketsiz veriyi doğrudan "normal" saymak, etiketlenmemiş aykırıları normal diye öğretir.

Elkan ve Noto (2008), etiketlerin pozitifler arasından rastgele seçildiği varsayımı altında basit bir sonuç gösterir. $s$ "etiketli mi?" göstergesi, $y$ gerçek sınıf olsun. Etiketli her örnek pozitif olduğundan ve pozitiflerin hepsi aynı $c$ olasılığıyla etiketlendiğinden:

$$P(s = 1 \mid x) = P(s = 1 \mid y = 1)\,P(y = 1 \mid x) = c\,P(y = 1 \mid x)$$

**Terimler:**
- $s$: örneğin etiketli olup olmadığı; yalnızca pozitifler etiketli olabilir.
- $c = P(s = 1 \mid y = 1)$: bir pozitifin etiketlenme olasılığı; etiketleme oranı.
- "Rastgele seçilmiş etiket" varsayımı: hangi pozitifin etiketleneceği $x$'e bağlı değildir. Şikâyetlerin yalnızca büyük tutarlı dolandırıcılıklardan geldiği bir sistemde bu varsayım bozulur.

Buradan iki sonuç çıkar. "Etiketli mi?" sorusuna eğitilmiş bir sınıflandırıcı, gerçek olasılığın $c$ katını tahmin eder; bu yüzden sıralaması (ve AUC'si) gerçek sınıflandırıcınınkiyle aynıdır, yalnızca olasılıkları $c$ kat küçüktür. $c$ ise ayrılmış bir veri parçasındaki etiketli örneklerde bu sınıflandırıcının ortalama olasılığı olarak tahmin edilir; tahmin, pozitiflerin normal veriden iyi ayrıldığı durumda doğrudur, sınıflar çok örtüşüyorsa $c$'yi küçük tahmin eder. Düzeltilmiş olasılık $P(s=1\mid x)/c$'dir ve maliyet eşiği buna uygulanmalıdır.

**Kısaca:** pozitiflerin yalnızca bir kısmı etiketliyse "etiketli mi?" sınıflandırıcısı gerçek olasılığın $c$ katını verir; sıralama değişmez, olasılıklar $c$'ye bölünerek düzeltilir.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Dengesizlik çözümü | Bazı kaynaklar yeniden örneklemeyi varsayılan çözüm sayar; Elkan ve sonraki çalışmalar doğru eşiğin çoğu zaman yeterli olduğunu gösterir | Önce kalibre bir model ve maliyet eşiğiyle başla; yeniden örneklemeyi yalnızca modeli iyileştiriyorsa kullan |
| Ağırlık ile eşik | Bazı anlatımlar sınıf ağırlığını ve maliyet eşiğini ayrı ayrı önerir | İkisi aynı işi yapar; birlikte kullanılacaksa eşiği $w$'ye göre düzelt |
| Gözetimli mi gözetimsiz mi? | Etiket varsa gözetimli modelin her zaman üstün olduğu söylenir; anomali literatürü yeni türler için gözetimsiz yöntemleri önerir | Bilinen türler için gözetimli, yeni türler için gözetimsiz model kullan ve alarmları birleştir |
| PU öğrenmede $c$ tahmini | Elkan–Noto ortalaması, en büyük olasılık gibi farklı tahminciler vardır; hepsi sınıfların ayrılabilmesine dayanır | $c$'yi birkaç yöntemle tahmin edip karşılaştır; sıralamanın $c$'den bağımsız olduğunu unutma |
| Değerlendirme | Bazı kaynaklar ROC AUC, bazıları PR AUC önerir | Aşırı nadir sınıfta PR eğrisine ve maliyete bak ([ROC ve PR](#roc-pr)) |

**Kısaca:** yeniden örneklemenin gerekliliği, ağırlık ile eşiğin ilişkisi, gözetimli ve gözetimsiz modellerin rolü ve PU öğrenmede $c$ tahmini kaynaktan kaynağa değişir.

## Simülasyon: ağırlık, eşik ve yeni tür

Simülasyonda kart işlemleri iki değişkenle gösteriliyor. Gözetimli model (doğrusal lojistik regresyon) normal işlemler ve bilinen dolandırıcılık türüyle eğitiliyor; gözetimsiz model yalnızca normal işlemlerin dağılımını biliyor. Test verisinde isteğe bağlı olarak yeni bir tür de var.

<!-- sim -->

Denemeye değer birkaç şey:

- **Yeni tür yokken, eşik 0,5 ile maliyet eşiği:** maliyet oranı 20 iken 0,5 eşiği hiç yanlış alarm vermez ama 12 bilinen dolandırıcılıktan 1–2'sini kaçırır. Maliyet eşiği (0,048) 12'sinin hepsini yakalar, buna karşılık 11–19 yanlış alarm verir; kaçan her dolandırıcılık 20 yanlış alarm değerinde olduğu için toplam maliyet düşer.
- **Ağırlığı 20'ye çıkar:** düzeltilmiş eşik kuralında eşik 0,5'e çıkar ve yanlış alarm 1–2'ye iner. Düzeltmesiz kurala geçince aynı model 33–35 yanlış alarm verir: maliyet iki kez sayılmıştır.
- **Yeni tür varken gözetimli model:** bilinen türün 12'sini de yakalar ama yeni türün hiçbirini yakalamaz; doğrusal sınır yalnızca bilinen türü ayırmayı öğrenmiştir.
- **Gözetimsiz ve melez:** gözetimsiz model yeni türün 12'sini de yakalar. Melez yöntem iki türü de yakalar; yanlış alarmları gözetimli modelinkilerle neredeyse aynıdır (11–19), çünkü gözetimsiz modelin eşiği çok az normal işlem işaretler.

**Kısaca:** maliyet eşiği nadir ve pahalı hatalarda 0,5'ten çok daha iyidir, ağırlıkla birlikte kullanılırsa düzeltilmelidir; yeni türleri gözetimli model kaçırır, gözetimsiz bir modelle birleştirmek bu açığı kapatır.

## Python ile

Üç deney yaptık: %1 dolandırıcılık oranlı kart işlemlerinde eşik ve sınıf ağırlığının maliyete etkisi; eğitimde hiç bulunmayan yeni bir dolandırıcılık türü karşısında gözetimli, gözetimsiz ve melez yöntemler; dolandırıcılıkların yalnızca %30'unun etiketli olduğu bir PU öğrenme durumu.

```python
import numpy as np, pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier, IsolationForest
from sklearn.metrics import roc_auc_score

# Kart işlemleri: 6 özellik, %1 bilinen dolandırıcılık (tür A); testte ayrıca yeni bir tür (B)
def islemler(n, r, oran_a=0.01, oran_b=0.0, guc=1.0):
    X = r.normal(size=(n, 6)); y = np.zeros(n, int)
    a = r.random(n) < oran_a; X[a, 0] += 2.5 * guc; X[a, 1] += 1.5 * guc; y[a] = 1          # tür A: yüksek tutar, gece
    b = (~a) & (r.random(n) < oran_b); X[b, 4] -= 3.5; X[b, 5] += 3.0; y[b] = 2   # tür B: başka değişkenlerde
    return X, y
r = np.random.default_rng(0)
Xtr, ytr = islemler(20000, r); Xte, yte = islemler(20000, r, 0.01, 0.005)
C_FP, C_FN = 5, 200                      # yanlış alarm: müşteriyi aramak; kaçan dolandırıcılık: ortalama kayıp

def degerlendir(ad, alarm):
    a, b, n = yte == 1, yte == 2, yte == 0
    maliyet = C_FP * (alarm & n).sum() + C_FN * ((~alarm) & (a | b)).sum()
    return [ad, f"{alarm[a].mean():.2f}", f"{alarm[b].mean():.2f}", int((alarm & n).sum()), f"{maliyet:,}".replace(",", ".")]

# 1) Eşik ve sınıf ağırlığı (lojistik regresyon)
p_star = C_FP / (C_FP + C_FN); w = 20
lr = LogisticRegression(max_iter=1000).fit(Xtr, ytr)
lrw = LogisticRegression(max_iter=1000, class_weight={0: 1, 1: w}).fit(Xtr, ytr)
p, pw = lr.predict_proba(Xte)[:, 1], lrw.predict_proba(Xte)[:, 1]
satir = [degerlendir("eşik 0,5", p >= 0.5), degerlendir(f"maliyet eşiği p* = {p_star:.3f}", p >= p_star),
         degerlendir("w = 20, eşik 0,5", pw >= 0.5),
         degerlendir(f"w = 20, düzeltilmiş eşik {w * C_FP / (w * C_FP + C_FN):.3f}", pw >= w * C_FP / (w * C_FP + C_FN)),
         degerlendir("w = 20, düzeltmesiz p*", pw >= p_star)]
print(f"1) Lojistik regresyon, C_FP = {C_FP}, C_FN = {C_FN}")
print(pd.DataFrame(satir, columns=["kural", "A yakalama", "B yakalama", "yanlış alarm", "maliyet"]).to_string(index=False))

# 2) Gözetimli, gözetimsiz ve melez: yeni tür B
gbm = HistGradientBoostingClassifier(random_state=0).fit(Xtr, ytr)
iso = IsolationForest(n_estimators=300, random_state=0).fit(Xtr[ytr == 0])
s_iso_tr, s_iso_te = -iso.score_samples(Xtr), -iso.score_samples(Xte)
gbm_h = HistGradientBoostingClassifier(random_state=0).fit(np.c_[Xtr, s_iso_tr], ytr)
pg, ph = gbm.predict_proba(Xte)[:, 1], gbm_h.predict_proba(np.c_[Xte, s_iso_te])[:, 1]
esik_iso = np.quantile(-iso.score_samples(Xtr[ytr == 0]), 0.99)
satir = [degerlendir("gözetimli (GBM)", pg >= p_star), degerlendir("gözetimsiz (Isolation Forest, %1)", s_iso_te >= esik_iso),
         degerlendir("GBM + Isolation Forest skoru özellik", ph >= p_star),
         degerlendir("GBM ya da Isolation Forest alarmı", (pg >= p_star) | (s_iso_te >= esik_iso))]
print("\n2) Yeni dolandırıcılık türü B (eğitimde yok)")
print(pd.DataFrame(satir, columns=["yöntem", "A yakalama", "B yakalama", "yanlış alarm", "maliyet"]).to_string(index=False))

# 3) Etiketsiz pozitifler (PU öğrenme): dolandırıcılıkların yalnızca %30'u etiketli; A burada daha belirgin
Xtr, ytr = islemler(20000, r, 0.02, guc=2.0); Xte, yte = islemler(20000, r, 0.02, guc=2.0)
s = ((ytr == 1) & (r.random(len(ytr)) < 0.3)).astype(int)        # etiketli mi?
yari = len(Xtr) // 2
g = LogisticRegression(max_iter=1000).fit(Xtr[:yari], s[:yari])  # "etiketli mi?" sınıflandırıcısı
c = g.predict_proba(Xtr[yari:][s[yari:] == 1])[:, 1].mean()       # Elkan ve Noto: c = P(etiketli | pozitif)
ps = g.predict_proba(Xte)[:, 1]; pu = np.clip(ps / c, 0, 1)
a = yte == 1
print(f"\n3) PU öğrenme: tahmin edilen c = {c:.2f} (gerçek 0,30)")
print(pd.DataFrame([["etiketli mi? olasılığı", f"{roc_auc_score(a, ps):.3f}", f"{ps[a].mean():.3f}", f"{(ps >= p_star)[a].mean():.2f}"],
                    ["c ile düzeltilmiş olasılık", f"{roc_auc_score(a, pu):.3f}", f"{pu[a].mean():.3f}", f"{(pu >= p_star)[a].mean():.2f}"]],
                   columns=["skor", "AUC (A)", "A'da ort. olasılık", "A yakalama (p*)"]).to_string(index=False))
```

Çıktı:

```
1) Lojistik regresyon, C_FP = 5, C_FN = 200
                         kural A yakalama B yakalama  yanlış alarm maliyet
                      eşik 0,5       0.47       0.01            24  39.920
      maliyet eşiği p* = 0.024       0.90       0.12           892  23.460
              w = 20, eşik 0,5       0.82       0.05           497  26.485
w = 20, düzeltilmiş eşik 0.333       0.91       0.10           903  23.515
        w = 20, düzeltmesiz p*       0.99       0.39          5498  38.090

2) Yeni dolandırıcılık türü B (eğitimde yok)
                              yöntem A yakalama B yakalama  yanlış alarm maliyet
                     gözetimli (GBM)       0.78       0.14           600  27.000
   gözetimsiz (Isolation Forest, %1)       0.28       0.58           170  39.650
GBM + Isolation Forest skoru özellik       0.74       0.10           504  29.320
   GBM ya da Isolation Forest alarmı       0.79       0.60           738  19.890

3) PU öğrenme: tahmin edilen c = 0.27 (gerçek 0,30)
                      skor AUC (A) A'da ort. olasılık A yakalama (p*)
    etiketli mi? olasılığı   1.000              0.233            0.98
c ile düzeltilmiş olasılık   1.000              0.671            1.00
```

Sonuçlardan çıkanlar:

- **Eşik:** 0,5 eşiği yalnızca 24 yanlış alarm verir ama dolandırıcılıkların yarısından fazlasını kaçırır (A yakalama 0,47) ve maliyet 39.920'dir. Maliyet eşiği $p^{*} = 0{,}024$ ile yakalama 0,90'a çıkar, yanlış alarm 892 olur ve maliyet 23.460'a düşer.
- **Ağırlık:** $w = 20$ ağırlıklı modelin düzeltilmiş eşiği 0,333'tür ve maliyeti (23.515) ağırlıksız model ile $p^{*}$'ın maliyetine çok yakındır. Aynı modele düzeltmesiz $p^{*}$ uygulanınca yanlış alarm 5498'e, maliyet 38.090'a çıkar.
- **Yeni tür:** gözetimli GBM bilinen türün %78'ini ama yeni türün yalnızca %14'ünü yakalar. Isolation Forest yeni türün %58'ini yakalar ama bilinen türün yalnızca %28'ini. Isolation Forest skorunu GBM'e özellik olarak eklemek yeni türde işe yaramaz (%10). İki modelin alarmlarını birleştirmek iki türü de yakalar (%79 ve %60) ve en düşük maliyeti (19.890) verir.
- **PU öğrenme:** etiketleme oranı $c$, 0,27 olarak tahmin edilir (gerçek 0,30). "Etiketli mi?" sınıflandırıcısının AUC'si 1,000'dir, yani sıralama kusursuzdur; ama dolandırıcılıklardaki ortalama olasılığı 0,233'tür. $c$'ye bölünce bu 0,671'e çıkar ve maliyet eşiğinde yakalama 0,98'den 1,00'e yükselir.

**Kısaca:** doğru eşik yeniden örneklemeden daha büyük fark yaratır, ağırlık ve eşik birlikte düzeltilmelidir, yeni türler için alarm birleştirme gerekir ve PU durumunda sıralama korunur ama olasılıklar düzeltilmelidir.

## Sık görülen sorunlar ve nasıl çözülür?

**Model doğruluğu yüzde 99 ama neredeyse hiç dolandırıcılık yakalamıyor.** Aykırı sınıf %1 ise her şeye "normal" diyen model de %99 doğrudur. Doğruluk yerine yakalama, kesinlik, PR eğrisi ve toplam maliyete bak; eşiği maliyet oranından seç.

**Sınıf ağırlığı ya da SMOTE sonrası çok fazla yanlış alarm var.** Maliyet iki kez sayılmış olabilir. Ağırlıklı ya da yeniden örneklenmiş modelin eşiğini $q^{*} = wC_{FP}/(wC_{FP} + C_{FN})$ ile düzelt ya da olasılıkları gerçek orana geri çevir.

**Model geçen ayki dolandırıcılıkları yakalıyor, bu ayki yeni yöntemi kaçırıyor.** Gözetimli model yalnızca gördüğü türleri bilir. Gözetimsiz bir modeli alarm düzeyinde ekle, yeni tür etiketlendikçe modeli yeniden eğit ve performansı türlere göre ayrı izle.

**Etiketler yalnızca incelenen işlemlerden geliyor.** Seçim yanlılığı ve geri besleme döngüsü vardır. Her dönem küçük bir rastgele örneği modelden bağımsız olarak incelet, etiketleri bu örnekle ağırlıklandır.

**Etiketsiz veri gerçekte etiketlenmemiş aykırılar içeriyor.** Etiketsizleri normal saymak modeli yanıltır. PU öğrenme kullan: "etiketli mi?" sınıflandırıcısının olasılığını $c$ ile düzelt ve rastgele etiketleme varsayımının ne kadar geçerli olduğunu sorgula.

**Etiketler gecikmeli geliyor.** Son dönemin "normal" etiketleri henüz kesinleşmemiştir. Eğitim verisini etiketlerin olgunlaştığı bir gecikmeyle kes ya da son dönem örneklerini etiketsiz say.

**Kısaca:** doğruluğa değil maliyete bak, ağırlık ile eşiği birlikte düzelt, yeni türler için gözetimsiz modeli ekle, etiketlerin seçim yanlılığını ve gecikmesini hesaba kat, eksik etiketlerde PU öğrenmeyi kullan.

## Kendini sına

<details><summary>1. Bir yanlış alarm 10 TL, kaçan bir dolandırıcılık 490 TL ise alarm eşiği kaçtır?</summary>

$p^{*} = 10/(10 + 490) = 0{,}02$. Dolandırıcılık olasılığı yüzde 2'yi aşan her işlem işaretlenmelidir.
</details>

<details><summary>2. Model aykırı sınıfa $w = 10$ ağırlıkla eğitildi. Bir işlem için ağırlıklı modelin olasılığı $q = 0{,}5$. Gerçek olasılık yaklaşık kaçtır?</summary>

Oranlar 10 kat büyümüştür: ağırlıklı oran 1, gerçek oran 1/10'dur. $p = 0{,}1/1{,}1 \approx 0{,}091$. Formülle $p = q/(q + w(1 - q)) = 0{,}5/(0{,}5 + 5) \approx 0{,}091$.
</details>

<details><summary>3. Sınıf ağırlığı $w = C_{FN}/C_{FP}$ seçilirse ağırlıklı modelde hangi eşik maliyet açısından doğrudur? Neden?</summary>

0,5. Düzeltilmiş eşik $q^{*} = wC_{FP}/(wC_{FP} + C_{FN})$'dir; $wC_{FP} = C_{FN}$ olunca $q^{*} = 1/2$ çıkar. Ağırlıklandırma maliyet oranını zaten modele katmıştır.
</details>

<details><summary>4. Isolation Forest skorunu gözetimli bir modele özellik olarak eklemek neden yeni dolandırıcılık türlerini yakalamayı garanti etmez?</summary>

Gözetimli model bu özelliğin önemini yalnızca eğitimdeki etiketli türlerden öğrenir. Yeni türün bulunduğu bölgede yüksek gözetimsiz skorla birlikte hiç dolandırıcılık görmemiştir, bu yüzden o bölgede skoru önemsemeyebilir. Yeni türler için iki modelin alarmlarını ayrı ayrı birleştirmek daha güvenilirdir.
</details>

<details><summary>5. PU öğrenmede "etiketli mi?" sınıflandırıcısının AUC'si gerçek sınıflandırıcınınkiyle neden aynıdır?</summary>

Rastgele etiketleme varsayımında $P(s=1\mid x) = c\,P(y=1\mid x)$'tir ve $c$ sabittir. Sabit bir katsayıyla çarpmak örneklerin sırasını değiştirmez; AUC yalnızca sıralamaya bağlı olduğu için aynı kalır.
</details>

<details><summary>6. Bir bankada yalnızca modelin işaretleyip incelenen işlemler etiket alıyor. Bu neden sorun yaratır?</summary>

Model işaretlemediği türlerin etiketini hiç görmez ve onları öğrenemez; yeni model eski modelin kör noktalarını devralır. Bu geri besleme döngüsünü kırmak için modelden bağımsız rastgele bir örnek de incelenmeli ve etiketlenmelidir.
</details>

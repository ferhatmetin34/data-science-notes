## Bu konu neden var?

Bir hava durumu uygulaması "yarın yağmur ihtimali %70" diyor. Bu sözün bir anlamı olması için, uygulamanın "%70" dediği bütün günlere bakınca bu günlerin yaklaşık %70'inde gerçekten yağmur yağmış olması gerekir. %40'ında yağdıysa uygulama aşırı emindir; %95'inde yağdıysa çekingendir. Her iki durumda da "%70" sayısı yanıltıcıdır, uygulama yağmurlu günleri kuru günlerden ne kadar iyi ayırırsa ayırsın.

Notlardaki tanım bunu tek cümlede söyler: **kalibre** bir model "%70" dediğinde, o grubun gerçekten %70'i pozitif çıkar. [ROC sayfasında](#roc-pr) gördüğümüz AUC bir **sıralama** ölçüsüdür ve bunu hiç görmez: bütün olasılıkları ikiye bölsek de AUC aynı kalır. Olasılıklar sadece sıralamak için kullanılıyorsa bu önemli değildir. Ama olasılık bir parayla, bir kapasiteyle ya da başka bir olasılıkla çarpılacaksa, olasılığın kendisinin doğru olması gerekir.

> **Gerçek hayatta:** bir sigorta şirketi, her poliçe için gelecek yıl hasar olma olasılığını tahmin ediyor ve primi "olasılık × beklenen hasar tutarı + masraf" olarak hesaplıyor. Model sıralamada çok iyi (AUC 0,82), ama yüksek riskli müşterilerin olasılıklarını sistematik olarak abartıyor. Sonuç: bu müşterilere gereğinden yüksek prim teklif ediliyor ve rakiplere kaçıyorlar. Ekip olasılıkları ayrı bir veriyle kalibre ettiğinde sıralama değişmiyor ama primler gerçek riske yaklaşıyor.

**Kısaca:** kalibre bir modelin söylediği olasılıklar gerçekleşen oranlarla eşleşir; AUC bunu ölçmez, olasılığın bir kararın içinde kullanıldığı her durumda kalibrasyon ayrıca kontrol edilmelidir.

## Güvenilirlik diyagramı

Kalibrasyonu görmenin en kolay yolu **güvenilirlik diyagramıdır** (reliability diagram, calibration curve). Tahminler olasılıklarına göre gruplara (kutulara) ayrılır; her kutu için yatay eksene modelin söylediği ortalama olasılık, dikey eksene o kutuda gerçekleşen pozitif oranı konur. Kusursuz kalibre bir model köşegenin üzerindedir.

- **Aşırı emin** (overconfident) bir modelde eğri yüksek olasılıklarda köşegenin altında, düşük olasılıklarda üstündedir: model "%90" dediğinde olay daha seyrek, "%5" dediğinde daha sık gerçekleşir. Model olasılıkları 0'a ve 1'e gereğinden fazla iter.
- **Çekingen** (underconfident) bir modelde durum tersidir: eğri düşük olasılıklarda köşegenin altında, yüksek olasılıklarda üstündedir. Model olasılıkları ortaya, 0,5'e doğru sıkıştırır.
- Eğrinin bütünüyle köşegenin bir yanında olması sistematik bir **kaymadır**: model olasılıkları hep olduğundan yüksek ya da düşük söyler.

Notlardaki görsel bir modelin güvenilirlik diyagramını gösteriyor:

![Kalibrasyon](gorseller/17_kalibrasyon.png)

**Modeller hangi yönde yanılır?** Kaynaklar ve deneyler aynı örüntüleri tekrar tekrar gösterir. **Naive Bayes** özellikleri bağımsız sayar; birbirine bağlı özelliklerin kanıtını iki kez saydığı için olasılıkları 0'a ve 1'e yığar ve aşırı emindir. **Random forest** olasılığı ağaçların oylarından hesaplar; birkaç ağacın aykırı oyu yüzünden 0 ve 1'e nadiren ulaşır, çoğunlukla hafif çekingendir. **SVM** ve **boosting** skorları olasılık olarak tasarlanmamıştır ve genellikle düzeltme ister. **Lojistik regresyon** log loss'u en küçük yaptığı için, model doğru belirlenmişse genellikle iyi kalibredir. Niculescu-Mizil ve Caruana'nın (2005) karşılaştırması bu örüntülerin klasik kaynağıdır. Derin sinir ağları için Guo ve arkadaşları (2017), modern ağların doğruluk arttıkça aşırı emin hâle geldiğini göstermiştir.

**Kısaca:** güvenilirlik diyagramı, söylenen olasılık ile gerçekleşen oranı kutular hâlinde karşılaştırır; köşegenden sapmalar aşırı güveni, çekingenliği ya da sistematik kaymayı gösterir.

## Brier skoru, ECE ve MCE

Notlardaki formüller:

$$\text{Brier} = \frac{1}{n}\sum_{i=1}^{n}(p_i - y_i)^2 \qquad \text{ECE} = \sum_{m=1}^{M}\frac{|B_m|}{n}\,\big|\text{acc}(B_m) - \text{conf}(B_m)\big|$$

**Terimler:**
- $p_i$: modelin gözlem $i$ için verdiği pozitif sınıf olasılığı; 0 ile 1 arası.
- $y_i$: gerçek sonuç; pozitifse 1, negatifse 0.
- $n$: gözlem sayısı.
- Brier skoru: tahmin edilen olasılık ile gerçekleşen sonuç arasındaki farkın karesinin ortalaması; 0 ile 1 arasıdır, düşük iyidir. Olasılıklar için bir "ortalama karesel hata"dır.
- $M$: kutu sayısı; $B_m$: $m$. kutuya düşen gözlemler, $|B_m|$ sayısı.
- $\text{conf}(B_m)$: kutudaki ortalama tahmin olasılığı (modelin "güveni"); $\text{acc}(B_m)$: kutuda gerçekleşen pozitif oranı. Notlar bunları sınıflandırma diliyle "güven" ve "doğruluk" diye adlandırır; iki sınıflı problemde ikincisi kutudaki pozitif oranıdır.
- ECE (expected calibration error): kutulardaki farkların, kutu büyüklüğüyle ağırlıklandırılmış ortalaması. **MCE** (maximum calibration error) aynı farkın en büyüğünü alır; en kötü bölgeyi gösterir.

**El örneği: geç kalan siparişler.** Bir yemek teslimat uygulaması, 10 siparişin her biri için "geç kalma olasılığı" tahmin ediyor. Model sadece üç değer kullanıyor: 4 siparişe 0,8, 2 siparişe 0,5, 4 siparişe 0,2. Gerçekte 0,8 denen 4 siparişin 3'ü, 0,5 denen 2 siparişin 1'i, 0,2 denen 4 siparişin 1'i geç kaldı.

- **Brier:** 0,8 grubunda geç kalan 3 sipariş $(0{,}8 - 1)^2 = 0{,}04$, zamanında gelen 1 sipariş $(0{,}8 - 0)^2 = 0{,}64$ katkı verir: toplam 0,76. 0,5 grubunda iki siparişin her biri 0,25: toplam 0,50. 0,2 grubu, 0,8 grubunun aynası: toplam 0,76. Brier $= (0{,}76 + 0{,}50 + 0{,}76)/10 = 0{,}202$.
- **ECE:** kutu 0,8'de söylenen 0,80, gerçekleşen 0,75: fark 0,05, ağırlık 4/10. Kutu 0,5'te fark 0. Kutu 0,2'de söylenen 0,20, gerçekleşen 0,25: fark 0,05, ağırlık 4/10. ECE $= 0{,}4 \times 0{,}05 + 0{,}4 \times 0{,}05 = 0{,}04$. MCE $= 0{,}05$.

**Brier skorunun üç parçası.** Murphy (1973, meteorolog Allan Murphy) Brier skorunu üç anlamlı parçaya ayırmıştır:

$$\text{Brier} = \underbrace{\sum_k \frac{n_k}{n}(f_k - \bar o_k)^2}_{\text{güvenilirlik (kalibrasyon)}} - \underbrace{\sum_k \frac{n_k}{n}(\bar o_k - \bar o)^2}_{\text{çözünürlük (ayırma)}} + \underbrace{\bar o(1 - \bar o)}_{\text{belirsizlik}}$$

**Terimler:**
- $k$: modelin kullandığı farklı olasılık değerleri (ya da kutular); $n_k$ o değeri alan gözlem sayısı.
- $f_k$: o gruba söylenen olasılık; $\bar o_k$: o grupta gerçekleşen pozitif oranı; $\bar o$: bütün verideki pozitif oranı (taban oran).
- **Güvenilirlik** terimi kalibrasyon hatasıdır: küçük olması iyidir. **Çözünürlük** terimi, grupların gerçekleşen oranlarının taban orandan ne kadar farklı olduğudur, yani modelin olayları ayırma gücüdür: büyük olması iyidir ve Brier'den çıkarılır. **Belirsizlik** sadece veriye bağlıdır: modelden bağımsızdır.

El örneğinde taban oran $\bar o = 5/10 = 0{,}5$. Güvenilirlik $= 0{,}4 \times 0{,}05^2 + 0{,}2 \times 0 + 0{,}4 \times 0{,}05^2 = 0{,}002$; çözünürlük $= 0{,}4 \times 0{,}25^2 + 0 + 0{,}4 \times 0{,}25^2 = 0{,}05$; belirsizlik $= 0{,}25$. Toplam $0{,}002 - 0{,}05 + 0{,}25 = 0{,}202$, yani Brier skorunun kendisi. Her siparişe taban oranı (0,5) söyleyen "iklimsel" bir tahmin, Brier 0,25 alırdı: kalibrasyonu kusursuzdur ama hiç çözünürlüğü yoktur. **Brier beceri skoru** $1 - 0{,}202/0{,}25 = 0{,}19$, modelin bu basit tahminden %19 daha iyi olduğunu söyler.

Bu ayrıştırma önemli bir dersi gösterir: kalibrasyon tek başına yeterli değildir. Her müşteriye taban oranı söyleyen bir model kusursuz kalibredir ama işe yaramaz; iyi bir model hem kalibre (güvenilirlik terimi küçük) hem ayırt edici (çözünürlük terimi büyük) olmalıdır.

**Kısaca:** Brier skoru olasılıkların karesel hatasıdır ve güvenilirlik, çözünürlük ve belirsizlik diye üç parçaya ayrılır; ECE ve MCE sadece kalibrasyon hatasını ölçer; iyi bir model hem kalibre hem ayırt edici olmalıdır.

## Simülasyon: aşırı güven, kayma ve düzeltme

<!-- sim -->

**Grafik nasıl okunur?** Soldaki güvenilirlik diyagramında yatay eksen modelin söylediği olasılık, dikey eksen o kutuda gerçekleşen orandır. Gri kesikli köşegen kusursuz kalibrasyondur. Mavi noktalar 10 eşit genişlikli kutunun değerleridir (nokta büyüdükçe kutuda daha çok gözlem vardır); kırmızı dikey çizgiler her kutudaki kalibrasyon hatasıdır. Sağdaki grafik modelin olasılıklarının dağılımını gösterir: hangi olasılıkların ne sıklıkta söylendiği. Kutucuklar ECE ve MCE'yi (MCE en az 20 gözlemli kutulardan), Brier skorunu (yanında gerçek olasılıklarla elde edilecek en iyi Brier), log loss'u ve AUC'yi gösterir.

Varsayılan ayarlarda (aşırı güven 2) model "%90" dediğinde gerçekleşen oran yaklaşık %75'tir; ECE 0,107, Brier 0,1702 (gerçek olasılıklarla 0,1573 olurdu). AUC 0,811'dir ve aşırı güveni ya da kaymayı ne kadar değiştirirsen değiştir aynı kalır. Aşırı güveni 1'e getirince ECE 0,027'ye iner; tam sıfır olmamasının nedeni 3.000 gözlemdeki şans payıdır. "Platt scaling" seçilince ayrı bir 3.000 gözlemlik veriyle öğrenilen düzeltme ECE'yi 0,026'ya, Brier'i 0,1574'e indirir. Gözlem sayısını 200'e indirince, kalibre bir modelin bile ECE'si 0,097 çıkar: küçük örneklemde güvenilirlik diyagramı gürültülüdür.

## Olasılıklar nasıl düzeltilir?

Notlardaki iki yöntem:

| Yöntem | Özellik |
|---|---|
| Platt scaling | Skora sigmoid uydurur, az veride iyi |
| Isotonic regression | Parametrik olmayan, monoton. Daha çok veri ister |

**Platt scaling** (Platt, 1999), modelin skorunu $s$ girdi alan tek değişkenli bir lojistik regresyondur: $p_{\text{yeni}} = 1/(1 + e^{-(A s + B)})$. Sadece iki parametresi olduğu için az veriyle bile kararlı biçimde öğrenilir; ama sadece "S" biçimli bozulmaları düzeltebilir. Simülasyondaki bozulma tam bu biçimde olduğu için Platt onu neredeyse kusursuz düzeltti. Skor olarak genellikle modelin olasılığının logit'i ya da SVM'in karar fonksiyonu kullanılır.

**Isotonic regression**, skoru olasılığa çeviren herhangi bir **monoton artan basamak fonksiyonunu** öğrenir: tek şartı, skor büyüdükçe olasılığın küçülmemesidir. Esnektir, her biçimdeki bozulmayı düzeltebilir; ama çok parametreli olduğu için az veride aşırı uyar. Niculescu-Mizil ve Caruana, birkaç bin kalibrasyon gözleminin altında Platt'ın, üstünde isotonic'in genellikle daha iyi olduğunu bulmuştur.

**İki yöntemin ortak özelliği:** ikisi de monotondur, yani sıralamayı değiştirmez; AUC aynı kalır (çapraz doğrulamayla birkaç kopyanın ortalaması alınırsa çok küçük farklar oluşabilir). Diğer seçenekler arasında **temperature scaling** (sinir ağlarında logit'leri tek bir sayıya bölmek; Platt'ın tek parametreli hâli), **beta kalibrasyonu** ve **histogram binning** sayılabilir.

**Kalibrasyon nerede yapılır?** Notlar bunu açıkça uyarır: kalibrasyonu modelin eğitildiği veride yapma. Model eğitim verisinde aşırı emin olduğu için (ezberlediği gözlemlere çok yüksek olasılık verir), orada öğrenilen düzeltme yanlış olur. Ayrı bir kalibrasyon kümesi ya da çapraz doğrulama kullanılır ve performans **üçüncü** bir kümede ölçülür. scikit-learn'ün `CalibratedClassifierCV` sınıfı bunu katlarla otomatik yapar: her katta modeli diğer katlarda eğitip bu katta kalibre eder.

**Kısaca:** Platt scaling iki parametreli bir sigmoid düzeltmedir ve az veride iyidir; isotonic regression esnek ve monotondur, daha çok veri ister; ikisi de sıralamayı korur ve modelin görmediği bir veride öğrenilmelidir.

## Kalibrasyon ne zaman önemlidir?

Notların son cümlesi bunu özetler: olasılığı parayla çarpacağın işlerde (beklenen kayıp, beklenen gelir) kalibrasyon AUC kadar önemlidir. Somut durumlar şunlardır:

- **Beklenen değer hesapları:** sigorta primi, kredi zararı karşılığı (olasılık × kredi tutarı × kayıp oranı), bir kampanyanın beklenen getirisi.
- **Maliyete göre eşik seçimi:** [maliyete duyarlı öğrenme](#cost-sensitive) sayfasındaki $t^* = C_{FP}/(C_{FP}+C_{FN})$ formülü, olasılıklar kalibre ise geçerlidir.
- **Olasılıkların birleştirilmesi:** [soft voting](#stacking) ya da başka bir modelin girdisi olarak kullanılan olasılıklar.
- **İnsanlara gösterilen olasılıklar:** bir doktora ya da müşteriye "%30 risk" denecekse, bu sayının gerçeğe uyması gerekir.
- **Dengesiz veriyle eğitilen modeller:** oversampling ya da sınıf ağırlıkları olasılıkları kaydırır; [churn sayfasında](#churn) gösterilen odds düzeltmesi ya da kalibrasyon gerekir.

Sadece sıralama yapılıyorsa (en riskli 100 müşteriyi aramak gibi) kalibrasyon sonucu değiştirmez.

## Python ile

Kod, sentetik bir uçuş gecikmesi verisinde (30.000 uçuş, yaklaşık %25'i 15 dakikadan fazla gecikmeli) üç modeli ham hâlde, Platt scaling ile ve isotonic regression ile karşılaştırıyor; sonra Naive Bayes'in güvenilirlik tablosunu düzeltmeden önce ve sonra gösteriyor.

```python
import numpy as np, pandas as pd
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score

def ece(y, p, bins=10):
    """Eşit genişlikli kutularla beklenen kalibrasyon hatası."""
    idx = np.minimum((p * bins).astype(int), bins - 1)
    return sum((idx == b).mean() * abs(p[idx == b].mean() - y[idx == b].mean()) for b in range(bins) if (idx == b).any())

# Uçuş gecikmeleri: 30.000 uçuş, yaklaşık %25'i 15 dakikadan fazla gecikmeli
X, y = make_classification(n_samples=30000, n_features=20, n_informative=6, n_redundant=6, weights=[0.75],
                           class_sep=0.9, random_state=21)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)
models = {
    "naive Bayes": GaussianNB(),
    "random forest": RandomForestClassifier(n_estimators=300, min_samples_leaf=3, random_state=0, n_jobs=-1),
    "logistic": LogisticRegression(max_iter=2000),
}
rows = []
for name, m in models.items():
    for label, est in [("raw", m), ("Platt", CalibratedClassifierCV(m, method="sigmoid", cv=5)),
                       ("isotonic", CalibratedClassifierCV(m, method="isotonic", cv=5))]:
        p = est.fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
        rows.append(dict(model=name, calibration=label, AUC=roc_auc_score(y_te, p), Brier=brier_score_loss(y_te, p),
                         log_loss=log_loss(y_te, p), ECE=ece(y_te, p)))
print(pd.DataFrame(rows).round(4).to_string(index=False))

# Naive Bayes'in güvenilirlik tablosu: isotonic kalibrasyondan önce ve sonra
for label, est in [("raw", GaussianNB()), ("isotonic", CalibratedClassifierCV(GaussianNB(), method="isotonic", cv=5))]:
    p = est.fit(X_tr, y_tr).predict_proba(X_te)[:, 1]
    frac, mean = calibration_curve(y_te, p, n_bins=5, strategy="quantile")
    print(label, "predicted:", mean.round(3), "observed:", frac.round(3))
print("base rate in test:", round(y_te.mean(), 3), "| Brier of always predicting it:", round(brier_score_loss(y_te, np.full(len(y_te), y_te.mean())), 4))
```

Çıktı:

```
        model calibration    AUC  Brier  log_loss    ECE
  naive Bayes         raw 0.8526 0.1488    0.5450 0.1106
  naive Bayes       Platt 0.8528 0.1336    0.4234 0.0550
  naive Bayes    isotonic 0.8525 0.1271    0.3947 0.0100
random forest         raw 0.9783 0.0468    0.1706 0.0417
random forest       Platt 0.9774 0.0444    0.1564 0.0069
random forest    isotonic 0.9773 0.0442    0.1573 0.0040
     logistic         raw 0.8705 0.1187    0.3760 0.0107
     logistic       Platt 0.8705 0.1187    0.3760 0.0113
     logistic    isotonic 0.8704 0.1186    0.3824 0.0070
raw predicted: [0.001 0.008 0.048 0.359 0.93 ] observed: [0.014 0.068 0.161 0.346 0.672]
isotonic predicted: [0.012 0.069 0.164 0.347 0.682] observed: [0.014 0.068 0.175 0.352 0.676]
base rate in test: 0.252 | Brier of always predicting it: 0.1886
```

Çıktı nasıl okunur: üç model beklenen biçimde davranıyor. **Naive Bayes** çok aşırı emin: en riskli %20'lik gruba ortalama 0,93 olasılık veriyor ama bu grubun sadece %67'si gecikiyor; en düşük gruba 0,001 diyor, gerçekte %1,4'ü gecikiyor. Isotonic kalibrasyon ECE'yi 0,111'den 0,010'a, log loss'u 0,545'ten 0,395'e indiriyor; Platt'ın düzeltmesi daha sınırlı kalıyor (ECE 0,055), çünkü Naive Bayes'in bozulması basit bir "S" biçiminde değil. **Random forest** hafif çekingen; iki yöntem de ECE'yi 0,042'den 0,004 ile 0,007 arasına indiriyor. **Lojistik regresyon** zaten kalibre (ECE 0,011); düzeltme bir şey kazandırmıyor, isotonic log loss'u biraz bile kötüleştiriyor. AUC her modelde neredeyse sabit; küçük farklar, `CalibratedClassifierCV`'nin beş katta eğitilmiş beş kopyanın ortalamasını almasından geliyor. Son satır, her uçuşa taban oranı (0,252) söyleyen tahminin Brier'ini veriyor (0,1886): ham Naive Bayes (0,1488) bu basit tahminden sadece %21 iyi, kalibre edilmiş hâli (0,1271) %33 iyi.

## Sık görülen sorunlar ve nasıl çözülür?

**Kalibrasyonu eğitim verisinde yapmak.** Model eğitim verisinde aşırı emindir; orada öğrenilen düzeltme yeni veride yanlış olur. *Çözüm:* ayrı bir kalibrasyon kümesi ya da `CalibratedClassifierCV` ile çapraz doğrulama; performansı üçüncü bir kümede ölçmek.

**Az veride isotonic regression.** Esnek basamak fonksiyonu birkaç yüz gözlemde gürültüyü öğrenir. *Çözüm:* az veride Platt ya da temperature scaling; isotonic için birkaç bin gözlem.

**ECE'yi tek başına raporlamak.** ECE kutu sayısına ve kutulama biçimine bağlıdır ve her olasılığa taban oranı söyleyen işe yaramaz bir model ECE = 0 alabilir. *Çözüm:* ECE'yi Brier skoru ya da log loss ve bir ayırma ölçüsüyle (AUC) birlikte vermek; eşit sayılı (quantile) kutularla da kontrol etmek.

**Küçük örneklemde güvenilirlik diyagramına fazla anlam yüklemek.** Simülasyonda 200 gözlemde kalibre bir modelin bile ECE'si 0,097 çıktı. *Çözüm:* kutularda gözlem sayılarını göstermek, bootstrap ile güven bantları çizmek.

**Dengeleme yöntemlerinin olasılıkları kaydırdığını unutmak.** Oversampling ve sınıf ağırlıkları pozitif sınıfın olasılığını yükseltir. *Çözüm:* kalibrasyonu gerçek sınıf oranını koruyan bir veride yapmak ya da prior düzeltmesi uygulamak ([dengesiz veri](#dengesiz-veri)).

**Dağılım kayınca kalibrasyonun bozulması.** Taban oran ya da müşteri profili değişirse dün kalibre olan model bugün olmayabilir. *Çözüm:* canlıda olasılık ortalaması ile gerçekleşen oranı düzenli izlemek; gerekirse sadece kalibrasyon katmanını yeniden öğrenmek.

**Çok sınıflı problemlerde sadece en yüksek olasılığa bakmak.** "Güven" diyagramı sadece seçilen sınıfın olasılığını kontrol eder; diğer sınıfların olasılıkları bozuk olabilir. *Çözüm:* sınıf bazında güvenilirlik diyagramları, çok sınıflı Brier skoru ya da log loss.

**Kısaca:** kalibrasyonun sık hataları eğitim verisinde kalibre etmek, az veride isotonic kullanmak, ECE'yi tek başına vermek, küçük örneklemi fazla yorumlamak, dengelemenin etkisini ve dağılım kaymasını unutmak ve çok sınıfta sadece en yüksek olasılığa bakmaktır.

## Kendini sına

<details><summary>1. Bir model 200 müşteriye "%10 risk" diyor ve bunlardan 50'si temerrüde düşüyor. Model bu grupta nasıl?</summary>

Gerçekleşen oran %25, söylenen %10: model bu grupta riski olduğundan düşük gösteriyor. Güvenilirlik diyagramında bu nokta köşegenin üstündedir.
</details>

<details><summary>2. Bütün olasılıkları 0,5'e doğru yarı yarıya çeken bir dönüşüm uygularsak AUC ve Brier nasıl değişir?</summary>

AUC değişmez, çünkü dönüşüm monotondur ve sıralama aynı kalır. Model zaten kalibreyse Brier kötüleşir, çünkü olasılıklar artık gerçekleşen oranlardan uzaklaşır.
</details>

<details><summary>3. Üç tahmin: 0,9 (sonuç 1), 0,6 (sonuç 0), 0,2 (sonuç 0). Brier skoru nedir?</summary>

$(0{,}1^2 + 0{,}6^2 + 0{,}2^2)/3 = (0{,}01 + 0{,}36 + 0{,}04)/3 = 0{,}137$.
</details>

<details><summary>4. Taban oranı %10 olan bir veride her gözleme 0,10 diyen modelin ECE'si ve Brier'i nedir? Bu model iyi mi?</summary>

ECE 0'dır (tek kutu, söylenen 0,10, gerçekleşen 0,10). Brier $= 0{,}1 \times 0{,}9 = 0{,}09$, yani belirsizlik teriminin kendisi. Model kusursuz kalibredir ama hiç çözünürlüğü yoktur; kimseyi kimseden ayırmaz ve işe yaramaz.
</details>

<details><summary>5. 500 gözlemlik bir kalibrasyon kümen var. Platt mı isotonic mi?</summary>

Platt. İki parametresi olduğu için 500 gözlemle kararlı öğrenilir; isotonic regression bu kadar az veride gürültüyü öğrenebilir.
</details>

<details><summary>6. Kalibrasyondan sonra AUC neden değişmez?</summary>

Platt ve isotonic regression monoton artan dönüşümlerdir: bir gözlemin skoru diğerinden büyükse, dönüşümden sonra da büyük (ya da eşit) kalır. AUC sadece sıralamaya baktığı için aynı kalır.
</details>

## Bu konu neden önemli?

Makine öğrenmesi modelleri artık kimin kredi alacağına, kimin iş görüşmesine çağrılacağına, kimin hangi tedaviyi alacağına karar veriyor ya da bu kararlara yardım ediyor. Model "sadece matematik" olduğu için tarafsız sanılır. Ama model, geçmişte verilmiş insan kararlarından ve eksik ya da çarpık verilerden öğrenir. Geçmişteki adaletsizlikleri öğrenip daha hızlı ve daha büyük ölçekte tekrarlayabilir.

Bu konuda üç soruyu cevaplayacağız:

1. **Bias nereden gelir?** Veri toplamadan kullanıma kadar her adımda.
2. **"Adil" nasıl ölçülür?** Birkaç farklı tanım var ve bunlar çoğu zaman aynı anda sağlanamaz.
3. **Nasıl düzeltilir?** Model eğitiminden önce, eğitim sırasında ya da sonrasında.

Bu sayfada "grup" dediğimizde cinsiyet, yaş, etnik köken ya da engellilik durumu gibi **protected attribute** denen özellikleri kastediyoruz. Kanunlar bu özelliklere göre ayrımcılığı genelde yasaklar.

> **Gerçek hayatta:** Büyük bir teknoloji şirketinin denediği bir işe alım modeli, geçmiş başvurulardan öğrendiği için özgeçmişinde "kadın satranç kulübü kaptanı" gibi ifadeler geçen adaylara düşük puan vermeye başladı. Modelde "cinsiyet" diye bir sütun yoktu. Şirket modeli kullanmaktan vazgeçti.

## Bias nereden gelir?

<!-- fig:biassources -->

Şekildeki her adım için kısa bir örnek:

| Tür | Ne olur? | Örnek |
|---|---|---|
| **Historical bias** | Veri doğru ama geçmiş adil değildi | Geçmişte yöneticilerin çoğu erkekse, "kim terfi etti?" verisi erkekleri öne çıkarır |
| **Representation bias** | Bir grup veride az | Eğitim fotoğraflarının çoğu açık tenli insanlardan oluşan yüz tanıma modeli |
| **Measurement bias** | Ölçülen şey, istenen şeyin kötü bir vekili | "Sağlık ihtiyacı" yerine "geçmiş sağlık harcaması" kullanmak |
| **Aggregation bias** | Herkese tek model, ama gruplar farklı | Herkese aynı tıbbi eşik değeri |
| **Evaluation bias** | Test seti herkesi temsil etmiyor | Ortalama accuracy %95, küçük grupta %70 |
| **Feedback loop** | Kararlar gelecekteki veriyi değiştiriyor | Daha çok polis gönderilen bölgede daha çok suç kaydı |

**"Cinsiyet sütununu silersem model adil olur" düşüncesi neden yanlış?** Buna *fairness through unawareness* denir ve çoğu zaman işe yaramaz. Çünkü diğer sütunlar protected attribute'un yerini tutabilir. Bunlara **proxy** denir:

- Posta kodu, birçok şehirde etnik kökenle güçlü biçimde ilişkilidir.
- "Hangi kulüplere üyesin?" ya da "hangi okuldan mezunsun?" cinsiyeti ele verebilir.
- Alışveriş geçmişi yaşı ya da hamileliği tahmin ettirebilir.

Ayrıca protected attribute silinirse, modelin gruplara nasıl davrandığını **ölçmek** de zorlaşır. Bu yüzden genelde özellik modelde kullanılmaz ama değerlendirme için saklanır.

## "Adil" nasıl ölçülür? Elle çözülmüş örnek

Bir banka kredi başvurularını bir modelle değerlendiriyor. Her grupta 100 başvuru var:

- **Grup A:** 60 kişi krediyi gerçekten öder, 40 kişi ödemez.
- **Grup B:** 40 kişi öder, 60 kişi ödemez.

Model sonuçları (TP: öder ve onaylandı, FN: öder ama reddedildi, FP: ödemez ama onaylandı, TN: ödemez ve reddedildi):

| | TP | FN | FP | TN | Onaylanan |
|---|---|---|---|---|---|
| **Grup A** | 48 | 12 | 8 | 32 | 56 |
| **Grup B** | 24 | 16 | 6 | 54 | 30 |

Şimdi farklı adalet tanımlarını tek tek hesaplayalım.

**1. Demographic parity (onay oranları eşit mi?)**

Her grubun ne kadarı onaylandı?

- A: 56 / 100 = **%56**
- B: 30 / 100 = **%30**

Bu tanım "her gruptan aynı oranda kişi onaylanmalı" der. Burada büyük bir fark var.

**Disparate impact ve "%80 kuralı":** iki onay oranının birbirine oranı.

$$\frac{0{,}30}{0{,}56} = 0{,}54$$

ABD'de işe alımda kullanılan bir kurala göre bu oran 0,8'in altındaysa ciddi bir ayrımcılık işareti sayılır. 0,54 bu sınırın çok altında.

**2. Equal opportunity (ödeyecek kişilere eşit davranılıyor mu?)**

Krediyi gerçekten ödeyecek kişilerin ne kadarı onaylandı? Bu, her grubun **TPR**'ıdır:

- A: 48 / 60 = **%80**
- B: 24 / 40 = **%60**

Krediyi hak eden bir kişi, Grup B'deyse onay alma şansı daha düşük. Bu tanıma göre de model adil değil.

**3. Equalized odds (hem TPR hem FPR eşit mi?)**

Equal opportunity'ye ek olarak, ödemeyecek kişilerin onaylanma oranı da (**FPR**) eşit olmalı:

- A: 8 / 40 = **%20**
- B: 6 / 60 = **%10**

Bu tanım daha da katıdır. Burada iki oran da farklı.

**4. Predictive parity (onay verilen kişilere aynı güvenle mi bakılıyor?)**

Onaylanan kişilerin ne kadarı gerçekten ödüyor? Bu, her grubun **precision**'ıdır:

- A: 48 / 56 = **%85,7**
- B: 24 / 30 = **%80,0**

Bu tanıma göre fark küçüktür: model "onay" dediğinde iki grupta da benzer derecede haklı çıkıyor.

| Tanım | Sade soru | Grup A | Grup B | Sonuç |
|---|---|---|---|---|
| Demographic parity | Herkes aynı oranda onay alıyor mu? | %56 | %30 | Çok farklı |
| Equal opportunity | Hak edenler aynı oranda onay alıyor mu? | %80 | %60 | Farklı |
| Equalized odds | Hak edenler **ve** hak etmeyenler aynı oranda onay alıyor mu? | %80 / %20 | %60 / %10 | Farklı |
| Predictive parity | "Onay" kararı iki grupta aynı derecede güvenilir mi? | %85,7 | %80 | Yakın |

**Hangi tanım doğru?** Bu teknik bir soru değildir. Kredi örneğinde banka equal opportunity'yi seçebilir: "hak eden herkes aynı şansa sahip olsun." Bir üniversite kabulünde demographic parity daha uygun görülebilir. Karar; hukuk, iş ve etkilenen insanlarla birlikte verilmelidir.

## Hepsi aynı anda sağlanamaz

Sezgi şöyle: iki grupta gerçekten ödeyecek kişilerin oranı farklıysa (burada %60 ve %40), "mükemmel" bir model bile demographic parity'yi bozar. Çünkü mükemmel model A'dan 60, B'den 40 kişiyi onaylar.

Daha şaşırtıcı bir sonuç da var: gerçek oranlar farklıysa, precision'ı ve TPR'ı iki grupta eşit yapan bir model, FPR'ı eşit yapamaz. Hesaplayalım:

İki grupta da TPR = %80 ve precision = %80 olsun.

- **Grup A** (60 öder, 40 ödemez): TP = 60 × 0,8 = 48. Precision %80 ise onaylananların %20'si ödemeyen kişidir: FP = 48 × 0,2 / 0,8 = **12**. FPR = 12 / 40 = **%30**.
- **Grup B** (40 öder, 60 ödemez): TP = 40 × 0,8 = 32. FP = 32 × 0,2 / 0,8 = **8**. FPR = 8 / 60 = **%13**.

TPR ve precision eşit, ama ödemeyen kişilerin onaylanma oranı Grup A'da %30, Grup B'de %13. Bu bir hata değil, matematiğin sonucu. Bu yüzden "tam adil model" yoktur. Hangi ölçünün öncelikli olduğu seçilmelidir.

> **Gerçek hayatta:** ABD'de mahkemelerde kullanılan bir "tekrar suç işleme riski" skoru büyük bir tartışmaya yol açtı. Gazeteciler, suç işlemeyecek siyahi sanıkların yüksek riskli damgası yeme oranının (FPR) beyaz sanıklardan yaklaşık iki kat olduğunu gösterdi. Şirket ise skorun iki grupta da aynı derecede isabetli olduğunu (predictive parity) savundu. İki taraf da kendi ölçüsüne göre haklıydı. Yukarıdaki hesap, ikisinin neden aynı anda sağlanamadığını gösteriyor.

## Simülasyon: eşik değiştirerek adaleti ayarlamak

Aşağıda her nokta bir başvuru. Grup B için eşiği üç farklı kurala göre seçebilirsin. Hangi ölçünün düzelip hangisinin bozulduğunu izle.

<!-- sim:fairlab -->

## Bireysel ve karşı-olgusal adalet

Yukarıdaki ölçülerin hepsi **group fairness** ölçüleridir: grupların ortalamalarını karşılaştırırlar. İki tamamlayıcı fikir daha var:

- **Individual fairness:** birbirine benzeyen iki kişi benzer sonuç almalı. Örnek: gelirleri, borçları ve ödeme geçmişleri aynı olan iki başvurudan biri onay, diğeri ret alıyorsa bu adil değildir. Zorluk, "benzer"in nasıl tanımlanacağıdır.
- **Counterfactual fairness:** "Bu kişinin sadece cinsiyeti farklı olsaydı, karar değişir miydi?" Değişiyorsa model adil değildir. Pratik test: bir başvuruda sadece cinsiyeti ve ona bağlı özellikleri değiştirip modelin skorunun ne kadar oynadığına bakmak.

**Intersectionality:** bir model kadınlara ve siyahi kişilere ayrı ayrı bakıldığında adil görünüp, siyahi kadınlarda çok kötü sonuç verebilir. Bu yüzden grupları tek tek değil, kesişimleriyle de kontrol etmek gerekir.

## Nasıl düzeltilir? (mitigation)

Düzeltme yöntemleri üç aşamada uygulanır:

| Aşama | Fikir | Yöntem örnekleri |
|---|---|---|
| **Pre-processing** (eğitimden önce) | Veriyi düzelt | Reweighing, eksik grup için daha çok veri, etiketleri yeniden gözden geçirmek |
| **In-processing** (eğitim sırasında) | Modelin hedefine adalet kısıtı ekle | Fairness constraint'li eğitim, adversarial debiasing |
| **Post-processing** (eğitimden sonra) | Kararları ayarla | Gruplara göre farklı eşik |

**1. Pre-processing: reweighing (elle çözülmüş).** Eğitim verisinde 200 kişi var:

| | Öder (+) | Ödemez (−) | Toplam |
|---|---|---|---|
| Grup A | 60 | 40 | 100 |
| Grup B | 40 | 60 | 100 |
| Toplam | 100 | 100 | 200 |

Veride "Grup B" ile "ödemez" birlikte fazla görünüyor. Model bu ilişkiyi öğrenir. Reweighing her hücreye bir ağırlık verir:

$$w = \frac{\text{grup payı} \times \text{etiket payı}}{\text{hücrenin gerçek payı}}$$

Sade cümleyle: grup ile etiket birbirinden bağımsız olsaydı o hücrede kaç kişi olurdu, ona göre ağırlık ver.

- A+: (0,5 × 0,5) / 0,30 = **0,83**. 60 kişi × 0,83 = 50
- A−: (0,5 × 0,5) / 0,20 = **1,25**. 40 kişi × 1,25 = 50
- B+: (0,5 × 0,5) / 0,20 = **1,25**. 40 kişi × 1,25 = 50
- B−: (0,5 × 0,5) / 0,30 = **0,83**. 60 kişi × 0,83 = 50

Ağırlıklı veride her hücre 50 kişilik etki taşır. Grup ile etiket arasındaki ilişki modelin gözünde ortadan kalkar. Model bu ağırlıklarla eğitilir (`sample_weight`).

**2. In-processing: kısıtlı eğitim.** Model hem hatayı küçültmeye hem de seçilen adalet ölçüsündeki farkı (örneğin TPR farkını) belli bir sınırın altında tutmaya çalışır. Bir başka yöntem olan *adversarial debiasing*'de ikinci bir model, ana modelin skorlarından kişinin grubunu tahmin etmeye çalışır. Ana model hem doğru tahmin yapmayı hem de bu ikinci modeli yanıltmayı öğrenir.

**3. Post-processing: grup bazlı eşik.** Model aynı kalır, sadece gruplara farklı eşik uygulanır. Simülasyondaki "TPR'leri eşitle" seçeneği tam olarak budur. Bu yöntem basittir ve modeli yeniden eğitmeyi gerektirmez. Ama bazı ülkelerde ve sektörlerde, karar anında protected attribute'u kullanmak yasal olarak sorunlu olabilir.

**Bedeli:** adalet kısıtı eklemek genelde toplam accuracy'yi biraz düşürür. Çoğu zaman bu düşüş küçüktür. Örneğin accuracy %85'ten %84'e inerken TPR farkı 20 puandan 3 puana düşebilir. Bu takas açıkça raporlanmalıdır.

## Python'da

```python
import pandas as pd
from fairlearn.metrics import MetricFrame, selection_rate, true_positive_rate, false_positive_rate
from sklearn.metrics import precision_score

# y_true, y_pred: 0/1; group: "A" / "B"
mf = MetricFrame(
    metrics={"approval": selection_rate, "TPR": true_positive_rate,
             "FPR": false_positive_rate, "precision": precision_score},
    y_true=y_true, y_pred=y_pred, sensitive_features=group)
print(mf.by_group)          # her grup için tablo
print(mf.difference())      # gruplar arası en büyük fark
print(mf.ratio())           # oran (disparate impact için 'approval' sütununa bak)

# Post-processing: gruplara ayrı eşik ile equal opportunity
from fairlearn.postprocessing import ThresholdOptimizer
to = ThresholdOptimizer(estimator=model, constraints="true_positive_rate_parity",
                        prefit=True, predict_method="predict_proba")
to.fit(X_train, y_train, sensitive_features=g_train)
y_fair = to.predict(X_test, sensitive_features=g_test)

# In-processing: kısıtlı eğitim
from fairlearn.reductions import ExponentiatedGradient, EqualizedOdds
from sklearn.linear_model import LogisticRegression
mit = ExponentiatedGradient(LogisticRegression(), constraints=EqualizedOdds())
mit.fit(X_train, y_train, sensitive_features=g_train)

# Pre-processing: reweighing ağırlıklarını elle hesaplamak
df = pd.DataFrame({"g": g_train, "y": y_train})
p_g = df.g.value_counts(normalize=True); p_y = df.y.value_counts(normalize=True)
p_gy = df.groupby(["g", "y"]).size() / len(df)
w = df.apply(lambda r: p_g[r.g] * p_y[r.y] / p_gy[(r.g, r.y)], axis=1)
LogisticRegression().fit(X_train, y_train, sample_weight=w)
```

## ML'de nerede karşına çıkar

| Alan | Tipik risk | Sık kullanılan ölçü |
|---|---|---|
| **Kredi ve sigorta** | Posta kodu gibi proxy'ler | Equal opportunity, disparate impact |
| **İşe alım** | Historical bias | Demographic parity, %80 kuralı |
| **Sağlık** | Measurement ve representation bias | Gruplara göre TPR (kaçırılan hasta oranı) |
| **Yüz tanıma** | Representation bias | Gruplara göre hata oranı |
| **Ceza adaleti** | Feedback loop | FPR eşitliği ve calibration |
| **Dil modelleri** | Metinlerdeki stereotipler | Şablon cümle testleri ("Hemşire ... dedi") |

## Problemler ve çözümleri

**1. Ortalama metrik gruplar arasındaki farkı gizliyor.**
- *Tespit:* metrikleri (accuracy, TPR, FPR, precision) her grup için ayrı hesapla.
- *Çözüm:* raporlara grup bazlı tablolar ekle; en kötü grubun sonucunu da izle.
- *Örnek:* toplam accuracy %92. Grup A'da %95, ama verinin %10'unu oluşturan Grup B'de %65.

**2. Proxy değişkenler.**
- *Tespit:* protected attribute'u diğer özelliklerden tahmin eden bir model eğit. Bu model iyi tahmin yapıyorsa proxy var demektir.
- *Çözüm:* en güçlü proxy'leri incele, gerekirse çıkar ya da dönüştür; yine de çıktıyı gruplara göre ölç.
- *Örnek:* posta kodu ve okuldan cinsiyet %85 doğrulukla tahmin edilebiliyorsa, cinsiyet sütununu silmek yetmez.

**3. Bir grup veride az.**
- *Tespit:* grup başına örnek sayısına ve o gruptaki hata oranının güven aralığına bak.
- *Çözüm:* daha fazla veri topla, oversampling yap, ya da o gruba ayrı değerlendirme seti ayır.
- *Örnek:* 30 kişilik bir grupta ölçülen %70 accuracy'nin güven aralığı yaklaşık %54 ile %86 arasıdır; bu sayıya tek başına güvenilemez.

**4. Etiketin kendisi taraflı.**
- *Tespit:* etiketin nasıl üretildiğini sorgula: insan kararı mı, gerçek sonuç mu, yoksa bir vekil mi?
- *Çözüm:* mümkünse daha doğrudan bir hedef kullan (harcama yerine teşhis), etiketleri farklı kişilere yeniden kontrol ettir.
- *Örnek:* "geçmişte işe alındı mı?" etiketi, geçmiş işe alım yöneticilerinin önyargılarını da taşır.

**5. Model kullanıma girince adalet bozuluyor.**
- *Tespit:* grup bazlı metrikleri canlı sistemde de düzenli izle.
- *Çözüm:* izleme panelinde adalet metrikleri için alarm eşiği koy; feedback loop riskine karşı rastgele bir kontrol grubu tut.
- *Örnek:* lansmanda TPR farkı 3 puandı, 6 ay sonra yeni bir bölgeden gelen başvurularla 15 puana çıktı.

## Sık yapılan hatalar

- **Protected attribute'u silip işin bittiğini sanmak.** Proxy'ler yüzünden bias devam eder, üstelik artık ölçülemez.
- **Tek bir adalet ölçüsüne bakıp "model adil" demek.** Hangi ölçünün seçildiğini ve neden seçildiğini açıkça yaz.
- **Bütün ölçüleri aynı anda eşitlemeye çalışmak.** Gruplar arasında gerçek oranlar farklıysa bu matematiksel olarak mümkün değildir.
- **Adaleti sadece teknik bir sorun olarak görmek.** Hangi hatanın daha zararlı olduğuna (yanlış ret mi, yanlış onay mı) etkilenen insanlarla birlikte karar verilmelidir.

## Kendini test et

<details><summary><b>1. Bir işe alım modeli erkek adayların %50'sini, kadın adayların %35'ini mülakata çağırıyor. %80 kuralına göre sonuç nedir?</b></summary>

Oran 0,35 / 0,50 = **0,70**. 0,8'in altında olduğu için kadın adaylar aleyhine ciddi bir fark var (disparate impact).
</details>

<details><summary><b>2. Grup A'da hasta olan 50 kişiden 45'ini, Grup B'de hasta olan 20 kişiden 12'sini model doğru buluyor. Hangi adalet ölçüsü bozuk ve değerleri nedir?</b></summary>

TPR: A için 45 / 50 = %90, B için 12 / 20 = %60. **Equal opportunity** bozuk: Grup B'deki hastaların çok daha büyük kısmı kaçırılıyor (%40'a karşı %10).
</details>

<details><summary><b>3. Bir veri setinde 80 kişi "Grup A ve olumlu", toplam 200 kişinin yarısı Grup A ve yarısı olumlu. Reweighing ağırlığı ne olur?</b></summary>

Beklenen pay 0,5 × 0,5 = 0,25. Gerçek pay 80 / 200 = 0,40. Ağırlık 0,25 / 0,40 = **0,625**. Bu hücre gereğinden fazla temsil edildiği için etkisi azaltılır.
</details>

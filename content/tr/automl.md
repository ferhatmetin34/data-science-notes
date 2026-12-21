## Bu konu neden var?

Bir fotoğraf makinesinin otomatik modunu düşünelim. Makine ışığı ölçer, odağı ayarlar, enstantane hızını ve diyafram açıklığını kendisi seçer; çoğu durumda manuel ayarlarla uğraşan birinin elde edeceği kadar iyi bir fotoğraf çıkar. Ama neyin fotoğrafını çekeceğimize, kadrajın nereden başlayıp nerede biteceğine ve fotoğrafın ne anlatacağına makine karar vermez. Yanlış şeye doğru bakan bir makine, kusursuz pozlanmış ama işe yaramaz bir fotoğraf çeker.

**AutoML** (otomatik makine öğrenmesi) tablo verisi için bu otomatik moddur. Hazır bir tabloyu ve hedef sütununu verirsiniz; araç eksik değerleri doldurur, kategorik değişkenleri kodlar, onlarca model türünü dener, hiperparametrelerini ayarlar, en iyilerini bir topluluk hâlinde birleştirir ve size bir **liderlik tablosu** (leaderboard) ile en iyi modeli verir. Önceki iki sayfanın konuları, yani [hiperparametre optimizasyonu](#hiperparametre) ve [stacking](#stacking), AutoML'in içindeki iki ana parçadır.

Kaynaklar AutoML'in nereye kadar gidebileceği konusunda aynı şeyi söyler. Molnar'ın *Interpretable Machine Learning* kitabı, model eğitiminin (özellik mühendisliği, hiperparametre ayarı, model karşılaştırma ve stacking dahil) giderek otomatikleştiğini, ama asıl yorumun hâlâ insan gerektirdiğini; tıpkı HTML bilmeden web sitesi kurulabildiği hâlde web geliştiricilere ihtiyaç duyulmaya devam etmesi gibi, makine öğrenmesi uzmanlarına da ihtiyaç kalacağını yazar. Chollet'nin *Deep Learning with Python* kitabı ise ayrımı daha keskin yapar: hiperparametre ayarı basit bir arama problemidir ve kolayca otomatikleşir, ama veriyi hazırlamak alan bilgisi ve ne istediğini net bilmeyi gerektirdiği için otomatikleştirmek zordur; mühendislerin işi ortadan kalkmaz, iş hedeflerini gerçekten yansıtan kayıp fonksiyonlarını kurmaya ve modelin etkisini anlamaya kayar.

> **Gerçek hayatta:** bir sigorta şirketinin analitik ekibi, yeni bir poliçe yenileme modeline başlamadan önce veriyi bir AutoML aracına 30 dakikalığına veriyor. Çıkan liderlik tablosu, ulaşılabilecek başarı düzeyi hakkında hızlı bir fikir veriyor: en iyi topluluk AUC 0,81, en iyi tek model 0,80, düzenlileştirilmiş lojistik regresyon 0,79. Ekip, aradaki farkın canlıda bakımı zor bir topluluğa değmeyeceğine karar veriyor ve yorumlanabilir lojistik modeli seçiyor; AutoML'in sonucu, bu kararın dayanağı oluyor.

**Kısaca:** AutoML, ön işleme, model seçimi, hiperparametre ayarı ve topluluk kurmayı otomatikleştirir; problemi tanımlamayı, doğru veriyi ve doğru doğrulama düzenini seçmeyi otomatikleştiremez.

## AutoML neyi otomatikleştirir, neyi otomatikleştiremez?

Bir makine öğrenmesi projesinin adımlarını iki gruba ayırabiliriz.

| Adım | AutoML yapar mı? | Not |
|---|---|---|
| Eksik değer doldurma, kategorik kodlama | Evet | Araca göre değişir; çoğu ağaç modelinin doğal desteğini kullanır |
| Model türü seçimi | Evet | Doğrusal modeller, ağaç toplulukları, boosting, bazen sinir ağları |
| Hiperparametre ayarı | Evet | Rastgele arama, Bayesçi arama ya da hazır iyi ayarlar |
| Topluluk kurma | Evet | Stacking ya da ağırlıklı ortalama |
| Problemi ve hedefi tanımlamak | Hayır | "Kim churn eder?" mi, "kime kampanya yapılmalı?" mı ([uplift](#uplift)) |
| Doğru veri ve özellikler | Kısmen | Alan bilgisi gerektiren özellikleri üretemez |
| Sızıntıyı fark etmek | Hayır | Sızan bir sütunu en güçlü özellik olarak kullanır |
| Doğrulama düzeni | Kısmen | Varsayılanı rastgele bölmedir; zaman ve grup yapısını bilmez |
| İş metriği ve karar eşiği | Hayır | Bir hatanın maliyetini bilmez ([maliyete duyarlı öğrenme](#cost-sensitive)) |

Kısacası AutoML, verilen bir tabloda verilen bir metriği en iyi yapan modeli aramada çok iyidir. Tablonun doğru olup olmadığını, metriğin doğru olup olmadığını ve sonucun canlıda aynı biçimde çalışıp çalışmayacağını ise söylemez.

**Kısaca:** AutoML'e "bu tabloda log loss'u en küçük yapan modeli bul" görevini güvenle verebiliriz; "bu tablo, bu hedef ve bu metrik doğru mu?" sorusu bizde kalır.

## Üç aracın yaklaşımı

Üç popüler açık kaynak araç aynı işi farklı fikirlerle yapar.

**H2O AutoML** (LeDell ve Poirier, 2020). Java ile yazılmış H2O platformunun üzerinde çalışır; Python ve R'dan bir istemci üzerinden kullanılır. Önceden belirlenmiş bir sırayla birkaç model ailesini dener: genelleştirilmiş doğrusal model (GLM), random forest (DRF), aşırı rastgele ağaçlar (XRT), gradient boosting (GBM), XGBoost ve derin öğrenme. İyi bilinen başlangıç ayarlarıyla başlar, sonra kalan sürede bu aileler için rastgele grid araması yapar. Sonunda iki tür **Stacked Ensemble** kurar: bütün modelleri kullanan "AllModels" ve her aileden sadece en iyiyi kullanan "BestOfFamily". Bütün modeller varsayılan olarak 5 katlı çapraz doğrulamayla değerlendirilir ve bu katların out-of-fold tahminleri stacking'in meta-modeli için kullanılır. Benim deneyimde 60 saniyede 26 model eğitti: 10 GBM, 7 XGBoost, 5 stacked ensemble ve birer GLM, derin öğrenme, XRT ve DRF.

Bir pratik not: H2O'nun PyPI'daki en yeni sürümü (3.48.0.1), denediğimde başlarken bir lisans dosyası istedi ve çalışmadı. Apache 2.0 lisanslı 3.46.0.12 sürümü sorunsuz çalıştı; bu sayfadaki H2O sonuçları bu sürümle alındı. H2O'yu kullanmadan önce kurulu sürümün lisans koşullarına bakmak gerekir.

**FLAML** (Fast and Lightweight AutoML, Microsoft, Wang ve arkadaşları, 2021). Temel fikri **maliyet bilinçli** aramadır. Bir modeli eğitmenin maliyeti ayarlarına göre çok değişir: 4 yapraklı 10 ağaç bir saniyenin altında, 1.000 yapraklı 5.000 ağaç dakikalar içinde eğitilir. FLAML aramaya ucuz ayarlardan başlar ve ancak bu ayarlar umut verici sonuçlar verdikçe daha pahalı (daha büyük, daha çok ağaçlı) ayarlara doğru ilerler; hangi model türüne zaman ayıracağını da her türün "bir sonraki iyileşmenin tahmini maliyetine" göre seçer. Sonuç, kısa bütçelerde bile iyi bir modele hızlı ulaşmaktır. Varsayılan olarak tek bir en iyi model döndürür, topluluk kurmaz (`ensemble=True` ile kurabilir). Deneyimde sınıflandırma için 8 model türü denedi: LightGBM, random forest, CatBoost, XGBoost, aşırı rastgele ağaçlar, derinliği sınırlı XGBoost, SGD ile doğrusal model ve L1 cezalı lojistik regresyon.

**AutoGluon-Tabular** (Amazon, Erickson ve arkadaşları, 2020). Felsefesi diğer ikisinden farklıdır: hiperparametre aramasına zaman harcamak yerine, birçok model türünü önceden seçilmiş iyi ayarlarla eğitir ve gücünü **çok katmanlı stacking** ile **bagging**'den alır. `best_quality` ayarında her model k katlı bagging ile eğitilir (her katta bir kopya, out-of-fold tahminler ve testte k kopyanın ortalaması). Birinci katmanın (L1) out-of-fold tahminleri, orijinal özelliklerle birlikte ikinci katmanın (L2) modellerine girdi olur; bu tekrarlanabilir. En üstte **WeightedEnsemble** adlı bir model, modelleri Caruana'nın açgözlü topluluk seçimi yöntemiyle birleştirir.

**Kısaca:** H2O sabit bir model listesi, rastgele arama ve iki stacked ensemble kullanır; FLAML ucuz ayarlardan pahalılara giden maliyet bilinçli bir aramayla tek bir iyi model bulur; AutoGluon arama yerine iyi varsayılanlar, bagging ve çok katmanlı stacking kullanır.

## Açgözlü topluluk seçimi (Caruana yöntemi)

AutoGluon'un WeightedEnsemble modeli ve birçok AutoML aracı (örneğin auto-sklearn), modelleri birleştirmek için Caruana ve arkadaşlarının (2004) basit bir yöntemini kullanır. Bir meta-model eğitmek yerine, modellerin out-of-fold tahminlerinden adım adım bir "torba" doldurulur:

1. Boş bir torbayla başla.
2. Her adımda, torbaya eklendiğinde torbadaki tahminlerin ortalamasının doğrulama hatasını en çok küçültecek modeli seç ve ekle. Aynı model birden çok kez eklenebilir.
3. Belirli sayıda adımdan sonra dur ve en düşük hatayı veren torbayı seç. Bir modelin ağırlığı, torbada kaç kez bulunduğunun toplam adım sayısına oranıdır.

**El örneği: bir fırının günlük ekmek satışı.** Beş günün gerçek satışları (yüz adet) 10, 14, 9, 20 ve 16. Üç modelin out-of-fold tahminleri şöyle: A: 12, 13, 10, 17, 15 (MSE 3,2); B: 9, 16, 8, 22, 18 (MSE 2,8); C: 11, 11, 12, 19, 13 (MSE 5,8).

- **Adım 1:** tek başına en iyi model B'dir; torba {B}, MSE 2,8.
- **Adım 2:** B'nin yanına A eklenirse ortalama 10,5; 14,5; 9; 19,5; 16,5 olur ve MSE 0,2'ye düşer. B'nin günden güne fazla tahmin, A'nın eksik tahmin etmesi birbirini dengeler. Torba {B, A}.
- **Adım 3:** her ekleme hatayı artırır; en az artıran B'dir (MSE 0,444). Torba {B, A, B}.
- **Adım 4:** C eklenince ortalama 10,25; 14; 9,5; 20; 16 olur ve MSE 0,0625'e düşer. Torba {B, A, B, C}.

Dört adımın en iyisi dördüncü adımdır: ağırlıklar B için 2/4, A ve C için 1/4. Tek başına en kötü model olan C (MSE 5,8) topluluğa girdi, çünkü hataları diğerlerinin hatalarıyla ters yönde. Bu, [stacking sayfasındaki](#stacking) korelasyon dersinin aynısıdır. Yöntemin meta-model eğitmeye göre üstünlüğü, ağırlıkların hep pozitif ve toplamının 1 olması, yani kararlı olmasıdır.

$$\hat y_{\text{topluluk}}(x) = \sum_{m=1}^{M} \frac{c_m}{S}\, \hat f_m(x)$$

**Terimler:**
- $M$: aday model sayısı; örnekte 3.
- $c_m$: model $m$'nin torbada kaç kez bulunduğu; örnekte B için 2, A ve C için 1.
- $S$: torbadaki toplam eleman sayısı, yani seçilen adım sayısı; örnekte 4.
- $c_m/S$: model $m$'nin ağırlığı; 0 ile 1 arasıdır ve ağırlıkların toplamı 1'dir.
- $\hat f_m(x)$: model $m$'nin tahmini; seçim sırasında out-of-fold tahminler kullanılır.

**Kısaca:** açgözlü topluluk seçimi, modelleri tek tek ekleyerek doğrulama hatasını en çok düşüren ortalamayı arar; tek başına zayıf ama farklı hata yapan modeller de seçilebilir.

## Deney: AutoML araçları ve elle kurulmuş modeller

Bir online kurs platformu için sentetik bir veri ürettim: ücretsiz deneme sürümüne kayıt olan bir kullanıcının 14 gün içinde ücretli plana geçip geçmeyeceği tahmin ediliyor. 20.000 kullanıcı var, dönüşüm oranı %22,7. Dört kategorik özellik var: ülke (8 değer), cihaz, kayıt kaynağı ve kurs kategorisi (60 değer). Beş sayısal özellik var: izlenen ders sayısı, izleme dakikası, quiz puanı (%20'si eksik), yaş (%10'u eksik) ve aktif gün sayısı. Verinin %75'i eğitim, %25'i (5.000 kullanıcı) aramaya hiç karışmayan test kümesi. Veriyi ben ürettiğim için her kullanıcının gerçek satın alma olasılığını biliyorum; bu olasılıklarla yapılan "kahin" tahmin, herhangi bir modelin ulaşabileceği tavanı gösterir. Bütün AutoML araçları log loss'u en küçük yapmaya ayarlandı.

| Model | Test AUC | Test log loss | Süre |
|---|---|---|---|
| Kahin (gerçek olasılıklar, tavan) | 0,7999 | 0,4260 | |
| Lojistik regresyon (one-hot, doldurma, ölçekleme) | 0,7885 | 0,4358 | 0,1 sn |
| LightGBM, varsayılan ayarlar | 0,7735 | 0,4494 | 0,2 sn |
| FLAML (60 sn bütçe) | 0,7875 | 0,4356 | 62 sn |
| H2O AutoML (60 sn bütçe, üç çalıştırma) | 0,7895 ile 0,7902 | 0,4335 ile 0,4345 | 61 ile 62 sn |
| AutoGluon `medium_quality` (60 sn bütçe) | 0,7882 | 0,4348 | 10 sn |
| AutoGluon `best_quality` (120 sn bütçe) | 0,7897 | 0,4335 | 122 sn |

Tablo nasıl okunur: AUC'de yüksek, log loss'ta düşük değer iyidir; kahin satırı ulaşılabilecek en iyi değeri gösterir. Süre aracın toplam çalışma süresidir ve makineye göre değişir.

Dört ders çıkıyor. **Birincisi**, bütün AutoML araçları tavana çok yaklaştı: kahinin log loss'u 0,4260, en iyi AutoML sonucu 0,4335. Ama dikkatle kurulmuş bir lojistik regresyon da 0,4358'e ulaştı. Bu veride ilişkiler oldukça düzgün olduğu için, güçlü toplulukların basit bir modele üstünlüğü küçük. H2O'nun liderlik tablosunda da GLM, beş stacked ensemble'ın hemen arkasından altıncı sıradaydı (CV log loss 0,4344'e karşı 0,4331).

**İkincisi**, varsayılan ayarlı LightGBM en kötü sonucu verdi (0,4494). 60 değerli kurs kategorisi ve varsayılan 31 yapraklı ağaçlar küçük gruplara aşırı uydu. AutoML'in en büyük faydalarından biri budur: kötü bir varsayılan seçime karşı bizi korur. FLAML'in bulduğu en iyi model CatBoost oldu (learning rate 0,026); LightGBM'in en iyi doğrulama log loss'u 0,4517'de kaldı.

**Üçüncüsü**, araçların yaklaşımları sürelerine yansıdı. AutoGluon `medium_quality` 60 saniyelik bütçenin sadece 10 saniyesini kullanarak 10 model eğitti ve bitirdi; `best_quality` 120 saniyenin tamamını kullanarak 18 model ve üç katman kurdu, ama kazanç sadece 0,0013 log loss oldu. H2O, süreye göre çalıştığı için üç çalıştırmada birbirinden biraz farklı sonuçlar verdi: zamana bağlı bütçeler tam olarak tekrarlanabilir değildir.

**Dördüncüsü**, araçlar arasındaki farklar (0,4335 ile 0,4356 arası) bir sonraki bölümde göreceğimiz şans payıyla aynı büyüklükte. Bu veride "hangi AutoML aracı en iyi?" sorusunun cevabı "fark etmez"dir.

**Kısaca:** bu deneyde üç AutoML aracı da gerçek tavana yakın sonuç verdi ve kötü varsayılan ayarlardan kaçındı, ama iyi kurulmuş basit bir model de neredeyse aynı yere ulaştı; AutoML'in değeri burada "en iyi modeli bulmak"tan çok "ulaşılabilecek düzeyi hızlıca göstermek"tir.

## Simülasyon: liderlik tablosunun birincisi

<!-- sim -->

**Grafik nasıl okunur?** Her nokta bir modeldir. Yatay eksen modelin gerçek doğruluğudur, yani yeni veride göstereceği başarı; gerçek hayatta bu bilinmez. Dikey eksen modelin doğrulama verisindeki doğruluğudur, yani liderlik tablosunda görünen skor. Gri kesikli çizgi "doğrulama skoru gerçek değere eşit" çizgisidir: bu çizginin üstündeki modeller şanslı, altındakiler şanssızdır. Turuncu nokta liderlik tablosunun birincisi, turuncu dikey çizgi onun skorunun şanstan gelen şişirilmiş kısmıdır; yeşil halka gerçekte en iyi modeldir. Kutucuklar birincinin tablodaki ve gerçek doğruluğunu, aradaki şişirmeyi, gerçekte en iyi modelin tabloda kaçıncı olduğunu ve birinciyle gerçek farkını gösterir.

Varsayılan ayarlarda (40 model, 1.000 gözlemlik doğrulama, modeller arası gerçek fark 3 puan) birincinin skoru 1 ile 3,4 puan arasında şişiyor (tohum 1 ile 6 arası); gerçekte en iyi model bazen birinci, bazen 12. sırada. Ama birincinin gerçek doğruluğu en iyi modelden genellikle 1 puandan az geride: liderlik tablosu iyi modelleri yukarı taşır, sadece birincinin skorunu abartır. Doğrulama verisini 20.000'e çıkarınca şişirme 0,2 puana iner. Model sayısını 200'e çıkarınca şişirme 3 puana çıkar. [Hiperparametre sayfasındaki](#hiperparametre) "eşit öğrencilerin en iyisi" dersinin AutoML'deki karşılığı budur.

## AutoML sızıntıyı fark etmez

AutoML'in en tehlikeli yanı, en iyi skoru verecek her şeyi kullanmasıdır. Deneydeki veriye bir sütun ekledim: kullanıcının "ödeme sayfası ziyaret sayısı". Bu sayı satın alma **sırasında ve sonrasında** kaydedildiği için hedefin bir yansımasıdır: satın alanlar ortalama 3, almayanlar 0,4 kez ziyaret etmiş. Tahmin anında (deneme süresinin başında) bu bilgi henüz yoktur.

AutoGluon bu sütunla test AUC'sini 0,7882'den 0,9585'e, log loss'u 0,4348'ten 0,1970'e taşıdı; yani tavanı (0,7999) çok aşan, gerçekte imkânsız bir sonuç verdi. Araç bir uyarı vermedi. Ama izi bıraktı: permütasyon önemine göre bu tek sütunun önemi 0,6957'ydi, ikinci sıradaki ders sayısınınki 0,0194. Bir sütun diğerlerinin 35 katı önemliyse, ilk şüphelenilecek şey sızıntıdır.

*Ne yapmalı?* Her özelliğin tahmin anında gerçekten bilinip bilinmediğini AutoML'e vermeden önce kontrol etmek ([sızıntı](#leakage)); AutoML'in sonucunda en önemli birkaç özelliğe bakmak; skor tavana göre fazla iyiyse (ya da önceki çalışmalardan belirgin biçimde iyiyse) bunu bir başarı değil bir hata işareti saymak.

**Kısaca:** AutoML, tabloya giren her sütunu meşru sayar; sızıntıyı ancak özellik önemine ve gerçekçi olmayan skorlara bakarak biz yakalayabiliriz.

## AutoML çıktısı nasıl kontrol edilir?

AutoML bir sonuç verdiğinde, onu kullanmadan önce sorulacak sorular şunlardır.

1. **Basit bir modele göre ne kadar iyi?** Düzenlileştirilmiş bir lojistik ya da doğrusal regresyonla ve varsayılan ayarlı bir boosting modeliyle karşılaştırın. Kazanç küçükse basit model genellikle daha iyi bir seçimdir.
2. **Skor nereden geliyor?** Liderlik tablosundaki skor seçimde kullanılan veridir ve iyimserdir; aramaya hiç karışmamış bir test kümesinde ölçün.
3. **Doğrulama düzeni doğru mu?** Zaman serisinde ya da aynı müşterinin birden çok satırı olan veride, aracın zaman ya da grup yapısına göre bölme seçeneğini kullanın (H2O'da `fold_column`, AutoGluon'da `groups`, FLAML'da `split_type="time"` ya da `"group"`).
4. **Sızıntı var mı?** En önemli özelliklere bakın; tek bir özellik baskınsa ya da skor gerçekçi değilse inceleyin.
5. **Olasılıklar kalibre mi?** Kararlar olasılıklara dayanıyorsa [kalibrasyon](#kalibrasyon) eğrisine bakın; stacking toplulukları bazen aşırı emin olur.
6. **Canlıda çalışabilir mi?** Modelin boyutu, tahmin süresi ve bağımlılıkları (H2O için Java) canlı ortama uygun mu? AutoGluon'da `refit_full` ve `distill`, H2O'da tek modelli liderler bu konuda yardımcı olur.
7. **Açıklanabilir mi?** Molnar'ın vurguladığı gibi, modelden bağımsız yorumlama yöntemleri ([permütasyon önemi, PDP ve ICE](#feature-importance), [SHAP](#shap-lime)) AutoML'in ürettiği her modele uygulanabilir; topluluğun ne öğrendiğine bakmadan onu kullanmamak gerekir.

**Kısaca:** AutoML'in sonucu, basit bir modelle karşılaştırılmadan, dokunulmamış bir test kümesinde ölçülmeden, sızıntı ve kalibrasyon açısından kontrol edilmeden ve canlı ortamın kısıtlarına göre değerlendirilmeden kullanılmamalıdır.

## Python ile

Önce deneydeki veriyi üreten fonksiyon ve ortak hazırlık. Kod, her kullanıcının gerçek olasılığını da döndürür; böylece her modeli tavanla karşılaştırabiliriz.

```python
import time, numpy as np, pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score, log_loss

def make(n=20000, seed=0):
    """Online kurs platformu: deneme kullanıcısı 14 gün içinde ücretli plana geçecek mi?"""
    r = np.random.default_rng(seed)
    country = r.choice(["TR", "DE", "US", "GB", "IN", "BR", "FR", "NL"], n, p=[.30, .12, .15, .08, .15, .08, .07, .05])
    device = r.choice(["mobile", "desktop", "tablet"], n, p=[.55, .38, .07])
    source = r.choice(["organic", "ads", "referral", "email"], n, p=[.40, .30, .15, .15])
    course = r.choice([f"c{i:02d}" for i in range(60)], n)                 # 60 kurs kategorisi
    lessons = r.poisson(np.where(device == "desktop", 6, 4)).astype(float)
    minutes = np.round(r.gamma(2.0, 12.0, n) * (1 + 0.15 * lessons), 1)
    quiz = np.clip(r.normal(65, 15, n), 0, 100)
    age = np.clip(r.normal(31, 9, n), 16, 70).round()
    days_active = np.minimum(14, r.poisson(1 + 0.6 * lessons))
    course_eff = dict(zip([f"c{i:02d}" for i in range(60)], r.normal(0, 0.5, 60)))
    logit = (-4.4 + 0.28 * np.log1p(minutes) * np.sqrt(lessons) + 0.02 * (quiz - 65)
             + 0.25 * days_active - 0.012 * days_active ** 2
             + np.select([country == "US", country == "DE", country == "IN"], [0.5, 0.35, -0.6], 0)
             + np.select([source == "referral", source == "ads"], [0.6, -0.3], 0)
             + 0.4 * ((device == "desktop") & (lessons > 5))
             - 0.0006 * (age - 38) ** 2 + np.vectorize(course_eff.get)(course))
    p = 1 / (1 + np.exp(-logit))
    y = r.binomial(1, p)
    df = pd.DataFrame(dict(country=country, device=device, source=source, course=course, lessons=lessons,
                           minutes=minutes, quiz=quiz.round(1), age=age, days_active=days_active))
    df.loc[r.random(n) < 0.20, "quiz"] = np.nan                             # %20 quiz'e hiç girmedi
    df.loc[r.random(n) < 0.10, "age"] = np.nan                              # %10 yaşını boş bıraktı
    df["bought"] = y
    return df, p

df, p_true = make()
train, test = train_test_split(df, test_size=0.25, random_state=0, stratify=df.bought)
cat = ["country", "device", "source", "course"]
def report(name, p, sec):
    print(f"{name:28s} AUC {roc_auc_score(test.bought, p):.4f}  log loss {log_loss(test.bought, p):.4f}  time {sec:6.1f} s")
report("oracle (true probabilities)", p_true[test.index], 0)
```

**FLAML.** Kategorik sütunlar pandas `category` tipine çevrilir; FLAML bunları kullandığı model türüne göre kendisi işler.

```python
from flaml import AutoML
X, Xt = train.drop(columns="bought"), test.drop(columns="bought")
X[cat], Xt[cat] = X[cat].astype("category"), Xt[cat].astype("category")
automl = AutoML()
t = time.perf_counter()
automl.fit(X, train.bought, task="classification", metric="log_loss", time_budget=60, seed=0, verbose=0)
report("FLAML (60 s)", automl.predict_proba(Xt)[:, 1], time.perf_counter() - t)
print("best learner:", automl.best_estimator, "| val log loss", round(automl.best_loss, 4))
print("best loss per learner:", {k: round(v, 4) for k, v in automl.best_loss_per_estimator.items()})
```

**H2O AutoML.** H2O kendi Java sunucusunu başlatır ve veriyi kendi tablo biçimine (`H2OFrame`) çevirir. Hedef sütun `asfactor()` ile kategoriye çevrilmezse H2O problemi regresyon sanar.

```python
import h2o                                    # bu sayfada 3.46.0.12 (Apache 2.0) kullanıldı
from h2o.automl import H2OAutoML
h2o.init(nthreads=-1, max_mem_size="4G")
tr, te = h2o.H2OFrame(train), h2o.H2OFrame(test)
for f in (tr, te):
    f["bought"] = f["bought"].asfactor()      # sınıflandırma için şart
    for c in cat:
        f[c] = f[c].asfactor()
t = time.perf_counter()
aml = H2OAutoML(max_runtime_secs=60, seed=1, sort_metric="logloss", nfolds=5)
aml.train(x=[c for c in train.columns if c != "bought"], y="bought", training_frame=tr)
report("H2O AutoML (60 s)", aml.leader.predict(te).as_data_frame()["p1"].values, time.perf_counter() - t)
lb = aml.leaderboard.as_data_frame()
print("models trained:", len(lb), "| by type:", lb.model_id.str.split("_").str[0].value_counts().to_dict())
print(lb[["model_id", "logloss", "auc"]].head(6).to_string(index=False))
h2o.cluster().shutdown()
```

**AutoGluon.** Ham pandas tablosunu olduğu gibi alır; türleri kendisi tanır.

```python
from autogluon.tabular import TabularPredictor
for preset, limit in [("medium_quality", 60), ("best_quality", 120)]:
    t = time.perf_counter()
    pred = TabularPredictor(label="bought", eval_metric="log_loss", path=f"ag_{preset}", verbosity=0).fit(
        train, presets=preset, time_limit=limit)
    report(f"AutoGluon {preset} ({limit} s)", pred.predict_proba(test.drop(columns="bought"))[1].values,
           time.perf_counter() - t)
    lb = pred.leaderboard(test, silent=True)  # score_test: testte; score_val: seçimde kullanılan doğrulamada
    print(lb[["model", "score_test", "score_val", "stack_level"]].head(5).round(4).to_string(index=False))
```

Çıktının önemli satırları (liderlik tabloları kısaltıldı, H2O model adlarının sonundaki tarih kısmı silindi):

```
oracle (true probabilities)  AUC 0.7999  log loss 0.4260  time    0.0 s
FLAML (60 s)                 AUC 0.7875  log loss 0.4356  time   62.8 s
best learner: catboost | val log loss 0.4369
best loss per learner: {'lgbm': 0.4517, 'rf': 0.4641, 'xgboost': 0.4401, 'extra_tree': 0.4637,
                        'xgb_limitdepth': 0.4453, 'sgd': 0.4828, 'catboost': 0.4369, 'lrl1': 0.4847}
H2O AutoML (60 s)            AUC 0.7902  log loss 0.4335  time   62.1 s
models trained: 26 | by type: {'GBM': 10, 'XGBoost': 7, 'StackedEnsemble': 5, 'GLM': 1,
                               'DeepLearning': 1, 'XRT': 1, 'DRF': 1}
                     model_id  logloss      auc
   StackedEnsemble_AllModels_2  0.433146 0.790141
   StackedEnsemble_AllModels_1  0.433283 0.789822
StackedEnsemble_BestOfFamily_3  0.433768 0.789477
StackedEnsemble_BestOfFamily_1  0.433929 0.788924
StackedEnsemble_BestOfFamily_2  0.434001 0.788798
                        GLM_1  0.434447 0.788599
AutoGluon medium_quality (60 s) AUC 0.7882  log loss 0.4348  time   10.2 s
              model  score_test  score_val  stack_level
WeightedEnsemble_L2     -0.4348    -0.4342            2
           CatBoost     -0.4353    -0.4349            1
         LightGBMXT     -0.4365    -0.4401            1
           LightGBM     -0.4410    -0.4426            1
            XGBoost     -0.4437    -0.4400            1
AutoGluon best_quality (120 s) AUC 0.7897  log loss 0.4335  time  122.1 s
               model  score_test  score_val  stack_level
 WeightedEnsemble_L2     -0.4334    -0.4346            2
 WeightedEnsemble_L3     -0.4335    -0.4344            3
   LightGBMXT_BAG_L1     -0.4341    -0.4374            1
CatBoost_r177_BAG_L1     -0.4342    -0.4366            1
     CatBoost_BAG_L2     -0.4343    -0.4360            2
```

Çıktıda dikkat edilecek noktalar şunlardır. AutoGluon sinir ağı modellerini (NeuralNetFastAI ve NeuralNetTorch) atladığını yazdı, çünkü bu ortamda PyTorch kurulu değildi; yani topluluk sadece ağaç modellerinden oluştu. AutoGluon skorları "büyük olan iyidir" kuralına uydurmak için log loss'u eksi işaretle yazar; −0,4334, 0,4334 log loss demektir. `score_val` seçimde kullanılan doğrulama skoru, `score_test` aramaya karışmamış test skorudur; ikisinin sıralaması her zaman aynı değildir. H2O'nun liderlik tablosundaki skorlar 5 katlı çapraz doğrulamanın out-of-fold skorlarıdır, test skoru değildir. FLAML'ın L1 cezalı lojistik modeli (0,4847), bizim one-hot kodlamalı ve ölçeklemeli lojistik regresyonumuzdan (0,4358) çok daha kötü kaldı: aynı model türü, ön işlemeye göre çok farklı sonuç verebilir.

## Sık görülen sorunlar ve nasıl çözülür?

**Sızıntılı sütunlar.** AutoML, hedefin yansıması olan bir sütunu en güçlü özellik olarak kullanır; deneyde AUC 0,79'dan 0,96'ya çıktı. *Çözüm:* özellikleri tahmin anına göre kontrol etmek, AutoML sonrası özellik önemine bakmak, gerçekçi olmayan skorları hata işareti saymak.

**Yanlış doğrulama düzeni.** Varsayılan rastgele bölme, zaman serisinde geleceği, gruplu veride aynı müşteriyi iki tarafa koyar. *Çözüm:* H2O'da `fold_column` ile kendi katlarını vermek, AutoGluon'da `groups` parametresi ya da zamana göre ayrılmış bir `tuning_data`, FLAML'da `split_type="time"` ya da `"group"`.

**İyimser liderlik tablosu.** Çok sayıda model arasından seçilen birincinin skoru şişer (simülasyonda 1 ile 3 puan). *Çözüm:* aramaya hiç karışmamış bir test kümesi; araçlar arasındaki küçük farkları anlamlı saymamak.

**Ağır ve yavaş topluluklar.** `best_quality` gibi ayarlar onlarca bagging kopyası ve birkaç stacking katmanı üretir; tahmin süresi ve bellek kullanımı canlı için fazla olabilir. *Çözüm:* AutoGluon'da `refit_full()` ile bagging kopyalarını tek modele indirmek ya da `distill()` ile topluluğu küçük bir modele öğretmek; H2O'da en iyi tek modeli seçmek; FLAML'ın tek model döndüren varsayılanını kullanmak.

**Tekrarlanamayan sonuçlar.** Zamana bağlı bütçe, makinenin o anki hızına göre farklı sayıda model eğitir; H2O üç çalıştırmada biraz farklı sonuçlar verdi. *Çözüm:* tohum vermek, zaman yerine model sayısıyla sınırlamak (H2O'da `max_models`), kütüphane sürümlerini sabitlemek ve eğitilen modeli kaydedip canlıya o dosyayı taşımak.

**Bağımlılık ve lisans sorunları.** H2O bir Java sunucusu gerektirir ve en yeni PyPI sürümü denediğimde lisans istedi; AutoGluon kurulurken bazı kütüphanelerin sürümlerini değiştirebilir (bu sayfayı hazırlarken scikit-learn'ü 1.10'dan 1.9.1'e indirdi). *Çözüm:* AutoML'i ayrı bir sanal ortamda kurmak, sürümleri sabitlemek ve kullanılan sürümün lisans koşullarını okumak.

**Yanlış metrik.** Araç ne söylenirse onu en iyi yapar; dengesiz veride doğruluğu, olasılıkların önemli olduğu yerde AUC'yi en iyi yapmak yanlış modeli seçtirebilir. *Çözüm:* metriği iş kararına göre seçmek (olasılıklar için log loss, sıralama için AUC ya da PR-AUC) ve karar eşiğini ayrıca ayarlamak ([maliyete duyarlı öğrenme](#cost-sensitive)).

**Kısaca:** AutoML'in sık sorunları sızıntı, yanlış doğrulama, iyimser skorlar, ağır topluluklar, tekrarlanamazlık, bağımlılıklar ve yanlış metriktir; özellik kontrolü, doğru bölme, dokunulmamış test kümesi, topluluğu küçültme, sabit sürümler ve iş kararına uygun metrik bunları çözer.

## Kendini sına

<details><summary>1. AutoML'e bir churn tablosu verildi ve test AUC'si 0,99 çıktı; önceki çalışmalarda en iyi model 0,78'di. İlk ne yapılmalı?</summary>

Sızıntıdan şüphelenmek: AutoML'in özellik önemine bakıp baskın bir sütun olup olmadığını ve o sütunun tahmin anında gerçekten bilinip bilinmediğini kontrol etmek. Gerçekçi olmayan bir sıçrama başarı değil, hata işaretidir.
</details>

<details><summary>2. FLAML neden aramaya küçük ve az ağaçlı modellerle başlar?</summary>

Çünkü bunlar ucuzdur: birkaç saniyede birçok ayar denenebilir ve hangi bölgenin umut verici olduğu hızlıca öğrenilir. Pahalı (büyük, çok ağaçlı) ayarlara ancak ucuz ayarlar iyi sonuç verdikçe geçilir; böylece kısa bütçede bile zaman boşa harcanmaz.
</details>

<details><summary>3. Açgözlü topluluk seçiminde torba {A, B, A, C, A} oldu. Modellerin ağırlıkları nedir?</summary>

5 elemanın 3'ü A, 1'i B, 1'i C: ağırlıklar A 0,6, B 0,2, C 0,2.
</details>

<details><summary>4. H2O liderlik tablosundaki birinci modelin log loss'u 0,433. Bu sayı modelin yeni verideki log loss'u olarak raporlanabilir mi?</summary>

Hayır. Bu skor out-of-fold çapraz doğrulama skorudur ve 26 model arasından en iyisi seçilirken kullanılmıştır; iyimserdir. Raporlanacak sayı aramaya hiç karışmamış bir test kümesindeki skordur.
</details>

<details><summary>5. Bir aylık satış tahmini için AutoGluon'a veri verilecek. Varsayılan ayarlarla ne yanlış gidebilir, nasıl düzeltilir?</summary>

AutoGluon varsayılan olarak satırları rastgele böler; modeller gelecekteki ayların bilgisiyle geçmişi tahmin eder ve doğrulama skoru iyimser olur. Zamana göre ayrılmış bir doğrulama kümesi (`tuning_data`) vermek, gecikmeli özellikleri sadece geçmişten hesaplamak ve sonucu bir [zaman serisi backtest'iyle](#ts-backtest) ölçmek gerekir.
</details>

<details><summary>6. Deneyde lojistik regresyon, AutoML araçlarına çok yakın sonuç verdi. Hangisi canlıya alınmalı?</summary>

Tek bir doğru cevap yoktur, ama fark 0,002 log loss düzeyindeyse (şans payıyla aynı büyüklükte) lojistik regresyon genellikle daha iyi bir seçimdir: hızlıdır, küçüktür, yorumlanabilir, bakımı kolaydır ve bağımlılığı azdır. AutoML'in sonucu, daha karmaşık bir modelin bu veride neredeyse hiçbir şey kazandırmadığını göstermiş olur.
</details>

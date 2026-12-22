## Bu konu neden var?

Bir modeli eğittiğin veriyle değerlendirirsen, model o veriyi kısmen ezberlediği için skor **iyimser** çıkar ([Bias-varyans](#bias-varyans)). Gerçek performansı tahmin etmenin tek yolu, modelin **hiç görmediği** veride ölçmektir. Ama veri sınırlı: ne kadarını eğitime, ne kadarını ölçmeye ayırmalı? Ayırdığın parça şanslı ya da şanssız çıkarsa ne olacak? Hiperparametreleri seçerken aynı veriye tekrar tekrar bakmak skoru nasıl bozar?

Bu sayfa bu soruların cevabı: veriyi **train / dev (validation) / test** olarak bölmek ve **cross-validation** ile sınırlı veriden güvenilir bir tahmin çıkarmak.

> **Gerçek hayatta:** bir hastane, röntgenlerden zatürre teşhis eden bir model geliştiriyor. Aynı hastanın farklı günlerde çekilmiş birden çok röntgeni var. Görüntüler rastgele bölününce bir hastanın bir röntgeni eğitimde, diğeri testte oluyor; model hastaya özgü detayları (kemik yapısı, cihaz izleri) tanıyıp yüksek skor alıyor. Yeni bir hastanede ise performans çöküyor. Doğru bölme **hasta bazında** olmalıydı: Group K-Fold.

## Train, dev ve test

- **Train:** modeli eğit. **Validasyon:** modeli ve hiperparametreyi seç. **Test:** en sonda bir kez ölç.

Neden üç parça? Validation setinde 50 farklı ayar denediğinde, en iyi görünen ayarın validation skoru biraz da şanstan gelir; validation seti artık "görülmüş" veridir ([Öğrenme teorisi](#ogrenme-teorisi)). Test seti bu seçim sürecine hiç katılmadığı için dürüst bir son ölçüm verir. Teste bakıp bir şeyi değiştirirsen, test de validation'a dönüşür.

**Ne kadar büyük?**
- Küçük veri (binlerce satır): klasik 60 / 20 / 20 ya da test için ayırıp geri kalanında cross-validation.
- Büyük veri (milyonlarca satır): 98 / 1 / 1 yeterli. 1 milyon satırın %1'i 10.000 satır; %80 doğrulukta bir modelin skoru bu büyüklükte $\pm 1{,}96\sqrt{0{,}8 \cdot 0{,}2 / 10.000} = \pm 0{,}8$ puan hassasiyetle ölçülür.

**Dev ve test aynı dağılımdan gelmeli, ve bu dağılım gerçekte karşılaşacağın veri olmalı.** Bir uygulama için kedi tanıyan model geliştiriyorsun: eğitim verisi internetten toplanmış 200.000 profesyonel fotoğraf, ama kullanıcılar telefonla bulanık, kötü ışıklı fotoğraf çekecek. Dev ve test setini **kullanıcı fotoğraflarından** oluştur (eğitim seti farklı olabilir). Aksi hâlde güzel fotoğraflarda optimize edip gerçekte başarısız olursun. Eğitim ve dev dağılımı farklıysa aradaki farkı ölçmek için eğitim dağılımından küçük bir "train-dev" seti ayır ([Hata analizi](#hata-analizi)).

## K-fold cross-validation

![K-fold](gorseller/08_kfold.png)

Veriyi $k$ eşit parçaya böl. Her turda bir parçayı validation, kalan $k - 1$ parçayı eğitim için kullan; $k$ turun skorlarının ortalamasını al. Her örnek tam bir kez validation'da kullanılır, böylece bütün veri hem eğitime hem ölçüme katkı verir.

- $k$ genelde 5 veya 10'dur. $k$ büyürse bias azalır, maliyet artar.

**Çözümlü örnek:** 5-fold, fold doğrulukları 0,80; 0,85; 0,78; 0,90; 0,82.

- Ortalama: $4{,}15 / 5 = $ **0,830**.
- Standart sapma (fold'lar arası): sapmalar −0,03; 0,02; −0,05; 0,07; −0,01, kareleri toplamı 0,0088, $\sqrt{0{,}0088 / 4} = $ **0,047**.
- Ortalamanın standart hatası, kabaca $0{,}047 / \sqrt 5 = $ **0,021**. Rapor: "5-fold CV doğruluğu %83 ± 2". (Fold'lar aynı veriyi paylaştığı için bu standart hata biraz iyimserdir.)

**Neden tek bölme yerine?** Tek bir %80/%20 bölmede skor sadece %20'lik parçadan gelir ve bölmenin şansına bağlıdır. 200 satırlık bir veride tek bölmenin skoru şans eseri ±12 puan oynayabilir; 5-fold ortalaması ±5,5 puan. Simülasyonun alt kısmı bunu gösteriyor.

**Hangi k?** Küçük $k$ (ör. 3): her modelin eğitim seti daha küçük, skor biraz kötümser (yüksek bias). Büyük $k$ (ör. LOOCV, $k = n$): eğitim setleri neredeyse tüm veri, ama fold'lar birbirine çok benzediği için tahminin varyansı yüksek olabilir ve maliyet $n$ kat. 5 ve 10 pratikte iyi denge.

<!-- sim -->

## Hangi bölme stratejisi?

| Yöntem | Ne zaman |
|---|---|
| K-Fold | Genel amaç |
| Stratified | Dengesiz sınıf |
| Group | Aynı müşterinin birden çok satırı varsa |
| TimeSeriesSplit | Zaman sırası önemliyse, gelecekle geçmişi tahmin etme |
| Repeated | Skorun kararlılığını ölçmek için |
| LOOCV | Çok küçük veri |
| Nested | Hem ayar hem yansız performans tahmini |
| Tek ayırma | Milyonlarca satır |

- **Stratified:** 100 satırda %5 pozitif (5 tane) ve $k = 5$: rastgele bölmede bir fold'a hiç pozitif düşmeyebilir ve o fold'da recall ya da AUC hesaplanamaz. Stratified her fold'a 1 pozitif koyar. Sınıflandırmada varsayılan olmalı ([Dengesiz veri](#dengesiz-veri)).
- **Group:** aynı müşteri, hasta, cihaz ya da oturumun satırları aynı fold'da kalır. Yoksa model "bu kişiyi tanıyorum" diye kopya çeker ([Leakage](#leakage): orada random CV %83, group CV %55 vermişti; gerçek performans %56).
- **TimeSeriesSplit:** 12 aylık veri, 3 bölme: aylar 1-6 ile eğit, 7-8'i tahmin et; 1-8 ile eğit, 9-10'u tahmin et; 1-10 ile eğit, 11-12'yi tahmin et. Gelecek asla eğitime girmez ([Zaman serisi backtest](#ts-backtest)).
- **Repeated K-Fold:** K-fold'u farklı karıştırmalarla birkaç kez tekrarlar; özellikle küçük veride tahminin bölmeye bağlı oynaklığını azaltır.

### LOOCV, leave-one-group-out ve leave-p-out

**Leave-one-out (LOOCV)** her turda tek bir gözlemi dışarıda bırakır. 20 gözlemde 20 model eğitilir. MSE ya da MAE gibi hatalar için sorun yoktur: her turda tek bir hata çıkar, 20 hatanın ortalaması alınır.

Ama sınıflandırma metrikleri tek gözlemde hesaplanamaz. Tek gözlemlik bir fold'da doğruluk ya 0 ya 1'dir. Model o gözleme "negatif" dediyse hiç pozitif tahmin yoktur ve precision tanımsızdır. ROC-AUC için en az bir pozitif ve bir negatif gerekir.

- **Çöz:** fold başına metrik hesaplama. Bütün turların tahminlerini topla (out-of-fold tahminler, scikit-learn'de `cross_val_predict`), sonra precision, recall ya da AUC'yi bu 20 tahminin hepsi üzerinde bir kez hesapla.

**Leave-one-group-out**, her turda bir grubun tamamını dışarıda bırakır. 8 hastaneden gelen veride 8 tur yapılır: her turda bir hastanenin bütün hastaları test, kalan 7 hastane eğitim olur. Soru "model hiç görmediği bir hastanede ne kadar iyi?" ise doğru bölme budur.

**Leave-p-out**, $p$ gözlemden oluşan **bütün** olası test kümelerini dener. Sayıları hızla patlar: 20 gözlemde $p = 2$ için $\binom{20}{2} = 190$, $p = 5$ için 15.504 model gerekir; 100 gözlemde $p = 5$ için yaklaşık 75 milyon model. Bu yüzden yalnızca çok küçük verilerde kullanılır; pratikte yerine repeated k-fold tercih edilir.

## Nested cross-validation

Hiperparametreleri CV ile seçip **aynı** CV skorunu rapor edersen, skor iyimserdir: en iyi ayarı o fold'lara bakarak seçtin. **Nested CV** iki döngü kullanır:

- **İç döngü:** her dış eğitim parçasının içinde CV yapıp en iyi hiperparametreyi seçer.
- **Dış döngü:** seçilen ayarla eğitilen modeli, iç döngünün hiç görmediği dış validation parçasında ölçer.

Maliyet: 5 dış × 3 iç fold × 20 hiperparametre kombinasyonu = 300 eğitim (+ 5 yeniden eğitim). Pahalı, ama küçük veride hem ayar yapıp hem dürüst bir performans tahmini istiyorsan doğru yol bu. Büyük veride ayrı bir test seti tutmak daha pratik.

**Her dış turda farklı hiperparametre seçilmesi normaldir.** 5 dış turda iç döngü örneğin `max_depth` için 4, 6, 4, 5, 4 seçebilir. Bu bir hata değildir: nested CV tek bir sabit modeli değil, **"ayar yap ve eğit" sürecinin tamamını** ölçer. Raporladığın skor, bu süreci yeni veride uygularsan ne bekleyeceğinin tahminidir.

- **Son model nasıl kurulur?** İç döngüdeki ayar aramasını bütün eğitim verisinde bir kez daha çalıştır, seçilen ayarla son modeli eğit.
- **Uyarı işareti:** seçilen değerler turdan tura çok farklıysa (2, 15, 4, 30 gibi) ve skorlar da çok oynuyorsa, ya veri az ya da sonuç bu hiperparametreye pek duyarlı değildir. İkinci durumda en basit (küçük) değeri seçmek mantıklıdır.

## Pratik kurallar

1. **Ön işleme fold'un içinde:** ölçekleme, eksik değer doldurma, target encoding, özellik seçimi her fold'da sadece o fold'un eğitim parçasıyla fit edilmeli. En kolay yolu `Pipeline` ([Leakage](#leakage), [Özellik seçimi](#ozellik-secimi)).
2. **CV model seçmek içindir, son model için değil:** en iyi ayarı bulduktan sonra modeli **bütün** eğitim verisiyle yeniden eğit.
3. **Modelleri aynı fold'larda karşılaştır:** iki modeli aynı bölmelerle değerlendirip fold başına farka bak; tek tek ortalamalardan daha güvenilir.
4. **Fold'lar arası farkı raporla:** "%83 ± 2" tek bir "%83"ten çok daha bilgilendirici.
5. **Test setine bir kez bak.**

## Python

```python
import numpy as np
from sklearn.model_selection import (KFold, StratifiedKFold, GroupKFold, TimeSeriesSplit,
                                     StratifiedGroupKFold, cross_val_score, GridSearchCV, train_test_split)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.datasets import make_classification

X, y = make_classification(n_samples=1000, weights=[0.9], random_state=0)
groups = np.repeat(np.arange(250), 4)                       # her müşterinin 4 satırı

# Önce test setini ayır, sonra dokunma
X_tr, X_te, y_tr, y_te, g_tr, g_te = train_test_split(X, y, groups, test_size=0.2, stratify=y, random_state=0)

model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))   # ön işleme fold'un içinde
for cv in [StratifiedKFold(5, shuffle=True, random_state=0), StratifiedGroupKFold(5)]:
    s = cross_val_score(model, X_tr, y_tr, cv=cv, groups=g_tr, scoring='roc_auc')
    print(type(cv).__name__, s.mean().round(3), '±', s.std().round(3))

# Nested CV: iç döngü ayar seçer, dış döngü ölçer
inner = GridSearchCV(model, {'logisticregression__C': [0.01, 0.1, 1, 10]}, cv=3, scoring='roc_auc')
outer = cross_val_score(inner, X_tr, y_tr, cv=StratifiedKFold(5, shuffle=True, random_state=1), scoring='roc_auc')
outer.mean()

# Son model: bütün eğitim verisiyle, en sonda bir kez test
final = inner.fit(X_tr, y_tr).best_estimator_
final.score(X_te, y_te)

# Zaman serisi
for tr_idx, va_idx in TimeSeriesSplit(n_splits=3, test_size=2).split(np.arange(12)):
    print(tr_idx + 1, va_idx + 1)
```

## Sık yapılan hatalar

- **Ölçeklemeyi ya da özellik seçimini CV'den önce bütün veriye uygulamak:** validation bilgisi eğitime sızar.
- **Aynı kişinin satırlarını farklı fold'lara dağıtmak:** skor şişer, canlıda çöker.
- **Zaman serisinde karıştırarak (shuffle) bölmek:** model geleceği görür.
- **Hiperparametre ayarlanan CV skorunu son performans diye raporlamak:** nested CV ya da ayrı test seti kullan.
- **Test setine bakıp modeli değiştirmek:** test artık test değil.
- **Dev ve test setini gerçek kullanımdan farklı bir dağılımdan seçmek:** yanlış hedefe optimize edersin.

## Kendini test et

<details><summary><b>1. 10-fold CV'de fold skorlarının ortalaması 0,76, standart sapması 0,06. Ortalamanın yaklaşık standart hatası nedir?</b></summary>

$0{,}06 / \sqrt{10} \approx$ **0,019**. Rapor: yaklaşık %76 ± 2 (fold'lar aynı veriyi paylaştığı için bu biraz iyimser bir hata payıdır).
</details>

<details><summary><b>2. Bir e-ticaret sitesinde kullanıcı başına birden çok oturum var ve "bu oturum satın almayla biter mi?" modeli kuruluyor. Hangi CV?</b></summary>

**Group K-Fold** (kullanıcıya göre), sınıflar dengesizse **StratifiedGroupKFold**. Oturumlar zamana yayılıyorsa ve model geleceği tahmin edecekse, zamana göre bölmek (önce eski kullanıcı-dönemleriyle eğitip sonrakilerle ölçmek) daha gerçekçidir.
</details>

<details><summary><b>3. 2 milyon satırlık veride 10-fold CV yerine ne yaparsın?</b></summary>

Tek bir train / dev / test bölmesi (ör. 98 / 1 / 1) yeterli: dev ve test setlerinin her biri 20.000 satır, skor bu büyüklükte çok kararlı ölçülür. 10-fold CV 10 kat eğitim maliyeti getirir ve neredeyse hiç ek bilgi vermez.
</details>

<details><summary><b>4. 5 dış fold, 4 iç fold ve 30 hiperparametre kombinasyonuyla nested CV kaç model eğitir?</b></summary>

$5 \times 4 \times 30 = $ **600** model, artı her dış fold için en iyi ayarla 1 yeniden eğitim: 605.
</details>

<details><summary><b>5. CV ile en iyi ayar C = 1 bulundu. Son modeli nasıl eğitirsin?</b></summary>

C = 1 ile **bütün eğitim verisinde** (CV'de kullanılan bütün fold'lar birlikte) yeniden eğit; fold modellerinden birini seçme. Sonra ayrılmış test setinde bir kez ölç.
</details>

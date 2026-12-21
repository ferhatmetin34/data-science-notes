## Bu konu neden var?

1906'da İngiltere'de bir köy fuarında, ziyaretçilerden bir öküzün kesildikten sonraki ağırlığını tahmin etmeleri istendi. Yaklaşık 800 kişi tahmin yaptı; aralarında kasaplar da vardı, hayatında öküz görmemiş şehirliler de. İstatistikçi Francis Galton tahminleri incelediğinde, tek tek tahminlerin çoğunun epey yanlış olduğunu ama **ortalamalarının** gerçek ağırlığa yüzde birden daha yakın olduğunu gördü. Her kişinin hatası farklı yöndeydi; biri fazla, biri az tahmin etmişti ve hatalar ortalamada birbirini götürmüştü. Buna kalabalığın bilgeliği denir.

**Ensemble** (topluluk) yöntemleri bu fikri modellere uygular: birçok modeli eğitip tahminlerini birleştirir. Bu sayfadaki **bagging** ve onun en ünlü uygulaması **random forest**, özellikle [karar ağaçlarının](#karar-agaci) en büyük zaafını giderir. Tek bir derin ağaç çok **kararsızdır**: eğitim verisindeki birkaç gözlemi değiştirmek bile ağacın şeklini ve tahminlerini değiştirir. Yani yüksek varyanslı bir modeldir. Farklı veri örneklemleriyle eğitilmiş yüzlerce ağacın ortalamasını almak, tek tek ağaçların rastgele hatalarını büyük ölçüde götürür ve çok daha kararlı, isabetli bir model ortaya çıkarır.

> **Gerçek hayatta:** random forest, tablo verisinde neredeyse hiç ayar yapmadan iyi çalışan en güvenilir başlangıç modellerinden biridir. Bir hastane, yoğun bakım yatağı ihtiyacını tahmin etmek için birkaç düzine özellikle (mevsim, haftanın günü, son haftalardaki başvurular, salgın göstergeleri) bir random forest kurar; özellikleri ölçeklemeye, etkileşimleri elle tanımlamaya gerek kalmadan makul bir model elde eder ve daha karmaşık modelleri bu temel çizgiyle karşılaştırır.

**Kısaca:** bagging, aynı türden birçok modeli verinin farklı örneklemleriyle eğitip tahminlerinin ortalamasını alır; tek tek modellerin rastgele hataları birbirini götürdüğü için sonuç çok daha kararlıdır.

## Ortalama almanın gücü ve sınırı

Ortalama almanın neden işe yaradığını bir sayıyla görelim. Bir hedefi tahmin eden üç model düşünelim; her birinin hata varyansı $\sigma^2 = 9$ olsun (tipik hata 3 birim). Hatalar birbirinden **tamamen bağımsızsa**, üç tahminin ortalamasının varyansı $9 / 3 = 3$'e düşer. Ama modeller aynı veriden öğrendikleri için hataları genellikle birbirine benzer; bir model bir yerde fazla tahmin ediyorsa diğerleri de oraya doğru eğilimlidir. Bu benzerliği **korelasyon** $\rho$ ile ölçeriz ve ortalamanın varyansı şu olur:

$$Var(\bar{T}) = \rho\sigma^2+\frac{1-\rho}{B}\sigma^2$$

**Terimler:**
- $\bar T$: $B$ modelin (burada ağaçların) tahminlerinin ortalaması.
- $\sigma^2$: tek bir modelin tahmin varyansı; tek bir ağacın ne kadar "titrek" olduğu.
- $\rho$ (ro): iki modelin hataları arasındaki korelasyon, 0 ile 1 arası. 0 ise modeller tamamen bağımsız hatalar yapar, 1 ise hepsi aynı hatayı yapar.
- $B$: ortalaması alınan model sayısı.

Formülün iki terimi iki ayrı şey söyler. İkinci terim $B$ arttıkça sıfıra gider: model eklemek bu kısmı küçültür. Birinci terim ise $B$'den bağımsızdır: ne kadar model eklersek ekleyelim, $\rho\sigma^2$'nin altına inemeyiz. Örneğimizde $\rho = 0{,}5$ ise üç modelin ortalamasının varyansı $0{,}5 \cdot 9 + 0{,}5 \cdot 9 / 3 = 4{,}5 + 1{,}5 = 6$ olur; bağımsız durumdaki 3'ün iki katı. Sonsuz sayıda model eklesek bile varyans 4,5'in altına inmez. Demek ki iki kaldıraç var: **model eklemek** ikinci terimi, **modelleri çeşitlendirmek** (korelasyonu azaltmak) birinci terimi küçültür. Random forest'ın bütün tasarımı bu iki kaldıraç üzerine kuruludur.

Aynı fikir sınıflandırmada **çoğunluk oylaması** olarak görülür. Her biri %70 doğru karar veren ve hataları bağımsız olan 3 model düşünelim. Çoğunluğun doğru olması için en az ikisinin doğru olması gerekir; bu olasılık $0{,}7^3 + 3 \cdot 0{,}7^2 \cdot 0{,}3 = 0{,}343 + 0{,}441 = 0{,}784$'tür. 11 bağımsız modelle %92'ye, 101 modelle neredeyse %100'e çıkar. Ama bu hesap hataların bağımsız olduğu varsayımına dayanır; gerçekte modeller birbirine benzediği için kazanç bundan çok daha mütevazı olur.

**Kısaca:** birbirinden bağımsız hataların ortalaması hızla küçülür; ama modellerin hataları korelasyonluysa, ne kadar model eklenirse eklensin hata korelasyonun belirlediği bir tabanın altına inmez.

## Bootstrap: aynı veriden farklı veri setleri üretmek

Bagging için farklı hatalar yapan modellere ihtiyacımız var, ama elimizde tek bir veri seti var. Çözüm **bootstrap** örneklemidir: $n$ gözlemlik veri setinden, **yerine koyarak** yine $n$ gözlem çekeriz. Yerine koyarak çektiğimiz için bazı gözlemler birden fazla kez seçilir, bazıları hiç seçilmez. Her bootstrap örneklemi, orijinal verinin biraz farklı bir versiyonudur.

**Elle örnek.** Beş gözlemimiz olsun: A, B, C, D, E. Bir bootstrap örneklemi B, B, D, E, E olabilir: B ve E iki kez seçilmiş, A ve C hiç seçilmemiş. Bir sonraki örneklem A, C, C, D, E olabilir. Her ağaç kendi örnekleminde eğitilir; bu yüzden her ağaç verinin farklı bir "görüntüsünü" görür ve farklı yerlerde farklı hatalar yapar.

Bir gözlemin belirli bir bootstrap örnekleminde **hiç seçilmeme** olasılığı, her çekilişte seçilmeme olasılığının $n$ kez çarpımıdır:

$$P(\text{seçilmeme}) = \left(1 - \frac{1}{n}\right)^n \;\xrightarrow{\;n \to \infty\;}\; e^{-1} \approx 0{,}368$$

**Terimler:**
- $1 - \frac{1}{n}$: tek bir çekilişte belirli bir gözlemin seçilmeme olasılığı.
- $n$: veri setindeki gözlem sayısı ve aynı zamanda çekiliş sayısı.
- $e^{-1}$: $n$ büyüdükçe bu olasılığın yaklaştığı sınır, yaklaşık 0,368.

Beş gözlemde bu olasılık $0{,}8^5 = 0{,}328$'dir, 100 gözlemde 0,366, 1.000 gözlemde 0,368. Yani her ağaç verinin yaklaşık %63'ünü görür; geri kalan yaklaşık %37'lik kısım o ağaç için **out-of-bag** (OOB, torba dışı) gözlemlerdir.

**Kısaca:** bootstrap, veriden yerine koyarak aynı büyüklükte örneklemler çeker; her örneklem verinin yaklaşık %63'ünü içerir ve bu farklılık ağaçların farklı hatalar yapmasını sağlar.

## Bagging algoritması

**Bagging**, "bootstrap aggregating" (bootstrap ile birleştirme) ifadesinin kısaltmasıdır ve üç adımdan oluşur:

1. $B$ tane bootstrap örneklemi çek.
2. Her örneklemde bir model (genellikle budanmamış, derin bir karar ağacı) eğit.
3. Tahminleri birleştir: regresyonda ortalama, sınıflandırmada oylama ya da olasılıkların ortalaması.

Sınıflandırmada, ders notasyonuyla, $b$. ağacın $k$ sınıfı için verdiği olasılık $\hat p_k^{(b)}(x)$ ise topluluğun olasılığı ve tahmini şöyledir:

$$\hat p_k(x) = \frac{1}{B}\sum_{b=1}^{B} \hat p_k^{(b)}(x), \qquad \hat y(x) = \arg\max_k \hat p_k(x)$$

**Terimler:**
- $\hat p_k^{(b)}(x)$: $b$. ağacın, $x$ gözleminin düştüğü yaprakta $k$ sınıfının oranı.
- $\hat p_k(x)$: bütün ağaçların bu olasılıklarının ortalaması; topluluğun $k$ sınıfı için verdiği olasılık.
- $\arg\max_k$: olasılığı en büyük olan sınıf; topluluğun tahmini.

Neden derin ağaçlar? Bagging varyansı azaltır ama bias'ı (modelin sistematik yanlılığını) azaltmaz. Derin ağaçlar düşük bias'lı ama yüksek varyanslıdır; bagging tam olarak bu ikinci sorunu çözer. Sığ ağaçlar ise zaten kararlıdır ama kabadır; onların sorunu bias'tır ve ortalama almak bunu düzeltemez. Sığ ağaçların bias'ını azaltmak [boosting](#boosting) yöntemlerinin işidir.

| | Bagging | Boosting |
|---|---|---|
| Ağaçlar | Paralel, bağımsız | Sıralı, öncekinin hatasını düzeltir |
| Azalttığı | Varyans | Bias (ve varyans) |
| Temel öğrenici | Derin ağaç | Sığ ağaç |
| Fazla ağaç | Overfit riski düşük | Overfit olabilir, early stopping gerekir |
| Örnek | Random Forest | AdaBoost, GBM, XGBoost, LightGBM |

**Kısaca:** bagging, bootstrap örneklemleriyle derin ağaçlar eğitip tahminlerinin ortalamasını alır; derin ağaçların yüksek varyansını azaltır, ama bias'ı azaltmaz.

## Simülasyon: ağaçları üst üste koy

<!-- sim -->

**Grafik nasıl okunur?** Yatay eksen günün saati, dikey eksen saatlik taksi çağrısı sayısıdır. Gri noktalar 120 gözlemdir; kesikli siyah çizgi verinin arkasındaki gerçek ilişkidir (sabah ve akşam iki tepe). İnce mavi çizgiler, her biri farklı bir bootstrap örneklemiyle eğitilmiş derin regresyon ağaçlarıdır (en fazla 40 tanesi çizilir). Kalın kırmızı çizgi seçilen sayıdaki ağacın ortalamasıdır. Kutular, tek bir ağacın ortalama hatasını, topluluğun hatasını, ağaçların ne kadar benzer olduğunu ($\rho$, sonsuz sayıda ağaçla ulaşılan taban hatanın tek ağacın hatasına oranı olarak) ve yukarıdaki formülün tahminini gösterir.

Önce ağaç sayısını 1'e indir: tek bir derin ağaç gürültüye uyarak zikzaklar yapar. Sonra 5, 25 ve 100'e çıkar ve kırmızı çizginin nasıl düzleşip gerçek eğriye yaklaştığını izle; hata ilk birkaç ağaçta hızla düşer, 25'ten sonra ise neredeyse değişmez. Formülün tahmininin gerçekleşen hataya ne kadar yakın olduğuna dikkat et. Ardından "verinin tamamı" seçeneğine geç: bütün ağaçlar aynı veriyi gördüğü için birbirinin aynısı olur, $\rho = 1$ çıkar ve ortalama almak hiçbir şey kazandırmaz. Son olarak derinliği 2'ye indir: sığ ağaçların hatası biastan geldiği için bagging çok az işe yarar.

## Random forest: ağaçları birbirinden uzaklaştırmak

Bagging'in bir sorunu var: veride çok güçlü bir özellik varsa, bootstrap örneklemleri ne kadar farklı olursa olsun neredeyse bütün ağaçlar köke o özelliği koyar ve ilk birkaç bölmede birbirine çok benzer. Ağaçlar benzediği için hataları da korelasyonludur, yani formüldeki $\rho$ yüksektir ve ortalama almanın kazancı sınırlı kalır.

**Random forest** buna ikinci bir rastgelelik kaynağı ekler: ağaç her bölmede bütün özellikleri değil, rastgele seçilmiş bir alt kümesini değerlendirir (**random subspace**). Bu alt kümenin büyüklüğü `max_features` ayarıyla belirlenir; klasik öneri sınıflandırmada $\sqrt{p}$, regresyonda $p/3$ özelliktir ($p$, toplam özellik sayısı). Örneğin 16 özellik varsa ve her bölmede $\sqrt{16} = 4$ özellik değerlendiriliyorsa, en güçlü özellik bölmelerin yalnızca %25'inde aday listesine girer; geri kalan %75'inde ağaç başka özelliklerle bölmek zorunda kalır. Böylece ağaçlar farklı yapılar öğrenir, birbirinden "uzaklaşır" ve $\rho$ düşer.

Bu, tek tek ağaçları biraz kötüleştirir (her bölmede en iyi özelliği kullanamazlar), ama ağaçlar arasındaki korelasyonu düşürerek topluluğu genellikle iyileştirir. Kazancın ne kadar olacağı veriye bağlıdır: birbirine benzeyen çok sayıda faydalı özellik varsa random forest belirgin şekilde kazanır; tek bir özellik açık ara baskınsa ve her bölmede onu görmek önemliyse, `max_features`'ı büyük tutmak (bagging'e yaklaşmak) daha iyi olabilir. Bu yüzden `max_features`, cross-validation ile ayarlanması gereken bir hiperparametredir.

Random forest'ın özellikleri kısaca şöyledir:

- Gözlemler **bootstrap** ile, her düğümdeki aday değişkenler **random subspace** ile seçilir.
- Klasik öneri: sınıflandırmada $\sqrt{p}$, regresyonda $p/3$ değişken.
- Her ağaç verinin yaklaşık %63'ünü görür. Kalan **out-of-bag** (~%37) kısım bedava bir validasyon setidir.
- Sonuç: sınıflandırmada oylama (ya da olasılık ortalaması), regresyonda ortalama.

**Kısaca:** random forest, bagging'e her bölmede rastgele bir özellik alt kümesi seçme adımını ekler; bu, güçlü özelliklerin her ağaca hâkim olmasını engelleyerek ağaçları farklılaştırır ve topluluğun hatasını genellikle azaltır.

## OOB hatası: bedava validasyon

Her gözlem, ağaçların yaklaşık üçte birinde eğitime hiç girmemiştir. O gözlemi yalnızca onu **görmemiş** ağaçlarla tahmin edersek, cross-validation'a benzer dürüst bir tahmin elde ederiz; buna **OOB tahmini** denir. Bütün gözlemler için OOB tahminleri hesaplanıp hata ölçülürse, ayrı bir validasyon seti ayırmadan ve modeli yeniden eğitmeden bir test hatası tahmini elde edilir.

**Elle örnek.** Beş evin fiyatı (milyon TL) A: 10, B: 14, C: 18, D: 22, E: 26 olsun ve dört ağaçlık küçük bir orman kuralım. Hangi ağacın hangi evi görmediği ve o ev için ne tahmin ettiği şöyle:

| Ağaç | Görmediği evler | Bu evler için tahmini |
|---|---|---|
| 1 | C | C: 16 |
| 2 | A, E | A: 12, E: 22 |
| 3 | B, D | B: 13, D: 25 |
| 4 | D | D: 23 |

Her evin OOB tahmini, onu görmeyen ağaçların ortalamasıdır: A için 12 (yalnızca 2. ağaç), B için 13, C için 16, D için $(25 + 23)/2 = 24$, E için 22. Hatalar −2, −1, −2, +2 ve −4'tür. OOB ortalama kare hatası $(4 + 1 + 4 + 4 + 16) / 5 = 5{,}8$, kökü yaklaşık 2,4 milyon TL'dir. Bu hata, hiçbir ev için onu görmüş bir ağacın tahminini kullanmadığı için iyimser değildir.

Pratikte OOB hatası, ağaç sayısı yeterince büyükse 5 katlı cross-validation'a çok yakın sonuç verir ve modeli yalnızca bir kez eğitmek yeterli olduğu için çok daha ucuzdur. Aşağıdaki Python örneğinde OOB $R^2$ 0,589, 5 katlı cross-validation $R^2$ ise 0,584 çıkar.

**Kısaca:** OOB tahmini, her gözlemi yalnızca onu eğitimde görmemiş ağaçlarla tahmin eder; böylece ayrı bir validasyon setine gerek kalmadan dürüst bir hata tahmini verir.

## Dikkat edilecekler

**Ekstrapolasyon sorunu.** Ağaçlar eğitimde gördükleri aralığın dışına çıkamaz; random forest da ağaçların ortalaması olduğu için aynı sınıra sahiptir. Eğitimde en yüksek 20.000 TL'lik ürün gördüyse 25.000 TL'lik ürüne de en fazla 20.000 civarı tahmin eder. Zamanla artan bir trendi tahmin ederken ya da eğitim aralığının dışında kalan girdilerde buna dikkat edilmelidir.

**Özellik önemi.** Random forest'ın `feature_importances_` değeri ağaçlarda azaltılan toplam safsızlığa dayanır; çok değerli özellikleri ve korelasyonlu özellik gruplarını yanıltıcı biçimde gösterebilir. Güvenilir bir önem sıralaması için [permutation importance](#feature-importance) ya da [SHAP](#shap-lime) tercih edilmelidir.

**Ağaç sayısı.** Bagging'de ağaç eklemek overfit'e yol açmaz; yalnızca hesaplama maliyetini artırır ve belli bir noktadan sonra kazanç durur. Genellikle birkaç yüz ağaç yeterlidir. Overfit'i kontrol eden asıl ayarlar ağaçların derinliği, yaprak başına en az gözlem sayısı ve `max_features`'tır.

**Hangi sütunlar sorunlu? (adversarial validation)** Random forest'ın pratik bir kullanımı da eğitim ve test verilerinin birbirine benzeyip benzemediğini kontrol etmektir. Eğitim satırlarına 0, test satırlarına 1 etiketi verilir, iki veri birleştirilir ve bu etiketi tahmin eden bir model kurulur. AUC 0,5'e yakınsa iki veri setinin dağılımları benzerdir; model onları ayırt edemiyordur. AUC yüksekse dağılımlar farklıdır ve modelin en önemli bulduğu değişkenler kaymanın kaynağıdır. Aşağıdaki örnekte test verisindeki tek bir sütunu (x5) kaydırdık; AUC 0,73'e çıkar ve en önemli değişken açık ara x5 olur.

**Kısaca:** random forest eğitim aralığının dışına çıkamaz, kendi önem değerleri yanıltıcı olabilir, ağaç eklemek overfit yapmaz; ayrıca eğitim ve test verilerinin farkını bulmak için de kullanılabilir.

## Python ile

Aşağıdaki kod, birbirine benzeyen özellik grupları içeren bir veride tek bir ağacı, bagging'i ve farklı `max_features` değerleriyle random forest'ı karşılaştırır; ardından OOB hatasını cross-validation ile kıyaslar ve adversarial validation uygular.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.tree import DecisionTreeRegressor
from sklearn.model_selection import cross_val_score, cross_val_predict
from sklearn.metrics import roc_auc_score

rng = np.random.default_rng(0)
n, p = 1500, 16
gizli = rng.normal(size=(n, 4))                                  # 4 gizli etken
X = np.repeat(gizli, 4, axis=1) + 0.7 * rng.normal(size=(n, p))  # her etkenden 4 benzer, gürültülü ölçüm
y = 2 * gizli[:, 0] + np.sin(2 * gizli[:, 1]) + gizli[:, 2] * gizli[:, 3] + rng.normal(0, 1, n)
X = pd.DataFrame(X, columns=[f"x{j}" for j in range(p)])

# 1) Tek ağaç, bagging ve farklı max_features değerleriyle random forest
print("tek derin ağaç   CV MSE:", round(-cross_val_score(DecisionTreeRegressor(random_state=0), X, y, cv=5,
                                  scoring="neg_mean_squared_error").mean(), 2))
for mf in [1.0, 0.5, "sqrt", 0.1]:
    m = RandomForestRegressor(n_estimators=300, max_features=mf, random_state=0, n_jobs=-1)
    mse = -cross_val_score(m, X, y, cv=5, scoring="neg_mean_squared_error").mean()
    print(f"max_features={str(mf):5s} CV MSE: {mse:.2f}")

# 2) OOB tahmini, cross-validation ile karşılaştırma
rf = RandomForestRegressor(n_estimators=300, max_features="sqrt", oob_score=True,
                           random_state=0, n_jobs=-1).fit(X, y)
cv_r2 = cross_val_score(RandomForestRegressor(n_estimators=300, max_features="sqrt", random_state=0, n_jobs=-1),
                        X, y, cv=5).mean()
print("OOB R2:", round(rf.oob_score_, 3), "  5-katlı CV R2:", round(cv_r2, 3))

# 3) Adversarial validation: test verisinde x5 kaydırılmış
egitim, test = X.iloc[:1000].copy(), X.iloc[1000:].copy()
test["x5"] += 0.8
Z = pd.concat([egitim, test])
hangisi = np.r_[np.zeros(len(egitim)), np.ones(len(test))]       # 0 = eğitim, 1 = test
clf = RandomForestClassifier(n_estimators=200, random_state=0, n_jobs=-1)
olas = cross_val_predict(clf, Z, hangisi, cv=5, method="predict_proba")[:, 1]
print("adversarial AUC:", round(roc_auc_score(hangisi, olas), 3))
print(pd.Series(clf.fit(Z, hangisi).feature_importances_, index=Z.columns)
      .sort_values(ascending=False).head(3).round(3))
```

Bu veride tek bir derin ağacın cross-validation hatası 5,66'dır. Bagging (`max_features=1.0`) bunu 2,76'ya indirir; random forest `max_features="sqrt"` ile 2,65'e iner. Çok küçük bir alt küme (`0.1`) ise yeniden 2,72'ye çıkar, çünkü ağaçlar artık çoğu bölmede faydalı özellik bulamaz. Bu U biçimi, `max_features`'ın neden ayarlanması gereken bir hiperparametre olduğunu gösterir. OOB $R^2$ (0,589) ile 5 katlı cross-validation $R^2$'si (0,584) neredeyse aynıdır. Adversarial validation'da AUC 0,729 çıkar ve en önemli değişken x5'tir (0,168); ikinci sıradaki değişkenin önemi 0,071'dir.

## Kendini sına

<details><summary>1. Her birinin hata varyansı 16 olan 4 modelin hataları arasındaki korelasyon 0,25. Ortalamalarının varyansı nedir? Model sayısı sonsuza giderse ne olur?</summary>

$0{,}25 \cdot 16 + 0{,}75 \cdot 16 / 4 = 4 + 3 = 7$. Model sayısı sonsuza giderse ikinci terim sıfırlanır ve varyans $\rho\sigma^2 = 4$'e iner; bunun altına inemez.
</details>

<details><summary>2. 10 gözlemlik bir veri setinde bir gözlemin belirli bir bootstrap örnekleminde hiç seçilmeme olasılığı nedir?</summary>

$(1 - 1/10)^{10} = 0{,}9^{10} \approx 0{,}349$. Yani yaklaşık %35; büyük veri setlerinde bu oran %36,8'e yaklaşır.
</details>

<details><summary>3. Bagging'de neden sığ değil derin ağaçlar kullanılır?</summary>

Bagging varyansı azaltır, bias'ı azaltmaz. Derin ağaçlar düşük bias'lı ama yüksek varyanslıdır; ortalama almak onların asıl sorununu çözer. Sığ ağaçların sorunu bias'tır ve ortalamaları da aynı ölçüde kaba kalır.
</details>

<details><summary>4. 25 özellikli bir sınıflandırma probleminde random forest'ın varsayılan max_features değeri her bölmede kaç özellik değerlendirir? En güçlü özellik bir bölmede aday listesinde olma olasılığı nedir?</summary>

$\sqrt{25} = 5$ özellik değerlendirilir. En güçlü özelliğin bu 5 aday arasında olma olasılığı $5/25 = 0{,}2$'dir; bölmelerin %80'inde ağaç başka özelliklerle bölmek zorunda kalır.
</details>

<details><summary>5. Bir random forest'a 500 yerine 2.000 ağaç eklemek overfit'e yol açar mı?</summary>

Hayır. Ağaç eklemek yalnızca ortalamanın varyansını azaltır ve belli bir noktadan sonra sonucu neredeyse değiştirmez; maliyet artar ama overfit artmaz. Overfit'i kontrol eden asıl ayarlar ağaç derinliği, yaprak başına en az gözlem ve max_features'tır.
</details>

<details><summary>6. Adversarial validation'da AUC 0,95 çıktı ve en önemli değişken "kayıt tarihi". Bu ne anlama gelir ve ne yapılmalı?</summary>

Model eğitim ve test satırlarını neredeyse kusursuz ayırt edebiliyor; iki veri setinin dağılımları çok farklı ve farkın ana kaynağı kayıt tarihi. Muhtemelen eğitim ve test verisi farklı dönemlerden geliyor. Tarih modelden çıkarılmalı ya da tarihe bağlı özellikler gözden geçirilmeli, validasyon da zamana göre ([zaman bazlı cross-validation](#capraz-dogrulama)) yapılmalıdır.
</details>

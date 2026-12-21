## Bu konu neden var?

Bir fırında ekmek pişirdiğimizi düşünelim. Hamurun içindeki unun, suyun ve mayanın nasıl birleşeceğine fırın kendisi karar verir; biz buna karışmayız. Ama fırının sıcaklığını ve pişirme süresini fırına koymadan önce biz seçeriz. Yanlış seçersek en iyi hamur bile ya çiğ kalır ya yanar. Makine öğrenmesinde modelin eğitimde kendi öğrendiği sayılar hamurun içindeki değişimlere, bizim eğitimden önce seçtiğimiz ayarlar ise fırının sıcaklığına benzer. Bu ayarlara **hiperparametre** denir.

[XGBoost, LightGBM ve CatBoost](#xgboost) sayfasındaki parametre rehberi, her ayarın ne işe yaradığını ve hangi aralıkta denenmesi gerektiğini anlattı. Bu sayfa bir sonraki soruyu cevaplıyor: o aralıklar içinde en iyi ayarı **nasıl ve ne kadar emekle** buluruz? Her deneme bir modeli baştan eğitmek demektir; büyük bir veride tek bir deneme dakikalar sürebilir. Bu yüzden amaç, mümkün olduğunca az denemeyle iyi bir ayara ulaşmak ve bulunan ayarın gerçekten iyi olduğundan emin olmaktır.

> **Gerçek hayatta:** bir e-ticaret şirketi her gece yeniden eğitilen bir talep tahmini modeli kullanıyor. Veri bilimci, ayda bir kez bütün hiperparametreleri 100 denemelik bir Optuna aramasıyla yeniden ayarlıyor; günlük eğitimlerde ise bulunan ayarlar sabit kalıyor ve sadece ağaç sayısını early stopping belirliyor. Aramanın kaç dakika sürdüğü, kaç denemenin erken durdurulduğu ve son modelin dokunulmamış test haftasındaki hatası bir raporda tutuluyor.

**Kısaca:** hiperparametreler eğitimden önce bizim seçtiğimiz ayarlardır; bu sayfa onları az denemeyle bulmanın yollarını (grid, rastgele, Bayesçi arama ve Optuna) ve bulunan sonucun nasıl dürüstçe ölçüleceğini anlatır.

## Parametre ve hiperparametre

**Parametre**, modelin veriden kendisinin öğrendiği değerdir. Doğrusal regresyonun katsayıları, bir karar ağacının bölme noktaları ("mesafe 6,75 km'den küçük mü?") ve yapraklardaki tahmin değerleri, bir sinir ağının ağırlıkları parametredir. Eğitim algoritması bunları kayıp fonksiyonunu küçültecek biçimde kendisi ayarlar.

**Hiperparametre** ise öğrenme sürecini yöneten, eğitimden önce dışarıdan verilen değerdir. Ridge regresyondaki ceza katsayısı λ, bir ağacın en fazla derinliği, boosting'deki learning rate ve ağaç sayısı, k-means'teki küme sayısı k hiperparametredir. Model bunları veriden öğrenemez, çünkü eğitimin kendisi bu değerlere göre yapılır.

Basit bir örnek: 200 evlik sentetik bir veride fiyatı metrekare, bina yaşı ve oda sayısıyla tahmin eden bir Ridge regresyon kurdum (değişkenler standartlaştırılarak). λ = 1 seçince eğitim, metrekare katsayısını 11.781 TL olarak buldu; λ = 100 seçince aynı katsayı 6.422 TL'ye küçüldü. Katsayı (parametre) her seferinde eğitimle bulundu, ama hangi değere ulaşacağını λ (hiperparametre) belirledi.

Hiperparametreleri seçmek için eğitim verisindeki hataya bakamayız: eğitim hatası hep daha karmaşık modeli (daha derin ağaç, daha küçük ceza) seçtirir. Bu yüzden seçim, modelin görmediği bir **doğrulama** (validation) verisinde ya da [çapraz doğrulamayla](#capraz-dogrulama) yapılır.

**Kısaca:** parametreleri model eğitimde öğrenir, hiperparametreleri biz eğitimden önce seçeriz; seçimi eğitim hatasına göre değil, doğrulama verisindeki hataya göre yaparız.

## Bir aramanın dört parçası

Hangi yöntemi kullanırsak kullanalım, her hiperparametre aramasında aynı dört parça vardır.

1. **Arama uzayı:** her hiperparametrenin denenebilecek değer aralığı. Örneğin learning rate için 0,01 ile 0,3 arası, yaprak sayısı için 4 ile 256 arası.
2. **Amaç fonksiyonu:** bir ayar verildiğinde modeli eğitip doğrulama hatasını döndüren fonksiyon. Arama bu sayıyı küçültmeye çalışır.
3. **Bütçe:** kaç deneme yapılacağı ya da aramanın kaç dakika süreceği.
4. **Doğrulama düzeni:** hatanın tek bir doğrulama kümesinde mi, k katlı çapraz doğrulamayla mı ölçüleceği.

**Logaritmik ölçek neden önemli?** Learning rate için 0,01 ile 0,3 arasında düz (eşit aralıklı) bir arama yaparsak, denemelerin %97'si 0,019'un üstüne düşer; çünkü 0,01 ile 0,019 arası, bütün aralığın sadece %3'üdür. Oysa learning rate'te 0,01 ile 0,02 arasındaki fark, 0,28 ile 0,29 arasındaki farktan çok daha önemlidir: ilki öğrenme hızını ikiye katlar, ikincisi neredeyse hiç değiştirmez. Logaritmik ölçekte arama yaparsak 0,01 ile 0,03 arası, 0,03 ile 0,09 arası ve 0,09 ile 0,27 arası yaklaşık eşit sayıda deneme alır. Kural: değeri **katlarla** düşündüğümüz her ayar (learning rate, düzenlileştirme cezası, yaprak sayısı, en az yaprak gözlemi) logaritmik ölçekte aranır; oran gibi **farklarla** düşündüğümüz ayarlar (subsample 0,5 ile 1 arası) düz ölçekte aranır.

**Kısaca:** her arama bir arama uzayı, bir amaç fonksiyonu, bir bütçe ve bir doğrulama düzeninden oluşur; katlarla değişen ayarlar logaritmik ölçekte aranmalıdır.

## Grid search ve rastgele arama

**Grid search** (ızgara araması), her hiperparametre için birkaç değer seçer ve bunların bütün birleşimlerini dener. Learning rate için {0,03; 0,1; 0,3}, yaprak sayısı için {8; 31; 127} seçersek 3 × 3 = 9 deneme yapılır. Anlaşılması ve paralel çalıştırılması kolaydır, ama iki büyük sorunu vardır. Birincisi, parametre sayısı arttıkça deneme sayısı katlanarak büyür: 6 parametrenin her biri için 5 değer 5⁶ = 15.625 deneme demektir. İkincisi, denemelerin önemli bir kısmı boşa gider.

**Rastgele arama** (random search) ise her denemede her hiperparametreyi kendi aralığından (ya da dağılımından) rastgele çeker. Bergstra ve Bengio (2012) bunun neden işe yaradığını şöyle açıkladı: çoğu problemde hiperparametrelerin sadece birkaçı gerçekten önemlidir, ama hangileri olduğunu baştan bilmeyiz. 9 denemelik bir 3 × 3 grid'de önemli parametre sadece 3 farklı değer görür, çünkü diğer parametrenin her değeri için aynı 3 değer tekrarlanır. 9 rastgele denemede ise önemli parametre 9 farklı değer görür. Önemsiz parametre için denenen değerler boşa gitse bile önemli olan için üç kat fazla bilgi toplanmış olur.

Kurs notlarındaki karşılaştırma tablosu, Bayesçi aramayla birlikte üç yöntemi özetliyor:

| | Grid | Random | Bayesian |
|---|---|---|---|
| Değerler | Elle | Dağılımdan | Önceki sonuçlara göre |
| Çok boyut | Zayıf | İyi | İyi |
| Sürekli parametre | Zayıf | İyi | İyi |
| Paralelleştirme | Kolay | Kolay | Kısmen |

Bayesçi aramada paralelleştirmenin "kısmen" olmasının nedeni, her yeni denemenin önceki denemelerin sonucuna göre seçilmesidir: aynı anda 8 deneme başlatırsak, 8'i de henüz bitmemiş denemelerden habersiz seçilir. Optuna bunu, bitmemiş denemeleri geçici olarak kötü sonuçlanmış gibi sayarak (constant liar) kısmen çözer.

Chollet'nin *Deep Learning with Python* kitabı derin öğrenme tarafından aynı tabloyu çizer: hiperparametre uzayı çoğunlukla kesikli kararlardan oluşur (kaç katman, hangi aktivasyon), türevi alınamaz, bu yüzden gradyanla değil, gradyansız arama yöntemleriyle aranır; ve pratikte en saf yöntem olan rastgele arama şaşırtıcı biçimde çoğu zaman yeterlidir. Kitap, rastgele aramadan güvenilir biçimde daha iyi bulduğu aracın TPE kullanan Hyperopt kütüphanesi olduğunu da not eder; Optuna aynı yöntemi varsayılan olarak kullanır.

**Kısaca:** grid search küçük aramalarda yeterlidir ama boyut arttıkça hem patlar hem de önemli parametreye az değer dener; rastgele arama aynı bütçeyle önemli parametreye çok daha fazla farklı değer dener ve dört ve daha fazla parametrede genellikle daha iyidir.

## Bayesçi optimizasyon ve TPE

Rastgele arama her denemeyi öncekilerden bağımsız seçer; 30. denemede de 1. denemedeki kadar "kör"dür. Oysa ilk denemeler bize bir şey söylemiştir: learning rate 0,25'in üstünde hep kötü sonuç aldıysak, oraya tekrar bakmanın anlamı azdır. **Bayesçi optimizasyon**, önceki sonuçlardan bir model kurup bir sonraki denemeyi bu modele göre seçer. Bunu bir petrol arama ekibine benzetebiliriz: ilk birkaç sondajı haritaya dağınık açarlar, sonra petrol bulunan sondajların yakınına daha çok, kuru çıkanların yakınına daha az sondaj yaparlar; ama arada hiç bakılmamış bölgelere de ara sıra bir sondaj açarlar.

Kurs notlarındaki tanım bu fikri olasılık diliyle anlatır: hedef fonksiyon hakkında bir **önsel** (prior) inanç kurulur, her deneme sonucu geldikçe bu inanç Bayes kuralıyla güncellenir ve bir sonraki nokta, güncellenmiş inanca göre en umut verici yer olarak seçilir. Kaynaklar burada iki farklı yol tarif eder. Literatürdeki klasik yöntem (**Gaussian process** ile Bayesçi optimizasyon; Snoek ve arkadaşları, 2012; Shahriari ve arkadaşları, 2016), "bu ayarda hata ne olur?" sorusunu, yani $p(y \mid x)$'i modeller ve bir **edinim fonksiyonuyla** (acquisition function, örneğin beklenen iyileşme) bir sonraki noktayı seçer. Optuna'nın varsayılanı olan **TPE** (Tree-structured Parzen Estimator, Bergstra ve arkadaşları, 2011) ise soruyu tersine çevirir: "iyi sonuç veren denemeler hangi ayarlarda toplanmış, kötüler hangilerinde?" diye sorar, yani $p(x \mid y)$'yi modeller. Gaussian process birkaç düzine sürekli parametrede çok iyi çalışır ama deneme sayısı arttıkça yavaşlar ve kategorik ya da koşullu parametrelerde zorlanır; TPE ise bu tür karışık arama uzaylarında da hızlıdır.

TPE'nin her adımı şöyle işler:

1. Şimdiye kadarki denemeleri sonuçlarına göre sırala ve en iyi küçük bir kısmını (örneğin %25'ini) **iyi**, gerisini **kötü** olarak ayır.
2. İyi denemelerin ayarlarından bir yoğunluk $l(x)$, kötülerinkinden bir yoğunluk $g(x)$ kur. Her denemenin üzerine küçük bir çan eğrisi koyup bunların ortalamasını almak yeterlidir.
3. İyi denemelerin çevresinden birçok aday çek ve $l(x)/g(x)$ oranı en büyük olan adayı bir sonraki deneme olarak seç.

$$x_{\text{sonraki}} = \arg\max_{x} \frac{l(x)}{g(x)}, \qquad l(x) = \frac{1}{|\mathcal{I}|}\sum_{i \in \mathcal{I}} \mathcal{N}\big(x;\, x_i,\, \sigma^2\big), \qquad g(x) = \frac{1}{|\mathcal{K}|}\sum_{k \in \mathcal{K}} \mathcal{N}\big(x;\, x_k,\, \sigma^2\big)$$

**Terimler:**
- $x$: bir aday ayar. Örnekte tek bir hiperparametre var: learning rate, logaritmik ölçekte ($\log_{10}$ değeri; 0,05 için −1,301).
- $\mathcal{I}$: iyi denemelerin kümesi, $|\mathcal{I}|$ bu kümedeki deneme sayısı; $\mathcal{K}$ ve $|\mathcal{K}|$ kötü denemeler için aynısı. Örnekte $|\mathcal{I}| = 2$, $|\mathcal{K}| = 6$.
- $x_i$, $x_k$: geçmiş denemelerin ayarları.
- $\mathcal{N}(x;\, x_i,\, \sigma^2)$: merkezi $x_i$'de, genişliği $\sigma$ olan bir normal dağılımın (çan eğrisinin) $x$'teki yüksekliği. Örnekte $\sigma = 0{,}3$ (log ölçekte, yani yaklaşık iki katlık bir genişlik). Optuna bu genişliği komşu denemeler arasındaki uzaklığa göre kendisi ayarlar.
- $l(x)$: "iyi denemeler bu ayara ne kadar yakın?" sorusunun cevabı; $g(x)$ aynı soru kötü denemeler için.
- $l(x)/g(x)$: aday iyilere benzeyip kötülere benzemiyorsa büyüktür. Bergstra ve arkadaşları, bu oranı büyütmenin beklenen iyileşmeyi (expected improvement) büyütmekle aynı şey olduğunu gösterdi. Oran 1'den büyükse aday iyilere, küçükse kötülere daha yakındır.

**El örneği: bir sonraki learning rate.** Bir web sitesinin günlük ziyaretçi sayısını tahmin eden bir modelde sekiz learning rate denenmiş; doğrulama RMSE'leri (bin ziyaretçi cinsinden) şöyle: 0,01 → 1,20; 0,02 → 1,10; 0,04 → 1,06; 0,06 → 1,055; 0,1 → 1,08; 0,15 → 1,12; 0,25 → 1,19; 0,3 → 1,24. En iyi iki deneme (%25) iyi kümeyi oluşturuyor: 0,06 ve 0,04. Diğer altısı kötü küme.

Üç adayı karşılaştıralım. 0,05 adayı iki iyi denemenin tam ortasında duruyor: her birinin çan eğrisi burada yaklaşık 1,28 ve 1,26 yükseklikte, ortalaması $l = 1{,}273$. Kötü denemelerden en yakını 0,02 ve 0,1, ikisi de yaklaşık iki kat uzakta; ortalama $g = 0{,}326$. Oran 3,91. 0,03 adayı için $l = 1{,}012$, $g = 0{,}315$, oran 3,21; çünkü iyilere biraz daha uzak, kötü 0,02'ye daha yakın. 0,2 adayı için $l = 0{,}19$, $g = 0{,}735$, oran 0,26; çünkü kötü 0,15 ve 0,25'in arasında. TPE bir sonraki denemeyi 0,05'te yapar. Dikkat edersek bu, iyi iki noktanın ortasıdır: TPE ne en iyi tek noktayı (0,06) aynen tekrarlar ne de rastgele bir yere atlar.

**Optuna'daki ayrıntılar.** Optuna'nın `TPESampler`'ı ilk 10 denemeyi rastgele yapar (`n_startup_trials=10`), çünkü iyi ve kötü kümeyi ayırmak için önce biraz veri gerekir. İyi küme olarak varsayılan olarak denemelerin en iyi %10'unu alır, ama en fazla 25 deneme. Her adımda 24 aday çeker (`n_ei_candidates=24`). Kaynaklar bu oranda farklıdır: orijinal TPE makalesi %15 gibi bir oran önerir, hyperopt kütüphanesi $\lceil 0{,}25\sqrt{n}\rceil$ kullanır. El örneğinde okumayı kolaylaştırmak için %25 aldım; Optuna'nın varsayılanı sekiz denemede sadece en iyi 1 denemeyi iyi sayardı. Optuna ayrıca her hiperparametreyi varsayılan olarak **ayrı ayrı** modeller; parametreler birbirini etkiliyorsa (learning rate küçüldükçe daha çok ağaç gerekmesi gibi) `multivariate=True` ile birlikte modellemesi istenebilir.

**Kısaca:** Bayesçi optimizasyon önceki denemelerden öğrenerek bir sonraki denemeyi seçer; TPE bunu iyi ve kötü denemelerin ayar yoğunluklarını karşılaştırarak yapar ve iyilere benzeyip kötülere benzemeyen ayarı dener.

## Simülasyon: aynı bütçeyle üç yöntem

<!-- sim -->

**Grafik nasıl okunur?** Soldaki haritada yatay eksen learning rate, dikey eksen yaprak sayısıdır; ikisi de logaritmik ölçektedir. Arka plan renkleri her ayarın doğrulama hatasıdır: koyu mavi düşük hata, açık renk yüksek hata. Bu harita gerçek bir aramada bilinmez; burada sadece yöntemlerin nereye baktığını görmek için çizildi. Noktalar seçilen yöntemin denediği ayarlardır, sarıdan turuncuya doğru renk koyulaştıkça deneme daha geç yapılmıştır; pembe halka bulunan en iyi ayardır. Sağdaki grafikte yatay eksen deneme sayısı, dikey eksen o ana kadar bulunan en iyi doğrulama hatasıdır: gri kesikli çizgi grid, turuncu rastgele arama, mavi TPE, yeşil kesikli çizgi gerçek en iyi değerdir. Kutucukların ilki üç yöntemin bulduğu en iyi hatanın gerçek en iyiye uzaklığını 1.000 ile çarpılmış olarak verir; küçük gürültü yüzünden bu sayı sıfırın biraz altına da inebilir.

Varsayılan ayarlarda (36 deneme) grid sadece 6 farklı learning rate dener ve noktalar düzenli bir ızgara oluşturur. Rastgele arama 36 farklı learning rate dener. TPE'de ilk 10 sarı nokta haritaya dağılmıştır; turuncu noktalar ise koyu mavi bölgede toplanır. Rastgelelik tohumunu 1'den 5'e kadar değiştirdiğimde TPE beş tohumun beşinde de gerçek en iyiye en yakın sonucu buldu, ama tohum 1'de rastgele arama ve grid de neredeyse aynı yere ulaştı. Bütçeyi 16'ya indirince TPE'nin sadece 6 "akıllı" denemesi kalır ve bazı tohumlarda rastgele arama onu geçer: TPE'nin üstünlüğü, ilk rastgele denemelerden sonra kalan bütçeyle ortaya çıkar.

## Optuna'nın dili: study, trial, sampler, pruner

Optuna'da bir aramaya **study**, içindeki her denemeye **trial** denir. Amaç fonksiyonu bir `trial` nesnesi alır ve ayarları ondan ister:

```python
lr = trial.suggest_float("learning_rate", 0.01, 0.3, log=True)
leaves = trial.suggest_int("num_leaves", 4, 256, log=True)
booster = trial.suggest_categorical("boosting_type", ["gbdt", "dart"])
```

Bu yapıya **define-by-run** denir: arama uzayı önceden bir tabloda tanımlanmaz, kod çalışırken oluşur. Bunun en büyük faydası **koşullu** arama uzaylarıdır. Örneğin önce modeli seçip sadece seçilen modelin parametrelerini sormak mümkündür: model "svm" ise `C` ve `gamma` sorulur, "rf" ise `max_depth` sorulur. Grid search'te böyle bir uzayı ifade etmek zordur.

Study iki yardımcı kullanır. **Sampler** bir sonraki ayarı seçer: `TPESampler` (varsayılan), `RandomSampler`, `GridSampler`, çok amaçlı aramalar için `NSGAIISampler`, sürekli parametrelerde güçlü bir evrimsel yöntem olan `CmaEsSampler` ve Gaussian process tabanlı `GPSampler`. **Pruner** ise kötü gidecek denemeleri yarıda keser; bir sonraki bölümün konusu budur.

**Kısaca:** Optuna'da arama bir study, her deneme bir trial'dır; ayarlar kod çalışırken `suggest_*` ile istenir, bu da koşullu arama uzaylarını kolaylaştırır; sampler sıradaki ayarı seçer, pruner kötü denemeleri durdurur.

## Pruning: kötü giden denemeyi yarıda kesmek

Boosting gibi adım adım eğitilen modellerde, bir denemenin sonunun iyi olmayacağı çoğu zaman yolun başında anlaşılır. Bir koşu yarışında ilk turda sonuncu olan koşucunun birinci olma şansı azdır; antrenör onu ilk turdan sonra yarıştan çekerse, kalan zamanı başka bir koşucuya ayırabilir. **Pruning** bunu yapar: model her 25 ağaçta bir doğrulama hatasını study'ye bildirir (`trial.report`), pruner bu ara sonucu önceki denemelerin aynı adımdaki sonuçlarıyla karşılaştırır ve kötüyse denemeyi durdurur (`trial.should_prune()`).

Optuna'nın varsayılan pruner'ı **MedianPruner**'dır: bir denemenin $t$. adımdaki en iyi ara sonucu, önceki denemelerin aynı adımdaki sonuçlarının medyanından kötüyse deneme kesilir. İki ayarı vardır. `n_startup_trials`, kıyaslama için kaç denemenin kesilmeden tamamlanacağını; `n_warmup_steps`, her denemenin ilk kaç adımda kesilemeyeceğini belirler. Başka seçenekler de vardır: `SuccessiveHalvingPruner` ve `HyperbandPruner` her bütçe basamağında denemelerin sadece en iyi kısmını (varsayılan olarak dörtte birini) bir sonraki basamağa taşır; `PercentilePruner` medyan yerine istenen bir yüzdeliği kullanır.

**Deney: pruning ne kazandırır, neye mal olur?** 20.000 satırlık bir regresyon verisinde LightGBM'i 6 hiperparametre üzerinden 40 denemelik TPE aramasıyla ayarladım; her deneme early stopping kullandı (sayıları sayfanın sonundaki deney tablosu ve kodu gösteriyor). Pruning'siz arama 37 saniye sürdü ve en iyi doğrulama RMSE'si 1,0535 oldu. Aynı aramaya `MedianPruner(n_warmup_steps=100)` eklediğimde arama 10 saniyeye indi, 40 denemenin 30'u kesildi, ama en iyi doğrulama RMSE'si 1,0895'e kötüleşti; test RMSE'si de 1,0492'den 1,0854'e çıktı.

Neden? Bu veride en iyi ayarlar küçük learning rate ve az yaprak kullanıyor: bu modeller **yavaş başlar**. 100. ağaçta hataları hâlâ yüksektir, çünkü küçük adımlarla ilerlerler; ama 1.000. ağaçta herkesi geçerler. Medyan pruner, onları ilk turda sonuncu görüp yarıştan çekti. `n_warmup_steps`'i 600'e çıkardığımda 17 deneme kesildi, arama 13,5 saniye sürdü ve doğrulama RMSE'si 1,0702'ye, test RMSE'si 1,0564'e döndü: pruning'siz sonuca daha yakın, ama hâlâ biraz geride.

Bu dersin çözümü şunlardır: learning rate'i arama sırasında sabit tutmak (o zaman bütün denemeler aynı hızda koşar ve erken kıyaslama adil olur); `n_warmup_steps`'i bir denemenin tipik early stopping noktasının en az üçte biri kadar seçmek; yavaş başlayanları koruyan `SuccessiveHalvingPruner` gibi bütçeyi basamaklarla artıran bir pruner denemek; ve pruning'li aramanın sonucunu her zaman pruning'siz küçük bir aramayla bir kez kıyaslamak.

**Kısaca:** pruning kötü giden denemeleri yarıda keserek aramayı birkaç kat hızlandırır, ama yavaş başlayıp iyi biten ayarları da kesebilir; ısınma süresini uzun tutmak ve learning rate'i arama sırasında sabitlemek bu riski azaltır.

## Doğrulama setine aşırı uyum ve nested CV

Kurs notları bu konuyu tek cümleyle özetliyor: en iyi skoru seçtiğin set artık yansız değildir; son performans için dokunulmamış bir test seti gerekir. Bunun nedenini bir sınav benzetmesiyle görebiliriz. Bir sınıfta 20 öğrencinin bilgisi tamamen aynı düzeyde olsun ve her biri 200 soruluk bir testin sorularının %80'ini bilsin. Test sonunda en yüksek notu alan öğrencinin notu kaç olur? 80 değil. Şans yüzünden bazıları birkaç soru fazla, bazıları birkaç soru eksik yapar; en yüksek not, birinin en şanslı gününü gösterir.

Bunu 20.000 kez simüle ettim. 200 soruda bir öğrencinin notu ortalama %80 olsa da standart sapması yaklaşık 2,8 puandır. Tek bir öğrencinin ortalama notu %80,0; 5 öğrenciden en iyisinin ortalama notu %83,2; 20 öğrenciden en iyisinin %85,1; 100 öğrenciden en iyisinin %86,8'dir. 100 eşit öğrencinin en iyisi neredeyse her zaman (%98,7) %85'in üstünde not alır. Öğrencilerin yerine hiperparametre ayarlarını, sınavın yerine doğrulama kümesini koyarsak: 100 deneme yapıp en iyisini seçtiğimizde, onun doğrulama skoru gerçek başarısından iyimserdir ve deneme sayısı arttıkça bu iyimserlik büyür.

Chollet de aynı uyarıyı yapar: hiperparametreleri doğrulama verisindeki sinyale göre güncellediğimiz için, aslında onları doğrulama verisi üzerinde "eğitmiş" oluruz ve arama ölçeği büyüdükçe doğrulama kümesine hızla aşırı uyarlar.

Bu etki deneyde de görünüyor. 40 denemelik aramalarda TPE en iyi doğrulama RMSE'sini buldu (1,0535; rastgele arama 1,0561), ama dokunulmamış test kümesinde rastgele aramanın seçtiği ayar daha iyiydi (1,0472'ye karşı 1,0492). Aradaki farklar gürültü düzeyinde; yani "doğrulamada en iyi" ile "testte en iyi" aynı şey değildir.

**Ne yapmalı?** İki çözüm vardır. Birincisi, veri yeterince büyükse üçlü bölme: eğitim, doğrulama (arama bunun üzerinde yapılır) ve aramaya hiç karışmayan bir test kümesi. Sonuç raporu sadece test kümesindeki skordur. İkincisi, veri küçükse **nested** (iç içe) **çapraz doğrulama**: dışta k katlı bir çapraz doğrulama, her dış katın eğitim kısmının içinde ise ayrı bir hiperparametre araması yapılır. Dış katın test kısmı, o katın aramasına hiç karışmaz. Dış katlardaki skorların ortalaması, "bu arama yöntemi yeni veride ne kadar iyi sonuç verir?" sorusunun yansız cevabıdır.

```mermaid
flowchart TB
  D[Bütün veri] --> O1[Dış kat 1: eğitim 4/5]
  D --> T1[Dış kat 1: test 1/5]
  O1 --> I[İç çapraz doğrulama ile hiperparametre araması]
  I --> M[En iyi ayarla model, dış eğitim verisiyle]
  M --> S1[Dış test 1/5 üzerinde skor]
  T1 --> S1
  S1 --> A[5 dış skorun ortalaması = yansız tahmin]
```

Nested CV bir **ölçüm** yöntemidir, model seçme yöntemi değildir: her dış katta başka bir en iyi ayar çıkabilir. Son model için arama bütün veride bir kez daha yapılır; nested CV'nin söylediği, bu sürecin beklenen performansıdır. Sayfanın sonundaki kodda 600 satırlık küçük bir veride 40 denemelik rastgele arama yaptım: iç aramanın en iyi CV RMSE'si 1,493, nested CV RMSE'si 1,493 ± 0,075 çıktı. Bu örnekte iyimserlik pratikte sıfır, çünkü arama uzayı küçük ve 40 ayarın çoğu benzer sonuç veriyor. Bu da değerli bir bilgidir: nested CV'nin görevi farkı ölçmektir, büyük bir fark bulmak zorunda değildir. Arama uzayı büyüdükçe, deneme sayısı arttıkça ve veri küçüldükçe fark büyür.

**Kısaca:** çok sayıda ayar arasından en iyisini seçmek, onun doğrulama skorunu iyimser yapar; son performans aramaya hiç karışmamış bir test kümesinde ya da nested çapraz doğrulamayla ölçülmelidir.

## Deney: grid, rastgele, TPE ve pruning yan yana

Aynı veride (20.000 satır, 10 değişken; Friedman 1 sentetik regresyon verisi, gürültünün standart sapması 1, yani hiçbir model RMSE 1'in altına inemez) aynı 40 denemelik bütçeyle dört aramayı karşılaştırdım. Bütün denemeler en fazla 3.000 ağaç ve 100 ağaçlık early stopping kullandı. Grid, 3 learning rate × 3 yaprak sayısı × 3 en az yaprak gözlemi × 2 λ değerinden oluşan 54 noktalık bir ızgaranın ilk 40 noktasıydı.

| Arama | En iyi doğrulama RMSE | Test RMSE | Süre | Kesilen deneme |
|---|---|---|---|---|
| Ayar yok (LightGBM varsayılanları) | | 1,1228 | | |
| Grid | 1,0626 | 1,0499 | 19,7 sn | |
| Rastgele arama | 1,0561 | 1,0472 | 31,6 sn | |
| TPE | 1,0535 | 1,0492 | 37,0 sn | |
| TPE + MedianPruner (ısınma 100) | 1,0895 | 1,0854 | 10,0 sn | 30 / 40 |
| TPE + MedianPruner (ısınma 600) | 1,0702 | 1,0564 | 13,5 sn | 17 / 40 |

Tablo nasıl okunur: her satır bir arama yöntemidir. "En iyi doğrulama RMSE" aramanın kendi ölçtüğü en iyi değerdir (arama bunu küçültmeye çalıştı); "Test RMSE" bulunan ayarla eğitilen modelin aramaya hiç karışmamış 5.000 satırdaki hatasıdır; "Süre" aramanın toplam süresidir ve makineden makineye değişir.

Üç ders çıkıyor. Birincisi, ayar yapmak bu veride hatayı 1,1228'den yaklaşık 1,05'e indirdi; gürültü tabanı 1 olduğu için bu, düşürülebilir hatanın yarısından fazlası demektir. İkincisi, grid, rastgele ve TPE arasındaki farklar küçük ve test kümesinde sıralama değişiyor; 40 deneme ve 6 parametrede üç yöntem de iyi bir bölgeye ulaştı. TPE'nin en iyi değeri 10. denemede 1,0561, 20. denemede 1,0535'ti ve sonraki 20 deneme onu iyileştirmedi. Üçüncüsü, pruning aramayı 3 ile 4 kat hızlandırdı ama yanlış ısınma süresiyle sonucu belirgin biçimde kötüleştirdi.

TPE'nin bulduğu en iyi ayar: learning rate 0,025, 6 yaprak, en az 38 gözlemli yapraklar, subsample 0,875, colsample 0,641, λ 0,007. Optuna'nın parametre önem tahmini (`get_param_importances`, sonucun varyansını hangi parametrenin açıkladığını ölçer) bu aramada λ'ya 0,42, yaprak sayısına 0,28, learning rate'e 0,20 verdi; subsample, colsample ve en az yaprak gözlemi toplamda 0,10'da kaldı. Bu, ilk aramadan sonra arama uzayını daraltmak için iyi bir rehberdir: önemsiz parametreler makul bir değerde sabitlenip arama önemli olanlara yoğunlaştırılabilir.

**Kısaca:** bu deneyde ayar yapmak hatayı belirgin biçimde düşürdü, üç arama yöntemi birbirine yakın sonuç verdi, pruning ise hızlı ama ısınma süresine çok duyarlıydı.

## Python ile: rehberdeki ayar sırasıyla Optuna

[XGBoost sayfasındaki parametre rehberi](#xgboost) şu sırayı önermişti: önce learning rate'i 0,05 ile 0,1 arasında sabitleyip ağaç sayısını early stopping'e bırakmak; sonra ağaç yapısını (yaprak sayısı, en az yaprak gözlemi), sonra örneklemeyi (subsample, colsample), sonra düzenlileştirmeyi aramak; en sonda learning rate'i küçültüp ağaç sayısını buna göre artırmak. Aşağıdaki kod bu sırayı tek bir Optuna aramasında uygular: learning rate 0,05'te sabit, diğer beş parametre aranıyor, her deneme early stopping ve pruning kullanıyor, son model eğitim ve doğrulama verisi birleştirilerek eğitiliyor.

```python
import warnings, numpy as np, optuna, lightgbm as lgb
from sklearn.datasets import make_friedman1
from sklearn.model_selection import train_test_split, KFold, cross_val_score, RandomizedSearchCV
from sklearn.metrics import mean_squared_error
warnings.filterwarnings("ignore"); optuna.logging.set_verbosity(optuna.logging.WARNING)

# Veri: 20.000 satır; eğitim / doğrulama / aramaya hiç karışmayan test
X, y = make_friedman1(n_samples=20000, n_features=10, noise=1.0, random_state=0)
X_tmp, X_te, y_tmp, y_te = train_test_split(X, y, test_size=0.25, random_state=0)
X_tr, X_va, y_tr, y_va = train_test_split(X_tmp, y_tmp, test_size=0.2, random_state=0)
rmse = lambda a, b: mean_squared_error(a, b) ** 0.5

base = lgb.LGBMRegressor(verbose=-1, random_state=0).fit(X_tr, y_tr)
print("defaults, no tuning   test RMSE", round(rmse(y_te, base.predict(X_te)), 4))

def objective(trial):
    params = dict(
        learning_rate=0.05,                                   # arama sırasında sabit
        num_leaves=trial.suggest_int("num_leaves", 4, 256, log=True),
        min_child_samples=trial.suggest_int("min_child_samples", 5, 200, log=True),
        subsample=trial.suggest_float("subsample", 0.5, 1.0), subsample_freq=1,
        colsample_bytree=trial.suggest_float("colsample_bytree", 0.5, 1.0),
        reg_lambda=trial.suggest_float("reg_lambda", 1e-3, 100, log=True))
    m = lgb.LGBMRegressor(n_estimators=5000, verbose=-1, random_state=0, **params)
    def prune(env):                                           # her 25 ağaçta ara sonucu bildir
        if env.iteration % 25 == 0:
            trial.report(env.evaluation_result_list[0][2] ** 0.5, env.iteration)
            if trial.should_prune():
                raise optuna.TrialPruned()
    m.fit(X_tr, y_tr, eval_set=[(X_va, y_va)], eval_metric="l2",
          callbacks=[lgb.early_stopping(100, verbose=False), prune])
    trial.set_user_attr("n_trees", m.best_iteration_)         # early stopping'in seçtiği ağaç sayısı
    return rmse(y_va, m.predict(X_va))

study = optuna.create_study(direction="minimize",
                            sampler=optuna.samplers.TPESampler(seed=0),
                            pruner=optuna.pruners.MedianPruner(n_startup_trials=10, n_warmup_steps=300))
study.optimize(objective, n_trials=60)
pr = sum(t.state == optuna.trial.TrialState.PRUNED for t in study.trials)
print("best validation RMSE", round(study.best_value, 4), "| pruned", pr, "of", len(study.trials))
print("best params", {k: round(v, 3) if isinstance(v, float) else v for k, v in study.best_params.items()},
      "| trees", study.best_trial.user_attrs["n_trees"])

# Son model: eğitim + doğrulama birlikte; veri %25 arttığı için ağaç sayısı da %25 artırılıyor
n = int(study.best_trial.user_attrs["n_trees"] * 1.25)
final = lgb.LGBMRegressor(n_estimators=n, learning_rate=0.05, subsample_freq=1, verbose=-1, random_state=0,
                          **study.best_params).fit(np.vstack([X_tr, X_va]), np.r_[y_tr, y_va])
print("final model           test RMSE", round(rmse(y_te, final.predict(X_te)), 4))
print("importance", {k: round(v, 2) for k, v in optuna.importance.get_param_importances(study).items()})

# Nested CV: 600 satırlık küçük bir veride aramanın kendisini ölçmek
Xs, ys = make_friedman1(n_samples=600, n_features=10, noise=1.0, random_state=1)
dist = {"num_leaves": [4, 8, 16, 31, 63], "min_child_samples": [5, 10, 20, 40, 80],
        "learning_rate": [0.02, 0.05, 0.1, 0.2], "n_estimators": [100, 200, 400, 800],
        "reg_lambda": [0, 0.1, 1, 10]}
search = RandomizedSearchCV(lgb.LGBMRegressor(verbose=-1, random_state=0), dist, n_iter=40,
                            cv=KFold(5, shuffle=True, random_state=0),
                            scoring="neg_root_mean_squared_error", random_state=0)
search.fit(Xs, ys)                                            # iç arama: iyimser olabilir
outer = cross_val_score(search, Xs, ys, cv=KFold(5, shuffle=True, random_state=1),
                        scoring="neg_root_mean_squared_error")  # dış CV: her katta arama baştan
print("inner best CV RMSE", round(-search.best_score_, 3),
      "| nested CV RMSE", round(-outer.mean(), 3), "+/-", round(outer.std(), 3))
```

Çıktı:

```
defaults, no tuning   test RMSE 1.1228
best validation RMSE 1.0605 | pruned 43 of 60
best params {'num_leaves': 5, 'min_child_samples': 5, 'subsample': 0.916, 'colsample_bytree': 0.889, 'reg_lambda': 22.39} | trees 2085
final model           test RMSE 1.0508
importance {'num_leaves': 0.39, 'min_child_samples': 0.31, 'reg_lambda': 0.15, 'subsample': 0.14, 'colsample_bytree': 0.02}
inner best CV RMSE 1.493 | nested CV RMSE 1.493 +/- 0.075
```

Bu kez learning rate sabit olduğu için bütün denemeler aynı hızda ilerledi ve pruning daha güvenli çalıştı: 60 denemenin 43'ü kesildi, ama son modelin test RMSE'si 1,0508 oldu; bu, pruning'siz 40 denemelik TPE aramasının sonucuna (1,0492) çok yakın. Bulunan ayar çok küçük ağaçlar (5 yaprak) ve güçlü bir L2 cezası (λ ≈ 22) kullanıyor; early stopping 2.085 ağaçta durdu. Bu veride sinyal düzgün bir fonksiyondan geldiği için, çok sayıda küçük ve temkinli ağaç en iyi sonucu veriyor. Önem tahmininin önceki aramadan farklı çıkmasına (bu kez yaprak sayısı en önde) şaşırmamak gerekir: önem, arama uzayına ve hangi parametrelerin sabit tutulduğuna bağlıdır.

Kodun önemli noktaları şunlardır. `log=True`, katlarla değişen parametreleri logaritmik ölçekte arar. `trial.set_user_attr`, early stopping'in bulduğu ağaç sayısını denemeyle birlikte saklar; son modeli eğitirken bu sayıya ihtiyaç vardır. Son modelde eğitim verisi %25 büyüdüğü için ağaç sayısı da yaklaşık %25 artırıldı; bu yaygın ve kaba bir kuraldır, daha temkinli bir yol aynı ağaç sayısını kullanmak ya da k katlı CV ile ortalama ağaç sayısını bulmaktır. XGBoost ve CatBoost için kod aynıdır; sadece model sınıfı, parametre adları ve ara sonucun okunduğu yer değişir. Optuna'nın `optuna-integration` paketi bu kütüphaneler için hazır pruning callback'leri de sunar.

## Sık görülen sorunlar ve nasıl çözülür?

**Arama uzayının sınırında biten en iyi ayar.** En iyi learning rate tam 0,01 ya da en iyi yaprak sayısı tam 256 çıktıysa, asıl en iyi değer muhtemelen aralığın dışındadır. *Çözüm:* aralığı o yönde genişletip aramayı tekrarlamak; `study.trials_dataframe()` ile denenen değerleri çizip sınıra yığılma olup olmadığına bakmak.

**Gürültülü amaç fonksiyonu.** Tek bir doğrulama kümesinde iki ayarın farkı 0,002 ise bu fark şanstan gelebilir; arama gürültüyü kovalar. *Çözüm:* doğrulama kümesini büyütmek ya da k katlı çapraz doğrulama kullanmak (amaç fonksiyonu k katın ortalamasını döndürür); sonuçları birkaç farklı tohumla tekrarlamak; birbirine çok yakın ayarlar arasında daha basit olanı seçmek.

**Doğrulama kümesine aşırı uyum.** Çok sayıda denemenin en iyisi iyimserdir. *Çözüm:* aramaya hiç karışmayan bir test kümesi ya da nested çapraz doğrulama; deneme sayısını gereğinden fazla artırmamak (bu deneyde TPE 20. denemeden sonra iyileşmedi).

**Yavaş başlayanları kesen pruning.** Küçük learning rate'li ya da küçük ağaçlı modeller ilk adımlarda kötü görünür. *Çözüm:* learning rate'i arama sırasında sabit tutmak, `n_warmup_steps`'i uzun seçmek, `SuccessiveHalvingPruner` ya da `HyperbandPruner` denemek ve sonucu bir kez pruning'siz aramayla kıyaslamak.

**Zaman serilerinde ve gruplu veride yanlış doğrulama.** Rastgele bölmeyle yapılan arama, geleceği bilen modelleri ödüllendirir; aynı müşterinin satırları hem eğitimde hem doğrulamada ise ezberleyen modeller kazanır. *Çözüm:* amaç fonksiyonunda zamana göre bölme (`TimeSeriesSplit`) ya da gruba göre bölme (`GroupKFold`) kullanmak ([çapraz doğrulama](#capraz-dogrulama), [sızıntı](#leakage)).

**Ön işlemenin aramanın dışında yapılması.** Ölçekleme, eksik değer doldurma ya da hedef kodlaması bütün veriyle hesaplanıp sonra aramaya girerse, doğrulama skoru sızıntıyla iyileşir. *Çözüm:* ön işlemeyi modelle birlikte bir `Pipeline` içine koymak; böylece her katta sadece o katın eğitim verisiyle hesaplanır. İstenirse ön işleme seçenekleri de (örneğin doldurma yöntemi) aramaya parametre olarak eklenebilir.

**Tekrarlanamayan arama.** Aynı kodu iki kez çalıştırmak farklı en iyi ayarlar verebilir. *Çözüm:* sampler'a `seed` vermek, modelin `random_state`'ini sabitlemek; uzun aramalarda study'yi bir veritabanında saklamak (`storage="sqlite:///arama.db"`), böylece arama yarıda kesilirse kaldığı yerden devam eder ve geçmiş denemeler kaybolmaz.

**Kısaca:** aramanın sık sorunları sınırda biten en iyi değerler, gürültü, doğrulama kümesine aşırı uyum, yanlış pruning, yanlış bölme ve sızıntıdır; aralığı genişletmek, çapraz doğrulama, dokunulmamış test kümesi, uzun ısınma, uygun bölme yöntemi ve Pipeline bunları çözer.

## Kendini sına

<details><summary>1. 4 hiperparametre için her birinde 5 değerli bir grid kaç deneme gerektirir? Aynı bütçeyle rastgele arama, her parametreye kaç farklı değer dener?</summary>

$5^4 = 625$ deneme. Grid'de her parametre sadece 5 farklı değer görür. 625 denemelik rastgele aramada her parametre (sürekliyse) 625 farklı değer görür.
</details>

<details><summary>2. Learning rate'i 0,001 ile 1 arasında düz ölçekte ararsak denemelerin yaklaşık yüzde kaçı 0,1'in üstüne düşer? Logaritmik ölçekte?</summary>

Düz ölçekte $(1 - 0{,}1)/(1 - 0{,}001) \approx \%90$. Logaritmik ölçekte aralık $10^{-3}$ ile $10^{0}$ arası üç "on kat"tır; 0,1 ile 1 arası bunlardan biri olduğu için yaklaşık %33.
</details>

<details><summary>3. TPE'de bir adayın l(x) değeri 0,8, g(x) değeri 0,2; başka bir adayın l(x) değeri 1,5, g(x) değeri 1,0. TPE hangisini seçer?</summary>

Birincisini: oran $0{,}8/0{,}2 = 4$, ikincisinde $1{,}5/1{,}0 = 1{,}5$. İkinci aday iyilere daha yakın ama kötülere de çok yakın; TPE iyilere benzeyip kötülere benzemeyen adayı tercih eder.
</details>

<details><summary>4. Bir aramada 200 deneme yapıldı ve en iyi doğrulama doğruluğu %91 çıktı. Bu sayı modelin yeni verideki doğruluğu olarak raporlanabilir mi?</summary>

Hayır. 200 ayarın en iyisi seçildiği için bu skor iyimserdir. Raporlanacak sayı, aramaya hiç karışmamış bir test kümesindeki skor ya da nested çapraz doğrulamanın dış katlarının ortalamasıdır.
</details>

<details><summary>5. Pruning'li bir aramada en iyi bulunan ayarların hepsi yüksek learning rate'e sahip, ama pruning'siz küçük bir aramada en iyi ayar düşük learning rate'li çıktı. Ne olmuş olabilir, ne yapmalı?</summary>

Düşük learning rate'li denemeler yavaş başladığı için ilk adımlarda kesilmiş olabilir. Learning rate'i arama sırasında sabitlemek, `n_warmup_steps`'i uzatmak ya da başka bir pruner denemek gerekir.
</details>

<details><summary>6. Müşteri başına birden çok satırı olan bir churn verisinde Optuna'nın amaç fonksiyonu rastgele KFold kullanıyor. Sorun nedir?</summary>

Aynı müşterinin satırları hem eğitim hem doğrulama katlarına düşer; model müşteriyi ezberleyerek iyi görünür ve arama ezberlemeye yatkın ayarları (derin ağaçlar, az düzenlileştirme) seçer. Amaç fonksiyonunda `GroupKFold` ile müşteriye göre bölmek gerekir.
</details>

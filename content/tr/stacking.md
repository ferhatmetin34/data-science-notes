## Bu konu neden var?

Bir hastanede zor bir vaka için üç uzmanın görüşü alınıyor: bir radyolog, bir patolog ve bir dahiliye uzmanı. Her biri hastaya kendi aletleriyle bakar ve farklı ipuçlarını görür; biri görüntüdeki bir gölgeye, biri doku örneğine, biri kan değerlerine dikkat eder. Üçünün görüşü birleştirildiğinde verilen karar, genellikle herhangi birinin tek başına vereceği karardan daha sağlamdır. Ama bu, uzmanlar gerçekten farklı şeylere bakıyorsa geçerlidir: üçü de aynı görüntüye bakıp aynı gölgeyi yanlış yorumluyorsa, üç görüş bir görüşten fazlası değildir.

Makine öğrenmesinde de aynı fikir kullanılır: farklı modellerin tahminlerini birleştirmek. [Bagging](#bagging) ve [boosting](#boosting) aynı türden modelleri (genellikle ağaçları) çoğaltarak birleştirir. Bu sayfadaki yöntemler ise **farklı türden** modelleri birleştirir: bir lojistik regresyon, bir random forest ve bir k-en yakın komşu modeli gibi. Üç yol vardır:

- **Voting (oylama):** modellerin tahminleri sabit bir kuralla birleştirilir: çoğunluk oyu ya da olasılıkların (veya regresyon tahminlerinin) ortalaması.
- **Stacking (yığma):** hangi modele ne kadar güveneceğine ikinci bir model, yani bir **meta-model** karar verir; bu meta-model, temel modellerin görmedikleri verideki tahminleri üzerinde eğitilir.
- **Blending (harmanlama):** stacking'in daha basit bir türü; meta-model, eğitim verisinden ayrılmış tek bir parça (holdout) üzerinde eğitilir.

Chollet'nin *Deep Learning with Python* kitabı bu fikri körlerin ve filin hikâyesiyle anlatır ve aynı noktayı vurgular: topluluğu güçlü yapan şey en iyi modelin ne kadar iyi olduğu değil, modellerin ne kadar **farklı** olduğudur. Kitap, Kaggle yarışmasında çok daha zayıf skorlu ama çok farklı bir modelin topluluğa küçük bir ağırlıkla girip sonucu belirgin biçimde iyileştirdiğini anlatır.

> **Gerçek hayatta:** bir kredi kartı dolandırıcılık ekibi üç model kullanıyor: işlem tutarı ve saat gibi sayısal özelliklere bakan bir gradient boosting modeli, kart sahibinin geçmiş harcama alışkanlığından sapmaları ölçen bir mesafe tabanlı model ve kural tabanlı uyarıları içeren bir lojistik regresyon. Her işlemin dolandırıcılık skoru, bu üç modelin olasılıklarını birleştiren küçük bir lojistik regresyon (meta-model) tarafından üretiliyor. Meta-modelin ağırlıkları her ay, modellerin o ay görmediği veriler üzerinde yeniden öğreniliyor.

**Kısaca:** voting, stacking ve blending farklı türden modellerin tahminlerini birleştirir; birleşim, modeller iyi ve birbirinden farklı hata yapıyorsa işe yarar.

## Voting: hard ve soft oylama

**Hard voting** (sert oylama), her modelin tahmin ettiği sınıfı bir oy sayar ve en çok oy alan sınıfı seçer. **Soft voting** (yumuşak oylama) ise modellerin olasılıklarının ortalamasını alır ve ortalama olasılığı en yüksek sınıfı seçer. İki sınıflı bir problemde:

$$\hat y_{\text{hard}} = \mathbb{1}\Big[\sum_{m=1}^{M} \mathbb{1}\big[p_m(x) \ge 0{,}5\big] > \tfrac{M}{2}\Big], \qquad \hat p_{\text{soft}}(x) = \frac{\sum_{m=1}^{M} w_m\, p_m(x)}{\sum_{m=1}^{M} w_m}$$

**Terimler:**
- $M$: topluluktaki model sayısı; örnekte 3.
- $p_m(x)$: model $m$'nin, gözlem $x$'in pozitif sınıfta (örnekte "spam") olduğuna verdiği olasılık; 0 ile 1 arası.
- $\mathbb{1}[\cdot]$: içindeki koşul doğruysa 1, değilse 0 olan gösterge. İçteki gösterge her modelin oyunu, dıştaki "oyların yarıdan fazlası pozitif mi?" sorusunu sayar.
- $w_m$: model $m$'nin ağırlığı; eşit ağırlıklı soft voting'de hepsi 1'dir. Örnekteki ağırlıklı versiyonda lojistik regresyona 2, diğerlerine 1 verildi.
- $\hat p_{\text{soft}}(x)$: topluluğun olasılığı; 0,5 ve üstü pozitif sınıf demektir.

**El örneği: dört e-posta, üç model.** Bir spam filtresinde lojistik regresyon, random forest ve k-NN, dört e-postanın spam olma olasılığını şöyle tahmin ediyor. Sadece üçüncü e-posta gerçekten spam.

| E-posta | Lojistik | Forest | k-NN | Gerçek |
|---|---|---|---|---|
| 1 | 0,55 | 0,52 | 0,10 | spam değil |
| 2 | 0,80 | 0,30 | 0,35 | spam değil |
| 3 | 0,40 | 0,45 | 0,95 | spam |
| 4 | 0,20 | 0,60 | 0,15 | spam değil |

**Hard voting:** birinci e-postada lojistik ve forest "spam" der (0,55 ve 0,52, ikisi de 0,5'in üstünde), k-NN "değil" der; çoğunluk "spam" der ve karar yanlış olur. Üçüncü e-postada sadece k-NN "spam" der, çoğunluk "değil" der; yine yanlış. Hard voting dört e-postanın ikisini doğru bilir.

**Soft voting:** ortalama olasılıklar 0,39; 0,483; 0,60; 0,317. Birinci e-postada iki modelin "spam" oyu zayıftı (0,55 ve 0,52, yani neredeyse kararsız), k-NN'in "değil" oyu ise güçlüydü (0,10); ortalama bunu hesaba katar ve 0,39 ile "değil" der. Üçüncü e-postada k-NN'in çok emin "spam" tahmini (0,95), diğer ikisinin kararsız "değil" tahminlerini (0,40 ve 0,45) geçer. Soft voting dördünü de doğru bilir. Fark şuradan gelir: hard voting "0,52" ile "0,99"u aynı oy sayar, soft voting ise ne kadar emin olunduğunu da tartar.

**Ağırlıklı soft voting:** lojistik regresyona 2, diğerlerine 1 ağırlık verelim. Olasılıklar 0,43; 0,5625; 0,55; 0,2875 olur ve dört e-postanın üçü doğru bilinir: ikinci e-postada lojistiğin yanlış ve emin tahmini (0,80) iki kat sayıldığı için sonuç 0,5'in üstüne çıktı. Ağırlık vermek, ağırlık verilen model o gözlemde yanılıyorsa zarar verebilir; ağırlıkları gözle değil, veriyle seçmek gerekir. Bunu yapan yöntem stacking'dir.

Akbank kurs notlarındaki k-en yakın komşu bölümü aynı ayrımı komşular için yapar: çoğunluk oyu "her oyun eşit olduğu demokrasi" gibidir, mesafeye göre ağırlıklı oy ise "hissesi kadar oy veren ortaklar" gibidir. Topluluklarda da eşit oy ile ağırlıklı oy arasındaki seçim aynı mantığa dayanır.

**Hard voting ne zaman işe yarar?** [Bagging sayfasındaki](#bagging) hesap, doğruluğu 0,7 olan **bağımsız** modellerin çoğunluk oyunun 3 modelle 0,784'e, 11 modelle 0,922'ye çıktığını gösterir (Condorcet'nin jüri teoremi). Ama bu "bağımsız" varsayımına bağlıdır; modeller aynı gözlemlerde yanılıyorsa kazanç hızla kaybolur. Bir sonraki bölüm bunu sayılarla gösterir.

**Soft voting'in bir şartı vardır:** olasılıkların **kalibre** olması, yani "0,8" diyen bir modelin gerçekten yaklaşık %80 oranında haklı çıkması. Naive Bayes gibi olasılıkları 0'a ve 1'e yığan bir model, ortalamaya gereğinden büyük etki eder. Python bölümündeki deneyde tam bu oldu: Naive Bayes'in log loss'u 0,5952'ydi ve eşit ağırlıklı soft voting'in doğruluğu (%95,84), en iyi tek modelin (%97,54) bile altında kaldı. *Çözüm:* olasılıkları önce [kalibre](#kalibrasyon) etmek, kötü kalibre edilmiş modele küçük ağırlık vermek ya da ağırlıkları stacking'e öğretmek.

**Regresyonda** oylama yoktur; `VotingRegressor` tahminlerin (ağırlıklı) ortalamasını alır. Fikir soft voting'in aynısıdır.

**Kısaca:** hard voting sınıf oylarını sayar, soft voting olasılıkların ortalamasını alır ve modellerin ne kadar emin olduğunu da hesaba katar; soft voting genellikle daha iyidir ama kalibre olasılıklar ister.

## Ortalama neden işe yarar, ne zaman yaramaz?

İki modelin hatalarını düşünelim. Model A'nın hatası (tahmin eksi gerçek değer) ortalamada sıfır ve standart sapması $\sigma_A$; model B'ninki $\sigma_B$. İki hatanın korelasyonu $\rho$. Topluluk $w \cdot A + (1 - w) \cdot B$ tahmin ederse, hatası da aynı ağırlıklarla birleşir:

$$\text{MSE}(w) = w^2\sigma_A^2 + (1 - w)^2\sigma_B^2 + 2w(1 - w)\rho\,\sigma_A\sigma_B, \qquad w^{*} = \frac{\sigma_B^2 - \rho\,\sigma_A\sigma_B}{\sigma_A^2 + \sigma_B^2 - 2\rho\,\sigma_A\sigma_B}$$

**Terimler:**
- $\sigma_A$, $\sigma_B$: iki modelin hatalarının standart sapması; tahmin edilen değerle aynı birimdedir. Örnekte $\sigma_A = 2$, $\sigma_B = 3$ (örneğin günlük satışta bin adet). Hatanın ortalaması sıfır olduğu için $\sigma^2$, o modelin MSE'sidir: A için 4, B için 9.
- $\rho$: iki modelin hatalarının korelasyonu; −1 ile 1 arası. $\rho = 1$, iki modelin her gözlemde aynı yönde ve orantılı yanıldığı; $\rho = 0$, birinin yanılmasının diğerininki hakkında hiçbir şey söylemediği durumdur.
- $w$: model A'nın ağırlığı; B'nin ağırlığı $1 - w$.
- $2w(1 - w)\rho\sigma_A\sigma_B$: hataların birlikte hareket etmesinden gelen terim. $\rho$ büyüdükçe bu terim büyür ve ortalamanın kazancı azalır.
- $w^{*}$: MSE'yi en küçük yapan ağırlık.

**El örneği.** $\sigma_A = 2$, $\sigma_B = 3$ olsun. Hatalar bağımsızsa ($\rho = 0$), eşit ortalamanın MSE'si $0{,}25 \times 4 + 0{,}25 \times 9 = 3{,}25$'tir: tek başına daha iyi olan A'nın 4'lük MSE'sinden bile düşüktür. En iyi ağırlık $w^{*} = 9/13 \approx 0{,}692$ ve MSE $36/13 \approx 2{,}77$ olur. Daha zayıf olan B'yi eklemek bile hatayı %31 azalttı. Korelasyon $\rho = 0{,}5$ olunca eşit ortalamanın MSE'si $3{,}25 + 2 \times 0{,}25 \times 0{,}5 \times 6 = 4{,}75$'e çıkar ve A'nın tek başına verdiği 4'ten **kötü** olur; ama en iyi ağırlık $w^{*} = 6/7 \approx 0{,}857$ ile MSE 3,86'ya iner. Korelasyon 0,9 olunca formül $w^{*} = 1{,}64$ verir, yani B'ye negatif ağırlık ister: iki model neredeyse aynı yerde yanıldığı için B yeni bir bilgi getirmez. Ağırlıklar 0 ile 1 arasında tutulursa en iyisi sadece A'yı kullanmaktır.

Bu formül, VM 532 ders notlarındaki bagging formülünün iki modelli ve ağırlıklı hâlidir: aynı varyansa ve aralarında $\rho$ korelasyonuna sahip $B$ modelin ortalamasının varyansı $\rho\sigma^2 + (1 - \rho)\sigma^2/B$'dir. Model sayısı artınca ikinci terim küçülür, ama ilk terim, yani ortak hata, hiç küçülmez.

Üç ders çıkıyor. Birincisi, birbirinden farklı hata yapan modelleri birleştirmek, zayıf bir modeli bile değerli kılabilir. İkincisi, iyi ve kötü modeli eşit ağırlıkla birleştirmek, iyi modelden daha kötü sonuç verebilir. Chollet de aynı uyarıyı yapar: basit ortalama, modeller aşağı yukarı eşit iyiyse işe yarar. Üçüncüsü, ağırlıklar veriden öğrenilmelidir; bu da stacking'in işidir.

**Kısaca:** ortalamanın kazancı hataların korelasyonuna bağlıdır; korelasyon düşükse zayıf bir model bile topluluğu iyileştirir, yüksekse kazanç kaybolur ve kötü ağırlıklar topluluğu en iyi tek modelden kötü yapabilir.

## Simülasyon: iki modelin ortalaması

<!-- sim -->

**Grafik nasıl okunur?** Soldaki grafikte yatay eksen model A'nın ağırlığı $w$'dir: 0 "sadece B", 1 "sadece A" demektir. Dikey eksen topluluğun MSE'sidir (hata varyansı, tahmin biriminin karesi). Kalın mavi eğri seçtiğin korelasyondaki MSE'dir; açık mavi ve açık kırmızı kesikli eğriler karşılaştırma için $\rho = 0$ ve $\rho = 0{,}9$ durumlarıdır. Gri noktalı yatay çizgi daha iyi olan tek modelin MSE'sidir: mavi eğri bu çizginin altına iniyorsa topluluk en iyi tek modelden iyidir. Sarı nokta eşit ağırlık, yeşil nokta en iyi ağırlık, pembe halka senin seçtiğin ağırlıktır. Sağdaki grafikte her nokta bir gözlemdir: yatay eksen A'nın, dikey eksen B'nin o gözlemdeki hatasıdır; noktalar kesikli köşegene yaklaştıkça iki model aynı yerde yanılıyordur. Kutucuklar iyi tek modelin ve eşit ortalamanın MSE'sini, en iyi ağırlıktaki MSE'yi ve senin ağırlığınla elde edilen MSE'nin iyi tek modelden yüzde kaç farklı olduğunu verir.

Varsayılan ayarlarda ($\sigma_A = 2$, $\sigma_B = 3$, $\rho = 0{,}5$) eşit ortalama 4,75 ile A'dan (%19) kötüdür; ağırlığı 0,86'ya çekince MSE 3,86'ya iner ve A'yı %4 geçer. Korelasyonu 0'a çek: eşit ortalama bile 3,25'e iner ve en iyi ağırlıkla 2,77'ye ulaşılır. Korelasyonu 0,9'a çıkar: en iyi ağırlık 1 olur, yani B'nin hiçbir katkısı kalmaz. Sonra iki standart sapmayı eşitle (ikisi de 2): bu kez en iyi ağırlık her korelasyonda 0,5'tir ve eşit ortalama hep en iyisidir.

## Stacking: ağırlıkları bir modele öğretmek

Ağırlıkları elle seçmek yerine veriden öğrenebiliriz: temel modellerin tahminlerini yeni bir veri tablosunun sütunları yapıp hedefi bu sütunlardan tahmin eden bir model eğitiriz. Bu ikinci modele **meta-model** denir; yönteme **stacking** ya da **stacked generalization** (Wolpert, 1992) adı verilir.

Ama burada bir tuzak vardır. Murphy'nin kitabı bunu açıkça yazar: ağırlıkları temel modellerin **eğitim verisindeki** tahminleriyle öğrenirsek, en karmaşık model en büyük ağırlığı alır, çünkü eğitim verisini en iyi o ezberlemiştir. Örneğin 1-en yakın komşu modeli, eğitim verisindeki her gözlemin en yakın komşusu kendisi olduğu için eğitimde hiç hata yapmaz. Meta-model bunu görünce bütün ağırlığı ona verir; yeni veride ise o model en kötüsüdür.

Çözüm, meta-modeli temel modellerin **görmedikleri** veride yaptıkları tahminlerle eğitmektir. Murphy bunu birini-dışarıda-bırak (LOOCV) tahminleriyle yazar; pratikte k katlı çapraz doğrulama kullanılır ve bu tahminlere **out-of-fold** (katlama dışı, OOF) tahminler denir:

1. Eğitim verisini k parçaya böl (örneğin 5).
2. Her parça için temel modelleri diğer 4 parçada eğit ve bu parçayı tahmin et. Sonunda her eğitim gözleminin, onu görmemiş bir modelden gelen bir tahmini olur.
3. Meta-modeli bu OOF tahminleri üzerinde eğit.
4. Temel modelleri bütün eğitim verisinde bir kez daha eğit; yeni veride önce bunlar tahmin eder, sonra meta-model bu tahminleri birleştirir.

```mermaid
flowchart LR
  T[Eğitim verisi] --> F[5 katlı bölme]
  F --> O[Her model için out-of-fold tahminler]
  O --> M[Meta-model: OOF tahminlerden hedefi öğrenir]
  T --> B[Temel modeller bütün eğitim verisiyle yeniden eğitilir]
  N[Yeni veri] --> B
  B --> P[Temel tahminler]
  P --> M
  M --> S[Son tahmin]
```

Stacking'in amacı, temel modellerin ağırlıklarını şu ifadeyi küçültecek biçimde seçmektir:

$$\hat w = \arg\min_{w} \sum_{i=1}^{N} L\Big(y_i,\; \sum_{m=1}^{M} w_m\, \hat f_m^{(-k(i))}(x_i)\Big)$$

**Terimler:**
- $N$: eğitim gözlemi sayısı; $y_i$: gözlem $i$'nin gerçek değeri.
- $L$: kayıp fonksiyonu; regresyonda karesel hata, sınıflandırmada log loss.
- $\hat f_m^{(-k(i))}(x_i)$: model $m$'nin, gözlem $i$'nin bulunduğu kat ($k(i)$) **dışarıda bırakılarak** eğitilmiş versiyonunun $x_i$ için tahmini. Üstteki $-k(i)$ işareti, "bu tahmini yapan model $i$'yi görmedi" demektir. Murphy'deki LOOCV versiyonunda her kat tek bir gözlemdir.
- $w_m$: model $m$'nin meta-modeldeki ağırlığı. Meta-model doğrusal bir model olduğunda bu ağırlıklar doğrudan okunabilir; bir sabit terim de eklenebilir.

**Meta-model nasıl seçilir?** Genellikle basit tutulur: regresyonda Ridge ya da negatif olmayan ağırlıklı doğrusal regresyon, sınıflandırmada lojistik regresyon. Breiman (1996), ağırlıkları negatif olmayacak biçimde kısıtlamanın stacking'i daha kararlı yaptığını gösterdi; az önceki $\rho = 0{,}9$ örneğindeki negatif ağırlık isteği, kısıtsız bir meta-modelin nasıl kararsız hâle gelebileceğini gösteriyor. Karmaşık bir meta-model (örneğin derin bir boosting modeli) birkaç sütunluk OOF tablosuna kolayca aşırı uyar. Murphy ayrıca stacking'in, doğru model aday modeller arasında bulunmadığında Bayesçi model ortalamasından (BMA) daha sağlam çalıştığını ve Netflix yarışmasında "The Ensemble" takımının bu yöntemle kazanan takımla aynı skoru elde ettiğini not eder.

**Sızıntı deneyi.** Diyabet verisinde (hastalığın bir yıllık ilerleme skoru, 442 hasta) üç temel model kurdum: Ridge, random forest ve 1-en yakın komşu. Meta-model, negatif olmayan ağırlıklı bir doğrusal regresyon. Meta-model temel modellerin **eğitim verisindeki** tahminleriyle eğitilince ağırlıklar [0; 0; 1] çıktı: bütün ağırlık eğitimde hiç hata yapmayan 1-NN'e gitti ve test RMSE'si 73,12 oldu. Aynı meta-model **OOF** tahminlerle eğitilince ağırlıklar [0,88; 0,48; 0] çıktı: 1-NN'in yeni veride işe yaramadığı anlaşıldı ve sıfır ağırlık aldı; test RMSE'si 56,60'a indi.

**Kısaca:** stacking, temel modellerin ağırlıklarını bir meta-modele öğretir; meta-model mutlaka temel modellerin görmedikleri verideki (out-of-fold) tahminlerle eğitilmelidir, yoksa ezberleyen modele bütün ağırlığı verir.

## Blending: tek bir ayrılmış parçayla stacking

**Blending**, Netflix yarışması ve Kaggle çevresinde yaygınlaşmış bir terimdir. Eğitim verisinin bir kısmı (örneğin %30) ayrılır; temel modeller kalan %70'te eğitilir, ayrılan %30'u tahmin eder ve meta-model bu tahminlerle eğitilir. Out-of-fold tahminlere göre çok daha basittir: her temel model bir kez eğitilir ve sızıntı riski yoktur, çünkü ayrılan parça temel modellerin eğitimine hiç karışmaz. Bedeli şudur: temel modeller verinin sadece %70'ini görür ve meta-model sadece %30'luk bir parçayla eğitilir.

Kaynaklar bu iki terimi her zaman aynı anlamda kullanmaz. Bazı yazılar ve kütüphaneler "blending" kelimesini, ağırlıkları doğrulama verisinde elle ya da basit bir optimizasyonla seçilen ağırlıklı ortalama için kullanır; Chollet'nin kitabındaki "ağırlıkları doğrulama verisinde rastgele arama ya da Nelder-Mead ile bul" önerisi bu anlama yakındır. Bu sayfada blending, meta-modelin tek bir holdout parçasında eğitildiği stacking anlamında kullanılıyor.

Deneyde, diyabet verisinde blending'in RMSE'si 56,21 oldu: stacking (55,29) ve hatta basit ortalamadan (55,92) kötü. 442 hastalık küçük bir veride, verinin %30'unu temel modellerden esirgemek ve meta-modeli 100 kadar gözlemle eğitmek pahalıya patladı. Meme kanseri sınıflandırmasında da blending'in doğruluğu %96,90, log loss'u 0,1091 oldu; stacking'de bu sayılar %97,60 ve 0,0799'du. Blending büyük verilerde (yüz binlerce satır), temel modellerin eğitiminin çok pahalı olduğu ve k katlı tekrarın göze alınamadığı durumlarda mantıklıdır.

**Kısaca:** blending meta-modeli tek bir ayrılmış parçayla eğitir; basit ve hızlıdır ama veriyi bölerek harcar, bu yüzden küçük verilerde stacking'den genellikle kötüdür.

## Deney: tek modeller, oylama, stacking ve blending

**Sınıflandırma: meme tümörü teşhisi** (569 hasta, 30 sayısal özellik). Dört temel model: lojistik regresyon, random forest, k-NN (15 komşu) ve Gaussian Naive Bayes. Bütün sayılar 5 katlı ve 3 kez tekrarlanan çapraz doğrulamanın ortalamasıdır.

| Model | Doğruluk | Log loss |
|---|---|---|
| Lojistik regresyon | 0,9754 | 0,0755 |
| Random forest | 0,9602 | 0,1355 |
| k-NN | 0,9631 | 0,1878 |
| Naive Bayes | 0,9373 | 0,5952 |
| Hard voting | 0,9678 | |
| Soft voting (eşit) | 0,9584 | 0,0995 |
| Soft voting (lojistiğe 2 ağırlık) | 0,9660 | 0,0922 |
| Stacking (meta-model lojistik) | 0,9760 | 0,0799 |
| Blending (70/30) | 0,9690 | 0,1091 |

Tablo nasıl okunur: doğrulukta yüksek, log loss'ta düşük değer iyidir. Hard voting log loss vermez, çünkü olasılık üretmez. Bu veride lojistik regresyon tek başına çok güçlü; stacking doğrulukta onunla aynı düzeyde (0,9760'a karşı 0,9754), log loss'ta biraz geride (0,0799'a karşı 0,0755). Eşit soft voting ise Naive Bayes'in aşırı emin olasılıkları yüzünden en iyi tek modelin altında kaldı. Temel modellerin OOF hatalarının korelasyonu 0,61 ile 0,87 arasındaydı: modeller benzer gözlemlerde yanılıyor, bu da topluluğun kazancını sınırlıyor. Bu, dürüst bir sonuçtur: bir model zaten çok iyiyse ve diğerleri ondan belirgin biçimde kötü ve ona benzer hatalar yapıyorsa, birleştirmek pek bir şey kazandırmaz.

**Regresyon: diyabet ilerleme skoru** (442 hasta, 10 özellik). Üç temel model: Ridge, random forest ve k-NN (20 komşu).

| Model | RMSE |
|---|---|
| Ridge | 58,39 |
| Random forest | 56,46 |
| k-NN | 56,85 |
| VotingRegressor (eşit ortalama) | 55,92 |
| StackingRegressor (meta-model RidgeCV) | 55,29 |
| Blending (70/30) | 56,21 |

Burada üç model birbirine yakın kalitede ve hepsi farklı türde; eşit ortalama bile en iyi tek modeli geçiyor (55,92'ye karşı 56,46), stacking biraz daha iyi (55,29). Meta-modelin öğrendiği ağırlıklar Ridge 0,458, forest 0,251, k-NN 0,592. Ağırlıkların toplamının 1'den büyük olması şaşırtmasın: meta-model bir sabit terimle birlikte eğitildi ve ağırlıkların toplamının 1 olması zorunlu değil.

**Kısaca:** topluluklar, temel modeller benzer kalitede ve farklı türde olduğunda (regresyon örneği) en iyi tek modeli geçti; bir model diğerlerinden çok daha iyiyken (sınıflandırma örneği) stacking sadece onunla aynı düzeyde kaldı.

## Hangisini ne zaman kullanmalı?

| Durum | Öneri |
|---|---|
| Modeller benzer kalitede, hızlı bir kazanç isteniyor | Soft voting ya da VotingRegressor |
| Modellerden biri belirgin biçimde daha iyi | Önce o modeli tek başına dene; topluluk için stacking ya da ağırlıkları doğrulama verisinde öğrenilmiş ağırlıklı ortalama |
| Olasılıklar kalibre değil (Naive Bayes, SVM, ağaçlar) | Önce kalibrasyon; sonra soft voting ya da meta-modeli lojistik regresyon olan stacking |
| Veri küçük (birkaç bin satır ve altı) | Out-of-fold tahminlerle stacking; blending'den kaçın |
| Veri çok büyük, temel modelleri k kez eğitmek pahalı | Blending |
| Yorumlanabilirlik ve canlıda bakım önemli | Az sayıda model, basit meta-model; ağırlıkları raporla |

Şunu da unutmamak gerekir: topluluk her zaman ek karmaşıklık getirir. Canlıda her temel modelin ayrı ayrı izlenmesi, yeniden eğitilmesi ve hepsinin aynı anda tahmin üretmesi gerekir. Kazanç küçükse (sınıflandırma örneğindeki gibi), tek model genellikle daha iyi bir seçimdir.

## Python ile

Aşağıdaki kod yukarıdaki iki deneyi ve sızıntı deneyini tekrar üretiyor. scikit-learn'ün `StackingClassifier` ve `StackingRegressor` sınıfları out-of-fold tahminleri kendileri üretir (`cv=5`); blending ise elle yazıldı.

```python
import numpy as np
import pandas as pd
from sklearn.datasets import load_breast_cancer, load_diabetes
from sklearn.model_selection import (RepeatedStratifiedKFold, RepeatedKFold, cross_validate,
                                     cross_val_predict, KFold, train_test_split)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression, Ridge, RidgeCV
from sklearn.ensemble import (RandomForestClassifier, RandomForestRegressor, VotingClassifier,
                              VotingRegressor, StackingClassifier, StackingRegressor)
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.naive_bayes import GaussianNB
from sklearn.base import clone

# 1) Sınıflandırma: meme tümörü teşhisi, dört farklı temel model
X, y = load_breast_cancer(return_X_y=True)
base = [("logistic", make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))),
        ("forest", RandomForestClassifier(n_estimators=300, random_state=0)),
        ("knn", make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=15))),
        ("bayes", GaussianNB())]
models = dict(base)
models["hard voting"] = VotingClassifier(base, voting="hard")
models["soft voting"] = VotingClassifier(base, voting="soft")
models["weighted soft"] = VotingClassifier(base, voting="soft", weights=[2, 1, 1, 1])
models["stacking"] = StackingClassifier(base, final_estimator=LogisticRegression(max_iter=1000), cv=5)
cv = RepeatedStratifiedKFold(n_splits=5, n_repeats=3, random_state=0)
rows = []
for name, m in models.items():
    scoring = ["accuracy"] if name == "hard voting" else ["accuracy", "neg_log_loss"]
    r = cross_validate(m, X, y, cv=cv, scoring=scoring)
    rows.append((name, r["test_accuracy"].mean(),
                 -r["test_neg_log_loss"].mean() if "test_neg_log_loss" in r else np.nan))
print(pd.DataFrame(rows, columns=["model", "accuracy", "log loss"]).round(4).to_string(index=False))

# 2) Temel modeller ne kadar farklı? Out-of-fold hataların (olasılık - gerçek) korelasyonu
oof = pd.DataFrame({n: cross_val_predict(m, X, y, cv=5, method="predict_proba")[:, 1] - y for n, m in base})
print(oof.corr().round(2))

# 3) Regresyon: diyabet ilerleme skoru, VotingRegressor ve StackingRegressor
Xd, yd = load_diabetes(return_X_y=True)
reg = [("ridge", Ridge(alpha=1.0)),
       ("forest", RandomForestRegressor(n_estimators=300, min_samples_leaf=5, random_state=0)),
       ("knn", make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=20)))]
rmodels = dict(reg)
rmodels["voting (mean)"] = VotingRegressor(reg)
rmodels["stacking (RidgeCV)"] = StackingRegressor(reg, final_estimator=RidgeCV(), cv=5)
rcv = RepeatedKFold(n_splits=5, n_repeats=3, random_state=0)
for name, m in rmodels.items():
    s = cross_validate(m, Xd, yd, cv=rcv, scoring="neg_root_mean_squared_error")["test_score"]
    print(f"{name:20s} RMSE {-s.mean():.2f}")
st = StackingRegressor(reg, final_estimator=RidgeCV(), cv=5).fit(Xd, yd)
print("meta-model weights:", {n: round(float(c), 3) for (n, _), c in zip(reg, st.final_estimator_.coef_)})

# 4) Blending: temel modeller eğitim kısmının %70'inde, meta-model kalan %30'da
def blend_predict(Xtr, ytr, Xte):
    Xa, Xb, ya, yb = train_test_split(Xtr, ytr, test_size=0.3, random_state=0)
    fitted = [clone(m).fit(Xa, ya) for _, m in reg]
    meta = RidgeCV().fit(np.column_stack([m.predict(Xb) for m in fitted]), yb)
    return meta.predict(np.column_stack([m.predict(Xte) for m in fitted]))
b = [np.sqrt(np.mean((blend_predict(Xd[tr], yd[tr], Xd[te]) - yd[te]) ** 2)) for tr, te in rcv.split(Xd)]
print(f"{'blending (70/30)':20s} RMSE {np.mean(b):.2f}")

# 5) Sızıntı tuzağı: meta-model OOF yerine eğitim verisindeki tahminlerle eğitilirse
X_tr, X_te, y_tr, y_te = train_test_split(Xd, yd, test_size=0.3, random_state=1)
deep = [("ridge", Ridge(alpha=1.0)), ("forest", RandomForestRegressor(n_estimators=300, random_state=0)),
        ("knn1", KNeighborsRegressor(n_neighbors=1))]                  # 1-NN eğitim verisini ezberler
fitted = [m.fit(X_tr, y_tr) for _, m in deep]
P_in = np.column_stack([m.predict(X_tr) for m in fitted])           # eğitimde: knn1 kusursuz görünür
P_oof = np.column_stack([cross_val_predict(m, X_tr, y_tr, cv=KFold(5, shuffle=True, random_state=0))
                         for _, m in deep])
P_te = np.column_stack([m.predict(X_te) for m in fitted])
for label, P in [("in-sample predictions", P_in), ("out-of-fold predictions", P_oof)]:
    meta = Ridge(alpha=1e-3, positive=True).fit(P, y_tr)              # negatif olmayan ağırlıklar
    rmse = np.sqrt(np.mean((meta.predict(P_te) - y_te) ** 2))
    print(f"meta-model on {label:24s} weights {meta.coef_.round(2)}  test RMSE {rmse:.2f}")
```

Çıktı:

```
        model  accuracy  log loss
     logistic    0.9754    0.0755
       forest    0.9602    0.1355
          knn    0.9631    0.1878
        bayes    0.9373    0.5952
  hard voting    0.9678       NaN
  soft voting    0.9584    0.0995
weighted soft    0.9660    0.0922
     stacking    0.9760    0.0799
          logistic  forest   knn  bayes
logistic      1.00    0.74  0.75   0.61
forest        0.74    1.00  0.87   0.78
knn           0.75    0.87  1.00   0.76
bayes         0.61    0.78  0.76   1.00
ridge                RMSE 58.39
forest               RMSE 56.46
knn                  RMSE 56.85
voting (mean)        RMSE 55.92
stacking (RidgeCV)   RMSE 55.29
meta-model weights: {'ridge': 0.458, 'forest': 0.251, 'knn': 0.592}
blending (70/30)     RMSE 56.21
meta-model on in-sample predictions    weights [0. 0. 1.]  test RMSE 73.12
meta-model on out-of-fold predictions  weights [0.88 0.48 0.  ]  test RMSE 56.60
```

Kodun önemli noktaları şunlardır. Ölçeklemeye duyarlı modeller (lojistik, k-NN) `make_pipeline` ile ölçekleyiciyle birlikte paketlendi; böylece her katta ölçek sadece o katın eğitim verisiyle hesaplanır. `StackingClassifier` meta-modele varsayılan olarak sınıf olasılıklarını verir (`stack_method="auto"`); istenirse `passthrough=True` ile orijinal özellikler de meta-modele eklenir, ama bu meta-modelin aşırı uyma riskini artırır. Topluluğun kendi performansını ölçerken stacking'in tamamı (OOF üretimi dahil) dış çapraz doğrulamanın içinde çalışır; bu, [hiperparametre sayfasındaki](#hiperparametre) nested CV fikrinin aynısıdır.

## Sık görülen sorunlar ve nasıl çözülür?

**Meta-modelin sızıntıyla eğitilmesi.** Temel modellerin eğitim verisindeki tahminleri meta-modele verilirse ezberleyen model bütün ağırlığı alır. Deneyde test RMSE'si 56,60'tan 73,12'ye çıktı. *Çözüm:* meta-modeli out-of-fold tahminlerle ya da ayrı bir holdout parçasıyla eğitmek; scikit-learn'ün stacking sınıflarını `cv` parametresiyle kullanmak.

**Benzer modelleri birleştirmek.** Aynı algoritmanın farklı tohumlarla eğitilmiş kopyaları, ya da hataları 0,9 korelasyonlu modeller, topluluğa neredeyse hiçbir şey katmaz; Chollet de aynı ağın farklı başlangıçlarla eğitilmiş kopyalarını birleştirmenin değmeyeceğini söyler. *Çözüm:* OOF hatalarının korelasyon matrisine bakmak ve farklı türden modeller (doğrusal, ağaç tabanlı, mesafe tabanlı, sinir ağı) seçmek; farklı özellik kümeleriyle eğitilmiş modeller de çeşitlilik sağlar.

**Kötü bir modelin eşit ağırlıkla topluluğu bozması.** Deneydeki eşit soft voting, Naive Bayes yüzünden en iyi tek modelin altında kaldı. *Çözüm:* ağırlıkları stacking ile öğrenmek, zayıf modeli çıkarmak ya da olasılıklarını önce kalibre etmek.

**Karmaşık meta-modelin aşırı uyması.** Birkaç sütunluk OOF tablosu üzerinde eğitilen derin bir ağaç modeli, gürültüyü öğrenir. *Çözüm:* düzenlileştirilmiş doğrusal meta-model (RidgeCV, LogisticRegression); ağırlıkları negatif olmayacak biçimde kısıtlamak (`positive=True`).

**Topluluğun performansını iyimser ölçmek.** Ağırlıklar ya da model seçimi test verisine bakılarak yapılırsa ölçüm iyimser olur. *Çözüm:* bütün süreci (temel modellerin eğitimi, OOF üretimi, meta-modelin eğitimi) dış çapraz doğrulamanın ya da aramaya karışmamış bir test kümesinin içinde çalıştırmak.

**Zaman serilerinde rastgele kat.** OOF tahminleri rastgele katlarla üretilirse temel modeller geleceği görerek tahmin yapar ve meta-model yanlış ağırlıklar öğrenir. *Çözüm:* OOF tahminlerini zaman sırasına uygun bölmelerle (`TimeSeriesSplit`) üretmek; meta-modeli sadece geçmişe ait OOF tahminleriyle eğitmek ([zaman serisi backtest](#ts-backtest)).

**Canlıda bakım yükü ve gecikme.** Beş modelli bir topluluk, beş modelin ayrı ayrı izlenmesini ve her tahminde hepsinin çalışmasını gerektirir. *Çözüm:* kazancı karmaşıklıkla karşılaştırmak; kazanç küçükse tek modeli seçmek; gerekirse topluluğun tahminlerini tek bir modele öğretmek (**distillation**, damıtma), böylece canlıda tek model çalışır.

**Kısaca:** stacking'in başlıca tehlikeleri sızıntı, birbirine benzeyen modeller, kötü bir modelin eşit ağırlıkla katılması, karmaşık meta-model ve iyimser ölçümdür; OOF tahminler, çeşitli modeller, öğrenilmiş ve kısıtlanmış ağırlıklar, basit meta-model ve dış doğrulama bunları çözer.

## Kendini sına

<details><summary>1. Üç modelin bir gözlem için pozitif sınıf olasılıkları 0,51; 0,51 ve 0,05. Hard ve soft voting ne der?</summary>

Hard voting: iki model 0,5'in üstünde, çoğunluk pozitif. Soft voting: ortalama $(0{,}51 + 0{,}51 + 0{,}05)/3 = 0{,}357$, negatif. İki kararsız oy, bir emin oya karşı hard voting'de kazanır, soft voting'de kaybeder.
</details>

<details><summary>2. İki modelin hata standart sapmaları eşit (σ) ve hataları bağımsız. Eşit ortalamanın MSE'si nedir?</summary>

$0{,}25\sigma^2 + 0{,}25\sigma^2 = 0{,}5\sigma^2$: MSE yarıya iner. Korelasyon $\rho$ olsaydı $0{,}5\sigma^2(1 + \rho)$ olurdu; $\rho = 1$'de hiçbir kazanç kalmaz.
</details>

<details><summary>3. Bir stacking modelinde meta-model bütün ağırlığı en karmaşık temel modele veriyor ve testte sonuç kötü. En olası neden nedir?</summary>

Meta-model, temel modellerin eğitim verisindeki (in-sample) tahminleriyle eğitilmiş. Karmaşık model eğitim verisini ezberlediği için kusursuz görünür. Out-of-fold tahminlerle eğitmek gerekir.
</details>

<details><summary>4. 2.000 satırlık bir veride blending mi stacking mi tercih edilir, neden?</summary>

Stacking. Blending verinin bir kısmını temel modellerden esirger ve meta-modeli küçük bir parçayla eğitir; küçük veride bu kayıp belirgindir. Stacking'de her gözlem hem temel modellerin eğitimine hem meta-modelin eğitimine katkı verir.
</details>

<details><summary>5. Soft voting'e Naive Bayes eklendi ve doğruluk düştü. Ne olmuş olabilir, ne yapmalı?</summary>

Naive Bayes'in olasılıkları 0'a ve 1'e yığılmış (kalibre değil); yanıldığı gözlemlerde bile çok emin olduğu için ortalamayı yanlış yöne çeker. Olasılıkları kalibre etmek, ağırlığını düşürmek ya da ağırlıkları stacking ile öğrenmek gerekir.
</details>

<details><summary>6. İki modelin OOF hata korelasyonu 0,95. İkisini birleştirmek ne kadar fayda sağlar?</summary>

Çok az. Hatalar neredeyse aynı yerde olduğu için ortalama hatayı pek küçültmez; standart sapmaları farklıysa en iyi ağırlık zayıf olana sıfır, hatta negatif ağırlık verir. Çeşitlilik için farklı türden bir model ya da farklı özellikler gerekir.
</details>

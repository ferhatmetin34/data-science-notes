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

Sınıflandırmada, yaygın notasyonla, $b$. ağacın $k$ sınıfı için verdiği olasılık $\hat p_k^{(b)}(x)$ ise topluluğun olasılığı ve tahmini şöyledir:

$$\hat p_k(x) = \frac{1}{B}\sum_{b=1}^{B} \hat p_k^{(b)}(x), \qquad \hat y(x) = \arg\max_k \hat p_k(x)$$

**Terimler:**
- $\hat p_k^{(b)}(x)$: $b$. ağacın, $x$ gözleminin düştüğü yaprakta $k$ sınıfının oranı.
- $\hat p_k(x)$: bütün ağaçların bu olasılıklarının ortalaması; topluluğun $k$ sınıfı için verdiği olasılık.
- $\arg\max_k$: olasılığı en büyük olan sınıf; topluluğun tahmini.

Neden derin ağaçlar? Bagging varyansı azaltır ama bias'ı (modelin sistematik yanlılığını) azaltmaz. Derin ağaçlar düşük bias'lı ama yüksek varyanslıdır; bagging tam olarak bu ikinci sorunu çözer. Sığ ağaçlar ise zaten kararlıdır ama kabadır; onların sorunu bias'tır ve ortalama almak bunu düzeltemez. Sığ ağaçların bias'ını azaltmak [boosting](#boosting) yöntemlerinin işidir.

**Bootstrap, bagging ve boosting arasındaki fark.** Üç isim birbirine benziyor ama üçü farklı şeyler. Bootstrap bir **örnekleme yöntemi**; bagging ve boosting ise birçok modeli birleştiren **ensemble yöntemleri**. Bagging, bootstrap'i kendi içinde kullanır; boosting kullanmak zorunda değildir.

| | Bootstrap | Bagging | Boosting |
|---|---|---|---|
| Ne yapar? | Veriden, seçileni geri koyarak aynı büyüklükte yeni örneklemler çeker | Her bootstrap örnekleminde ayrı bir model eğitir, tahminlerin ortalamasını alır (ya da oylatır) | Modelleri sırayla eğitir; her yeni model, öncekilerin hatalarını düzeltmeye çalışır |
| Model gerekir mi? | Hayır, yalnızca bir istatistik (mean, median, AUC) hesaplanabilir | Evet, birçok model | Evet, birçok model |
| Modeller arasındaki ilişki | – | Birbirinden bağımsız, paralel eğitilebilir | Birbirine bağlı, sırayla eğitilir |
| Amacı | Bir sonucun ne kadar belirsiz olduğunu ölçmek (SE, güven aralığı) | Variance'ı azaltmak | Öncelikle bias'ı azaltmak (variance da azalabilir) |
| Tipik temel model | – | Derin ağaç | Sığ ağaç (stump ya da derinliği 3-6) |
| Çok fazla tekrar ya da ağaç | Daha kesin bir aralık; zararı yok, sadece yavaşlar | Overfitting riski düşük | Overfitting olabilir, early stopping gerekir |
| Örnek | Ortalama için %95 güven aralığı | Random Forest | AdaBoost, GBM, XGBoost, LightGBM |

**Benzetme:** bagging, aynı soruyu birbirinden habersiz 100 kişiye sorup cevaplarının ortalamasını almaktır. Boosting'de kişiler sırayla cevap verir ve her biri öncekilerin yanlışını düzeltmeye odaklanır. Bootstrap ise bu kişilerin her birine, elimizdeki tek veri setinden yerine koyarak çekilmiş biraz farklı bir kopya vermenin yoludur.

**Baştan sona el örneği.** Altı haftalık reklam bütçesi ($x$, bin TL) ve satış ($y$, yüz adet) şöyle olsun: bütçe 1, 2, 3, 4, 5, 6 iken satış 3, 5, 4, 8, 7, 11. Gerçek bagging'de derin ağaçlar ve yüzlerce ağaç kullanılır. Burada her adım elle izlenebilsin diye 3 ağaç ve tek bölmeli ağaç (stump) kullanıyoruz. Her ağaç, kendi örneklemindeki hatayı en çok azaltan tek bir bölme noktası seçer; her yaprağın tahmini, o yaprağa düşen satışların ortalamasıdır.

**1. adım: üç bootstrap örneklemi çek ve her birine bir ağaç kur.**

| Ağaç | Örneklemdeki bütçeler | Hiç seçilmeyenler (OOB) | Bölme noktası | Sol yaprak | Sağ yaprak |
|---|---|---|---|---|---|
| 1 | 1, 4, 4, 5, 6, 6 | 2, 3 | 2,5 | $3$ | $(8 + 8 + 7 + 11 + 11)/5 = 9$ |
| 2 | 1, 2, 3, 3, 6, 6 | 4, 5 | 4,5 | $(3 + 5 + 4 + 4)/4 = 4$ | $11$ |
| 3 | 1, 2, 5, 5, 6, 6 | 3, 4 | 5,5 | $(3 + 5 + 7 + 7)/4 = 5{,}5$ | $11$ |

Üç ağaç aynı veriden geldiği hâlde üç farklı yerden bölüyor, çünkü her biri verinin farklı bir parçasını gördü. Örneğin 1. ağaç 2 ve 3 bütçeli haftaları hiç görmedi.

**2. adım: her ağaçla bütün haftaları tahmin et ve ortalamayı al.**

| Bütçe $x$ | Gerçek satış $y$ | Ağaç 1 | Ağaç 2 | Ağaç 3 | Bagging (ortalama) |
|---|---|---|---|---|---|
| 1 | 3 | 3 | 4 | 5,5 | $12{,}5/3 = 4{,}17$ |
| 2 | 5 | 3 | 4 | 5,5 | 4,17 |
| 3 | 4 | 9 | 4 | 5,5 | $18{,}5/3 = 6{,}17$ |
| 4 | 8 | 9 | 4 | 5,5 | 6,17 |
| 5 | 7 | 9 | 11 | 5,5 | $25{,}5/3 = 8{,}5$ |
| 6 | 11 | 9 | 11 | 11 | $31/3 = 10{,}33$ |
| **SSE** | | 38 | 34 | 17,25 | **12,81** |

**Ne oldu?** Her ağaç tek başına kaba bir "iki basamaklı merdiven" çiziyor ve hatası büyük (SSE 38, 34 ve 17,25). Ortalama ise dört basamaklı, daha yumuşak bir merdiven: bütçe arttıkça tahmin de adım adım artıyor ve hata 12,81'e düşüyor. Bu, üç ağacın en iyisinden bile düşük. Ağaçların hataları farklı yerlerde olduğu için ortalama alınınca kısmen birbirini götürür. Bagging'in bütün fikri budur.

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

**Ekstrapolasyon sorunu.** Ağaçlar eğitimde gördükleri aralığın dışına çıkamaz; random forest da ağaçların ortalaması olduğu için aynı sınıra sahiptir. Bu önemli bir sınır olduğu için ayrıntısını ve çözümlerini aşağıda ayrı bir bölümde ele alıyoruz.

**Özellik önemi.** Random forest'ın `feature_importances_` değeri ağaçlarda azaltılan toplam safsızlığa dayanır; çok değerli özellikleri ve korelasyonlu özellik gruplarını yanıltıcı biçimde gösterebilir. Güvenilir bir önem sıralaması için [permutation importance](#feature-importance) ya da [SHAP](#shap-lime) tercih edilmelidir.

**Ağaç sayısı.** Bagging'de ağaç eklemek overfit'e yol açmaz; yalnızca hesaplama maliyetini artırır ve belli bir noktadan sonra kazanç durur. Genellikle birkaç yüz ağaç yeterlidir. Overfit'i kontrol eden asıl ayarlar ağaçların derinliği, yaprak başına en az gözlem sayısı ve `max_features`'tır.

**Hangi sütunlar sorunlu? (adversarial validation)** Random forest'ın pratik bir kullanımı da eğitim ve test verilerinin birbirine benzeyip benzemediğini kontrol etmektir. Eğitim satırlarına 0, test satırlarına 1 etiketi verilir, iki veri birleştirilir ve bu etiketi tahmin eden bir model kurulur. AUC 0,5'e yakınsa iki veri setinin dağılımları benzerdir; model onları ayırt edemiyordur. AUC yüksekse dağılımlar farklıdır ve modelin en önemli bulduğu değişkenler kaymanın kaynağıdır. Aşağıdaki örnekte test verisindeki tek bir sütunu (x5) kaydırdık; AUC 0,73'e çıkar ve en önemli değişken açık ara x5 olur.

**Kısaca:** random forest eğitim aralığının dışına çıkamaz, kendi önem değerleri yanıltıcı olabilir, ağaç eklemek overfit yapmaz; ayrıca eğitim ve test verilerinin farkını bulmak için de kullanılabilir.

## Ekstrapolasyon sorunu ve nasıl çözülür?

**Sorun.** Bir ağacın her yaprağı, eğitimde o yaprağa düşen gözlemlerin ortalamasını tahmin eder. Bu yüzden bir ağacın, dolayısıyla random forest'ın tahmini hiçbir zaman eğitim verisindeki en büyük hedef değerin üstüne çıkamaz. Somut bir örnek: bir mağaza ürünlerini maliyetin 1,6 katına satıyor. Eğitim verisindeki en pahalı ürünün maliyeti 12.500 TL, satış fiyatı 20.000 TL. Maliyeti 15.625 TL olan yeni bir ürün geldiğinde doğru fiyat $1{,}6 \times 15.625 = 25.000$ TL'dir. Random forest ise bu ürünü, maliyeti en yüksek ürünlerin düştüğü yapraklara gönderir ve en fazla 20.000 TL civarı tahmin eder. Aynı durum zamanla büyüyen her şeyde ortaya çıkar: satışlar her yıl artıyorsa model gelecek yıl için geçmişin en yüksek seviyesinde takılı kalır.

Bu sorunun tek bir çözümü yoktur; durumuna göre aşağıdaki yollardan biri ya da birkaçı birlikte kullanılır.

**1. Hedefi dönüştürmek: seviye yerine oran, fark ya da değişim tahmin etmek.** Ağaçların zorlandığı şey büyüklüğün kendisidir; oranlar ve farklar ise genellikle dar bir aralıkta kalır. Mağaza örneğinde fiyat yerine **fiyat / maliyet** oranını tahmin edersek, bu oran eğitimde de yeni üründe de 1,6 civarındadır. Ağaç oranı rahatça öğrenir ve tahmini maliyetle çarparak $1{,}6 \times 15.625 = 25.000$ TL'ye ulaşırız. Zaman serilerinde aynı fikir, seviye yerine bir önceki döneme göre **farkı** ya da **büyüme oranını** tahmin etmektir: aylık satışlar 100, 110, 120 diye ilerliyorsa ağaç "her ay 10 artış" farkını öğrenir ve son değere ekleyerek 130'u bulur. Trendi önce çıkarıp (detrend) kalanı modellemek de aynı mantıktadır. Artısı: basit ve çoğu zaman çok etkilidir. Eksisi: doğru dönüşümü bulmak alan bilgisi ister ve oran ya da farkın kendisi de eğitimde görülmemiş bir aralığa çıkarsa sorun geri döner.

**2. Hibrit model: trendi doğrusal modele, geri kalanı ağaçlara bırakmak.** Önce, ekstrapolasyon yapabilen basit bir model (doğrusal regresyon ya da [GLM](#glm)) kurulur ve büyük, düzgün eğilimi o öğrenir. Ardından bu modelin artıklarına (gerçek − doğrusal tahmin) bir random forest ya da [gradient boosting](#boosting) modeli uydurulur; ağaçlar doğrusal modelin yakalayamadığı eğrilikleri ve etkileşimleri öğrenir. Son tahmin ikisinin toplamıdır. Mekânsal veride [regression kriging](#geo-interpolasyon) da aynı mantıkla çalışır. Artısı: doğrusal kısım sayesinde eğitim aralığının dışına çıkabilir, ağaç kısmı da esnekliği korur. Eksisi: dışarıdaki tahminin kalitesi tamamen doğrusal kısmın doğru olmasına bağlıdır; gerçek trend doğrusal değilse yanlış yöne ekstrapolasyon yapar.

**3. Yapraklarında doğrusal model olan ağaçlar.** Klasik ağaç her yaprakta sabit bir sayı tahmin eder. **Model ağaçları** (M5 algoritması) ve LightGBM'in `linear_tree=True` seçeneği ise her yaprakta küçük bir doğrusal regresyon kurar. Böylece en uç yapraktaki doğrusal eğim, eğitim aralığının dışına doğru devam eder. Artısı: tek bir model içinde hem ağacın esnekliği hem doğrusal ekstrapolasyon vardır. Eksisi: yaprak başına daha fazla parametre olduğu için aşırı uyuma daha yatkındır, yorumlanması zorlaşır ve uç yapraktaki eğim az veriyle tahmin edildiyse uzak noktalarda abartılı sonuçlar verebilir.

**4. Göreli özellikler kullanmak.** Hedefin yanında özellikler de dönüştürülebilir: mutlak tutar yerine birim fiyat, gelir yerine harcama/gelir oranı, nüfus yerine kişi başı değerler. Göreli özellikler zaman içinde ve farklı ölçeklerde daha kararlı olduğu için yeni gelen gözlemlerin eğitim aralığının içinde kalma olasılığı artar. Artısı: modeli enflasyon ve büyüme gibi ölçek değişimlerine karşı dayanıklı kılar. Eksisi: her problemde anlamlı bir oran bulunmaz ve bazı bilgiler oranlamayla kaybolabilir.

**5. Ekstrapolasyon yapabilen bir modele geçmek ya da onu ensemble'a eklemek.** Doğrusal modeller, GLM'ler ve sinir ağları eğitim aralığının dışına çıkabilir (bu tahminlerin doğru olacağının garantisi yoktur, ama en azından bir eğilimi sürdürürler). Ağaç modelinin tahminiyle bir doğrusal modelin tahminini [stacking](#stacking) ya da basit bir ağırlıklı ortalamayla birleştirmek de bir seçenektir. Artısı: aralık dışındaki girdilerde model tamamen kör kalmaz. Eksisi: aralığın içinde ağaçların doğruluğundan bir miktar ödün verilebilir.

**6. Aralık dışı girdileri tespit etmek ve modeli sık güncellemek.** Bazen en dürüst çözüm, modelin bilmediği bir bölgede olduğunu fark etmektir. Her yeni girdi için özellikler eğitimdeki en küçük ve en büyük değerlerle karşılaştırılır; aralığın dışındaysa tahmin "güvenilmez" diye işaretlenir, bir insana yönlendirilir ya da tahmin yerine bir kural kullanılır. Daha ince bir kontrol için yukarıda anlatılan adversarial validation mantığıyla, yeni verinin eğitim verisinden ne kadar farklı olduğu ölçülebilir. Zamanla değişen verilerde modeli düzenli aralıklarla yeni verilerle yeniden eğitmek de aralığı güncel tutar. Artısı: yanlış tahmini sessizce vermek yerine riski görünür kılar. Eksisi: sorunu çözmez, yalnızca yönetir; işaretlenen durumlar için ayrı bir süreç gerekir.

Aşağıdaki kod, fiyatın maliyete ve doğrusal olmayan bir talep etkisine bağlı olduğu bir veride bu yöntemleri karşılaştırır. Eğitimdeki en yüksek fiyat 21.721 TL'dir; maliyeti 15.000 TL olan, biri düşük biri yüksek talepli iki yeni ürünün gerçek fiyatları 19.856 ve 26.644 TL'dir.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
import lightgbm as lgb

rng = np.random.default_rng(0)
n = 600
maliyet = rng.uniform(1000, 12000, n)                    # TL
talep = rng.uniform(0, 10, n)                             # 0-10 arası talep skoru
markup = 1.3 + 0.5 / (1 + np.exp(-(talep - 5)))           # talep arttıkça kâr marjı artar (doğrusal değil)
fiyat = maliyet * markup * rng.normal(1, 0.03, n)
X = pd.DataFrame({"maliyet": maliyet, "talep": talep})
print("eğitimdeki en yüksek fiyat:", round(fiyat.max()))

yeni = pd.DataFrame({"maliyet": [15000, 15000], "talep": [2, 8]})
gercek = yeni.maliyet * (1.3 + 0.5 / (1 + np.exp(-(yeni.talep - 5))))
print("gerçek fiyat:", gercek.round().tolist())

# 0) Düz random forest
rf = RandomForestRegressor(n_estimators=300, random_state=0).fit(X, fiyat)
print("0) random forest:", rf.predict(yeni).round().tolist())

# 1) Hedefi dönüştür: fiyat yerine fiyat/maliyet oranını tahmin et
rf_oran = RandomForestRegressor(n_estimators=300, random_state=0).fit(X, fiyat / maliyet)
print("1) oran hedefi:", (rf_oran.predict(yeni) * yeni.maliyet).round().tolist())

# 2) Hibrit: trendi doğrusal model, artıkları ağaç öğrensin
lin = LinearRegression().fit(X, fiyat)
rf_art = RandomForestRegressor(n_estimators=300, random_state=0).fit(X, fiyat - lin.predict(X))
print("2) doğrusal + ağaç:", (lin.predict(yeni) + rf_art.predict(yeni)).round().tolist())

# 3) Yapraklarında doğrusal model olan ağaçlar (LightGBM linear_tree)
lt = lgb.LGBMRegressor(linear_tree=True, n_estimators=300, learning_rate=0.05, num_leaves=8,
                       verbose=-1, random_state=0).fit(X, fiyat)
print("3) linear_tree:", lt.predict(yeni).round().tolist())

# 4) Eğitim aralığı dışındaki girdileri işaretle
alt, ust = X.min(), X.max()
disarida = ((yeni < alt) | (yeni > ust)).any(axis=1)
print("4) aralık dışı mı?:", disarida.tolist())
```

Sonuçlar sorunu ve çözümleri açıkça gösterir. Düz random forest iki ürün için 15.738 ve 20.839 TL tahmin eder; yüksek talepli üründe gerçeğin yaklaşık 5.800 TL altında kalır, çünkü eğitimdeki tavana takılmıştır. Oran hedefi 19.595 ve 26.583 TL ile gerçeğe çok yaklaşır. Doğrusal + ağaç hibriti 20.673 ve 25.946 TL, LightGBM'in `linear_tree` seçeneği 20.516 ve 26.984 TL tahmin eder; ikisi de tavanı aşar ama doğrusal kısım talebin doğrusal olmayan etkisini tam yakalayamadığı için oran hedefinden biraz daha uzaktadır. Son satır, iki ürünün de eğitim aralığının dışında olduğunu işaretler; gerçek bir sistemde bu tahminler ek kontrol için ayrılırdı.

**Kısaca:** ağaçlar eğitimde gördükleri hedef aralığının dışına çıkamaz; bu sorun, hedefi oran ya da farka dönüştürerek, trendi doğrusal bir modele bırakan hibrit modellerle, yapraklarında doğrusal model olan ağaçlarla, göreli özelliklerle, ekstrapolasyon yapabilen modelleri işe katarak ve aralık dışı girdileri tespit edip modeli düzenli güncelleyerek yönetilir.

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

<details><summary>7. Bir random forest, bir e-ticaret sitesinin günlük sipariş sayısını tahmin ediyor ve site her yıl %30 büyüyor. Gelecek yılın tahminleri neden düşük çıkar ve nasıl düzeltilir?</summary>

Ağaçlar eğitimde görülen en yüksek sipariş sayısının üstüne çıkamaz; büyüyen bir seride gelecek yıl için geçmişin tavanında takılı kalır. Hedef olarak sipariş sayısının kendisi yerine geçen yılın aynı gününe göre büyüme oranını ya da bir önceki güne göre farkı tahmin etmek, trendi doğrusal bir modele bırakıp ağaçlara yalnızca artıkları öğretmek ya da yapraklarında doğrusal model olan ağaçlar (örneğin LightGBM `linear_tree`) kullanmak bu sorunu giderir.
</details>

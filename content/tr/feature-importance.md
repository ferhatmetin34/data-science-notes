## Bu konu neden var?

Gradient boosting, random forest ya da bir sinir ağı gibi güçlü modeller iyi tahmin yapar ama nasıl karar verdiklerini kendiliğinden anlatmazlar. Bir doğrusal regresyonda "sıcaklık bir derece artınca satış 9 adet artar" diye katsayıyı okuyabiliriz; 300 ağaçtan oluşan bir modelde okuyacak tek bir katsayı yoktur. Bu yüzden bu tür modellere **kara kutu** (black box) denir. Oysa modeli kullanan herkes iki soruyu sorar: "Model en çok hangi bilgilere dayanıyor?" ve "Bir özellik değiştiğinde tahmin nasıl değişiyor?"

Bu sayfadaki yöntemler bu iki soruyu, modelin içini açmadan, yalnızca modele farklı girdiler verip çıktısını izleyerek cevaplar. Bu yüzden her modelde çalışırlar; bunlara **model-agnostic** (modelden bağımsız) yöntemler denir. **Permutation importance** birinci soruya, yani özelliklerin önem sırasına cevap verir. **PDP**, **ICE** ve **ALE** ise ikinci soruya, yani bir özelliğin tahmini nasıl etkilediğine cevap veren grafiklerdir. Hepsi aynı basit fikre dayanır: bir özelliği bilerek değiştir ve modelin tepkisini ölç.

> **Gerçek hayatta:** bir banka, kredi başvurularını değerlendiren bir gradient boosting modeli kullanıyor. Denetçi iki şey soruyor: "Modelin kararlarında gelir mi, yaş mı, geçmiş ödeme davranışı mı daha belirleyici?" ve "Gelir arttıkça onay olasılığı düzenli olarak artıyor mu, yoksa bir noktadan sonra garip bir şekilde düşüyor mu?" İlk soruya permutation importance, ikincisine PDP ve ALE grafikleri cevap verir. İkinci sorudaki "garip düşüş", modelin veride az örnek olan bir bölgede ezberlediğini gösteren önemli bir uyarı olabilir.

**Kısaca:** bu yöntemler, bir kara kutu modelin hangi özelliklere dayandığını ve her özelliğin tahmini nasıl etkilediğini, modele farklı girdiler verip tepkisini ölçerek ortaya çıkarır.

## Örnek: dondurma büfesi

Bütün sayfa boyunca aynı küçük örneği kullanacağız. Bir parktaki dondurma büfesinin günlük satışı iki şeye bağlı: hava sıcaklığı ve parka gelen ziyaretçi sayısı. Sıcak günlerde hem parka daha çok insan gelir hem de gelenlerin daha büyük bir kısmı dondurma alır. Gerçek kural şu olsun: satış $= 0{,}01 \times \text{sıcaklık} \times \text{ziyaretçi}$. Yani 20 derecelik bir günde ziyaretçilerin %20'si, 30 derecelik bir günde %30'u dondurma alıyor.

Modelin bu kuralı mükemmel öğrendiğini varsayalım; böylece yöntemlerin ne söylediğini doğru cevapla karşılaştırabiliriz. Elimizde dört gün var:

| Gün | Sıcaklık (°C) | Ziyaretçi | Satış |
|---|---|---|---|
| A | 5 | 400 | 20 |
| B | 15 | 800 | 120 |
| C | 25 | 1.200 | 300 |
| D | 32 | 1.500 | 480 |

Bu verinin önemli bir özelliği var: sıcaklık ile ziyaretçi sayısı birlikte artıyor, yani güçlü biçimde **korelasyonlu**dur. Soğuk ve kalabalık bir gün ya da sıcak ve bomboş bir gün veride yok. Bu ayrıntı, aşağıda yöntemlerin neden farklı cevaplar verdiğini anlamanın anahtarı olacak.

## Permutation importance: bir özelliği karıştırınca ne kaybederiz?

Bir futbol takımında bir oyuncunun ne kadar önemli olduğunu anlamanın bir yolu, onu sahadan çıkarıp takımın performansının ne kadar düştüğüne bakmaktır. Permutation importance aynı fikri modele uygular, ama özelliği silmek yerine **karıştırır**: o sütundaki değerleri satırlar arasında rastgele yer değiştirir. Böylece özelliğin genel dağılımı aynı kalır, ama her satırdaki değer artık o satıra ait olmaz ve sonuçla bağı kopar. Model o özelliğe çok dayanıyorsa tahminler bozulur ve hata büyür; hiç dayanmıyorsa hata değişmez.

$$FI_j = e_{\text{karışık}, j} - e_{\text{orijinal}}$$

**Terimler:**
- $FI_j$: $j$. özelliğin permutation importance değeri (feature importance). Büyükse model o özelliğe çok dayanıyordur; sıfıra yakınsa hiç dayanmıyordur; negatifse karıştırmak şans eseri hatayı biraz azaltmıştır, yani özellik işe yaramıyordur.
- $e_{\text{orijinal}}$: modelin, veri olduğu gibi verildiğinde ölçülen hatası; örneğin ortalama mutlak hata (MAE) ya da ortalama kare hata (MSE).
- $e_{\text{karışık}, j}$: yalnızca $j$. sütun karıştırıldıktan sonra ölçülen hata. Diğer bütün sütunlar olduğu gibi kalır.
- Bazı kaynaklar farkın yerine oranı ($e_{\text{karışık}} / e_{\text{orijinal}}$) kullanır; ikisi de aynı sıralamayı verir ama oran, farklı hata ölçekleri arasında karşılaştırma yapmayı kolaylaştırır.

**Elle örnek.** Model dört günü de kusursuz tahmin ettiği için orijinal hata sıfırdır. Önce sıcaklık sütununu karıştıralım. Basit olsun diye her güne bir önceki günün sıcaklığını verelim (A'ya D'ninkini, B'ye A'nınkini, ...): sıcaklıklar 32, 5, 15, 25 olur ve ziyaretçiler yerinde kalır. Model artık A gününe "32 derece, 400 ziyaretçi" der ve 128 tahmin eder; gerçek 20'dir. Diğer günler için tahminler 40, 180 ve 375 olur. Dört günün mutlak hatalarının ortalaması 103,25 adettir. Aynı karıştırmayı ziyaretçi sütununa uygularsak tahminler 75, 60, 200 ve 384 olur, ortalama mutlak hata 77,75'tir. Sıcaklığı karıştırmak hatayı daha çok artırdığı için model bu veride sıcaklığa daha çok dayanıyor demektir.

Gerçek uygulamada karıştırma rastgele yapılır ve tek bir karıştırmanın sonucu şansa bağlı olduğu için işlem 10 ile 50 kez tekrarlanır; ortalama ve standart sapma birlikte raporlanır. Önem değerleri genellikle **test verisi** üzerinde hesaplanır. Eğitim verisinde hesaplanırsa, modelin ezberlediği gürültülü bir özellik de önemli görünebilir; çünkü model o özelliği eğitim satırlarını hatırlamak için kullanmıştır.

**İki önemli uyarı.** Birincisi, korelasyonlu özelliklerde karıştırma gerçekte hiç görülmemiş satırlar üretir. Yukarıdaki örnekte A günü "400 ziyaretçili 32 derecelik gün" olmuştur; parkta böyle bir gün hiç yaşanmamıştır. Model böyle bir girdiye karşı ne yapacağını bilmeyebilir ve ölçülen önem, modelin gerçek kullanımdaki davranışını yansıtmaz. İkincisi, iki özellik neredeyse aynı bilgiyi taşıyorsa (örneğin "aylık gelir" ve "yıllık gelir") biri karıştırıldığında model diğerinden aynı bilgiyi alabilir; ikisi de az önemli görünür, oysa birlikte çok önemlidirler. Bu durumda korelasyonlu özellikleri gruplar halinde karıştırmak daha doğru bir tablo verir.

Ağaç modellerinin kendi `feature_importances_` değeri (her özelliğin ağaçlarda azalttığı toplam [safsızlık](#karar-agaci)) ise eğitim verisinde hesaplanır ve çok sayıda farklı değeri olan özellikleri kayırma eğilimindedir; müşteri numarası gibi anlamsız bir sütun bile yüksek önem alabilir. Bu yüzden önem sıralaması için permutation importance daha güvenilir bir varsayılandır. Bir diğer seçenek olan **drop-column importance**, özelliği tamamen çıkarıp modeli yeniden eğitir; en dürüst cevabı verir ama her özellik için modeli baştan eğitmek gerektiği için pahalıdır.

**Kısaca:** permutation importance, bir özelliğin değerleri karıştırıldığında modelin hatasının ne kadar arttığını ölçer; test verisinde, tekrarlı ve korelasyonlu özelliklere dikkat ederek hesaplanmalıdır.

## PDP: herkes aynı değeri alsaydı

Önem sıralaması "sıcaklık önemli" der ama "sıcaklık arttıkça satış nasıl değişiyor?" sorusuna cevap vermez. **Partial dependence plot** (PDP, kısmi bağımlılık grafiği) bu soruyu şöyle bir düşünce deneyiyle cevaplar: "Bütün günler 10 derece olsaydı model ortalama ne tahmin ederdi? Bütün günler 20 derece olsaydı?" Her sıcaklık değeri için bütün satırlarda sıcaklığı o değere sabitleriz, diğer özellikleri olduğu gibi bırakırız, modelin tahminlerinin ortalamasını alırız ve bu ortalamaları bir eğri olarak çizeriz.

$$\hat f_S(x_S) = \frac{1}{n}\sum_{i=1}^{n} \hat f\left(x_S,\ x_C^{(i)}\right)$$

**Terimler:**
- $x_S$: etkisini görmek istediğimiz özelliğin sabitlediğimiz değeri; örnekte sıcaklık için 10, 20, 30 gibi değerler. $S$, incelenen özellik(ler)in kümesidir ve genellikle tek bir özellik içerir.
- $x_C^{(i)}$: $i$. satırın diğer bütün özellikleri (C, "complement", yani geri kalanlar); örnekte $i$. günün ziyaretçi sayısı. Bunlara dokunulmaz.
- $\hat f$: eğitilmiş model; şapka, bunun gerçek kural değil öğrenilmiş bir fonksiyon olduğunu hatırlatır.
- $n$: veri setindeki satır sayısı; örnekte 4 gün.
- $\hat f_S(x_S)$: PDP'nin $x_S$ noktasındaki değeri, yani "herkes bu değeri alsaydı ortalama tahmin".

**Elle örnek.** Sıcaklığı sırayla 0, 10, 20, 30 ve 40 dereceye sabitleyelim. 10 derece için dört günün ziyaretçi sayıları (400, 800, 1.200, 1.500) yerinde kalır ve tahminler $0{,}01 \times 10 \times 400 = 40$, ardından 80, 120 ve 150 olur; ortalama 97,5'tir. 20 derecede tahminler 80, 160, 240 ve 300, ortalama 195'tir. Aynı şekilde 30 derecede 292,5, 40 derecede 390 bulunur. PDP düz bir çizgidir: her 10 derece satışa 97,5 adet ekler, yani derece başına 9,75 adet. Bu eğim, ortalama ziyaretçi sayısının (975) yüzde biridir.

Kategorik bir özellik için PDP daha da basittir: her kategori için bütün satırları o kategoriye zorlar ve ortalama tahmini alırız. Örneğin "gün türü" özelliği hafta içi ve hafta sonu değerlerini alıyorsa iki sayı elde ederiz ve bunları bir çubuk grafikle gösteririz.

**Kısaca:** PDP, incelenen özelliği bütün satırlarda aynı değere sabitleyip ortalama tahmini çizer; böylece o özelliğin tahmin üzerindeki ortalama etkisini tek bir eğriyle gösterir.

## ICE: her satırın kendi çizgisi

PDP bir ortalamadır ve ortalamalar farklılıkları gizler. **Individual conditional expectation** (ICE, bireysel koşullu beklenti) grafiği, ortalamayı almadan önceki çizgileri gösterir: her satır için ayrı bir çizgi çizer. Yani PDP, ICE çizgilerinin ortalamasıdır.

Dondurma örneğinde ICE çizgileri yukarıdaki hesaplarda zaten gizli. A gününün çizgisi 0 derecede 0, 10 derecede 40, 20 derecede 80'dir: derece başına 4 adet. B gününün eğimi derece başına 8, C'ninki 12, D'ninki 15 adettir. Çizgiler birbirinden belirgin biçimde ayrılıp yelpaze gibi açılır. Bunun anlamı şudur: sıcaklığın etkisi günden güne değişiyor ve bu değişimi belirleyen şey o günün ziyaretçi sayısıdır. Kalabalık bir günde bir derece, sakin bir günde bir dereceden çok daha fazla dondurma sattırır.

Bu yelpaze görüntüsü, modelde bir **etkileşim** (interaction) olduğunun en açık işaretidir: bir özelliğin etkisi başka bir özelliğin değerine bağlıdır. Etkileşim olmayan bir modelde bütün ICE çizgileri birbirine paralel olurdu, yalnızca yükseklikleri farklı olurdu. Çizgilerin başlangıç yükseklikleri farklı olduğunda paralellik gözle zor seçilir; bu yüzden her çizgiyi kendi başlangıç noktasından itibaren çizen **merkezlenmiş ICE** (c-ICE) kullanılır. Bu sayfadaki simülasyonda da ICE çizgileri bu şekilde, en düşük değerde sıfırdan başlayacak biçimde çizilmiştir.

**Kısaca:** ICE her satır için ayrı bir etki çizgisi çizer; çizgiler paralel değilse model bir etkileşim öğrenmiştir ve PDP'nin ortalaması bu farklılığı gizler.

## Korelasyon tuzağı: hiç yaşanmamış günler

PDP'nin 30 derecedeki değerini hesaplarken ne yaptığımıza dikkatle bakalım. A gününü, yani 400 ziyaretçili günü, 30 derece olarak modele verdik. Oysa veride 30 derece civarındaki günlerde parka 1.400 civarı kişi gelir; 400 ziyaretçili bir gün ancak kışın yaşanır. "400 ziyaretçili 30 derecelik gün" gerçekte hiç görülmemiş, belki de görülmesi imkânsız bir durumdur. PDP'nin 30 derecedeki değeri, bu tür yapay günlerin ortalamasıdır.

Bunun iki sonucu var. Birincisi, gerçek bir model (gerçek kuralı bilmeyen, veriden öğrenen bir model) bu yapay bölgede hiç örnek görmemiştir ve orada ne tahmin edeceği belirsizdir; PDP bu güvenilmez tahminleri ortalamaya katar. İkincisi, model kusursuz olsa bile PDP'nin cevapladığı soru, çoğu zaman bizim sormak istediğimiz soru değildir. "Gerçek bir sıcak günde bir derece daha artarsa satış ne kadar değişir?" diye sorduğumuzda cevap, o gündeki kalabalık yüzünden derece başına yaklaşık 14 adettir. PDP ise bütün günlerin ortalama kalabalığını kullandığı için her sıcaklıkta derece başına 9,75 adet der. Özellikler arasında korelasyon ne kadar güçlüyse bu iki cevap birbirinden o kadar uzaklaşır.

**Kısaca:** korelasyonlu özelliklerde PDP, gerçekte hiç görülmemiş özellik kombinasyonları üzerinden ortalama alır; bu hem güvenilmez tahminleri hesaba katar hem de etkiyi gerçek durumlardan farklı gösterebilir.

## ALE: yalnızca gerçek komşulara bakmak

**Accumulated local effects** (ALE, birikimli yerel etkiler) grafiği bu sorunu şöyle çözer: bir özelliğin etkisini, yalnızca o özelliğin o değerine gerçekten sahip olan satırlar üzerinde ve yalnızca **küçük bir değişim** için hesaplar. Bir benzetme yapalım. Bir dağ yolunun yükseklik profilini çıkarmak istiyorsun ama haritan yok. Yol boyunca her yüz metrede bir durup "buradan sonraki yüz metrede ne kadar tırmanıyorum?" diye ölçersin; sonra bu küçük tırmanışları toplayarak yolun profilini elde edersin. ALE de özelliğin aralığını küçük parçalara böler, her parçada yalnızca o parçaya düşen gerçek satırlar için "değer parçanın başından sonuna gitseydi tahmin ne kadar değişirdi?" diye sorar ve bu farkları soldan sağa toplar.

$$\hat f_{j,\text{ALE}}(x) = \sum_{k=1}^{k_j(x)} \frac{1}{n_j(k)} \sum_{i:\ x_j^{(i)} \in N_j(k)} \left[\hat f\left(z_{k,j},\ x_{-j}^{(i)}\right) - \hat f\left(z_{k-1,j},\ x_{-j}^{(i)}\right)\right]$$

**Terimler:**
- $N_j(k)$: $j$. özelliğin $k$. aralığı; sınırları $z_{k-1,j}$ ve $z_{k,j}$'dir. Örnekte sıcaklık için 0–10, 10–20, 20–30 ve 30–40 derecelik aralıklar.
- $n_j(k)$: o aralığa gerçekten düşen satır sayısı. Ortalama yalnızca bu satırlar üzerinden alınır; bu, ALE'yi korelasyona dayanıklı yapan kısımdır.
- $x_{-j}^{(i)}$: $i$. satırın $j$ dışındaki bütün özellikleri; örnekte o günün ziyaretçi sayısı.
- Köşeli parantez içindeki fark: satırın özelliği aralığın sonuna taşınınca ve başına taşınınca tahmin arasındaki fark. Bu fark yalnızca özelliğin kendi etkisini ölçer; çünkü diğer özellikler (o günün gerçek ziyaretçisi) iki tahminde de aynıdır.
- $k_j(x)$: $x$ değerine kadar olan aralık sayısı; dıştaki toplam, bu aralıkların katkılarını birikimli olarak toplar.
- Pratikte bu eğri, ortalaması sıfır olacak şekilde **merkezlenir**; böylece değerler "ortalama tahminden fark" olarak okunur. Aşağıdaki elle örnekte anlaşılır olsun diye merkezlemeden, 0 dereceden başlayarak topluyoruz.

**Elle örnek.** Dört günü dört aralığa yerleştirelim: A günü (5 °C) 0–10 aralığına, B (15 °C) 10–20'ye, C (25 °C) 20–30'a, D (32 °C) 30–40'a düşüyor. Birinci aralıkta yalnızca A var: A'yı 10 dereceye taşıyınca tahmin 40, 0 dereceye taşıyınca 0 olur; fark 40'tır. İkinci aralıkta B, 800 ziyaretçisiyle 20 dereceye taşınınca 160, 10 dereceye taşınınca 80 tahmin edilir; fark 80'dir. Üçüncü aralıkta C'nin farkı $360 - 240 = 120$, dördüncü aralıkta D'nin farkı $600 - 450 = 150$'dir. Bunları birikimli toplarsak ALE eğrisi 10 derecede 40, 20 derecede 120, 30 derecede 240, 40 derecede 390 olur.

İki eğriyi yan yana koyalım:

| Sıcaklık | 0 | 10 | 20 | 30 | 40 |
|---|---|---|---|---|---|
| PDP | 0 | 97,5 | 195 | 292,5 | 390 |
| ALE (0'dan birikimli) | 0 | 40 | 120 | 240 | 390 |

İki yöntem 0 ile 40 derece arasındaki toplam değişimde anlaşır, ama bu değişimin **nerede** olduğunda ayrılır. PDP her 10 derecenin aynı katkıyı yaptığını söyler. ALE ise soğuk havada sıcaklığın az (10 derecede 40 adet), sıcak havada çok (son 10 derecede 150 adet) etki ettiğini söyler; çünkü her aralıkta yalnızca o sıcaklıkta gerçekten yaşanmış günlere, yani o sıcaklığın gerçek kalabalığına bakar.

**Bir karşılaştırma daha: M-plot.** Akla gelen bir başka fikir, her sıcaklık aralığındaki gerçek günlerin ortalama tahminini çizmektir (buna **marginal plot**, kısaca M-plot denir). Bu yapay günler üretmez ama başka bir sorunu vardır: sıcak günlerde satışın yüksek olmasının bir nedeni de ziyaretçinin fazla olmasıdır ve M-plot bu etkiyi de sıcaklığa yazar. Yani M-plot "sıcaklığın etkisi"ni değil, "sıcaklık ve onunla birlikte değişen her şeyin toplam etkisi"ni gösterir. ALE farkları kullandığı için bu karışıklıktan kurtulur: bir satırın tahmini aralığın iki ucunda hesaplanırken o satırın ziyaretçi sayısı aynı kalır.

**Kısaca:** ALE, özelliğin aralığını küçük parçalara bölüp her parçada yalnızca gerçek satırlar üzerinden küçük değişimlerin etkisini ölçer ve bunları toplar; korelasyonlu özelliklerde PDP'den daha güvenilirdir.

## Simülasyon: PDP'nin nereye baktığını gör

<!-- sim -->

**Grafikler nasıl okunur?** Soldaki grafikte her gri nokta bir gündür: yatay eksen sıcaklık, dikey eksen ziyaretçi sayısıdır. Kesikli çizgi, PDP'nin o anda değerlendirdiği sıcaklıktır; çizgi üzerindeki halkalar PDP'nin bu sıcaklık için modele verdiği yapay günlerdir. Yeşil halkalar veride benzerleri olan gerçekçi günleri, turuncu halkalar ise hiç görülmemiş kombinasyonları gösterir. Sağdaki grafikte yatay eksen yine incelenen özellik, dikey eksen ise tahmini satıştaki değişimdir (adet). Bütün eğriler en düşük değerde sıfırdan başlayacak şekilde çizilmiştir; böylece "en soğuk günden buraya kadar tahmin ne kadar değişti?" diye okunur. Altta yer alan kutular, soğuk ve sıcak bir günde bir derecelik artışın PDP'ye ve ALE'ye göre etkisini sayıyla verir.

Önce korelasyonu 0,9'da bırak ve PDP'nin 30 derece civarında kullandığı noktaların ne kadarının turuncu olduğuna bak. Sonra korelasyonu sıfıra çek: turuncu halkalar neredeyse kaybolur ve PDP ile ALE aynı eğriyi çizer. Ardından grafiği "PDP ve ICE çizgileri"ne getir ve çizgilerin nasıl yelpaze gibi açıldığını izle. Son olarak "ALE ve aralık katkıları" görünümünde her aralığın kendi katkısının sağa doğru nasıl büyüdüğünü gör.

## Hangi yöntem ne zaman?

| Yöntem | Cevapladığı soru | Kapsam | Korelasyonda |
|---|---|---|---|
| Permutation importance | Model en çok hangi özelliğe dayanıyor? | Global, tek sayı | Yapay satırlar üretir; dikkat |
| PDP | Herkes bu değeri alsaydı ortalama tahmin ne olurdu? | Global, eğri | Yapay satırlar üretir; dikkat |
| ICE | Her bir satır için tahmin nasıl değişirdi? | Lokal, satır başına eğri | Yapay satırlar üretir; etkileşimi gösterir |
| ALE | Gerçek satırlarda küçük bir değişim tahmini ne kadar değiştirir? | Global, eğri | Güvenilir |

Pratikte iyi bir sıra şöyledir: önce permutation importance ile önemli özellikleri belirle, sonra bu özellikler için ALE grafiklerine bak. Özellikler arasında korelasyon zayıfsa PDP de aynı şeyi gösterir ve yorumu daha kolaydır. Etkileşimden şüpheleniyorsan ICE çizgilerine bak. Tek bir tahmini açıklamak gerektiğinde ise [SHAP ve LIME](#shap-lime) gibi yerel yöntemlere geçilir.

Bütün bu yöntemler **modeli** açıklar, gerçek dünyayı değil. PDP "sıcaklık arttıkça model daha çok satış tahmin ediyor" der; "sıcaklığı artırırsak satış artar" demez. Nedensel sonuçlar için [nedensellik](#nedensellik) yöntemleri gerekir.

**Kısaca:** önem sıralaması için permutation importance, etki eğrileri için korelasyon varsa ALE, yoksa PDP, etkileşimi görmek için ICE kullan; ve unutma, bunlar modelin davranışını açıklar, dünyanın nedensel yapısını değil.

## Python ile

Aşağıdaki kod iki yıllık sentetik büfe verisi üretir, bir gradient boosting modeli eğitir, permutation importance'ı hesaplar ve sıcaklık için PDP ile ALE'yi karşılaştırır. Modelin hiçbir şey öğrenemeyeceği bir "gürültü" sütunu da ekledik; sağlıklı bir önem hesabında bu sütunun önemi sıfıra yakın çıkmalıdır.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.inspection import partial_dependence, permutation_importance, PartialDependenceDisplay
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(42)
n = 730
sicaklik = rng.uniform(0, 35, n)
ziyaretci = np.clip(200 + 40 * sicaklik + rng.normal(0, 150, n), 50, None)  # sıcak gün = kalabalık gün
gurultu = rng.normal(0, 1, n)                                                # bilgi taşımayan sütun
satis = 0.01 * sicaklik * ziyaretci + rng.normal(0, 15, n)
X = pd.DataFrame({"sicaklik": sicaklik, "ziyaretci": ziyaretci, "gurultu": gurultu})
X_tr, X_te, y_tr, y_te = train_test_split(X, satis, test_size=0.3, random_state=0)
model = GradientBoostingRegressor(n_estimators=300, max_depth=3, learning_rate=0.05,
                                  random_state=0).fit(X_tr, y_tr)

# 1) Permutation importance: test verisinde, 20 tekrar
pi = permutation_importance(model, X_te, y_te, n_repeats=20, random_state=0,
                            scoring="neg_mean_absolute_error")
print(pd.DataFrame({"MAE artisi": pi.importances_mean, "std": pi.importances_std},
                   index=X.columns).round(1))

# 2) PDP ve kendi yazdığımız basit ALE
def ale(model, X, col, edges):
    out = [0.0]
    for lo, hi in zip(edges[:-1], edges[1:]):
        w = X[(X[col] > lo) & (X[col] <= hi)]          # yalnızca bu aralıktaki gerçek günler
        a, b = w.copy(), w.copy()
        a[col], b[col] = lo, hi
        out.append(out[-1] + (model.predict(b) - model.predict(a)).mean())
    return np.array(out)

edges = np.arange(0, 36, 5)
pd_res = partial_dependence(model, X_tr, ["sicaklik"], grid_resolution=50, kind="average")
pdp = np.interp(edges, pd_res["grid_values"][0], pd_res["average"][0])
print(pd.DataFrame({"sicaklik": edges, "PDP": (pdp - pdp[0]).round(0),
                    "ALE": ale(model, X_tr, "sicaklik", edges).round(0)}))

# 3) PDP ile ICE çizgileri aynı grafikte
PartialDependenceDisplay.from_estimator(model, X_tr, ["sicaklik"], kind="both",
                                        subsample=60, centered=True, random_state=0)
```

Bu veride sıcaklık ile ziyaretçi arasındaki korelasyon yaklaşık 0,94'tür ve model test verisinde $R^2 \approx 0{,}99$'a ulaşır. Permutation importance'ta sıcaklığı karıştırmak ortalama mutlak hatayı yaklaşık 84 adet, ziyaretçiyi karıştırmak yaklaşık 71 adet artırır; gürültü sütununun önemi sıfırdır. PDP ve ALE tablosunda iki eğrinin 5 ile 30 derece arasındaki toplam değişimi benzerdir (yaklaşık 238 ve 213 adet), ama ALE düzgün biçimde hızlanarak yükselirken PDP'de 20 ile 25 derece arasında 100 adetten fazla bir sıçrama görülür. Bu sıçrama, modelin yapay "soğuk ama kalabalık" ya da "sıcak ama boş" günlerde verdiği tahminlerin ortalamaya karışmasının bir izidir.

## Kendini sına

<details><summary>1. Bir özelliğin permutation importance değeri negatif çıktı. Bu ne anlama gelir?</summary>

Özellik karıştırıldığında hata azalmış demektir. Bu, modelin o özellikten fayda görmediğini, ölçülen küçük iyileşmenin de rastgele karıştırmanın şansından kaynaklandığını gösterir. Pratikte sıfır kabul edilir; tekrar sayısını artırmak bu dalgalanmayı görünür kılar.
</details>

<details><summary>2. "Aylık gelir" ve "yıllık gelir" modelde birlikte duruyor ve ikisinin de permutation importance'ı düşük çıktı. Gelir önemsiz mi?</summary>

Hayır. İki sütun aynı bilgiyi taşıdığı için biri karıştırıldığında model aynı bilgiyi diğerinden alabilir ve hata pek artmaz. İkisini birlikte karıştırmak (grup halinde permutation) ya da birini modelden çıkarmak gerçek önemi ortaya çıkarır.
</details>

<details><summary>3. Dört günlük örnekte PDP'nin 10 derecedeki değeri neden 97,5'tir?</summary>

Bütün günlerin sıcaklığı 10 dereceye sabitlenir, ziyaretçiler (400, 800, 1.200, 1.500) yerinde kalır. Tahminler 40, 80, 120 ve 150 olur; bunların ortalaması 97,5'tir.
</details>

<details><summary>4. Bir modelin ICE çizgileri birbirine tamamen paralel. Bu model hakkında ne söyler?</summary>

İncelenen özelliğin etkisi bütün satırlarda aynıdır, yani bu özellik başka bir özellikle etkileşime girmiyor. Bu durumda PDP, tek tek satırların davranışını eksiksiz özetler.
</details>

<details><summary>5. ALE neden korelasyonlu özelliklerde PDP'den daha güvenilirdir?</summary>

PDP her değer için bütün satırları kullanır ve bu, gerçekte görülmemiş kombinasyonlar üretir. ALE ise her aralıkta yalnızca o aralığa gerçekten düşen satırları kullanır ve onları yalnızca aralığın iki ucuna kadar, yani çok az taşır. Ayrıca fark aldığı için, diğer özelliklerin etkisi iki tahminde aynı kalır ve birbirini götürür.
</details>

<details><summary>6. PDP, kredi modelinde "gelir 80 bin TL'nin üstüne çıkınca onay olasılığı düşüyor" gösteriyor. Bu bankanın yüksek gelirli müşterileri cezalandırdığı anlamına mı gelir?</summary>

Önce verinin o bölgede ne kadar dolu olduğuna bakmak gerekir: yüksek gelirli başvuru azsa model orada ezberlemiş olabilir. Korelasyonlu özellikler varsa ALE ile kontrol edilmelidir. Ve her iki durumda da grafik modelin davranışını gösterir, gelirin onay üzerindeki nedensel etkisini değil; bu sonuç bir model sorunu olarak incelenmelidir.
</details>

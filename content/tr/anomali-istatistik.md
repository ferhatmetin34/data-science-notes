## Bu konu neden var?

**Aykırı değer (outlier)** ya da **anomali**, verinin geri kalanından o kadar farklı olan bir gözlemdir ki başka bir mekanizma tarafından üretildiğinden şüphelenilir. Bu tanım Hawkins'e (1980) aittir ve önemli bir noktayı vurgular: aykırı değer yalnızca "büyük" bir sayı değil, verinin olağan üretim sürecine uymayan bir gözlemdir. Kredi kartı dolandırıcılığı, arızalanmak üzere olan bir makinenin sensör ölçümleri, bir ağa yapılan saldırı, hatalı girilmiş bir kayıt ya da beklenmedik bir talep sıçraması bu türden gözlemlerdir.

Anomaliler üç türe ayrılır. **Nokta anomalisi**, tek başına bakıldığında bile olağan dışı olan bir gözlemdir (bir müşterinin tek seferde yüz bin liralık harcaması). **Bağlamsal anomali**, yalnızca belirli bir bağlamda olağan dışıdır (Temmuz'da normal olan 35 derece Ocak'ta anomalidir); zaman serilerinde sık görülür. **Toplu anomali**, tek tek normal görünen gözlemlerin bir arada olağan dışı bir örüntü oluşturmasıdır (her biri küçük ama art arda gelen onlarca para transferi).

Anomali tespiti çoğunlukla **denetimsiz** bir problemdir, çünkü anomaliler nadirdir, çeşitlidir ve çoğu zaman önceden etiketlenmemiştir. Yöntemlerin büyük kısmı her gözleme bir **aykırılık skoru** verir ve bir **eşik** üstündekileri işaretler. Bu bölümün yedi sayfası yöntemleri dayandıkları fikre göre gruplar: bu sayfada istatistiksel testler, uç değer teorisi ile açı ve derinlik tabanlı yöntemler; sonraki sayfalarda doğrusal modeller, yakınlık tabanlı yöntemler, yüksek boyut ve Isolation Forest, denetimli yöntemler, zaman serileri ve değerlendirme.

**Kısaca:** aykırı değer verinin olağan üretim sürecine uymayan gözlemdir; nokta, bağlamsal ve toplu olmak üzere üç türü vardır ve tespit genellikle bir skor ile bir eşikle yapılır.

## Temel kavramlar: skor, eşik, maskeleme ve kırılma noktası

Bir aykırı değer yönteminin çıktısı ya bir etikettir (aykırı ya da değil) ya da bir **skordur**. Skor daha fazla bilgi taşır: gözlemleri aykırılığa göre sıralar ve eşik sonradan, iş ihtiyacına göre seçilebilir. Örneğin bir dolandırıcılık ekibi günde ancak 50 vakayı inceleyebiliyorsa eşik, skoru en yüksek 50 işlemi seçecek şekilde ayarlanır. Verideki aykırı değerlerin beklenen oranına **kirlenme oranı (contamination)** denir; birçok kütüphane eşiği bu oranla belirler.

Klasik istatistiksel yöntemlerin iki tipik hatası vardır. **Maskeleme (masking)**, birden fazla aykırı değerin ortalamayı ve standart sapmayı kendine doğru çekmesi ve bu yüzden hiçbirinin aykırı görünmemesidir. **Batırma (swamping)** ise aykırı değerlerin tahminleri bozması yüzünden normal gözlemlerin aykırı sayılmasıdır. İkisinin de kökü aynıdır: aykırı değerleri bulmak için kullanılan ölçüler aykırı değerlerden etkilenir.

Bir tahmin edicinin bu etkiye ne kadar dayanıklı olduğunu **kırılma noktası (breakdown point)** ölçer: verinin en fazla ne kadarı keyfi olarak bozulursa tahmin hâlâ sınırlı kalır. Ortalamanın kırılma noktası sıfırdır; tek bir gözlem sonsuza götürülürse ortalama da sonsuza gider. Medyanın kırılma noktası %50'dir; verinin yarısından azı bozulduğu sürece medyan normal gözlemlerin arasında kalır. **Sağlam (robust)** yöntemler bu yüzden ortalama ve standart sapma yerine medyan ve benzeri ölçüler kullanır.

**Kısaca:** yöntemler skor üretir, eşik iş ihtiyacına göre seçilir; aykırı değerler ortalama ve standart sapmayı bozduğu için maskeleme ve batırma ortaya çıkar ve kırılma noktası yüksek sağlam ölçüler bu sorunu azaltır.

## Z-skoru ve sınırları

**Z-skoru**, bir gözlemin ortalamadan kaç standart sapma uzakta olduğudur: $z_i = (x_i - \bar x)/s$. Veri normal dağılıyorsa $|z| > 3$ olma olasılığı yaklaşık %0,27'dir ve bu yüzden "üç sigma kuralı" yaygın bir eşiktir. Ancak bu oran, büyük veride ciddi sayıda yanlış alarm demektir: 10 000 normal gözlemde ortalama 27 nokta bu eşiği aşar.

Z-skorunun daha az bilinen bir sınırı vardır. Shiffler (1988), $n$ gözlemlik bir örnekte z-skorunun mutlak değerinin hiçbir zaman $(n-1)/\sqrt{n}$'yi aşamayacağını göstermiştir. Bir kuryenin yedi teslimat süresi (dakika) 12, 13, 14, 15, 15, 16 ve 48 olsun. 48 dakikalık teslimat açıkça olağan dışıdır, ama ortalama 19, standart sapma 12,86 olduğu için z-skoru yalnızca 2,26'dır. Yedi gözlemde ulaşılabilecek en büyük z-skoru zaten $6/\sqrt 7 \approx 2{,}27$'dir; yani $n \le 10$ olan bir örnekte "$|z| > 3$" kuralı hiçbir gözlemi yakalayamaz. Bunun nedeni aykırı değerin kendisinin standart sapmayı şişirmesidir: 48 olmasaydı standart sapma 1,5 olurdu.

Aynı etki birden fazla aykırı değer olduğunda maskelemeye dönüşür. Kurye bir gün de 47 dakikada teslim etmiş olsun. Bu sekiz gözlemde 47 ve 48'in z-skorları 1,58 ve 1,65'e düşer; iki uç değer birbirini gizler.

**Kısaca:** z-skoru ortalama ve standart sapmaya dayandığı için aykırı değerlerin kendisinden etkilenir; küçük örneklerde üç sigma eşiğine ulaşılamaz, birden fazla aykırı değer birbirini maskeler ve büyük veride sabit bir eşik çok yanlış alarm üretir.

## Sağlam z-skoru: medyan ve MAD

**Medyan mutlak sapma (Median Absolute Deviation, MAD)**, gözlemlerin medyandan uzaklıklarının medyanıdır: $\text{MAD} = \operatorname{med}_i |x_i - \operatorname{med}(x)|$. Medyan gibi MAD'in de kırılma noktası %50'dir. Iglewicz ve Hoaglin (1993) bu iki ölçüyle bir **düzeltilmiş z-skoru** önermiştir:

$$M_i = \frac{0{,}6745\,(x_i - \tilde x)}{\text{MAD}}$$

**Terimler:**
- $\tilde x$: örneğin medyanı.
- MAD: medyan mutlak sapma.
- 0,6745: standart normal dağılımın %75. yüzdeliği. Normal dağılımda $\text{MAD} = 0{,}6745\,\sigma$ olduğu için bu çarpan, MAD'i standart sapmayla aynı ölçeğe getirir. Bazı kaynaklar aynı işi $1{,}4826 = 1/0{,}6745$ ile çarparak yapar.

Önerilen eşik $|M_i| > 3{,}5$'tir. Kurye örneğinde medyan 15, MAD 1'dir; 48 dakikalık teslimatın düzeltilmiş z-skoru $0{,}6745 \times 33 / 1 = 22{,}3$'tür ve tartışmasız biçimde aykırıdır. 47 de eklendiğinde iki gözlemin skorları 14,4 ve 14,8 olur; maskeleme yoktur. Bu yöntemin zayıflığı, verinin yarısından fazlası aynı değeri aldığında MAD'in sıfır olması ve skorun tanımsızlaşmasıdır; kesikli ya da çok tekrarlı veride MAD yerine ortalama mutlak sapma ya da $Q_n$, $S_n$ gibi başka sağlam ölçekler kullanılır.

**Kısaca:** düzeltilmiş z-skoru ortalama yerine medyanı, standart sapma yerine 0,6745 ile ölçeklenmiş MAD'i kullanır; aykırı değerlerden neredeyse hiç etkilenmez ve önerilen eşik 3,5'tir.

## IQR ve Tukey çitleri

John Tukey'nin kutu grafiği için önerdiği kural çeyreklikler arası açıklığa (interquartile range, IQR) dayanır. $Q_1$ ve $Q_3$ birinci ve üçüncü çeyreklik, $\text{IQR} = Q_3 - Q_1$ olmak üzere **iç çitler** $Q_1 - 1{,}5\,\text{IQR}$ ve $Q_3 + 1{,}5\,\text{IQR}$, **dış çitler** ise 3 IQR uzaklıktadır. İç çitlerin dışındaki gözlemler olası, dış çitlerin dışındakiler güçlü aykırı değer sayılır.

Kurye örneğinde $Q_1 = 13{,}5$, $Q_3 = 15{,}5$ ve IQR 2'dir; iç çitler 10,5 ve 18,5'tir ve 48 dakika açıkça dışarıdadır. Çeyreklikler de medyan gibi sağlamdır (kırılma noktası %25), bu yüzden yöntem maskelemeye karşı oldukça dayanıklıdır.

1,5 katsayısı normal dağılım için seçilmiştir: normal veride iç çitlerin dışında kalma olasılığı %0,70, dış çitlerin dışında kalma olasılığı yalnızca $2{,}3 \times 10^{-6}$'dır. Veri çarpıksa durum değişir. Lognormal dağılımlı (örneğin gelir ya da işlem tutarı) bir veride gözlemlerin yaklaşık %7,7'si üst çitin dışına düşer; bunların hiçbiri gerçek bir anomali değildir, yalnızca dağılımın uzun sağ kuyruğudur. Bu durumda ya veri önce dönüştürülür (logaritma alınınca oran %0,7'ye iner) ya da çarpıklığı medcouple adlı sağlam bir çarpıklık ölçüsüyle hesaba katan **düzeltilmiş kutu grafiği** (Hubert ve Vandervieren, 2008) kullanılır.

**Kısaca:** Tukey çitleri çeyrekliklerden 1,5 IQR (olası) ya da 3 IQR (güçlü) uzaktaki gözlemleri işaretler; sağlamdır ama normal dağılım için ayarlanmıştır ve çarpık veride dönüşüm ya da düzeltilmiş kutu grafiği gerekir.

## Grubbs testi ve genelleştirilmiş ESD

Önceki yöntemler bir eşik kuralıdır. **Grubbs testi** ise biçimsel bir hipotez testidir: sıfır hipotezi "veride aykırı değer yoktur, bütün gözlemler aynı normal dağılımdan gelir", alternatif hipotez "en uç gözlem bir aykırı değerdir" der. Test istatistiği en büyük mutlak z-skorudur:

$$G = \frac{\max_i |x_i - \bar x|}{s}, \qquad G_{\text{kritik}} = \frac{n-1}{\sqrt n}\sqrt{\frac{t^2_{\alpha/(2n),\,n-2}}{n - 2 + t^2_{\alpha/(2n),\,n-2}}}$$

**Terimler:**
- $G$: en uç gözlemin z-skoru.
- $t_{\alpha/(2n),\,n-2}$: serbestlik derecesi $n-2$ olan t dağılımının üst $\alpha/(2n)$ kritik değeri. $2n$'e bölme, $n$ gözlemden en ucunu seçmenin yarattığı çoklu karşılaştırmayı düzeltir.
- $(n-1)/\sqrt n$: Shiffler sınırı; kritik değer hiçbir zaman bunu aşmaz.

Kurye örneğinde $n = 7$, $\alpha = 0{,}05$ için $t \approx 4{,}38$ ve $G_{\text{kritik}} \approx 2{,}02$'dir. Gözlenen $G = 2{,}26$ bu değeri aştığı için 48 dakika %5 düzeyinde aykırı değer kabul edilir. Z-skorunun 3'ü aşamadığı yerde Grubbs testi doğru sonuca ulaşır, çünkü kritik değeri örnek büyüklüğüne göre ayarlanmıştır.

Grubbs testi tek bir aykırı değer için tasarlanmıştır ve iki aykırı değer olduğunda maskelenir. Rosner'in (1983) **genelleştirilmiş ESD (Extreme Studentized Deviate) testi** bunu çözer. Önce en fazla $r$ aykırı değer olabileceği varsayılır. En uç gözlem için $R_1$ istatistiği hesaplanır, gözlem çıkarılır, ortalama ve standart sapma kalan veriden yeniden hesaplanır ve bu işlem $r$ kez tekrarlanır. Her adımın kritik değeri $\lambda_i$, Grubbs formülünün kalan örnek büyüklüğüyle hesaplanmış hâlidir. Aykırı değer sayısı, $R_i > \lambda_i$ koşulunu sağlayan **en büyük** $i$'dir. Ara adımlarda koşul sağlanmasa bile son sağlayan adıma kadar bütün gözlemler aykırı sayılır; bu, maskelemeyi aşan kilit ayrıntıdır.

Bu testlerin ortak varsayımı normal dağılımdır. Kalın kuyruklu ya da çarpık veride normal gözlemleri de reddederler; aşağıdaki simülasyonda t dağılımlı veride hiç aykırı değer eklenmediği hâlde ESD iki ile dört gözlemi işaretler.

**Kısaca:** Grubbs testi en uç gözlemin z-skorunu, örnek büyüklüğüne göre düzeltilmiş bir t kritik değeriyle karşılaştırır; genelleştirilmiş ESD bunu adım adım tekrarlayarak birden fazla aykırı değeri maskelemeden bulur; ikisi de normallik varsayar.

## Çok değişkenli aykırı değerler: Mahalanobis uzaklığı ve MCD

Bazı aykırı değerler hiçbir değişkende tek başına uç değildir, ama değişkenler arasındaki ilişkiyi bozar. Bir evin standartlaştırılmış elektrik ve su tüketimi arasındaki korelasyon 0,8 olsun. (2, 2) noktası iki tüketimde de yüksek ama birbiriyle uyumludur; (1,5; −1,5) noktası ise her iki değişkende daha ılımlı olduğu hâlde ilişkiye aykırıdır (çok elektrik, az su). Öklid uzaklığı ilk noktayı daha uzak bulur (2,83'e 2,12).

**Mahalanobis uzaklığı**, korelasyonu ve ölçek farklarını hesaba katar: $D^2(x) = (x - \mu)^{\top}\Sigma^{-1}(x - \mu)$. Örnekte (2, 2) için $D^2 = 4{,}44$, (1,5; −1,5) için $D^2 = 22{,}5$'tir; ikinci nokta açık farkla daha aykırıdır. Veri $d$ boyutlu normal dağılıyorsa $D^2$, $d$ serbestlik dereceli **ki-kare dağılımına** uyar ve eşik buradan seçilir: iki boyutta %97,5 için 7,38, %99,9 için 13,82. Bu bağlantı [LDA ve QDA](#lda-qda) sayfasındaki Mahalanobis teriminin aynısıdır.

Klasik Mahalanobis uzaklığı ortalama ve kovaryansı bütün veriden hesapladığı için maskelemenin çok değişkenli hâline uğrar: aynı bölgede toplanmış aykırı değerler kovaryansı kendi yönlerine çeker ve uzaklıkları küçülür. Rousseeuw'un (1984) **en küçük kovaryans determinantı (Minimum Covariance Determinant, MCD)** tahmincisi bunu, verinin $h$ gözlemlik (genellikle yarıdan biraz fazla) bir alt kümesini kovaryans determinantı en küçük olacak şekilde seçip ortalama ve kovaryansı yalnızca bu alt kümeden hesaplayarak çözer. Kırılma noktası %50'ye kadar çıkabilir; FAST-MCD algoritması (Rousseeuw ve Van Driessen, 1999) büyük veride bile hızlıdır. Aşağıdaki deneyde 60 kümelenmiş aykırı değer klasik Mahalanobis uzaklığını tamamen körleştirirken MCD hepsini bulur.

**Kısaca:** Mahalanobis uzaklığı değişkenler arası ilişkiyi bozan aykırı değerleri bulur ve normallik altında ki-kare eşiğiyle karşılaştırılır; klasik kovaryans aykırı değerlerle bozulduğu için MCD gibi sağlam bir kovaryans tahmini gerekir.

## Uç değer teorisi

Önceki yöntemlerin çoğu eşiği normal dağılım varsayımından türetir. Oysa anomali tespitinde asıl ilgilenilen şey dağılımın **kuyruğudur** ve kuyruklar normal dağılımdan çoğu zaman çok farklıdır. **Uç değer teorisi (extreme value theory, EVT)**, dağılımın kendisi bilinmese bile uç değerlerin davranışını tanımlayan sınır teoremlerini verir; merkezi limit teoreminin ortalamalar için yaptığını maksimumlar için yapar.

### Blok maksimumları ve GEV

**Fisher-Tippett-Gnedenko teoremi**, bağımsız ve aynı dağılımlı gözlemlerin blok maksimumları (örneğin her günün en yüksek değeri) uygun biçimde ölçeklenince, yakınsadıkları her dağılımın **genelleştirilmiş uç değer (GEV) dağılımı** olduğunu söyler:

$$G(z) = \exp\!\left\{-\left[1 + \xi\,\frac{z - \mu}{\sigma}\right]^{-1/\xi}\right\}$$

**Terimler:**
- $\mu$, $\sigma$: konum ve ölçek parametreleri.
- $\xi$: **şekil parametresi**; kuyruğun kalınlığını belirler. $\xi > 0$ kalın kuyruklu (Fréchet; t, Pareto, finansal kayıplar), $\xi = 0$ üstel kuyruklu (Gumbel; normal, üstel), $\xi < 0$ üstten sınırlı (Weibull; düzgün dağılım) aileye karşılık gelir.

### Eşik aşımları ve GPD

Blok maksimumları her bloktan yalnızca bir gözlem kullandığı için veriyi israf eder. **Pickands-Balkema-de Haan teoremi**, yeterince yüksek bir $u$ eşiğini aşan gözlemlerin aşım miktarlarının ($y = x - u$) **genelleştirilmiş Pareto dağılımına (GPD)** yakınsadığını söyler:

$$H(y) = 1 - \left(1 + \frac{\xi\,y}{\beta}\right)^{-1/\xi}$$

Bu yaklaşıma **eşik aşımı yöntemi (peaks over threshold, POT)** denir. GPD'nin şekil parametresi $\xi$, GEV'deki ile aynıdır. Parametreler eşiği aşan gözlemlerden en çok olabilirlikle tahmin edildikten sonra, aşılma olasılığı $1 - p$ olan bir uç değer şöyle bulunur:

$$x_p = u + \frac{\beta}{\xi}\left[\left(\frac{1 - p}{p_u}\right)^{-\xi} - 1\right]$$

**Terimler:**
- $u$: eşik; genellikle verinin %90–98. yüzdeliği arasında seçilir.
- $p_u$: verinin eşiği aşan kısmının oranı.
- $\beta$, $\xi$: GPD'nin ölçek ve şekil parametreleri.

Formülün mantığı şudur: önce eşiği aşma olasılığı veriden ($p_u$), sonra eşiğin ötesindeki davranış GPD'den gelir. Böylece verinin çok az gözlem içerdiği bölgelerde bile (örneğin binde bir ya da milyonda bir olasılıklı değerler) tutarlı bir tahmin yapılabilir. Eşik seçimi bir dengedir: eşik düşükse GPD yaklaşımı geçersizleşir (yanlılık), yüksekse az gözlem kalır (varyans). Pratikte ortalama artık yaşam grafiğinde doğrusallığın başladığı nokta ya da parametre tahminlerinin eşikten bağımsızlaştığı aralık aranır.

Anomali tespitinde EVT, eşiği "normal dağılımın 3 sigması" gibi keyfi bir kuraldan değil, verinin kendi kuyruğundan belirlemeyi sağlar. Siffer ve arkadaşlarının (2017) **SPOT** algoritması bu fikri akan veriye uygular: GPD parametrelerini her yeni gözlemle günceller ve istenen yanlış alarm olasılığına karşılık gelen eşiği sürekli yeniden hesaplar. Aşağıdaki deneyde kalın kuyruklu bir gecikme verisinde normal varsayımı binde birlik eşiği 7,17 yerine 4,37 olarak tahmin eder, yani hedeflenen binde bir yerine yaklaşık binde altı oranında yanlış alarm üretir; GPD ise 7,08 ile gerçeğe en yakın ve en kararlı tahmini verir.

**Kısaca:** uç değer teorisi, dağılım bilinmese bile maksimumların GEV'e, yüksek bir eşiği aşan değerlerin GPD'ye yakınsadığını söyler; POT yöntemi bu sayede çok nadir olaylar için eşikleri verinin kendi kuyruğundan tahmin eder.

## Açı ve derinlik tabanlı yöntemler

### ABOD: açıların varyansı

Kriegel ve arkadaşlarının (2008) **açı tabanlı aykırı değer tespiti (Angle-Based Outlier Detection, ABOD)** basit bir geometrik gözleme dayanır. Kümenin içindeki bir noktadan diğer noktalara bakıldığında, diğer noktalar her yönde dağılmıştır ve herhangi iki noktaya giden vektörler arasındaki açılar çok değişkendir. Kümenin dışındaki bir noktadan bakıldığında ise bütün diğer noktalar dar bir açı içinde, aynı yönde görünür; açılar birbirine benzer. Bu yüzden ABOD, her A noktası için diğer B ve C noktalarına giden vektörlerin uzaklıkla ağırlıklandırılmış açılarının varyansını hesaplar:

$$\text{ABOF}(A) = \operatorname{Var}_{B, C}\left(\frac{\langle \vec{AB}, \vec{AC}\rangle}{\|\vec{AB}\|^2\,\|\vec{AC}\|^2}\right)$$

**Terimler:**
- $\langle \vec{AB}, \vec{AC}\rangle$: A'dan B'ye ve C'ye giden vektörlerin iç çarpımı; açının kosinüsüyle orantılıdır.
- Paydadaki kareli uzunluklar: uzak noktaların etkisini azaltır.
- Küçük varyans: nokta kümenin dışındadır, aykırıdır.

Yöntemin çekici yanı, uzaklıkların kendisine değil açılara dayanmasıdır; yüksek boyutta uzaklıklar birbirine benzeşirken açılar ayırt edici kalmaya devam eder. Bedeli hesap yüküdür: her nokta için bütün nokta çiftleri gezildiğinden karmaşıklık $O(n^3)$'tür. FastABOD yalnızca en yakın $k$ komşu arasındaki açıları kullanarak bunu azaltır.

### Derinlik: dışbükey zarf soyma ve Tukey derinliği

**Veri derinliği (data depth)**, bir noktanın veri bulutunun ne kadar "içinde" olduğunu ölçen ve medyanın çok değişkenli genellemesini veren bir kavramdır. **Tukey (yarım uzay) derinliği**, noktadan geçen herhangi bir doğrunun (genel olarak hiper düzlemin) bir tarafında kalan en az gözlem sayısıdır. Bulutun ortasındaki bir noktanın her yönde çok komşusu vardır ve derinliği büyüktür; kenardaki bir noktadan geçen bir doğru neredeyse bütün veriyi bir tarafa bırakabilir ve derinlik küçüktür. Derinliği en büyük nokta **Tukey medyanıdır**.

Daha sezgisel bir sürüm **dışbükey zarf soymadır (convex hull peeling)**: verinin dışbükey zarfındaki noktalar birinci katman olarak işaretlenip çıkarılır, kalanların zarfı ikinci katmandır ve bu böyle sürer. Aykırı değerler en dış katmanlarda kalır. Derinlik yöntemleri dağılım varsaymaz ve sağlamdır, ama hesap yükü boyutla çok hızlı arttığı için pratikte iki ya da üç boyutla sınırlıdır.

**Kısaca:** ABOD dışarıdaki bir noktadan bakınca diğer noktaların dar bir açıda göründüğünden yararlanır; derinlik yöntemleri noktanın veri bulutunun ne kadar içinde olduğunu ölçer; ikisi de dağılım varsaymaz ama hesapsal olarak pahalıdır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Z-skoru eşiği | Bazı kaynaklar 2, bazıları 2,5, çoğu 3 kullanır; küçük örnekte 3'e ulaşılamayabileceğinden genellikle söz edilmez | Eşiği örnek büyüklüğüne ve kabul edilebilir yanlış alarm sayısına göre seç; küçük örnekte Grubbs testi kullan |
| MAD'in ölçeklenmesi | Iglewicz ve Hoaglin skoru 0,6745 ile çarpar; diğerleri MAD'i 1,4826 ile çarparak "sağlam standart sapma" elde eder | İkisi aynı şeydir; eşiğin hangi ölçeğe göre verildiğine dikkat et |
| Çeyreklik hesabı | Yazılımlar çeyreklikleri farklı interpolasyon kurallarıyla hesaplar (R'de dokuz tür vardır); küçük örnekte çitler farklı çıkar | Küçük örnekte sonucu tek bir çite bağlama; yöntemi raporla |
| Grubbs testinin yönü | Tek yönlü (yalnızca en büyük ya da en küçük) ve çift yönlü sürümleri vardır; kritik değerdeki $\alpha/n$ ile $\alpha/(2n)$ farkı buradan gelir | Hangi yönde aykırılık arandığına göre sürümü seç |
| "Outlier" ile "anomaly" | İstatistik kaynakları "outlier"ı, makine öğrenmesi kaynakları "anomaly"yi tercih eder; bazıları outlier'ı gürültü, anomaliyi ilginç olay anlamında ayırır | Bağlama bak; bu bölümde iki terim eş anlamlı kullanılıyor |
| EVT eşiği | %90, %95 ya da %98 yüzdelik gibi farklı varsayılanlar önerilir | Eşiği ortalama artık yaşam grafiği ve parametre kararlılığıyla doğrula |

**Kısaca:** z eşiği, MAD'in ölçeği, çeyreklik hesabı, Grubbs'ın yönü, terimlerin kullanımı ve EVT eşiği kaynaktan kaynağa değişir; seçimi raporlamak ve veriyle doğrulamak gerekir.

## Simülasyon: maskeleme ve sağlam ölçüler

Simülasyonda 200 normal gözleme seçtiğin sayıda aykırı değer ekleniyor ve dört yöntemden biri eşiği aşan gözlemleri işaretliyor. Normal verinin dağılımını da değiştirerek yöntemlerin normallik varsayımına ne kadar bağlı olduğunu görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- **Z-skoru, eşik 3, aykırı değerler 6 standart sapma uzakta:** 3 aykırı değer eklenince hepsi yakalanır. 12'ye kadar da yakalanırlar, ama 15 aykırı değerde z-skoru yalnızca 9–12 tanesini bulur, 20'de 0–1, 30'da hiçbirini bulamaz. 30 aykırı değerde standart sapma 1'den yaklaşık 2,2'ye çıkar ve eşik aykırı değerlerin ötesine kayar.
- **Aynı 30 aykırı değerde düzeltilmiş z-skoru (eşik 3,5), IQR çitleri ya da ESD:** üçü de 30'un 30'unu yakalar ve yanlış alarm vermez. ESD 40 aykırı değerde bile hepsini bulur.
- **Aykırı değer eklemeden, IQR 1,5:** normal veride 1–3 yanlış alarm çıkar (yaklaşık %0,7). Dağılımı lognormal yapınca yanlış alarm 9–11'e çıkar; hepsi uzun sağ kuyruktaki normal gözlemlerdir. Düzeltilmiş z-skoru da bu veride 9–10 yanlış alarm verir.
- **Kalın kuyruklu (t) veri, aykırı değer yok:** z-skoru 3–4, ESD 2–4 yanlış alarm verir. Normal varsayan testler kalın kuyruğu aykırılık sanar.

**Kısaca:** az sayıda aykırı değeri bütün yöntemler bulur, ama aykırı değerler çoğaldıkça z-skoru maskelenir; medyan, MAD, IQR ve ESD buna dayanıklıdır, normal olmayan veride ise bütün yöntemler yanlış alarm üretir.

## Python ile

Beş deney yaptık: aykırı değer sayısı arttıkça dört tek değişkenli yöntemin yakalama oranı ve yanlış alarm sayısı, IQR çitlerinin normal olmayan dağılımlardaki yanlış alarm oranı, çok değişkenli aykırı değerlerde tek tek z-skoru, klasik Mahalanobis ve MCD, kalın kuyruklu veride binde birlik eşiğin normal varsayımı, ampirik yüzdelik ve GPD ile tahmini, ve ABOD ile dışbükey zarf soymanın aykırı değerleri bulup bulmadığı.

```python
import numpy as np, pandas as pd
from scipy import stats
from scipy.spatial import ConvexHull
from sklearn.covariance import MinCovDet

def esd(x, r_max, alpha=0.05):
    """Genelleştirilmiş ESD (Rosner 1983): aykırı sayılan gözlemlerin indeksleri."""
    x = np.asarray(x, float); kalan = list(range(len(x))); aday = []; son = 0
    for i in range(1, r_max + 1):
        v = x[kalan]; m, s = v.mean(), v.std(ddof=1)
        j = kalan[int(np.argmax(np.abs(v - m)))]; R = abs(x[j] - m) / s
        n = len(x) - i + 1; t = stats.t.ppf(1 - alpha / (2 * n), n - 2)
        lam = (n - 1) * t / np.sqrt((n - 2 + t**2) * n)
        aday.append(j); kalan.remove(j)
        if R > lam: son = i
    return aday[:son]

def isaretle(x, yontem):
    if yontem == "z > 3":
        return np.abs((x - x.mean()) / x.std(ddof=1)) > 3
    if yontem == "MAD z > 3,5":
        med = np.median(x); mad = np.median(np.abs(x - med))
        return np.abs(0.6745 * (x - med) / mad) > 3.5
    if yontem == "IQR 1,5":
        q1, q3 = np.percentile(x, [25, 75]); return (x < q1 - 1.5 * (q3 - q1)) | (x > q3 + 1.5 * (q3 - q1))
    f = np.zeros(len(x), bool); f[esd(x, 50)] = True; return f

# 1) Maskeleme: 200 normal gözlem + k aykırı değer (6 standart sapma uzakta), 200 tekrar
yontemler = ["z > 3", "MAD z > 3,5", "IQR 1,5", "ESD"]
satir = []
for k in [1, 5, 10, 20, 30]:
    yak = {y: [] for y in yontemler}; yan = {y: [] for y in yontemler}
    for t in range(200):
        r = np.random.default_rng(t)
        x = np.r_[r.normal(0, 1, 200), r.normal(6, 0.3, k)]; gercek = np.r_[np.zeros(200, bool), np.ones(k, bool)]
        for y in yontemler:
            f = isaretle(x, y); yak[y].append(f[gercek].mean()); yan[y].append(f[~gercek].sum())
    satir.append([k] + [f"{np.mean(yak[y]):.2f} / {np.mean(yan[y]):.1f}" for y in yontemler])
print("1) Yakalama oranı / ortalama yanlış alarm sayısı")
print(pd.DataFrame(satir, columns=["aykırı sayısı"] + yontemler).to_string(index=False))

# 2) Normal olmayan veride IQR çitlerinin yanlış alarm oranı (aykırı değer yok, 100 000 gözlem)
r = np.random.default_rng(1)
veri = {"normal": r.normal(size=100000), "lognormal": r.lognormal(0, 1, 100000),
        "log(lognormal)": np.log(r.lognormal(0, 1, 100000)), "t (3 sd)": r.standard_t(3, 100000)}
satir = [[ad, f"{isaretle(v, 'IQR 1,5').mean():.4f}"] for ad, v in veri.items()]
print("\n2) IQR 1,5 çitlerinin dışında kalan normal gözlem oranı")
print(pd.DataFrame(satir, columns=["dağılım", "oran"]).to_string(index=False))

# 3) Çok değişkenli: her koordinatta sıradan, birlikte aykırı noktalar (300 normal + k aykırı)
S = np.array([[1, 0.9], [0.9, 1]]); esik = stats.chi2.ppf(0.975, 2)
satir = []
for k in [15, 40, 60]:
    r = np.random.default_rng(3)
    X = np.vstack([r.multivariate_normal([0, 0], S, 300), r.multivariate_normal([1.5, -1.5], 0.05 * np.eye(2), k)])
    gercek = np.r_[np.zeros(300, bool), np.ones(k, bool)]
    z_tek = (np.abs((X - X.mean(0)) / X.std(0, ddof=1)) > 3).any(axis=1)
    d = X - X.mean(0); m_klasik = np.einsum("ij,jk,ik->i", d, np.linalg.inv(np.cov(X.T)), d) > esik
    m_mcd = MinCovDet(random_state=0).fit(X).mahalanobis(X) > esik
    satir.append([k] + [f"{f[gercek].sum()} / {f[~gercek].sum()}" for f in (z_tek, m_klasik, m_mcd)])
print("\n3) Yakalanan aykırı / yanlış alarm (300 normal nokta, eşik ki-kare %97,5)")
print(pd.DataFrame(satir, columns=["aykırı sayısı", "her değişkende z > 3", "klasik Mahalanobis", "MCD ile Mahalanobis"]).to_string(index=False))

# 4) Uç değer teorisi: kalın kuyruklu gecikme verisinde binde birlik eşik
gercek_q = stats.t.ppf(0.999, 4)
satir = []
hata = {"normal varsayımı": [], "ampirik yüzdelik": [], "GPD (POT)": []}
for t in range(200):
    x = np.random.default_rng(100 + t).standard_t(4, 5000)
    hata["normal varsayımı"].append(x.mean() + stats.norm.ppf(0.999) * x.std(ddof=1))
    hata["ampirik yüzdelik"].append(np.quantile(x, 0.999))
    u = np.quantile(x, 0.95); asim = x[x > u] - u
    xi, _, beta = stats.genpareto.fit(asim, floc=0)
    p_u = (x > u).mean()
    hata["GPD (POT)"].append(u + beta / xi * (((1 - 0.999) / p_u) ** (-xi) - 1))
print(f"\n4) Gerçek %99,9 yüzdelik: {gercek_q:.2f}")
print(pd.DataFrame([[ad, round(np.mean(v), 2), round(np.std(v), 2), round(np.mean(np.abs(np.array(v) - gercek_q)), 2)]
                    for ad, v in hata.items()], columns=["yöntem", "ortalama tahmin", "std", "ortalama mutlak hata"]).to_string(index=False))

# 5) Açı tabanlı (ABOD) ve derinlik tabanlı (dışbükey zarf soyma) skorlar
r = np.random.default_rng(7)
X = np.vstack([r.normal(0, 1, (60, 2)), [[4.5, 4.5], [-5, 1], [0, -5.5]]])
def abod(X):
    skor = []
    for i, a in enumerate(X):
        D = np.delete(X, i, 0) - a; n2 = (D**2).sum(1); deger = []
        for j in range(len(D)):
            for k in range(j + 1, len(D)):
                deger.append(D[j] @ D[k] / (n2[j] * n2[k]))
        skor.append(np.var(deger))
    return np.array(skor)
s = abod(X)
print("\n5) ABOD skoru en düşük 3 nokta:", sorted(np.argsort(s)[:3].tolist()), "(eklenen aykırılar: 60, 61, 62)")
kat = np.zeros(len(X), int); kalan = np.arange(len(X)); seviye = 1
while len(kalan) >= 3:
    zarf = ConvexHull(X[kalan]).vertices; kat[kalan[zarf]] = seviye
    kalan = np.delete(kalan, zarf); seviye += 1
kat[kalan] = seviye
print("   Dışbükey zarf katmanı (1 = en dış): aykırılar", kat[60:].tolist(), "| toplam katman:", kat.max())
```

Çıktı:

```
1) Yakalama oranı / ortalama yanlış alarm sayısı
 aykırı sayısı      z > 3 MAD z > 3,5    IQR 1,5        ESD
             1 1.00 / 0.1  1.00 / 0.1 1.00 / 1.6 1.00 / 0.0
             5 1.00 / 0.0  1.00 / 0.1 1.00 / 1.3 1.00 / 0.0
            10 1.00 / 0.0  1.00 / 0.1 1.00 / 1.1 1.00 / 0.0
            20 0.06 / 0.0  1.00 / 0.0 1.00 / 0.6 1.00 / 0.0
            30 0.00 / 0.0  1.00 / 0.0 1.00 / 0.3 1.00 / 0.0

2) IQR 1,5 çitlerinin dışında kalan normal gözlem oranı
       dağılım   oran
        normal 0.0072
     lognormal 0.0772
log(lognormal) 0.0067
      t (3 sd) 0.0554

3) Yakalanan aykırı / yanlış alarm (300 normal nokta, eşik ki-kare %97,5)
 aykırı sayısı her değişkende z > 3 klasik Mahalanobis MCD ile Mahalanobis
            15                0 / 0             15 / 2              15 / 9
            40                0 / 0             12 / 2              40 / 7
            60                0 / 0              0 / 4              60 / 8

4) Gerçek %99,9 yüzdelik: 7.17
          yöntem  ortalama tahmin  std  ortalama mutlak hata
normal varsayımı             4.37 0.13                  2.81
ampirik yüzdelik             7.00 0.79                  0.65
       GPD (POT)             7.08 0.65                  0.53

5) ABOD skoru en düşük 3 nokta: [60, 61, 62] (eklenen aykırılar: 60, 61, 62)
   Dışbükey zarf katmanı (1 = en dış): aykırılar [1, 1, 1] | toplam katman: 10
```

Sonuçlardan çıkanlar:

- **Maskeleme:** 10 aykırı değere kadar dört yöntem de hepsini yakalar. 20 aykırı değerde z-skorunun yakalama oranı %6'ya, 30'da sıfıra düşer. Düzeltilmiş z-skoru, IQR ve ESD her durumda bütün aykırı değerleri bulur. IQR'nin 1,5 katsayısı 200 normal gözlemde ortalama 0,3–1,6 yanlış alarm verir; ESD ise hiç yanlış alarm vermez, çünkü kritik değeri çoklu karşılaştırmayı hesaba katar.
- **Dağılımın şekli:** normal veride IQR çitlerinin dışına %0,72 düşer, beklenen değere çok yakındır. Lognormal veride bu oran %7,7'ye, t dağılımında %5,5'e çıkar. Logaritma alınınca lognormal veri normale döner ve oran %0,67'ye iner.
- **Çok değişkenli:** aykırı noktalar her değişkende sıradan değerler aldığı için tek tek z-skoru hiçbirini bulamaz. 15 aykırı noktada klasik Mahalanobis hepsini bulur; 40'ta 12'sini, 60'ta hiçbirini bulamaz, çünkü kümelenmiş aykırı değerler ortalamayı ve kovaryansı kendine çeker. MCD her durumda hepsini bulur. MCD'nin 7–9 yanlış alarmı, %97,5 eşiğinin 300 normal noktada beklenen 7,5 yanlış alarmıyla uyumludur; klasik yöntemin daha az yanlış alarm vermesi ise kovaryansın şişmiş olmasından gelir.
- **Uç değer teorisi:** gerçek %99,9 yüzdeliği 7,17 olan kalın kuyruklu veride normal varsayımı ortalama 4,37 tahmin eder ve ortalama 2,81 birim yanılır. Ampirik yüzdelik ortalamada doğrudur (7,00) ama 5000 gözlemde bu yüzdeliğin üstünde yalnızca 5 gözlem kaldığı için değişkendir (standart sapma 0,79). GPD aşımların hepsini kullandığı için hem ortalamada doğru (7,08) hem daha kararlıdır (0,65) ve ortalama mutlak hatası en küçüktür (0,53).
- **Açı ve derinlik:** ABOD skoru en düşük üç nokta, eklenen üç aykırı değerin kendisidir. Dışbükey zarf soyma veriyi on katmana ayırır ve üç aykırı değer en dış katmanda yer alır.

**Kısaca:** z-skoru kalabalık aykırı değerlerde maskelenir, sağlam ölçüler ve ESD maskelenmez; çarpık ya da kalın kuyruklu veride normal varsayan eşikler yanlış alarm üretir; çok değişkenli veride MCD, kuyruk eşiklerinde GPD en güvenilir sonucu verir.

## Sık görülen sorunlar ve nasıl çözülür?

**Aykırı değerler birbirini gizliyor, z-skoru hiçbirini yakalamıyor.** Bu maskelemedir. Ortalama ve standart sapma yerine medyan ve MAD kullan, birden fazla aykırı değer bekleniyorsa genelleştirilmiş ESD testini uygula, çok değişkenli veride MCD tabanlı Mahalanobis uzaklığına geç.

**Çok fazla yanlış alarm çıkıyor.** Veri normal dağılmıyor olabilir ya da veri büyüktür ve sabit bir eşik binlerce gözlemde onlarca alarm üretir. Dağılımı incele, çarpık veriye logaritma ya da Box-Cox dönüşümü uygula, eşiği istenen yanlış alarm oranına göre uç değer teorisiyle belirle ya da eşiği ekibin inceleyebileceği vaka sayısına göre ayarla.

**Küçük örnekte açıkça uç olan bir değer z > 3 kuralını geçmiyor.** $n \le 10$ olduğunda z-skoru matematiksel olarak 3'e ulaşamaz. Grubbs testini ya da düzeltilmiş z-skorunu kullan.

**MAD sıfır çıkıyor ve skor sonsuz oluyor.** Verinin yarısından fazlası aynı değerdedir (örneğin çok sayıda sıfır). Ortalama mutlak sapma, $Q_n$ gibi başka bir sağlam ölçek kullan ya da sıfır olan ve olmayan gözlemleri ayrı ele al.

**Bir değişkende normal görünen kayıtlar birlikte tuhaf.** Tek değişkenli testler değişkenler arası ilişkiyi göremez. Mahalanobis uzaklığı (sağlam kovaryansla), [doğrusal yöntemler](#anomali-dogrusal) ya da [yakınlık tabanlı yöntemler](#anomali-yakinlik) kullan.

**Aykırı değer bulundu, şimdi ne yapmalı?** Silmeden önce nedenini araştır. Ölçüm ya da giriş hatasıysa düzelt ya da çıkar; gerçek ama nadir bir olaysa (büyük bir sipariş, gerçek bir arıza) koru ve gerekiyorsa sağlam yöntemlerle modelle. Anomali tespitinin amacı çoğu zaman bu gözlemlerin kendisini bulmaktır, onları atmak değil.

**Kısaca:** maskelemeye sağlam ölçülerle ve ESD ile, yanlış alarmlara dönüşüm ve uç değer teorisiyle, küçük örneğe Grubbs testiyle, çok değişkenli ilişkilere Mahalanobis ve MCD ile karşı koy ve aykırı değeri silmeden önce nedenini araştır.

## Kendini sına

<details><summary>1. 9 gözlemlik bir örnekte z-skoru en fazla kaç olabilir? "|z| > 3" kuralı bu örnekte işe yarar mı?</summary>

Shiffler sınırı $(n-1)/\sqrt n = 8/3 \approx 2{,}67$'dir. Hiçbir gözlem 3'e ulaşamaz, bu yüzden kural hiçbir aykırı değeri yakalayamaz. Grubbs testi ya da düzeltilmiş z-skoru kullanılmalıdır.
</details>

<details><summary>2. Veriler 20, 21, 22, 22, 23, 24, 60. Medyan, MAD ve 60'ın düzeltilmiş z-skoru nedir?</summary>

Medyan 22'dir. Medyandan uzaklıklar 2, 1, 0, 0, 1, 2, 38; bunların medyanı, yani MAD, 1'dir. 60'ın düzeltilmiş z-skoru $0{,}6745 \times 38 / 1 \approx 25{,}6$'dır ve 3,5 eşiğinin çok üstündedir.
</details>

<details><summary>3. Q₁ = 40, Q₃ = 60 olan bir veride Tukey'nin iç ve dış çitleri nerededir?</summary>

IQR 20'dir. İç çitler $40 - 30 = 10$ ve $60 + 30 = 90$; dış çitler $40 - 60 = -20$ ve $60 + 60 = 120$'dir.
</details>

<details><summary>4. Genelleştirilmiş ESD testinde adım 1'de $R_1 < \lambda_1$, adım 2'de $R_2 > \lambda_2$, adım 3'te $R_3 < \lambda_3$ çıktı. Kaç aykırı değer vardır?</summary>

İki. Aykırı değer sayısı $R_i > \lambda_i$ koşulunu sağlayan en büyük $i$'dir; birinci adımda koşulun sağlanmaması, iki aykırı değerin birbirini maskelemesinden kaynaklanır.
</details>

<details><summary>5. İki boyutlu normal veride Mahalanobis uzaklığının karesi 9 olan bir nokta %97,5 eşiğine göre aykırı mıdır?</summary>

Evet. İki serbestlik dereceli ki-kare dağılımının %97,5 yüzdeliği yaklaşık 7,38'dir ve 9 bu değeri aşar. %99,9 eşiği (13,82) kullanılsaydı aykırı sayılmazdı.
</details>

<details><summary>6. GPD'nin şekil parametresi $\xi$ pozitif çıktı. Bu, verinin kuyruğu hakkında ne söyler ve normal varsayımı eşiği nasıl yanıltır?</summary>

$\xi > 0$, kuyruğun kalın olduğunu (Pareto benzeri, polinom hızında azalan) gösterir. Normal dağılımın kuyruğu üstel hızdan da hızlı incelir; bu yüzden normal varsayımı uç yüzdelikleri olduğundan küçük tahmin eder, eşik fazla düşük kalır ve hedeflenenden çok daha fazla yanlış alarm çıkar.
</details>

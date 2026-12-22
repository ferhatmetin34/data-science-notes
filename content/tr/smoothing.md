## Bu konu neden var?

Bir bakkalın yarın kaç ekmek sipariş edeceğine karar vermesi, bir enerji şirketinin gelecek saatin yükünü planlaması ya da bir depo yöneticisinin önümüzdeki ayın stok ihtiyacını hesaplaması, binlerce seriye her gün, hızlı ve makul doğrulukta tahmin yapmayı gerektirir. **Üstel düzeltme (exponential smoothing)**, geçmiş gözlemlerin ağırlıklı ortalamasını tahmin olarak kullanan ve bu ağırlıkları geçmişe gidildikçe üstel olarak azaltan bir tahmin yöntemleri ailesidir. 1950'lerde Brown, Holt ve Winters'ın stok yönetimi için geliştirdiği bu yöntemler bugün hâlâ en çok kullanılan tahmin araçları arasındadır, çünkü az veriyle çalışırlar, hesapları çok hızlıdır ve büyük tahmin yarışmalarında (M3, M4) karmaşık yöntemlerle başa baş sonuç vermişlerdir.

Bu sayfada en basit tahmin yöntemlerinden başlayıp basit üstel düzeltmeye (SES), trendi ekleyen Holt yöntemine, mevsimi ekleyen Holt-Winters'a ve sonunda bütün bu yöntemleri istatistiksel bir modele dönüştüren **ETS (Error, Trend, Seasonal)** çerçevesine gideceğiz. ETS sayesinde bu yöntemler yalnızca nokta tahmin değil, olasılığa dayalı tahmin aralıkları ve model seçimi için bilgi kriterleri de üretir.

**Kısaca:** üstel düzeltme, yakın geçmişe daha çok ağırlık veren ağırlıklı ortalamalarla tahmin yapar; SES seviyeyi, Holt trendi, Holt-Winters mevsimi izler ve ETS bunları olasılık modeline çevirir.

## Basit tahmin yöntemleri

Üstel düzeltmenin neden gerektiğini görmek için önce iki uç yöntemi düşünelim.

**Naif tahmin (naive forecast)**, gelecekteki bütün dönemler için son gözlenen değeri tahmin olarak kullanır: $\hat y_{T+h} = y_T$. Bu yöntem yalnızca en son bilgiye güvenir ve geçmişin geri kalanını yok sayar. [Rastgele yürüyüş](#duraganlik) için en iyi tahmin budur ve borsa fiyatları gibi serilerde şaşırtıcı ölçüde zor geçilir.

**Ortalama tahmini**, gelecek için bütün geçmişin ortalamasını kullanır: $\hat y_{T+h} = \bar y$. Bu yöntem bütün gözlemlere eşit ağırlık verir; seri sabit bir seviye etrafında oynuyorsa en iyi tahmin budur, ama seviye kaydığında çok yavaş tepki verir.

**Hareketli ortalama tahmini**, son $k$ gözlemin ortalamasını kullanır ve ikisinin arasında bir yerde durur: $\hat y_{T+1} = (y_T + y_{T-1} + \dots + y_{T-k+1})/k$. Burada dikkat: [ayrıştırma](#ts-bilesenler) sayfasındaki merkezî hareketli ortalama trendi bulmak için geleceği de kullanırdı; tahmin için ise yalnızca geçmiş kullanılabilir, yani pencere sonda biter. Hareketli ortalamanın iki zayıflığı vardır: pencerenin içindeki her gözleme eşit ağırlık verir ve pencereden çıkan gözlemin etkisini birden sıfırlar. Dokuz gün önceki bir gözlem tam ağırlık alırken on gün önceki hiç ağırlık almaz; bu keskin geçiş sezgiye aykırıdır.

**Kısaca:** naif tahmin yalnızca son gözleme, ortalama tahmini bütün geçmişe eşit güvenir; hareketli ortalama arada durur ama ağırlıkları keskin biçimde keser.

## Basit üstel düzeltme (SES)

**Basit üstel düzeltme (simple exponential smoothing, SES)**, serinin trendsiz ve mevsimsiz olduğu, yalnızca seviyesinin yavaşça değişebildiği durumlar için geliştirilmiş, seviye tahminini her yeni gözlemle bir önceki seviye tahmini ile o gözlemin ağırlıklı ortalaması olarak güncelleyen yöntemdir:

$$\ell_t = \alpha\,y_t + (1-\alpha)\,\ell_{t-1}, \qquad \hat y_{t+h} = \ell_t$$

**Terimler:**
- $\ell_t$: $t$ anındaki seviye (level) tahmini; serinin "şu anki gerçek düzeyi" hakkındaki en iyi kanaatimiz.
- $y_t$: $t$ anında gözlenen değer.
- $\alpha$: düzeltme katsayısı, $0 < \alpha \le 1$. Yeni gözleme ne kadar güvendiğimizi gösterir. $\alpha = 1$ naif tahmindir; $\alpha$ sıfıra yaklaştıkça yöntem uzun dönem ortalamasına yaklaşır.
- $\hat y_{t+h}$: $h$ adım sonrası için tahmin. SES'te bütün ufuklar için tahmin aynıdır: düz bir çizgi.

### Ağırlıklar neden "üstel"?

Güncelleme denklemini kendi içine tekrar tekrar koyalım. $\ell_{t-1} = \alpha y_{t-1} + (1-\alpha)\ell_{t-2}$ olduğundan:

$$\ell_t = \alpha y_t + \alpha(1-\alpha) y_{t-1} + \alpha(1-\alpha)^2 y_{t-2} + \dots + \alpha(1-\alpha)^{t-1} y_1 + (1-\alpha)^t \ell_0$$

**Terimler:**
- $\alpha(1-\alpha)^j$: $j$ dönem önceki gözlemin ağırlığı. Her adım geriye gidildikçe ağırlık $(1-\alpha)$ ile çarpılır, yani üstel olarak azalır.
- $(1-\alpha)^t \ell_0$: başlangıç seviyesinin kalan etkisi; seri uzadıkça sıfıra iner.
- Bütün ağırlıkların toplamı (başlangıç terimi dahil) 1'dir; dolayısıyla $\ell_t$ gerçekten bir ağırlıklı ortalamadır.

$\alpha = 0{,}3$ için ağırlıklar 0,3; 0,21; 0,147; 0,103; 0,072 diye azalır. Hareketli ortalamanın keskin kesimi yerine yumuşak bir unutma vardır: eski bilgi hiçbir zaman tamamen atılmaz ama etkisi giderek küçülür. Bu ağırlıkların ortalama gecikmesi, yani tahminin dayandığı verinin **ortalama yaşı**, $\sum_j j\,\alpha(1-\alpha)^j = (1-\alpha)/\alpha$'dır. $\alpha = 0{,}3$'te tahmin ortalama 2,3 dönem önceki bilgiye dayanır; $\alpha = 0{,}05$'te 19 dönem önceki bilgiye.

Aynı denklemi bir başka biçimde yazmak da çok öğreticidir. $e_t = y_t - \ell_{t-1}$ bir önceki adımda yaptığımız tahminin hatası ise:

$$\ell_t = \ell_{t-1} + \alpha\,e_t$$

Bu **hata düzeltme biçimidir**: yeni seviye, eski seviyeye son hatanın $\alpha$ kadarı eklenerek bulunur. Tahminimiz düşük kaldıysa seviyeyi biraz yukarı, yüksek kaldıysa biraz aşağı çekeriz. Bu yapı, [Kalman filtresinin](#kalman) güncelleme adımıyla aynıdır; aslında SES, belirli bir durum uzayı modeli için Kalman filtresinin uzun dönemdeki hâlidir.

### Çözümlü örnek: bir fırının kruvasan satışı

Bir fırının altı günlük kruvasan satışı 40, 44, 38, 46, 42, 48 olsun. $\alpha = 0{,}3$ ve başlangıç seviyesi $\ell_0 = 40$ alalım.

1. gün tahmini 40'tır, gözlenen 40; hata 0, seviye 40'ta kalır.
2. gün tahmini 40, gözlenen 44; hata 4. Yeni seviye $40 + 0{,}3 \cdot 4 = 41{,}2$.
3. gün tahmini 41,2, gözlenen 38; hata −3,2. Yeni seviye $41{,}2 - 0{,}96 = 40{,}24$.
4. gün tahmini 40,24, gözlenen 46; hata 5,76. Yeni seviye $40{,}24 + 1{,}728 = 41{,}97$.
5. gün tahmini 41,97, gözlenen 42; hata yaklaşık 0. Seviye 41,98.
6. gün tahmini 41,98, gözlenen 48; hata 6,02. Yeni seviye $41{,}98 + 1{,}81 = 43{,}78$.

Yedinci gün ve sonrası için tahmin 43,78'dir. Seviye tahmini, iniş çıkışları yaklaşık %30 oranında izleyerek 40'tan 43,8'e yükseldi. Bu sayıları statsmodels'ın `SimpleExpSmoothing` sınıfıyla doğruladık.

### α nasıl seçilir?

$\alpha$, eğitim verisinde **bir adım ileri tahmin hatalarının kareleri toplamını** en küçük yapacak biçimde seçilir: $\text{SSE}(\alpha) = \sum_t (y_t - \ell_{t-1})^2$. Bu bir boyutlu bir optimizasyondur ve sayısal olarak çözülür. Sonuç verinin doğasını yansıtır: seviye sabitse küçük bir $\alpha$ (uzun hafıza), seviye sık kayıyorsa büyük bir $\alpha$ (kısa hafıza) seçilir. Simülasyonda sabit seviyeli veride optimum $\alpha = 0{,}05$, ani seviye kaymalı veride $\alpha = 0{,}6$ çıkıyor.

### SES hangi model için en iyidir?

SES'in teorik dayanağı iki eşdeğer biçimde ifade edilir. Birincisi, gözlemin rastgele yürüyen bir seviye ile gürültünün toplamı olduğu **yerel seviye modelidir** (local level model): $y_t = \mu_t + \eta_t$, $\mu_t = \mu_{t-1} + \zeta_t$. Bu modelde en iyi tahmin tam olarak SES'tir ve optimal $\alpha$, seviye şoklarının gürültüye oranıyla belirlenir; seviye çok oynaksa $\alpha$ büyür.

İkincisi, SES ile **ARIMA(0,1,1)** modelinin denkliğidir. Hata düzeltme biçiminden $y_t = \ell_{t-1} + e_t$ ve $\ell_t = \ell_{t-1} + \alpha e_t$ yazılır. Birinci denklemin farkını alıp ikincisini kullanırsak:

$$y_t - y_{t-1} = e_t + (\ell_{t-1} - \ell_{t-2}) - e_{t-1} = e_t - (1-\alpha)\,e_{t-1}$$

Bu tam olarak bir kez farkı alınmış bir MA(1) sürecidir; MA katsayısı $\theta = -(1-\alpha) = \alpha - 1$'dir. Python bölümündeki deneyde aynı seriye SES ve ARIMA(0,1,1) uydurduk: SES $\alpha = 0{,}419$, ARIMA ise $1 + \theta = 0{,}421$ buldu ve iki yöntemin sonraki adım tahminleri aynı çıktı. Bu denklik iki dünyayı birbirine bağlar: üstel düzeltmenin sezgisel formülleri aslında belirli bir istatistiksel modelin optimal tahminleridir.

**Kısaca:** SES seviyeyi son hatanın $\alpha$ kadarıyla günceller; bu, ağırlıkları üstel azalan bir ortalamadır, verinin ortalama yaşı $(1-\alpha)/\alpha$'dır ve yöntem yerel seviye modeli ile ARIMA(0,1,1) için optimaldir.

## Holt yöntemi: trendi eklemek

SES trendli bir seride sistematik olarak geride kalır: seviye her dönem arttığı için tahmin hep bir önceki seviyeyi gösterir ve ileri tahmin düz bir çizgi olur. **Holt'un doğrusal trend yöntemi**, seviyenin yanında bir de **eğimi** (trend) üstel düzeltmeyle izleyen ve tahmini bu eğim boyunca uzatan yöntemdir:

$$\ell_t = \alpha\,y_t + (1-\alpha)(\ell_{t-1} + b_{t-1}), \qquad b_t = \beta\,(\ell_t - \ell_{t-1}) + (1-\beta)\,b_{t-1}, \qquad \hat y_{t+h} = \ell_t + h\,b_t$$

**Terimler:**
- $\ell_t$: seviye. Bir önceki seviyeye bir dönemlik eğim eklenerek yapılan tahmin ($\ell_{t-1} + b_{t-1}$) ile yeni gözlemin ağırlıklı ortalamasıdır.
- $b_t$: eğim (dönem başına artış). Seviyedeki son değişim ($\ell_t - \ell_{t-1}$) ile eski eğimin ağırlıklı ortalamasıdır.
- $\beta$: eğimin düzeltme katsayısı, $0 \le \beta \le 1$. Eğimin yeni bilgiye ne kadar hızlı uyum sağlayacağını belirler.
- $h\,b_t$: $h$ adım ilerideki tahmin, son seviyeden itibaren son eğimle doğrusal olarak uzatılır.

**Çözümlü örnek.** Bir şehirde elektrikli bisiklet kiralama sayısı (bin) ilk beş ayda 20, 24, 27, 31, 36 olsun. $\alpha = 0{,}5$, $\beta = 0{,}4$ alalım; ilk aydan başlangıç seviyesi $\ell_1 = 20$, eğim $b_1 = 4$ kabul edilsin.

- 2. ay: tahmin $20 + 4 = 24$, gözlenen 24. Seviye $0{,}5 \cdot 24 + 0{,}5 \cdot 24 = 24$, eğim $0{,}4 \cdot 4 + 0{,}6 \cdot 4 = 4$.
- 3. ay: tahmin 28, gözlenen 27. Seviye $0{,}5 \cdot 27 + 0{,}5 \cdot 28 = 27{,}5$; eğim $0{,}4 \cdot 3{,}5 + 0{,}6 \cdot 4 = 3{,}8$.
- 4. ay: tahmin 31,3, gözlenen 31. Seviye 31,15; eğim $0{,}4 \cdot 3{,}65 + 0{,}6 \cdot 3{,}8 = 3{,}74$.
- 5. ay: tahmin 34,89, gözlenen 36. Seviye 35,45; eğim 3,96.

Sonraki üç ay için tahminler $35{,}45 + 3{,}96h$: 39,41; 43,37; 47,33. Model, büyümenin ayda yaklaşık 4 bin kiralama olduğunu öğrendi ve bunu ileriye taşıdı.

### Sönümlü trend

Holt yönteminin bir sorunu, son eğimi sonsuza kadar uzatmasıdır. Uzun ufuklarda bu çoğu zaman gerçekçi değildir: hiçbir büyüme sonsuza kadar aynı hızla sürmez. Gardner ve McKenzie'nin (1985) önerdiği **sönümlü trend (damped trend)**, eğimi her adımda $0 < \phi < 1$ olan bir katsayıyla küçültür:

$$\hat y_{t+h} = \ell_t + (\phi + \phi^2 + \dots + \phi^h)\,b_t$$

**Terimler:**
- $\phi$: sönümleme katsayısı. $\phi = 1$ sıradan Holt'tur; $\phi$ küçüldükçe eğim daha hızlı söner. Pratikte genellikle 0,8 ile 0,98 arasında seçilir, çünkü 0,8'in altında sönme çok hızlıdır ve 0,98'in üstünde sıradan Holt'tan ayırt edilemez.
- $\phi + \dots + \phi^h$: ufuk boyunca birikmiş toplam eğim; $h \to \infty$ iken $\phi/(1-\phi)$'ye yakınsar, yani tahmin bir tavana yaklaşır.

Bisiklet örneğinde $\phi = 0{,}8$ alınırsa 1, 2, 3 ve 10 ay sonrası için tahminler 38,62; 41,15; 43,18 ve 49,59 olur ve uzun dönem tavanı $35{,}45 + 4 \cdot 3{,}96 = 51{,}29$'dur. Sönümlü trend, büyük tahmin yarışmalarında en istikrarlı yöntemlerden biri çıkmıştır; çünkü trend gerçekten sürerse kısa vadede doğrusal trende yakın davranır, trend yavaşlarsa uzun vadede aşırı tahminden kaçınır. Simülasyonda yavaşlayan trendli veride sönümlü Holt'un test hatası 2,13, sıradan Holt'unki 3,33'tür; trend gerçekten doğrusal olduğunda ise tersine, sıradan Holt 2,79 ile sönümlü Holt'un 7,04'ünden çok daha iyidir.

**Kısaca:** Holt seviyeyle birlikte eğimi de üstel düzeltmeyle izler ve tahmini bu eğimle uzatır; sönümlü trend eğimi her adımda $\phi$ ile küçülterek uzun vadeli tahminleri bir tavana yaklaştırır.

## Holt-Winters: mevsimi eklemek

**Holt-Winters yöntemi**, Holt'un seviye ve eğimine her mevsim için ayrı bir mevsim etkisi ekleyen ve üçünü de üstel düzeltmeyle güncelleyen yöntemdir. Mevsim etkisi [ayrıştırmadaki](#ts-bilesenler) gibi ya toplamsal (sabit miktar) ya da çarpımsal (sabit oran) olabilir. Toplamsal sürüm:

$$\ell_t = \alpha(y_t-s_{t-m})+(1-\alpha)(\ell_{t-1}+b_{t-1})$$

$$b_t = \beta(\ell_t-\ell_{t-1})+(1-\beta)b_{t-1} \qquad s_t = \gamma(y_t-\ell_{t-1}-b_{t-1})+(1-\gamma)s_{t-m}$$

$$\hat{y}_{t+h} = \ell_t+h\,b_t+s_{t+h-m} \quad (h\le m)$$

**Terimler:**
- $s_t$: $t$ anındaki mevsim etkisi; aynı mevsimin bir önceki değeri $s_{t-m}$'dir (aylık veride bir yıl önceki aynı ay).
- $y_t - s_{t-m}$: mevsimden arındırılmış gözlem; seviye bu arındırılmış değerle güncellenir.
- $y_t - \ell_{t-1} - b_{t-1}$: gözlemin, seviye ve eğimle beklenenden sapması; bu sapma bu mevsimin etkisinin yeni bir ölçümüdür.
- $\gamma$: mevsim etkisinin düzeltme katsayısı. Büyüdükçe mevsim deseni yeni yıllara daha hızlı uyar.
- $m$: mevsim periyodu (aylık veride 12, çeyreklikte 4).
- $s_{t+h-m}$: tahmin edilen dönemin mevsim etkisi; $h > m$ ise aynı mevsimin en son tahmin edilen değeri kullanılır.

Çarpımsal sürümde mevsim etkisi bir orandır: seviye $\alpha(y_t / s_{t-m}) + (1-\alpha)(\ell_{t-1} + b_{t-1})$ ile güncellenir, mevsim $\gamma\,y_t/(\ell_{t-1} + b_{t-1}) + (1-\gamma)s_{t-m}$ ile güncellenir ve tahmin $(\ell_t + h b_t)\,s_{t+h-m}$ olur. Mevsim dalgası seviyeyle birlikte büyüyorsa çarpımsal sürüm uygundur; simülasyonda büyüyen dalgalı veride çarpımsal Holt-Winters'ın test hatası 4,97, toplamsalınki 9,0'dır.

**Bir güncelleme adımı.** Bir dondurmacının haftalık satışında son seviye $\ell = 100$, eğim $b = 2$ ve bu haftanın (kış başı) bir yıl önceki mevsim etkisi $s = -10$ olsun. Bu hafta 95 satılmış ve $\alpha = 0{,}4$, $\beta = 0{,}2$, $\gamma = 0{,}3$. Beklenen satış $100 + 2 - 10 = 92$'ydi; gerçekleşen 3 birim fazla. Yeni seviye $0{,}4 \cdot (95 + 10) + 0{,}6 \cdot 102 = 103{,}2$, yeni eğim $0{,}2 \cdot 3{,}2 + 0{,}8 \cdot 2 = 2{,}24$, bu haftanın yeni mevsim etkisi $0{,}3 \cdot (95 - 102) + 0{,}7 \cdot (-10) = -9{,}1$. Fazla satış üç bileşene paylaştırıldı: seviye biraz yükseldi, eğim biraz arttı ve kış başının mevsim etkisi biraz küçüldü.

**Kısaca:** Holt-Winters seviye, eğim ve mevsim etkisini ayrı katsayılarla güncelleyen üç denklemden oluşur; toplamsal sürüm sabit büyüklükteki, çarpımsal sürüm seviyeyle büyüyen mevsim dalgaları içindir.

## ETS: üstel düzeltmeyi istatistiksel modele çevirmek

Buraya kadarki yöntemler birer **hesaplama kuralıdır**; nokta tahmin üretirler ama tahminin ne kadar belirsiz olduğunu söylemezler ve farklı yöntemleri karşılaştırmak için ortak bir ölçüt sunmazlar. Hyndman, Koehler, Snyder ve Grose (2002), her üstel düzeltme yönteminin bir **durum uzayı modeline** karşılık geldiğini gösterdi. Bu çerçeveye **ETS (Error, Trend, Seasonal)** denir.

**Durum uzayı modeli**, gözlenemeyen bir "durum" vektörünün (burada seviye, eğim ve mevsim etkileri) zaman içinde nasıl değiştiğini ve gözlemlerin bu durumdan nasıl üretildiğini iki denklemle tanımlayan bir model türüdür. ETS'nin özelliği, iki denklemde de **aynı hata teriminin** kullanılmasıdır (tek hata kaynağı, single source of error). En basit model ETS(A,N,N), yani toplamsal hata, trend yok, mevsim yok:

$$y_t = \ell_{t-1} + \varepsilon_t, \qquad \ell_t = \ell_{t-1} + \alpha\,\varepsilon_t, \qquad \varepsilon_t \sim N(0, \sigma^2)$$

**Terimler:**
- Birinci denklem (**gözlem denklemi**): gözlem, bir önceki seviye ile rastgele bir hatanın toplamıdır.
- İkinci denklem (**durum denklemi**): seviye, aynı hatanın $\alpha$ kadarıyla güncellenir.
- $\varepsilon_t$: bağımsız, normal dağılımlı hata; modelin tek rastgele kaynağı.

Bu iki denklem SES'in hata düzeltme biçiminin aynısıdır; tek fark, hatanın artık bir olasılık dağılımına sahip olmasıdır. Bunun üç önemli sonucu vardır.

**Olabilirlik ve parametre tahmini.** Hatalar normal dağılıyorsa verinin olabilirliği yazılabilir; $\alpha$, $\beta$, $\gamma$, $\phi$ ve başlangıç durumları en çok olabilirlikle tahmin edilir.

**Model seçimi.** Olabilirlik sayesinde AIC, AICc ve BIC hesaplanır ve farklı ETS modelleri aynı veride karşılaştırılabilir. Hata (A ya da M), trend (N, A ya da Ad) ve mevsim (N, A ya da M) seçenekleri birlikte 18 model verir; bunların bazıları (örneğin toplamsal hata ile çarpımsal mevsim) sayısal olarak kararsız olduğu için genellikle dışarıda bırakılır.

| | Mevsim yok (N) | Toplamsal mevsim (A) | Çarpımsal mevsim (M) |
|---|---|---|---|
| **Trend yok (N)** | SES | | |
| **Toplamsal trend (A)** | Holt | Holt-Winters toplamsal | Holt-Winters çarpımsal |
| **Sönümlü trend (Ad)** | Sönümlü Holt | Sönümlü HW toplamsal | Sönümlü HW çarpımsal |

Her hücre hem toplamsal (A) hem çarpımsal (M) hatayla kurulabilir. İkisi aynı nokta tahminleri verir ama farklı tahmin aralıkları üretir: çarpımsal hatada belirsizlik seviyeyle orantılı büyür.

**Tahmin aralıkları.** ETS(A,N,N) için $h$ adım ileri tahmin hatasının varyansı türetilebilir. $y_{T+h} = \ell_T + \alpha(\varepsilon_{T+1} + \dots + \varepsilon_{T+h-1}) + \varepsilon_{T+h}$ olduğundan:

$$\text{Var}(y_{T+h} - \hat y_{T+h}) = \sigma^2\,\big[1 + (h-1)\,\alpha^2\big]$$

**Terimler:**
- $\sigma^2$: bir adım ilerideki hatanın varyansı.
- $(h-1)\,\alpha^2$: aradaki $h-1$ dönemde gelecek şokların seviyeye ekleyeceği belirsizlik; her biri seviyeyi $\alpha\varepsilon$ kadar kaydırır.
- $\alpha$ büyüdükçe belirsizlik ufukla daha hızlı büyür; $\alpha = 0{,}3$ için varyans çarpanı $h = 2$'de 1,09, $h = 10$'da 1,81'dir.

%95 tahmin aralığı $\hat y_{T+h} \pm 1{,}96\,\sigma\sqrt{1 + (h-1)\alpha^2}$ olarak bulunur. Python bölümündeki simülasyonda bu aralığın gerçek kapsaması 1. ve 6. adımlarda %94,8 ve %95 çıktı: model doğruysa aralık söylediği kadar güvenilirdir.

**Kısaca:** ETS, her üstel düzeltme yöntemini tek hata kaynaklı bir durum uzayı modeline çevirir; bu sayede parametreler en çok olabilirlikle tahmin edilir, modeller bilgi kriterleriyle seçilir ve tahmin aralıkları hesaplanır.

## Sınırlamalar ve nasıl çözülür?

**Başlangıç değerleri sonucu etkiler.** Seviye, eğim ve mevsim etkilerinin başlangıç değerleri kısa serilerde tahminleri belirgin biçimde değiştirebilir. Çözüm: başlangıç değerlerini parametrelerle birlikte en çok olabilirlikle tahmin et (statsmodels'ta `initialization_method="estimated"`); hızlı bir yaklaşım gerekiyorsa ilk birkaç mevsimin klasik ayrıştırmasından başlat.

**Tek bir mevsim periyodu.** Holt-Winters ve ETS yalnızca bir mevsim periyodunu modelleyebilir. Saatlik veride günlük ve haftalık desen birlikte varsa yetersiz kalır. Çözüm: TBATS gibi birden çok mevsimi Fourier terimleriyle modelleyen yöntemler, [MSTL](#ts-bilesenler) ile ayrıştırıp mevsimden arındırılmış seriye ETS uygulamak ya da [Prophet](#prophet).

**Dışsal değişkenleri kullanamaz.** Kampanya, fiyat ya da hava durumu gibi bilinen etkenler modele girmez. Çözüm: [ARIMAX](#arima) ya da regresyonla birlikte kullanılan bir model, veya etkeni önce regresyonla çıkarıp artığa ETS uygulamak.

**Çarpımsal mevsimde sıfır ve negatif değerler.** Çarpımsal model sıfıra bölme ya da anlamsız oranlar üretir. Çözüm: log ya da Box-Cox dönüşümü sonrası toplamsal model, veya seyrek talep için Croston yöntemi.

**Ani yapısal kırılmalar.** Küçük $\alpha$ değerleriyle model yeni seviyeye çok geç uyar; büyük $\alpha$ ise gürültüye aşırı tepki verir. Çözüm: kırılma biliniyorsa seriyi kırılmadan itibaren yeniden başlat ya da müdahale değişkeni içeren bir model kullan; bilinmiyorsa tahmin hatalarını izleyen bir izleme sinyali (tracking signal) ile kırılmayı fark edip modeli yeniden eğit.

**Tahmin aralıkları model belirsizliğini içermez.** Aralıklar, seçilen modelin ve tahmin edilen parametrelerin doğru olduğunu varsayar. Python deneyinde turist serisinde en iyi model ETS(M,A,M) olduğu hâlde %95 aralığı gerçek değerlerin yalnızca %83'ünü kapsadı. Çözüm: aralıkların kapsamasını [backtesting](#ts-backtest) ile ölç, gerekirse birkaç modelin ortalamasını al ya da simülasyonla (bootstrap) aralık üret.

**Kısaca:** başlangıç değerlerini tahmin et, çoklu mevsimde TBATS ya da MSTL kullan, dışsal etkenleri ayrıca modelle, sıfırlı veride dönüşüm ya da Croston kullan, kırılmaları izle ve aralıkların kapsamasını backtesting ile kontrol et.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Holt-Winters mevsim güncellemesi | Yaygın tahmin kitaplarındaki formül $\gamma(y_t - \ell_{t-1} - b_{t-1})$ kullanır; Winters'ın özgün makalesi ve bazı ders kitapları $\gamma(y_t - \ell_t)$ kullanır | İki biçim farklı $\gamma$ değerlerine karşılık gelir ($\gamma^* = \gamma/(1-\alpha)$ ilişkisiyle); yazılımın hangi biçimi kullandığını kontrol et |
| SES ile ARIMA(0,1,1) arasındaki işaret | Klasik zaman serisi kitapları MA terimini eksi işaretle yazar ($e_t - \theta e_{t-1}$) ve $\alpha = 1 - \theta$ bulur; statsmodels ve tahmin kitapları artı işaretle yazar ($e_t + \theta e_{t-1}$) ve $\alpha = 1 + \theta$ bulur | Aynı ilişkidir; formülü uygulamadan önce kaynağın MA işaret kuralına bak |
| "Holt-Winters" ile "ETS" | Bazı kaynaklar ikisini aynı şey sayar; Tahmin ders kitapları Holt-Winters'ı yalnızca nokta tahmin üreten bir yöntem, ETS'yi ise olasılık modeli olarak ayırır | statsmodels'ta `ExponentialSmoothing` aralık üretmez, `ETSModel` üretir; aralık gerekiyorsa ETS'yi kullan |
| Başlangıç değerleri | Eski kaynaklar ilk yılın ortalaması gibi sezgisel kurallar önerir; modern yazılımlar başlangıç değerlerini olabilirlikle tahmin eder | Kısa serilerde iki yaklaşımın tahminleri farklı olabilir; tahmin edilen başlangıcı tercih et |
| Sönümleme katsayısının aralığı | Sönümlü trendin özgün tanımı $0 < \phi < 1$ der; tahmin ders kitapları pratikte $0{,}8 \le \phi \le 0{,}98$ ile sınırlamayı önerir | Optimizasyonu bu aralıkla sınırla; çok küçük $\phi$ trendi neredeyse hemen yok eder |

**Kısaca:** kaynaklar Holt-Winters'ın mevsim güncellemesinde, MA işaret kuralında, Holt-Winters ile ETS'nin aynı şey olup olmadığında ve başlangıç değerlerinin nasıl seçileceğinde ayrışıyor.

## Simülasyon: hangi yöntem hangi veriye?

Simülasyon on yıllık aylık bir seri üretiyor; ilk sekiz yıl eğitim, son iki yıl test dönemidir. Veri türünü ve yöntemi sen seçiyorsun; parametreleri kaydırıcılarla elle verebilir ya da "eğitim hatasını en aza indir" seçeneğiyle bir ızgara aramasına bırakabilirsin. Kutucuklar eğitim dönemindeki tek adım hatasını, test dönemindeki 1–24 ay ileri hatayı ve SES ağırlıklarına göre verinin ortalama yaşını gösteriyor.

<!-- sim -->

Denemeye değer birkaç şey (hepsi "eğitim hatasını en aza indir" seçeneğiyle):

- **Trend verisi, SES:** optimum $\alpha = 0{,}45$ çıkar ve tahmin her ay bir adım geride kalır; test hatası 12,5'tir. Yöntemi Holt yap: test hatası 2,79'a iner.
- **Yavaşlayan trend:** Holt'un test hatası 3,33, sönümlü Holt'unki 2,13'tür. Aynı karşılaştırmayı düz trendli veride yap: bu sefer Holt (2,79) sönümlü Holt'tan (7,04) çok daha iyidir. Sönümleme bir sigortadır; trendin gerçekten sürdüğü durumda bedeli vardır.
- **Trend + çarpımsal mevsim:** toplamsal Holt-Winters'ın test hatası 9,0, çarpımsal Holt-Winters'ınki 4,97'dir. Mevsimi hiç modellemeyen yöntemler 37–49 arasında kalır.
- **Sabit seviye + gürültü, SES:** optimum $\alpha = 0{,}05$'tir ve verinin ortalama yaşı 19 aydır; yöntem neredeyse uzun dönem ortalamasını kullanır.
- **Ani seviye kayması, SES:** optimum $\alpha = 0{,}6$ çıkar ve ortalama yaş 0,7 aya iner. $\alpha$'yı elle 0,1'e çek: model kaymadan sonra yeni seviyeye aylarca ulaşamaz.
- **Kayan seviye (rastgele yürüyüş), Holt:** eğitim hatası SES'ten biraz küçüktür (3,21'e karşı 3,30) ama test hatası iki katından fazladır (18,9'a karşı 8,8). Holt, rastgele bir sürüklenmeyi kalıcı bir eğim sanıp uzatır; eğitim hatasına bakarak model seçmenin tehlikesi budur.

**Kısaca:** her yöntem kendi veri türünde açık ara iyidir; sönümleme yavaşlayan trendde kazandırır, gerçek doğrusal trendde kaybettirir ve eğitim hatası rastgele sürüklenmeyi trend sanan bir modeli ödüllendirebilir.

## Python ile

Beş deney yaptık: elle yapılan SES ve Holt hesaplarının doğrulanması, SES ile ARIMA(0,1,1)'in aynı tahmini verdiğinin gösterilmesi, Mauna Loa CO₂ serisinde beş ETS modelinin karşılaştırılması, çarpımsal mevsimli bir turist serisinde toplamsal ve çarpımsal modellerin karşılaştırılması ve ETS(A,N,N) tahmin aralıklarının gerçek kapsamasının simülasyonla ölçülmesi.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
import statsmodels.api as sm
from statsmodels.tsa.holtwinters import SimpleExpSmoothing, Holt
from statsmodels.tsa.exponential_smoothing.ets import ETSModel
from statsmodels.tsa.arima.model import ARIMA

# 0) Elle yapılan örneklerin doğrulanması
kruvasan = pd.Series([40, 44, 38, 46, 42, 48], dtype=float)
ses = SimpleExpSmoothing(kruvasan, initialization_method="known", initial_level=40).fit(smoothing_level=0.3, optimized=False)
print("0) SES (α=0,3) tahminleri:", ses.fittedvalues.round(3).tolist(), " sonraki gün:", round(ses.forecast(1).iloc[0], 3))
bisiklet = pd.Series([20, 24, 27, 31, 36], dtype=float)
# statsmodels başlangıcı ilk aydan bir önceki döneme koyar: ℓ0 = 16, b0 = 4 ise ilk ayın seviyesi 20 olur
h = Holt(bisiklet, initialization_method="known", initial_level=16, initial_trend=4).fit(smoothing_level=0.5, smoothing_trend=0.4, optimized=False)
print("   Holt (α=0,5, β=0,4) seviye:", h.level.round(3).tolist(), " eğim:", h.trend.round(3).tolist(), " 1-3 adım:", h.forecast(3).round(3).tolist())

# 1) SES ile ARIMA(0,1,1) aynı model mi?
rng = np.random.default_rng(7)
seviye = 50 + np.cumsum(rng.normal(0, 1, 300)); y = pd.Series(seviye + rng.normal(0, 2, 300))
s = SimpleExpSmoothing(y, initialization_method="estimated").fit()
a = ARIMA(y, order=(0, 1, 1)).fit()
print("\n1) SES α =", round(s.params["smoothing_level"], 3), "  ARIMA(0,1,1) 1+θ =", round(1 + a.params["ma.L1"], 3),
      "  sonraki adım tahminleri:", round(s.forecast(1).iloc[0], 2), round(a.forecast(1).iloc[0], 2))

# 2) CO2 (aylık, 1975-2001): ETS modellerinin karşılaştırılması, son 24 ay test
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()["1975":"2001"]
tr, te = co2[:-24], co2[-24:]
def ets_dene(seri, tr, te, adlar):
    rows = []
    for ad, kw in adlar:
        m = ETSModel(tr, seasonal_periods=12, **kw).fit(disp=False)
        f = m.forecast(len(te))
        pi = m.get_prediction(start=len(tr), end=len(tr) + len(te) - 1).summary_frame(alpha=0.05)
        kap = ((te.values >= pi["pi_lower"].values) & (te.values <= pi["pi_upper"].values)).mean()
        rows.append([ad, round(m.aic, 1), round(np.sqrt(np.mean((te.values - f.values) ** 2)), 3), f"%{100 * kap:.0f}"])
    return pd.DataFrame(rows, columns=["model", "AIC", "test RMSE", "%95 aralık kapsaması"])
adlar = [("ETS(A,N,N)", dict(error="add")), ("ETS(A,A,N)", dict(error="add", trend="add")),
         ("ETS(A,Ad,N)", dict(error="add", trend="add", damped_trend=True)),
         ("ETS(A,A,A)", dict(error="add", trend="add", seasonal="add")),
         ("ETS(A,Ad,A)", dict(error="add", trend="add", damped_trend=True, seasonal="add"))]
print("\n2) CO2, son 24 ay test")
print(ets_dene(co2, tr, te, adlar).to_string(index=False))

# 3) Turist sayısı: mevsim dalgası seviyeyle büyüyor (çarpımsal)
t = np.arange(120)
turist = pd.Series((200 + 3 * t) * (1 + 0.35 * np.sin(2 * np.pi * t / 12)) * np.exp(rng.normal(0, 0.04, 120)),
                   index=pd.date_range("2015-01-01", periods=120, freq="MS"))
tr, te = turist[:-24], turist[-24:]
adlar = [("ETS(A,A,A)", dict(error="add", trend="add", seasonal="add")),
         ("ETS(M,A,M)", dict(error="mul", trend="add", seasonal="mul")),
         ("ETS(M,Ad,M)", dict(error="mul", trend="add", damped_trend=True, seasonal="mul"))]
print("\n3) Turist sayısı, son 24 ay test")
print(ets_dene(turist, tr, te, adlar).to_string(index=False))

# 4) ETS(A,N,N) tahmin aralığının kapsaması (1000 simülasyon)
kap = {1: 0, 6: 0}
for _ in range(1000):
    e = rng.normal(0, 1, 206); l = 10.0; seri = []
    for i in range(206):
        seri.append(l + e[i]); l = l + 0.3 * e[i]
    m = ETSModel(pd.Series(seri[:200]), error="add").fit(disp=False)
    pi = m.get_prediction(start=200, end=205).summary_frame(alpha=0.05)
    for hh in kap:
        kap[hh] += pi["pi_lower"].iloc[hh - 1] <= seri[199 + hh] <= pi["pi_upper"].iloc[hh - 1]
print("\n4) ETS(A,N,N) %95 aralık gerçek kapsaması: h=1:", kap[1] / 1000, " h=6:", kap[6] / 1000)
```

Çıktı:

```
0) SES (α=0,3) tahminleri: [40.0, 40.0, 41.2, 40.24, 41.968, 41.978]  sonraki gün: 43.784
   Holt (α=0,5, β=0,4) seviye: [20.0, 24.0, 27.5, 31.15, 35.445]  eğim: [4.0, 4.0, 3.8, 3.74, 3.962]  1-3 adım: [39.407, 43.369, 47.331]

1) SES α = 0.419   ARIMA(0,1,1) 1+θ = 0.421   sonraki adım tahminleri: 9.9 9.9

2) CO2, son 24 ay test
      model   AIC  test RMSE %95 aralık kapsaması
 ETS(A,N,N) 989.1      2.929                 %100
 ETS(A,A,N) 990.1      2.123                 %100
ETS(A,Ad,N) 780.5      2.894                 %100
 ETS(A,A,A)  95.2      0.400                  %96
ETS(A,Ad,A) 114.7      0.459                 %100

3) Turist sayısı, son 24 ay test
      model   AIC  test RMSE %95 aralık kapsaması
 ETS(A,A,A) 898.6     32.782                  %92
 ETS(M,A,M) 788.1     24.315                  %88
ETS(M,Ad,M) 803.5     28.297                  %92

4) ETS(A,N,N) %95 aralık gerçek kapsaması: h=1: 0.948  h=6: 0.95
```

Sonuçlardan çıkanlar:

- **Elle hesaplar:** kruvasan örneğindeki tahminler (40; 40; 41,2; 40,24; 41,97; 41,98; sonraki gün 43,78) ve bisiklet örneğindeki seviye, eğim ve 1–3 ay ileri tahminler (39,41; 43,37; 47,33) kütüphaneyle aynı. Holt'ta `initial_level=16` yazmamızın nedeni, statsmodels'ın başlangıç değerini ilk gözlemden bir önceki döneme ait saymasıdır: $16 + 4 = 20$ ilk ayın seviyesini verir.
- **SES ve ARIMA(0,1,1):** SES $\alpha = 0{,}419$, ARIMA $1 + \theta = 0{,}421$ buldu ve sonraki adım tahminleri aynı (9,9). İki yöntem aynı modeli iki farklı dille tahmin ediyor.
- **CO₂:** mevsimi modellemeyen üç model 2,1–2,9 ppm test hatası veriyor; ETS(A,A,A) 0,40 ppm ile açık ara en iyisi ve AIC'i de en küçük (95,2). Sönümlü sürüm ETS(A,Ad,A) biraz daha kötü (0,46), çünkü CO₂ artışı yavaşlamıyor.
- **Turist serisi:** mevsim dalgası seviyeyle büyüdüğü için ETS(M,A,M) hem AIC'de (788,1) hem test hatasında (24,3) toplamsal modeli (898,6 ve 32,8) geçiyor. Ama aralık kapsaması %83'te kalıyor: model belirsizliği ve parametre belirsizliği aralığa yansımıyor.
- **Aralık kapsaması:** veriyi üreten model ETS(A,N,N) olduğunda %95 aralık gerçekten %94,8–95 kapsıyor. Model doğruysa aralık doğrudur; sorun gerçek veride modelin hiçbir zaman tam doğru olmamasıdır.

**Kısaca:** elle hesaplar kütüphaneyle uyuşuyor, SES ile ARIMA(0,1,1) aynı tahmini veriyor, CO₂'de toplamsal, turist serisinde çarpımsal mevsimli ETS en iyi çıkıyor ve tahmin aralıkları yalnızca model doğru olduğunda söz verdikleri kapsamayı sağlıyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Tahmin düz bir çizgi çıkıyor ama veride trend var.** Yöntem SES olabilir ya da trend bileşeni seçilmemiş olabilir. Çözüm: Holt ya da ETS(A,A,N) / ETS(A,Ad,N) dene ve bilgi kriterleriyle karşılaştır.

**Uzun ufuklu tahminler patlıyor.** Doğrusal trend son eğimi sonsuza kadar uzatır ve eğim kısa bir dönemden etkilenmiş olabilir. Çözüm: sönümlü trend kullan; trendin fiziksel bir sınırı varsa (pazar doygunluğu) bunu modele ekle.

**Optimizasyon $\alpha \approx 1$ ya da $\beta \approx 0$ gibi sınır değerler veriyor.** $\alpha \approx 1$ verinin rastgele yürüyüşe yakın olduğunu ya da modelin yanlış belirlendiğini (örneğin mevsimin unutulduğunu) gösterebilir. Çözüm: modelin bileşenlerini kontrol et; mevsim varsa Holt-Winters'a geç, değilse naif tahminle karşılaştır.

**Çarpımsal model hata veriyor.** Seride sıfır ya da negatif değer vardır. Çözüm: $\log(y + c)$ ya da Box-Cox dönüşümüyle toplamsal model kullan; seyrek talepte Croston ya da SBA yöntemlerini dene.

**Tahmin aralıkları çok dar.** Aralıklar model ve parametre belirsizliğini içermez. Çözüm: aralıkların kapsamasını geçmiş pencerelerde ölç ([backtesting](#ts-backtest)), simülasyonla aralık üret ya da kalibre edilmiş aralıklar için [conformal prediction](#quantile-conformal) kullan.

**Model seçimi her yeniden eğitimde değişiyor.** AIC farkları küçükse seçim kararsızdır. Çözüm: birkaç iyi modelin tahminlerinin ortalamasını al; tahmin yarışmalarında basit ortalamalar tek modellerden genellikle daha iyidir.

**Kısaca:** trend yoksa ekle, patlayan tahminde sönümle, sınır parametrelerde model yapısını sorgula, sıfırlı veride dönüştür, aralıkları backtesting ile kalibre et ve kararsız seçimlerde modelleri birleştir.

## Kendini sına

<details><summary>1. SES'te $\alpha = 0{,}2$ ise son üç gözlemin ağırlıkları nedir? Tahminin dayandığı verinin ortalama yaşı nedir?</summary>

Ağırlıklar 0,2; 0,16; 0,128'dir. Ortalama yaş $(1 - 0{,}2)/0{,}2 = 4$ dönemdir.
</details>

<details><summary>2. Seviye 50, $\alpha = 0{,}4$ ve yeni gözlem 45 ise yeni seviye nedir? Hata düzeltme biçimiyle göster.</summary>

Hata $45 - 50 = -5$'tir. Yeni seviye $50 + 0{,}4 \cdot (-5) = 48$'dir.
</details>

<details><summary>3. Holt'ta son seviye 200, son eğim 5 ise 4 adım sonrası için tahmin nedir? Aynı durumda $\phi = 0{,}9$ ile sönümlü trend tahmini nedir?</summary>

Holt: $200 + 4 \cdot 5 = 220$. Sönümlü: $200 + (0{,}9 + 0{,}81 + 0{,}729 + 0{,}6561) \cdot 5 = 200 + 3{,}0951 \cdot 5 \approx 215{,}5$. Uzun dönem tavanı $200 + 9 \cdot 5 = 245$'tir.
</details>

<details><summary>4. SES optimum $\alpha$'yı 0,95 buluyor. Bu seri hakkında ne söyler?</summary>

Seri neredeyse bir rastgele yürüyüş gibi davranıyor; son gözlem geleceğin en iyi tahmini. Ya da modelde bir şey eksik: örneğin trend ya da mevsim varsa SES onları son gözlemi kopyalayarak izlemeye çalışır ve $\alpha$ 1'e yaklaşır. Trend ve mevsimli modelleri denemek ve naif tahminle karşılaştırmak gerekir.
</details>

<details><summary>5. ETS(A,N,N) modelinde $\sigma = 10$ ve $\alpha = 0{,}5$. 5 adım ileri %95 tahmin aralığının yarı genişliği nedir?</summary>

Varyans çarpanı $1 + 4 \cdot 0{,}25 = 2$'dir. Yarı genişlik $1{,}96 \cdot 10 \cdot \sqrt 2 \approx 27{,}7$'dir.
</details>

<details><summary>6. Bir ürünün satışlarında mevsim etkisi yaz aylarında seviyenin %40 üstünde ve satışlar her yıl %20 büyüyor. Toplamsal mı çarpımsal mı Holt-Winters seçersin? Neden?</summary>

Çarpımsal. Mevsim etkisi yüzde olarak sabit, dolayısıyla miktar olarak seviyeyle birlikte büyüyor. Toplamsal model sabit büyüklükte bir dalga varsayar ve son yıllarda yaz tepesini küçük tahmin eder. Alternatif olarak log dönüşümü sonrası toplamsal model de kullanılabilir.
</details>

<details><summary>7. SES ile ARIMA(0,1,1) denkliğinde $\alpha = 0{,}3$ ise statsmodels'ın işaret kuralıyla MA katsayısı nedir? Eksi işaretli yazımla ($e_t - \theta e_{t-1}$) nedir?</summary>

statsmodels ($e_t + \theta e_{t-1}$): $\theta = \alpha - 1 = -0{,}7$. Eksi işaretli yazım ($e_t - \theta e_{t-1}$): $\theta = 1 - \alpha = 0{,}7$. İkisi aynı modeli tanımlar.
</details>

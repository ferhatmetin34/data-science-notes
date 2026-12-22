## Bu konu neden var?

Bir şirketin elinde yüzlerce günlük seri olduğunu düşünelim: her mağazanın satışı, her uygulama ekranının ziyaretçi sayısı, her bölgenin sipariş adedi. Bu serilerin her biri için ARIMA'nın mertebelerini seçmek ve kalıntıları tek tek incelemek, zaman serisi uzmanı olmayan bir analist için zordur. Üstelik iş serilerinde ARIMA'nın doğrudan karşılamadığı yapılar sık görülür: haftalık ve yıllık mevsimin aynı anda bulunması, her yıl başka bir tarihe düşen bayramlar, eksik günler ve büyüme hızının bir kampanyadan sonra değişmesi.

**Prophet**, Facebook'ta (bugünkü adıyla Meta) Sean Taylor ve Benjamin Letham'ın 2017'de yayımladığı ve bu tür serileri "ölçekli" tahmin etmek için tasarlanmış bir modeldir. Temel fikri, seriyi bir **eğri uydurma** problemi olarak görmektir: gözlemleri zamanın bir fonksiyonu olarak trend, mevsimsellik ve tatil etkilerinin toplamıyla açıklar. Her parçanın anlamı açık olduğu için analist, istatistiksel ayrıntılara girmeden "büyüme şu tarihte yavaşlayabilir" ya da "bayram günleri ayrı ele alınsın" gibi bilgileri modele kolayca ekleyebilir.

Bu sayfa Prophet'ın her bileşeninin matematiksel tanımını, parametrelerin hangi önsel dağılımlarla tahmin edildiğini, tahmin aralıklarının nasıl üretildiğini ve modelin [ARIMA](#arima) ile [üstel düzeltmeden](#smoothing) hangi varsayımlarda ayrıldığını anlatıyor. Bu ayrım, Prophet'ın hangi serilerde iyi, hangilerinde kötü çalıştığını da açıklıyor.

**Kısaca:** Prophet, seriyi zamanın bir fonksiyonu olarak trend, mevsim ve tatil etkilerinin toplamıyla açıklayan, yorumlanabilir ve ayarlanabilir bir eğri uydurma modelidir.

## Modelin genel yapısı

Prophet'ın temel denklemi, bir gözlemi üç bileşen ile bir hata teriminin toplamı olarak yazar:

$$y(t) = g(t) + s(t) + h(t) + \varepsilon_t$$

**Terimler:**
- $y(t)$: $t$ anındaki gözlem, örneğin bir günün sipariş sayısı.
- $g(t)$: **trend** bileşeni; serinin uzun dönemli, periyodik olmayan değişimi.
- $s(t)$: **mevsimsellik** bileşeni; haftalık ya da yıllık gibi düzenli tekrar eden desenler.
- $h(t)$: **tatil (özel gün) etkisi**; takvimde belirli günlere bağlı, düzensiz aralıklarla gelen sapmalar.
- $\varepsilon_t$: modelin açıklayamadığı kısım. Prophet bunu ortalaması sıfır, varyansı $\sigma^2$ olan ve günden güne **bağımsız** normal dağılımlı bir hata olarak varsayar.

Bu yapı istatistikte **genelleştirilmiş toplamsal model** (generalized additive model, GAM) olarak bilinen ailenin bir üyesidir: yanıt değişkeni, açıklayıcı değişkenlerin ayrı ayrı esnek fonksiyonlarının toplamıyla modellenir. Prophet'ta tek açıklayıcı değişken zamandır, ama zaman üç farklı fonksiyonun içinden geçer.

Prophet'ı ARIMA'dan ayıran en önemli nokta, denklemin sağ tarafında **serinin geçmiş değerlerinin bulunmamasıdır**. ARIMA bugünkü değeri dünkü değer ve geçmiş şoklarla açıklar; Prophet ise bugünkü değeri yalnızca takvimden, yani "bugün hangi tarih, haftanın hangi günü, bayram mı" sorularının yanıtlarından üretir. Bu tercih modele iki avantaj verir: eksik günler sorun yaratmaz, çünkü her gözlem kendi tarihiyle tek başına modele girer; ve bileşenler ayrı ayrı çizilip yorumlanabilir. Bedeli ise şudur: seride kısa vadeli bir kalıcılık varsa (bugün yüksekse yarın da yüksek olma eğilimi), Prophet bu bilgiyi kullanamaz. Bu sayfanın sonundaki deneylerde bu bedelin büyüklüğünü ölçeceğiz.

Mevsim etkisinin seviyeyle birlikte büyüdüğü serilerde **çarpımsal** biçim kullanılabilir:

$$y(t) = g(t)\,\bigl(1 + s(t) + h(t)\bigr) + \varepsilon_t$$

**Terimler:**
- $g(t)$: yine trend; burada mevsim ve tatil etkilerinin ölçeğini de belirler.
- $s(t)$, $h(t)$: artık mutlak değil, trendin **oranı** olarak yorumlanır. Örneğin $s(t) = 0{,}1$ o gün değerin trendin %10 üstünde olması demektir.

Prophet'ın Stan kodunda iki biçim aynı denklemde birleşir: her bileşen ya toplamsal ya da çarpımsal olarak işaretlenir ve tahmin $g(t)\,(1 + X_m\beta) + X_a\beta$ biçiminde hesaplanır. Burada $X_m$ çarpımsal, $X_a$ toplamsal bileşenlerin özellik sütunlarıdır.

**Kısaca:** Prophet bir toplamsal regresyon modelidir; tek girdisi takvimdir ve serinin geçmiş değerlerini kullanmaz. Bu ona esneklik ve yorumlanabilirlik verir, ama kısa vadeli kalıcılığı görmesini engeller.

## Trend: parçalı doğrusal büyüme

Bir iş serisinin büyüme hızı zaman içinde değişir: yeni bir pazara girildiğinde hızlanır, bir rakip çıktığında yavaşlar. Prophet bu davranışı **parçalı doğrusal** bir trendle modeller. Trend, belirli tarihlerde eğimi değişen bir dizi doğru parçasından oluşur; eğimin değiştiği tarihlere **değişim noktası** (changepoint) denir.

Değişim noktaları $s_1 < s_2 < \dots < s_S$ olsun. Her $t$ için, $t$'den önce gelmiş değişim noktalarını gösteren bir gösterge vektörü tanımlanır: $a_j(t) = 1$ eğer $t \ge s_j$, aksi halde $0$. Trend şöyle yazılır:

$$g(t) = \bigl(k + \mathbf{a}(t)^\top \boldsymbol{\delta}\bigr)\,t + \bigl(m + \mathbf{a}(t)^\top \boldsymbol{\gamma}\bigr)$$

**Terimler:**
- $k$: başlangıçtaki büyüme hızı, yani ilk doğru parçasının eğimi.
- $m$: başlangıçtaki kayma (offset), yani ilk doğrunun $t = 0$'daki değeri.
- $\delta_j$: $j$. değişim noktasındaki **eğim değişimi**. $t$ anındaki eğim, o ana kadar gelmiş bütün değişimlerin toplamıdır: $k + \sum_{j:\,s_j \le t} \delta_j$.
- $\gamma_j$: kaymadaki düzeltme; eğim değiştiğinde doğrunun kopmaması için gereklidir.
- $\mathbf{a}(t)$: $t$ anına kadar hangi değişim noktalarının geçildiğini gösteren 0/1 vektörü.

$\gamma_j$ neden gerekli ve neye eşit? Eğim $s_j$ anında $\delta_j$ kadar değişince, kayma aynı kalırsa doğru $s_j$ noktasında $\delta_j s_j$ kadar sıçrar. Trendin sürekli olması için bu sıçramanın kayma terimiyle geri alınması gerekir: $s_j$ anında yeni ve eski doğrunun değerleri eşit olmalıdır, yani $(k + \delta_j)s_j + (m + \gamma_j) = k s_j + m$. Bu eşitlikten şu sonuç çıkar:

$$\gamma_j = -s_j\,\delta_j$$

**Terimler:**
- $s_j$: $j$. değişim noktasının zamanı.
- $\delta_j$: o noktadaki eğim değişimi; $\gamma_j$ ise kaymadaki eşit ve ters işaretli düzeltmedir.

Bu ifadeyi trend formülüne yerleştirince daha sade bir gösterim elde ederiz:

$$g(t) = k\,t + m + \sum_{j=1}^{S} \delta_j\,(t - s_j)_+$$

**Terimler:**
- $(t - s_j)_+ = \max(0,\; t - s_j)$: **menteşe fonksiyonu** (hinge); $s_j$'den önce sıfır, sonra doğrusal artar.
- $\delta_j$: her menteşenin katsayısı; menteşe kırık bir çubuğun dirseği gibi düşünülebilir.

Bu gösterim, Prophet'ın trendinin aslında sıradan bir doğrusal regresyon olduğunu gösterir: açıklayıcı değişkenler $1$, $t$ ve her değişim noktası için bir menteşe sütunudur. [Parametrik olmayan regresyonda](#nonparametrik-regresyon) kullanılan parçalı (spline) regresyonla aynı fikirdir.

**Çözümlü örnek.** Bir dil öğrenme uygulamasının haftalık yeni üye sayısını düşünelim. Başlangıçta haftada $k = 40$ üye artış var ve ilk hafta $m = 500$ üye geliyor. 6. haftada ücretsiz deneme kampanyası bitiyor ve büyüme hızı $\delta = -25$ kadar düşüyor. Buna göre $\gamma = -6 \times (-25) = 150$ olur.

- 4. hafta (değişimden önce): $g(4) = 40 \times 4 + 500 = 660$.
- 6. hafta (değişim anı): $g(6) = (40 - 25) \times 6 + (500 + 150) = 90 + 650 = 740$. Eski doğru da aynı değeri verir: $40 \times 6 + 500 = 740$; yani trend kopmamıştır.
- 9. hafta: $g(9) = 15 \times 9 + 650 = 785$. Menteşe gösterimiyle de aynı sonuç çıkar: $40 \times 9 + 500 - 25 \times (9 - 6) = 860 - 75 = 785$.

Değişim noktalarının yerleri nasıl belirlenir? Analist bilinen tarihleri (bir fiyat değişikliği, bir yasa) kendisi verebilir. Verilmezse Prophet, geçmişin ilk %80'ine (`changepoint_range = 0.8`) eşit aralıklarla 25 aday (`n_changepoints = 25`) yerleştirir. Son %20'ye aday konmamasının nedeni, serinin en sonundaki bir eğim değişimini çok az veriyle tahmin etmenin geleceğe aktarılan eğimi oynak hale getirmesidir. Bu tercihin bir bedeli de vardır: serinin son döneminde gerçekleşen bir kırılma görülmez. Python deneyindeki CO₂ serisinde bu bedeli ölçeceğiz.

Bazı serilerin büyümesi doğal bir üst sınıra yaklaşır; örneğin bir ülkedeki internet kullanıcı sayısı nüfusu geçemez. Bu durumlar için Prophet **doygun (lojistik) büyüme** seçeneği sunar:

$$g(t) = \frac{C(t)}{1 + \exp\!\Bigl(-\bigl(k + \mathbf{a}(t)^\top\boldsymbol\delta\bigr)\bigl(t - (m + \mathbf{a}(t)^\top\boldsymbol\gamma)\bigr)\Bigr)}$$

**Terimler:**
- $C(t)$: **taşıma kapasitesi** (`cap`); serinin yaklaşabileceği üst sınır. Zamanla değişebilir ve analist tarafından verilir.
- $k + \mathbf{a}(t)^\top\boldsymbol\delta$: büyüme hızı; doğrusal trenddeki gibi değişim noktalarında değişir.
- $m + \mathbf{a}(t)^\top\boldsymbol\gamma$: eğrinin orta noktasının (büyümenin en hızlı olduğu anın) zamanı. Lojistik durumda $\gamma_j$ süreklilik koşulundan daha karmaşık bir formülle bulunur.

**Kısaca:** Prophet'ın doğrusal trendi, belirli tarihlerde eğimi değişen kesintisiz bir kırık doğrudur; matematiksel olarak $1$, $t$ ve menteşe sütunlarıyla kurulmuş bir doğrusal regresyondur.

## Laplace önseli: neden çoğu değişim noktası sıfır kalır?

25 aday değişim noktasının hepsine serbest bir eğim değişimi verirsek trend gürültüyü izlemeye başlar ve aşırı uyum (overfitting) ortaya çıkar. Prophet bunu her $\delta_j$'ye **Laplace önseli** koyarak engeller:

$$\delta_j \sim \text{Laplace}(0,\, \tau), \qquad p(\delta_j) = \frac{1}{2\tau}\,\exp\!\left(-\frac{|\delta_j|}{\tau}\right)$$

**Terimler:**
- $\tau$: **changepoint_prior_scale**; önselin ölçeği. Küçük $\tau$, eğim değişimlerinin sıfıra yakın olması gerektiğini söyleyen güçlü bir inançtır. Varsayılan değeri $0{,}05$'tir.
- $|\delta_j|$: eğim değişiminin mutlak değeri; yoğunluk sıfırda sivri bir tepe yapar ve iki yana üstel olarak azalır.

Bu önselin etkisi, parametreler en büyük sonsal olasılık (MAP) yöntemiyle tahmin edildiğinde açıkça görülür. Gözlem hatası normal dağılımlıysa, sonsal olasılığın negatif logaritması, sabitler atıldığında şu biçimi alır:

$$-\log p(\boldsymbol\beta, \boldsymbol\delta \mid \mathbf y) = \frac{1}{2\sigma^2}\sum_{t}\bigl(y_t - \hat y_t\bigr)^2 + \frac{1}{\tau}\sum_{j}|\delta_j| + \dots$$

**Terimler:**
- $\hat y_t$: modelin $t$ anındaki uyumu (trend + mevsim + tatil).
- $\sigma$: gözlem hatasının standart sapması.
- "$\dots$": diğer parametrelerin (mevsim katsayıları, $k$, $m$, $\sigma$) önsellerinden gelen terimler.

Bu ifadeyi $\sigma^2$ ile çarparsak, karesel hatalar toplamının yarısına $\lambda \sum |\delta_j|$ biçiminde bir ceza eklenmiş olduğunu görürüz; burada $\lambda = \sigma^2 / \tau$'dur. Bu tam olarak [lasso](#regularization) cezasıdır. Lasso'nun bilinen özelliği, katsayıların bir kısmını tam sıfıra indirmesidir; Prophet'ta bu, 25 adayın çoğunun eğimi değiştirmemesi ve yalnızca gerçekten gereken birkaçının etkin kalması demektir.

Laplace önselinin neden seyreklik ürettiğini, normal (Gauss) önselle karşılaştırarak görebiliriz. Ölçekleri, $\delta = 0{,}1$'de iki ceza eşit olacak şekilde ayarlayalım ($\tau = 0{,}05$):

| $\delta$ | Laplace cezası $\lvert\delta\rvert/\tau$ | Gauss cezası $\delta^2/(2\tau^2)$ |
|---|---|---|
| 0,1 | 2,0 | 2,0 |
| 0,01 | 0,2 | 0,02 |
| 0,001 | 0,02 | 0,0002 |

Gauss cezası küçük değerlerde neredeyse sıfırdır; bu yüzden küçük bir eğim değişimini "bedava" bırakır ve bütün adaylar küçük ama sıfırdan farklı değerler alır. Laplace cezası ise sıfıra yaklaşırken bile aynı hızla ($1/\tau$ eğimiyle) artmaya devam eder. Bir $\delta_j$'nin sıfırdan farklı olabilmesi için, verinin karesel hatada sağladığı kazancın bu sabit eğimi aşması gerekir; aşamayan adaylar sıfırda kalır.

Bir ayrıntı: $\tau$'nun birimi yoktur, çünkü Prophet tahminden önce seriyi ölçekler. Varsayılan `scaling = "absmax"` ile $y$ değerleri eğitim verisindeki en büyük mutlak değere bölünür ve zaman ekseni $[0, 1]$ aralığına sıkıştırılır. Bu nedenle aynı $\tau$ değeri, siparişler yüzlerce de olsa milyonlarca da olsa benzer bir esneklik anlamına gelir. Prophet'ın varsayılan optimizasyonu (L-BFGS) lasso'daki gibi tam sıfırlar üretmez; gereksiz adaylar sıfıra çok yakın ama sıfır olmayan değerler alır. Seyreklik etkisi yine de aynıdır.

**Kısaca:** Eğim değişimlerine konan Laplace önseli, MAP tahmininde lasso cezasına dönüşür; bu sayede adayların çoğu sıfırda kalır ve trend yalnızca verinin gerçekten gerektirdiği yerlerde kırılır. `changepoint_prior_scale` bu cezanın tersidir.

## Mevsimsellik: Fourier serileri

Mevsimsel desen, belirli bir $P$ periyoduyla (haftalık için $P = 7$ gün, yıllık için $P = 365{,}25$ gün) tekrar eden bir fonksiyondur. Prophet bu fonksiyonu sinüs ve kosinüslerin toplamıyla, yani bir **Fourier serisi** ile yaklaşık olarak ifade eder:

$$s(t) = \sum_{n=1}^{N}\left[a_n \cos\!\left(\frac{2\pi n t}{P}\right) + b_n \sin\!\left(\frac{2\pi n t}{P}\right)\right]$$

**Terimler:**
- $P$: periyot, gün cinsinden.
- $N$: **Fourier derecesi**; kaç harmonik kullanıldığı. $n = 1$ terimi periyotta bir kez dalgalanan temel dalgadır, $n = 2$ iki kez, $n = 3$ üç kez dalgalanır.
- $a_n$, $b_n$: her harmoniğin kosinüs ve sinüs katsayıları. Bunlar regresyonla tahmin edilir ve $\boldsymbol\beta \sim \mathcal N(0, \sigma_s^2)$ önseli alır; $\sigma_s$ **seasonality_prior_scale** parametresidir (varsayılan 10).

Neden sinüs ve kosinüs birlikte? Tek bir harmoniğin genliği ve fazı (tepe noktasının yeri) bilinmez. $A\cos(2\pi n t/P - \varphi)$ biçimi bu iki bilinmeyeni doğrusal olmayan biçimde içerir; ama trigonometrik özdeşlikle $a_n \cos(\cdot) + b_n\sin(\cdot)$ olarak yazılınca katsayılar doğrusal hale gelir. Genlik $A = \sqrt{a_n^2 + b_n^2}$, faz da $\varphi = \operatorname{atan2}(b_n, a_n)$ olarak geri bulunur. Bu yaklaşıma **kosinüs trendi** de denir.

**Çözümlü örnek.** Bir spor salonunun günlük giriş sayısında haftalık desen olsun ve $N = 1$, $a_1 = 30$, $b_1 = 40$ tahmin edilmiş olsun. Genlik $\sqrt{30^2 + 40^2} = 50$ kişidir; yani en kalabalık gün ortalamanın yaklaşık 50 kişi üstünde, en tenha gün 50 kişi altındadır. Değerler:

- $t = 0$: $s(0) = 30 \times 1 + 40 \times 0 = 30$.
- $t = 1$: $s(1) = 30 \cos(2\pi/7) + 40 \sin(2\pi/7) = 30 \times 0{,}623 + 40 \times 0{,}782 = 49{,}98$.
- $t = 4$: $s(4) = 30 \times (-0{,}901) + 40 \times (-0{,}434) = -44{,}38$.

Tepe noktası $t = 7 \times \operatorname{atan2}(40, 30) / 2\pi \approx 1{,}03$ gündedir ve yedi günün ortalaması tam sıfırdır. Bu, mevsim bileşeninin seviyeyi değiştirmediğini, yalnızca günler arasında yeniden dağıttığını gösterir.

$N$ nasıl seçilir? $N$ arttıkça desen daha keskin dönüşler yapabilir, ama $2N$ parametre tahmin edilir ve aşırı uyum riski büyür. Prophet'ın varsayılanları yıllık mevsim için $N = 10$ (20 parametre) ve haftalık mevsim için $N = 3$'tür (6 parametre).

Haftalık $N = 3$ seçiminin ilginç bir teorik sonucu vardır. Günlük veride haftalık periyot yalnızca 7 farklı noktada gözlenir ve 7 noktalık bir desen en fazla 3 farklı harmonik içerebilir ($n = 4$ harmoniği, 7 noktada örneklenince $n = 3$ harmoniğiyle aynı değerleri verir; buna **örtüşme**, aliasing denir). Bu yüzden $N = 3$ Fourier terimi (6 sütun), haftanın günü için 6 kukla değişkenle tam olarak aynı uyumu verir. Python deneyinde iki uyum arasındaki en büyük farkın $10^{-13}$ düzeyinde, yani yuvarlama hatası kadar olduğunu göreceğiz. Fourier gösteriminin asıl avantajı, yıllık gibi uzun periyotlarda ortaya çıkar: 365 kukla yerine 20 parametreyle düzgün bir desen tahmin edilir. Fourier analizinin teorisine [sinyal işleme](#sinyal) sayfasında döneceğiz.

**Kısaca:** Prophet mevsimi sinüs ve kosinüslerin doğrusal birleşimiyle modeller; derece $N$ esnekliği belirler. Haftalık $N = 3$, gün kuklalarına denktir; yıllık mevsimde ise az parametreyle düzgün bir eğri sağlar.

## Tatiller ve özel günler

Bazı günlerin etkisi periyodik değildir. Ramazan ve Kurban bayramları Hicri takvime göre belirlendiği için her yıl yaklaşık 11 gün öne kayar; yıllık Fourier mevsimi bu kaymayı yakalayamaz. Black Friday, seçim günleri ya da bir maç günü de benzer biçimde düzensizdir. Prophet bu etkileri **tatil bileşeniyle** modeller:

$$h(t) = \mathbf Z(t)\,\boldsymbol\kappa, \qquad \kappa_i \sim \mathcal N(0,\, \nu^2)$$

**Terimler:**
- $Z_i(t)$: $t$ günü $i$. tatile (ya da tatilin penceresindeki belirli bir güne) denk geliyorsa 1, gelmiyorsa 0 olan gösterge.
- $\kappa_i$: o tatilin etkisi; örneğin $-60$, o gün sipariş sayısının 60 düştüğü anlamına gelir.
- $\nu$: **holidays_prior_scale** (varsayılan 10); tatil etkilerinin ne kadar büyük olabileceğine dair önsel.

Tatiller bir tablo ile verilir: tatilin adı, tarihleri ve isteğe bağlı bir pencere (`lower_window`, `upper_window`). Pencere, tatilin öncesindeki ve sonrasındaki günlerin de etkilendiğini söyler; örneğin `lower_window = -1` bayram arifesini de ekler. Prophet penceredeki her gün için ayrı bir sütun açar, yani arife ile bayramın ilk günü farklı katsayılar alabilir. Aynı adı taşıyan çok günlü bir tatilin günleri (örneğin üç günlük Ramazan Bayramı) ise tek bir katsayıyı paylaşır. Ülke tatilleri için `add_country_holidays("TR")` hazır listeyi ekler.

Tatil etkisi, her tatil bir yılda yalnızca birkaç kez görüldüğü için az veriyle tahmin edilir. Önsel burada önemlidir: verisi az olan bir tatilin katsayısını sıfıra doğru çeker ve tek bir olağandışı günün etkisinin abartılmasını önler.

**Kısaca:** Tatil bileşeni, belirli tarihlere bağlı düzensiz etkileri gösterge değişkenleriyle modeller; Türkiye'deki bayramlar gibi her yıl kayan günler için yıllık mevsimin yapamadığını yapar.

## Ek regresörler

Seriyi etkileyen ve takvimden bilinemeyen değişkenler de modele eklenebilir: kampanya günleri, hava sıcaklığı, fiyat. `add_regressor` ile eklenen her değişken modele doğrusal bir terim olarak girer:

$$y(t) = g(t) + s(t) + h(t) + \sum_{r} \beta_r\, x_r(t) + \varepsilon_t$$

**Terimler:**
- $x_r(t)$: $r$. ek değişkenin $t$ anındaki değeri.
- $\beta_r$: o değişkenin etkisi; normal önselle tahmin edilir (`prior_scale` ile ayarlanır).
- İkili (0/1) olmayan değişkenler varsayılan olarak standartlaştırılır, yani önsel ölçeği değişkenin biriminden etkilenmez.

Ek regresörün önemli bir koşulu vardır: **tahmin edilecek dönem için de değerlerinin bilinmesi gerekir**. Gelecek hafta hangi günlerin kampanya olacağı planlandığı için bilinir; ama gelecek haftanın sıcaklığı bilinmez, ancak tahmin edilebilir. Gerçekleşmiş sıcaklıklarla değerlendirilen bir model, gerçek kullanımda sahip olmayacağı bir bilgiyle ölçülmüş olur ve başarısı olduğundan iyi görünür. Bu, [geriye dönük testte](#ts-backtest) ele alacağımız bir sızıntı (leakage) türüdür.

Ek regresör, [ARIMA sayfasındaki](#arima) "ARIMA hatalı regresyon" fikrine benzer, ama bir farkla: Prophet'ta kalıntıların bağımsız olduğu varsayılır. Kalıntılar otokorelasyonluysa katsayının standart hatası olduğundan küçük çıkar; ARIMA sayfasında sıradan regresyonda %95 güven aralığının gerçek değeri yalnızca %53 oranında kapsadığını görmüştük.

**Kısaca:** Ek regresörler bilinen dış etkileri doğrusal terim olarak ekler; ama gelecekteki değerleri de bilinmelidir, yoksa değerlendirme yanıltıcı olur.

## Parametreler nasıl tahmin edilir?

Prophet, modeli olasılıksal programlama dili **Stan** ile yazar. Bütün parametrelere önsel dağılım konur:

| Parametre | Önsel | Anlamı |
|---|---|---|
| $k$, $m$ | $\mathcal N(0, 5)$ | başlangıç eğimi ve kayma (ölçekli veride çok geniş) |
| $\delta_j$ | $\text{Laplace}(0, \tau)$ | eğim değişimleri |
| $\boldsymbol\beta$ | $\mathcal N(0, \sigma_s^2)$ | mevsim, tatil ve ek regresör katsayıları |
| $\sigma$ | yarı normal, ölçek 0,5 | gözlem hatasının standart sapması |

Varsayılan durumda Prophet sonsal dağılımın **tepe noktasını** (MAP) L-BFGS algoritmasıyla bulur. Bu, cezalı bir regresyonu çözmekle aynıdır ve saniyeler sürer. `mcmc_samples` parametresi sıfırdan büyük verilirse Stan, Hamilton Monte Carlo ile sonsal dağılımdan örnek çeker; bu yavaştır ama mevsim katsayılarının belirsizliğini de tahmin aralıklarına katar.

**Kısaca:** Prophet bir Bayesçi regresyondur; varsayılan olarak önsellerle cezalandırılmış en olası parametreleri bulur, istenirse tam sonsal dağılımdan örnek çeker.

## Tahmin aralıkları nereden geliyor?

Geleceğin belirsizliğinin iki kaynağı vardır: gözlem gürültüsü $\sigma$ ve trendin gelecekte nasıl değişeceği. İkincisi için Prophet basit bir varsayım yapar: **gelecekte de geçmişteki sıklıkta ve büyüklükte eğim değişimleri olacaktır.**

Bu varsayım şöyle uygulanır. Geçmişte (ölçekli zamanla $[0, 1]$ aralığında) $S$ aday değişim noktası vardı. Tahmin dönemi $(1, T]$ aralığında, yeni değişim noktalarının sayısı ortalaması $S(T - 1)$ olan bir Poisson dağılımından çekilir ve yerleri bu aralığa rastgele dağıtılır. Her yeni noktanın eğim değişimi $\text{Laplace}(0, \hat\lambda)$ dağılımından gelir; burada $\hat\lambda$, geçmişte tahmin edilen eğim değişimlerinin mutlak değerlerinin ortalamasıdır:

$$\hat\lambda = \frac{1}{S}\sum_{j=1}^{S} |\delta_j|$$

**Terimler:**
- $S$: aday değişim noktası sayısı (varsayılan 25).
- $T$: tahmin ufkunun ölçekli zamandaki sonu; $T - 1$, tahmin döneminin geçmişe oranla uzunluğudur.
- $\hat\lambda$: Laplace dağılımının en çok olabilirlik ölçek tahmini, yani mutlak değerlerin ortalaması.

Bu işlem 1000 kez tekrarlanır (`uncertainty_samples`), her yola gözlem gürültüsü eklenir ve yolların %10 ve %90 yüzdelikleri varsayılan %80 aralığını (`interval_width = 0.8`) verir. Örneğin 1003 günlük bir geçmişle 92 gün ileri tahmin yaparken, her yolda ortalama $25 \times 92/1003 \approx 2{,}3$ yeni değişim noktası çekilir.

Bu yöntemin iki sonucu vardır. Birincisi, geçmişte trend sık ve büyük değişmişse aralık hızla genişler; `changepoint_prior_scale` büyütüldüğünde aralıkların da genişlemesinin nedeni budur. İkincisi, aralık gözlem hatalarının bağımsız olduğunu varsayar. Seride kısa vadeli otokorelasyon varsa hatalar birikir ve gerçek değerler aralığın dışına beklenenden sık düşer.

**Kısaca:** Prophet'ın aralıkları, geleceğe geçmişteki hızda rastgele eğim değişimleri ekleyen bir benzetimden gelir; geçmiş trend değişimlerinin geleceği temsil ettiğini ve hataların bağımsız olduğunu varsayar.

## Prophet ne zaman işe yarar, ne zaman yaramaz?

Model yapısından doğrudan çıkan bir tablo var. Prophet şu serilerde güçlüdür: günlük ya da saatlik iş serileri, birden fazla mevsimsellik (haftalık ve yıllık birlikte), etkisi bilinen tatiller ve kampanyalar, eksik günler ve tek tük aykırı değerler, büyüme hızının birkaç kez değiştiği ve bu değişimlerin yorumlanmasının önemli olduğu durumlar. Bileşenler ayrı ayrı çizilebildiği için iş birimine anlatması da kolaydır.

Zayıf olduğu durumlar ve çözümleri şunlardır:

- **Kısa vadeli kalıcılık.** Hava kirliliği, stok seviyesi ya da talep gibi bugünün dünü güçlü biçimde izlediği serilerde Prophet dünkü değeri kullanamaz. Kalıntılar güçlü otokorelasyon taşır ve bir günlük tahmin, dünkü değeri kullanan basit bir AR modelinden belirgin biçimde kötüdür. *Nasıl çözülür:* Prophet'ın kalıntılarına bir AR ya da ARIMA modeli kurup kısa ufuk tahminine eklemek; ya da serinin gecikmeli değerlerini kullanan bir model seçmek ([ARIMA](#arima), [makine öğrenmesiyle zaman serisi](#ts-ml) ya da Prophet'ın gecikmeli terimler ekleyen türevi NeuralProphet).
- **Rastgele yürüyüş.** Döviz kuru ve hisse fiyatı gibi serilerin geleceği için en iyi tahmin çoğu zaman son değerdir. Prophet ise geçmişteki rastgele dalgalanmaları trend sanıp geleceğe taşır. *Nasıl çözülür:* Önce [durağanlık testleriyle](#duraganlik) serinin yapısını anlamak; rastgele yürüyüşe benziyorsa naif tahmini ölçüt olarak kullanmak ve onu geçemeyen bir modeli kullanmamak.
- **Son dönemdeki kırılma.** Varsayılan `changepoint_range = 0.8` nedeniyle son %20'deki eğim değişimi görülmez ve eski eğim geleceğe taşınır. *Nasıl çözülür:* `changepoint_range` değerini 0,9 ile 0,95 arasına çıkarmak ya da bilinen kırılma tarihini `changepoints` ile elle vermek; seçimi [geriye dönük testle](#ts-backtest) doğrulamak.
- **Kısa seriler.** İki yıldan kısa bir günlük seride yıllık mevsim ile trend birbirinden ayrılamaz; model yıllık dalgayı trend kırılması sanabilir. *Nasıl çözülür:* Yıllık mevsimi kapatmak ya da Fourier derecesini düşürmek, mümkünse benzer serilerden bilgi kullanmak.
- **Yanlış güven aralıkları.** Kalıntılar otokorelasyonluysa aralıklar çok dar kalır. *Nasıl çözülür:* Kalıntıların ACF'sine ve [Ljung-Box testine](#acf-pacf) bakmak; aralıkların gerçek kapsamasını geriye dönük testle ölçmek.

Tahmin üzerine yaygın bir ders kitabı Prophet'ı, değişim noktalı doğrusal olmayan bir regresyon olarak sunar ve çoğu durumda üstel düzeltme ya da ARIMA'dan daha doğru tahmin vermediğini belirtir. Bunun teorik nedeni yukarıdaki ilk maddedir: ETS ve ARIMA durum ya da gecikme kullanan **dinamik** modellerdir ve son gözlemlerden öğrenmeye devam ederler; Prophet ise **deterministik** bir zaman fonksiyonudur ve son gözlemlere ancak trend kırılmaları aracılığıyla tepki verebilir.

**Kısaca:** Prophet, takvime bağlı yapısı güçlü olan iş serilerinde iyi ve yorumlanabilir bir modeldir; seri kendi geçmişine güçlü biçimde bağlıysa ya da rastgele yürüyüşe benziyorsa dinamik modellerin gerisinde kalır.

## Kaynaklar nerede ayrışıyor?

| Konu | Prophet'ın özgün makalesi | Prophet belgeleri | Tahmin ders kitapları | Klasik zaman serisi ve ML kitapları |
|---|---|---|---|---|
| Modelin konumu | Analistin döngüye dahil olduğu, ölçekli tahmin için bir "eğri uydurma" yaklaşımı | Kullanım odaklı: varsayılanlar ve ayar parametreleri | Değişim noktalı ve Fourier terimli doğrusal olmayan regresyon | Klasik zaman serisi kitapları deterministik trend ve kosinüs trendi modellerini anlatır; ML kitapları aynı yapıyı genelleştirilmiş toplamsal model olarak çerçeveler |
| Doğruluk iddiası | Facebook olay verisinde otomatik ARIMA ve ETS ile rekabet edebildiğini gösterir | Doğruluğu çapraz doğrulamayla ölçmeyi önerir | Çoğu zaman ETS ya da ARIMA'dan daha doğru olmadığını belirtir | Deterministik trend modellerinde kalıntıların otokorelasyonunun mutlaka denetlenmesi gerektiğini vurgular |
| Seyreklik | Laplace önselini değişim noktası seçimi olarak sunar | `changepoint_prior_scale` ayarı olarak anlatır | Ayrıntıya girmez | ML kitapları, Laplace önselli MAP tahmininin lasso ile aynı olduğunu türetir |
| Belirsizlik | Gelecekteki değişim noktalarını geçmişteki hızla benzetir | Aralıkların varsayılan olarak yalnızca trend ve gürültü belirsizliğini içerdiğini, mevsimsel belirsizlik için MCMC gerektiğini belirtir | Aralıkların çoğu zaman dar olduğunu gösterir | ARIMA'da aralıklar modelden analitik olarak türetilir |

Bu sayfanın deneyleri iki tarafı da destekliyor: takvim yapısı güçlü olan sipariş serisinde Prophet bileşenleri neredeyse tam olarak geri buluyor; CO₂, hava kirliliği ve döviz kuru serilerinde ise dinamik modellerin ya da naif tahminin gerisinde kalıyor.

## Simülasyon: değişim noktaları ve Laplace önseli

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (tek kırılma, $\tau = 0{,}05$) 25 adaydan 7'si eğimi değiştirir ve renkli çizgiler 150. günün çevresinde toplanır. 56 günlük tahminin MAE değeri 3,4'tür; geçen haftayı tekrarlayan naif tahmininki ise 23,2'dir, çünkü naif tahmin trendi bilmez.
- $\tau$'yu en küçük değere (0,001) çek: hiçbir aday eğimi değiştirmez, trend tek bir doğruya döner, tahmin hatası 27,1'e çıkar ve kalıntıların 1. gecikme otokorelasyonu 0,85'e yükselir. Kalıntılardaki bu yüksek otokorelasyon, modelin bir yapıyı kaçırdığının işaretidir.
- $\tau$'yu en büyük değere (1) çıkar: 25 adayın 22'si etkin olur ve trend dalgalanmaya başlar. Bu seride tahmin hatası yine 3,4'tür, ama aralık genişler.
- "Geç kırılma" senaryosunu seç: kırılma 250. günde, yani adayların bulunduğu ilk %80'in dışındadır. Tahmin MAE 21,5'tir ve gerçek geleceğin yalnızca %3,6'sı aralığa düşer. `changepoint_range` değerini 0,95'e çıkarınca MAE 7,6'ya iner; $\tau$'yu da 0,32'ye ($\log_{10}\tau = -0{,}5$) yükseltince MAE 3,7'ye ve kapsama %75'e gelir.
- "Güçlü otokorelasyon" senaryosunda trend yoktur ama bugünkü değer dünküne bağlıdır. Prophet bu bağımlılığı trend kırılmalarıyla açıklamaya çalışır, kalıntıların otokorelasyonu 0,84 kalır ve 56 günlük tahmin, geçen haftayı tekrarlamaktan bile kötüdür (11,0'a karşı 8,8).
- Haftalık Fourier derecesini 0'a indir: haftalık desen kalıntılara geçer, MAE 3,4'ten 6,0'ya yükselir.

## Python ile

Beş deney yaptık. İlki, haftalık mevsim için $N = 3$ Fourier teriminin gün kuklalarıyla aynı uyumu verdiğini doğruluyor. İkincisinde, bileşenlerini bildiğimiz üç yıllık bir yemek siparişi serisi üretip Prophet'ın trendi, haftalık deseni, bayram etkilerini ve kampanya regresörünü ne kadar doğru geri bulduğunu ve `changepoint_prior_scale` değerinin tahmine etkisini ölçüyoruz. Üçüncü ve dördüncü deneyler Prophet'ın zayıf olduğu iki seriyi (güçlü otokorelasyonlu hava kirliliği ve rastgele yürüyen döviz kuru) birden fazla başlangıç noktasından tahmin ediyor. Sonuncusu, önceki sayfalarda kullandığımız CO₂ serisinde Prophet'ı SARIMA ve ETS ile aynı bölmeyle karşılaştırıyor.

```python
import warnings, logging
import numpy as np, pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.statespace.sarimax import SARIMAX
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from statsmodels.stats.diagnostic import acorr_ljungbox
from prophet import Prophet
import holidays
warnings.filterwarnings("ignore"); logging.getLogger("cmdstanpy").disabled = True
pd.set_option("display.width", 120)

# 1) Haftalık mevsim için N = 3 Fourier terimi, haftanın günü kuklalarıyla aynı uyumu verir
rng = np.random.default_rng(0); t = np.arange(70)
y = np.array([5, 1, -3, 2, 8, 9, -4])[t % 7] + rng.normal(0, 1, 70)
F = np.column_stack([np.ones(70)] + [f(2 * np.pi * n * t / 7) for n in (1, 2, 3) for f in (np.cos, np.sin)])
D = np.column_stack([np.ones(70)] + [(t % 7 == j).astype(float) for j in range(1, 7)])
fark = np.abs(F @ np.linalg.lstsq(F, y, rcond=None)[0] - D @ np.linalg.lstsq(D, y, rcond=None)[0]).max()
print("1) Fourier (N = 3) ile gün kuklası uyumları arasındaki en büyük fark:", f"{fark:.1e}")

# 2) Yemek siparişi uygulaması: bilinen bileşenlerle üretilmiş 3 yıllık günlük seri
rng = np.random.default_rng(6)
ds = pd.date_range("2022-01-01", "2024-12-31", freq="D"); n = len(ds); g = np.arange(n)
kirilma = g[ds == "2023-06-01"][0]
trend = 200 + 0.15 * g + 0.25 * np.maximum(0, g - kirilma)          # eğim 0,15'ten 0,40'a çıkıyor
hafta = np.array([-20, -10, -5, 0, 25, 40, -30])[ds.dayofweek]       # Pzt ... Paz
yil = 25 * np.cos(2 * np.pi * (ds.dayofyear - 15) / 365.25)
tr_tatil = holidays.TR(years=[2022, 2023, 2024])
bayram = np.array([any(b in tr_tatil.get(d, "") for b in ("Ramazan", "Kurban")) for d in ds.date])
kampanya = (rng.random(n) < 0.05).astype(float)
y = trend + hafta + yil - 60 * bayram + 80 * kampanya + rng.normal(0, 15, n)
df = pd.DataFrame({"ds": ds, "y": y, "kampanya": kampanya})
egitim, test = df[df.ds < "2024-10-01"], df[df.ds >= "2024-10-01"]

satir = []
for tau in [0.001, 0.01, 0.05, 0.5]:
    m = Prophet(changepoint_prior_scale=tau)
    m.add_country_holidays("TR"); m.add_regressor("kampanya"); m.fit(egitim)
    np.random.seed(1); f = m.predict(test); fa = m.predict(egitim)   # aralıklar örneklemeyle hesaplanır
    egim = lambda a, b: (fa.trend.values[b] - fa.trend.values[a]) / (b - a)
    kap = np.mean((test.y.values >= f.yhat_lower.values) & (test.y.values <= f.yhat_upper.values))
    satir.append([tau, round(egim(0, 180), 3), round(egim(len(fa) - 181, len(fa) - 1), 3),
                  round(np.mean(np.abs(test.y.values - f.yhat.values)), 2), round(100 * kap, 1)])
    if tau == 0.05: m05, fa05 = m, fa
print("\n2) changepoint_prior_scale (τ) ile trend ve tahmin (gerçek eğim: 0,15 sonra 0,40; gürültü σ = 15)")
print(pd.DataFrame(satir, columns=["τ", "eğim 2022 başı", "eğim 2024", "test MAE", "%80 aralık kapsaması"]).to_string(index=False))

d = m05.params["delta"][0]; j = np.argmax(np.abs(d))
print("\n   τ = 0,05 iken en büyük eğim değişimi:", m05.changepoints.iloc[j].date(), " (gerçek kırılma 2023-06-01)")
gun = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]
haf = fa05.groupby(fa05.ds.dt.dayofweek).weekly.mean().round(1)
print(pd.DataFrame({"gün": gun, "gerçek": [-20, -10, -5, 0, 25, 40, -30], "Prophet": haf.values}).set_index("gün").T.to_string())
etki = {"Ramazan Bayramı": fa05["Eid al-Fitr"].min(), "Kurban Bayramı": fa05["Eid al-Adha"].min(),
        "Cumhuriyet Bayramı": fa05["Republic Day"].min(), "kampanya günü": fa05.loc[egitim.kampanya.values == 1, "kampanya"].mean()}
print(pd.DataFrame({"gerçek": [-60, -60, 0, 80], "Prophet": [round(v, 1) for v in etki.values()]}, index=list(etki)).to_string())
print("   σ tahmini:", round(m05.params["sigma_obs"][0, 0] * m05.y_scale, 2), " (gerçek 15)   y ölçeği (max|y|):", round(m05.y_scale, 1))
print("   gelecekte beklenen yeni değişim noktası sayısı: 25 × 92/1003 =", round(25 * 92 / 1003, 2))

# 3) PM10 kirliliği: güçlü otokorelasyon (φ = 0,9) ve haftalık desen, trend yok
rng = np.random.default_rng(16); n = 900
ds = pd.date_range("2022-01-01", periods=n, freq="D"); e = np.zeros(n)
for i in range(1, n): e[i] = 0.9 * e[i - 1] + rng.normal(0, 6)
y = 45 + np.array([4, 3, 2, 1, 0, -4, -6])[ds.dayofweek] + e
pm = pd.DataFrame({"ds": ds, "y": y})
X = pd.get_dummies(ds.dayofweek, drop_first=True).astype(float).values
m = Prophet(yearly_seasonality=False).fit(pm[:800]); r = pm.y[:800].values - m.predict(pm[:800]).yhat.values
print("\n3) PM10: Prophet kalıntılarının 1. gecikme otokorelasyonu", round(np.corrcoef(r[1:], r[:-1])[0, 1], 3),
      " Ljung-Box Q(10) p =", f"{acorr_ljungbox(r, [10]).lb_pvalue.iloc[0]:.1e}")
hata = {h: [[], [], [], []] for h in (1, 7, 30)}
for o in range(600, 870, 30):                       # 9 başlangıç noktası, her birinde 30 gün ileri
    mp = Prophet(yearly_seasonality=False).fit(pm[:o]); fp = mp.predict(pm[o:o + 30]).yhat.values
    kal = pm.y.values[:o] - mp.predict(pm[:o]).yhat.values                  # çözüm: kalıntıya AR(1)
    fk = fp + SARIMAX(kal, order=(1, 0, 0)).fit(disp=False).forecast(30)
    fa_ = SARIMAX(pm.y.values[:o], exog=X[:o], order=(1, 0, 0), trend="c").fit(disp=False).forecast(30, exog=X[o:o + 30])
    for h in hata:
        gercek = pm.y[o + h - 1]
        for k, tah in enumerate((fp[h - 1], fk[h - 1], fa_[h - 1], pm.y[o - 1])): hata[h][k].append(abs(gercek - tah))
print(pd.DataFrame([[h] + [round(np.mean(v), 2) for v in hata[h]] for h in hata],
                   columns=["ufuk (gün)", "Prophet", "Prophet + kalıntıya AR(1)", "AR(1) + gün kuklası", "dünkü değer"]).to_string(index=False))

# 4) Döviz kuru: rastgele yürüyüş, 9 başlangıç noktasında 30 günlük tahmin
rng = np.random.default_rng(26); n = 700
kur = pd.DataFrame({"ds": pd.date_range("2023-01-01", periods=n, freq="D"), "y": 30 + np.cumsum(rng.normal(0, 0.25, n))})
pe, ne = [], []
for o in range(400, 670, 30):
    fp = Prophet(yearly_seasonality=False, weekly_seasonality=False).fit(kur[:o]).predict(kur[o:o + 30]).yhat.values
    pe.append(np.mean(np.abs(kur.y[o:o + 30].values - fp))); ne.append(np.mean(np.abs(kur.y[o:o + 30].values - kur.y[o - 1])))
print("\n4) Döviz kuru, 30 günlük MAE: Prophet", round(np.mean(pe), 3), " naif (son değer)", round(np.mean(ne), 3),
      f"  Prophet {sum(np.array(pe) > np.array(ne))}/9 başlangıçta daha kötü")

# 5) CO2 (aylık, 1975-2001, son 24 ay test): önceki sayfalardaki modellerle aynı bölme
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()["1975":"2001"]
tr, te = co2[:-24], co2[-24:]
rmse = lambda f: round(float(np.sqrt(np.mean((te.values - np.asarray(f)) ** 2))), 3)
kapsa = lambda a, b: round(100 * float(np.mean((te.values >= np.asarray(a)) & (te.values <= np.asarray(b)))), 1)
sar = SARIMAX(tr, order=(0, 1, 1), seasonal_order=(0, 1, 1, 12)).fit(disp=False); ci = sar.get_forecast(24).conf_int(alpha=0.2)
ets = ExponentialSmoothing(tr, trend="add", seasonal="add", seasonal_periods=12).fit()
d = pd.DataFrame({"ds": tr.index, "y": tr.values})
sonuc = {}
for ad, kw in [("Prophet", {}), ("Prophet, changepoint_range = 0,95", {"changepoint_range": 0.95})]:
    mp = Prophet(yearly_seasonality=True, weekly_seasonality=False, daily_seasonality=False, **kw).fit(d)
    np.random.seed(1); fp = mp.predict(pd.DataFrame({"ds": te.index})); kal = tr.values - mp.predict(d).yhat.values
    sonuc[ad] = [ad, rmse(fp.yhat), kapsa(fp.yhat_lower, fp.yhat_upper), round(float(np.mean(te.values - fp.yhat.values)), 3)]
    if not kw: r1 = np.corrcoef(kal[1:], kal[:-1])[0, 1]
sf = sar.forecast(24)
tablo = pd.DataFrame([["SARIMA(0,1,1)(0,1,1)12", rmse(sf), kapsa(ci.iloc[:, 0], ci.iloc[:, 1]), round(float(np.mean(te.values - sf)), 3)],
                      ["ETS(A,A,A)", rmse(ets.forecast(24)), "—", round(float(np.mean(te.values - ets.forecast(24))), 3)]] + list(sonuc.values()),
                     columns=["model", "test RMSE", "%80 aralık kapsaması", "ortalama hata (gerçek − tahmin)"])
print("\n5) CO2, son 24 ay test   (Prophet kalıntılarının 1. gecikme otokorelasyonu:", round(r1, 3), ")")
print(tablo.to_string(index=False))
```

Çıktı:

```
1) Fourier (N = 3) ile gün kuklası uyumları arasındaki en büyük fark: 8.1e-14

2) changepoint_prior_scale (τ) ile trend ve tahmin (gerçek eğim: 0,15 sonra 0,40; gürültü σ = 15)
    τ  eğim 2022 başı  eğim 2024  test MAE  %80 aralık kapsaması
0.001           0.198      0.338     20.63                  62.0
0.010           0.160      0.406     11.80                  78.3
0.050           0.165      0.407     11.83                  79.3
0.500           0.197      0.431     13.02                  77.2

   τ = 0,05 iken en büyük eğim değişimi: 2023-05-29  (gerçek kırılma 2023-06-01)
gün       Pzt   Sal  Çar  Per   Cum   Cmt   Paz
gerçek  -20.0 -10.0 -5.0  0.0  25.0  40.0 -30.0
Prophet -17.7 -11.7 -4.5  0.1  25.4  38.3 -29.9
                    gerçek  Prophet
Ramazan Bayramı        -60    -62.3
Kurban Bayramı         -60    -59.0
Cumhuriyet Bayramı       0      0.0
kampanya günü           80     82.6
   σ tahmini: 14.66  (gerçek 15)   y ölçeği (max|y|): 541.8
   gelecekte beklenen yeni değişim noktası sayısı: 25 × 92/1003 = 2.29

3) PM10: Prophet kalıntılarının 1. gecikme otokorelasyonu 0.893  Ljung-Box Q(10) p = 0.0e+00
 ufuk (gün)  Prophet  Prophet + kalıntıya AR(1)  AR(1) + gün kuklası  dünkü değer
          1    11.13                       3.58                 3.55         4.56
          7     7.93                       9.07                 7.80        10.60
         30     9.96                       9.99                12.32        13.20

4) Döviz kuru, 30 günlük MAE: Prophet 1.153  naif (son değer) 0.706   Prophet 5/9 başlangıçta daha kötü

5) CO2, son 24 ay test   (Prophet kalıntılarının 1. gecikme otokorelasyonu: 0.564 )
                            model  test RMSE %80 aralık kapsaması  ortalama hata (gerçek − tahmin)
           SARIMA(0,1,1)(0,1,1)12      0.438                 91.7                           -0.365
                       ETS(A,A,A)      0.400                    —                           -0.315
                          Prophet      0.880                 29.2                           -0.827
Prophet, changepoint_range = 0,95      0.667                 75.0                            0.507
```

Sonuçlardan çıkanlar:

- **Bileşenler doğru geri bulunuyor.** Takvim yapısı güçlü olan sipariş serisinde Prophet, eğimi 0,15'ten 0,40'a çıkaran kırılmayı gerçek tarihten üç gün önceye (29 Mayıs 2023) yerleştiriyor; tahmin edilen eğimler 0,165 ve 0,407. Haftalık etkiler gerçek değerlerden en fazla 2,3 birim, bayram etkileri 2,3 birim, kampanya etkisi 2,6 birim sapıyor; etkisi olmayan Cumhuriyet Bayramı'nın katsayısı sıfır. Gürültünün standart sapması 15 yerine 14,66 bulunuyor.
- **Önsel ölçeği önemli.** $\tau = 0{,}001$ ile trend kırılmayı yeterince izleyemiyor (2024 eğimi 0,40 yerine 0,338), test hatası 20,63'e çıkıyor ve %80 aralık gerçek değerlerin yalnızca %62'sini kapsıyor. $\tau = 0{,}01$ ile $0{,}05$ arasında sonuç neredeyse aynı; $\tau = 0{,}5$ ise başlangıç eğimini 0,197'ye çekerek gürültüyü izlemeye başlıyor. Yani varsayılan değer bu seride iyi çalışıyor, ama çok küçük değerler büyük kayıp yaratıyor.
- **Otokorelasyonlu seride kısa ufuk zayıf.** PM10 serisinde Prophet kalıntılarının 1. gecikme otokorelasyonu 0,89 ve bir günlük tahmin hatası 11,13; dünkü değeri kullanan AR(1) modelinin hatası 3,55, hatta yalnızca dünkü değeri tekrarlamanın hatası 4,56. Prophet'ın kalıntılarına AR(1) eklemek bir günlük hatayı 3,58'e indiriyor; 7 günlük ufukta ise bu ekleme yardımcı olmuyor (7,93'e karşı 9,07), çünkü kalıntı tahmini birkaç günde sıfıra söner. 30 günlük ufukta AR modelinin tahmini de ortalamaya döndüğü için Prophet'ın dezavantajı ortadan kalkıyor.
- **Rastgele yürüyüşte naif tahmin daha iyi.** Döviz kurunda Prophet'ın 30 günlük ortalama hatası 1,153, son değeri tekrarlamanınki 0,706. Prophet geçmişteki rastgele eğilimleri geleceğe taşıyor.
- **CO₂'de trend son dönemde kaçırılıyor.** Prophet'ın test RMSE değeri 0,880; SARIMA 0,438 ve ETS 0,400. Prophet ortalamada 0,83 ppm fazla tahmin ediyor, %80 aralığı gerçek değerlerin yalnızca %29'unu kapsıyor ve kalıntıların otokorelasyonu 0,56. Değişim noktalarını son %5'e kadar yaymak RMSE'yi 0,667'ye ve kapsamayı %75'e taşıyor, ama dinamik modellere yine yetişemiyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Tahmin, son aylardaki eğimi görmezden geliyor.** Serinin son döneminde büyüme yavaşladıysa ya da hızlandıysa, varsayılan `changepoint_range = 0.8` nedeniyle bu değişim modele girmez. *Nasıl çözülür:* `changepoint_range` değerini artırmak ya da bilinen tarihi `changepoints` parametresiyle vermek; sonucu geriye dönük testle karşılaştırmak.

**Trend gürültüyü izliyor ve tahmin aralığı çok geniş.** `changepoint_prior_scale` çok büyükse pek çok aday etkin olur, ortalama $|\delta|$ büyür ve geleceğe büyük eğim değişimleri benzetilir. *Nasıl çözülür:* $\tau$'yu 0,001 ile 0,5 arasında bir ızgarada çapraz doğrulamayla seçmek; Prophet'ın `cross_validation` ve `performance_metrics` fonksiyonları bu iş için yazılmıştır.

**Bayram etkisi yıllık mevsime karışıyor.** Ramazan ve Kurban bayramları her yıl kaydığı için tatil bileşeni olmadan bu düşüşler yıllık Fourier mevsimini bozar ve kalıntılarda iz bırakır. *Nasıl çözülür:* `add_country_holidays("TR")` eklemek; arife ve bayram sonrası etkileri için `lower_window` ve `upper_window` kullanmak.

**Ek regresörle test sonucu çok iyi, canlıda kötü.** Gelecekteki değeri bilinmeyen bir değişken (örneğin gerçekleşmiş hava sıcaklığı) testte gerçek değerleriyle kullanılmışsa model, sahip olmayacağı bilgiyle değerlendirilmiştir. *Nasıl çözülür:* Testte de regresörün tahmin edilmiş değerlerini kullanmak ya da yalnızca önceden bilinen değişkenleri (planlanmış kampanya, resmi tatil) eklemek.

**Mevsim etkisi seviye arttıkça büyüyor ama model sabit tutuyor.** Toplamsal mevsimsellik, büyüyen bir seride yıllar ilerledikçe mevsim genliğini küçük gösterir. *Nasıl çözülür:* `seasonality_mode = "multiplicative"` kullanmak ya da seriyi logaritmayla dönüştürmek.

**Kalıntılar otokorelasyonlu, aralıklar dar.** Prophet hataları bağımsız varsaydığı için bu durum aralıkların gerçekte olduğundan daha güvenli görünmesine yol açar. *Nasıl çözülür:* Kalıntılara ACF ve Ljung-Box uygulamak; kısa ufuk için kalıntılara AR ya da ARIMA modeli eklemek; aralıkların kapsamasını geriye dönük testle ölçüp gerekirse `interval_width` değerini artırmak.

## Kendini sına

<details><summary>1. Prophet'ın trendinde $\gamma_j = -s_j\delta_j$ koşulu neden gerekli?</summary>

Eğim $s_j$ anında $\delta_j$ kadar değiştiğinde kayma terimi aynı kalırsa trend o noktada $\delta_j s_j$ kadar sıçrar. $\gamma_j = -s_j\delta_j$ bu sıçramayı geri alır ve eski ile yeni doğrunun $s_j$'de aynı değeri vermesini sağlar; böylece trend kesintisiz bir kırık doğru olur ve $g(t) = kt + m + \sum_j \delta_j (t - s_j)_+$ biçiminde yazılabilir.
</details>

<details><summary>2. Eğim değişimlerine Gauss yerine Laplace önseli konmasının pratik sonucu nedir?</summary>

MAP tahmininde Laplace önseli lasso cezasına ($\lambda\sum|\delta_j|$, $\lambda = \sigma^2/\tau$) dönüşür. Bu ceza sıfıra yakın değerlerde bile sabit bir eğimle arttığı için adayların çoğu tam ya da neredeyse sıfırda kalır ve trend yalnızca birkaç noktada kırılır. Gauss önseli ise küçük değişimleri neredeyse cezasız bırakır ve bütün adaylara küçük değişimler dağıtır.
</details>

<details><summary>3. Günlük veride haftalık mevsim için Fourier derecesini 3'ten 5'e çıkarmak modele bir şey kazandırır mı?</summary>

Hayır. Haftalık desen yalnızca 7 noktada gözlendiği için en fazla 3 farklı harmonik taşıyabilir; 4. ve 5. harmonikler 7 noktada 3. ve 2. harmoniklerle aynı değerleri verir (örtüşme). $N = 3$ zaten 6 gün kuklasıyla tamamen aynı uyumu verdiği için daha yüksek derece yeni bilgi eklemez, yalnızca birbirine bağımlı sütunlar ekler.
</details>

<details><summary>4. Bir hava kirliliği serisinde Prophet'ın bir günlük tahmin hatası, dünkü değeri tekrarlamaktan bile kötü çıktı. Bunun teorik nedeni nedir ve nasıl giderilir?</summary>

Prophet bugünkü değeri yalnızca takvimden üretir ve serinin geçmiş değerlerini kullanmaz. Kirlilik serisinde bugünkü değerin en iyi açıklayıcısı dünkü değerdir; bu bilgi Prophet'ın kalıntılarında kalır (1. gecikme otokorelasyonu 0,89). Prophet'ın kalıntılarına bir AR modeli kurup kısa ufuktaki tahmine eklemek ya da doğrudan gecikmeli değerleri kullanan ARIMA gibi dinamik bir model seçmek sorunu giderir; deneyde bu ekleme hatayı 11,13'ten 3,58'e indirdi.
</details>

<details><summary>5. Prophet'ın tahmin aralığı, geçmişte trendi sık değişen bir seride neden daha geniştir?</summary>

Prophet gelecekte de geçmişteki sıklıkta değişim noktaları olacağını varsayar ve yeni eğim değişimlerini $\text{Laplace}(0, \hat\lambda)$ dağılımından çeker; $\hat\lambda$ geçmişteki $|\delta_j|$ değerlerinin ortalamasıdır. Geçmişte büyük ve çok sayıda değişim tahmin edildiyse $\hat\lambda$ büyür, benzetilen gelecek yolları birbirinden hızla uzaklaşır ve aralık genişler.
</details>

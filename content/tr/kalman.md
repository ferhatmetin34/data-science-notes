## Bu konu neden var?

Pek çok problemde asıl ilgilendiğimiz büyüklüğü doğrudan göremeyiz; yalnızca onun gürültülü ölçümlerini görürüz. Bir telefonun GPS'i konumu birkaç metre hatayla verir, bir termometre her okumada biraz farklı değer gösterir, bir mağazanın günlük satışı da talebin "gerçek" düzeyinin rastlantılarla bozulmuş bir yansımasıdır. Üstelik gözlenemeyen büyüklük zamanla değişir: kurye hareket eder, oda ısınır, talep artar.

**Kalman filtresi**, bu durumda en iyi tahmini her yeni ölçümle güncelleyen bir yöntemdir. Rudolf Kalman 1960'ta yayımladığı makalede yöntemi kontrol teorisi için geliştirdi; kısa süre sonra Apollo programında uzay aracının konumunu tahmin etmekte kullanıldı. Bugün navigasyondan ekonometriye kadar her yerde karşımıza çıkar. Zaman serisi analizinde ise iki ayrı nedenle önemlidir: hem gözlenemeyen bileşenleri (düzey, eğim, mevsim) tahmin etmenin doğal yoludur, hem de istatistik paketlerinin ARIMA ve üstel düzeltme modellerinin olabilirliğini hesaplarken arka planda kullandığı algoritmadır.

Bu sayfada önce iki gürültülü bilginin nasıl en iyi biçimde birleştirildiğini, sonra durum uzayı modelini ve filtrenin denklemlerini türetiyoruz. Ardından filtrenin [üstel düzeltme](#smoothing) ve [ARIMA](#arima) ile bağlantısını, eksik veriyi nasıl doğal olarak ele aldığını ve düzleştiriciyi anlatıyoruz.

**Kısaca:** Kalman filtresi, gözlenemeyen ve zamanla değişen bir durumu gürültülü ölçümlerden tahmin eden ve her ölçümle güncellenen bir algoritmadır; zaman serisi modellerinin olabilirliği de bu algoritmayla hesaplanır.

## Sezgi: iki gürültülü bilgiyi birleştirmek

Bir odanın sıcaklığını tahmin ettiğimizi düşünelim. Elimizdeki önceki bilgi "sıcaklık yaklaşık $m$ derece, belirsizliğim $P$ (varyans)" biçimindedir. Şimdi termometre $z$ değerini gösteriyor; termometrenin hatasının varyansı $R$'dir. İki bilgiyi nasıl birleştirmeliyiz?

Her iki bilgiyi normal dağılım olarak ele alalım: önsel bilgi $x \sim \mathcal N(m, P)$, ölçüm $z \mid x \sim \mathcal N(x, R)$. Bayes kuralıyla sonsal dağılım yine normaldir ve ortalaması iki bilginin **kesinliklerine** (varyansın tersine) göre ağırlıklı ortalamasıdır:

$$\hat x = \frac{\tfrac{1}{P}\,m + \tfrac{1}{R}\,z}{\tfrac{1}{P} + \tfrac{1}{R}} = m + K\,(z - m), \qquad K = \frac{P}{P + R}$$

**Terimler:**
- $m$: ölçümden önceki tahmin; $P$ onun varyansı.
- $z$: ölçüm; $R$ ölçüm hatasının varyansı.
- $K$: **Kalman kazancı**; ölçümün tahmine ne kadar ağırlık aldığı. $0 \le K \le 1$'dir.
- $z - m$: **yenilik** (innovation); ölçümün önceki tahminden ne kadar saptığı, yani ölçümün getirdiği yeni bilgi.

Sonsal varyans ise

$$P^{+} = \left(\frac{1}{P} + \frac{1}{R}\right)^{-1} = (1 - K)\,P$$

**Terimler:**
- $P^{+}$: güncellenmiş tahminin varyansı; her zaman hem $P$'den hem $R$'den küçüktür.
- $1 - K$: önceki belirsizliğin ne kadarının kaldığı.

olur. Bu iki formül Kalman filtresinin özüdür. Kazancın davranışı sezgiye uyar: önceki tahmin çok belirsizse ($P \gg R$) $K$ 1'e yaklaşır ve ölçüme neredeyse tamamen güveniriz; ölçüm çok gürültülüyse ($R \gg P$) $K$ 0'a yaklaşır ve ölçümü neredeyse yok sayarız. İki bilgiyi birleştirmek belirsizliği her zaman azaltır; kesinlikler toplanır.

**Kısaca:** İki normal dağılımlı bilgi, kesinlikleriyle ağırlıklandırılarak birleştirilir; tahmin yeniliğin $K = P/(P+R)$ katı kadar düzeltilir ve belirsizlik $(1 - K)$ oranında küçülür.

## Durum uzayı modeli

Gözlenemeyen büyüklük zamanla değişiyorsa, iki şeyi modellemek gerekir: durumun bir dönemden diğerine nasıl değiştiği ve ölçümün durumla nasıl ilişkili olduğu. **Doğrusal Gauss durum uzayı modeli** bu iki ilişkiyi iki denklemle yazar:

$$\mathbf x_t = F\,\mathbf x_{t-1} + \mathbf w_t, \qquad \mathbf w_t \sim \mathcal N(\mathbf 0, Q)$$

$$\mathbf y_t = H\,\mathbf x_t + \mathbf v_t, \qquad \mathbf v_t \sim \mathcal N(\mathbf 0, R)$$

**Terimler:**
- $\mathbf x_t$: **durum vektörü**; gözlenemeyen büyüklükler (örneğin konum ve hız, ya da düzey ve eğim).
- $F$: **geçiş matrisi**; durumun bir adımda nasıl değiştiğini söyler.
- $\mathbf w_t$: **süreç gürültüsü** (durum gürültüsü); modelin öngöremediği değişim. Kovaryansı $Q$'dur.
- $\mathbf y_t$: ölçüm (gözlem) vektörü.
- $H$: **ölçüm matrisi**; durumun hangi kısmının, hangi biçimde ölçüldüğünü söyler.
- $\mathbf v_t$: **ölçüm gürültüsü**; kovaryansı $R$'dir. $\mathbf w_t$ ile $\mathbf v_t$ birbirinden ve zaman içinde bağımsızdır.

Birinci denkleme **durum (geçiş) denklemi**, ikincisine **ölçüm denklemi** denir. Model, durumun bir Markov zinciri gibi davrandığını varsayar: bugünkü durum bilindiğinde geçmiş, geleceği tahmin etmeye bir şey katmaz.

Pek çok bilinen model bu kalıba uyar:

- **Yerel düzey modeli:** $x_t = x_{t-1} + w_t$, $y_t = x_t + v_t$. Düzey rastgele yürüyüşle değişir ve gürültülü ölçülür. Tek boyutludur: $F = H = 1$.
- **Sabit hızla hareket:** durum $(\text{konum}, \text{hız})$, $F = \begin{pmatrix} 1 & \Delta t \\ 0 & 1 \end{pmatrix}$, $H = (1 \;\; 0)$. Yalnızca konum ölçülür; hız hiç gözlenmez ama filtre onu da tahmin eder.
- **Yerel doğrusal trend:** durum (düzey, eğim); Holt yönteminin olasılıksal karşılığıdır.
- **ARMA modelleri:** Cryer ve Chan'ın gösterdiği gibi, her ARMA(p, q) süreci, durumu gelecek tahminlerinden oluşan $\max(p, q+1)$ boyutlu bir durum uzayı modeli olarak yazılabilir (Akaike'nin Markov gösterimi).

**Kısaca:** Durum uzayı modeli, gözlenemeyen durumun nasıl değiştiğini (geçiş denklemi) ve ölçümlerin durumla nasıl ilişkili olduğunu (ölçüm denklemi) ayrı ayrı yazar; yerel düzey, hareket takibi ve ARMA bu kalıbın özel halleridir.

## Kalman filtresinin denklemleri

Filtre, her zaman adımında iki işlem yapar: önce modeli kullanarak durumu bir adım ileri **tahmin eder**, sonra yeni ölçümle bu tahmini **günceller**. $\hat{\mathbf x}_{t|s}$, $s$ anına kadarki ölçümlerle $t$ anındaki durumun tahminini, $P_{t|s}$ da bu tahminin kovaryansını göstersin.

**Tahmin adımı:**

$$\hat{\mathbf x}_{t|t-1} = F\,\hat{\mathbf x}_{t-1|t-1}, \qquad P_{t|t-1} = F\,P_{t-1|t-1}\,F^\top + Q$$

**Terimler:**
- $\hat{\mathbf x}_{t|t-1}$: bugünkü ölçümü görmeden önceki tahmin.
- $F P F^\top$: önceki belirsizliğin geçişle taşınmış hali; $Q$ ise bu adımda eklenen yeni belirsizlik. Ölçüm gelmeden belirsizlik her adımda büyür.

**Güncelleme adımı:**

$$\mathbf e_t = \mathbf y_t - H\hat{\mathbf x}_{t|t-1}, \qquad S_t = H P_{t|t-1} H^\top + R, \qquad K_t = P_{t|t-1} H^\top S_t^{-1}$$

$$\hat{\mathbf x}_{t|t} = \hat{\mathbf x}_{t|t-1} + K_t\,\mathbf e_t, \qquad P_{t|t} = (I - K_t H)\,P_{t|t-1}$$

**Terimler:**
- $\mathbf e_t$: yenilik; ölçüm ile ölçümün tahmini arasındaki fark.
- $S_t$: yeniliğin kovaryansı; durum belirsizliğinin ölçüme yansıyan kısmı ($HPH^\top$) artı ölçüm gürültüsü ($R$).
- $K_t$: Kalman kazancı matrisi; yeniliğin durumun her bileşenine ne kadar dağıtılacağını belirler.
- $P_{t|t}$: güncellenmiş tahminin kovaryansı.

Bu denklemler, önceki bölümdeki tek boyutlu formülün matris halidir. Türetimi, çok değişkenli normal dağılımın koşullu dağılım formülüne dayanır. Ölçümden önce durum ve ölçüm birlikte normaldir:

$$\begin{pmatrix} \mathbf x_t \\ \mathbf y_t \end{pmatrix} \sim \mathcal N\!\left(\begin{pmatrix} \hat{\mathbf x}_{t|t-1} \\ H\hat{\mathbf x}_{t|t-1} \end{pmatrix},\; \begin{pmatrix} P_{t|t-1} & P_{t|t-1}H^\top \\ H P_{t|t-1} & S_t \end{pmatrix}\right)$$

**Terimler:**
- Köşegen bloklar: durumun ve ölçümün varyansları.
- Köşegen dışı bloklar: durum ile ölçümün kovaryansı; $\mathbf y_t = H\mathbf x_t + \mathbf v_t$ olduğundan $\operatorname{Cov}(\mathbf x_t, \mathbf y_t) = P_{t|t-1}H^\top$'dir.

Normal dağılımda $\mathbf x$'in $\mathbf y$ verildiğinde koşullu ortalaması $\boldsymbol\mu_x + \Sigma_{xy}\Sigma_{yy}^{-1}(\mathbf y - \boldsymbol\mu_y)$, koşullu kovaryansı ise $\Sigma_{xx} - \Sigma_{xy}\Sigma_{yy}^{-1}\Sigma_{yx}$'tir. Blokları yerine koyunca güncelleme denklemleri doğrudan çıkar. Bu türetim önemli bir sonuç verir: gürültüler normal dağılımlıysa Kalman filtresi durumun sonsal dağılımını **tam olarak** hesaplar ve ortalama kare hatayı en küçükleyen tahmindir. Gürültüler normal değilse filtre yine **en iyi doğrusal yansız tahmin edicidir** (BLUE); daha iyisi ancak doğrusal olmayan yöntemlerle elde edilebilir.

**Kısaca:** Kalman filtresi tahmin adımında durumu ve belirsizliğini modelle ileri taşır, güncelleme adımında yeniliği kazançla ağırlıklandırıp ekler; denklemler çok değişkenli normalin koşullu dağılımından gelir ve normal gürültüde tam sonsalı verir.

### Çözümlü örnek: termometre

Bir odanın sıcaklığının her saat rastgele biraz değiştiğini ($Q = 0{,}5$) ve termometrenin hata varyansının $R = 1$ olduğunu düşünelim. Başlangıç tahminimiz $m_0 = 20$ derece, belirsizliği $P_0 = 4$. Termometre sırasıyla 21,0; 21,6 ve 20,8 gösteriyor.

| Saat | Ölçüm | $P_{t\mid t-1} = P + Q$ | $K = P_{t\mid t-1}/(P_{t\mid t-1} + R)$ | Güncel tahmin $m$ | $P_{t\mid t} = (1-K)P_{t\mid t-1}$ |
|---|---|---|---|---|---|
| 1 | 21,0 | 4,5 | 0,818 | $20 + 0{,}818 \times 1{,}0 = 20{,}82$ | 0,818 |
| 2 | 21,6 | 1,318 | 0,569 | $20{,}82 + 0{,}569 \times 0{,}78 = 21{,}26$ | 0,569 |
| 3 | 20,8 | 1,069 | 0,517 | $21{,}26 + 0{,}517 \times (-0{,}46) = 21{,}02$ | 0,517 |

İlk saatte başlangıç tahminine az güvendiğimiz için kazanç büyüktür (0,818) ve tahmin ölçüme çok yaklaşır. Sonraki saatlerde belirsizlik azaldıkça kazanç küçülür ve bir sabite yaklaşır. Bu örnekte $R = 1$ olduğu için güncellenmiş varyans her saatte kazanca eşittir: $P_{t|t} = P_{t|t-1}R/(P_{t|t-1} + R) = K_t R$.

**Kısaca:** Kazanç ilk adımlarda büyüktür ve belirsizlik azaldıkça bir durağan değere yaklaşır; tahmin her adımda yeniliğin kazanç katı kadar düzeltilir.

## Yerel düzey modeli ve üstel düzeltme

Yerel düzey modelinde kazanç birkaç adımda sabit bir değere oturur. Bu **durağan kazancı** bulmak için, tahmin adımındaki varyansın değişmediği noktayı ararız. $\bar P = P_{t|t-1}$ dersek, bir tam döngü (güncelleme ve tahmin) şunu verir:

$$\bar P = \frac{\bar P\,R}{\bar P + R} + Q \quad\Longrightarrow\quad \bar P^{\,2} - Q\,\bar P - QR = 0$$

**Terimler:**
- $\bar P R/(\bar P + R)$: güncelleme sonrası varyans, $(1 - K)\bar P$.
- $+Q$: bir sonraki adımın tahminine eklenen süreç gürültüsü.

Bu ikinci derece denklemin pozitif kökü $\bar P = \bigl(Q + \sqrt{Q^2 + 4QR}\bigr)/2$'dir. **Sinyal-gürültü oranını** $q = Q/R$ olarak tanımlarsak durağan kazanç sadeleşir:

$$K^* = \frac{\bar P}{\bar P + R} = \frac{-q + \sqrt{q^2 + 4q}}{2}$$

**Terimler:**
- $q = Q/R$: düzeyin günlük değişiminin varyansının, ölçüm gürültüsünün varyansına oranı.
- $K^*$: durağan Kalman kazancı; yalnızca $q$'ya bağlıdır.

Termometre örneğinde $q = 0{,}5$ ve $K^* = (-0{,}5 + \sqrt{0{,}25 + 2})/2 = 0{,}5$'tir; tablodaki kazançlar 0,818, 0,569, 0,517 diye bu değere yaklaşıyor. $q = 1$ için $K^* = (\sqrt 5 - 1)/2 \approx 0{,}618$, yani altın oranın tersidir.

Durağan kazançla çalışan filtrenin güncelleme denklemi şudur:

$$\hat x_{t|t} = \hat x_{t-1|t-1} + K^*\bigl(y_t - \hat x_{t-1|t-1}\bigr) = K^*\,y_t + (1 - K^*)\,\hat x_{t-1|t-1}$$

**Terimler:**
- $\hat x_{t|t}$: bugünkü düzey tahmini; yerel düzey modelinde yarının tahmini de budur.
- $K^*$: ağırlık; bugünkü ölçüm $K^*$, önceki tahmin $1 - K^*$ ağırlık alır.

Bu, [basit üstel düzeltmenin](#smoothing) $\alpha = K^*$ ile aynı formülüdür. Yani SES, yerel düzey modelinin durağan Kalman filtresidir. Bu bağlantı SES'in sezgisel ağırlığına bir anlam verir: $\alpha$, düzeyin ne kadar oynak olduğunun ölçüm gürültüsüne oranının ($q$) bir fonksiyonudur. Düzey çok oynaksa $\alpha$ büyük, ölçümler çok gürültülüyse küçük olmalıdır. Üstel düzeltme sayfasında SES'in ARIMA(0,1,1) ile denk olduğunu ($\alpha = 1 + \theta$) görmüştük; üç model aynı tahmin denklemini farklı açılardan yazar.

Nil nehrinin 1871-1970 yıllık akış verisinde en çok olabilirlikle tahmin edilen varyanslar $\sigma^2_\varepsilon = 15078$ ve $\sigma^2_\eta = 1479$'dur; $q = 0{,}098$ ve $K^* = 0{,}268$ bulunur. Aynı seriye doğrudan uydurulan ARIMA(0,1,1) modeli $1 + \theta = 0{,}267$ veriyor; SES'in tahmin ettiği $\alpha$ ise 0,246'dır (fark, başlangıç değerinin farklı tahmin edilmesinden gelir).

**Kısaca:** Yerel düzey modelinin durağan Kalman kazancı yalnızca sinyal-gürültü oranına bağlıdır, $K^* = (-q + \sqrt{q^2+4q})/2$; durağan filtre, $\alpha = K^*$ olan basit üstel düzeltmeyle aynıdır.

## Olabilirlik: tahmin hatası ayrıştırması

Modelin $Q$, $R$ ya da ARMA katsayıları gibi parametreleri bilinmiyorsa en çok olabilirlikle tahmin edilir. Zaman serisinde gözlemler birbirinden bağımsız olmadığı için olabilirlik, gözlemlerin olasılıklarının çarpımı değildir. Ama koşullu olasılıklarla yazılabilir: $p(y_1, \dots, y_T) = \prod_t p(y_t \mid y_1, \dots, y_{t-1})$. Kalman filtresi her adımda tam olarak bu koşullu dağılımı verir: $y_t \mid y_{1:t-1} \sim \mathcal N(H\hat{\mathbf x}_{t|t-1}, S_t)$. Bu nedenle log-olabilirlik yenilikler cinsinden yazılır:

$$\ln L(\boldsymbol\theta) = -\frac12\sum_{t=1}^{T}\Bigl(k\ln 2\pi + \ln\det S_t + \mathbf e_t^\top S_t^{-1}\mathbf e_t\Bigr)$$

**Terimler:**
- $\boldsymbol\theta$: bilinmeyen parametreler ($Q$, $R$, ARMA katsayıları vb.).
- $\mathbf e_t$, $S_t$: filtrenin ürettiği yenilik ve kovaryansı; $\boldsymbol\theta$ değişince değişirler.
- $k$: ölçüm vektörünün boyutu.

Buna **tahmin hatası ayrıştırması** denir. Optimizasyon algoritması her parametre denemesinde filtreyi bir kez çalıştırıp bu toplamı hesaplar. statsmodels'ın `ARIMA` ve `SARIMAX` sınıfları da modeli durum uzayı biçimine çevirip olabilirliği bu yolla hesaplar. Python deneyinde Nil verisi için bu toplamı kendi yazdığımız döngüyle hesapladık ve statsmodels'ın sonucuyla karşılaştırdık: $-632{,}546$ ile $-632{,}538$; küçük fark, ilk gözlemdeki başlangıç belirsizliğinin iki hesapta farklı ele alınmasından kaynaklanıyor.

**Kısaca:** Kalman filtresi her gözlemin geçmişe koşullu dağılımını verdiği için, zaman serisi modellerinin olabilirliği yeniliklerin normal yoğunluklarının toplamı olarak hesaplanır; ARIMA tahmini de bu yolla yapılır.

## Eksik veri ve düzleştirme

Eksik gözlem Kalman filtresi için sorun değildir: ölçüm yoksa güncelleme adımı atlanır, yalnızca tahmin adımı uygulanır. Tahmin modelin öngördüğü gibi ilerler (yerel düzeyde sabit kalır) ve belirsizlik her adımda $Q$ kadar büyür. Ölçümler yeniden gelince kazanç büyür ve tahmin hızla toparlanır. Nil verisinde 15 yıllık bir boşluk açtığımızda, düzeyin filtre standart sapması son ölçümde 64'ten boşluğun sonunda 179'a çıkıyor.

Filtre, her an için yalnızca o ana kadarki ölçümleri kullanır. Geçmişteki bir anın durumunu bütün veriyi kullanarak tahmin etmek istiyorsak (örneğin bir ayın gerçek talep düzeyini, sonraki ayların verisi de geldikten sonra), **düzleştirici** kullanılır. En yaygın biçimi Rauch-Tung-Striebel (RTS) düzleştiricisidir: filtre ileriye doğru çalıştıktan sonra zamanda geriye doğru gider:

$$G_t = P_{t|t}\,F^\top P_{t+1|t}^{-1}, \qquad \hat{\mathbf x}_{t|T} = \hat{\mathbf x}_{t|t} + G_t\bigl(\hat{\mathbf x}_{t+1|T} - \hat{\mathbf x}_{t+1|t}\bigr)$$

$$P_{t|T} = P_{t|t} + G_t\bigl(P_{t+1|T} - P_{t+1|t}\bigr)G_t^\top$$

**Terimler:**
- $\hat{\mathbf x}_{t|T}$: bütün $T$ ölçümü kullanan (düzleştirilmiş) tahmin.
- $G_t$: düzleştirici kazancı; gelecekten gelen düzeltmenin bugüne ne kadar aktarılacağını belirler.
- $\hat{\mathbf x}_{t+1|T} - \hat{\mathbf x}_{t+1|t}$: bir sonraki anın düzleştirilmiş tahmininin, o anın öngörüsünden farkı; yani gelecekteki ölçümlerin getirdiği yeni bilgi.

Düzleştirilmiş tahminin varyansı filtrelenmişinkinden hiçbir zaman büyük değildir. Nil boşluğunun ortasında filtrenin standart sapması 124 iken düzleştiricininki 96'dır; boşluğun sonunda ise fark daha büyüktür (179'a karşı 71), çünkü düzleştirici boşluğun hemen sonrasındaki ölçümleri de kullanır.

**Kısaca:** Eksik gözlemde filtre yalnızca tahmin adımını uygular ve belirsizlik büyür; RTS düzleştiricisi geriye doğru bir geçişle her an için bütün veriyi kullanan, daha kesin tahminler üretir.

## Doğrusal olmayan sistemler

Durum ya da ölçüm denklemi doğrusal değilse (örneğin radar açı ve mesafe ölçer, ama durum kartezyen koordinatlardadır) standart Kalman filtresi doğrudan uygulanamaz. Üç yaygın genelleme vardır. **Genişletilmiş Kalman filtresi** (EKF), doğrusal olmayan fonksiyonları her adımda mevcut tahmin çevresinde birinci dereceden Taylor açılımıyla doğrusallaştırır; basittir ama güçlü doğrusalsızlıkta sapabilir. **Kokusuz (unscented) Kalman filtresi** (UKF), dağılımdan dikkatle seçilmiş birkaç noktayı (sigma noktaları) doğrusal olmayan fonksiyondan geçirip ortalama ve kovaryansı bu noktalardan hesaplar; türev gerektirmez ve genellikle EKF'den daha doğrudur. **Parçacık filtresi**, dağılımı çok sayıda ağırlıklı örnekle temsil eder; normal olmayan ve çok tepeli dağılımları da izleyebilir, ama hesaplama maliyeti yüksektir. Durumun ayrık olduğu özel durum ise [gizli Markov modelleridir](#hmm): orada aynı tahmin-güncelleme döngüsü, normal dağılımlar yerine olasılık vektörleriyle çalışır.

**Kısaca:** Doğrusal olmayan sistemlerde EKF doğrusallaştırır, UKF sigma noktaları kullanır, parçacık filtresi dağılımı örneklerle temsil eder; ayrık durumlu karşılığı gizli Markov modelidir.

## Sınırlamalar ve nasıl çözülür?

- **$Q$ ve $R$ bilinmiyor.** Filtrenin performansı bu iki kovaryansa bağlıdır ve pratikte nadiren bilinirler. *Nasıl çözülür:* Tahmin hatası ayrıştırmasıyla en çok olabilirlik ya da EM algoritmasıyla tahmin etmek; ölçüm cihazının özelliklerinden $R$ hakkında bilgi kullanmak.
- **Model yanlış kurulmuş olabilir.** $Q$ çok küçük seçilirse filtre kendine fazla güvenir, değişimlerin gerisinde kalır ve bantları çok dar olur; çok büyük seçilirse gürültüyü izler. *Nasıl çözülür:* Standartlaştırılmış yeniliklerin karesinin ortalamasını (NIS) izlemek; doğru modelde bu değer yaklaşık 1'dir. Kurye deneyinde doğru modelde 1,008, $Q$ yüz kat küçük seçilince 2,375 bulduk. Yeniliklerin otokorelasyonsuz olması da kontrol edilmelidir.
- **Aykırı ölçümler.** Normal gürültü varsayımı altında tek bir hatalı ölçüm tahmini büyük ölçüde saptırır. *Nasıl çözülür:* Yeniliği $\sqrt{S_t}$'ye bölüp eşik aşılırsa ölçümü atlamak ya da ağırlığını azaltmak; Student-t gürültülü sağlam filtreler kullanmak.
- **Sayısal kararsızlık.** $P_{t|t} = (I - KH)P$ formülü yuvarlama hatalarıyla simetrisini ya da pozitif tanımlılığını kaybedebilir. *Nasıl çözülür:* Joseph biçimini, $P = (I - KH)P(I - KH)^\top + KRK^\top$, ya da karekök (Cholesky) filtrelerini kullanmak.
- **Doğrusal olmama.** *Nasıl çözülür:* EKF, UKF ya da parçacık filtresi.

## Kaynaklar nerede ayrışıyor?

| Konu | Kalman (1960) ve mühendislik geleneği | Murphy | Cryer ve Chan | Durbin ve Koopman; Hyndman ve diğ. |
|---|---|---|---|---|
| Filtrenin gerekçesi | Ortalama kare hatayı en küçükleyen doğrusal tahmin edici (BLUE); normal dağılım varsayımı gerekmez | Bayesçi çıkarım: normal önsel ve olabilirlikle sonsal dağılımın tam hesabı | ARMA olabilirliğini hesaplamak için bir araç | İstatistiksel model sınıfı; tahmin, olabilirlik ve düzleştirme bir arada |
| Durumun anlamı | Fiziksel büyüklükler (konum, hız) | Gizli değişken; HMM'nin sürekli karşılığı | Gelecek tahminlerinden oluşan yapay bir vektör (Akaike gösterimi) | Yorumlanabilir bileşenler: düzey, eğim, mevsim |
| Gürültü kaynakları | Süreç ve ölçüm gürültüsü ayrı | Ayrı | ARMA'da tek şok, ölçüm hatası isteğe bağlı | Durbin-Koopman çok kaynaklı yapısal modeller kullanır; Hyndman ve diğerleri üstel düzeltmeyi tek hata kaynaklı "yenilik" durum uzayı modeli olarak kurar |
| Doğrusal olmama | EKF | EKF, UKF ve parçacık filtresini ayrıntılı ele alır | Ele almaz | Yaklaşık filtreler ve benzetime dayalı yöntemler |

Tek hata kaynaklı (Hyndman) ve çok hata kaynaklı (Durbin-Koopman) yaklaşımlar arasındaki fark, yerel düzey örneğinde görülür: çok kaynaklı modelde $q = Q/R$ iki ayrı varyanstan gelir ve SES'in $\alpha$'sı $K^*$ olarak türetilir; tek kaynaklı modelde ise $\alpha$ doğrudan bir parametredir. Durağan durumda iki model aynı tahminleri üretir.

## Simülasyon: yerel düzey modeli

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda ($q = 0{,}1$, filtre de $q = 0{,}1$ varsayıyor) durağan kazanç 0,270'tir. Ölçümlerin hatası (RMSE) 1,03 iken filtreninki 0,56, düzleştiricininki 0,49'dur. Gerçek düzeyin %93,3'ü filtrenin %95 bandında kalır ve yeniliklerin karesinin ortalaması 0,95'tir.
- Filtrenin varsaydığı $q$'yu 0,001'e indir: kazanç 0,031'e düşer, filtre gerçek düzeyin gerisinde kalır (RMSE 0,85), bant çok daralır ve gerçek düzeyin yalnızca %35'i bandın içinde kalır. Yeniliklerin karesinin ortalaması 1,45'e çıkar; bu değer, filtrenin kendine fazla güvendiğini gösterir.
- Varsayılan $q$'yu 10'a çıkar: kazanç 0,916 olur ve filtre neredeyse ölçümleri kopyalar (RMSE 0,95); yeniliklerin karesinin ortalaması 0,17'ye düşer.
- Gerçek ve varsayılan $q$'yu birlikte 1'e çıkar: kazanç 0,618, yani altın oranın tersi olur.
- Eksik veriyi aç: sarı bölgede filtre tahmini sabit tutar ve bandı her gün genişletir; düzleştirici boşluğun iki yanındaki ölçümleri birleştirdiği için boşluğun içinde de gerçek düzeye çok daha yakındır.

## Python ile

Dört deney yaptık: termometre örneğinin ve durağan kazanç formülünün doğrulanması; Nil nehri verisinde yerel düzey modelinin tahmini, kazancın SES ve ARIMA(0,1,1) ile karşılaştırılması ve olabilirliğin yeniliklerden elle hesaplanması; aynı veride 15 yıllık bir boşlukla eksik verinin etkisi; son olarak bir kuryenin yalnızca GPS konumundan hem konumunun hem hızının tahmin edildiği ve süreç gürültüsünün yanlış seçilmesinin etkisinin 200 tekrarla ölçüldüğü bir takip problemi.

```python
import warnings
import numpy as np, pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.holtwinters import SimpleExpSmoothing
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Elle çözülen örnek: oda sıcaklığı, m0 = 20, P0 = 4, Q = 0,5, R = 1
m, P, Q, R = 20.0, 4.0, 0.5, 1.0
satir = []
for z in [21.0, 21.6, 20.8]:
    Pp = P + Q; K = Pp / (Pp + R); m = m + K * (z - m); P = (1 - K) * Pp
    satir.append([z, Pp, K, m, P])
print("1) Termometre örneği")
print(pd.DataFrame(satir, columns=["ölçüm", "P tahmin", "K", "m güncel", "P güncel"]).round(4).to_string(index=False))
dur = lambda q: (-q + np.sqrt(q * q + 4 * q)) / 2          # durağan kazanç, q = Q / R
print("   durağan kazanç: q = 0,5 için", round(dur(0.5), 4), "  q = 1 için", round(dur(1.0), 4), " (√5 − 1)/2 =", round((5 ** 0.5 - 1) / 2, 4))

# 2) Nil nehri yıllık akış hacmi (1871-1970): yerel düzey modeli
y = sm.datasets.nile.load_pandas().data.volume.values
uc = sm.tsa.UnobservedComponents(y, "llevel").fit(disp=False)
s2e, s2n = uc.params
q = s2n / s2e
print("\n2) Nil: σ²ε =", round(s2e, 1), " σ²η =", round(s2n, 1), " q =", round(q, 4), " durağan K* =", round(dur(q), 4))
kg = uc.filter_results.kalman_gain[0, 0, :]
print("   Kalman kazancı, ilk 6 yıl:", kg[:6].round(3), " son yıl:", round(kg[-1], 4))
ses = SimpleExpSmoothing(y, initialization_method="estimated").fit()
ar = sm.tsa.ARIMA(y, order=(0, 1, 1)).fit()
print("   SES α =", round(ses.params["smoothing_level"], 4), "  ARIMA(0,1,1): 1 + θ =", round(1 + ar.params[0], 4))
# Tahmin hatası ayrıştırmasıyla olabilirlik: yeniliklerden elle hesap
mm, PP, ll = y[0], s2e, 0.0
for t in range(1, len(y)):
    Pp = PP + s2n; S = Pp + s2e; e = y[t] - mm
    ll += -0.5 * (np.log(2 * np.pi) + np.log(S) + e * e / S)
    K = Pp / S; mm += K * e; PP = (1 - K) * Pp
print("   log-olabilirlik: elle (yeniliklerden)", round(ll, 3), "  statsmodels", round(uc.llf, 3))
duz = uc.smoother_results.smoothed_state[0]
print("   düzleştirilmiş düzey 1890, 1898, 1900, 1910:", duz[[19, 27, 29, 39]].round(0))

# 3) Eksik veri: 1911-1925 arası ölçümler silindi
y2 = y.copy(); y2[40:55] = np.nan
uc2 = sm.tsa.UnobservedComponents(y2, "llevel").fit(disp=False)
fsd = np.sqrt(uc2.filter_results.filtered_state_cov[0, 0, :]); ssd = np.sqrt(uc2.smoother_results.smoothed_state_cov[0, 0, :])
print("\n3) Düzeyin standart sapması   1910 (son ölçüm)  1916 (boşluk ortası)  1925 (boşluk sonu)  1927")
print("   filtre      ", fsd[[39, 45, 54, 56]].round(1), "   düzleştirici", ssd[[39, 45, 54, 56]].round(1))

# 4) Kurye takibi: konum ve hız durumu, yalnızca konum ölçülüyor (GPS hatası 15 m), 200 tekrar
F = np.array([[1.0, 1.0], [0.0, 1.0]]); H = np.array([[1.0, 0.0]]); Qd = 0.25 * np.array([[0.25, 0.5], [0.5, 1.0]]); Rd = 225.0
def kalman(z, Qf):
    m = np.array([z[0], 0.0]); P = np.diag([Rd, 100.0]); ms, Ps, mp, Pp, nis = [], [], [], [], []
    for t in range(len(z)):
        if t: m = F @ m; P = F @ P @ F.T + Qf
        mp.append(m.copy()); Pp.append(P.copy())
        S = (H @ P @ H.T)[0, 0] + Rd; K = (P @ H.T).ravel() / S; e = z[t] - m[0]; nis.append(e * e / S)
        m = m + K * e; P = P - np.outer(K, H @ P); ms.append(m.copy()); Ps.append(P.copy())
    ms, Ps, mp, Pp = map(np.array, (ms, Ps, mp, Pp)); sm_ = ms.copy()
    for t in range(len(z) - 2, -1, -1):                       # Rauch-Tung-Striebel düzleştiricisi
        G = Ps[t] @ F.T @ np.linalg.inv(Pp[t + 1]); sm_[t] = ms[t] + G @ (sm_[t + 1] - mp[t + 1])
    return ms, Ps, sm_, np.array(nis)
sonuc = {k: [] for k in ["doğru Q", "Q × 0,01", "Q × 100"]}
rng = np.random.default_rng(8)
for rep in range(200):
    x = np.zeros((120, 2)); x[0] = [0, 8]
    for t in range(1, 120): x[t] = F @ x[t - 1] + rng.multivariate_normal([0, 0], Qd)
    z = x[:, 0] + rng.normal(0, 15, 120)
    for ad, k in zip(sonuc, [1, 0.01, 100]):
        ms, Ps, sm_, nis = kalman(z, Qd * k); s = slice(10, None)
        sonuc[ad].append([np.sqrt(np.mean((z[s] - x[s, 0]) ** 2)), np.sqrt(np.mean((ms[s, 0] - x[s, 0]) ** 2)),
                          np.sqrt(np.mean((sm_[s, 0] - x[s, 0]) ** 2)), np.sqrt(np.mean((ms[s, 1] - x[s, 1]) ** 2)),
                          np.mean(np.abs(ms[s, 0] - x[s, 0]) <= 1.96 * np.sqrt(Ps[s, 0, 0])), nis[s].mean()])
tab = pd.DataFrame({ad: np.mean(v, axis=0) for ad, v in sonuc.items()},
                   index=["konum RMSE: GPS", "konum RMSE: filtre", "konum RMSE: düzleştirici", "hız RMSE: filtre (m/s)",
                          "%95 bant kapsaması", "ortalama NIS (doğru modelde 1)"]).round(3)
print("\n4) Kurye takibi, 200 tekrarın ortalaması (gerçek hız 8 m/s civarında)")
print(tab.to_string())
```

Çıktı:

```
1) Termometre örneği
 ölçüm  P tahmin      K  m güncel  P güncel
  21.0    4.5000 0.8182   20.8182    0.8182
  21.6    1.3182 0.5686   21.2627    0.5686
  20.8    1.0686 0.5166   21.0237    0.5166
   durağan kazanç: q = 0,5 için 0.5   q = 1 için 0.618  (√5 − 1)/2 = 0.618

2) Nil: σ²ε = 15078.0  σ²η = 1478.8  q = 0.0981  durağan K* = 0.268
   Kalman kazancı, ilk 6 yıl: [0.985 0.52  0.382 0.324 0.297 0.283]  son yıl: 0.268
   SES α = 0.2457   ARIMA(0,1,1): 1 + θ = 0.2666
   log-olabilirlik: elle (yeniliklerden) -632.546   statsmodels -632.538
   düzleştirilmiş düzey 1890, 1898, 1900, 1910: [1073. 1000.  919.  863.]

3) Düzeyin standart sapması   1910 (son ölçüm)  1916 (boşluk ortası)  1925 (boşluk sonu)  1927
   filtre       [ 63.6 123.6 179.1  77.3]    düzleştirici [60.1 95.6 70.7 54.5]

4) Kurye takibi, 200 tekrarın ortalaması (gerçek hız 8 m/s civarında)
                                doğru Q  Q × 0,01  Q × 100
konum RMSE: GPS                  14.968    14.968   14.968
konum RMSE: filtre                7.084    16.231   10.210
konum RMSE: düzleştirici          3.860    10.557    5.872
hız RMSE: filtre (m/s)            1.361     1.953    3.901
%95 bant kapsaması                0.952     0.464    0.966
ortalama NIS (doğru modelde 1)    1.008     2.375    0.803
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesap ve durağan kazanç doğrulanıyor.** Termometre örneğinin kazançları 0,818, 0,569 ve 0,517; $q = 0{,}5$ için durağan kazanç 0,5, $q = 1$ için 0,618.
- **Kalman filtresi, SES ve ARIMA(0,1,1) aynı modeli tahmin ediyor.** Nil verisinde filtrenin kazancı ilk yıl 0,985'ten başlayıp altı yılda 0,283'e, son yılda formülün verdiği 0,268'e iniyor. ARIMA(0,1,1)'in $1 + \theta$ değeri 0,267. Olabilirliği yeniliklerden elle hesapladığımızda statsmodels'ın sonucunu (üçüncü ondalığa kadar) elde ediyoruz.
- **Düzleştirici kırılmayı gösteriyor.** Düzleştirilmiş düzey 1890'da 1073, 1898'de 1000, 1900'de 919, 1910'da 863. Literatürde bu düşüş 1899'a ve Asvan barajının yapımına bağlanır.
- **Eksik veride belirsizlik büyüyor, düzleştirici bunu büyük ölçüde geri alıyor.** Boşluk boyunca filtrenin standart sapması 64'ten 179'a çıkıyor; düzleştirici boşluğun sonunda 71 veriyor.
- **Gözlenmeyen hız da tahmin ediliyor.** Kurye örneğinde GPS konum hatası 15,0 m iken filtrenin hatası 7,1 m, düzleştiricininki 3,9 m. Hiç ölçülmeyen hız 1,36 m/s hatayla tahmin ediliyor.
- **Yanlış $Q$, tanı ölçüleriyle yakalanıyor.** Doğru modelde %95 bandın kapsaması 0,952 ve ortalama NIS 1,008. $Q$ yüz kat küçük seçilince filtrenin konum hatası GPS'inkini bile aşıyor (16,2 m), kapsama %46'ya düşüyor, NIS 2,375'e çıkıyor. $Q$ yüz kat büyük seçilince hız tahmini en çok bozuluyor (3,9 m/s) ve NIS 0,803'e iniyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Filtre değişimlerin gerisinde kalıyor.** Varsayılan süreç gürültüsü $Q$ gerçekten küçükse filtre durumun sabit olduğunu sanır ve yeni ölçümlere az ağırlık verir. *Nasıl çözülür:* $Q$'yu olabilirlikle tahmin etmek; ortalama NIS 1'in belirgin biçimde üstündeyse $Q$'yu büyütmek.

**Tahmin ölçüm gürültüsünü izliyor.** $Q$ çok büyük ya da $R$ çok küçük seçilmiştir; kazanç 1'e yakındır. *Nasıl çözülür:* $R$'yi cihazın bilinen hatasından ya da durağan dönemlerdeki ölçümlerin varyansından tahmin etmek, $Q$'yu küçültmek.

**Başlangıçta tahminler çok kötü.** Başlangıç durumu ve kovaryansı keyfi seçilmiştir. *Nasıl çözülür:* Başlangıç kovaryansını büyük (yayvan, diffuse) seçmek; filtre ilk ölçümlerle hızla toparlanır. statsmodels bunu varsayılan olarak yapar ve olabilirliğe ilk gözlemlerin bu belirsizliğini katmaz.

**Kovaryans matrisi negatif özdeğerler veriyor.** Uzun serilerde yuvarlama hataları birikir. *Nasıl çözülür:* Joseph biçimini ya da karekök filtresini kullanmak; $P$'yi her adımda simetrikleştirmek.

**Tek bir aykırı ölçüm tahmini saptırıyor.** *Nasıl çözülür:* Standartlaştırılmış yeniliği bir eşikle (örneğin 3) karşılaştırıp aykırı ölçümü atlamak; bu, eksik veri gibi ele alınır.

**Geçmiş dönemler için filtre çıktısı kullanılıyor.** Geçmişteki bir dönemin durumunu raporlarken yalnızca o güne kadarki veriyi kullanan filtre çıktısı gereksiz yere belirsizdir. *Nasıl çözülür:* Geriye dönük analizde düzleştiriciyi kullanmak; gerçek zamanlı kararlarda ise filtreyi kullanmak, çünkü düzleştirici gelecekteki veriyi kullanır ve geriye dönük testte sızıntıya yol açar.

## Kendini sına

<details><summary>1. Önceki tahminin varyansı 3, ölçüm hatasının varyansı 1. Kalman kazancı nedir ve güncel tahminin varyansı ne olur?</summary>

$K = 3/(3 + 1) = 0{,}75$; güncel varyans $(1 - 0{,}75) \times 3 = 0{,}75$. Kesinliklerle de aynı sonuç çıkar: $1/(1/3 + 1/1) = 0{,}75$. Ölçüm önceki tahminden daha kesin olduğu için yeniliğin dörtte üçü tahmine eklenir.
</details>

<details><summary>2. Bir kurye takibinde yalnızca konum ölçülüyor. Filtre hızı nasıl tahmin edebilir?</summary>

Geçiş denklemi konumu hızla ilişkilendirir ($\text{konum}_t = \text{konum}_{t-1} + \text{hız}_{t-1}\Delta t$). Bu nedenle tahmin kovaryansında konum ile hız arasında korelasyon oluşur ve kazanç matrisinin hız bileşeni sıfır olmaz. Konum ölçümü beklenenden ileride çıkarsa, filtre bu yeniliğin bir kısmını hızın beklenenden yüksek olmasına bağlar ve hız tahminini artırır.
</details>

<details><summary>3. Basit üstel düzeltmenin α parametresi hangi koşulda büyük olmalıdır? Kalman filtresi açısından açıkla.</summary>

SES, yerel düzey modelinin durağan Kalman filtresidir ve $\alpha = K^* = (-q + \sqrt{q^2+4q})/2$, $q = Q/R$'dir. $K^*$, $q$ ile artar. Yani düzeyin dönemden döneme değişiminin varyansı ($Q$), ölçüm gürültüsünün varyansına ($R$) göre büyükse $\alpha$ büyük olmalıdır; ölçümler çok gürültülüyse küçük olmalıdır.
</details>

<details><summary>4. Kalman filtresi eksik bir gözlemi nasıl ele alır ve belirsizliğe ne olur?</summary>

Güncelleme adımını atlar ve yalnızca tahmin adımını uygular: durum $F\hat{\mathbf x}$ ile ilerler, kovaryans $FPF^\top + Q$ olur. Ölçüm gelmediği her adımda belirsizlik $Q$ kadar büyür; ölçümler yeniden geldiğinde kazanç büyük olur ve tahmin hızla düzelir.
</details>

<details><summary>5. Filtrenin ortalama NIS değeri 2,4 çıkıyor. Bu ne anlama gelir?</summary>

NIS, yeniliğin karesinin kendi tahmin edilen varyansına ($S_t$) oranıdır ve doğru modelde ortalaması yaklaşık 1'dir. 2,4 değeri, yeniliklerin filtrenin beklediğinden çok daha büyük olduğunu, yani filtrenin kendine fazla güvendiğini gösterir. Genellikle süreç gürültüsü $Q$ (ya da ölçüm gürültüsü $R$) olduğundan küçük seçilmiştir; deneyimizde $Q$ yüz kat küçük seçilince ortalama NIS 2,375 çıktı.
</details>

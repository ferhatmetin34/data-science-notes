## Bu konu neden var?

Şimdiye kadarki sayfalarda tek bir seriyi kendi geçmişiyle açıkladık. Oysa ekonomide ve iş dünyasında seriler birbirini etkiler: faiz oranı kur ve enflasyonu, reklam harcaması satışları, hava sıcaklığı elektrik tüketimini etkiler. Üstelik etki çoğu zaman iki yönlüdür; satışlar artınca şirket reklam bütçesini de artırabilir. Bu tür sistemleri tek denklemli bir modelle incelemek, hangi değişkenin "girdi", hangisinin "çıktı" olduğuna baştan karar vermeyi gerektirir.

**Vektör otoregresyon (VAR)** modeli bu kararı vermeden çalışır: her değişkeni, bütün değişkenlerin geçmiş değerleriyle açıklar. 1980'de Christopher Sims, makroekonomide yaygın olan büyük yapısal modellere bir alternatif olarak VAR'ı önerdi; bugün merkez bankalarından pazarlama analitiğine kadar pek çok alanda kullanılır. VAR çerçevesi üç soruyu yanıtlamamızı sağlar: bir değişkenin geçmişi diğerinin tahminine katkı sağlıyor mu (**Granger nedenselliği**), bir değişkene gelen şok diğerlerini zaman içinde nasıl etkiliyor (**etki-tepki fonksiyonu**) ve tek tek durağan olmayan seriler arasında uzun vadeli bir denge var mı (**eşbütünleşme**).

**Kısaca:** VAR, birbirini etkileyen birkaç seriyi birlikte modelleyen ve her değişkeni bütün değişkenlerin geçmişiyle açıklayan bir sistemdir; Granger testi, etki-tepki analizi ve eşbütünleşme bu çerçevenin üzerine kurulur.

## VAR modeli

$k$ değişkeni bir vektörde toplayalım: $\mathbf y_t = (y_{1t}, \dots, y_{kt})^\top$. **VAR(p) modeli**, bu vektörün bugünkü değerini son $p$ dönemin değerlerinin doğrusal birleşimi olarak yazar:

$$\mathbf y_t = \mathbf c + A_1\mathbf y_{t-1} + A_2\mathbf y_{t-2} + \dots + A_p\mathbf y_{t-p} + \boldsymbol\varepsilon_t, \qquad \boldsymbol\varepsilon_t \sim (\mathbf 0,\, \Sigma)$$

**Terimler:**
- $\mathbf y_t$: $k$ değişkenin $t$ anındaki değerlerinden oluşan vektör.
- $\mathbf c$: $k$ elemanlı sabit vektörü.
- $A_i$: $k \times k$ katsayı matrisi. $A_i$'nin $(j, m)$ elemanı, $m$. değişkenin $i$ dönem önceki değerinin $j$. değişkenin bugünkü değerine etkisidir.
- $\boldsymbol\varepsilon_t$: $k$ elemanlı şok vektörü; zaman içinde ilişkisizdir ama aynı dönemdeki şoklar birbiriyle ilişkili olabilir.
- $\Sigma$: şokların kovaryans matrisi; köşegen dışı elemanları aynı dönemdeki şokların birlikte hareketini gösterir.

İki değişkenli bir VAR(1) açık yazıldığında yapı daha net görülür:

$$\begin{aligned} y_{1t} &= c_1 + a_{11}\,y_{1,t-1} + a_{12}\,y_{2,t-1} + \varepsilon_{1t} \\ y_{2t} &= c_2 + a_{21}\,y_{1,t-1} + a_{22}\,y_{2,t-1} + \varepsilon_{2t} \end{aligned}$$

**Terimler:**
- $a_{11}$, $a_{22}$: her değişkenin kendi geçmişine bağlılığı.
- $a_{12}$: ikinci değişkenin geçmişinin birinciye etkisi; $a_{21}$ ise tersi.
- $\varepsilon_{1t}$, $\varepsilon_{2t}$: iki denklemin şokları; korelasyonları $\Sigma$'dan gelir.

Her denklem, sağ tarafında aynı açıklayıcı değişkenleri (bütün değişkenlerin $p$ gecikmesi) taşıyan sıradan bir regresyondur. Bu yüzden VAR, her denklem için ayrı ayrı en küçük kareler (OLS) ile tahmin edilir. Bunun etkin olmasının nedeni Zellner'in görünüşte ilişkisiz regresyonlar (SUR) sonucudur: bütün denklemlerin açıklayıcı değişkenleri aynıysa, şoklar arasındaki korelasyonu hesaba katan genelleştirilmiş en küçük kareler, denklem denklem OLS ile aynı tahmini verir.

VAR'ın bedeli parametre sayısıdır: her denklemde $1 + pk$ katsayı, toplamda $k + pk^2$ katsayı vardır. 3 değişken ve 4 gecikmeyle bu 39, 6 değişken ve 4 gecikmeyle 150 katsayı eder. Değişken sayısı arttıkça parametre sayısı karesel büyür ve sınırlı veriyle tahmin hızla güvenilmez hale gelir.

**Kısaca:** VAR(p), her değişkeni bütün değişkenlerin son $p$ değeriyle açıklayan bir denklem sistemidir; her denklem ayrı ayrı OLS ile tahmin edilir, ama parametre sayısı değişken sayısının karesiyle büyür.

### Çözümlü örnek: kira ve konut fiyatı

Bir şehirde aylık kira artışını ($y_1$, %) ve konut fiyatı artışını ($y_2$, %) şu VAR(1) ile modellediğimizi düşünelim:

$$\mathbf c = \begin{pmatrix} 1 \\ 2 \end{pmatrix}, \qquad A = \begin{pmatrix} 0{,}5 & 0{,}2 \\ 0{,}1 & 0{,}6 \end{pmatrix}$$

**Terimler:**
- $a_{12} = 0{,}2$: geçen ayki konut fiyatı artışının bu ayki kira artışına etkisi. Konut fiyatı 1 puan fazla arttıysa kira artışı 0,2 puan yükselir.
- $a_{21} = 0{,}1$: geçen ayki kira artışının bu ayki konut fiyatı artışına etkisi.

Son ay kira %4, konut fiyatı %7 arttıysa bir sonraki ayın tahmini:

- $\hat y_{1} = 1 + 0{,}5 \times 4 + 0{,}2 \times 7 = 4{,}4$
- $\hat y_{2} = 2 + 0{,}1 \times 4 + 0{,}6 \times 7 = 6{,}6$

İki ay sonrası için tahmin, aynı formüle bir önceki tahmini koyarak bulunur: $1 + 0{,}5 \times 4{,}4 + 0{,}2 \times 6{,}6 = 4{,}52$ ve $2 + 0{,}1 \times 4{,}4 + 0{,}6 \times 6{,}6 = 6{,}40$. Uzun vadede tahminler sürecin ortalamasına yaklaşır. Ortalama, $\boldsymbol\mu = \mathbf c + A\boldsymbol\mu$ denkleminden $\boldsymbol\mu = (I - A)^{-1}\mathbf c = (4{,}44;\ 6{,}11)$ olarak bulunur.

**Kısaca:** VAR tahmini, son gözlemleri katsayı matrisiyle çarpıp sabiti eklemekten ibarettir; ileri adımlarda önceki tahminler yerine konur ve tahmin ortalamaya yaklaşır.

## Durağanlık: özdeğerler

Tek değişkenli AR(1)'de durağanlık koşulu $|\phi| < 1$ idi. VAR(1)'de bunun karşılığı, $A$ matrisinin **bütün özdeğerlerinin mutlak değerinin 1'den küçük olmasıdır**. Nedeni, modeli geriye doğru açınca görülür:

$$\mathbf y_t = \boldsymbol\mu + \sum_{i=0}^{\infty} A^i\,\boldsymbol\varepsilon_{t-i}$$

**Terimler:**
- $A^i$: $A$ matrisinin $i$. kuvveti; $i$ dönem önceki şokun bugüne etkisini taşır.
- $\boldsymbol\mu$: sürecin ortalaması.

Bu toplamın sonlu olması için $A^i$'nin sıfıra gitmesi gerekir. $A = V\Lambda V^{-1}$ biçiminde köşegenleştirilebilirse $A^i = V\Lambda^iV^{-1}$ olur ve $\Lambda^i$ yalnızca bütün özdeğerler $|\lambda| < 1$ olduğunda söner. Örneğimizde özdeğerler 0,7 ve 0,4'tür; süreç durağandır ve en yavaş sönen bileşen her ay %30 küçülür.

VAR(p) için aynı koşul, modeli $kp$ boyutlu bir VAR(1) olarak yazan **şirket matrisinin** (companion matrix) özdeğerleri üzerinden kontrol edilir. Eşdeğer olarak $\det(I - A_1z - \dots - A_pz^p) = 0$ denkleminin bütün kökleri birim çemberin dışında olmalıdır; bu, [ARIMA sayfasındaki](#arima) AR polinomu koşulunun matris karşılığıdır.

**Kısaca:** VAR'ın durağan olması için katsayı matrisinin (VAR(p)'de şirket matrisinin) bütün özdeğerleri birim çemberin içinde olmalıdır; aksi halde şokların etkisi sönmez.

## Gecikme sayısının seçimi

Gecikme sayısı $p$ genellikle bilgi kriterleriyle seçilir. Çok değişkenli durumda kriterler, kalıntı kovaryans matrisinin determinantını kullanır:

$$\text{AIC}(p) = \ln\det\hat\Sigma_p + \frac{2\,pk^2}{T}, \qquad \text{BIC}(p) = \ln\det\hat\Sigma_p + \frac{\ln T\;pk^2}{T}$$

**Terimler:**
- $\hat\Sigma_p$: $p$ gecikmeli modelin kalıntılarının tahmini kovaryans matrisi; determinantı, sistemin toplam açıklanamayan değişkenliğinin bir ölçüsüdür.
- $pk^2$: gecikme katsayılarının sayısı; ceza terimi bununla büyür.
- $T$: gözlem sayısı.

BIC'nin cezası $T > 7$ için AIC'ninkinden büyüktür; bu yüzden BIC daha kısa modeller seçer. Gerçek gecikmenin sonlu ve modelin içinde olduğu durumda BIC tutarlıdır, yani örnek büyüdükçe doğru $p$'yi bulma olasılığı 1'e gider. AIC ise tahmin hatasını en küçükleyen modele yöneliktir ve gecikmeyi fazla seçmeye eğilimlidir. Python deneyimizde gerçek gecikmesi 2 olan bir sistemde AIC 2'yi, BIC ise 1'i seçti; ikinci gecikmenin etkisi (0,3) BIC'nin cezasını karşılayacak kadar büyük değildi.

**Kısaca:** VAR'da gecikme sayısı $\ln\det\hat\Sigma$'ya dayanan AIC ya da BIC ile seçilir; BIC daha kısa modeller seçer ve zayıf gecikmeleri atlayabilir.

## Granger nedenselliği

Clive Granger 1969'da şu tanımı önerdi: **$x$'in geçmişi, $y$'nin kendi geçmişine ek olarak $y$'nin gelecekteki değerini tahmin etmeye yardım ediyorsa, $x$ $y$'nin Granger nedenidir.** Tanım tahmine dayalıdır: "x y'ye neden olur" değil, "x'i bilmek y'yi daha iyi tahmin etmemizi sağlar" der.

VAR çerçevesinde bu, $y$'nin denkleminde $x$'in bütün gecikmelerinin katsayılarının sıfır olup olmadığını sınamaktır. İki değişkenli VAR(p) için sıfır hipotezi $H_0: a_{21}^{(1)} = \dots = a_{21}^{(p)} = 0$'dır ve bir F testiyle sınanır:

$$F = \frac{(\text{RSS}_r - \text{RSS}_u)\,/\,q}{\text{RSS}_u\,/\,(T - m)}$$

**Terimler:**
- $\text{RSS}_r$: **kısıtlı** modelin (yalnızca $y$'nin kendi gecikmeleri) kalıntı kareler toplamı.
- $\text{RSS}_u$: **kısıtsız** modelin ($x$'in gecikmeleri de eklenmiş) kalıntı kareler toplamı.
- $q$: sınanan kısıt sayısı, yani $x$'in gecikme sayısı.
- $T$: denklemi tahmin etmekte kullanılan gözlem sayısı; $m$ ise kısıtsız modeldeki katsayı sayısı.
- $H_0$ altında $F$, $(q,\, T - m)$ serbestlik dereceli F dağılımına uyar.

Formülün mantığı şudur: $x$'in gecikmeleri gerçekten bir şey katmıyorsa, onları eklemek kalıntı kareler toplamını yalnızca rastlantısal olarak biraz düşürür. Düşüş, kısıtsız modelin hata varyansına göre büyükse $x$'in katkısı rastlantıyla açıklanamaz.

**Çözümlü örnek.** Bir kafenin 40 haftalık verisinde, Instagram paylaşım sayısının ($x$) ertesi haftanın müşteri sayısını ($y$) tahmin etmeye katkısını sınayalım. $y$'yi yalnızca kendi bir gecikmesiyle açıklayan modelin kalıntı kareler toplamı $\text{RSS}_r = 59{,}80$, $x$'in bir gecikmesi de eklenince $\text{RSS}_u = 47{,}17$ oluyor. Kısıtsız modelde $m = 3$ katsayı (sabit, $y_{t-1}$, $x_{t-1}$) ve $q = 1$ kısıt var:

$$F = \frac{(59{,}80 - 47{,}17)/1}{47{,}17/(40 - 3)} = \frac{12{,}63}{1{,}275} = 9{,}91$$

%5 düzeyinde $F(1, 37)$ kritik değeri 4,11'dir; $p = 0{,}003$. Paylaşım sayısı, müşteri sayısının Granger nedenidir.

Granger nedenselliği gerçek nedensellik değildir. Testin "x → y" demesi şu durumlarda yanıltıcı olabilir:

- **Ortak neden.** Üçüncü bir değişken $z$, $x$'i bir dönem, $y$'yi iki dönem sonra etkiliyorsa, $x$ $y$'den önce hareket eder ve testi geçer. Deneyimizde böyle bir sistemde $z$ modelde yokken test her denemede (%100) "x → y" dedi; $z$ eklenince oran %6'ya, yani nominal düzeye indi.
- **Beklentiler.** İnsanlar geleceği öngörüp bugün davrandığında, sonuç nedenden önce görünür. Python deneyindeki ABD verisinde tüketim büyümesi GSYH büyümesinin Granger nedeni çıkıyor ($p < 0{,}0001$), tersi çıkmıyor ($p = 0{,}36$). Bunun tüketimin GSYH'yi "yarattığı" anlamına gelmesi gerekmez; sürekli gelir hipotezine göre hane halkı gelecekteki gelir beklentisine göre harcar ve bu beklenti gerçekleşen gelirden önce tüketimde görünür.
- **Ölçüm sıklığı.** Etki bir günde gerçekleşiyor ama veri aylıksa, iki değişken aynı ayda birlikte hareket eder ve Granger testi bunu göremez; bu durumda ilişki şokların korelasyonunda ($\Sigma$) kalır.
- **Doğrusal olmama.** Test yalnızca doğrusal tahmin katkısını ölçer.

**Kısaca:** Granger testi, bir değişkenin gecikmelerinin diğerinin denklemine katkısını F testiyle ölçer; "önce gelir ve tahmine yardım eder" anlamındadır ve ortak nedenler, beklentiler ve ölçüm sıklığı nedeniyle gerçek nedensellikten ayrılabilir.

### Çapraz korelasyon ve ön beyazlatma

Granger testine daha basit bir yoldan da yaklaşılabilir: iki seri arasındaki **çapraz korelasyona** $r_k(X, Y)$ bakmak, yani $X_t$ ile $Y_{t+k}$ arasındaki korelasyonu farklı $k$ değerleri için hesaplamak. Cryer ve Chan, bu yaklaşımın tuzağını açıkça gösterir. $X$ ve $Y$ birbirinden bağımsız ama her biri kendi içinde otokorelasyonlu ise çapraz korelasyonun varyansı yaklaşık olarak

$$\operatorname{Var}\bigl[r_k(X, Y)\bigr] \approx \frac{1}{n}\left(1 + 2\sum_{j=1}^{\infty}\rho_j(X)\,\rho_j(Y)\right)$$

**Terimler:**
- $\rho_j(X)$, $\rho_j(Y)$: iki serinin kendi otokorelasyonları.
- $n$: gözlem sayısı.

olur. İki seri de güçlü pozitif otokorelasyonluysa parantez içi büyür ve $\pm 1{,}96/\sqrt n$ sınırı gerçek varyansı çok küçük gösterir; bağımsız seriler arasında "anlamlı" çapraz korelasyonlar çıkar. Çözüm **ön beyazlatmadır** (prewhitening): $X$'e bir ARIMA modeli kurulur, aynı filtre hem $X$'e hem $Y$'ye uygulanır ve çapraz korelasyon filtrelenmiş seriler arasında hesaplanır. Formüldeki toplam, serilerden biri beyaz gürültü olunca sıfırlanır. Granger testi aynı işi regresyonla yapar: $y$'nin kendi gecikmelerini denkleme koyarak onun otokorelasyonunu önce açıklar, sonra $x$'in ek katkısına bakar.

**Kısaca:** Otokorelasyonlu seriler arasındaki ham çapraz korelasyon yanıltıcıdır; ön beyazlatma ya da Granger testindeki gibi kendi gecikmeleri kontrol etmek bu yanılgıyı giderir.

## Durağan olmayan serilerde Granger testi

[Durağanlık sayfasında](#duraganlik) iki bağımsız rastgele yürüyüş arasındaki regresyonun çoğu zaman "anlamlı" çıktığını görmüştük. Granger testi de durağan olmayan serilerde aynı sorundan etkilenir: F istatistiği standart F dağılımına uymaz. Deneyimizde iki bağımsız rastgele yürüyüş arasında, düzeylerde kurulan VAR(2) ile yapılan test %5 yerine %11,2 oranında "x → y" dedi.

İki çözüm vardır. Birincisi serilerin farkını alıp testi durağan seriler üzerinde yapmaktır; deneyimizde bu oran %5,4'e indi. Ama seriler eşbütünleşikse fark almak uzun vadeli ilişkiyi atar. İkincisi **Toda-Yamamoto yöntemidir**: seriler en fazla $d_{\max}$ kez fark gerektiriyorsa, düzeylerde VAR$(p + d_{\max})$ kurulur ama yalnızca ilk $p$ gecikmenin katsayıları sınanır. Fazladan eklenen gecikmeler, durağan olmayan bileşenin testin dağılımını bozmasını engeller ve Wald istatistiği yeniden standart ki-kare dağılımına uyar. Bu yöntem serilerin eşbütünleşik olup olmadığını bilmeyi gerektirmez. Deneyimizde reddetme oranı %5,6 oldu.

**Kısaca:** Durağan olmayan serilerde düzeyde yapılan Granger testi fazla reddeder; fark almak ya da Toda-Yamamoto yöntemi (fazladan $d_{\max}$ gecikme ekleyip yalnızca ilk $p$'yi sınamak) doğru boyutu geri getirir.

## Etki-tepki fonksiyonları ve varyans ayrıştırması

Katsayı matrislerine tek tek bakmak, sistemin dinamiğini anlamakta zordur; çünkü bir değişkenin etkisi diğerleri üzerinden dolanarak geri döner. **Etki-tepki fonksiyonu** (impulse response function, IRF) bu dolaşımı özetler: bir değişkene tek seferlik bir şok verildiğinde, bütün değişkenlerin sonraki dönemlerde nasıl tepki verdiğini gösterir. Durağan bir VAR(1)'de, $j$. değişkene gelen bir birimlik şokun $h$ dönem sonra $i$. değişkene etkisi $A^h$ matrisinin $(i, j)$ elemanıdır. Kira örneğinde $A^2 = \begin{pmatrix} 0{,}27 & 0{,}22 \\ 0{,}11 & 0{,}38 \end{pmatrix}$ olduğundan, kirada bir puanlık beklenmedik bir artış iki ay sonra konut fiyatı artışını 0,11 puan yükseltir.

Sorun şudur: şoklar aynı dönemde ilişkiliyse ($\Sigma$ köşegen değilse) "yalnızca $x$'e gelen bir şok" gerçekte gözlenmez; $x$ şoklandığında $y$ de genellikle aynı anda şoklanır. Bunun için şoklar **ortogonalleştirilir**. En yaygın yöntem $\Sigma$'nın **Cholesky ayrıştırmasıdır**:

$$\Sigma = PP^\top, \qquad \boldsymbol\varepsilon_t = P\,\mathbf u_t, \qquad \operatorname{Var}(\mathbf u_t) = I$$

**Terimler:**
- $P$: köşegeni pozitif, alt üçgen matris.
- $\mathbf u_t$: birbirinden bağımsız, varyansı 1 olan "yapısal" şoklar.
- Ortogonal etki-tepki: $\Theta_h = A^h P$; $(i, j)$ elemanı, $j$. yapısal şoka $i$. değişkenin $h$ dönem sonraki tepkisidir.

$P$ alt üçgen olduğu için, sıralamada önce gelen değişken aynı dönemde sonrakilerden etkilenmez, ama sonrakileri etkiler. Bu bir **varsayımdır** ve sonuçlar sıralamaya bağlıdır. ABD verisinde GSYH'yi önce koyduğumuzda tüketim şokuna GSYH'nin aynı çeyrekteki tepkisi tanım gereği sıfırdır; tüketimi GSYH'den önce koyunca aynı tepki 0,39 puan olur. Şokların korelasyonu küçükse sıralama önemsizdir; korelasyon büyüdükçe (bu veride GSYH ile yatırım kalıntıları arasında 0,76) sıralama sonucu belirleyen bir tercih haline gelir.

**Tahmin hatası varyans ayrıştırması** (FEVD), bir değişkenin $h$ adımlık tahmin hatasının varyansının ne kadarının her yapısal şoktan geldiğini gösterir:

$$\omega_{ij}(h) = \frac{\sum_{s=0}^{h-1}\theta_{ij,s}^2}{\sum_{s=0}^{h-1}\sum_{m=1}^{k}\theta_{im,s}^2}$$

**Terimler:**
- $\theta_{ij,s}$: $\Theta_s$ matrisinin $(i, j)$ elemanı, yani $j$. şoka $i$. değişkenin $s$ adım sonraki ortogonal tepkisi.
- Pay: $j$. şokun $i$. değişkenin tahmin hatasına katkısı; payda: bütün şokların toplam katkısı.

ABD verisinde GSYH'nin 8 çeyreklik tahmin hatası varyansının %85'i kendi şokundan, %13'ü tüketim, %2,5'i yatırım şokundan gelir; bu paylar da Cholesky sıralamasına bağlıdır.

**Kısaca:** Etki-tepki fonksiyonu bir şokun sistemde zaman içindeki yayılımını, varyans ayrıştırması ise tahmin belirsizliğinin kaynaklarını gösterir; şoklar ilişkiliyse ikisi de ortogonalleştirmede yapılan sıralama varsayımına bağlıdır.

## Eşbütünleşme ve VECM

[Durağanlık sayfasında](#duraganlik) bir istisnayı not etmiştik: iki seri tek tek $I(1)$ (bir kez fark alınınca durağan) olduğu halde aralarındaki belirli bir doğrusal birleşim durağansa, bu seriler **eşbütünleşiktir** (cointegrated). Aynı ürünün iki şehirdeki fiyatı buna iyi bir örnektir: iki fiyat da rastgele dolaşır, ama aradaki fark taşıma maliyeti civarında kalır, çünkü fark açılınca tüccarlar ucuz yerden alıp pahalı yerde satar ve farkı kapatır.

Biçimsel olarak, $\mathbf y_t$'nin bileşenleri $I(1)$ ve $\boldsymbol\beta^\top\mathbf y_t$ durağansa $\boldsymbol\beta$ **eşbütünleşme vektörüdür**. Engle ve Granger'ın temsil teoremi, eşbütünleşik bir sistemin **hata düzeltme** biçiminde yazılabileceğini gösterir. Bu biçime vektör hata düzeltme modeli (VECM) denir:

$$\Delta\mathbf y_t = \boldsymbol\alpha\,\boldsymbol\beta^\top\mathbf y_{t-1} + \Gamma_1\,\Delta\mathbf y_{t-1} + \dots + \Gamma_{p-1}\,\Delta\mathbf y_{t-p+1} + \mathbf c + \boldsymbol\varepsilon_t$$

**Terimler:**
- $\Delta\mathbf y_t = \mathbf y_t - \mathbf y_{t-1}$: değişkenlerin bu dönemki değişimi.
- $\boldsymbol\beta^\top\mathbf y_{t-1}$: geçen dönemki **dengeden sapma** (hata düzeltme terimi). Fiyat örneğinde $p_{\text{İst}} - p_{\text{İzm}} - 2$ gibi bir ifadedir.
- $\boldsymbol\alpha$: **uyum hızları**; her değişkenin dengeden sapmanın ne kadarını bir dönemde kapattığı. Negatif işaret, değişkenin sapmayı azaltacak yönde hareket ettiğini gösterir.
- $\Gamma_i$: kısa dönem dinamiklerini taşıyan katsayı matrisleri.
- $\Pi = \boldsymbol\alpha\boldsymbol\beta^\top$: düzey terimlerinin katsayı matrisi; **rankı** eşbütünleşme ilişkisi sayısına eşittir.

Bu yapı, eşbütünleşik serilerde neden sadece farklarla VAR kurulmaması gerektiğini de açıklar: farklarla kurulan VAR, $\boldsymbol\alpha\boldsymbol\beta^\top\mathbf y_{t-1}$ terimini atar; yani "fark açıldıysa kapanacak" bilgisini kaybeder.

Eşbütünleşme iki yaygın yöntemle sınanır:

- **Engle-Granger iki adımlı yöntemi:** önce bir seri diğerine OLS ile regres edilir, sonra kalıntılara birim kök testi uygulanır. Kalıntı durağansa seriler eşbütünleşiktir. Kalıntılar tahmin edilmiş bir ilişkiden geldiği için olağan ADF kritik değerleri kullanılamaz; daha negatif özel kritik değerler gerekir. Yöntem yalnızca bir ilişki arar ve hangi değişkenin bağımlı seçildiğine duyarlıdır.
- **Johansen yöntemi:** VECM'i en çok olabilirlikle tahmin eder ve $\Pi$ matrisinin rankını sırayla sınar. **İz istatistiği** $\lambda_{\text{iz}}(r) = -T\sum_{i=r+1}^{k}\ln(1 - \hat\lambda_i)$, "rank en fazla $r$" hipotezini sınar; burada $\hat\lambda_i$ tahmin edilen kanonik korelasyonların karesidir. Birden fazla eşbütünleşme ilişkisini aynı anda bulabilir.

**Çözümlü örnek.** İstanbul fiyatı ile İzmir fiyatı arasındaki farkın dengeden sapması, her gün yalnızca %20'si kapanarak, yani $u_t = 0{,}8\,u_{t-1} + e_t$ biçiminde azalıyorsa, bir sapmanın yarıya inmesi için gereken süre (yarı ömür) $\ln 0{,}5 / \ln 0{,}8 = 3{,}11$ gündür. Python deneyinde bu sistemden üretilen veride VECM, İstanbul'un uyum hızını 0,183 (gerçek değer 0,2), İzmir'inkini 0,004 buldu; yani farkı kapatan yalnızca İstanbul fiyatıdır.

**Kısaca:** Eşbütünleşik seriler tek tek rastgele dolaşır ama aralarındaki fark dengeye döner; VECM bu dönüşü uyum hızlarıyla modeller, Engle-Granger ve Johansen testleri ilişkinin varlığını sınar.

## Sınırlamalar ve nasıl çözülür?

- **Parametre patlaması.** $k + pk^2$ katsayı, birkaç değişkenden sonra eldeki veriyi aşar ve tahminler oynaklaşır. *Nasıl çözülür:* Bayesçi VAR (BVAR) ile katsayıları önsel dağılımlarla küçültmek (Minnesota önseli, her değişkenin kendi ilk gecikmesine yakın, diğer katsayıları sıfıra yakın varsayar); ya da lasso gibi cezalı tahmin kullanmak.
- **Sıralamaya bağlı sonuçlar.** Cholesky ortogonalleştirmesi aynı dönemdeki etkilerin yönünü varsayar. *Nasıl çözülür:* Sıralamayı iktisadi bilgiyle gerekçelendirmek ve farklı sıralamalarla sonuçların değişip değişmediğini raporlamak; sıralamadan bağımsız **genelleştirilmiş etki-tepki** (Pesaran ve Shin) kullanmak ya da işaret kısıtlarıyla yapısal VAR kurmak.
- **Granger nedensellik ile gerçek nedensellik karışıklığı.** *Nasıl çözülür:* Olası ortak nedenleri modele eklemek, sonucu "tahmine katkı" olarak yorumlamak ve gerçek etki sorusu için deney ya da [nedensel çıkarım](#nedensellik) yöntemleri kullanmak.
- **Yapısal kırılmalar.** Politika değişikliği ya da kriz gibi olaylar katsayıları değiştirir ve sabit katsayılı VAR iki dönemin ortalamasını tahmin eder. *Nasıl çözülür:* Kırılma tarihlerini sınamak, örneği bölmek ya da zamanla değişen katsayılı modellere ([Kalman filtresi](#kalman) ile tahmin edilen durum uzayı modelleri) geçmek.
- **Durağan olmama ve eşbütünleşme belirsizliği.** Testler küçük örneklerde zayıftır ve birbiriyle çelişebilir; ABD tüketim ve gelir verisinde Engle-Granger testi eşbütünleşmeyi reddedemezken ($p = 0{,}26$) Johansen testi sınırda reddediyor (iz istatistiği 15,53, kritik değer 15,49). *Nasıl çözülür:* İktisadi gerekçeyi test sonucuyla birlikte değerlendirmek, düzeyde ve farkta kurulan modelleri tahmin performansıyla karşılaştırmak, Granger testinde Toda-Yamamoto yöntemini kullanmak.

## Kaynaklar nerede ayrışıyor?

| Konu | Sims (1980), Lütkepohl (2005) | Hyndman ve Athanasopoulos (FPP) | Cryer ve Chan | Engle-Granger (1987), Johansen (1991), Toda-Yamamoto (1995) |
|---|---|---|---|---|
| VAR'ın amacı | Az varsayımla sistem dinamiği ve politika analizi; etki-tepki merkezde | Esas olarak tahmin aracı; birkaç değişken için önerilir | Çok değişkenli modellere sınırlı yer verir; iki seri arasındaki ilişkiyi regresyon ve çapraz korelasyonla inceler | Uzun vadeli denge ilişkilerine odaklanır |
| Durağan olmayan seriler | Sims, Stock ve Watson (1990): düzeyde tahmin tutarlıdır, ama bazı testlerin dağılımı standart değildir | Seriler durağan değilse fark alınmasını, eşbütünleşikse VECM kullanılmasını önerir | Fark almayı ve ön beyazlatmayı önerir | Eşbütünleşikse fark almak bilgi kaybettirir; Toda-Yamamoto, eşbütünleşmeyi bilmeden düzeyde Granger testini mümkün kılar |
| Nedensellik | Granger testini ve etki-tepki fonksiyonlarını sıralama varsayımlarıyla birlikte yorumlar | Granger testine kısaca değinir | Sahte korelasyon ve ön beyazlatma üzerinden uyarır | Hata düzeltme terimi üzerinden uzun dönem nedensellik tanımlar |
| Gecikme seçimi | AIC, BIC ve HQ'nun özelliklerini karşılaştırır; tahmin için AIC'yi, tutarlılık için BIC'yi öne çıkarır | AIC ve BIC'yi önerir, VAR'ın aşırı parametreli olmaya eğilimli olduğunu belirtir | Tek değişkenli modellerde AIC ve BIC | Johansen testinde gecikme seçiminin sonucu etkilediğini belirtir |

## Simülasyon: VAR(1), Granger testi ve sıralama

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda ($a_{21} = 0{,}3$, $a_{12} = 0$, $T = 150$) x → y testi $F = 15{,}02$, $p < 0{,}001$ verir, tahmin edilen katsayı 0,33'tür; ters yönde test $p = 0{,}355$ ile anlamlı değildir.
- Sıralamayı "önce y" yap: Granger testleri ve kesikli çizgi hiç değişmez, ama x şokuna y'nin aynı andaki ortogonal tepkisi 0,50'den 0,00'a iner. Bu fark tamamen şokların korelasyonundan ($\rho = 0{,}5$) ve sıralama varsayımından gelir.
- $a_{21}$'i 0 yap: x artık y'yi etkilemiyor ve test bunu doğru görür ($p = 0{,}526$). Ama ilk sıralamada ortogonal tepki h = 0'da yine 0,50'dir; aynı andaki birlikte hareket Granger nedenselliği değildir.
- $a_{21} = 0{,}1$ seçip $T$'yi 50'ye indir: gerçek ama zayıf etki görülmez ($p = 0{,}100$). $T = 500$'de aynı etki açıkça yakalanır ($F = 11{,}70$, $p < 0{,}001$).
- $a_{11} = a_{22} = 0{,}9$ ve $a_{12} = a_{21} = 0{,}4$ yap: en büyük özdeğer 1,30 olur, seriler patlar ve test anlamını yitirir. Tek tek katsayıların hepsi 1'den küçük olsa da sistem durağan değildir.

## Python ile

Yedi deney yaptık: elle çözülen VAR(1) ve Granger F örneklerinin doğrulanması; gerçek modeli bilinen bir reklam ve satış sisteminde gecikme seçimi, Granger testi ve etki-tepki; ortak neden tuzağı; bağımsız rastgele yürüyüşlerde düzeyde, farkta ve Toda-Yamamoto yöntemiyle yapılan Granger testlerinin karşılaştırılması; ABD makro verisinde Granger testleri, Cholesky sıralamasının etkisi ve varyans ayrıştırması; son olarak iki şehirdeki fiyatlar ve ABD tüketim-gelir verisinde eşbütünleşme.

```python
import warnings
import numpy as np, pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.api import VAR
from statsmodels.tsa.stattools import coint
from statsmodels.tsa.vector_ar.vecm import coint_johansen, VECM
from scipy import stats
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Elle çözülen VAR(1) örneği: kira artışı ve konut fiyatı artışı (aylık, %)
A = np.array([[0.5, 0.2], [0.1, 0.6]]); c = np.array([1.0, 2.0]); son = np.array([4.0, 7.0])
f1 = c + A @ son; f2 = c + A @ f1
print("1) Özdeğerler:", np.linalg.eigvals(A).round(3), " ortalama μ = (I − A)⁻¹c:", np.linalg.solve(np.eye(2) - A, c).round(3))
print("   1 adım tahmin:", f1.round(3), " 2 adım tahmin:", f2.round(3))
print("   A² =", A @ A, "→ kiradaki bir şokun 2 ay sonra konut fiyatına etkisi:", (A @ A)[1, 0])

# 2) Elle çözülen Granger F testi: Instagram paylaşımı (x) → haftalık müşteri (y), 40 hafta
rng = np.random.default_rng(3); n = 41; x = np.zeros(n); y = np.zeros(n)
for t in range(1, n):
    x[t] = 0.5 * x[t - 1] + rng.normal(); y[t] = 0.4 * y[t - 1] + 0.5 * x[t - 1] + rng.normal()
kisit = sm.OLS(y[1:], sm.add_constant(y[:-1])).fit()
genis = sm.OLS(y[1:], np.column_stack([np.ones(40), y[:-1], x[:-1]])).fit()
F = (kisit.ssr - genis.ssr) / (genis.ssr / (40 - 3))
print("\n2) RSS kısıtlı:", round(kisit.ssr, 2), " RSS geniş:", round(genis.ssr, 2), " F =", round(F, 2),
      " p =", round(stats.f.sf(F, 1, 37), 4), " kritik F(1, 37) =", round(stats.f.ppf(0.95, 1, 37), 2))

# 3) Reklam harcaması → satış: gerçek model VAR(2), satış reklamı etkilemiyor
rng = np.random.default_rng(7); n = 400; r_ = np.zeros(n); s = np.zeros(n)
for t in range(2, n):
    r_[t] = 2 + 0.6 * r_[t - 1] + rng.normal()
    s[t] = 5 + 0.5 * s[t - 1] + 0.8 * r_[t - 1] + 0.3 * r_[t - 2] + rng.normal()
d = pd.DataFrame({"reklam": r_, "satis": s})[10:]
sec = VAR(d).select_order(8).selected_orders
print("\n3) Gecikme seçimi:", {k: int(v) for k, v in sec.items()}, " (gerçek gecikme 2)")
v2 = VAR(d).fit(2)
print(v2.params.round(3).to_string())
print("   Granger p: reklam → satış", f"{v2.test_causality('satis', ['reklam'], kind='f').pvalue:.1e}",
      "  satış → reklam", round(v2.test_causality("reklam", ["satis"], kind="f").pvalue, 3))
irf = v2.irf(20).irfs[:, 1, 0]
print("   reklamdaki 1 birimlik şoka satışın tepkisi, h = 0..5:", irf[:6].round(3), " 20 adımda toplam:", round(irf.sum(), 2))
print("   uzun dönem çarpanı (gerçek): (0,8 + 0,3) / ((1 − 0,5)(1 − 0,6)) =", round(1.1 / (0.5 * 0.4), 2))

# 4) Ortak neden tuzağı: z hem x'i (1 gecikme) hem y'yi (2 gecikme) etkiliyor, x y'yi etkilemiyor
def ortak(r, n=200):
    z = np.zeros(n); x = np.zeros(n); y = np.zeros(n)
    for t in range(2, n):
        z[t] = 0.7 * z[t - 1] + r.normal(); x[t] = 0.8 * z[t - 1] + r.normal(); y[t] = 0.8 * z[t - 2] + r.normal()
    return pd.DataFrame({"x": x, "y": y, "z": z})[10:]
iki = uc = 0
for k in range(300):
    D = ortak(np.random.default_rng(1000 + k))
    iki += VAR(D[["x", "y"]]).fit(2).test_causality("y", ["x"], kind="f").pvalue < 0.05
    uc += VAR(D).fit(2).test_causality("y", ["x"], kind="f").pvalue < 0.05
print("\n4) 'x → y' reddetme oranı (300 deneme): z modelde yokken", f"%{100 * iki / 300:.1f}", "  z modeldeyken", f"%{100 * uc / 300:.1f}")

# 5) Bağımsız iki rastgele yürüyüş: düzeyde test, farkta test, Toda-Yamamoto
def gecik(v, p): return np.column_stack([v[p - i - 1:len(v) - i - 1] for i in range(p)])
duz = fark = ty = 0
for k in range(500):
    r = np.random.default_rng(5000 + k); n = 200
    X = pd.DataFrame({"x": np.cumsum(r.normal(size=n)), "y": np.cumsum(r.normal(size=n))})
    duz += VAR(X).fit(2).test_causality("y", ["x"], kind="f").pvalue < 0.05
    fark += VAR(X.diff().dropna()).fit(1).test_causality("y", ["x"], kind="f").pvalue < 0.05
    p, dmax = 2, 1; L = p + dmax            # Toda-Yamamoto: VAR(p + d_max) kur, yalnızca ilk p gecikmeyi sına
    Z = np.column_stack([np.ones(n - L), gecik(X.y.values, L), gecik(X.x.values, L)])
    o = sm.OLS(X.y.values[L:], Z).fit(); R = np.zeros((p, Z.shape[1])); R[0, 1 + L] = R[1, 2 + L] = 1
    ty += o.wald_test(R, scalar=True).pvalue < 0.05
print("\n5) Bağımsız rastgele yürüyüşlerde 'x → y' reddetme oranı (500 deneme, nominal %5):")
print("   düzeyde VAR(2)", f"%{100 * duz / 500:.1f}", "  farkta VAR(1)", f"%{100 * fark / 500:.1f}", "  Toda-Yamamoto", f"%{100 * ty / 500:.1f}")

# 6) ABD makro verisi (1959-2009, çeyreklik): GSYH, tüketim ve yatırımın büyüme oranları
md = sm.datasets.macrodata.load_pandas().data
g = np.log(md[["realgdp", "realcons", "realinv"]]).diff().dropna() * 100
g.columns = ["gsyh", "tuketim", "yatirim"]
vm = VAR(g).fit(maxlags=8, ic="aic")
print("\n6) AIC'nin seçtiği gecikme:", vm.k_ar, "  durağan mı:", vm.is_stable())
sat = [[a, b, round(vm.test_causality(b, [a], kind="f").pvalue, 4)] for a in g.columns for b in g.columns if a != b]
print(pd.DataFrame(sat, columns=["neden (?)", "sonuç", "Granger p"]).to_string(index=False))
print("   kalıntı korelasyonları:\n", pd.DataFrame(np.corrcoef(vm.resid.T), index=g.columns, columns=g.columns).round(2).to_string())
o1 = vm.irf(8).orth_irfs[:4, 0, 1]
o2 = VAR(g[["yatirim", "tuketim", "gsyh"]]).fit(vm.k_ar).irf(8).orth_irfs[:4, 2, 1]
print("   tüketim şokuna GSYH'nin ortogonal tepkisi, h = 0..3")
print("     sıralama gsyh, tüketim, yatırım:", o1.round(3), "   sıralama yatırım, tüketim, gsyh:", o2.round(3))
print("   GSYH'nin 8 çeyreklik tahmin hatası varyansının paylaşımı (gsyh, tüketim, yatırım):", vm.fevd(8).decomp[0, 7].round(3))

# 7) Eşbütünleşme: aynı ürünün iki şehirdeki fiyatı; İstanbul fiyatı İzmir'e 2 TL farkla bağlı
rng = np.random.default_rng(11); n = 500
izmir = 100 + np.cumsum(rng.normal(0, 1, n)); u = np.zeros(n)
for t in range(1, n): u[t] = 0.8 * u[t - 1] + rng.normal(0, 0.8)
P = pd.DataFrame({"izmir": izmir, "istanbul": 2 + izmir + u})
t_eg, p_eg, _ = coint(P.istanbul, P.izmir)
j = coint_johansen(P, 0, 1)
print("\n7) Engle-Granger: t =", round(t_eg, 2), " p =", f"{p_eg:.1e}", "  Johansen iz istatistikleri:", j.lr1.round(2), " %5 kritik:", j.cvt[:, 1].round(2))
ve = VECM(P, k_ar_diff=1, coint_rank=1, deterministic="ci").fit()
print("   β (eşbütünleşme vektörü):", ve.beta.ravel().round(3), " sabit:", ve.det_coef_coint.ravel().round(3), "  α (uyum hızları):", ve.alpha.ravel().round(3))
print("   farkın yarı ömrü (gerçek AR katsayısı 0,8 ile):", round(np.log(0.5) / np.log(0.8), 2), "gün")
lc = np.log(md[["realcons", "realdpi"]])
t2, p2, _ = coint(lc.realcons, lc.realdpi); j2 = coint_johansen(lc, 0, 2)
print("   ABD log tüketim ve log gelir: Engle-Granger p =", round(p2, 3), "  Johansen iz (r = 0):", round(j2.lr1[0], 2), " %5 kritik:", round(j2.cvt[0, 1], 2))
```

Çıktı:

```
1) Özdeğerler: [0.4+0.j 0.7+0.j]  ortalama μ = (I − A)⁻¹c: [4.444 6.111]
   1 adım tahmin: [4.4 6.6]  2 adım tahmin: [4.52 6.4 ]
   A² = [[0.27 0.22]
 [0.11 0.38]] → kiradaki bir şokun 2 ay sonra konut fiyatına etkisi: 0.11

2) RSS kısıtlı: 59.8  RSS geniş: 47.17  F = 9.91  p = 0.0032  kritik F(1, 37) = 4.11

3) Gecikme seçimi: {'aic': 2, 'bic': 1, 'hqic': 2, 'fpe': 2}  (gerçek gecikme 2)
           reklam  satis
const       2.470  4.345
L1.reklam   0.576  0.841
L1.satis    0.044  0.505
L2.reklam   0.025  0.270
L2.satis   -0.069  0.017
   Granger p: reklam → satış 2.5e-70   satış → reklam 0.12
   reklamdaki 1 birimlik şoka satışın tepkisi, h = 0..5: [0.    0.841 1.179 1.096 0.877 0.619]  20 adımda toplam: 5.08
   uzun dönem çarpanı (gerçek): (0,8 + 0,3) / ((1 − 0,5)(1 − 0,6)) = 5.5

4) 'x → y' reddetme oranı (300 deneme): z modelde yokken %100.0   z modeldeyken %6.0

5) Bağımsız rastgele yürüyüşlerde 'x → y' reddetme oranı (500 deneme, nominal %5):
   düzeyde VAR(2) %11.2   farkta VAR(1) %5.4   Toda-Yamamoto %5.6

6) AIC'nin seçtiği gecikme: 1   durağan mı: True
neden (?)   sonuç  Granger p
     gsyh tuketim     0.3598
     gsyh yatirim     0.0137
  tuketim    gsyh     0.0000
  tuketim yatirim     0.0000
  yatirim    gsyh     0.0226
  yatirim tuketim     0.0489
   kalıntı korelasyonları:
          gsyh  tuketim  yatirim
gsyh     1.00     0.61     0.76
tuketim  0.61     1.00     0.14
yatirim  0.76     0.14     1.00
   tüketim şokuna GSYH'nin ortogonal tepkisi, h = 0..3
     sıralama gsyh, tüketim, yatırım: [0.    0.296 0.087 0.049]    sıralama yatırım, tüketim, gsyh: [0.39  0.353 0.123 0.064]
   GSYH'nin 8 çeyreklik tahmin hatası varyansının paylaşımı (gsyh, tüketim, yatırım): [0.849 0.127 0.025]

7) Engle-Granger: t = -6.97  p = 1.0e-08   Johansen iz istatistikleri: [44.1   2.21]  %5 kritik: [15.49  3.84]
   β (eşbütünleşme vektörü): [ 1.    -0.991]  sabit: [1.022]   α (uyum hızları): [0.004 0.183]
   farkın yarı ömrü (gerçek AR katsayısı 0,8 ile): 3.11 gün
   ABD log tüketim ve log gelir: Engle-Granger p = 0.262   Johansen iz (r = 0): 15.53  %5 kritik: 15.49
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesaplar doğrulanıyor.** Kira örneğinin özdeğerleri 0,7 ve 0,4, ortalaması (4,44; 6,11), tahminleri (4,4; 6,6) ve (4,52; 6,40); Granger örneğinde $F = 9{,}91$, $p = 0{,}003$.
- **Model doğru yapıyı buluyor, BIC bir gecikmeyi atlıyor.** Reklam-satış sisteminde AIC, HQ ve FPE gerçek gecikmeyi (2) seçerken BIC 1'i seçiyor. Tahmin edilen katsayılar gerçek değerlere yakın (0,841 ve 0,270 karşısında 0,8 ve 0,3); satışın reklama etkisi yok ($p = 0{,}12$). Reklamdaki tek seferlik bir şokun satışa toplam etkisi 20 adımda 5,08; gerçek modelin uzun dönem çarpanı $(0{,}8 + 0{,}3)/((1 - 0{,}5)(1 - 0{,}6)) = 5{,}5$.
- **Ortak neden testi tamamen yanıltıyor.** $z$ modelde yokken x → y hipotezi 300 denemenin hepsinde reddediliyor; $z$ eklenince reddetme oranı %6'ya iniyor.
- **Durağan olmayan seriler testi bozuyor, Toda-Yamamoto düzeltiyor.** Bağımsız rastgele yürüyüşlerde düzeyde yapılan test %11,2 oranında yanlış alarm veriyor; farkta %5,4, Toda-Yamamoto ile %5,6.
- **Gerçek veride Granger sonucu bir beklenti hikâyesi anlatıyor.** ABD verisinde tüketim büyümesi GSYH büyümesini öncülüyor ($p < 0{,}0001$), tersi yok ($p = 0{,}36$). GSYH ve yatırım kalıntıları arasındaki korelasyon 0,76; sıralamayı değiştirmek, tüketim şokuna GSYH'nin ilk çeyrekteki tepkisini 0'dan 0,39'a çıkarıyor.
- **Eşbütünleşme testleri her zaman aynı şeyi söylemiyor.** Simüle edilen fiyatlarda iki test de ilişkiyi açıkça buluyor ve VECM farkı kapatanın İstanbul fiyatı olduğunu gösteriyor (uyum hızları 0,183 ve 0,004). ABD tüketim ve gelirinde ise Engle-Granger eşbütünleşme bulmuyor ($p = 0{,}262$), Johansen sınırda buluyor (15,53 karşısında 15,49).

## Sık görülen sorunlar ve nasıl çözülür?

**Granger testi her yönde anlamlı çıkıyor.** Seriler durağan değilse ya da güçlü bir ortak trend taşıyorsa test fazla reddeder. *Nasıl çözülür:* Önce birim kök testleri yapmak; durağan değilse farkta ya da Toda-Yamamoto yöntemiyle sınamak; ortak etkenleri modele eklemek.

**Sonuçlar gecikme sayısına göre değişiyor.** Granger testi seçilen $p$'ye duyarlıdır: çok az gecikme gerçek bir etkiyi kaçırır, çok fazlası testin gücünü düşürür. *Nasıl çözülür:* $p$'yi bilgi kriterleriyle seçmek, kalıntılarda otokorelasyon kalmadığını Portmanteau testiyle kontrol etmek ve sonucu birkaç $p$ değeriyle raporlamak.

**Etki-tepki grafiği sıralamaya göre tamamen değişiyor.** Kalıntılar güçlü korelasyonluysa Cholesky sıralaması aynı dönemdeki etkilerin tamamını önce gelen değişkene verir. *Nasıl çözülür:* Sıralamayı gerekçelendirmek, alternatif sıralamaları ve genelleştirilmiş etki-tepkiyi raporlamak; güven aralıklarıyla birlikte (bootstrap) yorumlamak.

**Değişken ekledikçe tahminler kötüleşiyor.** Her yeni değişken her denkleme $p$ katsayı ekler ve tahmin varyansı büyür. *Nasıl çözülür:* Değişken sayısını sınırlamak, Bayesçi küçültme ya da cezalı tahmin kullanmak, tahmin performansını [geriye dönük testle](#ts-backtest) karşılaştırmak.

**Eşbütünleşik serilerde farkla kurulan VAR uzun vadede sapıyor.** Fark almak hata düzeltme terimini atar; model, aradaki farkın kapanacağını bilmez. *Nasıl çözülür:* Johansen testiyle eşbütünleşme rankını belirleyip VECM kurmak.

**Engle-Granger testi bağımlı değişkenin seçimine göre farklı sonuç veriyor.** İki adımlı yöntem tek bir yönde regresyon kurar ve küçük örneklerde yön önemlidir. *Nasıl çözülür:* Her iki yönü de denemek ya da simetrik olan Johansen testini kullanmak.

## Kendini sına

<details><summary>1. Bir VAR(1)'in katsayı matrisinin bütün elemanları 1'den küçük. Süreç kesinlikle durağan mıdır?</summary>

Hayır. Durağanlığı belirleyen tek tek katsayılar değil, matrisin özdeğerleridir. Örneğin $a_{11} = a_{22} = 0{,}9$ ve $a_{12} = a_{21} = 0{,}4$ olan matrisin özdeğerleri 1,3 ve 0,5'tir; en büyük özdeğer 1'i aştığı için şoklar sönmez ve seriler patlar.
</details>

<details><summary>2. Granger testinde F istatistiğinin payı ve paydası neyi ölçer?</summary>

Pay, $x$'in gecikmeleri eklenince kalıntı kareler toplamının ne kadar düştüğünü kısıt sayısına böler; yani $x$'in kısıt başına sağladığı açıklama gücüdür. Payda, kısıtsız modelin hata varyansının tahminidir. Oran büyükse, $x$'in katkısı rastlantısal bir düşüşle açıklanamayacak kadar büyüktür.
</details>

<details><summary>3. Bir analist, dondurma satışlarının boğulma vakalarının Granger nedeni olduğunu buluyor. Bu sonucu nasıl yorumlarsın?</summary>

Büyük olasılıkla ortak bir neden vardır: hava sıcaklığı. Sıcaklık hem dondurma satışını hem denize girenlerin sayısını artırır; dondurma satışı biraz daha erken tepki veriyorsa Granger testini geçer. Sıcaklığı modele eklemek bu ilişkiyi büyük ölçüde ortadan kaldırmalıdır. Granger nedenselliği "önce gelir ve tahmine yardım eder" demektir, gerçek nedensellik demek değildir.
</details>

<details><summary>4. İki seri eşbütünleşikse, farkları alınarak kurulan bir VAR neyi kaybeder?</summary>

Hata düzeltme terimini, yani $\boldsymbol\alpha\boldsymbol\beta^\top\mathbf y_{t-1}$'i kaybeder. Bu terim, iki seri arasındaki fark dengeden saptığında sapmanın kapanacağını söyler. Farkla kurulan VAR bu bilgiyi kullanamadığı için uzun ufuklu tahminlerde iki serinin birbirinden uzaklaşmasına izin verir.
</details>

<details><summary>5. Toda-Yamamoto yönteminde neden fazladan gecikme eklenir ama bu gecikmeler sınanmaz?</summary>

Seriler durağan değilse düzeyde kurulan VAR'da birim kök, sınanan katsayıların dağılımını standart olmaktan çıkarır. Fazladan $d_{\max}$ gecikme eklemek bu durağan olmayan bileşeni "emer"; sınanan ilk $p$ gecikmenin Wald istatistiği yeniden standart ki-kare dağılımına uyar. Fazladan gecikmeler yalnızca bu düzeltme için oradadır; onları da sınamak yeniden standart olmayan dağılım sorununu getirir.
</details>

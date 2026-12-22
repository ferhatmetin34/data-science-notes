## Bu konu neden var?

Sınıflandırma yöntemleri iki büyük aileye ayrılır. **Ayırt edici (discriminative) modeller**, [lojistik regresyon](#lojistik) gibi, bir gözlemin sınıfının olasılığını $P(y \mid x)$ doğrudan modeller. **Üretici (generative) modeller** ise her sınıfın verisinin nasıl dağıldığını, yani $P(x \mid y)$'yi modeller ve sınıf olasılığını Bayes teoremiyle geri hesaplar. [Naive Bayes](#naive-bayes) bu ailenin en basit üyesidir.

**Gauss ayırma analizi (Gaussian discriminant analysis)**, her sınıfın özelliklerinin çok değişkenli bir normal dağılıma uyduğunu varsayan üretici bir sınıflandırma yöntemidir. Bütün sınıfların aynı kovaryans matrisini paylaştığı varsayılırsa yönteme **doğrusal ayırma analizi (Linear Discriminant Analysis, LDA)** denir ve sınıflar arasındaki sınırlar düz çizgi (genel olarak hiper düzlem) olur. Her sınıfın kendi kovaryans matrisi olursa **karesel ayırma analizi (Quadratic Discriminant Analysis, QDA)** elde edilir ve sınırlar eğri (ikinci dereceden) olur.

LDA'nın bu sayfada ele alınan ikinci bir yüzü daha vardır. Ronald Fisher 1936'da, sınıfları birbirinden en iyi ayıran doğrultuyu arayan bir **boyut indirgeme** yöntemi olarak önermiştir. İki bakış aynı doğrultuyu bulur; bu yüzden LDA hem bir sınıflandırıcı hem de [PCA](#pca)'nın denetimli bir karşılığı olarak kullanılır. Yöntem hızlıdır, kapalı biçimde çözülür, çok sınıflı problemlere doğal olarak genişler ve az veride şaşırtıcı derecede iyi çalışır. Kredi skorlamanın ilk modelleri, yüz tanımada "Fisherfaces" ve biyolojide tür ayırma bu yöntemin klasik uygulamalarıdır.

**Kısaca:** LDA ve QDA her sınıfı bir normal dağılımla modelleyip Bayes teoremiyle sınıflandıran üretici yöntemlerdir; ortak kovaryans doğrusal sınır, ayrı kovaryans eğri sınır verir ve LDA aynı zamanda denetimli bir boyut indirgeme yöntemidir.

## Bayes karar kuralı: üretici yaklaşımın temeli

$K$ sınıf olsun. Bir sınıfın verideki genel oranına **önsel olasılık (prior)** $\pi_k = P(y = k)$, o sınıftaki özelliklerin yoğunluk fonksiyonuna **sınıf koşullu yoğunluk** $f_k(x) = p(x \mid y = k)$ denir. Bayes teoremi bir gözlem görüldükten sonraki **sonsal olasılığı (posterior)** verir:

$$P(y = k \mid x) = \frac{\pi_k\, f_k(x)}{\sum_{j=1}^{K} \pi_j\, f_j(x)}$$

**Terimler:**
- $\pi_k$: $k$ sınıfının önsel olasılığı; veride sınıfın payıyla tahmin edilir.
- $f_k(x)$: $k$ sınıfına ait gözlemlerin $x$ civarında ne kadar yoğun olduğu.
- Payda: bütün sınıflar için aynıdır ve yalnızca olasılıkların toplamını 1 yapar.

Hata olasılığını en küçük yapan kural, sonsal olasılığı en büyük olan sınıfı seçmektir. Buna **Bayes karar kuralı**, bu kuralın hata oranına da **Bayes hatası** denir; gerçek dağılımlar bilinse bile hiçbir sınıflandırıcı bundan daha az hata yapamaz. Payda bütün sınıflar için aynı olduğundan ve logaritma sıralamayı değiştirmediğinden, karar için şu **ayırma fonksiyonunu (discriminant function)** karşılaştırmak yeter:

$$\delta_k(x) = \log \pi_k + \log f_k(x)$$

- $\delta_k(x)$: $k$ sınıfının $x$ noktası için aldığı puan (discriminant function); en yüksek puanı alan sınıf seçilir.

Üretici yöntemlerin hepsi bu kuralı kullanır; aralarındaki fark $f_k(x)$ için hangi modelin seçildiğidir. Naive Bayes özellikleri sınıf içinde bağımsız sayar, LDA ve QDA ise özellikler arasındaki korelasyonu da içeren çok değişkenli normal dağılım kullanır.

**Kısaca:** üretici sınıflandırıcılar her sınıfın veri dağılımını ve önsel olasılığını tahmin eder, sonra $\log \pi_k + \log f_k(x)$ değeri en büyük olan sınıfı seçer; dağılımlar doğru modellenirse bu kural ulaşılabilecek en düşük hatayı verir.

## QDA: her sınıfa ayrı bir normal dağılım

Çok değişkenli normal dağılımın yoğunluğu şudur:

$$f_k(x) = \frac{1}{(2\pi)^{d/2}\,|\Sigma_k|^{1/2}} \exp\!\left(-\tfrac{1}{2}(x - \mu_k)^{\top}\Sigma_k^{-1}(x - \mu_k)\right)$$

**Terimler:**
- $d$: özellik sayısı.
- $\mu_k$: $k$ sınıfının ortalama vektörü; sınıfın merkezi.
- $\Sigma_k$: $k$ sınıfının kovaryans matrisi; sınıfın hangi yönlerde ne kadar yayıldığını ve özelliklerin birbiriyle ilişkisini tutar.
- $|\Sigma_k|$: kovaryans matrisinin determinantı; dağılımın kapladığı "hacmin" ölçüsü.
- $(x - \mu_k)^{\top}\Sigma_k^{-1}(x - \mu_k)$: **Mahalanobis uzaklığının karesi**; $x$'in sınıf merkezinden, sınıfın kendi yayılımına göre ölçeklenmiş uzaklığı.

Bu yoğunluğun logaritması ayırma fonksiyonuna konunca, bütün sınıflar için aynı olan $-\tfrac{d}{2}\log 2\pi$ terimi atılır ve **QDA ayırma fonksiyonu** elde edilir:

$$\delta_k(x) = -\tfrac{1}{2}\log|\Sigma_k| - \tfrac{1}{2}(x - \mu_k)^{\top}\Sigma_k^{-1}(x - \mu_k) + \log \pi_k$$

İfade üç parçanın toplamıdır ve her birinin sezgisel bir anlamı vardır. Mahalanobis terimi, noktanın sınıf merkezine yakınlığını sınıfın kendi şekline göre ölçer: uzamış bir sınıfta uzun eksen boyunca uzaklık daha az cezalandırılır. Determinant terimi geniş yayılan sınıfları cezalandırır, çünkü yoğunlukları her noktada daha düşüktür. Önsel terim, sık görülen sınıfa önceden bir avantaj verir. İki sınıf arasındaki sınır $\delta_1(x) = \delta_0(x)$ eşitliğiyle tanımlanır; bu eşitlikte $x$'in karesel terimleri kalır, bu yüzden sınır elips, parabol ya da hiperbol biçiminde ikinci dereceden bir eğridir.

**Kısaca:** QDA her sınıfa kendi ortalaması ve kovaryansıyla bir normal dağılım uydurur; ayırma fonksiyonu Mahalanobis uzaklığı, yayılım cezası ve önsel olasılığın toplamıdır ve sınırlar ikinci dereceden eğrilerdir.

## LDA: ortak kovaryans ve doğrusal sınırın türetilmesi

LDA'nın tek ek varsayımı bütün sınıfların aynı kovaryans matrisini paylaşmasıdır: $\Sigma_k = \Sigma$. Bu varsayım altında QDA ayırma fonksiyonunda iki şey olur. Birincisi, $\log|\Sigma|$ terimi bütün sınıflar için aynıdır ve karşılaştırmada düşer. İkincisi, Mahalanobis teriminin açılımı

$$(x - \mu_k)^{\top}\Sigma^{-1}(x - \mu_k) = x^{\top}\Sigma^{-1}x - 2\,x^{\top}\Sigma^{-1}\mu_k + \mu_k^{\top}\Sigma^{-1}\mu_k$$

biçimindedir ve ilk terim $x^{\top}\Sigma^{-1}x$ de sınıftan bağımsızdır, dolayısıyla düşer. Geriye $x$'e göre doğrusal bir ifade kalır:

$$\delta_k(x) = x^{\top}\Sigma^{-1}\mu_k - \tfrac{1}{2}\mu_k^{\top}\Sigma^{-1}\mu_k + \log \pi_k$$

**Terimler:**
- $\Sigma$: bütün sınıfların paylaştığı kovaryans matrisi.
- $\Sigma^{-1}\mu_k$: $x$'in katsayı vektörü; sınıf merkezinin kovaryansın tersiyle "beyazlatılmış" hâli.
- $-\tfrac{1}{2}\mu_k^{\top}\Sigma^{-1}\mu_k + \log \pi_k$: sınıfa özgü sabit terim.

İki sınıf için $\delta_1(x) - \delta_0(x)$ farkı sonsal olasılıkların logaritmik oranına (log-odds) eşittir ve tam olarak bir doğrusal fonksiyondur:

$$\log\frac{P(y = 1 \mid x)}{P(y = 0 \mid x)} = w^{\top}x + b, \qquad w = \Sigma^{-1}(\mu_1 - \mu_0), \qquad b = -\tfrac{1}{2}(\mu_1 + \mu_0)^{\top}\Sigma^{-1}(\mu_1 - \mu_0) + \log\frac{\pi_1}{\pi_0}$$

- $\mu_1$, $\mu_0$: iki sınıfın merkezleri (ortalama vektörleri); $\Sigma$: iki sınıfın ortak kovaryans matrisi; $\pi_1$, $\pi_0$: önsel olasılıklar.
- $w$: karar sınırına dik yön (hangi özelliğin ne kadar ağırlık aldığı); $b$: sınırın yerini kaydıran sabit.

Karar sınırı $w^{\top}x + b = 0$ hiper düzlemidir. Önseller eşitse bu düzlem iki merkezin tam ortasından geçer; bir sınıf daha sıksa düzlem öbür sınıfa doğru kayar. Sınırın yönü merkezleri birleştiren doğruya dik değildir; kovaryansın tersi bu doğrultuyu verinin yayılımına göre büker.

### Çözümlü örnek: tek özellik

Bir fabrikada makinelerin titreşim düzeyi ölçülüyor. Sağlam makinelerde ortalama 2, arızalı makinelerde 5, iki grupta da standart sapma 1'dir ve makinelerin %10'u arızalıdır. Önseller eşit olsaydı sınır iki ortalamanın tam ortası, 3,5 olurdu. Tek boyutta LDA sınırı şu formülle bulunur:

$$x^{*} = \frac{\mu_0 + \mu_1}{2} + \frac{\sigma^2}{\mu_1 - \mu_0}\log\frac{\pi_0}{\pi_1} = 3{,}5 + \frac{\ln 9}{3} \approx 4{,}23$$

Arıza nadir olduğu için sınır arızalı tarafa 0,73 birim kayar. Titreşimi 4 olan bir makinenin arızalı olma olasılığı yalnızca 0,33'tür; 5 olan bir makinede bu olasılık 0,91'e çıkar.

Arızalı makinelerin titreşimi daha değişkense (standart sapma 2), ortak kovaryans varsayımı bozulur ve QDA gerekir. Bu durumda karar denklemi ikinci dereceden olur ve iki kökü vardır: 4,42 ve $-2{,}42$. Makine 4,42'nin üstünde arızalı sayılır, ama $-2{,}42$'nin altında da arızalı sayılır, çünkü yayılımı geniş olan arızalı grubun yoğunluğu uçlarda sağlam grubunkinden yavaş azalır. Tek boyutta bile QDA'nın sınırı iki parçalı olabilir.

### Çözümlü örnek: iki özellik

Bir tarama programında iki laboratuvar testinin sonuçları (x₁, x₂) ölçülüyor. Sağlıklı dört kişinin sonuçları (1, 2), (2, 3), (3, 3), (2, 4); hastalık taşıyan dört kişininki (4, 5), (5, 5), (6, 7), (5, 7) olsun ve önseller eşit kabul edilsin.

1. **Ortalamalar:** sağlıklı grup için $\mu_0 = (2, 3)$, hasta grup için $\mu_1 = (5, 6)$.
2. **Ortak kovaryans:** her grubun örnek kovaryansı ayrı hesaplanır ve serbestlik derecesine göre birleştirilir: $\hat\Sigma = \frac{(n_0 - 1)S_0 + (n_1 - 1)S_1}{n_0 + n_1 - 2}$. Burada $S_0 = \begin{bmatrix}0{,}67 & 0{,}33\\0{,}33 & 0{,}67\end{bmatrix}$, $S_1 = \begin{bmatrix}0{,}67 & 0{,}67\\0{,}67 & 1{,}33\end{bmatrix}$ ve $\hat\Sigma = \begin{bmatrix}0{,}67 & 0{,}5\\0{,}5 & 1\end{bmatrix}$ çıkar.
3. **Katsayılar:** $\hat\Sigma^{-1} = \begin{bmatrix}2{,}4 & -1{,}2\\-1{,}2 & 1{,}6\end{bmatrix}$ ve $w = \hat\Sigma^{-1}(\mu_1 - \mu_0) = \hat\Sigma^{-1}(3, 3) = (3{,}6;\ 1{,}2)$. Sabit terim $b = -18$'dir.
4. **Sınır:** $3{,}6\,x_1 + 1{,}2\,x_2 = 18$, yani $x_2 = 15 - 3x_1$. İki merkezin ortası olan (3,5; 4,5) noktası tam sınırın üzerindedir.

Sonuçları (4, 4) olan biri için $w^{\top}x + b = 1{,}2$ ve hasta olma olasılığı $1/(1 + e^{-1{,}2}) = 0{,}77$'dir. Sonuçları (3, 5) olan biri için değer $-1{,}2$, olasılık 0,23'tür. İki kişinin merkez noktasına Öklid uzaklıkları aynı olduğu hâlde sonuç farklıdır, çünkü x₁ testi bu veride ayrımda x₂'den çok daha belirleyicidir. Ortak kovaryansın tersi bunu katsayılara yansıtır: $w$'nin birinci bileşeni ikincisinin üç katıdır.

**Kısaca:** ortak kovaryans varsayımı altında ayırma fonksiyonundaki karesel terimler sınıflar arasında birbirini götürür ve geriye doğrusal bir fonksiyon kalır; iki sınıfta log-odds $w^{\top}x + b$ biçimindedir ve $w = \Sigma^{-1}(\mu_1 - \mu_0)$'dır.

## Parametrelerin tahmini ve yanlılık-varyans dengesi

Gauss ayırma analizinin parametreleri en çok olabilirlik yöntemiyle kapalı biçimde tahmin edilir: önsel $\hat\pi_k = n_k/n$, ortalama $\hat\mu_k$ sınıfın örnek ortalaması, QDA'da kovaryans $\hat\Sigma_k$ sınıfın örnek kovaryansı, LDA'da ise birleştirilmiş kovaryans $\hat\Sigma = \frac{1}{n - K}\sum_k \sum_{i: y_i = k}(x_i - \hat\mu_k)(x_i - \hat\mu_k)^{\top}$'dir. İterasyona, öğrenme oranına ya da başlangıç noktasına gerek yoktur.

LDA ile QDA arasındaki seçim bir [yanlılık-varyans](#bias-varyans) dengesidir. Simetrik bir $d \times d$ kovaryans matrisinin $d(d+1)/2$ bağımsız elemanı vardır. 50 özellikli ve 3 sınıflı bir problemde LDA 1275 kovaryans parametresi tahmin ederken QDA $3 \times 1275 = 3825$ parametre tahmin eder. Gaussian Naive Bayes ise yalnızca $3 \times 50 = 150$ varyans tahmin eder. QDA esnektir ama az veride bu kadar parametreyi güvenilir tahmin edemez; LDA'nın daha katı varsayımı yanlılık getirir ama varyansı azaltır. Kovaryanslar gerçekten farklı ve veri boldur ise QDA, aksi hâlde LDA kazanır.

### Düzenlileştirilmiş ayırma analizi

Friedman (1989) iki yöntem arasında sürekli bir geçiş önermiştir. **Düzenlileştirilmiş ayırma analizi (Regularized Discriminant Analysis, RDA)** her sınıfın kovaryansını ortak kovaryansa doğru, ortak kovaryansı da köşegen bir matrise doğru büzer:

$$\hat\Sigma_k(\alpha) = \alpha\,\hat\Sigma_k + (1 - \alpha)\,\hat\Sigma, \qquad \hat\Sigma(\gamma) = \gamma\,\hat\Sigma + (1 - \gamma)\,\hat\sigma^2 I$$

**Terimler:**
- $\alpha$: QDA ($\alpha = 1$) ile LDA ($\alpha = 0$) arasındaki konum.
- $\gamma$: ortak kovaryansın tam hâli ($\gamma = 1$) ile bütün yönlerde eşit varyanslı köşegen hâli ($\gamma = 0$) arasındaki konum.
- $\hat\sigma^2 I$: köşegeni ortalama varyans olan birim matris katı.

Bu büzülme özellikle özellik sayısı örnek sayısına yaklaştığında ya da onu aştığında zorunludur, çünkü o durumda örnek kovaryansı tekildir ve tersi alınamaz. Uygun büzülme miktarı çapraz doğrulamayla ya da Ledoit ve Wolf'un (2004) analitik formülüyle seçilir. scikit-learn'de `shrinkage="auto"` bu formülü kullanır ve aşağıdaki deneyde 200 boyutta doğruluğu %49,5'ten %67,3'e çıkarır.

**Kısaca:** parametreler kapalı biçimde tahmin edilir; QDA'nın parametre sayısı sınıf sayısıyla katlandığı için az veride LDA daha iyi genelleşir ve RDA ile büzülme bu iki uç arasında ayarlanabilir bir denge kurar.

## Naive Bayes ve lojistik regresyonla ilişkisi

**Gaussian Naive Bayes**, QDA'nın kovaryans matrislerinin köşegen olduğu, yani özelliklerin sınıf içinde birbirinden bağımsız sayıldığı özel hâlidir. Her sınıfın her özelliği için yalnızca bir varyans tahmin edilir. Bu varsayım özellikler arasındaki korelasyonu yok sayar; korelasyon güçlüyse aynı bilgi iki kez sayılır ve sınırın eğimi bozulur. Buna karşılık parametre sayısı çok azdır ve yüksek boyutta sağlamdır.

Lojistik regresyonla ilişki daha derindir. LDA'nın türetilmesinde gördüğümüz gibi, ortak kovaryanslı normal dağılım varsayımı altında log-odds tam olarak $w^{\top}x + b$'dir; yani sonsal olasılık

$$P(y = 1 \mid x) = \frac{1}{1 + e^{-(w^{\top}x + b)}}$$

biçiminde bir lojistik fonksiyondur. Lojistik regresyon da aynı fonksiyonel biçimi kullanır. İki yöntem aynı model ailesini farklı yollarla tahmin eder:

- **LDA**, $x$ ile $y$'nin **ortak** olabilirliğini en büyük yapar ve $w$'yi ortalamalar ile kovaryanstan hesaplar. Bunu yaparken $x$'in dağılımına dair bilgiyi de kullanır.
- **Lojistik regresyon**, yalnızca **koşullu** olabilirliği, $P(y \mid x)$'i en büyük yapar ve $x$'in dağılımı hakkında hiçbir varsayım yapmaz.

Bu farkın iki sonucu vardır. Normallik varsayımı doğruysa LDA daha verimlidir: Efron (1975), bu durumda lojistik regresyonun LDA ile aynı doğruluğa ulaşmak için kabaca 1,5 ile 2 kat daha fazla veriye ihtiyaç duyduğunu göstermiştir. Ng ve Jordan (2002) da üretici modellerin asimptotik başarılarına daha az örnekle yaklaştığını, ayırt edici modellerin ise veri çoğaldıkça daha düşük asimptotik hataya ulaştığını göstermiştir. Varsayım yanlışsa, örneğin dağılımlar çarpık, kalın kuyruklu ya da aykırı değerler içeriyorsa, LDA'nın ortalama ve kovaryans tahminleri bozulur, lojistik regresyon ise karar sınırına yakın noktalara odaklandığı için çok daha sağlam kalır. Aşağıdaki deneyde uzak aykırı değerler LDA'nın doğruluğunu %92,1'den %82,4'e düşürürken lojistik regresyonu hiç etkilemez.

**Kısaca:** Gaussian Naive Bayes köşegen kovaryanslı bir QDA'dır; LDA'nın sonsal olasılığı tam olarak bir lojistik fonksiyondur, ama LDA bunu ortak olabilirlikten, lojistik regresyon koşullu olabilirlikten tahmin eder; normallik doğruysa LDA daha verimli, değilse lojistik regresyon daha sağlamdır.

## Fisher'ın LDA'sı: sınıfları ayıran doğrultu

Fisher'ın sorusu şudur: veriyi tek bir doğrultuya izdüşürdüğümüzde, sınıfların ortalamaları birbirinden olabildiğince uzak, her sınıfın kendi içindeki yayılımı olabildiğince küçük olsun istiyorsak hangi doğrultuyu seçmeliyiz? Bu iki isteğin oranına **Fisher ölçütü** denir:

$$J(w) = \frac{w^{\top}S_B\,w}{w^{\top}S_W\,w}$$

**Terimler:**
- $S_B$: **sınıflar arası saçılım matrisi**; iki sınıfta $S_B = (\mu_1 - \mu_0)(\mu_1 - \mu_0)^{\top}$, $K$ sınıfta sınıf merkezlerinin genel merkez etrafındaki saçılımı.
- $S_W$: **sınıf içi saçılım matrisi**; her sınıfın kendi merkezi etrafındaki saçılımlarının toplamı.
- $w^{\top}S_B w$: izdüşüm sonrası sınıf ortalamaları arasındaki farkın karesi.
- $w^{\top}S_W w$: izdüşüm sonrası sınıf içi varyansların toplamı.

$J(w)$, $w$'nin uzunluğundan bağımsızdır, bu yüzden paydayı 1'e sabitleyip payı en büyük yapan Lagrange problemi kurulabilir. Türev alınıp sıfıra eşitlenince **genelleştirilmiş özdeğer problemi** $S_B w = \lambda S_W w$ çıkar. İki sınıfta $S_B w = (\mu_1 - \mu_0)\,\big[(\mu_1 - \mu_0)^{\top}w\big]$ her zaman $\mu_1 - \mu_0$ doğrultusundadır; bu yüzden çözüm

$$w \propto S_W^{-1}(\mu_1 - \mu_0)$$

olur. Bu, Gauss modelinden türetilen LDA'nın $w = \Sigma^{-1}(\mu_1 - \mu_0)$ doğrultusuyla aynıdır, çünkü $S_W$ birleştirilmiş kovaryansın bir katıdır. Dikkat çekici olan, Fisher'ın bu sonuca **hiçbir dağılım varsayımı yapmadan** ulaşmasıdır; normallik varsayımı yalnızca bu doğrultu üzerinde eşiği olasılık olarak yorumlamak için gerekir.

Tarama örneğinde $S_W^{-1}(3, 3)$ doğrultusu birim vektör olarak (0,95; 0,32)'dir, yani $w = (3{,}6;\ 1{,}2)$ ile aynı yöndedir. Bu doğrultuda Fisher ölçütü 2,4'tür. Merkezleri birleştiren doğrultu (1, 1) boyunca ya da yalnızca x₁ ekseni boyunca izdüşüm yapılsaydı ölçüt 2,25'te kalırdı. İzdüşüm sonrası sağlıklıların değerleri 1,6–3,8, hastalarınki 5,4–7,9 aralığına düşer; iki grup çakışmadan ayrılır.

$K$ sınıf olduğunda $S_B$, $K$ merkezin genel merkeze göre farklarından oluşur ve rankı en fazla $K - 1$'dir. Bu yüzden Fisher LDA veriyi en fazla $K - 1$ boyuta indirebilir: üç sınıf iki boyutlu bir haritada, on sınıf dokuz boyutta tam olarak ayrıştırılır. PCA veriyi en çok **toplam** varyansın olduğu yönlere izdüşürür ve sınıf etiketlerine bakmaz; LDA ise sınıflar arası varyansın sınıf içi varyansa oranının en büyük olduğu yönleri seçer. Sınıfları ayıran bilgi küçük varyanslı bir yöndeyse PCA onu atabilir, LDA bulur.

**Kısaca:** Fisher LDA, sınıf ortalamaları arasındaki uzaklığın sınıf içi yayılıma oranını en büyük yapan doğrultuyu arar; çözüm $S_W^{-1}(\mu_1 - \mu_0)$'dır, Gauss LDA ile aynı yönü verir ve $K$ sınıfı en fazla $K - 1$ boyutta ayıran denetimli bir boyut indirgeme yöntemidir.

## Varsayımlar, sınırlamalar ve çözümleri

| Varsayım ya da sorun | Bozulunca ne olur? | Nasıl çözülür? |
|---|---|---|
| Sınıf içinde çok değişkenli normallik | Olasılıklar yanlış kalibre olur; aykırı değerler ortalama ve kovaryansı çeker | Özellikleri dönüştür (log, Box-Cox), aykırı değerleri incele, sağlam kovaryans tahmini kullan ya da lojistik regresyona geç |
| Ortak kovaryans (LDA) | Gerçek sınır eğriyken düz bir sınır çizilir | QDA ya da RDA kullan; kovaryans eşitliğini Box'ın M testiyle sına (bu test normallikten sapmaya çok duyarlıdır, sonucunu tek başına karar ölçütü yapma) |
| Yeterli veri (QDA) | Her sınıfın kovaryansı kararsız tahmin edilir ve sınır gürültüyü izler | LDA, RDA ya da büzülmeli kovaryans kullan |
| Özellik sayısı örnek sayısına yakın ya da büyük | Kovaryans tekil olur, tersi alınamaz | Ledoit-Wolf büzülmesi, önce PCA ile boyut indirme ya da köşegen LDA |
| Güçlü çoklu doğrusallık | Kovaryansın tersi sayısal olarak kararsızdır | SVD tabanlı çözücü (scikit-learn varsayılanı) ya da büzülme kullan |
| Sınıf oranları eğitimde ve uygulamada farklı | Önseller yanlış olduğu için eşik kayar | `priors` parametresiyle uygulamadaki oranları ver ya da eşiği yeniden ayarla |
| Doğrusal olmayan, normal olmayan sınırlar | Ne LDA ne QDA doğru sınırı çizebilir | Ağaç tabanlı yöntemler, çekirdekli yöntemler ya da karışım modelli ayırma analizi (her sınıfı bir [GMM](#gmm) ile modellemek) |

**Kısaca:** normallik, ortak kovaryans ve yeterli veri varsayımları bozulduğunda dönüşüm, QDA ya da RDA, büzülme ve gerektiğinde lojistik regresyon ya da daha esnek modeller kullanılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| "LDA" adı | Bazı kaynaklar LDA'yı Fisher'ın dağılımsız ölçütüyle, bazıları Gauss modeliyle tanımlar; iki türetme aynı doğrultuyu verir ama eşik ve olasılık yorumu yalnızca Gauss modelinde vardır | Hangi türetmenin kullanıldığına bak; olasılık gerekiyorsa normallik varsayımını kontrol et |
| LDA ile Latent Dirichlet Allocation | Konu modellemesindeki "LDA" tamamen farklı bir yöntemdir | Bağlamdan ayırt et |
| Birleştirilmiş kovaryansın böleni | İstatistik kitapları yansız tahmin için $n - K$, bazı makine öğrenmesi metinleri en çok olabilirlik tahmini için $n$ kullanır | Büyük $n$'de fark önemsizdir; küçük örnekte $n - K$ tercih edilir |
| Önsellerin varsayılan değeri | scikit-learn ve R'nin `MASS::lda` fonksiyonu eğitim verisindeki oranları kullanır; bazı ders anlatımları eşit önsel varsayar | Uygulamadaki oranlar farklıysa önselleri açıkça ver |
| LDA ile lojistik regresyon karşılaştırması | Bazı kaynaklar lojistik regresyonu her zaman daha sağlam sayar; Efron (1975) ve Ng ile Jordan (2002) normallik doğruysa ve veri azsa LDA'nın daha iyi olduğunu gösterir | Veri azsa ve dağılımlar normale yakınsa LDA'yı da dene; aykırı değer varsa lojistik regresyonu tercih et |
| Fisher'ın özgün varsayımı | Fisher (1936) eşit kovaryans varsaymadan ölçütü kurmuştur; bazı anlatımlar eşit kovaryansı Fisher LDA'nın şartı gibi sunar | Ölçüt varsayımsızdır; eşit kovaryans yalnızca bu yönün Bayes-optimal olmasını garanti eder |

**Kısaca:** "LDA" iki farklı türetmeye ve tamamen farklı bir konu modeline verilen addır; kovaryansın böleni, önseller ve lojistik regresyona göre üstünlüğü konusunda kaynaklar farklı varsayımlarla konuşur.

## Simülasyon: dört yöntemin karar sınırı

Simülasyonda iki sınıf iki boyutlu normal dağılımlardan üretiliyor. Her sınıfın korelasyonunu, turuncu sınıfın yayılımını ve oranını değiştirebilir, dört yöntemden birini seçip karar sınırını gerçek Bayes sınırıyla karşılaştırabilirsin. Doğruluklar eğitimde kullanılmayan 4000 yeni örnek üzerinde ölçülüyor; bu test kümesi de sonlu olduğu için yöntem bazen Bayes sınırını birkaç onda bir puan geçebilir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Varsayılan ayar (eşit kovaryans, korelasyon 0,5, 200 örnek):** Bayes doğruluğu %82,0'dir. LDA, QDA ve lojistik regresyon üç tohumda %80,9–82,4 arasında kalır ve sınırları siyah çizgiyle neredeyse çakışır.
- **İki sınıfın korelasyonunu 0,8 yap ve Naive Bayes'i seç:** Bayes doğruluğu %85,1'e çıkar, LDA %84,4–85,0 verir. Naive Bayes ise korelasyonu yok saydığı için sınırı yanlış eğimle çizer ve %78,7–79,9'da kalır.
- **Turuncu sınıfın yayılımını 2,5'e, korelasyonunu −0,5'e getir:** Bayes sınırı turuncu sınıfı saran bir eğriye dönüşür ve Bayes doğruluğu %86,8'dir. LDA ve lojistik regresyon %73,6–75,6'da kalır; QDA %86,1–86,8 ile neredeyse en iyi sınıra ulaşır.
- **Eşit kovaryansta örnek sayısını 20'ye indir:** QDA'nın doğruluğu tohuma göre %65,7 ile %81,7 arasında oynar, LDA %74,2 ile %81,2 arasında kalır. Az veride QDA'nın fazladan üç kovaryans parametresi gürültüyü öğrenir.
- **Turuncu sınıfın oranını %15'e indir:** sınır turuncu sınıfa doğru kayar ve Bayes doğruluğu %90'a çıkar; LDA önsel olasılığı doğrudan kullandığı için bu kaymayı doğru yapar.

**Kısaca:** kovaryanslar eşitken LDA ve lojistik regresyon en iyi sınırı yakalar, korelasyon güçlüyse Naive Bayes geride kalır, kovaryanslar farklıysa yalnızca QDA eğri sınırı izler, ama az veride QDA'nın esnekliği kararsızlığa dönüşür.

## Python ile

Beş deney yaptık: kovaryanslar eşit ve farklıyken dört yöntemin test doğruluğu, eğitim örneği sayısına göre LDA ile lojistik regresyonun karşılaştırılması, boyut örnek sayısına yaklaşırken büzülmeli LDA, şarap verisinde PCA ile Fisher LDA'nın boyut indirgeme olarak karşılaştırılması ve aykırı değerlerin LDA ile lojistik regresyona etkisi.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA, QuadraticDiscriminantAnalysis as QDA
from sklearn.naive_bayes import GaussianNB
from sklearn.linear_model import LogisticRegression
from sklearn.decomposition import PCA
from sklearn.neighbors import KNeighborsClassifier
from sklearn.model_selection import cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.datasets import load_wine

def ornek(n, mu, S, pi, rng):
    y = (rng.random(n) < pi[1]).astype(int)
    X = np.array([rng.multivariate_normal(mu[k], S[k]) for k in y])
    return X, y

def modeller():
    return {"LDA": LDA(), "QDA": QDA(reg_param=1e-3), "Gaussian NB": GaussianNB(),
            "Lojistik reg.": LogisticRegression(C=1e4, max_iter=2000)}

# 1) Kovaryanslar eşit mi, farklı mı? (5 boyut, 300 eğitim, 20 000 test)
rng = np.random.default_rng(0); d = 5
A = rng.normal(size=(d, d)); S_ortak = A @ A.T / d + np.eye(d) * 0.3
B = rng.normal(size=(d, d)); S_farkli = B @ B.T / d * 3 + np.eye(d) * 0.3
mu = [np.zeros(d), np.r_[1.0, 0.5, 0, 0, 0]]
satir = []
for ad, S in [("eşit kovaryans", [S_ortak, S_ortak]), ("farklı kovaryans", [S_ortak, S_farkli])]:
    Xtr, ytr = ornek(300, mu, S, [0.5, 0.5], rng); Xte, yte = ornek(20000, mu, S, [0.5, 0.5], rng)
    satir.append([ad] + [round(m.fit(Xtr, ytr).score(Xte, yte), 3) for m in modeller().values()])
print("1) Test doğruluğu")
print(pd.DataFrame(satir, columns=["veri"] + list(modeller())).to_string(index=False))

# 2) Az veride üretici (LDA) ve ayırt edici (lojistik) model: 20 boyut, eşit kovaryans
d = 20; mu2 = [np.zeros(d), np.full(d, 0.3)]; S2 = [np.eye(d)] * 2
satir = []
for n in [30, 40, 60, 100, 200, 1000]:
    lda_s, lr_s = [], []
    for t in range(60):
        r = np.random.default_rng(100 + t)
        Xtr, ytr = ornek(n, mu2, S2, [0.5, 0.5], r)
        if len(set(ytr)) < 2 or min(np.bincount(ytr)) < 3: continue
        Xte, yte = ornek(3000, mu2, S2, [0.5, 0.5], r)
        lda_s.append(LDA().fit(Xtr, ytr).score(Xte, yte))
        lr_s.append(LogisticRegression(C=1e4, max_iter=2000).fit(Xtr, ytr).score(Xte, yte))
    satir.append([n, round(np.mean(lda_s), 3), round(np.mean(lr_s), 3)])
print("\n2) Eğitim örneği sayısına göre ortalama test doğruluğu (60 tekrar)")
print(pd.DataFrame(satir, columns=["n", "LDA", "Lojistik reg."]).to_string(index=False))

# 3) Boyut örnek sayısına yaklaşınca: büzülmeli (shrinkage) LDA
satir = []
for d in [10, 50, 100, 200]:
    r = np.random.default_rng(d)
    mu3 = [np.zeros(d), np.r_[np.full(10, 0.6), np.zeros(d - 10)]]
    Xtr, ytr = ornek(120, mu3, [np.eye(d)] * 2, [0.5, 0.5], r); Xte, yte = ornek(5000, mu3, [np.eye(d)] * 2, [0.5, 0.5], r)
    satir.append([d, round(LDA(solver="lsqr").fit(Xtr, ytr).score(Xte, yte), 3),
                  round(LDA(solver="lsqr", shrinkage="auto").fit(Xtr, ytr).score(Xte, yte), 3)])
print("\n3) 120 eğitim örneği, boyut arttıkça")
print(pd.DataFrame(satir, columns=["boyut d", "LDA", "LDA (Ledoit-Wolf büzülmesi)"]).to_string(index=False))

# 4) Boyut indirgeme: şarap verisi, PCA ile 2 boyut ve Fisher LDA ile 2 boyut
X, y = load_wine(return_X_y=True)
for ad, indir in [("PCA (2 boyut)", PCA(2)), ("Fisher LDA (2 boyut)", LDA(n_components=2))]:
    hat = make_pipeline(StandardScaler(), indir, KNeighborsClassifier(5))
    print(f"4) {ad}: 5 katlı çapraz doğrulamada kNN doğruluğu {cross_val_score(hat, X, y, cv=5).mean():.3f}")
lda = make_pipeline(StandardScaler(), LDA()).fit(X, y)
print("   LDA bileşenlerinin açıkladığı ayrım oranı:", np.round(lda[-1].explained_variance_ratio_, 3))

# 5) Normallik bozulunca: sınıf 0'a uzak aykırı değerler eklendi
rng = np.random.default_rng(5)
mu5 = [np.array([0.0, 0.0]), np.array([2.0, 2.0])]; S5 = [np.eye(2)] * 2
Xtr, ytr = ornek(400, mu5, S5, [0.5, 0.5], rng); Xte, yte = ornek(20000, mu5, S5, [0.5, 0.5], rng)
satir = []
for k in [0, 10, 30]:
    Xa = np.vstack([Xtr, rng.normal([-12, -12], 1, (k, 2))]); ya = np.r_[ytr, np.zeros(k, int)]
    satir.append([k, round(LDA().fit(Xa, ya).score(Xte, yte), 3),
                  round(LogisticRegression(C=1e4, max_iter=2000).fit(Xa, ya).score(Xte, yte), 3)])
print("\n5) Sınıf 0'a eklenen uzak aykırı değer sayısı ve test doğruluğu")
print(pd.DataFrame(satir, columns=["aykırı", "LDA", "Lojistik reg."]).to_string(index=False))
```

Çıktı:

```
1) Test doğruluğu
            veri   LDA   QDA  Gaussian NB  Lojistik reg.
  eşit kovaryans 0.798 0.788        0.762          0.796
farklı kovaryans 0.762 0.889        0.820          0.762

2) Eğitim örneği sayısına göre ortalama test doğruluğu (60 tekrar)
   n   LDA  Lojistik reg.
  30 0.595          0.611
  40 0.624          0.620
  60 0.664          0.649
 100 0.690          0.686
 200 0.718          0.717
1000 0.741          0.741

3) 120 eğitim örneği, boyut arttıkça
 boyut d   LDA  LDA (Ledoit-Wolf büzülmesi)
      10 0.797                        0.802
      50 0.677                        0.764
     100 0.673                        0.760
     200 0.495                        0.673
4) PCA (2 boyut): 5 katlı çapraz doğrulamada kNN doğruluğu 0.966
4) Fisher LDA (2 boyut): 5 katlı çapraz doğrulamada kNN doğruluğu 0.989
   LDA bileşenlerinin açıkladığı ayrım oranı: [0.687 0.313]

5) Sınıf 0'a eklenen uzak aykırı değer sayısı ve test doğruluğu
 aykırı   LDA  Lojistik reg.
      0 0.921          0.921
     10 0.889          0.921
     30 0.824          0.921
```

Sonuçlardan çıkanlar:

- **Eşit ve farklı kovaryans:** kovaryanslar eşitken LDA (%79,8) ve lojistik regresyon (%79,6) en iyi sonucu verir; QDA fazladan parametreler yüzünden biraz geride kalır (%78,8), Naive Bayes korelasyonu yok saydığı için en düşük sonucu verir (%76,2). Kovaryanslar farklıyken tablo tersine döner: QDA %88,9'a çıkar, doğrusal sınır çizen LDA ve lojistik regresyon %76,2'de kalır. Naive Bayes de karesel bir sınır çizebildiği için (%82,0) doğrusal yöntemleri geçer.
- **Örnek sayısı:** 20 boyutta ve normallik doğruyken 40–100 örnek aralığında LDA lojistik regresyondan biraz öndedir (60 örnekte %66,4'e %64,9). 30 örnekte LDA'nın 210 kovaryans parametresini tahmin etmesi zorlaştığı için lojistik regresyon öne geçer (%61,1'e %59,5). 200 örnekten sonra iki yöntem aynı sonuca yakınsar. Fark küçüktür ama Efron'un ve Ng ile Jordan'ın öngördüğü yöndedir.
- **Yüksek boyut:** 120 eğitim örneğinde boyut 10'dan 200'e çıkarken düz LDA %79,7'den %49,5'e, yani yazı tura düzeyine düşer. Ledoit-Wolf büzülmesi aynı koşullarda %80,2, %76,4, %76,0 ve %67,3 verir. Boyut örnek sayısını aştığında kovaryans tahmini tekilleşir ve büzülme şarttır.
- **Boyut indirgeme:** şarap verisinde iki boyuta indirip 5 en yakın komşuyla sınıflandırınca PCA %96,6, Fisher LDA %98,9 doğruluk verir. Üç sınıf olduğu için LDA en fazla iki bileşen üretir; birinci bileşen sınıflar arası ayrımın %68,7'sini, ikincisi %31,3'ünü taşır.
- **Aykırı değerler:** sınıf 0'a 30 uzak aykırı değer eklenince LDA'nın doğruluğu %92,1'den %82,4'e düşer, çünkü bu noktalar hem sınıf ortalamasını hem ortak kovaryansı kendine çeker. Lojistik regresyon %92,1'de kalır; uzak noktalar zaten doğru taraftadır ve olabilirliğe neredeyse hiç katkı yapmaz.

**Kısaca:** kovaryanslar eşitse LDA, farklıysa ve veri yeterliyse QDA kazanır; normallik doğru ve veri azsa LDA lojistik regresyondan biraz verimlidir, yüksek boyutta büzülme şarttır, aykırı değerler ise LDA'yı bozar ama lojistik regresyonu etkilemez.

## Sık görülen sorunlar ve nasıl çözülür?

**"Variables are collinear" uyarısı ya da tekil kovaryans hatası.** Özellik sayısı örnek sayısına yakın ya da bazı özellikler birbirinin doğrusal birleşimi. SVD çözücüsünü kullan, `solver="lsqr"` ile `shrinkage="auto"` seç, gereksiz özellikleri çıkar ya da önce PCA uygula.

**QDA eğitimde çok iyi, testte kötü.** Her sınıfın kovaryansı az veriden tahmin edildiği için aşırı öğrenme var. `reg_param` ile kovaryansları büz, LDA'ya geç ya da RDA ile ikisinin arasında çapraz doğrulamayla bir nokta seç.

**Olasılıklar gerçekçi değil (hep 0'a ya da 1'e çok yakın).** Normallik varsayımı tutmuyor olabilir; LDA'nın sınıflandırması iyi olsa bile olasılıkları kötü kalibre olabilir. Olasılık önemliyse [kalibrasyon](#kalibrasyon) uygula ya da lojistik regresyonu dene.

**Azınlık sınıfı hiç tahmin edilmiyor.** Önsel olasılık küçük olduğu için sınır azınlık sınıfına doğru kayar. Uygulamanın maliyetlerine göre `priors` parametresini değiştir ya da olasılık eşiğini ayarla.

**Aykırı değerler sonucu bozuyor.** Ortalama ve kovaryans aykırı değerlere duyarlıdır. Aykırı değerleri incele, özellikleri dönüştür, sağlam kovaryans tahmini (MCD) kullan ya da lojistik regresyon gibi ayırt edici bir modele geç.

**Fisher LDA ile çizilen haritada sınıflar iyi ayrışıyor ama yeni veride ayrışmıyor.** LDA doğrultusunu etiketleri kullanarak bulduğu için eğitim verisinde ayrım iyimserdir. İzdüşümü yalnızca eğitim katlarında öğren ve haritayı test verisi üzerinde çiz.

**Kısaca:** tekil kovaryansta büzülme, QDA'nın aşırı öğrenmesinde düzenlileştirme, kötü olasılıklarda kalibrasyon, dengesiz sınıflarda önsel ayarı ve aykırı değerlerde sağlam tahmin kullan.

## Kendini sına

<details><summary>1. İki sınıfın ortalamaları 10 ve 16, ortak standart sapma 2, önseller 0,5 ve 0,5. LDA sınırı nerededir? Birinci sınıfın önseli 0,8 olursa sınır ne kadar kayar?</summary>

Eşit önsellerde sınır $(10 + 16)/2 = 13$'tür. Önseller 0,8 ve 0,2 olunca $x^{*} = 13 + \frac{4}{6}\ln\frac{0{,}8}{0{,}2} = 13 + 0{,}667 \times 1{,}386 \approx 13{,}92$'dir; sınır nadir sınıfa doğru yaklaşık 0,92 birim kayar.
</details>

<details><summary>2. Ortak kovaryans varsayımı altında $x^{\top}\Sigma^{-1}x$ terimi neden karar fonksiyonundan düşer?</summary>

Bu terim sınıf ortalamasını içermez ve bütün sınıflar için aynı $\Sigma$ kullanıldığından her sınıfın ayırma fonksiyonuna aynı miktarda eklenir. Sınıflar karşılaştırılırken birbirini götürür; geriye $x$'e göre doğrusal terimler kalır.
</details>

<details><summary>3. 20 özellikli ve 4 sınıflı bir problemde LDA ve QDA kaç kovaryans parametresi tahmin eder?</summary>

Bir kovaryans matrisinin $20 \times 21 / 2 = 210$ bağımsız elemanı vardır. LDA 210, QDA $4 \times 210 = 840$ parametre tahmin eder.
</details>

<details><summary>4. LDA ve lojistik regresyon aynı fonksiyonel biçimi kullandığına göre neden farklı sonuç verirler?</summary>

LDA parametreleri $x$ ve $y$'nin ortak olabilirliğinden, yani ortalamalar ve kovaryanstan hesaplar ve $x$'in normal dağıldığını varsayar. Lojistik regresyon yalnızca $P(y \mid x)$'i en büyük yapar ve $x$'in dağılımına dair bir varsayım yapmaz. Normallik doğruysa LDA daha az veriyle iyi sonuç verir; değilse lojistik regresyon daha sağlamdır.
</details>

<details><summary>5. Beş sınıflı bir problemde Fisher LDA veriyi en fazla kaç boyuta indirebilir? Neden?</summary>

Dört boyuta. Sınıflar arası saçılım matrisi beş merkezin genel merkeze göre farklarından kurulur; bu farkların toplamı sıfır olduğu için yalnızca dördü bağımsızdır ve matrisin rankı en fazla 4'tür.
</details>

<details><summary>6. İki özelliğin sınıf içi korelasyonu 0,9 olan bir veride Gaussian Naive Bayes neden LDA'dan kötü sonuç verebilir?</summary>

Naive Bayes özellikleri sınıf içinde bağımsız sayar ve korelasyonu modele katmaz. Güçlü korelasyonda iki özellik büyük ölçüde aynı bilgiyi taşır ve Naive Bayes bu bilgiyi iki kez sayar; ayrıca sınırın eğimini korelasyonu hesaba katmadan çizer. LDA ise ortak kovaryans matrisiyle korelasyonu doğrudan modeller.
</details>

## Bu konu neden var?

Bir optimizasyon problemi, izin verilen seçenekler arasından bir amaç fonksiyonunu en küçük (ya da en büyük) yapan seçeneği arar. Genel biçimi şöyledir:

$$\min_{x}\; f_0(x) \quad \text{öyle ki} \quad f_i(x) \le 0,\; i = 1,\dots,m, \qquad h_j(x) = 0,\; j = 1,\dots,p$$

**Terimler:**
- $x \in \mathbb{R}^n$: karar değişkenleri, yani bizim seçtiğimiz sayılar (üretim miktarları, model ağırlıkları, portföy payları).
- $f_0(x)$: amaç fonksiyonu; maliyet, kayıp ya da risk gibi en küçük yapmak istediğimiz büyüklük.
- $f_i(x) \le 0$: eşitsizlik kısıtları; "bütçeyi aşma", "kapasiteyi geçme" gibi sınırlar hep bu biçime getirilir.
- $h_j(x) = 0$: eşitlik kısıtları; "üretim talebe eşit olsun" gibi koşullar.

Bu genel problem çoğu zaman çok zordur: amaç fonksiyonunun birçok vadisi olabilir ve bir algoritma bulduğu vadinin en derin vadi olup olmadığını bilemez. Ama problemin belirli bir yapısı varsa, yani amaç fonksiyonu ve kısıtlar **konveks** ise, durum kökten değişir. **Konveks optimizasyon**, konveks bir fonksiyonun konveks bir küme üzerinde en küçük değerinin arandığı problemlerin teorisi ve yöntemleridir. Bu sınıfta her yerel en iyi nokta aynı zamanda küresel en iyi noktadır, en iyi noktayı tanımlayan kesin koşullar (KKT koşulları) vardır, her problemin bir "ikiz" problemi (dual) vardır ve bu ikiz bize hem çözümün kalitesini kanıtlayan bir alt sınır hem de kısıtların fiyatını verir. Bu yüzden konveks optimizasyon "neredeyse bir teknoloji" olarak görülür: problemi bu biçime getirebildiysen çözüm güvenilir ve hızlıdır.

Veri biliminde konveks problemler her yerdedir. Doğrusal ve [lojistik regresyon](#lojistik), [ridge ve lasso](#regularization), [destek vektör makineleri](#svm), portföy seçimi, [linear programming](#linear-programming) ile çözülen üretim ve dağıtım planları bu sınıfa girer. Derin ağların eğitimi ise konveks değildir; o yüzden konveks teorinin verdiği garantilerin nerede bittiğini bilmek de önemlidir. Bu sayfa [kısıtlı optimizasyon](#kisitli-opt) sayfasındaki Lagrange çarpanı fikrini temel alır ve onu tam bir teoriye çevirir: konveks kümeler ve fonksiyonlar, yerel ile küresel en iyinin neden çakıştığı, Lagrange duali, zayıf ve güçlü dualite, KKT koşulları, shadow pricelar ve bu teoriden doğan iç nokta yöntemleri.

**Kısaca:** konveks optimizasyon, amaç ve kısıtları konveks olan problemlerin incelenmesidir; bu sınıfta yerel en iyi küresel en iyidir, en iyiliği kanıtlayan koşullar ve bir dual problem vardır, bu yüzden makine öğrenmesinin ve yöneylem araştırmasının temel aracıdır.

## Konveks küme

Bir küme, içindeki herhangi iki noktayı birleştiren doğru parçasının tamamını da içeriyorsa **konveks küme** adını alır. Matematiksel olarak $C$ kümesi konvekstir ancak ve ancak

$$x, y \in C,\; \theta \in [0, 1] \;\Rightarrow\; \theta x + (1 - \theta) y \in C$$

**Terimler:**
- $x, y$: kümenin herhangi iki noktası.
- $\theta$: karışım oranı; $\theta = 1$ iken $x$'in kendisi, $\theta = 0$ iken $y$, aradaki değerlerde iki nokta arasındaki doğru parçası elde edilir.
- $\theta x + (1-\theta) y$: iki noktanın **konveks birleşimi** (ağırlıkları negatif olmayan ve toplamı 1 olan ağırlıklı ortalaması).

Sezgisi basittir: kümenin içinde duran biri, kümenin başka bir noktasını görmek istediğinde bakışı hiçbir zaman kümenin dışına taşmaz. Daire, kare, üçgen, yarım düzlem konvekstir; hilal, simit (halka) ya da iki ayrık parça konveks değildir.

Bir örnekle bakalım. Bir kuryenin merkezden en çok 2 km uzağa gidebildiği bölge $\{(x, y) : x^2 + y^2 \le 4\}$ bir dairedir ve konvekstir. Şimdi şehir merkezindeki 1 km'lik yaya bölgesine giremediğini de ekleyelim: bölge $\{1 \le x^2 + y^2 \le 4\}$ halkasına dönüşür. $(1{,}5;\, 0)$ ve $(-1{,}5;\, 0)$ noktaları bu halkadadır ama ortalarındaki $(0;\, 0)$ noktası değildir. Tek bir karşı örnek, halkanın konveks olmadığını göstermeye yeter.

Optimizasyonda en çok kullanılan konveks kümeler şunlardır: **yarım düzlem** $\{x : a^\top x \le b\}$ (tek bir doğrusal eşitsizlik), **çok yüzlü (polyhedron)** $\{x : Ax \le b\}$ (birçok doğrusal eşitsizliğin kesişimi; linear programming'in olurlu bölgesi), **norm topu** $\{x : \lVert x - c \rVert \le r\}$ ve **pozitif yarı tanımlı matrisler konisi**. Konveksliği koruyan en önemli işlem **kesişimdir**: konveks kümelerin kesişimi her zaman konvekstir. Bu yüzden her biri konveks olan kısıtları istediğimiz kadar üst üste koyabiliriz. Birleşim ise konveksliği bozar; halka örneğindeki sorun da "dairenin içi ve küçük dairenin dışı" demekti ve "dışı" konveks değildir.

**Kısaca:** konveks küme, iki noktasını birleştiren doğru parçasını da içeren kümedir; doğrusal eşitsizlikler, norm topları ve bunların kesişimleri konvekstir, delikli ya da parçalı bölgeler değildir.

## Konveks fonksiyon

Bir fonksiyonun grafiği üzerindeki herhangi iki noktayı birleştiren kiriş, grafiğin hiçbir yerde altına inmiyorsa fonksiyona **konveks fonksiyon** denir. Tanım kümesi konveks olan $f$ için:

$$f\big(\theta x + (1 - \theta) y\big) \le \theta f(x) + (1 - \theta) f(y), \qquad \theta \in [0, 1]$$

**Terimler:**
- Sol taraf: iki noktanın karışımında fonksiyonun aldığı değer.
- Sağ taraf: iki noktadaki fonksiyon değerlerinin aynı oranla karışımı, yani kirişin yüksekliği.
- Eşitsizlik **Jensen eşitsizliği** olarak da bilinir; olasılık diliyle $f(\mathbb{E}[X]) \le \mathbb{E}[f(X)]$ demektir.

Eşitsizlik ters yöndeyse fonksiyon **içbükey (concave)** olur; $f$ içbükeyse $-f$ konvekstir. Sayılarla deneyelim: $f(x) = x^2$, $x = 2$, $y = 6$ ve $\theta = 0{,}5$ için sol taraf $f(4) = 16$, sağ taraf $(4 + 36)/2 = 20$'dir; $16 \le 20$ olduğundan kiriş grafiğin üstündedir.

Tanımı her nokta çifti için kontrol etmek pratik değildir; türevlenebilir fonksiyonlar için iki eşdeğer test vardır. **Birinci derece koşulu**, teğet düzlemin fonksiyonun her yerde altında kaldığını söyler:

$$f(y) \ge f(x) + \nabla f(x)^\top (y - x) \quad \text{her } x, y \text{ için}$$

**Terimler:**
- $\nabla f(x)$: $x$ noktasındaki gradyan, yani her değişkene göre kısmi türevlerin vektörü.
- $f(x) + \nabla f(x)^\top (y - x)$: $x$ noktasında çizilen teğetin $y$'deki yüksekliği (birinci dereceden Taylor yaklaşımı).

Bu koşul konveks optimizasyonun belki de en önemli cümlesidir: tek bir noktadaki yerel bilgi (gradyan), fonksiyon hakkında **küresel** bir alt sınır verir. $\nabla f(x^*) = 0$ ise sağ taraf her $y$ için $f(x^*)$ olur, yani $f(y) \ge f(x^*)$: türevin sıfır olduğu nokta küresel en küçük noktadır.

**İkinci derece koşulu**, iki kez türevlenebilir fonksiyonlarda Hessian matrisinin her yerde pozitif yarı tanımlı olmasıdır: $\nabla^2 f(x) \succeq 0$. Bu, fonksiyonun hiçbir yönde aşağı doğru kıvrılmadığı anlamına gelir; Hessian'ın bütün özdeğerleri sıfır ya da pozitiftir. İki fonksiyonla kontrol edelim:

- $f(x, y) = x^2 + xy + y^2$ için Hessian $\begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$, özdeğerleri 1 ve 3'tür. İkisi de pozitif olduğundan fonksiyon konvekstir (hatta kesin konvekstir).
- $g(x, y) = x^2 + 3xy + y^2$ için Hessian $\begin{pmatrix} 2 & 3 \\ 3 & 2 \end{pmatrix}$, özdeğerleri $-1$ ve 5'tir. Negatif özdeğerin yönü $(1, -1)$'dir; gerçekten $g(t, -t) = t^2 - 3t^2 + t^2 = -t^2$ bu doğrultuda aşağı açılan bir paraboldür. Fonksiyon bir eyer biçimindedir, konveks değildir.

Pratikte konveksliği tek tek kontrol etmek yerine, konveksliği koruyan işlemlerle büyük fonksiyonlar kurulur. Negatif olmayan ağırlıklarla toplam, doğrusal (afin) bir dönüşümle birleştirme ($f(Ax + b)$), konveks fonksiyonların noktasal en büyüğü ($\max\{f_1, f_2\}$) konveksliği korur. Bu kurallarla şu fonksiyonların konveks olduğu hemen görülür: her norm $\lVert x \rVert$, karesel form $x^\top Q x$ ($Q \succeq 0$ iken), $\log\!\big(\sum_k e^{x_k}\big)$ (log-sum-exp, softmax'ın arkasındaki fonksiyon), menteşe kaybı $\max(0, 1 - y\, w^\top x)$ ve lojistik kayıp $\log(1 + e^{-y\, w^\top x})$. Cvxpy gibi kütüphanelerin **disiplinli konveks programlama (DCP)** kuralları tam da bu birleştirme kurallarının otomatikleştirilmiş hâlidir.

**Kısaca:** konveks fonksiyonun kirişleri grafiğin üstünde, teğetleri altında kalır; türevlenebilir bir fonksiyon için teğet koşulu ya da pozitif yarı tanımlı Hessian konveksliği kanıtlar ve büyük konveks fonksiyonlar küçük parçalardan konveksliği koruyan işlemlerle kurulur.

## Neden yerel en iyi küresel en iyidir?

Konveks optimizasyonu özel yapan sonuç şudur: konveks bir problemde her yerel en küçük nokta aynı zamanda küresel en küçük noktadır. Kanıtı kısadır ve konveksliğin neden bu kadar güçlü olduğunu açıkça gösterir.

$x$ yerel bir en küçük nokta olsun; yani $x$'in yeterince küçük bir komşuluğunda ondan daha iyi olurlu nokta yok. Diyelim ki uzakta bir $y$ olurlu noktası var ve $f(y) < f(x)$. Olurlu küme konveks olduğu için $x$ ile $y$ arasındaki $z = \theta y + (1 - \theta) x$ noktaları da olurludur ve $\theta$'yı çok küçük seçerek $z$'yi $x$'in komşuluğuna istediğimiz kadar yaklaştırabiliriz. Fonksiyon konveks olduğu için

$$f(z) \le \theta f(y) + (1 - \theta) f(x) < \theta f(x) + (1 - \theta) f(x) = f(x)$$

olur; yani $x$'in hemen yanında ondan daha iyi bir nokta bulduk. Bu, $x$'in yerel en küçük olmasıyla çelişir. Demek ki $f(y) < f(x)$ olan bir $y$ yoktur.

Kanıtın iki ayağı da gereklidir. Olurlu küme konveks değilse $z$ kümenin dışına düşebilir (halka örneğinde merkezden geçen doğru parçası gibi). Fonksiyon konveks değilse kiriş eşitsizliği tutmaz ve iki vadinin arasında bir tepe olabilir. Bu yüzden [gradyan inişi](#turev-gradyan) konveks bir kayıpta doğru adım boyuyla daima küresel en iyiye gider, derin ağlarda ise yalnızca bir yerel en iyiye ya da eyer noktasına ulaşmayı garanti eder.

Kısıtlı problemde en iyiliğin geometrik koşulu da buradan çıkar: $x^*$ en iyi noktadır ancak ve ancak her olurlu $y$ için $\nabla f_0(x^*)^\top (y - x^*) \ge 0$ olur. Sözle: en iyi noktadan olurlu kümenin içine doğru gidilen hiçbir yönde amaç fonksiyonu azalmaya başlamaz. Kısıt yoksa bu koşul $\nabla f_0(x^*) = 0$'a indirgenir.

**Kısaca:** konveks kümede iki nokta arasındaki yol kümenin içinde kalır ve konveks fonksiyon bu yol boyunca kirişin altında kalır; bu iki gerçek birlikte "yerelde daha iyisi yoksa hiçbir yerde yoktur" sonucunu verir.

## Konveks problem sınıfları

Standart biçimde bir **konveks optimizasyon problemi**, $f_0$ ve $f_1, \dots, f_m$ konveks, eşitlik kısıtları ise doğrusal ($h_j(x) = a_j^\top x - b_j$) olan problemdir. Eşitlik kısıtlarının doğrusal olması şarttır, çünkü doğrusal olmayan bir eşitliğin çözüm kümesi (örneğin bir çember) konveks değildir.

Bu geniş sınıfın içinde, her biri bir öncekini kapsayan ve kendine özgü hızlı çözücüleri olan alt sınıflar vardır:

| Sınıf | Biçim | Tipik örnek |
|---|---|---|
| Linear programming (LP) | doğrusal amaç, doğrusal kısıtlar | üretim planı, ulaştırma, diyet problemi |
| Karesel programlama (QP) | konveks karesel amaç, doğrusal kısıtlar | Markowitz portföyü, SVM, lasso, en küçük kareler |
| İkinci derece koni programlama (SOCP) | $\lVert A_i x + b_i \rVert \le c_i^\top x + d_i$ | belirsiz katsayılı (dayanıklı) LP, kuantil tahmini |
| Yarı tanımlı programlama (SDP) | matris değişkeni $X \succeq 0$ | max-cut relaxation'ı, kovaryans tahmini |

Yöneylem araştırmasında genellikle bir gerçek problemi bu sınıflardan birine sokmaya çalışırız. Örneğin bir $\max$ içeren mutlak değer amacı, yardımcı değişkenlerle linear programa çevrilir; bu tür yeniden yazımlar [linear programming](#linear-programming) sayfasında ayrıntılı işlenir. Değişkenler tam sayı olmak zorundaysa olurlu küme konveks olmaz ({0, 1, 2} kümesinin 0 ile 2 arasındaki 1,5 noktasını içermemesi gibi) ve [integer programming](#integer-programming) devreye girer; orada da çözümün kalbinde konveks relaxation'lar yatar.

**Kısaca:** konveks problemde amaç ve eşitsizlik kısıtları konveks, eşitlikler doğrusal olmalıdır; LP, QP, SOCP ve SDP iç içe geçmiş, hızlı çözülen alt sınıflardır.

## Lagrange duali: kısıtlara fiyat koymak

Dualite fikrinin sezgisi bir piyasa benzetmesiyle iyi anlaşılır. Bir işletme kısıtlara uymak zorunda olmak yerine, kısıtı ihlal ettiği her birim için bir ceza ödese ve kısıtı gevşek bıraktığı her birim için de aynı fiyattan para alsa ne olurdu? Fiyat düşükse işletme kısıtları rahatça çiğner; fiyat yeterince yüksekse kısıtlara kendiliğinden uyar. Lagrange duali, bu fiyatın en "doğru" değerini arar.

Problemin **Lagrange fonksiyonu**, amaç fonksiyonuna her kısıtın fiyatla çarpılmış hâlini ekler:

$$\mathcal{L}(x, \lambda, \nu) = f_0(x) + \sum_{i=1}^{m} \lambda_i f_i(x) + \sum_{j=1}^{p} \nu_j h_j(x)$$

**Terimler:**
- $\lambda_i \ge 0$: $i$. eşitsizlik kısıtının **Lagrange çarpanı** ya da fiyatı. Negatif olmaması gerekir; aksi hâlde kısıtı ihlal etmek ödüllendirilirdi.
- $\nu_j$: eşitlik kısıtlarının çarpanı; işareti serbesttir, çünkü eşitlik iki yönde de bozulabilir.
- $\lambda_i f_i(x)$: kısıt ihlal edildiğinde ($f_i > 0$) ödenen ceza, kısıt gevşekken ($f_i < 0$) kazanılan prim.

Her fiyat seçimi için Lagrange fonksiyonunu $x$ üzerinde (kısıtsız olarak) en küçük yaparız ve **dual fonksiyonu** elde ederiz:

$$g(\lambda, \nu) = \inf_{x}\; \mathcal{L}(x, \lambda, \nu)$$

**Terimler:**
- $\inf_x$: $x$'in bütün değerleri üzerinde en büyük alt sınır (en küçük değer varsa onun kendisi).
- $g(\lambda, \nu)$: verilen fiyatlarda, kısıtlara uymak zorunda olmayan ama ihlal başına fiyat ödeyen bir karar vericinin ulaşabileceği en düşük maliyet.

Dual fonksiyonun iki temel özelliği vardır ve ikisi de problemin konveks olup olmamasından bağımsızdır.

**Birincisi, $g$ her zaman içbükeydir.** Sabit bir $x$ için $\mathcal{L}$, $(\lambda, \nu)$'nün doğrusal bir fonksiyonudur. $g$ ise bu doğrusal fonksiyonların noktasal en küçüğüdür ve doğrusal fonksiyonların en küçüğü her zaman içbükeydir. Yani asıl problem ne kadar karmaşık olursa olsun dual problem $\max g$ konveks bir problemdir.

**İkincisi, $g$ her zaman bir alt sınırdır (zayıf dualite).** $\tilde{x}$ herhangi bir olurlu nokta ve $\lambda \ge 0$ olsun. Olurlu noktada $f_i(\tilde{x}) \le 0$ ve $h_j(\tilde{x}) = 0$ olduğundan

$$g(\lambda, \nu) \le \mathcal{L}(\tilde{x}, \lambda, \nu) = f_0(\tilde{x}) + \underbrace{\sum_i \lambda_i f_i(\tilde{x})}_{\le\, 0} + \underbrace{\sum_j \nu_j h_j(\tilde{x})}_{=\, 0} \le f_0(\tilde{x})$$

Bu her olurlu nokta için geçerli olduğundan en iyisi için de geçerlidir: $g(\lambda, \nu) \le p^*$. **Dual problem**, bu alt sınırların en iyisini arar: $d^* = \max_{\lambda \ge 0, \nu}\, g(\lambda, \nu)$. Her zaman $d^* \le p^*$'dır ve aradaki fark $p^* - d^*$ **duality gap** adını alır.

Tek değişkenli küçük bir örnekle bütün adımları izleyelim: $\min x^2$, kısıt $x \ge 1$, yani $f_1(x) = 1 - x \le 0$. Açıkça $p^* = 1$'dir ($x = 1$). Lagrange fonksiyonu $\mathcal{L} = x^2 + \lambda(1 - x)$'tir. $x$'e göre türevi $2x - \lambda = 0$ verir, yani en küçük $x = \lambda / 2$'de alınır. Yerine koyunca

$$g(\lambda) = \frac{\lambda^2}{4} + \lambda - \frac{\lambda^2}{2} = \lambda - \frac{\lambda^2}{4}$$

bulunur. Bu, aşağı açılan bir paraboldür (içbükey). Örneğin $g(1) = 0{,}75 \le 1$; zayıf dualite tutuyor. Türevi $1 - \lambda/2 = 0$'dan en büyük değer $\lambda^* = 2$'de, $g(2) = 2 - 1 = 1$ olarak bulunur. Demek ki $d^* = p^* = 1$; boşluk sıfırdır. Ayrıca $\lambda^* = 2$'de Lagrange fonksiyonunu küçülten $x = \lambda^*/2 = 1$ tam olarak asıl çözümdür: doğru fiyat, kısıtsız karar vericiyi kendiliğinden doğru karara yönlendirir.

**Kısaca:** dual fonksiyon kısıtları fiyatlandırıp kısıtsız en iyiyi alır; her zaman içbükeydir ve en iyi maliyetin altında kalır (zayıf dualite), dual problem bu alt sınırların en iyisini, yani kısıtların en doğru fiyatını arar.

## Güçlü dualite ve Slater koşulu

$d^* = p^*$ olduğunda **güçlü dualite** vardır. Konveks olmayan problemlerde genellikle tutmaz; konveks problemlerde ise çoğunlukla tutar ama otomatik değildir. Bunu garanti eden en yaygın koşul **Slater koşuludur**: problem konveks ve bütün doğrusal olmayan eşitsizlik kısıtlarını kesin olarak sağlayan ($f_i(x) < 0$) en az bir olurlu nokta varsa güçlü dualite geçerlidir ve dual problemin en iyi değeri bir $\lambda^*$ noktasında gerçekten alınır. Kısıtları doğrusal olan problemlerde (LP ve QP) olurlu bir nokta bulunması yeterlidir.

Neden konvekslik gerektiğini geometrik olarak görmek mümkündür. Her $x$ için "kısıt değeri, maliyet" çiftini $(f_1(x), f_0(x))$ düzlemde bir nokta olarak işaretleyelim. $\lambda$ fiyatıyla dual fonksiyonu hesaplamak, bu nokta bulutuna eğimi $-\lambda$ olan bir doğruyu alttan dayamak ve doğrunun dikey ekseni kestiği yüksekliği okumak demektir. Bu yükseklik hiçbir zaman olurlu noktaların ($f_1 \le 0$ olan noktaların) en düşük maliyetini aşamaz; zayıf dualite budur. Bulut konveksse alttan dayanan doğru, olurlu kısmın en alçak noktasına tam değebilir: güçlü dualite. Bulutta bir girinti varsa (konveks değilse) doğru girintiye giremez ve arada bir boşluk kalır. Aşağıdaki elektrik santrali örneğinde bu boşluğu sayılarla göreceğiz.

**Kısaca:** güçlü dualite, en iyi dual değerin asıl problemin en iyi değerine eşit olmasıdır; konveks bir problemde kesin olurlu bir nokta varsa (Slater) tutar, konveks olmayan problemlerde ise genellikle bir boşluk kalır.

## KKT koşulları

Güçlü dualite geçerliyse, en iyi $x^*$ ile en iyi $(\lambda^*, \nu^*)$ arasında sıkı bir ilişki vardır. Zayıf dualite zincirindeki iki eşitsizliğin de eşitliğe dönüşmesi gerekir; bu iki eşitlikten **Karush-Kuhn-Tucker (KKT) koşulları** çıkar:

$$
\begin{aligned}
&\text{1. Asıl olurluluk:} && f_i(x^*) \le 0,\quad h_j(x^*) = 0 \\
&\text{2. Dual olurluluk:} && \lambda_i^* \ge 0 \\
&\text{3. Complementary slackness:} && \lambda_i^*\, f_i(x^*) = 0 \\
&\text{4. Durağanlık:} && \nabla f_0(x^*) + \sum_i \lambda_i^* \nabla f_i(x^*) + \sum_j \nu_j^* \nabla h_j(x^*) = 0
\end{aligned}
$$

**Terimler:**
- Asıl olurluluk: çözüm bütün kısıtlara uyar.
- Dual olurluluk: eşitsizlik fiyatları negatif değildir.
- Complementary slackness: her kısıt için ya fiyat sıfırdır ya da kısıt tam sınırdadır (aktiftir). Gevşek kalan bir kısıt bedava bir kaynaktır ve fiyatı sıfırdır; fiyatı pozitif olan bir kısıt mutlaka sonuna kadar kullanılıyordur.
- Durağanlık: $x^*$, en iyi fiyatlarla kurulan Lagrange fonksiyonunun kısıtsız en küçük noktasıdır. Geometrik olarak amaç fonksiyonunun eksi gradyanı, aktif kısıtların gradyanlarının negatif olmayan bir birleşimidir; amacı azaltmak isteyen her yön bir kısıtın duvarına çarpar.

Nereden geldiklerini görelim. $g(\lambda^*, \nu^*) = \inf_x \mathcal{L}(x, \lambda^*, \nu^*) \le \mathcal{L}(x^*, \lambda^*, \nu^*) \le f_0(x^*)$ zincirinde güçlü dualite iki ucu eşitlediği için ortadaki iki eşitsizlik de eşitlik olmalıdır. Birinci eşitlik, $x^*$'ın Lagrange fonksiyonunu en küçük yaptığını söyler; türevlenebilir durumda bu durağanlıktır. İkinci eşitlik $\sum_i \lambda_i^* f_i(x^*) = 0$ demektir; toplamın her terimi sıfırdan küçük ya da eşit olduğundan her terim ayrı ayrı sıfır olmalıdır, bu da complementary slacknesstir.

Konveks bir problemde KKT koşulları **yeterlidir**: koşulları sağlayan herhangi bir nokta küresel en iyidir. Slater koşulu da varsa **gereklidir**: her en iyi nokta için koşulları sağlayan çarpanlar bulunur. Konveks olmayan problemlerde KKT yalnızca (bir kısıt düzenliliği koşulu altında) gerekli bir koşuldur ve eyer noktalarını ya da yerel en iyileri de yakalar.

### Çözümlü örnek: iki santral ve bir kapasite sınırı

Bir elektrik şebekesinde iki santral 6 MWh'lik talebi karşılayacak. 1. santralin üretim maliyeti $x^2$, daha eski olan 2. santralin maliyeti $2y^2$'dir (bin TL). Maliyetler karesel çünkü santral tam kapasiteye yaklaştıkça verimi düşer. Önce kapasite sınırı olmadan çözelim:

$$\min\; x^2 + 2y^2 \quad \text{öyle ki} \quad 6 - x - y \le 0,\; x \ge 0,\; y \ge 0$$

Talep kısıtının çarpanı $\lambda$ olsun; $x, y > 0$ beklediğimiz için onların çarpanları complementary slacknessten sıfırdır. Durağanlık iki denklem verir: $2x - \lambda = 0$ ve $4y - \lambda = 0$. Bunlar ekonomistlerin "eşit marjinal maliyet" kuralıdır: her santral, bir birim daha üretmenin maliyeti ($2x$ ve $4y$) piyasa fiyatı $\lambda$'ya eşitlenene kadar üretir. $x = \lambda/2$, $y = \lambda/4$ ve talep kısıtı aktif ($x + y = 6$) olduğundan $3\lambda/4 = 6$, yani $\lambda = 8$, $x = 4$, $y = 2$ bulunur. Maliyet $16 + 8 = 24$'tür. Bütün koşullar sağlandı: olurlu, $\lambda = 8 \ge 0$, talep kısıtı aktif, durağanlık tutuyor. Problem konveks olduğu için bu nokta küresel en iyidir.

Dual fonksiyonu da elle hesaplayabiliriz. $\mathcal{L} = x^2 + 2y^2 + \lambda(6 - x - y)$ ifadesi $x$ ve $y$ için ayrı ayrı küçültülebilir: $\min_x (x^2 - \lambda x) = -\lambda^2/4$, $\min_y (2y^2 - \lambda y) = -\lambda^2/8$. Böylece

$$g(\lambda) = -\frac{\lambda^2}{4} - \frac{\lambda^2}{8} + 6\lambda = -\frac{3\lambda^2}{8} + 6\lambda$$

bulunur. Türev $-3\lambda/4 + 6 = 0$'dan $\lambda^* = 8$ ve $g(8) = -24 + 48 = 24$ çıkar: $d^* = p^* = 24$. Bu ayrışma, dualitenin pratikteki en büyük gücünü de gösterir: fiyat verildikten sonra her santral kendi problemini diğerinden habersiz çözer. Büyük sistemlerde **dual ayrıştırma (dual decomposition)** bu fikirle binlerce birimi bir merkezî fiyat sinyaliyle koordine eder.

Şimdi 1. santralin kapasitesini 3 MWh ile sınırlayalım: $x - 3 \le 0$, çarpanı $\mu$. Önceki çözüm ($x = 4$) artık olurlu değil; kapasite kısıtının aktif olduğunu tahmin edelim: $x = 3$, dolayısıyla $y = 3$. Durağanlık $2x - \lambda + \mu = 0$ ve $4y - \lambda = 0$ verir. İkinciden $\lambda = 12$, birinciden $\mu = 12 - 6 = 6$ bulunur. $\mu = 6 \ge 0$ olduğu için tahminimiz doğrudur (negatif çıksaydı kapasite kısıtını gevşek kabul edip yeniden denerdik). Maliyet $9 + 18 = 27$'dir. Yorum: elektriğin fiyatı 8'den 12'ye çıktı, çünkü son birimi artık pahalı santral üretiyor; 1. santralin marjinal maliyeti ($2 \cdot 3 = 6$) fiyatın altında kaldı ve aradaki 6 birimlik fark kapasitenin **shadow price'ıdır**.

**Kısaca:** KKT koşulları olurluluk, negatif olmayan fiyatlar, "fiyatı pozitif olan kısıt aktiftir" kuralı ve Lagrange fonksiyonunun durağanlığıdır; konveks problemde bu koşulları sağlayan nokta küresel en iyidir ve çarpanlar ekonomik olarak fiyat olarak okunur.

## Çarpanlar neden fiyattır? Duyarlılık analizi

Kısıtın sağ tarafını biraz gevşettiğimizde en iyi maliyetin nasıl değiştiğine bakalım. Problemi $f_i(x) \le u_i$ biçiminde yazıp en iyi değeri $p^*(u)$ ile gösterelim. Güçlü dualite altında şu ilişki vardır:

$$\frac{\partial p^*(u)}{\partial u_i}\bigg|_{u = 0} = -\lambda_i^*$$

**Terimler:**
- $u_i$: $i$. kısıtın gevşetilme miktarı; pozitif $u_i$ kısıtı gevşetir, negatif $u_i$ sıkılaştırır.
- $p^*(u)$: gevşetilmiş problemin en iyi değeri.
- $\lambda_i^*$: kısıtın bir birim gevşemesinin maliyeti ne kadar düşürdüğü; yani kısıtın **shadow price'ı (shadow price)**.

Türetmenin özü kısadır: zayıf dualite gevşetilmiş problem için de geçerli olduğundan her $u$ için $p^*(u) \ge g(\lambda^*) - \lambda^{*\top} u = p^*(0) - \lambda^{*\top} u$ olur. Yani $p^*(u)$, $u = 0$'da eğimi $-\lambda^*$ olan bir doğrunun üstünde kalır ve orada ona dokunur; türevlenebilirse eğimi tam olarak $-\lambda^*$'dır. Bu alt sınır yerel değil küreseldir: kısıtı ne kadar gevşetirsen gevşet, maliyet doğrusal tahminden daha fazla düşemez.

Santral örneğinde talep 6'dan 7'ye çıkarsa (talep kısıtı $6 - x - y \le 0$ bir birim sıkılaşır), maliyetin yaklaşık $\lambda = 8$ artmasını bekleriz. Tam hesap: genel çözüm $x = 2D/3$, $y = D/3$, maliyet $2D^2/3$'tür; $D = 7$'de 32,67 olur, yani artış 8,67'dir. Doğrusal tahmin (24 + 8 = 32) gerçek değerin altında kaldı; bu da $p^*(D)$'nin konveks olmasından, yani eğiminin $D$ ile artmasından kaynaklanır. Türev $4D/3$ ise $D = 6$'da tam olarak 8'dir.

Bu yorum yöneylem araştırmasında çok değerlidir. Bir linear program'ın çözücüsü (örneğin OR-Tools'un GLOP çözücüsü) her kısıtın dual değerini de verir ve yönetici "bir saat fazla makine zamanı kaç lira eder?", "depo kapasitesini artırmaya değer mi?" sorularının cevabını problemi yeniden çözmeden okur. Makine öğrenmesinde de [SVM](#svm)'nin dual değişkenleri hangi gözlemlerin destek vektörü olduğunu söyler: çarpanı sıfırdan büyük olan gözlemler sınırı belirleyen aktif kısıtlardır.

**Kısaca:** en iyi Lagrange çarpanı, kısıtın sağ tarafındaki küçük bir değişikliğin en iyi maliyeti ne kadar değiştireceğini söyler; bu yüzden çarpanlar kaynakların shadow price'ıdır.

## Konveks olmayan bir problemde duality gap

2. santrali devreye almanın sabit bir maliyeti olduğunu varsayalım: santral hiç çalışmazsa maliyeti 0, çalışırsa $2y^2 + s$. Bu "aç-kapa" yapısı problemi konveks olmaktan çıkarır, çünkü $y = 0$ noktasında maliyet fonksiyonu $s$ kadar sıçrar ve iki nokta arasındaki kiriş grafiğin altına girer.

$s = 10$ alalım. Asıl problemin iki adayı vardır: 2. santral kapalıysa $x = 6$ ve maliyet 36; açıksa önceki çözüm $x = 4$, $y = 2$ ve maliyet $24 + 10 = 34$. Demek ki $p^* = 34$. Dual fonksiyonda $y$ için yapılan küçültme artık $\min\{0,\; s - \lambda^2/8\}$ olur (ya hiç üretme ya da en iyi miktarı üret ve $s$'yi öde):

$$g(\lambda) = -\frac{\lambda^2}{4} + \min\Big\{0,\; 10 - \frac{\lambda^2}{8}\Big\} + 6\lambda$$

$\lambda \le \sqrt{80} \approx 8{,}94$ iken ikinci terim sıfırdır ve $g$ artmaktadır; $\lambda \ge \sqrt{80}$ iken $g = -3\lambda^2/8 + 6\lambda + 10$ olur ve azalmaktadır. En büyük değer kırılma noktasında alınır: $d^* = 6\sqrt{80} - 20 \approx 33{,}67$. Boşluk $34 - 33{,}67 = 0{,}33$'tür. Hiçbir fiyat, piyasayı tam doğru karara yönlendiremez: fiyat 8,94'ün biraz altındayken 2. santral kapalı kalmayı, biraz üstündeyken açılmayı seçer ve iki durumda da toplam üretim talebe tam eşit olmaz. Bu durum "Lagrange relaxation'ı" adıyla incelenir: konveks olmayan problemlerde dual, problemin **convex hull'unı** çözer ve bize yalnızca bir alt sınır verir. Bu alt sınır yine de değerlidir; [integer programming'de](#integer-programming) branch and bound algoritması bu tür sınırlarla arama ağacını budar.

**Kısaca:** sabit maliyet gibi aç-kapa kararları problemi konveks olmaktan çıkarır; dual hâlâ geçerli bir alt sınır verir ama asıl en iyi değere ulaşamaz ve aradaki boşluk, fiyat sinyalinin tek başına doğru kararı veremediğini gösterir.

## Algoritmalar: gradyandan iç nokta yöntemlerine

Konveks problemler için kullanılan yöntemler, problemin yapısına göre seçilir. Pürüzsüz ve kısıtsız problemlerde [gradyan inişi](#turev-gradyan) ve [Newton yöntemi](#second-order) yeterlidir; büyük veri setlerinde [stokastik gradyan](#sgd) kullanılır. Basit kısıtlarda (kutu, top, simpleks) her adımdan sonra olurlu kümeye izdüşüm yapan **izdüşümlü gradyan** yöntemi çalışır. Menteşe kaybı ya da L1 normu gibi türevi her yerde tanımlı olmayan fonksiyonlarda alt gradyan ve **proksimal** yöntemler (lasso'nun koordinat inişi ve ISTA gibi) kullanılır. Genel amaçlı çözücülerin (cvxpy'nin arkasındaki ECOS, Clarabel, OSQP ve ticari çözücüler) çoğu ise **iç nokta yöntemlerine** dayanır.

İç nokta yönteminin fikri, eşitsizlik kısıtlarını amaç fonksiyonuna eklenen bir "duvar" ile değiştirmektir. **Logaritmik bariyer** fonksiyonu $-\sum_i \log(-f_i(x))$, kısıt sınırına yaklaşıldıkça sonsuza gider ve noktayı olurlu kümenin içinde tutar. Bir $t > 0$ parametresiyle şu kısıtsız problem çözülür:

$$\min_x\; t\, f_0(x) - \sum_{i=1}^{m} \log\big(-f_i(x)\big)$$

**Terimler:**
- $t$: amaç fonksiyonunun bariyere göre ağırlığı; büyüdükçe çözüm gerçek en iyiye yaklaşır.
- $-\log(-f_i(x))$: $f_i(x)$ sıfıra yaklaştıkça (kısıt sınırına gelindikçe) sonsuza giden ceza.
- Çözüm $x^*(t)$: $t$ değiştikçe olurlu kümenin içinden geçerek en iyi noktaya giden **merkezî yol (central path)**.

Bu yöntemin güzelliği, ne kadar yakına geldiğini kendisinin söylemesidir. $x^*(t)$ noktasında birinci derece koşulu yazalım: $t \nabla f_0 + \sum_i \frac{1}{-f_i} \nabla f_i = 0$. Her iki tarafı $t$'ye bölüp $\lambda_i(t) = -1/(t f_i(x^*(t)))$ tanımlarsak bu tam olarak $\lambda(t)$ fiyatlarıyla kurulan Lagrange fonksiyonunun durağanlık koşulu olur. $\lambda_i(t) > 0$ olduğu için bu fiyatlar dual olurludur ve dual fonksiyon değeri

$$g(\lambda(t)) = f_0(x^*(t)) + \sum_i \lambda_i(t) f_i(x^*(t)) = f_0(x^*(t)) - \frac{m}{t}$$

olur. Zayıf dualiteden $g \le p^*$ olduğuna göre $f_0(x^*(t)) - p^* \le m/t$ sonucu çıkar: $m$ kısıtlı bir problemde merkezî yol üzerindeki nokta en fazla $m/t$ kadar kötüdür. Tek değişkenli örnekte $\min x$, $x \ge 1$ için bariyerli problem $\min\, t x - \log(x - 1)$ olur; türevden $x^*(t) = 1 + 1/t$ ve boşluk tam olarak $1/t$ çıkar ($t = 1$'de 2, $t = 10$'da 1,1, $t = 100$'de 1,01). Pratik iç nokta yöntemleri $t$'yi her adımda 10–50 kat büyütür ve her adımda birkaç Newton iterasyonu yapar; böylece problemin boyutundan neredeyse bağımsız olarak 20–80 Newton adımında çözüme ulaşır.

**Kısaca:** gradyan, izdüşüm ve proksimal yöntemler basit yapılı büyük problemler için, iç nokta yöntemleri genel amaçlı çözücüler içindir; bariyer yönteminde merkezî yolun her noktası bir dual olurlu fiyat da ürettiği için kalan hata $m/t$ ile sınırlıdır.

## Makine öğrenmesiyle bağlantılar

Konveks optimizasyon dili, birçok makine öğrenmesi yönteminin aslında aynı şablonun örnekleri olduğunu gösterir. En küçük kareler regresyonu konveks bir karesel problemdir ve normal denklemler durağanlık koşuludur. Lojistik regresyonun negatif log-olabilirliği konvekstir: Hessian'ı $X^\top W X$ biçimindedir ve $W$'nin köşegenindeki $p(1-p)$ değerleri pozitif olduğundan pozitif yarı tanımlıdır; bu yüzden Newton yöntemi (IRLS) tek bir küresel çözüme gider. [Ridge ve lasso](#regularization) cezalı problemleri, Lagrange dualitesi sayesinde "katsayı normu en fazla $t$ olsun" biçimindeki kısıtlı problemlerle aynıdır; ceza katsayısı $\alpha$ kısıtın çarpanıdır. Lasso'nun bazı katsayıları tam sıfır yapması, L1 topunun köşeli olmasıyla ve KKT koşullarındaki alt gradyanla açıklanır. [SVM](#svm)'nin dual problemi yalnızca gözlemler arasındaki iç çarpımları içerir; çekirdek hilesini mümkün kılan da budur. Destek vektörleri, complementary slackness gereği çarpanı sıfırdan büyük olan gözlemlerdir.

Konveksliğin bittiği yer de öğreticidir. Gizli katmanlı sinir ağlarının kaybı ağırlıklara göre konveks değildir: örneğin iki gizli nöronun yerini değiştirmek aynı kaybı verir ve bu iki nokta arasındaki ortalama genellikle daha kötüdür. Kümelemede k-means'in amacı da konveks değildir ve sonuç başlangıç noktasına bağlıdır. Bu problemlerde konveks teori, alt problemleri çözmek (örneğin k-means'in her adımı konveks bir alt problemdir) ve sınır üretmek için kullanılmaya devam eder.

**Kısaca:** en küçük kareler, lojistik regresyon, ridge, lasso ve SVM konveks problemlerdir ve teorinin bütün garantilerinden yararlanır; sinir ağları ve k-means konveks değildir, orada konveks araçlar alt problemler ve sınırlar için kullanılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Lagrange fonksiyonunun işareti | Konveks optimizasyon kitaplarının çoğu kısıtları $f_i(x) \le 0$ yazıp $+\lambda_i f_i$ ekler; sayısal optimizasyon kitapları kısıtları $c_i(x) \ge 0$ yazıp $-\lambda_i c_i$ çıkarır | İki yazım aynı fiyatı verir; bir çözücünün dual değerini yorumlamadan önce o kaynağın ya da kütüphanenin kısıtı hangi yönde yazdığına bak |
| Türkçe terimler | "Konveks", "dışbükey" ve lise kitaplarındaki "yukarı konkav" aynı şeyi anlatır; bazı metinlerde "konkav" hem içbükey hem dışbükey için kullanılır | Tanımı kiriş eşitsizliğiyle kontrol et; bu sayfada konveks kiriş üstte, içbükey kiriş altta demektir |
| Slater koşulunun biçimi | Bazı ders notları bütün kısıtların kesin sağlanmasını ister; konveks optimizasyon kitapları doğrusal kısıtlar için yalnızca olurluluğu yeterli sayar | Doğrusal kısıtlı problemlerde (LP, QP) olurlu bir nokta bulmak güçlü dualite için yeterlidir |
| KKT'nin rolü | Birçok makine öğrenmesi anlatımı KKT'yi her zaman gerekli ve yeterli bir koşul gibi sunar; optimizasyon kitapları gerekliliğin bir kısıt düzenliliği koşulu (Slater, LICQ), yeterliliğin konvekslik istediğini vurgular | Konveks olmayan problemde KKT noktası bulmak en iyi noktayı bulmak değildir; ikinci derece koşulları ya da birden çok başlangıç noktasını kullan |
| LP duali nasıl kurulur | Klasik LP kitapları linear program'ın dualini simetrik bir şablonla (min ↔ max, kısıt ↔ değişken) verir; konveks optimizasyon kitapları her duali Lagrange fonksiyonundan türetir | Şablon hızlıdır ama işaret hatasına açıktır; emin değilsen Lagrange fonksiyonundan türet |
| Dual değerin işareti çözücülerde | cvxpy dual değerleri kısıtın yazıldığı yöne göre negatif olmayan çarpan olarak verir; OR-Tools GLOP'ta dual değerin işareti amaç yönüne (min/max) ve kısıtın tipine bağlıdır | Küçük bir relaxation yapıp problemi yeniden çöz ve maliyet değişimini dual değerle karşılaştır |

**Kısaca:** kaynaklar aynı teoriyi farklı işaret kurallarıyla ve farklı varsayım düzeyleriyle anlatır; bir çarpanı ya da KKT sonucunu yorumlamadan önce kısıtın hangi yönde yazıldığını ve problemin gerçekten konveks olup olmadığını kontrol etmek gerekir.

## Simülasyon: iki santral, dual fonksiyon ve duality gap

Simülasyonda yukarıdaki elektrik dağıtımı problemi çalışıyor. Talebi, iki santralin maliyet katsayılarını, 1. santralin kapasitesini ve 2. santralin devreye alma maliyetini değiştirebilirsin. Üst grafikte asıl problem, alt grafikte talep kısıtının fiyatı $\lambda$ üzerinden kurulan dual fonksiyon görünüyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **Varsayılan ayar (D = 6, a = 1, b = 2):** en iyi plan $x = 4$, $y = 2$, maliyet 24'tür. Dual eğrinin tepesi $\lambda = 8$'de tam olarak 24'e değer; boşluk sıfırdır. Kırmızı ok yeşil talep çizgisine diktir.
- **1. santralin kapasitesini 3'e indir:** plan $(3;\, 3)$'e kayar, maliyet 27'ye, fiyat $\lambda$ 12'ye çıkar ve kapasitenin shadow price'ı $\mu = 6$ olur. Elle yaptığımız KKT çözümünün aynısıdır.
- **Kapasiteyi sınırsıza geri al ve talebi 7 yap:** maliyet 32,67'ye, fiyat 9,33'e çıkar. Talep 6'dayken fiyat 8 olduğu için doğrusal tahmin 32 idi; gerçek artış biraz daha fazladır, çünkü en iyi maliyet talebe göre konvekstir.
- **Devreye alma maliyetini 10 yap:** 2. santral hâlâ çalışır, maliyet 34'tür, ama dual eğrinin tepesi 33,67'de kalır ve 0,33'lük pembe bir boşluk açılır. $s = 12$'de iki seçenek eşit maliyetlidir (36) ve boşluk 1,21'e çıkar. $s = 15$'te 2. santral kapanır, maliyet 36'dır ve boşluk 0,27'ye iner; $s = 20$'de boşluk kapanır, çünkü en iyi karar artık convex hull'un köşesinde durur.
- **$s = 15$ iken 1. santralin kapasitesini 5'e indir:** 2. santral artık zorunlu olarak açılır, maliyet 39'a çıkar ve boşluk 3,05'e büyür. Konveks olmayan bir yapı ile bağlayıcı bir kısıt bir araya gelince fiyat sinyali doğru karardan iyice uzaklaşır.

**Kısaca:** konveks durumda dual eğrinin tepesi asıl en iyi maliyete tam değer ve tepedeki λ elektriğin fiyatıdır; aç-kapa maliyeti eklenince bir boşluk açılır ve boşluğun büyüklüğü diğer kısıtlara bağlıdır.

## Python ile

Kod beş adımdan oluşuyor. İlk adımda cvxpy ile üç santralli bir dağıtım problemi çözülüyor, çarpanlarla KKT koşulları kontrol ediliyor ve talep biraz artırılarak shadow price doğrulanıyor. İkinci adımda devreye alma maliyetinin açtığı duality gap hesaplanıyor. Üçüncü adımda aynı problemin doğrusal maliyetli sürümü OR-Tools'un GLOP çözücüsüyle çözülüp dual değerler okunuyor. Dördüncü adımda bariyer yönteminin merkezî yol üzerindeki hatası sınırla karşılaştırılıyor, beşincide lojistik kaybın konveksliği Hessian ile kontrol ediliyor.

```python
import numpy as np, pandas as pd, cvxpy as cp
from scipy.optimize import minimize
from ortools.linear_solver import pywraplp

# 1) Ekonomik dağıtım: üç santral, karesel maliyet, kapasite ve talep kısıtı
a = np.array([1.0, 2.0, 0.5])      # maliyet = a*x^2 + c*x
c = np.array([2.0, 1.0, 6.0])
kap = np.array([5.0, 6.0, 3.0])
talep = 10.0
x = cp.Variable(3)
talep_kisiti = cp.sum(x) >= talep
kap_kisiti = x <= kap
prob = cp.Problem(cp.Minimize(a @ cp.square(x) + c @ x), [talep_kisiti, kap_kisiti, x >= 0])
prob.solve()
lam = talep_kisiti.dual_value
tablo = pd.DataFrame({"üretim": x.value.round(3), "marjinal maliyet 2ax+c": (2*a*x.value + c).round(3),
                      "kapasite gölge fiyatı μ": kap_kisiti.dual_value.round(3)}, index=["S1", "S2", "S3"])
print(tablo)
print(f"en düşük maliyet p* = {prob.value:.3f}, talebin fiyatı λ = {lam:.3f}")
# KKT durağanlık: 2ax + c + μ - λ = 0 (üretimi pozitif santraller için)
print("durağanlık artığı:", np.round(2*a*x.value + c + kap_kisiti.dual_value - lam, 4))
# Duyarlılık: talep 0,1 artınca maliyet ne kadar artar?
talep_kisiti2 = cp.sum(x) >= talep + 0.1
p2 = cp.Problem(cp.Minimize(a @ cp.square(x) + c @ x), [talep_kisiti2, x <= kap, x >= 0]).solve()
print(f"(p*(10,1) - p*(10)) / 0,1 = {(p2 - prob.value)/0.1:.3f}  (λ ile karşılaştır)")

# 2) Konveks olmayan problem: devreye alma maliyeti dualite boşluğu açar
def primal(s, D=6):
    xs = np.linspace(0, D, 600001); y = D - xs
    return np.min(xs**2 + np.where(y > 1e-12, 2*y**2 + s, 0.0))
def dual(lmb, s, D=6):
    return -lmb**2/4 + np.minimum(0, s - lmb**2/8) + lmb*D
L = np.linspace(0, 20, 200001)
for s in [0, 10, 12, 15]:
    g = dual(L, s)
    print(f"s={s:2d}: p* = {primal(s):6.3f}  d* = {g.max():6.3f}  boşluk = {primal(s) - g.max():.3f}  (λ = {L[g.argmax()]:.3f})")

# 3) Doğrusal maliyetli sürüm OR-Tools GLOP ile: dual değer = fiyat
cozucu = pywraplp.Solver.CreateSolver("GLOP")
xs = [cozucu.NumVar(0, kap[i], f"x{i}") for i in range(3)]
k = cozucu.Add(sum(xs) >= talep)
cozucu.Minimize(sum(c[i]*xs[i] for i in range(3)))
cozucu.Solve()
print("GLOP üretim:", [v.solution_value() for v in xs], "maliyet:", cozucu.Objective().Value(),
      "talep kısıtının dual değeri:", k.dual_value(),
      "indirgenmiş maliyetler:", [round(v.reduced_cost(), 3) for v in xs])

# 4) Bariyer yöntemi: merkezi yol üzerinde boşluk m/t'ye iner
D, A2 = 6.0, np.array([1.0, 2.0])
f = lambda z: A2 @ z**2
def bariyer(z, t):
    s = [z[0] + z[1] - D, z[0], z[1]]
    return np.inf if min(s) <= 0 else t*f(z) - np.sum(np.log(s))
z = np.array([5.0, 5.0])
for t in [1, 10, 100, 1000]:
    z = minimize(bariyer, z, args=(t,), method="Nelder-Mead", options={"xatol": 1e-10, "fatol": 1e-12, "maxiter": 20000}).x
    print(f"t={t:5d}: x={z.round(4)}  f={f(z):.4f}  f-p*={f(z)-24:.4f}  üst sınır m/t={3/t:.4f}")

# 5) Lojistik kayıp konveks: Hessian'in en küçük özdeğeri negatif olmaz
rng = np.random.default_rng(0)
X = rng.normal(size=(200, 4)); w = rng.normal(size=4)
p = 1/(1 + np.exp(-X @ w)); H = X.T @ (X * (p*(1-p))[:, None]) / len(X)
print("lojistik Hessian özdeğerleri:", np.linalg.eigvalsh(H).round(4))
```

Çıktı:

```
    üretim  marjinal maliyet 2ax+c  kapasite gölge fiyatı μ
S1     4.5                    11.0                      0.0
S2     2.5                    11.0                      0.0
S3     3.0                     9.0                      2.0
en düşük maliyet p* = 66.750, talebin fiyatı λ = 11.000
durağanlık artığı: [-0. -0. -0.]
(p*(10,1) - p*(10)) / 0,1 = 11.067  (λ ile karşılaştır)
s= 0: p* = 24.000  d* = 24.000  boşluk = 0.000  (λ = 8.000)
s=10: p* = 34.000  d* = 33.666  boşluk = 0.334  (λ = 8.944)
s=12: p* = 36.000  d* = 34.788  boşluk = 1.212  (λ = 9.798)
s=15: p* = 36.000  d* = 35.727  boşluk = 0.273  (λ = 10.954)
GLOP üretim: [4.0, 6.0, 0.0] maliyet: 14.0 talep kısıtının dual değeri: 2.0 indirgenmiş maliyetler: [0.0, -1.0, 4.0]
t=    1: x=[4.0461 2.0814]  f=25.0351  f-p*=1.0351  üst sınır m/t=3.0000
t=   10: x=[4.0042 2.0083]  f=24.1004  f-p*=0.1004  üst sınır m/t=0.3000
t=  100: x=[4.0004 2.0008]  f=24.0100  f-p*=0.0100  üst sınır m/t=0.0300
t= 1000: x=[4.     2.0001]  f=24.0010  f-p*=0.0010  üst sınır m/t=0.0030
lojistik Hessian özdeğerleri: [0.1391 0.1865 0.2085 0.2325]
```

Sonuçları okuyalım. Üç santralli problemde S1 ve S2'nin marjinal maliyetleri fiyata ($\lambda = 11$) eşittir; S3 ucuz olduğu için kapasitesine (3) dayanmıştır, marjinal maliyeti 9'da kalmıştır ve aradaki 2 birim kapasitenin shadow price'ıdır. Durağanlık artıkları sıfırdır, yani çözücünün verdiği çarpanlar KKT koşullarını sağlar. Talebi 0,1 artırınca maliyet birim başına 11,07 artmıştır; bu, $\lambda = 11$ ile birinci dereceden uyumludur ve küçük fark maliyetin talebe göre konveks olmasından gelir.

Duality gap tablosu elle yaptığımız hesapla birebir aynıdır: $s = 10$'da $d^* = 6\sqrt{80} - 20 = 33{,}666$. Doğrusal maliyetli sürümde GLOP önce en ucuz S2'yi (birim maliyet 1) kapasitesine kadar, sonra S1'i (birim maliyet 2) kalan talep kadar çalıştırır. Talep kısıtının dual değeri 2'dir: son birimi S1 üretir ve fiyatı onun birim maliyeti belirler. S2'nin indirgenmiş maliyeti $-1$'dir; kapasitesi bir birim artsa maliyet 1 düşerdi (S1'in 2'lik birimi yerine S2'nin 1'lik birimi). S3'ün indirgenmiş maliyeti 4'tür; fiyat ondan 4 birim daha düşük olduğu için hiç çalışmaz. Linear programlarda dual değerlerin bu yorumu [linear programming sayfasında](#linear-programming) simpleks yöntemiyle birlikte ayrıntılı işlenir.

Bariyer yönteminde gerçek hata her adımda yaklaşık 10 kat küçülmüştür ve teorik sınır $m/t$'nin hep altındadır. Sınır $3/t$ iken hata yaklaşık $1/t$'dir, çünkü üç kısıttan yalnızca talep kısıtı en iyi noktada aktiftir; aktif olmayan kısıtların çarpanları sıfıra gider. Son olarak lojistik regresyonun Hessian özdeğerlerinin hepsi pozitiftir: kayıp bu veri için kesin konvekstir.

**Kısaca:** kod, çözücülerin verdiği çarpanların KKT koşullarını sağladığını, çarpanın shadow price olarak maliyet değişimini doğru tahmin ettiğini, aç-kapa maliyetinin duality gap açtığını ve bariyer yönteminin hatasının m/t sınırının altında kaldığını gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

**Cvxpy "Problem does not follow DCP rules" hatası veriyor.** İfade konveks olabilir ama cvxpy bunu kanıtlayamıyor; örneğin `x*y` ya da `sqrt(x)**2` yazmak. Çözüm, ifadeyi kütüphanenin tanıdığı yapı taşlarıyla yeniden yazmaktır: `cp.square`, `cp.norm`, `cp.quad_over_lin`, `cp.log_sum_exp`, `cp.quad_form(x, Q)` gibi. Gerçekten konveks olmayan bir ifadeyse (iki değişkenin çarpımı gibi) değişken dönüşümü (pozitif değişkenlerde logaritma alarak geometrik programlama, `prob.solve(gp=True)`) ya da yeniden modelleme gerekir.

**Problemin konveks olduğunu sandık ama çözüm başlangıç noktasına göre değişiyor.** Gizli bir konveks olmama vardır: bir Hessian'ın negatif özdeğeri, doğrusal olmayan bir eşitlik kısıtı ya da tam sayı koşulu. Hessian'ı birkaç noktada sayısal olarak hesaplayıp özdeğerlere bak, eşitlikleri doğrusal yaz ya da eşitsizliğe gevşet; konvekslik sağlanamıyorsa çok başlangıçlı yerel arama, [sezgisel yöntemler](#heuristik-temel) ya da küresel çözücüler kullan.

**Çözücü "infeasible" (olursuz) diyor.** Kısıtların birlikte sağlanamadığı anlamına gelir. Önce verileri kontrol et (birim hatası, işaret hatası); sonra kısıtlara negatif olmayan gevşeklik değişkenleri ekleyip toplam gevşekliği en küçük yap. Hangi kısıtların gevşetildiği, çakışan kısıtları gösterir. Çözücülerin verdiği olursuzluk sertifikası (dual ışın) da aynı bilgiyi taşır.

**Çözücü "unbounded" (sınırsız) diyor.** Amaç fonksiyonu sonsuza kadar iyileştirilebiliyor; çoğunlukla bir değişkene alt ya da üst sınır koymak unutulmuştur. Değişkenlere gerçekçi sınırlar koy ve amaç fonksiyonunun yönünü (min mi max mı) kontrol et.

**Dual değerlerin işareti beklenenin tersi.** Kısıt $\le$ yerine $\ge$ ile yazılmış ya da amaç max olarak kurulmuştur. Küçük bir sağ taraf değişikliği yapıp problemi yeniden çöz ve maliyet farkını dual değerle karşılaştır; işaret kuralı bu kontrolle hemen netleşir.

**Sayısal sorunlar: çözücü "inaccurate" uyarısı ya da tutarsız sonuçlar.** Değişkenlerin ölçekleri çok farklıdır (biri milyon, biri binde bir gibi). Değişkenleri ve kısıtları benzer büyüklüklere ölçekle, birimleri değiştir (TL yerine bin TL), gereksiz büyük sabitlerden kaçın ve gerekirse farklı bir çözücü dene.

**Çarpanlar tek değil, her çözümde farklı çıkıyor.** Problem dejeneredir: aynı en iyi noktada gerekenden fazla kısıt aktiftir (örneğin iki kısıt aynı köşeden geçer). Bu durumda shadow price tek bir sayı değil bir aralıktır. Sağ tarafı iki yönde küçük miktarlarla değiştirip sol ve sağ türevleri ayrı ayrı hesapla.

**Kısaca:** DCP hatasında ifadeyi yapı taşlarıyla yeniden yaz, gizli konveks olmamayı Hessian ile ara, olursuzlukta gevşeklik değişkenleri ekle, sınırsızlıkta değişken sınırları koy, işaret ve dejenerelik şüphesinde problemi küçük bir değişiklikle yeniden çözerek kontrol et.

## Kendini sına

<details><summary>1. Bir şirketin teslimat bölgesi "merkeze en fazla 10 km ve kuzey sınırının güneyinde" olarak tanımlanmış. Bu bölge konveks midir? "Merkeze en fazla 10 km ama havaalanına en az 2 km" olsaydı?</summary>

Birincisi bir daire ile bir yarım düzlemin kesişimidir; ikisi de konveks olduğu için kesişimleri de konvekstir. İkincisi daireden bir delik çıkarır; deliğin iki yanındaki noktaları birleştiren doğru parçası havaalanının çevresinden geçeceği için küme konveks değildir.
</details>

<details><summary>2. $f(x, y) = 3x^2 + 2xy + y^2$ konveks midir? Hessian ile göster.</summary>

Hessian $\begin{pmatrix} 6 & 2 \\ 2 & 2 \end{pmatrix}$'dir. İzi 8, determinantı $12 - 4 = 8$'dir; iki özdeğerin toplamı ve çarpımı pozitif olduğundan ikisi de pozitiftir (yaklaşık 6,83 ve 1,17). Hessian pozitif tanımlıdır, fonksiyon kesin konvekstir.
</details>

<details><summary>3. $\min (x - 5)^2$, kısıt $x \le 2$ problemini KKT koşullarıyla çöz ve çarpanı yorumla.</summary>

Lagrange fonksiyonu $(x-5)^2 + \lambda(x - 2)$'dir. Kısıt gevşek olsaydı $\lambda = 0$ ve $x = 5$ olurdu, ama bu olurlu değildir. Kısıt aktif kabul edilirse $x = 2$ ve durağanlıktan $2(2 - 5) + \lambda = 0$, yani $\lambda = 6 \ge 0$ çıkar. Bütün koşullar sağlanır. Yorum: sınır 2'den 2,1'e gevşetilirse amaç yaklaşık $6 \times 0{,}1 = 0{,}6$ düşer (gerçekte $9 - 8{,}41 = 0{,}59$).
</details>

<details><summary>4. Dual fonksiyon neden asıl problem konveks olmasa bile her zaman içbükeydir?</summary>

Her sabit $x$ için Lagrange fonksiyonu çarpanların doğrusal bir fonksiyonudur. Dual fonksiyon bu doğrusal fonksiyonların $x$ üzerinden alınan noktasal en küçüğüdür ve doğrusal fonksiyonların en küçüğü her zaman içbükeydir. Bu yapı asıl problemin biçiminden bağımsızdır.
</details>

<details><summary>5. Bir kısıtın en iyi çarpanı sıfır çıktı. Bu kısıt hakkında ne söylenebilir, kapasitesini artırmaya değer mi?</summary>

Çarpan sıfırsa kısıtın sağ tarafındaki küçük bir relaxation en iyi maliyeti birinci derecede değiştirmez; çoğunlukla kısıt gevşektir (kaynak tam kullanılmıyor). Kapasiteyi artırmak bu durumda kazanç getirmez. Dejenere durumda kısıt aktif olup çarpanı yine sıfır olabilir; o zaman iki yönlü küçük değişikliklerle kontrol etmek gerekir.
</details>

<details><summary>6. Bariyer yönteminde 50 kısıtlı bir problem için $t = 10^4$'te bulunan noktanın en iyi değerden en fazla ne kadar uzak olduğu garanti edilir? Hata $10^{-6}$'nın altına inmek için $t$ ne olmalı?</summary>

Merkezî yol üzerindeki hata en fazla $m/t = 50/10^4 = 0{,}005$'tir. $50/t \le 10^{-6}$ için $t \ge 5 \times 10^7$ gerekir. $t$ her dış adımda örneğin 20 kat büyütülürse $10^4$'ten bu değere yaklaşık 3 dış adımda ulaşılır.
</details>

<details><summary>7. Santral örneğinde devreye alma maliyeti $s = 10$ iken neden hiçbir fiyat piyasayı doğru karara yönlendiremez?</summary>

2. santral fiyat $\sqrt{80} \approx 8{,}94$'ün altındayken hiç çalışmamayı, üstündeyken $\lambda/4 \ge 2{,}24$ birim üretmeyi seçer; arada bir değer seçemez. Fiyat 8,94'ün altındayken 1. santral $\lambda/2 < 4{,}47$ ürettiği için toplam talebin altında kalır; üstündeyken toplam $3\lambda/4 > 6{,}7$ olur ve talebi aşar. Doğru plan olan $(4, 2)$ hiçbir fiyatta kendiliğinden ortaya çıkmaz; dual değer 33,67'de kalır ve 0,33'lük boşluk bu uyumsuzluğun bedelidir.
</details>

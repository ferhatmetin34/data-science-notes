## Bu konu neden var?

Doğrusal regresyon, polinom ya da [GLM ve spline](#glm) modelleri ilişkinin biçimini önceden belirler: bir doğru, bir parabol ya da düğüm noktaları seçilmiş bir spline. Biçim doğru seçilirse az parametreyle güçlü bir model elde edilir; yanlış seçilirse, veri ne kadar artarsa artsın hata kaybolmaz. **Nonparametrik regresyon**, $E[Y \mid X = x] = f(x)$ fonksiyonunun biçimi hakkında yalnızca "düzgün (smooth) bir fonksiyon" varsayımı yapar ve $f$'yi veriden öğrenir. Temel fikir çok sadedir: bir $x_0$ noktasındaki değeri tahmin etmek için, $x_0$'a yakın gözlemlerin $y$ değerlerinin ağırlıklı ortalamasını almak. Bu sayfa, bu fikrin üç ana biçimini (kernel smoothing, LOESS, smoothing splines), "yakın" kavramını belirleyen **bandwidth** seçimini ve bu seçimin arkasındaki bias-variance dengesini anlatıyor. Aynı fikir [k-NN regresyonunda](#knn) ve [GAM](#glm) modellerinde de kullanılır.

**Kısaca:** Nonparametrik regresyon, ilişkinin biçimini varsaymadan her noktadaki ortalama yanıtı yakın gözlemlerden tahmin eder; ne kadar yakına bakılacağını bandwidth belirler ve bütün yöntemlerin ana sorusu bu seçimdir.

## Linear smoother: ortak çerçeve

Bu sayfadaki bütün yöntemlerin ortak bir yapısı vardır: her tahmin, gözlenen $y$ değerlerinin ağırlıklı bir toplamıdır. Bütün noktalar için birlikte yazınca

$$\hat{\mathbf y} = S\,\mathbf y, \qquad \hat f(x_i) = \sum_{j=1}^{n} S_{ij}\, y_j$$

**Terimler:**
- $\mathbf y$: $n$ gözlemin yanıt vektörü.
- $\hat{\mathbf y}$: gözlem noktalarındaki tahminler (fitted values).
- $S$: $n \times n$ **smoother matrix**; $i$. satırı, $x_i$ noktasındaki tahminde her gözleme verilen ağırlıktır. $S$ yalnızca $x$ değerlerine ve bandwidth'e bağlıdır, $y$'ye bağlı değildir.
- $S_{ij}$: $j$. gözlemin $i$. tahmine katkı ağırlığı.

Bu tür yöntemlere **linear smoother** denir, çünkü tahmin $y$'nin doğrusal bir fonksiyonudur (eğri $x$'e göre doğrusal değildir). Doğrusal regresyonda $S$, hat matrix $H = X(X^\top X)^{-1}X^\top$'tir ve izi (trace) parametre sayısına eşittir. Bu benzetmeden **effective degrees of freedom** tanımı çıkar: $\text{df} = \operatorname{tr}(S)$. Bandwidth küçüldükçe her nokta kendi gözlemine daha çok ağırlık verir, $S_{ii}$ büyür ve df artar; bandwidth büyüdükçe df küçülür. df, farklı smoother'ları "aynı esneklikte" karşılaştırmanın ortak dilidir.

**Kısaca:** Kernel smoothing, local regression ve smoothing spline, tahmini $\hat{\mathbf y} = S\mathbf y$ biçiminde veren linear smoother'lardır; $\operatorname{tr}(S)$, modelin kaç parametrelik bir esnekliğe denk geldiğini gösterir.

## Nadaraya-Watson kernel regression

En basit yöntem, $x_0$ noktasında yanıtların **kernel** ağırlıklı ortalamasını almaktır:

$$\hat f_{\text{NW}}(x_0) = \frac{\sum_{i=1}^{n} K\!\left(\frac{x_i - x_0}{h}\right) y_i}{\sum_{i=1}^{n} K\!\left(\frac{x_i - x_0}{h}\right)}$$

**Terimler:**
- $x_0$: tahmin yapılan nokta.
- $K$: **kernel**, sıfırda en büyük olan, simetrik ve genellikle integrali 1 olan bir ağırlık fonksiyonu. Bu sayfada Gaussian kernel $K(u) = e^{-u^2/2}$ kullanılıyor; Epanechnikov $K(u) = \tfrac34(1 - u^2)$ ($|u| \le 1$) ve tricube de yaygındır.
- $h$: **bandwidth**, komşuluğun genişliği. $x_i$, $x_0$'dan $h$ kadar uzaksa Gaussian ağırlığı $e^{-1/2} \approx 0{,}61$, $2h$ uzaksa $0{,}14$ olur.
- $y_i$: gözlenen yanıtlar.

Bu formül bir optimizasyonun çözümüdür: $x_0$ civarında fonksiyonun bir **sabit** olduğunu varsayıp ağırlıklı kareler toplamını en küçükleyen sabiti ararız, $\hat a = \arg\min_a \sum_i K\!\left(\frac{x_i - x_0}{h}\right)(y_i - a)^2$. Türevi sıfıra eşitleyince $\hat a$ ağırlıklı ortalama çıkar. Bu yüzden Nadaraya-Watson'a **local constant** regresyon da denir. Kernel olarak "$h$ içindeyse 1, değilse 0" alınırsa ve $h$ her noktada en yakın $k$ komşuyu kapsayacak biçimde seçilirse, yöntem tam olarak $k$-NN regresyonudur.

**Çözümlü örnek.** Bir kafede beş farklı günün hava sıcaklığı ($x$, °C) ve soğuk içecek satışı ($y$, adet): $(10, 20)$, $(15, 26)$, $(20, 35)$, $(25, 41)$, $(30, 52)$. Bandwidth $h = 5$ °C. Önce iç bir nokta olan $x_0 = 20$'de, sonra sınırdaki $x_0 = 30$'da tahmin yapalım. Her ağırlık $w_i = e^{-\frac12\left((x_i - x_0)/5\right)^2}$'dir.

| $x_i$ | $y_i$ | $x_0 = 20$: $w_i$ | $w_i y_i$ | $x_0 = 30$: $w_i$ | $w_i y_i$ |
|---|---|---|---|---|---|
| 10 | 20 | 0,1353 | 2,71 | 0,0003 | 0,01 |
| 15 | 26 | 0,6065 | 15,77 | 0,0111 | 0,29 |
| 20 | 35 | 1 | 35 | 0,1353 | 4,74 |
| 25 | 41 | 0,6065 | 24,87 | 0,6065 | 24,87 |
| 30 | 52 | 0,1353 | 7,04 | 1 | 52 |
| **toplam** | | 2,4837 | 85,38 | 1,7533 | 81,90 |
| **tahmin** | | | $85{,}38 / 2{,}4837 = 34{,}38$ | | $81{,}90 / 1{,}7533 = 46{,}71$ |

$x_0 = 20$'de ağırlıklar iki yana simetriktir ve tahmin 34,38, gözlenen 35'e yakındır. $x_0 = 30$'da ise bütün komşular solda kalır; ağırlıklı ortalama, kendisinden daha az satılan günlerle ortalandığı için 46,71'e çekilir, oysa o gün 52 içecek satılmıştır. Bu, **boundary bias** (sınır yanlılığı) olarak bilinir: artan bir eğrinin sağ ucunda Nadaraya-Watson tahmini her zaman aşağı, sol ucunda yukarı çekilir.

<svg viewBox="0 0 440 230" width="100%" style="max-width:540px" role="img" aria-label="Beş gözlem, x0 = 30 için kernel ağırlıkları, Nadaraya-Watson tahmini ve local linear doğrusu">
<line x1="40" y1="175" x2="410" y2="175" stroke="currentColor" stroke-opacity=".4"/>
<circle cx="50" cy="151.25" r="5" fill="#1c7ed6"/><circle cx="135" cy="128.75" r="5" fill="#1c7ed6"/><circle cx="220" cy="95" r="5" fill="#1c7ed6"/><circle cx="305" cy="72.5" r="5" fill="#1c7ed6"/><circle cx="390" cy="31.25" r="5" fill="#1c7ed6"/>
<line x1="220" y1="103.5" x2="390" y2="32.65" stroke="#2f9e44" stroke-width="2"/>
<circle cx="345.8" cy="51.1" r="4" fill="none" stroke="#e03131" stroke-width="2"/>
<line x1="345.8" y1="51.1" x2="390" y2="51.1" stroke="#e03131" stroke-width="2" stroke-dasharray="4 3"/>
<circle cx="390" cy="51.1" r="5" fill="#e03131"/>
<text x="250" y="62" font-size="11" fill="#e03131">ağırlık merkezi (27,4; 46,71)</text>
<text x="300" y="20" font-size="11" fill="#2f9e44">local linear: 51,63</text>
<text x="398" y="55" font-size="11" fill="#e03131">NW</text>
<rect x="45" y="214.99" width="10" height="0.01" fill="#868e96"/><rect x="130" y="214.67" width="10" height="0.33" fill="#868e96"/><rect x="215" y="210.94" width="10" height="4.06" fill="#868e96"/><rect x="300" y="196.8" width="10" height="18.2" fill="#868e96"/><rect x="385" y="185" width="10" height="30" fill="#868e96"/>
<text x="60" y="200" font-size="11" fill="currentColor">x₀ = 30 için kernel ağırlıkları</text>
<text x="50" y="190" font-size="11" fill="currentColor" text-anchor="middle">10</text><text x="220" y="190" font-size="11" fill="currentColor" text-anchor="middle">20</text><text x="390" y="190" font-size="11" fill="currentColor" text-anchor="middle">30 °C</text>
</svg>

**Kısaca:** Nadaraya-Watson, kernel ağırlıklarıyla yakın gözlemlerin ortalamasını alır; yani her noktada yerel bir sabit uydurur. İç noktalarda iyi çalışır, sınırda ise komşular tek tarafta kaldığı için tahmin içeri çekilir.

## Local linear regression ve sınır yanlılığı

Sınır sorununun çözümü, yerel olarak bir sabit yerine bir **doğru** uydurmaktır:

$$(\hat a, \hat b) = \arg\min_{a,\,b} \sum_{i=1}^{n} K\!\left(\frac{x_i - x_0}{h}\right)\big(y_i - a - b\,(x_i - x_0)\big)^2, \qquad \hat f_{\text{LL}}(x_0) = \hat a$$

**Terimler:**
- $a$: yerel doğrunun $x_0$'daki değeri; tahmin budur.
- $b$: yerel doğrunun eğimi; $f'(x_0)$'ın tahminidir.
- $x_i - x_0$: gözlemin tahmin noktasından uzaklığı; doğru $x_0$ etrafında merkezlendiği için kesişim doğrudan tahmini verir.
- $K(\cdot)$, $h$: Nadaraya-Watson'daki ile aynı kernel ve bandwidth.

Bu bir **weighted least squares** problemidir ve çözümü ağırlıklı ortalamalarla yazılabilir. $\bar x_w = \sum w_i x_i / \sum w_i$ ve $\bar y_w = \sum w_i y_i / \sum w_i$ ağırlıklı ortalamalar, $\hat b$ ağırlıklı eğim olmak üzere:

$$\hat f_{\text{LL}}(x_0) = \bar y_w + \hat b\,(x_0 - \bar x_w), \qquad \hat b = \frac{\sum_i w_i (x_i - \bar x_w)(y_i - \bar y_w)}{\sum_i w_i (x_i - \bar x_w)^2}$$

**Terimler:**
- $w_i = K((x_i - x_0)/h)$: kernel ağırlıkları.
- $\bar y_w$: tam olarak Nadaraya-Watson tahminidir.
- $\bar x_w$: ağırlıkların "ağırlık merkezi"; Nadaraya-Watson tahmini aslında $x_0$'a değil bu noktaya aittir.
- $\hat b\,(x_0 - \bar x_w)$: düzeltme terimi; ağırlık merkezinden $x_0$'a eğim boyunca gidilir.

Bu formül sınır yanlılığının nedenini ve çözümünü birlikte gösterir. İç noktalarda ağırlıklar simetriktir, $\bar x_w \approx x_0$ olur ve iki yöntem aynı sonucu verir. Sınırda $\bar x_w$ içeriye kayar; Nadaraya-Watson o noktanın ortalamasını $x_0$'a aitmiş gibi raporlar, local linear ise eğimi kullanarak $x_0$'a geri taşır.

**Çözümlü örnek (devam).** Kafe verisinde $x_0 = 30$ için:

| adım | hesap | değer |
|---|---|---|
| ağırlık toplamı | $\sum w_i$ | 1,7533 |
| ağırlıklı ortalama sıcaklık | $\bar x_w = \sum w_i x_i / \sum w_i = 48{,}04 / 1{,}7533$ | 27,40 |
| ağırlıklı ortalama satış (Nadaraya-Watson) | $\bar y_w = 81{,}90 / 1{,}7533$ | 46,71 |
| ağırlıklı eğim | $\hat b = 36{,}80 / 19{,}47$ | 1,890 |
| local linear tahmini | $46{,}71 + 1{,}890 \times (30 - 27{,}40)$ | **51,63** |

Ağırlık merkezi 30 değil 27,4 °C'dir; Nadaraya-Watson'ın 46,71'i aslında 27,4 °C'lik bir günün tahminidir. Local linear, her derece için 1,89 içecek artışını kullanarak 2,6 derece ilerler ve 51,63'e ulaşır; gözlenen değer 52'dir. $x_0 = 20$'de ise $\bar x_w = 20$ olduğundan iki yöntem aynı 34,38'i verir.

Kuramsal olarak (Fan, 1992) local linear tahmin sınırda da iç noktalardaki gibi $O(h^2)$ mertebesinde bias taşır, Nadaraya-Watson ise sınırda $O(h)$ bias taşır. İç noktalarda da Nadaraya-Watson'ın bias'ında $x$ değerlerinin yoğunluğunun eğiminden gelen ek bir terim vardır (design bias); local linear bu terimi de taşımaz. Bedeli, sınırda biraz daha yüksek variance'tır. Yerel polinomun derecesi 2 ya da 3 yapılarak tepe ve çukurlarda bias daha da azaltılabilir.

**Kısaca:** Local linear regression her noktada kernel ağırlıklı bir doğru uydurur; Nadaraya-Watson tahmini ağırlık merkezine ait olduğu için sınırda kayar, local linear ise eğimle bu kaymayı düzeltir.

## Bandwidth ve bias-variance dengesi

Bandwidth küçükse tahmin yalnızca birkaç komşuya dayanır: eğri gürültüyü izler, bias küçük ama variance büyüktür. Bandwidth büyükse çok sayıda uzak gözlem ortalamaya girer: eğri düzleşir, dar tepeler ve çukurlar silinir, variance küçük ama bias büyüktür. Local linear tahmin için iç bir noktada bu iki terimin yaklaşık değerleri bilinir:

$$\operatorname{Bias}\big[\hat f(x)\big] \approx \frac{h^2}{2}\,\mu_2(K)\, f''(x), \qquad \operatorname{Var}\big[\hat f(x)\big] \approx \frac{\sigma^2\, R(K)}{n\,h\,p(x)}$$

**Terimler:**
- $f''(x)$: gerçek fonksiyonun eğriliği; fonksiyon $x$'te ne kadar kıvrılıyorsa, ortalama alma o kadar bias üretir.
- $\mu_2(K) = \int u^2 K(u)\,du$: kernel'in genişliği; Gaussian kernel'de 1'dir.
- $R(K) = \int K(u)^2\,du$: kernel'in ağırlıklarını ne kadar yoğunlaştırdığı; Gaussian'da $1/(2\sqrt\pi) \approx 0{,}28$.
- $\sigma^2$: gürültü varyansı.
- $p(x)$: $x$ değerlerinin o bölgedeki yoğunluğu; veri seyrekse variance büyür.
- $n\,h\,p(x)$: kabaca, komşuluğa düşen gözlem sayısı.

Bias $h^2$ ile büyür, variance $1/(nh)$ ile küçülür. Hata kareler ortalaması $\text{MSE} = \text{Bias}^2 + \text{Var}$, $h^4$ ile $1/(nh)$'nin toplamı gibi davranır ve türevi sıfıra eşitlenince en iyi bandwidth bulunur:

$$h^* = \left(\frac{\sigma^2 R(K)}{\mu_2(K)^2\, f''(x)^2\, p(x)\; n}\right)^{1/5} \propto n^{-1/5}, \qquad \text{MSE}(h^*) \propto n^{-4/5}$$

**Terimler:**
- $h^*$: MSE'yi en küçükleyen bandwidth.
- $n^{-1/5}$: veri 32 katına çıkınca en iyi bandwidth yarıya iner; bandwidth veriyle çok yavaş daralır.
- $n^{-4/5}$: nonparametrik tahminin yakınsama hızı. Doğru belirlenmiş bir parametrik model $n^{-1}$ hızına ulaşır; nonparametrik yöntem, biçim varsayımından vazgeçmenin bedelini bu daha yavaş hızla öder.

Formülün pratik bir sonucu da vardır: $h^*$ bilinmeyen $f''$ ve $\sigma^2$'ye bağlıdır. Bu yüzden bandwidth ya bunları tahmin eden **plug-in** yöntemleriyle ya da sonraki bölümdeki cross validation ile seçilir.

Python bölümündeki Monte Carlo deneyinde (dalga artı dar bir tepe, $n = 100$, $\sigma = 0{,}4$) bias² $h = 0{,}01$'de 0,0003'ten $h = 0{,}3$'te 0,1615'e çıkarken variance 0,0502'den 0,0037'ye iner. En küçük MSE (0,0276) $h = 0{,}025$'te, df yaklaşık 17'dedir. $n$ 1600'e çıkınca en iyi bandwidth 0,0125'e iner; oran 0,504'tür ve kuramın verdiği $16^{-1/5} = 0{,}574$ ile ızgaranın çözünürlüğü içinde uyuşur.

**Kısaca:** Bandwidth küçüldükçe bias azalır, variance artar; en iyi bandwidth $n^{-1/5}$ hızıyla daralır ve nonparametrik tahmin $n^{-4/5}$ hızıyla iyileşir, yani parametrik modelden yavaştır.

## LOESS (LOWESS)

**LOESS** (locally estimated scatterplot smoothing; Cleveland, 1979), local regression'ın uygulamada en çok kullanılan biçimidir ve üç seçimle tanımlanır. Birincisi, bandwidth sabit bir uzaklık değil, her noktada verinin belirli bir oranını (**span** ya da frac, örneğin %30) kapsayan **nearest neighbour** komşuluğudur; böylece veri seyrek bölgelerde pencere kendiliğinden genişler, yoğun bölgelerde daralır. İkincisi, kernel olarak **tricube** kullanılır: $K(u) = (1 - |u|^3)^3$, $|u| \le 1$; komşuluğun dışındaki gözlemlerin ağırlığı tam sıfırdır. Üçüncüsü, isteğe bağlı **robust** iterasyonlardır: ilk uydurmadan sonra kalıntısı büyük gözlemlere bisquare fonksiyonuyla küçük ağırlık verilir ve uydurma tekrarlanır; böylece aykırı değerler eğriyi kendine çekemez.

LOESS'te yerel polinom genellikle 1. ya da 2. derecedir. statsmodels'taki `lowess` 1. dereceyi kullanır ve `frac` parametresiyle span'ı, `it` parametresiyle robust iterasyon sayısını alır. LOESS, [zaman serisi ayrıştırmasında](#ts-bilesenler) STL yönteminin de yapı taşıdır.

**Kısaca:** LOESS, en yakın komşu oranıyla belirlenen uyarlanabilir bir bandwidth, tricube kernel ve aykırı değerlere karşı robust ağırlıklarla yapılan local linear (ya da quadratic) regresyondur.

## Smoothing splines

Farklı bir yoldan da aynı yere varılabilir. Yerel ağırlıklar tanımlamak yerine, bütün fonksiyonlar arasında hem veriye yakın hem de az kıvrılan fonksiyonu arayabiliriz:

$$\hat g = \arg\min_{g} \;\sum_{i=1}^{n} \big(y_i - g(x_i)\big)^2 + \lambda \int g''(t)^2\, dt$$

**Terimler:**
- $g$: aranan fonksiyon; iki kez türevlenebilir her fonksiyon aday olabilir.
- $\sum (y_i - g(x_i))^2$: veriye uyum terimi.
- $\int g''(t)^2\,dt$: **roughness penalty**, fonksiyonun toplam kıvrılma miktarı; doğrusal bir fonksiyon için sıfırdır.
- $\lambda \ge 0$: **smoothing parameter**. $\lambda = 0$ ise $g$ bütün noktalardan geçer (interpolation); $\lambda \to \infty$ ise $g$ en küçük kareler doğrusuna yaklaşır.

Bu problem sonsuz boyutlu bir uzayda tanımlansa da çözümü sonludur. **Reinsch teoremi**ne göre çözüm, düğümleri tam olarak gözlenen $x_i$ değerlerinde olan bir **natural cubic spline**'dır: aralarda kübik polinom, iki ucun dışında doğrusal. Bu yüzden smoothing spline, düğüm seçme sorununu ortadan kaldırır; [GLM ve spline](#glm) sayfasındaki regression spline'da düğümlerin yeri ve sayısı seçilir, burada her gözlem bir düğümdür ve esneklik yalnızca $\lambda$ ile ayarlanır.

Çözüm, spline baz fonksiyonlarıyla yazılınca bir **ridge regression**'a dönüşür ve tahmin yine linear smoother biçimindedir: $\hat{\mathbf y} = S_\lambda \mathbf y$, $S_\lambda = (I + \lambda K)^{-1}$; burada $K$ ceza matrisidir. Effective degrees of freedom $\operatorname{tr}(S_\lambda)$, $\lambda = 0$'da $n$'den $\lambda \to \infty$'da 2'ye iner. Silverman (1984), smoothing spline'ın yaklaşık olarak değişken bandwidth'li bir kernel smoother olduğunu göstermiştir: eşdeğer bandwidth $\lambda^{1/4}$ ile ve yerel veri yoğunluğunun $-1/4$ kuvvetiyle orantılıdır. Yani iki yaklaşım aynı fikrin iki yazılışıdır.

**Kısaca:** Smoothing spline, uyum ile kıvrılma cezası arasında $\lambda$ ile denge kuran ve çözümü her gözlemde düğümü olan bir natural cubic spline olan bir linear smoother'dır; eşdeğer bir kernel smoother olarak da okunabilir.

## Bandwidth'i veriden seçmek: LOOCV ve GCV

Bandwidth'i (ya da $\lambda$'yı) eğitim hatasına göre seçemeyiz, çünkü eğitim hatası $h \to 0$'da sıfıra iner. Doğru ölçü, her gözlemi dışarıda bırakıp diğerleriyle tahmin etmektir: **leave-one-out cross validation** (LOOCV). Linear smoother'larda bunun için $n$ kez model kurmak gerekmez. Nadaraya-Watson'da $i$. gözlem çıkarılınca kalan ağırlıklar yeniden normalize edilir ve şu sonuç çıkar:

$$\hat f^{(-i)}(x_i) = \frac{\hat f(x_i) - S_{ii}\, y_i}{1 - S_{ii}} \quad\Longrightarrow\quad \text{CV}(h) = \frac1n\sum_{i=1}^{n}\left(\frac{y_i - \hat f(x_i)}{1 - S_{ii}}\right)^2$$

**Terimler:**
- $\hat f^{(-i)}(x_i)$: $i$. gözlem dışarıda bırakılarak $x_i$ için yapılan tahmin.
- $S_{ii}$: smoother matrisinin köşegen elemanı, yani gözlemin kendi tahminine verdiği ağırlık (leverage).
- $y_i - \hat f(x_i)$: olağan kalıntı; $1 - S_{ii}$'ye bölünerek "kendini görmeden" yapılan tahminin kalıntısına çevrilir.
- $\text{CV}(h)$: LOOCV hatası; en küçük olduğu $h$ seçilir.

Aynı kısayol local linear regression ve smoothing spline için de geçerlidir. **Generalized cross validation** (GCV), her $S_{ii}$'yi ortalamaları $\operatorname{tr}(S)/n$ ile değiştirir: $\text{GCV}(h) = \frac1n\sum (y_i - \hat f(x_i))^2 / (1 - \operatorname{tr}(S)/n)^2$. Hesabı daha ucuzdur ve smoothing spline'da varsayılan seçimdir (scipy'nin `make_smoothing_spline` fonksiyonu $\lambda$'yı GCV ile seçer).

Deneyde 100 tekrarda LOOCV ile seçilen bandwidth Nadaraya-Watson için ortalama 0,028, local linear için 0,030'dur; her ikisi de gerçek eğriyi bilerek bulunan en iyi bandwidth'e (0,025) yakındır. LOOCV ile seçilen local linear MSE 0,0275, gerçek eğriyi bilen "oracle" seçimi 0,0236'dır.

**Kısaca:** Linear smoother'larda LOOCV hatası tek bir uydurmadan, kalıntıları $1 - S_{ii}$'ye bölerek hesaplanır; GCV bunun ortalama leverage kullanan ucuz bir sürümüdür.

## Boyutun laneti

Bu sayfadaki her şey tek bir $x$ değişkeni için anlatıldı. $d$ değişken olduğunda komşuluk $d$ boyutlu bir kutudur; kenarı $h$ olan bir kutu verinin yalnızca $h^d$ kadarını kapsar. Yeterli komşu toplamak için bandwidth büyütülünce bias artar. Sonuç olarak en iyi MSE hızı $n^{-4/(4+d)}$'ye düşer: $d = 1$'de $n^{-0{,}8}$, $d = 10$'da $n^{-0{,}29}$. Aynı doğruluğa ulaşmak için gereken veri boyutla üstel olarak artar. Bu, [k-NN](#knn) sayfasındaki boyutun lanetinin regresyondaki karşılığıdır.

Pratik çözüm, fonksiyona bir yapı varsaymaktır. **GAM** (generalized additive model), $f(x_1, \dots, x_d) = \beta_0 + \sum_j f_j(x_j)$ varsayımıyla her değişken için ayrı bir tek boyutlu smoother kullanır ve $d$ boyutlu problemi $d$ tane tek boyutlu probleme çevirir; [GLM ve spline](#glm) sayfasında anlatılıyor. Etkileşimler gerekiyorsa iki değişkenli smoother'lar ya da ağaç tabanlı modeller kullanılır.

**Kısaca:** Değişken sayısı arttıkça komşuluklar boşalır ve nonparametrik tahmin hızla kötüleşir; GAM gibi toplamsal yapılar bu sorunu tek boyutlu smoother'larla aşar.

## Sınırlamalar ve nasıl çözülür?

- **Sınır yanlılığı.** Nadaraya-Watson verinin uçlarında içeri çekilir. *Nasıl çözülür:* Local linear ya da local quadratic regression kullanmak; LOESS bunu varsayılan olarak yapar.
- **Tek bir bandwidth her yere uymaz.** Hem düz bölgeleri hem dar tepeleri olan bir fonksiyonda sabit bandwidth ya tepeyi siler ya da düz bölgede gürültüyü izler. *Nasıl çözülür:* LOESS'in nearest neighbour bandwidth'i, yerel olarak seçilen (adaptive) bandwidth ya da sıçramalı sinyallerde [wavelet](#sinyal) yöntemleri.
- **Yavaş yakınsama ve boyutun laneti.** *Nasıl çözülür:* Değişken sayısını azaltmak, GAM gibi toplamsal yapılar kullanmak ya da parametrik bir modelin yeterli olup olmadığını önce sınamak.
- **Extrapolation yok.** Veri aralığının dışında tahmin, uçtaki yerel doğrunun uzatılmasından ibarettir. *Nasıl çözülür:* Aralık dışında tahmin yapmamak ya da kuramsal bir parametrik modelle birleştirmek.
- **Aykırı değerlere duyarlılık.** Kareler toplamı, tek bir büyük hatayı eğriye taşır. *Nasıl çözülür:* LOESS'in robust iterasyonları ya da Huber gibi sağlam kayıp fonksiyonları.
- **Hesap maliyeti.** Doğrudan hesap $O(n^2)$'dir. *Nasıl çözülür:* Sınırlı destekli kernel'ler (Epanechnikov, tricube), binning, FFT tabanlı hesap ya da smoothing spline'ın $O(n)$ bant matrisli algoritmaları.

## Kaynaklar nerede ayrışıyor?

| Konu | Hastie, Tibshirani ve Friedman (ESL) | Wasserman (All of Nonparametric Statistics) | Wand ve Jones (Kernel Smoothing); Fan ve Gijbels | Cleveland; ISLR |
|---|---|---|---|---|
| Çıkış noktası | Smoothing spline ve ridge benzerliği, sonra kernel yöntemleri | Linear smoother çerçevesi ve risk tahmini | Kernel ve local polynomial teorisi, asimptotik bias ve variance | Grafiksel keşif aracı olarak LOESS |
| Bandwidth seçimi | Cross validation ve GCV, df ile karşılaştırma | LOOCV kısayolu ve GCV, güven bantları | Plug-in yöntemleri öne çıkar, cross validation'ın yüksek variance'ını eleştirir | span'ı gözle ya da CV ile seçer |
| Sınır davranışı | Local linear'ın sınırı düzelttiğini gösterir | Kısaca | Ayrıntılı: Nadaraya-Watson'da $O(h)$, local linear'da $O(h^2)$ bias | Robust iterasyonlara odaklanır |
| Çok boyut | GAM ve boyutun laneti | Minimax hızlar | Çok değişkenli kernel'ler | GAM'a geçiş |

## Simülasyon: kernel smoothing

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (Nadaraya-Watson, $h = 0{,}1$) sınır bölgesindeki MSE 0,0685, toplam MSE 0,0787'dir ve df 4,3'tür. Yöntemi local linear yap: sınır MSE'si 0,0196'ya iner. Başka veri setlerinde (yeni veri 2 ve 3) sınırdaki düşüş 0,0665'ten 0,0120'ye ve 0,0602'den 0,0037'ye kadar çıkar.
- $h$'yi 0,025'e indir: dar tepe artık görünür, df yaklaşık 15-17'ye çıkar ve toplam MSE 0,040'a düşer. Bu, LOOCV'nin seçtiği bandwidth'e (0,028 ile 0,039) yakındır.
- $h$'yi 0,01'e indir: eğri gözlemlerin gürültüsünü izler, df 36'yı geçer ve MSE yeniden 0,069'a çıkar.
- $h$'yi 0,25'e çıkar: tepe tamamen silinir. Bu kadar geniş bir bandwidth'te local linear da neredeyse tek bir doğruya dönüşür ve sınır MSE'si 0,158 olur; local linear sınır yanlılığını giderir ama yanlış bir bandwidth'i düzeltemez.

## Python ile

Beş deney yaptık: kafe örneğindeki Nadaraya-Watson ve local linear hesaplarının doğrulanması; bandwidth'e göre bias², variance ve df tablosu ile en iyi bandwidth'in $n$'ye göre değişimi; sınır bölgesinde iki yöntemin bias ve variance karşılaştırması; LOOCV ile seçilen kernel smoother'ların smoothing spline, LOWESS ve polinomlarla karşılaştırılması; Engel'in 1857 tarihli hane bütçesi verisinde gelir ile gıda harcaması ilişkisi.

```python
import warnings
import numpy as np, pandas as pd, statsmodels.api as sm
from scipy.interpolate import make_smoothing_spline
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)
K = lambda u: np.exp(-0.5 * u ** 2)          # Gaussian kernel

def smoother(x, h, tur):
    """Smoother matrix S: fitted values are S @ y. tur = 'nw' (Nadaraya-Watson) or 'll' (local linear)."""
    n = len(x); S = np.zeros((n, n))
    for i in range(n):
        w = K((x - x[i]) / h)
        if tur == "nw": S[i] = w / w.sum()
        else:
            X = np.c_[np.ones(n), x - x[i]]
            S[i] = np.linalg.solve(X.T @ (w[:, None] * X), (X * w[:, None]).T)[0]
    return S

# 1) Elle çözülen örnek: hava sıcaklığı (°C) ve bir kafenin soğuk içecek satışı (adet), h = 5
x = np.array([10, 15, 20, 25, 30.]); y = np.array([20, 26, 35, 41, 52.])
satirlar = []
for x0 in (20, 30):
    w = K((x - x0) / 5); X = np.c_[np.ones(5), x - x0]
    ll = np.linalg.solve(X.T @ (w[:, None] * X), X.T @ (w * y))[0]
    satirlar.append([x0] + list(np.round(w, 4)) + [round(float(w @ y / w.sum()), 3), round(float(ll), 3)])
print(pd.DataFrame(satirlar, columns=["x0", "w(10)", "w(15)", "w(20)", "w(25)", "w(30)", "Nadaraya-Watson", "local linear"]).to_string(index=False))

# 2) Bandwidth için bias-variance: f(x) = sin(2πx) + 1.5·exp(-((x-0.75)/0.04)²), σ = 0.4
f = lambda x: np.sin(2 * np.pi * x) + 1.5 * np.exp(-((x - 0.75) / 0.04) ** 2)
rng = np.random.default_rng(3)
def bias_var(n, hs, R, tur="ll"):
    x = np.sort(rng.uniform(0, 1, n)); out = []
    for h in hs:
        S = smoother(x, h, tur); fit = np.array([S @ (f(x) + rng.normal(0, 0.4, n)) for _ in range(R)])
        b2 = np.mean((fit.mean(0) - f(x)) ** 2); v = np.mean(fit.var(0))
        out.append([h, b2, v, b2 + v, np.trace(S)])
    return pd.DataFrame(out, columns=["h", "bias²", "variance", "MSE", "df = tr(S)"])
hs = np.round(np.geomspace(0.01, 0.3, 16), 4)
d100 = bias_var(100, hs, 300); print(d100.round(4).to_string(index=False))
d1600 = bias_var(1600, hs, 60)
h1, h2 = d100.h[d100.MSE.idxmin()], d1600.h[d1600.MSE.idxmin()]
print(pd.DataFrame({"n": [100, 1600], "en iyi h": [h1, h2]}).to_string(index=False), "| oran", round(h2 / h1, 3), "| kuram 16^(-1/5) =", round(16 ** -0.2, 3))

# 3) Sınır bölgesi: h = 0.1'de Nadaraya-Watson ve local linear (x < 0.1 ya da x > 0.9)
x = np.sort(rng.uniform(0, 1, 100)); kenar = (x < 0.1) | (x > 0.9); tablo = []
for tur in ("nw", "ll"):
    S = smoother(x, 0.1, tur); fit = np.array([S @ (f(x) + rng.normal(0, 0.4, 100)) for _ in range(300)])
    b2 = (fit.mean(0) - f(x)) ** 2; v = fit.var(0)
    tablo.append([tur, b2[kenar].mean(), v[kenar].mean(), b2[~kenar].mean(), v[~kenar].mean()])
print(pd.DataFrame(tablo, columns=["yöntem", "kenar bias²", "kenar variance", "iç bias²", "iç variance"]).round(4).to_string(index=False))

# 4) Bandwidth'i veriden seçmek: LOOCV kısayolu, 100 tekrar; smoothing spline (GCV), LOWESS ve polinomlar
hs = np.geomspace(0.01, 0.3, 40); kayit = []
for r in range(100):
    x = np.sort(rng.uniform(0, 1, 100)); y = f(x) + rng.normal(0, 0.4, 100); sat = {}
    for tur in ("nw", "ll"):
        en = None
        for h in hs:
            S = smoother(x, h, tur); yh = S @ y; cv = np.mean(((y - yh) / (1 - np.diag(S))) ** 2)
            if en is None or cv < en[0]: en = (cv, h, np.mean((yh - f(x)) ** 2))
        sat[tur + " h"], sat[tur] = en[1], en[2]
    sat["oracle ll"] = min(np.mean((smoother(x, h, "ll") @ y - f(x)) ** 2) for h in hs)
    sat["spline (GCV)"] = np.mean((make_smoothing_spline(x, y)(x) - f(x)) ** 2)
    sat["LOWESS (frac 0.2)"] = np.mean((sm.nonparametric.lowess(y, x, frac=0.2, return_sorted=False) - f(x)) ** 2)
    for p in (3, 7): sat[f"polinom {p}"] = np.mean((np.polyval(np.polyfit(x, y, p), x) - f(x)) ** 2)
    kayit.append(sat)
k = pd.DataFrame(kayit).mean()
print(pd.DataFrame({"yöntem": ["Nadaraya-Watson (LOOCV)", "local linear (LOOCV)", "local linear (en iyi h, oracle)", "smoothing spline (GCV)", "LOWESS (frac 0.2)", "polinom, derece 3", "polinom, derece 7"],
                    "MSE": [k["nw"], k["ll"], k["oracle ll"], k["spline (GCV)"], k["LOWESS (frac 0.2)"], k["polinom 3"], k["polinom 7"]]}).round(4).to_string(index=False))
print("LOOCV ile seçilen ortalama h: NW", round(k["nw h"], 4), "| local linear", round(k["ll h"], 4))

# 5) Gerçek veri: Engel (1857), 235 Belçikalı hanenin geliri ve gıda harcaması
e = sm.datasets.engel.load_pandas().data.groupby("income", as_index=False).foodexp.mean()
x, y = e.income.values, e.foodexp.values
lo = sm.nonparametric.lowess(y, x, frac=0.3, return_sorted=False); sp = make_smoothing_spline(x, y)
egim = lambda a, b: round(float(np.polyfit(x[(x > a) & (x < b)], lo[(x > a) & (x < b)], 1)[0]), 3)
print(pd.DataFrame({"gelir aralığı": ["400-600", "600-1000", "1500-2500", "tümü (OLS doğrusu)"],
                    "LOWESS eğimi (gıdaya giden ek pay)": [egim(400, 600), egim(600, 1000), egim(1500, 2500), round(float(np.polyfit(x, y, 1)[0]), 3)]}).to_string(index=False))
print(pd.DataFrame({"gelir": [500, 1000, 2000], "LOWESS gıda harcaması": [round(float(np.interp(g, x, lo)), 1) for g in (500, 1000, 2000)],
                    "spline gıda harcaması": [round(float(sp(g)), 1) for g in (500, 1000, 2000)],
                    "gıda payı": [round(float(np.interp(g, x, lo)) / g, 3) for g in (500, 1000, 2000)]}).to_string(index=False))
```

```text
 x0  w(10)  w(15)  w(20)  w(25)  w(30)  Nadaraya-Watson  local linear
 20 0.1353 0.6065 1.0000 0.6065 0.1353           34.376        34.376
 30 0.0003 0.0111 0.1353 0.6065 1.0000           46.712        51.626
     h  bias²  variance    MSE  df = tr(S)
0.0100 0.0003    0.0502 0.0505     39.3079
0.0125 0.0008    0.0408 0.0416     32.4187
0.0157 0.0017    0.0330 0.0346     26.5566
0.0197 0.0033    0.0249 0.0282     21.4095
0.0248 0.0066    0.0210 0.0276     17.0900
0.0311 0.0130    0.0170 0.0299     13.8558
0.0390 0.0214    0.0134 0.0348     11.3839
0.0489 0.0340    0.0111 0.0450      9.4319
0.0613 0.0478    0.0098 0.0577      7.8537
0.0770 0.0627    0.0079 0.0705      6.5521
0.0965 0.0765    0.0074 0.0839      5.5089
0.1211 0.0922    0.0063 0.0985      4.6691
0.1519 0.1084    0.0055 0.1139      3.9984
0.1906 0.1260    0.0048 0.1308      3.4535
0.2391 0.1441    0.0041 0.1483      3.0110
0.3000 0.1615    0.0037 0.1651      2.6679
   n  en iyi h
 100    0.0248
1600    0.0125 | oran 0.504 | kuram 16^(-1/5) = 0.574
yöntem  kenar bias²  kenar variance  iç bias²  iç variance
    nw       0.0439          0.0105    0.0261       0.0043
    ll       0.0050          0.0173    0.0230       0.0048
                         yöntem    MSE
        Nadaraya-Watson (LOOCV) 0.0264
           local linear (LOOCV) 0.0275
local linear (en iyi h, oracle) 0.0236
         smoothing spline (GCV) 0.0282
              LOWESS (frac 0.2) 0.0332
              polinom, derece 3 0.0838
              polinom, derece 7 0.0577
LOOCV ile seçilen ortalama h: NW 0.0277 | local linear 0.03
     gelir aralığı  LOWESS eğimi (gıdaya giden ek pay)
           400-600                               0.682
          600-1000                               0.634
         1500-2500                               0.551
tümü (OLS doğrusu)                               0.484
 gelir  LOWESS gıda harcaması  spline gıda harcaması  gıda payı
   500                  350.5                  346.0      0.701
  1000                  656.2                  622.5      0.656
  2000                 1137.0                 1302.3      0.568
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesaplar doğrulanıyor.** $x_0 = 20$'de iki yöntem de 34,376; $x_0 = 30$'da Nadaraya-Watson 46,712, local linear 51,626.
- **Bias-variance dengesi açıkça görünüyor.** $h$ büyüdükçe bias² 0,0003'ten 0,1615'e çıkıyor, variance 0,0502'den 0,0037'ye iniyor. En küçük MSE 0,0276 ile $h = 0{,}025$'te. $n = 1600$'de en iyi bandwidth 0,0125; oran 0,504, kuram 0,574.
- **Sınır yanlılığı local linear ile neredeyse kayboluyor.** $h = 0{,}1$'de sınır bölgesindeki bias² Nadaraya-Watson'da 0,0439, local linear'da 0,0050. Local linear'ın sınır variance'ı ise biraz daha yüksek (0,0173 ve 0,0105). İç bölgede iki yöntem birbirine yakın.
- **Biçim varsayımı yanlışsa nonparametrik yöntemler kazanıyor.** LOOCV ile seçilen Nadaraya-Watson 0,0264, local linear 0,0275, smoothing spline (GCV) 0,0282, LOWESS 0,0332 MSE veriyor; 3. derece polinom 0,0838, 7. derece 0,0577. Dar tepe, düşük dereceli bir polinomla yakalanamıyor. Bu veride bandwidth küçük seçildiği için Nadaraya-Watson'ın sınır sorunu toplam hatayı belirgin etkilemiyor.
- **Engel yasası eğimde görünüyor.** LOWESS'e göre düşük gelirde (400-600) ek gelirin 0,682'si gıdaya gidiyor, yüksek gelirde (1500-2500) 0,551'i. Gelirin gıdaya giden payı 500'de 0,701'den 2000'de 0,568'e iniyor. Tek bir OLS doğrusunun eğimi 0,484 çıkıyor, çünkü birkaç çok yüksek gelirli hane doğruyu kendine çekiyor. Yüksek gelirde veri seyrek olduğu için LOWESS (1137) ve smoothing spline (1302) 2000 gelirde belirgin biçimde ayrışıyor; bu bölgedeki tahmin belirsizdir.

## Sık görülen sorunlar ve nasıl çözülür?

**Eğri her noktadan geçiyor, çok dalgalı.** Bandwidth çok küçük ya da $\lambda$ sıfıra yakın seçilmiştir. *Nasıl çözülür:* LOOCV ya da GCV ile seçmek ve df'ye bakmak; 30-40 df'lik bir eğri, 100 gözlem için genellikle fazladır.

**Önemli bir tepe ya da çukur kayboluyor.** Bandwidth çok büyüktür. *Nasıl çözülür:* Bandwidth'i küçültmek, LOESS'te span'ı azaltmak ya da yerel polinomun derecesini 2'ye çıkarmak.

**Verinin uçlarında eğri yanlış yöne kıvrılıyor.** Nadaraya-Watson'ın sınır yanlılığıdır ya da uçlarda veri azdır. *Nasıl çözülür:* Local linear ya da LOESS kullanmak ve uçlardaki tahminleri güven bandıyla birlikte yorumlamak.

**Birkaç aykırı değer eğriyi kendine çekiyor.** *Nasıl çözülür:* LOESS'te robust iterasyonları açmak (statsmodels'ta `it=3`).

**Farklı yöntemler veri seyrek bölgede çok farklı sonuç veriyor.** O bölgedeki komşu sayısı azdır ve variance büyüktür. *Nasıl çözülür:* Bootstrap ile güven bandı çizmek, seyrek bölgede yorumdan kaçınmak ya da daha fazla veri toplamak.

**Smoothing spline hata veriyor ya da çok yavaş.** Aynı $x$ değerinden birden fazla gözlem vardır ya da $n$ çok büyüktür. *Nasıl çözülür:* Aynı $x$'teki gözlemlerin ortalamasını almak ve ağırlık olarak sayılarını kullanmak; büyük $n$ için düğüm sayısı sınırlanmış penalized regression spline kullanmak.

## Kendini sına

<details><summary>1. Nadaraya-Watson tahmini hangi optimizasyon probleminin çözümüdür ve k-NN regresyonuyla ilişkisi nedir?</summary>

$x_0$ civarında fonksiyonu bir sabit kabul edip kernel ağırlıklı kareler toplamı $\sum_i K((x_i - x_0)/h)(y_i - a)^2$'yi en küçükleyen $a$'dır; çözüm ağırlıklı ortalamadır. Kernel, "en yakın $k$ komşu ise 1, değilse 0" alınırsa yöntem k-NN regresyonuna dönüşür.
</details>

<details><summary>2. Artan bir ilişkinin sağ ucunda Nadaraya-Watson neden düşük tahmin verir ve local linear bunu nasıl düzeltir?</summary>

Sağ uçta bütün komşular solda kalır; ağırlıklı ortalama, ağırlık merkezi $\bar x_w < x_0$ olan bir noktanın değeridir ve artan bir eğride bu değer düşüktür. Local linear, $\hat f(x_0) = \bar y_w + \hat b(x_0 - \bar x_w)$ ile ağırlıklı eğimi kullanarak ağırlık merkezinden $x_0$'a taşır.
</details>

<details><summary>3. Veri 32 katına çıkarsa en iyi bandwidth ve MSE nasıl değişir?</summary>

En iyi bandwidth $n^{-1/5}$ ile orantılıdır, yani $32^{-1/5} = 1/2$: yarıya iner. MSE $n^{-4/5}$ ile orantılıdır, yani $32^{-4/5} = 1/16$'ya iner. Doğru belirlenmiş parametrik bir modelde MSE $1/32$'ye inerdi.
</details>

<details><summary>4. Smoothing spline'da $\lambda = 0$ ve $\lambda \to \infty$ durumlarında ne olur, df nasıl değişir?</summary>

$\lambda = 0$'da ceza yoktur ve çözüm bütün noktalardan geçen interpolating natural cubic spline'dır; df $= n$. $\lambda \to \infty$'da $\int g''^2 = 0$ olmak zorundadır, yani $g$ doğrusaldır ve çözüm en küçük kareler doğrusudur; df $= 2$.
</details>

<details><summary>5. LOOCV hatasını hesaplamak için neden $n$ ayrı model kurmamız gerekmez?</summary>

Linear smoother'larda $i$. gözlem çıkarılınca yapılan tahmin $\hat f^{(-i)}(x_i) = (\hat f(x_i) - S_{ii} y_i)/(1 - S_{ii})$'dir. Bu yüzden dışarıda bırakılmış kalıntı, olağan kalıntının $1 - S_{ii}$'ye bölünmesiyle elde edilir ve tek bir uydurma yeterlidir.
</details>

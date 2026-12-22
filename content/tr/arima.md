## Bu konu neden var?

Önceki sayfalarda bir serinin kendi geçmişiyle ilişkisini [ACF ve PACF](#acf-pacf) ile ölçtük, [durağanlığın](#duraganlik) neden gerektiğini gördük ve [üstel düzeltmenin](#smoothing) sezgisel formüllerini kurduk. **ARIMA**, bu parçaları tek bir istatistiksel model ailesinde birleştirir: serinin geçmiş değerlerine (AR), geçmiş şoklarına (MA) ve gerekiyorsa farkına (I) dayanan doğrusal bir model. Box ve Jenkins'in 1970'te sistemleştirdiği bu yaklaşım, elli yıldır zaman serisi tahmininin temel yöntemlerinden biridir ve hem ekonometride hem mühendislikte hem de iş dünyasında yaygın olarak kullanılır.

ARIMA'nın gücü üç yerden gelir. Birincisi, geniş bir dinamik davranış ailesini az sayıda parametreyle temsil eder. İkincisi, olasılık modeli olduğu için tahmin aralıkları, hipotez testleri ve bilgi kriterleri doğal olarak gelir. Üçüncüsü, mevsimsel yapıyı (SARIMA) ve dışsal değişkenleri (ARIMAX, SARIMAX) aynı çerçeveye ekleyebiliriz. Bu sayfa modelin yapısını, tahminlerin ve tahmin aralıklarının nasıl türetildiğini, Box-Jenkins yöntemini ve dışsal değişkenlerin iki farklı ekleniş biçimini anlatıyor.

**Kısaca:** ARIMA serinin geçmiş değerlerini, geçmiş şoklarını ve farkını birleştiren doğrusal bir olasılık modelidir; SARIMA mevsimi, ARIMAX ve SARIMAX dışsal değişkenleri ekler.

## Yapı taşları: gecikme operatörü ve ARMA

**Gecikme operatörü** $B$, bir seriyi bir adım geriye kaydıran işlemdir: $B\,y_t = y_{t-1}$, $B^k y_t = y_{t-k}$. Bu gösterim, uzun denklemleri polinomlar gibi yazıp onlarla cebir yapmamızı sağlar. Fark alma da bir polinomdur: $\Delta y_t = (1 - B)\,y_t$.

**ARMA(p, q) modeli**, bugünkü değeri son $p$ değerin ve son $q$ şokun doğrusal birleşimi olarak yazar:

$$y_t = c+\underbrace{\phi_1y_{t-1}+\dots+\phi_py_{t-p}}_{AR(p)}+\underbrace{\theta_1\varepsilon_{t-1}+\dots+\theta_q\varepsilon_{t-q}}_{MA(q)}+\varepsilon_t$$

**Terimler:**
- $c$: sabit terim. Durağan bir ARMA'da sürecin ortalaması $\mu = c/(1 - \phi_1 - \dots - \phi_p)$'dir.
- $\phi_i$: otoregresif katsayılar; $i$ dönem önceki **değerin** bugüne etkisi.
- $\theta_j$: hareketli ortalama katsayıları; $j$ dönem önceki **şokun** (beklenmedik sapmanın) bugüne etkisi.
- $\varepsilon_t$: bugünkü şok; ortalaması sıfır, varyansı $\sigma^2$ olan beyaz gürültü. Tahmin açısından "bugün öğrendiğimiz yeni bilgi"dir.

Polinom gösterimiyle model kısaca $\phi(B)\,y_t = c + \theta(B)\,\varepsilon_t$ olur; burada $\phi(B) = 1 - \phi_1 B - \dots - \phi_p B^p$ ve $\theta(B) = 1 + \theta_1 B + \dots + \theta_q B^q$'dir.

AR ile MA terimlerinin farkını bir örnekle düşünelim. Bir kafenin günlük müşteri sayısında AR terimi, "dün kalabalıksa bugün de kalabalık olma eğilimi" gibi seviyenin kalıcılığını ifade eder. MA terimi ise "dün beklenmedik bir otobüs grubu geldiyse, onların bir kısmı bugün tekrar uğrar" gibi bir şokun kısa süreli yankısını ifade eder. AR'de etki zincirleme ve geometrik olarak söner; MA'da etki $q$ gün sonra tamamen biter.

### Durağanlık ve tersine çevrilebilirlik

ARMA modelinin iyi tanımlı olması için iki koşul gerekir.

**Durağanlık koşulu**, AR polinomunun bütün köklerinin birim çemberin dışında olmasıdır: $\phi(z) = 0$ denkleminin her $z$ kökü için $|z| > 1$. Bu koşul sağlanınca model bir **MA(∞)** gösterimine sahip olur:

$$y_t = \mu + \sum_{j=0}^{\infty} \psi_j\,\varepsilon_{t-j}, \qquad \psi(B) = \frac{\theta(B)}{\phi(B)}$$

**Terimler:**
- $\psi_j$: **ψ ağırlıkları**; $j$ dönem önceki şokun bugünkü değere etkisi. $\psi_0 = 1$'dir.
- $\psi(B) = \theta(B)/\phi(B)$: iki polinomun bölümü; katsayılar $\psi_j = \theta_j + \sum_{i=1}^{\min(j,p)} \phi_i \psi_{j-i}$ yinelemesiyle bulunur ($j > q$ için $\theta_j = 0$).
- Durağanlıkta $\sum \psi_j^2$ sonludur; yani eski şokların etkisi söner.

**Tersine çevrilebilirlik (invertibility) koşulu**, MA polinomunun bütün köklerinin birim çemberin dışında olmasıdır. Bu sağlanınca model bir **AR(∞)** gösterimine sahiptir ve şoklar geçmiş gözlemlerden geriye doğru hesaplanabilir: $\varepsilon_t = y_t - \pi_1 y_{t-1} - \pi_2 y_{t-2} - \dots$. Bu koşul neden önemlidir? Aynı ACF'yi üreten iki MA(1) modeli vardır: $\theta$ ve $1/\theta$ (örneğin 0,5 ve 2). Yalnızca birinin tersine çevrilebilir olmasını istemek modeli tek anlamlı yapar ve tahminin geçmiş verilerle hesaplanabilmesini sağlar.

**Kısaca:** ARMA bugünkü değeri geçmiş değerlerin ve geçmiş şokların doğrusal birleşimi olarak yazar; AR kökleri birim çemberin dışındaysa model durağandır ve ψ ağırlıklarıyla MA(∞) olarak, MA kökleri dışındaysa tersine çevrilebilir ve AR(∞) olarak yazılabilir.

## ARIMA: fark almayı modele katmak

Durağan olmayan bir seri $d$ kez fark alınınca durağan oluyorsa, fark alınmış seriye bir ARMA modeli kurarız. **ARIMA(p, d, q)** modeli bunu tek denklemde yazar:

$$\phi(B)\,(1 - B)^d\,y_t = c + \theta(B)\,\varepsilon_t$$

- $y_t$: serinin $t$ anındaki değeri; $\varepsilon_t$: o anki rastgele şok (beyaz gürültü); $c$: sabit terim.
- $B$: backshift operatörü, $B\,y_t = y_{t-1}$; $(1 - B)^d$: seriden $d$ kez fark almak ($d = 1$ ise $y_t - y_{t-1}$).
- $\phi(B)$: geçmiş değerlerin (AR) katsayılarını, $\theta(B)$: geçmiş hataların (MA) katsayılarını taşıyan polinomlar.

- **p:** kaç geçmiş değer, **d:** kaç kez fark, **q:** kaç geçmiş hata.

Buradaki "I" harfi **integrated** (bütünleşik) anlamına gelir: fark alınmış seri modellenir, sonra tahminler toplanarak (integre edilerek) orijinal ölçeğe geri döndürülür.

Sabit terimin anlamı $d$'ye göre değişir ve bu sık karıştırılan bir noktadır:

| $d$ | $c \neq 0$ olunca tahminlerin uzun dönem davranışı |
|---|---|
| 0 | Sürecin ortalamasına yaklaşır: $c/(1 - \sum\phi_i)$ |
| 1 | Bir doğru boyunca sürüklenir (eğim $c/(1 - \sum\phi_i)$ civarı): sürüklenmeli rastgele yürüyüşe benzer |
| 2 | Kuadratik bir eğri izler; pratikte nadiren istenir |

Tanıdık birçok model ARIMA'nın özel hâlidir. ARIMA(0,0,0) beyaz gürültüdür; ARIMA(0,1,0) rastgele yürüyüştür ve tahmini naif tahmindir; ARIMA(0,1,0) sabitle sürüklenmeli rastgele yürüyüştür; ARIMA(0,1,1), [SES sayfasında](#smoothing) gösterdiğimiz gibi basit üstel düzeltmeyle aynı tahmini verir; ARIMA(0,2,2) ise Holt'un doğrusal trend yöntemine karşılık gelir.

**Kısaca:** ARIMA, $d$ kez fark alınmış seriye ARMA uygular; sabitin anlamı $d$'ye bağlıdır ve rastgele yürüyüş, SES ve Holt gibi tanıdık yöntemler ARIMA'nın özel hâlleridir.

## Tahmin nasıl yapılır?

ARIMA'da $h$ adım ilerinin tahmini, o ana kadarki bütün bilgiyle **koşullu beklenen değerdir**: $\hat y_{T+h} = E[y_{T+h} \mid y_T, y_{T-1}, \dots]$. Pratikte bu, model denkleminde üç basit kuralla hesaplanır: gelecekteki $y$'ler yerine onların tahminleri konur, gelecekteki şoklar sıfır kabul edilir ($E[\varepsilon_{T+h}] = 0$) ve geçmişteki şoklar yerine modelin artıkları kullanılır.

### Çözümlü örnek: ARMA(1,1)

**ARMA(1,1) örneği:** $c = 1$, $\phi = 0{,}9$, $\theta = 0{,}5$. Bugünkü değer 13, bugünkü tahmin hatası 2: $1+0{,}9\cdot13+0{,}5\cdot2 = 13{,}7$

Bir şehrin günlük su tüketimi (bin m³) için bu modelin geçerli olduğunu düşünelim. Yarın için tahmin 13,7'dir: bugünkü yüksek tüketimin %90'ı kalıcıdır ve bugünkü beklenmedik +2'lik sapmanın yarısı yarına yansır. İki gün sonrası için MA terimi artık devrede değildir, çünkü yarının şokunu bilmiyoruz ve sıfır kabul ediyoruz: $\hat y_{T+2} = 1 + 0{,}9 \cdot 13{,}7 = 13{,}33$. Üç gün sonrası $1 + 0{,}9 \cdot 13{,}33 = 13{,}0$. Tahmin her gün, aradaki farkın %10'unu kapatarak uzun dönem ortalamasına, $1/(1 - 0{,}9) = 10$'a yaklaşır.

### Tahmin aralıkları

Tahmin hatası, ψ ağırlıkları cinsinden açıkça yazılabilir. $y_{T+h}$'nin MA(∞) gösteriminde $T$'den sonraki şoklar henüz bilinmiyor; tahmin hatası tam olarak bu şokların katkısıdır:

$$y_{T+h} - \hat y_{T+h} = \sum_{j=0}^{h-1} \psi_j\,\varepsilon_{T+h-j}, \qquad \text{Var}(y_{T+h} - \hat y_{T+h}) = \sigma^2 \sum_{j=0}^{h-1} \psi_j^2$$

**Terimler:**
- $\varepsilon_{T+1}, \dots, \varepsilon_{T+h}$: tahmin anında henüz gerçekleşmemiş şoklar; belirsizliğin kaynağı bunlardır.
- $\psi_j$: her gelecek şokun $h$. adıma ne kadar taşındığı.
- $\sigma^2 \sum \psi_j^2$: şoklar bağımsız olduğu için varyanslar toplanır.

ARMA(1,1) örneğinde ψ ağırlıkları $\psi_0 = 1$, $\psi_1 = \phi + \theta = 1{,}4$ ve sonrasında $\psi_j = 0{,}9\,\psi_{j-1}$: 1,26; 1,134; … Hata varyansı 1 adımda $\sigma^2$, 2 adımda $(1 + 1{,}96)\sigma^2 = 2{,}96\sigma^2$, 3 adımda $4{,}55\sigma^2$'dir. Durağan modelde bu toplam sonlu bir değere yakınsar ($(1 + 2\phi\theta + \theta^2)/(1 - \phi^2) = 11{,}3$); yani uzak gelecek için aralık sürecin kendi varyansıyla sınırlıdır. Fark alınmış modelde ise ψ ağırlıkları sönmez ve aralık ufukla sınırsız genişler. Simülasyonda bu farkı doğrudan görebilirsin: $d = 0$'da 12 ve 36 ay ileri %95 aralığın yarı genişliği aynıdır (σ = 1 için 2,95), $d = 1$'de 19,4'ten 36,8'e çıkar.

%95 tahmin aralığı $\hat y_{T+h} \pm 1{,}96\,\hat\sigma\sqrt{\sum_{j<h}\psi_j^2}$ olarak hesaplanır. Bu aralık iki şeyi varsayar: modelin doğru olduğunu ve parametrelerin tam bilindiğini. Gerçekte parametreler tahmin edildiği için aralıklar biraz dar kalır; bu etki küçük örneklemde belirgindir.

**Kısaca:** ARIMA tahmini koşullu beklenen değerdir ve gelecek şoklar sıfır alınarak yinelemeyle hesaplanır; tahmin hatasının varyansı ψ ağırlıklarının kareleri toplamıdır, durağan modelde sınırlı kalır, fark alınmış modelde sınırsız büyür.

## Parametre tahmini ve model seçimi

ARIMA parametreleri iki yolla tahmin edilir. **Koşullu en küçük kareler**, ilk birkaç gözlemi başlangıç kabul edip geri kalan dönemlerin bir adım ileri hatalarının karelerini en aza indirir; hızlıdır ama kısa serilerde yanlı olabilir. **Tam en çok olabilirlik** ise bütün gözlemlerin ortak olasılığını hesaplar; bunu verimli yapmanın yolu modeli bir [durum uzayı](#kalman) biçimine yazıp Kalman filtresiyle olabilirliği hesaplamaktır. statsmodels'ın `ARIMA` ve `SARIMAX` sınıfları bu ikinci yolu izler.

Model seçiminde, aynı veriye kurulmuş farklı mertebeli modeller **bilgi kriterleriyle** karşılaştırılır:

$$\text{AIC} = -2\log L + 2k, \qquad \text{AICc} = \text{AIC} + \frac{2k(k+1)}{n - k - 1}, \qquad \text{BIC} = -2\log L + k\log n$$

**Terimler:**
- $\log L$: modelin en çok olabilirlik değerinin logaritması; veriye ne kadar iyi uyduğunu gösterir.
- $k$: tahmin edilen parametre sayısı ($p + q$, sabit ve $\sigma^2$ dahil); karmaşıklık cezası.
- AICc: küçük örneklem düzeltmesi; $n$ büyüdükçe AIC'ye yaklaşır.
- BIC: cezası $\log n$ ile büyüdüğü için AIC'den daha basit modelleri seçer.

Bilgi kriterleri yalnızca **aynı $d$ ile** kurulmuş modelleri karşılaştırabilir; fark almak veriyi değiştirdiği için olabilirlikler farklı serilere aittir. Bu yüzden önce $d$ birim kök testleriyle (KPSS ya da ADF) seçilir, sonra $p$ ve $q$ bilgi kriterleriyle aranır. Hyndman ve Khandakar'ın (2008) `auto.arima` algoritması tam olarak bu sırayı izler: $d$'yi ardışık KPSS testleriyle, mevsimsel farkı bir mevsim gücü testiyle belirler ve $p$, $q$ için adım adım bir arama yapar.

**Kısaca:** parametreler durum uzayı ve Kalman filtresiyle en çok olabilirlikle tahmin edilir; mertebeler aynı $d$ ile kurulmuş modeller arasında AIC, AICc ya da BIC ile seçilir.

## Box-Jenkins yöntemi

Box ve Jenkins'in yöntemi, model kurmayı **belirleme, tahmin ve tanı kontrolü** adımlarından oluşan bir döngü olarak tanımlar. Amaç, veriyi yeterince iyi açıklayan en basit modeli bulmaktır (**tutumluluk ilkesi**, parsimony).

**Box-Jenkins adımları:**

```mermaid
flowchart LR
    A[Grafiği çiz] --> B{Durağan mı?}
    B -- Hayır --> C[Fark al / log]
    C --> B
    B -- Evet --> D[ACF ve PACF ile p, q]
    D --> E[Modeli kur]
    E --> F{Artıklar white noise mu?}
    F -- Hayır --> D
    F -- Evet --> G[Tahmin]
```

- Pratik kurallar: en az 50, tercihen 100 gözlem; $p+q \le 3$ ile başla; adayları AIC ile kıyasla.
- Artıklarda otokorelasyon kalmamalı (Ljung-Box testi).

Tanı kontrolünde artıklardan üç şey beklenir. Birincisi, artıkların [ACF'sinde](#acf-pacf) anlamlı bir çubuk kalmamalı ve Ljung-Box testi beyaz gürültü hipotezini reddetmemelidir; reddederse modelde yakalanmamış bir dinamik var demektir. İkincisi, artıkların varyansı zamanla sabit olmalıdır; değilse log dönüşümü ya da oynaklık modeli gerekir. Üçüncüsü, artıklar yaklaşık normal dağılmalıdır; değilse tahmin aralıkları güvenilmez olur. Bunlara ek olarak bir **fazla uydurma (overfitting)** kontrolü önerilir: seçilen modele bir AR ve bir MA terimi ekleyip yeni katsayıların anlamsız çıktığını ve eski katsayıların değişmediğini görmek, modelin yeterliliğini doğrular.

**Kısaca:** Box-Jenkins yöntemi durağanlaştırma, ACF ve PACF ile belirleme, tahmin ve artık kontrolü adımlarını tutumluluk ilkesiyle döngü hâlinde uygular.

## SARIMA: mevsimsel ARIMA

Mevsimsel serilerde aynı yapıyı mevsim periyodu $m$ kadar geriye bakan gecikmelere de uygularız.

- **SARIMA(p,d,q)(P,D,Q)m:** aynı yapıyı $m$ periyotluk mevsimsel lag'lere de uygular.

Model, mevsimsel olmayan ve mevsimsel polinomların **çarpımı** olarak yazılır:

$$\phi(B)\,\Phi(B^m)\,(1-B)^d\,(1-B^m)^D\,y_t = \theta(B)\,\Theta(B^m)\,\varepsilon_t$$

**Terimler:**
- $\Phi(B^m) = 1 - \Phi_1 B^m - \dots - \Phi_P B^{Pm}$: mevsimsel AR polinomu; bugünü geçen yılın aynı dönemine bağlar.
- $\Theta(B^m) = 1 + \Theta_1 B^m + \dots + \Theta_Q B^{Qm}$: mevsimsel MA polinomu; geçen yılın aynı dönemindeki şokun bugüne yansıması.
- $(1 - B^m)^D$: mevsimsel fark; $D$ genellikle 0 ya da 1'dir.
- Çarpım yapısı: iki polinom çarpıldığı için modelde kendiliğinden **çapraz gecikmeler** oluşur.

En ünlü örnek, Box ve Jenkins'in havayolu yolcu verisine uydurduğu ve bu yüzden **havayolu modeli** denen SARIMA(0,1,1)(0,1,1)₁₂'dir. Polinomları açınca:

$$(1-B)(1-B^{12})\,y_t = (1 + \theta B)(1 + \Theta B^{12})\,\varepsilon_t = \varepsilon_t + \theta\varepsilon_{t-1} + \Theta\varepsilon_{t-12} + \theta\Theta\,\varepsilon_{t-13}$$

- $\theta$: geçen ayın şokunun bugüne etkisi (aylık MA katsayısı); $\Theta$: geçen yılın aynı ayındaki şokun etkisi (mevsimsel MA katsayısı).
- $(1 - B^{12})$: geçen yılın aynı ayıyla fark almak.

Sol taraf, serinin hem bir aylık hem on iki aylık farkının alınmasıdır. Sağ tarafta 1, 12 ve 13. gecikmelerde MA terimleri vardır; 13. gecikmenin katsayısı ayrı bir parametre değil, $\theta\Theta$ çarpımıdır. Yalnızca iki parametreyle on üç gecikmelik bir yapı kurulmuş olur. $\theta = -0{,}4$ ve $\Theta = -0{,}6$ için fark alınmış serinin ACF'si 1. gecikmede $\theta/(1 + \theta^2) = -0{,}345$, 12. gecikmede $\Theta/(1+\Theta^2) = -0{,}441$, 11. ve 13. gecikmelerde $0{,}152$ ve diğer bütün gecikmelerde sıfırdır. ACF'de bu desen, yani 1 ve 12'de negatif, 11 ve 13'te küçük pozitif çubuklar, havayolu modelinin parmak izidir.

**Kısaca:** SARIMA mevsimsel ve mevsimsel olmayan polinomları çarpar; havayolu modeli iki MA parametresiyle 1, 12 ve 13. gecikmeleri kapsar ve 13. gecikmenin katsayısı ikisinin çarpımıdır.

## Dışsal değişkenler: ARIMAX ve SARIMAX

Satışları etkileyen kampanyalar, elektrik tüketimini etkileyen sıcaklık ya da bir hastanenin başvurularını etkileyen grip sezonu gibi bilinen etkenleri modele eklemek için ARIMA genişletilir. Burada iki farklı model vardır ve aralarındaki farkı bilmek, katsayıları doğru yorumlamak için şarttır.

**ARMAX modeli**, dışsal değişkeni doğrudan ARMA denklemine ekler: $y_t = c + \beta x_t + \phi y_{t-1} + \varepsilon_t + \theta\varepsilon_{t-1}$. Bu modelde $\beta$, $x$'in **bu dönemki ek etkisidir**; ama $y_{t-1}$ de modelde olduğu için $x$'teki kalıcı bir artışın etkisi zamanla birikir. Uzun dönem etkisi $\beta / (1 - \phi)$'dir. Yani $\beta = 2$ ve $\phi = 0{,}5$ ise sıcaklıktaki kalıcı bir derecelik artış uzun vadede tüketimi 4 birim artırır.

**ARIMA hatalı regresyon (regression with ARIMA errors)** ise önce sıradan bir regresyon kurar, sonra regresyonun hatasını bir ARIMA süreci olarak modeller:

$$y_t = c + \beta x_t + u_t, \qquad \phi(B)\,(1-B)^d\,u_t = \theta(B)\,\varepsilon_t$$

**Terimler:**
- $\beta$: $x$'teki bir birimlik değişimin $y$ üzerindeki etkisi; sıradan regresyondaki gibi doğrudan yorumlanır.
- $u_t$: regresyonun hatası; otokorelasyonlu olabilir ve ARIMA ile modellenir.
- $\varepsilon_t$: ARIMA'nın beyaz gürültü şoku.

statsmodels'ın `SARIMAX` sınıfı, dışsal değişken verildiğinde varsayılan olarak bu ikinci modeli kurar. Pratik tahmin kaynakları da bu biçimi önerir, çünkü $\beta$'nın anlamı açıktır. ARMAX'ın katsayıları ise $y$'nin kendi gecikmeleriyle birlikte yorumlanmak zorundadır.

Neden sıradan regresyon yetmez? Hatalar otokorelasyonluyken en küçük kareler katsayıyı yansız tahmin edebilir, ama **standart hatayı çok küçük** bulur; çünkü ardışık hataların birbirine benzediğini bilmez ve her gözlemi bağımsız bilgi sayar. Python bölümündeki deneyde elektrik tüketimini sıcaklığa regres ettik; hatalar $\phi = 0{,}8$ olan bir AR(1) süreciydi. Sıradan regresyonun %95 güven aralığı gerçek katsayıyı 200 serinin yalnızca **%53'ünde** kapsadı; ARIMA hatalı regresyonun aralığı **%94'ünde** kapsadı. Bu, [durağanlık](#duraganlik) sayfasındaki sahte regresyonun daha hafif bir biçimidir.

Dışsal değişken kullanmanın pratik bir bedeli vardır: **tahmin yaparken $x$'in gelecekteki değerlerine ihtiyaç duyarız.** Kampanya takvimi önceden bilinir, ama yarının sıcaklığı yalnızca tahmin olarak bilinir. Eğitimde gerçek sıcaklığı kullanıp tahminde sıcaklık tahminini kullanmak, modelin test başarısını gerçekte olacağından iyi gösterir; değerlendirme yaparken eğitimde de o anda bilinebilecek tahmini değerleri kullanmak gerekir.

**Kısaca:** ARMAX'ta dışsal değişkenin katsayısı kısa dönem etkidir ve uzun dönem etkisi $\beta/(1-\phi)$'dir; ARIMA hatalı regresyonda katsayı doğrudan yorumlanır ve standart hatalar otokorelasyona göre düzeltilir; iki modelde de $x$'in gelecekteki değerleri gerekir.

## Sınırlamalar ve nasıl çözülür?

**Doğrusallık varsayımı.** ARIMA şokların etkisinin büyüklüğünden ve yönünden bağımsız olduğunu varsayar. Ekonomide durgunluklar genişlemelerden farklı davranır; böyle asimetriler ARIMA ile yakalanmaz. Çözüm: eşik (threshold) AR modelleri, rejim değiştiren modeller ya da [ML tabanlı yöntemler](#ts-ml).

**Sabit varyans varsayımı.** Finansal getirilerde oynaklık kümelenir: sakin ve fırtınalı dönemler birbirini izler. ARIMA bunu modellemez ve tahmin aralıkları fırtınalı dönemde fazla dar, sakin dönemde fazla geniş olur. Çözüm: ARIMA'nın artıklarına GARCH modeli kurmak ya da log dönüşümü.

**Uzun mevsimler ve birden çok mevsim.** Günlük veride yıllık mevsim ($m = 365$) ya da saatlik veride haftalık mevsim ($m = 168$) SARIMA'yı çok yavaşlatır ve sayısal olarak kararsız yapar. Çözüm: mevsimi Fourier terimleriyle dışsal değişken olarak modelleyip hataya kısa bir ARMA kurmak (dinamik harmonik regresyon), [MSTL](#ts-bilesenler) ile ayrıştırmak ya da [Prophet](#prophet).

**Yapısal kırılmalar ve aykırı değerler.** Tek bir aykırı değer hem parametreleri hem artıkların ACF'sini bozar. Çözüm: bilinen olayları kukla değişkenle modele eklemek (müdahale analizi), artıklarda büyük değerleri bulup aykırı değer kuklası eklemek.

**Mertebe seçiminin belirsizliği.** Farklı mertebeli modeller benzer AIC verebilir ve seçim veriye çok duyarlı olabilir. Çözüm: AIC farkı 2'den küçük modelleri yakın kabul edip tahminlerini karşılaştırmak, gerekirse ortalamalarını almak ve [backtesting](#ts-backtest) ile seçmek.

**Kısaca:** doğrusal olmayan dinamikler için eşik ve rejim modelleri, değişen oynaklık için GARCH, uzun mevsimler için Fourier terimleri, olaylar için müdahale kuklaları, belirsiz mertebeler için model karşılaştırması ve backtesting kullanılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| MA teriminin işareti | Klasik zaman serisi kitapları MA polinomunu $1 - \theta_1 B - \dots$ diye yazar; statsmodels, R'nin `arima` fonksiyonu ve tahmin kitapları $1 + \theta_1 B + \dots$ yazar | Katsayıları karşılaştırırken işaret kuralına bak; aynı model iki kaynakta zıt işaretli $\theta$ ile görünebilir |
| Sabit mi ortalama mı? | Ders kitapları denklemdeki $c$'yi yazar; statsmodels'ın `ARIMA` sınıfı `trend="c"` ile ortalama $\mu$'yü tahmin eder ve buna `const` der | Python deneyinde `const` 10,02 çıktı, yani ortalama; denklemdeki sabit $c = \mu(1-\phi) \approx 1{,}39$'dur |
| Dışsal değişken modeli | Bazı kaynaklar ARIMAX'ı ARMAX denklemi olarak tanımlar; statsmodels SARIMAX ve tahmin kitapları ARIMA hatalı regresyonu kullanır | Katsayıyı yorumlamadan önce hangi modelin kurulduğunu kontrol et |
| $d$'nin seçimi | Box-Jenkins geleneği grafik ve ACF ile karar verir; `auto.arima` KPSS kullanır; birçok eğitim ADF önerir | KPSS ve ADF'yi birlikte oku; şüphede kalırsan iki modeli backtesting ile karşılaştır |
| Elle belirleme mi otomatik arama mı? | Klasik zaman serisi kitapları elle belirleme, EACF ve fazla uydurma kontrolünü vurgular; modern pratik otomatik aramayı öne çıkarır | Otomatik aramayı başlangıç noktası say, sonucu artık kontrolü ve alan bilgisiyle doğrula |

**Kısaca:** kaynaklar MA işaret kuralında, sabitin mi ortalamanın mı tahmin edildiğinde, dışsal değişkenin hangi biçimde eklendiğinde ve $d$'nin hangi testle seçildiğinde ayrışıyor.

## Simülasyon: tahmin yelpazesi

Simülasyon seçtiğin ARIMA modelinden 120 aylık bir geçmiş üretiyor ve gerçek parametrelerle 36 ay ileri tahmin yapıyor. Kırmızı çizgi koşullu beklenen değer, bantlar %80 ve %95 tahmin aralıkları, gri çizgiler aynı modelin üretebileceği 20 olası gelecektir. Alttaki grafik ψ ağırlıklarını, yani bugünkü bir şokun $j$ adım sonraki değere etkisini gösteriyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **$\phi = 0{,}6$, $\theta = 0{,}3$, $d = 0$:** ψ ağırlıkları hızla söner, tahmin birkaç ay içinde sıfıra (sürecin ortalamasına) döner ve %95 aralığın yarı genişliği 12. ayda da 36. ayda da 2,95'te kalır.
- **$d$'yi 1 yap:** ψ ağırlıkları artık sönmez, $(1+\theta)/(1-\phi) = 3{,}25$ değerine yakınsar. Aralığın yarı genişliği 12. ayda 19,4'e, 36. ayda 36,8'e çıkar; belirsizlik ufukla sınırsız büyür.
- **$d = 1$ iken sabit $c$'yi 0,3 yap:** tahmin bir doğru boyunca yukarı sürüklenir. Sabit, fark alınmış modelde bir trend demektir.
- **$d = 2$:** ψ ağırlıkları doğrusal büyür ve 36 ay ileri aralığın yarı genişliği 750'yi geçer. İki kez fark alınmış modellerin uzun vadede neden kullanışsız olduğu açıkça görünür.
- **$\phi = 0{,}9$, $\theta = 0{,}5$, $c = 1$, $d = 0$:** elle çözülen örneğin modeli. Tahmin 10'a yaklaşır ve %95 aralığın yarı genişliği $1{,}96\sqrt{11{,}3} = 6{,}6$'ya oturur.
- **Mevsimsel kısım "(0,1,1)₁₂":** ψ ağırlıklarında 12. adımda belirgin bir sıçrama görünür ve tahmin son yılın desenini tekrarlar. "(1,0,0)₁₂" seçilince yıllık dalga tahminde yıldan yıla söner.
- **Gri yollara bak:** 20 olası gelecekten 19 ya da 20'si 36. ayda %95 aralığının içinde kalır. Kırmızı çizgi düzgündür ama hiçbir gerçek gelecek onun kadar düzgün olmayacaktır.

**Kısaca:** durağan modelde tahmin ortalamaya döner ve aralık sınırlı kalır; fark alınmış modelde ψ ağırlıkları sönmez ve aralık ufukla büyür; mevsimsel fark tahmine geçen yılın desenini taşır.

## Python ile

Dört deney yaptık: elle çözülen ARMA(1,1) tahmin örneğinin ve ψ ağırlıklarının doğrulanması, statsmodels'ın sabit terimi nasıl raporladığının gösterilmesi, Mauna Loa CO₂ serisinde havayolu modelinin ETS ile karşılaştırılması ve otokorelasyonlu hatalarla elektrik tüketimi ile sıcaklık arasındaki ilişkinin sıradan regresyon, ARIMA hatalı regresyon ve ARMAX biçimleriyle tahmin edilmesi.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
import statsmodels.api as sm
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.statespace.sarimax import SARIMAX
from statsmodels.tsa.arima_process import ArmaProcess
from statsmodels.tsa.exponential_smoothing.ets import ETSModel
def fit(model):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        return model.fit()

# 0) Elle çözülen ARMA(1,1) örneği: c=1, φ=0,9, θ=0,5, y_T=13, e_T=2
c, phi, th = 1, 0.9, 0.5
f = [c + phi * 13 + th * 2]
for h in range(2, 4): f.append(c + phi * f[-1])
psi = ArmaProcess([1, -phi], [1, th]).arma2ma(4)
print("0) Tahminler h=1..3:", np.round(f, 3), " uzun dönem ortalaması:", c / (1 - phi))
print("   ψ ağırlıkları:", psi.round(3), " h adım hata varyansı / σ²:", np.round(np.cumsum(psi ** 2)[:3], 3))

# 1) Aynı süreçten 600 gözlem: statsmodels 'const' parametresi sabit c'yi değil ortalamayı verir
rng = np.random.default_rng(11)
y = ArmaProcess([1, -phi], [1, th]).generate_sample(600, distrvs=rng.standard_normal, burnin=200) + c / (1 - phi)
m = fit(ARIMA(y, order=(1, 0, 1), trend="c"))
print("\n1) ARIMA(1,0,1) tahminleri: const =", round(m.params[0], 2), " φ =", round(m.params[1], 3), " θ =", round(m.params[2], 3),
      "  → c = const·(1−φ) =", round(m.params[0] * (1 - m.params[1]), 3))

# 2) CO2: havayolu modeli SARIMA(0,1,1)(0,1,1)12 ile ETS(A,A,A), son 24 ay test
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()["1975":"2001"]
tr, te = co2[:-24], co2[-24:]
sar = fit(SARIMAX(tr, order=(0, 1, 1), seasonal_order=(0, 1, 1, 12)))
pi = sar.get_forecast(24).summary_frame(alpha=0.05)
ets = ETSModel(tr, error="add", trend="add", seasonal="add", seasonal_periods=12).fit(disp=False)
rmse = lambda f: round(float(np.sqrt(np.mean((te.values - np.asarray(f)) ** 2))), 3)
kap = ((te.values >= pi["mean_ci_lower"].values) & (te.values <= pi["mean_ci_upper"].values)).mean()
print("\n2) CO2 havayolu modeli: θ =", round(sar.params["ma.L1"], 3), " Θ =", round(sar.params["ma.S.L12"], 3),
      " AIC =", round(sar.aic, 1))
print("   test RMSE: SARIMA", rmse(pi["mean"]), "  ETS(A,A,A)", rmse(ets.forecast(24)), "  SARIMA %95 aralık kapsaması: %", round(100 * kap))
lb = sm.stats.acorr_ljungbox(sar.resid[13:], lags=[24], model_df=2)
print("   artıklarda Ljung-Box Q(24) p =", round(float(lb.lb_pvalue.iloc[0]), 3))

# 3) ARIMAX: elektrik tüketimi ve sıcaklık, hatalar AR(1)
def veri(n, r):
    temp = 20 + 8 * np.sin(2 * np.pi * np.arange(n) / 365) + r.normal(0, 3, n)
    u = np.zeros(n); e = r.normal(0, 4, n)
    for t in range(1, n): u[t] = 0.8 * u[t - 1] + e[t]
    return temp, 100 + 2.0 * temp + u
ols_kap = arx_kap = 0; R = 200
for _ in range(R):
    temp, load = veri(300, rng)
    o = sm.OLS(load, sm.add_constant(temp)).fit()
    lo, hi = o.conf_int()[1]; ols_kap += lo <= 2 <= hi
    s = fit(SARIMAX(load, exog=temp, order=(1, 0, 0), trend="c"))
    lo, hi = s.conf_int()[1]; arx_kap += lo <= 2 <= hi
temp, load = veri(300, rng)
o = sm.OLS(load, sm.add_constant(temp)).fit(); s = fit(SARIMAX(load, exog=temp, order=(1, 0, 0), trend="c"))
X = sm.add_constant(np.column_stack([temp[1:], temp[:-1], load[:-1]])); a = sm.OLS(load[1:], X).fit()
print("\n3) Sıcaklığın etkisi (gerçek β = 2)")
print("   OLS: β =", round(o.params[1], 3), " SE =", round(o.bse[1], 3), "  ARIMA hatalı regresyon: β =", round(s.params[1], 3), " SE =", round(s.bse[1], 3))
print("   %95 GA'nın gerçek β'yı kapsama oranı (200 seri): OLS %", round(100 * ols_kap / R), "  ARIMA hatalı regresyon %", round(100 * arx_kap / R))
print("   ARMAX biçimi: x_t katsayısı =", round(a.params[1], 3), " x_{t-1} katsayısı =", round(a.params[2], 3), " y_{t-1} katsayısı =", round(a.params[3], 3),
      " uzun dönem etki =", round((a.params[1] + a.params[2]) / (1 - a.params[3]), 3))
```

Çıktı:

```
0) Tahminler h=1..3: [13.7   13.33  12.997]  uzun dönem ortalaması: 10.000000000000002
   ψ ağırlıkları: [1.    1.4   1.26  1.134]  h adım hata varyansı / σ²: [1.    2.96  4.548]

1) ARIMA(1,0,1) tahminleri: const = 10.02  φ = 0.861  θ = 0.532   → c = const·(1−φ) = 1.388

2) CO2 havayolu modeli: θ = -0.379  Θ = -0.863  AIC = 108.5
   test RMSE: SARIMA 0.438   ETS(A,A,A) 0.4   SARIMA %95 aralık kapsaması: % 100
   artıklarda Ljung-Box Q(24) p = 0.794

3) Sıcaklığın etkisi (gerçek β = 2)
   OLS: β = 2.246  SE = 0.052   ARIMA hatalı regresyon: β = 2.049  SE = 0.064
   %95 GA'nın gerçek β'yı kapsama oranı (200 seri): OLS % 53   ARIMA hatalı regresyon % 94
   ARMAX biçimi: x_t katsayısı = 2.038  x_{t-1} katsayısı = -1.352  y_{t-1} katsayısı = 0.701  uzun dönem etki = 2.292
```

Sonuçlardan çıkanlar:

- **Elle çözülen örnek:** tahminler 13,7; 13,33; 13,0 ve uzun dönem ortalaması 10. ψ ağırlıkları 1; 1,4; 1,26; 1,134 ve hata varyansı 1, 2 ve 3 adımda $\sigma^2$'nin 1; 2,96 ve 4,55 katı. Elle bulunan değerlerle aynı.
- **Sabit ile ortalama:** aynı süreçten üretilen 600 gözleme ARIMA(1,0,1) kurunca statsmodels `const = 10,02` raporluyor. Bu sürecin ortalamasıdır; denklemdeki sabit $c = 10{,}02 \cdot (1 - 0{,}861) = 1{,}39$'dur (gerçek değer 1; fark $\phi$'nin tahmin hatasından geliyor).
- **CO₂ havayolu modeli:** $\theta = -0{,}38$, $\Theta = -0{,}86$. Test hatası 0,44 ppm, ETS(A,A,A)'nın 0,40 ppm'ine çok yakın; %95 aralık 24 ayın hepsini kapsıyor ve artıklar Ljung-Box testini geçiyor ($p = 0{,}79$). İki farklı model ailesi aynı seride neredeyse aynı başarıyı veriyor.
- **ARIMA hatalı regresyon:** sıradan regresyonun katsayısı 2,25, ARIMA hatalı regresyonunki 2,05 (gerçek değer 2). Asıl fark standart hatada: 200 seride sıradan regresyonun %95 güven aralığı gerçek değeri yalnızca %53 oranında kapsıyor, ARIMA hatalı regresyonunki %94. Sıradan regresyonun standart hatası, hataların otokorelasyonunu bilmediği için gerçek belirsizliğin yarısından azını gösteriyor.
- **ARMAX biçimi:** aynı veride dışsal değişkenin bugünkü ve dünkü değeri ile tüketimin dünkü değerini regresör yapınca katsayılar 2,04; −1,35 ve 0,70 çıkıyor. Tek başına 2,04 "sıcaklığın etkisi" değildir; uzun dönem etkisi $(2{,}04 - 1{,}35)/(1 - 0{,}70) = 2{,}29$'dur ve gerçek değere (2) yakındır. ARMAX'ta katsayılar bir arada yorumlanmalıdır.

**Kısaca:** elle hesaplar kütüphaneyle uyuşuyor; statsmodels sabit yerine ortalamayı raporluyor; CO₂'de havayolu modeli ETS kadar iyi; otokorelasyonlu hatalarda sıradan regresyonun güven aralıkları yanıltıcı, ARIMA hatalı regresyon doğru kapsama veriyor ve ARMAX katsayıları birlikte yorumlanmalı.

## Sık görülen sorunlar ve nasıl çözülür?

**Model yakınsamıyor ya da katsayılar sınırda çıkıyor.** AR katsayısı 1'e, MA katsayısı −1'e yakınsa seri muhtemelen yanlış fark alınmıştır: AR ≈ 1 eksik farkı, MA ≈ −1 fazla farkı gösterir. Çözüm: $d$'yi bir artır ya da azalt ve modeli yeniden kur.

**AR ve MA katsayıları birbirini götürüyor.** ARMA(1,1)'de $\phi \approx -\theta$ çıkarsa polinomlar ortak bir köke sahiptir ve model aslında beyaz gürültüdür; katsayıların standart hataları da çok büyük çıkar. Çözüm: daha basit bir model kur; bu durum **parametre fazlalığının** (overparameterization) tipik işaretidir.

**Uzun mevsimli SARIMA çok yavaş.** $m = 52$ ya da $m = 168$ gibi periyotlarda durum vektörü çok büyür. Çözüm: mevsimi birkaç çift Fourier terimiyle dışsal değişken olarak ekle ve hataya kısa bir ARIMA kur.

**Tahminler kısa sürede düz bir çizgiye dönüyor.** Durağan bir ARMA'da bu doğaldır: uzak geleceğin en iyi tahmini ortalamadır. Çözüm: trend gerçekten varsa $d = 1$ ve sabitle ya da trend değişkeniyle modelle; yoksa bu sonucu kabul et, modeli daha karmaşık yapmak uzak tahmini iyileştirmez.

**Dışsal değişkenli modelin testte başarısı gerçeğe göre fazla iyi.** Değerlendirmede $x$'in gerçek gelecek değerleri kullanılmış olabilir. Çözüm: değerlendirmede o anda bilinebilecek değerleri (örneğin hava durumu tahminlerini) kullan ya da $x$'i de bir modelle tahmin edip zincir hâlinde değerlendir.

**statsmodels'ta çok sayıda uyarı çıkıyor.** "Non-stationary starting parameters" ve yakınsama uyarıları başlangıç değerlerinin kötü olduğunu gösterebilir. Çözüm: sonucu kontrol et (`mle_retvals`), farklı başlangıç değerleri ya da `method="innovations_mle"` dene; uyarılar sürüyorsa model fazla karmaşıktır.

**Kısaca:** sınır katsayılarda farkı düzelt, birbirini götüren katsayılarda modeli basitleştir, uzun mevsimde Fourier terimleri kullan, düz tahmini durağan modelin doğası olarak kabul et ve dışsal değişkenle değerlendirmede gerçek gelecek değerlerini kullanma.

## Kendini sına

<details><summary>1. AR(1) modelinde $c = 4$, $\phi = 0{,}6$ ve son gözlem 15. Bir ve iki adım ileri tahmin nedir? Uzun dönem tahmini nedir?</summary>

$\hat y_{T+1} = 4 + 0{,}6 \cdot 15 = 13$, $\hat y_{T+2} = 4 + 0{,}6 \cdot 13 = 11{,}8$. Uzun dönem tahmini ortalamadır: $4 / 0{,}4 = 10$.
</details>

<details><summary>2. MA(1) modelinde $\theta = 0{,}5$, sabit 20, son artık 4. Bir, iki ve üç adım ileri tahmin nedir?</summary>

$\hat y_{T+1} = 20 + 0{,}5 \cdot 4 = 22$. İki ve üç adım için gelecek şoklar bilinmediğinden sıfır alınır ve tahmin ortalamaya, 20'ye döner. MA($q$) modelinin tahminleri $q$ adımdan sonra ortalamaya eşittir.
</details>

<details><summary>3. ARMA(1,1)'de $\phi = 0{,}5$, $\theta = 0{,}3$. İlk dört ψ ağırlığı nedir? 3 adım ileri hata varyansı $\sigma^2$'nin kaç katıdır?</summary>

$\psi_0 = 1$, $\psi_1 = 0{,}5 + 0{,}3 = 0{,}8$, $\psi_2 = 0{,}4$, $\psi_3 = 0{,}2$. 3 adım ileri hata varyansı $(1 + 0{,}64 + 0{,}16)\sigma^2 = 1{,}8\sigma^2$'dir.
</details>

<details><summary>4. Rastgele yürüyüşte (ARIMA(0,1,0)) 1, 4 ve 9 adım ileri %95 tahmin aralığının yarı genişliği nedir ($\sigma = 2$)?</summary>

Bütün ψ ağırlıkları 1'dir; $h$ adım ileri varyans $h\sigma^2$'dir. Yarı genişlikler $1{,}96 \cdot 2 \cdot \sqrt h$: 3,92; 7,84; 11,76. Belirsizlik $\sqrt h$ ile büyür.
</details>

<details><summary>5. SARIMA(0,0,1)(0,0,1)₁₂ modelinde $\theta = 0{,}4$, $\Theta = 0{,}5$. Hangi gecikmelerde sıfırdan farklı MA terimi vardır ve katsayıları nedir?</summary>

$(1 + 0{,}4B)(1 + 0{,}5B^{12}) = 1 + 0{,}4B + 0{,}5B^{12} + 0{,}2B^{13}$. 1, 12 ve 13. gecikmelerde terim vardır; 13. gecikmenin katsayısı $0{,}4 \cdot 0{,}5 = 0{,}2$'dir.
</details>

<details><summary>6. ARMAX modelinde $y_t = 10 + 3x_t + 0{,}4y_{t-1} + \varepsilon_t$. $x$ kalıcı olarak 1 birim artarsa $y$ uzun vadede kaç birim artar?</summary>

Uzun dönem etkisi $3/(1 - 0{,}4) = 5$ birimdir. İlk dönemde 3 birim, sonra her dönem bir öncekinin %40'ı kadar ek artış gelir: 3 + 1,2 + 0,48 + … = 5.
</details>

<details><summary>7. ARIMA(2,1,1) ile ARIMA(1,0,1) modellerinin AIC değerleri karşılaştırılabilir mi? Neden?</summary>

Hayır. Biri farkı alınmış seriye, diğeri orijinal seriye kurulmuştur; olabilirlikler farklı verilere aittir. Önce $d$ birim kök testleriyle seçilir, sonra aynı $d$'ye sahip modeller AIC ile karşılaştırılır. Farklı $d$'ler arasında seçim için backtesting kullanılır.
</details>

## Neden bu konu?

Olasılık "event"lerle konuşur: "zar çift gelir", "müşteri ayrılır". Ama veriyle çalışırken elimizde hep **sayılar** vardır: kaç ürün satıldı, kaç dakika beklendi, ne kadar kazanıldı. **Random variable** bu iki dünyayı birleştiren köprüdür: her sonuca bir sayı atar. Böylece "ortalama ne olur?", "ne kadar dalgalanır?", "100 kez tekrarlarsam toplam ne olur?" gibi soruları hesaplayabiliriz.

> **Gerçek hayatta:** Bir sigorta şirketi "bir müşteri ne zaman kaza yapar?" diye sormaz; "bir müşterinin bu yıl yaratacağı hasar tutarı" diye bir random variable tanımlar ve onun ortalamasına (beklenen hasar) göre prim belirler. Bir kargo şirketi "teslimat süresi" random variable'ının dağılımına bakarak "%95 ihtimalle 3 günde" sözü verir.

## Random variable: sonuçtan sayıya bir eşleme

Adı yanıltıcıdır: random variable ne "random"dır ne de bir "variable". Aslında bir **fonksiyondur**: sample space'teki her sonucu bir sayıya götürür.

$$X: \Omega \to \mathbb{R}$$

- $X$: random variable; $\Omega$: sample space, yani olası bütün sonuçların kümesi; $\mathbb{R}$: gerçek sayılar.
- Ok, "her sonuca bir sayı karşılık gelir" demektir.

Örnek: iki zar atılıyor. Sample space 36 sonuçtan oluşur: (1,1), (1,2), …, (6,6). Bunun üzerine farklı random variable'lar tanımlayabiliriz:

| Random variable | (2,5) sonucu için değeri | Alabileceği değerler |
|---|---|---|
| $X$ = iki zarın toplamı | 7 | 2, 3, …, 12 |
| $Y$ = büyük olan zar | 5 | 1, …, 6 |
| $Z$ = 6 sayısı kaç kez geldi | 0 | 0, 1, 2 |

Aynı deney, üç farklı soru, üç farklı sayı. Machine learning'de de böyledir: bir müşteri (sonuç) için "yaş", "sepet tutarı", "churn etti mi (0/1)" ayrı ayrı random variable'lardır. Bir dataset'in her **feature**'ı, bir random variable'ın gözlenmiş değerleridir.

Gösterim kuralı: büyük harf ($X$) random variable'ın kendisi, küçük harf ($x$) aldığı belirli bir değerdir. $P(X = 7)$, "toplamın 7 gelme olasılığı" demektir.

### Discrete ve continuous

- **Discrete random variable:** sayılabilir değerler alır (0, 1, 2, …). Zar toplamı, bir günde gelen sipariş sayısı, tıklama (0/1).
- **Continuous random variable:** bir aralıktaki her değeri alabilir. Boy, bekleme süresi, sıcaklık, fiyat.

Bu ayrım önemlidir, çünkü olasılığı nasıl tarif ettiğimizi değiştirir.

## PMF: discrete için "her değerin olasılığı"

**Probability mass function (PMF)** her değere bir olasılık verir:

$$p(x) = P(X = x), \qquad p(x) \ge 0, \qquad \sum_x p(x) = 1$$

- $X$: random variable'ın kendisi (büyük harf); $x$: alabileceği belirli bir değer (küçük harf).
- $p(x)$: $X$'in tam olarak $x$ olma olasılığı; $\sum_x$: bütün olası değerler üzerinden toplam.

İki zarın toplamı için 36 sonucu sayarız: 7 toplamını veren 6 sonuç vardır ((1,6), (2,5), …, (6,1)), dolayısıyla $p(7) = 6/36$. 2 toplamını veren tek sonuç (1,1) vardır: $p(2) = 1/36$.

> **Gerçek hayatta:** Bir pizza dükkanının "bir siparişte kaç pizza var" dağılımı bir PMF'dir: 1 pizza %55, 2 pizza %30, 3 pizza %10, 4+ pizza %5. Dükkan sahibi hamur stoğunu bu tabloya göre planlar.

**Normalization kuralıyla bir sabiti bulmak.** Bütün olasılıkların toplamı 1 olmak zorunda olduğundan, "bir sabit çarpanına kadar" verilen bir PMF o sabiti belirler.
- $x = 1, 2, 3, 4$ için $p(x) = c \cdot x$: $c(1 + 2 + 3 + 4) = 1 \Rightarrow c = 1/10$. O zaman $P(X \ge 3) = (3 + 4)/10 = 0,7$.
- $k = 1, 2, \dots$ için $p(k) = c\,(1/2)^k$: $c \sum_k (1/2)^k = c \times 1 = 1 \Rightarrow c = 1$.

Pratikte bir sağlık kontrolü: modelindeki olasılıkların toplamı 0,9 ya da 1,1 çıkıyorsa model bozuktur (eksik bir kategori, çift sayım, softmax'ta bir bug).

**PMF'in tahmini olarak relative frequency.** Gerçek veride PMF'i bilmeyiz; sayarak tahmin ederiz. Bir zarı 1.000 kez at ve 171 kez altı gör: $\hat p(6) = 171/1000 = 0,171$. Deneme sayısı arttıkça relative frequency'ler gerçek olasılıklara yaklaşır (law of large numbers). Discrete bir sütunun histogramı tam olarak tahmini bir PMF'tir.

## PDF: continuous için "yoğunluk"

Continuous bir değişkende **tek bir noktanın olasılığı sıfırdır**. Birinin boyunun *tam olarak* 170,000000… cm olma olasılığı 0'dır. Bu yüzden olasılığı sadece **aralıklar** için konuşuruz ve bir **probability density function (PDF)** kullanırız:

$$P(a < X \le b) = \int_a^b f(x)\,dx, \qquad f(x) \ge 0, \qquad \int_{-\infty}^{\infty} f(x)\,dx = 1$$

- $f(x)$: probability density function (PDF), eğrinin $x$'teki yüksekliği.
- $a, b$: aralığın iki ucu; $\int_a^b f(x)\,dx$: eğrinin $a$ ile $b$ arasındaki alanı.

Olasılık, eğrinin altındaki **alandır**. PDF'nin yüksekliği bir olasılık değil, bir **yoğunluktur**: "bu bölgede birim genişlik başına ne kadar olasılık var". Bu yüzden 1'den büyük olabilir. Örneğin 0 ile 0,5 arasında uniform bir değişkenin yoğunluğu her yerde 2'dir; alan yine $0{,}5 \times 2 = 1$ eder.

> **Gerçek hayatta:** Bir haritadaki nüfus yoğunluğunu düşün. "Bu noktada kaç kişi yaşıyor?" sorusunun cevabı 0'dır, bir noktada kimse yaşamaz. Ama "bu ilçede kaç kişi yaşıyor?" sorusunun cevabı yoğunluk çarpı alandır. PDF de olasılığın yoğunluk haritasıdır.

## CDF: "en fazla x olma olasılığı"

**Cumulative distribution function (CDF)** hem discrete hem continuous için aynı şekilde tanımlanır ve bu yüzden en evrensel araçtır:

$$F(x) = P(X \le x)$$

Özellikleri:

- 0'dan başlar, 1'e çıkar ve **hiç azalmaz**.
- Discrete değişkende **basamak basamak** yükselir: her değerde, o değerin olasılığı kadar zıplar.
- Continuous değişkende **pürüzsüz** yükselir. Eğimi PDF'dir: $f(x) = F'(x)$.
- Herhangi bir aralığın olasılığı iki yüksekliğin farkıdır: $P(a < X \le b) = F(b) - F(a)$.

Aşağıda bir random variable seç ve a, b kaydırıcılarıyla bir aralık belirle. Üstte aynı olasılığı alan (ya da çubuk toplamı), altta iki yüksekliğin farkı olarak gör.

<!-- sim:pmfcdf -->

Simülasyonda dene:

- **İki zarın toplamı**'nda a'yı ve b'yi oynat. Pembe çubukların toplamı, alttaki pembe dikey çizginin boyuna eşittir.
- **Bekleme süresi**'ne geç. Median (6,93 dk) ortalamadan (10 dk) küçük. Neden? Aşağıda açıklıyoruz.
- **Boy**'da a ve b'yi ortalamanın bir SD altına ve üstüne (162 ve 178) getir: yaklaşık 0,68 göreceksin.

**Her CDF'in sahip olduğu özellikler** (ve bir fonksiyonun CDF olup olamayacağını kontrol etmek için):
1. **Azalmayan**dır: $x_1 < x_2 \Rightarrow F(x_1) \le F(x_2)$.
2. $x \to -\infty$ iken $F(x) \to 0$ ve $x \to +\infty$ iken $F(x) \to 1$.
3. Sağdan süreklidir; discrete bir değişkende yükseklikleri PMF değerleri olan **sıçramalarla** artar: $p(x) = F(x) - F(x^-)$.
4. Continuous bir değişkende PDF onun türevidir: $f(x) = F'(x)$ ve $P(a < X \le b) = F(b) - F(a)$.

### Quantile: CDF'yi tersinden okumak

CDF'ye "x değerinde olasılık kaç?" diye sorarız. Tersine "olasılığın %90'ı hangi değerin altında kalıyor?" diye de sorabiliriz. Cevap **quantile**'dır: $F^{-1}(0{,}9)$. Median $F^{-1}(0{,}5)$'tir. Kargo şirketinin "%95 ihtimalle 3 günde teslim" sözü, teslimat süresinin 0,95 quantile'ıdır.

## Expected value: uzun vadede ortalama

**Expected value** (beklenen değer, $E[X]$ ya da $\mu$), deney çok kez tekrarlandığında sonuçların ortalamasıdır. Her değer, olasılığıyla ağırlıklandırılır:

$$E[X] = \sum_x x \cdot p(x) \quad \text{(discrete)}, \qquad E[X] = \int x\, f(x)\,dx \quad \text{(continuous)}$$

Bir zar için: $E[X] = (1+2+3+4+5+6)/6 = 3{,}5$. Zar hiçbir zaman 3,5 gelmez. Expected value "en olası değer" değil, **denge noktasıdır**: PMF çubuklarını bir tahterevalli üstüne koysan, 3,5'te dengede durur.

### Worked example: panayır oyunu

Bir panayırda oyun şöyle: 4 TL ödüyorsun, bir zar atıyorsun ve zar kaç gelirse o kadar TL kazanıyorsun. Oynamaya değer mi?

Kazancın $G = X - 4$, burada $X$ zarın değeri.

| Zar ($x$) | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Kazanç ($x-4$) | −3 | −2 | −1 | 0 | +1 | +2 |
| Olasılık | 1/6 | 1/6 | 1/6 | 1/6 | 1/6 | 1/6 |

$$E[G] = \frac{-3-2-1+0+1+2}{6} = -0{,}5 \text{ TL}$$

Her oyunda ortalama 50 kuruş kaybedersin. Tek oyunda kazanabilirsin (zar 5 ya da 6 gelirse), ama 1000 oyunda yaklaşık 500 TL kaybedersin. Kumarhanelerin iş modeli budur: tek tek oyunlar rastgele, toplam ise neredeyse kesin.

### Expected cost: karar vermek için

Expected value, belirsizlik altında karar vermenin temel aracıdır.

> **Gerçek hayatta:** Telefonun için yıllık 300 TL'lik bir "ekran garantisi" teklif ediliyor. Bir yılda ekranı kırma olasılığın 0,10 ve tamir 2.000 TL. Garantisiz beklenen maliyet: $0{,}10 \times 2000 + 0{,}90 \times 0 = 200$ TL. Garanti 300 TL. Ortalamada garanti almamak 100 TL daha ucuz. (Ama 2.000 TL'lik ani bir harcamayı kaldıramıyorsan, garanti bir "risk azaltma" ürünü olarak yine mantıklı olabilir: bu da varyansın konusu.)

Machine learning'de aynı mantık her yerdedir:

- **Classification threshold seçimi:** false negative'in maliyeti 500 TL, false positive'in maliyeti 20 TL ise, modelin olasılığını 0,5 eşiğiyle değil, beklenen maliyeti en küçük yapan eşikle kullanırsın. Pozitif tahmin et, eğer $p \cdot 500 > (1-p) \cdot 20$, yani $p > 20/520 \approx 0{,}038$.
- **Loss fonksiyonları:** bir modeli eğitirken minimize ettiğimiz şey, aslında beklenen loss'tur: $E[\text{loss}]$. Training set'teki ortalama loss bunun bir tahminidir.
- **Reinforcement learning:** bir ajanın amacı beklenen toplam ödülü maksimize etmektir.

## Variance ve standard deviation: ne kadar dalgalanır?

İki yatırım düşün. Birincisi her yıl kesin %5 getiriyor. İkincisi %50 ihtimalle +%30, %50 ihtimalle −%20 getiriyor. İkisinin de beklenen getirisi %5'tir. Ama ikincisi çok daha "sarsıntılı". Bu farkı **variance** ölçer:

$$\operatorname{Var}(X) = E\big[(X - \mu)^2\big] = E[X^2] - (E[X])^2, \qquad \operatorname{SD}(X) = \sqrt{\operatorname{Var}(X)}$$

- $E[\cdot]$: beklenen değer (uzun vadeli ortalama); $\mu = E[X]$: $X$'in ortalaması.
- $(X - \mu)^2$: bir sonucun ortalamadan uzaklığının karesi; $\operatorname{SD}$: standard deviation.

Variance, ortalamadan uzaklıkların karelerinin ortalamasıdır. Birimi karedir (TL²), bu yüzden yorumlamak için karekökünü, yani **standard deviation**'ı kullanırız. SD, değişkenle aynı birimdedir.

Bir zar için: $E[X^2] = (1+4+9+16+25+36)/6 = 91/6$, dolayısıyla $\operatorname{Var}(X) = 91/6 - 3{,}5^2 = 35/12 \approx 2{,}92$ ve $\operatorname{SD} \approx 1{,}71$.

## Expectation ve variance kuralları

Bu kurallar, hesapları her seferinde baştan yapmaktan kurtarır.

| Kural | Formül | Sezgi |
|---|---|---|
| Ölçekleme ve kaydırma | $E[aX + b] = aE[X] + b$ | TL'yi dolara çevirirsen ortalama da çevrilir |
| | $\operatorname{Var}(aX + b) = a^2 \operatorname{Var}(X)$ | Herkese 10 TL eklemek dağınıklığı değiştirmez; her şeyi 2'yle çarpmak SD'yi 2, variance'ı 4 katına çıkarır |
| Toplamın ortalaması | $E[X + Y] = E[X] + E[Y]$ | **Her zaman** geçerli, bağımsızlık gerekmez |
| Toplamın variance'ı | $\operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y)$ | **Sadece** bağımsızsa (ya da correlation 0 ise) |
| Genel hali | $\operatorname{Var}(X+Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) + 2\operatorname{Cov}(X,Y)$ | Birlikte artıp azalan değişkenler toplamın dalgalanmasını büyütür |

Kontrol edelim: iki zarın toplamı için $E = 3{,}5 + 3{,}5 = 7$ ve zarlar bağımsız olduğu için $\operatorname{Var} = 35/12 + 35/12 = 35/6 \approx 5{,}83$. Simülasyonda "İki zarın toplamı" seçince SD olarak $\sqrt{5{,}83} \approx 2{,}42$ görürsün.

### Worked example: panayır oyununu 100 kez oynamak

Tek oyunun kazancı $G = X - 4$. Kurallara göre $E[G] = 3{,}5 - 4 = -0{,}5$ ve $\operatorname{Var}(G) = \operatorname{Var}(X) = 2{,}92$ (4 TL çıkarmak dağınıklığı değiştirmez).

100 bağımsız oyunun toplamı $T$:

- $E[T] = 100 \times (-0{,}5) = -50$ TL
- $\operatorname{Var}(T) = 100 \times 2{,}92 = 292$, dolayısıyla $\operatorname{SD}(T) = \sqrt{292} \approx 17{,}1$ TL

Dikkat: ortalama kayıp 100 katına çıkarken SD sadece $\sqrt{100} = 10$ katına çıktı. Oyun sayısı arttıkça "şans" toplamda gittikçe önemsizleşir, ortalama baskın gelir. Bu, **diversification**'ın (portföy çeşitlendirme), ensemble modellerin ve büyük sample'ların işe yaramasının arkasındaki temel matematiktir. (Law of large numbers ve central limit theorem ileride bunu ayrıntılandıracak.)

> **Gerçek hayatta:** Bir bankanın tek bir kredi müşterisinin batıp batmayacağı çok belirsizdir. Ama birbirinden bağımsız 100.000 müşterinin toplam kaybı şaşırtıcı derecede tahmin edilebilirdir. Banka bu yüzden "tek müşteri"yi değil, portföyü yönetir. 2008 krizinde ise müşteriler bağımsız değildi (hepsi aynı ev fiyatlarına bağlıydı): covariance terimi patladı ve "tahmin edilebilir" toplam bir anda öngörülemez oldu.

## Median ve mean: hangisi "tipik" değer?

**Median**, dağılımı ikiye bölen değerdir: $F(m) = 0{,}5$. Simetrik dağılımlarda (zar, boy) median ve mean aynıdır. **Skewed** (çarpık) dağılımlarda ayrılırlar.

Simülasyondaki otobüs bekleme süresi bir **exponential** dağılımdır, ortalama 10 dk. Median ise $10 \ln 2 \approx 6{,}93$ dk. Yani yolcuların yarısı 7 dakikadan az bekler, ama ara sıra yaşanan 30-40 dakikalık bekleyişler ortalamayı 10'a çeker.

> **Gerçek hayatta:** Bir ülkedeki ortalama gelir, median gelirden neredeyse her zaman yüksektir: birkaç çok zengin kişi ortalamayı yukarı çeker ama median'ı yerinden oynatamaz. "Ortalama maaş 50.000 TL" haberi, çoğu çalışanın 50.000 TL'den az kazandığı anlamına gelebilir. Bu yüzden gelir, ev fiyatı, bekleme süresi gibi sağa çarpık değişkenlerde median'a bakılır.

Hangisini ne zaman kullanmalı?

- **Mean:** toplamlar önemliyse (bütçe, toplam maliyet, 100 oyunun toplam kaybı). Mean × sayı = toplam.
- **Median:** "tipik bir birey"i anlatmak istiyorsan ve uç değerler varsa.
- Loss fonksiyonu bağlantısı: squared error'ı (MSE) minimize eden tek sayı **mean**'dir, absolute error'ı (MAE) minimize eden tek sayı **median**'dır. Regression'da MSE ile MAE arasında seçim yapmak, aslında mean ile median arasında seçim yapmaktır.

## Mixed distribution: hem nokta hem eğri

Bazı değişkenler ne tam discrete ne tam continuous'tur.

> **Gerçek hayatta:** Bir sigorta poliçesinin yıllık hasar tutarı: müşterilerin %90'ı hiç hasar bildirmez (tam olarak 0 TL, bir **nokta**), geri kalan %10'un hasarı ise ortalaması 20.000 TL olan sürekli bir dağılımdan gelir (bir **eğri**). Aynı şey günlük yağış miktarı (çoğu gün tam 0 mm), bir e-ticaret müşterisinin aylık harcaması (çoğu ay 0 TL) için de geçerlidir.

Böyle bir değişkenin CDF'si 0'da bir **basamak** yapar (0,90'a zıplar), sonra pürüzsüzce 1'e yükselir. Beklenen değeri parçaların ağırlıklı toplamıdır:

$$E[\text{hasar}] = 0{,}90 \times 0 + 0{,}10 \times 20\,000 = 2\,000 \text{ TL}$$

Sigortacı en az 2.000 TL prim (artı masraf ve kâr) istemelidir. Bu tür veriler için ML'de **zero-inflated** ya da **hurdle** modelleri kullanılır: önce "0 mı, değil mi?" sorusunu bir classifier, sonra "0 değilse ne kadar?" sorusunu bir regression modeli cevaplar. Tweedie loss (LightGBM ve XGBoost'ta var) bunu tek modelde yapar.

**Dirac delta** $\delta(x)$ ile (0'da alanı 1 olan sonsuz ince bir sivri uç), discrete ve mixed değişkenler tek bir "yoğunluk" ile yazılabilir: $f(x) = 0,90\,\delta(x) + 0,10\,g(x)$; burada $g$ hasar tutarının yoğunluğudur. Sivri uç %90'lık nokta kütlesini, eğri geri kalanı taşır. Bir CDF'ten bu forma dönmek için: sıçramaları bul (delta uçlarına dönüşürler) ve düzgün kısımların türevini al.

## Bir random variable'ın fonksiyonu: Y = g(X)'in dağılımı

Değişkenleri sık sık dönüştürürüz: Celsius'tan Fahrenheit'a, fiyattan log-fiyata, hatadan kare hataya, birkaç sunucudan **en hızlısının** yanıt süresi. X rastgeleyse $Y = g(X)$ de rastgeledir. Dağılımını nasıl buluruz?

**Sadece expectation (dağılım gerekmez):** $E[g(X)] = \sum_x g(x)\,p(x)$ ya da $\int g(x) f(x)\,dx$. Örnek: X, 0,2, 0,3, 0,3, 0,2 olasılıklarla −1, 0, 1, 2 değerlerini alıyor. $Y = X^2 - 1$ için: $E[Y] = 0,2(0) + 0,3(-1) + 0,3(0) + 0,2(3) = 0,3$. Genel olarak $E[X^2] \ne (E[X])^2$ olduğuna dikkat et.

**Linear dönüşümler:** $Y = aX + b$, $E[Y] = aE[X] + b$ ve $\operatorname{SD}(Y) = |a|\operatorname{SD}(X)$ verir; **şekil** aynı kalır (normal, normal kalır). °F = 1,8 × °C + 32: mean'i 20 °C ve SD'si 5 olan bir değişken mean'i 68 °F ve SD'si 9 olan bir değişkene dönüşür.

**CDF yöntemi (her g için):** $F_Y(y) = P(g(X) \le y)$ yaz, event'i X cinsinden yeniden yaz, X'in CDF'ini kullan, PDF gerekiyorsa türev al.

**Çözümlü örnek.** $X \sim \text{Uniform}(0, 1)$ ve $Y = X^2$.
$0 \le y \le 1$ için $F_Y(y) = P(X^2 \le y) = P(X \le \sqrt y) = \sqrt y$, yani $f_Y(y) = \dfrac{1}{2\sqrt y}$. Kare almak değerleri 0'ın yakınına yığar: $P(Y \le 0,25) = 0,5$. "Uniform" bir girdi uniform bir çıktı vermez.

**Minimum ve maximum: en hızlı ve en yavaş sunucu.** Üç sunucu bağımsız yanıt veriyor; her birinin yanıt süresi mean'i 300 ms olan bir exponential.
- **En hızlı** yanıt: $P(\min > t) = P(X_1 > t)^3 = e^{-3t/300}$: yine exponential, mean'i **100 ms**. Üç sunucuya sorup ilk cevabı almak ortalama beklemeyi 3'e böler.
- **En yavaş** yanıt (üçüne de ihtiyacın var, ör. 3 microservice'ten oluşan bir sayfa): $P(\max \le t) = P(X \le t)^3$. t = 600 ms için: tek bir servis $1 - e^{-2} = 0,865$ olasılıkla bitmiş olur, ama üçü birden sadece $0,865^3 = $ **0,647** olasılıkla. Fan-out, tail latency'yi çok kötüleştirir.

Bu "birkaç değişkenin min/max'ı" **order statistics**'tir. Aynı akıl yürütme bir yıldaki en büyük hasarın ya da bir zincirdeki en zayıf halkanın dağılımını verir.

> **Gerçek hayatta:** Inverse transform sampling, CDF yönteminin tersidir: $U \sim \text{Uniform}(0, 1)$ ise $X = -\beta \ln(1 - U)$, mean'i β olan bir exponential'dır. Simülasyon kütüphaneleri neredeyse her dağılımı uniform rastgele sayılardan bu şekilde üretir.

## Machine learning'de nerede?

| Kavram | ML'deki yeri |
|---|---|
| Random variable | Her feature ve target bir random variable'ın gözlemidir |
| PMF | Classifier çıktısı (softmax) sınıflar üzerinde bir PMF'dir; LLM'in sonraki token dağılımı da öyle |
| PDF | Density estimation, Gaussian mixture model, anomaly detection (düşük yoğunluk = şüpheli) |
| CDF ve quantile | Quantile regression, tahmin aralıkları, percentile tabanlı outlier eşikleri, feature'ları quantile transform ile normalleştirmek |
| Expected value | Loss = beklenen hata; expected cost ile threshold seçimi; RL'de beklenen ödül |
| Variance | Bias-variance tradeoff, ensemble'ların varyansı azaltması, feature scaling |
| Median vs mean | MAE vs MSE, robust istatistikler |
| Mixed distribution | Zero-inflated ve Tweedie modelleri, hurdle modelleri |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Skewed bir değişkeni sadece mean ile özetlemek.**
- *Nasıl fark edilir:* mean ve median arasında büyük fark var; histogramın uzun bir sağ kuyruğu var.
- *Nasıl çözülür:* median ve quantile'ları (ör. p25, p75, p95) birlikte raporla. Modellemede log transform ($\log(1+x)$) dene ya da MAE / quantile loss kullan.
- *Mini örnek:* 9 çalışan 30.000 TL, 1 yönetici 300.000 TL kazanıyor. Mean = 57.000 TL, median = 30.000 TL. "Ortalama çalışan 57.000 TL kazanıyor" demek 10 kişiden 9'u için yanlıştır.

**2. Variance'ları bağımlı değişkenlerde toplamak.**
- *Nasıl fark edilir:* toplam/portföy için tahmin edilen dalgalanma, gerçekte gözlenenden çok küçük çıkıyor. Değişkenler arası correlation matrix'te büyük değerler var.
- *Nasıl çözülür:* covariance terimini ekle: $\operatorname{Var}(X+Y) = \operatorname{Var}X + \operatorname{Var}Y + 2\operatorname{Cov}(X,Y)$. Ya da toplamı doğrudan simülasyonla / bootstrap ile tahmin et.

**3. PDF yüksekliğini olasılık sanmak.**
- *Nasıl fark edilir:* "olasılık" 1'den büyük çıkıyor, ya da $P(X = 170)$ gibi tek nokta olasılığı hesaplanıyor.
- *Nasıl çözülür:* continuous değişkende her zaman bir **aralık** sor ve CDF farkı kullan: `norm.cdf(b) - norm.cdf(a)`.

**4. Mixed bir değişkene normal bir regression modeli uydurmak.**
- *Nasıl fark edilir:* target'ın büyük bir kısmı tam 0; model negatif tahminler üretiyor ya da 0'ları hiç tahmin edemiyor.
- *Nasıl çözülür:* iki aşamalı (hurdle) model, zero-inflated model ya da Tweedie loss kullan.

## Python

```python
import numpy as np

# Discrete: iki zarın toplamı için PMF, E[X], Var(X)
rng = np.random.default_rng(0)
xs = np.arange(2, 13)
pmf = (6 - np.abs(xs - 7)) / 36
print(pmf.sum())                          # 1.0
E = (xs * pmf).sum()                      # 7.0
Var = ((xs - E) ** 2 * pmf).sum()         # 5.833
cdf = np.cumsum(pmf)
print(E, Var, cdf[xs == 9][0] - cdf[xs == 4][0])   # P(4 < X <= 9) = 0.667

# Simülasyonla doğrula: 100.000 kez iki zar at
s = rng.integers(1, 7, 100_000) + rng.integers(1, 7, 100_000)
print(s.mean(), s.var())                  # yaklaşık 7.0 ve 5.83

# Continuous: exponential bekleme süresi (ortalama 10 dk)
w = rng.exponential(10, 100_000)
print(w.mean(), np.median(w))             # ~10.0 ve ~6.93
print(np.mean((w > 5) & (w <= 15)))       # P(5 < W <= 15) ~ 0.383
print(np.quantile(w, 0.95))               # %95 quantile ~ 29.96 dk

# Panayır oyunu: 100 oyunun toplam kazancı
oyun = rng.integers(1, 7, (20_000, 100)) - 4
toplam = oyun.sum(axis=1)
print(toplam.mean(), toplam.std())        # ~ -50 ve ~ 17.1

# Mixed: sigorta hasarı (%90 sıfır, %10 ortalama 20.000)
hasar = np.where(rng.random(100_000) < 0.9, 0, rng.exponential(20_000, 100_000))
print(hasar.mean(), np.median(hasar))     # ~2000 ve 0
```

## Sık yapılan hatalar

- **"Expected value en olası değerdir."** Hayır. Zarın expected value'su 3,5'tir ve hiç gelmez. En olası değer **mode**'dur.
- **$E[X^2] = (E[X])^2$ sanmak.** Aradaki fark tam olarak variance'tır; eşit olmaları için variance'ın 0 olması gerekir.
- **$E[g(X)] = g(E[X])$ sanmak.** Doğrusal olmayan fonksiyonlarda geçerli değildir. Ortalama süre 10 dk diye "ortalama süre karesi 100" diyemezsin.
- **$\operatorname{Var}(X - Y) = \operatorname{Var}X - \operatorname{Var}Y$ sanmak.** Bağımsız değişkenlerde variance'lar çıkarmada da **toplanır**: $\operatorname{Var}(X - Y) = \operatorname{Var}X + \operatorname{Var}Y$. Belirsizlikler birbirini götürmez.
- **SD'yi variance yerine kullanmak (ya da tersi).** SD aynı birimdedir (TL), variance kare birimdedir (TL²). Bağımsız toplamda variance'lar toplanır, SD'ler toplanmaz.

## Kendini test et

<details><summary><b>1. Bir kutuda 3 kırmızı ve 2 mavi top var. Geri koymadan 2 top çekiyorsun. X = çekilen kırmızı top sayısı. X'in PMF'sini ve E[X]'i bul.</b></summary>

Toplam $\binom{5}{2} = 10$ eşit olasılıklı çift var.

- $P(X=0)$: iki mavi, $\binom{2}{2} = 1$ yol, yani $1/10$.
- $P(X=1)$: bir kırmızı, bir mavi, $3 \times 2 = 6$ yol, yani $6/10$.
- $P(X=2)$: iki kırmızı, $\binom{3}{2} = 3$ yol, yani $3/10$.

Toplam $1/10 + 6/10 + 3/10 = 1$. ✓

$E[X] = 0 \cdot 0{,}1 + 1 \cdot 0{,}6 + 2 \cdot 0{,}3 = 1{,}2$. Sezgi: her çekilişte kırmızı gelme olasılığı 3/5, iki çekiliş var: $2 \times 3/5 = 1{,}2$ (expectation'ın toplanabilirliği, bağımlılık olsa bile).
</details>

<details><summary><b>2. Bir mağazanın günlük satış adedi ortalama 40, SD 6. Her satıştan 25 TL kâr ediliyor ve günlük sabit gider 300 TL. Günlük net kârın ortalaması ve SD'si nedir? 30 bağımsız gün için?</b></summary>

Net kâr $K = 25X - 300$.

- $E[K] = 25 \times 40 - 300 = 700$ TL
- $\operatorname{SD}(K) = |25| \times 6 = 150$ TL (300 TL'yi çıkarmak SD'yi değiştirmez)

30 bağımsız gün için toplam:

- $E = 30 \times 700 = 21\,000$ TL
- $\operatorname{Var} = 30 \times 150^2 = 675\,000$, dolayısıyla $\operatorname{SD} = \sqrt{675\,000} \approx 822$ TL. Dikkat: $30 \times 150 = 4.500$ değil.
</details>

<details><summary><b>3. Bir model, bir işlemin fraud olma olasılığını p olarak veriyor. Bir fraud'u kaçırmanın maliyeti 1.000 TL, temiz bir işlemi yanlışlıkla durdurmanın maliyeti (müşteri memnuniyetsizliği) 25 TL. Hangi p değerinin üstünde işlemi durdurmalısın?</b></summary>

Durdurmazsan beklenen maliyet: $p \times 1000$. Durdurursan beklenen maliyet: $(1-p) \times 25$.

Durdurmak daha ucuzsa: $1000p > 25(1-p)$, yani $1025p > 25$, yani $p > 25/1025 \approx 0{,}024$.

Model işlemin fraud olma olasılığına sadece %2,4 bile verse durdurmak mantıklıdır. 0,5 threshold'u burada çok pahalı olurdu: maliyetler asimetrikse threshold da asimetrik olmalıdır.
</details>

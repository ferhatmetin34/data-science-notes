## Bu konu neden var?

Bir zaman serisiyle tahmin yapmak, geçmişte gözlenen düzenin gelecekte de süreceğini varsaymak demektir. Bir kafenin son iki yılda ortalama günde 300 kahve sattığını biliyorsak, yarın için de 300 civarı bir tahmin yaparız. Bu tahmin ancak serinin "kendine benzer kalması" hâlinde anlamlıdır: ortalaması kaymıyor, dalgalanmasının büyüklüğü değişmiyor ve bugünle dün arasındaki ilişki bir yıl önceki bugünle dün arasındaki ilişkiyle aynıysa. **Durağanlık (stationarity)**, bu "kendine benzer kalma" özelliğinin matematiksel tanımıdır.

Klasik zaman serisi modellerinin çoğu ([ARMA](#arima), [ACF ve PACF](#acf-pacf) ile model belirleme, [VAR](#var-granger)) serinin durağan olduğunu varsayar. Durağan olmayan bir seriye bu modelleri olduğu gibi uygulamak iki tür hataya yol açar. Birincisi, tahmin edilen parametreler zamanla anlamını yitirir, çünkü tahmin edilmeye çalışılan "ortalama" ya da "korelasyon" aslında sabit değildir. İkincisi, birbiriyle hiçbir ilgisi olmayan iki trendli seri arasında güçlü ve "anlamlı" görünen ilişkiler bulunur. Bu sayfa, durağanlığın ne olduğunu, durağan olmayan serilerin iki temel türünü, bunların testlerle nasıl ayırt edildiğini ve seriyi durağan hâle getirmenin yollarını anlatıyor.

**Kısaca:** durağanlık serinin istatistiksel özelliklerinin zamanla değişmemesidir; klasik modellerin çoğu buna dayanır ve durağan olmayan seriler yanlış parametrelere ve sahte ilişkilere yol açar.

## Stokastik süreç ve durağanlığın tanımı

Bir zaman serisini düşünürken elimizdeki tek gözlem dizisini, olası birçok dizinin içinden çekilmiş bir örnek olarak görürüz. **Stokastik süreç**, her $t$ anı için bir rastgele değişken içeren, bu değişkenlerin ortak dağılımıyla tanımlanan bir rastgele değişkenler dizisidir: $\{Y_t\}$. Gözlediğimiz seri $y_1, y_2, \dots, y_n$ bu sürecin bir **gerçekleşmesidir (realization)**. Bir şehrin günlük sıcaklık serisi örneğin, aynı iklim koşullarında yaşanabilecek sayısız farklı yılın içinden yalnızca birinin kaydıdır.

Burada temel bir zorluk vardır. Sıradan istatistikte bir ortalamayı tahmin etmek için aynı dağılımdan birçok bağımsız gözlem toplarız. Zaman serisinde ise her $t$ anından yalnızca **bir** gözlemimiz vardır: 15 Mart 2024'teki sıcaklığın dağılımından tek bir sayı. Eğer her günün dağılımı farklıysa, tek bir gözlemden o günün ortalamasını öğrenmek imkânsızdır. Durağanlık bu sorunu çözer: bütün zamanlarda dağılım aynıysa, farklı zamanlardaki gözlemler aynı dağılımdan gelen örnekler gibi kullanılabilir ve zaman boyunca alınan ortalama, sürecin ortalamasını tahmin eder. Zaman ortalamasının bu şekilde sürecin ortalamasına yakınsaması özelliğine **ergodiklik** denir; durağanlık, ergodiklik için gereken ilk adımdır.

**Güçlü (strict) durağanlık**, sürecin herhangi bir zaman dilimindeki ortak dağılımının, o dilimi zamanda kaydırınca değişmemesidir: her $k$ ve her $t_1, \dots, t_r$ için $(Y_{t_1}, \dots, Y_{t_r})$ ile $(Y_{t_1+k}, \dots, Y_{t_r+k})$ aynı dağılıma sahiptir. Bu çok güçlü bir koşuldur ve veriden doğrulanamaz, çünkü bütün dağılımlar hakkında konuşur.

**Zayıf (kovaryans, ikinci dereceden) durağanlık** ise yalnızca ilk iki momentin zamanla değişmemesini ister:

$$E[Y_t] = \mu, \qquad \text{Var}(Y_t) = \sigma^2, \qquad \text{Cov}(Y_t, Y_{t-k}) = \gamma_k \quad \text{(her } t \text{ için)}$$

**Terimler:**
- $E[Y_t] = \mu$: sürecin beklenen değeri (ortalaması) her zaman aynıdır; seri bir sabit seviye etrafında oynar.
- $\text{Var}(Y_t) = \sigma^2$: sürecin dalgalanma büyüklüğü her zaman aynıdır; bir dönem sakin, bir dönem çok oynak değildir.
- $\gamma_k$: **otokovaryans**; aralarında $k$ adım (lag) olan iki gözlemin kovaryansı. Durağanlıkta bu yalnızca $k$'ya bağlıdır, $t$'ye değil: pazartesi ile salı arasındaki ilişki, bu hafta da geçen yıl da aynıdır.
- $\gamma_0 = \sigma^2$: sıfır gecikmeli otokovaryans varyansın kendisidir. Otokovaryansın varyansa bölünmesiyle **otokorelasyon** $\rho_k = \gamma_k / \gamma_0$ elde edilir ve [ACF ve PACF](#acf-pacf) sayfasının konusudur.

Pratikte "durağan" denildiğinde neredeyse her zaman zayıf durağanlık kastedilir. Normal dağılımlı süreçlerde ilk iki moment bütün dağılımı belirlediği için iki tanım çakışır.

En basit durağan süreç **beyaz gürültüdür (white noise)**: ortalaması sıfır, varyansı sabit ve farklı zamanlardaki değerleri birbiriyle ilişkisiz bir dizi, $\varepsilon_t$. Beyaz gürültüde geçmiş geleceği tahmin etmeye hiç yardım etmez; zaman serisi modellerinin amacı da genellikle serideki öngörülebilir yapıyı çıkarıp artık olarak beyaz gürültü bırakmaktır.

**Kısaca:** gözlenen seri bir stokastik sürecin tek bir gerçekleşmesidir; zayıf durağanlık ortalamanın, varyansın ve otokovaryansların zamanla değişmemesidir ve tek gerçekleşmeden zaman ortalamasıyla öğrenmeyi mümkün kılar.

## AR(1) süreci: durağanlık nerede başlar, nerede biter?

Durağanlığın sınırını en iyi gösteren model **birinci dereceden otoregresif süreçtir**, AR(1). Bu model bugünkü değeri dünkü değerin bir katı ile yeni bir şokun toplamı olarak yazar:

$$Y_t = c + \phi\,Y_{t-1} + \varepsilon_t$$

**Terimler:**
- $c$: sabit terim; serinin uzun vadeli seviyesini belirlemeye yardım eder.
- $\phi$: geçmişe bağlılık katsayısı. Dünkü değerin bugüne ne kadar taşındığını gösterir. $\phi = 0{,}8$ ise dünkü sapmanın %80'i bugüne kalır.
- $\varepsilon_t$: $t$ anındaki yeni şok; ortalaması sıfır, varyansı $\sigma^2$ olan beyaz gürültü.

Sürecin durağan olduğunu varsayıp ortalamasını bulalım. Durağanlıkta $E[Y_t] = E[Y_{t-1}] = \mu$ olduğu için denklemin iki tarafının beklenen değeri $\mu = c + \phi\mu$ verir ve buradan:

$$\mu = \frac{c}{1-\phi}$$

Varyans için aynı yolu izleyelim. $Y_{t-1}$ yalnızca geçmiş şoklara bağlıdır ve yeni şok $\varepsilon_t$ ile ilişkisizdir; bu yüzden $\text{Var}(Y_t) = \phi^2 \text{Var}(Y_{t-1}) + \sigma^2$ olur. Durağanlıkta iki varyans eşit olduğundan $\gamma_0 = \phi^2\gamma_0 + \sigma^2$ ve:

$$\gamma_0 = \frac{\sigma^2}{1-\phi^2}, \qquad \gamma_k = \phi^k\,\gamma_0, \qquad \rho_k = \phi^k$$

**Terimler:**
- $\gamma_0$: sürecin varyansı. Paydadaki $1-\phi^2$ pozitif olmalıdır; aksi halde varyans negatif ya da sonsuz çıkar.
- $\gamma_k$: $k$ gecikmeli otokovaryans. $Y_t$'yi $k$ adım geriye açınca $\phi^k Y_{t-k}$ terimi kalır; bu yüzden ilişki her adımda $\phi$ ile çarpılarak söner.
- $\rho_k$: $k$ gecikmeli otokorelasyon; $|\phi| < 1$ iken geometrik olarak sıfıra iner.

Bu türetme durağanlığın koşulunu açıkça verir: **$|\phi| < 1$**. $\phi$ 1'e yaklaştıkça varyans büyür ($\phi = 0{,}9$'da şokların varyansının 5,3 katı, $\phi = 0{,}99$'da 50 katı) ve otokorelasyon yavaş söner. $\phi = 1$'de ise payda sıfır olur; durağan bir çözüm yoktur.

**Çözümlü örnek.** Bir depodaki haftalık stok sapmasını $c = 2$, $\phi = 0{,}6$, $\sigma = 1$ olan bir AR(1) ile modelleyelim. Uzun vadeli ortalama $2/(1-0{,}6) = 5$ birimdir. Varyans $1/(1 - 0{,}36) = 1{,}5625$, standart sapma 1,25'tir. Bir haftalık otokorelasyon 0,6, iki haftalık 0,36, üç haftalık 0,216'dır. Bu hafta stok 9 birim sapmışsa (ortalamanın 4 üstü), gelecek hafta beklenen değer $2 + 0{,}6 \cdot 9 = 7{,}4$, yani fark 2,4'e iner; iki hafta sonra 1,44'e, üç hafta sonra 0,86'ya. Şokun etkisi her hafta %40 azalarak söner ve seri ortalamasına döner. Bu davranışa **ortalamaya dönme (mean reversion)** denir.

**Kısaca:** AR(1) süreci $|\phi| < 1$ iken durağandır; ortalaması $c/(1-\phi)$, varyansı $\sigma^2/(1-\phi^2)$'dir ve şoklar geometrik olarak söner; $\phi = 1$'de bu formüller çöker.

## Rastgele yürüyüş ve birim kök

$\phi = 1$ ve $c = 0$ alınınca **rastgele yürüyüş (random walk)** elde edilir: $Y_t = Y_{t-1} + \varepsilon_t$. Bu denklemi geriye doğru açarsak her değer, başlangıç değerine o güne kadarki bütün şokların eklenmesiyle oluşur:

$$Y_t = Y_0 + \sum_{s=1}^{t} \varepsilon_s, \qquad \text{Var}(Y_t) = t\,\sigma^2, \qquad \text{Corr}(Y_t, Y_{t+k}) = \sqrt{\frac{t}{t+k}}$$

**Terimler:**
- $Y_0$: başlangıç değeri; sabit kabul edilir.
- $\sum_{s=1}^{t} \varepsilon_s$: 1'den $t$'ye kadar bütün şokların toplamı. Hiçbir şok sönmez; her biri seride kalıcı iz bırakır.
- $t\,\sigma^2$: varyans zamanla doğrusal büyür; seri ne kadar uzun yürürse başlangıçtan o kadar uzaklaşabilir.
- $\sqrt{t/(t+k)}$: iki zaman arasındaki korelasyon. $t = 100$, $k = 10$ için $\sqrt{100/110} = 0{,}95$; çok uzak noktalar bile güçlü ilişkili görünür.

Rastgele yürüyüş durağan değildir: varyansı zamana bağlıdır ve iki nokta arasındaki korelasyon yalnızca aradaki mesafeye değil, hangi zamanda olduklarına da bağlıdır. Ortalamaya dönme eğilimi yoktur; seri bugün nerede duruyorsa yarın için en iyi tahmin de oradır. Bir sarhoşun sokakta yürüyüşü bu modelin klasik benzetmesidir: her adımı rastgeledir ve geri dönmeye çalıştığı bir "ev" yoktur.

Rastgele yürüyüşe sabit bir terim eklenince **sürüklenmeli rastgele yürüyüş (random walk with drift)** olur: $Y_t = \delta + Y_{t-1} + \varepsilon_t$. Bu seri ortalamada her adımda $\delta$ kadar artar, yani bir trendi vardır: $E[Y_t] = Y_0 + \delta t$. Ama bu trend deterministik değil, şokların birikmesiyle oluşan **stokastik trenddir**; seri bu doğrunun etrafında değil, ondan giderek uzaklaşabilecek biçimde hareket eder.

**Birim kök** adı, sürecin **karakteristik denkleminden** gelir. Gecikme operatörü $B$, bir seriyi bir adım geriye kaydırır: $B\,Y_t = Y_{t-1}$. AR(1) bu gösterimle $(1 - \phi B)\,Y_t = c + \varepsilon_t$ olarak yazılır. $1 - \phi z = 0$ denkleminin kökü $z = 1/\phi$'dir. $|\phi| < 1$ ise kök birim çemberin dışındadır ($|z| > 1$) ve süreç durağandır; $\phi = 1$ ise kök tam olarak $z = 1$'dir, yani "birim" köktür. Genel AR($p$) sürecinde koşul aynıdır: $1 - \phi_1 z - \dots - \phi_p z^p = 0$ denkleminin bütün kökleri birim çemberin dışındaysa süreç durağandır; köklerden biri 1'e eşitse süreç bir birim kök taşır ve bir kez fark alınması gerekir.

**Kısaca:** rastgele yürüyüşte şoklar sönmez, varyans zamanla büyür ve seri ortalamaya dönmez; bunun karakteristik denklemdeki karşılığı $z = 1$ köküdür ve buna birim kök denir.

## Trend-durağan ve fark-durağan seriler

Durağan olmayan serilerin iki temel türü vardır ve ikisi kısa bir grafikte çok benzer görünebilir.

**Trend-durağan (trend-stationary) seri**, deterministik bir trend ile durağan bir sapmanın toplamıdır: $Y_t = \beta_0 + \beta_1 t + u_t$, burada $u_t$ durağandır. Trend çıkarılınca geriye durağan bir seri kalır. Bir şok trendden geçici bir sapma yaratır ve zamanla söner; uzun vadede seri hep aynı doğruya döner.

**Fark-durağan (difference-stationary) seri**, bir kez fark alındığında durağan olan seridir; sürüklenmeli rastgele yürüyüş bunun tipik örneğidir. Şoklar kalıcıdır: bir kriz ekonomiyi bir kez aşağı çektiyse, seri eski trend çizgisine dönmez, yeni seviyeden devam eder. Bu tür seriye **bütünleşik (integrated)** seri de denir; $d$ kez fark alınca durağan olan seri **I($d$)** olarak gösterilir. Beyaz gürültü I(0), rastgele yürüyüş I(1)'dir.

Bu ayrım yalnızca teorik değildir; her türe uygun dönüşüm farklıdır ve yanlış dönüşüm yeni sorunlar yaratır:

- Trend-durağan bir seriden **fark alınırsa** gereksiz bir negatif korelasyon ortaya çıkar. Seri zaten durağan bir sapmaya sahipken onun farkını almak, aşağıda göreceğimiz gibi tersine çevrilemeyen bir MA yapısı üretir.
- Fark-durağan bir seriden **regresyonla trend çıkarılırsa** artık durağan olmaz; içinde hâlâ birikmiş şoklar vardır ve artıkta gerçekte olmayan uzun dalgalanmalar ("sahte döngüler") görünür. Nelson ve Kang (1981) bu durumu ayrıntılı olarak göstermiştir.

İki durumun tahmindeki farkı da büyüktür. Trend-durağan seride uzun vadeli tahmin trend doğrusuna yakınsar ve tahmin belirsizliği sabit bir değerde kalır. Fark-durağan seride tahmin belirsizliği zamanla büyür; on yıl sonrası için tahmin aralığı bir yıl sonrasından çok daha geniştir.

**Kısaca:** trend-durağan seride şoklar söner ve trend çıkarılınca durağanlık sağlanır; fark-durağan seride şoklar kalıcıdır ve fark almak gerekir; yanlış yöntem hem artıkta hem tahminde yanıltıcı yapılar üretir.

## Durağanlık neden önemli: sahte regresyon

Durağan olmayan serilerin en tehlikeli sonucu **sahte regresyondur (spurious regression)**: birbirinden tamamen bağımsız iki trendli seri arasında yüksek $R^2$ ve istatistiksel olarak "anlamlı" bir eğim bulunması. Granger ve Newbold'un (1974) gösterdiği bu olgu, iki bağımsız rastgele yürüyüşün birbirine regresyonunda bile ortaya çıkar.

Nedeni şudur: sıradan en küçük karelerin standart hataları, hataların durağan ve bağımsız olduğunu varsayar. İki rastgele yürüyüş arasındaki regresyonun artığı da bir rastgele yürüyüş gibi davranır; ardışık artıklar neredeyse aynıdır. Gerçekte birkaç bağımsız bilgi parçası varken, regresyon her gözlemi bağımsız bir bilgi sayar; standart hata çok küçük çıkar ve $t$ istatistiği şişer. Örneklem büyüdükçe durum düzelmez, kötüleşir: $t$ istatistiği $\sqrt{n}$ hızıyla büyür.

Python bölümündeki deneyde 1000 kez birbirinden bağımsız iki rastgele yürüyüş (her biri 100 gözlem) üretip birini diğerine regres ettik. Eğim %5 düzeyinde denemelerin **%77'sinde** "anlamlı" çıktı, $R^2$ değerlerinin ortalaması 0,24 oldu ve denemelerin %17'sinde $R^2$ 0,5'i aştı. Aynı serilerin farklarıyla kurulan regresyonda anlamlı çıkma oranı %4,6'ya, yani beklenen %5 civarına indi. Bir şirketin satışlarını bir başka ülkenin nüfusuyla ya da dondurma satışlarını bir hisse senedi fiyatıyla açıklayan "anlamlı" modellerin çoğu bu yanılgının ürünüdür.

Bunun bir istisnası vardır: iki seri tek tek I(1) olduğu hâlde aralarındaki belirli bir doğrusal birleşim durağansa, aralarında gerçek bir uzun vadeli denge ilişkisi vardır. Buna **eşbütünleşme (cointegration)** denir; bir ülkenin tüketimi ile geliri ya da aynı malın iki farklı borsadaki fiyatı buna örnektir. Eşbütünleşme [VAR ve Granger](#var-granger) sayfasında ele alınacak.

**Kısaca:** iki bağımsız rastgele yürüyüş arasındaki regresyon denemelerin dörtte üçünde "anlamlı" çıkar; farkları almak bu yanılgıyı ortadan kaldırır, eşbütünleşme ise gerçek bir uzun vadeli ilişkinin özel durumudur.

## Fark alma ve dönüşümler

**Fark alma (differencing)**, her gözlemden bir önceki gözlemi çıkararak seriyi değişimlerin serisine çevirme işlemidir: $\Delta Y_t = Y_t - Y_{t-1} = (1 - B)\,Y_t$. Rastgele yürüyüşün farkı doğrudan şoklardır: $\Delta Y_t = \varepsilon_t$, yani beyaz gürültüdür. Sürüklenmeli rastgele yürüyüşün farkı $\delta + \varepsilon_t$'dir; durağandır ve ortalaması sürüklenmeye eşittir.

**Mevsimsel fark**, her gözlemden bir mevsim periyodu önceki gözlemi çıkarır: $\Delta_m Y_t = Y_t - Y_{t-m}$. Aylık veride bu ocağı bir önceki ocakla, şubatı bir önceki şubatla karşılaştırmak demektir ve sabit bir mevsim desenini tamamen ortadan kaldırır. Hem trend hem mevsim varsa iki fark art arda alınabilir: $(1-B)(1-B^{m})\,Y_t$.

**Log fark**, değişimi yüzde olarak ifade eder. $\log Y_t - \log Y_{t-1} = \log(Y_t / Y_{t-1})$ ve küçük değişimler için $\log(1 + x) \approx x$ olduğundan:

$$\Delta \log Y_t \approx \frac{Y_t - Y_{t-1}}{Y_{t-1}}$$

**Terimler:**
- $\Delta \log Y_t$: logaritmaların farkı; **log getiri** ya da sürekli büyüme oranı da denir.
- Sağ taraf: bir önceki döneme göre yüzde değişim (100 ile çarpılınca yüzde olur).
- Yaklaşıklık değişim küçükken iyidir: %5'lik artışta log fark 0,0488, %50'lik artışta 0,405'tir.

Fiyat, GSYH ya da kullanıcı sayısı gibi seviyesi büyüdükçe oynaması da büyüyen serilerde önce log alınır, sonra fark alınır. Log varyansı sabitler, fark ise stokastik trendi giderir.

### Fazla fark alma

Fark almak bedava değildir. Zaten durağan bir seriden fark alınırsa, yani **fazla fark alınırsa (overdifferencing)**, seriye yapay bir yapı eklenir. Beyaz gürültünün farkını düşünelim: $W_t = \varepsilon_t - \varepsilon_{t-1}$. Bu serinin varyansı $\text{Var}(\varepsilon_t) + \text{Var}(\varepsilon_{t-1}) = 2\sigma^2$'dir, yani gürültü iki katına çıkar. Ardışık iki değerin kovaryansı ise:

$$\text{Cov}(W_t, W_{t-1}) = \text{Cov}(\varepsilon_t - \varepsilon_{t-1},\; \varepsilon_{t-1} - \varepsilon_{t-2}) = -\text{Var}(\varepsilon_{t-1}) = -\sigma^2$$

**Terimler:**
- $W_t$: fark alınmış seri.
- Ortak terim $\varepsilon_{t-1}$: hem $W_t$'de (eksi işaretle) hem $W_{t-1}$'de (artı işaretle) yer alır; kovaryansa yalnızca bu ortak terim katkı yapar.
- Diğer bütün terim çiftleri bağımsız olduğu için kovaryansları sıfırdır.

Buradan birinci gecikmedeki otokorelasyon $-\sigma^2 / 2\sigma^2 = -0{,}5$ bulunur; Python'da 2000 gözlemle $-0{,}496$ ölçtük. Fazla fark alınmış seri $\theta = -1$ olan bir MA(1) sürecidir ve bu süreç **tersine çevrilemez (non-invertible)**: şoklar gözlenen değerlerden geriye doğru çıkarılamaz ve model tahmini kararsızlaşır. Bu yüzden her fark adımından sonra seriyi ve ACF'sini dikkatle incelemeyi, gerekenden fazla fark almamayı önerir. Birinci gecikmede $-0{,}5$'e yakın bir otokorelasyon görmek fazla fark almanın tipik işaretidir.

**Kısaca:** fark alma stokastik trendi, mevsimsel fark sabit mevsim desenini, log ise büyüyen varyansı giderir; gereksiz fark alma gürültüyü ikiye katlar ve birinci gecikmede −0,5'lik yapay bir korelasyon yaratır.

## Testten önce: üç basit göz kontrolü

Bir test çalıştırmadan önce seriye bakmak çoğu zaman cevabın yarısını verir. Bu kontroller hem hızlıdır hem de testin neden o sonucu verdiğini anlamayı kolaylaştırır.

1. **Seriyi zamana göre çiz (run-sequence plot).** Yatay eksende zaman, dikey eksende değer. Durağan bir seri hep aynı düzeyin etrafında, hep benzer genişlikte dalgalanır. Yukarı ya da aşağı kayan bir düzey (trend), zamanla genişleyen dalgalar (artan varyans) ya da tekrarlayan desenler (mevsimsellik) durağan olmadığının işaretidir.
2. **Seriyi parçalara böl, ortalama ve varyansı karşılaştır.** Örnek: 12 haftalık satış 10, 12, 11, 14, 15, 17 | 18, 21, 20, 23, 25, 24. İlk yarının ortalaması 13,2, ikinci yarınınki 21,8. Varyanslar ise ikisinde de yaklaşık 7,0. Varyans aynı ama ortalama belirgin biçimde kaymış: seri ortalama açısından durağan değil. Durağan bir seride parçaların ortalamaları ve varyansları birbirine yakın çıkar.
3. **Histograma bak.** Durağan bir serinin histogramı genellikle tek tepeli ve derli topludur. İki tepeli bir histogram, serinin bir düzeyden başka bir düzeye geçtiğini (kırılma) gösterebilir.

Bu kontroller testin yerine geçmez, ama ondan önce yapılır. Göz bir trend görüyorsa ve ADF "durağan" diyorsa, önce testin ayarlarını (trend terimi, gecikme sayısı) kontrol etmek gerekir.

## Dickey-Fuller testi

Bir serinin birim kök taşıyıp taşımadığını grafikten anlamak zordur; $\phi = 0{,}95$ olan bir AR(1) ile rastgele yürüyüş 100 gözlemde neredeyse aynı görünür. **Dickey-Fuller (DF) testi**, bu soruyu bir hipotez testiyle cevaplayan, sıfır hipotezi "seride birim kök var" olan bir testtir.

### Türetme

AR(1) denkleminin iki tarafından $Y_{t-1}$ çıkaralım:

$$\Delta Y_t = c + (\phi - 1)\,Y_{t-1} + \varepsilon_t = c + \gamma\,Y_{t-1} + \varepsilon_t, \qquad \gamma = \phi - 1$$

**Terimler:**
- $\Delta Y_t$: serinin değişimi; regresyonun bağımlı değişkeni.
- $\gamma$: test edilen katsayı. $\phi = 1$ (birim kök) ise $\gamma = 0$; $\phi < 1$ (durağan) ise $\gamma < 0$.
- $c$: sabit terim; alternatif hipotezde serinin sıfırdan farklı bir ortalaması olmasına izin verir.

Bu dönüşüm, birim kök sorusunu sıradan bir regresyon katsayısının sıfıra eşit olup olmadığı sorusuna çevirir: $H_0: \gamma = 0$ (birim kök), $H_1: \gamma < 0$ (durağan). Sezgisi de açıktır: seri durağansa ortalamanın üstündeyken düşme, altındayken yükselme eğilimindedir, yani değişim ($\Delta Y_t$) seviye ($Y_{t-1}$) ile ters yönlü ilişkilidir. Rastgele yürüyüşte ise değişim seviyeden bağımsızdır.

Test istatistiği $\hat\gamma$'nın $t$ istatistiğidir: $\tau = \hat\gamma / \text{SE}(\hat\gamma)$. Ama burada önemli bir incelik vardır: **$H_0$ altında bu istatistik $t$ dağılımına uymaz.** Sıradan regresyon teorisi, açıklayıcı değişkenin durağan olduğunu varsayar; $H_0$ altında ise $Y_{t-1}$ bir rastgele yürüyüştür ve varyansı zamanla büyür. Dickey ve Fuller (1979), bu durumda $\tau$'nun limit dağılımının Brown hareketinin fonksiyonelleriyle ifade edilen, sola çarpık, standart olmayan bir dağılım olduğunu gösterdi. Bu dağılımın kritik değerleri normal dağılımınkilerden belirgin biçimde daha negatiftir:

| Regresyondaki deterministik terimler | %5 kritik değer (büyük örneklem) | Alternatif hipotez |
|---|---|---|
| Hiçbiri | −1,95 | Ortalaması sıfır olan durağan seri |
| Sabit ($c$) | −2,86 | Sıfırdan farklı ortalamalı durağan seri |
| Sabit + trend ($c + \beta t$) | −3,41 | Trend-durağan seri |

Karşılaştırma için tek yönlü normal testin %5 kritik değeri −1,645'tir. Simülasyonda göreceğin gibi, gerçek bir birim kök altında normal tablosu kullanılsaydı test yaklaşık iki seriden birinde birim kökü yanlışlıkla reddederdi. Hangi satırın seçileceği, verinin alternatif hipotez altında nasıl görüneceğine bağlıdır: trendli bir seri için "sabit + trend" seçilmezse test trendi birim kökle karıştırır ve neredeyse hiç reddetmez.

### Genişletilmiş Dickey-Fuller (ADF)

Basit DF testi, hataların ($\varepsilon_t$) beyaz gürültü olduğunu varsayar. Seri AR(1)'den daha zengin bir yapıya sahipse hatalar otokorelasyonlu olur ve testin dağılımı bozulur. **Genişletilmiş Dickey-Fuller (Augmented Dickey-Fuller, ADF) testi**, regresyona farkın gecikmelerini ekleyerek bu otokorelasyonu emer:

$$\Delta Y_t = c + \beta t + \gamma\,Y_{t-1} + \sum_{i=1}^{p} \delta_i\,\Delta Y_{t-i} + \varepsilon_t$$

**Terimler:**
- $\beta t$: isteğe bağlı doğrusal trend terimi.
- $\gamma$: yine test edilen katsayı; $H_0: \gamma = 0$.
- $\delta_i\,\Delta Y_{t-i}$: geçmiş değişimlerin etkisi. Bunlar serinin kısa vadeli dinamiğini yakalar ve hataları beyaz gürültüye yaklaştırır.
- $p$: eklenen gecikme sayısı. Çok az gecikme testin boyutunu bozar (yanlış red artar), çok fazla gecikme gücü düşürür. Genellikle AIC ya da BIC ile seçilir; Schwert'in kuralı üst sınır olarak $12\,(n/100)^{1/4}$ önerir.

Bu denklem şuradan gelir: seri durağan bir AR($k$) bileşenine sahipse $Y_t = \alpha Y_{t-1} + X_t$ yazılabilir ve $X_t$ geçmiş farklar cinsinden ifade edilince yukarıdaki regresyon ortaya çıkar. Said ve Dickey (1984), gecikme sayısı örneklemle birlikte artırılırsa ADF'nin, serinin gerçek yapısı tam bilinmese de aynı limit dağılıma sahip olduğunu gösterdi; bu, ADF'nin pratikte geniş bir seri ailesine uygulanabilmesinin teorik dayanağıdır.

### Çözümlü örnek: haftalık fındık fiyatı

Bir toptancının sekiz haftalık kilo başı fındık fiyatı (TL) 100, 103, 101, 106, 104, 108, 107, 111 olsun. Basit DF testini sabitli olarak elle uygulayalım.

Önce değişimleri ve bir önceki haftanın fiyatını yan yana yazalım. Değişimler $\Delta Y_t$: 3, −2, 5, −2, 4, −1, 4. Bir önceki haftanın fiyatları $Y_{t-1}$: 100, 103, 101, 106, 104, 108, 107. Yedi çiftimiz var.

$Y_{t-1}$'in ortalaması 104,14, değişimlerin ortalaması 1,57'dir. Eğim, sıradan regresyondaki gibi çapraz çarpımların toplamının $Y_{t-1}$'in kareler toplamına bölünmesiyle bulunur: $S_{xy} = \sum (Y_{t-1} - 104{,}14)(\Delta Y_t - 1{,}57) = -22{,}57$ ve $S_{xx} = \sum (Y_{t-1} - 104{,}14)^2 = 54{,}86$. Buradan $\hat\gamma = -22{,}57 / 54{,}86 = -0{,}411$ çıkar. Artıkların varyansı ($n - 2 = 5$ serbestlik derecesiyle) $s^2 = 9{,}69$, eğimin standart hatası $\sqrt{9{,}69 / 54{,}86} = 0{,}420$'dir. Test istatistiği $\tau = -0{,}411 / 0{,}420 = -0{,}98$'dir.

Yedi gözlem için sabitli DF testinin %5 kritik değeri yaklaşık −3,48'dir (MacKinnon'ın küçük örneklem düzeltmesiyle). $-0{,}98$ bu değerden büyük olduğu için birim kökü reddedemiyoruz. Bu "fiyat bir rastgele yürüyüştür" demek değildir; yalnızca yedi değişimlik veri, durağanlığı gösterecek kadar kanıt sunmuyor demektir. Karşılaştırma için zikzak çizen 100, 106, 98, 104, 99, 105, 97, 103 serisinde aynı hesap $\hat\gamma = -1{,}86$ ve $\tau = -8{,}2$ verir: seri her hafta ortalamasına geri sıçradığı için birim kök açıkça reddedilir. Bu sayıları Python'da `statsmodels` ile doğruladık.

**Kısaca:** DF testi $\Delta Y_t$'yi $Y_{t-1}$'e regres eder ve katsayının sıfır olduğu hipotezini (birim kök) test eder; istatistik $t$ dağılımına uymaz, daha negatif kritik değerler gerekir; ADF farkın gecikmelerini ekleyerek otokorelasyonlu hataları emer.

## KPSS testi: hipotezi ters çevirmek

ADF'nin sıfır hipotezi birim köktür; test "durağandır" sonucuna ancak güçlü kanıt varsa varır. Bu, durağan ama $\phi$'si 1'e yakın serilerde testin çoğunlukla "birim kökü reddedemiyorum" demesine yol açar. **KPSS testi** (Kwiatkowski, Phillips, Schmidt ve Shin, 1992), sıfır hipotezi "seri durağandır" olan tamamlayıcı bir testtir.

KPSS seriyi üç parçanın toplamı olarak modeller:

$$Y_t = \xi t + r_t + \varepsilon_t, \qquad r_t = r_{t-1} + u_t, \qquad H_0: \sigma_u^2 = 0$$

**Terimler:**
- $\xi t$: deterministik trend (trend-durağanlık testinde; seviye-durağanlık testinde bu terim yoktur).
- $r_t$: bir rastgele yürüyüş; şokları $u_t$, varyansı $\sigma_u^2$.
- $\varepsilon_t$: durağan hata.
- $H_0: \sigma_u^2 = 0$: rastgele yürüyüşün şokları yoksa $r_t$ sabittir ve seri durağandır (ya da trend-durağandır).

Test istatistiği, seriden ortalama (ya da trend) çıkarıldıktan sonra kalan artıkların **kümülatif toplamlarına** dayanır:

$$\eta = \frac{1}{n^2\,\hat\sigma^2_{LR}} \sum_{t=1}^{n} S_t^2, \qquad S_t = \sum_{s=1}^{t} e_s$$

**Terimler:**
- $e_s$: ortalaması (ya da trendi) çıkarılmış serinin $s$. değeri.
- $S_t$: ilk $t$ artığın toplamı (kısmi toplam).
- $\hat\sigma^2_{LR}$: **uzun dönem varyans** tahmini. Artıklar otokorelasyonluysa sıradan varyans yetmez; Newey-West yöntemiyle $\hat\gamma_0 + 2\sum_{j=1}^{l} (1 - \tfrac{j}{l+1})\,\hat\gamma_j$ olarak hesaplanır. Burada $l$ bant genişliğidir ve ağırlıklar uzak gecikmelerin etkisini azaltır.
- $n^2$: ölçek düzeltmesi; kısmi toplamlar $n$ ile, kareleri $n^2$ ile büyüdüğü için istatistiği örneklem büyüklüğünden bağımsız hâle getirir.

Sezgi şudur: seri durağansa artıklar sıfır etrafında gidip gelir ve kısmi toplamları da sıfırın çevresinde kalır. Seride bir rastgele yürüyüş bileşeni varsa artıklar uzun süre aynı işarette kalır ve kısmi toplamlar sıfırdan çok uzaklaşır; $\eta$ büyür. Küçük bir örnekle görelim. Ortalaması çıkarılmış dört değer $1{,}5;\ -1{,}5;\ 0{,}5;\ -0{,}5$ olsun. Kısmi toplamlar 1,5; 0; 0,5; 0, karelerinin toplamı 2,5, varyans 1,25 ve $\eta = 2{,}5 / (16 \cdot 1{,}25) = 0{,}125$'tir. Aynı dört değeri yavaşça artan bir sırayla dizelim: $-1{,}5;\ -0{,}5;\ 0{,}5;\ 1{,}5$. Kısmi toplamlar −1,5; −2; −1,5; 0, karelerinin toplamı 8,5 ve $\eta = 0{,}425$ olur. Değerler aynı, yalnızca sıraları farklı; ama ikinci sıralama bir sürüklenmeye benzediği için istatistik üç kattan fazla büyür.

%5 düzeyinde kritik değerler seviye-durağanlık için 0,463, trend-durağanlık için 0,146'dır; $\eta$ bunlardan büyükse durağanlık reddedilir.

**Kısaca:** KPSS'nin sıfır hipotezi durağanlıktır; ortalaması çıkarılmış serinin kısmi toplamları sıfırdan ne kadar uzaklaşırsa istatistik o kadar büyür ve durağanlık reddedilir.

## İki testi birlikte okumak

ADF ve KPSS'nin sıfır hipotezleri ters olduğu için birlikte kullanıldıklarında dört olası sonuç vardır:

| ADF | KPSS | Yorum | Ne yapmalı? |
|---|---|---|---|
| Birim kökü reddeder | Durağanlığı reddetmez | İki test de durağan diyor | Seriyi olduğu gibi modelle |
| Birim kökü reddetmez | Durağanlığı reddeder | İki test de birim kök diyor | Fark al ve testleri tekrarla |
| Reddetmez | Reddetmez | Veri karar vermeye yetmiyor | Daha uzun bir zaman aralığı topla; $\phi$ 1'e yakın durağan seri olabilir |
| Reddeder | Reddeder | Çelişki | Yapısal kırılma, değişen varyans ya da kısmi bütünleşme olabilir; seriyi incele, kırılmalı testleri dene |

Python bölümündeki deneyde 200'er seri üzerinde iki testin karar oranlarını ölçtük. Beyaz gürültüde ADF birim kökü her seferinde reddetti, KPSS durağanlığı %5–7 oranında reddetti (beklenen düzeye yakın). Rastgele yürüyüşte ADF yalnızca %6 yanlış red yaptı, KPSS durağanlığı %80–84 oranında doğru biçimde reddetti. Trend-durağan seride ise regresyon terimlerinin seçimi her şeyi belirledi: yalnızca sabitli ADF hiç reddetmedi, KPSS durağanlığı her seferinde reddetti; sabit + trend ile ADF her seferinde birim kökü reddetti, trendli KPSS ise %7 oranında reddetti. Yani trendli bir seride "sabit + trend" seçilmezse iki test de yanlışlıkla birim kök sonucuna varır.

**Kısaca:** ADF ile KPSS'yi birlikte okumak iki taraflı kanıt sağlar; iki test anlaşmazsa ya veri yetersizdir ya da seride kırılma gibi başka bir sorun vardır, ve trendli seride regresyon terimlerine trend eklemek şarttır.

## Testlerin sınırlamaları ve çözümleri

**Düşük güç.** $\phi$ 1'e yakın durağan seriler birim köklü serilere çok benzer. Python deneyinde $\phi = 0{,}9$ olan durağan seride ADF, 50 gözlemle yalnızca %9, 100 gözlemle %23 oranında doğru karar verdi; 250 gözlemde oran %87'ye çıktı. $\phi = 0{,}99$'da 1000 gözlemde bile %34'te kaldı. Çözüm: daha çok gözlem toplamak, ama doğru biçimde. Shiller ve Perron'un (1985) gösterdiği gibi gücü belirleyen gözlem sayısı değil, verinin kapsadığı **zaman aralığıdır**; 10 yıllık aylık veriyi günlüğe çevirmek gücü neredeyse artırmaz, 30 yıllık veri toplamak artırır. Ayrıca gücü daha yüksek testler vardır: Elliott, Rothenberg ve Stock'un DF-GLS testi, trendi önce genelleştirilmiş en küçük karelerle çıkardığı için özellikle küçük örneklemlerde ADF'den daha güçlüdür.

**Yapısal kırılmalar.** Seviyede ya da trendde ani bir kırılma (bir kriz, bir politika değişikliği) içeren durağan bir seri, ADF'ye birim köklü gibi görünür; çünkü kırılmadan sonra seri eski ortalamaya dönmez. Çözüm: kırılma noktasını içsel olarak arayan Zivot-Andrews testi ya da kırılma tarihi biliniyorsa Perron testi.

**Mevsimsel birim kökler.** Mevsim deseni zamanla rastgele kayıyorsa seride mevsimsel birim kök vardır ve mevsimsel fark gerekir. Sıradan ADF bunu test etmez. Çözüm: HEGY testi ya da mevsimsel fark gerekip gerekmediğine karar veren OCSB ve Canova-Hansen testleri (`pmdarima.arima.nsdiffs` bunları uygular).

**Değişen varyans.** ADF hataların sabit varyanslı olduğunu varsayar. Finansal seriler gibi oynaklığı dönem dönem değişen serilerde Phillips-Perron testi, otokorelasyonu ve değişen varyansı regresyona gecikme eklemek yerine standart hatayı düzelterek ele alır.

**"Reddedemedim" kanıt değildir.** Testin birim kökü reddetmemesi, birim kökün var olduğunu kanıtlamaz; yalnızca verinin aksini gösterecek güçte olmadığını söyler. Çözüm: sonucu KPSS ile, grafikle, ACF ile ve konunun bilgisiyle birlikte yorumla. Faiz oranları teoride sonsuza kadar sürüklenemez, ama 20 yıllık veride birim köklü görünebilir; modelleme kararı bu bilgiyi de hesaba katmalıdır.

**Kısaca:** birim kök testlerinin gücü düşüktür ve zaman aralığıyla artar; kırılmalar, mevsimsel birim kökler ve değişen varyans için özel testler vardır ve "reddedemedim" sonucu her zaman başka kanıtlarla birlikte okunmalıdır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| ADF'de reddedememenin anlamı | Bazı eğitimlerde "$p < 0{,}05$ ise durağan kabul edilir" denir; bazı klasik kitaplar bir örnekte $p > 0{,}1$ sonucunu "birim kök hipotezini destekleyen güçlü kanıt" olarak yorumlar; istatistik literatürünün çoğu reddetmemenin kanıt olmadığını vurgular | Reddedememeyi "birim kök kanıtlandı" diye değil "durağanlık gösterilemedi" diye oku ve KPSS ile destekle |
| Durağanlığın tanımı | Klasik zaman serisi kitapları önce güçlü durağanlığı, sonra zayıf durağanlığı tanımlar; uygulamalı kaynaklar çoğunlukla yalnızca "ortalama ve varyans sabit" der ve otokovaryans koşulunu atlar | Otokovaryansın yalnızca gecikmeye bağlı olması koşulunu unutma; sabit ortalamalı ve sabit varyanslı ama mevsimsel olarak değişen korelasyonlu seriler durağan değildir |
| Trendle başa çıkmak | Box-Jenkins geleneği her trendi fark alarak giderir; ekonometri geleneği önce trend-durağan mı fark-durağan mı olduğunu test eder | Testi uygula; trend-durağansa trendi modele değişken olarak koy, fark-durağansa fark al |
| KPSS bant genişliği | Özgün makale $l = \lfloor 4(n/100)^{1/4} \rfloor$ ya da $12(n/100)^{1/4}$ önerir; statsmodels varsayılan olarak Hobijn ve arkadaşlarının veri odaklı yöntemini kullanır | Kalıcı ($\phi$ büyük) durağan serilerde KPSS fazla reddetme eğilimindedir; sonucu bant genişliğine karşı duyarlılıkla kontrol et |
| p-değerleri | statsmodels KPSS için p-değerini yalnızca 0,01–0,10 aralığında verir ve dışındakileri sınırda keser; ADF p-değerleri MacKinnon'ın yaklaşık yüzey formüllerinden gelir | "p = 0,10" çıktısını "en az 0,10" diye oku; sınıra yakın sonuçlarda kritik değerlerle karşılaştır |

**Kısaca:** kaynaklar reddedememenin nasıl yorumlanacağında, trendin farkla mı regresyonla mı giderileceğinde ve KPSS'nin ayrıntılarında ayrışıyor; güvenli yol iki testi birlikte ve konunun bilgisiyle okumaktır.

## Simülasyon: testler ne zaman doğru karar verir?

Simülasyon aynı ayarlarla 200 AR(1) serisi üretiyor ve her birine ADF (bir gecikmeli) ve KPSS testlerini uyguluyor. $\phi$'yi, gözlem sayısını, veride trend olup olmadığını ve testlerin regresyon terimlerini sen seçiyorsun. Kutucuklar testlerin %5 düzeyinde ne sıklıkla reddettiğini gösteriyor. Alttaki grafikte gri sütunlar gerçek bir birim kök altında ADF istatistiğinin dağılımı, mavi sütunlar ise seçtiğin $\phi$ ile üretilen serilerdeki dağılımdır.

<!-- sim -->

Denemeye değer birkaç şey:

- **$\phi = 1$, $n = 100$:** ADF birim kökü yalnızca %6 oranında (yanlışlıkla) reddeder; beklenen %5'e yakın. Ama gri dağılım standart normalin belirgin biçimde solunda durur: normal tablosunun −1,645 değeri kullanılsaydı yanlış red oranı %44–48 olurdu. KPSS durağanlığı %84–86 oranında doğru biçimde reddeder.
- **$\phi = 0{,}95$, $n = 100$:** seri durağandır ama ADF bunu 200 serinin yalnızca %9–12'sinde görür. Mavi dağılım grinin neredeyse üstüne biner. $n$'yi 500'e çıkar: güç %96'ya yükselir.
- **$\phi = 0{,}8$, $n = 100$:** ADF %77 oranında doğru karar verir. Aynı ayarla $n = 50$'de ve $\phi = 0{,}9$'da güç %11'e düşer.
- **Trendi aç, regresyon terimleri "yalnızca sabit", $\phi = 0{,}8$, $n = 200$:** seri trend-durağandır ama ADF yalnızca %3 reddeder ve KPSS durağanlığı her seferinde reddeder; iki test de yanlışlıkla birim kök der. Terimleri "sabit + trend" yap: ADF %100 reddeder. Doğru regresyon terimlerini seçmek testin kendisi kadar önemlidir.
- **KPSS'nin de zorlandığını gör:** $\phi = 0{,}95$ ve $n = 500$'de seri durağan olduğu hâlde KPSS durağanlığı %73 oranında reddeder. Kalıcı ama durağan serilerde iki test de yanılabilir; bu yüzden ikisinin birlikte okunması ve sonuçların konunun bilgisiyle yorumlanması önerilir.

**Kısaca:** gerçek birim kökte DF kritik değerleri yanlış reddi %5'te tutar ama normal tablosu iki seriden birini yanlış sınıflandırır; $\phi$ 1'e yakınken iki testin de gücü düşüktür ve trendli veride trend terimi eklenmezse testler yanlış karar verir.

## Python ile

Beş deney yaptık: dört farklı seri türünde ADF ve KPSS'nin karar oranları, sahte regresyon, ADF'nin $\phi$ ve $n$'ye göre gücü, fazla fark almanın etkisi ve ABD reel GSYH serisinde iki testin uygulanması.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
from statsmodels.tools.sm_exceptions import InterpolationWarning
warnings.simplefilter("ignore", InterpolationWarning)
import statsmodels.api as sm
from statsmodels.tsa.stattools import adfuller, kpss, acf

rng = np.random.default_rng(42)
def ar1(phi, n, c=0.0, trend=0.0, r=rng):
    e = r.normal(0, 1, n + 100); y = np.zeros(n + 100)
    for t in range(1, n + 100): y[t] = c + phi * y[t-1] + e[t]
    return y[100:] + trend * np.arange(n)

# 1) dört seri türü, iki test: 200 denemede %5 düzeyinde reddetme oranı
n = 200
uret = {
    "beyaz gürültü": lambda: rng.normal(0, 1, n),
    "AR(1) φ=0,8": lambda: ar1(0.8, n),
    "rastgele yürüyüş": lambda: np.cumsum(rng.normal(0, 1, n)),
    "trend-durağan": lambda: 0.05 * np.arange(n) + ar1(0.5, n),
}
rows = []
for ad, f in uret.items():
    sonuc = np.array([[adfuller(y, regression="c", autolag="AIC")[1] < .05, adfuller(y, regression="ct", autolag="AIC")[1] < .05,
                       kpss(y, regression="c", nlags="auto")[1] < .05, kpss(y, regression="ct", nlags="auto")[1] < .05]
                      for y in (f() for _ in range(200))])
    rows.append([ad, *np.round(sonuc.mean(0), 2)])
print("1) %5 düzeyinde H0'ı reddetme oranı (ADF H0: birim kök var; KPSS H0: durağan)")
print(pd.DataFrame(rows, columns=["seri", "ADF c", "ADF ct", "KPSS c", "KPSS ct"]).to_string(index=False))

# 2) sahte regresyon: iki bağımsız rastgele yürüyüş
red = 0; r2 = []
for _ in range(1000):
    x = np.cumsum(rng.normal(size=100)); y = np.cumsum(rng.normal(size=100))
    m = sm.OLS(y, sm.add_constant(x)).fit()
    red += m.pvalues[1] < 0.05; r2.append(m.rsquared)
dx = []
for _ in range(1000):
    x = np.cumsum(rng.normal(size=100)); y = np.cumsum(rng.normal(size=100))
    m = sm.OLS(np.diff(y), sm.add_constant(np.diff(x))).fit(); dx.append(m.pvalues[1] < 0.05)
print("\n2) Sahte regresyon (1000 deneme, n=100)")
print("   seviyelerde 'anlamlı' eğim oranı:", red / 1000, " ortalama R²:", round(np.mean(r2), 3), " R²>0,5 oranı:", round(np.mean(np.array(r2) > .5), 3))
print("   farklarda 'anlamlı' eğim oranı:", round(np.mean(dx), 3))

# 3) ADF'nin gücü: φ'ye ve n'ye göre birim kökü reddetme oranı
print("\n3) ADF (sabitli) %5'te reddetme oranı, 300 deneme")
tab = {}
for phi in (1.0, 0.99, 0.95, 0.9, 0.8):
    tab[phi] = [round(np.mean([adfuller(ar1(phi, n), regression="c", maxlag=4, autolag=None)[1] < .05 for _ in range(300)]), 2) for n in (50, 100, 250, 1000)]
print(pd.DataFrame(tab, index=["n=50", "n=100", "n=250", "n=1000"]).T.rename_axis("φ").to_string())

# 4) fazla fark alma
w = rng.normal(0, 1, 2000)
print("\n4) Beyaz gürültünün farkının ACF'si (lag 1, 2):", np.round(acf(np.diff(w), nlags=2)[1:], 3))
print("   varyans: orijinal", round(w.var(), 2), " fark", round(np.diff(w).var(), 2))

# 5) gerçek veri: ABD reel GSYH (çeyreklik, 1959-2009)
gdp = sm.datasets.macrodata.load_pandas().data["realgdp"]
lg = np.log(gdp.values)
for ad, y, reg in [("log GSYH", lg, "ct"), ("log GSYH farkı (büyüme)", np.diff(lg), "c")]:
    print(f"\n5) {ad}: ADF p={adfuller(y, regression=reg, autolag='AIC')[1]:.3f}  KPSS p={kpss(y, regression=reg, nlags='auto')[1]:.3f}")
print("   ortalama çeyreklik büyüme: %", round(100 * np.diff(lg).mean(), 2))
```

Çıktı:

```
1) %5 düzeyinde H0'ı reddetme oranı (ADF H0: birim kök var; KPSS H0: durağan)
            seri  ADF c  ADF ct  KPSS c  KPSS ct
   beyaz gürültü   1.00    1.00    0.07     0.05
     AR(1) φ=0,8   0.97    0.96    0.13     0.22
rastgele yürüyüş   0.06    0.06    0.80     0.84
   trend-durağan   0.00    1.00    1.00     0.07

2) Sahte regresyon (1000 deneme, n=100)
   seviyelerde 'anlamlı' eğim oranı: 0.765  ortalama R²: 0.24  R²>0,5 oranı: 0.173
   farklarda 'anlamlı' eğim oranı: 0.046

3) ADF (sabitli) %5'te reddetme oranı, 300 deneme
      n=50  n=100  n=250  n=1000
φ                               
1.00  0.05   0.07   0.04    0.05
0.99  0.04   0.05   0.05    0.34
0.95  0.08   0.10   0.42    1.00
0.90  0.09   0.23   0.87    1.00
0.80  0.16   0.46   0.99    1.00

4) Beyaz gürültünün farkının ACF'si (lag 1, 2): [-0.496 -0.01 ]
   varyans: orijinal 1.04  fark 2.14

5) log GSYH: ADF p=0.389  KPSS p=0.013

5) log GSYH farkı (büyüme): ADF p=0.000  KPSS p=0.100
   ortalama çeyreklik büyüme: % 0.78
```

Sonuçlardan çıkanlar:

- **Dört seri türü:** beyaz gürültü ve $\phi = 0{,}8$ olan AR(1) için ADF birim kökü %96–100 oranında reddediyor. KPSS beyaz gürültüde beklenen düzeyde (%5–7) yanlış red yaparken AR(1)'de bu oran %13–22'ye çıkıyor; kalıcılık arttıkça KPSS fazla reddetme eğilimine giriyor. Rastgele yürüyüşte ADF yalnızca %6 yanlış red yapıyor, KPSS %80–84 doğru red yapıyor. Trend-durağan seride sonuç tamamen regresyon terimlerine bağlı: sabitli ADF %0, sabit + trendli ADF %100 reddediyor.
- **Sahte regresyon:** iki bağımsız rastgele yürüyüşün regresyonunda eğim denemelerin %77'sinde "anlamlı", ortalama $R^2$ 0,24 ve denemelerin %17'sinde $R^2 > 0{,}5$. Farklar alınınca anlamlı çıkma oranı %4,6'ya iniyor.
- **ADF'nin gücü:** $\phi = 1$ satırında red oranları %4–7, yani test boyutunu koruyor. $\phi = 0{,}95$'te 100 gözlemle güç %10, 250 gözlemle %42, 1000 gözlemle %100. $\phi = 0{,}99$'da 1000 gözlemle bile %34. Gücü belirleyen, $\phi$'nin 1'den uzaklığı ile serinin uzunluğunun çarpımıdır.
- **Fazla fark alma:** beyaz gürültünün farkında birinci gecikme otokorelasyonu −0,496 (teorik −0,5), ikinci gecikmede −0,01 (teorik 0); varyans 1,04'ten 2,14'e çıkıyor (teorik iki kat).
- **ABD reel GSYH:** log GSYH'de ADF (sabit + trend) birim kökü reddedemiyor ($p = 0{,}39$), KPSS trend-durağanlığı reddediyor ($p = 0{,}013$): iki test de fark-durağan diyor. Log farkta, yani çeyreklik büyüme oranında, ADF birim kökü reddediyor ($p < 0{,}001$), KPSS durağanlığı reddetmiyor ($p \ge 0{,}10$). Ortalama çeyreklik büyüme %0,78, yıllık yaklaşık %3,2. Bu, makroekonomide "GSYH'ye gelen şoklar kalıcıdır" görüşüyle tutarlı bir sonuçtur.

**Kısaca:** testler gerçek birim kökte boyutlarını koruyor ama $\phi$ 1'e yakınken gücü düşük; bağımsız trendli seriler arasında regresyon dörtte üç oranında yanıltıcı; fazla fark alma −0,5'lik yapay korelasyon yaratıyor ve GSYH log seviyede fark-durağan, büyüme oranında durağan çıkıyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Trendli seride testler hep birim kök diyor.** Regresyon terimlerine trend eklenmemiş olabilir. Çözüm: grafikte açık bir trend varsa ADF'yi `regression="ct"`, KPSS'yi `regression="ct"` ile çalıştır.

**ADF sonucu gecikme sayısına göre değişiyor.** Az gecikme otokorelasyonu emmez, çok gecikme gücü düşürür. Çözüm: gecikmeyi AIC ya da BIC ile seç (`autolag="AIC"`), sonucun birkaç gecikme değerinde değişip değişmediğine bak; karar sınırdaysa DF-GLS ve KPSS ile karşılaştır.

**Fark aldıktan sonra birinci gecikmede güçlü negatif otokorelasyon çıkıyor.** Seri muhtemelen fazla fark alınmıştır. Çözüm: bir fark eksiltip seriyi trend-durağan olarak modellemeyi dene; ACF'de birinci gecikmenin −0,5'e yakın olması bu durumun işaretidir.

**Varyans zamanla büyüyor ama ortalama sabit görünüyor.** Fark almak varyans sorununu çözmez. Çözüm: önce log ya da Box-Cox dönüşümü uygula, ardından durağanlık testini tekrarla.

**Testler çelişiyor: ADF de KPSS de reddediyor.** Seride bir yapısal kırılma ya da değişen varyans olabilir. Çözüm: seriyi çiz, kırılma tarihi aranırken Zivot-Andrews testini dene, kırılmayı bir kukla değişkenle modelle ya da seriyi kırılmanın öncesi ve sonrası olarak ayrı incele.

**Mevsimsel seride mevsimsel fark gerekip gerekmediği belli değil.** Sabit bir mevsim deseni deterministiktir ve mevsimsel kukla değişkenlerle ya da Fourier terimleriyle modellenebilir; kayan bir desen mevsimsel fark ister. Çözüm: OCSB ya da Canova-Hansen testiyle karar ver (`pmdarima.arima.nsdiffs`), gereksiz mevsimsel fark da fazla fark alma gibi yapay korelasyon yaratır.

**Model eğitirken tüm seri üzerinde test yapılıyor.** Durağanlık testi ya da fark dönüşümü bütün veriyle seçilirse gelecekteki bilgi modele sızabilir. Çözüm: dönüşüm kararlarını yalnızca eğitim dönemiyle ver ve [backtesting](#ts-backtest) sırasında her pencere için aynı kuralı uygula.

**Kısaca:** trendli seride trend terimini ekle, gecikme seçimine duyarlılığı kontrol et, fazla fark almanın işaretini tanı, varyans için log kullan, çelişkili sonuçlarda kırılma ara ve dönüşüm kararlarını yalnızca eğitim verisiyle ver.

## Kendini sına

<details><summary>1. Bir AR(1) sürecinde $c = 3$, $\phi = 0{,}7$ ve şokların varyansı 2'dir. Sürecin ortalaması, varyansı ve iki gecikmeli otokorelasyonu nedir?</summary>

Ortalama $3/(1-0{,}7) = 10$, varyans $2/(1-0{,}49) \approx 3{,}92$, iki gecikmeli otokorelasyon $0{,}7^2 = 0{,}49$'dur.
</details>

<details><summary>2. Bir rastgele yürüyüşte şokların varyansı 4'tür. 25. ve 100. adımdaki değerlerin varyansı nedir? 100. ve 125. adımlar arasındaki korelasyon nedir?</summary>

Varyanslar $25 \cdot 4 = 100$ ve $100 \cdot 4 = 400$'dür. Korelasyon $\sqrt{100/125} \approx 0{,}894$'tür. Aralarında 25 adım olmasına rağmen iki değer güçlü ilişkilidir.
</details>

<details><summary>3. ADF testinde $\hat\gamma = -0{,}12$, standart hata 0,05 bulunmuş; regresyonda sabit var, örneklem büyük. Normal tabloyla ve DF tablosuyla hangi sonuca varırsın?</summary>

$\tau = -0{,}12/0{,}05 = -2{,}4$. Normal tablosuyla −1,645'ten küçük olduğu için birim kök reddedilirdi. DF tablosunda sabitli kritik değer −2,86'dır; −2,4 bundan büyük olduğu için birim kök %5 düzeyinde reddedilemez. Normal tablosu yanlış bir "durağan" kararına götürürdü.
</details>

<details><summary>4. Beyaz gürültüden iki kez fark alınırsa birinci gecikmedeki otokorelasyon ne olur?</summary>

İki kez fark alınmış seri $\varepsilon_t - 2\varepsilon_{t-1} + \varepsilon_{t-2}$'dir. Varyansı $(1 + 4 + 1)\sigma^2 = 6\sigma^2$, birinci gecikme kovaryansı $(1\cdot(-2) + (-2)\cdot 1)\sigma^2 = -4\sigma^2$'dir. Otokorelasyon $-4/6 \approx -0{,}67$'dir; fark sayısı arttıkça yapay negatif korelasyon da güçlenir.
</details>

<details><summary>5. Ortalaması çıkarılmış dört değer 2, 1, −1, −2 olsun. KPSS istatistiğinin pay kısmındaki kısmi toplamların kareleri toplamı nedir? Aynı değerler 2, −2, 1, −1 sırasıyla gelseydi ne olurdu?</summary>

İlk sırada kısmi toplamlar 2, 3, 2, 0; kareleri toplamı $4 + 9 + 4 + 0 = 17$'dir. İkinci sırada kısmi toplamlar 2, 0, 1, 0; kareleri toplamı 5'tir. Varyans iki durumda da 2,5'tir; istatistik birincide $17/(16 \cdot 2{,}5) = 0{,}425$, ikincide $5/40 = 0{,}125$ olur. Değerler aynı kalırken uzun süre aynı işarette kalan sıralama, istatistiği yaklaşık 3,4 kat büyütür.
</details>

<details><summary>6. ADF birim kökü reddetmiyor, KPSS de durağanlığı reddetmiyor. Bu ne anlama gelir ve ne yaparsın?</summary>

Veri iki hipotez arasında karar verecek kadar bilgi taşımıyor; seri $\phi$'si 1'e yakın durağan bir seri olabilir. Daha uzun bir zaman aralığına ait veri toplamak, DF-GLS gibi daha güçlü bir test denemek ve konunun bilgisini (örneğin değişkenin sonsuza kadar sürüklenip sürüklenemeyeceğini) kullanmak gerekir. Tahmin açısından iki modeli de kurup [backtesting](#ts-backtest) ile karşılaştırmak pratik bir çözümdür.
</details>

<details><summary>7. Bir ürünün aylık satışları 2020'de 1000 adetten 2025'te 4000 adede çıkmış, mevsim dalgası da satışlarla birlikte büyümüş. Durağanlaştırmak için hangi dönüşümleri hangi sırayla uygularsın?</summary>

Önce log alınır; böylece büyüyen dalga ve büyüyen varyans sabit büyüklüğe iner. Ardından mevsim deseni sabitse mevsimsel fark ($\Delta_{12}$), trend için gerekirse bir de normal fark alınır. Her adımdan sonra ADF ve KPSS ile ACF incelenir; birinci gecikmede −0,5'e yakın bir otokorelasyon görülürse fazla fark alınmış demektir.
</details>

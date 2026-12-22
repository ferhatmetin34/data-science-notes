## Bu konu neden var?

**Zaman serisi**, aynı büyüklüğün eşit aralıklarla art arda ölçülmesiyle elde edilen ve sırası anlam taşıyan veridir. Bir mağazanın günlük satışı, bir şehrin saatlik elektrik tüketimi, bir hastanenin haftalık acil başvurusu ya da bir sensörün dakikalık sıcaklık ölçümü birer zaman serisidir. Sıradan bir tablo verisinde satırların yerini değiştirmek hiçbir şeyi bozmaz; zaman serisinde ise bugünkü değer dünkü değere bağlıdır ve sırayı karıştırmak bilginin çoğunu yok eder.

Bir zaman serisine ilk kez bakan biri çoğu zaman birbirine karışmış birkaç hareket görür: uzun vadede yavaş bir artış ya da azalış, her yıl aynı aylarda tekrarlanan inişler çıkışlar ve bunların üstünde düzensiz küçük oynamalar. **Ayrıştırma (decomposition)**, bir zaman serisini bu hareketlerin her birini ayrı ayrı gösteren bileşenlere bölme işlemidir. Ayrıştırma tek başına bir tahmin yöntemi değildir; seriyi anlamak, mevsim etkisinden arındırılmış rakamları yorumlamak, aykırı değerleri bulmak ve sonraki sayfalarda göreceğimiz modelleri ([durağanlık](#duraganlik), [exponential smoothing](#smoothing), [ARIMA](#arima)) doğru kurmak için yapılan ilk adımdır.

Ayrıştırmanın cevapladığı sorular gündelik işlerde sürekli karşımıza çıkar. "Aralık satışlarımız geçen aya göre %40 arttı; bu gerçek bir büyüme mi, yoksa her aralıkta olan bir şey mi?" sorusu ancak mevsim etkisi ayrılınca cevaplanır. Resmî istatistik kurumlarının yayımladığı "mevsim ve takvim etkilerinden arındırılmış" işsizlik ya da sanayi üretimi rakamları da tam olarak bu işlemin ürünüdür.

**Kısaca:** zaman serisi sırası önemli olan ölçümlerdir; ayrıştırma seriyi uzun vadeli yön, düzenli tekrar ve düzensiz kalıntı olarak parçalara ayırır ve hem yorumun hem de modellemenin ilk adımıdır.

## Bileşenler: trend, mevsimsellik, döngü ve artık

Klasik anlatımda bir zaman serisi dört parçanın birleşimi olarak düşünülür.

**Trend**, serinin uzun vadede izlediği genel yöndür; birkaç aylık ya da yıllık dalgalanmalar ayıklandığında geriye kalan yavaş değişen seviyedir. Trend düz bir çizgi olmak zorunda değildir; yavaşlayan bir büyüme, bir doyma eğrisi ya da bir kırılma da trenddir.

**Mevsimsellik (seasonality)**, sabit ve bilinen bir periyotla tekrarlanan düzenli desendir. Periyodu takvim belirler: aylık veride 12, çeyreklik veride 4, saatlik veride günlük desen için 24, haftalık desen için 168. Dondurma satışlarının her yaz yükselmesi, elektrik tüketiminin her akşam saat 19 civarında tepe yapması mevsimselliktir. Mevsimsel desenin periyoduna bu sayfada $m$ diyeceğiz.

**Döngü (cycle)**, periyodu sabit olmayan, genellikle birkaç yıla yayılan iniş çıkışlardır. Ekonomideki genişleme ve daralma dönemleri buna örnektir: bir sonraki daralmanın kaç yıl sonra geleceği bilinmez. Döngüyü mevsimsellikten ayıran şey periyodun sabit ve önceden bilinir olmamasıdır. Pratikte döngü ayrı bir bileşen olarak tahmin edilmez; trendle birlikte **trend-döngü** bileşeni içinde kalır.

**Artık (residual, remainder, irregular)**, trend ve mevsimsellik çıkarıldıktan sonra geriye kalan düzensiz kısımdır. İyi bir ayrıştırmada artık, belirgin bir desen taşımayan küçük oynamalardan oluşur. Artıkta hâlâ bir düzen (örneğin her yıl aynı ayda tekrarlanan bir sapma) görünüyorsa ayrıştırma bir şeyi kaçırmış demektir.

![Ayrıştırma](gorseller/19_ayristirma.png)

Yukarıdaki görselde en üstte gözlenen seri, altında sırasıyla trend, mevsimsel bileşen ve artık var. Gözlenen seri üç bileşenin toplamıdır; bileşenlerin ölçeklerine dikkat etmek gerekir, çünkü mevsimsel bileşenin dalgaları gözlenen serideki dalgalarla aynı büyüklüktedir, artık ise çok daha küçük bir aralıkta oynar.

**Kısaca:** trend yavaş değişen seviye, mevsimsellik sabit periyotlu tekrar, döngü periyodu belirsiz uzun dalgalanma, artık ise geriye kalan düzensiz kısımdır; döngü pratikte trendin içinde bırakılır.

### Mevsimselliği gözle görmek: seasonal subseries plot

Mevsimselliği görmenin en basit yolu **seasonal subseries plot** grafiğidir. Her mevsimin (ayın ya da çeyreğin) değerleri **ayrı bir küçük grafikte**, yıllara göre sırayla çizilir ve her birinin ortalaması yatay bir çizgiyle gösterilir.

Örnek: bir dondurmacının 3 yıllık çeyrek satışları (bin adet).

| Çeyrek | 1. yıl | 2. yıl | 3. yıl | Ortalama |
|---|---|---|---|---|
| Q1 | 20 | 22 | 24 | 22,0 |
| Q2 | 40 | 43 | 46 | 43,0 |
| Q3 | 70 | 72 | 75 | 72,3 |
| Q4 | 30 | 31 | 33 | 31,3 |

Grafikte dört küçük çizgi yan yana durur. İki şey hemen okunur:

- **Ortalama çizgileri farklı yüksekliktedir:** Q3 (yaz) 72, Q1 (kış) 22. Bu, mevsimselliğin kendisidir.
- **Her küçük çizgi kendi içinde yükselir:** her çeyrek bir öncekinden biraz daha iyi. Bu da trenddir. Bir çeyreğin çizgisi diğerlerinden farklı davranıyorsa (örneğin yalnızca Q3 düşüyorsa), mevsim deseni zamanla değişiyordur.

Python'da `statsmodels.graphics.tsaplots.month_plot` (aylık veri) ve `quarter_plot` (çeyrek veri) bu grafiği çizer.

## Toplamsal ve çarpımsal model

Bileşenlerin birbirine nasıl bağlandığı iki temel modelle ifade edilir. **Toplamsal (additive) model**, mevsim etkisinin ve artığın serinin seviyesinden bağımsız, sabit büyüklükte olduğunu varsayar. **Çarpımsal (multiplicative) model** ise mevsim etkisinin seviyeyle orantılı büyüdüğünü, yani yüzde olarak sabit kaldığını varsayar.

| Model | Formül | Ne zaman |
|---|---|---|
| Additive | $O_t = T_t+S_t+R_t$ | Mevsimsel dalga sabit büyüklükte |
| Multiplicative | $O_t = T_t\cdot S_t\cdot R_t$ | Dalga trendle birlikte büyüyor |
| Pseudoadditive | $O_t = T_t\,(S_t+R_t-1)$ | Multiplicative gerekli ama seride sıfıra yakın değer var |

**Terimler:**
- $O_t$: $t$ anında gözlenen değer (observed). Bazı kaynaklar $y_t$ yazar; aynı şeydir.
- $T_t$: $t$ anındaki trend (trend-döngü) değeri; gözlenen değerle aynı birimdedir.
- $S_t$: $t$ anındaki mevsim etkisi. Toplamsal modelde birimi gözlenen değerle aynıdır (örneğin "aralıkta ortalamadan 20 bin TL fazla"); çarpımsal modelde birimsiz bir orandır (örneğin "aralıkta ortalamanın 1,25 katı").
- $R_t$: artık. Toplamsal modelde sıfır etrafında, çarpımsal modelde 1 etrafında oynar.
- $t$: zaman indeksi (1, 2, 3, …); gerçek tarih değil, sıra numarasıdır.

Toplamsal modelde bir yıl boyunca mevsim etkilerinin toplamı sıfır kabul edilir: $\sum_{j=1}^{m} S_j = 0$. Bu bir normalleştirme kuralıdır; mevsim etkisi "ortalama seviyeden sapma" olarak tanımlandığı için sapmaların toplamı sıfır olmalıdır. Çarpımsal modelde aynı kural oranların ortalamasının 1 olmasıdır: $\frac{1}{m}\sum_j S_j = 1$.

Çarpımsal modelin önemli bir özelliği, logaritma alınınca toplamsala dönüşmesidir:

$$\log O_t = \log T_t + \log S_t + \log R_t$$

Logaritmanın çarpımı toplama çevirmesi ($\log(ab) = \log a + \log b$) sayesinde çarpımsal bir seri log ölçeğinde toplamsal yöntemlerle ayrıştırılabilir ve sonuçlar üstel fonksiyonla geri çevrilir. Bu dönüşümün bir yan etkisi de vardır: çarpımsal seride gürültü de seviyeyle büyür, log ölçeğinde ise sabit büyüklüğe iner. Log'un daha genel hâli **Box-Cox dönüşümüdür**: $w_t = (O_t^{\lambda} - 1)/\lambda$ ($\lambda \ne 0$), $\lambda = 0$ için $w_t = \log O_t$. Burada $\lambda$ dönüşümün gücünü belirler: $\lambda = 1$ seriyi değiştirmez (yalnızca 1 çıkarır), $\lambda = 0{,}5$ karekök benzeri hafif bir sıkıştırma, $\lambda = 0$ ise log'dur. $\lambda$ genellikle mevsimsel dalganın büyüklüğünü seviyeden bağımsız hâle getiren değer olarak seçilir.

**Sahte toplamsal (pseudoadditive)** model, çarpımsal yapının gerektiği ama serinin bazı dönemlerde sıfıra çok yaklaştığı durumlar için geliştirilmiştir (örneğin kışın neredeyse hiç satılmayan bir ürün). Çarpımsal modelde sıfıra yakın bir değer, mevsim oranının sıfıra yaklaşmasına ve log almanın imkânsızlaşmasına yol açar; sahte toplamsal model mevsim ve artık etkisini oran olarak tutar ama onları toplayarak bu sorunu yumuşatır.

Hangi modelin uygun olduğunu anlamanın en basit yolu seriyi çizmektir: dalgaların yüksekliği yıllar geçtikçe aynı kalıyorsa toplamsal, seviyeyle birlikte büyüyorsa çarpımsal model uygundur. Daha nesnel bir kontrol, her yıl için mevsimsel dalganın genliğini (en yüksek ile en düşük ay arasındaki farkı) o yılın ortalamasına karşı çizmektir: genlik ortalamayla doğru orantılı büyüyorsa çarpımsal yapı vardır.

**Kısaca:** toplamsal modelde mevsim etkisi sabit bir miktar, çarpımsal modelde sabit bir orandır; çarpımsal model log alınarak toplamsala çevrilir ve sıfıra yakın değerler varsa sahte toplamsal model kullanılır.

## Trendi hareketli ortalamayla bulmak

**Hareketli ortalama (moving average)**, her zaman noktasında o noktanın etrafındaki sabit sayıda değerin ortalamasını alan bir yumuşatma işlemidir. Bir serinin $k$ noktalı merkezî hareketli ortalaması, $t$ anında $t$'nin iki yanındaki değerlerin ortalamasıdır:

$$\hat T_t = \frac{1}{k}\sum_{j=-(k-1)/2}^{(k-1)/2} y_{t+j}$$

**Terimler:**
- $\hat T_t$: $t$ anı için trend tahmini; şapka işareti bunun bir tahmin olduğunu gösterir.
- $k$: ortalamaya giren gözlem sayısı (pencere genişliği); burada tek sayıdır, böylece pencere $t$'nin tam ortasında durur.
- $y_{t+j}$: $t$'den $j$ adım ötedeki gözlem; $j$ negatifse geçmiş, pozitifse gelecek değer.

Hareketli ortalamanın trendi bulmadaki mantığı şudur: bir pencere tam bir mevsim periyodunu kaplarsa, pencerenin içinde her mevsim (her ay ya da her çeyrek) tam bir kez yer alır. Toplamsal modelde mevsim etkilerinin toplamı sıfır olduğu için bu etkiler ortalamada birbirini götürür ve geriye trend ile azalmış gürültü kalır.

Burada bir sorun vardır: aylık veride periyot 12, çeyreklik veride 4'tür; yani çift sayıdır. Çift genişlikte bir pencerenin ortası iki gözlemin arasına düşer; 4 çeyreklik bir ortalama "ikinci ile üçüncü çeyreğin arası" için bir değer üretir. Çözüm, ardışık iki 4'lü ortalamanın bir kez daha ortalamasını almaktır. Buna **2×4 hareketli ortalama** (aylıkta 2×12) denir ve ağırlıkları açıkça yazılabilir:

$$\hat T_t = \frac{1}{2}\left[\frac{y_{t-2}+y_{t-1}+y_t+y_{t+1}}{4} + \frac{y_{t-1}+y_t+y_{t+1}+y_{t+2}}{4}\right] = \frac{1}{8}y_{t-2} + \frac{1}{4}y_{t-1} + \frac{1}{4}y_t + \frac{1}{4}y_{t+1} + \frac{1}{8}y_{t+2}$$

**Terimler:**
- İlk köşeli parantez içindeki iki kesir: $t-2$'den $t+1$'e ve $t-1$'den $t+2$'ye uzanan iki ayrı 4'lü ortalama.
- $1/8$ ağırlıkları: pencerenin iki ucundaki gözlemler aynı çeyreğe (bir yıl arayla) düşer; her biri yarım ağırlık alarak o çeyreğe toplamda tam bir çeyreklik ağırlık verir.
- $1/4$ ağırlıkları: ortadaki üç gözlem; her biri farklı bir çeyrektir.

Bu yazılış, neden mevsim etkisinin yok olduğunu açıkça gösterir. Pencerede $t-2$ ile $t+2$ aynı çeyrektir ve ağırlıkları toplamı $1/8 + 1/8 = 1/4$'tür; diğer üç çeyreğin her biri de $1/4$ ağırlık alır. Dört çeyreğin her biri toplamda eşit ($1/4$) ağırlık aldığı için, toplamı sıfır olan mevsim etkileri ortalamada tamamen kaybolur. Aynı hesap aylık veride 2×12 ortalama için de geçerlidir: uçlardaki iki gözlem $1/24$, ortadaki on bir gözlem $1/12$ ağırlık alır.

Hareketli ortalama gürültüyü de azaltır. Gürültü terimleri birbirinden bağımsız ve varyansı $\sigma^2$ ise, ağırlıklı bir ortalamanın gürültü varyansı ağırlıkların kareleri toplamıyla orantılıdır: $\text{Var}(\sum_j w_j \varepsilon_{t+j}) = \sigma^2 \sum_j w_j^2$. 2×4 ortalamada bu toplam $2 \cdot (1/8)^2 + 3 \cdot (1/4)^2 = 0{,}219$'dur; yani gürültünün varyansı yaklaşık beşte bire iner. Bunun bedeli iki taneidir. Birincisi, serinin başında ve sonunda yarım pencere kadar gözlemin trendi hesaplanamaz (2×4 için başta ve sonda ikişer, 2×12 için altışar gözlem). İkincisi, trendde ani bir kırılma varsa ortalama onu birkaç döneme yayarak yumuşatır.

**Kısaca:** periyot uzunluğunda merkezî bir hareketli ortalama her mevsime eşit ağırlık verdiği için mevsim etkisini sıfırlar ve trendi bırakır; periyot çift sayıysa 2×m ortalama kullanılır ve uç gözlemler yarım ağırlık alır.

## Klasik ayrıştırma

**Klasik ayrıştırma**, trendi 2×m hareketli ortalamayla bulan, mevsim etkisini her mevsimin trendden ortalama sapması olarak hesaplayan ve kalanı artık sayan, 1920'lerden beri kullanılan en basit ayrıştırma yöntemidir. Toplamsal sürümün adımları şöyledir:

1. Trendi 2×m merkezî hareketli ortalamayla tahmin et: $\hat T_t$.
2. Seriden trendi çıkar: $D_t = y_t - \hat T_t$. Buna **trendden arındırılmış seri** denir; içinde yalnızca mevsim etkisi ve artık kalır.
3. Her mevsim için (örneğin bütün ocak ayları için) $D_t$ değerlerinin ortalamasını al. Bu ortalamalara **ham mevsim indeksleri** denir.
4. Ham indekslerin toplamı tam sıfır çıkmayabilir; her birinden indekslerin ortalamasını çıkararak toplamlarını sıfıra eşitle. Bunlar $\hat S_j$ mevsim indeksleridir ve her yıl aynen tekrarlanır.
5. Artığı hesapla: $\hat R_t = y_t - \hat T_t - \hat S_t$.

Çarpımsal sürümde 2. adımda çıkarma yerine bölme yapılır ($D_t = y_t / \hat T_t$), 4. adımda indeksler ortalamaları 1 olacak şekilde ölçeklenir ve 5. adımda $\hat R_t = y_t / (\hat T_t \hat S_t)$ olur.

### Çözümlü örnek: bir sahil otelinin konaklamaları

Bir sahil otelinin üç yıllık çeyreklik konaklama sayıları (bin gece) şöyle olsun:

| Yıl | Ç1 (ocak–mart) | Ç2 (nisan–haziran) | Ç3 (temmuz–eylül) | Ç4 (ekim–aralık) |
|---|---|---|---|---|
| 2023 | 30 | 52 | 70 | 40 |
| 2024 | 34 | 58 | 78 | 44 |
| 2025 | 38 | 62 | 84 | 48 |

Gözle bakınca iki şey hemen görünüyor: her yıl yaz çeyreği en kalabalık, kış çeyreği en sakin; bir de her yıl aynı çeyrek bir öncekinden biraz yüksek. Ayrıştırma bu iki izlenimi sayıya çeviriyor.

**1. adım, trend.** 2×4 ortalamayı ilk hesaplayabileceğimiz nokta 2023 Ç3'tür, çünkü iki önceki ve iki sonraki gözleme ihtiyaç var:

$$\hat T_{2023Ç3} = \tfrac{1}{8}\cdot 30 + \tfrac{1}{4}(52 + 70 + 40) + \tfrac{1}{8}\cdot 34 = 3{,}75 + 40{,}5 + 4{,}25 = 48{,}5$$

Aynı hesap bir çeyrek kaydırılarak sürdürülür. 2023 Ç3'ten 2025 Ç2'ye kadar trend değerleri 48,5; 49,75; 51,5; 53; 54; 55; 56,25; 57,5 çıkar. İlk iki ve son iki çeyrekte trend yoktur. Trend çeyrek başına yaklaşık 1,3 bin gece artıyor.

**2. adım, trendden arındırma.** Her gözlemden trendi çıkarıyoruz. Örneğin 2023 Ç3 için $70 - 48{,}5 = 21{,}5$, 2023 Ç4 için $40 - 49{,}75 = -9{,}75$. Bütün değerler: 21,5; −9,75; −17,5; 5; 24; −11; −18,25; 4,5.

**3. adım, ham indeksler.** Aynı çeyreğe düşen değerlerin ortalamasını alıyoruz. Ç1 için iki değer var (−17,5 ve −18,25), ortalaması −17,875; Ç2 için (5 ve 4,5) 4,75; Ç3 için (21,5 ve 24) 22,75; Ç4 için (−9,75 ve −11) −10,375.

**4. adım, normalleştirme.** Bu dört sayının toplamı −0,75'tir; ortalaması −0,1875. Her birinden bu ortalamayı çıkarınca mevsim indeksleri Ç1 = −17,69, Ç2 = 4,94, Ç3 = 22,94, Ç4 = −10,19 olur ve toplamları tam sıfırdır. Yorumu açıktır: trend seviyesine göre yaz çeyreğinde yaklaşık 23 bin gece fazla, kış çeyreğinde yaklaşık 18 bin gece eksik konaklama olur.

**5. adım, artık.** 2023 Ç3 için $70 - 48{,}5 - 22{,}94 = -1{,}44$; 2024 Ç3 için $78 - 54 - 22{,}94 = 1{,}06$. Bütün artıklar −1,44 ile 1,06 arasındadır. Gözlemlerin 30 ile 84 arasında değiştiği düşünülürse bu çok küçük bir kalıntıdır: seriyi trend ve sabit bir mevsim deseni neredeyse tamamen açıklıyor.

Aynı veriyi çarpımsal modelle ayrıştırırsak mevsim oranları Ç1 = 0,668, Ç2 = 1,086, Ç3 = 1,444, Ç4 = 0,802 çıkar. Yani yaz çeyreği trend seviyesinin %44 üstünde, kış çeyreği %33 altındadır. Bu sayıları Python'daki `seasonal_decompose` fonksiyonuyla doğruladık; elle bulunan trend, indeks ve artık değerleri birebir aynıdır.

**Mevsimden arındırılmış seri (seasonally adjusted)**, gözlenen seriden mevsim bileşeninin çıkarılmasıyla elde edilir: $y_t - \hat S_t$. Otel örneğinde 2025 Ç3'ün 84 bin gecesi mevsimden arındırılınca $84 - 22{,}94 = 61{,}06$ olur; 2025 Ç2'nin 62 bin gecesi ise $62 - 4{,}94 = 57{,}06$. Ham rakamlara bakan biri yazın 22 bin gecelik bir sıçrama görür; arındırılmış rakam ise bunun neredeyse tamamının her yaz olan bir şey olduğunu, gerçek artışın yaklaşık 4 bin gece olduğunu söyler.

**Kısaca:** klasik ayrıştırma trendi hareketli ortalamayla, mevsim etkisini her mevsimin ortalama sapmasıyla bulur; otel örneğinde yaz çeyreği trendin 23 bin gece üstünde, kalıntı ise ±1,5 bin gecenin altında kalıyor.

### Klasik yöntemin varsayımları, sınırlamaları ve çözümleri

Klasik ayrıştırma basit olduğu kadar katı varsayımlar taşır. Her birinin pratikte nasıl sorun çıkardığını ve neyle çözüldüğünü bilmek gerekir.

**Mevsim deseni her yıl aynıdır.** Yöntem her çeyrek için tek bir indeks hesaplar ve onu bütün yıllara uygular. Oysa tüketici alışkanlıkları değişir: on yıl önce kasımda olmayan bir indirim günü bugün kasım satışlarını belirgin biçimde yükseltebilir. Çözüm, mevsim deseninin yavaşça değişmesine izin veren yöntemlerdir: STL, X-11 ya da SEATS.

**Serinin başında ve sonunda trend yoktur.** Aylık veride ilk ve son altı ayın trendi hesaplanamaz. Bu özellikle can sıkıcıdır, çünkü en çok merak edilen şey en son dönemdir. Çözüm, uçlarda daha kısa ya da asimetrik pencereler kullanan yöntemlerdir; STL'nin loess yumuşatması uçlarda da değer üretir, X-13ARIMA-SEATS ise serinin sonunu ARIMA tahminiyle uzatıp sonra yumuşatır.

**Aykırı değerlere karşı hassastır.** Tek bir olağanüstü değer hem hareketli ortalamaya hem de o mevsimin ortalama sapmasına girer ve aynı aya düşen bütün yılların mevsim indeksini kaydırır. Python bölümündeki deneyde tek bir +60'lık sıçrama, diğer beş haziranın mevsim değerini ortalama 10,6 birim yukarı çekti. Çözüm, ortalama yerine ağırlıkları aykırı değerlerde küçülen robust yöntemlerdir: robust STL bu sızıntıyı −0,25'e indirdi.

**Trenddeki ani kırılmaları yayar.** Bir fiyat değişikliği ya da bir rakibin açılması seviyede ani bir düşüşe yol açarsa, hareketli ortalama bunu 13 aya yayar ve kırılmanın çevresinde yapay artıklar üretir. Çözüm, kırılmayı bilinen bir olay olarak ayrı bir değişkenle modellemek ([ARIMAX](#arima) ya da [Prophet](#prophet)'teki değişim noktaları gibi) ya da ayrıştırmayı kırılmanın öncesi ve sonrası için ayrı yapmaktır.

**Tek bir mevsim periyodu varsayar.** Saatlik elektrik tüketiminde hem günlük (24 saat) hem haftalık (168 saat) desen vardır. Klasik yöntem bunlardan yalnızca birini ayırabilir. Çözüm, birden çok periyodu sırayla ayıran MSTL'dir.

**Kısaca:** klasik ayrıştırma mevsim desenini sabit sayar, serinin uçlarını kaybeder, aykırı değerlere hassastır ve tek periyotla çalışır; bu sorunların her birinin çözümü STL, robust ağırlıklar, X-13ARIMA-SEATS ve MSTL gibi yöntemlerdir.

## STL: loess ile mevsim ve trend ayrıştırması

**STL (Seasonal and Trend decomposition using Loess)**, Cleveland ve arkadaşlarının 1990'da önerdiği, trendi ve mevsim bileşenini yerel ağırlıklı regresyonla (loess) yinelemeli olarak tahmin eden toplamsal bir ayrıştırma yöntemidir. Klasik yöntemden üç önemli farkı vardır: mevsim deseni yıldan yıla yavaşça değişebilir, serinin başında ve sonunda da trend değeri üretilir ve isteğe bağlı robust ağırlıklarla aykırı değerlerin etkisi bastırılır.

### Yapı taşı: loess

**Loess (locally estimated scatterplot smoothing)**, her nokta için yalnızca o noktanın yakınındaki gözlemleri kullanan, yakındaki gözlemlere daha çok ağırlık veren küçük bir ağırlıklı doğrusal regresyon kurup o regresyonun o noktadaki değerini yumuşatılmış değer kabul eden bir yöntemdir. Bir haritada bir köyün rakımını tahmin ederken uzaktaki dağları değil yalnızca köyün çevresindeki ölçümleri kullanmak ve en yakındakilere en çok güvenmek gibidir.

$x_0$ noktasındaki loess tahmini, aşağıdaki ağırlıklı kareler toplamını en küçük yapan $a$ ve $b$ ile $\hat f(x_0) = a$ olarak bulunur:

$$\min_{a, b} \sum_{i \in N_q(x_0)} w_i(x_0)\,\big(y_i - a - b\,(x_i - x_0)\big)^2, \qquad w_i(x_0) = \left(1 - \left|\frac{x_i - x_0}{h}\right|^3\right)^3$$

**Terimler:**
- $N_q(x_0)$: $x_0$'a en yakın $q$ gözlemin kümesi; $q$ yumuşatmanın genişliğini belirler. $q$ büyüdükçe daha çok gözlem ortalamaya girer ve eğri düzleşir.
- $w_i(x_0)$: $i$. gözlemin ağırlığı. Bu fonksiyona **tricube (üçlü küp) ağırlığı** denir: $x_0$'daki gözlem 1, pencerenin kenarındaki gözlem 0 ağırlık alır ve aradaki geçiş yumuşaktır.
- $h$: $x_0$ ile $q$ komşunun en uzağı arasındaki mesafe; ağırlıkların sıfıra indiği sınır.
- $a$, $b$: yerel doğrunun $x_0$'daki seviyesi ve eğimi. $x_i - x_0$ yazıldığı için $a$ doğrudan doğrunun $x_0$'daki değeridir.

Doğrusal regresyon yerine yerel bir doğru kullanmanın faydası, serinin uçlarında ortaya çıkar. Basit bir hareketli ortalama serinin son noktasında yalnızca geçmiş gözlemleri ortalar ve artan bir trendi sistematik olarak düşük tahmin eder; yerel doğru ise eğimi de tahmin ettiği için uçta bu yanlılığı büyük ölçüde giderir. Bu, STL'nin serinin sonuna kadar trend üretebilmesinin teorik nedenidir.

### İç döngü: mevsim ve trendin dönüşümlü tahmini

STL'nin iç döngüsü, trend bilinirse mevsimin, mevsim bilinirse trendin kolayca bulunabileceği fikrine dayanır ve ikisini birkaç tur dönüşümlü olarak iyileştirir. İlk turda trend sıfır kabul edilir. Her tur şu adımlardan oluşur:

1. **Trendden arındırma:** $y_t - T_t$ hesaplanır.
2. **Alt seri yumuşatması:** arındırılmış seri, her mevsim için ayrı bir **alt seriye (cycle-subseries)** bölünür; aylık veride bu 12 alt seri demektir (bütün ocaklar, bütün şubatlar…). Her alt seri kendi içinde loess ile yumuşatılır. Mevsim deseninin yıldan yıla değişebilmesi bu adımdan gelir: ocak değerleri yıllar boyunca yavaşça artıyorsa loess bu artışı izler. Bu adımdaki pencere genişliği $n_s$ (statsmodels'ta `seasonal`) ne kadar büyükse mevsim deseni o kadar sabit kalır.
3. **Alçak geçiren süzgeç (low-pass filter):** yumuşatılmış alt seriler yan yana konunca içlerinde trendden sızmış yavaş bir hareket kalabilir. Bu yavaş kısım, art arda iki $m$'lik ve bir 3'lük hareketli ortalama ve ardından bir loess ile bulunur ve çıkarılır. Geriye saf mevsim bileşeni $S_t$ kalır.
4. **Mevsimden arındırma:** $y_t - S_t$ hesaplanır.
5. **Trend yumuşatması:** mevsimden arındırılmış seri loess ile yumuşatılarak yeni trend $T_t$ bulunur. Bu adımdaki pencere $n_t$ (statsmodels'ta `trend`) trendin ne kadar esnek olacağını belirler; Cleveland ve arkadaşlarının önerdiği varsayılan değer $n_t = \lceil 1{,}5\,m / (1 - 1{,}5/n_s) \rceil$'dir ve aylık veride $n_s = 7$ için 23 aya karşılık gelir.

### Dış döngü: robust ağırlıklar

İç döngü tamamlanınca artık $R_t = y_t - T_t - S_t$ hesaplanır. Robust STL, büyük artığı olan gözlemleri aykırı değer kabul edip bir sonraki turda onların ağırlığını küçültür. Ağırlıklar **bisquare (çift kare) fonksiyonuyla** hesaplanır:

$$\rho_t = B\!\left(\frac{|R_t|}{6\,\text{medyan}(|R|)}\right), \qquad B(u) = \begin{cases} (1 - u^2)^2 & |u| < 1 \\ 0 & |u| \ge 1 \end{cases}$$

**Terimler:**
- $\rho_t$: $t$. gözlemin robust ağırlığı; 0 ile 1 arasındadır ve bir sonraki iç döngüde loess ağırlıklarıyla çarpılır.
- $\text{medyan}(|R|)$: artıkların mutlak değerlerinin medyanı; artıkların "tipik" büyüklüğünün aykırı değerlerden etkilenmeyen bir ölçüsü.
- $6\,\text{medyan}(|R|)$: kesme eşiği. Artığı bu eşiğin üstünde olan gözlem sıfır ağırlık alır, yani bir sonraki turda hiç dikkate alınmaz. Normal dağılımda medyan mutlak sapma yaklaşık $0{,}67\sigma$ olduğu için eşik yaklaşık $4\sigma$'dır.
- $B(u)$: bisquare fonksiyonu; küçük artıklarda 1'e yakın, eşiğe yaklaştıkça yumuşakça sıfıra iner.

Bu fikir, istatistikte **yinelemeli yeniden ağırlıklandırılmış en küçük kareler (IRLS)** olarak bilinen genel yaklaşımın bir örneğidir: önce sıradan bir tahmin yapılır, büyük artıklı gözlemlerin ağırlığı azaltılır ve tahmin tekrarlanır. Sonuçta aykırı değer mevsim ve trend bileşenlerine sızmaz; tamamen artıkta kalır ve oradan kolayca bulunur.

### Birden çok mevsim: MSTL

**MSTL (Multiple STL)**, birden çok mevsim periyodu olan serileri, her periyodu kısadan uzuna doğru sırayla STL ile ayırarak ve bu işlemi birkaç tur tekrarlayarak ayrıştıran bir genellemedir. Saatlik elektrik yükünde önce 24 saatlik günlük desen, sonra 168 saatlik haftalık desen ayrılır; her turda bir desen tahmin edilirken diğerleri seriden çıkarılmış olarak kullanılır. Python deneyinde gerçek günlük genliği 160, hafta içi ile hafta sonu farkı 40 olan bir seride MSTL bu değerleri 161,5 ve 41,0 olarak buldu.

**Kısaca:** STL her mevsim alt serisini ve mevsimden arındırılmış seriyi loess ile yumuşatarak trendi ve mevsimi dönüşümlü bulur; robust sürüm büyük artıklı gözlemlerin ağırlığını bisquare fonksiyonuyla düşürür, MSTL ise birden çok periyodu sırayla ayırır.

## Trendin ve mevsimselliğin gücü

Ayrıştırma yapıldıktan sonra "bu seride trend ne kadar belirgin, mevsimsellik ne kadar güçlü?" sorusu sayısal olarak cevaplanabilir. Wang, Smith ve Hyndman'ın (2006) önerdiği ölçüler, bir bileşenin artığa göre ne kadar baskın olduğunu varyans oranlarıyla ifade eder:

$$F_T = \max\!\left(0,\; 1 - \frac{\text{Var}(R_t)}{\text{Var}(T_t + R_t)}\right), \qquad F_S = \max\!\left(0,\; 1 - \frac{\text{Var}(R_t)}{\text{Var}(S_t + R_t)}\right)$$

**Terimler:**
- $F_T$: trend gücü; 0 ile 1 arasındadır. 1'e yakınsa mevsimden arındırılmış seride oynamanın neredeyse tamamı trendden gelir.
- $F_S$: mevsim gücü; 1'e yakınsa trendden arındırılmış seride oynamanın neredeyse tamamı düzenli mevsim deseninden gelir.
- $\text{Var}(T_t + R_t)$: mevsimden arındırılmış serinin varyansı.
- $\text{Var}(S_t + R_t)$: trendden arındırılmış serinin varyansı.
- $\max(0, \cdot)$: artığın varyansı bileşenin varyansından büyük çıkarsa oran negatif olabilir; bu durumda güç sıfır kabul edilir.

Mantık şudur: trend güçlüyse $T_t + R_t$ büyük bir aralıkta değişir ve artığın varyansı onun yanında küçük kalır. Trend yoksa $T_t + R_t$ neredeyse yalnızca artıktan oluşur ve oran 1'e yaklaşır, güç sıfıra iner.

Otel örneğinde trendin hesaplandığı sekiz çeyreğin artıklarının varyansı 0,62, mevsimden arındırılmış serinin varyansı 10,61, trendden arındırılmış serinin varyansı 276,9'dur. Buradan $F_T = 1 - 0{,}62/10{,}61 = 0{,}94$ ve $F_S = 1 - 0{,}62/276{,}9 = 0{,}998$ bulunur. Mevsimsellik neredeyse kusursuz; trend de güçlü ama mevsim kadar baskın değil, çünkü üç yıllık seride trend toplam 9 bin gece arttı, mevsim dalgası ise 40 bin gecelik bir aralıkta gidip geliyor.

Bu ölçüler pratikte çok sayıda seriyle çalışırken işe yarar. Bir perakendecinin 5000 ürününün satış serilerini mevsim gücüne göre sıralamak, hangi ürünlerde mevsimsel bir model gerektiğini, hangilerinde basit bir ortalamanın yeteceğini hızla gösterir.

**Kısaca:** trend ve mevsim gücü, ilgili bileşenin artığa göre ne kadar baskın olduğunu 0 ile 1 arasında bir sayıyla ölçer; otel serisinde mevsim gücü 0,998, trend gücü 0,94'tür.

## Deterministik ve stokastik trend

Buraya kadar trendi "yumuşatılınca kalan şey" olarak tanımladık. Zaman serisi teorisinde trendin iki farklı anlamı vardır ve hangisinin geçerli olduğu, hangi modelin seçileceğini belirler.

**Deterministik trend**, zamanın sabit bir fonksiyonu olan trenddir: $y_t = \beta_0 + \beta_1 t + \varepsilon_t$ gibi. Seri bu doğrunun çevresinde oynar ve sapmalar kalıcı değildir; bir şok bir süre sonra söner ve seri doğruya geri döner. Bu bakış açısı mevsimselliği de deterministik modellerle ifade eder: her ay için ayrı bir sabit (mevsimsel ortalamalar modeli) ya da sinüs ve kosinüs terimleri (kosinüs trendi) bir regresyonla tahmin edilir. Bu yaklaşımda ayrıştırma, aslında bir regresyonun katsayılarını tahmin etmektir.

**Stokastik trend**, rastgele şokların birikmesiyle oluşan trenddir. En basit örneği **rastgele yürüyüştür (random walk)**: $y_t = y_{t-1} + \varepsilon_t$. Burada her şok seriye kalıcı olarak eklenir ve seri geri dönecek bir doğruya sahip değildir. Borsa endeksleri ve birçok makroekonomik seri bu tür davranış gösterir. Stokastik trendli bir seriye düz bir doğru uydurmak yanıltıcıdır; doğru seri bir doğrunun etrafında değil, kendi geçmişinin etrafında dolaşır.

İki trend türü kısa bir grafiğe bakınca birbirine çok benzeyebilir. Aralarındaki farkı test etmek (birim kök testleri) ve stokastik trendi fark alarak gidermek bir sonraki sayfanın, [durağanlık](#duraganlik) sayfasının konusudur. Ayrıştırma açısından sonuç şudur: STL ve klasik yöntem iki trend türünü de "yumuşak bir eğri" olarak gösterir ve aralarında ayrım yapmaz; tahmin aşamasında ise bu ayrım çok önemlidir, çünkü deterministik trend geleceğe doğru uzatılabilir, stokastik trendin geleceği ise belirsizdir ve tahmin aralığı zamanla genişler.

**Kısaca:** deterministik trend zamanın sabit bir fonksiyonudur ve şoklar söner; stokastik trend şokların birikimidir ve şoklar kalıcıdır; ayrıştırma ikisini ayırt etmez, bu ayrım durağanlık testleriyle yapılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Mevsimselliğin modellenmesi | Klasik zaman serisi kitapları mevsimselliği deterministik regresyon terimleriyle (aylık sabitler, kosinüsler) ya da mevsimsel ARIMA ile ele alır ve ayrıştırmayı bir ön analiz aracı sayar; Tahmin ders kitapları ayrıştırmayı STL ve mevsim gücü ölçüleriyle ayrıntılı işler | Ayrıştırmayı seriyi anlamak ve mevsimden arındırmak için kullan; tahmin için mevsimselliği modelin içine (SARIMA, ETS, Fourier terimleri) koy |
| Döngü bileşeni | Bazı ders kitapları dört bileşen (trend, döngü, mevsim, düzensiz) sayar; STL ve çoğu yazılım döngüyü trendin içinde bırakır | Periyodu sabit olmayan dalgaları ayrı bir bileşen olarak arama; trend-döngü olarak yorumla |
| Klasik ayrıştırmanın yeri | Modern tahmin kitapları klasik yöntemi artık önerilmeyen tarihî bir yöntem olarak sunar; birçok eğitimin çoğu hâlâ onu temel alır | Mantığını öğrenmek için klasik yöntemi, gerçek analiz için STL ya da X-13ARIMA-SEATS'i kullan |
| Çarpımsal modelde artık | Bazı kaynaklar çarpımsal artığı $y/(T\cdot S)$ olarak, bazı yazılımlar log ölçeğinde fark olarak verir | Karşılaştırma yaparken hangi ölçeğin kullanıldığına bak; log ölçeğinde $0{,}05$'lik artık yaklaşık %5 sapmadır |
| Mevsimsel indekslerin normalleştirilmesi | Toplamsal modelde toplam sıfır, çarpımsalda ortalama 1 yaygındır; bazı eski kaynaklar çarpımsalda toplamın $m$ olmasını yazar | Bu ikisi aynı şeydir ($\sum S_j = m \Leftrightarrow$ ortalama 1); farklı görünen formüllere takılma |

**Kısaca:** kaynaklar mevsimselliğin regresyonla mı ayrıştırmayla mı ele alınacağında, döngünün ayrı bir bileşen sayılıp sayılmadığında ve klasik yöntemin hâlâ önerilip önerilmediğinde ayrışıyor.

## Simülasyon: ayrıştırmayı kendin dene

Simülasyon sekiz yıllık aylık bir seri üretiyor. Trendin biçimini, mevsim dalgasının büyüklüğünü, gürültüyü ve aykırı değer sayısını sen seçiyorsun. Gerçek bileşenleri bildiğimiz için, seçtiğin yöntemin bulduğu trendi ve mevsim desenini gerçekleriyle (gri kesikli çizgiler) karşılaştırabiliyorsun. Alttaki kutucuklarda trend ve mevsim gücü, bulunan mevsim bileşeninin gerçeğinden ortalama sapması (RMSE) ve artığın mevsim bileşeniyle korelasyonu var. Bu korelasyon iyi bir ayrıştırmada sıfıra yakın olmalıdır; artık mevsimle birlikte hareket ediyorsa mevsim deseni yanlış yakalanmış demektir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Varsayılan ayarlar (klasik yöntem):** mevsim hatası 0,4 civarındadır ve yöntem gerçek deseni çok iyi bulur. Ama üst grafikte turuncu trendin ilk ve son altı ayda olmadığına dikkat et.
- **Aykırı değer sayısını 3 yap:** klasik yöntemde mevsim hatası 1,7'ye, STL'de 3,1'e çıkar; yeşil çizgi aykırı değerlerin düştüğü aylarda bütün yıllar boyunca gerçekten sapar. Yöntemi "STL robust" yaptığında hata 0,9'a iner ve aykırı değerler artıkta kırmızı, tek başına uzun çubuklar olarak kalır. Farklı gürültü tohumlarında klasik yöntemin hatası 1,5–2,1, robust STL'ninki 1,0–1,5 arasında kalır.
- **Modeli çarpımsal yap, genliği 20'ye çıkar, yöntem klasik:** artık ile mevsim arasındaki korelasyon ilk yıllarda −0,90, son yıllarda +0,90 olur. Sabit bir mevsim deseni ilk yıllardaki küçük dalgaya göre fazla, son yıllardaki büyük dalgaya göre az kalıyor ve hata mevsimle birlikte hareket ediyor. Dönüşümü log yapınca korelasyonlar +0,33 ve −0,19'a iner.
- **Aynı çarpımsal seriyi STL ile ayrıştır:** log almadan da korelasyon sıfıra yakın kalır, çünkü STL her ayın değerlerini yıllar boyunca loess ile ayrı ayrı yumuşattığı için büyüyen genliği izleyebilir. Mevsim penceresini 15 yıla çıkarsan bile sekiz yıllık seride loess doğrusal bir büyümeyi izleyebildiği için sonuç fazla değişmez.
- **Trend biçimini "ortada kırılma" yap:** trenddeki ani düşüş hem klasik yöntemde hem STL'de birkaç aya yayılır ve kırılmanın çevresinde artıklar büyür. Ayrıştırma bir kırılmayı bilemez; onu ayrı bir değişkenle modellemek gerekir.
- **Mevsimsel genliği 0 yap:** mevsim gücü 0,3 civarına düşer. Veride mevsim olmadığında bile yöntem gürültüden küçük bir "mevsim deseni" çıkarır; bu yüzden mevsim gücü düşük bir seride bulunan deseni yorumlamamak gerekir.

**Kısaca:** klasik yöntem temiz veride iyi çalışır ama aykırı değerlere ve büyüyen mevsim dalgasına karşı kırılgandır; robust STL aykırı değerleri artıkta tutar, log dönüşümü ve STL'nin esnek mevsim deseni büyüyen dalgayı yakalar.

## Python ile

Dört deney yaptık: Mauna Loa CO₂ ölçümlerinde STL ile trend ve mevsim gücü, tek bir aykırı değerin klasik yöntem, STL ve robust STL'de mevsim bileşenine ne kadar sızdığı, çarpımsal bir seride log dönüşümünün etkisi ve saatlik elektrik yükünde MSTL ile iki mevsimin ayrılması. Önce otel örneğindeki elle hesabı doğruluyoruz.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
import statsmodels.api as sm
from statsmodels.tsa.seasonal import seasonal_decompose, STL, MSTL

# 0) Otel örneği: elle bulunan değerlerin doğrulanması
otel = pd.Series([30, 52, 70, 40, 34, 58, 78, 44, 38, 62, 84, 48], dtype=float,
                 index=pd.period_range("2023Q1", periods=12, freq="Q").to_timestamp())
r = seasonal_decompose(otel, model="additive", period=4)
print("0) Otel: trend", r.trend.dropna().round(2).tolist())
print("   mevsim indeksleri", r.seasonal.iloc[:4].round(2).tolist())
print("   çarpımsal oranlar", seasonal_decompose(otel, model="multiplicative", period=4).seasonal.iloc[:4].round(3).tolist())

def guc(trend, seas, resid):
    r = resid.dropna(); i = r.index
    Ft = max(0, 1 - r.var() / (trend[i] + r).var())
    Fs = max(0, 1 - r.var() / (seas[i] + r).var())
    return round(float(Ft), 3), round(float(Fs), 3)

# 1) CO2
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()
co2 = co2["1960":"2000"]
st = STL(co2, period=12, robust=True).fit()
print("\n1) CO2 (1960-2000) STL")
print("   trend gücü, mevsim gücü:", *guc(st.trend, st.seasonal, st.resid))
amp = st.seasonal.groupby(st.seasonal.index.year).agg(lambda x: x.max() - x.min())
print("   mevsimsel genlik 1960, 1980, 2000:", round(amp[1960], 2), round(amp[1980], 2), round(amp[2000], 2))
print("   trend artışı 1960->2000 (ppm):", round(st.trend.iloc[-1] - st.trend.iloc[0], 1))

# 2) aykırı değer: aylık mağaza satışı, 2022 Haziran'da tek seferlik kampanya
rng = np.random.default_rng(1)
idx = pd.date_range("2018-01-01", periods=72, freq="MS")
t = np.arange(72)
true_s = 10 * np.sin(2 * np.pi * t / 12)
y = 100 + 0.5 * t + true_s + rng.normal(0, 2, 72)
y[53] += 60  # 2022-06
y = pd.Series(y, idx)
rows = []
for ad, res in [("Klasik", seasonal_decompose(y, period=12)),
                ("STL", STL(y, period=12).fit()),
                ("STL robust", STL(y, period=12, robust=True).fit())]:
    S = res.seasonal.values
    err = np.sqrt(np.mean((S - true_s) ** 2))
    jun = S[[5, 17, 29, 41, 65]].mean() - true_s[5]
    rows.append([ad, round(err, 2), round(jun, 2), round(res.resid.values[53], 1)])
print("\n2) Tek aykırı değer (+60) mevsimsel bileşene ne kadar sızıyor?")
print(pd.DataFrame(rows, columns=["yöntem", "mevsim RMSE", "diğer Haziranlara sızan", "aykırı aydaki artık"]).to_string(index=False))

# 3) çarpımsal seri: toplamsal vs log
yy = (50 + 2 * t) * (1 + 0.3 * np.sin(2 * np.pi * t / 12)) * np.exp(rng.normal(0, .03, 72))
yy = pd.Series(yy, idx)
ra = STL(yy, period=12).fit(); rl = STL(np.log(yy), period=12).fit()
sd = lambda r: [round(float(r.resid[str(yr)].std()), 3) for yr in (2018, 2023)]
print("\n3) Büyüyen mevsimsellik: artığın yıllık std'si (2018, 2023)")
print("   toplamsal STL:", *sd(ra), "  log + STL:", *sd(rl))

# 4) MSTL: saatlik elektrik yükü, günlük ve haftalık döngü
h = pd.date_range("2025-01-01", periods=24 * 7 * 8, freq="h")
th = np.arange(len(h))
load = 500 + 0.05 * th + 80 * np.sin(2 * np.pi * th / 24 - 1.5) + 40 * (h.dayofweek < 5) + rng.normal(0, 15, len(h))
load = pd.Series(load, h)
m = MSTL(load, periods=(24, 24 * 7)).fit()
print("\n4) MSTL: saatlik yük (artık std:", round(m.resid.std(), 1), ")")
w = m.seasonal["seasonal_168"]; d = m.seasonal["seasonal_24"]
print("   hafta içi - hafta sonu farkı (haftalık bileşen):", round(w[h.dayofweek < 5].mean() - w[h.dayofweek >= 5].mean(), 1), "(gerçek 40)")
print("   günlük bileşenin saat profili genliği:", round(d.groupby(h.hour).mean().max() - d.groupby(h.hour).mean().min(), 1), "(gerçek 160)")
```

Çıktı:

```
0) Otel: trend [48.5, 49.75, 51.5, 53.0, 54.0, 55.0, 56.25, 57.5]
   mevsim indeksleri [-17.69, 4.94, 22.94, -10.19]
   çarpımsal oranlar [0.668, 1.086, 1.444, 0.802]

1) CO2 (1960-2000) STL
   trend gücü, mevsim gücü: 1.0 0.986
   mevsimsel genlik 1960, 1980, 2000: 6.29 6.18 5.64
   trend artışı 1960->2000 (ppm): 53.4

2) Tek aykırı değer (+60) mevsimsel bileşene ne kadar sızıyor?
    yöntem  mevsim RMSE  diğer Haziranlara sızan  aykırı aydaki artık
    Klasik         3.26                    10.57                 43.4
       STL         3.81                     7.23                 37.7
STL robust         1.09                    -0.25                 59.4

3) Büyüyen mevsimsellik: artığın yıllık std'si (2018, 2023)
   toplamsal STL: 1.084 3.312   log + STL: 0.014 0.019

4) MSTL: saatlik yük (artık std: 11.7 )
   hafta içi - hafta sonu farkı (haftalık bileşen): 41.0 (gerçek 40)
   günlük bileşenin saat profili genliği: 161.5 (gerçek 160)
```

Sonuçlardan çıkanlar:

- **Otel örneği:** elle bulunan trend (48,5'ten 57,5'e), mevsim indeksleri (−17,69; 4,94; 22,94; −10,19) ve çarpımsal oranlar (0,668; 1,086; 1,444; 0,802) kütüphanenin sonuçlarıyla birebir aynı.
- **CO₂:** trend gücü 1,00, mevsim gücü 0,986. Atmosferdeki CO₂ 40 yılda 53,4 ppm artmış; yıllık mevsim dalgası (kuzey yarımküredeki bitkilerin yaz aylarında CO₂ tüketmesi) yaklaşık 6 ppm genlikle her yıl tekrarlanıyor ve genliği 6,29'dan 5,64'e hafifçe azalmış. STL'nin mevsim deseninin değişmesine izin vermesi bu küçük değişimi görmemizi sağlıyor; klasik yöntem her yıl aynı genliği verirdi.
- **Aykırı değer:** tek bir +60'lık kampanya ayı, klasik yöntemde diğer bütün haziranların mevsim değerini 10,6, robust olmayan STL'de 7,2 birim yukarı itiyor. Robust STL'de sızıntı −0,25'tir; aykırı ayın artığı 59,4 olarak, yani eklenen 60'ın neredeyse tamamıyla artıkta kalıyor. Robust olmayan yöntemlerde artık 38–43'te kalıyor; çünkü sıçramanın bir kısmı mevsime ve trende dağıtılmış.
- **Büyüyen mevsimsellik:** toplamsal STL'de artığın standart sapması 2018'de 1,08, 2023'te 3,31; yani artık seviyeyle birlikte üç kat büyüyor. Bunun bir kısmı mevsim deseninin tam izlenememesinden, büyük kısmı ise gürültünün de seviyeyle büyümesinden geliyor. Log ölçeğinde iki yıl da 0,014–0,019 civarında, yani yaklaşık %1,5–2'lik sabit bir sapma.
- **MSTL:** günlük desenin genliği 161,5 (gerçek 160), hafta içi ile hafta sonu farkı 41,0 (gerçek 40) bulundu. İki farklı periyot tek bir seride birbirine karışmadan ayrıldı.

**Kısaca:** elle yaptığımız klasik ayrıştırma kütüphaneyle birebir uyuşuyor; gerçek veride STL değişen mevsim genliğini yakalıyor, robust STL aykırı değeri artıkta tutuyor, log dönüşümü büyüyen gürültüyü sabitliyor ve MSTL iç içe iki mevsimi ayırıyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Periyot yanlış seçildi.** Haftalık veride periyot 52 (yıllık desen için), günlük veride 7 (haftalık desen) ya da 365 (yıllık desen) olabilir; yanlış periyot anlamsız bir mevsim bileşeni üretir. Çözüm: periyodu veriyi üreten takvimden belirle, emin değilsen [ACF grafiğinde](#acf-pacf) ya da [periodogramda](#sinyal) tepe yapan gecikmeye bak. Haftalık veride yıl 52,18 hafta olduğu için STL'yi 52 ile çalıştırmak yıllar içinde kayma yaratabilir; bu durumda Fourier terimli regresyon daha uygundur.

**Mevsim bileşeni gürültülü ve her yıl farklı çıkıyor.** STL'nin mevsim penceresi çok küçük seçilmiş olabilir; desen gürültüyü izlemeye başlar. Çözüm: `seasonal` parametresini büyüt (tek sayı olmalı, örneğin 13 ya da 21). Desenin değişmemesi gerektiğini biliyorsan çok büyük bir değer seçmek klasik yönteme benzer sabit bir desen verir.

**Trend mevsimin bir kısmını yutuyor.** Trend penceresi çok küçükse trend mevsim dalgalarını da izler ve mevsim bileşeni zayıflar. Çözüm: `trend` parametresini en az periyodun 1,5 katı seç; varsayılan değer genellikle iyidir.

**Seride sıfır ya da negatif değerler var ama dalga seviyeyle büyüyor.** Log alınamaz. Çözüm: $\log(y + c)$ gibi kaydırılmış log, $\lambda > 0$ olan bir Box-Cox dönüşümü ya da sahte toplamsal model kullan; sayım verisinde karekök dönüşümü de iyi bir seçenektir.

**Eksik değerler var.** Klasik yöntem ve STL eşit aralıklı, eksiksiz seri ister. Çözüm: kısa boşlukları doğrusal ya da mevsimsel interpolasyonla doldur (aynı ayın komşu yıllardaki değerleriyle), uzun boşluklarda boşluğu ayrı bir değişkenle işaretle ve ayrıştırma sonucunu o bölgede yorumlama.

**Bayramlar ve takvim etkileri mevsime karışıyor.** Ramazan ve Kurban Bayramı her yıl yaklaşık 11 gün öne kayar; bu yüzden sabit bir aylık mevsim deseni onları yakalayamaz ve etkileri artığa ya da yanlış aylara dağılır. Aynı şekilde bir ayın kaç iş günü olduğu da satışları etkiler. Çözüm: bayram ve iş günü sayısı gibi takvim değişkenlerini ayrıştırmadan önce regresyonla çıkar (X-13ARIMA-SEATS bunu yerleşik yapar) ya da [Prophet](#prophet) gibi tatil etkisini ayrıca modelleyen bir yöntem kullan.

**Ayrıştırmanın son birkaç değeri yeni veri gelince değişiyor.** Serinin sonundaki trend ve mevsim değerleri yalnızca geçmişe dayanır; yeni gözlemler gelince yeniden hesaplanır ve değişir. Buna **revizyon** denir ve resmî istatistiklerin mevsimden arındırılmış rakamlarının sonradan düzeltilmesinin nedeni budur. Çözüm: son dönemin ayrıştırmasını kesin bilgi gibi yorumlama; bir model eğitirken her geçmiş an için yalnızca o ana kadar bilinen veriyle ayrıştırma yap, aksi halde [veri sızıntısı](#leakage) olur.

**Kısaca:** periyodu takvimden belirle, STL pencerelerini veriye göre ayarla, sıfırlı veride log yerine Box-Cox ya da karekök kullan, takvim etkilerini önceden çıkar ve serinin sonundaki değerlerin revize edileceğini unutma.

## Kendini sına

<details><summary>1. Bir kafenin günlük satışlarında her cumartesi belirgin bir artış var. Periyot nedir ve bu desen mevsimsellik mi döngü müdür?</summary>

Periyot 7 gündür. Periyot sabit ve takvimden bilindiği için bu desen mevsimselliktir; döngü periyodu sabit olmayan uzun dalgalanmalara denir.
</details>

<details><summary>2. Aylık veride 2×12 hareketli ortalamada uçtaki iki gözlemin ağırlığı nedir ve neden yarım ağırlık alırlar?</summary>

Her biri $1/24$ ağırlık alır, ortadaki on bir gözlem $1/12$ alır. Uçtaki iki gözlem bir yıl arayla aynı aya düşer; yarım ağırlıklarının toplamı ($1/12$) o aya da diğer aylarla aynı ağırlığı verir. Böylece her ay eşit ağırlık alır ve toplamı sıfır olan mevsim etkileri ortalamada kaybolur.
</details>

<details><summary>3. Çeyreklik bir seride ham mevsim indeksleri 6, −2, −8 ve 3 bulunmuş. Normalleştirilmiş toplamsal indeksler nedir?</summary>

Toplam −1, ortalama −0,25'tir. Her indeksten −0,25 çıkarılır (yani 0,25 eklenir): 6,25; −1,75; −7,75; 3,25. Toplamları sıfırdır.
</details>

<details><summary>4. Bir mağazanın aralık satışı trend seviyesinin 1,3 katı. Trend 200 bin TL ise beklenen aralık satışı nedir? Gerçekleşen satış 280 bin TL ise çarpımsal artık nedir ve ne anlama gelir?</summary>

Beklenen satış $200 \cdot 1{,}3 = 260$ bin TL'dir. Artık $280 / 260 \approx 1{,}077$'dir; satış, trend ve mevsimden beklenenin yaklaşık %7,7 üstünde gerçekleşmiştir.
</details>

<details><summary>5. Bir seride artıkların varyansı 4, mevsimden arındırılmış serinin varyansı 5, trendden arındırılmış serinin varyansı 100'dür. Trend ve mevsim gücü nedir? Seriyi nasıl yorumlarsın?</summary>

$F_T = 1 - 4/5 = 0{,}2$ ve $F_S = 1 - 4/100 = 0{,}96$. Seri güçlü bir mevsimsellik taşıyor ama trendi zayıf; mevsimden arındırılmış serinin oynamasının büyük kısmı artıktan geliyor. Tahmin için mevsimsel ama trendsiz ya da zayıf trendli bir model yeterli olabilir.
</details>

<details><summary>6. Robust STL'de artıkların mutlak değerlerinin medyanı 2'dir. Artığı 6 ve 15 olan iki gözlemin ağırlığı nedir?</summary>

Eşik $6 \cdot 2 = 12$'dir. Artığı 6 olan gözlem için $u = 0{,}5$ ve ağırlık $(1 - 0{,}25)^2 = 0{,}5625$'tir. Artığı 15 olan gözlem eşiğin üstünde kaldığı için ağırlığı sıfırdır; bir sonraki turda trend ve mevsim tahminine hiç girmez.
</details>

<details><summary>7. İki seri de son beş yılda düzenli artmış görünüyor. Biri deterministik trendli, diğeri rastgele yürüyüş. Büyük bir negatif şoktan sonra iki serinin davranışı nasıl farklılaşır?</summary>

Deterministik trendli seri şoktan sonra bir süre doğrunun altında kalır ama zamanla doğruya geri döner; şokun etkisi söner. Rastgele yürüyüşte şok kalıcıdır: seri yeni, daha düşük bir seviyeden devam eder ve eski doğruya dönme eğilimi göstermez. Bu fark tahminde de önemlidir; deterministik trendin tahmin aralığı sabit genişlikte kalırken rastgele yürüyüşünki zamanla genişler.
</details>

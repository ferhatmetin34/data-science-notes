## Bu konu neden var?

ARIMA ve ETS gibi modeller bir serinin kendi geçmişinden belirli bir yapıyı (doğrusal bağımlılık, trend, mevsimsellik) öğrenir. Bir mağaza zincirinin binlerce ürününü, bir enerji şirketinin yüzlerce trafosunu ya da bir bankanın şube nakit ihtiyacını tahmin ederken ise iki ihtiyaç daha doğar: tatil, kampanya, hava durumu gibi birçok dış değişkeni doğrusal olmayan biçimde kullanmak ve binlerce seriden ortak desen öğrenmek. **Machine learning** (gradient boosting, random forest) ve **deep learning** (RNN, LSTM) yöntemleri bu ihtiyaçlara cevap verir. Ama zaman serisi, sıradan bir tablo verisi değildir: gözlemler sıralıdır, gelecek geçmişten öğrenilir ve test verisi eğitim aralığının dışına düşebilir. Bu sayfa, bir tahmin probleminin nasıl **supervised learning** problemine çevrildiğini, bu çevirinin hangi varsayımları getirdiğini ve hangi noktalarda istatistiksel modellerden ayrıldığını anlatıyor.

**Kısaca:** ML ile zaman serisi tahmini, geçmişten türetilen özelliklerle (lag, rolling, calendar) geleceği tahmin eden bir regresyon problemidir; güçlü yanı dış değişkenleri ve çok sayıda seriyi birlikte kullanabilmesi, zayıf yanı trendi ve eğitim aralığının dışını kendiliğinden öğrenememesidir.

## Tahmini supervised learning problemine çevirmek

Bir regresyon modeli, girdi özelliklerinden ($x$) bir hedefe ($y$) giden bir fonksiyon öğrenir. Zaman serisinde girdi olarak serinin kendi geçmişini kullanırız: her $t$ anı için, $t$'den önceki değerlerden bir özellik vektörü kurarız ve hedef olarak $y_t$'yi koyarız. Bu yönteme **sliding window** (kayan pencere) ya da **lag embedding** denir. Model şu ilişkiyi öğrenir:

$$y_t = f\big(y_{t-1}, y_{t-2}, \dots, y_{t-p},\; z_t\big) + \varepsilon_t$$

**Terimler:**
- $y_t$: $t$ anındaki hedef değer (örneğin bir günün satışı).
- $y_{t-1}, \dots, y_{t-p}$: **lag features**, yani serinin $1, \dots, p$ adım önceki değerleri. $p$, modelin geriye ne kadar baktığını belirler.
- $z_t$: tahmin anında bilinen dış değişkenler (**exogenous features**): takvim (ay, haftanın günü, tatil), kampanya planı, hava tahmini.
- $f$: öğrenilen fonksiyon. Doğrusal regresyon seçilirse model bir AR($p$) modeline dönüşür; gradient boosting seçilirse $f$ doğrusal olmayan ve etkileşimleri içeren bir fonksiyon olur.
- $\varepsilon_t$: modelin açıklayamadığı hata.

Buradan önemli bir bağlantı çıkar: **doğrusal bir $f$ ile lag features kullanmak, AR modelini en küçük kareler ile kestirmekle aynı şeydir.** ML yaklaşımı, AR modelinin $f$'yi esnetmiş hâlidir. Bu yüzden ARIMA'daki sorular burada da geçerlidir: seri durağan mı, hangi lag'ler önemli, mevsim kaç adım?

Lag'lerin yanında sık kullanılan özellikler şunlardır. **Rolling features**, son birkaç gözlemin ortalaması, standart sapması ya da en büyük değeridir; serinin yakın geçmişteki düzeyini ve oynaklığını özetler. **Calendar features**, ay, haftanın günü, ayın günü, tatil bayrağı gibi tahmin anında kesin bilinen bilgilerdir. **Fourier features**, $\sin(2\pi k t/m)$ ve $\cos(2\pi k t/m)$ terimleridir ve uzun ya da kesirli mevsimleri (örneğin günlük veride yıllık döngü, $m \approx 365{,}25$) az sayıda sütunla temsil eder; bunu [sinyal dönüşümleri](#sinyal) sayfasındaki Fourier analiziyle aynı fikirdir.

Bütün bu özelliklerin tek bir kuralı vardır: **bir özellik, tahmin anında bilinen bilgiden hesaplanmalıdır.** Rolling ortalama $y_t$'yi de içeriyorsa model hedefi girdinin içinde görür; doğrulamada hata yapay olarak küçülür ama gerçek tahmin anında bu özellik hesaplanamaz. Bu yüzden rolling özellikler her zaman önce bir adım kaydırılarak (pandas'ta `shift(1)`) hesaplanır. Bu bir tür **leakage**'dır ve [geriye dönük test](#ts-backtest) sayfasındaki sızıntılarla aynı aileden gelir.

**Çözümlü örnek.** Bir kafenin altı aylık satışı (yüz adet) $y = (12, 15, 14, 18, 20, 19)$. Önce her ay için $\text{lag}_1$, $\text{lag}_2$ ve bir önceki iki ayın ortalamasını ($\text{ort}_2$) kuruyoruz. İlk iki ayda $\text{lag}_2$ hesaplanamaz, bu yüzden eğitim tablosu 3. aydan başlar.

| $t$ | $y_t$ (hedef) | $\text{lag}_1 = y_{t-1}$ | $\text{lag}_2 = y_{t-2}$ | $\text{ort}_2 = (y_{t-1} + y_{t-2})/2$ | eğitimde mi? |
|---|---|---|---|---|---|
| 1 | 12 | – | – | – | hayır |
| 2 | 15 | 12 | – | – | hayır |
| 3 | 14 | 15 | 12 | 13,5 | evet |
| 4 | 18 | 14 | 15 | 14,5 | evet |
| 5 | 20 | 18 | 14 | 16 | evet |
| 6 | 19 | 20 | 18 | 19 | evet |

Şimdi yalnızca $\text{lag}_1$ kullanan tek bölmeli bir **regression tree** (decision stump) kuralım. Ağaç, olası her eşik için iki taraftaki hedeflerin kareler toplamını (SSE) hesaplar ve en küçüğünü seçer. Bölmesiz durumda ortalama 17,75 ve SSE 20,75'tir.

| eşik ($\text{lag}_1 \le$) | sol taraftaki hedefler | sağ taraftaki hedefler | sol ortalama | sağ ortalama | toplam SSE |
|---|---|---|---|---|---|
| 14,5 | 18 | 14, 20, 19 | 18 | 17,67 | 20,67 |
| 16,5 | 18, 14 | 20, 19 | 16 | 19,5 | **8,5** |
| 19 | 18, 14, 20 | 19 | 17,33 | 19 | 18,67 |

En iyi eşik 16,5'tir: $\text{lag}_1 \le 16{,}5$ ise tahmin 16, değilse 19,5. 7. ayı tahmin etmek için $\text{lag}_1 = y_6 = 19$ kullanılır ve tahmin 19,5 çıkar. 8. ay için gerçek değer henüz yoktur; bu yüzden kendi tahminimizi lag olarak geri koyarız ($\text{lag}_1 = 19{,}5$). Bu yönteme **recursive forecasting** denir. Ağaç yine 19,5 verir ve tahmin sonsuza kadar 19,5'te kalır.

| $t$ | kullanılan $\text{lag}_1$ | ağacın tahmini (hedef düzey) | ortalama farkla tahmin |
|---|---|---|---|
| 7 | 19 (gerçek) | 19,5 | $19 + 1{,}4 = 20{,}4$ |
| 8 | 19,5 (tahmin) | 19,5 | 21,8 |
| 9 | 19,5 (tahmin) | 19,5 | 23,2 |
| 10 | 19,5 (tahmin) | 19,5 | 24,6 |

<svg viewBox="0 0 440 180" width="100%" style="max-width:540px" role="img" aria-label="Altı aylık satış, ağacın düz kalan tahmini ve ortalama farkla yükselen tahmin">
<line x1="40" y1="150" x2="420" y2="150" stroke="currentColor" stroke-opacity=".4"/>
<line x1="40" y1="62.5" x2="420" y2="62.5" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="4 4"/>
<text x="44" y="56" font-size="11" fill="currentColor">eğitimdeki en büyük hedef (20)</text>
<polyline points="50,132.5 90,106.25 130,115 170,80 210,62.5 250,71.25" fill="none" stroke="#1c7ed6" stroke-width="2"/>
<circle cx="50" cy="132.5" r="4" fill="#1c7ed6"/><circle cx="90" cy="106.25" r="4" fill="#1c7ed6"/><circle cx="130" cy="115" r="4" fill="#1c7ed6"/><circle cx="170" cy="80" r="4" fill="#1c7ed6"/><circle cx="210" cy="62.5" r="4" fill="#1c7ed6"/><circle cx="250" cy="71.25" r="4" fill="#1c7ed6"/>
<polyline points="250,71.25 290,66.9 330,66.9 370,66.9 410,66.9" fill="none" stroke="#e03131" stroke-width="2"/>
<polyline points="250,71.25 290,59 330,46.75 370,34.5 410,22.25" fill="none" stroke="#2f9e44" stroke-width="2" stroke-dasharray="6 3"/>
<text x="345" y="84" font-size="11" fill="#e03131">ağaç: 19,5</text>
<text x="300" y="22" font-size="11" fill="#2f9e44">ortalama fark: +1,4/ay</text>
<text x="50" y="168" font-size="11" fill="currentColor" text-anchor="middle">1</text><text x="250" y="168" font-size="11" fill="currentColor" text-anchor="middle">6</text><text x="410" y="168" font-size="11" fill="currentColor" text-anchor="middle">10</text>
<text x="230" y="178" font-size="11" fill="currentColor" text-anchor="middle">ay</text>
</svg>

Örnekteki iki gözlem bu sayfanın iki ana konusudur. Birincisi, ağacın tahmini eğitimdeki hedeflerden birinin ortalamasıdır ve en büyük hedefi (20) asla geçemez; seri yükselmeye devam etse bile tahmin düz kalır. İkincisi, recursive tahminde her adımın tahmini bir sonraki adımın girdisi olur, yani hata birikebilir. Sağdaki sütun bir çözüm yolunu gösteriyor: hedefi düzey yerine **aylık değişim** ($\Delta y_t = y_t - y_{t-1}$) yapmak. Değişimlerin ortalaması $(19 - 12)/5 = 1{,}4$'tür; bunları son değere ekleyince tahmin yükselmeye devam eder.

**Kısaca:** Lag, rolling ve takvim özellikleriyle zaman serisi bir regresyon tablosuna dönüşür; doğrusal model kullanılırsa bu tam olarak bir AR modelidir. Her özellik tahmin anında bilinen bilgiden hesaplanmalıdır.

## Ağaç modelleri neden trendi devam ettiremez?

Bir regression tree özellik uzayını bölgelere ayırır ve her bölgede (yaprakta) eğitim hedeflerinin ortalamasını tahmin eder:

$$\hat f(x) = \frac{1}{|R_m|}\sum_{i\,:\,x_i \in R_m} y_i \qquad \text{eğer } x \in R_m$$

**Terimler:**
- $R_m$: ağacın $m$. yaprağına düşen özellik bölgesi.
- $|R_m|$: o yaprağa düşen eğitim gözlemlerinin sayısı.
- $y_i$: o yapraktaki eğitim hedefleri.
- $\hat f(x)$: yeni bir $x$ için tahmin; $x$ hangi yaprağa düşerse o yaprağın ortalamasıdır.

Bir ortalama, ortaladığı değerlerin en küçüğü ile en büyüğü arasında kalır. Bu yüzden $\min_i y_i \le \hat f(x) \le \max_i y_i$ her $x$ için geçerlidir: tek bir ağaç eğitimde görmediği bir düzeyi asla tahmin edemez. Random forest, ağaçların ortalamasıdır ve aynı sınırı taşır. Gradient boosting, küçültülmüş yaprak değerlerinin toplamıdır; bu toplam eğitim aralığını biraz aşabilir, ama pratikte aralığın hemen kenarında durur. Bu özelliğe **extrapolation** yapamama denir. Trendli bir seride test dönemi neredeyse her zaman eğitimde görülen en büyük değerin üstündedir, bu yüzden sorun teorik değil, gündelik bir sorundur.

Python bölümündeki deneyde, aylık 0,8 birim artan ve 12 aylık mevsimi olan bir seride LightGBM'in en büyük tahmini 283,0'tır; eğitimdeki en büyük değer 281,6, testteki en büyük değer ise 306,5'tir. Model mevsimi doğru öğrenir ama düzeyi bir tavana çarpar.

Çözüm yolları, sorunu modelden önce ya da sonra ortadan kaldırır:

- **Fark almak (differencing).** Hedefi $\Delta y_t$ yapmak. Değişimler eğitimde ve testte aynı aralıktadır; tahmin edilen değişimler son değere eklenerek düzey geri kurulur. Bu, ARIMA'daki $d$ parametresinin ağaç modellerindeki karşılığıdır. Deneyde MAE 8,78'den 5,32'ye iner.
- **Trendi ayırmak (detrending).** Önce doğrusal ya da yerel bir trend kestirmek, ağacı kalıntılar üzerinde eğitmek ve tahminde trendi geri eklemek. Bu, [Prophet](#prophet) sayfasındaki hibrit modellerle aynı fikirdir.
- **Oran ya da log almak.** Satış gibi büyüdükçe oynaklığı artan serilerde $\log y_t$ ya da serinin kendi düzeyine bölmek, hem trendi hem varyansı dengeler.
- **Doğrusal yapraklar.** LightGBM'in `linear_tree` seçeneği her yaprağa küçük bir doğrusal model koyar ve yaprak içinde extrapolation yapabilir.

**Kısaca:** Ağaç yapraklarının tahmini eğitim hedeflerinin ortalamasıdır, bu yüzden ağaç modelleri eğitim aralığının dışına çıkamaz. Trendli serilerde hedef fark alınarak, trend ayrılarak ya da oranlanarak modelin önüne konmalıdır.

## Çok adımlı tahmin: recursive, direct ve MIMO

Bir sonraki ayı tahmin etmek kolaydır, çünkü bütün lag'ler gerçek değerlerdir. 12 ay ilerisini tahmin ederken ise 2. aydan itibaren lag'lerin bir kısmı henüz gözlenmemiştir. Üç temel strateji vardır.

**Recursive** (iterated) strateji tek bir bir-adımlık model $f$ eğitir ve kendi tahminlerini lag olarak geri besler:

$$\hat y_{T+h} = f\big(\hat y_{T+h-1}, \dots, \hat y_{T+1}, y_T, \dots\big)$$

**Direct** strateji her ufuk için ayrı bir model eğitir; $h$. model, $T$ anındaki bilgiyle doğrudan $y_{T+h}$'yi tahmin eder:

$$\hat y_{T+h} = f_h\big(y_T, y_{T-1}, \dots, y_{T-p+1}\big), \qquad h = 1, \dots, H$$

**Terimler:**
- $T$: tahminin yapıldığı son gözlem anı (forecast origin).
- $h$: ufuk (horizon), yani kaç adım ilerisinin tahmin edildiği; $H$ en uzak ufuktur.
- $\hat y$: tahmin edilen değer; şapkasız $y$ gerçek gözlemdir.
- $f$: recursive stratejideki tek bir-adımlık model.
- $f_h$: direct stratejide $h$. ufuk için ayrı eğitilen model.

İki strateji farklı hatalara açıktır. Recursive modelde hatalar **birikir**: model biraz yanlış belirlenmişse (örneğin bir lag eksikse), birinci adımdaki küçük sapma ikinci adımın girdisi olur ve büyür. Ayrıca model, eğitimde hiç görmediği bir girdiyle, kendi tahminleriyle çalışır. Direct modelde bu birikim yoktur, ama $H$ ayrı model gerekir, uzak ufuklar için eğitim satırı azalır ($h$ büyüdükçe son $h - 1$ satır kaybolur) ve ufuklar arası tutarlılık garanti edilmez; 3. ayın tahmini 2. ayınkiyle ilgisiz bir sıçrama yapabilir. Teorik sonuç şudur: model doğru belirlenmişse recursive strateji daha verimlidir (bütün veriyi tek bir modelde kullanır); model yanlış belirlenmişse direct strateji daha sağlamdır (Chevillon, 2007; Ben Taieb ve ark., 2012). Bu, bir **bias-variance** dengesidir: recursive daha düşük varyans ve olası bias, direct daha düşük bias ve daha yüksek varyans verir.

Ara çözümler de vardır. **DirRec**, her ufuk için ayrı model eğitir ama önceki ufukların tahminlerini de girdi olarak ekler. **MIMO** (multi-input multi-output) tek bir modelin bütün ufukları bir vektör olarak birlikte vermesidir; sinir ağlarında doğal olarak böyle çalışılır ve ufuklar arası bağımlılık korunur.

Deneyde, gerçekten AR(2) olan ve 12 lag'in hepsini gören bir modelde iki strateji neredeyse aynıdır: ortalama MAE recursive için 1,221, direct için 1,193. Model doğru belirlendiğinde fark küçüktür; fark, model yanlış belirlendikçe direct lehine büyür.

**Kısaca:** Recursive strateji tek modelle kendi tahminlerini geri besler ve hata biriktirebilir; direct strateji her ufka ayrı model kurar ve birikimi önler ama daha fazla model ve daha az veri ister. Model doğruysa recursive, şüpheliyse direct daha güvenlidir.

## Global ve local modeller

Klasik yaklaşımda her seri için ayrı bir model kurulur; buna **local model** denir. ARIMA ve ETS genellikle böyle kullanılır. ML yaklaşımında ise birçok serinin satırları tek bir tabloda birleştirilip tek bir model eğitilebilir; buna **global model** denir. 40 mağazanın 60'ar aylık satışı, local modelde her biri 48 satırlık 40 ayrı tablo, global modelde ise 1920 satırlık tek bir tablodur.

Global modelin gücü, seriler arasında ortak bir desen varsa (aynı mevsimsellik, aynı tatil etkisi) onu çok daha fazla veriyle öğrenmesidir. Kısa ve gürültülü serilerde bu büyük bir avantajdır. Montero-Manso ve Hyndman (2021), global bir modelin local modellerin yapabildiği tahminleri yapabilecek kadar esnek olabileceğini gösterir; ayrıca global modelin parametre sayısı seri sayısıyla büyümez, local yaklaşımda ise her yeni seri yeni parametreler ekler. M5 yarışmasında (Walmart satışları, 2020) en iyi çözümlerin çoğu, binlerce seri üzerinde eğitilmiş global LightGBM modelleridir.

Global modelin bir şartı vardır: serilerin **ölçeği** birbirinden çok farklıysa model büyük serilerin desenini öğrenir. Bu yüzden her seri kendi ortalamasına ya da son değerlerine bölünerek ölçeklenir, tahmin sonra aynı katsayıyla geri çevrilir. Seri kimliği, kategori ya da mağaza bilgisi gibi özellikler de eklenerek model serilere göre farklılaşabilir.

Deneyde, düzeyleri ve mevsim genlikleri farklı 40 seride global model MAE 2,798, her seriye ayrı model 3,098, seasonal naive 3,323 verir. Her local model yalnızca 48 satırla öğrenmek zorunda kalırken global model ortak mevsim desenini 1920 satırdan öğrenir.

**Kısaca:** Global model birçok serinin verisini tek modelde birleştirir; seriler ortak desen taşıyorsa ve tek tek kısaysa local modellerden genellikle daha iyidir. Seriler önce ölçeklenmelidir.

## Deep learning: RNN ve LSTM

Lag features yaklaşımında geçmişi sabit bir pencereyle keseriz. **Recurrent neural network** (RNN) ise seriyi adım adım okur ve geçmişi bir **hidden state** vektöründe özetler:

$$h_t = \tanh\big(W h_{t-1} + U x_t + b\big), \qquad \hat y_{t+1} = V h_t + c$$

**Terimler:**
- $x_t$: $t$ anındaki girdi (serinin değeri ve varsa dış değişkenler).
- $h_t$: hidden state, ağın o ana kadar gördüğü geçmişin sıkıştırılmış özeti.
- $W, U, V$: öğrenilen ağırlık matrisleri; $W$ geçmiş durumdan yeni duruma, $U$ girdiden yeni duruma, $V$ durumdan tahmine gider.
- $b, c$: sabit (bias) terimleri.
- $\tanh$: çıktıyı $-1$ ile $1$ arasına sıkıştıran doğrusal olmayan fonksiyon.

Bu denklem, [Kalman filtresi](#kalman) sayfasındaki **state space** modelinin doğrusal olmayan bir karşılığıdır: orada gizli durum $\alpha_t = T\alpha_{t-1} + \eta_t$ ile ilerler ve gözlem bu durumdan üretilir. RNN'de durum geçişi öğrenilen bir doğrusal olmayan fonksiyondur ve olasılık modeli yoktur; ağırlıklar doğrudan tahmin hatasını küçültecek biçimde **backpropagation through time** ile eğitilir.

Basit RNN'in bilinen sorunu **vanishing gradient**'tir. $t$ anındaki durumun $k$ adım sonraki hataya etkisi, her adımda bir Jacobian matrisiyle çarpılarak hesaplanır:

$$\frac{\partial h_{t+k}}{\partial h_t} = \prod_{j=1}^{k} \operatorname{diag}\big(1 - h_{t+j}^2\big)\, W$$

**Terimler:**
- $\partial h_{t+k} / \partial h_t$: $t$ anındaki durumun $k$ adım sonraki durumu ne kadar etkilediği; eğitimde uzak geçmişten gelen öğrenme sinyali bununla taşınır.
- $\operatorname{diag}(1 - h^2)$: $\tanh$'ın türevi; her elemanı 0 ile 1 arasındadır.
- $W$: durum geçiş matrisi.

$k$ matrisin çarpımı, $W$'nin büyüklüğü 1'den küçükse üstel olarak sıfıra, büyükse üstel olarak sonsuza gider. Sıfıra giderse ağ uzak geçmişten öğrenemez (vanishing gradient); sonsuza giderse eğitim patlar (exploding gradient, gradient clipping ile çözülür). 12 aylık mevsimi öğrenmek için 12 adım geriye sinyal taşımak gerekir ve basit RNN bunda zorlanır.

**LSTM** (long short-term memory) bu sorunu, ayrı bir **cell state** $c_t$ ve onu yöneten üç kapı (gate) ile çözer:

$$\begin{aligned} f_t &= \sigma(W_f [h_{t-1}, x_t] + b_f), \quad i_t = \sigma(W_i [h_{t-1}, x_t] + b_i), \quad o_t = \sigma(W_o [h_{t-1}, x_t] + b_o) \\ \tilde c_t &= \tanh(W_c [h_{t-1}, x_t] + b_c), \qquad c_t = f_t \odot c_{t-1} + i_t \odot \tilde c_t, \qquad h_t = o_t \odot \tanh(c_t) \end{aligned}$$

**Terimler:**
- $f_t$: **forget gate**; eski hafızanın ($c_{t-1}$) ne kadarının tutulacağını belirler.
- $i_t$: **input gate**; yeni bilginin ($\tilde c_t$) ne kadarının hafızaya yazılacağını belirler.
- $o_t$: **output gate**; hafızanın ne kadarının dışarıya ($h_t$) verileceğini belirler.
- $\tilde c_t$: bu adımda hafızaya yazılmaya aday yeni bilgi.
- $c_t$: cell state, uzun süreli hafıza.
- $\sigma$: sigmoid fonksiyonu; 0 ile 1 arasında bir "ne kadar açık" oranı verir.
- $\odot$: eleman eleman çarpım; $[h_{t-1}, x_t]$ iki vektörün uç uca eklenmesidir.

Kilit nokta $c_t = f_t \odot c_{t-1} + i_t \odot \tilde c_t$ satırıdır. Hafıza bir matrisle çarpılarak değil, toplanarak güncellenir ve $\partial c_t / \partial c_{t-1}$ yaklaşık olarak $f_t$'ye eşittir. Ağ forget gate'i 1'e yakın tutarsa öğrenme sinyali birçok adım boyunca sönmeden taşınır. **GRU**, aynı fikrin iki kapılı, daha az parametreli bir sürümüdür.

Zaman serisinde deep learning modellerinin ne zaman işe yaradığı konusunda yarışmalar net bir tablo verir. M4 yarışmasında (2018, 100.000 seri) saf ML ve DL yöntemleri basit istatistiksel yöntemlerin gerisinde kaldı; kazanan, exponential smoothing ile LSTM'i birleştiren hibrit ES-RNN modeliydi. Daha sonra N-BEATS (2019) saf bir deep learning modeliyle M4 sonuçlarını geçti. M5'te (2020) ise kazananlar global LightGBM modelleriydi. Ortak ders şudur: deep learning modelleri çok sayıda seriden global olarak öğrendiğinde ve veri bol olduğunda güçlüdür; tek bir kısa seride, sayfadaki AR, ETS ya da gradient boosting modelleri genellikle daha iyi ve çok daha ucuzdur. Uzun bağlamlı ve çok değişkenli problemler için **Temporal Fusion Transformer** gibi attention tabanlı modeller de kullanılır.

**Kısaca:** RNN geçmişi bir hidden state'te özetleyen doğrusal olmayan bir state space modelidir; basit RNN uzak geçmişten öğrenemez (vanishing gradient), LSTM toplamsal cell state ve kapılarla bu sorunu çözer. Deep learning, çok sayıda seriyle global olarak eğitildiğinde istatistiksel modelleri geçebilir, tek kısa seride genellikle geçemez.

## Sınırlamalar ve nasıl çözülür?

- **Extrapolation yapamama.** Ağaç modelleri eğitim aralığının dışına çıkamaz. *Nasıl çözülür:* Hedefte fark almak, trendi ayırmak, log ya da oran dönüşümü yapmak veya `linear_tree` kullanmak.
- **Fark almanın gürültüyü büyütmesi.** Farklar düzeyden daha gürültülüdür ve recursive tahminde her adımın hatası sonrakine eklenir. *Nasıl çözülür:* Fark yerine trend ayırmayı denemek, direct strateji kullanmak, hedefi yumuşatılmış bir seriden türetmek ve seçimi walk-forward doğrulamayla yapmak.
- **Belirsizlik tahmini yok.** Gradient boosting tek bir nokta tahmini verir. *Nasıl çözülür:* Quantile loss ile her yüzdelik için ayrı model eğitmek, walk-forward kalıntılarından **conformal prediction** aralıkları kurmak ya da olasılıklı deep learning modelleri (DeepAR) kullanmak.
- **Çok fazla özellik ve aşırı uyum.** Yüzlerce lag ve rolling özellik kısa bir seride aşırı uyuma yol açar. *Nasıl çözülür:* ACF ve PACF ile anlamlı lag'leri seçmek, düzenlileştirme (regularization) uygulamak ve global modelle veriyi büyütmek.
- **Leakage.** Shift edilmemiş rolling özellikler ya da gelecekte bilinmeyecek dış değişkenler doğrulama sonucunu şişirir. *Nasıl çözülür:* Her özelliği tahmin anında bilinen bilgiden hesaplamak, dış değişkenlerin geçmiş tahminlerini (gerçekleşenleri değil) kullanmak ve [walk-forward](#ts-backtest) değerlendirme yapmak.
- **Deep learning'in veri ve ayar maliyeti.** Tek ve kısa bir seride LSTM istikrarsızdır. *Nasıl çözülür:* Önce güçlü bir istatistiksel ve gradient boosting kıyaslaması kurmak, deep learning'i yalnızca çok seri ya da uzun bağlam varken denemek.

## Kaynaklar nerede ayrışıyor?

| Konu | Hyndman ve Athanasopoulos (FPP3) | Géron; Chollet (deep learning kitapları) | Makridakis ve ark. (M4, M5 yarışmaları) | Ben Taieb, Bontempi; Chevillon (çok adımlı strateji) |
|---|---|---|---|---|
| ML'e bakış | Dikkatli; önce istatistiksel kıyas, sinir ağını NNAR olarak kısaca anlatır | Sinir ağlarını doğal araç olarak görür, kıyas için naive modeli önerir | M4'te saf ML'in istatistiğin gerisinde kaldığını, M5'te LightGBM'in kazandığını raporlar | Model türünden bağımsız, stratejiye odaklanır |
| Çok adımlı tahmin | NNAR için recursive kullanır | Sequence-to-sequence ve tüm ufku birden veren çıktı katmanı (MIMO) | Kazanan çözümlerde her ikisi de var | Recursive, direct, DirRec ve MIMO'yu teorik ve deneysel olarak karşılaştırır |
| Trend ve ölçek | Box-Cox ve fark almayı ön işlem olarak vurgular | Normalizasyonu vurgular, extrapolation sorununa az değinir | Ölçeklemeyi ve global modelleri öne çıkarır | Ele almaz |
| Belirsizlik | Tahmin aralıklarını zorunlu görür | Nokta tahmini ağırlıklı | M5 Uncertainty kolu ile ayrıca değerlendirir | Nokta tahmini |

## Simülasyon: ağaç modeli ve trend

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (eğim 1, hedef düzey, derinlik 4, gürültü 2) ağacın en büyük tahmini 196,4'tür ve eğitimdeki en büyük değerin (204,0) altında kalır; MAE 12,39'dur. Doğrusal AR modeli aynı özelliklerle 2,73 verir, çünkü doğrusal bir fonksiyon trendi devam ettirebilir.
- Hedefi farka çevir: ağacın MAE değeri 3,28'e iner ve tahmin 227,9'a kadar çıkar; ağaç artık aylık artışı öğrenir.
- Eğimi 0'a indir: gelecek eğitim aralığının içinde kalır ve ağaç düzeyde de iyi çalışır (MAE 2,48, seasonal naive 2,42). Bu durumda fark almak gereksizdir ve MAE'yi 3,28'e çıkarır.
- Eğimi 2'ye çıkar: düzeydeki ağaç 28,55 ile seasonal naive'e (34,87) yaklaşır; farktaki ağaç 3,28'de kalır.
- Gürültüyü 6'ya çıkarıp yeni veri değerini 2 yap: bu seride farktaki ağaç (27,87) düzeydekinden (23,52) kötüdür. Farkların gürültüsü recursive tahminde birikir; fark almak her zaman kazandırmaz.

## Python ile

Beş deney yaptık: kafe örneğindeki lag tablosu, ağaç bölmesi ve recursive tahminin doğrulanması; trendli bir seride LightGBM'in düzey ve fark hedefiyle karşılaştırılması; recursive ve direct stratejilerin dokuz başlangıç noktasında karşılaştırılması; 40 seride global ve local modellerin karşılaştırılması; rolling özellikte shift unutulmasının doğrulama hatasına etkisi.

```python
import warnings
import numpy as np, pandas as pd, lightgbm as lgb
from sklearn.tree import DecisionTreeRegressor
from sklearn.linear_model import LinearRegression
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)
P = dict(n_estimators=300, learning_rate=0.05, num_leaves=15, min_child_samples=5, verbose=-1)

# 1) Elle çözülen örnek: bir kafenin aylık satışı (yüz adet), lag özellikleri ve tek bölmeli ağaç
y = np.array([12, 15, 14, 18, 20, 19.])
tab = pd.DataFrame({"t": range(1, 7), "y": y, "lag1": pd.Series(y).shift(1), "lag2": pd.Series(y).shift(2),
                    "ort2": pd.Series(y).shift(1).rolling(2).mean()})
print(tab.to_string(index=False))
d = tab.dropna(subset=["lag2"]); X, Y = d[["lag1"]].values, d["y"].values
kok = DecisionTreeRegressor(max_depth=1).fit(X, Y)
esik = kok.tree_.threshold[0]; yap = [round(float(v), 2) for v in kok.tree_.value[1:, 0, 0]]
s = list(y)
for h in range(4): s.append(float(kok.predict([[s[-1]]])[0]))
dm = float(np.mean(np.diff(y))); fark = [round(y[-1] + dm * h, 2) for h in range(1, 5)]
print(pd.DataFrame({"ağaç eşiği": [esik], "sol yaprak": [yap[0]], "sağ yaprak": [yap[1]]}).to_string(index=False))
print(pd.DataFrame({"t": range(7, 11), "ağaç (düzey)": np.round(s[6:], 2), "ortalama fark ile": fark}).to_string(index=False))

# 2) Trendli seri: ağaç modeli eğitim aralığının dışına çıkamıyor
rng = np.random.default_rng(11); n, H = 240, 24; t = np.arange(n)
y = 100 + 0.8 * t + 15 * np.sin(2 * np.pi * t / 12) + rng.normal(0, 4, n)
tr, te = y[:-H], y[-H:]; L = [1, 2, 12]
oz = lambda s, i: [s[i - l] for l in L] + [i % 12]
def ozyineli(m, s0, fark=False):
    s = list(s0)
    for h in range(H):
        i = len(s)
        if fark: d = np.diff(s); s.append(s[-1] + m.predict([[d[i - 1 - l] for l in L] + [i % 12]])[0])
        else: s.append(m.predict([oz(s, i)])[0])
    return np.array(s[-H:])
X = [oz(tr, i) for i in range(13, len(tr))]; Y = tr[13:]
d = np.diff(tr); Xd = [[d[i - 1 - l] for l in L] + [i % 12] for i in range(14, len(tr))]; Yd = [d[i - 1] for i in range(14, len(tr))]
f_duz = ozyineli(lgb.LGBMRegressor(**P).fit(X, Y), tr)
f_fark = ozyineli(lgb.LGBMRegressor(**P).fit(Xd, Yd), tr, fark=True)
f_lin = ozyineli(LinearRegression().fit(X, Y), tr)
mae = lambda f: round(float(np.mean(np.abs(te - f))), 2)
print(pd.DataFrame({"model": ["LightGBM, hedef düzey", "LightGBM, hedef fark", "doğrusal regresyon", "seasonal naive"],
                    "MAE": [mae(f_duz), mae(f_fark), mae(f_lin), mae(np.tile(tr[-12:], 2))],
                    "en büyük tahmin": [round(float(f.max()), 1) for f in (f_duz, f_fark, f_lin, np.tile(tr[-12:], 2))]}).to_string(index=False))
print("eğitimdeki en büyük değer", round(float(tr.max()), 1), "| testteki en büyük değer", round(float(te.max()), 1))

# 3) Recursive ve direct strateji: AR(2) + mevsimsellik, 9 başlangıç noktası, ufuk 12
P2 = dict(n_estimators=200, learning_rate=0.05, num_leaves=15, min_child_samples=10, verbose=-1)
rng = np.random.default_rng(21); n = 600; e = rng.normal(0, 1, n); y = np.zeros(n)
for k in range(2, n): y[k] = 0.6 * y[k - 1] + 0.25 * y[k - 2] + e[k]
y = y + 3 * np.sin(2 * np.pi * np.arange(n) / 12)
mk = lambda s, i: [s[i - l] for l in range(1, 13)] + [i % 12]
hata = {"recursive": np.zeros(12), "direct": np.zeros(12)}; sayi = 0
for o in range(480, 588, 12):
    tr = y[:o]; X = np.array([mk(tr, i) for i in range(12, o)])
    m1 = lgb.LGBMRegressor(**P2).fit(X, tr[12:o]); s = list(tr)
    for h in range(12): s.append(m1.predict([mk(s, len(s))])[0])
    dr = [lgb.LGBMRegressor(**P2).fit(X[:o - 12 - h + 1], tr[12 + h - 1:o]).predict([mk(tr, o)])[0] for h in range(1, 13)]
    hata["recursive"] += np.abs(y[o:o + 12] - np.array(s[o:])); hata["direct"] += np.abs(y[o:o + 12] - np.array(dr)); sayi += 1
print(pd.DataFrame({k: list(np.round(v / sayi, 2)[[0, 2, 5, 11]]) + [round(float((v / sayi).mean()), 3)] for k, v in hata.items()},
                   index=["h=1", "h=3", "h=6", "h=12", "ortalama"]).T.to_string())

# 4) Global ve local model: 40 mağazanın aylık satışı, 72 ay, son 12 ay test
K, T = 40, 72; tt = np.arange(T); mevsim = 10 * np.sin(2 * np.pi * tt / 12)
S = np.array([rng.uniform(50, 150) + rng.uniform(0.5, 1.5) * mevsim + rng.normal(0, 3, T) for _ in range(K)])
satir = lambda s, lv: ([[s[i - l] / lv for l in (1, 2, 12)] + [i % 12] for i in range(12, len(s))], [s[i] / lv for i in range(12, len(s))])
def tahmin(m, tr, lv):
    s = list(tr)
    for h in range(12): i = len(s); s.append(m.predict([[s[i - l] / lv for l in (1, 2, 12)] + [i % 12]])[0] * lv)
    return np.array(s[-12:])
Xg, Yg = [], []
for s in S: a, b = satir(s[:-12], s[:-12].mean()); Xg += a; Yg += b
mg = lgb.LGBMRegressor(**P2).fit(np.array(Xg), np.array(Yg)); eL = eG = eN = 0
for s in S:
    tr, te = s[:-12], s[-12:]; lv = tr.mean(); a, b = satir(tr, lv)
    eL += np.mean(np.abs(te - tahmin(lgb.LGBMRegressor(**P2).fit(np.array(a), np.array(b)), tr, lv)))
    eG += np.mean(np.abs(te - tahmin(mg, tr, lv))); eN += np.mean(np.abs(te - tr[-12:]))
print(pd.DataFrame({"model": ["local (her seriye ayrı)", "global (tek model)", "seasonal naive"],
                    "MAE": [round(eL / K, 3), round(eG / K, 3), round(eN / K, 3)],
                    "eğitim satırı": [len(a), len(Xg), "-"]}).to_string(index=False))

# 5) Rolling feature'da shift unutulursa: doğrulamada sızıntı (leakage)
rng = np.random.default_rng(5); y = np.cumsum(rng.normal(0, 1, 400)) + 50; s = pd.Series(y)
df = pd.DataFrame({"y": s, "lag1": s.shift(1), "ort3_sizan": s.rolling(3).mean(), "ort3_dogru": s.shift(1).rolling(3).mean()}).dropna()
egt, val = df.iloc[:300], df.iloc[300:]; sonuc = []
for ad, kol in [("ort3 (y_t dahil, sızıntı)", ["lag1", "ort3_sizan"]), ("ort3 (shift(1) ile)", ["lag1", "ort3_dogru"])]:
    m = LinearRegression().fit(egt[kol], egt["y"]); sonuc.append([ad, round(float(np.mean(np.abs(val["y"] - m.predict(val[kol])))), 3)])
print(pd.DataFrame(sonuc, columns=["özellik", "doğrulama MAE"]).to_string(index=False))
```

```text
 t    y  lag1  lag2  ort2
 1 12.0   NaN   NaN   NaN
 2 15.0  12.0   NaN   NaN
 3 14.0  15.0  12.0  13.5
 4 18.0  14.0  15.0  14.5
 5 20.0  18.0  14.0  16.0
 6 19.0  20.0  18.0  19.0
 ağaç eşiği  sol yaprak  sağ yaprak
       16.5        16.0        19.5
 t  ağaç (düzey)  ortalama fark ile
 7          19.5               20.4
 8          19.5               21.8
 9          19.5               23.2
10          19.5               24.6
                model   MAE  en büyük tahmin
LightGBM, hedef düzey  8.78            283.0
 LightGBM, hedef fark  5.32            303.8
   doğrusal regresyon  3.97            300.3
       seasonal naive 13.37            281.6
eğitimdeki en büyük değer 281.6 | testteki en büyük değer 306.5
            h=1   h=3   h=6  h=12  ortalama
recursive  0.77  1.29  0.99  1.44     1.221
direct     0.77  1.18  0.99  1.45     1.193
                  model   MAE eğitim satırı
local (her seriye ayrı) 3.098            48
     global (tek model) 2.798          1920
         seasonal naive 3.323             -
                  özellik  doğrulama MAE
ort3 (y_t dahil, sızıntı)          0.635
      ort3 (shift(1) ile)          0.787
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesaplar doğrulanıyor.** Lag tablosu ve en iyi eşik (16,5) tabloyla aynı; yapraklar 16 ve 19,5, recursive tahmin dört ay boyunca 19,5'te kalıyor.
- **Ağaç trendin tavanına çarpıyor.** LightGBM'in düzey hedefiyle en büyük tahmini 283,0; eğitimdeki en büyük değer 281,6, testteki 306,5. Boosting aralığı biraz aşıyor ama trendi taşıyamıyor ve MAE 8,78 oluyor. Hedefi fark yapınca MAE 5,32'ye iniyor. Doğrusal regresyon 3,97 ile en iyisi, çünkü bu serinin trendi gerçekten doğrusal; seasonal naive 13,37.
- **Doğru belirlenmiş modelde strateji farkı küçük.** Recursive ortalama MAE 1,221, direct 1,193; 3 adım ilerisinde fark en büyük (1,29 ve 1,18), 1 ve 6 adımda aynı.
- **Global model kısa serilerde kazanıyor.** Global LightGBM 2,798, her seriye ayrı model 3,098, seasonal naive 3,323. Local modeller 48'er satırla, global model 1920 satırla öğreniyor.
- **Sızıntı doğrulama hatasını küçültüyor.** $y_t$'yi içeren rolling ortalamayla doğrulama MAE 0,635, `shift(1)` ile 0,787. İlk sayı gerçekte elde edilemez, çünkü tahmin anında $y_t$ bilinmez.

## Sık görülen sorunlar ve nasıl çözülür?

**Model geçmişte çok iyi, gelecekte düz bir çizgi tahmin ediyor.** Hedef düzeydir ve seri trendlidir; ağaç eğitim aralığının tavanına çarpmıştır. *Nasıl çözülür:* Hedefi fark ya da oran olarak tanımlamak veya trendi ayırıp kalıntı üzerinde eğitmek.

**Doğrulama skoru harika, canlıda model çok kötü.** Bir özellik gelecekten bilgi taşıyordur: shift edilmemiş rolling özellik, sonradan düzeltilmiş veri ya da tahmin anında bilinmeyen gerçekleşmiş bir dış değişken. *Nasıl çözülür:* Her özelliğin hangi anda bilindiğini kontrol etmek ve walk-forward doğrulamada özellikleri her başlangıç noktasında yeniden hesaplamak.

**Rastgele k-fold cross validation ile seçilen model zaman sırasında kötü çıkıyor.** Rastgele katlar gelecekteki gözlemleri eğitime koyar. *Nasıl çözülür:* Zamanı koruyan bölmeler (expanding ya da sliding window) kullanmak; [geriye dönük test](#ts-backtest) sayfasında bu farkın büyüklüğü gösteriliyor.

**Uzak ufuklarda tahminler patlıyor ya da sönüyor.** Recursive tahminde hatalar birikmektedir. *Nasıl çözülür:* Direct ya da MIMO stratejisini denemek, ufka göre hata tablosuna bakmak.

**Global model küçük serileri kötü tahmin ediyor.** Seriler ölçeklenmemiştir ve model büyük serilerin desenini öğrenmiştir. *Nasıl çözülür:* Her seriyi kendi ortalamasına ya da son değerlerine bölmek, seri kimliği ve kategori özellikleri eklemek.

**LSTM bir sabite yakınsıyor.** Veri az, girdi ölçeklenmemiş ya da öğrenme oranı uygun değildir. *Nasıl çözülür:* Girdiyi standartlaştırmak, farkla çalışmak, daha basit bir modelle kıyaslamak ve veri azsa deep learning'den vazgeçmek.

## Kendini sına

<details><summary>1. Lag features ve doğrusal regresyonla kurulan bir model, ARIMA ailesindeki hangi modele karşılık gelir?</summary>

$y_t$'yi $y_{t-1}, \dots, y_{t-p}$ üzerine doğrusal olarak regres etmek, AR($p$) modelini en küçük kareler ile kestirmektir. ML yaklaşımı bu $f$ fonksiyonunu doğrusal olmayan bir modelle değiştirir.
</details>

<details><summary>2. Random forest ile trendli bir serinin gelecek iki yılını tahmin ettik ve tahmin düz çıktı. Neden ve ne yapmalıyız?</summary>

Her ağacın tahmini, yaprağındaki eğitim hedeflerinin ortalamasıdır; ortalama eğitimdeki en büyük değeri geçemez ve random forest bu ağaçların ortalamasıdır. Trendli serinin geleceği eğitim aralığının dışındadır. Hedefi fark ya da oran yapmak, trendi ayırıp kalıntılar üzerinde eğitmek veya doğrusal yapraklı bir model kullanmak gerekir.
</details>

<details><summary>3. Rolling 7 günlük ortalamayı `df.y.rolling(7).mean()` ile hesaplayıp özellik yaptık. Sorun nedir?</summary>

Bu ortalama $y_t$'yi de içerir; model hedefi girdinin içinde görür. Doğrulama hatası yapay olarak küçülür ama tahmin anında $y_t$ bilinmediği için bu özellik hesaplanamaz. Doğrusu `df.y.shift(1).rolling(7).mean()`'dir.
</details>

<details><summary>4. Recursive ve direct stratejiler arasında seçim yaparken hangi soruya bakmalıyız?</summary>

Modelin doğru belirlenip belirlenmediğine. Model doğruysa recursive strateji bütün veriyi tek modelde kullandığı için daha verimlidir; model yanlış belirlenmişse recursive tahminde hata birikir ve direct strateji daha sağlamdır. Pratikte iki strateji walk-forward doğrulamada ufuk bazında karşılaştırılır.
</details>

<details><summary>5. LSTM'in basit RNN'e göre uzak geçmişten öğrenebilmesini sağlayan nedir?</summary>

Cell state toplamsal olarak güncellenir: $c_t = f_t \odot c_{t-1} + i_t \odot \tilde c_t$. Bu yüzden $\partial c_t / \partial c_{t-1}$ yaklaşık olarak forget gate'e eşittir ve forget gate 1'e yakınken öğrenme sinyali sönmeden geriye taşınır. Basit RNN'de sinyal her adımda bir matris ve $\tanh$ türeviyle çarpılır ve üstel olarak küçülür.
</details>

## Bu konu neden var?

Şimdiye kadar zaman serilerine **zaman alanında** (time domain) baktık: bugünkü değer dünküne nasıl bağlı, şok nasıl söner. Aynı seriye başka bir açıdan da bakılabilir: seri, farklı hızlarda salınan dalgaların toplamı olarak yazılabilir. Bu bakışa **frekans alanı** (frequency domain) denir. Bir seride 11 yıllık bir döngü, haftalık bir desen ya da bir makinenin titreşiminde belirli bir hız varsa, frekans alanında bunlar ayrı tepeler olarak açıkça görünür; zaman alanında ise birbirine karışırlar.

Bu sayfa iki aracı anlatıyor. **Fourier dönüşümü**, bir seriyi sinüs ve kosinüslere ayırır ve **periodogram** ile hangi frekansların güçlü olduğunu gösterir. Fourier yöntemleri, desenin bütün seri boyunca aynı kaldığını varsayar. Desen zamanla değişiyorsa (bir sıçrama, kısa süreli bir titreşim) **wavelet** dönüşümü kullanılır: wavelet, hem "hangi frekans" hem "ne zaman" sorusunu birlikte yanıtlar. [Prophet](#prophet) sayfasındaki Fourier mevsimselliği ve [ACF](#acf-pacf) sayfasındaki otokorelasyon, bu sayfanın kavramlarıyla doğrudan bağlantılıdır.

**Kısaca:** Frekans alanı, seriyi farklı hızlardaki dalgaların toplamı olarak görür; Fourier dönüşümü bu dalgaları bulur, wavelet dönüşümü ise dalgaların ne zaman ortaya çıktığını da gösterir.

## Discrete Fourier transform (DFT)

$n$ gözlemlik bir $x_0, \dots, x_{n-1}$ serisinin **discrete Fourier transform** (DFT) değerleri şöyle tanımlanır:

$$X_k = \sum_{t=0}^{n-1} x_t\, e^{-2\pi i\,kt/n} = \sum_{t=0}^{n-1} x_t\cos\!\left(\frac{2\pi kt}{n}\right) - i\sum_{t=0}^{n-1} x_t\sin\!\left(\frac{2\pi kt}{n}\right), \qquad k = 0, \dots, n-1$$

**Terimler:**
- $X_k$: $k$. **Fourier frekansındaki** katsayı; karmaşık bir sayıdır.
- $f_k = k/n$: frekans, "örnek başına döngü" biriminde. Periyodu $1/f_k = n/k$ örnektir.
- Gerçel kısım, serinin o frekanstaki kosinüsle; sanal kısım (eksi işaretiyle) sinüsle ne kadar örtüştüğünü ölçer.
- $|X_k|$: o frekanstaki dalganın büyüklüğüyle orantılıdır; $X_k$'nin açısı dalganın fazını (tepe noktasının yerini) verir.

DFT, aslında bir regresyondur: seriyi $\cos(2\pi kt/n)$ ve $\sin(2\pi kt/n)$ sütunlarına regres etmektir. Bu sütunlar Fourier frekanslarında birbirine **diktir** (orthogonal), bu yüzden her katsayı ayrı ayrı, tek bir toplamla hesaplanır. Dönüşüm kayıpsızdır: **ters DFT** $x_t = \frac1n\sum_k X_k e^{2\pi i kt/n}$ seriyi tam olarak geri verir. **Parseval eşitliği** de serinin toplam "enerjisinin" frekanslara dağıldığını söyler: $\sum_t x_t^2 = \frac1n\sum_k |X_k|^2$.

Gerçel bir seride $X_{n-k}$, $X_k$'nin eşleniğidir; bu yüzden yalnızca $k = 0, \dots, \lfloor n/2 \rfloor$ frekansları yeni bilgi taşır. $X_0 = \sum_t x_t$, yani ortalamanın $n$ katıdır.

**Çözümlü örnek.** Bir kavşaktan geçen araç sayısını dört zaman diliminde ölçtük (yüz araç): $x = (2, 4, 2, 0)$. Bu dizinin $n = 4$ noktalık DFT'sini adım adım hesaplayalım; her hücre $x_t \cos(2\pi kt/4)$ ya da $-x_t \sin(2\pi kt/4)$ değeridir.

| $k$ | $t = 0$ ($x = 2$) | $t = 1$ ($x = 4$) | $t = 2$ ($x = 2$) | $t = 3$ ($x = 0$) | $\operatorname{Re} X_k$ | $\operatorname{Im} X_k$ | $\lvert X_k\rvert$ |
|---|---|---|---|---|---|---|---|
| 0 | $2 \cdot 1$ | $4 \cdot 1$ | $2 \cdot 1$ | $0$ | 8 | 0 | 8 |
| 1 | cos: $2$; sin: $0$ | cos: $0$; sin: $-4$ | cos: $-2$; sin: $0$ | cos: $0$; sin: $0$ | 0 | $-4$ | 4 |
| 2 | cos: $2$ | cos: $-4$ | cos: $2$ | cos: $0$ | 0 | 0 | 0 |
| 3 | eşlenik | | | | 0 | 4 | 4 |

<svg viewBox="0 0 420 170" width="100%" style="max-width:520px" role="img" aria-label="Dört gözlem ve onları tam olarak geçen 2 + 2 sin(2πt/4) eğrisi">
<line x1="40" y1="140" x2="400" y2="140" stroke="currentColor" stroke-opacity=".4"/>
<path d="M40 100 C 70 60, 100 20, 130 20 S 190 60, 220 100 S 280 180, 310 140 S 370 60, 400 100" fill="none" stroke="#7048e8" stroke-width="2"/>
<circle cx="40" cy="100" r="5" fill="#1c7ed6"/><circle cx="130" cy="20" r="5" fill="#1c7ed6"/><circle cx="220" cy="100" r="5" fill="#1c7ed6"/><circle cx="310" cy="140" r="5" fill="#1c7ed6"/>
<text x="40" y="160" font-size="12" fill="currentColor" text-anchor="middle">t=0</text><text x="130" y="160" font-size="12" fill="currentColor" text-anchor="middle">t=1</text><text x="220" y="160" font-size="12" fill="currentColor" text-anchor="middle">t=2</text><text x="310" y="160" font-size="12" fill="currentColor" text-anchor="middle">t=3</text>
<text x="240" y="30" font-size="12" fill="currentColor">2 + 2 sin(2πt/4)</text>
</svg>

Sonuçların anlamı: $X_0 = 8$, ortalamanın $8/4 = 2$ olduğunu söyler. $|X_1| = 4$, bir periyodu 4 dilim olan bir dalga olduğunu ve genliğinin $2|X_1|/n = 2$ olduğunu gösterir; $X_1 = -4i$ tamamen sanal olduğu için dalga bir sinüstür. $X_2 = 0$: 2 dilimlik bir salınım yoktur. Yani seri tam olarak $x_t = 2 + 2\sin(2\pi t/4)$'tür (şekil). Parseval de tutar: $\sum x_t^2 = 4 + 16 + 4 + 0 = 24$ ve $(64 + 16 + 0 + 16)/4 = 24$.

**Kısaca:** DFT, seriyi Fourier frekanslarındaki sinüs ve kosinüslere ayıran kayıpsız bir dönüşümdür; her katsayı o frekanstaki dalganın büyüklüğünü ve fazını verir.

## Periodogram ve spectral density

Hangi frekansların güçlü olduğunu görmek için **periodogram** kullanılır:

$$I(f_k) = \frac{1}{n}\,|X_k|^2$$

**Terimler:**
- $I(f_k)$: $f_k$ frekansındaki güç; serinin varyansının o frekansa düşen payıyla orantılıdır.
- Periodogramda bir tepe, o frekansta düzenli bir döngü olduğunu gösterir; tepenin frekansının tersi döngünün periyodudur.

Periodogram, **spectral density** (spektral yoğunluk) $S(f)$'nin örneklem tahminidir. Durağan bir sürecin spektral yoğunluğu, otokovaryans fonksiyonunun Fourier dönüşümüdür (**Wiener-Khinchin teoremi**):

$$S(f) = \sum_{h=-\infty}^{\infty}\gamma(h)\,e^{-2\pi i f h}, \qquad -\tfrac12 \le f \le \tfrac12$$

**Terimler:**
- $\gamma(h)$: $h$ gecikmeli otokovaryans; [ACF](#acf-pacf) sayfasındaki $\rho(h) = \gamma(h)/\gamma(0)$'ın paydası.
- $S(f)$: varyansın frekanslara dağılımı; $\int S(f)\,df = \gamma(0)$.

Bu teorem, ACF ile periodogramın aynı bilgiyi iki farklı dilde taşıdığını söyler: zaman alanındaki gecikmeli ilişkiler, frekans alanında güç dağılımı olarak görünür. Örneğin bir AR(1) süreci için

$$S(f) = \frac{\sigma^2}{\lvert 1 - \phi\,e^{-2\pi i f}\rvert^2} = \frac{\sigma^2}{1 - 2\phi\cos(2\pi f) + \phi^2}$$

**Terimler:**
- $\phi$: AR katsayısı; $\phi > 0$ ise güç düşük frekanslarda toplanır ("kırmızı" spektrum), $\phi < 0$ ise yüksek frekanslarda ("mavi" spektrum).
- $\sigma^2$: şok varyansı; beyaz gürültüde ($\phi = 0$) spektrum düzdür.

olur. $\phi = 0{,}7$ için düşük frekanstaki güç, en yüksek frekanstakinin $((1 + \phi)/(1 - \phi))^2 = 32{,}1$ katıdır; seri yavaş dalgalanır.

Periodogramın önemli bir zayıflığı vardır: **tutarlı (consistent) bir tahmin edici değildir**. $n$ büyüdükçe frekans çözünürlüğü artar, ama her frekanstaki tahminin varyansı küçülmez; tahminin standart sapması ortalamasına yakın kalır. Çözüm, komşu frekansları ya da serinin parçalarını ortalamaktır. **Welch yöntemi** seriyi örtüşen parçalara böler, her parçanın periodogramını alır ve ortalar; parça sayısı arttıkça varyans azalır, ama frekans çözünürlüğü parça uzunluğuyla sınırlanır. Bu bir **bias-variance** dengesidir.

**Kısaca:** Periodogram her frekanstaki gücü gösterir ve spektral yoğunluğun tahminidir; spektral yoğunluk otokovaryansın Fourier dönüşümüdür. Periodogram n büyüse de gürültülü kalır; Welch gibi ortalama yöntemleri varyansı azaltır.

## Aliasing, Nyquist sınırı ve leakage

Bir seri her birim zamanda bir kez örneklendiğinde, görebileceğimiz en hızlı salınım iki örnekte bir döngüdür: $f = 0{,}5$. Bu sınıra **Nyquist frekansı** denir. Daha hızlı bir salınım, örneklerde daha yavaş bir salınım gibi görünür; buna **aliasing** denir. $f$ frekanslı bir kosinüs, $t$ tam sayı olduğunda $1 - f$ frekanslı kosinüsle aynı değerleri verir: $\cos(2\pi f t) = \cos(2\pi(1 - f)t)$. Python deneyinde 0,9 ve 0,1 frekanslı iki dalganın 200 örnekteki en büyük farkı $10^{-13}$ düzeyindedir. Günlük ölçülen bir seride 12 saatlik bir döngü bu yüzden görülemez; [Prophet](#prophet) sayfasında haftalık mevsimin günlük veride en fazla 3 harmonik taşıyabilmesinin nedeni de aynıdır.

İkinci sorun **spectral leakage**'dır. Bir dalganın frekansı Fourier frekanslarından ($k/n$) birine tam denk gelmezse, gücü tek bir frekansta toplanmaz, komşu frekanslara yayılır. Nedeni, sonlu bir parçayı almanın seriyi dikdörtgen bir pencereyle çarpmak olmasıdır; pencerenin keskin kenarları frekans alanında yan loblar üretir. Çözüm, seriyi kenarlarda yumuşakça sıfıra inen bir **window** (örneğin Hann) ile çarpmaktır; yan loblar küçülür, tepe biraz genişler.

**Kısaca:** Nyquist frekansının (0,5) üstündeki salınımlar daha yavaş görünür (aliasing) ve ancak daha sık örneklemeyle çözülür; Fourier frekansına denk gelmeyen dalgaların gücü yayılır (leakage) ve pencereleme bunu azaltır.

## Wavelet dönüşümü

Fourier dönüşümünün temel fonksiyonları (sinüs ve kosinüs) bütün seri boyunca uzanır. Bu yüzden Fourier, bir frekansın serinin **neresinde** ortaya çıktığını söyleyemez. 400. günde bir sıçrama olan bir seride, sıçramanın etkisi bütün frekanslara yayılır. Bir çözüm, seriyi kısa pencerelere bölüp her birinin Fourier dönüşümünü almaktır (**short-time Fourier transform**, STFT). Ama pencere uzunluğu sabittir: kısa pencere zamanı iyi, frekansı kötü çözer; uzun pencere tersini yapar. Bu, belirsizlik ilkesinin bir biçimidir.

**Wavelet** dönüşümü bu dengeyi uyarlanabilir hale getirir. Tek bir kısa dalgacık fonksiyonu $\psi(t)$, farklı ölçeklerde gerilip daraltılır ve seri boyunca kaydırılır:

$$W(a, b) = \frac{1}{\sqrt a}\sum_t x_t\,\psi\!\left(\frac{t - b}{a}\right)$$

**Terimler:**
- $\psi$: **mother wavelet**; ortalaması sıfır, kısa süreli bir dalga (örneğin Haar, Daubechies).
- $a$: **ölçek** (scale); büyük $a$ uzun ve yavaş desenleri (düşük frekans), küçük $a$ kısa ve hızlı desenleri (yüksek frekans) yakalar.
- $b$: **konum** (shift); dalgacığın serinin neresine yerleştirildiği.
- $1/\sqrt a$: her ölçekte enerjinin aynı kalması için normalleştirme.

Uygulamada çoğu zaman **discrete wavelet transform** (DWT) kullanılır: seri her adımda iki parçaya ayrılır. **Approximation** katsayıları yavaş (düşük frekanslı) bileşeni, **detail** katsayıları o ölçekteki hızlı değişimleri taşır; approximation tekrar ayrılır. Bu yapıya **multiresolution analysis** denir.

**Çözümlü örnek: Haar wavelet.** En basit dalgacık Haar'dır: komşu iki değerin toplamını ve farkını $\sqrt 2$'ye böler. Bir sensörün dört ölçümü $x = (4, 6, 10, 12)$ olsun.

| Adım | İşlem | Approximation | Detail |
|---|---|---|---|
| 1. seviye | $(x_1 + x_2)/\sqrt2$, $(x_1 - x_2)/\sqrt2$ çiftler üzerinden | $(10/\sqrt2,\ 22/\sqrt2) = (7{,}07;\ 15{,}56)$ | $(-2/\sqrt2,\ -2/\sqrt2) = (-1{,}41;\ -1{,}41)$ |
| 2. seviye | Aynı işlem 1. seviyenin approximation'ı üzerinde | $(7{,}07 + 15{,}56)/\sqrt2 = 16$ | $(7{,}07 - 15{,}56)/\sqrt2 = -6$ |

<svg viewBox="0 0 420 130" width="100%" style="max-width:520px" role="img" aria-label="Haar ayrıştırmasının ağaç şeması">
<g font-size="12" fill="currentColor" text-anchor="middle">
<rect x="130" y="8" width="160" height="26" rx="4" fill="#4dabf7" fill-opacity=".25" stroke="#1c7ed6"/><text x="210" y="26">x = 4, 6, 10, 12</text>
<rect x="30" y="54" width="150" height="26" rx="4" fill="#4dabf7" fill-opacity=".25" stroke="#1c7ed6"/><text x="105" y="72">A1 = 7,07  15,56</text>
<rect x="240" y="54" width="150" height="26" rx="4" fill="#fd7e14" fill-opacity=".25" stroke="#e8590c"/><text x="315" y="72">D1 = −1,41  −1,41</text>
<rect x="10" y="98" width="90" height="26" rx="4" fill="#4dabf7" fill-opacity=".25" stroke="#1c7ed6"/><text x="55" y="116">A2 = 16</text>
<rect x="110" y="98" width="90" height="26" rx="4" fill="#fd7e14" fill-opacity=".25" stroke="#e8590c"/><text x="155" y="116">D2 = −6</text>
</g>
<g stroke="currentColor" stroke-opacity=".5"><line x1="190" y1="34" x2="105" y2="54"/><line x1="230" y1="34" x2="315" y2="54"/><line x1="90" y1="80" x2="55" y2="98"/><line x1="120" y1="80" x2="155" y2="98"/></g>
</svg>

Sezgisel okuması şudur: $A_2 = 16$ dört değerin ortalamasının ($8$) $2$ katıdır, yani seviyeyi taşır. $D_2 = -6$, ilk yarının ortalamasının (5) ikinci yarınınkinden (11) düşük olduğunu, yani seride büyük ölçekli bir artış olduğunu söyler. $D_1$ değerlerinin küçük ve eşit olması, her çiftin içinde aynı küçük artışın olduğunu gösterir. Dönüşüm diktir; dört değer dört katsayıyla tam olarak geri kurulur ve enerji korunur: $16 + 36 + 100 + 144 = 296 = 256 + 36 + 2 + 2$.

**Gürültü giderme (wavelet denoising).** Düzgün bir sinyalin enerjisi az sayıda büyük katsayıda toplanır, beyaz gürültününki ise bütün katsayılara eşit yayılır. Bu yüzden küçük detail katsayılarını sıfırlayıp sinyali geri kurmak gürültüyü atar ama sıçramaları korur. Donoho ve Johnstone'un **evrensel eşiği** $\lambda = \hat\sigma\sqrt{2\ln n}$'dir:

**Terimler:**
- $\hat\sigma$: gürültünün standart sapması; en ince ölçekteki detail katsayılarının mutlak değerlerinin ortancasının 0,6745'e bölünmesiyle (MAD) sağlam biçimde tahmin edilir.
- $\sqrt{2\ln n}$: $n$ bağımsız normal gürültünün en büyüğünün yaklaşık büyüklüğü; bu eşiğin altındaki katsayılar büyük olasılıkla yalnızca gürültüdür.
- **Hard thresholding** eşiğin altındaki katsayıları sıfırlar, üstündekileri olduğu gibi bırakır; **soft thresholding** hepsini eşik kadar sıfıra doğru küçültür.

Hareketli ortalama gürültüyü azaltır ama sıçramaları da yayar; wavelet ise sıçramayı birkaç büyük katsayıda tutar. Python deneyinde basamaklı bir sinyalde Haar wavelet ile hard thresholding, sıçrama çevresindeki hatayı 11 noktalı hareketli ortalamanın 4,75'inden 0,17'ye indiriyor. Seçilen dalgacığın sinyalin biçimine uyması önemlidir: basamaklı sinyalde Haar, daha düzgün db4 dalgacığından açıkça iyidir.

**Kısaca:** Wavelet dönüşümü, farklı ölçeklerde gerilip kaydırılan kısa bir dalgacıkla hem frekansı hem zamanı çözer; küçük katsayıları eşikleyerek sıçramaları koruyan bir gürültü giderme sağlar.

## Sınırlamalar ve nasıl çözülür?

- **Durağanlık varsayımı.** Periodogram ve spektral yoğunluk, desenin seri boyunca aynı kaldığını varsayar; trendli bir seride güç sıfır frekansta toplanır ve diğer tepeleri gizler. *Nasıl çözülür:* Önce trendi kaldırmak ya da [fark almak](#duraganlik); desen zamanla değişiyorsa STFT ya da wavelet kullanmak.
- **Periodogramın yüksek varyansı.** *Nasıl çözülür:* Welch, komşu frekansları yumuşatma ya da çoklu pencere (multitaper) yöntemleri; anlamlılık için tepeyi, beyaz gürültü ya da AR(1) "kırmızı gürültü" spektrumuna göre sınamak.
- **Aliasing.** *Nasıl çözülür:* Örneklemeden önce yüksek frekansları süzmek (anti-aliasing filtresi) ya da ilgilenilen döngünün en az iki katı sıklıkta örneklemek.
- **Leakage ve sınırlı çözünürlük.** İki yakın frekans, $1/n$'den yakınsa ayırt edilemez. *Nasıl çözülür:* Pencereleme (Hann), daha uzun seri; sıfır ekleme (zero padding) grafiği yumuşatır ama gerçek çözünürlüğü artırmaz.
- **Wavelet seçimi ve kenar etkileri.** Sonuç dalgacık türüne, ayrıştırma seviyesine ve serinin uçlarının nasıl uzatıldığına bağlıdır. *Nasıl çözülür:* Dalgacığı sinyalin biçimine göre seçmek (basamak için Haar, düzgün sinyal için Daubechies ya da Symlet), sonuçları birkaç seçenekle karşılaştırmak.

## Kaynaklar nerede ayrışıyor?

| Konu | Klasik zaman serisi kitapları | Spektral analiz kitapları | Wavelet literatürü | Mühendislik (sinyal işleme) geleneği |
|---|---|---|---|---|
| Frekans birimi | Örnek başına döngü, $0 \le f \le 0{,}5$ | Aynı; spektral yoğunluğu otokovaryanstan tanımlar | Ölçek ve konum | Hertz ve açısal frekans ($\omega = 2\pi f$) |
| Periodogram | Kosinüs regresyonu olarak türetir, tutarsızlığını gösterir ve yumuşatmayı önerir | Yumuşatılmış ve çoklu pencere tahminlerini ayrıntılı ele alır | Ele almaz | Welch ve pencereleme ağırlıklı |
| Zamanla değişen desen | Kısa değinir | Durağan olmayan spektrum için kayan pencere | Wavelet ve çok çözünürlüklü analizin teorisi; eşikleme ile gürültü giderme | STFT ve spektrogram |
| Anlamlılık | Tepeyi beyaz gürültü dağılımına göre sınar | Güven aralıklarıyla | Eşiğin istatistiksel gerekçesi | Genellikle görsel inceleme |

## Simülasyon: periodogram

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda ($f_1 = 0{,}125$, $n = 128$) birinci dalga tam bir Fourier frekansına ($16/128$) denk gelir ve gücünün %89,7'si en yakın üç frekansta toplanır; en güçlü frekans 0,125, yani 8 örneklik bir periyottur.
- $f_1$'i 0,121'e çek: frekans iki Fourier frekansının arasına düşer ve toplanan pay %78,9'a iner (leakage). Hann penceresini seçince pay yeniden %86,9'a çıkar.
- $f_1$'i 0,875'e çıkar: dalga Nyquist sınırını aşar ve periodogramda $1 - 0{,}875 = 0{,}125$ frekansında, yani varsayılan dalgayla tam aynı yerde görünür. Örnekler bu iki dalgayı ayırt edemez.
- $n$'yi büyüt: frekans çözünürlüğü $1/n$ incelir, ama gürültü tabanındaki çubukların oynaklığı azalmaz; periodogram tutarlı bir tahmin edici değildir.

## Python ile

Altı deney yaptık: trafik örneğinin DFT tablosunun ve Parseval eşitliğinin doğrulanması; güneş lekesi verisinde gizli döngünün periodogram ve Welch ile bulunması; aliasing'in sayısal gösterimi; beyaz gürültüde periodogram ile Welch tahminlerinin tutarlılığının karşılaştırılması; AR(1) sürecinin kuramsal spektrumunun doğrulanması; basamaklı bir sinyalde hareketli ortalama ile wavelet gürültü gidermenin karşılaştırılması.

```python
import warnings
import numpy as np, pandas as pd, pywt
import statsmodels.api as sm
from scipy import signal
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Elle çözülen DFT: 4 saatlik bir trafik sayımı (yüz araç)
x = np.array([2, 4, 2, 0.]); n = len(x); t = np.arange(n)
satir = [[k, round(float(np.sum(x * np.cos(2 * np.pi * k * t / n))), 3), round(float(-np.sum(x * np.sin(2 * np.pi * k * t / n))), 3)] for k in range(n)]
dft = pd.DataFrame(satir, columns=["k", "Re X_k = Σ x_t cos(2πkt/n)", "Im X_k = −Σ x_t sin(2πkt/n)"])
dft["|X_k|"] = np.abs(np.fft.fft(x)).round(3); dft["periodogram |X_k|²/n"] = (np.abs(np.fft.fft(x)) ** 2 / n).round(3)
print("1) DFT tablosu (np.fft.fft ile aynı):"); print(dft.to_string(index=False))
print("   Parseval: Σ x_t² =", float(np.sum(x ** 2)), " Σ |X_k|²/n =", float(np.sum(np.abs(np.fft.fft(x)) ** 2) / n))

# 2) Güneş lekesi sayıları (1700-2008, yıllık): gizli döngüyü bulmak
ss = sm.datasets.sunspots.load_pandas().data.SUNACTIVITY.values
f, P = signal.periodogram(ss - ss.mean()); k = P[1:].argmax() + 1
fw, Pw = signal.welch(ss - ss.mean(), nperseg=128); kw = Pw[1:].argmax() + 1
print("\n2) Güneş lekesi, n =", len(ss), ": periodogramın tepesi f =", round(f[k], 4), "→ periyot", round(1 / f[k], 2), "yıl;  Welch tepesi →", round(1 / fw[kw], 2), "yıl")

# 3) Aliasing: 0,9 döngü/örnek frekanslı dalga, 0,1 frekanslı dalgayla aynı örnekleri verir
tt = np.arange(200)
print("\n3) cos(2π·0,9·t) ile cos(2π·0,1·t) arasındaki en büyük fark:", f"{np.abs(np.cos(2 * np.pi * 0.9 * tt) - np.cos(2 * np.pi * 0.1 * tt)).max():.1e}")

# 4) Periodogram tutarlı değil: beyaz gürültüde n büyüse de göreli hata küçülmüyor; Welch küçültüyor
rng = np.random.default_rng(10); oran = []
for n_ in (128, 1024, 8192):
    p_ = signal.periodogram(rng.normal(size=n_))[1][1:]; w_ = signal.welch(rng.normal(size=n_), nperseg=64)[1][1:]
    oran.append([n_, round(p_.std() / p_.mean(), 3), round(w_.std() / w_.mean(), 3)])
print("\n4) Beyaz gürültüde tahminin standart sapması / ortalaması (gerçek spektrum sabit)")
print(pd.DataFrame(oran, columns=["n", "periodogram", "Welch (64'lük parçalar)"]).to_string(index=False))

# 5) AR(1) sürecinin kuramsal spektrumu ile Welch tahmini, φ = 0,7
phi = 0.7; e = rng.normal(size=8192); y = np.zeros(8192)
for i in range(1, 8192): y[i] = phi * y[i - 1] + e[i]
fw, Pw = signal.welch(y, nperseg=256); th = 2 / np.abs(1 - phi * np.exp(-2j * np.pi * fw)) ** 2   # tek taraflı yoğunluk
print("\n5) AR(1): Welch / kuram oranının ortalaması", round(float(np.mean(Pw[1:-1] / th[1:-1])), 3), "  kuramsal S(0)/S(0,5) =", round(th[0] / th[-1], 1), " = ((1+φ)/(1−φ))² =", round(((1 + phi) / (1 - phi)) ** 2, 1))

# 6) Dalgacıkla gürültü giderme: basamaklı bir sinyal (bir sensörün çalışma seviyeleri), σ = 3
n = 1024; temiz = np.zeros(n)
for s_, v in [(0, 10), (150, 22), (230, 8), (400, 30), (470, 14), (620, 25), (700, 5), (860, 18)]: temiz[s_:] = v
gur = temiz + rng.normal(0, 3, n)
rm = lambda z, sl=slice(None): round(float(np.sqrt(np.mean((z[sl] - temiz[sl]) ** 2))), 3)
sonuc = [["gürültülü sinyal", rm(gur), rm(gur, slice(390, 410))]]
for k_ in (11, 21):
    ma = pd.Series(gur).rolling(k_, center=True, min_periods=1).mean().values; sonuc.append([f"{k_} noktalı hareketli ortalama", rm(ma), rm(ma, slice(390, 410))])
for w, mode in [("haar", "hard"), ("haar", "soft"), ("db4", "hard")]:
    c = pywt.wavedec(gur, w, level=6); sig = np.median(np.abs(c[-1])) / 0.6745; esik = sig * np.sqrt(2 * np.log(n))
    cs = [c[0]] + [pywt.threshold(ci, esik, mode) for ci in c[1:]]
    sonuc.append([f"{w} dalgacığı, {mode} eşik", rm(pywt.waverec(cs, w)[:n]), rm(pywt.waverec(cs, w)[:n], slice(390, 410))])
print("\n6) σ tahmini (MAD/0,6745):", round(sig, 3), "  evrensel eşik σ√(2 ln n):", round(esik, 2))
print(pd.DataFrame(sonuc, columns=["yöntem", "RMSE", "400. gündeki sıçrama çevresinde RMSE"]).to_string(index=False))
print("   Haar ile elle örnek [4, 6, 10, 12]:", [np.round(a, 4).tolist() for a in pywt.wavedec([4, 6, 10, 12], "haar", level=2)])
```

Çıktı:

```
1) DFT tablosu (np.fft.fft ile aynı):
 k  Re X_k = Σ x_t cos(2πkt/n)  Im X_k = −Σ x_t sin(2πkt/n)  |X_k|  periodogram |X_k|²/n
 0                         8.0                         -0.0    8.0                  16.0
 1                         0.0                         -4.0    4.0                   4.0
 2                         0.0                         -0.0    0.0                   0.0
 3                        -0.0                          4.0    4.0                   4.0
   Parseval: Σ x_t² = 24.0  Σ |X_k|²/n = 24.0

2) Güneş lekesi, n = 309 : periodogramın tepesi f = 0.0906 → periyot 11.04 yıl;  Welch tepesi → 10.67 yıl

3) cos(2π·0,9·t) ile cos(2π·0,1·t) arasındaki en büyük fark: 8.9e-14

4) Beyaz gürültüde tahminin standart sapması / ortalaması (gerçek spektrum sabit)
   n  periodogram  Welch (64'lük parçalar)
 128        1.071                    0.603
1024        1.038                    0.220
8192        0.997                    0.106

5) AR(1): Welch / kuram oranının ortalaması 1.007   kuramsal S(0)/S(0,5) = 32.1  = ((1+φ)/(1−φ))² = 32.1

6) σ tahmini (MAD/0,6745): 3.166   evrensel eşik σ√(2 ln n): 11.79
                       yöntem  RMSE  400. gündeki sıçrama çevresinde RMSE
             gürültülü sinyal 3.072                                 3.571
11 noktalı hareketli ortalama 1.520                                 4.753
21 noktalı hareketli ortalama 1.860                                 6.312
    haar dalgacığı, hard eşik 0.765                                 0.167
    haar dalgacığı, soft eşik 2.016                                 2.776
     db4 dalgacığı, hard eşik 1.682                                 3.513
   Haar ile elle örnek [4, 6, 10, 12]: [[16.0], [-6.0], [-1.4142, -1.4142]]
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesaplar doğrulanıyor.** DFT tablosu `np.fft.fft` ile aynı: $X_0 = 8$, $X_1 = -4i$, $X_2 = 0$, $X_3 = 4i$. Parseval eşitliği her iki tarafta 24 veriyor. Haar örneğinin katsayıları da 16, $-6$, $-1{,}41$, $-1{,}41$.
- **Güneş lekesi döngüsü periodogramda açıkça görünüyor.** 309 yıllık seride tepe $f = 0{,}0906$'da, yani 11,04 yıllık periyotta. Welch tahmini 10,67 yıl veriyor; parçalar 128 yıl olduğu için frekans çözünürlüğü daha kabadır.
- **Aliasing tam bir eşitliktir.** 0,9 ve 0,1 frekanslı dalgaların örnekleri arasındaki fark $10^{-13}$ düzeyinde.
- **Periodogram n büyüse de gürültülü kalıyor.** Beyaz gürültüde göreli standart sapma $n = 128$, 1024 ve 8192 için 1,07, 1,04 ve 1,00; Welch ile 0,60, 0,22 ve 0,11.
- **AR(1) spektrumu kuramla örtüşüyor.** Welch tahmininin kuramsal yoğunluğa oranı ortalama 1,007; sıfır frekanstaki güç, 0,5 frekansındakinin 32,1 katı.
- **Sıçramalı sinyalde wavelet açıkça üstün.** Haar ile hard thresholding toplam RMSE'yi 3,07'den 0,77'ye, sıçrama çevresinde 3,57'den 0,17'ye indiriyor. 11 noktalı hareketli ortalama toplamda 1,52 veriyor ama sıçramayı yaydığı için o bölgede hata 4,75'e çıkıyor. Soft thresholding ve db4 dalgacığı bu sinyalde daha kötü; dalgacık ve eşikleme türü sinyale göre seçilmeli.

## Sık görülen sorunlar ve nasıl çözülür?

**Periodogramın tepesi sıfır frekansta, başka tepe görünmüyor.** Seride trend ya da düzey kayması vardır ve gücün çoğu düşük frekansta toplanmıştır. *Nasıl çözülür:* Ortalamayı ve trendi çıkarmak ya da fark almak; sonra periodogramı yeniden hesaplamak.

**Beklenen döngünün yanında birçok küçük tepe var.** Bunlar leakage'ın yan lobları ya da periodogramın kendi gürültüsü olabilir. *Nasıl çözülür:* Hann penceresi uygulamak, Welch ile ortalamak ve tepenin anlamlılığını kırmızı gürültü spektrumuna göre sınamak.

**Bulunan periyot gerçek döngüyle uyuşmuyor.** Döngünün frekansı Nyquist sınırını aşıyorsa başka bir frekansta görünür. *Nasıl çözülür:* Örnekleme sıklığını kontrol etmek; ilgilenilen döngünün en az iki katı sıklıkta veri toplamak.

**Kısa bir olay periodogramda görünmüyor.** Fourier dönüşümü, birkaç günlük bir olayın enerjisini bütün frekanslara ve bütün seriye yayar. *Nasıl çözülür:* STFT (spektrogram) ya da wavelet dönüşümüyle zaman-frekans analizi yapmak.

**Wavelet ile temizlenmiş sinyalde basamaklar ya da dalgalanmalar oluşuyor.** Dalgacık türü sinyale uymuyordur ya da eşik çok yüksektir. *Nasıl çözülür:* Düzgün sinyallerde Daubechies ya da Symlet dalgacıklarını, basamaklı sinyallerde Haar'ı denemek; eşiği ve ayrıştırma seviyesini çapraz doğrulamayla seçmek.

## Kendini sına

<details><summary>1. Saatlik ölçülen bir seride günlük döngünün frekansı nedir ve periodogramda nerede görünür?</summary>

Günlük döngünün periyodu 24 örnektir; frekansı $f = 1/24 \approx 0{,}0417$ döngü/örnektir. $n$ saatlik bir seride bu, $k = n/24$ numaralı Fourier frekansına denk gelir; $n$ 24'ün katıysa güç tek bir frekansta toplanır, değilse komşu frekanslara yayılır.
</details>

<details><summary>2. Periodogram neden tutarlı bir tahmin edici değildir ve Welch yöntemi bunu nasıl düzeltir?</summary>

$n$ büyüdükçe Fourier frekanslarının sayısı da büyür; her frekanstaki değer hâlâ yalnızca iki serbestlik derecesine (bir kosinüs ve bir sinüs katsayısına) dayanır ve varyansı küçülmez. Welch, seriyi parçalara bölüp her parçanın periodogramını ortalar; ortalanan parça sayısı arttıkça varyans azalır, karşılığında frekans çözünürlüğü parça uzunluğuyla sınırlanır.
</details>

<details><summary>3. Günde bir kez ölçülen bir sensörde 0,8 döngü/gün frekanslı bir titreşim var. Periodogramda ne görürüz?</summary>

0,8, Nyquist frekansını (0,5) aşar; örnekler bu titreşimi $1 - 0{,}8 = 0{,}2$ döngü/gün frekanslı, yani 5 günlük bir dalgadan ayırt edemez. Periodogramda tepe 0,2'de görünür. Gerçek titreşimi görmek için günde en az iki kez, pratikte daha sık ölçmek gerekir.
</details>

<details><summary>4. ACF ile spektral yoğunluk arasındaki ilişki nedir?</summary>

Wiener-Khinchin teoremine göre spektral yoğunluk, otokovaryans fonksiyonunun Fourier dönüşümüdür; otokovaryans da spektral yoğunluğun ters dönüşümüdür. İkisi aynı bilgiyi taşır: pozitif ve yavaş sönen bir ACF, gücün düşük frekanslarda toplandığı bir spektruma karşılık gelir.
</details>

<details><summary>5. Bir sinyalde sıçramaları korumak istiyoruz. Hareketli ortalama yerine wavelet gürültü giderme neden daha uygundur?</summary>

Hareketli ortalama her noktayı komşularıyla ortalar ve sıçramayı pencere genişliği boyunca yayar. Wavelet dönüşümünde sıçrama, sıçramanın yakınındaki birkaç büyük detail katsayısında temsil edilir; gürültü ise bütün katsayılara küçük değerler olarak yayılır. Eşikleme küçük katsayıları sıfırlarken büyükleri korur, böylece sıçrama keskin kalır.
</details>

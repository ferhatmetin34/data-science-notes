## Bu konu neden var?

Bir zaman serisini tahmin edilebilir kılan şey, bugünkü değerin geçmiş değerlerle ilişkili olmasıdır. Dün çok satan bir ürünün bugün de çok satması, bu saatteki trafik yoğunluğunun bir saat sonrakini haber vermesi bu ilişkinin örnekleridir. **Otokorelasyon (autocorrelation)**, bir zaman serisinin kendi geçmiş değerleriyle olan doğrusal ilişkisinin ölçüsüdür; bu ilişkinin her gecikmede ne kadar güçlü olduğunu gösteren fonksiyona **otokorelasyon fonksiyonu (ACF)** denir.

ACF ve onun kardeşi **kısmi otokorelasyon fonksiyonu (PACF)**, zaman serisi analizinin en çok kullanılan iki tanı aracıdır. Üç temel soruyu cevaplamaya yardım ederler. Birincisi, seride geçmişten öğrenilecek bir yapı var mı, yoksa seri beyaz gürültü mü? İkincisi, seri [durağan](#duraganlik) mı, yoksa fark almak mı gerekiyor? Üçüncüsü, seri bir [ARMA](#arima) modeliyle ifade edilecekse kaç AR ve kaç MA terimi gerekir? Ayrıca bir model kurulduktan sonra, artıklarda hâlâ yakalanmamış bir ilişki kalıp kalmadığını da ACF ve Ljung-Box testiyle kontrol ederiz.

**Kısaca:** ACF bir serinin kendi geçmişiyle ilişkisini her gecikmede ölçer, PACF bu ilişkinin aradaki gecikmelerden bağımsız kısmını gösterir; ikisi birlikte yapının var olup olmadığını, durağanlığı ve ARMA mertebelerini anlamaya yarar.

## Otokovaryans ve otokorelasyon

**Gecikme (lag)**, karşılaştırılan iki gözlem arasındaki zaman adımı sayısıdır. Günlük bir seride 1. gecikme "dün ile bugün", 7. gecikme "geçen haftanın aynı günü ile bugün" demektir.

Durağan bir süreçte $k$ gecikmeli **otokovaryans** $\gamma_k = \text{Cov}(Y_t, Y_{t-k})$, **otokorelasyon** ise bunun varyansa oranıdır: $\rho_k = \gamma_k / \gamma_0$. Otokorelasyon sıradan korelasyon gibi −1 ile 1 arasındadır; tek farkı, iki farklı değişkeni değil aynı serinin iki farklı zamandaki değerlerini karşılaştırmasıdır. $\rho_0$ her zaman 1'dir.

Veriden hesaplanan **örneklem otokorelasyonu**:

$$r_k = \frac{\sum_{t=k+1}^{n} (y_t - \bar y)(y_{t-k} - \bar y)}{\sum_{t=1}^{n} (y_t - \bar y)^2}$$

**Terimler:**
- $r_k$: $k$ gecikmeli örneklem otokorelasyonu; $\rho_k$'nin tahmini.
- $\bar y$: bütün serinin ortalaması. Her iki parantezde de aynı ortalama kullanılır; bu, durağanlık varsayımının bir sonucudur.
- Pay: aralarında $k$ adım olan bütün gözlem çiftlerinin, ortalamadan sapmalarının çarpımlarının toplamı. Çiftler aynı yönde sapıyorsa pozitif, ters yönde sapıyorsa negatif olur.
- Payda: sapmaların kareleri toplamı. Paydada bütün $n$ gözlem yer alırken payda yalnızca $n - k$ çift vardır.

Payın $n - k$ terimden oluşmasına rağmen her ikisinin de (dolaylı olarak) $n$'e bölünmesi bilinçli bir seçimdir. $n - k$ ile bölmek tek tek $r_k$ değerlerini daha yansız yapar, ama elde edilen otokorelasyon dizisinin geçerli bir korelasyon yapısı oluşturmasını (yani bunlardan kurulan matrisin pozitif tanımlı olmasını) garanti etmez. $n$ ile bölmek büyük gecikmelerdeki değerleri biraz sıfıra doğru çeker, ama her zaman tutarlı bir yapı üretir. Bu yüzden ders kitaplarının ve yazılımların çoğu $n$'i kullanır.

### Çözümlü örnek: kütüphane ziyaretçileri

Bir mahalle kütüphanesinin on günlük ziyaretçi sayısı (yüz kişi) 5, 7, 6, 8, 9, 7, 10, 9, 11, 10 olsun. Ortalama 8,2'dir. Ortalamadan sapmalar −3,2; −1,2; −2,2; −0,2; 0,8; −1,2; 1,8; 0,8; 2,8; 1,8'dir ve karelerinin toplamı 33,6'dır.

1. gecikme için ardışık dokuz çiftin sapma çarpımlarını toplarız: $(-3{,}2)(-1{,}2) + (-1{,}2)(-2{,}2) + \dots + (2{,}8)(1{,}8) = 12{,}36$. Buradan $r_1 = 12{,}36 / 33{,}6 = 0{,}368$ çıkar. 2. gecikmede sekiz çiftin toplamı 12,72'dir ve $r_2 = 0{,}379$; 3. gecikmede toplam 2,48 ve $r_3 = 0{,}074$'tür.

Pozitif $r_1$ ve $r_2$, kalabalık bir günü bir iki gün içinde yine kalabalık günlerin izlediğini söylüyor. Ama bu değerlerin anlamlı olup olmadığına karar vermek için bir ölçüt gerekir; on gözlemle hesaplanan bir korelasyon tesadüfen de 0,37 çıkabilir. Bir sonraki bölüm bu ölçütü veriyor.

**Kısaca:** örneklem otokorelasyonu, aralarında $k$ adım olan gözlemlerin ortalamadan sapmalarının ne kadar birlikte hareket ettiğini ölçer; kütüphane serisinde $r_1 = 0{,}37$ ve $r_2 = 0{,}38$ çıkıyor.

## Örneklem ACF'si ne kadar oynar? Bartlett formülü

Gerçek otokorelasyon sıfır olsa bile örneklemden hesaplanan $r_k$ tam sıfır çıkmaz. Ne kadar oynadığını bilmek, hangi çubukların gerçek bir ilişkiyi, hangilerinin gürültüyü gösterdiğini ayırmak için gereklidir. Bartlett (1946), büyük örneklemde $r_k$'nin yaklaşık normal dağıldığını ve varyansının şöyle olduğunu gösterdi:

$$\text{Var}(r_k) \approx \frac{1}{n}\left(1 + 2\sum_{j=1}^{k-1} \rho_j^2\right)$$

**Terimler:**
- $\text{Var}(r_k)$: $k$ gecikmeli örneklem otokorelasyonunun örneklemden örnekleme ne kadar değiştiği.
- $n$: gözlem sayısı; varyans $n$ ile ters orantılıdır.
- $\sum_{j=1}^{k-1} \rho_j^2$: $k$'dan küçük gecikmelerdeki gerçek otokorelasyonların karelerinin toplamı. Bu formül, sürecin $k - 1$ gecikmeden sonra gerçek korelasyonunun sıfır olduğu (MA($k-1$)) varsayımı altında, $k$. gecikme için geçerlidir.

İki özel durum pratikte çok kullanılır. Seri **beyaz gürültüyse** bütün $\rho_j$ sıfırdır ve $\text{Var}(r_k) \approx 1/n$ olur. Buradan, grafiklerde gördüğümüz $\pm 1{,}96/\sqrt{n}$ bandı çıkar: beyaz gürültüde her $r_k$ yaklaşık %95 olasılıkla bu bandın içindedir. Kütüphane örneğinde $n = 10$ için bant $\pm 0{,}62$'dir; $r_1 = 0{,}37$ ve $r_2 = 0{,}38$ bu bandın içinde kaldığı için on günlük veriyle anlamlı bir otokorelasyondan söz edemeyiz.

Seri bir **MA($q$) süreciyse** $q$'dan büyük gecikmelerde gerçek otokorelasyon sıfırdır ama bant daha geniştir: $\pm 1{,}96\sqrt{(1 + 2\sum_{j=1}^{q}\rho_j^2)/n}$. Sabit $\pm 1{,}96/\sqrt n$ bandını kullanmak bu durumda çok fazla yanlış alarm üretir. Python bölümündeki deneyde $\theta = 0{,}8$ olan bir MA(1) sürecinde 2–10. gecikmelerin %9,8'i sabit bandı aştı; Bartlett bandıyla bu oran %4,3'e, yani beklenen %5 civarına indi.

Bir başka tuzak **çoklu testtir**. 24 gecikmeyi aynı anda incelediğimizde, seri tam beyaz gürültü olsa bile ortalama 1,2 çubuğun bandı aşmasını bekleriz. Tek bir taşan çubuk, özellikle anlamlı bir gecikmede (örneğin aylık veride 12) değilse, model kurmak için yeterli kanıt değildir.

**Kısaca:** beyaz gürültüde örneklem otokorelasyonları yaklaşık $\pm 1{,}96/\sqrt n$ bandında kalır; MA sürecinde bant Bartlett formülüne göre genişler ve birçok gecikme birlikte incelenirken birkaç çubuğun tesadüfen taşacağı unutulmamalıdır.

## Teorik ACF: MA süreçleri kesilir, AR süreçleri söner

ACF'yi model belirlemede kullanabilmemizin nedeni, farklı süreçlerin farklı ve tanınabilir ACF biçimleri üretmesidir.

### MA($q$): $q$ gecikmeden sonra kesilme

**Hareketli ortalama süreci MA($q$)**, bugünkü değeri bugünkü ve son $q$ dönemin şoklarının ağırlıklı toplamı olarak yazar: $Y_t = \varepsilon_t + \theta_1\varepsilon_{t-1} + \dots + \theta_q\varepsilon_{t-q}$. MA(1) için otokovaryansları hesaplayalım:

$$\gamma_0 = (1 + \theta^2)\,\sigma^2, \qquad \gamma_1 = \text{Cov}(\varepsilon_t + \theta\varepsilon_{t-1},\ \varepsilon_{t-1} + \theta\varepsilon_{t-2}) = \theta\,\sigma^2, \qquad \gamma_k = 0 \ (k \ge 2)$$

**Terimler:**
- $\theta$: bir önceki dönemin şokunun bugüne taşınan payı.
- $\gamma_1$: iki ardışık değerin ortak tek bileşeni $\varepsilon_{t-1}$'dir; kovaryansa yalnızca o katkı yapar ve katkısı $\theta \cdot 1 \cdot \sigma^2$'dir.
- $\gamma_k = 0$: aralarında iki ya da daha çok adım olan değerlerin hiç ortak şoku yoktur.

Buradan $\rho_1 = \theta / (1 + \theta^2)$ ve $k \ge 2$ için $\rho_k = 0$ bulunur. Yani MA(1)'in ACF'si birinci gecikmeden sonra **keskin biçimde kesilir**. Genel kural da aynı mantıktan gelir: MA($q$) sürecinde aralarında $q$'dan fazla adım olan değerlerin ortak şoku yoktur, bu yüzden ACF $q$. gecikmeden sonra sıfırdır. $\theta = 0{,}6$ için $\rho_1 = 0{,}6/1{,}36 = 0{,}441$'dir. İlginç bir sonuç da şudur: $\theta/(1 + \theta^2)$ ifadesinin en büyük değeri $\theta = 1$'de 0,5'tir; dolayısıyla bir MA(1) sürecinin birinci gecikme otokorelasyonu hiçbir zaman 0,5'i geçemez. Örneklemde 0,8'lik bir $r_1$ görüyorsak, MA(1) iyi bir aday değildir.

### AR($p$): geometrik ya da dalgalı sönme

**Otoregresif süreç AR($p$)**, bugünkü değeri son $p$ değerin ağırlıklı toplamı ile yeni bir şok olarak yazar: $Y_t = \phi_1 Y_{t-1} + \dots + \phi_p Y_{t-p} + \varepsilon_t$. Denklemin iki tarafını $Y_{t-k}$ ile çarpıp beklenen değer alırsak ($k \ge 1$ için $\varepsilon_t$ geçmişle ilişkisiz olduğundan) **Yule-Walker denklemleri** elde edilir:

$$\rho_k = \phi_1\,\rho_{k-1} + \phi_2\,\rho_{k-2} + \dots + \phi_p\,\rho_{k-p}, \qquad k \ge 1$$

**Terimler:**
- $\rho_k$: $k$ gecikmeli teorik otokorelasyon.
- Sağ taraf: önceki $p$ otokorelasyonun, sürecin kendi katsayılarıyla ağırlıklı toplamı. Yani otokorelasyonlar sürecin kendisiyle aynı yineleme kuralına uyar.
- $\rho_0 = 1$ ve $\rho_{-k} = \rho_k$ kullanılır.

Bu denklemler ACF'nin hiçbir zaman tam kesilmediğini gösterir: her $\rho_k$ bir öncekilerden türetilir ve sıfıra ancak geometrik olarak (ya da karmaşık kökler varsa sönümlü bir sinüs dalgası biçiminde) yaklaşır. AR(1)'de bu doğrudan $\rho_k = \phi^k$ demektir.

**Çözümlü örnek.** $\phi_1 = 0{,}5$, $\phi_2 = 0{,}3$ olan bir AR(2) sürecini düşünelim; bir fabrikanın günlük enerji tüketiminin ortalamadan sapması olabilir. $k = 1$ için Yule-Walker denklemi $\rho_1 = \phi_1 + \phi_2\rho_1$ verir ($\rho_{-1} = \rho_1$ olduğu için), buradan $\rho_1 = \phi_1/(1 - \phi_2) = 0{,}5/0{,}7 = 0{,}714$. Sonra $\rho_2 = 0{,}5 \cdot 0{,}714 + 0{,}3 \cdot 1 = 0{,}657$, $\rho_3 = 0{,}5 \cdot 0{,}657 + 0{,}3 \cdot 0{,}714 = 0{,}543$. ACF yavaş yavaş sönüyor ve hangi gecikmede kesileceğine dair bir işaret vermiyor; mertebeyi anlamak için PACF'ye ihtiyacımız var.

**Kısaca:** MA($q$) sürecinde $q$ adımdan uzak değerlerin ortak şoku olmadığı için ACF $q$'dan sonra kesilir; AR($p$) sürecinde otokorelasyonlar Yule-Walker yinelemesine uyduğu için ACF kesilmez, söner.

## PACF: aradaki gecikmelerin etkisi çıkarılınca kalan ilişki

ACF'nin AR sürecinde sönmesinin nedeni, ilişkinin zincirleme aktarılmasıdır. AR(1)'de $Y_t$ ile $Y_{t-2}$ arasında doğrudan bir bağ yoktur; ama $Y_{t-2}$ $Y_{t-1}$'i, $Y_{t-1}$ de $Y_t$'yi etkilediği için ikisi dolaylı olarak ilişkilidir ve $\rho_2 = \phi^2$ çıkar. Bir dedeyle torununun boyu arasındaki benzerlik gibidir: aradaki ebeveyn hesaba katılınca dede ile torun arasında ek bir benzerlik kalmayabilir.

**Kısmi otokorelasyon (partial autocorrelation)**, $Y_t$ ile $Y_{t-k}$ arasındaki korelasyonun, aradaki $Y_{t-1}, \dots, Y_{t-k+1}$ değerlerinin doğrusal etkisi her ikisinden de çıkarıldıktan sonra kalan kısmıdır. Eşdeğer ve daha kullanışlı bir tanım regresyonla verilir: $Y_t$'yi son $k$ değerine regres edersek,

$$Y_t = \phi_{k1}\,Y_{t-1} + \phi_{k2}\,Y_{t-2} + \dots + \phi_{kk}\,Y_{t-k} + e_t$$

denklemindeki **son katsayı** $\phi_{kk}$, $k$. gecikmedeki kısmi otokorelasyondur.

**Terimler:**
- $\phi_{kj}$: $k$ gecikmeli regresyondaki $j$. katsayı; ilk indis modelin büyüklüğünü, ikinci indis gecikmeyi gösterir.
- $\phi_{kk}$: $k$. gecikmenin, ondan önceki $k-1$ gecikme modelde zaten varken ek olarak katkısı.
- $e_t$: regresyonun hatası.

Bu tanım, PACF'nin AR sürecinde neden kesildiğini doğrudan açıklar. Gerçek süreç AR($p$) ise, $p$'den fazla gecikmeli bir regresyonda fazladan eklenen gecikmelerin gerçek katsayısı sıfırdır; dolayısıyla $k > p$ için $\phi_{kk} = 0$. AR(2) örneğimizde $\phi_{11} = \rho_1 = 0{,}714$, $\phi_{22} = 0{,}3$ (tam olarak $\phi_2$), $\phi_{33} = 0$'dır.

MA sürecinde ise tablo tersine döner. Tersine çevrilebilir bir MA(1) süreci, sonsuz mertebeli bir AR süreci olarak yazılabilir: $\varepsilon_t = Y_t - \theta Y_{t-1} + \theta^2 Y_{t-2} - \dots$. Bütün gecikmelerin sıfırdan farklı bir katsayısı olduğu için PACF hiçbir zaman kesilmez, söner. $\theta = 0{,}6$ için PACF değerleri 0,441; −0,242; 0,141; −0,083 diye işaret değiştirerek azalır.

### PACF nasıl hesaplanır: Durbin-Levinson

Her gecikme için ayrı regresyon kurmak gerekmez. Kısmi otokorelasyonlar, otokorelasyonlardan **Durbin-Levinson yinelemesiyle** hesaplanır:

$$\phi_{kk} = \frac{\rho_k - \sum_{j=1}^{k-1} \phi_{k-1,j}\,\rho_{k-j}}{1 - \sum_{j=1}^{k-1} \phi_{k-1,j}\,\rho_j}, \qquad \phi_{k,j} = \phi_{k-1,j} - \phi_{kk}\,\phi_{k-1,k-j}$$

**Terimler:**
- Pay: $k$. gecikmedeki otokorelasyondan, bir önceki modelin ($k-1$ gecikmeli) zaten açıkladığı kısım çıkarılır. Geriye "yeni" ilişki kalır.
- Payda: bir önceki modelin açıklayamadığı varyans payı; yeni ilişkiyi ölçeklemek için kullanılır.
- İkinci denklem: yeni gecikme eklenince önceki katsayıların nasıl güncellendiğini verir.

$k = 2$ için formül sade bir hâl alır: $\phi_{22} = (\rho_2 - \rho_1^2)/(1 - \rho_1^2)$. Pay, $\rho_2$'den "yalnızca 1. gecikme zinciriyle beklenecek" korelasyonu ($\rho_1^2$) çıkarır. Kütüphane örneğinde $\phi_{22} = (0{,}379 - 0{,}368^2)/(1 - 0{,}368^2) = 0{,}281$ çıkar: iki gün önceki ziyaretçi sayısının, dünkü sayı bilindiğinde de bir miktar ek bilgi taşıdığını gösteriyor (yine de $n = 10$'da bandın içinde). AR(2) örneğinde aynı formül $(0{,}657 - 0{,}714^2)/(1 - 0{,}714^2) = 0{,}3$ verir.

**Kısaca:** PACF, $k$ gecikmeli regresyondaki son katsayıdır; AR($p$)'de $p$'den sonra kesilir, MA'da sonsuz AR gösterimi yüzünden söner ve otokorelasyonlardan Durbin-Levinson yinelemesiyle hesaplanır.

## ACF ve PACF ile model belirleme

Önceki iki bölümün sonucu, Box ve Jenkins'in model belirleme yönteminin özünü oluşturan şu tabloda özetlenir:

| | ACF | PACF |
|---|---|---|
| **AR(p)** | Yavaşça söner | $p$'den sonra kesilir |
| **MA(q)** | $q$'dan sonra kesilir | Yavaşça söner |
| **ARMA** | Söner | Söner |

![ACF ve PACF](gorseller/20_acf_pacf.png)

Tabloya iki önemli satır daha eklemek gerekir. **Durağan olmayan bir seride** ACF 1'e yakın başlar ve çok yavaş, neredeyse doğrusal azalır; PACF'de yalnızca birinci gecikme 1'e yakındır. Böyle bir tablo görüldüğünde önce [fark alınmalıdır](#duraganlik); ham serinin ACF'sinden ARMA mertebesi okunmaz. **Mevsimsel bir seride** ACF mevsim katlarında (aylık veride 12, 24, 36) tepe yapar. Mevsimsel AR'de bu tepeler yavaş söner, mevsimsel MA'da ilk mevsim gecikmesinden sonra kesilir; aynı okuma kuralları mevsim gecikmelerine uygulanır ve [SARIMA](#arima) modelinin mevsimsel mertebeleri belirlenir.

Tablonun en zayıf satırı ARMA'dır. İki fonksiyon da söndüğünde mertebeyi gözle belirlemek çok zordur: ARMA(1,1), AR(2) ve MA(2) benzer görünebilir. Python bölümündeki deneyde, ACF ve PACF'nin kesildiği yere bakan basit bir kural AR(1)'i %88, MA(1)'i %75 oranında doğru belirlerken ARMA(1,1)'i yalnızca %18 oranında buldu. Aynı serilerde BIC'e göre seçim ARMA(1,1)'i %90 oranında doğru buldu. Ama BIC de mükemmel değildir: AR(2)'yi %70 oranında buldu, çünkü küçük ikinci katsayıyı bazen gereksiz sayıp daha basit modeli seçti.

**Kısaca:** AR'de PACF, MA'da ACF kesilir; ARMA'da ikisi de söner ve gözle okumak güçleşir; durağan olmayan seride önce fark alınır, mevsimsel seride aynı kurallar mevsim gecikmelerine uygulanır.

## Artıklar beyaz gürültü mü? Ljung-Box testi

Bir model kurduktan sonra, artıklarda hâlâ bir otokorelasyon kalıp kalmadığını tek tek çubuklara bakarak değil, birçok gecikmeyi birlikte değerlendiren bir testle kontrol ederiz. **Ljung-Box testi**, ilk $h$ gecikmedeki otokorelasyonların hepsinin sıfır olduğu hipotezini test eder:

$$Q = n(n+2)\sum_{k=1}^{h} \frac{r_k^2}{n - k} \;\sim\; \chi^2_{h - m}$$

**Terimler:**
- $Q$: test istatistiği; otokorelasyonların karelerinin ağırlıklı toplamı. Bütün $r_k$ küçükse $Q$ da küçüktür.
- $h$: test edilen gecikme sayısı. Genellikle mevsimsel olmayan veride 10, mevsimsel veride $2m$ civarı seçilir.
- $n(n+2)/(n-k)$: küçük örneklem düzeltmesi. Box ve Pierce'ın ilk önerdiği $Q^* = n\sum r_k^2$ istatistiği küçük örneklemde ki-kare dağılımına kötü uyar; Ljung ve Box bu ağırlıkla uyumu iyileştirmiştir.
- $m$: modelde tahmin edilen ARMA parametresi sayısı ($p + q$). Test bir modelin artıklarına uygulanıyorsa serbestlik derecesi bu kadar azaltılır, çünkü model katsayıları zaten ilk birkaç gecikmenin korelasyonunu sıfıra yaklaştıracak biçimde seçilmiştir.
- $\chi^2_{h-m}$: sıfır hipotezi altında $Q$'nun yaklaşık dağılımı.

Kütüphane örneğinde $h = 2$ için $Q = 10 \cdot 12 \cdot (0{,}368^2/9 + 0{,}379^2/8) = 3{,}95$ ve 2 serbestlik dereceli ki-kare dağılımında $p = 0{,}138$'dir. On günlük veriyle seri beyaz gürültüden ayırt edilemiyor.

Ljung-Box testinin güçlü yanı, tek tek küçük ama birlikte anlamlı olan korelasyonları yakalamasıdır. Zayıf yanı ise yalnızca doğrusal ilişkiye bakmasıdır: artıklar ilişkisiz olsa bile karelerinde ilişki kalabilir (oynaklık kümelenmesi). Finansal getirilerde bu çok yaygındır ve artıkların karelerine uygulanan Ljung-Box testi (McLeod-Li testi) ya da ARCH testi ile kontrol edilir.

**Kısaca:** Ljung-Box testi ilk $h$ gecikmedeki otokorelasyonları birlikte test eder; model artıklarına uygulanırken serbestlik derecesinden parametre sayısı düşülür ve doğrusal olmayan bağımlılık için karelerine de bakılmalıdır.

## Sınırlamalar ve nasıl çözülür?

**Karışık ARMA modellerinde ACF ve PACF yetersiz kalır.** İki fonksiyon da söndüğünde mertebe gözle belirlenemez. Çözüm: birkaç aday modeli AIC ya da BIC ile karşılaştırmak, Cryer ve Chan'ın önerdiği **genişletilmiş otokorelasyon fonksiyonunu (EACF)** kullanmak (EACF bir tablo üzerinde sıfırlardan oluşan bir üçgenin köşesine bakarak $p$ ve $q$'yu birlikte önerir) ya da `pmdarima.auto_arima` gibi otomatik arama yapmak. Seçilen modelin artıkları yine Ljung-Box ile kontrol edilmelidir.

**Trend ve mevsim yapay otokorelasyon üretir.** Trendli bir serinin ACF'si büyük ve yavaş sönen değerler gösterir; bu, gerçek bir dinamikten değil, trendden gelir. Çözüm: ACF'yi incelemeden önce seriyi [durağanlaştır](#duraganlik): fark al, mevsimsel fark al ya da trendi ve mevsimi ayıklanmış artıklara bak.

**Aykırı değerler otokorelasyonu bozar.** Tek bir büyük değer hem paydayı büyütür hem de iki ayrı gecikmedeki çarpımları etkiler; bütün $r_k$ değerleri sıfıra doğru çekilir ya da yapay tepeler oluşur. Çözüm: aykırı değerleri önce bul ve modelle (kukla değişken, robust ayrıştırma), gerekirse sıra (rank) tabanlı ya da robust otokorelasyon tahmincileri kullan.

**Kısa serilerde bant çok geniştir.** $n = 30$'da bant $\pm 0{,}36$'dır; orta güçteki ilişkiler görülmez. Çözüm: daha uzun veri topla, alan bilgisini kullan (örneğin günlük satışta haftalık etkinin var olduğu zaten bilinir) ve basit modelleri tercih et.

**ACF yalnızca doğrusal ilişkiyi ölçer.** Bir seri $Y_t = \varepsilon_t + \varepsilon_{t-1}^2$ gibi doğrusal olmayan bir yapıya sahipse ACF sıfıra yakın çıkabilir. Çözüm: serinin karelerinin ya da mutlak değerlerinin ACF'sine bak, karşılıklı bilgi (mutual information) gibi doğrusal olmayan bağımlılık ölçülerini kullan.

**Kısaca:** karışık modellerde bilgi kriterleri ve EACF, yapay korelasyonlara karşı durağanlaştırma, aykırı değerlere karşı robust yöntemler, doğrusal olmayan bağımlılık için kareler ve karşılıklı bilgi kullanılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Güven bandı | R'nin `acf` grafiği ve birçok ders kitabı sabit $\pm 1{,}96/\sqrt n$ bandını çizer; statsmodels'ın `plot_acf` fonksiyonu varsayılan olarak Bartlett formülüyle her gecikmede genişleyen bir bant çizer | Beyaz gürültüyü test ederken sabit bant, MA mertebesini belirlerken Bartlett bandı uygundur; hangi bandın çizildiğine dikkat et |
| Paydadaki bölen | Çoğu kaynak ve yazılım $n$ ile böler; bazı ders notları ve `pandas.Series.autocorr` her gecikme için ayrı ayrı Pearson korelasyonu hesaplar | Büyük gecikmelerde iki yöntem farklı sonuç verir; model belirlemede $n$ ile bölünen tanımı kullan |
| PACF tahmini | statsmodels'ta Yule-Walker, OLS ve Levinson-Durbin gibi birçok yöntem vardır ve kısa serilerde sonuçlar farklılaşır; Cryer ve Chan Durbin-Levinson'ı temel alır | Kısa serilerde yöntemler arasındaki farkı kontrol et; tutarlı olmak için hep aynı yöntemi kullan |
| Box-Pierce ve Ljung-Box | Box ve Jenkins'in ilk baskıları $Q^*$'ı kullanır; Cryer ve Chan ile modern yazılımlar Ljung-Box'ı önerir | Küçük örneklemde Ljung-Box'ı kullan; model artıklarında serbestlik derecesini $p + q$ kadar düşürmeyi unutma |
| Model belirlemenin rolü | Box-Jenkins geleneği ACF ve PACF ile elle belirlemeyi merkeze koyar; Hyndman ve Athanasopoulos gibi modern kaynaklar bilgi kriterleriyle otomatik aramayı önerir ve ACF'yi daha çok kontrol aracı olarak görür | ACF ve PACF ile aday aralığını daralt, bilgi kriterleriyle seç, artıkları ACF ve Ljung-Box ile doğrula |

**Kısaca:** kaynaklar güven bandının nasıl çizileceğinde, PACF'nin hangi yöntemle tahmin edileceğinde ve ACF ile PACF'nin model belirlemede ana araç mı kontrol aracı mı olduğunda ayrışıyor.

## Simülasyon: modelin parmak izini oku

Simülasyonda bir süreç seçiyorsun ve ondan bir seri üretiliyor. Grafikler serinin kendisini, örneklem ACF'sini ve PACF'sini gösteriyor; siyah noktalar teorik değerlerdir, turuncu çubuklar bandı aşan gecikmelerdir. "Tahmin oyunu" modunda süreç ve parametreleri gizlenir; yalnızca grafiklere bakarak hangi model olduğunu bulmaya çalışırsın.

<!-- sim -->

Denemeye değer birkaç şey:

- **AR(1), $\phi_1 = 0{,}7$, $n = 200$:** ACF geometrik söner ve 24 gecikmeden 9'u bandın dışındadır; PACF'de yalnızca birinci gecikme büyüktür. $\phi_1$'i negatif yap: ACF işaret değiştirerek söner, PACF yine birinci gecikmede kesilir.
- **MA(1), $\theta_1 = 0{,}6$:** ACF birinci gecikmeden sonra kesilir; PACF işaret değiştirerek söner. $\theta_1$'i 0,9'a çıkar: teorik $\rho_1$ yalnızca 0,497'ye çıkar, hiçbir zaman 0,5'i geçmez.
- **AR(2), $\phi_1 = 0{,}5$, $\phi_2 = 0{,}3$:** ACF yavaş söner (10 gecikme bandı aşar), PACF iki gecikmeden sonra kesilir. $\phi_2$'yi −0,5 yap: ACF sönümlü bir dalga biçimini alır, çünkü karakteristik denklemin kökleri karmaşık sayı olur.
- **Beyaz gürültü:** farklı tohumlarda 24 gecikmeden birinin ya da ikisinin bandı aştığını görürsün, ama Ljung-Box $p$ değeri 0,2 ile 0,9 arasında kalır. Tek bir taşan çubuk model kurmak için yeterli değildir.
- **Rastgele yürüyüş:** ACF'nin 24 çubuğunun hepsi bandın dışındadır ve neredeyse doğrusal azalır. Bu tablo "önce fark al" demektir.
- **Tahmin oyunu:** birkaç tur oyna. ARMA(1,1) ve AR(2) en sık karıştırılan modellerdir; gözle okumanın sınırını burada hissedersin.

**Kısaca:** AR'de PACF, MA'da ACF'nin kesildiğini, rastgele yürüyüşte ACF'nin sönmediğini ve beyaz gürültüde bile birkaç çubuğun tesadüfen taştığını grafiklerde doğrudan görebilirsin.

## Python ile

Dört deney yaptık: kütüphane örneğinin doğrulanması ve iki sürecin teorik ACF ile PACF'si, beş farklı süreçte ACF ve PACF kesilme kuralı ile BIC'in doğru mertebeyi bulma oranları, MA(1) sürecinde sabit bant ile Bartlett bandının karşılaştırılması ve 1700–2008 yıllık güneş lekesi sayıları üzerinde model belirleme.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
import statsmodels.api as sm
from statsmodels.tsa.stattools import acf, pacf
from statsmodels.tsa.arima_process import ArmaProcess
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.stats.diagnostic import acorr_ljungbox

# 0) Kütüphane örneği: elle hesaplanan değerler
y = np.array([5, 7, 6, 8, 9, 7, 10, 9, 11, 10], dtype=float)
print("0) ACF lag 1-3:", acf(y, nlags=3)[1:].round(3), " PACF lag 1-2:", pacf(y, nlags=2, method="ldb")[1:].round(3))
print("   Ljung-Box Q(2):", acorr_ljungbox(y, lags=[2]).round(3).values.tolist(), " bant ±", round(1.96 / np.sqrt(len(y)), 3))

# 1) teorik ACF/PACF (statsmodels işaret kuralı: ar=[1, -φ1, -φ2], ma=[1, θ1])
for ad, ar, ma in [("AR(2) φ=(0,5; 0,3)", [1, -.5, -.3], [1]), ("MA(1) θ=0,6", [1], [1, .6])]:
    p = ArmaProcess(ar, ma)
    print(f"\n1) {ad}: ACF", p.acf(5)[1:].round(3), " PACF", p.pacf(5)[1:].round(3))

# 2) mertebe belirleme: kesilme kuralı mı, BIC mi?
rng = np.random.default_rng(3)
def kural(x, n):
    b = 1.96 / np.sqrt(n); r = acf(x, nlags=10)[1:]; pr = pacf(x, nlags=10, method="ldb")[1:]
    ia = np.abs(r) > b; ip = np.abs(pr) > b
    # PACF ilk birkaç lag'den sonra kesilip ACF sönüyorsa AR, tersi MA
    p_cut = next((k for k in range(1, 4) if ip[:k].all() and not ip[k:6].any()), None)
    q_cut = next((k for k in range(1, 4) if ia[:k].all() and not ia[k:6].any()), None)
    if p_cut and not q_cut: return (p_cut, 0)
    if q_cut and not p_cut: return (0, q_cut)
    if p_cut and q_cut: return (p_cut, 0) if p_cut <= q_cut else (0, q_cut)
    return (1, 1)
modeller = {"AR(1)": ([1, -.6], [1], (1, 0)), "AR(2)": ([1, -.5, -.3], [1], (2, 0)), "MA(1)": ([1], [1, .6], (0, 1)),
            "MA(2)": ([1], [1, .5, .4], (0, 2)), "ARMA(1,1)": ([1, -.6], [1, .5], (1, 1))}
rows = []
for ad, (ar, ma, gercek) in modeller.items():
    dk = db = 0; R = 40
    for _ in range(R):
        x = ArmaProcess(ar, ma).generate_sample(200, distrvs=rng.standard_normal, burnin=100)
        dk += kural(x, 200) == gercek
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            bic = {(p, q): ARIMA(x, order=(p, 0, q)).fit().bic for p in range(3) for q in range(3)}
        db += min(bic, key=bic.get) == gercek
    rows.append([ad, f"%{100 * dk / R:.0f}", f"%{100 * db / R:.0f}"])
print("\n2) Doğru mertebeyi bulma oranı (n=200, 40 seri)")
print(pd.DataFrame(rows, columns=["gerçek model", "ACF/PACF kesilme kuralı", "BIC (p,q ≤ 2)"]).to_string(index=False))

# 3) Bartlett bandı: MA(1) θ=0,8, lag 2-10 için yanlış alarm
th = .8; r1 = th / (1 + th ** 2); n = 100; yanlis_n = yanlis_b = 0; toplam = 0
for _ in range(1000):
    x = ArmaProcess([1], [1, th]).generate_sample(n, distrvs=rng.standard_normal)
    r = acf(x, nlags=10)[2:]
    yanlis_n += np.sum(np.abs(r) > 1.96 / np.sqrt(n)); yanlis_b += np.sum(np.abs(r) > 1.96 * np.sqrt((1 + 2 * r1 ** 2) / n)); toplam += len(r)
print(f"\n3) MA(1) θ=0,8, n=100: lag 2-10'da bandı aşma oranı  ±1,96/√n: %{100 * yanlis_n / toplam:.1f}   Bartlett bandı: %{100 * yanlis_b / toplam:.1f}")

# 4) gerçek veri: yıllık güneş lekesi sayısı (1700-2008)
ss = sm.datasets.sunspots.load_pandas().data["SUNACTIVITY"].values
r = acf(ss, nlags=12); pr = pacf(ss, nlags=12, method="ldb")
print("\n4) Güneş lekeleri: ACF lag 1, 5, 11:", r[[1, 5, 11]].round(2), " PACF lag 1-4:", pr[1:5].round(2), " bant ±", round(1.96 / np.sqrt(len(ss)), 3))
for p in (2, 9):
    m = ARIMA(ss, order=(p, 0, 0)).fit()
    lb = acorr_ljungbox(m.resid, lags=[20], model_df=p)
    print(f"   AR({p}): BIC {m.bic:.1f}  artıklarda Ljung-Box Q(20)={lb.lb_stat.iloc[0]:.1f}, p={lb.lb_pvalue.iloc[0]:.3f}")
```

Çıktı:

```
0) ACF lag 1-3: [0.368 0.379 0.074]  PACF lag 1-2: [0.368 0.281]
   Ljung-Box Q(2): [[3.954, 0.138]]  bant ± 0.62

1) AR(2) φ=(0,5; 0,3): ACF [0.714 0.657 0.543 0.469]  PACF [ 0.714  0.3    0.    -0.   ]

1) MA(1) θ=0,6: ACF [0.441 0.    0.    0.   ]  PACF [ 0.441 -0.242  0.141 -0.083]

2) Doğru mertebeyi bulma oranı (n=200, 40 seri)
gerçek model ACF/PACF kesilme kuralı BIC (p,q ≤ 2)
       AR(1)                     %88           %95
       AR(2)                     %88           %70
       MA(1)                     %75           %95
       MA(2)                     %52           %80
   ARMA(1,1)                     %18           %90

3) MA(1) θ=0,8, n=100: lag 2-10'da bandı aşma oranı  ±1,96/√n: %9.8   Bartlett bandı: %4.3

4) Güneş lekeleri: ACF lag 1, 5, 11: [ 0.82 -0.43  0.65]  PACF lag 1-4: [ 0.82 -0.68 -0.15  0.05]  bant ± 0.112
   AR(2): BIC 2637.6  artıklarda Ljung-Box Q(20)=55.0, p=0.000
   AR(9): BIC 2611.7  artıklarda Ljung-Box Q(20)=18.3, p=0.074
```

Sonuçlardan çıkanlar:

- **Kütüphane örneği:** elle bulunan $r_1 = 0{,}368$, $r_2 = 0{,}379$, $\phi_{22} = 0{,}281$ ve $Q(2) = 3{,}95$ ($p = 0{,}138$) değerleri kütüphanenin sonuçlarıyla aynı. Bant $\pm 0{,}62$ olduğu için on günlük veriyle hiçbir korelasyon anlamlı değil.
- **Teorik değerler:** AR(2)'nin ACF'si 0,714; 0,657; 0,543; 0,469 diye söner, PACF'si 0,714 ve 0,3'ten sonra tam sıfırdır. MA(1)'de durum tersidir: ACF 0,441'den sonra sıfır, PACF işaret değiştirerek söner. statsmodels'ın `ArmaProcess` sınıfı AR katsayılarını ters işaretle ($[1, -\phi_1, -\phi_2]$) bekler; bu sık yapılan bir hatadır.
- **Mertebe belirleme:** basit kesilme kuralı saf AR ve MA süreçlerinde %52–88 başarılı, ARMA(1,1)'de yalnızca %18. BIC, ARMA(1,1)'de %90'a, MA(1)'de %95'e çıkıyor; ama AR(2)'de %70'te kalıyor, çünkü $\phi_2 = 0{,}3$ gibi küçük bir katsayıyı bazen gereksiz sayıyor. İki yöntem birbirini tamamlıyor.
- **Bartlett bandı:** MA(1) sürecinde sabit bant 2–10. gecikmelerde %9,8 yanlış alarm veriyor; Bartlett bandı bu oranı %4,3'e indiriyor.
- **Güneş lekeleri:** ACF 11. gecikmede yine yükseliyor (0,65); yaklaşık 11 yıllık güneş döngüsü. PACF ilk iki gecikmede çok büyük (0,82 ve −0,68), sonra hızla küçülüyor; bu bir AR(2) adayı gösteriyor. Ama AR(2)'nin artıklarında Ljung-Box $Q(20) = 55{,}0$ ve $p < 0{,}001$: model döngüyü tam yakalamıyor. AR(9)'un BIC'i daha düşük (2611,7'ye karşı 2637,6) ve artıkları beyaz gürültüden ayırt edilemiyor ($p = 0{,}074$). PACF'nin ilk bakışta önerdiği model, artık kontrolüyle düzeltildi.

**Kısaca:** elle hesaplar kütüphaneyle uyuşuyor; kesilme kuralı saf AR ve MA'da işe yarıyor ama karışık modelde başarısız, BIC ise küçük katsayıları gözden kaçırabiliyor; MA'da Bartlett bandı gerekiyor ve güneş lekelerinde PACF'nin önerdiği AR(2) artık kontrolünden geçemiyor.

## Sık görülen sorunlar ve nasıl çözülür?

**ACF çok yavaş sönüyor ve hiçbir model iyi oturmuyor.** Seri muhtemelen durağan değildir. Çözüm: ADF ve KPSS ile [durağanlığı](#duraganlik) test et, gerekirse fark al ve ACF'yi farklanmış seri üzerinde yeniden incele.

**Fark aldıktan sonra ACF'nin birinci gecikmesi −0,5 civarında.** Seri fazla fark alınmış olabilir. Çözüm: bir fark eksilt ve trendi bir değişkenle modellemeyi dene.

**Mevsimsel tepeler mertebe okumayı zorlaştırıyor.** 12. gecikmedeki büyük bir değer, kısa gecikmelerdeki deseni okumayı karıştırır. Çözüm: önce mevsimsel yapıyı belirle (mevsimsel fark ya da mevsimsel terim), sonra kalan kısa gecikme desenine bak; mevsim gecikmeleri ile kısa gecikmeleri ayrı ayrı yorumla.

**Model artıklarında birkaç çubuk bandın dışında ama Ljung-Box anlamsız.** Bu, çoklu testin doğal sonucu olabilir. Çözüm: taşan çubuklar anlamlı gecikmelerde mi (örneğin 7, 12, 24) diye bak; anlamlı bir gecikmede değilse ve Ljung-Box anlamsızsa modeli değiştirmeye gerek yoktur.

**Ljung-Box anlamlı ama ACF'de belirgin bir tepe yok.** Küçük korelasyonlar birçok gecikmeye yayılmış olabilir. Çözüm: modele bir AR ya da MA terimi ekleyip artıkları yeniden test et; gecikme sayısı $h$'nin seçimine duyarlılığı da kontrol et.

**Statsmodels'ta katsayıların işareti ters çıkıyor.** `ArmaProcess` AR katsayılarını $[1, -\phi_1, \dots]$ biçiminde, yani polinomun katsayıları olarak ister. Çözüm: `ArmaProcess.from_coeffs(arcoefs=[φ1, φ2], macoefs=[θ1])` kullan ya da işaretleri dikkatle çevir.

**Kısaca:** yavaş sönen ACF'de önce durağanlaştır, −0,5'lik birinci gecikmede fazla farkı düşün, mevsim ve kısa gecikmeleri ayrı oku, tek taşan çubuğa değil Ljung-Box'a ve anlamlı gecikmelere bak, statsmodels'ta işaret kuralına dikkat et.

## Kendini sına

<details><summary>1. 400 gözlemlik bir seride $r_1 = 0{,}12$. Beyaz gürültü hipotezi altında bu değer bandın dışında mı?</summary>

Bant $\pm 1{,}96/\sqrt{400} = \pm 0{,}098$'dir. $0{,}12 > 0{,}098$ olduğu için bandın dışındadır; %5 düzeyinde birinci gecikmede sıfırdan farklı bir otokorelasyon vardır.
</details>

<details><summary>2. Bir MA(1) sürecinde $\theta = -0{,}5$. Teorik $\rho_1$ ve $\rho_2$ nedir?</summary>

$\rho_1 = -0{,}5/(1 + 0{,}25) = -0{,}4$ ve $\rho_2 = 0$'dır.
</details>

<details><summary>3. Bir AR(1) sürecinde $\phi = 0{,}8$. İlk üç otokorelasyon ve ilk üç kısmi otokorelasyon nedir?</summary>

ACF: 0,8; 0,64; 0,512. PACF: 0,8; 0; 0. AR(1)'de ikinci ve sonraki gecikmelerin, birinci gecikme bilindiğinde ek katkısı yoktur.
</details>

<details><summary>4. Bir seride $r_1 = 0{,}6$ ve $r_2 = 0{,}5$. İkinci kısmi otokorelasyon nedir ve ne anlama gelir?</summary>

$\phi_{22} = (0{,}5 - 0{,}36)/(1 - 0{,}36) = 0{,}21875 \approx 0{,}22$'dir. İki dönem önceki değer, bir önceki değer bilindiğinde de ek bir bilgi taşıyor; seri AR(1)'den daha zengin bir yapıya (örneğin AR(2)) sahip olabilir.
</details>

<details><summary>5. Örneklem ACF'si birinci gecikmede 0,85 ve sonra hızla sıfıra iniyor. MA(1) uygun bir aday mıdır?</summary>

Hayır. MA(1) sürecinde teorik $\rho_1$ hiçbir zaman 0,5'i geçemez. Bu kadar yüksek bir birinci gecikme otokorelasyonu, büyük olasılıkla bir AR bileşenine işaret eder; PACF'ye bakmak gerekir.
</details>

<details><summary>6. 100 gözlemlik bir ARMA(1,1) modelinin artıklarında Ljung-Box $Q(10) = 16{,}2$. Hangi serbestlik derecesiyle test edilir ve sonuç nedir?</summary>

Serbestlik derecesi $10 - 2 = 8$'dir. $\chi^2_8$ dağılımının %5 kritik değeri 15,51'dir; $16{,}2 > 15{,}51$ olduğu için artıklar %5 düzeyinde beyaz gürültü değildir ($p \approx 0{,}04$). Modelde yakalanmamış bir yapı kalmış olabilir.
</details>

<details><summary>7. Aylık bir seride ACF 12, 24 ve 36. gecikmelerde büyük ve yavaş sönüyor, PACF ise yalnızca 12. gecikmede büyük. Mevsimsel kısım için ne önerirsin?</summary>

Mevsim gecikmelerinde ACF söner, PACF ilk mevsim gecikmesinden sonra kesilir: bu, mevsimsel bir AR(1) yapısına, yani SARIMA'da $P = 1$'e işaret eder. ACF mevsim gecikmelerinde çok yavaş sönüyorsa (neredeyse 1'e yakın değerler), mevsimsel fark almak da düşünülmelidir.
</details>

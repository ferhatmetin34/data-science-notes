## Bu konu neden var?

İstatistiksel testler çoğunlukla her değişkene ayrı ayrı ya da verinin tamamını kapsayan tek bir dağılıma bakar. Gerçek veride ise değişkenler arasında güçlü ilişkiler vardır: bir fabrikadaki sıcaklık ve basınç sensörleri birlikte hareket eder, bir müşterinin geliri ile harcaması birbirini izler. **Doğrusal anomali tespiti yöntemleri**, normal verinin bu ilişkileri tanımlayan düşük boyutlu bir doğrusal yapıya (bir doğruya, düzleme ya da alt uzaya) uyduğunu varsayan ve bu yapıdan belirgin biçimde sapan gözlemleri aykırı sayan yöntemlerdir.

Bu sayfa üç yaklaşımı ele alır. **Regresyon tabanlı** yöntemler bir değişkeni diğerlerinden tahmin eder ve tahmine uymayan ya da modeli tek başına çarpıtan gözlemleri arar. **PCA tabanlı** yöntemler hedef değişken seçmeden verinin ana alt uzayını bulur ve gözlemin bu alt uzaydan uzaklığını (yeniden kurma hatası) ve alt uzay içindeki konumunu ayrı ayrı ölçer; bu yaklaşım endüstriyel süreç izlemenin temelidir. **One-class SVM** ise normal verinin bulunduğu bölgeyi bir çekirdek fonksiyonuyla esnek bir sınır olarak çizer; doğrusal bir model olarak başlar ama çekirdek sayesinde eğri biçimli normal bölgeleri de tanımlayabilir.

**Kısaca:** doğrusal yöntemler normal verinin değişkenler arası ilişkileri taşıyan bir alt uzayda durduğunu varsayar ve bu yapıya uymayan gözlemleri arar; regresyon artıkları, PCA'nın iki istatistiği ve one-class SVM'in sınırı bu fikrin üç farklı biçimidir.

## Regresyon tabanlı aykırı değerler

Bir regresyon modelinde aykırılığın iki ayrı boyutu vardır ve ikisi sık karıştırılır. **Dikey aykırı değer**, açıklayıcı değişkenler bakımından sıradan olup hedef değişkende modelden çok sapan gözlemdir; büyük bir artık üretir. **Yüksek kaldıraçlı (high leverage) gözlem**, açıklayıcı değişkenlerde verinin geri kalanından uzakta duran gözlemdir; regresyon doğrusunu kendine doğru çekebildiği için artığı küçük çıkabilir. Bir gözlemin modeli gerçekten değiştirip değiştirmediğine ise **etki (influence)** denir.

### Kaldıraç

Doğrusal regresyonda tahminler $\hat y = Hy$ biçimindedir; $H = X(X^{\top}X)^{-1}X^{\top}$ matrisine **şapka matrisi** denir. Köşegen elemanı $h_{ii}$, $i$. gözlemin kendi tahminine ne kadar katkı yaptığını gösterir ve bu gözlemin **kaldıracıdır**. Kaldıraçlar 0 ile 1 arasındadır ve toplamları parametre sayısı $p$'ye eşittir, bu yüzden ortalama kaldıraç $p/n$'dir. Yaygın kural, kaldıracı $2p/n$'yi aşan gözlemleri incelemektir. Tek açıklayıcılı regresyonda kaldıraç $h_{ii} = \frac{1}{n} + \frac{(x_i - \bar x)^2}{\sum_j (x_j - \bar x)^2}$'dir; yani gözlem $x$ ortalamasından uzaklaştıkça artar.

### Studentized artık ve Cook uzaklığı

Ham artık $e_i = y_i - \hat y_i$ yüksek kaldıraçlı noktalarda yanıltıcı biçimde küçüktür, çünkü doğru o noktaya yaklaşmıştır. Artığın varyansı aslında $\sigma^2(1 - h_{ii})$'dir. **Dışlanmış (externally) studentized artık** bu düzeltmeyi yapar ve gözlemin kendisini varyans tahminine katmaz:

$$t_i = \frac{e_i}{s_{(i)}\sqrt{1 - h_{ii}}}, \qquad D_i = \frac{e_i^2}{p\,s^2}\cdot\frac{h_{ii}}{(1 - h_{ii})^2}$$

**Terimler:**
- $s_{(i)}$: $i$. gözlem çıkarılarak hesaplanan artık standart sapması; aykırı değerin kendi tahminini şişirmesini önler.
- $t_i$: model doğruysa yaklaşık $n - p - 1$ serbestlik dereceli t dağılımına uyar; $|t_i| > 3$ yaygın bir eşiktir.
- $D_i$: **Cook uzaklığı**; $i$. gözlem çıkarılınca bütün tahminlerin ne kadar değiştiğinin ölçüsü. Hem artığın büyüklüğünü hem kaldıracı içerir. $D_i > 4/n$ incelemeye değer, $D_i > 1$ çok etkili kabul edilir.

### Çözümlü örnek

Yedi mağazanın reklam harcaması (bin TL) ve satışı (bin adet) şöyle olsun: (1; 3,2), (2; 4,8), (3; 7,1), (4; 9,0), (5; 10,9), (6; 13,2) ve (15; 18,0). Son mağaza hem reklamda diğerlerinden çok uzaktır hem de satışı ilk altı mağazanın eğilimine uymaz: o eğilim (eğim 2,0) 15 birim reklamda 31 bin satış öngörür.

Bütün veriye uydurulan doğrunun eğimi 1,02'ye düşer; son mağaza doğruyu kendine çekmiştir. Bu yüzden onun ham artığı yalnızca $-1{,}5$'tir ve diğer mağazalarınkinden (−2,0 ile 2,9 arası) bile küçüktür. Ama kaldıracı 0,885'tir ($2p/n = 0{,}57$ sınırının çok üstünde), dışlanmış studentized artığı $-24{,}3$, Cook uzaklığı 19,2'dir. Ham artığa bakan biri bu mağazayı hiç fark etmezdi; kaldıraç ve etki ölçüleri onu açıkça gösterir. Tersine, $x = 3{,}5$ ve $y = 20$ olan bir mağaza eklenseydi kaldıracı yalnızca 0,14, studentized artığı çok büyük ama Cook uzaklığı 0,42 olurdu: dikey bir aykırı değer, ama doğruyu fazla değiştirmeyen bir nokta.

Regresyon tanılaması da maskelemeye açıktır: birbirine yakın iki yüksek kaldıraçlı nokta birbirinin etkisini gizleyebilir. Bu durumda **sağlam regresyon** yöntemleri kullanılır: Huber kaybı büyük artıkların etkisini sınırlar, **LTS (least trimmed squares)** artıkların yalnızca en küçük $h$ tanesinin karelerini toplar ve %50'ye kadar kırılma noktasına ulaşır, **RANSAC** ise rastgele küçük alt kümelere model uydurup en çok noktanın uyduğu modeli seçer. Varsayımların ayrıntısı [regresyon varsayımları](#regresyon-varsayimlari) sayfasındadır.

**Kısaca:** regresyonda aykırılık iki boyutludur: büyük artık (dikey aykırı) ve büyük kaldıraç; ham artık yüksek kaldıraçlı noktalarda yanıltır, studentized artık ve Cook uzaklığı bunu düzeltir, maskeleme durumunda sağlam regresyon gerekir.

## PCA tabanlı yöntemler: T² ve SPE

PCA, verinin varyansının büyük kısmını taşıyan $m$ boyutlu bir alt uzay bulur (ayrıntısı [PCA](#pca) sayfasında). Her gözlem bu alt uzaya düşen bir kısım ile alt uzaya dik bir artık kısmın toplamıdır:

$$x = \hat x + e, \qquad \hat x = P\,P^{\top}x, \qquad t = P^{\top}x$$

**Terimler:**
- $x$: merkezlenmiş (genellikle standartlaştırılmış) gözlem vektörü.
- $P$: ilk $m$ temel bileşenin yükleri; $d \times m$ boyutlu bir matris.
- $t$: gözlemin bileşen skorları, yani alt uzay içindeki koordinatları.
- $\hat x$: gözlemin alt uzaydan yeniden kurulmuş hâli; $e = x - \hat x$ ise artığıdır.

Bu ayrıştırma iki farklı aykırılık türünü birbirinden ayırır ve her biri için ayrı bir istatistik tanımlanır.

**Hotelling T² istatistiği**, gözlemin alt uzay içinde merkezden ne kadar uzakta olduğunu, her bileşenin varyansına göre ölçeklenmiş olarak ölçer: $T^2 = \sum_{k=1}^{m} t_k^2/\lambda_k$. Büyük bir T², bütün değişkenlerin olağan ilişkiyi koruyarak birlikte uç değerlere gittiği anlamına gelir: sistem normal işleyişinden farklı bir çalışma noktasındadır.

**Kare tahmin hatası (squared prediction error, SPE)**, Q istatistiği olarak da bilinir, gözlemin alt uzaydan dik uzaklığının karesidir: $\text{SPE} = \|x - \hat x\|^2 = \sum_{k=m+1}^{d} t_k^2$. Büyük bir SPE, değişkenler arasındaki olağan ilişkinin bozulduğunu gösterir: bir sensör arızalanmış, bir kayıt yanlış girilmiş ya da yeni bir olay ortaya çıkmıştır. PCA tabanlı anomali tespitinden söz edilirken çoğu zaman kastedilen bu **yeniden kurma hatasıdır**.

### Çözümlü örnek

İki standartlaştırılmış değişkenin temel bileşenleri $(1, 1)/\sqrt 2$ ve $(1, -1)/\sqrt 2$ yönlerinde, varyansları 9 ve 1 olsun ve modelde yalnızca birinci bileşen tutulsun. (6, 6) noktasının birinci bileşen skoru $8{,}49$, ikinci bileşen skoru 0'dır: $T^2 = 8{,}49^2/9 = 8$, SPE 0'dır. Nokta uçtadır ama ilişkiye tamamen uyar. (2, −2) noktasının skorları 0 ve 2,83'tür: $T^2 = 0$, SPE 8'dir. Bu nokta merkeze daha yakındır ama iki değişkenin her zamanki birlikte hareketini bozar. (1, 1) noktası için $T^2 = 0{,}22$, SPE 0'dır ve nokta tamamen normaldir. İki istatistik birlikte kullanılmazsa bu iki farklı aykırılıktan biri gözden kaçar.

### Kontrol sınırları ve bileşen sayısı

Veri çok değişkenli normal ise T² için kesin bir sınır F dağılımından elde edilir: $T^2_{\alpha} = \frac{m(n-1)(n+1)}{n(n-m)}F_{m,\,n-m,\,\alpha}$. SPE için Jackson ve Mudholkar'ın (1979) atılan özdeğerlerden hesaplanan normal yaklaşımı ya da Box'un ölçeklenmiş ki-kare yaklaşımı kullanılır. Normallik şüpheliyse sınırlar eğitim verisindeki istatistiklerin yüzdeliklerinden de alınabilir; aşağıdaki deneyde %99 yüzdelikler kullanılıyor.

Bileşen sayısı $m$ seçimi sonucu doğrudan etkiler. $m$ çok küçükse normal varyasyonun bir kısmı artığa kalır ve SPE yanlış alarm üretir; çok büyükse bozulmalar da modele "açıklanır" ve SPE onları göremez. Aggarwal'ın (2017) vurguladığı bir nokta da şudur: aykırılıkların büyük kısmı küçük varyanslı yönlerde görünür, çünkü normal veri bu yönlerde çok az değişir. Bütün bileşenleri özdeğerleriyle ölçekleyip toplamak tam Mahalanobis uzaklığını verir; bu da [istatistiksel yöntemler](#anomali-istatistik) sayfasındaki çok değişkenli testle aynıdır.

Eğitim verisi aykırı değerler içeriyorsa bileşenler onlara doğru dönebilir. **Sağlam PCA** yöntemleri bunu önler: ROBPCA sağlam kovaryans tahminiyle çalışır, Candès ve arkadaşlarının (2011) temel bileşen takibi (principal component pursuit) ise veri matrisini düşük ranklı bir normal kısım ile seyrek bir aykırılık matrisinin toplamı olarak ayırır.

**Kısaca:** PCA her gözlemi alt uzay içi ve alt uzay dışı kısımlara ayırır; T² alt uzay içinde uçta olan ama ilişkiye uyan gözlemleri, SPE (yeniden kurma hatası) ilişkiyi bozan gözlemleri yakalar; ikisi birlikte izlenir ve bileşen sayısı ile sağlamlık sonucu belirler.

## One-class SVM

**One-class SVM**, yalnızca normal örneklerden oluşan bir eğitim verisinden normal verinin bulunduğu bölgeyi öğrenen ve bu bölgenin dışında kalan yeni gözlemleri aykırı sayan bir çekirdek yöntemidir. Schölkopf ve arkadaşlarının (2001) formülasyonu, veriyi bir çekirdekle özellik uzayına taşıyıp orada verinin büyük kısmını orijinden olabildiğince büyük bir boşlukla ayıran bir hiper düzlem arar:

$$\min_{w,\,\xi,\,\rho}\ \frac{1}{2}\|w\|^2 + \frac{1}{\nu n}\sum_{i=1}^{n}\xi_i - \rho \qquad \text{koşul: } w^{\top}\phi(x_i) \ge \rho - \xi_i,\ \ \xi_i \ge 0$$

**Terimler:**
- $\phi(x_i)$: gözlemin çekirdeğin tanımladığı özellik uzayındaki karşılığı.
- $w$, $\rho$: hiper düzlemin normal vektörü ve orijinden uzaklığıyla ilgili eşik.
- $\xi_i$: gevşek değişken; gözlemin hiper düzlemin "yanlış" tarafında ne kadar kaldığı.
- $\nu \in (0, 1]$: modelin tek ana parametresi; eğitim verisinin ne kadarının dışarıda kalabileceğini kontrol eder.

Karar fonksiyonu $f(x) = \operatorname{sign}\big(\sum_i \alpha_i K(x_i, x) - \rho\big)$'dur. Lagrange çarpanlarıyla elde edilen ikili (dual) problem şudur: $\tfrac{1}{2}\sum_{i,j}\alpha_i\alpha_j K(x_i, x_j)$ ifadesini $0 \le \alpha_i \le 1/(\nu n)$ ve $\sum_i \alpha_i = 1$ koşulları altında en küçük yap. $\alpha_i > 0$ olan gözlemler **destek vektörleridir** ve sınırı yalnızca onlar belirler.

### ν'nün anlamı

ν parametresinin yorumu ikili problemden doğrudan çıkar. Sınırın dışında kalan ($\xi_i > 0$) her gözlem için çarpan üst sınırdadır: $\alpha_i = 1/(\nu n)$. Çarpanların toplamı 1 olduğu için bu tür gözlemlerden en fazla $\nu n$ tane olabilir. Öte yandan her çarpan en fazla $1/(\nu n)$ olduğundan toplamın 1'e ulaşması için en az $\nu n$ tane sıfırdan farklı çarpan, yani destek vektörü gerekir. Sonuç olarak **ν, eğitim verisinde dışarıda kalan oranın üst sınırı ve destek vektörü oranının alt sınırıdır**. 200 gözlemlik bir eğitim verisinde $\nu = 0{,}05$ seçilirse en fazla 10 gözlem dışarıda kalır ve en az 10 destek vektörü olur. Bu, ν'yü beklenen kirlenme oranına göre seçmeyi kolaylaştırır.

### SVDD ve çekirdek genişliği

Tax ve Duin'in (2004) **destek vektör veri tanımı (Support Vector Data Description, SVDD)** aynı problemi başka bir geometriyle kurar: verinin büyük kısmını içine alan en küçük yarıçaplı küreyi arar. RBF çekirdeğiyle her noktanın özellik uzayındaki uzunluğu 1'dir ($K(x, x) = 1$); bu durumda bütün noktalar bir birim kürenin yüzeyinde durur ve "en küçük kapsayan küre" ile "orijinden en uzak hiper düzlem" aynı çözümü verir. Yani RBF çekirdeğiyle one-class SVM ve SVDD eşdeğerdir.

RBF çekirdeğinin genişliği ($\gamma$ ya da $\sigma$) sonucu belirleyen ikinci parametredir. Çok dar bir çekirdek her eğitim noktasının çevresine küçük bir ada çizer: eğitim verisini ezberler, destek vektörü sayısı artar ve yeni normal noktalar adaların arasına düşüp aykırı sayılır. Çok geniş bir çekirdek ise sınırı bir elipse yaklaştırır ve eğri biçimli normal bölgeleri izleyemez. Etiketli aykırı değer olmadığı için genişlik çoğunlukla sezgisel kurallarla (örneğin uzaklıkların medyanı) ya da küçük bir doğrulama kümesiyle seçilir.

One-class SVM'in temel varsayımı eğitim verisinin temiz olmasıdır; bu kullanıma **yenilik tespiti (novelty detection)** denir. Eğitim verisi zaten aykırı değerler içeriyorsa, ν'nün onları dışarıda bırakacak kadar büyük seçilmesi gerekir. Ayrıca yöntem ölçeğe duyarlıdır (özellikler standartlaştırılmalıdır) ve $n \times n$ çekirdek matrisi yüzünden on binlerce gözlemin üstünde yavaşlar.

**Kısaca:** one-class SVM normal verinin bölgesini çekirdek uzayında bir hiper düzlemle (RBF çekirdeğinde eşdeğer olarak en küçük kapsayan küreyle) sınırlar; ν dışarıda kalan oranın üst, destek vektörü oranının alt sınırıdır ve çekirdek genişliği sınırın esnekliğini belirler.

## Doğrusal olmayan uzantılar

Bu sayfadaki fikirlerin üçü de doğrusal olmayan biçimlere genişletilebilir. **Kernel PCA** ile yeniden kurma hatası, eğri bir yüzey üzerinde duran verinin yüzeyden uzaklığını ölçer ([manifold learning](#manifold) sayfası). Bir **[autoencoder](#autoencoder)** girdiyi dar bir koddan geri kurmayı öğrenir; normal veride küçük, aykırı veride büyük bir yeniden kurma hatası verir ve doğrusal olmayan bir PCA gibi çalışır. **Deep SVDD** (Ruff ve arkadaşları, 2018) ise bir sinir ağıyla veriyi bir kürenin merkezine olabildiğince yakın bir temsile taşır ve merkezden uzaklığı aykırılık skoru olarak kullanır.

**Kısaca:** kernel PCA, autoencoder ve Deep SVDD, PCA'nın yeniden kurma hatasının ve SVDD'nin küresinin doğrusal olmayan karşılıklarıdır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Kaldıraç eşiği | Bazı kaynaklar $2p/n$, bazıları $3p/n$ önerir; küçük örneklerde $2p/n$ çok sayıda gözlemi işaretleyebilir | Eşiği kesin kural değil, inceleme listesi için kullan |
| Cook uzaklığı eşiği | $D > 1$, $D > 4/n$ ve $F_{p, n-p}$ dağılımının medyanı gibi farklı eşikler kullanılır | Değerleri sıralayıp diğerlerinden belirgin biçimde ayrılanlara bak |
| Studentized artık | "İçsel" (internally) ve "dışsal" (externally, dışlanmış) sürümler vardır; bazı yazılımlar yalnızca birini verir | Aykırılık için gözlemin kendisini dışlayan dışsal sürümü kullan |
| PCA aykırılık skoru | Bazı kaynaklar yalnızca yeniden kurma hatasını (SPE), süreç izleme kaynakları T² ile SPE'yi birlikte kullanır; Aggarwal bütün bileşenleri özdeğerle ölçekleyen skoru önerir | İlişki bozulmalarını ve uç çalışma noktalarını ayrı ayrı izlemek istiyorsan ikisini birlikte kullan |
| SPE kontrol sınırı | Jackson-Mudholkar yaklaşımı, Box'un ki-kare yaklaşımı ve ampirik yüzdelik kullanılır | Veri normal değilse ampirik yüzdeliği tercih et |
| One-class SVM ile SVDD | Bazı kaynaklar ikisini farklı yöntemler olarak sunar | RBF çekirdeğiyle eşdeğerdirler; doğrusal ya da polinom çekirdekte farklıdırlar |
| ν'nün yorumu | Bazı anlatımlar ν'yü doğrudan "aykırı değer oranı" olarak verir | ν, dışarıda kalan oranın üst sınırıdır; çözüm bu sınıra ulaşmak zorunda değildir |

**Kısaca:** kaldıraç ve Cook eşikleri, studentized artığın türü, PCA skorunun tanımı, SPE sınırı ve ν'nün yorumu kaynaktan kaynağa değişir.

## Simülasyon: doğrusal bölge ve esnek sınır

Simülasyonda dört farklı biçimde normal veri üretiliyor ve yöntem normal bölgeyi yalnızca bu temiz veriden öğreniyor; ardından sonradan eklenen aykırı noktalar dahil bütün noktalar değerlendiriliyor. Açık mavi alan yöntemin normal kabul ettiği bölgedir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Uzamış bulut:** veri gerçekten bir doğru etrafında durduğu için SPE, T² ve one-class SVM 8 aykırı noktanın 8'ini de yakalar; burada doğrusal bir model yeterlidir.
- **Muz biçimi, T² ya da SPE:** elips ya da şerit biçimindeki normal bölge muzun iç bükey kısmını da kapsar. T² 8 aykırı noktanın yalnızca 2–5'ini, SPE 6–7'sini yakalar. Aynı veride one-class SVM ($\sigma = 0{,}6$) 8'in 8'ini yakalar ve normal verinin yalnızca %0,7–1,3'ünü dışarıda bırakır.
- **Halka ve iki ayrı küme:** T² halkanın ortasındaki ya da iki kümenin arasındaki aykırı noktaların çoğunu kaçırır (8'de 1 ile 3). One-class SVM bu boşlukları normal bölgenin dışında bırakır ve 7–8 aykırı noktayı yakalar.
- **σ'yı 0,2'ye indir:** destek vektörü sayısı 16'dan 60'a çıkar ve bölge her noktanın çevresinde küçük adalara bölünür. Eğitim noktaları içeride kalır, ama adaların arasına düşecek yeni normal noktalar aykırı sayılırdı.
- **σ'yı 2,5'e çıkar:** sınır bir elipse yaklaşır ve muz verisinde yakalanan aykırı nokta 3'e düşer.
- **ν'yü 0,2'ye çıkar:** bölge daralır, bütün aykırı noktalar yakalanır ama normal verinin %17'si de dışarıda kalır.

**Kısaca:** doğrusal yöntemler veri bir alt uzay etrafındayken iyi çalışır, eğri ve çok parçalı biçimlerde boşlukları da normal sayar; one-class SVM bu biçimleri izler ama çekirdek genişliği ve ν doğru seçilmelidir.

## Python ile

Dört deney yaptık: yedi mağaza örneğinde regresyon tanılaması, on sensörlü bir süreçte PCA ile T² ve SPE'nin iki farklı arıza türünü ayırması, muz biçimli veride elips (Mahalanobis) ile farklı çekirdek genişliklerinde one-class SVM'in karşılaştırılması ve ν'nün dışarıda kalan oran ile destek vektörü oranına etkisi.

```python
import numpy as np, pandas as pd, warnings
import statsmodels.api as sm
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
from sklearn.svm import OneClassSVM
from sklearn.covariance import EllipticEnvelope
warnings.filterwarnings("ignore")

# 1) Regresyon tanılaması: 7 mağazada reklam harcaması ve satış
x = np.array([1, 2, 3, 4, 5, 6, 15.]); y = np.array([3.2, 4.8, 7.1, 9.0, 10.9, 13.2, 18])
m = sm.OLS(y, sm.add_constant(x)).fit(); etki = m.get_influence()
print("1) Regresyon: kaldıraç, dışlanmış studentized artık ve Cook uzaklığı")
print(pd.DataFrame({"x": x, "y": y, "artık": m.resid.round(2), "kaldıraç h": etki.hat_matrix_diag.round(3),
                    "studentized": etki.resid_studentized_external.round(2),
                    "Cook D": etki.cooks_distance[0].round(2)}).to_string(index=False))

# 2) PCA ile süreç izleme: 10 sensör, 2 gizli etken
rng = np.random.default_rng(0)
W = rng.normal(size=(2, 10))
def uret(n, kayma=np.zeros(2), bozuk=None):
    Z = rng.normal(size=(n, 2)) + kayma
    X = Z @ W + 0.3 * rng.normal(size=(n, 10))
    if bozuk is not None: X[:, bozuk] += 2.0          # tek sensörde kayma: ilişki bozulur
    return X
egitim = uret(500); sc = StandardScaler().fit(egitim); pca = PCA(2).fit(sc.transform(egitim))
def istatistikler(X):
    Xs = sc.transform(X); T = pca.transform(Xs)
    t2 = (T**2 / pca.explained_variance_).sum(1)
    spe = ((Xs - pca.inverse_transform(T))**2).sum(1)
    return t2, spe
t2_e, spe_e = istatistikler(egitim)
lim_t2, lim_spe = np.quantile(t2_e, 0.99), np.quantile(spe_e, 0.99)
satir = []
for ad, X in [("normal çalışma", uret(2000)),
              ("tek sensörde kayma (ilişki bozuk)", uret(2000, bozuk=3)),
              ("çalışma noktası kayması (ilişki korunuyor)", uret(2000, kayma=np.array([3.0, 0.0])))]:
    t2, spe = istatistikler(X)
    satir.append([ad, f"{(t2 > lim_t2).mean():.3f}", f"{(spe > lim_spe).mean():.3f}", f"{((t2 > lim_t2) | (spe > lim_spe)).mean():.3f}"])
print("\n2) Alarm oranı (eğitimde %99 kontrol sınırı)")
print(pd.DataFrame(satir, columns=["durum", "T²", "SPE", "T² ya da SPE"]).to_string(index=False))

# 3) Eğri veride one-class SVM ve elips (Mahalanobis): yeni normal ve aykırı noktalar
def muz(n, r):
    t = r.uniform(-2.2, 2.2, n); return np.c_[t, 0.45 * t**2 - 1.3 + 0.22 * r.normal(size=n)]
r = np.random.default_rng(1)
Xtr = muz(400, r); Xte = muz(2000, r)
Xout = np.c_[r.uniform(-2.5, 2.5, 4000), r.uniform(-2.5, 2.5, 4000)]
egri = np.c_[np.linspace(-2.2, 2.2, 400), 0.45 * np.linspace(-2.2, 2.2, 400)**2 - 1.3]
uzak = np.sqrt(((Xout[:, None, :] - egri[None, :, :])**2).sum(-1)).min(1)   # eğriye en kısa uzaklık
Xout = Xout[uzak > 0.8][:500]
satir = []
for ad, mdl in [("elips (Mahalanobis)", EllipticEnvelope(contamination=0.05, random_state=0)),
                ("one-class SVM, γ=0,1", OneClassSVM(nu=0.05, gamma=0.1)),
                ("one-class SVM, γ=1", OneClassSVM(nu=0.05, gamma=1)),
                ("one-class SVM, γ=50", OneClassSVM(nu=0.05, gamma=50))]:
    mdl.fit(Xtr)
    satir.append([ad, f"{(mdl.predict(Xte) == -1).mean():.3f}", f"{(mdl.predict(Xout) == -1).mean():.3f}"])
print(f"\n3) Muz biçimli veri: yeni normal noktalarda yanlış alarm, aykırı noktalarda ({len(Xout)} nokta) yakalama oranı")
print(pd.DataFrame(satir, columns=["yöntem", "yanlış alarm", "yakalama"]).to_string(index=False))

# 4) ν özelliği: eğitimde dışarıda kalan oran ≤ ν ≤ destek vektörü oranı
satir = []
for nu in [0.01, 0.05, 0.1, 0.2, 0.4]:
    oc = OneClassSVM(nu=nu, gamma=1).fit(Xtr)
    satir.append([nu, f"{(oc.decision_function(Xtr) < 0).mean():.3f}", f"{len(oc.support_) / len(Xtr):.3f}"])
print("\n4) ν ile dışarıda kalan oran ve destek vektörü oranı")
print(pd.DataFrame(satir, columns=["ν", "dışarıda kalan", "destek vektörü"]).to_string(index=False))
```

Çıktı:

```
1) Regresyon: kaldıraç, dışlanmış studentized artık ve Cook uzaklığı
   x    y  artık  kaldıraç h  studentized  Cook D
 1.0  3.2  -2.04       0.274        -1.27    0.27
 2.0  4.8  -1.45       0.218        -0.80    0.10
 3.0  7.1  -0.17       0.178        -0.09    0.00
 4.0  9.0   0.71       0.153         0.35    0.01
 5.0 10.9   1.59       0.143         0.84    0.06
 6.0 13.2   2.87       0.148         1.95    0.21
15.0 18.0  -1.50       0.885       -24.34   19.18

2) Alarm oranı (eğitimde %99 kontrol sınırı)
                                     durum    T²   SPE T² ya da SPE
                            normal çalışma 0.015 0.008        0.024
         tek sensörde kayma (ilişki bozuk) 0.035 1.000        1.000
çalışma noktası kayması (ilişki korunuyor) 0.587 0.020        0.597

3) Muz biçimli veri: yeni normal noktalarda yanlış alarm, aykırı noktalarda (500 nokta) yakalama oranı
              yöntem yanlış alarm yakalama
 elips (Mahalanobis)        0.047    0.336
one-class SVM, γ=0,1        0.046    0.682
  one-class SVM, γ=1        0.052    1.000
 one-class SVM, γ=50        0.586    1.000

4) ν ile dışarıda kalan oran ve destek vektörü oranı
   ν dışarıda kalan destek vektörü
0.01          0.020          0.037
0.05          0.050          0.062
0.10          0.100          0.120
0.20          0.193          0.215
0.40          0.400          0.410
```

Sonuçlardan çıkanlar:

- **Regresyon:** son mağazanın ham artığı (−1,50) diğerlerinden küçüktür, ama kaldıracı 0,885, dışlanmış studentized artığı −24,3 ve Cook uzaklığı 19,2'dir. Diğer mağazaların Cook uzaklıkları 0,27'yi geçmez.
- **Süreç izleme:** normal çalışmada iki istatistiğin alarm oranı %99 sınırına uygun düzeydedir (T² %1,5, SPE %0,8). Tek bir sensörde kayma, değişkenler arası ilişkiyi bozduğu için SPE'de %100 alarm verir, T²'de yalnızca %3,5. Çalışma noktası kayması ise ilişkiyi koruduğu için T²'de %58,7 alarm verir, SPE'de %2,0. İki istatistik farklı arıza türlerini yakalar; birlikte izlendiklerinde ikisi de kaçmaz.
- **Eğri veri:** ilk üç yöntem yeni normal noktaların yaklaşık %5'ini aykırı sayar, çünkü ν ve kirlenme oranı 0,05'tir. Ama elips, muzun iç bükey kısmındaki ve çevresindeki aykırı noktaların yalnızca %33,6'sını yakalar. One-class SVM γ = 0,1'de %68,2, γ = 1'de %100 yakalar. γ = 50'de de %100 yakalar ama yeni normal noktaların %58,6'sını aykırı sayar: çekirdek o kadar dardır ki eğitim noktalarının arasındaki normal bölgeyi tanımaz.
- **ν özelliği:** ν = 0,05; 0,1 ve 0,4 için dışarıda kalan oran tam ν'ye eşittir, ν = 0,2'de biraz altındadır (0,193) ve destek vektörü oranı her zaman ν'den büyüktür. ν = 0,01'de dışarıda kalan oran 0,02 çıkar; 400 gözlemde ν·n = 4 gibi küçük bir sayıda çözücünün toleransı bu sınırı biraz aşabilir.

**Kısaca:** kaldıraç ve Cook uzaklığı ham artığın göremediğini gösterir; T² ve SPE farklı arıza türlerini yakalar; eğri normal bölgelerde one-class SVM elipsten çok daha iyidir ama çekirdek genişliği yanlış seçilirse ya yetersiz kalır ya da yanlış alarm üretir.

## Sık görülen sorunlar ve nasıl çözülür?

**Bir gözlemin artığı küçük ama model onsuz çok farklı.** Bu yüksek kaldıraçlı, etkili bir gözlemdir. Ham artık yerine kaldıraca, dışlanmış studentized artığa ve Cook uzaklığına bak; gerekirse sağlam regresyon (Huber, LTS, RANSAC) kullan.

**PCA tabanlı izleme çok yanlış alarm veriyor.** Bileşen sayısı az olabilir ve normal varyasyonun bir kısmı artığa kalıyordur; ya da eğitim verisi bütün normal çalışma koşullarını kapsamıyordur. Bileşen sayısını çapraz doğrulamayla seç, eğitim verisini farklı çalışma koşullarından topla, gerekirse her çalışma rejimi için ayrı model kur.

**Arıza oluyor ama SPE görmüyor.** Bileşen sayısı fazla olabilir ve arıza yönü modele "açıklanıyordur"; ya da arıza değişkenler arası ilişkiyi korur ve yalnızca T²'de görünür. Bileşen sayısını azalt ve iki istatistiği birlikte izle.

**Eğitim verisi aykırı değer içeriyor.** PCA bileşenleri ve one-class SVM'in sınırı aykırı değerlere doğru kayar. Sağlam PCA kullan, one-class SVM'de ν'yü beklenen kirlenme oranından biraz büyük seç ya da önce basit bir yöntemle belirgin aykırıları ayıkla.

**One-class SVM ya her şeyi ya hiçbir şeyi aykırı buluyor.** Ölçekleme yapılmamış ya da çekirdek genişliği yanlış seçilmiştir. Özellikleri standartlaştır; γ için uzaklıkların medyanından başla ve küçük bir doğrulama kümesinde yanlış alarm oranına bakarak ayarla.

**One-class SVM büyük veride çok yavaş.** Çekirdek matrisi $n^2$ büyür. Eğitimi örneklemle yap, Nyström yaklaşımıyla çekirdeği yaklaşık hesapla ya da büyük veride [Isolation Forest](#anomali-yuksek-boyut) gibi ölçeklenen yöntemlere geç.

**Kısaca:** etkili gözlemleri kaldıraç ve Cook uzaklığıyla bul, PCA izlemede bileşen sayısını ve eğitim verisinin kapsamını doğru ayarla, T² ile SPE'yi birlikte kullan, one-class SVM'de ölçekleme, γ ve ν'ye dikkat et.

## Kendini sına

<details><summary>1. 3 parametreli (sabit dahil) bir regresyonda 30 gözlem var. Kaldıraç için $2p/n$ eşiği nedir? Ortalama kaldıraç kaçtır?</summary>

Ortalama kaldıraç $p/n = 3/30 = 0{,}1$, eşik $2p/n = 0{,}2$'dir.
</details>

<details><summary>2. Bir gözlemin ham artığı küçük ama Cook uzaklığı çok büyük. Bu nasıl mümkün olur?</summary>

Gözlemin kaldıracı yüksektir: açıklayıcı değişkenlerde diğerlerinden çok uzaktadır ve regresyon doğrusunu kendine çekmiştir. Doğru ona yaklaştığı için ham artık küçük kalır; ama gözlem çıkarılınca bütün tahminler çok değişir. Cook uzaklığı $h_{ii}/(1 - h_{ii})^2$ çarpanıyla bu etkiyi yakalar.
</details>

<details><summary>3. PCA modelinde bir sensör arızalandı ve diğer sensörlerle ilişkisi bozuldu. Hangi istatistik büyür: T² mi, SPE mi?</summary>

SPE. Arıza değişkenler arası olağan ilişkiyi bozduğu için gözlem alt uzaydan uzaklaşır ve yeniden kurma hatası büyür. Bütün değişkenler ilişkiyi koruyarak birlikte uç değerlere gitseydi T² büyürdü.
</details>

<details><summary>4. 1000 gözlemlik bir eğitim verisinde one-class SVM için ν = 0,02 seçildi. En fazla kaç eğitim gözlemi sınırın dışında kalır? En az kaç destek vektörü olur?</summary>

En fazla $\nu n = 20$ gözlem dışarıda kalır ve en az 20 destek vektörü olur. Dışarıdaki her gözlemin çarpanı $1/(\nu n) = 1/20$'dir ve çarpanların toplamı 1 olduğu için bu tür gözlemlerden en fazla 20 tane olabilir.
</details>

<details><summary>5. RBF çekirdekli one-class SVM ile SVDD neden aynı sonucu verir?</summary>

RBF çekirdeğinde $K(x, x) = 1$ olduğu için bütün noktalar özellik uzayında birim kürenin yüzeyindedir. Bu yüzeydeki noktaları kapsayan en küçük küreyi bulmak ile onları orijinden en büyük boşlukla ayıran hiper düzlemi bulmak aynı problem olur.
</details>

<details><summary>6. One-class SVM eğitimde neredeyse hiç hata yapmıyor ama yeni normal veride yüksek yanlış alarm oranı veriyor. Ne değiştirilmeli?</summary>

Çekirdek çok dar olabilir: model eğitim noktalarının çevresine küçük adalar çizerek veriyi ezberlemiştir. Çekirdek genişliğini artır (γ'yı azalt), özelliklerin standartlaştırıldığını kontrol et ve ayarı ayrı bir doğrulama kümesinde yanlış alarm oranına bakarak yap.
</details>

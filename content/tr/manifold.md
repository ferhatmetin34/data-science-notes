## Bu konu neden var?

**Manifold learning**, yüksek boyutlu bir uzayda duran verinin aslında çok daha az boyutlu, kıvrılmış bir yüzey üzerinde yer aldığını varsayan ve bu yüzeyi düzleştirerek veriyi az sayıda koordinatla ifade etmeye çalışan doğrusal olmayan boyut indirgeme yöntemlerinin ortak adıdır. [PCA](#pca) veriyi düz bir alt uzaya izdüşürür; veri bir düzlem ya da doğru boyunca uzanıyorsa bu yeterlidir. Veri bir spiral, rulo ya da halka gibi kıvrılmışsa düz bir izdüşüm yüzeyin birbirinden uzak kısımlarını üst üste bindirir. Manifold yöntemleri bu sorunu, uzaklıkları düz çizgi yerine yüzeyin kendisi boyunca ölçerek ya da yalnızca yakın komşulukları koruyarak çözer.

Bu ailenin iki kolu vardır. **Spektral yöntemler** (kernel PCA, Isomap, LLE, Laplacian eigenmaps) veriden bir matris kurar ve onun özvektörlerini koordinat olarak kullanır; sonuç tek bir doğrusal cebir problemiyle bulunur ve her çalıştırmada aynıdır. **Komşuluk gömme yöntemleri** (t-SNE, UMAP) yüksek boyuttaki komşuluk ilişkilerini olasılıklara çevirir ve iki boyutta benzer olasılıklar üreten noktaları, bir kayıp fonksiyonunu gradyanla azaltarak arar; sonuç başlangıç noktasına bağlıdır ama görselleştirmede çok daha net kümeler verir.

Bu yöntemler en çok görselleştirmede kullanılır: binlerce müşterinin onlarca özelliğini, tek hücre RNA ölçümlerini ya da bir dil modelinin kelime vektörlerini iki boyutta görmek gibi. Bunun dışında kümeleme öncesi ön işlemde ([HDBSCAN](#hiyerarsik) UMAP çıktısı üzerinde sık kullanılır), [yarı denetimli öğrenmede](#semi-supervised) etiket yaymada ve anomali tespitinde de yer alırlar. Hangi yöntemin neyi koruduğunu bilmek önemlidir, çünkü güzel görünen bir t-SNE haritasındaki küme büyüklükleri ve kümeler arası uzaklıklar çoğu zaman hiçbir şey ifade etmez.

**Kısaca:** manifold learning kıvrılmış veriyi düzleştirir; spektral yöntemler bunu bir özdeğer problemiyle, t-SNE ve UMAP ise komşuluk olasılıklarını eşleştiren bir optimizasyonla yapar.

## Manifold hipotezi

**Manifold**, her noktasının yakın çevresi düz bir uzaya (bir doğru parçasına, bir düzlem parçasına) benzeyen ama bütünü kıvrılmış olabilen geometrik bir nesnedir. Dünya yüzeyi buna iyi bir örnektir: bir mahallenin haritası düz bir kâğıda sorunsuz çizilir, ama bütün dünyayı tek bir düz haritaya bozmadan sığdırmak mümkün değildir. Manifoldun boyutuna **içsel boyut (intrinsic dimension)** denir. Dünya yüzeyi üç boyutlu uzayda durur ama içsel boyutu ikidir, çünkü üzerindeki bir noktayı belirtmek için iki sayı (enlem ve boylam) yeter.

**Manifold hipotezi**, gerçek dünyadaki yüksek boyutlu verinin içinde bulunduğu uzayın tamamına dağılmadığını, içsel boyutu çok daha küçük bir manifoldun yakınında toplandığını söyler. Bir yüzün 64×64 piksellik fotoğrafları 4096 boyutlu bir uzayda durur, ama aynı kişinin farklı fotoğrafları birkaç etkenle (başın dönüş açısı, ışığın yönü, yüz ifadesi) değişir; rastgele seçilmiş 4096 piksel değeri neredeyse hiç yüze benzemez. Aynı şekilde bir müşterinin yüzlerce harcama kalemi de büyük ölçüde gelir düzeyi, yaşam evresi ve birkaç alışkanlıkla belirlenir.

Manifold üzerindeki iki nokta arasındaki en kısa yolun uzunluğuna **geodesic uzaklık** denir. Bu uzaklık yüzeyden ayrılmadan ölçülür ve düz çizgiyle ölçülen **Öklid uzaklığından** büyük olabilir. Çevresi 10 km olan yuvarlak bir gölün kıyısında karşılıklı duran iki köyü düşünelim. Kuş uçuşu uzaklık gölün çapıdır: $10/\pi \approx 3{,}18$ km. Kıyı yolundan gidilen uzaklık ise çevrenin yarısı, yani 5 km'dir. Köylüler için anlamlı olan 5 km'dir, çünkü gölün üstünden yürünmez. Manifold yöntemlerinin hepsi, Öklid uzaklığının yalnızca **yakın** noktalar için güvenilir olduğunu, uzak noktalar arasındaki gerçek ilişkinin ise yüzey boyunca ölçülmesi gerektiğini kabul eder.

Bu yöntemlerin ortak varsayımları şunlardır:

- Veri, içsel boyutu $d$ olan pürüzsüz bir manifoldun yakınındadır ve gürültü manifoldun kıvrımları arasındaki boşluktan küçüktür.
- Manifold yeterince yoğun örneklenmiştir; her noktanın komşuları gerçekten yüzey üzerinde yakın noktalardır.
- Yerel olarak Öklid uzaklığı anlamlıdır; bunun için özellikler aynı ölçekte olmalı ya da standartlaştırılmalıdır.
- Isomap gibi bazı yöntemler ayrıca manifoldun deliksiz bir düzlem parçasına uzaklıkları bozmadan açılabileceğini varsayar. Bu varsayım halka ya da küre gibi kapalı yüzeylerde tutmaz.

**Kısaca:** manifold yerel olarak düz, bütün olarak kıvrık bir yüzeydir; manifold hipotezi yüksek boyutlu verinin böyle az boyutlu bir yüzeyin yakınında toplandığını söyler ve uzak noktalar arasındaki anlamlı uzaklık yüzey boyunca ölçülen geodesic uzaklıktır.

## Kernel PCA

**Kernel PCA**, veriyi önce doğrusal olmayan bir dönüşümle çok boyutlu (hatta sonsuz boyutlu) bir **özellik uzayına** taşıyıp orada PCA yapan, ama bu dönüşümü hiç açıkça hesaplamadan yalnızca nokta çiftleri arasındaki benzerliklerle çalışan bir yöntemdir. Bu benzerlik fonksiyonuna **çekirdek (kernel)** denir: $k(x, x') = \phi(x)^{\top}\phi(x')$, yani iki noktanın özellik uzayındaki iç çarpımı. Bu fikre **çekirdek hilesi (kernel trick)** denir ve [SVM](#svm) sayfasındaki çekirdeklerle aynıdır.

### Türetme

Özellik uzayında verinin merkezlenmiş olduğunu varsayalım ($\sum_i \phi(x_i) = 0$). PCA bu uzayda kovaryans matrisinin özvektörlerini arar:

$$C = \frac{1}{n}\sum_{i=1}^{n}\phi(x_i)\,\phi(x_i)^{\top}, \qquad C\,v = \lambda\,v$$

**Terimler:**
- $\phi(x_i)$: $i$. noktanın özellik uzayındaki karşılığı; boyutu çok büyük olabilir.
- $C$: özellik uzayındaki kovaryans matrisi; açıkça kurulamayacak kadar büyük olabilir.
- $v$, $\lambda$: özellik uzayındaki temel bileşen ve o yöndeki varyans.

Türetmenin asıl adımı şu gözlemdir: $Cv = \lambda v$ eşitliği açılırsa $v = \frac{1}{n\lambda}\sum_i \phi(x_i)\,\big(\phi(x_i)^{\top}v\big)$ elde edilir. Yani $v$, veri noktalarının özellik uzayındaki karşılıklarının bir doğrusal birleşimidir: $v = \sum_i \alpha_i\,\phi(x_i)$. Bu ifade denkleme konup iki taraf $\phi(x_j)^{\top}$ ile çarpılınca bütün terimler iç çarpımlara, yani çekirdek değerlerine dönüşür ve problem $n \times n$ boyutlu bir özdeğer problemine iner:

$$K\,\alpha = n\lambda\,\alpha, \qquad K_{ij} = k(x_i, x_j)$$

**Terimler:**
- $K$: **çekirdek matrisi (Gram matrisi)**; her nokta çifti için çekirdek değerini tutar.
- $\alpha$: $n$ uzunlukta katsayı vektörü; bileşenin veri noktaları cinsinden yazılışı.
- $n\lambda$: $K$'nın özdeğeri; özellik uzayındaki varyansın $n$ katı.

Bileşenin birim uzunlukta olması ($v^{\top}v = \alpha^{\top}K\alpha = 1$) için $\alpha$ ölçeklenir: $\alpha^{\top}\alpha = 1/(n\lambda)$. Yeni bir $x$ noktasının bileşen üzerindeki koordinatı yine yalnızca çekirdekle hesaplanır: $z = v^{\top}\phi(x) = \sum_i \alpha_i\,k(x_i, x)$.

Merkezleme varsayımı özellik uzayında doğrudan uygulanamaz, çünkü $\phi$'yi hiç hesaplamıyoruz. Bunun yerine çekirdek matrisi iki taraftan merkezlenir: $\tilde K = JKJ$, burada $J = I - \frac{1}{n}\mathbf{1}\mathbf{1}^{\top}$ merkezleme matrisidir. Bu işlem $K$'nın her satırından ve sütunundan ortalamasını çıkarıp genel ortalamayı geri eklemekle aynıdır ve [MDS'deki çift merkezleme](#pca) işlemiyle özdeştir.

### Çözümlü örnek

Bir fabrikada bir sensörün hedef değerden sapmaları $-2, -1, 1, 2$ olarak ölçülmüş olsun. $\pm 1$ normal, $\pm 2$ alarm durumudur. Tek bir eşikle bu iki grubu ayırmak mümkün değildir, çünkü alarm durumları sayı doğrusunun iki ucundadır. Çekirdek olarak $k(x, x') = (x\,x')^2$ seçelim. Bu çekirdek $\phi(x) = x^2$ dönüşümüne karşılık gelir, ama hesapta $\phi$'yi kullanmayacağız.

Çekirdek matrisinin ilk satırı $(16, 4, 4, 16)$, ikinci satırı $(4, 1, 1, 4)$'tür. Çift merkezlemeden sonra matrisin bütün elemanları $\pm 2{,}25$ olur ve tek sıfırdan farklı özdeğeri 9'dur. Özvektör $(0{,}5;\ -0{,}5;\ -0{,}5;\ 0{,}5)$, ölçeklenmiş katsayılar ise $\alpha = (1, -1, -1, 1)/6$'dır. Noktaların bileşen üzerindeki koordinatları $\tilde K\alpha = (1{,}5;\ -1{,}5;\ -1{,}5;\ 1{,}5)$ çıkar. Bunlar $x^2$ değerlerinin (4, 1, 1, 4) ortalamaları olan 2,5 çıkarılmış hâlidir. Alarm durumları artık aynı tarafta, normal durumlar öbür taraftadır ve tek bir eşik ikisini ayırır.

### Çekirdek seçimi ve sınırlamalar

En sık kullanılan çekirdek **RBF (Gauss) çekirdeğidir**: $k(x, x') = \exp(-\gamma\,\|x - x'\|^2)$. Burada $\gamma$ (ya da $\sigma = 1/\sqrt{2\gamma}$ genişliği) hangi uzaklıktaki noktaların benzer sayılacağını belirler. Çok küçük $\gamma$ çekirdeği neredeyse düz bir benzerliğe çevirir ve sonuç PCA'ya yaklaşır; çok büyük $\gamma$ her noktayı yalnızca kendine benzer kılar ve bileşenler tek tek noktaları öne çıkarır. Uygun $\gamma$ verinin ölçeğine bağlıdır ve çoğu zaman sonraki bir görevin (sınıflandırma ya da yeniden kurma hatası) başarısına göre çapraz doğrulamayla seçilir.

Kernel PCA'nın iki önemli sınırlaması vardır. Birincisi hesap yüküdür: $n \times n$ çekirdek matrisini kurmak ve ayrıştırmak $n$ büyüdükçe pahalılaşır; on binlerce noktada Nyström yaklaşımı ya da rastgele Fourier özellikleri kullanılır. İkincisi **ön görüntü (pre-image) problemidir**: özellik uzayındaki bir noktanın orijinal uzayda tam bir karşılığı genellikle yoktur, bu yüzden kernel PCA ile gürültü azaltıp veriyi geri kurmak yaklaşık bir optimizasyon gerektirir. Ayrıca RBF çekirdeği bir eğriyi "açmak" için tasarlanmamıştır; aşağıdaki deneylerde Swiss roll'u açamadığı görülecek. Buna karşın Isomap, LLE ve Laplacian eigenmaps de veriden özel olarak kurulmuş birer çekirdekle yapılan kernel PCA olarak yazılabilir; bu bağlantı ilerideki bir bölümde ele alınıyor.

**Kısaca:** kernel PCA, PCA'yı çekirdeğin tanımladığı özellik uzayında yapar; bileşenler veri noktalarının birleşimi olduğu için problem $n \times n$ çekirdek matrisinin özdeğer problemine iner, ama çekirdek seçimi ve büyük $n$ başlıca zorluklardır.

## Isomap: geodesic uzaklıklar ve MDS

**Isomap**, noktalar arasındaki geodesic uzaklıkları bir komşuluk graph'ı üzerindeki en kısa yollarla yaklaşık olarak hesaplayan ve bu uzaklıklara [klasik MDS](#pca) uygulayarak koordinat üreten bir yöntemdir. Adı "isometric mapping" ifadesinden gelir: amaç, yüzey boyunca ölçülen uzaklıkları bozmadan düz bir haritaya aktarmaktır.

Yöntem üç adımdan oluşur:

1. **Komşuluk graph'ını kur:** her noktayı en yakın $k$ komşusuna (ya da $\varepsilon$ yarıçapındaki noktalara) bağla; kenarın ağırlığı Öklid uzaklığıdır. Yakın noktalarda Öklid uzaklığı güvenilir olduğu için bu kenarlar yüzey üzerinde kalır.
2. **Geodesic uzaklıkları yaklaşıkla:** her nokta çifti için graph üzerindeki [en kısa yolun](#shortest-path) uzunluğunu hesapla (Dijkstra ya da Floyd-Warshall). En kısa yol kenardan kenara yüzey boyunca ilerlediği için uzunluğu geodesic uzaklığa yaklaşır. Örnekleme yoğunlaştıkça bu yaklaşımın gerçek geodesic uzaklığa yakınsadığı Bernstein ve arkadaşlarının (2000) çalışmasında gösterilmiştir.
3. **Klasik MDS uygula:** geodesic uzaklıkların karelerinden $B = -\tfrac{1}{2}J D_G^{(2)} J$ matrisini kur ve en büyük $d$ özdeğerin özvektörlerini $\sqrt{\lambda}$ ile ölçekleyerek koordinat olarak al.

**Terimler:**
- $D_G^{(2)}$: graph üzerindeki en kısa yol uzaklıklarının karelerinden oluşan matris.
- $J$: merkezleme matrisi; $B$ böylece merkezlenmiş koordinatların iç çarpım matrisi olur.
- $d$: hedef boyut; $B$'nin büyük özdeğerlerinin sayısı verinin içsel boyutu hakkında da ipucu verir.

### Çözümlü örnek

Bir dağ yolu üzerinde beş köy olsun: A (0, 0), B (1, 0), C (2, 0), D (2, 1) ve E (2, 2). Yol C'de 90 derece döner, yani köyler L harfi biçiminde dizilir. A ile E arasındaki kuş uçuşu uzaklık $\sqrt{8} \approx 2{,}83$ km'dir, ama yol boyunca uzaklık 4 km'dir. Her köy en yakın iki komşusuna bağlanırsa graph yolun kendisi olur ve en kısa yol uzaklıkları ardışık köyler arasında 1, A ile E arasında 4 çıkar.

Bu geodesic uzaklıklara klasik MDS uygulanınca $B$ matrisinin tek sıfırdan farklı özdeğeri 10'dur ve köylerin koordinatları $2, 1, 0, -1, -2$ olur: yol tek bir doğruya bozulmadan açılmıştır. Aynı köylere Öklid uzaklıklarıyla MDS uygulansaydı sıfırdan farklı iki özdeğer (5 ve 1,4) çıkardı; L biçimini doğru göstermek için iki boyut gerekirdi ve tek boyutta A ile E arasındaki uzaklık yol boyunca 4 değil 2,83 olarak görünürdü. Isomap yolun içsel boyutunun bir olduğunu doğru biçimde bulmuştur.

### Varsayımlar, sınırlamalar ve çözümleri

Isomap'in kuramsal garantisi, manifoldun $d$ boyutlu uzayın **dışbükey (konveks)** bir parçasına **izometrik** olması, yani uzaklıkları bozmadan düz ve deliksiz bir bölgeye açılabilmesi varsayımına dayanır. Bu varsayım tutmadığında ya da graph kötü kurulduğunda yöntem yanlış sonuç verir.

| Sorun | Nedeni | Nasıl çözülür? |
|---|---|---|
| **Kısa devre (short circuit)** | $k$ fazla büyükse ya da gürültü kıvrımlar arasındaki boşluktan büyükse, graph yüzeyin birbirinden uzak iki kısmını bağlayan bir kenar içerir; en kısa yollar bu kenardan atlar ve geodesic uzaklıkların çoğu bozulur | $k$'yı küçült, gürültüyü azalt, aşırı uzun kenarları ayıkla; sonucu birkaç $k$ değeriyle karşılaştır |
| **Kopuk graph** | $k$ çok küçükse ya da veride boşluk varsa graph parçalara ayrılır ve parçalar arasındaki uzaklık tanımsız kalır | $k$'yı büyüt ya da her parçayı ayrı ayrı göm |
| **Delikli ya da kapalı manifold** | Halka, küre ya da ortasında boşluk olan yüzeyler dışbükey bir düzlem parçasına uzaklıkları bozmadan açılamaz | Hedef boyutu artır ya da yerel yapıyı koruyan bir yöntem (LLE, UMAP) kullan |
| **Hesap yükü** | Bütün çiftler için en kısa yol ve $n \times n$ özdeğer problemi büyük $n$'de pahalıdır | **Landmark Isomap**: uzaklıkları yalnızca seçilmiş birkaç yüz "işaret" noktasına göre hesapla |

**Kısaca:** Isomap komşuluk graph'ındaki en kısa yollarla geodesic uzaklıkları yaklaşıklar ve bunlara klasik MDS uygular; yüzey açılabilir olduğu sürece küresel uzaklıkları korur, ama yanlış seçilmiş bir $k$ kısa devreyle bütün haritayı bozabilir.

## LLE: yerel doğrusal yeniden kurma

**Locally Linear Embedding (LLE)**, her noktayı komşularının ağırlıklı toplamı olarak ifade eden ve düşük boyutta da her noktanın aynı ağırlıklarla komşularından kurulabileceği koordinatları arayan bir yöntemdir. Dayandığı fikir şudur: manifold yerel olarak düz olduğu için bir nokta, yakın komşularının oluşturduğu küçük düz parça üzerinde durur ve onların doğrusal birleşimiyle iyi temsil edilir. Bu ağırlıklar yüzeyin nasıl kıvrıldığından etkilenmeyen yerel bir geometri bilgisidir.

### Birinci adım: ağırlıklar

Her $x_i$ noktası için komşularına verilecek ağırlıklar şu kısıtlı problemle bulunur:

$$\min_{w}\ \Big\|x_i - \sum_{j \in N(i)} w_{ij}\,x_j\Big\|^2 \quad \text{koşul: } \sum_{j} w_{ij} = 1$$

**Terimler:**
- $N(i)$: $x_i$'nin en yakın $k$ komşusu; komşu olmayan noktaların ağırlığı sıfırdır.
- $w_{ij}$: $x_j$'nin $x_i$'yi kurarken aldığı pay; negatif de olabilir.
- Toplamın 1 olması koşulu: ağırlıkları verinin kaydırılmasından bağımsız kılar.

Toplam koşulunun nedeni önemlidir. Bütün noktalar aynı miktarda kaydırılsa ($x \to x + c$), ağırlıkların toplamı 1 olduğu için $\sum_j w_{ij}(x_j + c) = \sum_j w_{ij}x_j + c$ olur ve hata değişmez. Döndürme hatayı hiç değiştirmez, ölçekleme ise yalnızca sabit bir çarpanla büyütür; bu yüzden en iyi ağırlıklar dönmeye, ölçeklemeye ve kaydırmaya karşı değişmezdir. Yani ağırlıklar noktanın uzaydaki konumunu değil, komşularına göre **yerel geometrisini** kodlar.

Problemin kapalı bir çözümü vardır. Yerel Gram matrisi $G_{jl} = (x_i - x_j)^{\top}(x_i - x_l)$ olmak üzere $G\,w = \mathbf{1}$ denklemi çözülür ve $w$, toplamı 1 olacak şekilde bölünür. Komşu sayısı $k$ verinin boyutundan büyükse $G$ tekil olur ve sonsuz sayıda çözüm vardır; bu durumda $G$'nin köşegenine küçük bir düzenleme terimi eklenir (scikit-learn'deki `reg` parametresi).

Basit bir örnek: bir tramvay hattında 2. km'deki durağın komşuları 1. ve 4. km'deki duraklar olsun. $w_1 + w_2 = 1$ ve $w_1 \cdot 1 + w_2 \cdot 4 = 2$ koşullarından $w_2 = 1/3$ ve $w_1 = 2/3$ çıkar. Durak, yakın komşusundan iki kat fazla pay alarak tam olarak kurulur. Hat nasıl kıvrılırsa kıvrılsın, bu üç durağın arası düz kaldığı sürece ağırlıklar aynı kalır.

### İkinci adım: düşük boyutlu koordinatlar

Ağırlıklar sabitlenir ve bu kez düşük boyutlu $y_i$ koordinatları aranır:

$$\min_{Y}\ \sum_i \Big\|y_i - \sum_j w_{ij}\,y_j\Big\|^2 = \operatorname{tr}\!\left(Y^{\top} M\, Y\right), \qquad M = (I - W)^{\top}(I - W)$$

**Terimler:**
- $Y$: $n \times d$ boyutlu koordinat matrisi; her satırı bir noktanın yeni koordinatıdır.
- $W$: birinci adımda bulunan ağırlık matrisi.
- $M$: seyrek, simetrik ve pozitif yarı tanımlı bir matris.

Bu ifade bütün noktaları aynı yere koyarak sıfırlanabileceği için iki kısıt eklenir: koordinatların ortalaması sıfırdır ($\sum_i y_i = 0$) ve kovaryansları birim matristir ($\frac{1}{n}Y^{\top}Y = I$). Bu kısıtlar altında çözüm $M$'nin **en küçük** özdeğerlerine karşılık gelen özvektörlerdir. En küçük özdeğer her zaman sıfırdır ve özvektörü sabit vektördür (bütün noktaları aynı yere koyar); bu yüzden atılır ve sonraki $d$ özvektör koordinat olarak alınır. Sonuç yine PCA'daki gibi bir özdeğer problemidir, ama bu kez küresel uzaklıklar değil yerel yeniden kurma ilişkileri korunur.

LLE hızlıdır, çünkü $M$ seyrektir. Buna karşın örnekleme yoğunluğu bölgeden bölgeye değiştiğinde ya da $k$ kötü seçildiğinde noktaları bir çizgiye ya da birkaç noktaya yığabilir. Bu sorunları azaltmak için **Modified LLE** (her noktaya birden fazla ağırlık vektörü), **Hessian LLE** (yerel eğriliği ölçen ikinci türev bilgisi) ve **LTSA** (yerel teğet uzaylarını hizalama) geliştirilmiştir.

**Kısaca:** LLE her noktayı komşularından toplamı 1 olan ağırlıklarla kurar; bu ağırlıklar dönme, ölçekleme ve kaydırmadan etkilenmeyen yerel geometridir ve düşük boyutlu koordinatlar aynı ağırlıkları en iyi sağlayan, $M = (I-W)^{\top}(I-W)$ matrisinin en küçük özvektörleridir.

## Laplacian eigenmaps

**Laplacian eigenmaps**, komşu noktaların düşük boyutta da birbirine yakın düşmesini isteyen ve bu isteği bir graph'ın Laplacian matrisinin özvektörleriyle çözen bir yöntemdir. [Spectral clustering](#hiyerarsik) ile aynı matematiğe dayanır: spectral clustering bu özvektörleri bulduktan sonra üzerlerinde k-means yapar, Laplacian eigenmaps ise onları doğrudan koordinat olarak kullanır.

### Türetme

Önce komşuluk graph'ı kurulur ve kenarlara ağırlık verilir. Yaygın seçim **ısı çekirdeğidir**: $w_{ij} = \exp(-\|x_i - x_j\|^2 / t)$; komşu olmayan çiftler için $w_{ij} = 0$ alınır. Düşük boyutta tek bir koordinat $y$ arıyorsak amaç fonksiyonu, yakın noktaların koordinatları birbirinden uzak düştüğünde ceza verir:

$$\frac{1}{2}\sum_{i,j} w_{ij}\,(y_i - y_j)^2 = y^{\top} L\, y, \qquad L = D - W$$

**Terimler:**
- $w_{ij}$: $i$ ile $j$ arasındaki kenar ağırlığı; yakın noktalarda büyüktür.
- $D$: derece matrisi; köşegeninde her noktanın ağırlıklar toplamı $d_i = \sum_j w_{ij}$ durur.
- $L$: graph Laplacian'ı.

Eşitliğin nedeni kare açılınca görülür: $\sum_{ij} w_{ij}(y_i^2 - 2y_iy_j + y_j^2) = 2\sum_i d_i y_i^2 - 2\sum_{ij} w_{ij}y_iy_j = 2\,y^{\top}(D - W)\,y$. Bu ifade her noktayı aynı değere koyarak sıfırlanabilir; bu yüzden iki kısıt eklenir: ölçeği sabitleyen $y^{\top}Dy = 1$ ve sabit çözümü dışlayan $y^{\top}D\mathbf{1} = 0$. Lagrange çarpanıyla türev alınıp sıfıra eşitlenince **genelleştirilmiş özdeğer problemi** çıkar:

$$L\,y = \lambda\,D\,y$$

- $L = D - W$: graph Laplacian; $W$: noktalar arasındaki benzerlik ağırlıkları, $D$: her noktanın ağırlık toplamını köşegende tutan derece matrisi.
- $y$: aranan düşük boyutlu koordinatlar; $\lambda$: özdeğer. Küçük $\lambda$, komşuları birbirine yakın tutan çözüm demektir.

En küçük özdeğer 0'dır ve özvektörü sabittir; bu çözüm atılır. Sonraki $d$ özvektör koordinatları verir. Derece matrisinin kısıtta yer alması, çok bağlantılı (yoğun bölgedeki) noktalara daha fazla önem verir ve yöntemi normalleştirilmiş Laplacian $D^{-1/2}LD^{-1/2}$ üzerinden spectral clustering'e bağlar.

### Çözümlü örnek

Bir sosyal ağda Ali, Berk ve Ceren olsun: Ali ile Berk arkadaş, Berk ile Ceren arkadaş, Ali ile Ceren ise birbirini tanımıyor. Kenar ağırlıkları 1'dir. Dereceler $(1, 2, 1)$'dir. $Ly = \lambda Dy$ probleminin özdeğerleri 0, 1 ve 2 çıkar. Sıfır özdeğerin özvektörü sabittir. Özdeğeri 1 olan özvektör $(0{,}71;\ 0;\ -0{,}71)$'dir: Ali ve Ceren iki uca, aralarında köprü olan Berk ortaya yerleşir. Bu koordinat için amaç fonksiyonunun değeri $y^{\top}Ly = 0{,}5 + 0{,}5 = 1$, yani özdeğerin kendisidir: iki kenar da 0,71'lik bir farkla gerilmiştir ve bu, kısıtlar altında elde edilebilecek en küçük toplam gerilimdir.

### Kuramsal anlamı

Belkin ve Niyogi (2003), örnekleme yoğunlaştıkça graph Laplacian'ının manifold üzerindeki **Laplace-Beltrami operatörüne** yakınsadığını göstermiştir. Bu operatörün özfonksiyonları manifold üzerindeki en düzgün değişen fonksiyonlardır; bir telin ya da davul zarının titreşim modlarına benzerler. Birinci özfonksiyon yüzey boyunca en yavaş değişen fonksiyondur ve bir eğriyi baştan sona tek yönde tarar. Laplacian eigenmaps'in bir eğriyi doğru sırayla açabilmesinin nedeni budur. Aynı fikir ısı yayılımı üzerinden genelleştirildiğinde **diffusion maps** elde edilir; orada iki nokta arasındaki uzaklık, aralarındaki rastgele yürüyüşlerin ne kadar kolay bağlantı kurduğuyla ölçülür.

Bu yöntem yalnızca komşuları birbirine çeker; uzak noktaları ayrı tutan tek şey kısıtlardır. Bu yüzden küresel uzaklıkları korumaz ve çok sayıda noktayı küçük bir bölgeye sıkıştırabilir. Bu özellik, ileride t-SNE ve UMAP ile kurulacak bağlantı için önemlidir.

**Kısaca:** Laplacian eigenmaps komşu noktaların koordinatları arasındaki ağırlıklı kare farkları en küçük yapar; bu amaç $y^{\top}Ly$'ye eşittir ve çözüm $Ly = \lambda Dy$ probleminin sıfır olmayan en küçük özvektörleridir.

## Ortak çerçeve: hepsi birer kernel PCA

Ham ve arkadaşları (2004), Isomap, LLE ve Laplacian eigenmaps'in her birinin veriden kurulmuş özel bir çekirdek matrisiyle yapılan kernel PCA olarak yazılabileceğini göstermiştir. Bu bakış açısı, yöntemlerin neden hepsinin bir özdeğer problemine indiğini ve aralarındaki farkın yalnızca benzerliğin nasıl tanımlandığında yattığını açıklar.

| Yöntem | Kullandığı çekirdek matrisi | Neyi korumaya çalışır? |
|---|---|---|
| PCA | Doğrusal çekirdek $K = XX^{\top}$ (merkezlenmiş veriyle) | Öklid uzaklıkları ve varyans |
| Klasik MDS | $K = -\tfrac{1}{2}JD^{(2)}J$ (Öklid uzaklıklarından) | Öklid uzaklıkları |
| Isomap | $K = -\tfrac{1}{2}JD_G^{(2)}J$ (graph uzaklıklarından) | Geodesic uzaklıklar |
| LLE | $K = \lambda_{\max}I - M$ | Yerel yeniden kurma ağırlıkları |
| Laplacian eigenmaps | $L$'nin sözde tersi $L^{+}$ | Komşuların yakınlığı (graph üzerinde gidiş-dönüş süresi) |

Tablonun son sütunu ailenin iki ucunu gösterir. PCA, MDS ve Isomap bütün nokta çiftleri arasındaki uzaklıkları korumaya çalışır; bu yüzden **küresel yapıyı** (uzak kümelerin birbirine göre konumunu) iyi korurlar ama yerel ayrıntıyı ezebilirler. LLE ve Laplacian eigenmaps yalnızca komşuluklara bakar; **yerel yapıyı** korurlar ama uzak noktalar arasındaki uzaklıklar hakkında bir şey söylemezler.

**Kısaca:** spektral manifold yöntemlerinin hepsi farklı bir çekirdekle yapılan kernel PCA'dır; uzaklık tabanlı çekirdekler küresel yapıyı, komşuluk tabanlı çekirdekler yerel yapıyı korur.

## t-SNE: komşuluk olasılıklarını eşleştirmek

**t-SNE (t-distributed Stochastic Neighbor Embedding)**, yüksek boyuttaki her nokta çifti için "bu iki nokta komşu mu?" sorusunu bir olasılığa çeviren, iki boyutta da benzer olasılıkları üreten konumları KL ıraksamasını en küçük yaparak arayan bir görselleştirme yöntemidir. van der Maaten ve Hinton (2008) tarafından, daha eski SNE yönteminin iki zayıflığını gidermek için önerilmiştir. Spektral yöntemlerden farklı olarak bir özdeğer problemi çözmez; noktaları gradyan inişiyle adım adım hareket ettirir.

### Yüksek boyutta komşuluk olasılıkları

Her $x_i$ noktası etrafına bir Gauss dağılımı yerleştirilir ve $x_j$'nin $x_i$'nin komşusu olarak seçilme olasılığı tanımlanır:

$$p_{j\mid i} = \frac{\exp\!\left(-\|x_i - x_j\|^2 / 2\sigma_i^2\right)}{\sum_{k \ne i}\exp\!\left(-\|x_i - x_k\|^2 / 2\sigma_i^2\right)}$$

**Terimler:**
- $p_{j\mid i}$: $x_i$ komşularını uzaklığa göre olasılıklı seçseydi $x_j$'yi seçme olasılığı; yakın noktalarda büyüktür.
- $\sigma_i$: $x_i$'ye özgü genişlik; yoğun bölgelerde küçük, seyrek bölgelerde büyük seçilir.

Her nokta için ayrı bir $\sigma_i$ seçilmesi, yoğunluğu farklı bölgelerdeki noktaların benzer sayıda komşu görmesini sağlar. Bu sayı **perplexity** adlı tek bir parametreyle belirlenir. Perplexity, komşuluk dağılımının entropisi $H_i = -\sum_j p_{j\mid i}\log_2 p_{j\mid i}$ olmak üzere $2^{H_i}$'dir ve dağılımın kaç komşuya eşit olarak yayılmış gibi davrandığını, yani **etkin komşu sayısını** gösterir. Her nokta için $\sigma_i$, perplexity istenen değere eşit olana kadar ikili aramayla ayarlanır.

Bir müzik uygulamasında bir şarkının ses özelliklerine göre en yakın üç şarkıya uzaklıkları 1, 2 ve 3 olsun. $\sigma = 1$ seçilirse olasılıklar 0,806; 0,180 ve 0,015 çıkar; entropi 0,79 bit, perplexity 1,72'dir: şarkı pratikte yalnızca en yakın komşusunu görür. $\sigma = 2$ seçilirse olasılıklar 0,487; 0,334 ve 0,179'a yayılır ve perplexity 2,79'a çıkar. Perplexity 30 istendiğinde $\sigma_i$, yaklaşık 30 komşuya anlamlı olasılık verecek kadar büyütülür.

Koşullu olasılıklar simetrik değildir ($p_{j\mid i} \ne p_{i\mid j}$), bu yüzden t-SNE simetrik bir ortak olasılık kullanır: $p_{ij} = (p_{j\mid i} + p_{i\mid j}) / 2n$. Bu tanım, uzaktaki bir aykırı noktanın bile en az $1/2n$ kadar toplam olasılık almasını, yani haritada bir yere bağlanmasını sağlar.

### İki boyutta Student-t ve kalabalık problemi

İki boyutlu konumlar $y_i$ için benzer olasılıklar Gauss yerine **serbestlik derecesi 1 olan Student-t (Cauchy) dağılımıyla** tanımlanır:

$$q_{ij} = \frac{\left(1 + \|y_i - y_j\|^2\right)^{-1}}{\sum_{k \ne l}\left(1 + \|y_k - y_l\|^2\right)^{-1}}$$

**Terimler:**
- $q_{ij}$: iki boyutlu haritada $y_i$ ile $y_j$'nin komşu sayılma olasılığı.
- $(1 + d^2)^{-1}$: Student-t çekirdeği; uzaklıkla Gauss'a göre çok daha yavaş azalır (kalın kuyruk).

Kalın kuyruğun nedeni **kalabalık problemidir (crowding problem)**. On boyutlu bir uzayda bir noktanın birbirine eşit uzaklıkta on bir komşusu olabilir; iki boyutta en fazla üç nokta birbirine eşit uzaklıkta durabilir. Yüksek boyutta "orta uzaklıktaki" noktaların sayısı çok fazladır ve iki boyutta bunlara yer yetmez. Gauss kullanılsaydı bu noktalar haritanın ortasına sıkışır ve kümeler birbirine karışırdı. Student-t çekirdeği orta uzaklıktaki noktaları iki boyutta daha uzağa yerleştirmeye izin verir. Uzaklık 1'de Student-t değeri Gauss'un 0,82 katıdır, uzaklık 2'de 1,48 katı, 3'te 9 katı, 5'te ise yaklaşık 10 000 katıdır. Bu yüzden t-SNE haritalarında kümeler arasında geniş boşluklar oluşur.

### Amaç fonksiyonu ve neden yerel yapıyı korur?

Konumlar, iki olasılık dağılımı arasındaki [KL ıraksaması](#bilgi-teorisi) en küçük olacak şekilde aranır:

$$C = \mathrm{KL}(P\,\|\,Q) = \sum_{i \ne j} p_{ij}\,\log\frac{p_{ij}}{q_{ij}}$$

KL ıraksaması simetrik değildir ve bu asimetri t-SNE'nin karakterini belirler. Yüksek boyutta komşu olan iki nokta ($p_{ij}$ büyük) haritada uzağa konursa ($q_{ij}$ küçük) ceza büyüktür: $p = 0{,}5$, $q = 0{,}05$ için terim $0{,}5\ln 10 \approx 1{,}15$'tir. Tersine, komşu olmayan iki nokta ($p = 0{,}05$) haritada yakına konursa ($q = 0{,}5$) terim $0{,}05\ln 0{,}1 \approx -0{,}12$'dir ve neredeyse hiç ceza yoktur. Sonuç olarak t-SNE komşuları bir arada tutmak için çok çabalar, ama uzak noktaların ne kadar uzak kalacağını pek önemsemez. Yerel yapı korunur, küresel yapı büyük ölçüde başlangıç noktasına ve tesadüfe bırakılır.

### Gradyan: çekme ve itme

$C$'nin $y_i$'ye göre türevi zincir kuralıyla hesaplanınca sade bir biçim alır:

$$\frac{\partial C}{\partial y_i} = 4\sum_{j}\left(p_{ij} - q_{ij}\right)\left(1 + \|y_i - y_j\|^2\right)^{-1}\left(y_i - y_j\right)$$

**Terimler:**
- $p_{ij} - q_{ij}$: pozitifse $j$, $y_i$'yi kendine çeker (haritada olması gerekenden uzakta); negatifse iter.
- $(1 + \|y_i - y_j\|^2)^{-1}$: etkinin uzaklıkla azalmasını sağlayan çarpan.
- $y_i - y_j$: kuvvetin yönü; iki noktayı birleştiren doğru boyuncadır.

Bu ifade fiziksel bir sistem gibi okunabilir: her nokta çiftinin arasında bir yay vardır ve yayın gerilimi olasılık farkıyla orantılıdır. Örneğin $p_{ij} = 0{,}02$, $q_{ij} = 0{,}005$ ve haritadaki uzaklık 2 ise terim $4 \times 0{,}015 \times 0{,}2 \times 2 = 0{,}024$'tür ve $y_i$ gradyan inişiyle $y_j$'ye doğru çekilir. Toplamı $p_{ij}$ ile ağırlıklı **çekme** terimi ve $q_{ij}$ ile ağırlıklı **itme** terimi olarak ikiye ayırmak mümkündür; bütün itme kuvvetleri her çiftin katkısını içerdiği için hesap $O(n^2)$'dir. **Barnes-Hut** yaklaşımı uzak nokta gruplarını tek bir kütle gibi ele alarak bunu $O(n\log n)$'e, FIt-SNE ise interpolasyonla neredeyse doğrusal süreye indirir.

### Optimizasyon ayrıntıları ve yorumlama tuzakları

Optimizasyonun ilk 250 adımında bütün $p_{ij}$ değerleri 12 gibi bir katsayıyla çarpılır. Buna **erken abartma (early exaggeration)** denir: çekme kuvvetleri güçlenir, kümeler önce sıkı gruplar hâlinde toplanır ve sonra birbirinden ayrılır. Linderman ve Steinerberger (2019), bu evrede t-SNE'nin graph Laplacian'ı üzerinde güç yinelemesine benzer davrandığını, yani spectral clustering'e yaklaştığını göstermiştir. Öğrenme oranı için güncel öneri $n/12$ civarıdır (Belkina ve arkadaşları, 2019); sabit 200 değeri büyük veride yetersiz kalır.

t-SNE haritaları okunurken şu noktalar unutulmamalıdır:

- **Küme büyüklükleri anlamsızdır.** Her nokta için $\sigma_i$ ayrı seçildiği için yoğun ve seyrek kümeler haritada benzer büyüklükte çıkar. Aşağıdaki deneyde beş kat daha geniş bir küme haritada diğerleriyle aynı büyüklükte görünüyor.
- **Kümeler arası uzaklıklar güvenilir değildir.** Uzak noktaların yerleşimi zayıf kuvvetlerle belirlenir; dört kat uzaktaki iki küme haritada eşit uzaklıkta çıkabilir.
- **Başlangıç noktası küresel düzeni belirler.** Rastgele başlangıç yerine PCA ile başlatmak kümelerin birbirine göre yerleşimini daha iyi korur (Kobak ve Linderman, 2021). scikit-learn 1.2'den beri varsayılan budur.
- **Yeni noktalar doğrudan eklenemez.** t-SNE bir dönüşüm öğrenmez; yeni bir nokta için bütün harita yeniden hesaplanır ya da yaklaşık yöntemler (openTSNE) kullanılır. Bu yüzden t-SNE çıktısı bir modelin girdisi olarak kullanılmamalıdır.
- **Perplexity sonucu değiştirir.** Çok küçük perplexity sahte küçük kümeler, çok büyük perplexity kümelerin birleşmesi üretebilir; birkaç değerle denemek gerekir.

**Kısaca:** t-SNE yüksek boyuttaki Gauss komşuluk olasılıklarını iki boyuttaki Student-t olasılıklarıyla KL ıraksaması üzerinden eşleştirir; KL'nin asimetrisi komşuları bir arada tutar, kalın kuyruk kümeleri birbirinden ayırır, ama küme büyüklükleri ve kümeler arası uzaklıklar yorumlanmamalıdır.

## UMAP

**UMAP (Uniform Manifold Approximation and Projection)**, veriden her noktanın kendi yerel ölçeğine göre ağırlıklandırılmış bir komşuluk graph'ı kuran ve düşük boyutta bu graph'a benzeyen bir graph üretecek konumları çapraz entropi kaybıyla arayan bir yöntemdir. McInnes, Healy ve Melville (2018) tarafından önerilmiştir ve kuramsal çerçevesini Riemann geometrisi ile cebirsel topolojiden (bulanık simpleks kümeleri) alır. Uygulamada t-SNE'ye benzer haritalar üretir, ama daha hızlıdır ve yeni noktaları dönüştürebilir.

### Yüksek boyutta ağırlıklı graph

UMAP'in temel varsayımı, verinin manifold üzerinde **düzgün (uniform) dağıldığıdır**. Gerçek veri böyle değildir; bu yüzden UMAP, her noktanın çevresinde uzaklığı yerel olarak yeniden ölçekler, böylece her noktanın $k$ komşusu kendi ölçeğinde aynı "birim uzaklıkta" görünür. $x_i$'nin $k$ komşusu için ağırlıklar şöyle tanımlanır:

$$w_{ij} = \exp\!\left(-\frac{\max(0,\ d(x_i, x_j) - \rho_i)}{\sigma_i}\right), \qquad \sum_{j=1}^{k} w_{ij} = \log_2 k$$

**Terimler:**
- $\rho_i$: $x_i$'nin en yakın komşusuna uzaklığı; bu çıkarıldığı için her nokta en az bir komşusuna 1 ağırlıkla bağlanır ve hiçbir nokta yalnız kalmaz.
- $\sigma_i$: ağırlıkların toplamı $\log_2 k$ olacak şekilde ikili aramayla bulunan ölçek; t-SNE'deki $\sigma_i$'nin karşılığıdır.
- $k$: `n_neighbors` parametresi; t-SNE'deki perplexity'ye benzer bir rol oynar.

Bir e-ticaret sitesinde bir ürünün en yakın üç ürüne uzaklıkları 1, 2 ve 3 olsun ($k = 3$, hedef toplam $\log_2 3 = 1{,}585$). $\rho = 1$'dir. Toplamı hedefe eşitleyen ölçek $\sigma \approx 1{,}13$'tür ve ağırlıklar 1; 0,41 ve 0,17 çıkar. En yakın komşu her zaman tam ağırlık alır, diğerleri uzaklıklarına göre azalır.

Bu ağırlıklar da simetrik değildir. UMAP bunları **bulanık birleşim (fuzzy union)** ile birleştirir: $w_{ij}^{\text{sim}} = w_{ij} + w_{ji} - w_{ij}w_{ji}$. Bu, "en az biri diğerini komşu sayıyor" olayının olasılığıdır. Örneğin 0,8 ve 0,5 ağırlıkları $0{,}8 + 0{,}5 - 0{,}4 = 0{,}9$ verir. t-SNE'deki ortalama almaktan farklı olarak, tek yönlü güçlü bir komşuluk bile güçlü bir kenar oluşturur.

### Düşük boyutta benzerlik ve kayıp fonksiyonu

Düşük boyutta iki nokta arasındaki benzerlik, t-SNE'deki Student-t çekirdeğinin esnetilmiş bir hâliyle tanımlanır ve normalleştirilmez:

$$v_{ij} = \frac{1}{1 + a\,\|y_i - y_j\|^{2b}}$$

**Terimler:**
- $a$, $b$: `min_dist` parametresinden eğri uydurmayla bulunan sabitler; `min_dist` = 0,1 için $a \approx 1{,}58$, $b \approx 0{,}90$, `min_dist` = 0,5 için $a \approx 0{,}58$, $b \approx 1{,}33$'tür.
- `min_dist`: haritada noktaların birbirine en fazla ne kadar yaklaşabileceğini belirler; küçük değer sıkı kümeler, büyük değer daha yayılmış bir görünüm verir.

$a = b = 1$ seçilirse $v_{ij}$ tam olarak t-SNE'nin normalleştirilmemiş çekirdeği olur. Konumlar, iki ağırlıklı graph arasındaki **çapraz entropiyi** en küçük yapacak şekilde aranır:

$$C = \sum_{i \ne j}\left[\,w_{ij}\log\frac{w_{ij}}{v_{ij}} + (1 - w_{ij})\log\frac{1 - w_{ij}}{1 - v_{ij}}\,\right]$$

**Terimler:**
- Birinci terim: yüksek boyutta komşu olan çiftleri ($w_{ij}$ büyük) düşük boyutta da yakın tutmaya zorlayan **çekme** terimi; t-SNE'deki KL ile aynı yapıdadır.
- İkinci terim: yüksek boyutta komşu olmayan çiftleri ($w_{ij}$ küçük) düşük boyutta birbirinden uzak tutmaya zorlayan **itme** terimi; t-SNE'de bu açıkça yoktur.

İtme teriminin açıkça bulunması UMAP'e küresel yapıyı daha iyi koruma potansiyeli verir. Ama bu terim bütün nokta çiftlerini içerdiği için doğrudan hesaplanmaz; her adımda rastgele birkaç "negatif örnek" seçilir (**negative sampling**) ve kayıp stokastik gradyan inişiyle azaltılır. UMAP ayrıca optimizasyona graph Laplacian'ının özvektörleriyle, yani Laplacian eigenmaps sonucuyla başlar (**spektral başlangıç**). Bu başlangıç küresel düzenin önemli bir kısmını baştan yerleştirir.

### UMAP ile t-SNE arasındaki farklar

| Konu | t-SNE | UMAP |
|---|---|---|
| Yüksek boyutlu benzerlik | Gauss, perplexity ile ayarlanan $\sigma_i$, normalleştirilmiş olasılık | Yerel ölçekli üstel ağırlık ($\rho_i$, $\sigma_i$), normalleştirilmemiş |
| Simetrileştirme | Ortalama: $(p_{j\mid i} + p_{i\mid j})/2n$ | Bulanık birleşim: $a + b - ab$ |
| Düşük boyutlu benzerlik | Student-t, normalleştirilmiş | Esnetilmiş Student-t ($a$, $b$), normalleştirilmemiş |
| Kayıp | KL ıraksaması (itme dolaylı, normalleştirmeden gelir) | Çapraz entropi (itme terimi açık) |
| Optimizasyon | Tam gradyan, Barnes-Hut ya da FIt-SNE | Negative sampling ile stokastik gradyan |
| Başlangıç | PCA (güncel öneri) ya da rastgele | Spektral (Laplacian eigenmaps) |
| Yeni noktalar | Doğrudan yok | `transform` ile var |
| Hız | Büyük veride yavaş | Genellikle daha hızlı |

UMAP'in kuramsal anlatımı ile uygulamadaki davranışı tam olarak örtüşmez. Damrich ve Hamprecht (2021), negative sampling yüzünden UMAP'in aslında yazılan kaybı değil başka bir etkin kaybı en küçük yaptığını göstermiştir. Böhm, Berens ve Kobak (2022) da UMAP haritalarının, çekme kuvvetleri yaklaşık dört kat abartılmış bir t-SNE'ye çok benzediğini göstermiştir. Yani UMAP'in kümeleri daha sıkı gösteren davranışı topolojik kuramdan çok bu etkin çekme-itme dengesinden gelir.

**Kısaca:** UMAP her noktanın kendi yerel ölçeğine göre ağırlıklı bir graph kurar, bunu bulanık birleşimle simetrikleştirir ve düşük boyutta benzer bir graph üretecek konumları çekme ve itme terimleri açık olan bir çapraz entropiyle arar; uygulamada t-SNE'ye yakın ama daha hızlı ve yeni noktaları dönüştürebilen bir yöntemdir.

## Yerel ve küresel yapı: yöntemler birbirine nasıl bağlanır?

**Yerel yapı**, her noktanın en yakın komşularının kimler olduğudur; **küresel yapı** ise uzak noktaların ve kümelerin birbirine göre konumu, büyüklükleri ve aralarındaki uzaklıklardır. Hiçbir iki boyutlu harita yüksek boyutlu verinin ikisini birden tam olarak koruyamaz, çünkü kalabalık problemi yüzünden yer yetmez. Her yöntem bu ikisi arasında bir tercih yapar.

Komşuluk gömme yöntemleri tek bir eksen üzerinde sıralanabilir. Böhm, Berens ve Kobak (2022) bu ekseni **çekme-itme spektrumu** olarak adlandırır. t-SNE'nin çekme kuvvetleri bir $\rho$ katsayısıyla çarpılırsa: $\rho = 1$ standart t-SNE'dir ve kümeleri en ayrıntılı gösterir; $\rho \approx 4$ UMAP'e benzer haritalar üretir; $\rho$ çok büyüdüğünde itme kuvvetlerinin etkisi kaybolur ve sonuç Laplacian eigenmaps'e yakınsar. Spektrumun bir ucunda yerel ayrıntı (ince alt kümeler), öbür ucunda süreklilik ve küresel düzen (gelişim yolları, geçişler) öne çıkar.

| Yöntem | Korumaya çalıştığı yapı | Çözüm yolu | Yeni nokta | Başlıca parametre |
|---|---|---|---|---|
| PCA | Küresel: varyans, Öklid uzaklıkları | Özdeğer | Var | Bileşen sayısı |
| Kernel PCA | Çekirdeğe bağlı | Özdeğer ($n \times n$) | Var | Çekirdek, $\gamma$ |
| Isomap | Küresel: geodesic uzaklıklar | En kısa yol + özdeğer | Yaklaşık | $k$ |
| LLE | Yerel: yeniden kurma ağırlıkları | Seyrek özdeğer | Yaklaşık | $k$, düzenleme |
| Laplacian eigenmaps | Yerel: komşuların yakınlığı | Seyrek genelleştirilmiş özdeğer | Yaklaşık | $k$, ısı çekirdeği |
| t-SNE | Yerel: komşuluk olasılıkları | Gradyan inişi | Yok | Perplexity, başlangıç |
| UMAP | Yerel, kısmen küresel | Stokastik gradyan | Var | `n_neighbors`, `min_dist` |

Bu tablodan iki pratik kural çıkar. Birincisi, haritada bir kümenin büyüklüğünü ya da iki kümenin uzaklığını yorumlamak istiyorsan PCA, MDS ya da Isomap gibi uzaklık koruyan bir yönteme bak; t-SNE ve UMAP'te yalnızca "hangi noktalar bir arada" sorusunun cevabına güven. İkincisi, bir yöntemin sonucunu her zaman ikinci bir yöntemle ve birkaç parametre değeriyle karşılaştır; bir yöntemin ürettiği yapı yalnızca o ayarda görünüyorsa veriden değil yöntemden geliyor olabilir.

**Kısaca:** yöntemler yerel ve küresel yapı arasında farklı tercihler yapar; uzaklık tabanlı spektral yöntemler küresel düzeni, komşuluk tabanlı yöntemler yerel kümeleri korur ve t-SNE, UMAP ile Laplacian eigenmaps tek bir çekme-itme spektrumunun farklı noktalarıdır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Perplexity'nin anlamı | Bazı anlatımlar perplexity'yi doğrudan "komşu sayısı" olarak verir; aslında entropiden türetilen etkin komşu sayısıdır ve olasılıklar daha fazla noktaya küçük paylarla yayılır | Değeri kabaca komşu sayısı gibi düşün ama 5 ile 50 arasında birkaç değer dene |
| t-SNE küresel yapıyı korur mu? | Erken kaynaklar ve popüler yazılar (Wattenberg ve arkadaşları, 2016) korumadığını vurgular; Kobak ve Linderman (2021) PCA başlangıcıyla kümeler arası düzenin büyük ölçüde korunduğunu gösterir | Başlangıcı PCA yap; yine de kümeler arası uzaklıkları nicel olarak yorumlama |
| UMAP küresel yapıyı daha iyi korur mu? | UMAP makalesi bunu önemli bir üstünlük olarak sunar; sonraki çalışmalar farkın büyük ölçüde başlangıçtan geldiğini, aynı başlangıçla t-SNE'nin benzer sonuç verdiğini gösterir | İki yöntemi aynı başlangıçla karşılaştır; üstünlüğü yöntemin kendisine bağlama |
| Laplacian'ın biçimi | Laplacian eigenmaps'in özgün makalesi genelleştirilmiş problemi ($Ly = \lambda Dy$), bazı kütüphaneler normalleştirilmiş simetrik Laplacian'ı, bazı ders notları normalleştirilmemiş $L$'yi kullanır | Yoğunluğu değişken veride normalleştirilmiş biçimi tercih et; kaynakları karşılaştırırken hangisinin kullanıldığına bak |
| Isomap'te graph | Özgün makale hem $k$-en yakın komşu hem $\varepsilon$-yarıçap graph'ını önerir; kütüphaneler çoğunlukla yalnızca $k$ komşuyu uygular | Yoğunluğu değişken veride $k$ komşu daha kararlıdır; kopuk graph uyarısını ciddiye al |
| "Trustworthiness" ölçütü | Venna ve Kaski'nin tanımı haritada yanlışlıkla komşu olan noktaları cezalandırır; bazı kaynaklar bunu tek başına "harita kalitesi" olarak sunar | Yanında küresel bir ölçüt (uzaklık korelasyonu) ve bir görev başarısı da raporla |

**Kısaca:** perplexity'nin anlamı, t-SNE ve UMAP'in küresel yapıyı ne kadar koruduğu ve Laplacian'ın biçimi kaynaktan kaynağa farklı anlatılır; tartışmaların çoğu başlangıç noktası ve ölçütün seçimiyle açıklanır.

## Simülasyon: kıvrık bir eğriyi düzleştirmek

Simülasyondaki noktalar düzlemde kıvrılmış tek boyutlu bir eğri üzerinde duruyor; renkleri eğri boyunca yerlerini gösteriyor. Seçtiğin yöntem her noktaya tek bir sayı veriyor ve alttaki grafik bu sayının gerçek konumla ne kadar uyumlu olduğunu gösteriyor. Isomap ve Laplacian eigenmaps seçiliyken komşuluk graph'ı da çiziliyor; eğrinin uzak kısımlarını birbirine bağlayan hatalı kenarlar kırmızıyla işaretleniyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **Spiral, Isomap, $k = 5$:** graph yalnızca eğri boyunca komşu noktaları bağlar, kısa devre yoktur ve sıra korelasyonu 1,00'dır. Aynı veride PCA seçilince korelasyon 0,21'e düşer: spiralin dış ve iç kısımları aynı koordinatlara katlanır, oysa PC1 varyansın %56'sını açıklıyor görünür.
- **Spiral, Isomap, $k$'yı 8'e ve 12'ye çıkar:** $k = 8$'de kıvrımlar arasında iki ila dört kırmızı kenar belirir ve korelasyon 0,83 civarına iner; $k = 12$'de yirmiden fazla kısa devre oluşur ve korelasyon tohuma göre 0,06 ile 0,57 arasında değişir. Tek bir yanlış kenar bile bütün en kısa yolları değiştirebilir.
- **At nalı ve dalga, PCA:** dalga eğrisi yatay eksen boyunca hep aynı yöne ilerlediği için PCA sırayı tam korur (1,00). At nalı ise geri döndüğü için iki ucu aynı koordinata katlanır (0,86); Isomap ve Laplacian eigenmaps burada 1,00 verir.
- **Gürültüyü 0,06'ya çıkar:** $k = 5$'te bile bazı tohumlarda kısa devre ya da kopuk graph oluşur ve korelasyon 0,6–0,8'e düşer. Gürültü kıvrımlar arasındaki boşluğa yaklaştıkça yerel komşuluklar güvenilmez hâle gelir.
- **Arası açık spiral:** $k = 4$'te graph iki parçaya bölünür ve küçük parça hesaba katılmaz; $k = 10$'da parçalar birleşir ama aynı anda yedi ile on bir arası kısa devre oluşur ve korelasyon 0,7 civarına iner. Boşluklu veride $k$ seçimi iki tehlike arasında bir dengedir.
- **Kapalı halka:** hiçbir yöntem halkayı tek boyuta sermeyi başaramaz; korelasyon 0,5–0,75 arasında kalır. Halkanın iki ucu yoktur ve kesilmeden bir doğruya açılamaz. Bu yöntemin değil verinin topolojisinin sonucudur.
- **Kernel PCA:** spiralde $\sigma$ hangi değere ayarlanırsa ayarlansın korelasyon 0,1 ile 0,4 arasında kalır. RBF çekirdeği yakınlığı ölçer ama eğrinin sırasını bilmez; graph tabanlı yöntemlerin üstünlüğü buradan gelir.

**Kısaca:** graph tabanlı yöntemler komşuluk graph'ı doğru kurulduğu sürece eğriyi açar; $k$ büyüdükçe ya da gürültü arttıkça oluşan kısa devreler sonucu bozar, kapalı halka gibi topolojiler ise hiçbir yöntemle tek boyuta açılamaz.

## Python ile

Altı deney yaptık: Swiss roll üzerinde yedi yöntemin yüzeyi açıp açamadığı, el yazısı rakamlarda yerel ve küresel yapının ayrı ayrı ölçülmesi, t-SNE ve UMAP'te başlangıç noktasının etkisi, t-SNE'nin küme büyüklüklerini ve kümeler arası uzaklıkları koruyup korumadığı, Isomap'te komşu sayısının kısa devreye etkisi ve iç içe iki halkada kernel PCA'nın $\gamma$ seçimine duyarlılığı. UMAP için `umap-learn` paketi gerekir.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
from sklearn.datasets import make_swiss_roll, load_digits, make_circles
from sklearn.decomposition import PCA, KernelPCA
from sklearn.manifold import (Isomap, LocallyLinearEmbedding, SpectralEmbedding,
                              TSNE, trustworthiness)
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from scipy.stats import spearmanr
from scipy.spatial.distance import pdist
import umap  # pip install umap-learn

def yontemler():
    return {
        "PCA": PCA(2),
        "Kernel PCA (RBF)": KernelPCA(2, kernel="rbf", gamma=0.01),
        "Isomap": Isomap(n_neighbors=10, n_components=2),
        "LLE": LocallyLinearEmbedding(n_neighbors=12, n_components=2, random_state=0),
        "Laplacian eigenmaps": SpectralEmbedding(2, n_neighbors=10, random_state=0),
        "t-SNE": TSNE(2, perplexity=30, random_state=0),
        "UMAP": umap.UMAP(n_neighbors=15, random_state=0),
    }

# 1) Swiss roll: 3 boyutta kıvrılmış 2 boyutlu bir yüzey; t yüzey boyunca konum
X, t = make_swiss_roll(n_samples=1500, noise=0.05, random_state=0)
satir = []
for ad, m in yontemler().items():
    Y = m.fit_transform(X)
    rho = max(abs(spearmanr(Y[:, j], t)[0]) for j in range(2))
    satir.append([ad, round(rho, 2), round(trustworthiness(X, Y, n_neighbors=10), 3)])
print("1) Swiss roll")
print(pd.DataFrame(satir, columns=["yöntem", "|ρ| (t ile)", "trustworthiness"]).to_string(index=False))

# 2) El yazısı rakamlar (64 boyut): yerel ve küresel yapı
Xd, yd = load_digits(return_X_y=True)
merkez = np.array([Xd[yd == c].mean(0) for c in range(10)])
rng = np.random.default_rng(0); orn = rng.choice(len(Xd), 400, replace=False)
satir = []
for ad, m in yontemler().items():
    if ad == "Kernel PCA (RBF)": m.set_params(gamma=1e-3)
    Y = m.fit_transform(Xd)
    knn = cross_val_score(KNeighborsClassifier(5), Y, yd, cv=5).mean()
    m2 = np.array([Y[yd == c].mean(0) for c in range(10)])
    satir.append([ad, round(trustworthiness(Xd, Y, n_neighbors=10), 3), round(knn, 3),
                  round(spearmanr(pdist(merkez), pdist(m2))[0], 2),
                  round(spearmanr(pdist(Xd[orn]), pdist(Y[orn]))[0], 2)])
print("\n2) Rakamlar: yerel ölçütler (ilk iki) ve küresel ölçütler (son iki)")
print(pd.DataFrame(satir, columns=["yöntem", "trustworthiness", "2B kNN doğruluğu",
                                   "merkez uzaklıkları ρ", "tüm uzaklıklar ρ"]).to_string(index=False))

# 3) Başlangıç noktasının etkisi: küme merkezleri arasındaki uzaklıkların sırası korunuyor mu?
def merkez_rho(Y):
    return spearmanr(pdist(merkez), pdist(np.array([Y[yd == c].mean(0) for c in range(10)])))[0]
satir = []
for s in range(3):
    satir.append([s,
        round(merkez_rho(TSNE(2, init="pca", random_state=s).fit_transform(Xd)), 2),
        round(merkez_rho(TSNE(2, init="random", random_state=s).fit_transform(Xd)), 2),
        round(merkez_rho(umap.UMAP(init="spectral", random_state=s).fit_transform(Xd)), 2),
        round(merkez_rho(umap.UMAP(init="random", random_state=s).fit_transform(Xd)), 2)])
print("\n3) Başlangıç noktası ve küresel yapı (merkez uzaklıkları ρ)")
print(pd.DataFrame(satir, columns=["tohum", "t-SNE pca", "t-SNE random",
                                   "UMAP spectral", "UMAP random"]).to_string(index=False))

# 4) t-SNE küme büyüklüklerini ve kümeler arası uzaklıkları korur mu?
rng = np.random.default_rng(1)
A = rng.normal(0, 1, (200, 10))                      # dar küme
B = rng.normal(0, 5, (200, 10)); B[:, 0] += 60       # 5 kat geniş, A'dan 60 birim uzak
Cc = rng.normal(0, 1, (200, 10)); Cc[:, 0] -= 15     # dar, A'dan 15 birim uzak
Z = np.vstack([A, B, Cc]); g = np.repeat([0, 1, 2], 200)
def oranlar(Y):
    yay = [np.sqrt(((Y[g == k] - Y[g == k].mean(0)) ** 2).sum(1).mean()) for k in range(3)]
    m = [Y[g == k].mean(0) for k in range(3)]
    return round(yay[1] / yay[0], 2), round(np.linalg.norm(m[0] - m[1]) / np.linalg.norm(m[0] - m[2]), 2)
satir = [["orijinal 10 boyut", *oranlar(Z)]]
for p in [5, 30, 100]:
    satir.append([f"t-SNE perplexity={p}", *oranlar(TSNE(2, perplexity=p, random_state=0).fit_transform(Z))])
print("\n4) Yayılım oranı B/A ve uzaklık oranı AB/AC")
print(pd.DataFrame(satir, columns=["veri", "yayılım B/A", "uzaklık AB/AC"]).to_string(index=False))

# 5) Isomap'te komşu sayısı ve kısa devre
Xs, ts = make_swiss_roll(1000, noise=0.3, random_state=0)
satir = []
for k in [4, 6, 10, 20, 40]:
    Y = Isomap(n_neighbors=k, n_components=2).fit_transform(Xs)
    satir.append([k, round(max(abs(spearmanr(Y[:, j], ts)[0]) for j in range(2)), 2)])
print("\n5) Isomap: komşu sayısı ve açılım")
print(pd.DataFrame(satir, columns=["n_neighbors", "|ρ| (t ile)"]).to_string(index=False))

# 6) Kernel PCA: iç içe iki halka, tek bileşenle sınıflar ayrılabiliyor mu?
Xc, yc = make_circles(600, factor=0.35, noise=0.06, random_state=0)
satir = []
for ad, m in [("PCA", PCA(1)), ("Kernel PCA γ=1", KernelPCA(1, kernel="rbf", gamma=1)),
              ("Kernel PCA γ=5", KernelPCA(1, kernel="rbf", gamma=5)),
              ("Kernel PCA γ=50", KernelPCA(1, kernel="rbf", gamma=50))]:
    Z1 = m.fit_transform(Xc)
    satir.append([ad, round(cross_val_score(LogisticRegression(), Z1, yc, cv=5).mean(), 3)])
print("\n6) Halkalar: birinci bileşenle lojistik regresyon doğruluğu")
print(pd.DataFrame(satir, columns=["dönüşüm", "doğruluk"]).to_string(index=False))
```

Çıktı:

```
1) Swiss roll
             yöntem  |ρ| (t ile)  trustworthiness
                PCA         0.21            0.975
   Kernel PCA (RBF)         0.15            0.864
             Isomap         1.00            0.999
                LLE         1.00            0.997
Laplacian eigenmaps         1.00            0.904
              t-SNE         0.84            1.000
               UMAP         0.95            0.999

2) Rakamlar: yerel ölçütler (ilk iki) ve küresel ölçütler (son iki)
             yöntem  trustworthiness  2B kNN doğruluğu  merkez uzaklıkları ρ  tüm uzaklıklar ρ
                PCA            0.830             0.603                  0.81              0.61
   Kernel PCA (RBF)            0.821             0.628                  0.75              0.42
             Isomap            0.837             0.705                  0.69              0.53
                LLE            0.913             0.855                  0.56              0.38
Laplacian eigenmaps            0.927             0.913                  0.50              0.34
              t-SNE            0.993             0.976                  0.82              0.55
               UMAP            0.989             0.977                  0.58              0.41

3) Başlangıç noktası ve küresel yapı (merkez uzaklıkları ρ)
 tohum  t-SNE pca  t-SNE random  UMAP spectral  UMAP random
     0       0.82          0.75           0.58         0.53
     1       0.82          0.76           0.56         0.55
     2       0.82          0.72           0.59         0.50

4) Yayılım oranı B/A ve uzaklık oranı AB/AC
                veri  yayılım B/A  uzaklık AB/AC
   orijinal 10 boyut         4.96           3.99
  t-SNE perplexity=5         1.00           1.02
 t-SNE perplexity=30         1.01           1.01
t-SNE perplexity=100         1.00           0.95

5) Isomap: komşu sayısı ve açılım
 n_neighbors  |ρ| (t ile)
           4         1.00
           6         1.00
          10         1.00
          20         0.22
          40         0.20

6) Halkalar: birinci bileşenle lojistik regresyon doğruluğu
        dönüşüm  doğruluk
            PCA     0.485
 Kernel PCA γ=1     0.490
 Kernel PCA γ=5     1.000
Kernel PCA γ=50     0.680
```

Sonuçlardan çıkanlar:

- **Swiss roll:** Isomap, LLE ve Laplacian eigenmaps yüzeyi tam olarak açar (sıra korelasyonu 1,00). PCA ve RBF çekirdekli kernel PCA rulonun katmanlarını üst üste bindirir (0,21 ve 0,15). t-SNE en yüksek trustworthiness değerini (1,000) alır ama korelasyonu 0,84'te kalır: yüzeyi birkaç parçaya bölüp her parçayı kendi içinde doğru gösterir. Trustworthiness haritadaki komşuların gerçek komşu olup olmadığını ölçtüğü için bu parçalanmayı yakalayamaz; yerel bir ölçüttür.
- **Rakamlar, yerel ölçütler:** t-SNE ve UMAP açık farkla öndedir: iki boyutlu haritada 5 en yakın komşuya bakan bir sınıflandırıcı %97,6–97,7 doğruluk verir; PCA'da bu oran %60,3'tür. Laplacian eigenmaps (%91,3) ve LLE (%85,5) yerel yapıyı da iyi korur.
- **Rakamlar, küresel ölçütler:** bütün nokta çiftlerinin uzaklık sıralamasını en iyi PCA korur (0,61). Küme merkezleri arasındaki uzaklıkların sırasını PCA (0,81) ve PCA ile başlatılmış t-SNE (0,82) benzer düzeyde korur; Laplacian eigenmaps (0,50) ve UMAP (0,58) daha zayıftır. Yani "t-SNE küresel yapıyı hiç korumaz" yargısı, başlangıç noktası iyi seçildiğinde fazla serttir.
- **Başlangıç noktası:** t-SNE'de PCA başlangıcı üç tohumda da 0,82 verirken rastgele başlangıç 0,72–0,76'ya düşer; UMAP'te spektral başlangıç 0,56–0,59, rastgele başlangıç 0,50–0,55 verir. Küresel düzen büyük ölçüde başlangıçtan gelir.
- **Küme büyüklüğü ve uzaklık:** orijinal veride B kümesi A'dan 4,96 kat geniş, A–B uzaklığı A–C uzaklığının 3,99 katıdır. t-SNE haritasında, perplexity 5, 30 ya da 100 olsun, iki oran da 1'e yakın çıkar. Kümeler eşit büyüklükte ve birbirine eşit uzaklıkta görünür; haritadan bu iki bilgi okunamaz.
- **Isomap ve kısa devre:** gürültülü Swiss roll'da $k \le 10$ iken yüzey açılır (1,00), $k = 20$'de korelasyon birden 0,22'ye düşer. Sonuç kademeli bozulmaz, ilk kısa devre kenarıyla çöker; bu yüzden $k$ birkaç değerle denenmelidir.
- **Kernel PCA:** iç içe halkalarda PCA'nın birinci bileşeni sınıfları ayıramaz (%48,5). RBF çekirdeğiyle $\gamma = 5$'te birinci bileşen sınıfları kusursuz ayırır (%100), ama $\gamma = 1$'de (%49) ve $\gamma = 50$'de (%68) başarı düşer. Kernel PCA'nın gücü doğru çekirdek genişliğine bağlıdır.

**Kısaca:** eğriyi açmada graph tabanlı spektral yöntemler, yerel komşulukları korumada t-SNE ve UMAP öndedir; küresel uzaklıklar için PCA hâlâ güvenilir bir referanstır ve t-SNE haritasındaki küme büyüklükleri ile uzaklıklar yorumlanmamalıdır.

## Sık görülen sorunlar ve nasıl çözülür?

**Haritada beklenmedik kümeler çıkıyor.** t-SNE ve UMAP gürültüden de küme üretebilir, özellikle perplexity ya da `n_neighbors` küçükse. Parametreyi birkaç değerle değiştir, farklı tohumlarla tekrar çalıştır ve kümeleri orijinal uzayda bir kümeleme yöntemiyle ya da bilinen etiketlerle doğrula. Yalnızca bir ayarda görünen küme büyük olasılıkla yöntemden kaynaklanır.

**Kümelerin büyüklüğü ya da aralarındaki uzaklık yorumlanmak isteniyor.** t-SNE ve UMAP bu bilgileri korumaz. Küme büyüklüğü için orijinal uzayda küme içi varyansı hesapla; kümeler arası ilişki için orijinal uzaydaki merkez uzaklıklarını, PCA'yı ya da MDS'yi kullan.

**Isomap ya da Laplacian eigenmaps tuhaf, katlanmış bir sonuç veriyor.** Muhtemelen komşuluk graph'ında kısa devre vardır ya da graph kopuktur. Komşu sayısını azaltıp artırarak sonucu karşılaştır, graph'ın bağlı parça sayısını kontrol et ve çok uzun kenarları ayıkla. Gürültü fazlaysa önce PCA ile 30–50 boyuta indirmek gürültüyü azaltır.

**LLE noktaları bir çizgiye ya da birkaç noktaya yığıyor.** Komşu sayısı boyuttan büyükse yerel Gram matrisi tekildir; düzenleme parametresini artır ya da Modified LLE kullan. Örnekleme yoğunluğu çok değişkense Hessian LLE ya da LTSA daha kararlıdır.

**Yöntem çok yavaş.** Isomap, kernel PCA ve tam t-SNE $n^2$ ile ölçeklenir. Önce PCA ile boyutu 50 civarına indir, t-SNE için Barnes-Hut ya da FIt-SNE (openTSNE) kullan, büyük veride UMAP'i tercih et, Isomap için landmark sürümünü kullan.

**Yeni gelen verinin haritadaki yerini bulmak gerekiyor.** t-SNE bir dönüşüm öğrenmez. UMAP'in `transform` yöntemini, kernel PCA'yı ya da parametrik bir yöntemi (parametric UMAP, autoencoder) kullan. Manifold çıktısını bir modelin girdisi yapacaksan dönüşümü yalnızca eğitim verisinde öğren; aksi halde [veri sızıntısı](#leakage) olur.

**Ölçeklenmemiş özellikler haritayı belirliyor.** Bütün yöntemler uzaklığa dayanır; büyük sayılı bir özellik komşulukları tek başına belirler. Özellikleri standartlaştır ya da veriye uygun bir uzaklık (metin için kosinüs, kategorik veri için Gower) seç.

**Kısaca:** parametreleri ve tohumu değiştirerek sonucun kararlılığını sına, komşuluk graph'ını kontrol et, büyüklük ve uzaklık sorularını orijinal uzayda cevapla ve yeni noktalar gerekiyorsa dönüşüm öğrenen bir yöntem seç.

## Kendini sına

<details><summary>1. Çevresi 6 km olan bir halka yol üzerinde karşılıklı iki durak var. Öklid ve geodesic uzaklık nedir? Isomap bu iki durağın uzaklığını hangisine yakın bulur?</summary>

Öklid uzaklığı çaptır: $6/\pi \approx 1{,}91$ km. Geodesic uzaklık çevrenin yarısı, 3 km'dir. Komşuluk graph'ı halka boyunca doğru kurulmuşsa Isomap 3 km'ye yakın bulur; ama halka tek boyuta açılamayacağı için iki boyutlu bir gömme gerekir.
</details>

<details><summary>2. Kernel PCA'da bileşenlerin neden veri noktalarının özellik uzayındaki karşılıklarının doğrusal birleşimi olduğunu açıkla.</summary>

$Cv = \lambda v$ ve $C = \frac{1}{n}\sum_i \phi(x_i)\phi(x_i)^{\top}$ olduğu için $v = \frac{1}{n\lambda}\sum_i \phi(x_i)\,(\phi(x_i)^{\top}v)$ yazılabilir. Sağ taraf $\phi(x_i)$'lerin katsayılı toplamıdır; katsayılar $\alpha_i = \phi(x_i)^{\top}v/(n\lambda)$'dır. Bu sayede problem yalnızca iç çarpımlarla, yani çekirdek matrisiyle yazılabilir.
</details>

<details><summary>3. LLE'de bir noktanın komşuları 3 ve 7 konumunda, kendisi 4 konumunda (tek boyut). Ağırlıklar nedir?</summary>

$w_1 + w_2 = 1$ ve $3w_1 + 7w_2 = 4$. İlkinden $w_1 = 1 - w_2$, ikinciye konunca $3 + 4w_2 = 4$, yani $w_2 = 0{,}25$ ve $w_1 = 0{,}75$.
</details>

<details><summary>4. Laplacian eigenmaps'te $\tfrac{1}{2}\sum_{ij} w_{ij}(y_i - y_j)^2$ ifadesi kısıtsız bırakılırsa en küçük değeri nedir ve neden işe yaramaz?</summary>

Bütün $y_i$'ler aynı değere ya da sıfıra konursa ifade 0 olur. Bu çözüm bütün noktaları tek bir yere yığar. $y^{\top}Dy = 1$ kısıtı ölçeği, $y^{\top}D\mathbf{1} = 0$ kısıtı da sabit çözümü dışlar; bu yüzden ilk anlamlı koordinat sıfır olmayan en küçük özdeğerin özvektörüdür.
</details>

<details><summary>5. Bir noktanın komşuluk olasılıkları 0,5; 0,25; 0,25 ise perplexity nedir?</summary>

Entropi $-(0{,}5\log_2 0{,}5 + 2 \times 0{,}25\log_2 0{,}25) = 0{,}5 + 1 = 1{,}5$ bit; perplexity $2^{1{,}5} \approx 2{,}83$'tür. Nokta etkin olarak yaklaşık üç komşu görür.
</details>

<details><summary>6. t-SNE haritasında A kümesi B kümesinden iki kat büyük görünüyor. Bu, A'nın orijinal uzayda daha geniş olduğu anlamına gelir mi?</summary>

Hayır. Her nokta için $\sigma_i$ perplexity'ye göre ayrı seçildiği için t-SNE yoğun ve seyrek kümeleri benzer büyüklüğe getirir; yukarıdaki deneyde beş kat geniş bir küme haritada aynı büyüklükte çıktı. Küme genişliğini orijinal uzayda küme içi varyansla ölç.
</details>

<details><summary>7. UMAP'te bir noktanın üç komşusuna uzaklıkları 2, 3 ve 5'tir. $\sigma = 1$ alınırsa ağırlıklar nedir ve toplam hedefe ($\log_2 3 \approx 1{,}585$) göre büyük mü küçük mü kalır? $\sigma$ hangi yöne ayarlanmalıdır?</summary>

$\rho = 2$'dir. Ağırlıklar $e^{0} = 1$, $e^{-1} \approx 0{,}368$ ve $e^{-3} \approx 0{,}050$'dir; toplam 1,418 hedefin altında kalır. Ağırlıkları büyütmek için $\sigma$ artırılmalıdır; ikili arama $\sigma \approx 1{,}35$ bulur ve ağırlıklar 1; 0,48 ve 0,11 olur.
</details>

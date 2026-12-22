## Bu konu neden var?

**Boyut indirgeme (dimensionality reduction)**, çok sayıda özellikle tanımlanan veriyi, içerdiği bilginin büyük bölümünü koruyarak daha az sayıda yeni özellikle ifade etme işidir. İki yolu vardır. **Özellik seçme (feature selection)** mevcut özelliklerden bir kısmını tutar, gerisini atar. **Özellik çıkarma (feature extraction)** ise mevcut özelliklerin birleşimi olan yeni özellikler üretir. Bu sayfadaki yöntemlerin hepsi özellik çıkarma yöntemleridir.

**Temel bileşenler analizi (Principal Component Analysis, PCA)**, veriyi en çok değiştiği (en büyük varyansa sahip) yönlere göre döndüren ve az değişen yönleri atarak boyutu indiren doğrusal bir boyut indirgeme yöntemidir. Bulduğu yeni eksenlere **temel bileşen (principal component)** denir. Bileşenler birbirine diktir, birbirleriyle ilişkisizdir ve taşıdıkları varyansa göre sıralanır: birinci bileşen en çok, ikinci bileşen kalan en çok varyansı taşır.

Boyut indirgemenin birkaç amacı vardır. Birincisi görselleştirmedir: onlarca özellikli bir veriyi iki boyuta indirip noktaların nasıl kümelendiğini görmek. İkincisi modellemedir: birbiriyle güçlü ilişkili çok sayıda özellik, [regresyonda çoklu doğrusallığa](#model-secimi) ve aşırı öğrenmeye yol açar; az sayıda ilişkisiz bileşen bu sorunu azaltır. Üçüncüsü sıkıştırma ve gürültü azaltmadır: küçük varyanslı yönler çoğu zaman gürültüdür ve atılmaları veriyi temizler. Bir bankada müşterinin onlarca harcama kategorisini birkaç "harcama profili" bileşenine indirmek, bir anket sorularını birkaç gizli tutuma indirmek ya da bir görüntüyü az sayıda temel desenle ifade etmek bu amaçların örnekleridir.

Bu sayfa PCA'yla başlar ve aynı aileden altı yöntemle devam eder: PCA'nın olasılık modeli olarak görülebilen **faktör analizi**, birbirinden bağımsız kaynakları ayıran **ICA**, yalnızca uzaklıklardan koordinat üreten **MDS**, negatif olmayan parçalara ayıran **NMF**, bir hedef değişkeni tahmin etmek için boyut indiren **PCR ve PLS** ve hesap yükünü rastgelelikle azaltan **rastgele izdüşüm**. Doğrusal olmayan yöntemler (kernel PCA, Isomap, t-SNE, UMAP) [manifold learning](#manifold) sayfasındadır.

**Kısaca:** boyut indirgeme veriyi daha az sayıda yeni özellikle ifade eder; PCA bunu verinin en çok değiştiği dik yönleri bularak yapar ve bu ailenin temelidir.

## Önce iki kavram: özvektör ve özdeğer

PCA'nın matematiği tek bir matris kavramına dayanır. Bir kare matris $A$ ile çarpılınca **yönü değişmeyen**, yalnızca uzayıp kısalan vektöre **özvektör (eigenvector)**, bu uzama oranına da **özdeğer (eigenvalue)** denir:

$$A\,v = \lambda\,v$$

**Terimler:**
- $A$: kare bir matris; PCA'da verinin kovaryans matrisidir.
- $v$: özvektör; $A$ ile çarpıldığında yalnızca boyu değişen, yönü aynı kalan vektör.
- $\lambda$: özdeğer; $v$'nin ne kadar uzadığını (ya da kısaldığını) gösteren sayı.

Örneğin $\begin{bmatrix}2&3\\2&1\end{bmatrix}\begin{bmatrix}3\\2\end{bmatrix} = \begin{bmatrix}12\\8\end{bmatrix} = 4\begin{bmatrix}3\\2\end{bmatrix}$ olduğu için $(3, 2)$ bu matrisin özvektörü, 4 de özdeğeridir. PCA'da $A$ kovaryans matrisi olduğunda özvektörler verinin yayıldığı ana yönleri, özdeğerler de o yönlerdeki varyansı verir. Konunun ayrıntısı [özdeğer ve SVD](#matris-ayristirma) sayfasındadır.

**Kısaca:** özvektör bir matrisin yönünü değiştirmediği vektör, özdeğer o yöndeki uzama oranıdır; kovaryans matrisinde bunlar verinin ana yönleri ve o yönlerdeki varyanstır.

## PCA'nın türetilmesi: neden özvektörler?

PCA'yı iki farklı sorudan yola çıkarak türetmek mümkündür ve iki soru da aynı cevaba çıkar. Bu, PCA'nın neden bu kadar temel bir yöntem olduğunu açıklar.

### 1. En büyük varyans

Merkezlenmiş veri $X$ ($n \times d$, her sütunun ortalaması 0) ve kovaryans matrisi $\Sigma = \frac{1}{n-1}X^{\top}X$ olsun. Birim uzunlukta bir yön $w$ seçip her noktayı bu yöne izdüşürürsek, izdüşümlerin ($z = Xw$) varyansı şudur:

$$\operatorname{Var}(z) = \frac{1}{n-1}\,w^{\top}X^{\top}X\,w = w^{\top}\Sigma\,w$$

**Terimler:**
- $w$: izdüşüm yapılan yön; $\|w\| = 1$ olacak şekilde seçilir, aksi halde $w$'yu büyüterek varyans sonsuza çıkarılabilirdi.
- $z = Xw$: her noktanın bu yön üzerindeki koordinatı (bileşen skoru).
- $w^{\top}\Sigma\,w$: bu skorların varyansı.

Birinci bileşen, bu varyansı $\|w\| = 1$ kısıtı altında en büyük yapan yöndür. [Lagrange çarpanıyla](#kisitli-opt) $w^{\top}\Sigma w - \lambda(w^{\top}w - 1)$ ifadesinin $w$'ya göre türevini sıfıra eşitlersek $2\Sigma w - 2\lambda w = 0$, yani $\Sigma w = \lambda w$ bulunur. Demek ki en iyi yön kovaryans matrisinin bir özvektörüdür. Bu durumda varyans $w^{\top}\Sigma w = \lambda\,w^{\top}w = \lambda$ olur; yani o yöndeki varyans özdeğerin kendisidir. Varyansı en büyük yapmak için en büyük özdeğere ait özvektör seçilir. İkinci bileşen, birinciye dik olma kısıtı eklenerek aynı yolla bulunur ve ikinci en büyük özdeğerin özvektörü çıkar.

### 2. En küçük yeniden kurma hatası

İkinci soru şudur: veriyi tek bir doğruya izdüşürüp o doğrudan geri kurmak istesek, hangi doğru noktaları en az bozar? Bir $x_i$ noktasının $w$ yönündeki izdüşümü $(w^{\top}x_i)\,w$'dur ve yeniden kurma hatası $\|x_i - (w^{\top}x_i)w\|^2$'dir. Pisagor teoremi, merkezlenmiş her nokta için şunu söyler:

$$\|x_i\|^2 = \underbrace{(w^{\top}x_i)^2}_{\text{izdüşümün karesi}} + \underbrace{\|x_i - (w^{\top}x_i)w\|^2}_{\text{yeniden kurma hatası}}$$

Sol taraf $w$'ya bağlı değildir. Bu yüzden bütün noktalar üzerinden topladığımızda, izdüşümlerin kareler toplamını (yani varyansı) en büyük yapan yön, hataların kareler toplamını en küçük yapan yönle aynıdır. Simülasyondaki iki eğri bu eşitliği gösterir: her açıda ikisinin toplamı sabittir.

### 3. SVD ile bağlantı ve Eckart-Young teoremi

Pratikte PCA çoğu zaman kovaryans matrisi hesaplanmadan, merkezlenmiş verinin **tekil değer ayrışımıyla (SVD)** yapılır: $X = U D V^{\top}$. $V$'nin sütunları temel bileşen yönleridir, $UD$ bileşen skorlarını verir ve $k$. bileşenin varyansı $d_k^2/(n-1)$'dir. Bu yol sayısal olarak daha kararlıdır; scikit-learn de PCA'yı böyle hesaplar.

**Eckart-Young teoremi**, ilk $k$ bileşenle yapılan yeniden kurmanın, $X$'e en yakın (kareler toplamı anlamında) $k$ ranklı matris olduğunu söyler. Hiçbir başka $k$ boyutlu doğrusal izdüşüm daha küçük hata veremez. Bu en küçük hatanın değeri de atılan özdeğerlerin toplamıdır; aşağıdaki Python deneyinde bu eşitliği sayısal olarak doğruluyoruz.

**Kısaca:** varyansı en büyük yapan yön Lagrange koşulundan kovaryans matrisinin özvektörü çıkar ve o yöndeki varyans özdeğerdir. Pisagor teoremi nedeniyle aynı yön yeniden kurma hatasını en küçük yapar. Eckart-Young teoremi, ilk $k$ bileşenin bütün $k$ boyutlu doğrusal izdüşümler arasında en iyisi olduğunu garanti eder.

## Adım adım PCA ve çözümlü örnek

PCA dört adımda uygulanır:

1. Veriyi merkezle (her sütundan ortalamasını çıkar). Özelliklerin ölçekleri farklıysa standartlaştır; bu, kovaryans matrisi yerine korelasyon matrisi kullanmaya eşdeğerdir.
2. Kovaryans matrisini hesapla.
3. Özdeğer ve özvektörleri bul: $\Sigma v = \lambda v$.
4. En büyük $k$ özdeğerin özvektörlerini $V_k$ matrisinin sütunları yap ve veriyi bu matrisle çarp: $Z = X V_k$.

**Çözümlü örnek.** Beş şubenin iki ölçümü var: $x$ = 12, 45, 65, 32, 78 (ortalama 46,4) ve $y$ = 10, 41, 62, 32, 81 (ortalama 45,2). Merkezlenmiş verinin kovaryans matrisi:

$$\Sigma = \begin{bmatrix}684{,}3&712{,}65\\712{,}65&748{,}7\end{bmatrix}$$

Özdeğerler $\det(\Sigma - \lambda I) = 0$ denkleminden bulunur. 2×2 bir matriste bu denklem $\lambda^2 - (\text{iz})\,\lambda + \det = 0$ biçimindedir. İz (köşegen toplamı) $684{,}3 + 748{,}7 = 1433$, determinant $684{,}3 \times 748{,}7 - 712{,}65^2 = 4465{,}4$'tür. Denklemin kökleri $\lambda_1 = 1429{,}9$ ve $\lambda_2 = 3{,}1$'dir. Birinci özdeğerin özvektörü yaklaşık $(0{,}691;\ 0{,}723)$'tür: iki özelliği neredeyse eşit ağırlıkla toplayan bir yön.

Birinci bileşen varyansın $1429{,}9 / 1433 = \%99{,}8$'ini açıklar. Şubelerin bu bileşendeki skorları $-49{,}2$; $-4{,}0$; $25{,}0$; $-19{,}5$ ve $47{,}7$, ikinci bileşendeki skorları ise yalnızca $-1{,}9$ ile $1{,}9$ arasındadır. İki sütun yerine tek bir sütun bilgiyi neredeyse kayıpsız taşır.

**Kısaca:** merkezle, kovaryans matrisini kur, özdeğer ve özvektörleri bul ve veriyi en büyük özdeğerlerin özvektörleriyle çarp. Bu örnekte tek bileşen varyansın %99,8'ini taşıdı.

## Kaç bileşen tutulmalı?

Bileşen sayısı için yaygın kurallar şunlardır:

- **Açıklanan toplam varyans:** bileşenlerin açıkladığı varyans oranı $\lambda_k / \sum_j \lambda_j$'dir. Birikimli oran %90–95'e ulaşana kadar bileşen eklenir.
- **Scree grafiği:** özdeğerler büyükten küçüğe çizilir ve [K-Means'teki dirsek](#kume-kalitesi) gibi eğrinin düzleştiği nokta aranır.
- **Kaiser kuralı:** standartlaştırılmış veride (korelasyon matrisinde) özdeğeri 1'den büyük olan bileşenler tutulur; 1'den küçük bir bileşen tek bir özgün özellikten daha az varyans taşır. Bu kural çoğu zaman fazla bileşen tutar ve çok eleştirilmiştir.
- **Paralel analiz:** aynı boyutta rastgele veriden elde edilen özdeğerlerle karşılaştırılır; gerçek özdeğeri rastgele veridekinden büyük olan bileşenler tutulur. Kaiser kuralından daha güvenilirdir.
- **Amaca göre:** PCA bir modelin girdisi olacaksa bileşen sayısı, modelin [çapraz doğrulama](#capraz-dogrulama) başarısına göre seçilebilir.

**Ölçekleme kritik bir karardır.** Kovaryans matrisiyle yapılan PCA birimlere duyarlıdır: TL cinsinden gelir ile yıl cinsinden yaş birlikte kullanılırsa birinci bileşen neredeyse tamamen gelire dönüşür, çünkü sayısı büyük olan özellik "daha çok değişiyor" görünür. Özellikler farklı birimlerdeyse standartlaştırmak, yani korelasyon matrisiyle çalışmak gerekir. Aynı birimdeki özelliklerde (örneğin bir görüntünün pikselleri) ham kovaryans daha anlamlı olabilir.

**Kısaca:** bileşen sayısını birikimli açıklanan varyans, scree grafiği ya da paralel analizle seç; farklı birimli özelliklerde PCA'dan önce standartlaştır.

## Varsayımlar, sınırlamalar ve çözümleri

| Sınırlama | Neden? | Nasıl çözülür? |
|---|---|---|
| Yalnızca doğrusal yapıyı yakalar | Bileşenler özelliklerin doğrusal birleşimleridir | [Kernel PCA, Isomap, UMAP](#manifold) gibi doğrusal olmayan yöntemler |
| Ölçeğe duyarlıdır | Varyans birime bağlıdır | Standartlaştırma ya da alan bilgisiyle ölçekleme |
| Aykırı değerlere duyarlıdır | Varyans kareli sapmalara dayanır; tek bir uç nokta bir bileşeni kendine çekebilir | Robust PCA, önce [aykırı değer temizliği](#aykiri-deger) |
| Bileşenleri yorumlamak zordur | Her bileşen bütün özelliklerin karışımıdır | Sparse PCA (az sayıda sıfır olmayan yük), faktör analizi ve döndürme |
| Yüksek varyans "önemli" demek değildir | PCA hedef değişkene bakmaz; tahmin için gereken yön küçük varyanslı olabilir | PLS |
| İlişkisizlik bağımsızlık değildir | PCA yalnızca ikinci momentleri (kovaryansı) kullanır | ICA |

**Kısaca:** PCA doğrusal, ölçeğe ve aykırı değerlere duyarlı, hedeften habersiz bir yöntemdir; her sınırlamanın aşağıdaki yöntemlerden birinde bir çözümü vardır.

## Faktör analizi: gözlenen değişkenlerin arkasındaki gizli nedenler

**Faktör analizi (factor analysis)**, gözlenen değişkenler arasındaki korelasyonları, sayıca daha az ve doğrudan gözlenemeyen **gizli faktörlerin** etkisiyle açıklayan bir olasılık modelidir. Örneğin altı farklı sınavın puanları arasındaki korelasyonlar, "sayısal yetenek" ve "sözel yetenek" adlı iki gizli faktörle açıklanabilir.

$$x = \mu + \Lambda f + \varepsilon, \qquad \operatorname{Cov}(x) = \Lambda\Lambda^{\top} + \Psi$$

**Terimler:**
- $x$: gözlenen $d$ değişkenli vektör (bir öğrencinin altı sınav puanı).
- $f$: $q$ tane gizli faktör ($q < d$); ortalaması 0, varyansı 1 ve birbirinden bağımsız kabul edilir.
- $\Lambda$: $d \times q$ **yük (loading)** matrisi; her değişkenin her faktöre ne kadar bağlı olduğu.
- $\varepsilon$: her değişkenin kendine özgü gürültüsü; ortalaması 0, kovaryansı köşegen $\Psi$ olan bir vektör.
- $\Psi$: **özgün varyanslar (uniqueness)**; her değişkenin faktörlerle açıklanamayan kendi varyansı.

İkinci eşitlik modelin özüdür: değişkenler arasındaki bütün kovaryans yalnızca ortak faktörlerden ($\Lambda\Lambda^{\top}$) gelir, çünkü gürültüler birbirinden bağımsızdır. Her değişkenin varyansı, faktörlerin açıkladığı **ortak varyans (communality)** ile özgün varyansın toplamıdır.

**El hesabı.** Tek faktörlü bir modelde matematik sınavının yükü 0,8, fizik sınavının yükü 0,6 olsun (değişkenler standartlaştırılmış). Model iki sınavın korelasyonunu $0{,}8 \times 0{,}6 = 0{,}48$ olarak öngörür. Matematiğin ortak varyansı $0{,}8^2 = 0{,}64$, özgün varyansı $1 - 0{,}64 = 0{,}36$; fiziğin ortak varyansı 0,36, özgün varyansı 0,64'tür.

**PCA ile farkı.** PCA bütün varyansı açıklamaya çalışır ve gürültüyü ayrı modellemez. Faktör analizi yalnızca değişkenler arasında **ortak** olan varyansı açıklar ve her değişkenin özgün gürültüsünü ayrı tahmin eder. Bu yüzden gürültüsü yüksek bir değişken PCA'da bir bileşeni kendine çekebilirken faktör analizinde özgün varyansa atılır. **Olasılıksal PCA (probabilistic PCA)**, faktör analizinin bütün özgün varyansların eşit olduğu ($\Psi = \sigma^2 I$) özel durumudur ve $\sigma^2 \to 0$ limitinde sıradan PCA'ya dönüşür (Tipping ve Bishop, 1999).

**Döndürme.** Faktör modeli tek değildir: $\Lambda$ herhangi bir dik matrisle döndürülürse $\Lambda\Lambda^{\top}$ değişmez. Bu belirsizlik yorumu kolaylaştırmak için kullanılır: **varimax** döndürmesi her faktörde yükleri ya büyük ya sıfıra yakın olacak şekilde döndürür, böylece her değişken mümkünse tek bir faktörle ilişkilendirilir.

**Kısaca:** faktör analizi değişkenler arasındaki korelasyonları az sayıda gizli faktörle açıklar ve her değişkenin özgün gürültüsünü ayrı modeller; PCA ise bütün varyansı açıklar. Döndürme, faktörleri yorumlanabilir hale getirir.

## ICA: karışmış kaynakları ayırmak

**Bağımsız bileşenler analizi (Independent Component Analysis, ICA)**, gözlenen sinyalleri, istatistiksel olarak birbirinden **bağımsız** ve normal dağılmayan kaynak sinyallerin doğrusal bir karışımı olarak modelleyip bu kaynakları geri bulan bir yöntemdir. Klasik örneği "kokteyl partisi problemidir": bir odadaki iki mikrofon, iki kişinin sesinin farklı oranlardaki karışımını kaydeder; ICA iki kişinin sesini ayrı ayrı geri kazanır.

$$x = A\,s, \qquad \hat{s} = W x$$

**Terimler:**
- $s$: bağımsız kaynaklar (iki konuşmacının sesi).
- $A$: bilinmeyen karıştırma matrisi (her mikrofonun her sesi hangi oranda aldığı).
- $x$: gözlenen karışımlar (mikrofon kayıtları).
- $W$: ICA'nın bulmaya çalıştığı ayırma matrisi; ideal olarak $A^{-1}$'e karşılık gelir.

**Neden PCA bunu yapamaz?** PCA bileşenleri yalnızca **ilişkisiz** yapar, yani kovaryanslarını sıfırlar. İlişkisizlik bağımsızlıktan zayıftır. Veriyi beyazlattıktan (bütün yönlerde varyansı 1 yaptıktan) sonra her döndürme de ilişkisiz bileşenler verir; PCA bu sonsuz sayıdaki döndürme arasından doğru olanı seçemez. ICA, ikinci momentlerin ötesine, dağılımın şekline bakarak doğru döndürmeyi bulur.

**Neden normal dağılmama gerekir?** Merkezi limit teoremi, bağımsız değişkenlerin toplamının, toplanan değişkenlerin her birinden daha normal dağılıma benzediğini söyler. Demek ki karışımlar kaynaklardan "daha normaldir". ICA bunu tersine çevirir: $W$'nun satırlarını, $Wx$'in dağılımını **normal dağılımdan olabildiğince uzak** yapacak şekilde arar; en normal olmayan yönler kaynakların kendisidir. Normalden uzaklığın bir ölçüsü fazlalık basıklıktır (excess kurtosis); normal dağılımda 0, bir sinüs dalgasında yaklaşık $-1{,}5$, bir kare dalgada $-2$'dir. İkisinin toplamının basıklığı yaklaşık $-1{,}0$'a, yani sıfıra doğru yaklaşır. **FastICA** algoritması (Hyvärinen, 1999) basıklık yerine daha sağlam bir ölçü olan negentropi yaklaşımını kullanır. Bu mantığın doğal sonucu olarak, kaynaklardan en fazla biri normal dağılabilir; iki normal kaynağın karışımı ayrılamaz.

ICA'nın iki belirsizliği vardır: kaynakların sırası ve ölçeği (işareti dahil) belirlenemez. Pratikte veri önce PCA ile merkezlenip beyazlatılır, sonra ICA bu beyazlatılmış veride uygun döndürmeyi arar.

**Kısaca:** ICA, karışımları bağımsız ve normal dağılmayan kaynaklara ayırır; merkezi limit teoremi karışımları daha normal yaptığı için en normal olmayan yönleri arar. PCA yalnızca ilişkisizlik sağladığı için bu döndürmeyi bulamaz.

## MDS: yalnızca uzaklıklardan harita çizmek

**Çok boyutlu ölçekleme (Multidimensional Scaling, MDS)**, yalnızca nesneler arasındaki uzaklıklar (ya da benzemezlikler) verildiğinde, bu uzaklıkları olabildiğince koruyan düşük boyutlu koordinatlar bulan bir yöntemdir. Şehirler arası kara yolu mesafeleri tablosundan bir Türkiye haritası çizmek ya da müşterilerin ürünler arasındaki benzerlik puanlarından bir "algı haritası" çıkarmak tipik kullanımlarıdır.

**Klasik (metrik) MDS** kapalı formda çözülür. Uzaklıkların karelerinden oluşan matris $D^{(2)}$ ise, **çift merkezleme** ile noktaların iç çarpım (Gram) matrisi elde edilir:

$$B = -\tfrac{1}{2}\,J\,D^{(2)}\,J, \qquad J = I - \tfrac{1}{n}\mathbf{1}\mathbf{1}^{\top}$$

**Terimler:**
- $D^{(2)}$: $d_{ij}^2$ değerlerinden oluşan matris.
- $J$: merkezleme matrisi; bir matrisi iki yandan $J$ ile çarpmak satır ve sütun ortalamalarını çıkarmak demektir.
- $B$: merkezlenmiş koordinatların iç çarpım matrisi; uzaklıklar gerçekten Öklid ise $B = XX^{\top}$'dir.

**Neden doğru?** $d_{ij}^2 = \|x_i\|^2 + \|x_j\|^2 - 2x_i^{\top}x_j$'dir. Çift merkezleme, merkezlenmiş koordinatlarda yalnızca $i$'ye ya da yalnızca $j$'ye bağlı olan ilk iki terimi yok eder ve geriye $-2x_i^{\top}x_j$ kalır; $-\tfrac{1}{2}$ ile çarpmak iç çarpımı verir. Sonra $B$'nin en büyük $k$ özdeğeri ve özvektörleriyle koordinatlar $Y = V_k \Lambda_k^{1/2}$ olarak bulunur. Uzaklıklar Öklid olduğunda klasik MDS'in sonucu PCA skorlarıyla aynıdır (yalnızca döndürme ya da yansıma farkı olabilir).

**El hesabı.** Bir doğru üzerinde 0, 3 ve 5 noktalarında duran üç durak olsun; yalnızca aralarındaki uzaklıkları (3, 5 ve 2) biliyoruz. Kare uzaklık matrisi çift merkezlenince

$$B = \begin{bmatrix}7{,}11&-0{,}89&-6{,}22\\-0{,}89&0{,}11&0{,}78\\-6{,}22&0{,}78&5{,}44\end{bmatrix}$$

bulunur. Tek sıfırdan farklı özdeğer 12,67'dir ve koordinatlar $2{,}67$; $-0{,}33$; $-2{,}33$ çıkar. Bunlar, ortalaması 2,67 olan orijinal konumların merkezlenmiş ve yansıtılmış halidir: aralarındaki uzaklıklar tam olarak 3, 5 ve 2'dir. MDS, koordinatları uzaklıklardan doğru biçimde (bir yansıma farkıyla) geri kurdu.

**Metrik olmayan MDS**, uzaklıkların kendisini değil yalnızca sıralamasını korumaya çalışır ve "stres" adı verilen bir uyumsuzluk ölçüsünü yinelemeli olarak küçültür. Anket gibi yalnızca "daha benzer, daha az benzer" bilgisinin güvenilir olduğu verilerde kullanılır.

**Kısaca:** klasik MDS, kare uzaklık matrisini çift merkezleyerek iç çarpım matrisine çevirir ve onun özvektörlerinden koordinat üretir; uzaklıklar Öklid ise sonuç PCA ile aynıdır.

## NMF: negatif olmayan parçalar

**Negatif olmayan matris ayrıştırma (Non-negative Matrix Factorization, NMF)**, negatif değer içermeyen bir veri matrisini, yine negatif olmayan iki küçük matrisin çarpımı olarak yaklaşık ifade eden bir yöntemdir:

$$X \approx W H, \qquad \min_{W \ge 0,\ H \ge 0}\ \|X - WH\|_F^2$$

**Terimler:**
- $X$: $n \times d$ negatif olmayan veri (müşteri × kategori harcamaları, belge × kelime sayıları, görüntü pikselleri).
- $H$: $q \times d$ matris; her satırı bir "parça" ya da "profil" (örneğin bir alışveriş profili).
- $W$: $n \times q$ matris; her örneğin bu profillerden ne kadar içerdiği.
- $\|\cdot\|_F^2$: Frobenius normunun karesi; bütün hücrelerdeki farkların kareler toplamı.

PCA'da bileşenler hem pozitif hem negatif yükler alabilir ve bir örnek, bileşenlerin toplanıp çıkarılmasıyla elde edilir. NMF'de ise her şey negatif olmadığı için örnekler yalnızca parçaların **toplanmasıyla** oluşur. Bu kısıt, yorumlanabilir "parçalar" üretir: yüz görüntülerinde göz, burun, ağız gibi parçalar; metinlerde konular; harcama verisinde "market ağırlıklı" ya da "elektronik ağırlıklı" profiller (Lee ve Seung, 1999).

Lee ve Seung'un çarpımsal güncelleme kuralları, negatifliği hiç bozmadan hatayı azaltır:

$$H \leftarrow H \odot \frac{W^{\top}X}{W^{\top}WH}, \qquad W \leftarrow W \odot \frac{XH^{\top}}{WHH^{\top}}$$

**Terimler:**
- $\odot$: hücre hücre çarpım; bölmeler de hücre hücredir.
- Kesirler: gradyanın pozitif ve negatif parçalarının oranı. Model veriyi az tahmin ediyorsa oran 1'den büyük olur ve değer artar, fazla tahmin ediyorsa azalır.

NMF'nin çözümü tek değildir ve başlangıca bağlıdır; bileşenler PCA'daki gibi varyansa göre sıralanmaz.

**Kısaca:** NMF negatif olmayan veriyi negatif olmayan parçaların toplamı olarak ifade eder; bu kısıt yorumlanabilir profiller ya da konular üretir.

## Sparse PCA: az sayıda özellikle tanımlanan bileşenler

**Sparse PCA**, temel bileşenlerin yüklerinin çoğunu tam olarak sıfıra indirerek her bileşeni yalnızca birkaç özellikle tanımlayan bir PCA türüdür. Sıradan PCA'da her bileşen bütün özelliklerin karışımıdır; 13 özellikli bir veride birinci bileşenin 13 yükünün hepsi sıfırdan farklıdır ve "bu bileşen nedir?" sorusuna net bir cevap vermek zordur. Sparse PCA, biraz varyans kaybı pahasına "bu bileşen yalnızca fenol ölçümlerinden oluşuyor" gibi açık bir yorum sağlar.

Fikir, [Lasso regresyonundaki](#regularization) L1 cezasının aynısıdır. scikit-learn'ün kullandığı formülasyon veriyi skorlar ve seyrek bileşenlerin çarpımıyla yaklaşık ifade eder ve bileşenlerin mutlak değerlerinin toplamını cezalandırır:

$$\min_{U,\,V}\ \tfrac{1}{2}\,\|X - U V\|_F^2 + \alpha\,\|V\|_1 \quad \text{koşul: } \|U_k\|_2 = 1$$

**Terimler:**
- $X$: merkezlenmiş (genellikle standartlaştırılmış) veri.
- $V$: bileşenler; her satırı bir bileşenin yükleridir ve L1 cezası nedeniyle çoğu sıfırdır.
- $U$: örneklerin bileşen skorları; sütunları birim uzunluğa sabitlenir.
- $\|V\|_1$: bütün yüklerin mutlak değerlerinin toplamı. L1 cezası, Lasso'da olduğu gibi küçük katsayıları tam sıfıra iter.
- $\alpha$: seyrekliği ayarlayan parametre; büyüdükçe daha çok yük sıfır olur.

L1 cezasının tam sıfır üretmesinin nedeni, mutlak değer fonksiyonunun sıfırda köşeli olmasıdır: küçük bir yükü sıfırdan biraz uzaklaştırmanın ceza maliyeti, yeniden kurma hatasındaki kazançtan büyükse en iyi çözüm tam sıfırda kalır. L2 cezası (karesel) sıfırda düzgün olduğu için yükleri yalnızca küçültür, sıfırlamaz. Zou, Hastie ve Tibshirani'nin (2006) yaklaşımı aynı fikri PCA'yı bir regresyon problemi olarak yazıp elastic net cezası ekleyerek uygular.

Bunun bedeli iki şeydir. Birincisi, aynı sayıda bileşen daha az varyans açıklar, çünkü bileşenler artık en iyi yönler değildir. İkincisi, sparse bileşenler genellikle birbirine tam dik ve ilişkisiz değildir.

Aşağıdaki kod standartlaştırılmış şarap verisinde iki bileşenli PCA ile farklı $\alpha$ değerlerindeki sparse PCA'yı karşılaştırır.

```python
import numpy as np, pandas as pd
from sklearn.datasets import load_wine
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA, SparsePCA

w = load_wine(as_frame=True); Z = StandardScaler().fit_transform(w.data)
pca = PCA(2).fit(Z)
for alfa in [0, 1, 3, 8]:
    Y = pca.components_ if alfa == 0 else SparsePCA(2, alpha=alfa, random_state=0).fit(Z).components_
    sifir_olmayan = (np.abs(Y) > 1e-6).sum(1)
    # bileşenlerin açıkladığı varyans: veriyi bileşenlerin gerdiği alana izdüşürüp kalan varyansa bakarak
    Q, _ = np.linalg.qr(Y.T); acik = np.sum((Z @ Q) ** 2) / np.sum(Z ** 2)
    print(f"alpha={alfa}: sıfır olmayan yük sayısı {sifir_olmayan} (13 özellikten) | iki bileşenin açıkladığı varyans %{100*acik:.1f}")
Y = SparsePCA(2, alpha=8, random_state=0).fit(Z).components_
print(pd.DataFrame(Y.T, index=w.data.columns, columns=["SPC1", "SPC2"]).round(2).loc[lambda d: (d != 0).any(axis=1)].to_string())
```

Çıktı:

```
alpha=0: sıfır olmayan yük sayısı [13 13] (13 özellikten) | iki bileşenin açıkladığı varyans %55.4
alpha=1: sıfır olmayan yük sayısı [12  9] (13 özellikten) | iki bileşenin açıkladığı varyans %55.2
alpha=3: sıfır olmayan yük sayısı [10  5] (13 özellikten) | iki bileşenin açıkladığı varyans %52.1
alpha=8: sıfır olmayan yük sayısı [4 2] (13 özellikten) | iki bileşenin açıkladığı varyans %34.1
                              SPC1  SPC2
alcohol                       0.00  0.70
total_phenols                 0.58  0.00
flavanoids                    0.64  0.00
proanthocyanins               0.20  0.00
color_intensity               0.00  0.71
od280/od315_of_diluted_wines  0.48  0.00
```

$\alpha = 3$'te iki bileşen varyansın %52,1'ini açıklarken (PCA'da %55,4) ikinci bileşen 13 yerine 5 özellikle tanımlanıyor. $\alpha = 8$'de seyreklik çok artıyor: birinci bileşen yalnızca dört fenol ve şarap rengi ölçümünden (toplam fenoller, flavanoidler, proantosiyaninler ve OD280/OD315), ikincisi yalnızca alkol ve renk yoğunluğundan oluşuyor. Bu bileşenler "fenol ekseni" ve "alkol-renk ekseni" olarak doğrudan adlandırılabilir, ama açıklanan varyans %34,1'e düşüyor. $\alpha$, yorumlanabilirlik ile açıklanan varyans arasındaki dengeyi ayarlar ve çoğu zaman bu dengeye bakılarak seçilir.

**Kısaca:** sparse PCA, yüklere L1 cezası koyarak her bileşeni az sayıda özellikle tanımlar; yorumlanabilirlik kazanılır, açıklanan varyansın bir kısmı ve bileşenlerin tam dikliği kaybedilir.

## PCR ve PLS: tahmin için boyut indirgeme

**Temel bileşenler regresyonu (Principal Component Regression, PCR)**, özellikler yerine onların ilk birkaç temel bileşenini girdi olarak kullanan doğrusal regresyondur. Çoklu doğrusallığı ortadan kaldırır, çünkü bileşenler birbiriyle ilişkisizdir. Ancak bileşenler yalnızca $X$'e bakılarak seçilir; hedef değişken $y$, varyansı küçük bir yönle ilişkiliyse o yön atılan bileşenlerde kalır ve PCR onu kaçırır.

**Kısmi en küçük kareler (Partial Least Squares, PLS)**, bileşenleri hem $X$'in varyansını hem de $y$ ile ilişkiyi dikkate alarak bulan bir boyut indirgeme ve regresyon yöntemidir. Birinci PLS yönü, skorların $y$ ile **kovaryansını** en büyük yapan yöndür:

$$w_1 = \arg\max_{\|w\| = 1} \operatorname{Cov}(Xw,\ y) \;\;\Rightarrow\;\; w_1 \propto X^{\top} y$$

**Terimler:**
- $w_1$: birinci PLS yönü.
- $\operatorname{Cov}(Xw, y)$: bileşen skoru ile hedef arasındaki kovaryans; $\frac{1}{n-1}w^{\top}X^{\top}y$'ye eşittir.
- $X^{\top}y$: her özelliğin hedefle kovaryansını (ölçek çarpanı dışında) içeren vektör.

Türetme kısadır: $w^{\top}(X^{\top}y)$ ifadesi, $\|w\| = 1$ kısıtı altında $w$, $X^{\top}y$ ile aynı yönde olduğunda en büyük değerini alır (Cauchy-Schwarz eşitsizliği). Yani birinci yön, her özelliği hedefle olan kovaryansıyla ağırlıklandırır. Kovaryans hem $X$'in o yöndeki yayılımını hem de $y$ ile korelasyonu içerdiği için PLS, PCA ile sıradan regresyon arasında bir yerde durur. Sonraki yönler, önceki bileşenlerin etkisi $X$'ten çıkarıldıktan sonra aynı yolla bulunur.

**Kısaca:** PCR bileşenleri yalnızca $X$'ten seçer ve tahmin için önemli ama küçük varyanslı bir yönü kaçırabilir; PLS yönleri hedefle kovaryansı en büyük yapacak şekilde seçer ve birinci yönü $X^{\top}y$ ile orantılıdır.

## Rastgele izdüşüm ve Johnson-Lindenstrauss lemması

Çok yüksek boyutta kovaryans matrisini ya da SVD'yi hesaplamak pahalıysa, veri **rastgele** bir matrisle çarpılarak daha düşük boyuta indirilebilir. Bu yaklaşıma **rastgele izdüşüm (random projection)** denir. İşe yaramasının nedeni, yüksek boyutta rastgele vektörlerin neredeyse birbirine dik olması ve bu yüzden noktalar arasındaki uzaklıkların yaklaşık korunmasıdır.

**Johnson-Lindenstrauss lemması**, $n$ noktanın, bütün çift uzaklıkları $(1 \pm \varepsilon)$ oranında korunarak şu boyuta indirilebileceğini söyler:

$$k \ge \frac{4\ln n}{\varepsilon^2/2-\varepsilon^3/3}$$

**Terimler:**
- $n$: nokta sayısı.
- $\varepsilon$: kabul edilen göreli bozulma (örneğin 0,1, yani uzaklıklar en fazla %10 değişir).
- $k$: gereken boyut sayısı.

Dikkat çekici olan, gereken boyutun **orijinal boyuta** değil yalnızca nokta sayısına ve toleransa bağlı olmasıdır. 1000 nokta ve $\varepsilon = 0{,}1$ için $k \ge 5921$; bir milyon nokta için $k \ge 11\,842$'dir. Bu sınır kötü durumlar için verilen tutucu bir garantidir; pratikte çok daha küçük $k$ değerleri çoğu zaman yeterlidir.

İki yaygın türü vardır. **Gaussian** rastgele izdüşümde matrisin her elemanı normal dağılımdan çekilir. **Seyrek (sparse)** rastgele izdüşümde elemanların çoğu sıfırdır; benzer kaliteyi daha az bellek ve daha hızlı hesapla verir.

**Kısaca:** rastgele izdüşüm, uzaklıkları yaklaşık koruyarak veriyi hızla düşük boyuta indirir; Johnson-Lindenstrauss lemması gereken boyutun yalnızca nokta sayısına ve toleransa bağlı olduğunu gösterir.

**Random projection neden veriye bakmadan çalışabilir?** Rastgele matris, veri gelmeden önce bir kez üretilir. Bu iki pratik avantaj sağlar:

- **Canlı akan veri:** her yeni satır geldiği anda aynı matrisle çarpılıp küçültülür. PCA'da ise önce bütün verinin kovaryansını bilmek gerekir.
- **Az gözlem, çok değişken:** 50 hastanın 10.000 gen ölçümü varsa 10.000 × 10.000'lik kovaryans matrisi 50 gözlemle güvenilir biçimde tahmin edilemez. Random projection kovaryans hesaplamadığı için bu sorundan etkilenmez.

Aynı tohumla (seed) üretilen matrisi kullanan farklı sistemler de birbirleriyle uyumlu, aynı küçük uzaya düşen veriler üretir.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Kovaryansın böleni | Ders kitaplarının çoğu ve R'nin `prcomp` fonksiyonu $n-1$ ile böler; R'nin eski `princomp` fonksiyonu $n$ ile böler | Özdeğerler biraz farklı çıkar ama bileşen yönleri ve açıklanan varyans oranları aynıdır |
| Bileşenlerin işareti | Bir özvektörün $-1$ katı da özvektördür; kütüphaneler işareti farklı seçebilir (scikit-learn SVD sonucunun işaretini kendi kuralıyla sabitler) | Yükleri yorumlarken işaretin keyfi olduğunu unutma |
| "Yük" kelimesi | Bazı kaynaklar özvektörün kendisine, bazıları özvektörün $\sqrt{\lambda}$ ile çarpımına (özellik ile bileşen arasındaki korelasyon) yük der | Bir yük tablosunu okurken hangi tanımın kullanıldığına bak |
| Kaiser kuralı | Eski ders kitapları özdeğeri 1'den büyük bileşenleri tutmayı önerir; güncel kaynaklar bu kuralın çoğu zaman fazla bileşen tuttuğunu gösterir | Paralel analizi ya da amaca göre seçimi tercih et |
| Faktör analizi ile PCA | Bazı yazılımlar ve anlatımlar "faktör analizi" adı altında aslında PCA yapar | Bir sonucun gerçekten özgün varyansları ayrı modelleyip modellemediğini kontrol et |

**Kısaca:** bölen, işaret ve "yük" tanımı kaynaktan kaynağa değişir; bunlar sonucun yorumunu değiştirmez ama sayıları karşılaştırırken dikkat gerektirir.

## Simülasyon: varyans ve hata aynı yönü gösterir

Simülasyonda iki boyutlu bir veri üzerinde bir aday yön seçiyorsun. Her nokta bu yöne izdüşürülür; izdüşümlerin varyansı ve yeniden kurma hatası göstergelerde, açıya göre değişimleri alttaki grafikte görünür. "Aday yönü PC1'e getir" düğmesi kırmızı oku PCA'nın bulduğu yöne taşır.

<!-- sim -->

Denemeye değer birkaç şey:

- **Korelasyon 0,8, ölçekler eşit:** PC1 yaklaşık 45 derecededir ve varyansın %88,8'ini açıklar. Açıyı değiştirdikçe mavi eğri ile turuncu eğrinin toplamının hep sabit kaldığını, mavi eğrinin tepesinin turuncu eğrinin dibiyle aynı açıda olduğunu görürsün.
- **İkinci özelliğin ölçeği 4, ham veri:** PC1 79 dereceye, yani ikinci özelliğin eksenine yaklaşır ve varyansın %97,9'unu açıklıyormuş gibi görünür. Bu yüksek oran yanıltıcıdır; yalnızca birim farkından kaynaklanır. "Standartlaştırılmış" seçilince PC1 45 dereceye döner ve oran %88,8'e iner.
- **Korelasyon 0,1:** PC1 varyansın yalnızca %57'sini açıklar ve yönü veriden veriye çok değişir; bu durumda boyut indirgemek bilgi kaybettirir.
- **Korelasyon −0,9:** PC1 135 derecededir ve varyansın %94'ünü açıklar; negatif korelasyon da güçlü bir ortak yön demektir.

**Kısaca:** varyansı en büyük yapan yön hatayı en küçük yapar; ölçek farkı bu yönü ve açıklanan varyans oranını yanıltıcı biçimde değiştirebilir.

## Python ile

Sekiz kısa deney yaptık: şarap verisinde ölçeklemenin etkisi, el yazısı rakamlarda Eckart-Young teoreminin sayısal doğrulaması, iki sinyalin karışımında PCA ile ICA, bilinen yapıda faktör analizinin özgün varyansları geri bulması, yaklaşık koordinatlarından hesaplanan şehirler arası kuş uçuşu mesafelerden klasik MDS ile harita çıkarma, harcama verisinde NMF profilleri, hedefin küçük varyanslı bir yöne bağlı olduğu veride PCR ile PLS ve 10 000 boyutlu veride rastgele izdüşümün uzaklıkları ne kadar bozduğu.

```python
import numpy as np, pandas as pd, warnings
from sklearn.datasets import load_wine, load_digits
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA, FastICA, FactorAnalysis, NMF
from sklearn.manifold import MDS
from sklearn.cross_decomposition import PLSRegression
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import cross_val_score
from sklearn.random_projection import GaussianRandomProjection
from scipy.spatial.distance import pdist
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Ölçek etkisi: şarap verisinde ilk bileşenin yükleri, ham ve standartlaştırılmış
w = load_wine(as_frame=True); X = w.data
for ad, Z in [("ham", X.values - X.values.mean(0)), ("standart", StandardScaler().fit_transform(X))]:
    p = PCA().fit(Z); en_buyuk = X.columns[np.argmax(np.abs(p.components_[0]))]
    print(f"{ad:9s}: PC1 varyansın %{100*p.explained_variance_ratio_[0]:.1f}'ini açıklıyor, en büyük yük: {en_buyuk}; "
          f"%90 için gereken bileşen: {np.searchsorted(np.cumsum(p.explained_variance_ratio_), 0.90) + 1}")

# 2) Eckart-Young: el yazısı rakamlarda (64 piksel) k bileşenle yeniden kurma hatası = atılan özdeğerlerin toplamı
D = load_digits().data; Dc = D - D.mean(0); p = PCA().fit(Dc)
for k in [2, 5, 10, 20, 40]:
    Zk = PCA(k).fit(Dc); hata = np.mean(np.sum((Dc - Zk.inverse_transform(Zk.transform(Dc))) ** 2, 1))
    print(f"k={k:2d}: açıklanan %{100*p.explained_variance_ratio_[:k].sum():5.1f} | ortalama yeniden kurma hatası {hata:7.1f} | "
          f"atılan özdeğerlerin toplamı {p.explained_variance_[k:].sum() * (len(D) - 1) / len(D):7.1f}")

# 3) ICA ile kaynak ayırma: iki sinyal karıştırılıyor, PCA ve ICA geri ayırmayı deniyor
t = np.linspace(0, 8, 2000); S = np.c_[np.sin(2 * t), np.sign(np.sin(3 * t))]
Xm = S @ np.array([[1.0, 0.5], [0.6, 1.0]]).T
for ad, M in [("PCA", PCA(2)), ("FastICA", FastICA(2, random_state=0))]:
    Sh = M.fit_transform(Xm); c = np.abs(np.corrcoef(S.T, Sh.T)[:2, 2:])
    print(f"{ad:8s}: her kaynağın en iyi eşleşen bileşenle |korelasyonu| = {c.max(1).round(3)}")

# 4) Faktör analizi ile PCA: 6 test, 2 gizli yetenek, testlerin özgün gürültüsü farklı
rng = np.random.default_rng(0); f = rng.normal(size=(2000, 2))
L = np.array([[.9, 0], [.8, 0], [.7, 0], [0, .9], [0, .8], [0, .6]]); psi = np.array([.2, .3, .5, .2, .4, .7])
Xf = f @ L.T + rng.normal(size=(2000, 6)) * np.sqrt(psi)
fa = FactorAnalysis(2, rotation="varimax").fit(Xf)
print("gerçek özgün varyanslar:  ", psi, "\nFA'nın tahmini (noise_variance_):", fa.noise_variance_.round(2))
print("FA yükleri (varimax):\n", pd.DataFrame(fa.components_.T, columns=["faktör 1", "faktör 2"]).round(2).abs().to_string())

# 5) Klasik MDS: yaklaşık koordinatlardan hesaplanan şehirler arası kuş uçuşu uzaklıklardan haritayı geri kurmak
sehir = {"İstanbul": (41.01, 28.98), "Ankara": (39.93, 32.86), "İzmir": (38.42, 27.14), "Antalya": (36.90, 30.70),
         "Trabzon": (41.00, 39.72), "Diyarbakır": (37.91, 40.24), "Erzurum": (39.90, 41.27)}
lat, lon = np.radians(np.array(list(sehir.values()))).T
Dkm = 6371 * 2 * np.arcsin(np.sqrt(np.sin((lat[:, None] - lat) / 2) ** 2 + np.cos(lat[:, None]) * np.cos(lat) * np.sin((lon[:, None] - lon) / 2) ** 2))
n = len(Dkm); J = np.eye(n) - 1 / n; B = -0.5 * J @ Dkm ** 2 @ J
ev, V = np.linalg.eigh(B); ev, V = ev[::-1], V[:, ::-1]; Y = V[:, :2] * np.sqrt(ev[:2])
Dy = np.sqrt(((Y[:, None] - Y) ** 2).sum(-1))
print("B'nin en büyük üç özdeğeri:", ev[:3].round(0).astype(int), "| uzaklıklardaki en büyük hata (km):", np.abs(Dy - Dkm).max().round(1))

# 6) NMF: 300 müşteri x 6 kategori harcaması, iki gizli alışveriş profili
H0 = np.array([[5, 4, 3, 0, 0, 0], [0, 0, 1, 4, 5, 3]], float)       # profil 1: market ağırlıklı, profil 2: elektronik/eğlence ağırlıklı
W0 = rng.gamma(1.0, 1.0, (300, 2)); Xn = W0 @ H0 + rng.gamma(1.0, 0.1, (300, 6))
nmf = NMF(2, init="nndsvda", max_iter=2000, random_state=0).fit(Xn)
kat = ["market", "fırın", "ev", "elektronik", "oyun", "sinema"]
print("NMF bileşenleri (satırlar profil, toplamı 1'e ölçekli):\n", pd.DataFrame(nmf.components_ / nmf.components_.sum(1, keepdims=True), columns=kat).round(2).to_string())

# 7) PCR ile PLS: y, varyansı küçük bir yöne bağlı
Xp = rng.normal(size=(2000, 10)) * np.r_[5, 4, 3, 2.5, 2, 1.5, 1, 0.8, 0.6, 0.5]
yp = 2 * Xp[:, 9] / 0.5 + rng.normal(size=2000)                         # y, en az değişen sütuna bağlı
satir = []
for k in [1, 2, 5, 10]:
    pcr = make_pipeline(StandardScaler(with_std=False), PCA(k), LinearRegression())
    satir.append({"bileşen": k, "PCR R²": cross_val_score(pcr, Xp, yp, cv=5, scoring="r2").mean(),
                  "PLS R²": cross_val_score(PLSRegression(k, scale=False), Xp, yp, cv=5, scoring="r2").mean()})
print(pd.DataFrame(satir).set_index("bileşen").round(3).to_string())

# 8) Rastgele izdüşüm: 300 nokta, 10 000 boyut; çift uzaklıklarındaki en büyük göreli bozulma
Xr = rng.normal(size=(300, 10_000)); d0 = pdist(Xr)
for k in [50, 200, 1000]:
    d = pdist(GaussianRandomProjection(k, random_state=0).fit_transform(Xr))
    print(f"k={k:4d}: en büyük göreli bozulma %{100*np.abs(d / d0 - 1).max():.1f}, ortalama %{100*np.abs(d / d0 - 1).mean():.1f}")
```

Çıktı:

```
ham      : PC1 varyansın %99.8'ini açıklıyor, en büyük yük: proline; %90 için gereken bileşen: 1
standart : PC1 varyansın %36.2'ini açıklıyor, en büyük yük: flavanoids; %90 için gereken bileşen: 8
k= 2: açıklanan % 28.5 | ortalama yeniden kurma hatası   858.9 | atılan özdeğerlerin toplamı   858.9
k= 5: açıklanan % 54.5 | ortalama yeniden kurma hatası   546.7 | atılan özdeğerlerin toplamı   546.7
k=10: açıklanan % 73.8 | ortalama yeniden kurma hatası   314.5 | atılan özdeğerlerin toplamı   314.5
k=20: açıklanan % 89.4 | ortalama yeniden kurma hatası   127.0 | atılan özdeğerlerin toplamı   127.0
k=40: açıklanan % 98.8 | ortalama yeniden kurma hatası    14.2 | atılan özdeğerlerin toplamı    14.2
PCA     : her kaynağın en iyi eşleşen bileşenle |korelasyonu| = [0.791 0.841]
FastICA : her kaynağın en iyi eşleşen bileşenle |korelasyonu| = [0.998 1.   ]
gerçek özgün varyanslar:   [0.2 0.3 0.5 0.2 0.4 0.7] 
FA'nın tahmini (noise_variance_): [0.19 0.31 0.49 0.19 0.38 0.72]
FA yükleri (varimax):
    faktör 1  faktör 2
0      0.91      0.00
1      0.80      0.00
2      0.71      0.04
3      0.00      0.91
4      0.02      0.82
5      0.02      0.57
B'nin en büyük üç özdeğeri: [1543008  178765      44] | uzaklıklardaki en büyük hata (km): 0.5
NMF bileşenleri (satırlar profil, toplamı 1'e ölçekli):
    market  fırın    ev  elektronik  oyun  sinema
0    0.01   0.01  0.08        0.30  0.38    0.23
1    0.40   0.32  0.25        0.01  0.01    0.01
         PCR R²  PLS R²
bileşen                
1        -0.003   0.159
2        -0.004   0.625
5        -0.009   0.785
10        0.790   0.790
k=  50: en büyük göreli bozulma %46.1, ortalama %7.8
k= 200: en büyük göreli bozulma %19.8, ortalama %3.9
k=1000: en büyük göreli bozulma %8.8, ortalama %1.7
```

Sonuçları şöyle okuyabiliriz:

1. **Ölçeklemeden yapılan PCA yanıltıcı olabilir.** Ham şarap verisinde PC1 varyansın %99,8'ini açıklıyor ve tek bileşen yetiyor gibi görünüyor. Oysa bu bileşen neredeyse yalnızca prolin miktarıdır, çünkü prolinin sayıları diğer ölçümlerden yüzlerce kat büyüktür. Standartlaştırılmış veride PC1 varyansın %36,2'sini açıklıyor, en büyük yükü flavanoidlerde ve %90 için 8 bileşen gerekiyor; bu, 13 ölçümün gerçek ilişki yapısını yansıtır.
2. **Eckart-Young teoremi sayısal olarak doğrulanıyor.** El yazısı rakamlarda $k$ bileşenle yapılan yeniden kurmanın ortalama kare hatası, atılan özdeğerlerin toplamına her $k$ için tam olarak eşit (örneğin $k = 10$'da 314,5). Özdeğerler $n-1$ ile bölünerek hesaplandığı için toplam $(n-1)/n$ ile çarpılarak ortalamaya çevrildi. 64 pikselin bilgisinin %89'u 20 bileşende, %99'u 40 bileşende toplanıyor.
3. **ICA kaynakları ayırıyor, PCA ayıramıyor.** Bir sinüs ve bir kare dalganın karışımında PCA bileşenlerinin kaynaklarla korelasyonu 0,79 ve 0,84'te kalıyor; bileşenler hâlâ iki sinyalin karışımı. FastICA iki kaynağı da neredeyse tam geri buluyor (0,998 ve 1,000).
4. **Faktör analizi özgün varyansları doğru tahmin ediyor.** Gerçek özgün varyanslar 0,2–0,7 arasındaydı; tahminler en fazla 0,03 farkla tuttu. Varimax döndürmesinden sonra ilk üç test birinci, son üç test ikinci faktöre yükleniyor; diğer faktördeki yükler 0,04'ün altında. Gerçek yapı (0,9; 0,8; 0,7 ve 0,9; 0,8; 0,6) neredeyse aynen çıktı.
5. **Klasik MDS haritayı geri kuruyor.** Yedi şehrin yaklaşık koordinatlarından hesaplanan kuş uçuşu mesafelerden, koordinatları hiç kullanmadan iki boyutlu bir harita çıkardık. Haritadaki uzaklıklar gerçek mesafelerden en fazla 0,5 km sapıyor. Üçüncü özdeğerin sıfır değil de 44 çıkması, Dünya'nın eğriliğinden kaynaklanıyor: küre üzerindeki mesafeler bir düzleme tam sığmaz ama bu ölçekte fark çok küçüktür.
6. **NMF yorumlanabilir profiller buluyor.** Bir profil harcamasının %97'sini market, fırın ve ev kategorilerine, diğeri %91'ini elektronik, oyun ve sinemaya ayırıyor; bunlar veriyi üretirken kullandığımız iki gizli profildir. Bütün değerlerin negatif olmaması, "bu müşteri biraz market, biraz elektronik profilindedir" gibi doğrudan bir yorum sağlıyor.
7. **PCR, tahmin için gereken yönü kaçırıyor.** Hedef, varyansı en küçük olan sütuna bağlı. PCR 1, 2 ve 5 bileşenle hiçbir şey açıklayamıyor ($R^2 \approx 0$), çünkü bu sütun son bileşende kalıyor; ancak 10 bileşenin hepsi kullanılınca 0,79'a ulaşıyor. PLS ise yönleri hedefle kovaryansa göre seçtiği için 2 bileşenle 0,63'e, 5 bileşenle 0,79'a ulaşıyor.
8. **Rastgele izdüşüm uzaklıkları ortalamada iyi koruyor.** 10 000 boyuttan 1000 boyuta inince uzaklıklar ortalamada %1,7, en kötü çiftte %8,8 değişiyor. 50 boyutta ortalama bozulma %7,8, en kötüsü %46'dır. Johnson-Lindenstrauss sınırı en kötü çift için tutucu bir garanti verir; ortalama davranış çok daha iyidir.

**Kısaca:** PCA'dan önce ölçeklemeyi düşün; kaynak ayırma için ICA, gizli ortak nedenler için faktör analizi, yalnızca uzaklık varsa MDS, negatif olmayan veride yorumlanabilir parçalar için NMF, tahmin amacıyla boyut indirgemek için PLS kullan.

## Sık görülen sorunlar ve nasıl çözülür?

**Birinci bileşen tek bir özelliğe eşit çıkıyor.** Bu neredeyse her zaman ölçek sorunudur: o özelliğin sayıları diğerlerinden çok büyüktür. Özellikleri standartlaştır ya da aynı birime getir.

**Bileşenleri yorumlayamıyorum.** Her bileşen bütün özelliklerin karışımıdır. Yükleri büyüklüklerine göre sırala ve yalnızca büyük yükleri yorumla; daha az sayıda özellikle tanımlanan bileşenler için sparse PCA kullan; amaç gizli yapıları adlandırmaksa döndürmeli faktör analizi daha uygundur.

**PCA'dan sonra modelin başarısı düştü.** PCA hedef değişkene bakmaz ve tahmin için önemli ama küçük varyanslı bir yönü atmış olabilir. Bileşen sayısını çapraz doğrulamayla seç ya da PLS kullan. Ağaç tabanlı modeller zaten ilişkili özelliklerle çalışabildiği için onlarda PCA çoğu zaman gereksizdir.

**Test verisinde farklı sonuç çıkıyor.** PCA (ve standartlaştırma) yalnızca eğitim verisinde öğrenilmeli, test verisine aynı dönüşüm uygulanmalıdır. Bütün veride PCA yapıp sonra bölmek bir [veri sızıntısıdır](#leakage). scikit-learn'de `Pipeline` kullanmak bunu otomatik sağlar.

**Aykırı değerler bileşenleri bozuyor.** Tek bir uç nokta varyansa çok katkı yaptığı için bir bileşeni kendine çeker. Önce aykırı değerleri incele; gerekiyorsa robust PCA ya da robust kovaryans tahmini kullan.

**ICA her çalıştırmada farklı sırada ve işarette bileşen veriyor.** Bu ICA'nın doğal belirsizliğidir. Bileşenleri kaynaklarla korelasyonlarına ya da kendi özelliklerine (örneğin basıklıklarına) göre eşleştir ve işareti yorumda bir anlam taşımayacak şekilde ele al.

**Kısaca:** ölçekle, dönüşümü yalnızca eğitim verisinde öğren, bileşen sayısını amaca göre seç ve yorum gerekiyorsa faktör analizi ya da sparse PCA'ya geç.

## Kendini sına

<details><summary>1. Bir kovaryans matrisinin özdeğerleri 6, 3 ve 1. İlk iki bileşen varyansın yüzde kaçını açıklar?</summary>

$(6 + 3)/(6 + 3 + 1) = 9/10 = \%90$.
</details>

<details><summary>2. Varyansı en büyük yapan yönün neden kovaryans matrisinin bir özvektörü olduğunu bir cümleyle açıkla.</summary>

$w^{\top}\Sigma w$'yu $\|w\| = 1$ kısıtı altında en büyük yapmak için Lagrange fonksiyonunun türevi sıfıra eşitlendiğinde $\Sigma w = \lambda w$ çıkar; yani en iyi yön bir özvektördür ve o yöndeki varyans özdeğerin kendisidir.
</details>

<details><summary>3. Tek faktörlü bir modelde iki değişkenin yükleri 0,7 ve 0,5. Model iki değişkenin korelasyonunu ne öngörür? Birinci değişkenin özgün varyansı nedir?</summary>

Korelasyon $0{,}7 \times 0{,}5 = 0{,}35$'tir. Birinci değişkenin ortak varyansı $0{,}49$, özgün varyansı $1 - 0{,}49 = 0{,}51$'dir.
</details>

<details><summary>4. İki konuşmacının sesi normal dağılımlı gürültü olsaydı ICA onları ayırabilir miydi?</summary>

Hayır. İki bağımsız normal değişkenin herhangi bir dik döndürmesi yine bağımsız normal değişkenler verir; dağılımın şekli bütün yönlerde aynı olduğu için ICA'nın doğru döndürmeyi seçecek bir ipucu kalmaz. ICA en fazla bir normal kaynağa izin verir.
</details>

<details><summary>5. Bir modelin hedefi, varyansı çok küçük bir özelliğe bağlı. 10 özellikten 3 bileşene indiren PCR mı, 3 bileşenli PLS mi daha iyi sonuç verir?</summary>

Büyük olasılıkla PLS. PCR bileşenleri yalnızca varyansa göre seçtiği için bu özellik atılan bileşenlerde kalabilir. PLS'in birinci yönü $X^{\top}y$ ile orantılıdır; hedefle kovaryansı olan özelliğe ağırlık verir.
</details>

<details><summary>6. 5000 müşteri arasındaki uzaklıkları %20 hata payıyla korumak için Johnson-Lindenstrauss lemmasına göre en az kaç boyut gerekir?</summary>

$k \ge 4 \ln 5000 / (0{,}2^2/2 - 0{,}2^3/3) = 4 \times 8{,}517 / (0{,}02 - 0{,}00267) = 34{,}07 / 0{,}01733 \approx 1966$. Bu sınır müşterilerin orijinal olarak kaç özelliği olduğundan bağımsızdır.
</details>

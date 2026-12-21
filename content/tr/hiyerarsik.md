## Bu konu neden var?

**Hiyerarşik kümeleme (hierarchical clustering)**, veriyi tek bir bölünme yerine iç içe geçmiş kümelerden oluşan bir ağaç olarak düzenleyen kümeleme yöntemidir. En yaygın türü olan **birleştirici (agglomerative)** hiyerarşik kümeleme, her örneği ayrı bir küme olarak başlatır ve her adımda birbirine en yakın iki kümeyi birleştirir. Tersi yönde çalışan **bölücü (divisive)** türü ise bütün veriyle başlar ve kümeleri adım adım ikiye ayırır. Birleşmelerin sırası ve yüksekliği, **dendrogram** adı verilen ağaç biçimli bir grafikte gösterilir.

**DBSCAN (Density-Based Spatial Clustering of Applications with Noise)**, kümeleri noktaların yoğun biçimde bir arada bulunduğu bölgeler olarak tanımlayan, seyrek bölgelerdeki noktaları ise hiçbir kümeye koymayıp **gürültü (noise)** olarak işaretleyen bir kümeleme algoritmasıdır. Küme sayısını önceden istemez; bunun yerine "yoğun" sözcüğünün ne demek olduğunu belirleyen iki parametre ister.

Bu iki yöntem, [K-Means](#kmeans)'in üç sınırlamasına yanıt verir. Birincisi, K-Means küme sayısının baştan bilinmesini ister; hiyerarşik kümeleme ise bütün ağacı bir kez kurar ve küme sayısına sonradan, ağaca bakarak karar verilir. İkincisi, K-Means yuvarlak kümeler varsayar; DBSCAN ise hilal, halka ya da bir yol boyunca uzanan şekiller gibi herhangi bir biçimdeki yoğun bölgeyi bulabilir. Üçüncüsü, K-Means her noktayı bir kümeye koymak zorundadır; DBSCAN ise hiçbir gruba uymayan noktaları gürültü olarak ayırır.

Kullanım alanları da buna göre farklılaşır. Bir e-ticaret sitesi ürünleri satın alma birlikteliklerine göre hiyerarşik olarak kümeleyerek "mutfak > pişirme > tencere" gibi iç içe bir kategori ağacı çıkarabilir. Biyolojide genlerin ifade düzeyleri hiyerarşik kümelenip ısı haritasının kenarına dendrogram olarak çizilir. Bir taksi şirketinin GPS kayıtlarına DBSCAN uygulandığında yolcuların en çok bindiği noktalar küme olarak çıkar, tek tük alınan yolcular ise gürültü olarak kalır.

**Kısaca:** hiyerarşik kümeleme en yakın kümeleri adım adım birleştirerek iç içe bir küme ağacı kurar; DBSCAN yoğun bölgeleri küme, seyrek bölgelerdeki noktaları gürültü sayar. İkisi de K-Means'in aksine küme sayısını baştan istemez.

## Birleştirici hiyerarşik kümeleme nasıl çalışır?

Algoritma bir uzaklık matrisiyle başlar: her örnek çifti arasındaki uzaklık bir tabloda tutulur. Sonra üç adımı tekrarlar. Önce matristeki en küçük uzaklığa sahip iki kümeyi bulur. Sonra bu iki kümeyi tek bir kümede birleştirir ve birleşmenin yüksekliği olarak bu uzaklığı kaydeder. Son olarak, yeni kümenin diğer kümelere uzaklığını hesaplayıp matrisi günceller. Tek bir küme kalana kadar bu döngü sürer; $n$ örnek için tam olarak $n-1$ birleşme olur.

İki kümenin birbirine "ne kadar yakın" olduğunu tanımlayan kurala **bağlantı (linkage)** denir. Kümeler tek noktadan oluşurken uzaklık açıktır, ama birden fazla noktası olan iki kümenin uzaklığı farklı biçimlerde tanımlanabilir. Bu seçim sonucu derinden etkiler ve bir sonraki bölümün konusudur.

### Çözümlü örnek: beş mağaza, single linkage

[K-Means sayfasındaki](#kmeans) beş mağazayı kullanalım: x1(4, 2), x2(6, 4), x3(5, 1), x4(10, 6) ve x5(11, 8). Öklid uzaklık matrisi şöyledir:

| | x1 | x2 | x3 | x4 | x5 |
|---|---|---|---|---|---|
| x1 | 0 | 2,83 | 1,41 | 7,21 | 9,22 |
| x2 | 2,83 | 0 | 3,16 | 4,47 | 6,40 |
| x3 | 1,41 | 3,16 | 0 | 7,07 | 9,22 |
| x4 | 7,21 | 4,47 | 7,07 | 0 | 2,24 |
| x5 | 9,22 | 6,40 | 9,22 | 2,24 | 0 |

**Single linkage**, iki küme arasındaki uzaklığı iki kümenin birbirine en yakın iki noktası arasındaki uzaklık olarak tanımlar. Bu kuralla birleşmeler şu sırayla olur:

| Adım | Uzaklık | Birleşen | Neden? |
|---|---|---|---|
| 1 | 1,41 | {x1, x3} | Matristeki en küçük değer |
| 2 | 2,24 | {x4, x5} | Kalanlar arasında en küçük |
| 3 | 2,83 | {x1, x2, x3} | x2'nin {x1, x3}'e uzaklığı $\min(2{,}83;\,3{,}16) = 2{,}83$ |
| 4 | 4,47 | {x1, x2, x3, x4, x5} | İki kümenin en yakın çifti x2–x4 |

Dendrogramda yükseklikler 1,41, 2,24, 2,83 ve 4,47'dir. Son iki birleşme arasındaki boşluk ($4{,}47 - 2{,}83 = 1{,}64$) en büyük boşluktur; ağacı bu aralıktan kesmek iki küme verir: {x1, x2, x3} ve {x4, x5}. Bu, K-Means'in aynı veride bulduğu sonuçla aynıdır.

**Kısaca:** birleştirici hiyerarşik kümeleme en yakın iki kümeyi birleştirmeyi tek küme kalana kadar tekrarlar; hangi kümelerin "en yakın" olduğunu bağlantı kuralı belirler.

## Bağlantı türleri

Dört bağlantı türü yaygın olarak kullanılır. Her biri iki küme arasındaki uzaklığı farklı tanımladığı için farklı biçimde kümeler üretir.

| Bağlantı | İki kümenin uzaklığı | Ürettiği kümeler |
|---|---|---|
| Single | En yakın iki noktanın uzaklığı | Zincir gibi uzayabilen kümeler; şekli takip eder ama ince köprülerle kümeleri birleştirir |
| Complete | En uzak iki noktanın uzaklığı | Sıkı, çapı küçük kümeler; aykırı değerlere duyarlı |
| Average | Tüm nokta çiftlerinin ortalama uzaklığı | İkisinin arasında, dengeli |
| Ward | Birleşmenin küme içi kareler toplamını ne kadar artırdığı | Benzer boyutlu, yuvarlak kümeler; K-Means'e en yakın sonuç |

Aynı beş mağazada complete linkage ilk iki adımda aynı birleşmeleri yapar, ama sonraki yükseklikler farklıdır. x2'nin {x1, x3}'e uzaklığı artık en uzak çift olan x2–x3 üzerinden $3{,}16$ olur; son birleşmenin yüksekliği ise iki kümenin en uzak çifti olan x1–x5 (ya da x3–x5) üzerinden $9{,}22$'dir. Average linkage'da bu iki yükseklik 3,00 ve 7,27 çıkar. Bu küçük örnekte üç bağlantı da aynı iki kümeyi bulur, ama dendrogramın şekli ve iki küme arasındaki boşluğun büyüklüğü değişir.

### Ward bağlantısı ve K-Means ile bağlantısı

**Ward bağlantısı**, her adımda birleştiğinde küme içi kareler toplamını ($E$) en az artıracak iki kümeyi birleştiren kuraldır. Bu yüzden K-Means ile aynı amacı güder; fark, Ward'ın bu amacı adım adım ve geri dönüşsüz biçimde izlemesidir. İki kümeyi birleştirmenin $E$'ye maliyeti şu formülle hesaplanır:

$$\Delta(A,B) = \frac{n_A\,n_B}{n_A+n_B}\,\|\mu_A-\mu_B\|^2$$

**Terimler:**
- $\Delta(A,B)$: A ve B kümeleri birleşirse küme içi kareler toplamındaki artış.
- $n_A$, $n_B$: iki kümedeki örnek sayıları.
- $\mu_A$, $\mu_B$: iki kümenin merkezleri (ortalamaları).
- $\|\mu_A-\mu_B\|^2$: iki merkez arasındaki uzaklığın karesi.

Formül iki şey söyler: merkezleri uzak kümeleri birleştirmek pahalıdır ve büyük kümeleri birleştirmek, aynı uzaklıktaki küçük kümeleri birleştirmekten daha pahalıdır. Bu ikinci özellik, Ward'ın benzer boyutlu kümeler üretmesinin nedenidir.

Mağaza örneğinde ilk iki birleşmenin maliyeti $\Delta(x1,x3) = \tfrac{1}{2} \times 2 = 1$ ve $\Delta(x4,x5) = \tfrac{1}{2} \times 5 = 2{,}5$'tir. Üçüncü adımda üç aday vardır. {x1, x3} (merkez 4,5; 1,5) ile x2'yi birleştirmenin maliyeti $\tfrac{2 \times 1}{3} \times (1{,}5^2 + 2{,}5^2) = \tfrac{2}{3} \times 8{,}5 = 5{,}67$, {x4, x5} ile x2'yi birleştirmenin maliyeti 19,5, iki çifti birleştirmenin maliyeti ise 66,25'tir. Ward en ucuz olanı, yani {x1, x2, x3}'ü seçer. Bu noktada iki küme kalmıştır ve toplam maliyet $1 + 2{,}5 + 5{,}67 = 9{,}17$'dir: bu, K-Means'in aynı iki küme için bulduğu $E$ değeriyle aynıdır.

**Kısaca:** single en yakın, complete en uzak, average ortalama uzaklığa bakar; Ward ise K-Means'in ölçütü olan küme içi kareler toplamını en az artıran birleşmeyi seçer ve bu yüzden en çok K-Means'e benzeyen sonucu verir.

## Dendrogram nasıl okunur ve nereden kesilir?

**Dendrogram**, hiyerarşik kümelemenin bütün birleşmelerini gösteren ağaç biçimli bir grafiktir. Yatay eksende örnekler, dikey eksende birleşme yüksekliği vardır. Her ters U biçimli çizgi bir birleşmeyi gösterir: iki kolu birleşen kümeleri, yatay çizginin yüksekliği ise birleşme anındaki uzaklığı verir.

Dendrogramı belli bir yükseklikten yatay olarak **kesmek**, o yükseklikten sonraki birleşmeleri yok saymak demektir; kesim çizgisinin kestiği dikey dal sayısı küme sayısına eşittir. Kesim yeri iki yolla seçilir. Birincisi, küme sayısını doğrudan seçmektir (scikit-learn'de `n_clusters`). İkincisi, bir uzaklık eşiği seçmektir (`distance_threshold`): bu eşikten daha uzak iki küme birleştirilmez. Yaygın bir kural, dendrogramdaki **en uzun dikey boşluğun** ortasından kesmektir; uzun bir boşluk, o aralıkta uzun süre hiçbir birleşme olmadığı, yani kümelerin birbirinden belirgin biçimde ayrık olduğu anlamına gelir.

Dendrogram okurken sık yapılan bir hata, yatay eksende yan yana duran iki örneğin birbirine benzediğini düşünmektir. Yatay sıralama büyük ölçüde keyfidir: her birleşmenin iki kolu yer değiştirilebilir. İki örneğin benzerliğini gösteren şey, onları ilk kez aynı kümeye koyan birleşmenin yüksekliğidir. Bu yüksekliğe iki örnek arasındaki **kofenetik uzaklık (cophenetic distance)** denir. Kofenetik uzaklıklar ile gerçek uzaklıklar arasındaki korelasyona **kofenetik korelasyon** denir ve dendrogramın veriyi ne kadar sadık özetlediğini ölçer; 1'e yakın değerler, ağacın orijinal uzaklıkları iyi koruduğunu gösterir.

**Kısaca:** dendrogramda iki örneğin benzerliği yan yana durmalarıyla değil, birleştikleri yükseklikle okunur; ağaç en uzun dikey boşluktan ya da istenen küme sayısına göre kesilir.

## DBSCAN: yoğunluk tabanlı kümeleme

DBSCAN'in mantığı, bir kümenin "içi dolu" bir bölge olmasıdır: kümedeki bir noktanın çevresinde yeterince komşu bulunur ve bir noktadan diğerine komşudan komşuya geçerek ulaşılabilir. Bunu iki parametreyle ve üç nokta türüyle tanımlar.

- **eps (ε)**: bir noktanın komşuluğunun yarıçapı. İki nokta arasındaki uzaklık eps'ten küçük ya da eşitse birbirlerinin komşusudur.
- **minPts**: bir noktanın yoğun bir bölgenin içinde sayılması için komşuluğunda bulunması gereken en az nokta sayısı (noktanın kendisi dahil). scikit-learn'de bu parametrenin adı `min_samples`'dır.
- **Çekirdek nokta (core point)**: eps yarıçaplı komşuluğunda en az minPts nokta bulunan noktadır.
- **Sınır noktası (border point)**: kendisi çekirdek değildir ama bir çekirdek noktanın komşuluğundadır; kümenin kenarında yer alır.
- **Gürültü noktası (noise point)**: ne çekirdektir ne de herhangi bir çekirdeğin komşusudur.

Algoritma bir çekirdek noktadan başlar, onun komşularını kümeye ekler; eklenen komşulardan çekirdek olanların komşularını da ekler ve bu genişleme duruncaya kadar sürer. Ortaya çıkan küme, birbirine komşuluk zinciriyle bağlı bütün çekirdek noktalar ile onların sınır noktalarıdır. Sonra henüz bir kümeye girmemiş başka bir çekirdek noktadan yeni bir küme başlar. Hiçbir kümeye girmeyen noktalar gürültü olarak kalır.

### Çözümlü örnek: bir otoyoldaki kaza kara noktaları

Bir otoyolun 10 km'lik bir kesiminde bir yıl içinde 10 kaza kaydedilmiş. Kazaların kilometre konumları A 1,0; B 1,3; C 1,6; D 1,9; E 2,3; F 4,0; G 6,0; H 6,2; I 6,4 ve J 9,9. Amaç, kazaların yoğunlaştığı **kara noktaları** bulmak. eps = 0,5 km ve minPts = 3 seçelim: bir noktanın 500 metre çevresinde kendisiyle birlikte en az 3 kaza varsa o nokta yoğun bir bölgenin içindedir.

| Kaza | km | 0,5 km içindeki kazalar (kendisi dahil) | Sayı | Tür |
|---|---|---|---|---|
| A | 1,0 | A, B | 2 | Sınır (B çekirdek ve A onun komşusu) |
| B | 1,3 | A, B, C | 3 | Çekirdek |
| C | 1,6 | B, C, D | 3 | Çekirdek |
| D | 1,9 | C, D, E | 3 | Çekirdek |
| E | 2,3 | D, E | 2 | Sınır (D'nin komşusu) |
| F | 4,0 | F | 1 | Gürültü |
| G | 6,0 | G, H, I | 3 | Çekirdek |
| H | 6,2 | G, H, I | 3 | Çekirdek |
| I | 6,4 | G, H, I | 3 | Çekirdek |
| J | 9,9 | J | 1 | Gürültü |

B, C ve D çekirdektir ve birbirinin komşusudur; bu yüzden aynı kümededir. A ve E çekirdek değildir ama sırasıyla B ve D'nin komşusu oldukları için bu kümeye sınır noktası olarak katılır. G, H ve I ikinci kümeyi oluşturur. Sonuç iki kara noktadır: 1,0–2,3 km arası (5 kaza) ve 6,0–6,4 km arası (3 kaza). 4,0 ve 9,9. kilometredeki kazalar tek başlarına olduğu için gürültü sayılır; bu, o noktalarda kaza olmadığı anlamına gelmez, sadece kaza yoğunluğu olmadığı anlamına gelir. Küme sayısını hiç vermediğimiz halde DBSCAN iki küme buldu.

Aynı veriye K-Means'i $k = 2$ ile uygulasaydık, 4,0 ve 9,9. kilometredeki tekil kazalar da bir kümeye girmek zorunda kalırdı ve ikinci kümenin merkezi 9,9'a doğru kayardı.

**Kısaca:** DBSCAN, eps yarıçapında en az minPts komşusu olan noktaları çekirdek sayar, birbirine komşu çekirdekleri tek kümede birleştirir, kenardaki noktaları sınır olarak ekler ve geri kalan noktaları gürültü olarak bırakır.

## eps ve minPts nasıl seçilir?

DBSCAN'in sonucu bu iki parametreye çok duyarlıdır ve ikisinin de birimi veriye bağlıdır. Bu yüzden önce özellikleri ölçeklemek, sonra parametreleri verinin kendisine bakarak seçmek gerekir.

**minPts** için yaygın bir başlangıç, veri boyutunun iki katıdır ($2 \times d$; iki boyutlu veri için 4). Sander ve arkadaşlarının (1998) önerdiği ve Schubert ve arkadaşlarının (2017) yeniden incelediği bu kural, minPts'in en az $d + 1$ olmasını ve gürültülü ya da büyük verilerde daha büyük seçilmesini önerir. Büyük minPts daha az ama daha sağlam küme verir; minPts = 2 ise single linkage hiyerarşik kümelemeyi belli bir yükseklikten kesmekle neredeyse aynı sonucu verir.

**eps** için en çok kullanılan araç **k-uzaklık grafiğidir (k-distance plot)**: her noktanın $k$. en yakın komşusuna (burada $k = $ minPts $- 1$) uzaklığı hesaplanır, bu uzaklıklar küçükten büyüğe sıralanıp çizilir. Küme içindeki noktaların $k$. komşusu yakındır, gürültü noktalarınınki ise uzaktır; bu yüzden eğri bir yerde aniden dikleşir. Bu "dirsek" noktasındaki uzaklık eps için iyi bir adaydır. Aşağıdaki simülasyonda DBSCAN seçildiğinde alttaki grafik budur.

Bu kuralların hiçbiri kesin değildir. Yoğunluğu çok farklı kümeler bulunduğunda k-uzaklık grafiğinde birden fazla dirsek görülür ve tek bir eps hepsine uymaz: küçük eps seyrek kümeyi gürültüye çevirir, büyük eps yoğun ve yakın kümeleri birleştirir.

### HDBSCAN ve OPTICS: tek bir eps seçmek zorunda kalmamak

**HDBSCAN (Hierarchical DBSCAN)**, DBSCAN'i olası bütün eps değerleri için çalıştırıp bunları bir küme ağacında birleştiren ve her bölgede en kararlı kümeleri seçen bir algoritmadır (Campello ve arkadaşları, 2013). Kullanıcıdan eps yerine en küçük küme boyutunu (`min_cluster_size`) ister; bu yüzden yoğunluğu farklı kümelerde DBSCAN'den daha kolay kullanılır. scikit-learn 1.3 sürümünden beri `sklearn.cluster.HDBSCAN` olarak bulunur.

**OPTICS**, noktaları yoğunluk yapısını yansıtan bir sıraya dizen ve her nokta için bir "ulaşılabilirlik uzaklığı" hesaplayan bir yöntemdir. Bu uzaklıkların çizimi, farklı eps değerlerinde hangi kümelerin oluşacağını tek bir grafikte gösterir.

**Kısaca:** minPts için $2 \times d$ ile başla, eps'i k-uzaklık grafiğindeki dirsekten seç; kümelerin yoğunluğu çok farklıysa tek bir eps yetmez ve HDBSCAN daha uygun bir seçimdir.

## Spektral kümeleme ve affinity propagation

Şekli takip eden kümeleri bulmanın DBSCAN'den başka iki yaygın yolu daha vardır. İkisi de veriyi bir **benzerlik grafı** olarak görür: her nokta bir düğüm, iki nokta arasındaki benzerlik ise aralarındaki kenarın ağırlığıdır.

### Spektral kümeleme: grafı en zayıf yerinden kesmek

**Spektral kümeleme (spectral clustering)**, verinin benzerlik grafını, kesilen kenarların toplam ağırlığı en küçük olacak biçimde parçalara ayırmayı amaçlayan ve bunu grafın Laplacian matrisinin özvektörleriyle yapan bir kümeleme yöntemidir. Önce her nokta yalnızca en yakın komşularına bağlanır; böylece bir hilal boyunca uzanan noktalar birbirine zincirle bağlı olur, iki hilal arasında ise neredeyse hiç kenar kalmaz. Sonra graf, en az kenarın kesildiği yerden ikiye ayrılır.

Grafın yapısı **Laplacian matrisiyle** özetlenir:

$$L = D - W, \qquad x^{\top} L\, x = \frac{1}{2}\sum_{i,j} w_{ij}\,(x_i - x_j)^2$$

**Terimler:**
- $W$: benzerlik (ağırlık) matrisi; $w_{ij}$, $i$ ve $j$ noktaları arasındaki kenarın ağırlığıdır, kenar yoksa 0'dır.
- $D$: köşegen derece matrisi; $D_{ii} = \sum_j w_{ij}$, yani $i$. düğüme bağlı kenarların toplam ağırlığı.
- $x$: her düğüme bir sayı veren bir vektör; kümelemede düğümün hangi tarafta olduğunu gösteren etiket gibi düşünülebilir.
- $x^{\top} L\, x$: komşu düğümlere farklı değerler vermenin "cezası". Güçlü bağlı iki düğüm ($w_{ij}$ büyük) farklı değerler alırsa ceza büyür.

Bu ikinci eşitlik yöntemin neden çalıştığını açıklar. Düğümlere $+1$ ve $-1$ etiketleri verdiğimizde $x^{\top} L\, x$, iki taraf arasında kesilen kenarların ağırlığıyla orantılıdır; en iyi kesimi bulmak bu ifadeyi en küçük yapmak demektir. Etiketlerin $\pm 1$ olması şartıyla bu problem kombinatoryal ve çözmesi zordur. Spektral kümeleme şartı gevşetir: $x$'in herhangi bir gerçel değer almasına izin verir, sadece $\|x\| = 1$ ve $x$'in sabit vektöre dik olmasını ister (sabit vektör, herkese aynı etiketi veren anlamsız çözümdür ve cezası sıfırdır). Bu gevşetilmiş problemin çözümü, $L$'nin **ikinci en küçük özdeğerine ait özvektörüdür** (Fiedler vektörü). Bu özvektörün işaretleri iki kümeyi verir. $k$ küme için ilk $k$ özvektör yan yana konup her noktanın bu $k$ boyutlu temsiline K-Means uygulanır (von Luxburg, 2007).

**Küçük bir örnek.** Dört nokta düşünelim: A ile B birbirine çok benzer (ağırlık 1), C ile D de öyle (ağırlık 1), B ile C arasında ise zayıf bir bağ var (ağırlık 0,1). Laplacian matrisinin köşegeninde dereceler (1; 1,1; 1,1; 1) bulunur. Özdeğerleri 0; 0,095; 2 ve 2,105'tir. İkinci özdeğere ait özvektör yaklaşık $(0{,}52;\ 0{,}47;\ -0{,}47;\ -0{,}52)$'dir: A ve B pozitif, C ve D negatif değer alır ve grafı tek zayıf kenarından, B–C arasından keser. İkinci özdeğerin küçük olması (0,095), grafın ucuz bir kesimle ikiye ayrılabildiğini gösterir.

Spektral kümelemenin en önemli parametreleri benzerlik grafının nasıl kurulduğudur: en yakın komşu sayısı (`n_neighbors`) ya da Gaussian benzerlikteki genişlik (`gamma`). Komşu sayısı çok küçükse graf parçalara ayrılır, çok büyükse hilaller arasında kenarlar oluşur. Ayrıca özvektör hesabı büyük veride pahalıdır; birkaç on bin noktanın üzerinde seyrek matrisler ve yaklaşık özvektör yöntemleri gerekir.

### Affinity propagation: örnekleri kendi temsilcilerini seçmeye bırakmak

**Affinity propagation**, her kümeyi verideki gerçek bir örnekle (temsilci, exemplar) temsil eden ve hangi örneklerin temsilci olacağını, noktalar arasında gidip gelen mesajlarla belirleyen bir kümeleme algoritmasıdır (Frey ve Dueck, 2007). Küme sayısını istemez; her noktanın temsilci olmaya ne kadar istekli olduğunu gösteren **preference** değeri dolaylı olarak küme sayısını belirler.

Algoritma iki tür mesajı tekrar tekrar günceller:

$$r(i,k) = s(i,k) - \max_{k' \neq k}\big[a(i,k') + s(i,k')\big], \qquad a(i,k) = \min\Big(0,\ r(k,k) + \sum_{i' \notin \{i,k\}} \max\big(0, r(i',k)\big)\Big)$$

**Terimler:**
- $s(i,k)$: $i$ noktasının $k$ noktasına benzerliği; genellikle eksi kare uzaklık. $s(k,k)$, $k$'nın preference değeridir.
- $r(i,k)$ (responsibility): $i$'nin $k$'ya gönderdiği mesaj; "$k$, benim temsilcim olmaya diğer adaylardan ne kadar daha uygun?"
- $a(i,k)$ (availability): $k$'nın $i$'ye gönderdiği mesaj; "Diğer noktalar da beni temsilci olarak destekliyor, sen de beni seçebilirsin." Kendi için $a(k,k) = \sum_{i' \neq k} \max(0, r(i',k))$ olarak hesaplanır.

Mesajlar dengeye geldiğinde, $a(i,k) + r(i,k)$ toplamını en büyük yapan $k$, $i$ noktasının temsilcisidir. Preference ne kadar büyükse (sıfıra ne kadar yakınsa) o kadar çok nokta temsilci olmaya istekli olur ve küme sayısı artar. Varsayılan değer benzerliklerin medyanıdır. Mesajların salınım yapmasını önlemek için her güncelleme eski değerle karıştırılır (`damping`, 0,5 ile 1 arası).

Affinity propagation, merkezin gerçek bir örnek olmasının istendiği durumlarda kullanışlıdır: bir haber kümesini temsil eden gerçek bir haber ya da bir müşteri segmentini temsil eden gerçek bir müşteri gibi. Bunun bedeli $n \times n$ benzerlik ve mesaj matrisleridir; birkaç bin noktanın üzerinde yavaşlar.

**Kısaca:** spektral kümeleme benzerlik grafını en zayıf yerinden keser ve bunu Laplacian'ın özvektörleriyle yapar; affinity propagation ise mesajlaşma yoluyla her kümeye gerçek bir örneği temsilci seçer ve küme sayısını preference değerinden çıkarır.

Aşağıdaki kod iki yöntemi kısaca dener: spektral kümelemeyi hilal ve iç içe halka verilerinde K-Means ile karşılaştırır, affinity propagation'ın bulduğu küme sayısının preference değerine nasıl bağlı olduğunu gösterir.

```python
import numpy as np, warnings
from sklearn.datasets import make_moons, make_circles, make_blobs
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, SpectralClustering, AffinityPropagation
from sklearn.metrics import adjusted_rand_score as ari
warnings.filterwarnings("ignore")

# Spektral kümeleme: şekli takip eden kümelerde K-Means ile karşılaştırma
for ad, (X, y) in {"hilaller": make_moons(400, noise=0.06, random_state=0),
                   "iç içe halkalar": make_circles(400, factor=0.45, noise=0.05, random_state=0)}.items():
    X = StandardScaler().fit_transform(X)
    km = round(ari(y, KMeans(2, n_init=10, random_state=0).fit_predict(X)), 2) + 0.0
    sc = ari(y, SpectralClustering(2, affinity="nearest_neighbors", n_neighbors=10, random_state=0).fit_predict(X))
    print(f"{ad:16s} K-Means ARI {km:.2f} | spektral kümeleme ARI {sc:.2f}")

# Affinity propagation: küme sayısını 'preference' belirler
X, y = make_blobs(300, centers=4, cluster_std=0.7, random_state=3)
S = -((X[:, None] - X[None]) ** 2).sum(-1)                     # benzerlik: eksi kare uzaklık
for ad, pref in [("benzerliklerin medyanı (varsayılan)", np.median(S)), ("minimum benzerlik", S.min()), ("medyanın 10 katı", 10 * np.median(S)), ("medyanın onda biri", 0.1 * np.median(S))]:
    ap = AffinityPropagation(preference=pref, damping=0.9, random_state=0, max_iter=2000).fit(X)
    print(f"preference = {ad:36s}: {len(ap.cluster_centers_indices_):2d} küme, ARI {ari(y, ap.labels_):.2f}")
```

Çıktı:

```
hilaller         K-Means ARI 0.47 | spektral kümeleme ARI 1.00
iç içe halkalar  K-Means ARI 0.00 | spektral kümeleme ARI 1.00
preference = benzerliklerin medyanı (varsayılan) :  4 küme, ARI 1.00
preference = minimum benzerlik                   :  4 küme, ARI 1.00
preference = medyanın 10 katı                    :  4 küme, ARI 1.00
preference = medyanın onda biri                  : 16 küme, ARI 0.34
```

Spektral kümeleme iki veride de grupları tam buldu (ARI 1,00); K-Means hilallerde 0,47'de kaldı, iç içe halkalarda ise hiç başarılı olamadı (0,00), çünkü iki halkanın merkezi aynı noktadadır ve hiçbir düz sınır onları ayıramaz. Affinity propagation, dört ayrık kümeden oluşan veride preference geniş bir aralıkta (en küçük benzerlikten medyana kadar) değişirken hep 4 küme buldu. Preference sıfıra yaklaştırılınca (medyanın onda biri) her nokta temsilci olmaya daha istekli hale geldi ve küme sayısı 16'ya çıktı.

**Kısaca:** şekli takip eden kümeler için DBSCAN'e ek olarak spektral kümeleme güçlü bir seçenektir; affinity propagation ise merkezlerin gerçek örnekler olmasını istediğin ve küme sayısını bilmediğin durumlarda kullanılır.

## Kaynaklar nerede ayrışıyor?

Hiyerarşik kümeleme ve DBSCAN'in farklı kütüphanelerde farklı adlarla ya da farklı tanımlarla uygulanması, aynı verinin farklı sonuçlar vermesine yol açabilir.

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Ward'ın yüksekliği | SciPy birleşme yüksekliğini $\sqrt{2\Delta}$ olarak verir; ders kitapları çoğu zaman $\Delta$'nın kendisini anlatır | Kümeler aynı çıkar, sadece dendrogramın dikey ekseni farklıdır |
| R'de `ward.D` ve `ward.D2` | `hclust` fonksiyonunun eski `ward.D` seçeneği, Ward formülünü kare alınmamış uzaklıklara uygular ve gerçek Ward kriterini uygulamaz (Murtagh ve Legendre, 2014) | R'de `ward.D2` kullan |
| minPts'e noktanın kendisi dahil mi? | Ester ve arkadaşlarının (1996) orijinal tanımı, scikit-learn ve R'nin `dbscan` paketi noktanın kendisini sayar; bazı ders anlatımları ve eski uygulamalar saymaz | Başka bir kaynaktan parametre alırken bir fark olup olmadığını kontrol et |
| Sınır noktalarının ataması | Bir sınır noktası iki kümenin çekirdeğine komşuysa hangi kümeye gireceği verinin işlenme sırasına bağlıdır | Bu fark genellikle birkaç noktayı etkiler; sonucu tekrarlanabilir kılmak için verinin sırasını sabit tut |
| Bölücü hiyerarşik kümeleme | Ders kitapları birleştirici ve bölücü türleri birlikte anlatır; scikit-learn ve SciPy yalnızca birleştiriciyi sunar | Bölücü tür (DIANA) gerekiyorsa R'nin `cluster` paketini kullan |

**Kısaca:** Ward ve minPts kütüphaneden kütüphaneye biraz farklı tanımlanır; R'de `ward.D2` kullanmak ve minPts'in noktanın kendisini sayıp saymadığına bakmak çoğu tutarsızlığı açıklar.

## Hangi yöntem ne zaman?

Üç yöntem farklı varsayımlarla çalıştığı için birinin her zaman diğerlerinden iyi olduğu söylenemez. Seçimi verinin şekli, gürültü olup olmadığı ve veri büyüklüğü belirler.

| Durum | K-Means | Hiyerarşik (Ward) | Hiyerarşik (single) | DBSCAN / HDBSCAN |
|---|---|---|---|---|
| Küme sayısı önceden bilinmeli mi? | Evet | Hayır, ağaçtan seçilir | Hayır, ağaçtan seçilir | Hayır |
| Yuvarlak olmayan kümeler | Bulamaz | Bulamaz | Bulur | Bulur |
| Gürültü ve aykırı değerler | Her noktayı bir kümeye koyar | Her noktayı bir kümeye koyar | Tek noktalık kümeler oluşturur | Gürültü olarak ayırır |
| Kümeleri bağlayan ince köprüler | Etkilenmez | Etkilenmez | Kümeleri birleştirir | minPts küçükse birleştirir |
| Yoğunluğu farklı kümeler | Kısmen | Kısmen | Kötü | DBSCAN kötü, HDBSCAN iyi |
| Büyük veri | Milyonlarca satır | Birkaç on bin satır | Birkaç on bin satır | Uzaysal indeksle yüz binlerce satır |

Hiyerarşik kümelemenin büyük veride yavaşlamasının nedeni uzaklık matrisidir. 100 bin örnek için bu matriste $10^{10}$ değer bulunur; her biri 8 bayt tutan sayılarla yaklaşık 80 GB bellek gerekir (simetrik olduğu için yarısı saklansa bile 40 GB). Bu durumda çözüm, örneklemden bir ağaç kurmak, scikit-learn'deki `connectivity` parametresiyle her noktanın sadece yakın komşularıyla birleşmesine izin vermek ya da BIRCH veya HDBSCAN gibi ölçeklenebilir yöntemlere geçmektir.

**Kısaca:** yuvarlak ve gürültüsüz kümeler için K-Means ya da Ward; serbest biçimli kümeler ve gürültü için DBSCAN; yoğunluğu farklı kümeler için HDBSCAN; iç içe yapıyı görmek istendiğinde dendrogram en uygun araçtır.

## Simülasyon: aynı veride iki farklı bakış

Simülasyonda beş veri kümesi üzerinde dört hiyerarşik bağlantı türünü ve DBSCAN'i karşılaştırabilirsin. Hiyerarşik yöntemlerde altta dendrogram ve kesim çizgisi, DBSCAN'de k-uzaklık grafiği ve seçilen eps görünür. ARI göstergesi bulunan kümelerin gerçek gruplarla uyumunu ölçer; gürültü sayılan her nokta burada ayrı bir tekil küme olarak değerlendirilir, böylece her şeyi gürültüye atmak yüksek puan getirmez.

<!-- sim -->

Denemeye değer birkaç şey (aşağıdaki sayılar her ayar için 10 farklı veri üzerinden ortalamadır):

- **İç içe hilaller:** single linkage ortalama 0,82 ARI ile hilalleri bulur, ama bazı verilerde yalnızca bir uzak noktayı ayrı küme yapıp başarısız olur (en kötü denemede 0,03). Complete, average ve Ward 0,27–0,34 arasında kalır. DBSCAN (eps 0,5, minPts 5) 0,93'e ulaşır. eps'i 0,3'e indirince hilaller parçalanır ve ARI 0,26'ya düşer.
- **İnce bir köprüyle bağlı iki küme:** single linkage ve DBSCAN (minPts 5) köprü üzerinden iki kümeyi birleştirir (ARI 0). Ward ve average köprüye rağmen kümeleri ayırır (ARI 1,00). DBSCAN'de minPts'i 10'a çıkarınca köprü kopar ve ARI 0,74 olur; kümelerin kenarındaki bazı noktalar da gürültüye düştüğü için tam puan alınmaz.
- **Yoğunluğu farklı kümeler:** DBSCAN'de eps 0,3 iken dağınık kümenin çoğu gürültü sayılır (ARI 0,65). eps 0,8'de ARI 0,92'ye çıkar, ama bazı verilerde eps büyüdükçe yakın kümeler birleşir. Ward bu veride 0,99 ile en iyisidir.
- **Dağınık gürültülü kümeler:** single linkage gürültü noktalarını ayrı kümeler yaptığı için $k = 3$ ile ARI 0,23'te kalır. DBSCAN 25 gürültü noktasının çoğunu gri çarpıyla ayırır ve ARI 0,95 olur.

**Kısaca:** single linkage ve DBSCAN şekli takip eder ama köprülerle kümeleri birleştirebilir; Ward ve average köprülere ve gürültüye dayanıklıdır ama yuvarlak olmayan kümeleri bölmek zorunda kalır.

## Python ile

Üç deney yaptık. Birincisinde üç farklı yapıdaki yapay veride (iç içe hilaller, yoğunluğu farklı kümeler ve ince bir köprüyle bağlı iki küme) yedi yöntemi gerçek gruplarla uyumlarına (ARI) göre karşılaştırdık. İkincisinde hilal verisinde DBSCAN'in eps değerini değiştirerek sonucun ne kadar değiştiğine baktık ve k-uzaklık değerlerinin yüzdeliklerini hesapladık. Üçüncüsünde, standartlaştırılmış şarap verisinde dört bağlantı türünün kofenetik korelasyonunu hesapladık.

```python
import numpy as np, pandas as pd, warnings
from sklearn.datasets import make_moons, make_blobs, load_wine
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN, HDBSCAN
from sklearn.neighbors import NearestNeighbors
from sklearn.metrics import adjusted_rand_score as ari
from scipy.cluster.hierarchy import linkage, cophenet
from scipy.spatial.distance import pdist
warnings.filterwarnings("ignore")
rng = np.random.default_rng(0)

# Üç veri: iç içe hilaller, yoğunluğu farklı kümeler, iki küme arasında ince bir köprü
Xm, ym = make_moons(400, noise=0.06, random_state=0)
Xd, yd = make_blobs([300, 300, 60], centers=[[0, 0], [4, 0], [2, 4]], cluster_std=[0.3, 1.2, 0.3], random_state=1)
Xb, yb = make_blobs([200, 200], centers=[[0, 0], [6, 0]], cluster_std=0.6, random_state=2)
kopru = np.c_[np.linspace(0.8, 5.2, 25), rng.normal(0, 0.05, 25)]
Xb, yb = np.r_[Xb, kopru], np.r_[yb, -np.ones(25)]          # köprü noktaları değerlendirmeye girmez
veriler = {"hilaller": (Xm, ym, 2, 0.2), "farklı yoğunluk": (Xd, yd, 3, 0.5), "köprülü iki küme": (Xb, yb, 2, 0.5)}

satirlar = {}
for ad, (X, y, k, eps) in veriler.items():
    X = StandardScaler().fit_transform(X)
    modeller = {"K-Means": KMeans(k, n_init=10, random_state=0),
                **{f"hiyerarşik, {l}": AgglomerativeClustering(k, linkage=l) for l in ["single", "complete", "average", "ward"]},
                "DBSCAN": DBSCAN(eps=eps * X.std(), min_samples=5), "HDBSCAN": HDBSCAN(min_cluster_size=15)}
    m = y >= 0
    satirlar[ad] = {n: ari(y[m], M.fit_predict(X)[m]) for n, M in modeller.items()}
print("ARI (1 = gerçek gruplarla tam uyum)")
print((pd.DataFrame(satirlar).round(2) + 0.0).to_string())

# DBSCAN için eps seçimi: her noktanın 5. en yakın komşusuna uzaklığı (k-distance)
X = StandardScaler().fit_transform(Xm)
d5 = np.sort(NearestNeighbors(n_neighbors=5).fit(X).kneighbors(X)[0][:, -1])
print("\nhilaller, 5. komşu uzaklığının yüzdelikleri:", {p: round(float(np.percentile(d5, p)), 3) for p in [50, 90, 95, 99, 100]})
for eps in [0.05, 0.1, 0.2, 0.4, 0.8]:
    lab = DBSCAN(eps=eps, min_samples=5).fit_predict(X)
    print(f"eps={eps:4}: küme sayısı {lab.max() + 1}, gürültü %{100 * np.mean(lab == -1):4.1f}, ARI {ari(ym, lab):.2f}")

# Hangi bağlantı uzaklıkları en iyi korur? Kofenetik korelasyon, şarap verisi
Xw = StandardScaler().fit_transform(load_wine().data)
print("\nkofenetik korelasyon (şarap, standartlaştırılmış):",
      {l: round(float(cophenet(linkage(Xw, l), pdist(Xw))[0]), 3) for l in ["single", "complete", "average", "ward"]})

# Farklı yoğunlukta tek bir eps yetmez: geniş bir eps aralığında DBSCAN'in en iyi sonucu
X = StandardScaler().fit_transform(Xd)
sonuc = [(eps, ari(yd, DBSCAN(eps=eps, min_samples=5).fit_predict(X))) for eps in np.round(np.arange(0.05, 1.0, 0.05), 2)]
eps_iyi, ari_iyi = max(sonuc, key=lambda t: t[1])
print(f"\nfarklı yoğunluk: DBSCAN'in 0,05-0,95 arasındaki en iyi eps'i {eps_iyi}, ARI {ari_iyi:.2f}; HDBSCAN ARI {ari(yd, HDBSCAN(min_cluster_size=15).fit_predict(X)):.2f}")
```

Çıktı:

```
ARI (1 = gerçek gruplarla tam uyum)
                      hilaller  farklı yoğunluk  köprülü iki küme
K-Means                   0.47             0.84               1.0
hiyerarşik, single        1.00             0.25               0.0
hiyerarşik, complete      0.43             0.67               0.0
hiyerarşik, average       0.61             0.25               1.0
hiyerarşik, ward          0.61             0.80               1.0
DBSCAN                    1.00             0.25               0.0
HDBSCAN                   0.99             0.81               0.7

hilaller, 5. komşu uzaklığının yüzdelikleri: {50: 0.097, 90: 0.161, 95: 0.188, 99: 0.262, 100: 0.297}
eps=0.05: küme sayısı 6, gürültü %91.8, ARI 0.00
eps= 0.1: küme sayısı 28, gürültü %21.0, ARI 0.05
eps= 0.2: küme sayısı 2, gürültü % 0.2, ARI 1.00
eps= 0.4: küme sayısı 2, gürültü % 0.0, ARI 1.00
eps= 0.8: küme sayısı 1, gürültü % 0.0, ARI 0.00

kofenetik korelasyon (şarap, standartlaştırılmış): {'single': 0.544, 'complete': 0.592, 'average': 0.759, 'ward': 0.662}

farklı yoğunluk: DBSCAN'in 0,05-0,95 arasındaki en iyi eps'i 0.25, ARI 0.83; HDBSCAN ARI 0.81
```

Sonuçları şöyle okuyabiliriz:

1. **Her veri yapısında farklı bir yöntem öne çıkıyor.** İç içe hilallerde single linkage (1,00), DBSCAN (1,00) ve HDBSCAN (0,99) hilalleri tam buluyor; K-Means ve Ward gibi yuvarlak kümeler arayan yöntemler 0,47–0,61'de kalıyor. Köprülü veride tablo tersine dönüyor: K-Means, average ve Ward 1,00 alırken single linkage ve DBSCAN köprü üzerinden iki kümeyi birleştirip 0'a düşüyor. Hiçbir yöntem üç veride birden en iyi değil.
2. **HDBSCAN en dengeli sonucu veriyor.** Üç veride de en az 0,70 alan tek yöntem HDBSCAN. Yoğunluğu farklı kümelerde, eps = 0,5 ile 0,25'te kalan DBSCAN'e göre büyük fark yaratıyor (0,81).
3. **DBSCAN'in eps'i doğru seçilirse HDBSCAN kadar iyi olabiliyor, ama bu seçim kolay değil.** Yoğunluğu farklı veride 0,05 ile 0,95 arasındaki eps değerlerini tek tek denediğimizde en iyi sonuç eps = 0,25'te 0,83 çıktı; bu HDBSCAN'den biraz yüksek. Ancak bu eps'i bulmak için gerçek grupları bilmemiz gerekti; gerçek bir kümeleme probleminde bu bilgi yoktur. HDBSCAN aynı sonuca yakın bir değere eps seçmeden ulaştı.
4. **eps için güvenli aralık dar.** Hilal verisinde eps 0,1 iken veri 28 küçük kümeye bölünüyor ve noktaların %21'i gürültü sayılıyor; eps 0,8 iken iki hilal tek kümede birleşiyor. Doğru sonucu veren 0,2–0,4 aralığı, 5. komşu uzaklıklarının %95–%100 yüzdeliklerine (0,19–0,30) denk geliyor; bu da k-uzaklık grafiğindeki dirseğin neden iyi bir eps tahmini olduğunu gösteriyor.
5. **Kofenetik korelasyonda average bağlantı önde.** Şarap verisinde average linkage'ın dendrogramı orijinal uzaklıkları en iyi koruyor (0,76), Ward 0,66, complete 0,59, single 0,54'te kalıyor. Average linkage zaten ortalama uzaklığı kullandığı için bu ölçütte genellikle öne çıkar. Bu, Ward'ın kümelerinin kötü olduğu anlamına gelmez; sadece ağacın yüksekliklerinin uzaklıkları daha az sadık yansıttığını gösterir.

**Kısaca:** veri yapısını bilmeden tek bir yöntem seçmek risklidir; birkaç yöntemi denemek ve sonuçları görselleştirmek gerekir. Yoğunluk farklılıkları olan verilerde HDBSCAN, eps seçme zorunluluğunu ortadan kaldırdığı için iyi bir başlangıç noktasıdır.

## Sık görülen sorunlar ve nasıl çözülür?

**DBSCAN bütün noktaları gürültü sayıyor ya da tek bir küme buluyor.** eps veriye göre çok küçük ya da çok büyüktür. Önce özellikleri standartlaştır, ardından k-uzaklık grafiğini çizip eps'i dirsekten seç. Hâlâ ara bir değer bulunamıyorsa kümelerin yoğunlukları çok farklıdır; HDBSCAN'e geç.

**Single linkage tek noktalık kümeler üretiyor.** Single linkage, en uzaktaki aykırı noktayı en son birleştirdiği için dendrogramı yukarıdan kesince bu nokta tek başına bir küme olarak kalır. Önce aykırı değerleri ayıkla ya da average veya Ward bağlantısına geç. Şekli takip etme yeteneği gerekiyorsa DBSCAN ya da HDBSCAN aynı işi gürültüyü ayırarak yapar.

**İki ayrı küme ince bir nokta dizisiyle birleşiyor.** Bu, zincirleme etkisidir (chaining) ve single linkage ile küçük minPts'li DBSCAN'de görülür. DBSCAN'de minPts'i artır; hiyerarşik kümelemede average ya da Ward bağlantısını dene. HDBSCAN'de `min_samples` değerini artırmak da köprü noktalarını gürültüye çevirir.

**Hiyerarşik kümeleme bellek hatası veriyor.** Uzaklık matrisi örnek sayısının karesiyle büyür. Rastgele bir örneklemde ağacı kurup kalan noktaları en yakın kümeye ata, `connectivity` parametresiyle sadece komşu noktaların birleşmesine izin ver ya da HDBSCAN veya BIRCH gibi ölçeklenebilir yöntemlere geç.

**Dendrogram nereden kesileceğini açıkça göstermiyor.** Belirgin bir uzun boşluk yoksa verinin net bir küme yapısı olmayabilir. Birkaç farklı kesim seviyesi için [silhouette ve benzeri ölçütleri](#kume-kalitesi) hesapla; iş açısından anlamlı bir küme sayısı varsa onu da değerlendir.

**Sonuç her çalıştırmada biraz değişiyor.** Hiyerarşik kümeleme deterministiktir; değişiklik genellikle eşit uzaklıklardan (bağlar) ya da verinin sırasından kaynaklanır. DBSCAN'de iki kümeye komşu olan sınır noktaları işlenme sırasına göre farklı kümelere girebilir. Verinin sırasını sabit tut ve farklılıkların kaç noktayı etkilediğine bak; genellikle çok azdır.

**Kısaca:** DBSCAN sorunlarının çoğu ölçekleme ve eps seçiminden, hiyerarşik kümeleme sorunlarının çoğu bağlantı türü ve veri büyüklüğünden kaynaklanır; HDBSCAN bu sorunların bir bölümünü birlikte çözer.

## Kendini sına

<details><summary>1. Üç noktanın uzaklıkları: A–B 2, A–C 6, B–C 5. Single ve complete linkage'da ikinci birleşmenin yüksekliği nedir?</summary>

İlk birleşme her ikisinde de {A, B} (uzaklık 2). Single linkage'da C'nin {A, B}'ye uzaklığı $\min(6, 5) = 5$, complete linkage'da $\max(6, 5) = 6$'dır. Yükseklikler sırasıyla 5 ve 6 olur.
</details>

<details><summary>2. Merkezleri (0, 0) ve (3, 4) olan, ikişer noktalı iki kümeyi Ward ile birleştirmenin maliyeti nedir?</summary>

$\Delta = \frac{2 \times 2}{2 + 2} \times (3^2 + 4^2) = 1 \times 25 = 25$. Küme içi kareler toplamı 25 artar.
</details>

<details><summary>3. Bir dendrogramda yatay eksende yan yana duran iki örnek, 8 yüksekliğinde birleşiyor. Bu iki örnek birbirine benziyor mu?</summary>

Yan yana durmaları bir şey söylemez; sıralama keyfidir. Benzerliği birleşme yüksekliği gösterir. 8, ağaçtaki diğer birleşmelere göre yüksekse bu iki örnek ancak çok geç, yani birbirine pek benzemedikleri halde aynı kümeye girmiştir.
</details>

<details><summary>4. DBSCAN'de eps = 1 ve minPts = 4. Bir noktanın 1 birim içinde kendisi dahil 3 nokta var ve bunlardan biri çekirdek nokta. Bu nokta nedir?</summary>

Komşu sayısı minPts'ten küçük olduğu için çekirdek değildir, ama bir çekirdek noktanın komşuluğunda olduğu için sınır noktasıdır. O çekirdek noktanın kümesine katılır.
</details>

<details><summary>5. Bir kredi kartı işlem verisinde dolandırıcılık şüphesi taşıyan nadir işlemleri bulmak istiyorsun. K-Means mi, DBSCAN mi?</summary>

DBSCAN daha uygundur. K-Means her işlemi bir kümeye koymak zorundadır; DBSCAN ise yoğun bölgelere uymayan işlemleri gürültü olarak ayırır. Gürültü sayılan işlemler incelenecek ilk adaylardır. Bu yaklaşım [anomali tespitinde](#anomali-yakinlik) daha ayrıntılı ele alınır.
</details>

<details><summary>6. R'de hclust(d, method = "ward.D") ile scikit-learn'deki Ward farklı sonuç verdi. Neden?</summary>

R'nin `ward.D` seçeneği Ward formülünü kare alınmamış uzaklıklara uyguladığı için gerçek Ward kriterini uygulamaz. scikit-learn ve SciPy gerçek Ward kriterini kullanır. R'de `ward.D2` seçildiğinde sonuçlar aynı olur.
</details>

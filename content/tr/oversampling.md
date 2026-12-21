## Bu konu neden var?

**Oversampling (aşırı örnekleme)**, dengesiz bir veri setinde azınlık sınıfının örnek sayısını, mevcut örnekleri kopyalayarak ya da onlardan yeni sentetik örnekler üreterek artırma işlemidir. Amaç, modelin eğitim sırasında azınlık sınıfını daha sık görmesini ve onu çoğunluk sınıfının içinde kaybetmemesini sağlamaktır.

[Imbalanced data](#dengesiz-veri) sayfası dengesizliğin üç ayrı sorununu (yanlış metrik, yanlış eşik ve az örnek) ve SMOTE'un temel fikrini anlatır. Bu sayfa oversampling ailesinin her üyesini tanımı, algoritması ve küçük bir el örneğiyle ayrıntılı olarak ele alır. Ama önce dürüst bir uyarı: oversampling çoğu zaman sanıldığı kadar faydalı değildir. Bu sayfanın teorik bölümü bunun nedenini türetir, deney bölümü de güçlü modellerde oversampling'in sıralama başarısını (PR-AUC) artırmadığını, olasılıkları ise bozduğunu gösterir. Bir yöntemi kullanmadan önce neyi değiştirdiğini ve neyi değiştirmediğini bilmek gerekir.

Bu sayfa boyunca bir üretim hattından örnek vereceğiz. Hattan geçen parçaların titreşim ve sıcaklık ölçümleri var; parçaların küçük bir kısmı kusurlu (azınlık), geri kalanı sağlam (çoğunluk). Elle çözülen örnekte 5 kusurlu ve 10 sağlam parça kullanacağız (değerler ölçeklenmiştir):

| Kusurlu | Titreşim | Sıcaklık | | Sağlam | Titreşim | Sıcaklık |
|---|---|---|---|---|---|---|
| A | 1,0 | 1,0 | | N1 | 3,5 | 3,0 |
| B | 2,0 | 1,0 | | N2 | 4,0 | 2,0 |
| C | 1,5 | 2,0 | | N3 | 4,5 | 3,5 |
| D | 2,8 | 2,0 | | N4 | 5,0 | 5,0 |
| E | 6,0 | 5,5 | | N5 | 6,0 | 4,5 |
| | | | | N6 | 6,5 | 6,0 |
| | | | | N7 | 7,0 | 5,0 |
| | | | | N8 | 5,5 | 6,5 |
| | | | | N9 | 7,5 | 7,0 |
| | | | | N10 | 3,0 | 4,0 |

A, B ve C kusurlu parçaların kendi bölgesindedir; D sağlam parçalara yakın bir sınır noktasıdır; E ise sağlam parçaların tam ortasında kalan, muhtemelen yanlış etiketlenmiş ya da çok sıra dışı bir parçadır.

**Kısaca:** oversampling azınlık sınıfını kopyalayarak ya da sentetik örneklerle büyütür. Ne kazandırdığını ve neyi bozduğunu anlamak için önce teorisine bakmak gerekir.

## Teori: oversampling aslında neyi değiştirir?

### Kopyalamak ağırlık vermektir

Bir modeli eğitmek, eğitim örnekleri üzerindeki ortalama kaybı en aza indirmektir (empirical risk minimization). Azınlık sınıfının her örneğini $w$ kez kopyalarsak amaç fonksiyonu şu olur:

$$\hat{R}_{\text{ROS}}(f) = \sum_{i:\,y_i = 0} \ell(f(x_i), 0) + w \sum_{i:\,y_i = 1} \ell(f(x_i), 1)$$

**Terimler:**
- $\ell(f(x_i), y_i)$: modelin $i$. örnekteki kaybı (örneğin log-loss).
- $w$: azınlık örneklerinin kopyalanma sayısı; dengeli bir veri için $w = n_0 / n_1$ (çoğunluk sayısının azınlık sayısına oranı).
- $\hat{R}_{\text{ROS}}$: kopyalanmış veride toplam kayıp.

Bu ifade, azınlık sınıfına $w$ ağırlığı veren **class weight** ile birebir aynıdır. Yani rastgele kopyalama (ROS), modelin kayıp fonksiyonu açısından sınıf ağırlığından başka bir şey değildir; tek farkı, kopyaların bellekte gerçekten yer kaplaması ve rastgele seçildiği için küçük bir varyans eklemesidir.

### Sınıf ağırlığı önsel olasılığı değiştirmektir

Bayes kuralına göre bir örneğin azınlık sınıfından olma olasılığı, sınıfın önsel oranı $\pi$ ve iki sınıfın yoğunlukları $f_1$, $f_0$ ile şöyle yazılır:

$$P(y = 1 \mid x) = \frac{\pi\, f_1(x)}{\pi\, f_1(x) + (1 - \pi)\, f_0(x)}$$

**Terimler:**
- $\pi$: azınlık sınıfının gerçek oranı (örneğimizde kusurlu oranı, örneğin %3).
- $f_1(x)$, $f_0(x)$: kusurlu ve sağlam parçaların özellik dağılımları; oversampling bunları (ROS'ta) değiştirmez.
- Sol taraf: modelin tahmin etmeye çalıştığı olasılık.

Veriyi azınlık oranı $\pi_s$ olacak şekilde yeniden örneklersek (örneğin $\pi_s = 0{,}5$), model aynı formülü $\pi$ yerine $\pi_s$ ile öğrenir. İki olasılığın odds'ları arasında basit bir bağ vardır:

$$\frac{p_s}{1 - p_s} = \frac{p}{1 - p}\cdot\frac{\pi_s/(1 - \pi_s)}{\pi/(1 - \pi)}$$

**Terimler:**
- $p$: gerçek dağılımdaki olasılık; $p_s$: yeniden örneklenmiş veride eğitilen modelin verdiği olasılık.
- Sağdaki kesir: önsel odds'ların oranı. $\pi = 0{,}03$ ve $\pi_s = 0{,}5$ için bu oran $1 / (0{,}03/0{,}97) \approx 32$'dir.

Bu eşitlikten iki önemli sonuç çıkar (Elkan, 2001; Saerens, Latinne ve Decaestecker, 2002). Birincisi, $p_s$ ile $p$ arasındaki dönüşüm monotondur; yani örnekleri sıralama biçimi değişmez ve ROC-AUC aynı kalır. İkincisi, $p_s$ odds ölçeğinde 32 kat şişmiştir; "0,5'ten büyükse kusurlu de" kuralı, gerçek olasılık ölçeğinde "0,03'ten büyükse kusurlu de" kuralına eşittir. Yani doğru belirlenmiş bir olasılık modeli ve sonsuz veri için oversampling **eşiği kaydırmaktan başka bir şey yapmaz**, ama olasılıkları bozar. Aynı eşik kaydırması, modeli hiç değiştirmeden doğrudan yapılabilir.

O zaman oversampling neden bazen işe yarar? Çünkü gerçekte model ne doğru belirlenmiştir ne de veri sonsuzdur. Ağaçlar yapraklarda en az örnek sayısı ister ve az sayıdaki azınlık örneği bir yaprağı dolduramaz; kNN'in komşuluğu az sayıda azınlık örneğini çoğunluğun içinde boğar; gradyanla eğitilen modeller nadir sınıfın gradyanını az görür. Sentetik örnekler ise ek olarak bir **düzenlileştirme** işlevi görür: azınlık örneklerinin çevresini doldurarak modelin tek tek noktaları ezberlemesini zorlaştırır. Bu, Chapelle ve diğerlerinin (2000) **vicinal risk minimization** fikridir: her eğitim örneği tek bir nokta değil, çevresindeki küçük bir bölge olarak düşünülür. SMOTE bu bölgeyi aynı sınıftan komşulara doğru uzanan doğru parçaları olarak tanımlar; derin öğrenmedeki mixup yöntemi ise aynı fikri sınıflar arası karışıma genişletir.

**Kısaca:** kopyalamak sınıf ağırlığıyla aynıdır, sınıf ağırlığı da önsel olasılığı değiştirmektir. Doğru bir olasılık modelinde bu sadece eşiği kaydırır ve olasılıkları bozar; fayda, modelin yapısal sınırlamalarından ve sentetik örneklerin düzenlileştirme etkisinden gelir.

## Random oversampling (ROS)

**Random oversampling**, azınlık sınıfından rastgele örnekleri, istenen sınıf oranına ulaşılana kadar yerine koyarak tekrar tekrar seçip veriye ekleyen yöntemdir. Yeni bilgi üretmez; sadece mevcut örneklerin ağırlığını artırır.

Örnekte 5 kusurlu parçayı 10'a çıkarmak için rastgele 5 tanesi yeniden eklenir; örneğin A, C, C, D ve E. Bu, A, D ve E'ye ağırlık 2, C'ye ağırlık 3, B'ye ağırlık 1 vermekle aynıdır. Beklenen değerde her kusurlu parçanın ağırlığı 2'dir; class weight ile $w = 2$ vermek aynı sonucu varyanssız verir.

ROS'un esnek modellerdeki sorunu **ezberdir**. Bir karar ağacı ya da 1-NN, aynı noktanın kopyalarını gördüğünde o noktanın etrafına çok küçük bir azınlık bölgesi çizer; bu bölge yeni veride genellemez. Gürültülü bir azınlık örneği (E gibi) kopyalandığında, modelin onu ciddiye alma ihtimali de artar.

## SMOTE

**SMOTE (Synthetic Minority Over-sampling Technique)**, her yeni azınlık örneğini, rastgele seçilen bir azınlık örneği ile onun en yakın $k$ azınlık komşusundan rastgele seçilen biri arasındaki doğru parçası üzerinde rastgele bir noktaya yerleştiren yöntemdir (Chawla ve diğerleri, 2002):

$$x_{\text{yeni}} = x_i + u\,(x_{nn} - x_i), \qquad u \sim \text{Uniform}(0, 1)$$

**Terimler:**
- $x_i$: rastgele seçilen bir azınlık örneği (tohum).
- $x_{nn}$: $x_i$'nin en yakın $k$ azınlık komşusundan rastgele seçilen biri. Komşular sadece azınlık sınıfı içinde aranır.
- $u$: 0 ile 1 arasında düzgün dağılmış rastgele sayı; yeni noktanın doğru parçası üzerindeki yeri. $u = 0$ tohumun kendisi, $u = 1$ komşunun kendisidir.

**Örnek.** $k = 2$ ile A'nın en yakın iki azınlık komşusu B (uzaklık 1) ve C'dir (1,12). A tohum, B komşu ve $u = 0{,}3$ seçilirse yeni nokta $(1{,}0 + 0{,}3 \times 1{,}0;\ 1{,}0 + 0{,}3 \times 0) = (1{,}3;\ 1{,}0)$ olur; kusurlu bölgenin içindedir. Ama E tohum seçilirse durum farklıdır. E'nin en yakın azınlık komşuları D (4,74) ve C'dir (5,70); ikisi de çok uzaktadır. E ile D arasında $u = 0{,}5$ ile üretilen nokta $(4{,}4;\ 3{,}75)$'tir ve N1 (3,5; 3,0) ile N3 (4,5; 3,5) gibi sağlam parçaların tam arasına düşer. SMOTE, "komşu" kelimesini uzaklıktan bağımsız kullanır: en yakın azınlık örneği ne kadar uzak olursa olsun aradaki boşluğu doldurur. Azınlık birkaç ayrı adadan oluşuyorsa ya da gürültü içeriyorsa, sentetik örnekler çoğunluğun bölgesine düşer.

### SMOTE dağılımı nasıl değiştirir?

Sentetik bir örnek her zaman iki azınlık örneğinin **dışbükey zarfı (convex hull)** içindedir, yani azınlığın kapladığı alanın dışına çıkamaz. Bunun bir sonucu, sentetik örneklerin orijinallerden daha az yayılmış olmasıdır. $x_i$ ve $x_{nn}$ aynı dağılımdan bağımsız iki nokta olsaydı (varyansları $\sigma^2$):

$$\operatorname{Var}(x_{\text{yeni}}) = \operatorname{Var}\big((1 - u)\,x_i + u\,x_{nn}\big) = \sigma^2\, E\big[(1 - u)^2 + u^2\big] = \sigma^2\left(\tfrac{1}{3} + \tfrac{1}{3}\right) = \tfrac{2}{3}\sigma^2$$

**Terimler:**
- $(1 - u)\,x_i + u\,x_{nn}$: SMOTE formülünün yeniden yazılmış hâli; iki noktanın ağırlıklı ortalaması.
- $E[(1 - u)^2] = E[u^2] = 1/3$: düzgün dağılımlı $u$ için.
- Sonuç: ortalama korunur, varyans üçte bir azalır.

Gerçekte $x_{nn}$ en yakın komşudur, yani $x_i$'ye bağımsız bir noktadan çok daha yakındır; varyans kaybı bu yüzden daha da büyüktür. Blagus ve Lusa (2013), SMOTE'un azınlığın varyansını küçülttüğünü ve sentetik örnekler arasında korelasyon yarattığını, yüksek boyutlu veride ise çoğu sınıflandırıcıya fayda sağlamadığını gösterir. Python bölümünde bir milyon örnekle ölçülen varyans 0,6673'tür (teori 0,6667).

**Kısaca:** SMOTE azınlık örnekleri arasındaki doğru parçalarına yeni noktalar koyar; kopyalamaktan daha çeşitlidir, ama komşu ne kadar uzak olursa olsun boşluğu doldurur, gürültüyü çoğaltır ve azınlığın varyansını küçültür.

## Borderline-SMOTE

**Borderline-SMOTE**, sentetik örnekleri sadece sınıf sınırına yakın, yani komşularının önemli bir kısmı çoğunluk sınıfından olan azınlık örneklerinden üreten SMOTE türevidir (Han, Wang ve Mao, 2005). Fikir şudur: sınıflandırıcının zorlandığı yer sınırdır; azınlığın güvenli iç bölgesine örnek eklemek bir şey kazandırmaz.

Algoritma her azınlık örneği için bütün veride (iki sınıf birlikte) en yakın $m$ komşuyu bulur ve bunlardan kaçının çoğunluk olduğunu ($m'$) sayar:

- $m' = m$ ise örnek **gürültüdür (noise)**: bütün komşuları çoğunluktur; ondan örnek üretilmez.
- $m/2 \le m' < m$ ise örnek **tehlikededir (danger)**: sınıf sınırındadır; sentetik örnekler sadece bunlardan üretilir.
- $m' < m/2$ ise örnek **güvenlidir (safe)**: azınlığın iç bölgesindedir; ondan da örnek üretilmez.

İki türü vardır. **Borderline-SMOTE 1**, tehlikedeki örnekleri tohum olarak kullanır ve SMOTE gibi sadece azınlık komşularına doğru interpolasyon yapar. **Borderline-SMOTE 2** ayrıca çoğunluk komşularına doğru da örnek üretir, ama $u$'yu $[0;\ 0{,}5]$ aralığından seçer; böylece yeni nokta tohuma, yani azınlık tarafına daha yakın kalır.

**Örnek.** $m = 3$ ile:

| Örnek | En yakın 3 komşu (uzaklık) | Çoğunluk sayısı $m'$ | Tür |
|---|---|---|---|
| A | B (1,00), C (1,12), D (2,06) | 0 | güvenli |
| B | A (1,00), C (1,12), D (1,28) | 0 | güvenli |
| C | B (1,12), A (1,12), D (1,30) | 0 | güvenli |
| D | N2 (1,20), N1 (1,22), B (1,28) | 2 | tehlikede |
| E | N6 (0,71), N5 (1,00), N4 (1,12) | 3 | gürültü |

Sadece D tehlikededir. Borderline-SMOTE 1, beş yeni kusurlu örneğin hepsini D ile onun azınlık komşuları (B ve C) arasına koyar; Python bölümünde üretilen noktalar (2,11; 1,14), (1,70; 2,00), (1,99; 2,00), (2,49; 1,62) ve (2,41; 2,00)'dir. E gürültü olarak ayıklandığı için onun etrafına hiç örnek konmaz. Borderline-SMOTE 2 ise ek olarak D'den N2'ye doğru, örneğin $u = 0{,}25$ ile $(2{,}8 + 0{,}25 \times 1{,}2;\ 2{,}0) = (3{,}1;\ 2{,}0)$ noktasını üretebilir; bu nokta sınırı çoğunluk tarafına doğru iter.

Yöntemin zayıf noktası, "tehlikede" kararının bir eşiğe dayanmasıdır: $m$ küçükse karar gürültülüdür, sınıflar çok iç içeyse azınlığın çoğu tehlikede ya da gürültü sayılır. Tehlikede hiç örnek yoksa yöntem hiç sentetik örnek üretmez.

## ADASYN

**ADASYN (Adaptive Synthetic Sampling)**, her azınlık örneği için üretilecek sentetik örnek sayısını, o örneğin ne kadar "zor" olduğuna göre ayarlayan yöntemdir (He, Bai, Garcia ve Li, 2008). Zorluk, örneğin en yakın $K$ komşusu içindeki çoğunluk oranıdır:

$$r_i = \frac{\Delta_i}{K}, \qquad \hat{r}_i = \frac{r_i}{\sum_j r_j}, \qquad g_i = \hat{r}_i \cdot G, \qquad G = (n_0 - n_1)\,\beta$$

**Terimler:**
- $\Delta_i$: $i$. azınlık örneğinin bütün veride en yakın $K$ komşusu içindeki çoğunluk örneği sayısı.
- $r_i$: zorluk oranı; 0 ise örnek tamamen azınlık bölgesinde, 1 ise tamamen çoğunluğun içindedir.
- $\hat{r}_i$: toplamı 1 olacak şekilde normalleştirilmiş zorluk; sentetik örneklerin örnekler arasında nasıl dağıtılacağını belirler.
- $G$: üretilecek toplam sentetik örnek sayısı; $n_0 - n_1$ sınıf farkı, $\beta \in [0, 1]$ istenen denge düzeyi ($\beta = 1$ tam denge).
- $g_i$: $i$. örnekten üretilecek sentetik örnek sayısı; her biri SMOTE formülüyle, azınlık komşularına doğru üretilir.

**Örnek.** $K = 3$ ve $G = 10 - 5 = 5$ ile zorluk oranları A, B ve C için 0, D için $2/3 = 0{,}667$, E için 1'dir. Normalleştirince D'ye 0,4, E'ye 0,6 düşer: D'den 2, E'den 3 sentetik örnek üretilir. Yani ADASYN en çok örneği, büyük olasılıkla yanlış etiketlenmiş olan E'nin etrafına koyar. Python bölümünde E'den üretilen üç nokta (5,82; 5,30), (4,77; 4,55) ve (3,85; 3,83)'tür; üçü de sağlam parçaların bölgesindedir.

ADASYN'in teorik gerekçesi, öğrenmenin zor bölgelerine daha çok kaynak ayırmaktır; bu fikir boosting'e benzer. Ama boosting'deki gibi ADASYN de "zor" ile "yanlış etiketlenmiş" arasındaki farkı göremez. Gürültülü veride ADASYN'in en kötü yöntem olması bu yüzden şaşırtıcı değildir; simülasyonda gürültülü veride sentetik örneklerin %64'ü çoğunluk bölgesine düşer.

## SMOTE-NC: sayısal ve kategorik değişkenler birlikte

SMOTE formülü sayısal değişkenler için tanımlıdır; "gece" ile "gündüz" arasında 0,3 oranında bir nokta yoktur. **SMOTE-NC (SMOTE-Nominal Continuous)**, sayısal ve kategorik değişkenlerin bir arada olduğu veride uzaklığı ve yeni değerleri ayrı kurallarla hesaplayan SMOTE türevidir (Chawla ve diğerleri, 2002):

- **Uzaklık:** sayısal değişkenlerde Öklid uzaklığı kullanılır; değeri farklı olan her kategorik değişken için uzaklığın karesine $\text{Med}^2$ eklenir. $\text{Med}$, azınlık sınıfındaki sayısal değişkenlerin standart sapmalarının medyanıdır. Böylece "vardiyası farklı" olmak, tipik bir sayısal farka eşdeğer bir uzaklık getirir.
- **Yeni değer:** sayısal değişkenler SMOTE formülüyle üretilir; kategorik değişkenin yeni değeri, $k$ en yakın komşu arasında en sık görülen değerdir.

**Örnek.** Parçalara "vardiya" değişkeni ekleyelim: A, B ve D gece, C ve E gündüz üretilmiş. Azınlıkta titreşimin standart sapması 1,773, sıcaklığınki 1,661'dir; medyanları $\text{Med} = 1{,}717$'dir. A ile C arasındaki uzaklık sayısal farklardan $0{,}5^2 + 1^2 = 1{,}25$, vardiya farkından $1{,}717^2 = 2{,}948$ gelir ve toplamda $\sqrt{4{,}198} = 2{,}049$ olur; vardiya farkı yüzünden C, A'ya uzak görünür. Bütün değişkenler kategorikse **SMOTEN** kullanılır; o yöntem uzaklığı kategoriler arasındaki farklılık ölçüsüyle (value difference metric) hesaplar.

## SVM-SMOTE

**SVM-SMOTE**, sınıf sınırını bir destek vektör makinesiyle (SVM) belirleyen ve sentetik örnekleri sadece azınlığın destek vektörlerinden üreten SMOTE türevidir (Nguyen, Cooper ve Kamei, 2011). Destek vektörleri, SVM'in sınırını belirleyen ve sınıra en yakın olan örneklerdir; Borderline-SMOTE'un komşu saymaya dayanan "sınırda olma" kararını, SVM'in geometrik tanımıyla değiştirir.

Algoritma şöyle işler: önce bütün veride bir SVM eğitilir ve azınlık sınıfının destek vektörleri bulunur. Bunlar arasında $m$ komşusunun hepsi çoğunluk olanlar gürültü sayılıp atılır. Kalan destek vektörlerinden komşularının yarısından fazlası çoğunluk olanlar (tehlikede) için SMOTE gibi azınlık komşularına doğru **interpolasyon** yapılır. Komşularının çoğu azınlık olanlar (güvenli) için ise **ekstrapolasyon** yapılır: yeni nokta, destek vektöründen azınlık komşusunun ters yönüne, yani çoğunluk tarafına doğru konur:

$$x_{\text{yeni}} = x_{sv} + u \cdot s\,(x_{sv} - x_{nn}), \qquad u \sim \text{Uniform}(0, 1)$$

**Terimler:**
- $x_{sv}$: azınlık sınıfının bir destek vektörü.
- $x_{nn}$: onun azınlık komşularından biri.
- $s$: dışarı doğru adım büyüklüğü (`out_step`, imbalanced-learn'de varsayılan 0,5).
- Fark $x_{sv} - x_{nn}$: komşudan destek vektörüne doğru yön; bu yönde ilerlemek azınlık bölgesini sınıra doğru genişletir.

Fikir, azınlık bölgesi güvenli olduğu yerde sınırı cesurca çoğunluk tarafına itmek, tehlikeli olduğu yerde ise temkinli kalmaktır. Örnekte doğrusal bir SVM'in azınlık destek vektörleri B, C, D ve E'dir. E gürültü olarak atılır; D tehlikededir ve interpolasyonla, B ve C güvenlidir ve ekstrapolasyonla örnek üretir.

**Kısaca:** Borderline-SMOTE sadece sınırdaki örneklerden üretir ve gürültüyü dışarıda bırakır; ADASYN zor örneklere daha çok örnek ayırır ama gürültüyü zor örnekten ayıramaz; SMOTE-NC kategorik değişkenleri en sık komşu değeriyle doldurur; SVM-SMOTE sınırı SVM'in destek vektörleriyle tanımlar ve güvenli yerlerde sınırı dışarı iter.

## Kaynaklar nerede ayrışıyor?

Dengesiz öğrenme literatürü (Chawla ve diğerleri, 2002; He ve Garcia, 2009; Fernández ve diğerleri, 2018) oversampling yöntemlerini genellikle eşik 0,5'te ölçülen F1, G-mean ya da recall ile değerlendirir ve bu ölçütlerde iyileşme bildirir. Ama bu iyileşmenin büyük kısmı, yukarıdaki teorinin öngördüğü eşik kaymasından gelir; aynı iyileşme modelin eşiğini değiştirerek de elde edilir. Sıralama ve olasılık kalitesine bakan çalışmalar farklı bir sonuca varır. van den Goorbergh ve diğerleri (2022), klinik risk modellerinde dengesizlik düzeltmelerinin AUC'yi artırmadığını ve olasılıkları ciddi biçimde bozduğunu gösterir; Elor ve Averbuch-Elor (2022) güçlü sınıflandırıcılarda (gradient boosting) ve uygun eşik seçiminde SMOTE'un fayda sağlamadığını, zayıf sınıflandırıcılarda ise bazen yardımcı olduğunu bulur. Bu sayfadaki deney de ikinci grubu destekler. Ayrışmanın özü şudur: "oversampling işe yarar mı?" sorusunun cevabı, neyle ölçüldüğüne bağlıdır.

## Simülasyon

Simülasyonda üç farklı veri üzerinde altı yöntemi karşılaştırabilirsin. Sınıflandırıcı, yeniden örneklenmiş veriyle eğitilen bir kNN'dir (k = 15); arka plandaki açık turuncu bölge onun kusurlu dediği yerdir.

<!-- sim -->

Denemeye değer birkaç şey (sayılar 8 farklı örneklemin ortalamasıdır, azınlık oranı %6):

- **Gürültülü veri, ADASYN:** sıkı bir azınlık kümesi ve çoğunluğun içine dağılmış birkaç azınlık noktası var. ADASYN sentetik örneklerin %64'ünü çoğunluk bölgesine koyar; precision %94'ten %26'ya düşer, PR-AUC 0,85'ten 0,70'e iner. Borderline-SMOTE 1 gürültüyü ayıkladığı için çok daha az zarar verir (precision %81).
- **İki ada, SMOTE:** azınlık iki ayrı adadan oluşuyor ve küçük adada birkaç nokta var. $k = 5$ ile sentetik örneklerin %2'si çoğunluğa düşer; $k = 10$ ile komşuluk diğer adaya taşar ve bu oran %7'ye çıkar.
- **Hiçbir yöntem PR-AUC'yi artırmaz:** üç veride de yöntemsiz model PR-AUC'de en iyisidir ya da en iyiye eşittir (iki adada 0,93'e karşı 0,82–0,88; sınırda 0,47'ye karşı 0,32–0,37). Oversampling recall'u artırır (iki adada %79'dan %98'e), ama precision'ı düşürür. Bu, eşik kaymasının etkisidir.
- **Olasılıklar şişer:** son kutucukta ortalama tahmin, iç içe geçen sınıflarda gerçek oran %6 iken SMOTE ile %18'e çıkar.

## Python ile

Kod, elle çözülen örneğin sınıflandırmasını (güvenli, tehlikede, gürültü), ADASYN dağılımını ve imbalanced-learn'ün ürettiği sentetik noktaları gösterir; SMOTE'un varyansı küçülttüğünü doğrular; SMOTE-NC'yi kategorik bir değişkenle çalıştırır; dört model ve altı yöntemi %3 azınlıklı bir veride 3 tekrar ve 5 katlı çapraz doğrulamayla karşılaştırır; son olarak SMOTE'un bölmeden önce uygulanmasının yarattığı sızıntıyı ve olasılık düzeltmesini gösterir.

```python
import numpy as np, pandas as pd, warnings
from sklearn.neighbors import NearestNeighbors
from sklearn.datasets import make_classification
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import average_precision_score, roc_auc_score, brier_score_loss
from imblearn.pipeline import make_pipeline
from imblearn.over_sampling import RandomOverSampler, SMOTE, BorderlineSMOTE, ADASYN, SVMSMOTE, SMOTENC
warnings.filterwarnings("ignore")

# 1) Elle çözülen örnek: 5 kusurlu (azınlık), 10 sağlam parça; özellikler titreşim ve sıcaklık (ölçeklenmiş)
Xmin = np.array([[1.0, 1.0], [2.0, 1.0], [1.5, 2.0], [2.8, 2.0], [6.0, 5.5]]); ad = "ABCDE"
Xmaj = np.array([[3.5, 3.0], [4, 2], [4.5, 3.5], [5, 5], [6, 4.5], [6.5, 6], [7, 5], [5.5, 6.5], [7.5, 7], [3, 4]])
X = np.vstack([Xmin, Xmaj]); y = np.r_[np.ones(5, int), np.zeros(10, int)]
m = 3; dist, ix = NearestNeighbors(n_neighbors=m + 1).fit(X).kneighbors(Xmin)
r = []
for i in range(5):
    n_maj = int((y[ix[i, 1:]] == 0).sum()); r.append(n_maj / m)
    tur = "gürültü" if n_maj == m else ("tehlikede" if n_maj >= m / 2 else "güvenli")
    print(f"{ad[i]}: 3 komşudan {n_maj} sağlam -> {tur}")
r = np.array(r); G = len(Xmaj) - len(Xmin)
print("ADASYN r:", np.round(r, 3), "| normalize:", np.round(r / r.sum(), 3), "| üretilecek:", np.rint(r / r.sum() * G).astype(int))
print("SMOTE A->B, u=0,3:", Xmin[0] + 0.3 * (Xmin[1] - Xmin[0]), "| E->D, u=0,5:", Xmin[4] + 0.5 * (Xmin[3] - Xmin[4]))
for s in [SMOTE(k_neighbors=2, random_state=0), BorderlineSMOTE(k_neighbors=2, m_neighbors=3, random_state=0), ADASYN(n_neighbors=3, random_state=0)]:
    Xr, yr = s.fit_resample(X, y); print(f"{type(s).__name__:16s} kusurlu sayısı {yr.sum()}, yeni noktalar:", np.round(Xr[len(X):], 2).tolist())

# 2) SMOTE varyansı küçültür: iki bağımsız noktanın rastgele karışımının varyansı 2/3
g = np.random.default_rng(0); a, b, u = g.normal(size=10**6), g.normal(size=10**6), g.random(10**6)
print("\nSMOTE benzeri karışımın varyansı:", round(np.var(a + u * (b - a)), 4), "(teori 2/3 = 0,6667)")

# 3) SMOTE-NC: vardiya kategorik (gece/gündüz)
Xnc = pd.DataFrame({"titresim": Xmin[:, 0].tolist() + Xmaj[:, 0].tolist(), "sicaklik": Xmin[:, 1].tolist() + Xmaj[:, 1].tolist(),
                    "vardiya": ["gece", "gece", "gündüz", "gece", "gündüz"] + ["gündüz"] * 6 + ["gece"] * 4})
med = np.median(Xnc.loc[y == 1, ["titresim", "sicaklik"]].std(ddof=0)); print("SMOTE-NC Med:", round(med, 3), "| A-C uzaklığı:", round(np.sqrt(0.5**2 + 1**2 + med**2), 3))
Xr, yr = SMOTENC(categorical_features=[2], k_neighbors=2, random_state=0).fit_resample(Xnc, y); print("SMOTE-NC yeni satırlar:\n", Xr.iloc[len(Xnc):].round(2).to_string())

# 4) Karşılaştırma: %3 azınlık, 8 özellik, 3 tekrar x 5 kat; örnekleme sadece eğitim katlarında
samplers = {"yok": None, "ROS": RandomOverSampler(random_state=0), "SMOTE": SMOTE(random_state=0), "Borderline-1": BorderlineSMOTE(random_state=0),
            "ADASYN": ADASYN(random_state=0), "SVM-SMOTE": SVMSMOTE(random_state=0)}
models = {"lojistik": lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)), "random forest": lambda: RandomForestClassifier(200, min_samples_leaf=3, n_jobs=-1, random_state=0),
          "HGB": lambda: HistGradientBoostingClassifier(random_state=0), "kNN k=15": lambda: make_pipeline(StandardScaler(), KNeighborsClassifier(15))}
rows = []
for seed in range(3):
    Xs, ys = make_classification(6000, n_features=8, n_informative=4, n_redundant=2, weights=[0.97], class_sep=1.0, flip_y=0.01, random_state=seed)
    cv = StratifiedKFold(5, shuffle=True, random_state=seed)
    for mn, mk in models.items():
        for sn, s in samplers.items():
            pipe = make_pipeline(s, mk()) if s is not None else mk()
            p = cross_val_predict(pipe, Xs, ys, cv=cv, method="predict_proba")[:, 1]
            rows.append({"model": mn, "örnekleme": sn, "PR-AUC": average_precision_score(ys, p), "ROC-AUC": roc_auc_score(ys, p), "Brier": brier_score_loss(ys, p), "ort. olasılık": p.mean(), "gerçek oran": ys.mean()})
R = pd.DataFrame(rows).groupby(["model", "örnekleme"], sort=False).mean().round(3); print("\n", R.to_string(), sep="")

# 5) Sızıntı: SMOTE bölmeden önce mi, sonra mı?
Xs, ys = make_classification(6000, n_features=8, n_informative=4, n_redundant=2, weights=[0.97], class_sep=1.0, flip_y=0.01, random_state=0)
cv = StratifiedKFold(5, shuffle=True, random_state=0); rf = RandomForestClassifier(200, min_samples_leaf=3, n_jobs=-1, random_state=0)
Xa, ya = SMOTE(random_state=0).fit_resample(Xs, ys)
p_out = cross_val_predict(rf, Xa, ya, cv=cv, method="predict_proba")[:, 1][: len(ys)]   # sadece gerçek satırlarda ölç (sentetikler sona eklenir)
p_in = cross_val_predict(make_pipeline(SMOTE(random_state=0), rf), Xs, ys, cv=cv, method="predict_proba")[:, 1]
print(f"\nSMOTE bölmeden önce (yanlış): ROC-AUC {roc_auc_score(ys, p_out):.3f}, PR-AUC {average_precision_score(ys, p_out):.3f}")
print(f"SMOTE katların içinde (doğru): ROC-AUC {roc_auc_score(ys, p_in):.3f}, PR-AUC {average_precision_score(ys, p_in):.3f}")

# 6) Olasılıkları düzeltmek: SMOTE ile %50'ye çıkarılmış eğitim, gerçek oran pi
pi, pis = ys.mean(), 0.5
p_s = cross_val_predict(make_pipeline(SMOTE(random_state=0), StandardScaler(), LogisticRegression(max_iter=2000)), Xs, ys, cv=cv, method="predict_proba")[:, 1]
odds = p_s / (1 - p_s) * (pi / (1 - pi)) / (pis / (1 - pis)); p_c = odds / (1 + odds)
print(f"gerçek oran {pi:.4f} | SMOTE sonrası ort. olasılık {p_s.mean():.4f}, Brier {brier_score_loss(ys, p_s):.4f} | düzeltilmiş ort. {p_c.mean():.4f}, Brier {brier_score_loss(ys, p_c):.4f} | ROC-AUC değişmez: {roc_auc_score(ys, p_s):.4f} = {roc_auc_score(ys, p_c):.4f}")
```

Çıktı:

```
A: 3 komşudan 0 sağlam -> güvenli
B: 3 komşudan 0 sağlam -> güvenli
C: 3 komşudan 0 sağlam -> güvenli
D: 3 komşudan 2 sağlam -> tehlikede
E: 3 komşudan 3 sağlam -> gürültü
ADASYN r: [0.    0.    0.    0.667 1.   ] | normalize: [0.  0.  0.  0.4 0.6] | üretilecek: [0 0 0 2 3]
SMOTE A->B, u=0,3: [1.3 1. ] | E->D, u=0,5: [4.4  3.75]
SMOTE            kusurlu sayısı 10, yeni noktalar: [[1.29, 1.58], [1.65, 1.0], [1.78, 1.44], [1.55, 1.89], [1.55, 2.0]]
BorderlineSMOTE  kusurlu sayısı 10, yeni noktalar: [[2.11, 1.14], [1.7, 2.0], [1.99, 2.0], [2.49, 1.62], [2.41, 2.0]]
ADASYN           kusurlu sayısı 10, yeni noktalar: [[2.49, 1.62], [2.41, 2.0], [5.82, 5.3], [4.77, 4.55], [3.85, 3.83]]

SMOTE benzeri karışımın varyansı: 0.6673 (teori 2/3 = 0,6667)
SMOTE-NC Med: 1.717 | A-C uzaklığı: 2.049
SMOTE-NC yeni satırlar:
     titresim  sicaklik vardiya
15      1.71      1.58    gece
16      1.65      1.00  gündüz
17      2.35      1.44    gece
18      2.71      1.89    gece
19      1.07      1.04    gece

                            PR-AUC  ROC-AUC  Brier  ort. olasılık  gerçek oran
model         örnekleme                                                       
lojistik      yok            0.210    0.803  0.031          0.034        0.034
              ROS            0.181    0.811  0.168          0.349        0.034
              SMOTE          0.179    0.812  0.164          0.334        0.034
              Borderline-1   0.156    0.803  0.158          0.303        0.034
              ADASYN         0.173    0.807  0.185          0.377        0.034
              SVM-SMOTE      0.184    0.811  0.143          0.282        0.034
random forest yok            0.685    0.905  0.018          0.034        0.034
              ROS            0.686    0.908  0.018          0.051        0.034
              SMOTE          0.651    0.907  0.031          0.105        0.034
              Borderline-1   0.650    0.906  0.022          0.068        0.034
              ADASYN         0.624    0.905  0.037          0.115        0.034
              SVM-SMOTE      0.679    0.908  0.021          0.068        0.034
HGB           yok            0.687    0.909  0.016          0.022        0.034
              ROS            0.685    0.907  0.017          0.035        0.034
              SMOTE          0.667    0.900  0.033          0.081        0.034
              Borderline-1   0.682    0.904  0.021          0.046        0.034
              ADASYN         0.644    0.895  0.041          0.094        0.034
              SVM-SMOTE      0.690    0.909  0.020          0.044        0.034
kNN k=15      yok            0.561    0.848  0.022          0.023        0.034
              ROS            0.381    0.842  0.068          0.105        0.034
              SMOTE          0.448    0.857  0.080          0.146        0.034
              Borderline-1   0.461    0.861  0.050          0.090        0.034
              ADASYN         0.375    0.854  0.097          0.165        0.034
              SVM-SMOTE      0.515    0.864  0.043          0.082        0.034

SMOTE bölmeden önce (yanlış): ROC-AUC 0.996, PR-AUC 0.926
SMOTE katların içinde (doğru): ROC-AUC 0.889, PR-AUC 0.510
gerçek oran 0.0337 | SMOTE sonrası ort. olasılık 0.4092, Brier 0.1997 | düzeltilmiş ort. 0.0327, Brier 0.0302 | ROC-AUC değişmez: 0.7248 = 0.7248
```

Sonuçları teoriyle birlikte okuyalım. Lojistik regresyonda, random forest'ta ve histogram tabanlı boosting'de hiçbir oversampling yöntemi PR-AUC'yi yöntemsiz modelin belirgin olarak üstüne çıkarmaz; ROC-AUC neredeyse aynı kalır. Bu, oversampling'in sıralamayı değiştirmediğini söyleyen teoriyle uyumludur. kNN'de ise bütün yöntemler PR-AUC'yi düşürür (0,561'den 0,375–0,515'e). Buna karşılık olasılıklar bozulur: lojistik regresyonda ortalama tahmin gerçek oran 0,034 iken ROS ile 0,349'a, ADASYN ile 0,377'ye çıkar ve Brier skoru beş ile altı katına yükselir. Ağaç modelleri olasılıkları daha az şişirir, ama SMOTE ve ADASYN'de Brier skoru yine yaklaşık iki katına çıkar.

Sızıntı deneyi kritik bir hatayı gösterir. SMOTE bütün veriye çapraz doğrulamadan önce uygulanırsa, test katındaki kusurlu örneklerin "kardeşleri" (onlardan üretilmiş sentetik örnekler) eğitim katına girer ve model aynı gerçek satırlarda PR-AUC'yi 0,926 ölçer. Doğru kurulumda, yani SMOTE sadece eğitim katlarında uygulandığında, PR-AUC 0,510'dur. Aradaki fark tamamen iyimserliktir.

Son satır olasılık düzeltmesini doğrular: SMOTE ile %50'ye dengelenmiş veride eğitilen modelin ortalama tahmini 0,409'dur; önsel odds oranıyla düzeltilince 0,033'e iner (gerçek oran 0,034), Brier skoru 0,200'den 0,030'a düşer ve ROC-AUC hiç değişmez.

**Kısaca:** oversampling sıralama başarısını nadiren artırır, olasılıkları ise neredeyse her zaman bozar. Kullanılacaksa çapraz doğrulamanın içinde, bir hiperparametre olarak denenmeli ve olasılıklar sonradan düzeltilmelidir.

## Ne zaman kullanılır?

Teori ve deneyler birlikte şu sırayı önerir:

1. **Önce doğru metriği ve doğru eşiği seç.** PR-AUC ya da maliyete dayalı bir ölçüt kullan, eşiği iş maliyetine göre belirle ([Cost-sensitive learning](#cost-sensitive)). Bu adım tek başına oversampling'in sağladığı recall artışının çoğunu verir.
2. **Sonra class weight dene.** Kopyalamakla aynı etkiyi bellek maliyeti olmadan sağlar.
3. **Oversampling'i bir hiperparametre gibi dene.** Esnek ama yapısal olarak azınlığa zayıf kalan modellerde (sığ ağaçlar, kNN, az veride sinir ağları) ya da azınlık örneklerinin çok az olduğu durumlarda faydalı olabilir. Hangi yöntemin ve hangi oranın işe yaradığını çapraz doğrulamayla, örneklemeyi sadece eğitim katlarına uygulayarak seç.
4. **Olasılıkları düzelt.** Model olasılık olarak kullanılacaksa önsel odds düzeltmesini uygula ya da dokunulmamış bir doğrulama setinde [kalibrasyon](#kalibrasyon) yap.

Gürültülü verilerde ADASYN'den kaçın; azınlık birden çok ayrı kümeden oluşuyorsa küçük $k$ kullan ya da önce kümeleyip her kümede ayrı SMOTE uygulayan K-Means SMOTE'u dene. Çoğunluk sınıfını küçültmek bir alternatiftir; [Undersampling](#undersampling) sayfası o yöntemleri ve oversampling ile birleştiren hibrit yaklaşımları anlatır.

## Sık görülen sorunlar ve nasıl çözülür?

- **Örneklemeyi bölmeden önce yapmak.** Test örneklerinden türetilen sentetik noktalar eğitime girer ve skor iyimser çıkar (deneyde PR-AUC 0,926'ya karşı 0,510). *Çözüm:* imbalanced-learn'ün `Pipeline`'ını kullan; örnekleme sadece `fit` sırasında, eğitim katlarına uygulanır. Test ve doğrulama setleri asla yeniden örneklenmez ([Data leakage](#leakage)).
- **Şişmiş olasılıklar.** Dengelenmiş veride eğitilen model gerçek riskten çok yüksek olasılıklar verir. *Çözüm:* önsel odds düzeltmesi ya da dokunulmamış bir sette Platt veya isotonic kalibrasyon.
- **Gürültünün çoğalması.** SMOTE ve özellikle ADASYN yanlış etiketlenmiş azınlık örneklerinin etrafını doldurur. *Çözüm:* önce gürültüyü temizle (Borderline-SMOTE'un gürültü ayıklaması, ENN ya da [confident learning](#confident-learning)), ya da SMOTE+ENN gibi hibritleri kullan.
- **Ayrı azınlık adaları arasına örnek koymak.** SMOTE uzak komşular arasındaki boşluğu doldurur. *Çözüm:* $k$'yı küçült, K-Means SMOTE kullan ya da sentetik örneklerin kaçının çoğunluk komşulukları içine düştüğünü kontrol et.
- **Yüksek boyut ve seyrek veri.** Uzaklıklar anlamını yitirir ve sentetik örnekler anlamsız karışımlar olur ([Seyrek veri](#seyrek-veri)). *Çözüm:* class weight ve eşik ayarını tercih et; gerekirse önce boyut indirgeme.
- **Kategorik değişkenlerde anlamsız ara değerler.** One-hot sütunlarda SMOTE 0,3 gibi değerler üretir. *Çözüm:* karışık veride SMOTE-NC, tamamen kategorik veride SMOTEN kullan.
- **Zaman serisi ya da gruplu veri.** Aynı müşterinin ya da farklı zamanların örnekleri arasında interpolasyon gerçek dışı örnekler üretir ve sızıntı yaratır. *Çözüm:* gruplu ya da zamana göre bölünmüş çapraz doğrulama kullan; mümkünse örnekleme yerine class weight.

## Kendini sına

<details><summary>1. Azınlık örneği (2, 3), seçilen komşusu (6, 1) ve u = 0,25. SMOTE'un ürettiği nokta nedir?</summary>

$(2 + 0{,}25 \times 4,\ 3 + 0{,}25 \times (-2)) = (3,\ 2{,}5)$.
</details>

<details><summary>2. Bir modeli azınlık oranı %50 olacak şekilde dengelenmiş veride eğittin; gerçek azınlık oranı %2. Model bir örnek için 0,5 diyor. Gerçek olasılık nedir?</summary>

Odds 1'dir. Önsel odds oranı $(0{,}5/0{,}5)/(0{,}02/0{,}98) = 49$'dur. Gerçek odds $1/49$, olasılık $1/50 = 0{,}02$'dir. Model "yarı yarıya" dese de gerçek risk %2'dir.
</details>

<details><summary>3. Rastgele oversampling ile class weight arasındaki ilişki nedir?</summary>

Bir örneği $w$ kez kopyalamak, kayıp fonksiyonunda o örneğe $w$ ağırlığı vermekle aynıdır. ROS, beklenen değerde azınlık sınıfına $n_0/n_1$ ağırlığı veren class weight ile aynı amaç fonksiyonunu kurar; sadece rastgele seçimden gelen ek bir varyans ve bellek maliyeti taşır.
</details>

<details><summary>4. Borderline-SMOTE'ta m = 10. Bir azınlık örneğinin 10 komşusunun 7'si, bir diğerinin 10'u, bir üçüncüsünün 3'ü çoğunluk. Hangisinden sentetik örnek üretilir?</summary>

Sadece ilkinden: $5 \le 7 < 10$ olduğu için tehlikededir. 10'u çoğunluk olan gürültüdür, 3'ü çoğunluk olan güvenlidir; ikisinden de örnek üretilmez.
</details>

<details><summary>5. ADASYN'de K = 4. Üç azınlık örneğinin çoğunluk komşu sayıları 0, 1 ve 3; toplam 8 sentetik örnek üretilecek. Her birinden kaç tane üretilir?</summary>

$r = (0;\ 0{,}25;\ 0{,}75)$, toplamı 1; normalleştirilmiş hâli aynıdır. Üretilecek sayılar $(0;\ 2;\ 6)$'dır. Dikkat: 3 çoğunluk komşulu örnek gürültü olabilir ve ADASYN sentetik örneklerin çoğunu onun etrafına koyar.
</details>

<details><summary>6. SMOTE neden azınlık sınıfının varyansını küçültür?</summary>

Sentetik nokta iki azınlık örneğinin ağırlıklı ortalamasıdır: $(1 - u)x_i + u\,x_{nn}$. Bağımsız iki nokta için bile varyans $\sigma^2 E[(1-u)^2 + u^2] = \frac{2}{3}\sigma^2$ olur; komşular birbirine yakın olduğu için gerçekte daha da küçüktür. Sentetik örnekler azınlığın dışbükey zarfının içinde kalır ve dışına çıkamaz.
</details>

<details><summary>7. Bir ekip SMOTE uyguladıktan sonra veriyi eğitim ve teste böldü ve PR-AUC 0,93 buldu. Bu skora güvenilir mi?</summary>

Hayır. Test setindeki kusurlu örneklerden üretilen sentetik noktalar eğitime girmiştir ve test örneklerinin neredeyse aynısı eğitimde bulunur. Bu sayfadaki deneyde aynı hata PR-AUC'yi 0,510'dan 0,926'ya çıkarır. SMOTE bölmeden sonra, sadece eğitim verisine (çapraz doğrulamada sadece eğitim katlarına) uygulanmalıdır.
</details>

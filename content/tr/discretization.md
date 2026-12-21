## Bu konu neden var?

**Discretization (ayrıklaştırma, binning, kutulama)**, sürekli bir değişkenin değer aralığını sınırlı sayıda ardışık aralığa bölmek ve her değeri ait olduğu aralığın etiketiyle değiştirmektir. Bu aralıkların her birine **kutu (bin)**, aralıkları ayıran değerlere **kesim noktası (cut point)** denir. Örneğin yaş değişkeni "18–24", "25–39", "40–59" ve "60 ve üzeri" gibi dört kutuya bölündüğünde, 33 yaşındaki bir kişinin değeri artık 33 değil, "25–39" kutusudur.

Sürekli bir değişkeni kutulamak ilk bakışta bilgi atmak gibi görünür ve gerçekten de öyledir: aynı kutudaki 26 ile 38 yaşındaki iki kişi artık modelin gözünde aynıdır. Buna rağmen kutulama çok yaygın kullanılır, çünkü karşılığında bazı şeyler kazandırır:

- **Doğrusal olmayan ilişkileri doğrusal bir modele taşır.** Lojistik regresyon yaşın etkisini tek bir eğimle ifade eder; oysa sürücülerde kaza riski gençlerde yüksek, orta yaşta düşük, ileri yaşta tekrar yüksektir. Yaşı kutulara bölüp her kutuya ayrı bir katsayı vermek bu U biçimini yakalar.
- **Aykırı değerlerin etkisini sınırlar.** 900 bin TL gelirli bir müşteri, "100 bin TL ve üzeri" kutusuna düştüğünde modeli tek başına sürükleyemez.
- **Eksik değerlere doğal bir yer açar.** "Bilinmiyor" ayrı bir kutu olur ve modele kendi riskiyle girer.
- **Yorumlanabilirlik ve denetlenebilirlik sağlar.** Kredi skorlamada her kutuya bir puan verilir; bir müşteriye "çalışma süreniz 12 aydan az olduğu için 15 puan aldınız" diye açıklanabilir.
- **Bazı algoritmalar kategorik girdi ister.** Multinomial Naive Bayes ve birliktelik kuralları (Apriori) sürekli değişkenle doğrudan çalışamaz. [Histogram tabanlı boosting](#hist-boosting) de hız için her değişkeni önce 255 kutuya böler.

Bedeli de açıktır: kutu içindeki bilgi kaybolur, kutu sınırında yapay sıçramalar oluşur (40 yaşın 39 yaşından bir anda çok farklı görünmesi) ve sınırları veriye bakarak seçmek, verinin gürültüsüne uyum sağlama (overfitting) riski taşır.

**Kısaca:** discretization sürekli bir değişkeni aralıklara böler; doğrusal olmayan ilişkileri, aykırı değerleri ve eksik değerleri yönetmeyi kolaylaştırır ve yorumlanabilir modeller sağlar, ama kutu içindeki bilgiyi ve sınırlardaki sürekliliği feda eder.

## Yöntemlerin haritası

Kutulama yöntemleri birkaç eksende sınıflandırılır (Dougherty, Kohavi ve Sahami, 1995; Liu ve diğerleri, 2002; García ve diğerleri, 2013):

- **Denetimsiz (unsupervised) ve denetimli (supervised):** Denetimsiz yöntemler sınırları sadece değişkenin kendi dağılımına bakarak seçer. Denetimli yöntemler hedef değişkeni de kullanır ve sınırları, hedefin davranışının değiştiği yerlere koymaya çalışır.
- **Bölerek (top-down, splitting) ve birleştirerek (bottom-up, merging):** Bölen yöntemler tek bir kutuyla başlar ve onu parçalara ayırır (karar ağacı, MDLP). Birleştiren yöntemler çok sayıda ince kutuyla başlar ve benzer komşuları birleştirir (ChiMerge, monoton binning).
- **Tek değişkenli ve çok değişkenli:** Buradaki bütün yöntemler her değişkeni ayrı ayrı kutular. Değişkenler arasındaki etkileşimi kutulamada kullanan yöntemler de vardır, ama pratikte nadirdir.

Bu sayfa boyunca küçük bir örnekle ilerleyeceğiz. Bir oto sigorta şirketi, 10 sürücünün yaşını ve geçen yıl hasar bildirip bildirmediğini biliyor:

| Sürücü | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Yaş | 18 | 20 | 22 | 25 | 29 | 34 | 41 | 48 | 57 | 66 |
| Hasar (1 = evet) | 1 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 |

On sürücünün dördü hasar bildirmiş, yani genel hasar oranı 0,40.

## Denetimsiz yöntemler

### Equal width (eşit genişlik)

**Eşit genişlikli kutulama**, değişkenin en küçük ve en büyük değeri arasındaki aralığı $k$ eşit uzunlukta parçaya bölen yöntemdir. Kutu genişliği ve kesim noktaları şunlardır:

$$w = \frac{x_{\max} - x_{\min}}{k}, \qquad c_j = x_{\min} + j\,w \quad (j = 1, \dots, k-1)$$

**Terimler:**
- $x_{\min}$, $x_{\max}$: değişkenin eğitim verisindeki en küçük ve en büyük değeri.
- $k$: kutu sayısı; kullanıcı seçer.
- $w$: her kutunun genişliği, değişkenin kendi biriminde (burada yıl).
- $c_j$: $j$. kesim noktası. $k$ kutu için $k-1$ kesim noktası vardır.

Örnekte $k = 3$ için $w = (66 - 18)/3 = 16$ yıl ve kesim noktaları 34 ve 50'dir. Kutular 18–34 (18, 20, 22, 25, 29: hasar oranı 3/5 = 0,60), 34–50 (34, 41, 48: 0/3 = 0) ve 50–66 (57, 66: 1/2 = 0,50) olur. Kutulardaki gözlem sayıları 5, 3 ve 2'dir.

Yöntemin zayıf noktası çarpık dağılımlardır. Gelir gibi sağa çarpık bir değişkende tek bir çok yüksek gelirli müşteri $x_{\max}$'ı çok yukarı çeker; kutuların çoğu neredeyse boş kalır ve müşterilerin büyük bölümü ilk kutuya düşer. Ayrıca yöntem ölçeğe bağlıdır: geliri logaritmasıyla kutularsan bambaşka sınırlar elde edersin.

### Equal frequency (eşit frekans, quantile binning)

**Eşit frekanslı kutulama**, kesim noktalarını değişkenin quantile'larına koyarak her kutuya yaklaşık aynı sayıda gözlem düşmesini sağlayan yöntemdir:

$$c_j = \hat{F}^{-1}\!\left(\frac{j}{k}\right), \quad j = 1, \dots, k-1$$

**Terimler:**
- $\hat{F}$: değişkenin eğitim verisindeki birikimli dağılım fonksiyonu (empirical CDF); bir değerin altında kalan gözlemlerin oranı.
- $\hat{F}^{-1}(j/k)$: $j/k$ quantile'ı, yani gözlemlerin $j/k$ oranının altında kaldığı değer. $k = 4$ için bunlar çeyreklerdir.

Örnekte $k = 3$ için %33,3 ve %66,7 quantile'ları 25 ve 41'dir. Kutular {18, 20, 22}, {25, 29, 34} ve {41, 48, 57, 66} olur; hasar oranları 0,67, 0,33 ve 0,25. On gözlem üçe tam bölünmediği için kutular 3, 3 ve 4 gözlem içerir.

Eşit frekansın iki teorik özelliği önemlidir. Birincisi, değişkene uygulanan herhangi bir artan dönüşümden (logaritma, karekök) etkilenmez, çünkü quantile'lar sadece sıralamaya bağlıdır; eşit genişlik bu özelliğe sahip değildir. İkincisi, kutulanmış değişkenin entropisini en büyük yapar: her kutunun olasılığı $1/k$ olduğunda $H(B) = \log k$ olur ve hiçbir başka kutulama bundan fazla çeşitlilik bırakamaz. Bu yüzden eşit frekans, hedefe bakmayan yöntemler arasında en güvenli başlangıçtır. Sınırları ise hedefin nerede değiştiğinden tamamen habersizdir: riskin 30 dakikada sıçradığı bir değişkende kesim noktası 27 ya da 33 dakikaya düşebilir.

### k-means binning

**k-means binning**, tek boyutlu değerleri [K-Means](#kmeans) ile $k$ kümeye ayıran ve komşu küme merkezlerinin orta noktalarını kesim noktası olarak kullanan yöntemdir. Kutular, değerlerin yoğunlaştığı yerleri izler ve doğal boşlukların olduğu yerde sınır koyar.

Örnekte üç kümenin merkezleri 24,67 (18, 20, 22, 25, 29, 34), 44,5 (41, 48) ve 61,5 (57, 66) çıkar. Kesim noktaları $(24{,}67 + 44{,}5)/2 = 34{,}58$ ve $(44{,}5 + 61{,}5)/2 = 53$ olur. Tek boyutta k-means'in kesim noktaları her zaman komşu merkezlerin ortasındadır, çünkü bir değer hangi merkeze daha yakınsa o kümeye atanır.

**Kısaca:** denetimsiz yöntemler hedefe bakmaz. Eşit genişlik ölçeğe ve çarpıklığa duyarlıdır; eşit frekans çarpıklığa dayanıklıdır ve entropiyi en büyük yapar; k-means doğal boşlukları izler. Üçü de riskin değiştiği yeri ancak şans eseri bulur.

## Denetimli yöntemler

Denetimli yöntemler şu soruyu sorar: sınırları nereye koyarsam kutu, hedef hakkında en çok bilgi taşır? Bunu ölçmenin ortak dili **entropi** ve **bilgi kazancıdır (information gain)**.

İkili bir hedef için bir kümenin entropisi, kümedeki olay oranı $p$ olmak üzere $H(S) = -p\log_2 p - (1-p)\log_2(1-p)$'dir. Hepsi hasarlı ya da hepsi hasarsız bir kümede entropi 0'dır; yarı yarıya bir kümede 1 bittir. Bir kesim noktası $c$ kümeyi $S_1$ ve $S_2$'ye ayırdığında bilgi kazancı şudur:

$$\text{Gain}(c) = H(S) - \left[\frac{|S_1|}{|S|} H(S_1) + \frac{|S_2|}{|S|} H(S_2)\right]$$

**Terimler:**
- $H(S)$: kesimden önceki entropi; hedefin ne kadar belirsiz olduğu, bit cinsinden.
- $S_1$, $S_2$: kesimin solunda ve sağında kalan gözlemler; $|S_1|$ ve $|S_2|$ bu gruplardaki gözlem sayısı.
- Köşeli parantez: kesimden sonraki ağırlıklı ortalama entropi. Kazanç, kesimin belirsizliği ne kadar azalttığıdır.

Bilgi kazancının istatistikteki karşılığı **karşılıklı bilgidir (mutual information)**: $\text{Gain}(c) = I(B; Y)$, yani kutu bilindiğinde hedef hakkındaki belirsizliğin ne kadar azaldığı. Bu bağ, aşağıdaki üç yöntemi birbirine bağlar.

Örnekte $p = 0{,}4$ için $H(S) = 0{,}971$ bit. En iyi kesim 21 yaştır (20 ile 22 arası): solda iki sürücünün ikisi de hasarlı ($H = 0$), sağda sekiz sürücünün ikisi hasarlı ($H(0{,}25) = 0{,}811$). Ağırlıklı entropi $0{,}8 \times 0{,}811 = 0{,}649$, kazanç $0{,}971 - 0{,}649 = 0{,}322$ bittir. Diğer adaylar daha az kazandırır; örneğin 27 yaştaki kesim 0,256, 44,5 yaştaki kesim sadece 0,006 bit kazandırır.

Fayyad ve Irani (1993) önemli bir teorem kanıtlamıştır: entropiyi en aza indiren kesim noktası her zaman bir **sınır noktasında (boundary point)**, yani sıralı veride sınıfın değiştiği iki komşu değerin arasında bulunur. Bu yüzden bütün aday noktaları değil, sadece sınıfın değiştiği yerleri denemek yeterlidir; bu da aramayı çok hızlandırır.

### Karar ağacıyla kutulama

**Ağaç tabanlı kutulama**, tek bir değişken üzerinde bir [karar ağacı](#karar-agaci) eğitip ağacın kesim noktalarını kutu sınırı olarak kullanan yöntemdir. Ağaç, her adımda bilgi kazancını (ya da Gini azalmasını) en çok artıran yaprağı ve noktayı seçerek böler. Ne zaman duracağını ise kullanıcı belirler: en fazla yaprak sayısı (`max_leaf_nodes`) ve bir yapraktaki en az gözlem (`min_samples_leaf`). İkinci parametre kritiktir: küçük yapraklar gürültüye uyar ve olay oranı 0 olan yapay kutular üretir.

### MDLP

**MDLP (Minimum Description Length Principle) ile kutulama**, ağaç gibi yukarıdan aşağıya bölen, ama ne zaman duracağına bir bilgi teorisi ölçütüyle karar veren yöntemdir (Fayyad ve Irani, 1993). Fikri şudur: hasar etiketlerini birine mesajla göndermek istediğimizi düşünelim. Bir kesim, etiketleri daha kısa kodlamamızı sağlar; bu kazançtır. Ama alıcıya önce kesimin kendisini de anlatmamız gerekir; bu da maliyettir. Kesim ancak kazanç maliyeti aşarsa kabul edilir:

$$\text{Gain}(c) > \frac{\log_2(N-1)}{N} + \frac{\Delta(c)}{N}, \qquad \Delta(c) = \log_2(3^k - 2) - \left[k\,H(S) - k_1 H(S_1) - k_2 H(S_2)\right]$$

**Terimler:**
- $N$: kesilen kümedeki gözlem sayısı.
- $\log_2(N-1)$: $N-1$ olası kesim yerinden hangisinin seçildiğini anlatmanın bit cinsinden maliyeti.
- $k$, $k_1$, $k_2$: kümede, sol ve sağ parçada bulunan farklı sınıf sayısı (ikili hedefte 1 ya da 2).
- $\log_2(3^k - 2)$: hangi sınıfların hangi parçada bulunduğunu anlatmanın maliyeti.
- Köşeli parantezdeki terimler: iki parçanın sınıf dağılımlarını ayrı ayrı anlatmanın ek maliyeti.
- $N$'ye bölmek: bütün terimleri gözlem başına bite çevirir, böylece kazançla aynı ölçekte karşılaştırılır.

Ölçütün mantığı şudur: aynı örüntü için kazanç gözlem başına sabit kalırken eşik $1/N$ hızında küçülür. Az veride sadece çok güçlü kesimler kabul edilir, çok veride zayıf ama gerçek kesimler de kabul edilir. Bir kesim kabul edilirse aynı test her parçada tekrarlanır.

Örnekte en iyi kesim (21 yaş) için $N = 10$, $k = 2$, $k_1 = 1$ (solda sadece hasarlılar var), $k_2 = 2$. $\Delta = \log_2 7 - [2 \times 0{,}971 - 0 - 2 \times 0{,}811] = 2{,}807 - 0{,}319 = 2{,}488$. Eşik $\log_2 9 / 10 + 2{,}488 / 10 = 0{,}317 + 0{,}249 = 0{,}566$'dır. Kazanç 0,322 eşiğin altında kaldığı için **kesim reddedilir** ve MDLP on sürücüyü tek kutuda bırakır. Aynı örüntüyü her sürücüyü üçer kez sayarak 30 gözleme çıkarırsak eşik 0,245'e, 100 gözlemde 0,091'e iner ve kesim kabul edilir. MDLP'nin mantığı şöyle özetlenebilir: 10 kişide görülen bir şey tesadüf olabilir, ama aynı şey 100 kişide görülüyorsa ona inanmak için yeterli kanıt vardır.

### ChiMerge

**ChiMerge**, aşağıdan yukarıya çalışan ve hedef dağılımı istatistiksel olarak ayırt edilemeyen komşu kutuları birleştiren yöntemdir (Kerber, 1992). Her farklı değer ayrı bir kutuyla başlar. Her adımda bütün komşu kutu çiftleri için ki-kare istatistiği hesaplanır ve en küçük değerli çift birleştirilir:

$$\chi^2 = \sum_{i=1}^{2} \sum_{j=1}^{m} \frac{(A_{ij} - E_{ij})^2}{E_{ij}}, \qquad E_{ij} = \frac{R_i\,C_j}{N}$$

**Terimler:**
- $i$: iki komşu kutudan biri; $j$: hedefin sınıfı ($m$ sınıf, ikili hedefte $m = 2$).
- $A_{ij}$: $i$. kutuda $j$. sınıftan gözlenen sayı.
- $E_{ij}$: iki kutu aynı sınıf dağılımına sahip olsaydı beklenecek sayı. $R_i$ kutunun toplam gözlemi, $C_j$ iki kutudaki $j$. sınıfın toplamı, $N$ iki kutunun toplam gözlemidir.
- $\chi^2$: gözlenen ile beklenen arasındaki farkın ölçüsü. Küçükse iki kutu benzerdir ve birleştirilebilir.

Birleştirme, en küçük $\chi^2$ seçilen anlamlılık düzeyindeki eşiği aşana kadar sürer. Serbestlik derecesi $m - 1$'dir; ikili hedefte eşik $\alpha = 0{,}10$ için 2,706, $\alpha = 0{,}05$ için 3,841'dir. Ek olarak en fazla kutu sayısına da bir sınır konabilir.

Örnekte 20 ve 22 yaşındaki iki sürücüyü ele alalım: biri hasarlı, diğeri değil. Tablo $A = \begin{pmatrix}0 & 1\\ 1 & 0\end{pmatrix}$'dir (satırlar kutular, sütunlar hasarsız ve hasarlı); beklenen her hücre $1 \times 1 / 2 = 0{,}5$ ve $\chi^2 = 4 \times (0{,}5)^2 / 0{,}5 = 2$ olur. Aynı sınıftan iki sürücü (18 ve 20) için ise $\chi^2 = 0$'dır, bu yüzden böyle çiftler önce birleşir. (Bir sütunun toplamı 0 olduğunda beklenen değer de 0 çıkar; Kerber bölmeyi mümkün kılmak için bu değeri 0,1 alır; bu yüzden böyle bir çiftin değeri hesaplamada tam 0 yerine 0,2 çıkar.) Adımlar sürdükçe önce aynı sınıftan komşular birleşir, sonra küçük farklar emilir. $\alpha = 0{,}10$ ile süreç iki kutuda durur: 18–25 yaş (4 sürücüde 3 hasar) ve 29–66 yaş (6 sürücüde 1 hasar). Bu iki kutunun $\chi^2$ değeri 3,40'tır ve eşiği aşar. $\alpha = 0{,}05$ seçseydik 3,40 < 3,841 olduğu için bu iki kutu da birleşirdi ve tek kutu kalırdı.

### Üç yöntemin ortak teorisi

Ağaç, MDLP ve ChiMerge farklı görünse de aynı niceliği ölçer. Bir kutulamanın hedefle karşılıklı bilgisi $I(B; Y)$ ile ki-kare testinin yakın akrabası olan G istatistiği arasında şu bağ vardır:

$$G = 2N \cdot I(B; Y) \;\approx\; \chi^2$$

**Terimler:**
- $I(B; Y)$: kutu $B$ ile hedef $Y$ arasındaki karşılıklı bilgi; doğal logaritmayla (nat cinsinden) ölçülmüş bilgi kazancı.
- $N$: gözlem sayısı.
- $G$: olabilirlik oranı ki-kare istatistiği; büyük örneklemde Pearson $\chi^2$'ye çok yakındır ve ikisi de aynı ki-kare dağılımına uyar.

Yani ağaç bilgi kazancını en büyük yapan kesimi arar, MDLP bu kazancın $N$ ile çarpılmış hâlini bir kodlama maliyetiyle karşılaştırır, ChiMerge ise aynı büyüklüğü bir anlamlılık testiyle değerlendirir. Aralarındaki fark arama yönünde (bölmek ya da birleştirmek) ve durma ölçütündedir.

**Kısaca:** denetimli yöntemler sınırları hedefin değiştiği yere koyar. Ağaç kazancı en büyük kesimleri seçer ve yaprak sayısıyla durur; MDLP kazancı bir kodlama maliyetiyle karşılaştırır ve az veride temkinlidir; ChiMerge benzer komşuları bir ki-kare testine göre birleştirir. Üçü de kutu ile hedef arasındaki karşılıklı bilgiyi ölçer.

## Kaç kutu? Bilgi kaybı ve yanlılık-varyans dengesi

### Kutulama ne kadar bilgi kaybettirir?

Kutulanmış bir değişken, her gözlemi kutusunun ortalamasıyla temsil eder: $m(X) = E[X \mid B]$. Varyansın ayrıştırılması (law of total variance) şunu verir:

$$\operatorname{Var}(X) = \underbrace{\operatorname{Var}(E[X \mid B])}_{\text{kutular arası}} + \underbrace{E[\operatorname{Var}(X \mid B)]}_{\text{kutu içi, kaybolan}}$$

**Terimler:**
- $B$: gözlemin düştüğü kutu.
- $E[X \mid B]$: gözlemin kutusundaki ortalama değer; kutulamadan sonra modelin görebildiği tek şey.
- Kutular arası varyans: kutulamanın koruduğu değişkenlik.
- Kutu içi varyans: kutulamanın attığı değişkenlik.

Buradan iki sonuç çıkar. Birincisi, $\operatorname{Cov}(X, m(X)) = \operatorname{Var}(m(X))$ olduğu için $X$ ile kutu ortalamaları arasındaki korelasyon $\sqrt{\operatorname{Var}(m)/\operatorname{Var}(X)}$'tir. İkincisi, hedef $X$'e doğrusal bağlıysa ($Y = \beta X + \varepsilon$), hedefle olan korelasyon tam olarak bu oranda azalır: $\operatorname{corr}(Y, m) = \operatorname{corr}(Y, X)\cdot\operatorname{corr}(X, m)$. Normal dağılımlı bir değişkeni medyandan ikiye bölmek için bu oran $E|Z| = \sqrt{2/\pi} = 0{,}798$'dir (Cohen, 1983). Yani medyan bölmesi korelasyonun beşte birini, açıklanan varyansın ise üçte birinden fazlasını ($1 - 0{,}798^2 = 0{,}36$) götürür. Eşit frekanslı 3, 5, 10 ve 20 kutuda oran 0,891, 0,947, 0,979 ve 0,992'ye çıkar; bu değerler Python bölümünde bir milyon gözlemle doğrulandı.

### Yanlılık ve varyans: kutu sayısı neden $n^{1/3}$ ile büyür?

Gerçek risk eğrisi $p(x)$ ve kutu genişliği $h$ olsun. Kutunun tahmini, kutu içindeki ortalama risktir. $x$ noktasındaki hata iki kaynaktan gelir:

$$\text{MSE}(x) \approx \underbrace{\frac{p'(x)^2\,h^2}{12}}_{\text{yanlılık}^2} + \underbrace{\frac{p(x)(1 - p(x))}{n\,f(x)\,h}}_{\text{varyans}}$$

**Terimler:**
- $p'(x)$: risk eğrisinin eğimi. Eğri kutu içinde ne kadar dikse, kutuyu tek bir oranla temsil etmek o kadar yanlış olur.
- $h^2/12$: genişliği $h$ olan bir aralıkta düzgün dağılmış bir noktanın kutu ortasına uzaklığının karesinin ortalaması.
- $n\,f(x)\,h$: kutuya düşmesi beklenen gözlem sayısı ($f$ değişkenin yoğunluğu).
- $p(1-p)/(\text{gözlem sayısı})$: bir oranın örnekleme varyansı.

Genişlik büyüdükçe yanlılık artar, varyans azalır. Toplamın $h$'ye göre türevi sıfıra eşitlendiğinde $h^* \propto n^{-1/3}$ çıkar; yani en iyi kutu sayısı örneklem büyüklüğünün küp kökü hızında büyür. Bu, histogramlar için bilinen Freedman–Diaconis kuralının ($h = 2\,\text{IQR}\,n^{-1/3}$) aynı mantıkla türetilmiş karşılığıdır. Pratik sonuç şudur: 400 gözlemle 20 kutu çok fazladır ve simülasyonda bu ayar, hiç kutulamamaktan bile kötü bir test skoru verir.

**Kısaca:** kutulama kutu içi varyansı atar; medyan bölmesi korelasyonun %20'sini kaybettirir, 10 kutu sadece %2'sini. Az kutu yanlılık, çok kutu varyans demektir ve dengeli kutu sayısı örneklemin küp kökü hızında artar.

## WoE için monoton binning

Kredi skorlamada kutulamanın asıl amacı, her kutuyu **WoE (Weight of Evidence)** değeriyle kodlamaktır. WoE, [Categorical encoding](#kodlama) sayfasında tanımlandı ve [PD ve scorecard](#pd-scorecard) sayfasında bir puan tablosuna dönüşür. $i$. kutu için WoE ve değişkenin IV'si şöyledir:

$$\text{WoE}_i = \ln\frac{g_i / G}{b_i / B}, \qquad \text{IV} = \sum_i \left(\frac{g_i}{G} - \frac{b_i}{B}\right)\text{WoE}_i$$

**Terimler:**
- $g_i$, $b_i$: $i$. kutudaki iyi (ödeyen) ve kötü (temerrüde düşen) müşteri sayısı.
- $G$, $B$: toplam iyi ve kötü sayısı. $g_i/G$, iyilerin bu kutuya düşen payıdır.
- $\text{WoE}_i$: kutunun riskinin log ölçeğinde ortalamadan sapması; pozitifse kutu ortalamadan güvenli, negatifse risklidir.
- IV (Information Value): değişkenin iyileri kötülerden ne kadar ayırdığının özet ölçüsü.

Kaynaklar burada işarette ayrışır: Siddiqi'nin kitabı ve bu site $\ln(\%\text{iyi}/\%\text{kötü})$ kullanır; bazı kütüphaneler tersini kullanır ve o zaman bütün WoE'lerin işareti değişir. IV her iki tanımda da aynı çıkar.

### WoE neden logit ölçeğindedir?

Bayes kuralını odds biçiminde yazarsak şunu elde ederiz:

$$\ln\frac{P(\text{iyi} \mid B = i)}{P(\text{kötü} \mid B = i)} = \ln\frac{G}{B} + \ln\frac{P(B = i \mid \text{iyi})}{P(B = i \mid \text{kötü})} = \ln\frac{G}{B} + \text{WoE}_i$$

**Terimler:**
- Sol taraf: kutudaki bir müşterinin iyi olma log-odds'u, yani lojistik regresyonun modellediği büyüklük.
- $\ln(G/B)$: önsel log-odds; bütün portföyün iyi/kötü oranının logaritması.
- $\text{WoE}_i$: kutunun getirdiği kanıt; olabilirlik oranının logaritması.

Yani WoE, kutunun log-odds'a eklediği kanıttır. Değişkenler birbirinden koşullu bağımsız olsaydı (Naive Bayes varsayımı), WoE ile kodlanmış değişkenlerin lojistik regresyondaki katsayıları tam 1 çıkardı. Gerçekte değişkenler ilişkili olduğu için katsayılar 1'den sapar; bu sapma, değişkenin diğerlerinin zaten taşıdığı bilgiyi ne kadar tekrarladığını gösterir.

IV ise iyilerin ve kötülerin kutulara dağılımı arasındaki simetrik KL ıraksamasıdır (Jeffreys ıraksaması): $\text{IV} = D_{KL}(g \,\|\, b) + D_{KL}(b \,\|\, g)$. Log-toplam eşitsizliğinden ($a_1 \ln\frac{a_1}{b_1} + a_2 \ln\frac{a_2}{b_2} \ge (a_1 + a_2)\ln\frac{a_1 + a_2}{b_1 + b_2}$) şu sonuç çıkar: **iki kutuyu birleştirmek IV'yi asla artırmaz**. Bu yüzden ince kutulama örneklem içinde her zaman daha yüksek IV verir; IV'yi büyütmek için kutu sayısını artırmak, aslında gürültüye uymaktır. Simülasyonda 400 gözlem ve 20 kutuyla IV 0,79'a çıkar, ama test skoru kötüleşir.

### Monotonluk kısıtı ve PAV

Skorlamada genellikle kutuların kötü oranının değişkenle tek yönde (hep artan ya da hep azalan) değişmesi istenir. Bunun nedeni hem iş mantığıdır (bankayla daha uzun çalışan bir müşterinin daha riskli görünmesi açıklanamaz) hem de istikrardır: küçük iniş çıkışlar çoğunlukla örnekleme gürültüsüdür ve yeni veride kaybolur. Monotonluğu sağlamanın standart yolu **Pool Adjacent Violators (PAV)** algoritmasıdır. İnce kutularla başlanır; komşu iki kutu istenen yöne aykırıysa birleştirilir ve hiçbir ihlal kalmayana kadar bu tekrarlanır. PAV, ağırlıklı en küçük kareler anlamında en iyi monoton diziyi bulur; [kalibrasyon](#kalibrasyon) sayfasındaki isotonic regression da aynı algoritmadır.

**Örnek.** Bir bankanın kredi kartı başvurularında "bankayla çalışma süresi" altı kutuya bölünmüş olsun (5.000 iyi, 300 kötü müşteri):

| Süre (ay) | İyi | Kötü | Kötü oranı | WoE |
|---|---|---|---|---|
| 0–6 | 400 | 60 | %13,0 | −0,916 |
| 6–12 | 520 | 55 | %9,6 | −0,567 |
| 12–24 | 900 | 70 | %7,2 | −0,260 |
| 24–48 | 1.300 | 60 | %4,4 | 0,262 |
| 48–96 | 1.100 | 30 | %2,7 | 0,788 |
| 96+ | 780 | 25 | %3,1 | 0,627 |

İlk satırın WoE'sini hesaplayalım: iyilerin payı $400/5000 = 0{,}08$, kötülerin payı $60/300 = 0{,}20$, WoE $= \ln(0{,}08/0{,}20) = \ln 0{,}4 = -0{,}916$. Kötü oranı süre arttıkça düşüyor, ama son kutuda %2,7'den %3,1'e yükseliyor. PAV bu iki kutuyu birleştirir: 1.880 iyi, 55 kötü, kötü oranı %2,8 ve WoE 0,718. IV 0,3247'den 0,3229'a iner. Kaybedilen IV sadece 0,002'dir; karşılığında puan tablosu "süre arttıkça puan artar" kuralına uyar.

Monotonluk her zaman doğru kısıt değildir. Sürücü yaşı gibi gerçekten U biçimli bir riskte monotonluğu zorlamak, gençlerle yaşlıları aynı yöne iter ve ileri yaştaki riski gizler. Bu durumda çözüm U biçimine izin vermek (tek tepeli kısıt), değişkeni iki ayrı değişkene bölmek (örneğin 18–45 yaş ve 45 yaş üstü) ya da [GLM ve spline](#glm) kullanmaktır.

**Kısaca:** WoE, kutunun log-odds'a eklediği kanıttır ve IV iki dağılım arasındaki simetrik KL ıraksamasıdır. Birleştirme IV'yi hiç artırmadığı için IV'yi kovalamak aşırı kutulamaya götürür. PAV, ihlal eden komşuları birleştirerek monotonluğu az bir IV kaybıyla sağlar; U biçimli risklerde ise monotonluk yanlış bir kısıttır.

## Kaynaklar nerede ayrışıyor?

İstatistik literatürü ile kredi skorlama pratiği kutulamaya çok farklı bakar. Royston, Altman ve Sauerbrei (2006) ve Harrell (*Regression Modeling Strategies*) sürekli değişkenleri kutulamanın istatistiksel güç kaybettirdiğini, kutu sınırlarında gerçek dışı sıçramalar yarattığını ve veriye bakarak seçilen sınırların p-değerlerini iyimser yaptığını vurgular; bunun yerine spline ya da kesirli polinom önerirler. Siddiqi (*Intelligent Credit Scoring*) ve Thomas, Edelman ve Crook (*Credit Scoring and Its Applications*) ise kutulamayı yorumlanabilirlik, aykırı değerlere dayanıklılık, eksik değerlerin doğal kodlanması ve düzenleyicilere açıklanabilirlik için savunur. İki taraf da kendi amacı açısından haklıdır: amaç en yüksek doğruluksa spline ya da boosting genellikle kutulamadan iyidir (aşağıdaki deneyde gerçek riske en yakın log-loss'u spline verir); amaç herkesin okuyup denetleyebileceği bir puan tablosuysa kutulama bilinçli bir tercihtir.

İkinci ayrışma uygulamadadır. scikit-learn'deki `KBinsDiscretizer` sadece denetimsiz yöntemleri (uniform, quantile, kmeans) sunar; MDLP ve ChiMerge için ayrı paketler ya da kendi kodun gerekir. Navas-Palencia'nın `optbinning` paketi kutulamayı monotonluk ve en az kutu büyüklüğü gibi kısıtlarla bir optimizasyon problemi (karma tamsayılı programlama) olarak çözer; PAV gibi sezgisel birleştirmeden farklı olarak kısıtlar altındaki en iyi kutulamayı bulmayı garanti eder.

## Simülasyon

Simülasyonda dört farklı ilişki üzerinde yedi yöntemi karşılaştırabilirsin. Her yöntem sınırları eğitim örnekleminde seçer; kutuların olay oranları da eğitimden hesaplanır ve 20.000 gözlemlik ayrı bir test örnekleminde log-loss ölçülür.

<!-- sim -->

Denemeye değer birkaç şey (sayılar 20 farklı örneklemin ortalamasıdır):

- **Az veri, çok kutu:** sürücü yaşı verisinde 400 gözlem ve eşit frekanslı 20 kutuyla test log-loss 0,2527'dir; bu, hiç kutulamadan tek bir oran kullanmanın skorundan (0,2510) bile kötüdür. Aynı veride 5 kutu 0,2501 verir. Bu ayarda IV 0,79'a çıkar: yüksek IV burada gürültüye uyulduğunu gösterir.
- **MDLP'nin temkini:** 2.000 gözlemde MDLP ortalama 2,3 kutu yapar; 6.000 gözlemde 3,3 kutuya çıkar ve log-loss 0,2459'dan 0,2428'e iner. Ağaç 6 yaprakla 2.000 gözlemde 0,2461, 6.000 gözlemde 0,2426 verir.
- **Sıçrayan risk:** bekleme süresi verisinde iki yapraklı ağaç sınırı 30 dakikanın yakınına koyar ve sadece iki kutuyla (0,3322) beş eşit frekanslı kutu kadar (0,3326) iyi bir skor verir.
- **Çarpık dağılım:** gelir verisinde eşit genişlikli 5 kutunun en küçüğünde ortalama 3 gözlem kalır ve log-loss 0,4785 olur; eşit frekanslı 5 kutu 0,4565 verir.
- **Monotonluk:** azalan riskte (çalışma süresi) monoton yöntem eşit frekanstan biraz iyidir (0,2401'e karşı 0,2424). U biçimli riskte ise monotonluk ileri yaştaki yükselişi siler.

## Python ile

Aşağıdaki kod elle çözülen örneği `KBinsDiscretizer` ile tekrarlar, kutulamanın korelasyondan ne kadar götürdüğünü bir milyon gözlemle ölçer, MDLP'nin aynı örüntüyü ne zaman kabul ettiğini gösterir, WoE tablosundaki birleştirmenin IV'yi nasıl etkilediğini hesaplar ve son olarak U biçimli bir risk üzerinde yöntemleri 10 farklı örneklemde karşılaştırır. ChiMerge, MDLP ve monoton binning için kısa birer uygulama yazdık, çünkü scikit-learn bunları içermez.

```python
import numpy as np, pandas as pd, math, warnings
from scipy.stats import chi2
from sklearn.preprocessing import KBinsDiscretizer, SplineTransformer, OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import log_loss, roc_auc_score
warnings.filterwarnings("ignore")
rng = np.random.default_rng(0)

# --- 0) Elle çözülen örnek: 10 sürücü
age = np.array([18, 20, 22, 25, 29, 34, 41, 48, 57, 66]); cl = np.array([1, 1, 0, 1, 0, 0, 0, 0, 1, 0])
for s in ["uniform", "quantile", "kmeans"]:
    kb = KBinsDiscretizer(3, encode="ordinal", strategy=s, subsample=None).fit(age.reshape(-1, 1))
    b = kb.transform(age.reshape(-1, 1)).ravel().astype(int)
    print(f"{s:9s} sınırlar {np.round(kb.bin_edges_[0], 2)} kutular {b} hasar oranı {[float(round(cl[b == j].mean(), 2)) for j in range(3)]}")

# --- 1) Medyan bölmesi ve k kutu: korelasyonun ne kadarı kalıyor? (teori: corr(X, E[X|kutu]))
x = rng.normal(size=1_000_000); y = 0.5 * x + np.sqrt(1 - 0.25) * rng.normal(size=x.size)
r0 = np.corrcoef(x, y)[0, 1]; out = []
for k in [2, 3, 5, 10, 20]:
    b = pd.qcut(x, k, labels=False); m = pd.Series(x).groupby(b).transform("mean").values
    out.append({"k": k, "corr(X, kutu ort.)": np.corrcoef(x, m)[0, 1], "corr(Y, kutu ort.) / corr(Y, X)": np.corrcoef(y, m)[0, 1] / r0})
print(pd.DataFrame(out).round(3).to_string(index=False)); print("sqrt(2/pi) =", round(math.sqrt(2 / math.pi), 3))

# --- 2) MDLP: aynı örüntü, daha çok veri
def H(v):
    p = np.mean(v); return 0.0 if p in (0, 1) else -(p * math.log2(p) + (1 - p) * math.log2(1 - p))
def mdl_test(xs, ys):
    o = np.argsort(xs, kind="stable"); xs, ys = xs[o], ys[o]; N = len(ys); best = None
    for i in range(1, N):
        if xs[i] == xs[i - 1]: continue
        l, r = ys[:i], ys[i:]; g = H(ys) - (len(l) * H(l) + len(r) * H(r)) / N
        if best is None or g > best[0]: best = (g, i)
    g, i = best; l, r = ys[:i], ys[i:]
    k, k1, k2 = len(set(ys)), len(set(l)), len(set(r))
    d = math.log2(3 ** k - 2) - (k * H(ys) - k1 * H(l) - k2 * H(r))
    return (xs[i - 1] + xs[i]) / 2, g, math.log2(N - 1) / N + d / N
for rep in [1, 3, 10]:
    c, g, t = mdl_test(np.repeat(age, rep), np.repeat(cl, rep))
    print(f"N={10*rep}: en iyi kesim {c}, kazanç {g:.3f}, MDL eşiği {t:.3f}, kabul: {g > t}")

# --- 3) WoE ve IV: birleştirme IV'yi hiç artırmaz
g = np.array([400, 520, 900, 1300, 1100, 780]); b = np.array([60, 55, 70, 60, 30, 25])
def woe_iv(g, b):
    pg, pb = g / g.sum(), b / b.sum(); w = np.log(pg / pb); return w, ((pg - pb) * w).sum()
w, iv = woe_iv(g, b); print("kötü oranı", np.round(b / (g + b), 4)); print("WoE", np.round(w, 3), "IV", round(iv, 4))
g2 = np.r_[g[:4], g[4:].sum()]; b2 = np.r_[b[:4], b[4:].sum()]; w2, iv2 = woe_iv(g2, b2)
print("birleşik kötü oranı", np.round(b2 / (g2 + b2), 4), "WoE", np.round(w2, 3), "IV", round(iv2, 4))

# --- 4) Yöntemlerin karşılaştırması: U biçimli risk (sürücü yaşı ve hasar)
def gen(n, rng):
    a = 18 + rng.gamma(2.2, 11, n); a = np.clip(a, 18, 85)
    p = 0.04 + 0.22 * np.exp(-(a - 18) / 6) + 0.12 * np.clip((a - 62) / 20, 0, None) ** 2
    return a, (rng.random(n) < p).astype(int), p
def chimerge(x, y, kmax=10, alpha=0.05, pre=30):
    e = np.unique(np.quantile(x, np.linspace(0, 1, pre + 1)[1:-1])); b = np.digitize(x, e)
    cnt = [[np.sum((b == j) & (y == 0)), np.sum((b == j) & (y == 1))] for j in range(len(e) + 1)]; e = list(e)
    def chi(a, c):
        A = np.array([a, c], float); E = A.sum(1, keepdims=True) * A.sum(0, keepdims=True) / A.sum(); E[E == 0] = 0.1; return ((A - E) ** 2 / E).sum()
    th = chi2.ppf(1 - alpha, 1)
    while len(cnt) > 1:
        cs = [chi(cnt[j], cnt[j + 1]) for j in range(len(cnt) - 1)]; j = int(np.argmin(cs))
        if cs[j] > th and len(cnt) <= kmax: break
        cnt[j] = [cnt[j][0] + cnt[j + 1][0], cnt[j][1] + cnt[j + 1][1]]; del cnt[j + 1]; del e[j]
    return np.array(e)
def mdlp(x, y):
    o = np.argsort(x); x, y = x[o], y[o]; cuts = []
    def rec(lo, hi):
        xs, ys = x[lo:hi], y[lo:hi]; N = len(ys)
        if N < 4: return
        c1 = np.cumsum(ys); tot = c1[-1]; best = None
        idx = np.nonzero(xs[1:] != xs[:-1])[0] + 1
        for i in idx:
            nl, nr = i, N - i; pl, pr = c1[i - 1] / nl, (tot - c1[i - 1]) / nr
            h = lambda p: 0 if p in (0, 1) else -(p * math.log2(p) + (1 - p) * math.log2(1 - p))
            ent = (nl * h(pl) + nr * h(pr)) / N
            if best is None or ent < best[0]: best = (ent, i)
        if best is None: return
        ent, i = best; l, r = ys[:i], ys[i:]; g = H(ys) - ent
        k, k1, k2 = len(set(ys)), len(set(l)), len(set(r)); d = math.log2(3 ** k - 2) - (k * H(ys) - k1 * H(l) - k2 * H(r))
        if g > math.log2(N - 1) / N + d / N:
            cuts.append((xs[i - 1] + xs[i]) / 2); rec(lo, lo + i); rec(lo + i, hi)
    rec(0, len(x)); return np.sort(cuts)
def monotone(x, y, pre=20, kmax=10):
    e = list(np.unique(np.quantile(x, np.linspace(0, 1, pre + 1)[1:-1]))); b = np.digitize(x, e)
    n = [np.sum(b == j) for j in range(len(e) + 1)]; s = [np.sum(y[b == j]) for j in range(len(e) + 1)]
    sign = -1 if np.corrcoef(x, y)[0, 1] < 0 else 1
    changed = True
    while changed:
        changed = False
        for j in range(len(n) - 1):
            if sign * (s[j + 1] / n[j + 1] - s[j] / n[j]) < 0:
                n[j] += n[j + 1]; s[j] += s[j + 1]; del n[j + 1]; del s[j + 1]; del e[j]; changed = True; break
    while len(n) > kmax:
        d = [abs(s[j + 1] / n[j + 1] - s[j] / n[j]) for j in range(len(n) - 1)]; j = int(np.argmin(d))
        n[j] += n[j + 1]; s[j] += s[j + 1]; del n[j + 1]; del s[j + 1]; del e[j]
    return np.array(e)
def tree_cuts(x, y, k):
    t = DecisionTreeClassifier(max_leaf_nodes=k, min_samples_leaf=max(30, len(x) // 50), random_state=0).fit(x.reshape(-1, 1), y)
    return np.sort(t.tree_.threshold[t.tree_.feature == 0])
def bin_model(cuts, xtr, ytr, xte):
    btr, bte = np.digitize(xtr, cuts), np.digitize(xte, cuts); K = len(cuts) + 1
    rate = np.array([(ytr[btr == j].sum() + ytr.mean()) / ((btr == j).sum() + 1) for j in range(K)]); return rate[bte]
res = []
for seed in range(10):
    r = np.random.default_rng(100 + seed); xtr, ytr, _ = gen(5000, r); xte, yte, pte = gen(50000, r)
    meths = {}
    for s, k in [("uniform", 5), ("quantile", 5), ("quantile", 10), ("quantile", 40), ("kmeans", 5)]:
        kb = KBinsDiscretizer(k, encode="ordinal", strategy=s, subsample=None).fit(xtr.reshape(-1, 1)); meths[f"{s} {k}"] = kb.bin_edges_[0][1:-1]
    meths["ağaç 6 yaprak"] = tree_cuts(xtr, ytr, 6); meths["ChiMerge"] = chimerge(xtr, ytr); meths["MDLP"] = mdlp(xtr, ytr); meths["monoton (zorla)"] = monotone(xtr, ytr)
    for name, c in meths.items():
        p = bin_model(c, xtr, ytr, xte); res.append({"yöntem": name, "kutu": len(c) + 1, "log-loss": log_loss(yte, p), "AUC": roc_auc_score(yte, p)})
    lr = LogisticRegression().fit(xtr.reshape(-1, 1), ytr); p = lr.predict_proba(xte.reshape(-1, 1))[:, 1]
    res.append({"yöntem": "lojistik (ham, doğrusal)", "kutu": 0, "log-loss": log_loss(yte, p), "AUC": roc_auc_score(yte, p)})
    sp = SplineTransformer(n_knots=5, degree=3).fit(xtr.reshape(-1, 1)); lr = LogisticRegression(C=10, max_iter=2000).fit(sp.transform(xtr.reshape(-1, 1)), ytr)
    p = lr.predict_proba(sp.transform(xte.reshape(-1, 1)))[:, 1]; res.append({"yöntem": "lojistik + spline", "kutu": 0, "log-loss": log_loss(yte, p), "AUC": roc_auc_score(yte, p)})
    res.append({"yöntem": "gerçek olasılık (alt sınır)", "kutu": 0, "log-loss": log_loss(yte, pte), "AUC": roc_auc_score(yte, pte)})
R = pd.DataFrame(res).groupby("yöntem", sort=False).mean().round(4); print(R.to_string())
```

Çıktı:

```
uniform   sınırlar [18. 34. 50. 66.] kutular [0 0 0 0 0 1 1 1 2 2] hasar oranı [0.6, 0.0, 0.5]
quantile  sınırlar [18. 25. 41. 66.] kutular [0 0 0 1 1 1 2 2 2 2] hasar oranı [0.67, 0.33, 0.25]
kmeans    sınırlar [18.   34.58 53.   66.  ] kutular [0 0 0 0 0 0 1 1 2 2] hasar oranı [0.5, 0.0, 0.5]
 k  corr(X, kutu ort.)  corr(Y, kutu ort.) / corr(Y, X)
 2               0.798                            0.799
 3               0.891                            0.891
 5               0.947                            0.948
10               0.979                            0.979
20               0.992                            0.992
sqrt(2/pi) = 0.798
N=10: en iyi kesim 21.0, kazanç 0.322, MDL eşiği 0.566, kabul: False
N=30: en iyi kesim 21.0, kazanç 0.322, MDL eşiği 0.245, kabul: True
N=100: en iyi kesim 21.0, kazanç 0.322, MDL eşiği 0.091, kabul: True
kötü oranı [0.1304 0.0957 0.0722 0.0441 0.0265 0.0311]
WoE [-0.916 -0.567 -0.26   0.262  0.788  0.627] IV 0.3247
birleşik kötü oranı [0.1304 0.0957 0.0722 0.0441 0.0284] WoE [-0.916 -0.567 -0.26   0.262  0.718] IV 0.3229
                             kutu  log-loss     AUC
yöntem                                             
uniform 5                     5.0    0.2443  0.6220
quantile 5                    5.0    0.2460  0.6089
quantile 10                  10.0    0.2443  0.6284
quantile 40                  40.0    0.2451  0.6277
kmeans 5                      5.0    0.2443  0.6237
ağaç 6 yaprak                 6.0    0.2436  0.6251
ChiMerge                      6.5    0.2435  0.6254
MDLP                          3.2    0.2433  0.6109
monoton (zorla)               5.8    0.2462  0.5823
lojistik (ham, doğrusal)      0.0    0.2510  0.5551
lojistik + spline             0.0    0.2413  0.6438
gerçek olasılık (alt sınır)   0.0    0.2407  0.6474
```

Sonuçlar teoriyle uyumludur. Kutulanmış korelasyon oranları $\sqrt{2/\pi}$'nin ve varyans ayrıştırmasının öngördüğü değerleri tutturur. Karşılaştırmada her kutulama yöntemi ham doğrusal lojistik regresyondan (log-loss 0,2510, AUC 0,555) çok daha iyidir, çünkü U biçimini yakalar. Ama hiçbiri spline'a (0,2413) ve gerçek risk eğrisine (0,2407) ulaşamaz, çünkü bir basamak fonksiyonu eğriyi ancak kabaca izleyebilir. U biçimli bir ilişkide monotonluğu zorlamak AUC'yi 0,58'e düşürür ve en kötü kutulama sonucunu verir. MDLP ortalama 3,2 kutuyla log-loss'ta en iyi kutulamalar arasındadır, ama AUC'si daha düşüktür: az kutu, kutu içindeki sıralama bilgisini kaybettirir.

**Kısaca:** denetimli yöntemler (ağaç, ChiMerge, MDLP) hedefe göre sınır seçer ve az kutuyla iyi sonuç verir; denetimsiz yöntemler daha fazla kutuya ihtiyaç duyar. Saf doğruluk için spline kutulamadan iyidir; kutulama, yorumlanabilirlik ve kısıtlar istendiğinde seçilir.

## Sık görülen sorunlar ve nasıl çözülür?

- **Sınırları bütün veride seçmek (sızıntı).** Denetimli kutulama hedefi kullandığı için kendisi bir modeldir. Sınırlar test verisi de görülerek seçilirse skor iyimser çıkar. *Çözüm:* kutulamayı bir `Pipeline` içine koy ve sınırları sadece eğitim katlarında öğren; WoE değerlerini de katlar dışında (out-of-fold) hesapla.
- **Boş ya da çok küçük kutular.** Eşit genişlik çarpık veride boş kutular, ağaç ise sıfır olaylı kutular üretebilir; böyle bir kutunun WoE'si sonsuza gider. *Çözüm:* her kutuda en az gözlem ve en az olay sayısı şartı koy (skorlamada sık kullanılan bir kural, her kutuda gözlemlerin en az %5'i ve birkaç kötü bulunmasıdır), WoE'de küçük bir düzeltme (sayılara 0,5 eklemek) kullan, veriyi logaritmayla dönüştür ya da eşit frekansa geç.
- **Çok fazla kutu.** IV ve eğitim skoru artarken test skoru düşer. *Çözüm:* kutu sayısını örneklem büyüklüğüne göre seç ($n^{1/3}$ mertebesinde), MDLP ya da ChiMerge gibi istatistiksel bir durma ölçütü kullan ya da kutu sayısını çapraz doğrulamayla ayarla.
- **Sınırlarda yapay sıçramalar.** 39 ve 40 yaşındaki iki kişi çok farklı puan alabilir. *Çözüm:* sıçrama gerçekse (yasal bir eşik gibi) sorun yoktur; değilse spline ya da GAM kullan veya kutu sınırlarını yuvarlak ve anlamlı değerlere çek.
- **Zamanla eskiyen kutular.** Enflasyon gelir kutularını eskitir: geçen yılın "yüksek gelir" kutusu bu yıl ortalama gelirdir. *Çözüm:* kutuları reel değerlerle ya da göreli ölçülerle (gelirin bölge ortalamasına oranı gibi) kur ve kutu dağılımını [PSI](#ifrs9-dogrulama) ile izle.
- **Monotonluğu yanlış yerde zorlamak.** U biçimli bir ilişki tek yöne zorlanınca bilgi kaybolur. *Çözüm:* önce ince kutuların oranlarını çiz; gerçek bir U biçimi varsa tek tepeli kısıt kullan ya da değişkeni ikiye böl.
- **Kategorik değişkenlerde çok sayıda seviye.** Meslek ya da il gibi değişkenlerin onlarca seviyesi olabilir. *Çözüm:* seviyeleri olay oranına göre sıralayıp aynı yöntemlerle (ChiMerge, ağaç) birleştir; nadir seviyeleri önce bir "diğer" grubunda topla.

## Kendini sına

<details><summary>1. 0 ile 200 arasında değişen bir değişkeni eşit genişlikli 4 kutuya bölersen kesim noktaları ne olur? Değişkenin %90'ı 0–20 arasındaysa bu iyi bir kutulama mıdır?</summary>

Genişlik $200/4 = 50$, kesim noktaları 50, 100 ve 150'dir. Değerlerin %90'ı 0–20 arasındaysa hepsi ilk kutuya düşer ve diğer üç kutu çok az gözlem içerir. Bu kötü bir kutulamadır; eşit frekans ya da logaritma dönüşümünden sonra eşit genişlik daha uygundur.
</details>

<details><summary>2. Bir kümede 8 gözlemin 4'ü olay. Bir kesim onu 4 olaylı 4 gözlem ve 0 olaylı 4 gözlem olarak ikiye bölüyor. Bilgi kazancı kaç bittir?</summary>

Önceki entropi $H(0{,}5) = 1$ bittir. İki parça da saf olduğu için sonraki entropi 0'dır. Kazanç 1 bittir, yani kesim belirsizliği tamamen ortadan kaldırır.
</details>

<details><summary>3. MDLP neden 10 gözlemde reddettiği bir kesimi aynı oranlarla 100 gözlemde kabul eder?</summary>

Kazanç gözlem başına ölçülür ve oranlar aynı kaldıkça değişmez. Eşik ise $\log_2(N-1)/N + \Delta/N$ olduğu için $N$ büyüdükçe küçülür. Kesimi anlatmanın sabit maliyeti çok sayıda gözleme bölündüğünde önemsizleşir: aynı örüntünün çok gözlemde tekrarlanması onun tesadüf olmadığına dair kanıttır.
</details>

<details><summary>4. Normal dağılımlı bir değişkeni medyandan ikiye bölmek, hedefle olan korelasyonu hangi oranda düşürür? Bu değer nereden gelir?</summary>

$\sqrt{2/\pi} \approx 0{,}798$ oranında. Medyan bölmesinden sonra her gözlem kendi yarısının ortalamasıyla temsil edilir; standart normalde bu ortalamalar $\pm E|Z| = \pm\sqrt{2/\pi}$'dir. $X$ ile bu kodlama arasındaki korelasyon $\sqrt{2/\pi}$'dir ve hedef $X$'e doğrusal bağlıysa onun korelasyonu da aynı oranda azalır.
</details>

<details><summary>5. Bir kutuda iyilerin payı %10, kötülerin payı %25. WoE nedir ve bu kutu ortalamaya göre riskli midir?</summary>

$\text{WoE} = \ln(0{,}10/0{,}25) = \ln 0{,}4 = -0{,}916$. Negatif WoE, kötülerin bu kutuda iyilere göre orantısız fazla olduğunu, yani kutunun ortalamadan riskli olduğunu gösterir.
</details>

<details><summary>6. Bir analist "IV'yi artırmak için kutu sayısını 5'ten 25'e çıkardım, IV 0,30'dan 0,45'e yükseldi" diyor. Değişken gerçekten daha güçlü mü oldu?</summary>

Hayır. İki kutuyu birleştirmek IV'yi hiç artırmadığına göre, kutuları bölmek örneklemde IV'yi hep artırır ya da aynı bırakır; artışın bir kısmı gürültüye uyumdur. Değişkenin gücü yeni veride (test ya da zaman dışı örneklemde) ölçülmeli ve kutularda en az gözlem ve olay şartı aranmalıdır.
</details>

<details><summary>7. Sürücü yaşı ile hasar arasında U biçimli bir ilişki var. Puan tablosu için monoton binning kullanmak doğru mu?</summary>

Hayır. Monotonluk kısıtı gençlerin ve yaşlıların yüksek riskini aynı anda temsil edemez; ikisinden birini ortalamaya karıştırır. U biçimine izin veren (tek tepeli) bir kısıt kullanmak, değişkeni iki ayrı değişkene bölmek ya da kutuları kısıtsız seçip iş açısından gerekçelendirmek daha doğrudur.
</details>

## Bu konu neden var?

[Permutation importance ve PDP](#feature-importance) bir modelin genel davranışını anlatır: "model genel olarak alana çok dayanıyor", "alan arttıkça kira tahmini ortalamada artıyor". Ama çoğu zaman soru tek bir tahmin hakkındadır. Bir kredi başvurusu reddedildiğinde müşteri "neden ben?" diye sorar; bir hastaya yüksek risk skoru verildiğinde doktor "bu hastada skoru yükselten ne?" diye merak eder; bir dairenin kira tahmini beklenenden düşük çıktığında emlakçı "model bu daireyi neden düşük buldu?" diye sorar. Bu tür sorulara **yerel açıklama** (local explanation) denir.

Bu sayfada iki yerel açıklama yöntemini ele alıyoruz. **SHAP**, oyun teorisinden gelen Shapley değerlerini kullanarak bir tahmini, özellikler arasında adil biçimde paylaştırır: "Ortalama kira 18,9 bin TL; bu dairenin tahmini 20,6. Aradaki 1,7 binin +5,4'ü merkezde olmasından, −5,4'ü küçük olmasından, +2,1'i binanın yeni olmasından geliyor." **LIME** ise tahminin çevresinde modeli basit bir doğrusal modelle taklit eder ve o yerel modelin katsayılarını açıklama olarak sunar. Her ikisi de modelin içine bakmadan, yalnızca modele girdiler verip çıktısını izleyerek çalışır.

> **Gerçek hayatta:** bazı ülkelerde, örneğin ABD'de, kredi başvurusu reddedilen kişiye kararı etkileyen başlıca nedenlerin bildirilmesi yasal bir zorunluluktur. Bir banka, gradient boosting modelinin her ret kararı için SHAP değerlerini hesaplar ve en olumsuz etkiye sahip iki üç özelliği ("son 6 ayda 3 gecikme", "kart limitinin %95'i kullanılmış") ret mektubuna yazar.

**Kısaca:** SHAP ve LIME, tek bir tahminin hangi özellikler yüzünden ortalamadan farklı çıktığını açıklayan yerel yöntemlerdir.

## Shapley değeri: bir ödülü adil paylaştırmak

Shapley değeri, ekonomi dalı olan oyun teorisinden gelir. Lloyd Shapley 1953'te şu soruyu sordu: birkaç oyuncu birlikte çalışıp bir kazanç elde ettiyse, bu kazancı aralarında nasıl adil paylaştırırız? Zorluk şudur: oyuncuların katkıları birbirinden bağımsız değildir. Bir şirkette bir yazılımcı ile bir tasarımcı tek başlarına küçük işler çıkarırken birlikte büyük bir ürün yapabilirler; ortaya çıkan ek değeri kime yazacağız?

Shapley'in cevabı şudur: oyuncuların takıma **katılma sırasını** düşün. Her oyuncu takıma katıldığı anda kazancı ne kadar artırıyorsa, o sıralamada onun **marjinal katkısı** odur. Bütün olası sıralamaları dene ve her oyuncunun marjinal katkılarının ortalamasını al. Bu ortalama, o oyuncunun Shapley değeridir.

Makine öğrenmesinde "oyuncular" özelliklerdir, "kazanç" ise bir tahminin ortalama tahminden farkıdır. Bir özellik takımına "katılmak", modelin o özelliğin bu satırdaki gerçek değerini bilmesi demektir; katılmamış özellikler ise bilinmiyor kabul edilir.

**Elle örnek: bir dairenin kirası.** Bir kira tahmin modeli var ve bütün dairelerin ortalama tahmini aylık 15 bin TL. İncelediğimiz daire 120 m², şehir merkezinde ve deniz manzaralı; model bu daire için 26 bin TL tahmin ediyor. Aradaki 11 bin TL'yi üç özelliğe, yani **alan** (A), **konum** (K) ve **manzara** (M) özelliklerine paylaştırmak istiyoruz. Bunun için modelin, özelliklerin her alt kümesi bilindiğinde ne tahmin ettiğini bilmemiz gerekir; buna **değer fonksiyonu** $v(S)$ denir:

| Bilinen özellikler $S$ | hiçbiri | A | K | M | A, K | A, M | K, M | A, K, M |
|---|---|---|---|---|---|---|---|---|
| Tahmin $v(S)$ (bin TL) | 15 | 18 | 19 | 16 | 25 | 19 | 20 | 26 |

Tabloyu okuyalım. Model yalnızca alanın 120 m² olduğunu bilse 18, yalnızca merkezde olduğunu bilse 19 tahmin eder. İkisini birlikte bildiğinde 25 tahmin eder; bu, tek tek etkilerin toplamından ($15 + 3 + 4 = 22$) 3 bin TL fazladır. Demek ki büyük bir dairenin merkezde olması ekstra değerlidir: alan ile konum arasında bir **etkileşim** vardır. Manzara ise her durumda tahmine tam 1 bin TL ekler ve kimseyle etkileşmez.

Üç oyuncunun $3! = 6$ farklı katılma sırası vardır. Her sırada her özelliğin marjinal katkısını hesaplayalım:

| Katılma sırası | Alan | Konum | Manzara |
|---|---|---|---|
| A → K → M | 3 | 7 | 1 |
| A → M → K | 3 | 7 | 1 |
| K → A → M | 6 | 4 | 1 |
| K → M → A | 6 | 4 | 1 |
| M → A → K | 3 | 7 | 1 |
| M → K → A | 6 | 4 | 1 |
| **Ortalama (Shapley)** | **4,5** | **5,5** | **1** |

İlk satırı adım adım okuyalım: hiçbir şey bilinmezken tahmin 15'tir; alan katılınca 18 olur (alanın katkısı 3), ardından konum katılınca 25 olur (konumun katkısı 7), en son manzara katılınca 26 olur (manzaranın katkısı 1). Üçüncü satırda konum önce katıldığı için 15'ten 19'a, yani 4 ekler; ardından alan 19'dan 25'e, yani 6 ekler. Etkileşimden gelen 3 bin TL, alan ile konumdan hangisi **sonra** katılırsa ona yazılmaktadır. Altı sıralamanın ortalamasını aldığımızda bu adaletsizlik ortadan kalkar: alan 4,5, konum 5,5 ve manzara 1 alır. Toplam $4{,}5 + 5{,}5 + 1 = 11$'dir; yani tahmin ile ortalama arasındaki farkın tamamı paylaştırılmıştır. Etkileşimden gelen 3 bin TL ise iki özellik arasında yarı yarıya bölünmüştür: alanın tek başına katkısı 3'tü, 1,5 ekleyerek 4,5 oldu; konumun tek başına katkısı 4'tü, 1,5 ekleyerek 5,5 oldu.

Aynı hesap, sıralamaları tek tek yazmadan bir formülle de yapılabilir:

$$\phi_j = \sum_{S \subseteq F \setminus \{j\}} \frac{|S|!\,(M - |S| - 1)!}{M!}\,\big[v(S \cup \{j\}) - v(S)\big]$$

**Terimler:**
- $\phi_j$ (fi): $j$. özelliğin Shapley değeri, yani bu tahmindeki payı. Örnekte alan için $\phi_A = 4{,}5$ bin TL.
- $F$: bütün özelliklerin kümesi; $M$ onların sayısı (örnekte 3).
- $S$: $j$ dışındaki özelliklerden oluşan herhangi bir alt küme; "$j$ katılmadan önce takımda bulunanlar".
- $v(S \cup \{j\}) - v(S)$: $j$, $S$ takımına katıldığında tahminin ne kadar değiştiği, yani marjinal katkı.
- $\frac{|S|!\,(M - |S| - 1)!}{M!}$: o alt kümenin ağırlığı; bütün sıralamalar içinde, $j$'den önce tam olarak $S$'deki özelliklerin geldiği sıralamaların payıdır. $|S|$, $S$'nin eleman sayısıdır.

Alan için kontrol edelim. $S = \emptyset$ (alan ilk gelir): ağırlık $\frac{0!\,2!}{3!} = \frac{1}{3}$, katkı $18 - 15 = 3$. $S = \{K\}$: ağırlık $\frac{1!\,1!}{3!} = \frac{1}{6}$, katkı $25 - 19 = 6$. $S = \{M\}$: ağırlık $\frac{1}{6}$, katkı $19 - 16 = 3$. $S = \{K, M\}$ (alan en son gelir): ağırlık $\frac{2!\,0!}{3!} = \frac{1}{3}$, katkı $26 - 20 = 6$. Toplam: $\frac{3}{3} + \frac{6}{6} + \frac{3}{6} + \frac{6}{3} = 1 + 1 + 0{,}5 + 2 = 4{,}5$. Sıralama tablosuyla aynı sonuç.

**Kısaca:** Shapley değeri, bir özelliğin bütün olası katılma sıralarındaki marjinal katkılarının ortalamasıdır; etkileşimleri ilgili özellikler arasında eşit paylaştırır ve payların toplamı her zaman tahmin ile ortalama arasındaki farka eşittir.

## Neden "adil"? Dört özellik

Shapley değerini özel kılan, aşağıdaki dört doğal adalet koşulunu aynı anda sağlayan **tek** paylaştırma yöntemi olmasıdır. Bu, matematiksel olarak kanıtlanmış bir sonuçtur.

1. **Verimlilik (efficiency):** payların toplamı tam olarak dağıtılacak kazanca eşittir. SHAP dilinde buna **yerel doğruluk** (local accuracy) denir: $\phi_0 + \sum_j \phi_j = f(x)$, burada $\phi_0$ ortalama tahmindir. Örnekte $15 + 4{,}5 + 5{,}5 + 1 = 26$.
2. **Simetri:** her koalisyona aynı katkıyı yapan iki özellik aynı payı alır.
3. **Kukla (dummy):** hiçbir koalisyona katkı yapmayan bir özellik sıfır alır. Model bir özelliği hiç kullanmıyorsa SHAP değeri her zaman sıfırdır.
4. **Toplanabilirlik (additivity):** iki modelin toplamını açıklarken her özelliğin payı, iki modeldeki paylarının toplamıdır. Bu sayede yüzlerce ağaçtan oluşan bir modelin SHAP değerleri, ağaçların SHAP değerlerinin toplamı olarak hesaplanabilir.

**Kısaca:** Shapley değeri, payların toplamının tahmine eşit olması, eşit katkıların eşit ödüllenmesi, katkısızların sıfır alması ve toplanabilirlik koşullarını birlikte sağlayan tek yöntemdir.

## SHAP: Shapley değerini modele uygulamak

Elle örnekte $v(S)$ değerlerini bir tablodan okuduk. Gerçek bir modelde ise "alan bilinmiyor" ne demektir? Model her zaman dört özelliğin hepsini girdi olarak ister. **SHAP** (SHapley Additive exPlanations) bunu şöyle çözer: bilinmeyen özelliklerin yerine bir **arka plan verisinden** (genellikle eğitim verisinden) değerler koyar ve tahminlerin ortalamasını alır. Örneğin $v(\{\text{alan}\})$, bu dairenin alanı korunurken diğer özelliklerin arka plandaki bütün dairelerden alındığı yapay satırların ortalama tahminidir. Bu, [PDP](#feature-importance) hesabıyla aynı mantıktır; bu yüzden aynı uyarı burada da geçerlidir: özellikler güçlü biçimde korelasyonluysa bu yapay satırlar gerçekte görülmemiş kombinasyonlar içerebilir.

$M$ özellik için $2^M$ alt küme vardır; 4 özellikte 16, 30 özellikte bir milyardan fazla. Bu yüzden pratikte üç yaklaşım kullanılır. **Exact** (kesin) hesap, az sayıda özellik için bütün alt kümeleri dener. **KernelSHAP**, alt kümelerden rastgele bir örneklem alır ve Shapley ağırlıklarıyla ağırlıklandırılmış bir doğrusal regresyon kurarak değerleri yaklaşık olarak bulur; her modelde çalışır ama yavaştır. **TreeSHAP** ise ağaç tabanlı modellerin (karar ağacı, random forest, gradient boosting) yapısını kullanarak kesin Shapley değerlerini çok hızlı hesaplar; tablo verisinde en sık kullanılan yöntem budur.

Doğrusal bir model için sonuç çok sadedir. Model $f(x) = \beta_0 + \sum_j \beta_j x_j$ ise ve özellikler bağımsız kabul ediliyorsa:

$$\phi_j = \beta_j\,\big(x_j - \mathbb{E}[x_j]\big)$$

**Terimler:**
- $\beta_j$: $j$. özelliğin katsayısı; özellik bir birim arttığında tahminin ne kadar değiştiği.
- $x_j$: açıkladığımız satırdaki özellik değeri.
- $\mathbb{E}[x_j]$: o özelliğin arka plan verisindeki ortalaması.
- Sonuç: bir özelliğin payı, "ortalamadan ne kadar farklı olduğu" çarpı "bir birim farkın ne kadar etki ettiği"dir. Örneğin bina yaşının katsayısı −0,12 (yıl başına 120 TL düşüş) ve ortalama bina yaşı 20,2 yıl ise, 3 yıllık bir binanın SHAP değeri $-0{,}12 \times (3 - 20{,}2) = +2{,}07$ bin TL olur: bina ortalamadan 17 yıl daha yeni olduğu için tahmini 2.070 TL yukarı iter.

Bu formül önemli bir şeyi açıkça gösterir: SHAP değeri, katsayının kendisi değildir. Katsayı "bir birim artış ne yapar?" sorusunun, SHAP değeri ise "bu satırın değeri, ortalama bir satıra göre tahmini ne kadar değiştirdi?" sorusunun cevabıdır. Ortalama değere sahip bir özelliğin katsayısı ne kadar büyük olursa olsun SHAP değeri sıfırdır.

**Kısaca:** SHAP, bilinmeyen özelliklerin yerine arka plan verisinden değerler koyarak Shapley değerlerini hesaplar; ağaç modellerinde TreeSHAP ile kesin ve hızlı, diğer modellerde KernelSHAP ile yaklaşık sonuç verir.

## Simülasyon: oyun, waterfall, beeswarm ve dependence

<!-- sim -->

Simülasyon dört görünümden oluşuyor. Hepsinde aynı 300 dairelik veri ve aynı model kullanılıyor: kira (bin TL) $= 6 + 0{,}1 \cdot \text{alan} + 5 \cdot \text{merkez} + b \cdot \text{alan} \cdot \text{merkez} - 0{,}12 \cdot \text{bina yaşı} + 2 \cdot \text{manzara}$. Buradaki $b$, "etkileşim gücü" kaydırıcısıdır (varsayılan 4, yani 100 m² başına merkezde 4 bin TL ekstra). Model bilinen bir formül olduğu için SHAP değerleri 16 alt kümenin hepsi denenerek kesin olarak hesaplanıyor; bu değerleri Python'daki `shap` kütüphanesinin kesin hesaplayıcısıyla karşılaştırdık ve aynı sonucu verdiğini doğruladık.

**Shapley oyunu görünümü nasıl okunur?** Yukarıdaki elle örneğin altı sıralaması, her biri bir yatay çubuk dizisi olarak çizilmiştir. Bir renkli parçanın uzunluğu, o özelliğin o sıralamada katıldığında tahmine eklediği miktardır. En alttaki kalın satır altı sıralamanın ortalaması, yani Shapley değerleridir. Etkileşim kaydırıcısını değiştirdiğinde alan ve konum parçalarının, hangisi sonra geliyorsa ona göre büyüyüp küçüldüğünü ama ortalamada eşit paylaşıldığını göreceksin.

**Waterfall nasıl okunur?** Tek bir dairenin açıklamasıdır ve alttan yukarı okunur. En alttaki gri kesikli çizgi $\mathbb{E}[f(X)]$, yani bütün dairelerin ortalama tahminidir (18,92 bin TL). Her yatay çubuk bir özelliğin katkısıdır: kırmızı çubuk tahmini yukarı, mavi çubuk aşağı iter. Çubuklar küçükten büyüğe doğru yukarı dizilir ve her biri bir öncekinin bittiği yerden başlar. En üstteki siyah çizgi $f(x)$, yani bu dairenin tahminidir. Varsayılan olarak seçili olan 18 numaralı daire 71 m², merkezde, 3 yıllık ve manzarasız bir dairedir. Grafik şunu söyler: merkezde olması tahmini 5,42 bin TL artırıyor, küçük olması 5,38 bin TL düşürüyor, binanın yeni olması 2,07 bin TL artırıyor, manzarasının olmaması 0,44 bin TL düşürüyor; sonuçta tahmin ortalamanın 1,66 bin TL üstünde, 20,58 bin TL'de çıkıyor.

**Beeswarm nasıl okunur?** Bütün dairelerin SHAP değerlerini tek grafikte gösterir. Her satır bir özellik, her nokta bir dairedir. Noktanın yatay konumu SHAP değeridir: sıfır çizgisinin sağındaki noktalarda o özellik tahmini artırmış, solundakilerde azaltmıştır. Noktanın rengi, o dairedeki özelliğin değeridir: mavi düşük, kırmızı yüksek. Satırlar yukarıdan aşağı ortalama mutlak SHAP değerine göre sıralanır; bu, SHAP'e dayalı global bir önem sıralamasıdır. Alan satırında kırmızı noktaların sağda, mavilerin solda toplanması "büyük daireler kirayı artırıyor" demektir. Bina yaşında tam tersi görülür: kırmızı (eski binalar) solda. Merkez ve manzara iki değerli olduğu için iki ayrı küme oluşturur. Etkileşimi artırdığında alan satırının yayıldığını izle: aynı büyüklükteki daireler, merkezde olup olmamalarına göre farklı katkı alır.

**Dependence plot nasıl okunur?** Tek bir özelliğe odaklanır. Yatay eksen alanın kendisi, dikey eksen alanın SHAP değeridir; her nokta bir dairedir ve merkezde olup olmamasına göre renklendirilmiştir. Etkileşim yoksa bütün noktalar tek bir doğru üzerinde dizilir. Etkileşim varsa iki renk iki ayrı eğimle ilerler: merkezdeki dairelerde her ek metrekare daha fazla katkı yapar. Varsayılan ayarda merkezde 100 m² başına 12,75, merkez dışında 10,75 bin TL katkı görülür. Aradaki 2 bin TL'lik fark, 4 bin TL'lik etkileşimin tam yarısıdır; diğer yarısı merkez özelliğinin SHAP değerine yazılır.

## LIME: modeli yerel olarak taklit etmek

**LIME** (Local Interpretable Model-agnostic Explanations) farklı bir yoldan gider. Bir benzetme: dünya yuvarlaktır, ama kendi mahallende dolaşırken düz bir harita kullanırsın ve gayet iyi iş görür. LIME de bir kara kutu modelin genel olarak çok karmaşık olabileceğini, ama açıklamak istediğimiz noktanın **yakın çevresinde** basit bir doğrusal modelle iyi taklit edilebileceğini varsayar. Adımları şunlardır:

1. Açıklanacak satırın çevresinde, özelliklerini biraz değiştirerek çok sayıda yapay satır üret.
2. Bu yapay satırlar için kara kutu modelin tahminlerini al.
3. Her yapay satıra, orijinal satıra ne kadar yakınsa o kadar büyük bir ağırlık ver.
4. Bu ağırlıklı verilere basit, yorumlanabilir bir model (genellikle seyrek bir doğrusal model) uydur.
5. Basit modelin katsayılarını açıklama olarak sun.

$$\xi(x) = \arg\min_{g \in G}\ \mathcal{L}\big(f, g, \pi_x\big) + \Omega(g)$$

**Terimler:**
- $\xi(x)$ (ksi): $x$ satırı için üretilen açıklama, yani seçilen basit model.
- $f$: açıklamak istediğimiz kara kutu model.
- $g$: basit taklit model (surrogate); $G$, izin verilen basit modellerin kümesi, örneğin en fazla 5 özellik kullanan doğrusal modeller.
- $\pi_x$: yakınlık ağırlığı; $x$'e yakın yapay satırlara büyük, uzaklara küçük ağırlık verir. Genellikle $\exp(-d^2 / \sigma^2)$ biçiminde bir **kernel**dır; $d$ uzaklık, $\sigma$ ise **kernel genişliği**dir.
- $\mathcal{L}$: ağırlıklı hata; $g$'nin, $x$'in çevresinde $f$'i ne kadar kötü taklit ettiği.
- $\Omega(g)$: basitlik cezası; $g$'nin çok karmaşık olmasını engeller.

**Elle örnek ve kernel genişliğinin önemi.** Tek özellikli bir model düşünelim: $f(x) = 0{,}1\,x^3$ ve $x = 2$ noktasını açıklamak istiyoruz. Bu noktada eğrinin gerçek eğimi (türevi) $0{,}3 \cdot 2^2 = 1{,}2$'dir. LIME'ın 1,5; 2 ve 2,5 noktalarından örnek aldığını düşünelim. Tahminler 0,3375; 0,8 ve 1,5625 olur ve bu üç noktaya uydurulan doğrunun eğimi 1,225'tir; gerçeğe çok yakın. Şimdi örnekleri daha geniş bir alandan, 0; 2 ve 4 noktalarından alalım: tahminler 0; 0,8 ve 6,4 olur ve doğrunun eğimi 1,6'ya çıkar. Aynı nokta için, yalnızca "yakın çevre"nin ne kadar geniş tanımlandığına bağlı olarak farklı bir açıklama elde ettik. LIME'ın en bilinen zayıflığı budur: sonuç, kernel genişliğine ve rastgele örneklemeye duyarlıdır ve aynı satır için iki çalıştırma farklı açıklamalar verebilir.

**Kısaca:** LIME, açıklanacak noktanın çevresinde yapay örnekler üretip yakınlıklarına göre ağırlıklandırır ve kara kutuyu orada basit bir doğrusal modelle taklit eder; açıklama, bu yerel modelin katsayılarıdır ve kernel genişliğine duyarlıdır.

## SHAP mı, LIME mı?

İki yöntem farklı sorulara cevap verir. SHAP şu soruyu cevaplar: "Bu satırın özellik değerleri, ortalama bir satıra göre tahmini ne kadar değiştirdi?" LIME ise şu soruyu cevaplar: "Bu satırın çevresinde bir özellik biraz artarsa tahmin ne kadar değişir?" Aşağıdaki Python örneğinde merkez dışındaki 130 m²'lik bir daire için SHAP, merkez özelliğine −4 bin TL değer verir: "merkezde olmaması kirayı düşürüyor". LIME ise aynı daire için merkez özelliğine pozitif bir katsayı verir: "merkeze doğru gitseydi kira artardı". İki cevap da doğrudur, ama farklı soruların cevaplarıdır.

| | SHAP | LIME |
|---|---|---|
| Neyi açıklar? | Değerin ortalamaya göre katkısı | Yerel eğim (küçük bir değişimin etkisi) |
| Teorik garanti | Var: dört adalet özelliği, katkıların toplamı tahmine eşit | Yok; sonuç ayarlara bağlı |
| Tutarlılık | Kesin hesapta her çalıştırmada aynı | Örneklemeye bağlı, çalıştırmadan çalıştırmaya değişebilir |
| Hız | Ağaçlarda çok hızlı (TreeSHAP), diğerlerinde yavaş | Orta; her satır için yeni bir model kurulur |
| Global görünüm | Beeswarm, dependence plot ile doğal | Doğal değil |

Pratikte tablo verisinde ve ağaç tabanlı modellerde SHAP daha yaygın tercih edilir. LIME, metin ve görüntü gibi özelliklerin doğrudan anlamlı olmadığı verilerde (hangi kelimeler, hangi görüntü bölgeleri kararı etkiledi?) hâlâ sık kullanılır.

**İki önemli uyarı.** Birincisi, SHAP ve LIME **modeli** açıklar, dünyayı değil. "Merkezde olmak kirayı 5 bin TL artırıyor" cümlesi, modelin bu daire için ne yaptığını anlatır; bir evi merkeze taşırsak kirasının artacağı anlamına gelmez. Nedensel sorular için [nedensellik](#nedensellik) yöntemleri gerekir. İkincisi, birbiriyle güçlü korelasyonlu özelliklerde (aylık gelir ve yıllık gelir gibi) SHAP katkıyı bu özellikler arasında keyfi biçimlerde bölebilir; böyle durumlarda ilgili özellikleri gruplamak ya da birini modelden çıkarmak daha anlaşılır açıklamalar verir.

**Kısaca:** SHAP değerin ortalamaya göre katkısını, LIME ise yerel eğimi açıklar; SHAP'in teorik garantileri ve tutarlılığı tablo verisinde onu öne çıkarır, ama ikisi de modeli açıklar, nedensellik değil.

## Python ile

Aşağıdaki kod 2.000 dairelik sentetik bir veri üretir, bir gradient boosting modeli eğitir, TreeSHAP ile bütün dairelerin SHAP değerlerini hesaplar ve üç temel grafiği çizer. Ardından LIME'ın mantığını gösteren kısa bir fonksiyon ile aynı daire için yerel bir doğrusal açıklama üretir.

```python
import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import Ridge

rng = np.random.default_rng(0)
n = 2000
X = pd.DataFrame({
    "alan": 50 + 150 * rng.random(n) ** 1.4,           # m²
    "merkez": (rng.random(n) < 0.4).astype(int),
    "bina_yasi": 40 * rng.random(n),                    # yıl
    "manzara": (rng.random(n) < 0.25).astype(int),
})
kira = (6 + 0.1 * X.alan + 5 * X.merkez + 0.04 * X.alan * X.merkez
        - 0.12 * X.bina_yasi + 2 * X.manzara + rng.normal(0, 1, n))   # bin TL
model = GradientBoostingRegressor(n_estimators=400, max_depth=3, learning_rate=0.05,
                                  random_state=0).fit(X, kira)

# 1) TreeSHAP: bütün daireler için kesin SHAP değerleri
explainer = shap.TreeExplainer(model)
sv = explainer(X)
i = 0
print("ortalama tahmin:", round(sv.base_values[i], 2), " bu daire:", round(model.predict(X.iloc[[i]])[0], 2))
print(pd.Series(sv.values[i], index=X.columns).round(2))
print("toplam kontrol:", np.abs(sv.values.sum(1) + sv.base_values - model.predict(X)).max())
print(pd.Series(np.abs(sv.values).mean(0), index=X.columns).sort_values(ascending=False).round(2))

# 2) Üç temel grafik
shap.plots.waterfall(sv[i])
shap.plots.beeswarm(sv)
shap.plots.scatter(sv[:, "alan"], color=sv[:, "merkez"])

# 3) LIME'ın mantığı: çevrede örnek üret, yakınlığa göre ağırlıklandır, doğrusal model uydur
def lime_aciklama(model, X, x, n_ornek=5000, genislik=0.75, seed=0):
    r = np.random.default_rng(seed)
    Z = X.sample(n_ornek, replace=True, random_state=seed).to_numpy().copy()
    for j in range(X.shape[1]):
        tut = r.random(n_ornek) < 0.5                    # özelliklerin yarısını x'teki değerinde tut
        Z[tut, j] = x[j]
    s = X.std().to_numpy()
    d = np.sqrt((((Z - x) / s) ** 2).sum(1))             # standart birimlerde uzaklık
    w = np.exp(-(d ** 2) / genislik ** 2)                # yakınlık ağırlığı (kernel)
    g = Ridge(alpha=1.0).fit((Z - x) / s, model.predict(pd.DataFrame(Z, columns=X.columns)),
                             sample_weight=w)
    return pd.Series(g.coef_, index=X.columns)           # standart sapma başına yerel etki

print(lime_aciklama(model, X, X.iloc[i].to_numpy()).round(2))
```

İlk daire 130 m², merkez dışında, 24 yıllık ve manzarasızdır. Ortalama tahmin 19,21, bu dairenin tahmini 16,00 bin TL'dir. SHAP değerleri alan için +1,74, merkez için −4,00, bina yaşı için −0,46 ve manzara için −0,49 çıkar; toplamları $-3{,}21$'dir ve bu, tam olarak $16{,}00 - 19{,}21$ farkına eşittir (toplam kontrolü $10^{-13}$ düzeyinde bir yuvarlama farkı verir). Ortalama mutlak SHAP değerine göre sıralamada merkez (4,57) ile alan (4,55) neredeyse eşit, ardından bina yaşı (1,16) ve manzara (0,77) gelir. LIME aynı daire için alana +4,35, merkeze +2,56, bina yaşına −1,08 ve manzaraya +0,09 katsayı verir; bu katsayılar "standart sapma başına yerel etki" olarak okunur ve yukarıda anlattığımız gibi SHAP'ten farklı bir soruyu cevaplar.

## Kendini sına

<details><summary>1. Elle örnekte konum ile alan arasındaki etkileşim 3 yerine 5 bin TL olsaydı (A, K birlikte 27, hepsi birlikte 28), Shapley değerleri ne olurdu?</summary>

Tek tek etkiler aynı kalır: alan 3, konum 4, manzara 1. Etkileşimden gelen 5 bin TL iki özellik arasında yarı yarıya paylaşılır. Alan $3 + 2{,}5 = 5{,}5$, konum $4 + 2{,}5 = 6{,}5$, manzara 1 alır. Toplam $5{,}5 + 6{,}5 + 1 = 13 = 28 - 15$.
</details>

<details><summary>2. Bir özelliğin katsayısı büyük olduğu halde bir satırdaki SHAP değeri sıfır çıkabilir mi?</summary>

Evet. Doğrusal bir modelde $\phi_j = \beta_j (x_j - \mathbb{E}[x_j])$ olduğu için, o satırdaki değer ortalamaya eşitse SHAP değeri sıfırdır. SHAP, özelliğin genel gücünü değil, bu satırdaki değerin ortalamadan farkının etkisini ölçer.
</details>

<details><summary>3. Waterfall grafiğinde ortalama tahmin 18,9, dairenin tahmini 20,6. Üç özelliğin SHAP değerleri +5,4, −5,4 ve +2,1 ise dördüncüsünün değeri nedir?</summary>

Yerel doğruluk özelliği gereği bütün SHAP değerlerinin toplamı $20{,}6 - 18{,}9 = 1{,}7$ olmalıdır. Üçünün toplamı $5{,}4 - 5{,}4 + 2{,}1 = 2{,}1$ olduğundan dördüncü $1{,}7 - 2{,}1 = -0{,}4$'tür.
</details>

<details><summary>4. Beeswarm grafiğinde bir özelliğin satırında kırmızı ve mavi noktalar sıfırın iki yanına karışık dağılmış. Bu ne anlama gelebilir?</summary>

Özelliğin yüksek ya da düşük olması tahmini tutarlı bir yönde değiştirmiyor. Bunun iki olası nedeni vardır: özelliğin etkisi doğrusal değildir (örneğin orta değerler artırır, uç değerler azaltır) ya da etkisi başka bir özelliğe bağlıdır (etkileşim). Bunu ayırt etmek için o özelliğin dependence plot'una, başka bir özelliğe göre renklendirerek bakmak gerekir.
</details>

<details><summary>5. LIME aynı satır için iki çalıştırmada farklı açıklamalar verdi. Neden ve ne yapılabilir?</summary>

LIME, yapay örnekleri rastgele üretir ve sonuç hem bu rastgeleliğe hem de kernel genişliğine bağlıdır. Örnek sayısını artırmak, rastgele tohumu sabitlemek ve farklı kernel genişlikleriyle sonucun ne kadar değiştiğine bakmak açıklamanın güvenilirliğini gösterir. Tutarlılık önemliyse, mümkün olduğunda SHAP tercih edilebilir.
</details>

<details><summary>6. Bir kredi modelinde "posta kodu" özelliğinin SHAP değerleri bazı başvurularda çok büyük çıkıyor. Bu neyi düşündürmeli?</summary>

Model posta kodunu güçlü bir sinyal olarak kullanıyor. Posta kodu, gelir ya da etnik köken gibi hassas özelliklerin dolaylı bir temsilcisi (proxy) olabilir; bu durumda model adil olmayan kararlar veriyor olabilir. SHAP burada bir sorunu görünür kılar; ama sorunun gerçekten var olup olmadığına karar vermek için [fairness](#fairness) analizi gerekir.
</details>

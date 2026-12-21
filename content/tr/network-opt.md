## Bu konu neden var?

Lojistiğin, enerjinin, iletişimin ve trafiğin ortak bir dili vardır: bir şey (mal, elektrik, veri, insan) bir yerden başka bir yere, kapasitesi ve maliyeti olan bağlantılar üzerinden akar. Bu yapıyı **ağ (network)** olarak modelleriz: düğümler yerleri (depolar, kavşaklar, sunucular), yönlü kenarlar (yaylar) bağlantıları temsil eder. **Ağ optimizasyonu**, bu tür ağlar üzerindeki akışları en ucuz, en hızlı ya da en büyük yapacak biçimde planlayan problemlerin incelenmesidir: ürünleri depolardan marketlere taşımak (ulaştırma), görevleri kişilere dağıtmak (atama), iki nokta arasındaki en kısa yolu bulmak, bir boru hattından ya da yol ağından geçebilecek en büyük akışı hesaplamak ve bir aracın bütün müşterileri en kısa turla dolaşmasını sağlamak (gezgin satıcı ve araç rotalama).

Bu problemlerin çoğu [linear program'ın](#linear-programming) özel bir yapısıdır ve bu yapı iki büyük hediye verir. Birincisi, akış korunumu kısıtlarının matrisi totally unimodular'dır; bu yüzden tam sayılı veriyle kurulan problemin linear programming çözümü kendiliğinden tam sayıdır ve [integer programming'in](#integer-programming) zorluğuna girmeye gerek kalmaz. İkincisi, yapı o kadar özeldir ki genel simpleksten çok daha hızlı, kombinatoryal algoritmalar (Macar yöntemi, artırma yolu algoritmaları, ağ simpleksi) geliştirilebilmiştir. Gezgin satıcı problemi ise bu güzel dünyanın sınırındadır: aynı ağ dilinde tanımlanır ama NP-zordur. Bu sayfa minimum maliyetli akış modelini kurar, tam sayılılığın ve düğüm potansiyellerinin nereden geldiğini gösterir, ulaştırma, atama ve maksimum akış problemlerini elle çözer ve OR-Tools'un ağ ve rota çözücüleriyle doğrular. En kısa yol algoritmalarının ayrıntısı [en kısa yol sayfasında](#shortest-path) anlatılır.

**Kısaca:** ağ optimizasyonu, kapasiteli ve maliyetli bağlantılar üzerindeki akışları planlar; çoğu ağ problemi tam sayı çözüm veren özel linear program'lardır ve hızlı özel algoritmalarla çözülür, gezgin satıcı ve rota problemleri ise NP-zordur.

## Minimum maliyetli akış modeli

Ağ problemlerinin çoğunu kapsayan genel model **minimum maliyetli akıştır (minimum cost flow)**. Yönlü bir $G = (V, E)$ ağında her $(i, j)$ yayının birim taşıma maliyeti $c_{ij}$ ve kapasitesi $u_{ij}$, her $i$ düğümünün de bir arzı $b_i$ vardır: $b_i > 0$ ise düğüm bir kaynaktır (depo), $b_i < 0$ ise bir talep noktasıdır (market), $b_i = 0$ ise aktarma noktasıdır. Toplam arz toplam talebe eşittir. Model şudur:

$$
\begin{aligned}
\min\;\; & \sum_{(i,j) \in E} c_{ij}\, x_{ij} \\
\text{öyle ki}\;\; & \sum_{j:\,(i,j) \in E} x_{ij} - \sum_{j:\,(j,i) \in E} x_{ji} = b_i \quad \text{her } i \in V \\
& 0 \le x_{ij} \le u_{ij}
\end{aligned}
$$

**Terimler:**
- $x_{ij}$: $i$'den $j$'ye gönderilen akış miktarı (karar değişkeni).
- $c_{ij}$: bir birim akışın bu yaydaki maliyeti (TL, dakika, km).
- $u_{ij}$: yayın kapasitesi.
- Birinci kısıt **akış korunumudur**: bir düğümden çıkan akış eksi giren akış, o düğümün arzına eşittir. Aktarma düğümlerinde giren çıkana eşittir.

Bilinen ağ problemlerinin hepsi bu modelin özel bir hâlidir:

| Problem | Nasıl elde edilir? |
|---|---|
| Ulaştırma | Kaynaklar arz düğümleri, hedefler talep düğümleri; her kaynaktan her hedefe bir yay, kapasite sınırsız |
| Atama | Ulaştırmanın her arzın ve her talebin 1 olduğu hâli: $n$ kişi, $n$ iş |
| En kısa yol | Başlangıç düğümünün arzı 1, hedefin talebi 1; maliyetler uzunluklar |
| Maksimum akış | Hedeften kaynağa maliyeti $-1$ olan sınırsız bir geri yay eklenir, diğer maliyetler 0; en küçük maliyet en büyük akıştır |
| Aktarmalı ulaştırma | Depolar ile marketler arasında ara aktarma merkezleri olan ulaştırma |

**Kısaca:** minimum maliyetli akış, her düğümde akış korunumu ve her yayda kapasite kısıtı altında toplam taşıma maliyetini en küçük yapar; ulaştırma, atama, en kısa yol ve maksimum akış bu modelin özel hâlleridir.

## Ağ problemlerinde çözüm neden tam sayı çıkar?

Akış korunumu kısıtlarının katsayı matrisine **düğüm-yay geliş matrisi (node-arc incidence matrix)** denir: her sütun bir yaya karşılık gelir ve yalnızca iki sıfırdan farklı eleman içerir, yayın başladığı düğümde $+1$, bittiği düğümde $-1$. Bu matris **totally unimodular'dır**: her kare alt matrisinin determinantı 0, $+1$ ya da $-1$'dir.

Kanıtın fikri tümevarımdır. $k \times k$ bir alt matris alalım. Bir sütunu tamamen sıfırsa determinant 0'dır. Bir sütununda tek bir sıfırdan farklı eleman varsa, determinant o sütuna göre açılır ve $\pm 1$ çarpı daha küçük bir alt matrisin determinantı olur; tümevarım varsayımıyla bu 0 ya da $\pm 1$'dir. Her sütunda iki sıfırdan farklı eleman varsa ($+1$ ve $-1$), bütün satırların toplamı sıfır vektörüdür; satırlar doğrusal bağımlıdır ve determinant 0'dır.

Linear programın temel çözümleri $x_B = B^{-1} b$ ile hesaplanır ve Cramer kuralına göre $B^{-1}$'in elemanları tam sayıların $\det B = \pm 1$'e bölümüdür. Dolayısıyla arzlar, talepler ve kapasiteler tam sayıysa her temel çözüm, yani linear program'ın her köşesi, tam sayıdır. Buna **tam sayılılık teoremi** denir: ağ akışı problemlerinde tam sayı koşulunu modele yazmaya gerek yoktur. 7 kamyonu 3 depoya dağıtırken simpleks 2,5 kamyon önermez.

**Kısaca:** geliş matrisinin her sütununda bir $+1$ ve bir $-1$ olduğu için matris totally unimodular'dır; tam sayılı veriyle her köşe tam sayıdır ve ağ problemleri linear programming ile tam sayı olarak çözülür.

## Dualite: düğüm potansiyelleri ve fiyatlar

Minimum maliyetli akışın duali, her düğüme bir **potansiyel** (fiyat) $\pi_i$ atar. Kapasite kısıtlarını bir an göz ardı edersek, dual problem $\max \sum_i b_i \pi_i$, kısıt olarak da her yay için $\pi_i - \pi_j \le c_{ij}$ olur. Bir yayın **indirgenmiş maliyeti** $\bar{c}_{ij} = c_{ij} - \pi_i + \pi_j$'dir.

**Terimler:**
- $\pi_i$: $i$ düğümündeki bir birim malın değeri ya da maliyeti.
- $\pi_i - \pi_j \le c_{ij}$: malı $i$'den $j$'ye taşıyarak fiyat farkından taşıma maliyetinden fazla kazanmak mümkün değildir (arbitraj yoktur).
- $\bar{c}_{ij} \ge 0$: dual olurluluk; $\bar{c}_{ij} = 0$ olan yaylar "sıfır kârla" kullanılabilir.

Complementary slackness iki çözümü birbirine bağlar: akış yalnızca indirgenmiş maliyeti sıfır olan yaylardan geçer. Ekonomik yorum açıktır: en iyi planda mal yalnızca iki yer arasındaki fiyat farkının taşıma maliyetini tam karşıladığı yollardan taşınır. En kısa yol probleminde potansiyeller başlangıçtan uzaklıklardır: $d_j \le d_i + c_{ij}$ eşitsizliği hem dual kısıttır hem de [Bellman-Ford ve Dijkstra algoritmalarının](#shortest-path) "gevşetme" adımında kontrol edilen koşuldur. Bu algoritmalar aslında dual olurlu potansiyelleri adım adım inşa eder.

**Kısaca:** dual değişkenler düğüm potansiyelleridir; hiçbir yayda fiyat farkı taşıma maliyetini aşamaz, akış yalnızca indirgenmiş maliyeti sıfır olan yaylardan geçer ve en kısa yolda potansiyeller uzaklıklara eşittir.

## Ulaştırma problemi

**Ulaştırma problemi**, $m$ kaynaktan $n$ hedefe homojen bir malın, her kaynağın arzını ve her hedefin talebini karşılayarak en düşük toplam maliyetle taşınmasıdır. İki depo (D1: 50 ton, D2: 70 ton) üç markete (M1: 30, M2: 40, M3: 50 ton) un gönderiyor; ton başına taşıma maliyetleri (yüz TL) şöyle:

| | M1 | M2 | M3 | Arz |
|---|---|---|---|---|
| D1 | 4 | 6 | 9 | 50 |
| D2 | 5 | 3 | 7 | 70 |
| Talep | 30 | 40 | 50 | 120 |

**Başlangıç çözümü: kuzeybatı köşe kuralı.** Tablonun sol üst köşesinden başla, o hücreye arz ve talebin izin verdiği en büyük miktarı yaz, biten satırı ya da sütunu geç. D1→M1'e 30 yazılır (M1 biter), D1→M2'ye 20 (D1 biter), D2→M2'ye 20 (M2 biter), D2→M3'e 50. Maliyet $4 \cdot 30 + 6 \cdot 20 + 3 \cdot 20 + 7 \cdot 50 = 650$'dir. Bu kural maliyetlere hiç bakmaz; Vogel yaklaşımı gibi kurallar daha iyi başlangıç verir, ama simpleks her başlangıçtan en iyiye ulaşır.

**İyileştirme: potansiyellerle (MODI yöntemi).** Kullanılan her hücre için $u_i + v_j = c_{ij}$ olacak biçimde satır ve sütun potansiyelleri seçilir; bunlar bir önceki bölümdeki düğüm potansiyelleridir. $u_1 = 0$ alırsak D1M1'den $v_1 = 4$, D1M2'den $v_2 = 6$, D2M2'den $u_2 = -3$, D2M3'ten $v_3 = 10$ bulunur. Kullanılmayan hücrelerin indirgenmiş maliyeti $c_{ij} - u_i - v_j$'dir: D1M3 için $9 - 0 - 10 = -1$, D2M1 için $5 + 3 - 4 = 4$. Negatif değer, o hücreye bir birim göndermenin maliyeti 1 düşüreceğini söyler: D1M3 tabana girer. Dengeyi korumak için bir döngü kurulur: D1M3'e $+\theta$, D2M3'e $-\theta$, D2M2'ye $+\theta$, D1M2'ye $-\theta$. Azalan hücrelerden en küçüğü D1M2 (20) olduğu için $\theta = 20$'dir. Yeni plan D1M1 = 30, D1M3 = 20, D2M2 = 40, D2M3 = 30, maliyet $650 - 20 \cdot 1 = 630$'dur.

Yeni potansiyeller ($u_2 = 0$ alarak) $v_3 = 7$, $v_2 = 3$, $u_1 = 2$, $v_1 = 2$'dir. Kullanılmayan hücrelerin indirgenmiş maliyetleri D1M2 için $6 - 2 - 3 = 1$, D2M1 için $5 - 0 - 2 = 3$'tür; ikisi de negatif olmadığı için plan en iyidir. Potansiyeller bir sabite kadar belirlidir (hepsine aynı sayıyı ekleyip çıkarmak koşulları bozmaz); çözücüler farklı bir normalleştirme seçebilir, ama farklar aynıdır.

Arz talepten büyükse problem dengesizdir. Bu durumda taşıma maliyeti sıfır olan bir **hayalî talep noktası** eklenir ve artan arz oraya "gönderilir", yani depoda kalır. Talep arzdan büyükse hayalî bir kaynak eklenir ve oraya karşılanmayan talep başına ceza maliyeti verilir.

**Kısaca:** ulaştırma problemi kuzeybatı köşe ya da Vogel kuralıyla başlatılır, potansiyellerle hesaplanan indirgenmiş maliyeti negatif olan hücre tabana alınır ve döngü boyunca kaydırılır; bütün indirgenmiş maliyetler negatif olmadığında plan en iyidir.

## Atama problemi ve Macar yöntemi

**Atama problemi**, $n$ kişiyi $n$ işe, her kişi tam bir işe ve her iş tam bir kişiye gidecek biçimde, toplam maliyeti en küçük yaparak eşleştirmektir. $n!$ olası atama vardır; 20 kişide bu $2{,}4 \times 10^{18}$'dir ve hepsini denemek mümkün değildir. Harold Kuhn'un 1955'te Kőnig ve Egerváry'nin çalışmalarına dayanarak geliştirdiği **Macar yöntemi** problemi $O(n^3)$ sürede çözer.

Yöntemin fikri şudur: bir satırın (ya da sütunun) bütün elemanlarından aynı sayıyı çıkarmak, her atamanın maliyetini aynı miktarda değiştirir, en iyi atamayı değiştirmez. Satır ve sütunlardan en küçük elemanları çıkararak sıfırlar oluşturulur; birbirinden farklı satır ve sütunlarda $n$ tane sıfır seçilebiliyorsa, maliyeti sıfır olan bu atama en iyidir. Seçilemiyorsa, bütün sıfırları en az sayıda çizgiyle örtüp örtülmeyen elemanların en küçüğü örtülmeyenlerden çıkarılır, iki kez örtülenlere eklenir ve tekrarlanır.

Üç teknisyenin üç arızayı onarma süreleri (dakika) şöyle olsun: $T = \begin{pmatrix} 9 & 4 & 7 \\ 6 & 8 & 5 \\ 7 & 6 & 9 \end{pmatrix}$. Satır en küçükleri 4, 5, 6'dır; çıkarınca $\begin{pmatrix} 5 & 0 & 3 \\ 1 & 3 & 0 \\ 1 & 0 & 3 \end{pmatrix}$ olur. Sütun en küçükleri 1, 0, 0'dır; birinci sütundan 1 çıkarınca $\begin{pmatrix} 4 & 0 & 3 \\ 0 & 3 & 0 \\ 0 & 0 & 3 \end{pmatrix}$ elde edilir. Farklı satır ve sütunlarda üç sıfır seçilebilir: 1. teknisyen 2. işe, 2. teknisyen 3. işe, 3. teknisyen 1. işe. Toplam süre $4 + 5 + 7 = 16$ dakikadır.

Bu sayının neden en iyi olduğunu dualite açıklar. Çıkardığımız sayılar ($u = (4, 5, 6)$ satır, $v = (1, 0, 0)$ sütun için) $u_i + v_j \le c_{ij}$ koşulunu sağlayan dual potansiyellerdir; toplamları $4 + 5 + 6 + 1 = 16$, her atama için bir alt sınırdır. Bulunan atamanın maliyeti bu alt sınıra eşit olduğu için en iyidir: Macar yöntemi bir primal-dual algoritmasıdır. Altı olası atamanın maliyetleri 16, 19, 19, 20, 22 ve 26'dır; en iyisi gerçekten 16'dır.

**Kısaca:** atama problemi satır ve sütunlardan sabitler çıkararak sıfırlar oluşturan Macar yöntemiyle $O(n^3)$ sürede çözülür; çıkarılan sabitler dual potansiyellerdir ve toplamları en iyi maliyetin alt sınırını, bulunan atama da bu sınıra eşit maliyeti verir.

## Maksimum akış ve minimum kesim

**Maksimum akış problemi**, bir kaynak düğümünden $s$ bir hedef düğüme $t$, yay kapasitelerini aşmadan ve ara düğümlerde akışı koruyarak gönderilebilecek en büyük akış miktarını arar. Bir festival alanından ($S$) metro durağına ($T$) giden yaya yollarını düşünelim; her yolun dakikada taşıyabileceği insan sayısı (yüz kişi) sınırlıdır:

| Yol | S→A | S→B | A→C | A→D | B→D | D→C | C→T | D→T | B→A |
|---|---|---|---|---|---|---|---|---|---|
| Kapasite | 12 | 10 | 6 | 4 | 9 | 3 | 10 | 9 | 2 |

Bir **s-t kesimi**, düğümleri $s$'yi içeren bir $S$ kümesi ve $t$'yi içeren tümleyeni olmak üzere ikiye ayırmaktır; **kapasitesi** $S$'den dışarıya giden yayların kapasiteleri toplamıdır. Her birim akış $s$'den $t$'ye giderken kesimi en az bir kez geçmek zorunda olduğundan, her akış her kesimin kapasitesinden küçük ya da ona eşittir. Bu zayıf dualitedir. **Maksimum akış-minimum kesim teoremi** (Ford ve Fulkerson, 1956) eşitliğin her zaman sağlandığını söyler: en büyük akış, en küçük kesimin kapasitesine eşittir.

**Kalıntı ağ ve artırma yolları.** Bir akış verildiğinde **kalıntı ağ (residual network)** her yay için iki bilgi tutar: yayda kalan boş kapasite ($u_{ij} - x_{ij}$, ileri yönde) ve geri alınabilecek akış ($x_{ij}$, ters yönde). Kalıntı ağda $s$'den $t$'ye bir yol, yani bir **artırma yolu** varsa, yol boyunca en küçük kalıntı kapasite (darboğaz) kadar akış eklenebilir. **Ford-Fulkerson yöntemi** artırma yolu kalmayana kadar bunu tekrarlar. Yolları en az yaylı yoldan (BFS ile) seçen sürüm **Edmonds-Karp** algoritmasıdır ve $O(|V| \cdot |E|^2)$ sürede biter.

Festival ağında Edmonds-Karp dört artırma yapar:

| Adım | Artırma yolu | Darboğaz | Toplam akış |
|---|---|---|---|
| 1 | S→A→C→T | 6 (A→C) | 6 |
| 2 | S→A→D→T | 4 (A→D) | 10 |
| 3 | S→B→D→T | 5 (D→T'de kalan) | 15 |
| 4 | S→B→D→C→T | 3 (D→C) | 18 |

Dördüncü adımdan sonra kalıntı ağda $S$'den yalnızca A, B ve D'ye ulaşılabilir; C ve T'ye ulaşılamaz. $\{S, A, B, D\}$ kümesinden dışarı giden yaylar A→C (6), D→C (3) ve D→T (9)'dur ve kapasiteleri toplamı $6 + 3 + 9 = 18$, tam olarak akışa eşittir. Teoremin kanıtı da budur: artırma yolu kalmadığında ulaşılabilen düğümler bir kesim tanımlar, bu kesimden çıkan her yay doludur ve giren her yay boştur (yoksa ters yönde kalıntı kapasite olurdu), dolayısıyla akış kesimin kapasitesine eşittir. Pratik sonuç: tahliyeyi hızlandırmak için yalnızca bu üç yolu genişletmek işe yarar; örneğin S→A'yı genişletmek hiçbir şey kazandırmaz.

**Ters yaylar neden gerekli?** Küçük bir ağda S→A, S→B, A→B, A→T ve B→T yaylarının hepsinin kapasitesi 1 olsun. İlk yol olarak S→A→B→T seçilirse A→T ve S→B boş kaldığı hâlde ileri yönde başka yol kalmaz: akış 1'de takılır. Kalıntı ağda ise A→B'nin ters yönü (B→A) kullanılabilir: S→B→A→T yolu A→B'deki akışı geri alıp A→T'ye yönlendirir ve akış 2'ye çıkar. Ters yaylar, açgözlü ilk kararların düzeltilmesini sağlar.

Maksimum akış birçok problemin içinde gizlidir: iki parçalı eşleştirme (adaylar ve işler, kaynak her adaya, her iş hedefe bağlanır), görüntü bölütleme (pikseller arasındaki minimum kesim nesneyi arka plandan ayırır), proje seçimi ve ağ güvenilirliği (en az kaç bağlantı kesilirse iki nokta ayrılır).

**Kısaca:** maksimum akış, kalıntı ağda artırma yolu kalmayana kadar darboğaz kadar akış ekleyerek bulunur; o anda kaynaktan ulaşılabilen düğümler minimum kesimi verir ve kesimin kapasitesi maksimum akışa eşittir.

## Gezgin satıcı ve araç rotalama

**Gezgin satıcı problemi (traveling salesman problem, TSP)**, verilen noktaların her birini tam bir kez ziyaret edip başlangıca dönen en kısa turu arar. Atama problemine çok benzer görünür: her düğümden tam bir yay çıkmalı ve her düğüme tam bir yay girmelidir. Fark, atama çözümünün birbirinden kopuk küçük döngüler (**alt turlar**) olabilmesidir; örneğin 1→2→1 ve 3→4→5→3. Tek bir tur elde etmek için **alt tur yok etme** kısıtları gerekir. Dantzig, Fulkerson ve Johnson'ın (1954) formülasyonu her boş olmayan $S$ düğüm kümesi için $\sum_{i, j \in S} x_{ij} \le |S| - 1$ yazar; bu kısıtlar üstel sayıdadır ama çok güçlüdür ve cutting plane olarak yalnızca ihlal edilenler eklenir. Miller, Tucker ve Zemlin'in (MTZ) formülasyonu ise her düğüme bir sıra değişkeni $u_i$ verip $u_i - u_j + n\, x_{ij} \le n - 1$ yazar; kısıt sayısı polinomdur ama relaxation'ı çok zayıftır.

**Terimler:**
- $x_{ij} \in \{0, 1\}$: turda $i$'den hemen sonra $j$'ye gidilip gidilmediği.
- $S$: düğümlerin bir alt kümesi; kısıt, $S$'nin içinde kapalı bir döngü oluşmasını engeller.
- $u_i$: MTZ formülasyonunda $i$ düğümünün turdaki sırası; $x_{ij} = 1$ ise $u_j \ge u_i + 1$ olmasını zorlar.

TSP NP-zordur, ama kesin çözüm küçük örneklerde mümkündür. Held ve Karp'ın (1962) [dynamic programming](#dynamic-programming) algoritması "başlangıçtan çıkıp $S$ kümesini ziyaret ederek $k$ noktasında biten en kısa yol" değerlerini tablolayarak $O(n^2 2^n)$ sürede çözer; bu, $n!$'den çok daha azdır ama 30 noktanın üstünde pratik değildir. Concorde gibi branch and cut çözücüleri on binlerce noktalı örnekleri kesin çözmüştür. Gerçek uygulamalarda çoğunlukla sezgisel yöntemler kullanılır: **en yakın komşu** gibi kurucu yöntemler hızlı bir tur verir, **2-opt** iki yayı söküp çaprazlamayı düzelterek turu kısaltır, [tabu araması](#tabu-search), [benzetimli tavlama](#simulated-annealing) ve **yönlendirilmiş yerel arama (guided local search)** gibi metasezgiseller yerel en iyiden kaçar.

**Araç rotalama problemi (vehicle routing problem, VRP)** TSP'yi birden çok araca genişletir: bir depodan çıkan araçlar müşterilere hizmet eder, her aracın kapasitesi sınırlıdır (kapasiteli VRP), müşterilerin zaman pencereleri olabilir (VRPTW). OR-Tools'un rota çözücüsü bu problemlerin hepsini aynı çerçevede modeller: maliyet bir geri çağırma (callback) fonksiyonuyla verilir, kapasite ve zaman gibi biriken büyüklükler **boyut (dimension)** olarak eklenir, bir başlangıç stratejisi ve bir metasezgisel seçilir.

**Kısaca:** gezgin satıcı problemi atama kısıtlarına alt tur yok etme kısıtları eklenerek modellenir ve NP-zordur; küçük örnekler Held-Karp ya da branch and cut ile kesin, büyükler kurucu yöntemler, 2-opt ve metasezgisellerle çözülür, araç rotalama ise kapasite ve zaman boyutlarıyla aynı çerçevede ele alınır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Arz işaretinin yönü | Ahuja, Magnanti ve Orlin kaynak düğümlerde $b_i > 0$ yazar (çıkan − giren = $b_i$); bazı kitaplar ve kütüphaneler ters işaret kullanır (giren − çıkan) | Bir kütüphane kullanmadan önce arz ve talebin hangi işaretle verildiğini kontrol et; OR-Tools'ta arz pozitif, talep negatiftir |
| İndirgenmiş maliyetin işareti | Bazı kaynaklar $c_{ij} - \pi_i + \pi_j$, bazıları $c_{ij} + \pi_i - \pi_j$ yazar; potansiyelin "fiyat" mı "uzaklık" mı olduğuna göre işaret değişir | Hangi tanım kullanılırsa kullanılsın, en iyi çözümde akışın indirgenmiş maliyeti sıfır olan yaylardan geçtiğini kontrol et |
| Ulaştırma probleminin çözümü | Yöneylem araştırması ders kitapları kuzeybatı köşe, Vogel ve MODI'yi ayrıntılı öğretir; modern kaynaklar ağ simpleksi ya da genel LP çözücüsü önerir | Elle anlamak için MODI, uygulamada min-cost-flow çözücüsü |
| Maksimum akışın karmaşıklığı | Giriş kitapları Edmonds-Karp'ı verir; algoritma kitapları itme-yeniden etiketleme (push-relabel) ve daha yeni neredeyse doğrusal zamanlı algoritmaları öne çıkarır | Küçük ve orta ağlarda fark önemsizdir; çok büyük ağlarda çözücünün push-relabel kullandığından emin ol (OR-Tools kullanır) |
| TSP formülasyonu | Bazı ders notları MTZ formülasyonunu "standart" olarak öğretir; uygulama literatürü relaxation'ı çok zayıf olduğu için DFJ kesmelerini ya da rota çözücülerini önerir | Küçük öğretim örneklerinde MTZ yeterlidir; gerçek problemlerde özel rota çözücüsü ya da kesme tabanlı yöntem kullan |

**Kısaca:** kaynaklar arz ve indirgenmiş maliyetin işaret kurallarında, ulaştırma probleminin çözüm yönteminde, maksimum akış algoritmasında ve TSP formülasyonunda farklılaşır; işaretleri kontrol etmek ve büyük problemlerde özel çözücüleri tercih etmek gerekir.

## Simülasyon: maksimum akış ve minimum kesim

Simülasyonda festival tahliye ağı çalışıyor. Beş yolun kapasitesini değiştirebilir, artırma yolunun BFS (Edmonds-Karp) ya da DFS ile bulunmasını seçebilir ve uygulanan artırma sayısını adım adım artırabilirsin. Bütün artırmalar bittiğinde kaynak tarafı mavi, minimum kesim kırmızı kesikli çizgilerle gösterilir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Artırma sayısını 0'dan 4'e adım adım çıkar:** akış 0 → 6 → 10 → 15 → 18 ilerler; her adımda turuncu yol ve darboğazı görünür. Bu, elle yaptığımız tablonun aynısıdır. Son adımda minimum kesim A→C, D→C ve D→T yaylarından oluşur ve kapasitesi 18'dir.
- **Yöntemi DFS yap:** aynı 18'e üç artırmada ulaşılır (S→B→D→T ile 9, S→A→C→T ile 6, S→A→D→C→T ile 3). Yol seçimi artırma sayısını değiştirir, sonucu değiştirmez.
- **C→T ve D→T kapasitelerini 16 yap:** metroya giriş artık darboğaz değildir; akış 19'a çıkar ve minimum kesim ortadaki A→C, A→D, B→D yaylarına kayar ($6 + 4 + 9 = 19$).
- **Varsayılana dön ve S→A'yı 6'ya indir:** akış 16'ya düşer, minimum kesim festival alanının çıkışlarıdır (S→A ve S→B, $6 + 10$). Bu ayarda üçüncü artırma yolu S→B→A→D→C→T olur ve B→A yolunu kullanır.
- **S→A'yı 12'ye, A→C'yi 12'ye çıkar:** akış 19 olur ve kesim metro girişlerine (C→T ve D→T, $10 + 9$) kayar. Hangi yolun genişletilmesi gerektiği, minimum kesimin nerede olduğuna bağlıdır.

**Kısaca:** maksimum akış her zaman minimum kesimin kapasitesine eşittir; kapasiteler değiştikçe darboğaz ağın farklı bölgelerine kayar ve yalnızca kesimdeki yayları genişletmek akışı artırır.

## Python ile

Kod beş adımdan oluşuyor. İlk adımda ulaştırma problemi GLOP ile çözülüyor, çözümün kendiliğinden tam sayı çıktığı ve dual değerlerin potansiyeller olduğu gösteriliyor, aynı problem OR-Tools'un minimum maliyetli akış çözücüsüyle tekrarlanıyor. İkinci adımda atama problemi çözülüp bütün permütasyonlarla karşılaştırılıyor. Üçüncü adımda festival ağının maksimum akışı ve minimum kesimi bulunuyor. Dördüncü adımda 12 noktalı bir gezgin satıcı problemi OR-Tools ile çözülüp Held-Karp dynamic programmingnın kesin sonucuyla doğrulanıyor ve 60 noktada en yakın komşu, yerel iyileştirme ve yönlendirilmiş yerel arama karşılaştırılıyor. Beşinci adımda üç araçlı kapasiteli bir araç rotalama problemi çözülüyor.

```python
import numpy as np, pandas as pd, itertools
from scipy.optimize import linear_sum_assignment
from ortools.linear_solver import pywraplp
from ortools.graph.python import max_flow, min_cost_flow
from ortools.constraint_solver import pywrapcp, routing_enums_pb2

# 1) Ulaştırma problemi: 2 depo, 3 market. GLOP çözümü tam sayı çıkar, dual değerler düğüm potansiyelleridir
maliyet = np.array([[4, 6, 9], [5, 3, 7]]); arz = [50, 70]; talep = [30, 40, 50]
s = pywraplp.Solver.CreateSolver("GLOP")
x = [[s.NumVar(0, s.infinity(), "") for j in range(3)] for i in range(2)]
ka = [s.Add(sum(x[i][j] for j in range(3)) == arz[i]) for i in range(2)]
kt = [s.Add(sum(x[i][j] for i in range(2)) == talep[j]) for j in range(3)]
s.Minimize(sum(maliyet[i][j]*x[i][j] for i in range(2) for j in range(3))); s.Solve()
print(pd.DataFrame([[x[i][j].solution_value() for j in range(3)] for i in range(2)], index=["Depo1", "Depo2"], columns=["M1", "M2", "M3"]))
print("maliyet:", s.Objective().Value(), "| potansiyeller u:", [k.dual_value() for k in ka], "v:", [k.dual_value() for k in kt])

# Aynı problem minimum maliyetli akış olarak (OR-Tools'un ağ simpleksi)
mcf = min_cost_flow.SimpleMinCostFlow()
for i in range(2):
    for j in range(3): mcf.add_arc_with_capacity_and_unit_cost(i, 2 + j, 1000, int(maliyet[i][j]))
for i in range(2): mcf.set_node_supply(i, arz[i])
for j in range(3): mcf.set_node_supply(2 + j, -talep[j])
mcf.solve(); print("min cost flow maliyeti:", mcf.optimal_cost())

# 2) Atama problemi: 3 teknisyen, 3 arıza (dakika)
T = np.array([[9, 4, 7], [6, 8, 5], [7, 6, 9]])
r, c = linear_sum_assignment(T)
print("atama:", [f"T{i+1}->İş{j+1}" for i, j in zip(r, c)], "toplam:", T[r, c].sum(),
      "| bütün permütasyonlar:", sorted(sum(T[i, p[i]] for i in range(3)) for p in itertools.permutations(range(3))))

# 3) Maksimum akış ve minimum kesim: festival alanından metroya tahliye (yüz kişi/dakika)
adlar = "SABCDT"; kenar = [("S", "A", 12), ("S", "B", 10), ("A", "C", 6), ("A", "D", 4), ("B", "D", 9),
                           ("D", "C", 3), ("C", "T", 10), ("D", "T", 9), ("B", "A", 2)]
mf = max_flow.SimpleMaxFlow()
for u, v, k in kenar: mf.add_arc_with_capacity(adlar.index(u), adlar.index(v), k)
mf.solve(0, 5)
kaynak_tarafi = {adlar[i] for i in mf.get_source_side_min_cut()}
kesim = [(u, v, k) for u, v, k in kenar if u in kaynak_tarafi and v not in kaynak_tarafi]
print("maksimum akış:", mf.optimal_flow(), "| kaynak tarafı:", sorted(kaynak_tarafi), "| kesim kenarları:", kesim, "toplam:", sum(k for *_, k in kesim))

# 4) Gezgin satıcı: 12 nokta. OR-Tools rota çözücüsü ve Held-Karp dinamik programlaması
rng = np.random.default_rng(11); P = rng.random((12, 2)) * 100
D = np.round(np.linalg.norm(P[:, None] - P[None], axis=2)).astype(int)
def rota(D, arac=1, talep=None, kapasite=None, sezgisel=True):
    yon = pywrapcp.RoutingIndexManager(len(D), arac, 0); model = pywrapcp.RoutingModel(yon)
    cb = model.RegisterTransitCallback(lambda a, b: int(D[yon.IndexToNode(a)][yon.IndexToNode(b)]))
    model.SetArcCostEvaluatorOfAllVehicles(cb)
    if talep is not None:
        tc = model.RegisterUnaryTransitCallback(lambda a: int(talep[yon.IndexToNode(a)]))
        model.AddDimensionWithVehicleCapacity(tc, 0, [kapasite]*arac, True, "yuk")
    p = pywrapcp.DefaultRoutingSearchParameters()
    p.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    if sezgisel:
        p.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        p.time_limit.seconds = 2
    sol = model.SolveWithParameters(p); turlar = []
    for v in range(arac):
        i, tur = model.Start(v), []
        while not model.IsEnd(i): tur.append(yon.IndexToNode(i)); i = sol.Value(model.NextVar(i))
        turlar.append(tur)
    return sol.ObjectiveValue(), turlar
def held_karp(D):
    n = len(D); C = {(1 << k, k): D[0][k] for k in range(1, n)}
    for boy in range(2, n):
        for alt in itertools.combinations(range(1, n), boy):
            m = sum(1 << k for k in alt)
            for k in alt: C[(m, k)] = min(C[(m ^ (1 << k), j)] + D[j][k] for j in alt if j != k)
    tam = (1 << n) - 2
    return min(C[(tam, k)] + D[k][0] for k in range(1, n))
print("12 nokta: OR-Tools (yönlendirilmiş yerel arama):", rota(D)[0], "| Held-Karp kesin en iyi:", held_karp(D))
P60 = np.random.default_rng(5).random((60, 2)) * 100
D60 = np.round(np.linalg.norm(P60[:, None] - P60[None], axis=2)).astype(int)
def en_yakin_komsu(D):
    tur, ziyaret = [0], {0}
    while len(tur) < len(D):
        son = tur[-1]; j = min((k for k in range(len(D)) if k not in ziyaret), key=lambda k: D[son][k])
        tur.append(j); ziyaret.add(j)
    return sum(D[tur[i]][tur[(i + 1) % len(D)]] for i in range(len(D)))
ilk, yerel, iyi = en_yakin_komsu(D60), rota(D60, sezgisel=False)[0], rota(D60)[0]
print(f"60 nokta: en yakın komşu {ilk}, + yerel iyileştirme {yerel}, + yönlendirilmiş yerel arama (2 sn) {iyi}")

# 5) Kapasiteli araç rotalama: depo 0, 11 müşteri, 3 araç x 15 koli
talep_v = [0, 4, 3, 5, 2, 6, 3, 4, 2, 5, 3, 4]
deger, turlar = rota(D, arac=3, talep=talep_v, kapasite=15)
for t in turlar: print("araç turu:", t + [0], "yük:", sum(talep_v[i] for i in t))
print("toplam mesafe:", deger)
```

Çıktı:

```
         M1    M2    M3
Depo1  30.0   0.0  20.0
Depo2   0.0  40.0  30.0
maliyet: 630.0 | potansiyeller u: [0.0, -2.0] v: [4.0, 5.0, 9.0]
min cost flow maliyeti: 630
atama: ['T1->İş2', 'T2->İş3', 'T3->İş1'] toplam: 16 | bütün permütasyonlar: [np.int64(16), np.int64(19), np.int64(19), np.int64(20), np.int64(22), np.int64(26)]
maksimum akış: 18 | kaynak tarafı: ['A', 'B', 'D', 'S'] | kesim kenarları: [('A', 'C', 6), ('D', 'C', 3), ('D', 'T', 9)] toplam: 18
12 nokta: OR-Tools (yönlendirilmiş yerel arama): 342 | Held-Karp kesin en iyi: 342
60 nokta: en yakın komşu 787, + yerel iyileştirme 651, + yönlendirilmiş yerel arama (2 sn) 649
araç turu: [0, 3, 1, 10, 6, 0] yük: 15
araç turu: [0, 5, 2, 7, 0] yük: 13
araç turu: [0, 11, 8, 9, 4, 0] yük: 13
toplam mesafe: 506
```

Sonuçları okuyalım. GLOP'un ulaştırma çözümü elle bulduğumuz planla aynıdır ve hiçbir tam sayı kısıtı yazmadığımız hâlde değerler tam sayıdır: total unimodularity iş başında. Maliyet 630'dur. Çözücünün verdiği potansiyeller ($u = (0, -2)$, $v = (4, 5, 9)$) bizim elle bulduklarımızdan ($u = (2, 0)$, $v = (2, 3, 7)$) farklı görünür, ama her biri ötekine sabit eklenerek elde edilir ve kullanılan her hücrede $u_i + v_j = c_{ij}$ eşitliği iki takımda da sağlanır. Minimum maliyetli akış çözücüsü de 630'u verir.

Atama probleminde 1. teknisyen 2. işe, 2. teknisyen 3. işe, 3. teknisyen 1. işe atanır ve toplam süre 16 dakikadır. Altı permütasyonun hepsinin listesi 16'nın gerçekten en küçük değer olduğunu doğrular; Macar yönteminin elle bulduğu dual sınır da 16'dır.

Maksimum akış 18'dir. Kaynak tarafı $\{S, A, B, D\}$'dir ve kesim kenarları A→C, D→C ve D→T'dir; kapasiteleri toplamı yine 18'dir. Çözücünün bulduğu kesim, elle yaptığımız artırmaların sonunda ulaşılabilen kümeyle aynıdır.

Gezgin satıcı probleminde 12 noktalı örnek için OR-Tools'un bulduğu 342'lik tur, Held-Karp dynamic programmingnın kesin olarak hesapladığı en iyi değere eşittir; bu, sezgisel yöntemin bu boyutta en iyiyi bulduğunu kanıtlar. 60 noktada en yakın komşu turu 787'dir; OR-Tools'un varsayılan yerel iyileştirmesi (2-opt benzeri hamleler) bunu 651'e, yani yaklaşık %17 kısaltır ve 2 saniyelik yönlendirilmiş yerel arama 649'a indirir. En büyük kazanç kurucu yöntemden yerel aramaya geçerken gelir; metasezgisel son yüzdeleri toplar.

Araç rotalama örneğinde üç araç 11 müşteriye hizmet eder; araçların yükleri 15, 13 ve 13 koliyle 15'lik kapasitenin içindedir ve toplam mesafe 506'dır. Tek araçlı turun (342) üzerine çıkan mesafe, kapasite kısıtının bedelidir: her araç depoya dönmek zorundadır.

**Kısaca:** kod, ağ problemlerinin linear programming ile kendiliğinden tam sayı çözüm verdiğini, potansiyellerin bir sabite kadar belirli olduğunu, maksimum akışın minimum kesime eşit olduğunu, rota çözücüsünün küçük TSP'de kesin en iyiye ulaştığını ve kapasitenin rota maliyetini nasıl artırdığını gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

**Ulaştırma modeli olursuz çıkıyor.** Toplam arz toplam talebe eşit değildir ve kısıtlar eşitlik olarak yazılmıştır. Arz fazlaysa maliyeti sıfır olan hayalî bir talep noktası, talep fazlaysa karşılanmayan talep başına ceza maliyeti olan hayalî bir kaynak ekle ya da arz kısıtlarını $\le$ olarak yaz.

**Akış çözümü kesirli çıkıyor.** Model saf bir ağ modeli değildir: bir yan kısıt (örneğin iki ürünün aynı kamyonu paylaşması ya da bütçe kısıtı) total unimodularity'yi bozmuştur. Yan kısıt gerçekten gerekliyse tam sayı değişkenleri kullan ([integer programming](#integer-programming)) ya da yan kısıtı Lagrange relaxation ile amaca taşıyıp ağ yapısını koru.

**OR-Tools'un ağ çözücüleri kesirli maliyet ya da kapasite kabul etmiyor.** `SimpleMinCostFlow` ve `SimpleMaxFlow` tam sayılarla çalışır. Değerleri ortak bir çarpanla (örneğin 100) ölçekleyip tam sayıya çevir; sonucu geri bölerken yuvarlama hatalarına dikkat et.

**Maksimum akış beklenenden düşük ve neden anlaşılmıyor.** Minimum kesimi yazdır: kaynak tarafından dışarı çıkan dolu yaylar darboğazı gösterir. Kapasite artırma kararlarını yalnızca bu yaylar için değerlendir; başka bir yolu genişletmek akışı artırmaz.

**Gezgin satıcı modeli alt turlar üretiyor.** Yalnızca "her düğüme bir giriş, bir çıkış" kısıtları yazılmıştır. DFJ alt tur kısıtlarını ihlal edildikçe ekle, MTZ sıra değişkenlerini kullan ya da en iyisi OR-Tools'un rota çözücüsü veya CP-SAT'ın `AddCircuit` kısıtı gibi turu doğrudan modelleyen araçları kullan.

**Rota çözücüsü kötü ya da her çalıştırmada farklı sonuç veriyor.** Zaman sınırlı metasezgiseller deterministik olmayabilir ve süre yetmeyebilir. Zaman sınırını artır, başlangıç stratejisini değiştir (örneğin `PATH_CHEAPEST_ARC` yerine `SAVINGS`), mesafeleri tam sayıya ölçeklerken hassasiyeti koru (metre yerine kilometre yuvarlaması kısa yolları eşitler) ve sonuçları birkaç tohumla karşılaştır.

**Kısaca:** dengesiz ulaştırmada hayalî düğüm ekle, kesirli akışta yan kısıtları ayrı ele al, ağ çözücüleri için değerleri tam sayıya ölçekle, düşük akışta minimum kesime bak, alt turları uygun kısıtlarla ya da rota çözücüsüyle engelle ve metasezgisel sonuçlarını zaman ve tohumla doğrula.

## Kendini sına

<details><summary>1. Bir ulaştırma probleminde kullanılan hücreler için potansiyeller $u = (0, 4)$, $v = (3, 2, 6)$. Kullanılmayan D1M2 hücresinin maliyeti 1. Bu plan en iyi mi?</summary>

İndirgenmiş maliyet $c_{12} - u_1 - v_2 = 1 - 0 - 2 = -1 < 0$'dır. D1M2'ye bir birim göndermek maliyeti 1 düşürür; plan en iyi değildir ve D1M2 tabana girmelidir.
</details>

<details><summary>2. Macar yönteminde satırlardan çıkarılan sayıların toplamı 31, sütunlardan çıkarılanların toplamı 6. Bulunan sıfır maliyetli atamanın gerçek maliyeti nedir?</summary>

Her satırdan ve sütundan çıkarılan sabitler her atamanın maliyetini aynı miktarda azaltır; toplam azalma $31 + 6 = 37$'dir. Sıfır maliyetli atamanın gerçek maliyeti 37'dir ve bu değer aynı zamanda dual alt sınırdır, dolayısıyla en iyidir.
</details>

<details><summary>3. Bir ağda bir s-t kesiminin kapasitesi 25. Bir akışın değeri 25 bulunduysa ne söyleyebilirsin?</summary>

Her akış her kesimin kapasitesinden küçük ya da eşit olduğundan, değeri 25 olan akış en büyük akıştır ve kapasitesi 25 olan kesim en küçük kesimdir. İkisi birbirinin en iyi olduğunun kanıtıdır.
</details>

<details><summary>4. Atama probleminin linear programming relaxation'ı neden kesirli çözüm vermez, ama gezgin satıcı probleminin atama kısıtlarıyla kurulmuş relaxation'ı neden yetmez?</summary>

Atama kısıtlarının matrisi totally unimodular'dır ve her köşe tam sayılı bir atamadır. Gezgin satıcı probleminde de bu kısıtlar tam sayı çözüm verir, ama tam sayılı atama birden çok kopuk döngüden oluşabilir; tek bir tur şartı alt tur kısıtlarını gerektirir ve bu kısıtlar total unimodularity'yi bozar.
</details>

<details><summary>5. Bir şirket 50 adaya 50 pozisyonu, her aday en fazla bir pozisyona ve her pozisyon tam bir adaya gidecek biçimde, yalnızca uygun eşleşmelerden yararlanarak atamak istiyor. Kaç eşleşme yapılabileceğini nasıl bulursun?</summary>

Kaynaktan her adaya kapasitesi 1 olan, her adaydan uygun olduğu pozisyonlara kapasitesi 1 olan ve her pozisyondan hedefe kapasitesi 1 olan yaylar kurulur. Maksimum akış, yapılabilecek en fazla eşleşme sayısıdır; total unimodularity sayesinde akış tam sayıdır ve doğrudan eşleşmeleri verir.
</details>

<details><summary>6. Held-Karp algoritması 20 noktalı bir TSP için yaklaşık kaç alt problem çözer? Kaba kuvvet aramasıyla karşılaştır.</summary>

Alt problemler (küme, son nokta) çiftleridir: yaklaşık $2^{19} \times 19 \approx 10^7$ durum ve her biri 19 öncülü dener, toplam yaklaşık $1{,}9 \times 10^8$ işlem. Kaba kuvvet $19!/2 \approx 6 \times 10^{16}$ turu dener. Dynamic programming yüz milyonlarca kat hızlıdır ama yine de üsteldir.
</details>

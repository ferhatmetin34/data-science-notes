## Bu konu neden var?

**Doğrusal programlama (linear programming, LP)**, amaç fonksiyonu ve bütün kısıtları karar değişkenlerinin doğrusal fonksiyonları olan optimizasyon problemlerinin modellenmesi ve çözülmesidir. "Programlama" kelimesi burada bilgisayar programı yazmak değil, eski anlamıyla "planlama" demektir. Leonid Kantorovich 1939'da kontrplak fabrikalarının üretimini planlarken bu tür problemleri tanımladı; George Dantzig 1947'de ABD Hava Kuvvetleri'nin lojistik planlaması için **simpleks yöntemini** geliştirdi. Bugün havayolu ekip planlamasından rafineri karışımlarına, tedarik zinciri ağlarından reklam bütçesi dağıtımına kadar milyonlarca değişkenli doğrusal programlar her gün çözülür.

Doğrusal programlar [konveks optimizasyonun](#convex-opt) en basit ve en iyi anlaşılmış sınıfıdır. Olurlu bölge bir çok yüzlüdür, amaç fonksiyonu düzdür ve bu sade yapı çok güçlü sonuçlar verir: en iyi çözüm her zaman bir köşededir, köşeler sonlu sayıdadır ve simpleks yöntemi köşeden köşeye yürüyerek en iyisine ulaşır. Her doğrusal programın bir dual programı vardır ve dual değişkenler kaynakların ekonomik değerini, yani gölge fiyatlarını verir. Bu sayfa bir problemi doğrusal program olarak kurmaktan başlayıp grafik çözüm, standart biçim, simpleks yönteminin elle uygulanması, dualite ve duyarlılık analizine kadar ilerler; örnekleri Google'ın OR-Tools kütüphanesindeki GLOP çözücüsüyle doğrular. [Tam sayılı programlama](#integer-programming) ve [ağ optimizasyonu](#network-opt) sayfaları bu temelin üzerine kurulur.

**Kısaca:** doğrusal programlama, doğrusal bir amacı doğrusal kısıtlar altında en iyi yapan planı bulur; en iyi çözüm bir köşededir, simpleks yöntemi köşeleri dolaşarak onu bulur ve dual program her kaynağın değerini söyler.

## Bir problemi doğrusal program olarak kurmak

Bir doğrusal model üç parçadan oluşur. **Karar değişkenleri** bizim seçtiğimiz miktarlardır. **Amaç fonksiyonu** bu değişkenlerin doğrusal bir birleşimidir ve en büyük ya da en küçük yapılır. **Kısıtlar** ise değişkenlerin doğrusal birleşimleri için konan alt ya da üst sınırlar ve eşitliklerdir. Modelin doğrusal olabilmesi için dört varsayım gerekir:

- **Orantılılık:** bir faaliyetin kâra ve kaynak kullanımına katkısı miktarıyla orantılıdır; ikinci kilonun maliyeti birinciyle aynıdır, sabit kurulum maliyeti ya da miktar indirimi yoktur.
- **Toplanabilirlik:** toplam kâr ve toplam kaynak kullanımı, faaliyetlerin katkılarının toplamıdır; iki ürün arasında etkileşim terimi yoktur.
- **Bölünebilirlik:** değişkenler kesirli değer alabilir (4,5 kg kahve gibi). Değer tam sayı olmak zorundaysa [tam sayılı programlama](#integer-programming) gerekir.
- **Kesinlik:** bütün katsayılar biliniyor kabul edilir. Belirsizlik varsa duyarlılık analizi, dayanıklı optimizasyon ya da [stokastik yöntemler](#stochastic-or) kullanılır.

Bu sayfa boyunca kullanacağımız örnek küçük bir kahve kavurucusu. İki harman üretiyor: Klasik ve Espresso. Klasik harmanın her kilosu 2 kg Brezilya, 1 kg Etiyopya çekirdeği ve 1 saat kavurma ister ve 30 TL kâr bırakır. Espresso harmanın her kilosu 1 kg Brezilya, 2 kg Etiyopya ve 1 saat ister ve 40 TL kâr bırakır. Bu hafta stokta 16 kg Brezilya ve 14 kg Etiyopya çekirdeği var, kavurma makinesi 9 saat çalışabilir. Karar değişkenleri $x_1$ (Klasik, kg) ve $x_2$ (Espresso, kg) olur:

$$
\begin{aligned}
\max\;\; & z = 30x_1 + 40x_2 \\
\text{öyle ki}\;\; & 2x_1 + x_2 \le 16 \quad \text{(Brezilya)} \\
& x_1 + 2x_2 \le 14 \quad \text{(Etiyopya)} \\
& x_1 + x_2 \le 9 \quad \text{(kavurma saati)} \\
& x_1, x_2 \ge 0
\end{aligned}
$$

**Terimler:**
- $z$: haftalık toplam kâr (TL).
- $x_1, x_2$: üretilecek Klasik ve Espresso miktarı (kg).
- Her kısıt satırı: bir kaynağın kullanımı (sol taraf) ile eldeki miktarı (sağ taraf).
- $x_1, x_2 \ge 0$: negatif üretim olamayacağını söyleyen işaret kısıtları.

Gerçek problemler her zaman bu kadar doğrudan doğrusal görünmez, ama birçok "doğrusal olmayan" görünüm yeniden yazılarak doğrusal hâle getirilebilir. En sık kullanılan üç hile şunlardır:

- **Mutlak değer:** $\min |y - a^\top x|$ yerine yeni bir $e \ge 0$ değişkeni ve iki kısıt $e \ge y - a^\top x$, $e \ge a^\top x - y$ yazılır; $e$ en küçük yapılırken iki kısıttan biri sınıra oturur ve $e$ tam olarak mutlak değere eşit olur. Bu hile, aykırı değerlere dayanıklı **mutlak sapma regresyonunu** (LAD, L1 regresyon) bir doğrusal programa çevirir.
- **En kötüyü en iyi yapmak (minimax):** $\min \max_k (a_k^\top x)$ yerine yeni bir $t$ değişkeni ve her $k$ için $t \ge a_k^\top x$ yazılıp $t$ en küçük yapılır. Örneğin en yoğun deponun yükünü azaltmak bu biçimdedir.
- **İşareti serbest değişken:** $x$ negatif de olabiliyorsa $x = x^+ - x^-$, $x^+, x^- \ge 0$ yazılır.

**Kısaca:** bir doğrusal model karar değişkenleri, doğrusal bir amaç ve doğrusal kısıtlardan oluşur; orantılılık, toplanabilirlik, bölünebilirlik ve kesinlik varsayımları gerekir, mutlak değer ve minimax gibi yapılar yardımcı değişkenlerle doğrusala çevrilir.

## İki değişkenle grafik çözüm

İki değişkenli bir problemi düzlemde çizebiliriz. Her kısıt bir doğrunun bir tarafını izin verilen bölge olarak bırakır; bütün kısıtların kesişimi **olurlu bölgedir** ve bizim örneğimizde beş köşeli bir çokgendir. Amaç fonksiyonunun sabit bir değeri, örneğin $30x_1 + 40x_2 = 200$, bir doğrudur; buna **eş-kâr doğrusu** denir. Kâr arttıkça bu doğru kendine paralel olarak sağ üste kayar. En iyi plan, doğrunun olurlu bölgeye hâlâ dokunduğu son noktadır.

Köşeleri ve oradaki kârı listeleyelim. Her köşe iki sınır doğrusunun kesişimidir:

| Köşe | Hangi sınırlar kesişiyor? | $(x_1, x_2)$ | Kâr $z$ |
|---|---|---|---|
| A | $x_1 = 0$, $x_2 = 0$ | (0; 0) | 0 |
| B | $x_2 = 0$, Brezilya | (8; 0) | 240 |
| C | Brezilya, kavurma | (7; 2) | 290 |
| D | Etiyopya, kavurma | (4; 5) | 320 |
| E | $x_1 = 0$, Etiyopya | (0; 7) | 280 |

En iyi plan D köşesidir: 4 kg Klasik ve 5 kg Espresso, 320 TL kâr. Bu noktada Etiyopya çekirdeği ve kavurma saati tamamen kullanılır; Brezilya çekirdeğinden $2 \cdot 4 + 5 = 13$ kg kullanılır ve 3 kg artar.

En iyi çözümün neden bir köşede olduğu kısaca şöyle gösterilir. Olurlu bölgedeki her nokta köşelerin konveks birleşimi olarak yazılabilir: $x = \sum_k \theta_k v_k$, $\theta_k \ge 0$, $\sum_k \theta_k = 1$. Amaç doğrusal olduğu için $c^\top x = \sum_k \theta_k\, c^\top v_k$ olur, yani bir noktanın kârı köşelerin kârlarının ağırlıklı ortalamasıdır. Ağırlıklı ortalama en büyük köşe değerini aşamaz; dolayısıyla en iyi değere bir köşede mutlaka ulaşılır. Bu sonuca **doğrusal programlamanın temel teoremi** denir (Luenberger ve Ye bunu "olurlu bir çözüm varsa temel olurlu bir çözüm de vardır, en iyi çözüm varsa en iyi temel olurlu çözüm de vardır" diye ifade eder).

Grafik çözüm, bir doğrusal programın karşılaşabileceği dört durumu da gösterir:

- **Tek en iyi çözüm:** eş-kâr doğrusu çokgene yalnızca bir köşede dokunur (örneğimiz).
- **Birden çok en iyi çözüm:** eş-kâr doğrusu bir kenara paraleldir. Klasik'in kârı 20 TL olsaydı amaç $20x_1 + 40x_2$ Etiyopya kısıtına ($x_1 + 2x_2 = 14$) paralel olurdu ve D ile E arasındaki bütün noktalar 280 TL verirdi.
- **Sınırsız:** olurlu bölge bir yönde açıktır ve kâr o yönde sonsuza kadar artar; genellikle bir kısıtın unutulduğunu gösterir.
- **Olursuz:** kısıtlar birbiriyle çelişir ve olurlu bölge boştur.

**Kısaca:** olurlu bölge bir çokgendir, eş-kâr doğrusu bu çokgene en son bir köşede dokunur ve doğrusal amaç köşelerin ağırlıklı ortalaması olduğu için en iyi değer her zaman bir köşede bulunur.

## Standart biçim, temel çözümler ve köşeler

Simpleks yöntemi köşeleri cebirsel olarak tanımak zorundadır. Bunun için problem **standart biçime** getirilir: bütün kısıtlar eşitlik, bütün değişkenler negatif olmayan olur. Her $\le$ kısıtına negatif olmayan bir **boşluk (slack) değişkeni** eklenir; $\ge$ kısıtından bir **fazlalık (surplus) değişkeni** çıkarılır. Örneğimizde $s_1, s_2, s_3$ boşluk değişkenleri, her kaynaktan kullanılmadan kalan miktardır:

$$
\begin{aligned}
2x_1 + x_2 + s_1 &= 16 \\
x_1 + 2x_2 + s_2 &= 14 \\
x_1 + x_2 + s_3 &= 9
\end{aligned}
\qquad\Longleftrightarrow\qquad
A\mathbf{x} = \mathbf{b},\; \mathbf{x} \ge 0
$$

**Terimler:**
- $\mathbf{x} = (x_1, x_2, s_1, s_2, s_3)$: boşluklarla genişletilmiş değişken vektörü ($n = 5$ değişken).
- $A$: $3 \times 5$ katsayı matrisi ($m = 3$ kısıt); son üç sütunu birim matristir.
- $\mathbf{b} = (16, 14, 9)$: sağ taraf vektörü, yani kaynak miktarları.

$m$ denklem ve $n$ değişken varken $n - m$ değişkeni sıfıra eşitleyip kalan $m$ değişkeni denklemlerden çözersek bir **temel çözüm** elde ederiz. Sıfırlanan değişkenlere **temel dışı (nonbasic)**, çözülenlere **temel (basic)** değişken denir. Temel değişkenlerin sütunlarından oluşan $m \times m$ matris $B$ ise $\mathbf{x}_B = B^{-1}\mathbf{b}$ olur. Bütün değerler negatif değilse çözüm **temel olurlu çözümdür**. Temel teoremin cebirsel karşılığı şudur: temel olurlu çözümler tam olarak olurlu bölgenin köşeleridir. Örneğimizde 5 değişkenden 3'ünü seçmenin $\binom{5}{3} = 10$ yolu vardır; 10 matrisin hepsi tersinirdir, yani 10 temel çözüm vardır ve bunların 5'i olurludur. Bu 5 olurlu temel çözüm, tablodaki A-E köşeleridir. Örneğin D köşesinde $x_1 = 4$, $x_2 = 5$ ve Brezilya boşluğu $s_1 = 3$ temeldir; tam kullanılan iki kaynağın boşlukları $s_2 = s_3 = 0$ temel dışıdır.

Köşe sayısı $\binom{n}{m}$ ile sınırlıdır ama bu sayı hızla büyür: 50 kısıt ve 100 değişkenli küçük bir problemde bile $\binom{150}{50} \approx 2 \times 10^{40}$ olası taban vardır. Bütün köşeleri tek tek denemek mümkün değildir; simpleks yönteminin değeri, iyi bir yönde ilerleyerek köşelerin çok küçük bir bölümünü ziyaret etmesindedir.

**Kısaca:** standart biçimde her kısıt boşluk değişkenleriyle eşitliğe çevrilir; m değişkeni temel seçip gerisini sıfırlamak bir temel çözüm verir ve negatif olmayan temel çözümler olurlu bölgenin köşeleridir.

## Simpleks yöntemi adım adım

Simpleks yönteminin fikri bir dağcının yöntemine benzer: bir köşeden başla, komşu köşelerden kârı artıranlara bak, birine geç; hiçbir komşu daha iyi değilse dur. Konveks bir bölgede doğrusal bir amaç için yerel en iyi küresel en iyidir, bu yüzden duran köşe en iyi köşedir.

Bir adımda üç soru sorulur. Birincisi, hangi temel dışı değişkeni sıfırdan artırmak kârı artırır? Bu sorunun cevabı **indirgenmiş kârdır** (maliyet problemlerinde indirgenmiş maliyet):

$$\bar{c}_j = c_j - \mathbf{c}_B^\top B^{-1} A_j$$

**Terimler:**
- $c_j$: $j$ değişkeninin bir biriminin doğrudan kârı.
- $B^{-1} A_j$: $j$ değişkeni bir birim artırılınca kısıtları korumak için temel değişkenlerin ne kadar değişmesi gerektiği.
- $\mathbf{c}_B^\top B^{-1} A_j$: bu değişikliğin temel değişkenler üzerinden kârda yol açtığı kayıp; yani $j$ değişkeninin kullandığı kaynakların şu anki fiyatlarla değeri.
- $\bar{c}_j > 0$ (en büyükleme problemlerinde): $j$'yi artırmak kârı artırır. Hiçbir değişkenin indirgenmiş kârı pozitif değilse bulunan köşe en iyidir.

İkincisi, giren değişken ne kadar artırılabilir? Değişken arttıkça bazı temel değişkenler azalır; ilk sıfıra düşen, olurluluğu bozmadan gidilebilecek en uzak noktayı belirler. Bu **en küçük oran testidir**: her satır için sağ taraf giren sütundaki pozitif katsayıya bölünür ve en küçük oran seçilir. Üçüncüsü, sıfıra düşen değişken tabandan çıkar ve yerini giren değişken alır; tablo **pivot** işlemiyle (Gauss-Jordan yok etmesi) güncellenir.

Kahve örneğinde başlangıç köşesi orijindir: hiç üretim yok, bütün kaynaklar boşta ($s_1 = 16$, $s_2 = 14$, $s_3 = 9$ temel). Tablonun son satırı $z - 30x_1 - 40x_2 = 0$ denklemini tutar; negatif katsayılar kârı artıran değişkenleri gösterir.

| Taban | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $s_3$ | Sağ taraf |
|---|---|---|---|---|---|---|
| $s_1$ | 2 | 1 | 1 | 0 | 0 | 16 |
| $s_2$ | 1 | 2 | 0 | 1 | 0 | 14 |
| $s_3$ | 1 | 1 | 0 | 0 | 1 | 9 |
| $z$ | −30 | −40 | 0 | 0 | 0 | 0 |

**1. adım.** Dantzig kuralı en negatif katsayıyı seçer: $x_2$ girer (kilo başına 40 TL). Oranlar $16/1 = 16$, $14/2 = 7$, $9/1 = 9$'dur; en küçüğü 7 olduğundan Etiyopya satırı, yani $s_2$ çıkar. Sözle: Espresso'yu artırınca ilk tükenen kaynak Etiyopya çekirdeğidir ve 7 kg'da biter. Pivot elemanı 2'dir; ikinci satır 2'ye bölünür, sonra $x_2$ sütunu diğer satırlarda sıfırlanır:

| Taban | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $s_3$ | Sağ taraf |
|---|---|---|---|---|---|---|
| $s_1$ | 1,5 | 0 | 1 | −0,5 | 0 | 9 |
| $x_2$ | 0,5 | 1 | 0 | 0,5 | 0 | 7 |
| $s_3$ | 0,5 | 0 | 0 | −0,5 | 1 | 2 |
| $z$ | −10 | 0 | 0 | 20 | 0 | 280 |

Şimdi E köşesindeyiz: $(0; 7)$, kâr 280. Son satırda $x_1$'in katsayısı hâlâ negatif (−10): Klasik'i artırmak kârı kilo başına 10 TL artırır. Neden 30 değil de 10? Çünkü Etiyopya çekirdeği artık tükendi; bir kilo Klasik için gereken 1 kg Etiyopya'yı açmak üzere yarım kilo Espresso'dan vazgeçmek gerekir ve bu 20 TL kayıptır: $30 - 20 = 10$. $s_2$'nin katsayısı 20 ise Etiyopya çekirdeğinin şu anki değeridir.

**2. adım.** $x_1$ girer. Oranlar $9/1{,}5 = 6$, $7/0{,}5 = 14$, $2/0{,}5 = 4$'tür; en küçüğü 4 olduğundan $s_3$ çıkar: kavurma saati tükenir.

| Taban | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $s_3$ | Sağ taraf |
|---|---|---|---|---|---|---|
| $s_1$ | 0 | 0 | 1 | 1 | −3 | 3 |
| $x_2$ | 0 | 1 | 0 | 1 | −1 | 5 |
| $x_1$ | 1 | 0 | 0 | −1 | 2 | 4 |
| $z$ | 0 | 0 | 0 | 10 | 20 | 320 |

Son satırda negatif katsayı kalmadı: D köşesindeyiz ve bu köşe en iyidir. Plan $x_1 = 4$, $x_2 = 5$, kâr 320 TL; 3 kg Brezilya çekirdeği artar. Son satırdaki boşluk sütunları ayrıca çok değerli bir bilgi taşır: $s_1$, $s_2$, $s_3$'ün katsayıları 0, 10 ve 20'dir. Bunlar üç kaynağın **gölge fiyatlarıdır** ve aşağıda dualite ile ortaya çıkacak.

### Matris biçimi, dejenerelik ve başlangıç köşesi

Büyük problemlerde tablonun tamamı tutulmaz. **Düzeltilmiş simpleks (revised simplex)** yalnızca $B^{-1}$'i (ya da onun LU ayrışımını) tutar; her adımda önce dual fiyatlar $\mathbf{y}^\top = \mathbf{c}_B^\top B^{-1}$ hesaplanır, sonra indirgenmiş kârlar $\bar{c}_j = c_j - \mathbf{y}^\top A_j$ olarak bulunur. Seyrek $A$ matrislerinde bu, tablo yönteminden çok daha hızlıdır ve GLOP gibi çözücüler bu biçimi kullanır.

Bir temel değişkenin değeri sıfır olabilir; bu durumda köşe **dejeneredir** ve gerekenden fazla kısıt aynı noktadan geçer. Dejenere bir köşede oran testi sıfır verebilir: taban değişir ama nokta yerinde kalır, kâr artmaz. Bu kötü şansın en uç hâli **döngüdür (cycling)**: yöntem aynı köşede bir taban dizisini sonsuza kadar tekrarlar. **Bland kuralı** (giren ve çıkan değişkende hep en küçük sıra numaralı adayı seç) döngüyü kesin olarak önler; pratik çözücüler ise küçük sayısal bozulmalar ya da sözlük sıralı oran testleri kullanır.

Orijin her zaman olurlu değildir; örneğin $x_1 + x_2 \ge 3$ gibi bir kısıt orijini dışarıda bırakır. O zaman önce bir başlangıç köşesi bulunması gerekir. **İki aşamalı yöntemin** birinci aşamasında her sorunlu kısıta bir **yapay değişken** eklenir ve bu yapay değişkenlerin toplamı en küçük yapılır. Toplam sıfıra inerse olurlu bir köşe bulunmuştur ve ikinci aşama asıl amaçla devam eder; sıfıra inmezse problem olursuzdur. **Büyük M yöntemi** aynı işi yapay değişkenlere amaçta çok büyük bir ceza vererek tek aşamada yapar ama sayısal olarak daha kırılgandır.

### Simpleks ne kadar hızlıdır?

Pratikte simpleks yöntemi genellikle kısıt sayısının küçük bir katı kadar pivotta biter. Ama en kötü durum üsteldir: Klee ve Minty 1972'de $n$ boyutlu, hafifçe bozulmuş bir küp kurdular; Dantzig kuralı bu küpün $2^n$ köşesinin hepsini dolaşır ve $2^n - 1$ pivot yapar (aşağıdaki kod $n = 6$ için 63 pivot sayar). Bu boşluğu iki gelişme kapattı. 1979'da Khachiyan'ın elipsoid yöntemi, 1984'te Karmarkar'ın iç nokta yöntemi doğrusal programlamanın polinom zamanda çözülebildiğini gösterdi; Spielman ve Teng'in "pürüzsüzleştirilmiş analizi" ise rastgele küçük bozulmalar altında simpleksin beklenen pivot sayısının polinom olduğunu kanıtladı. Bugünkü çözücüler hem simpleks (özellikle dual simpleks) hem de iç nokta yöntemlerini içerir ve probleme göre birini seçer.

**Kısaca:** simpleks, indirgenmiş kârı pozitif olan bir değişkeni tabana sokar, en küçük oran testiyle çıkacak değişkeni seçer ve pivotlarla köşeden köşeye ilerler; dejenerelikte Bland kuralı döngüyü önler, olurlu başlangıç yoksa iki aşamalı yöntem kullanılır ve en kötü durum üstel olsa da pratikte hızlıdır.

## Dualite: kaynaklara fiyat biçmek

Bir rakip firmanın kavurucunun bütün kaynaklarını bu hafta için kiralamak istediğini düşünelim. Brezilya çekirdeğinin kilosuna $y_1$, Etiyopya'nınkine $y_2$, kavurma saatine $y_3$ TL teklif ediyor. Kavurucu teklifi ancak şu koşullar sağlanırsa kabul eder: bir kilo Klasik'in kullandığı kaynakların kirası Klasik'ten elde edilecek kârdan az olmamalı, aynı şey Espresso için de geçerli. Rakip ise toplam kira bedelini en küçük yapmak ister. Bu, **dual programdır**:

$$
\begin{aligned}
\min\;\; & w = 16y_1 + 14y_2 + 9y_3 \\
\text{öyle ki}\;\; & 2y_1 + y_2 + y_3 \ge 30 \quad \text{(Klasik)} \\
& y_1 + 2y_2 + y_3 \ge 40 \quad \text{(Espresso)} \\
& y_1, y_2, y_3 \ge 0
\end{aligned}
$$

**Terimler:**
- $y_i$: $i$. kaynağın birim fiyatı; asıl programdaki $i$. kısıtın dual değişkeni.
- $w$: bütün kaynakların toplam kira bedeli.
- Her dual kısıt: bir ürünün kullandığı kaynakların değeri, o ürünün kârından az olamaz.

Dualin kuruluşunda simetrik bir şablon vardır: asıl problem en büyüklemeyse dual en küçüklemedir; asıl problemin her kısıtı bir dual değişken, her değişkeni bir dual kısıt olur; amaç katsayıları ile sağ taraflar yer değiştirir; katsayı matrisi transpoze edilir. $\le$ kısıtların dual değişkenleri negatif olmaz, eşitlik kısıtlarınınki işaretçe serbesttir. Bu şablon [konveks optimizasyon sayfasındaki](#convex-opt) Lagrange dualinin doğrusal programlara uygulanmış hâlidir: Lagrange fonksiyonu $c^\top x + y^\top(b - Ax)$, $x \ge 0$ üzerinde ancak $A^\top y \ge c$ iken sınırlı kalır ve o zaman değeri $b^\top y$ olur.

**Zayıf dualite** burada tek satırlık bir hesaptır. $x$ asıl problem için, $y$ dual için olurlu olsun. $Ax \le b$ ve $y \ge 0$ olduğundan $y^\top A x \le y^\top b$; $A^\top y \ge c$ ve $x \ge 0$ olduğundan $c^\top x \le y^\top A x$. İkisi birlikte $c^\top x \le b^\top y$ verir: her olurlu üretim planının kârı, her olurlu fiyat teklifinin toplamından küçüktür. **Güçlü dualite teoremi** ise, iki problemden biri sonlu bir en iyi değere sahipse diğerinin de sahip olduğunu ve iki değerin eşit olduğunu söyler. Doğrusal programlarda Slater gibi ek bir koşul gerekmez.

Örneğimizde dual çözüm $y = (0;\, 10;\, 20)$'dir ve $w = 16 \cdot 0 + 14 \cdot 10 + 9 \cdot 20 = 320$, tam olarak en yüksek kâra eşittir. Bu sayılar simpleks tablosunun son satırındaki boşluk sütunlarında zaten vardı: en iyi tablo hem asıl hem dual çözümü birlikte verir.

**Tamamlayıcı gevşeklik** iki çözümün birbirine nasıl kenetlendiğini söyler: bir kaynak artıyorsa (boşluğu pozitifse) fiyatı sıfırdır; bir ürün üretiliyorsa ($x_j > 0$) onun dual kısıtı tam eşitlikle sağlanır, yani kaynaklarının değeri kârına eşittir. Kontrol edelim: Brezilya çekirdeğinden 3 kg arttığı için $y_1 = 0$; iki ürün de üretildiği için $0 + 10 + 20 = 30$ ve $0 + 20 + 20 = 40$ eşitlikleri tutar. Bu koşullar en iyi çözümü doğrulamak için de kullanılır: bir aday plan ve bir aday fiyat vektörü olurluysa ve tamamlayıcı gevşekliği sağlıyorsa, ikisi de en iyidir.

**Kısaca:** dual program kaynakları en ucuza fiyatlamaya çalışır; her olurlu fiyat teklifi her olurlu planın kârından büyüktür (zayıf dualite), en iyi değerler eşittir (güçlü dualite) ve tamamlayıcı gevşeklik artan kaynağın fiyatının sıfır, üretilen ürünün kaynak değerinin kârına eşit olduğunu söyler.

## Duyarlılık analizi ve gölge fiyatlar

Bir doğrusal programın katsayıları çoğunlukla tahmindir; "kâr 30 değil 35 olsa plan değişir mi?", "bir saat fazla kavurma zamanı kaç lira eder?" soruları çözümün kendisi kadar önemlidir. **Duyarlılık analizi**, en iyi tabanın (yani hangi kısıtların aktif olduğunun) hangi değişiklikler altında aynı kaldığını inceler.

**Sağ taraf değişiklikleri ve gölge fiyat.** Kavurma saatini $9 + \Delta$ yapalım. Taban aynı kaldığı sürece temel değişkenler $\mathbf{x}_B = B^{-1}(\mathbf{b} + \Delta \mathbf{e}_3)$ olur; $B^{-1}\mathbf{e}_3$ son tablodaki $s_3$ sütunudur: $(-3, -1, 2)$. Buna göre $s_1 = 3 - 3\Delta$, $x_2 = 5 - \Delta$, $x_1 = 4 + 2\Delta$ olur. Hepsinin negatif olmaması için $-2 \le \Delta \le 1$ gerekir: taban 7 ile 10 saat arasında geçerlidir. Bu aralıkta her saat kârı tam 20 TL artırır; 10 saatte plan $(6;\, 4)$ ve kâr 340 TL olur. 10 saatin ötesinde Brezilya çekirdeği de tükenir, kavurma saati artık bağlayıcı değildir ve fiyatı sıfıra düşer. Etiyopya çekirdeği için aynı hesap ($s_2$ sütunu $(1, 1, -1)$) 11 ile 18 kg arasında 10 TL/kg fiyat verir.

Aralığın uç noktaları özeldir. 7 saatte plan $(0;\, 7)$ köşesine gelir ve bu köşeden üç kısıt geçer ($x_1 = 0$, Etiyopya ve kavurma): köşe dejeneredir. Kavurma saatini 7'nin altına indirirsek yalnızca Espresso üretilebilir ve her saat 40 TL kaybettirir; 7'nin üstüne çıkarırsak her saat 20 TL kazandırır. Gölge fiyat bu noktada tek bir sayı değil, $[20, 40]$ aralığıdır ve çözücü ikisinden birini raporlar (aşağıdaki kodda GLOP 40 verir).

**Amaç katsayısı değişiklikleri.** Klasik'in kârı $c_1$ değişirse olurlu bölge değişmez, yalnızca eş-kâr doğrusunun eğimi değişir. D köşesi, eş-kâr doğrusunun eğimi iki aktif kısıtın (Etiyopya, eğim $-1/2$; kavurma, eğim $-1$) eğimleri arasında kaldığı sürece en iyidir: $1/2 \le c_1/40 \le 1$, yani $20 \le c_1 \le 40$. Aynı mantıkla Espresso'nun kârı 30 ile 60 TL arasında kaldıkça plan değişmez. Aralığın dışına çıkınca en iyi köşe komşuya atlar: $c_1 = 45$'te $(7;\, 2)$, $c_1 = 85$'te $(8;\, 0)$.

**İndirgenmiş maliyet.** Üretilmeyen bir ürünün indirgenmiş kârı (negatifse), o ürünün kârının kaç lira artması gerektiğini söyler: ancak bu kadar artarsa üretime girer. Örneğin üçüncü bir harman 2 kg Brezilya, 2 kg Etiyopya ve 1 saat isteseydi, kaynaklarının değeri $0 \cdot 2 + 10 \cdot 2 + 20 \cdot 1 = 40$ TL olurdu; kârı 40 TL'yi geçmedikçe üretime girmesi kârlı değildir.

**Kısaca:** gölge fiyat, tabanın değişmediği bir aralıkta kaynağın bir birim artışının kârı ne kadar artırdığını söyler; aralık son tablonun boşluk sütunundan hesaplanır, dejenere uç noktalarda fiyat bir aralığa dönüşür ve amaç katsayılarının aralığı aktif kısıtların eğimlerinden okunur.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| "Standart biçim" adı | Luenberger ve Ye ile Bertsimas ve Tsitsiklis standart biçimi $\min c^\top x$, $Ax = b$, $x \ge 0$ olarak tanımlar; Hillier ve Lieberman ile birçok giriş kitabı $\max c^\top x$, $Ax \le b$, $x \ge 0$ biçimine standart (ya da kanonik) der | Bir kitabın formülünü kullanmadan önce hangi biçimi standart saydığına bak; min ↔ max dönüşümü amacı −1 ile çarpmaktır |
| Tablonun son satırı | Bazı kaynaklar $z - c^\top x = 0$ satırını tutar ve negatif katsayıyı giren aday sayar; bazıları $c_j - z_j$ satırını tutar ve pozitif katsayıya bakar | İşaret kuralı değişse de karar aynıdır: kârı artıran değişken girer |
| Giren değişken kuralı | Ders kitapları çoğunlukla Dantzig kuralını öğretir; pratik çözücüler en dik kenar (steepest edge) ya da Devex fiyatlamasını kullanır | Elle çözerken Dantzig, büyük problemde çözücünün varsayılanı; kural pivot sayısını değiştirir, sonucu değiştirmez |
| Gölge fiyatın işareti | Kitaplarda en büyükleme problemi için gölge fiyat pozitif yazılır; çözücüler dual değeri amaç yönüne ve kısıt tipine göre işaretler (SciPy'nin `marginals` alanı en küçükleme biçimine göre negatif verir) | Sağ tarafı küçük bir miktar değiştirip yeniden çöz ve amaç değişimiyle karşılaştır |
| Dejenere noktada gölge fiyat | Giriş metinleri gölge fiyatı tek bir sayı olarak tanımlar; Bertsimas ve Tsitsiklis dejenere durumda dual çözümün tek olmadığını ve fiyatın sol ve sağ türev olarak ayrıştığını vurgular | Çözücünün verdiği fiyatı aralığın yalnızca bir ucu olarak düşün; iki yönde küçük değişiklikle kontrol et |
| Simpleksin karmaşıklığı | Bazı kaynaklar simpleksi "pratikte doğrusal" diye anlatır; karmaşıklık teorisi en kötü durumun üstel olduğunu (Klee-Minty) ve polinom garantinin iç nokta yöntemlerinden geldiğini vurgular | İkisi de doğru: tipik problemde simpleks hızlıdır, özel yapılı ya da çok büyük problemlerde iç nokta çözücüsünü de dene |

**Kısaca:** kaynaklar standart biçimin tanımında, tablonun işaret kuralında, pivot kuralında ve gölge fiyatın işaretinde farklılaşır; dejenere noktalarda fiyatın tek olmadığını ve simpleksin en kötü durumunun üstel olduğunu unutmamak gerekir.

## Simülasyon: grafik çözüm ve simpleks yolu

Simülasyonda kahve kavurucusunun problemi çalışıyor. İki harmanın kârını, iki çekirdeğin stokunu ve kavurma saatini değiştirebilir, giren değişken için Dantzig ya da Bland kuralını seçebilirsin. Turuncu oklar simpleks yönteminin orijinden en iyi köşeye kadar izlediği yolu gösterir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Varsayılan ayar:** Dantzig kuralı iki pivotta (0; 0) → (0; 7) → (4; 5) yolunu izler ve 320 TL'de durur. Gölge fiyatlar Brezilya 0, Etiyopya 10, kavurma 20 TL'dir; elle yaptığımız tablonun son satırıyla aynıdır.
- **Kuralı Bland yap:** yöntem önce $x_1$'i sokar ve (8; 0) → (7; 2) → (4; 5) yolunu izler; aynı köşeye üç pivotta varır. Kural yolu değiştirir, sonucu değiştirmez.
- **Kavurma saatini 10'a çıkar:** plan (6; 4), kâr 340 TL olur ve 9 saattekinden 20 TL fazladır, tam gölge fiyat kadar. Bu noktada üç kaynak da tükenir ve köşe dejeneredir; 12 saate çıkınca kâr artmaz, çünkü artık Brezilya çekirdeği yetmez.
- **Kavurma saatini 7'ye indir:** plan (0; 7)'ye kayar. İkinci pivot dejeneredir: $x_1$ tabana sıfır değeriyle girer ve nokta yerinden oynamaz (ok çizilmez), pivot sayısı yine 2'dir.
- **Klasik'in kârını önce 20'ye, sonra 45'e, sonra 85'e çıkar:** 20'de eş-kâr doğrusu Etiyopya sınırına paralel olur ve (0; 7) ile (4; 5) eşit kârlıdır (çözücü birini seçer); 45'te en iyi köşe (7; 2)'ye, 85'te (8; 0)'a atlar. Duyarlılık analizindeki [20, 40] aralığının dışına çıkıldığında köşenin değiştiğini görürsün.
- **Brezilya stokunu 12'ye indir:** bu kaynak artık bağlayıcı olur, plan (3,33; 5,33)'e ve gölge fiyatlar 6,67 / 16,67 / 0'a değişir. Kesirli plan, bölünebilirlik varsayımının sonucudur.

**Kısaca:** en iyi köşe kâr katsayılarının eğimine ve stokların şekline bağlıdır; pivot kuralı yolu değiştirir ama varılan köşeyi değiştirmez, dejenere köşelerde yöntem yerinde sayan pivotlar yapar.

## Python ile

Kod beş adımdan oluşuyor. İlk adımda simpleks yöntemini tablo biçiminde uygulayan kısa bir fonksiyon kahve problemini çözüyor ve aynı fonksiyon Klee-Minty küplerinde pivot sayısını sayıyor. İkinci adımda aynı problem OR-Tools GLOP ile çözülüyor; dual değerler, kaynak kullanımı ve indirgenmiş maliyetler okunuyor, kavurma saati değiştirilerek gölge fiyatın geçerlilik aralığı kontrol ediliyor. Üçüncü adım çok dönemli bir üretim-stok planı, dördüncü adım mutlak sapma regresyonunun doğrusal program olarak çözümü, beşinci adım ise çözücülerin olursuz ve sınırsız problemleri nasıl bildirdiği.

```python
import numpy as np, pandas as pd
from ortools.linear_solver import pywraplp

# 1) Simpleks yöntemini elle (tablo biçiminde) uygulayan kısa bir fonksiyon: max c'x, Ax <= b, x >= 0, b >= 0
def simpleks(A, b, c, yaz=True):
    m, n = A.shape
    T = np.zeros((m + 1, n + m + 1)); T[:m, :n] = A; T[:m, n:n+m] = np.eye(m); T[:m, -1] = b; T[m, :n] = -c
    taban = list(range(n, n + m)); adim = 0
    while (T[m, :-1] < -1e-9).any():
        g = int(np.argmin(T[m, :-1]))                                   # Dantzig kuralı: en negatif
        oran = [T[i, -1] / T[i, g] if T[i, g] > 1e-9 else np.inf for i in range(m)]
        c_ = int(np.argmin(oran)); adim += 1
        T[c_] /= T[c_, g]
        for i in range(m + 1):
            if i != c_: T[i] -= T[i, g] * T[c_]
        taban[c_] = g
        x = np.zeros(n + m); x[taban] = T[:m, -1]
        if yaz: print(f"adım {adim}: giren x{g+1}, çıkan satır {c_+1}, köşe {x[:n].round(3)}, z = {T[m, -1]:.1f}")
    return T[m, n:n+m], adim                                            # gölge fiyatlar, pivot sayısı

A = np.array([[2, 1], [1, 2], [1, 1]], float); b = np.array([16, 14, 9.]); c = np.array([30, 40.])
print("gölge fiyatlar (tablonun son satırı):", simpleks(A, b, c)[0])

# Klee-Minty küpü: Dantzig kuralı 2^n - 1 köşenin hepsini dolaşır
for n in [3, 4, 5, 6]:
    K = np.array([[2.0**(i - j + 1) if j < i else (1.0 if j == i else 0.0) for j in range(n)] for i in range(n)])
    adim = simpleks(K, 5.0**np.arange(1, n + 1), 2.0**np.arange(n - 1, -1, -1), yaz=False)[1]
    print(f"Klee-Minty n={n}: {adim} pivot (2^n - 1 = {2**n - 1})")

# 2) Aynı kahve problemi OR-Tools GLOP ile: dual değerler, indirgenmiş maliyetler, boşluklar
def kahve(saat=9.0):
    s = pywraplp.Solver.CreateSolver("GLOP")
    x1, x2 = s.NumVar(0, s.infinity(), "klasik"), s.NumVar(0, s.infinity(), "espresso")
    k = [s.Add(2*x1 + x2 <= 16, "Brezilya"), s.Add(x1 + 2*x2 <= 14, "Etiyopya"), s.Add(x1 + x2 <= saat, "kavurma")]
    s.Maximize(30*x1 + 40*x2); s.Solve()
    return s, (x1, x2), k
s, (x1, x2), k = kahve()
print(pd.DataFrame({"dual (gölge fiyat)": [q.dual_value() for q in k],
                    "kullanılan": [2*x1.solution_value() + x2.solution_value(), x1.solution_value() + 2*x2.solution_value(),
                                   x1.solution_value() + x2.solution_value()], "sağ taraf": [16, 14, 9]},
                   index=[q.name() for q in k]))
print("plan:", round(x1.solution_value(), 6), round(x2.solution_value(), 6), "kâr:", s.Objective().Value(),
      "indirgenmiş maliyetler:", round(x1.reduced_cost(), 6), round(x2.reduced_cost(), 6))
for saat in [7, 8, 9, 10, 11]:
    s, (x1, x2), k = kahve(saat)
    print(f"kavurma saati {saat:2d}: plan ({x1.solution_value():.0f}, {x2.solution_value():.0f})  kâr {s.Objective().Value():.0f}  saatin gölge fiyatı {k[2].dual_value():.2f}")

# 3) Çok dönemli üretim planı: dondurma üreticisi, normal mesai + fazla mesai + stok
talep = [300, 500, 900, 600]; kap_normal, kap_fazla = 500, 200
s = pywraplp.Solver.CreateSolver("GLOP"); T = range(4)
N = [s.NumVar(0, kap_normal, f"N{t}") for t in T]       # normal mesai üretimi
F = [s.NumVar(0, kap_fazla, f"F{t}") for t in T]        # fazla mesai üretimi
S = [s.NumVar(0, s.infinity(), f"S{t}") for t in T]     # dönem sonu stok
for t in T:
    onceki = S[t-1] if t > 0 else 0
    s.Add(onceki + N[t] + F[t] - talep[t] == S[t])        # stok dengesi
s.Minimize(sum(10*N[t] + 15*F[t] + 2*S[t] for t in T))
s.Solve()
print(pd.DataFrame({"talep": talep, "normal": [v.solution_value() for v in N],
                    "fazla mesai": [v.solution_value() for v in F], "stok": [v.solution_value() for v in S]},
                   index=["Haz", "Tem", "Ağu", "Eyl"]))
print("toplam maliyet:", s.Objective().Value())

# 4) Mutlak sapma regresyonu (LAD) doğrusal programdır: aykırı değere dayanıklı
xv = np.array([1, 2, 3, 4, 5, 6, 7, 8.]); yv = np.array([2.1, 3.9, 6.2, 7.8, 10.1, 12.0, 13.8, 40.0])  # son nokta aykırı
s = pywraplp.Solver.CreateSolver("GLOP")
b0, b1 = s.NumVar(-100, 100, "b0"), s.NumVar(-100, 100, "b1")
e = [s.NumVar(0, s.infinity(), f"e{i}") for i in range(len(xv))]
for i in range(len(xv)):
    s.Add(e[i] >= yv[i] - (b0 + b1*xv[i])); s.Add(e[i] >= (b0 + b1*xv[i]) - yv[i])
s.Minimize(sum(e)); s.Solve()
ekk = np.polyfit(xv, yv, 1)
print(f"LAD (GLOP): eğim {b1.solution_value():.3f}, sabit {b0.solution_value():.3f}   en küçük kareler: eğim {ekk[0]:.3f}, sabit {ekk[1]:.3f}")

# 5) Olursuz ve sınırsız problemleri çözücü nasıl bildirir?
ad = {0: "OPTIMAL", 2: "INFEASIBLE", 3: "UNBOUNDED"}
def dene(cozucu_adi, tur, on_isleme=True):
    s = pywraplp.Solver.CreateSolver(cozucu_adi)
    if not on_isleme: s.SetSolverSpecificParametersAsString("use_preprocessing: false")
    x, y = s.NumVar(0, s.infinity(), "x"), s.NumVar(0, s.infinity(), "y")
    s.Add(x - y <= 2)
    if tur == "olursuz": s.Add(x + y <= 3); s.Add(x + y >= 5)
    s.Maximize(x + y)
    return ad.get(s.Solve(), "diğer")
print("olursuz problem, GLOP:", dene("GLOP", "olursuz"))
print("sınırsız problem, GLOP:", dene("GLOP", "sınırsız"), "| ön işleme kapalı GLOP:",
      dene("GLOP", "sınırsız", False), "| CLP:", dene("CLP", "sınırsız"))
```

Çıktı:

```
adım 1: giren x2, çıkan satır 2, köşe [0. 7.], z = 280.0
adım 2: giren x1, çıkan satır 3, köşe [4. 5.], z = 320.0
gölge fiyatlar (tablonun son satırı): [ 0. 10. 20.]
Klee-Minty n=3: 7 pivot (2^n - 1 = 7)
Klee-Minty n=4: 15 pivot (2^n - 1 = 15)
Klee-Minty n=5: 31 pivot (2^n - 1 = 31)
Klee-Minty n=6: 63 pivot (2^n - 1 = 63)
          dual (gölge fiyat)  kullanılan  sağ taraf
Brezilya                -0.0        13.0         16
Etiyopya                10.0        14.0         14
kavurma                 20.0         9.0          9
plan: 4.0 5.0 kâr: 320.0 indirgenmiş maliyetler: 0.0 0.0
kavurma saati  7: plan (0, 7)  kâr 280  saatin gölge fiyatı 40.00
kavurma saati  8: plan (2, 6)  kâr 300  saatin gölge fiyatı 20.00
kavurma saati  9: plan (4, 5)  kâr 320  saatin gölge fiyatı 20.00
kavurma saati 10: plan (6, 4)  kâr 340  saatin gölge fiyatı 20.00
kavurma saati 11: plan (6, 4)  kâr 340  saatin gölge fiyatı -0.00
     talep  normal  fazla mesai   stok
Haz    300   500.0          0.0  200.0
Tem    500   500.0          0.0  200.0
Ağu    900   500.0        200.0    0.0
Eyl    600   500.0        100.0    0.0
toplam maliyet: 25300.0
LAD (GLOP): eğim 1.980, sabit 0.120   en küçük kareler: eğim 3.982, sabit -5.932
olursuz problem, GLOP: INFEASIBLE
sınırsız problem, GLOP: INFEASIBLE | ön işleme kapalı GLOP: UNBOUNDED | CLP: UNBOUNDED
```

Sonuçları okuyalım. Elle yazdığımız simpleks fonksiyonu tablodaki iki adımı aynen izler ve gölge fiyatları tablonun son satırından 0, 10, 20 olarak okur. Klee-Minty küplerinde pivot sayısı her boyutta ikiye katlanır: 7, 15, 31, 63. Bu küçük deney, simpleksin en kötü durumunun neden üstel sayıldığını gösterir.

GLOP aynı planı ve aynı dual değerleri verir; Brezilya çekirdeğinin 13 kg'ı kullanılmış ve fiyatı sıfırdır. Kavurma saatini değiştirdiğimiz tablo, duyarlılık analizindeki 7-10 saat aralığını doğrular: 8, 9 ve 10 saatte her saat kârı 20 TL artırır, 11 saatte fiyat sıfıra düşer. 7 saatte GLOP gölge fiyatı 40 olarak raporlar; bu, dejenere köşede fiyat aralığının ([20, 40]) sol ucudur. 10 saatte de köşe dejeneredir ve GLOP bu kez 20'yi seçmiştir.

Dondurma planı, doğrusal programlamanın zamanı nasıl modellediğini gösterir. Haziranda talep yalnızca 300 iken normal mesai sonuna kadar (500) kullanılır ve fazlası stoğa konur. Haziranda üretilip ağustosa kadar bekleyen bir kilonun maliyeti $10 + 2 + 2 = 14$ TL'dir; ağustosta fazla mesaiyle üretmek 15 TL olduğu için stoklamak daha ucuzdur. Toplam maliyet $10 \cdot 2000 + 15 \cdot 300 + 2 \cdot 400 = 25\,300$ TL'dir. Böyle bir planı elle bulmak zordur, çünkü her ayın kararı sonraki ayları etkiler; doğrusal program bütün ayları aynı anda dengeler.

Mutlak sapma regresyonunda son gözlem (8; 40) bariz bir aykırı değerdir. En küçük kareler eğimi 3,98'e çeker; LAD ise eğimi 1,98'de tutar ve geri kalan noktaların gerçek eğilimini (aykırı değer çıkarılınca en küçük kareler eğimi 1,97'dir) korur. LAD çözümü 1. ve 6. noktalardan tam olarak geçer: iki parametreli bir modelde en iyi çözüm bir köşededir ve köşede iki artık sıfırdır. Temel teoremin regresyondaki yansıması budur.

Son satır pratik bir tuzağı gösterir. Sınırsız bir problemde GLOP, ön işleme açıkken "INFEASIBLE" der; ön işleme kapatılınca ya da CLP çözücüsüyle doğru durum olan "UNBOUNDED" görülür. Ön işleme adımı problemi küçültürken "asıl ya da dual olursuz" ayrımını yapamayabilir. Bir çözücü beklenmedik biçimde olursuz derse, değişkenlere büyük ama sonlu sınırlar koyup yeniden çözmek nedenini hemen gösterir.

**Kısaca:** kod, elle simpleksin GLOP ile aynı sonucu verdiğini, gölge fiyatın yalnızca belirli bir aralıkta geçerli olduğunu, doğrusal programın çok dönemli kararları birlikte dengelediğini, L1 regresyonun bir doğrusal program olduğunu ve çözücü durum kodlarının dikkatle okunması gerektiğini gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

**Çözüm kesirli çıkıyor ama kesirli üretim anlamsız.** Bölünebilirlik varsayımı tutmuyor. Değerler büyükse (binlerce birim) yuvarlamak çoğunlukla yeterlidir; küçükse ya da değişkenler evet-hayır kararıysa [tam sayılı programlama](#integer-programming) kullan. Yuvarlanmış çözümün olurlu kaldığını mutlaka kontrol et.

**Çözücü "infeasible" diyor ama problem olurlu olmalı.** Çoğunlukla bir birim hatası, ters yazılmış bir eşitsizlik ya da eşitlik olması gerekmeyen bir eşitlik vardır. Her kısıta negatif olmayan bir gevşeklik değişkeni ekleyip gevşekliklerin toplamını en küçük yap; hangi kısıtların gevşediği çatışmayı gösterir. GLOP'ta sınırsız problemlerin de bu kodla dönebileceğini unutma; değişkenlere sonlu sınırlar koyarak ayır.

**Çözüm "unbounded" (sınırsız).** Gerçek dünyada sınırsız kâr olmaz; bir kapasite, talep ya da bütçe kısıtı unutulmuştur. Çözücünün verdiği sınırsız yönü (hangi değişkenlerin sonsuza gittiğini) incele ve eksik kısıtı ekle.

**Model doğru ama sonuç uç bir köşede ve gerçekçi değil.** Doğrusal model, en kârlı faaliyete her kaynağı yığmayı sever (bir ürüne hiç yer bırakmamak gibi). Bu bir hata değil doğrusal amacın doğasıdır. Gerçekte var olan kısıtları ekle (en az üretim, pazar payı, çeşitlilik) ya da azalan getiriyi parçalı doğrusal bir amaçla modelle.

**Gölge fiyatla yapılan tahmin tutmuyor.** Değişiklik, tabanın geçerli olduğu aralığın dışına çıkmıştır ya da köşe dejeneredir. Çözücünün sağladığı aralık bilgisini kullan (OR-Tools'ta yoksa sağ tarafı birkaç değerle tarayarak bul) ve büyük değişikliklerde problemi yeniden çöz.

**Büyük modelde çözüm yavaş ya da sayısal uyarı veriyor.** Katsayılar çok farklı ölçeklerde (milyon ve binde bir) olabilir. Birimleri yeniden ölçekle, gereksiz büyük "büyük M" sabitlerinden kaçın, iç nokta yöntemini dene ve modeli kurarken seyrek yapıyı koru (her kısıtta yalnızca gerçekten ilgili değişkenler yer alsın).

**Kısaca:** kesirli çözümde tam sayı modeline geç, olursuz ve sınırsız durumlarda gevşeklik değişkenleri ve sonlu sınırlarla nedeni bul, uç çözümlerde eksik iş kurallarını ekle, gölge fiyatları yalnızca geçerlilik aralığında kullan ve ölçeklemeye dikkat et.

## Kendini sına

<details><summary>1. Bir fırın iki ürün yapıyor: simit (kg başına 1 saat fırın, 2 kg un, kâr 20 TL) ve poğaça (2 saat fırın, 1 kg un, kâr 30 TL). Günde 10 saat fırın ve 14 kg un var. Modeli kur ve köşeleri karşılaştırarak çöz.</summary>

$\max 20x_1 + 30x_2$; $x_1 + 2x_2 \le 10$, $2x_1 + x_2 \le 14$, $x \ge 0$. Köşeler (0; 0), (7; 0), (6; 2), (0; 5) ve kârları 0, 140, 180, 150'dir. En iyi plan 6 kg simit ve 2 kg poğaça, 180 TL'dir. (6; 2) iki kısıtın kesişimidir: $x_1 + 2x_2 = 10$ ve $2x_1 + x_2 = 14$'ten $x_1 = 6$, $x_2 = 2$.
</details>

<details><summary>2. Aynı fırın probleminin dualini yaz ve gölge fiyatları bul. Toplam fiyatın 180 TL olduğunu kontrol et.</summary>

$\min 10y_1 + 14y_2$; $y_1 + 2y_2 \ge 20$, $2y_1 + y_2 \ge 30$, $y \ge 0$. İki ürün de üretildiği için iki dual kısıt eşitlikle sağlanır: $y_1 + 2y_2 = 20$ ve $2y_1 + y_2 = 30$'dan $y_1 = 40/3 \approx 13{,}33$ (fırın saati), $y_2 = 10/3 \approx 3{,}33$ (un) bulunur. $10 \cdot 13{,}33 + 14 \cdot 3{,}33 = 133{,}3 + 46{,}7 = 180$.
</details>

<details><summary>3. Simpleks tablosunda giren sütunda hiçbir pozitif katsayı yoksa ne olur?</summary>

Oran testi uygulanamaz, çünkü giren değişken artarken hiçbir temel değişken azalmaz; değişken sonsuza kadar artırılabilir ve kâr sınırsız büyür. Problem sınırsızdır ve tablodaki sütun, kârın sonsuza gittiği yönü verir.
</details>

<details><summary>4. Kahve örneğinde Brezilya çekirdeğinin gölge fiyatı neden sıfırdır? Stok 16'dan 10'a inerse fiyat yine sıfır mı kalır?</summary>

En iyi planda Brezilya çekirdeğinden 13 kg kullanılır ve 3 kg artar; tamamlayıcı gevşeklik gereği artan bir kaynağın fiyatı sıfırdır. Stok 13'ün altına inerse bu kısıt bağlayıcı olur, taban değişir ve fiyat pozitifleşir (simülasyonda stok 12'de Brezilya'nın fiyatı 6,67'dir).
</details>

<details><summary>5. Dejenere bir köşe nedir ve simpleks yöntemine ne yapar?</summary>

Dejenere köşede bir ya da daha fazla temel değişken sıfırdır; düzlemde bu, köşeden gerekenden fazla kısıt doğrusunun geçmesi demektir. Simpleks bu köşede oran testinde sıfır bulabilir ve taban değişirken nokta yerinde kalır. Kötü durumda aynı tabanlar arasında döngü oluşabilir; Bland kuralı bunu önler. Ayrıca dejenere köşede gölge fiyat tek değildir.
</details>

<details><summary>6. LAD regresyonunu doğrusal program olarak yazarken neden her gözlem için iki kısıt gerekir? En iyi çözümde iki kısıttan hangisi aktiftir?</summary>

$e_i \ge |y_i - \hat{y}_i|$ koşulu tek bir doğrusal kısıtla yazılamaz; $e_i \ge y_i - \hat{y}_i$ ve $e_i \ge \hat{y}_i - y_i$ birlikte bu koşula denktir. $e_i$ toplamı en küçük yapılırken her gözlemde artığın işaretine uyan kısıt aktiftir ve $e_i$ tam olarak mutlak artığa eşit olur.
</details>

<details><summary>7. Simpleks yönteminin en kötü durumda üstel sayıda adım attığı biliniyorsa neden hâlâ bu kadar yaygın?</summary>

En kötü durumlar (Klee-Minty gibi) özel olarak kurulmuş problemlerdir; gerçek problemlerde pivot sayısı genellikle kısıt sayısının küçük bir katıdır. Spielman ve Teng'in pürüzsüzleştirilmiş analizi, küçük rastgele bozulmalar altında beklenen adım sayısının polinom olduğunu gösterir. Ayrıca simpleks köşe çözümleri, kesin dual değerleri ve hızlı yeniden başlatma (bir kısıt eklenince önceki tabandan devam etme) sağlar; bu özellikler tam sayılı programlamada vazgeçilmezdir.
</details>

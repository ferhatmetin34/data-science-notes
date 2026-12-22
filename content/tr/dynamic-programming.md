## Bu konu neden var?

Birçok karar tek seferde verilmez; bir dizi halinde verilir ve bugünkü karar yarın karşılaşacağımız durumu değiştirir. Bir eczane bugün ne kadar ilaç sipariş ederse yarın o kadar stokla başlar; bir yolcu hangi şehirde konaklarsa ertesi gün oradan yola çıkar. **Dynamic programming (DP)**, böyle bir problemi iç içe geçmiş küçük alt problemlere ayırıp her alt problemi bir kez çözerek ve sonucunu saklayarak çözen bir yöntemdir. Richard Bellman 1950'lerde RAND Corporation'da çok aşamalı karar süreçlerini incelerken yöntemi bu adla tanıttı; "programlama" kelimesi burada da bilgisayar programı değil, planlama demektir.

Dynamic programming yöneylem araştırmasının ve makine öğrenmesinin birçok köşesinde karşımıza çıkar: stok ve üretim planlaması, kaynak dağıtımı, en kısa yol algoritmaları ([Bellman-Ford](#shortest-path)), gezgin satıcı problemi için Held-Karp algoritması ([ağ optimizasyonu](#network-opt)), [gizli Markov modellerinde](#hmm) Viterbi ve ileri-geri algoritmaları, dizi hizalama ve metin benzerliği (düzenleme uzaklığı), zaman serilerinde dinamik zaman bükme (DTW) ve [pekiştirmeli öğrenmenin](#rl) temelindeki Bellman denklemi. Bu sayfa yöntemin iki koşulunu ve Bellman denklemini kurar, deterministik ve stokastik örnekleri elle çözer, sonsuz ufuklu problemlerde değer ve politika iterasyonunun neden yakınsadığını gösterir ve yöntemin sınırını, yani **boyut laneti**ni tartışır.

**Kısaca:** dynamic programming, ardışık kararlardan oluşan bir problemi alt problemlere ayırıp her birini bir kez çözerek ve saklayarak çözer; en kısa yoldan stok yönetimine, Viterbi'den pekiştirmeli öğrenmeye kadar geniş bir alanın ortak iskeletidir.

## İki koşul: en iyi alt yapı ve örtüşen alt problemler

Dynamic programming'in işe yaraması için problemin iki özelliği olmalıdır.

**En iyi alt yapı (optimal substructure)**, bir problemin en iyi çözümünün, alt problemlerinin en iyi çözümlerinden kurulabilmesidir. Bellman bunu **en iyilik ilkesi** olarak şöyle ifade etti: en iyi bir politika, ilk karar ne olursa olsun, bu kararın yol açtığı durumdan itibaren kalan kararlar için de en iyi bir politikadır. İstanbul'dan Antalya'ya en kısa yol Afyon'dan geçiyorsa, bu yolun Afyon'dan Antalya'ya olan kısmı da Afyon'dan Antalya'ya en kısa yol olmak zorundadır; aksi hâlde o kısmı daha kısa olanla değiştirip bütün yolu kısaltabilirdik. Her problemde bu özellik yoktur: en uzun basit yol probleminde (aynı düğümden iki kez geçmeyen en uzun yol) bir alt yolun en iyi hâli, bütün yolun başka kısımlarıyla çakışabilir ve ilke bozulur.

**Örtüşen alt problemler (overlapping subproblems)**, özyinelemeli bir çözümün aynı alt problemlerle tekrar tekrar karşılaşmasıdır. En basit örnek Fibonacci sayılarıdır: $F(n) = F(n-1) + F(n-2)$ tanımını doğrudan özyinelemeyle hesaplarsak $F(30)$ için fonksiyon 2 692 537 kez çağrılır, çünkü $F(28)$ iki kez, $F(27)$ üç kez, $F(26)$ beş kez hesaplanır ve çağrı sayısı üstel büyür. Her sonucu ilk hesaplandığında saklarsak yalnızca 31 farklı alt problem vardır ve 31 çağrı yeter. Alt problemler örtüşmüyorsa (birleştirerek sıralamada olduğu gibi her alt problem bir kez çıkıyorsa) saklamanın bir faydası yoktur; bu durumda yöntemin adı "böl ve fethet"tir.

Saklamanın iki biçimi vardır. **Yukarıdan aşağı (memoization)** biçimde özyinelemeli tanım aynen yazılır ve her sonuç bir tabloda (Python'da `functools.lru_cache`) saklanır; yalnızca gerçekten ihtiyaç duyulan alt problemler çözülür. **Aşağıdan yukarı (tabulation)** biçimde alt problemler en küçükten başlanarak bir tabloya sırayla doldurulur; özyineleme derinliği sorunu yoktur ve bellek kullanımı genellikle daha kolay azaltılır.

**Kısaca:** dynamic programming için en iyi çözümün alt problemlerin en iyi çözümlerinden kurulabilmesi ve alt problemlerin tekrar tekrar karşımıza çıkması gerekir; sonuçlar ya özyinelemede saklanır ya da tablo küçükten büyüğe doldurulur.

## Bellman denklemi

Dynamic programming'in matematiksel kalbi **Bellman denklemidir**. Problemi aşamalara ($t = 1, \dots, T$), her aşamadaki **duruma** ($s$) ve o durumda verilebilecek **kararlara** ($a$) ayırırız. Bir kararın anlık maliyeti $c_t(s, a)$, sonraki durum da $s' = f_t(s, a)$ olsun. **Değer fonksiyonu** $V_t(s)$, $t$ aşamasında $s$ durumundan başlayıp sona kadar en iyi kararlar verildiğinde ödenecek toplam maliyettir:

$$V_t(s) = \min_{a}\Big[\, c_t(s, a) + V_{t+1}\big(f_t(s, a)\big) \Big], \qquad V_{T+1}(s) = 0$$

**Terimler:**
- $s$: durum; geleceğe dair karar için bilmemiz gereken her şeyin özeti (stok miktarı, bulunduğumuz şehir, kalan kapasite).
- $a$: o durumda seçilebilecek karar.
- $c_t(s, a)$: bu kararın bugünkü maliyeti.
- $f_t(s, a)$: kararın götürdüğü yeni durum.
- $V_{t+1}$: bir sonraki aşamanın değer fonksiyonu; bugünkü kararın geleceğe etkisini özetler.

Denklemin anlamı şudur: bugün en iyi karar, bugünkü maliyet ile yarından itibaren en iyi davranıldığında ödenecek maliyetin toplamını en küçük yapan karardır. Değer fonksiyonları son aşamadan geriye doğru hesaplanır (**geriye doğru özyineleme**); her durumun en iyi kararı ayrıca kaydedilir ve bu kayıtların bütünü **politika** adını alır. Durumun "geleceğe dair bilmemiz gereken her şeyi" özetlemesi **Markov özelliğidir**: geçmişin geri kalanı karar için gereksizdir. Durumu doğru tanımlamak dynamic programming'in en yaratıcı adımıdır.

Sonraki durum rastgeleyse (yarının talebi belli değilse) denklem bir beklenen değer içerir:

$$V_t(s) = \min_{a}\Big[\, c_t(s, a) + \mathbb{E}\big[V_{t+1}(S')\,\big|\, s, a\big] \Big]$$

- $S'$: kararın ardından gelecek, henüz belli olmayan durum (ör. yarınki stok); $\mathbb{E}[\cdot \mid s, a]$: bugünkü durum $s$ ve karar $a$ bilindiğinde, olası bütün yarınlar üzerinden ortalama.

Bu, **stokastik dynamic programmingdır** ve problem bir **Markov karar sürecidir (Markov decision process, MDP)**. Önemli bir fark vardır: deterministik problemde bir karar dizisi (bir yol) bulmak yeterlidir; stokastik problemde ise her olası durum için ne yapılacağını söyleyen bir politika gerekir, çünkü hangi duruma düşeceğimizi önceden bilmeyiz.

**Kısaca:** Bellman denklemi, bugünün en iyi kararını bugünkü maliyet ile yarının değer fonksiyonunun toplamını en küçük yaparak tanımlar; değerler sondan başa hesaplanır, stokastik problemde yarının değerinin beklentisi alınır ve sonuç bir durum-karar politikasıdır.

## Çözümlü örnek: aşamalı bir yolculuk

Bir yolcu A şehrinden J şehrine dört günde gidecek; her gece bir şehirde konaklayacak. Her gün gidebileceği şehirler ve aradaki yolculuğun maliyeti (yakıt ve otoyol, yüz TL) şöyle:

| Gün | Yollar ve maliyetler |
|---|---|
| 1 | A→B 3, A→C 4, A→D 6 |
| 2 | B→E 8, B→F 6, B→G 8; C→E 7, C→F 4, C→G 8; D→E 2, D→F 8, D→G 2 |
| 3 | E→H 6, E→I 2; F→H 6, F→I 4; G→H 3, G→I 5 |
| 4 | H→J 3, I→J 2 |

Her gün o an en ucuz yolu seçen açgözlü bir yolcu A→B (3), B→F (6), F→I (4), I→J (2) gider ve 15 öder. Dynamic programming sondan başlar. $f(n)$, $n$ şehrinden J'ye en düşük maliyet olsun; $f(J) = 0$.

- 4\. gün: $f(H) = 3$, $f(I) = 2$.
- 3\. gün: $f(E) = \min(6 + 3,\; 2 + 2) = 4$ (I üzerinden); $f(F) = \min(6 + 3,\; 4 + 2) = 6$ (I); $f(G) = \min(3 + 3,\; 5 + 2) = 6$ (H).
- 2\. gün: $f(B) = \min(8 + 4,\; 6 + 6,\; 8 + 6) = 12$ (E); $f(C) = \min(7 + 4,\; 4 + 6,\; 8 + 6) = 10$ (F); $f(D) = \min(2 + 4,\; 8 + 6,\; 2 + 6) = 6$ (E).
- 1\. gün: $f(A) = \min(3 + 12,\; 4 + 10,\; 6 + 6) = 12$ (D).

En iyi yolculuk A→D→E→I→J'dir ve 12'ye mal olur. İlk gün en pahalı seçenek olan D'ye gitmek, sonraki günlerin ucuz yollarının kapısını açar; açgözlü yolcu bunu göremez. Hesaplama da verimlidir: 18 olası yolun hepsini toplamak yerine her şehir için bir kez küçük bir en küçük değer alındı. $N$ aşamalı ve her aşamada $k$ şehirli bir ağda olası yol sayısı $k^{N}$ iken dynamic programming yaklaşık $N k^2$ işlem yapar.

**Kısaca:** geriye doğru özyineleme her şehrin hedefe en düşük maliyetini bir kez hesaplar; bu örnekte açgözlü yolculuk 15'e, dynamic programming 12'ye mal olur, çünkü ilk günün pahalı kararı sonraki günleri ucuzlatır.

## Knapsack ve sözde polinom zaman

[Integer programming sayfasındaki](#integer-programming) dron örneğini hatırlayalım: 8 paketten, toplam ağırlığı 50 birimi aşmayacak biçimde değeri en büyük olanları seçmek. Durum "ilk $i$ paket ve kalan kapasite $w$" olarak tanımlanırsa Bellman denklemi şöyle olur:

$$T(i, w) = \max\Big\{\, T(i-1, w),\;\; T(i-1, w - a_i) + d_i \Big\} \quad (a_i \le w \text{ ise})$$

**Terimler:**
- $T(i, w)$: ilk $i$ paketle, $w$ kapasiteyle elde edilebilecek en büyük değer.
- $a_i, d_i$: $i$. paketin ağırlığı ve değeri.
- İlk seçenek $i$. paketi almamak, ikincisi almaktır; almak kapasiteyi $a_i$ azaltır ve değeri $d_i$ artırır.

Tablo $9 \times 51$ boyutludur ve sağ alt köşesi 95'i verir; kod bu değeri ve seçilen paketleri bulur. CP-SAT'ın orada bulduğu paket kümesi farklıdır (0, 2, 3, 4 ve 7) ama değeri aynıdır: problemin birden fazla en iyi çözümü vardır.

Bu algoritmanın çalışma süresi $O(nW)$'dir. Knapsack NP-zor olduğu hâlde bu sonuç neden çelişki değildir? Çünkü $W$ girdinin **boyutu** değil, **değeridir**: $W$'yi yazmak için yalnızca $\log_2 W$ bit gerekir ve $O(nW)$, bit sayısına göre üsteldir. Bu tür algoritmalara **sözde polinom (pseudo-polynomial)** denir. Kapasite 50 yerine 50 milyar olsaydı tablo kullanılamazdı; o zaman [branch and bound](#integer-programming) daha uygun olurdu.

**Kısaca:** knapsack, durumu kalan kapasite olarak tanımlayan bir tabloyla $O(nW)$ sürede çözülür; bu süre kapasitenin büyüklüğüne bağlı olduğu için sözde polinomdur ve NP-zorlukla çelişmez.

## Düzenleme uzaklığı: dizilerde dynamic programming

**Düzenleme uzaklığı (Levenshtein uzaklığı)**, bir metni diğerine çevirmek için gereken en az harf ekleme, silme ve değiştirme sayısıdır. Yazım düzeltme, kayıt eşleştirme (müşteri adlarının farklı yazımlarını birleştirmek) ve biyolojide dizi hizalama bu ölçüye dayanır. $D(i, j)$, $a$ metninin ilk $i$ harfini $b$ metninin ilk $j$ harfine çevirmenin en düşük maliyeti olsun:

$$D(i, j) = \min\Big\{ D(i-1, j) + 1,\;\; D(i, j-1) + 1,\;\; D(i-1, j-1) + [a_i \ne b_j] \Big\}$$

**Terimler:**
- $D(i-1, j) + 1$: $a$'nın $i$. harfini silmek.
- $D(i, j-1) + 1$: $b$'nin $j$. harfini eklemek.
- $D(i-1, j-1) + [a_i \ne b_j]$: harfler aynıysa bedelsiz geçmek, farklıysa birini ötekiyle değiştirmek ($[\cdot]$, koşul doğruysa 1, değilse 0).
- Başlangıç: $D(i, 0) = i$, $D(0, j) = j$ (boş metne çevirmek ya da boş metinden kurmak).

"kitap" ile "katip" için tablo kodun çıktısında görülür ve sağ alt köşe 2'dir: ikinci harf i→a, dördüncü harf a→i değiştirilir. Aynı mantık [zaman serilerinde](#ts-ml) iki seriyi zaman ekseninde esneterek karşılaştıran **dinamik zaman bükmenin (DTW)** ve [gizli Markov modellerinde](#hmm) en olası gizli durum dizisini bulan **Viterbi algoritmasının** da temelidir; Viterbi'de "en düşük maliyet" yerine "en yüksek log olasılık" alınır.

**Kısaca:** iki dizi arasındaki düzenleme uzaklığı, öneklerin uzaklıklarından oluşan bir tabloyla bulunur; DTW ve Viterbi aynı tablo mantığını farklı maliyetlerle kullanır.

## Stokastik dynamic programming: stok yönetimi

Bir eczane her sabah bir ilacın stoğuna bakıp sipariş veriyor; sipariş hemen geliyor. Günlük talep rastgele: 0, 1 ya da 2 kutu, olasılıkları 0,3, 0,4 ve 0,3. Sipariş vermenin sabit maliyeti 3, kutu başına maliyeti 2'dir. Akşam elde kalan her kutu için 1 (stok tutma), karşılanamayan her talep için 6 (kayıp satış) ödenir. Depo en fazla 2 kutu alır. İki günlük bir plan arıyoruz.

Önce siparişten sonraki stok düzeyi $y$ için bir günün beklenen stok ve kayıp maliyetini hesaplayalım: $L(y) = \mathbb{E}[\,1 \cdot (y - D)^+ + 6 \cdot (D - y)^+\,]$. $L(0) = 6(0{,}4 \cdot 1 + 0{,}3 \cdot 2) = 6{,}0$; $L(1) = 1 \cdot 0{,}3 + 6 \cdot 0{,}3 = 2{,}1$; $L(2) = 1 \cdot (0{,}3 \cdot 2 + 0{,}4 \cdot 1) = 1{,}0$.

**Son gün (2. gün).** Yarını düşünmeye gerek yoktur. Stok 0 iken üç seçenek vardır: sipariş vermemek $L(0) = 6{,}0$; 1 kutuya tamamlamak $3 + 2 + 2{,}1 = 7{,}1$; 2 kutuya tamamlamak $3 + 4 + 1{,}0 = 8{,}0$. En iyisi sipariş vermemektir: $V_2(0) = 6{,}0$. Aynı hesapla $V_2(1) = 2{,}1$ (sipariş yok) ve $V_2(2) = 1{,}0$ bulunur. Son günde sabit maliyet, bir kutuluk kaybın beklentisinden pahalıdır.

**1. gün.** Artık bugünkü kararın yarına etkisi de hesaba girer. 2 kutuya tamamlarsak bugünkü maliyet $3 + 4 + 1{,}0 = 8$'dir ve yarının stoğu talebe göre 2, 1 ya da 0 olur; yarının beklenen maliyeti $0{,}3 \cdot V_2(2) + 0{,}4 \cdot V_2(1) + 0{,}3 \cdot V_2(0) = 0{,}3 + 0{,}84 + 1{,}8 = 2{,}94$'tür. Toplam 10,94'tür. Sipariş vermezsek bugün 6 öderiz ve yarın kesinlikle 0 stokla başlarız: $6 + 6 = 12$. 1 kutuya tamamlamak ise 11,93 tutar. En iyisi 2 kutuya tamamlamaktır: $V_1(0) = 10{,}94$. Son günde stok sıfırken sipariş vermemek en iyiydi; iki günlük ufukta ise sipariş vermek en iyidir, çünkü sabit maliyet iki güne yayılır. Gelecek hesaba katılınca karar değişir.

Ufuk uzun ve maliyetler iskontolu olduğunda bu yapının sonucu ünlü bir teoremdir: sabit sipariş maliyeti olan ve maliyetleri belirli konvekslik koşullarını sağlayan stok problemlerinde en iyi politika bir **(s, S) politikasıdır** (Scarf, 1960). Stok $s$ ya da altına düşünce $S$'ye tamamla, yoksa sipariş verme. Aşağıdaki simülasyon ve kod bu yapıyı ortalama talebi 5 olan bir örnekte $(s, S) = (3, 15)$ olarak bulur.

**Kısaca:** stokastik dynamic programming'de yarının değerinin beklentisi bugünkü karara eklenir; iki günlük örnekte son gün sipariş vermemek, ilk gün ise 2 kutuya tamamlamak en iyidir ve uzun ufukta en iyi politika (s, S) biçimini alır.

## Sonsuz ufuk: değer iterasyonu ve politika iterasyonu

Ufuk sonsuzsa (eczane her gün açık), gelecekteki maliyetler bir **iskonto katsayısı** $\gamma \in (0, 1)$ ile ağırlıklandırılır ve değer fonksiyonu artık aşamaya bağlı değildir:

$$V(s) = \min_{a}\Big[\, c(s, a) + \gamma \sum_{s'} P(s' \mid s, a)\, V(s') \Big]$$

**Terimler:**
- $\gamma$: yarının bir lirasının bugünkü değeri; $1/(1-\gamma)$ "etkin ufuk" olarak yorumlanır ($\gamma = 0{,}9$ yaklaşık 10 gün demektir).
- $P(s' \mid s, a)$: $s$ durumunda $a$ kararı verildiğinde yarın $s'$ durumuna geçme olasılığı.
- Denklem artık $V$ için bir sabit nokta denklemidir: sağ taraftaki işlemi $\mathcal{T}$ ile gösterirsek $V = \mathcal{T}V$.

**Değer iterasyonu**, herhangi bir $V_0$'dan başlayıp $V_{k+1} = \mathcal{T} V_k$ işlemini tekrarlar. Neden yakınsadığını gösteren bir satırlık bir hesap vardır. İki değer fonksiyonu $V$ ve $W$ için her durumda

$$\big|(\mathcal{T}V)(s) - (\mathcal{T}W)(s)\big| \le \gamma \max_{a} \sum_{s'} P(s' \mid s, a)\, \big|V(s') - W(s')\big| \le \gamma\, \lVert V - W \rVert_\infty$$

olur, çünkü iki fonksiyonun en küçük değerleri arasındaki fark, aynı karar için değerler arasındaki en büyük farkı aşamaz ve olasılıklar toplamı 1'dir. Yani $\mathcal{T}$ en büyük norm altında oranı $\gamma$ olan bir **büzülmedir (contraction)**. Banach sabit nokta teoremine göre tek bir sabit noktası vardır ve iterasyon ona her adımda en az $\gamma$ oranında yaklaşır: $\lVert V_k - V^* \rVert_\infty \le \gamma^k \lVert V_0 - V^* \rVert_\infty$. $\gamma = 0{,}9$ ile hatayı milyonda bire indirmek için yaklaşık 130 adım gerekir; $\gamma = 0{,}99$'da bu sayı yaklaşık 1400'e çıkar.

**Politika iterasyonu** farklı çalışır: bir politikayla başlar, o politikanın değerini doğrusal bir denklem sisteminden tam olarak hesaplar (**politika değerlendirme**: $V^\pi = c^\pi + \gamma P^\pi V^\pi$, yani $V^\pi = (I - \gamma P^\pi)^{-1} c^\pi$), sonra her durumda bu değere göre en iyi kararı seçer (**politika iyileştirme**). Her adımda politika iyileşir ya da aynı kalır; sonlu sayıda politika olduğu için sonlu adımda biter. Pratikte çok az adımda (stok örneğinde 5) yakınsar, ama her adımda bir doğrusal sistem çözmek gerekir. Değer iterasyonu ucuz ama çok adımlı, politika iterasyonu pahalı ama az adımlıdır.

Bu iki algoritma [pekiştirmeli öğrenmenin](#rl) atasıdır. Pekiştirmeli öğrenmede $P$ ve $c$ bilinmez; ajan bunları deneyimden örneklerle öğrenir (Q-öğrenme, değer iterasyonunun örnekleme ile yapılan sürümüdür). Dynamic programming'in bir linear programming biçimi de vardır: $V$, her durum-karar çifti için $V(s) \le c(s, a) + \gamma \sum_{s'} P(s' \mid s, a) V(s')$ kısıtları altında $\sum_s V(s)$ en büyüklenerek bulunur; bu, [linear programming](#linear-programming) ile MDP'ler arasındaki köprüdür.

**Kısaca:** sonsuz ufuklu Bellman operatörü γ oranında bir büzülmedir; değer iterasyonu bu yüzden tek bir sabit noktaya γᵏ hızında yakınsar, politika iterasyonu ise politikayı değerlendirip iyileştirerek çok az adımda biter ve bu iki yöntem pekiştirmeli öğrenmenin temelidir.

## Boyut laneti ve yaklaşık dynamic programming

Bellman, yöntemin sınırını da kendisi adlandırdı: **boyut laneti (curse of dimensionality)**. Durum birden fazla değişkenden oluşuyorsa durum sayısı çarpımsal büyür. 10 ilacın her biri için 0-20 kutu stok tutan bir eczanede durum sayısı $21^{10} \approx 1{,}7 \times 10^{13}$'tür; bu tabloyu saklamak bile mümkün değildir. Karar ve rastgelelik de çok boyutluysa her adımdaki en küçükleme ve beklenti de üstel büyür.

Bu durumda **yaklaşık dynamic programming** kullanılır: değer fonksiyonu bir tablo yerine birkaç parametreli bir fonksiyonla (doğrusal temel fonksiyonlar, karar ağaçları ya da sinir ağları) temsil edilir, beklentiler örneklemle tahmin edilir ve kararlar yalnızca ziyaret edilen durumlarda iyileştirilir. Derin pekiştirmeli öğrenme bu yaklaşımın en bilinen örneğidir. Bir diğer yol yapıdan yararlanmaktır: stok probleminde (s, S) yapısının bilinmesi, aramayı iki parametreye indirir.

**Kısaca:** durum birden çok değişkenden oluştuğunda durum sayısı üstel büyür; bu boyut lanetinden yaklaşık değer fonksiyonları, örnekleme ve problemin yapısını kullanmak yoluyla kaçınılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Maliyet mi ödül mü? | Yöneylem araştırması kitapları çoğunlukla maliyeti en küçükler ve $\min$ yazar; pekiştirmeli öğrenme kitapları ödülü en büyükler ve $\max$ yazar | İkisi aynı teoridir; işaretleri değiştirerek birinden ötekine geçilir, formülleri karıştırmadan önce hangisinin kullanıldığına bak |
| Aşama numaralandırması | Bazı kaynaklar geriye doğru "kalan aşama sayısı" ile ($V_n$, $n$ gün kaldı), bazıları ileriye doğru takvimle ($V_t$) numaralandırır | Sınır koşulunun ($V = 0$) hangi uçta olduğuna bakarak okumayı düzelt |
| Memoization ile tabulation | Algoritma kitapları (Cormen ve arkadaşları) ikisini eşdeğer DP biçimleri olarak sunar; bazı kaynaklar yalnızca tabloyu "gerçek" DP sayar | İkisi de aynı alt problemleri saklar; özyineleme derinliği ve gereksiz alt problemler açısından probleme göre seç |
| Politika iterasyonunun adım sayısı | Giriş kaynakları politika iterasyonunun "birkaç adımda" bittiğini söyler; teorik çalışmalar en kötü durumda adım sayısının büyük olabileceğini (ama sabit γ için güçlü polinom olduğunu) gösterir | Pratikte az adım beklenir; büyük durum uzaylarında her adımın doğrusal sistem maliyetini de hesaba kat |
| (s, S) politikasının varsayımları | Uygulama kitapları (s, S)'yi genel bir kural gibi sunar; Scarf'ın teoremi doğrusal sipariş maliyeti, sabit maliyet ve K-konveks beklenen maliyet gibi koşullar ister | Kapasite sınırı, kayıp satış ya da tedarik süresi olan problemlerde yapının bozulabileceğini unutma; politikayı DP ile doğrula |

**Kısaca:** kaynaklar maliyet ile ödül, aşama numaralandırması, memoization ile tablo arasındaki ayrım, politika iterasyonunun hızı ve (s, S) politikasının varsayımlarında farklı dil kullanır; aynı teorinin farklı yazımları olduğunu bilmek ve varsayımları kontrol etmek gerekir.

## Simülasyon: stok yönetiminde değer iterasyonu

Simülasyonda eczanenin sonsuz ufuklu stok problemi değer iterasyonuyla çözülüyor. Ortalama talebi, sabit sipariş maliyetini, stok tutma ve kayıp satış maliyetlerini, iskonto katsayısını ve iterasyon sayısını değiştirebilirsin. Üst grafik her sabah stok düzeyinde en iyi kararı, alt grafik yakınsamayı gösterir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Varsayılan ayar (ortalama talep 5, K = 20, h = 1, p = 12, γ = 0,9):** politika (s, S) = (3, 15)'tir: stok 3 ya da altındaysa 15'e tamamla, yoksa sipariş verme. Stok 0'dan başlayan beklenen toplam maliyet yaklaşık 270'tir. Python koduyla aynı sonuç çıkar.
- **K'yi 0 yap:** politika (7, 8) olur; sabit maliyet yokken her gün küçük siparişlerle 8'e tamamlamak en iyisidir. **K'yi 60 yap:** politika (2, 20) olur; siparişler seyrek ama büyüktür.
- **Kayıp satış maliyetini 30'a çıkar (K = 20):** politika (5, 16) olur; talebi karşılayamamak pahalılaştıkça hem yeniden sipariş noktası hem hedef stok yükselir.
- **İskonto katsayısını 0,5'e indir:** politika (2, 9) olur; etkin ufuk 2 güne düşer ve gelecekteki kayıplar daha az önemsendiği için daha az stok tutulur. Yakınsama birkaç adımda tamamlanır.
- **İskonto katsayısını 0,99'a çıkar ve 80 adımda bırak:** son adımdaki değişim hâlâ 11 civarındadır; değer fonksiyonu henüz oturmamıştır. Etkin ufuk 100 gün olunca değer iterasyonu çok yavaşlar; burada politika iterasyonu çok daha az adımda biter.
- **γ = 0,9 iken adım sayısını 3'e, sonra 10'a indir:** 3 adımda hedef stok 14, 10 adımda 15 bulunur ve değer fonksiyonu hâlâ değişmektedir; politika değer fonksiyonundan önce oturabilir.

**Kısaca:** sabit sipariş maliyeti politikayı iki eşikli (s, S) yapısına sokar, kayıp maliyeti ve iskonto katsayısı eşikleri yükseltir; değer iterasyonu γᵏ hızında yakınsar ve γ 1'e yaklaştıkça yavaşlar.

## Python ile

Kod beş adımdan oluşuyor. İlk adımda Fibonacci'nin saf ve bellekli özyinelemesindeki çağrı sayıları karşılaştırılıyor. İkinci adımda aşamalı yolculuk geriye doğru özyinelemeyle çözülüp açgözlü yolla karşılaştırılıyor. Üçüncü adımda dron paketleri knapsack tablosuyla seçiliyor, dördüncü adımda "kitap" ile "katip" arasındaki düzenleme uzaklığı tablosu kuruluyor. Beşinci adımda eczanenin sonsuz ufuklu stok problemi hem değer iterasyonu hem politika iterasyonuyla çözülüp adım sayıları karşılaştırılıyor.

```python
import numpy as np, pandas as pd
from functools import lru_cache
from scipy.stats import poisson

# 1) Örtüşen alt problemler: Fibonacci'de çağrı sayısı
sayac = {"saf": 0, "bellekli": 0}
def fib_saf(n):
    sayac["saf"] += 1
    return n if n < 2 else fib_saf(n - 1) + fib_saf(n - 2)
@lru_cache(None)
def fib_bellek(n):
    sayac["bellekli"] += 1
    return n if n < 2 else fib_bellek(n - 1) + fib_bellek(n - 2)
print("fib(30) =", fib_saf(30), fib_bellek(30), "| çağrı sayısı:", sayac)

# 2) Aşamalı yol: geriye doğru özyineleme f(n) = min_m [c(n, m) + f(m)]
E = {"A": {"B": 3, "C": 4, "D": 6}, "B": {"E": 8, "F": 6, "G": 8}, "C": {"E": 7, "F": 4, "G": 8},
     "D": {"E": 2, "F": 8, "G": 2}, "E": {"H": 6, "I": 2}, "F": {"H": 6, "I": 4}, "G": {"H": 3, "I": 5},
     "H": {"J": 3}, "I": {"J": 2}}
f, sonraki = {"J": 0}, {}
for n in ["H", "I", "E", "F", "G", "B", "C", "D", "A"]:
    m = min(E[n], key=lambda k: E[n][k] + f[k]); f[n], sonraki[n] = E[n][m] + f[m], m
yol = ["A"]
while yol[-1] != "J": yol.append(sonraki[yol[-1]])
acg = ["A"]
while acg[-1] != "J": acg.append(min(E[acg[-1]], key=E[acg[-1]].get))
print("f değerleri:", f, "| en iyi yol:", "".join(yol), f["A"],
      "| açgözlü yol:", "".join(acg), sum(E[a][b] for a, b in zip(acg, acg[1:])))

# 3) 0/1 sırt çantası: tablo T[i][w] = ilk i paketle w kapasitede en büyük değer
agirlik = [12, 7, 11, 8, 9, 15, 6, 10]; deger = [24, 13, 23, 15, 16, 28, 9, 17]; W = 50
T = np.zeros((len(agirlik) + 1, W + 1), int)
for i in range(1, len(agirlik) + 1):
    for w in range(W + 1):
        T[i, w] = T[i - 1, w]
        if agirlik[i - 1] <= w: T[i, w] = max(T[i, w], T[i - 1, w - agirlik[i - 1]] + deger[i - 1])
secilen, w = [], W
for i in range(len(agirlik), 0, -1):
    if T[i, w] != T[i - 1, w]: secilen.append(i - 1); w -= agirlik[i - 1]
print("sırt çantası değeri:", T[-1, W], "| seçilen paketler:", sorted(secilen), "| tablo boyutu:", T.shape)

# 4) Düzenleme (Levenshtein) uzaklığı
def duzenleme(a, b):
    D = np.zeros((len(a) + 1, len(b) + 1), int); D[:, 0] = range(len(a) + 1); D[0, :] = range(len(b) + 1)
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + (a[i - 1] != b[j - 1]))
    return D
print(pd.DataFrame(duzenleme("kitap", "katip"), index=list("-kitap"), columns=list("-katip")))

# 5) Stok yönetimi: sonsuz ufuklu MDP, değer iterasyonu ve politika iterasyonu
def model(mu=5, K=20, h=1, p=12, c=2, SM=20, DM=35):
    pd_ = poisson.pmf(np.arange(DM + 1), mu); pd_[-1] += 1 - pd_.sum()
    y, d = np.arange(SM + 1), np.arange(DM + 1)
    Lc = (pd_ * (h*np.maximum(y[:, None] - d, 0) + p*np.maximum(d - y[:, None], 0))).sum(1)
    P = np.zeros((SM + 1, SM + 1))                       # y düzeyinden ertesi sabahın stoğuna geçiş
    for yy in range(SM + 1):
        for dd in range(DM + 1): P[yy, max(yy - dd, 0)] += pd_[dd]
    an = (c*y[None, :] - c*y[:, None] + K*(y[None, :] > y[:, None]) + Lc[None, :])   # an[s, y]: bugünün maliyeti
    an[y[None, :] < y[:, None]] = np.inf
    return an, P
an, P = model(); g = 0.9
V, k = np.zeros(21), 0
while True:
    Q = an + g*(P @ V)[None, :]; V2 = Q.min(1); k += 1
    if np.abs(V2 - V).max() < 1e-8: V = V2; break
    V = V2
pol_vi = Q.argmin(1)
pol, k2 = np.arange(21), 0                               # politika iterasyonu: hiç sipariş vermemekle başla
while True:
    k2 += 1
    Ppi, cpi = P[pol], an[np.arange(21), pol]
    Vpi = np.linalg.solve(np.eye(21) - g*Ppi, cpi)        # politikayı değerlendir
    yeni = (an + g*(P @ Vpi)[None, :]).argmin(1)          # politikayı iyileştir
    if (yeni == pol).all(): break
    pol = yeni
s_nok = max(s for s in range(21) if pol_vi[s] > s)
print(f"(s, S) = ({s_nok}, {pol_vi[0]}) | V(0) = {V[0]:.2f} | değer iterasyonu {k} adım, politika iterasyonu {k2} adım,",
      "aynı politika:", (pol == pol_vi).all())
```

Çıktı:

```
fib(30) = 832040 832040 | çağrı sayısı: {'saf': 2692537, 'bellekli': 31}
f değerleri: {'J': 0, 'H': 3, 'I': 2, 'E': 4, 'F': 6, 'G': 6, 'B': 12, 'C': 10, 'D': 6, 'A': 12} | en iyi yol: ADEIJ 12 | açgözlü yol: ABFIJ 15
sırt çantası değeri: 95 | seçilen paketler: [1, 2, 3, 4, 5] | tablo boyutu: (9, 51)
   -  k  a  t  i  p
-  0  1  2  3  4  5
k  1  0  1  2  3  4
i  2  1  1  2  2  3
t  3  2  2  1  2  3
a  4  3  2  2  2  3
p  5  4  3  3  3  2
(s, S) = (3, 15) | V(0) = 270.17 | değer iterasyonu 207 adım, politika iterasyonu 5 adım, aynı politika: True
```

Sonuçları okuyalım. Saf özyineleme $F(30)$ için fonksiyonu 2 692 537 kez çağırır, bellekli sürüm 31 kez; ikisi de 832 040 sonucunu verir. Aradaki fark örtüşen alt problemlerin bedelidir ve $n$ ile üstel büyür.

Yolculuk tablosu elle yaptığımız geriye doğru hesapla aynıdır: $f(A) = 12$, en iyi yol A→D→E→I→J; açgözlü yol A→B→F→I→J ise 15'e mal olur.

Knapsack tablosu 95 değerini verir ve 1, 2, 3, 4, 5 numaralı paketleri seçer (ağırlıklar $7 + 11 + 8 + 9 + 15 = 50$). CP-SAT'ın integer programming sayfasında bulduğu küme farklıydı ama değeri yine 95'ti; iki yöntem aynı en iyi değere ulaşır, en iyi çözümün tek olmadığını da gösterir.

Düzenleme uzaklığı tablosunun sağ alt köşesi 2'dir. Tabloyu köşegen boyunca okuyunca hangi işlemin yapıldığı görülür: "k" ve "t" eşleşmesinde değer artmaz, "i/a" ve "a/i" eşleşmelerinde birer artar.

Stok probleminde değer iterasyonu $10^{-8}$ hassasiyete 207 adımda ulaşır ve politika iterasyonu 5 adımda biter; ikisi aynı (s, S) = (3, 15) politikasını bulur ve stok 0'dan başlayan beklenen toplam iskontolu maliyet 270,17'dir. 207 adım, $0{,}9^{k}$'nın başlangıçtaki farkı $10^{-8}$'in altına indirmesi için gereken sayıya uyar.

**Kısaca:** kod, saklamanın çağrı sayısını milyonlardan otuz bire indirdiğini, geriye doğru özyinelemenin açgözlü yoldan iyi bir yolu bulduğunu, knapsack tablosunun integer programmingyla aynı değeri verdiğini ve değer iterasyonu ile politika iterasyonunun aynı (s, S) politikasına çok farklı adım sayılarıyla ulaştığını gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

**Özyinelemeli çözüm çok yavaş.** Alt problemler saklanmıyordur. Fonksiyona bir önbellek ekle (`functools.lru_cache`) ya da tabloyu aşağıdan yukarı doldur. Önbellek anahtarı olarak kullanılan parametrelerin değiştirilemez (tuple, sayı) olduğundan emin ol.

**"RecursionError: maximum recursion depth exceeded".** Yukarıdan aşağı çözüm derin bir özyineleme üretiyor. Tabloyu aşağıdan yukarı doldurmaya geç; geçici bir çözüm olarak `sys.setrecursionlimit` artırılabilir ama bellek taşmasına yol açabilir.

**Bellek yetmiyor.** Tablo çok büyük. Çoğu zaman yalnızca bir önceki satıra ihtiyaç vardır (knapsack'te $T(i, \cdot)$ yalnızca $T(i-1, \cdot)$'ye bağlıdır); iki satırla, hatta tek satırla (kapasiteyi geriye doğru dolaşarak) çalış. Çözümün kendisi de gerekiyorsa yalnızca kararları saklamak ya da Hirschberg gibi böl ve fethet tekniklerini kullanmak gerekir.

**Durum tanımı Markov değil, sonuç yanlış çıkıyor.** Karar için gereken bir bilgi durumda yoktur (örneğin siparişin gelme süresi bir gün olduğu hâlde yalnızca eldeki stok durum olarak alınmıştır). Durumu, geleceği etkileyen her şeyi içerecek biçimde genişlet (eldeki stok ve yoldaki siparişler); bu durum sayısını artırır, o yüzden yalnızca gerekeni ekle.

**Durum sayısı patlıyor (boyut laneti).** Çok boyutlu durumlarda tabloyla çözüm mümkün değildir. Değer fonksiyonunu parametrik bir fonksiyonla yaklaşık temsil et, beklentileri örneklemle tahmin et, problemin yapısını kullan ((s, S) gibi bilinen politika biçimleri) ya da problemi daha küçük, ayrışan alt problemlere böl.

**Değer iterasyonu çok yavaş yakınsıyor.** İskonto katsayısı 1'e yakındır. Politika iterasyonu ya da değiştirilmiş politika iterasyonu (politikayı tam değil birkaç adımla değerlendirmek) kullan, iyi bir başlangıç değer fonksiyonuyla başla ve durma ölçütünü $\varepsilon(1-\gamma)/(2\gamma)$ gibi politikanın kalitesini garanti eden bir eşikle seç.

**Kısaca:** yavaşlıkta saklamayı ekle, derin özyinelemede tabloya geç, bellek sorununda yalnızca gereken satırları tut, yanlış sonuçta durumun Markov olup olmadığını kontrol et, boyut lanetinde yaklaşık yöntemlere geç ve yavaş yakınsamada politika iterasyonunu kullan.

## Kendini sına

<details><summary>1. Bir fonksiyonu yalnızca saklama ekleyerek hızlandırabilmek için problemin hangi özelliği olmalıdır? Birleştirerek sıralama neden dynamic programming sayılmaz?</summary>

Alt problemlerin örtüşmesi gerekir: aynı alt problem birden çok kez çözülmeli ki saklamak işe yarasın. Birleştirerek sıralamada her alt dizi bir kez sıralanır, aynı alt problem tekrar çıkmaz; bu yüzden saklamanın faydası yoktur ve yöntem "böl ve fethet" olarak adlandırılır.
</details>

<details><summary>2. Yolculuk örneğinde E→I maliyeti 2'den 7'ye çıkarsa en iyi yol ve maliyeti ne olur?</summary>

$f(E) = \min(6 + 3,\; 7 + 2) = 9$ olur. $f(B) = \min(8 + 9,\; 6 + 6,\; 8 + 6) = 12$, $f(C) = \min(7 + 9,\; 4 + 6,\; 8 + 6) = 10$, $f(D) = \min(2 + 9,\; 8 + 6,\; 2 + 6) = 8$ (G üzerinden). $f(A) = \min(3 + 12,\; 4 + 10,\; 6 + 8) = 14$; A→C→F→I→J ve A→D→G→H→J ikisi de 14'tür.
</details>

<details><summary>3. Kapasitesi 10⁹ olan bir knapsack problemine neden tablo yöntemi uygulanamaz? Bu NP-zorlukla nasıl ilişkilidir?</summary>

Tablo $n \times (W+1)$ hücre ister; $W = 10^9$ olunca milyarlarca hücre gerekir. $O(nW)$ süresi $W$'nin değerine bağlıdır, ama girdi $W$'yi yalnızca yaklaşık 30 bitle yazar; süre girdi boyutuna göre üsteldir. Bu yüzden algoritma sözde polinomdur ve knapsack'in NP-zor olmasıyla çelişmez.
</details>

<details><summary>4. "kalem" ile "kelam" arasındaki düzenleme uzaklığı nedir?</summary>

İkinci harf a→e ve dördüncü harf e→a değiştirilir; diğer harfler aynıdır. Uzaklık 2'dir (daha az işlemle yapılamaz, çünkü iki konumda harfler farklıdır ve uzunluk aynıdır).
</details>

<details><summary>5. İki günlük stok örneğinde son günde stok sıfırken sipariş vermemek en iyiyken, ilk günde neden 2 kutuya tamamlamak en iyidir?</summary>

Son günde siparişin sabit maliyeti (3) ve birim maliyeti, bir günlük beklenen kayıptan daha pahalıdır. İlk günde ise 2 kutuluk sipariş hem bugünün kaybını azaltır hem de yarına stok bırakır; yarının beklenen maliyeti 6'dan 2,94'e iner. Sabit maliyet iki güne yayıldığı için sipariş kârlı hâle gelir.
</details>

<details><summary>6. γ = 0,95 ile başlangıç hatası 1000 olan bir değer iterasyonu, hatayı 0,01'in altına en geç kaç adımda indirir?</summary>

$1000 \cdot 0{,}95^k < 0{,}01$, yani $0{,}95^k < 10^{-5}$ gerekir: $k > \ln(10^{-5}) / \ln(0{,}95) \approx 11{,}51 / 0{,}0513 \approx 224{,}5$. En geç 225 adımda garanti edilir.
</details>

<details><summary>7. Politika iterasyonu neden sonlu adımda biter?</summary>

Her iyileştirme adımı politikanın değerini hiçbir durumda kötüleştirmez ve politika değişiyorsa en az bir durumda kesin olarak iyileştirir; aynı politikaya geri dönülemez. Durum ve karar sayısı sonlu olduğu için sonlu sayıda deterministik politika vardır, dolayısıyla yöntem sonlu adımda en iyi politikaya ulaşır.
</details>

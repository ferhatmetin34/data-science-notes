## Bu konu neden var?

**Küme doğrulama (cluster validation)**, bir kümeleme sonucunun ne kadar iyi olduğunu ve verideki gerçek yapıyı ne ölçüde yansıttığını sayısal ölçütlerle değerlendirme işidir. Gözetimli öğrenmede bir modelin başarısı test kümesindeki doğru cevaplarla ölçülür; kümelemede ise çoğu zaman doğru cevap yoktur. Bu yüzden kümelemenin değerlendirilmesi, verinin kendisinden hesaplanan ölçütlere dayanır.

Bu ölçütler üç gruba ayrılır. **İç ölçütler (internal criteria)** yalnızca veriye ve bulunan kümelere bakar: kümelerin ne kadar sıkı ve birbirinden ne kadar ayrık olduğunu ölçer. Silhouette, Calinski-Harabasz ve Davies-Bouldin bu gruptadır. **Dış ölçütler (external criteria)**, gerçek grupların bilindiği durumlarda (örneğin bir yöntemi etiketli bir veride denerken) bulunan kümelerin bu gruplarla ne kadar örtüştüğünü ölçer; ARI ve NMI bu gruptadır. **Kararlılık ölçütleri (stability)** ise verinin farklı alt örneklemlerinde aynı kümelerin bulunup bulunmadığına bakar.

En sık sorulan soru, kaç küme olduğudur. [K-Means](#kmeans) ve [GMM](#gmm) küme sayısını baştan ister; [hiyerarşik kümelemede](#hiyerarsik) dendrogramın nereden kesileceğine karar vermek gerekir. Bu sayfadaki ölçütler bu kararı veriye dayandırmanın yollarıdır. Hiçbiri tek başına kesin cevap vermez; farklı varsayımlara dayandıkları için birlikte kullanılmaları ve iş bilgisiyle birleştirilmeleri gerekir.

**Kısaca:** küme doğrulama, kümeleme sonucunu veriden (iç ölçütler), bilinen gruplardan (dış ölçütler) ya da tekrarlanabilirlikten (kararlılık) yola çıkarak değerlendirir; en önemli kullanımı küme sayısını seçmektir.

## Temel: toplam yayılım = küme içi + kümeler arası

İç ölçütlerin çoğu tek bir ayrışıma dayanır. Verinin toplam yayılımı, kümelerin kendi içindeki yayılım ile küme merkezlerinin genel ortalama etrafındaki yayılımının toplamına eşittir:

$$\underbrace{\sum_{i=1}^{n}\|x_i - \bar{x}\|^2}_{T} \;=\; \underbrace{\sum_{k=1}^{K}\sum_{x_i \in C_k}\|x_i - \mu_k\|^2}_{W} \;+\; \underbrace{\sum_{k=1}^{K} n_k\,\|\mu_k - \bar{x}\|^2}_{B}$$

**Terimler:**
- $T$: toplam kareler toplamı; verinin genel ortalama $\bar{x}$ etrafındaki yayılımı. Kümelemeden bağımsızdır.
- $W$: küme içi kareler toplamı; K-Means'in en küçük yapmaya çalıştığı $E$ ile aynıdır.
- $B$: kümeler arası kareler toplamı; küme merkezlerinin genel ortalamadan uzaklıkları, kümedeki nokta sayısıyla ağırlıklandırılmış.
- $n_k$, $\mu_k$: $k$. kümenin nokta sayısı ve merkezi.

**Neden doğru?** Her noktanın sapmasını iki parçaya ayıralım: $x_i - \bar{x} = (x_i - \mu_k) + (\mu_k - \bar{x})$. Karesini alınca $\|x_i - \mu_k\|^2 + \|\mu_k - \bar{x}\|^2 + 2(x_i - \mu_k)^{\top}(\mu_k - \bar{x})$ olur. Bir kümenin bütün noktaları üzerinden toplandığında son terim sıfırdır, çünkü $\mu_k$ kümenin ortalaması olduğu için $\sum_{x_i \in C_k}(x_i - \mu_k) = 0$'dır. Geriye kalan iki terim $W$ ve $B$'yi verir. Bu, [ANOVA'daki](#anova) gruplar içi ve gruplar arası varyans ayrışımının aynısıdır.

Bu ayrışımın iki önemli sonucu vardır. Birincisi, $T$ sabit olduğu için $W$'yu küçültmek $B$'yi büyütmekle aynı şeydir: K-Means hem kümeleri sıkılaştırır hem de birbirinden uzaklaştırır. İkincisi, küme sayısı arttıkça en iyi $W$ hiçbir zaman artmaz ve $k = n$ olduğunda sıfıra iner. Bu yüzden $W$'nun kendisi en iyi $k$'yı seçemez; her ölçüt $W$'nun düşüşünü bir şekilde karmaşıklıkla dengelemek zorundadır.

**El hesabı.** Altı kişinin günlük adım sayıları (bin adım): 2, 3, 4, 9, 10 ve 12. İki küme: A = {2, 3, 4}, B = {9, 10, 12}. Genel ortalama $\bar{x} = 40/6 = 6{,}67$, küme ortalamaları 3 ve 10,33.

- $T = (2-6{,}67)^2 + \dots + (12-6{,}67)^2 = 87{,}33$
- $W = (1 + 0 + 1) + (1{,}78 + 0{,}11 + 2{,}78) = 2 + 4{,}67 = 6{,}67$
- $B = 3 \times (3 - 6{,}67)^2 + 3 \times (10{,}33 - 6{,}67)^2 = 40{,}33 + 40{,}33 = 80{,}67$

$W + B = 6{,}67 + 80{,}67 = 87{,}33 = T$. Toplam yayılımın %92'si kümeler arasında, %8'i kümelerin içinde.

**Kısaca:** toplam yayılım küme içi ve kümeler arası yayılımın toplamıdır; biri azalınca diğeri artar ve küme sayısı arttıkça küme içi yayılım hep düşer. İç ölçütler bu iki parçayı farklı biçimlerde dengeler.

## Dirsek yöntemi

**Dirsek yöntemi (elbow method)**, farklı $k$ değerleri için küme içi kareler toplamını ($W$ ya da $E$) çizip eğrinin belirgin biçimde büküldüğü noktayı küme sayısı olarak seçme yöntemidir. Arkasındaki mantık şudur: gerçek grup sayısına kadar her yeni küme ayrı bir grubu ayırdığı için $W$ hızla düşer; gerçek sayıdan sonra yeni kümeler zaten sıkı olan grupları böler ve $W$ yavaş düşer. Eğrinin hızlı düşüşten yavaş düşüşe geçtiği yer dirsektir.

Dirseği gözle seçmek kişiden kişiye değişebilir. Bunu otomatikleştirmenin yaygın bir yolu **kneedle** yöntemidir (Satopää ve arkadaşları, 2011): $k$ ve $W$ değerleri 0–1 aralığına ölçeklenir, eğrinin ilk ve son noktası bir doğruyla birleştirilir ve bu doğruya en uzak $k$ dirsek olarak seçilir. Gruplar iç içe geçtiğinde eğri düzgün bir yaya dönüşür ve belirgin bir dirsek kalmaz; bu, yöntemin en büyük zayıflığıdır.

**Kısaca:** dirsek yöntemi $W$'nun hızlı düşüşten yavaş düşüşe geçtiği $k$'yı seçer; gruplar belirginken iyi çalışır, iç içe gruplarda dirsek kaybolur.

## Silhouette katsayısı

**Silhouette katsayısı**, her nokta için o noktanın kendi kümesine ne kadar iyi oturduğunu, kendi kümesindeki noktalara ortalama uzaklığı ile en yakın başka kümedeki noktalara ortalama uzaklığını karşılaştırarak ölçen bir değerdir (Rousseeuw, 1987).

$$s(i) = \frac{b(i)-a(i)}{\max\{a(i),b(i)\}}$$

**Terimler:**
- $a(i)$: $i$. noktanın kendi kümesindeki diğer noktalara ortalama uzaklığı; küçükse nokta kümesine sıkı bağlıdır.
- $b(i)$: $i$. noktanın en yakın **diğer** kümedeki noktalara ortalama uzaklığı. Bütün diğer kümeler için ortalama uzaklık hesaplanır ve en küçüğü alınır.
- $\max\{a(i),b(i)\}$: değeri $-1$ ile $1$ arasına getiren bölen.

| Silhouette | Yorum |
|---|---|
| 1'e yakın | Nokta kendi kümesine çok yakın, diğer kümelerden uzak: doğru kümede |
| 0 civarı | İki kümenin sınırında: $a(i) \approx b(i)$ |
| Negatif | Başka bir kümeye kendi kümesinden daha yakın: muhtemelen yanlış kümede |

Bütün noktaların ortalama silhouette değeri, kümelemenin genel kalitesini özetler. Küme sayısı seçilirken ortalama silhouette'i en büyük yapan $k$ tercih edilir.

**El hesabı.** Adım sayısı örneğinde 2 bin adımlık kişi için $a = (|2-3| + |2-4|)/2 = 1{,}5$ ve $b = (7 + 8 + 10)/3 = 8{,}33$'tür; $s = (8{,}33 - 1{,}5)/8{,}33 = 0{,}82$. 9 bin adımlık kişi için $a = (1 + 3)/2 = 2$, $b = (7 + 6 + 5)/3 = 6$ ve $s = (6 - 2)/6 = 0{,}67$'dir. Altı kişinin değerleri 0,82; 0,86; 0,76; 0,67; 0,79 ve 0,72; ortalaması 0,77'dir.

Aynı veriyi kötü bir biçimde, {2, 3} ve {4, 9, 10, 12} olarak bölelim. 4 bin adımlık kişi için $a = (5 + 6 + 8)/3 = 6{,}33$ ve $b = (2 + 1)/2 = 1{,}5$'tir; $s = (1{,}5 - 6{,}33)/6{,}33 = -0{,}76$. Negatif değer bu kişinin yanlış kümede olduğunu açıkça gösterir. Ortalama silhouette 0,77'den 0,43'e düşer.

Ders notlarındaki örnekte de aynı hesap yapılır: A = {1, 2, 3} ve B = {4, 5, 6} kümelerinde 1. kayıt için $a = (15{,}1 + 7{,}8)/2 = 11{,}45$, $b = (96{,}4 + 88{,}9 + 84{,}1)/3 = 89{,}8$ ve $s = (89{,}8 - 11{,}45)/89{,}8 = 0{,}872$'dir; kayıt kümesine iyi yerleşmiştir.

**Silhouette grafiği**, her noktanın $s(i)$ değerini yatay bir çubuk olarak çizen ve çubukları kümelere göre gruplayıp sıralayan grafiktir. Bir kümenin çubukları kısa, dengesiz ya da sıfırın soluna taşıyorsa o küme ya gereksizdir ya da başka bir kümeyle karışmıştır.

Silhouette'in iki sınırlaması vardır. Hesabı bütün nokta çiftleri arasındaki uzaklıkları gerektirdiği için $n^2$ ile büyür; büyük veride bir örneklem üzerinden hesaplanır (`sample_size`). Ayrıca yuvarlak ve dışbükey kümeleri ödüllendirir: hilal gibi uzun bir kümenin iki ucundaki noktalar birbirinden uzak olduğu için $a(i)$ büyür ve doğru bir kümeleme düşük puan alabilir.

**Kısaca:** silhouette, bir noktanın kendi kümesine ortalama uzaklığını en yakın başka kümeye ortalama uzaklığıyla karşılaştırır; 1'e yakın değerler iyi, negatif değerler yanlış atamayı gösterir. Ortalaması en büyük olan $k$ seçilir.

## Calinski-Harabasz indeksi

**Calinski-Harabasz indeksi** (varyans oranı ölçütü), kümeler arası yayılımın küme içi yayılıma oranını, her birinin serbestlik derecesine bölerek hesaplayan bir ölçüttür (Calinski ve Harabasz, 1974):

$$\text{CH}(K) = \frac{B / (K-1)}{W / (n-K)}$$

**Terimler:**
- $B$, $W$: yukarıdaki kümeler arası ve küme içi kareler toplamları.
- $K - 1$: kümeler arası yayılımın serbestlik derecesi; $K$ merkezin genel ortalama etrafındaki bağımsız sapma sayısı.
- $n - K$: küme içi yayılımın serbestlik derecesi; her kümede ortalama tahmin edildiği için $K$ serbestlik kaybedilir.

Bu oran, tek yönlü ANOVA'daki $F$ istatistiğiyle aynı biçimdedir. Bölme işlemleri $K$ büyüdükçe $W$'nun kendiliğinden düşmesini cezalandırır: yeni bir küme eklemek $W$'yu küçültür ama payda $n - K$ de küçülür ve pay $K - 1$'e bölünür. Değer ne kadar büyükse kümeler o kadar sıkı ve ayrıktır; en büyük CH'yi veren $K$ seçilir.

Adım sayısı örneğinde $\text{CH} = (80{,}67 / 1) / (6{,}67 / 4) = 80{,}67 / 1{,}67 = 48{,}4$'tür. Kötü bölünmede ({2, 3} ve {4, 9, 10, 12}) bu değer 5,9'a düşer.

CH hızlıdır (bütün çiftler yerine yalnızca merkezlere uzaklık gerekir) ve aşağıdaki deneylerde gruplar iç içe geçtiğinde bile en sağlam ölçüt çıkmıştır. Ancak o da $W$ ve $B$'ye, yani merkezlere uzaklığa dayandığı için yuvarlak kümeleri tercih eder.

**Kısaca:** Calinski-Harabasz, kümeler arası ve küme içi yayılımın serbestlik dereceleriyle düzeltilmiş oranıdır; ANOVA'nın $F$ istatistiğinin kümeleme karşılığıdır ve en büyük değeri veren $K$ seçilir.

## Davies-Bouldin indeksi

**Davies-Bouldin indeksi**, her küme için o kümeye en çok benzeyen diğer kümeyle olan benzerliğini hesaplayan ve bu en kötü benzerliklerin ortalamasını alan bir ölçüttür (Davies ve Bouldin, 1979). Küçük değer iyidir.

$$\text{DB} = \frac{1}{K}\sum_{k=1}^{K}\max_{j \neq k}\frac{S_k + S_j}{\|\mu_k - \mu_j\|}$$

**Terimler:**
- $S_k$: $k$. kümenin noktalarının merkezine ortalama uzaklığı; kümenin "yarıçapı".
- $\|\mu_k - \mu_j\|$: iki kümenin merkezleri arasındaki uzaklık.
- $\frac{S_k + S_j}{\|\mu_k - \mu_j\|}$: iki kümenin benzerliği. Kümeler genişse ya da merkezleri yakınsa büyür.
- $\max_{j \neq k}$: her küme için ona en çok karışan komşusu alınır; ölçüt en kötü durumu cezalandırır.

Adım sayısı örneğinde $S_A = (1 + 0 + 1)/3 = 0{,}67$, $S_B = (1{,}33 + 0{,}33 + 1{,}67)/3 = 1{,}11$ ve merkezler arası uzaklık $10{,}33 - 3 = 7{,}33$'tür. İki küme olduğu için her kümenin tek komşusu vardır ve $\text{DB} = (0{,}67 + 1{,}11)/7{,}33 = 0{,}24$ olur.

**Kısaca:** Davies-Bouldin, her kümenin en çok karıştığı komşusuyla benzerliğinin ortalamasıdır; küçük değer iyidir ve en küçük değeri veren $K$ seçilir.

## Gap istatistiği

**Gap istatistiği**, gerçek verideki küme içi yayılımı, hiçbir küme yapısı olmayan rastgele bir referans veride beklenen küme içi yayılımla karşılaştıran bir ölçüttür (Tibshirani, Walther ve Hastie, 2001). Fikir şudur: hiç küme olmayan veride bile $W_K$, $K$ arttıkça düşer. Gerçek bir küme yapısı varsa, $W_K$ gerçek veride rastgele veridekinden çok daha hızlı düşer; bu farkın ("gap") en belirgin olduğu yer küme sayısıdır.

$$\text{Gap}(K) = \mathbb{E}^{*}\big[\log W_K^{*}\big] - \log W_K$$

**Terimler:**
- $W_K$: gerçek veride $K$ kümeyle elde edilen küme içi kareler toplamı.
- $W_K^{*}$: aynı aralıkta düzgün (uniform) dağılmış, yani küme yapısı olmayan bir referans veride aynı hesap.
- $\mathbb{E}^{*}[\cdot]$: referans veriden çok sayıda örnek ($B$ tane) üretilip alınan ortalama.
- $\log$: $W$'nun ölçeğinden bağımsız, oransal bir karşılaştırma yapmak için kullanılır.

Seçim kuralı, $\text{Gap}(K) \ge \text{Gap}(K+1) - s_{K+1}$ koşulunu sağlayan en küçük $K$'dır. Burada $s_{K+1}$, referans örneklerinden hesaplanan standart sapmanın $\sqrt{1 + 1/B}$ ile çarpımıdır. Bu "bir standart hata" kuralı bilerek tutucudur: belirsizlik varsa daha az küme seçer. Gap istatistiğinin bir üstünlüğü, $K = 1$'i, yani "hiç küme yok" cevabını da değerlendirebilmesidir; silhouette, CH ve DB en az iki küme gerektirir.

**Kısaca:** gap istatistiği, $\log W_K$'nın gerçek veride, küme yapısı olmayan referans veriye göre ne kadar hızlı düştüğüne bakar; tutucu bir kuralla en küçük yeterli $K$'yı seçer ve "küme yok" ihtimalini de test eder.

## Olasılık modelleriyle seçim: BIC

Kümeleme bir olasılık modeliyle yapılıyorsa ([GMM](#gmm) gibi), küme sayısı modelin log-olabilirliğini karmaşıklıkla dengeleyen BIC ile seçilebilir: $\text{BIC} = -2\log\hat{L} + p\log n$. Bu yaklaşım iç ölçütlerden farklı olarak geometrik bir "sıkılık" tanımına değil, verinin modele ne kadar uyduğuna dayanır. Model varsayımları (normal dağılmış bileşenler) tuttuğunda güçlüdür; tutmadığında tek bir grubu birden fazla bileşenle ifade etmek için fazla küme seçebilir.

**Kısaca:** olasılık modeli kullanılıyorsa küme sayısı BIC ile seçilebilir; bu seçim modelin varsayımları kadar güvenilirdir.

## Dış ölçütler: gerçek gruplar bilindiğinde

Bir kümeleme yöntemini etiketli bir veride denerken bulunan kümeleri gerçek gruplarla karşılaştırmak gerekir. Küme numaraları keyfi olduğu için (bir yöntemin "1. kümesi" gerçekteki "3. grup" olabilir) doğruluk gibi doğrudan bir eşleştirme kullanılamaz. Dış ölçütler bu yüzden ya **nokta çiftlerine** ya da **bilgi teorisine** dayanır. İkisinin de çıkış noktası, her gerçek grup ile her küme arasındaki ortak nokta sayılarını gösteren **olasılık tablosudur (contingency table)**.

### Çift sayma: Rand, Jaccard ve ARI

Her nokta çifti dört durumdan birindedir: iki nokta hem gerçekte hem kümelemede aynı gruptadır ($a$), gerçekte aynı ama kümelemede farklı gruptadır ($b$), gerçekte farklı ama kümelemede aynı gruptadır ($c$) ya da ikisinde de farklıdır ($d$).

- **Rand indeksi**, iki bölünmenin anlaştığı çiftlerin oranıdır: $\text{RI} = (a + d)/(a + b + c + d)$.
- **Jaccard indeksi**, "ikisinde de farklı" çiftleri saymaz: $J = a/(a + b + c)$. 1 birebir uyumu gösterir.
- **Düzeltilmiş Rand indeksi (Adjusted Rand Index, ARI)**, Rand indeksinden rastgele bir kümelemenin beklenen değerini çıkarıp ölçeklenmiş halidir (Hubert ve Arabie, 1985):

$$\text{ARI} = \frac{\sum_{ij}\binom{n_{ij}}{2} - \Big[\sum_i \binom{a_i}{2}\sum_j \binom{b_j}{2}\Big] \big/ \binom{n}{2}}{\tfrac{1}{2}\Big[\sum_i \binom{a_i}{2} + \sum_j \binom{b_j}{2}\Big] - \Big[\sum_i \binom{a_i}{2}\sum_j \binom{b_j}{2}\Big] \big/ \binom{n}{2}}$$

**Terimler:**
- $n_{ij}$: hem $i$. gerçek grupta hem de $j$. kümede bulunan nokta sayısı (olasılık tablosunun bir hücresi).
- $a_i$, $b_j$: $i$. gerçek grubun ve $j$. kümenin büyüklüğü (satır ve sütun toplamları).
- $\binom{m}{2} = m(m-1)/2$: $m$ noktadan oluşturulabilecek çift sayısı.
- Paydaki ilk terim: iki bölünmede de aynı grupta olan çift sayısı ($a$).
- Köşeli parantezli terim: küme büyüklükleri korunarak etiketler rastgele dağıtılsaydı bu sayının beklenen değeri.
- Payda: ulaşılabilecek en büyük değerden beklenen değerin çıkarılmış hali.

ARI, rastgele bir kümelemede ortalama 0, birebir uyumda 1 değerini alır ve rastgele uyumdan kötü durumlarda negatif olabilir.

**El hesabı.** Altı kişinin gerçek grupları {1, 2, 3} ve {4, 5, 6}; bir yöntem onları {1, 2}, {3, 4, 5} ve {6} olarak kümelemiş. Toplam $\binom{6}{2} = 15$ çift var. Olasılık tablosunun hücreleri 2, 1, 2 ve 1'dir; hem gerçekte hem kümelemede aynı grupta olan çift sayısı $\binom{2}{2} + \binom{2}{2} = 2$'dir. Gerçek gruplar içindeki çift sayısı $3 + 3 = 6$, kümeler içindeki çift sayısı $1 + 3 + 0 = 4$'tür. Buradan $a = 2$, $b = 6 - 2 = 4$, $c = 4 - 2 = 2$ ve $d = 15 - 2 - 4 - 2 = 7$ bulunur.

- Rand indeksi: $(2 + 7)/15 = 0{,}60$
- Jaccard: $2/(2 + 4 + 2) = 0{,}25$
- ARI: beklenen değer $6 \times 4 / 15 = 1{,}6$; $\text{ARI} = (2 - 1{,}6)/(\tfrac{1}{2}(6 + 4) - 1{,}6) = 0{,}4/3{,}4 = 0{,}12$

Rand indeksi 0,60 ile iyi görünse de ARI 0,12'dir: bu kümeleme rastgele bir kümelemeden sadece biraz iyidir. Rand indeksinin yüksek çıkmasının nedeni, "ikisinde de farklı" çiftlerin ($d$) çok olmasıdır; küme sayısı arttıkça bu çiftler kendiliğinden çoğalır.

### Bilgi teorisi: NMI ve AMI

**Normalize karşılıklı bilgi (Normalized Mutual Information, NMI)**, gerçek grupları bilmenin kümeler hakkındaki belirsizliği ne kadar azalttığını ölçen [karşılıklı bilginin](#bilgi-teorisi), iki bölünmenin entropileriyle 0–1 aralığına ölçeklenmiş halidir:

$$\text{NMI}(Y, C) = \frac{I(Y; C)}{\tfrac{1}{2}\big[H(Y) + H(C)\big]}, \qquad I(Y;C) = \sum_{i,j} \frac{n_{ij}}{n}\log\frac{n\,n_{ij}}{a_i\,b_j}$$

**Terimler:**
- $Y$, $C$: gerçek gruplar ve bulunan kümeler.
- $H(Y)$, $H(C)$: iki bölünmenin entropisi; $H(Y) = -\sum_i \frac{a_i}{n}\log\frac{a_i}{n}$. Gruplar ne kadar çok ve dengeli ise entropi o kadar büyüktür.
- $I(Y;C)$: karşılıklı bilgi; iki bölünme bağımsızsa 0'dır.

Aynı örnekte $H(Y) = \log 2 = 0{,}693$, $H(C) = 1{,}011$ ve $I(Y;C) = 0{,}375$'tir (doğal logaritmayla); $\text{NMI} = 0{,}375 / 0{,}852 = 0{,}44$ olur.

NMI'nın da ARI'deki gibi bir şans düzeltmesi yoktur ve küme sayısı arttıkça rastgele kümelemelerde bile yükselir. **Düzeltilmiş karşılıklı bilgi (Adjusted Mutual Information, AMI)**, bu etkiyi ARI ile aynı mantıkla, beklenen karşılıklı bilgiyi çıkararak giderir (Vinh ve arkadaşları, 2010).

**Kısaca:** dış ölçütler bulunan kümeleri bilinen gruplarla olasılık tablosu üzerinden karşılaştırır. Rand indeksi ve NMI rastgele kümelemelerde bile sıfırdan büyük çıkar; bu yüzden şans düzeltmeli ARI ve AMI tercih edilmelidir.

## Kararlılık: aynı kümeler tekrar bulunuyor mu?

Bir küme yapısı gerçekse verinin farklı alt örneklemlerinde de bulunmalıdır. **Kararlılık analizi** bu fikre dayanır: veriden birçok bootstrap ya da alt örneklem çekilir, her birinde kümeleme yapılır ve ortak noktalardaki kümelemeler birbirleriyle ARI ile karşılaştırılır. Ortalama uyumun en yüksek olduğu $K$ tercih edilir. Bu yaklaşım, gerçek gruplar bilinmeden dış ölçütleri kullanmanın bir yoludur. Ancak kararlılık tek başına doğruluk demek değildir: kümeler yapay ama tutarlı biçimde de bulunabilir (örneğin tek bir büyük grubu her seferinde aynı yerden ikiye bölen bir K-Means).

**Kısaca:** gerçek bir küme yapısı alt örneklemlerde tekrar tekrar bulunur; farklı örneklemlerdeki kümelemelerin ARI ile uyumu, $K$ seçiminde ek bir kanıt sağlar.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| NMI'nın paydası | Paydada iki entropinin aritmetik ortalaması, geometrik ortalaması ya da büyük olanı kullanılabilir. scikit-learn 0.22'den beri aritmetik ortalamayı kullanır; daha eski sürümler ve bazı makaleler geometrik ortalamayı | Değerleri karşılaştırırken aynı normalizasyonu kullan (`average_method`) |
| Silhouette'in uzaklığı | Rousseeuw'un tanımı herhangi bir uzaklıkla çalışır; çoğu uygulama varsayılan olarak Öklid kullanır | Kümeleme hangi uzaklıkla yapıldıysa silhouette'i de onunla hesapla (`metric`) |
| Dirsek | Bazı kaynaklar gözle seçimi, bazıları kneedle gibi otomatik kuralları anlatır | Dirseği tek başına değil, diğer ölçütlerle birlikte kullan |
| Kaç ölçüt? | Milligan ve Cooper (1985) 30 ölçütü karşılaştırmış ve Calinski-Harabasz'ı en başarılılar arasında bulmuştur; R'deki `NbClust` paketi 30 ölçütü birden hesaplayıp çoğunluk oyu verir | Tek ölçüte güvenme; birkaç ölçütün ortak noktasına ve iş bilgisine bak |

**Kısaca:** NMI'nın normalizasyonu ve silhouette'in uzaklığı kütüphaneden kütüphaneye değişebilir; ölçütlerin hiçbiri her durumda en iyisi değildir.

## Simülasyon: kaç küme?

Simülasyonda gerçek grup sayısını ve grupların ne kadar iç içe geçtiğini sen belirliyorsun. K-Means seçtiğin $k$ ile çalışır; ortadaki silhouette grafiği her noktanın değerini, alttaki grafik ise $k = 1$–8 için dirsek eğrisini ve ortalama silhouette'i gösterir. Son gösterge silhouette, CH ve DB'nin seçtiği $k$ değerleridir.

<!-- sim -->

Denemeye değer birkaç şey (sayılar her ayar için 20 farklı veri üzerindendir):

- **4 grup, yayılım 0,6:** üç ölçüt de 20 verinin 20'sinde $k = 4$'ü seçer; dirsek nettir ve silhouette grafiğinde dört kümenin çubukları uzun ve dolgundur.
- **4 grup, yayılım 0,9:** CH hâlâ 20'de 20 doğru bulur; silhouette 10, DB ise 6 veride doğru $k$'yı seçer. İki grubun merkezi birbirine yakın olduğu için silhouette ve DB bu iki grubu birleştirip 3 küme seçmeye yönelir.
- **4 grup, yayılım 1,2:** CH 18, silhouette ve DB 4 veride doğru $k$'yı bulur. $k = 4$ seçince silhouette grafiğinde birçok çubuğun sıfırın soluna taştığını görebilirsin.
- **6 grup, yayılım 0,9:** CH 20, DB 15, silhouette 11 veride doğrudur.

**Kısaca:** gruplar belirginken bütün ölçütler anlaşır; iç içe geçtikçe ayrışırlar. Bu sentetik veride Calinski-Harabasz en sağlam ölçüt çıktı.

## Python ile

Üç deney yaptık. Birincisinde bir beşgenin köşelerine yerleştirilmiş 5 grubun yayılımını artırarak 6 yöntemin (dirsek, silhouette, Calinski-Harabasz, Davies-Bouldin, gap istatistiği ve GMM ile BIC) doğru küme sayısını her ayarda 20 verinin kaçında bulduğunu saydık. İkincisinde, iç ölçütlerin dışbükey kümeleri ödüllendirdiğini göstermek için hilal verisinde gerçek grupların ve K-Means kümelerinin puanlarını karşılaştırdık. Üçüncüsünde, 3 gerçek sınıfa karşı tamamen rastgele etiketler üretip dış ölçütlerin ne kadar sıfıra yakın kaldığına baktık.

```python
import numpy as np, pandas as pd, warnings
from sklearn.datasets import make_blobs, make_moons
from sklearn.cluster import KMeans
from sklearn.mixture import GaussianMixture
from sklearn.metrics import (silhouette_score, calinski_harabasz_score, davies_bouldin_score,
                             adjusted_rand_score, rand_score, normalized_mutual_info_score, adjusted_mutual_info_score)
warnings.filterwarnings("ignore")

def gap_k(X, ks, B=10, seed=0):
    """Tibshirani, Walther ve Hastie (2001) gap istatistiği: Gap(k) >= Gap(k+1) - s(k+1) olan en küçük k."""
    rng = np.random.default_rng(seed); lo, hi = X.min(0), X.max(0)
    logW = [np.log(KMeans(k, n_init=5, random_state=0).fit(X).inertia_) for k in ks]
    ref = np.array([[np.log(KMeans(k, n_init=3, random_state=0).fit(rng.uniform(lo, hi, X.shape)).inertia_) for k in ks] for _ in range(B)])
    gap = ref.mean(0) - logW; s = ref.std(0) * np.sqrt(1 + 1 / B)
    for i in range(len(ks) - 1):
        if gap[i] >= gap[i + 1] - s[i + 1]: return ks[i]
    return ks[-1]

def dirsek_k(E, ks):
    """Dirsek (kneedle): k ve E'yi 0-1 aralığına ölçekleyip ilk ve son noktayı birleştiren doğruya en uzak k."""
    x = (np.array(ks) - ks[0]) / (ks[-1] - ks[0]); e = (np.array(E) - min(E)) / (max(E) - min(E))
    return ks[int(np.argmax((1 - x) - e))]

# 1) Beş gerçek grup, artan iç içe geçme: hangi ölçüt doğru k'yı kaç kez buluyor? (her ayarda 20 veri)
MERKEZ = [[4 * np.cos(a), 4 * np.sin(a)] for a in np.linspace(0, 2 * np.pi, 6)[:-1]]   # beşgenin köşeleri
ks = list(range(1, 11))
satir = []
for std in [0.6, 1.0, 1.4, 1.8]:
    dogru = dict.fromkeys(["dirsek", "silhouette", "Calinski-Harabasz", "Davies-Bouldin", "gap", "BIC (GMM)"], 0)
    for s in range(20):
        X, _ = make_blobs(400, centers=MERKEZ, cluster_std=std, random_state=s)
        fit = {k: KMeans(k, n_init=5, random_state=0).fit(X) for k in ks}
        secim = {"dirsek": dirsek_k([fit[k].inertia_ for k in ks], ks),
                 "silhouette": max(ks[1:], key=lambda k: silhouette_score(X, fit[k].labels_)),
                 "Calinski-Harabasz": max(ks[1:], key=lambda k: calinski_harabasz_score(X, fit[k].labels_)),
                 "Davies-Bouldin": min(ks[1:], key=lambda k: davies_bouldin_score(X, fit[k].labels_)),
                 "gap": gap_k(X, ks, seed=s),
                 "BIC (GMM)": min(ks, key=lambda k: GaussianMixture(k, n_init=2, random_state=0).fit(X).bic(X))}
        for ad, k in secim.items(): dogru[ad] += (k == 5)
    satir.append({"grup yayılımı": std, **dogru})
print("5 gerçek grubun doğru bulunduğu veri sayısı (20 üzerinden):")
print(pd.DataFrame(satir).set_index("grup yayılımı").to_string())

# 2) İç ölçütler dışbükey kümeleri sever: hilallerde gerçek gruplar mı, K-Means mi daha yüksek puan alıyor?
X, y = make_moons(400, noise=0.06, random_state=0)
km = KMeans(2, n_init=10, random_state=0).fit_predict(X)
print("\nhilaller:", pd.DataFrame({"silhouette": [silhouette_score(X, y), silhouette_score(X, km)],
                                   "Davies-Bouldin": [davies_bouldin_score(X, y), davies_bouldin_score(X, km)]},
                                  index=["gerçek hilaller", "K-Means"]).round(3).to_string(), sep="\n")

# 3) Dış ölçütler ve şans düzeltmesi: 3 gerçek sınıfa karşı tamamen rastgele etiketler
rng = np.random.default_rng(1); y = rng.integers(0, 3, 3000)
tablo = []
for k in [2, 3, 10, 50, 200]:
    p = rng.integers(0, k, 3000)
    tablo.append({"rastgele küme sayısı": k, "Rand": rand_score(y, p), "ARI": adjusted_rand_score(y, p),
                  "NMI": normalized_mutual_info_score(y, p), "AMI": adjusted_mutual_info_score(y, p)})
print("\nrastgele etiketlerde dış ölçütler (ideal değer 0):")
print((pd.DataFrame(tablo).set_index("rastgele küme sayısı").round(3) + 0.0).to_string())
```

Çıktı:

```
5 gerçek grubun doğru bulunduğu veri sayısı (20 üzerinden):
               dirsek  silhouette  Calinski-Harabasz  Davies-Bouldin  gap  BIC (GMM)
grup yayılımı                                                                       
0.6                20          20                 20              20   14         20
1.0                12          20                 20              20    2         20
1.4                 0          20                 20              19    0          2
1.8                 0           1                 19               3    0          0

hilaller:
                 silhouette  Davies-Bouldin
gerçek hilaller       0.330           1.161
K-Means               0.489           0.781

rastgele etiketlerde dış ölçütler (ideal değer 0):
                       Rand  ARI    NMI    AMI
rastgele küme sayısı                          
2                     0.500  0.0  0.001  0.000
3                     0.555  0.0  0.000  0.000
10                    0.633  0.0  0.002  0.000
50                    0.660  0.0  0.007  0.000
200                   0.665  0.0  0.023  0.001
```

Sonuçları şöyle okuyabiliriz:

1. **Gruplar belirginken ölçütlerin çoğu anlaşıyor.** Yayılım 0,6 iken dirsek, silhouette, CH, DB ve BIC 20 verinin hepsinde 5 grubu buldu. Gap istatistiği 14'te kaldı; "bir standart hata" kuralı tutucu olduğu için bazı verilerde daha az küme seçti.
2. **İç içe geçtikçe ölçütler ayrışıyor.** Yayılım 1,0'da dirsek 12, gap 2 veride doğru; silhouette, CH, DB ve BIC hâlâ 20'de 20. Yayılım 1,4'te dirsek ve gap hiç doğru bulamadı, BIC de 20 verinin yalnızca 2'sinde doğruydu; silhouette ve CH ise 20'de 20 kaldı. Yayılım 1,8'de, gruplar neredeyse tek bir buluta dönüştüğünde, yalnızca CH 19 veride 5'i seçebildi.
3. **Bu deneyde en sağlam ölçüt Calinski-Harabasz oldu.** Bu sonuç Milligan ve Cooper'ın (1985) karşılaştırmasıyla uyumludur. Ancak buradaki gruplar yuvarlak ve eşit büyüklüktedir, yani CH'nin varsayımlarına tam uyar; farklı şekilli gruplarda sıralama değişebilir.
4. **İç ölçütler yuvarlak kümeleri ödüllendiriyor.** Hilal verisinde gerçek hilallerin silhouette değeri 0,33, K-Means'in hilalleri yanlış biçimde ikiye kesen kümelerinin ise 0,49'dur. Davies-Bouldin de K-Means'i tercih ediyor (0,78'e karşı 1,16). Yani iç ölçütler, şekli takip eden doğru çözümü yanlış ama yuvarlak bir çözüme tercih edebilir. İç ölçütle bir yöntemi değil, aynı yöntemin farklı $k$ değerlerini karşılaştırmak daha güvenlidir.
5. **Rand indeksi ve NMI rastgele etiketlerde sıfır değildir.** Tamamen rastgele etiketlerde Rand indeksi 0,50 ile 0,67 arasında, küme sayısı arttıkça yükseliyor. NMI 200 rastgele kümede 0,023'e çıkıyor. Şans düzeltmeli ARI ve AMI ise her durumda sıfırda kalıyor; bir kümelemeyi gerçek gruplarla karşılaştırırken bu iki ölçütü kullanmak gerekir.

**Kısaca:** tek bir ölçüte güvenme; birkaç iç ölçütün ortak noktasına bak, iç ölçütlerin yuvarlak kümeleri sevdiğini unutma ve dış karşılaştırmada şans düzeltmeli ölçütler kullan.

## Sık görülen sorunlar ve nasıl çözülür?

**Ölçütler farklı $k$ değerleri öneriyor.** Bu, gruplar iç içe geçtiğinde normaldir ve verinin net bir küme yapısı olmadığının işaretidir. Önerilen $k$ değerlerini aralık olarak kabul et, her biri için kümeleri görselleştir ([PCA](#pca) ya da [manifold yöntemleriyle](#manifold) iki boyuta indirerek) ve iş açısından anlamlı olanı seç. Örneğin bir pazarlama ekibinin yönetebileceği segment sayısı da geçerli bir kısıttır.

**Ortalama silhouette düşük (örneğin 0,25'in altında).** Ya veride belirgin bir küme yapısı yoktur ya da yöntem veri şekline uymuyordur. Önce özellikleri ölçekle ve gereksiz özellikleri çıkar; ardından kümelerin şekline bakıp [DBSCAN ya da GMM](#hiyerarsik) gibi başka bir yöntem dene. Silhouette grafiğinde tek bir küme sorunluysa yalnızca o kümeyi incele.

**Silhouette hesabı çok uzun sürüyor.** Hesap bütün nokta çiftlerine dayandığı için $n^2$ ile büyür. scikit-learn'de `silhouette_score(X, labels, sample_size=5000)` ile rastgele bir örneklem üzerinden hesapla ya da büyük veride Calinski-Harabasz ve Davies-Bouldin gibi merkezlere dayanan hızlı ölçütleri kullan.

**Dirsek görünmüyor.** Eğri düzgün bir yay gibiyse kneedle gibi bir kural da güvenilir bir sonuç vermez. Dirsek yerine silhouette, CH ya da gap istatistiğine bak; hiçbiri belirgin bir değer göstermiyorsa veride kümelenmiş bir yapı olmayabilir. Gap istatistiği bu durumda $K = 1$ diyebilen tek ölçüttür.

**Dış ölçüt yüksek ama kümeler işe yaramıyor.** Rand indeksi gibi şans düzeltmesi olmayan ölçütler, çok sayıda küme olduğunda kendiliğinden yükselir. ARI ya da AMI kullan. Ayrıca dış ölçütteki yüksek uyum, kümelerin iş açısından anlamlı olduğunu garanti etmez; kümelerin profillerine (ortalamalarına, dağılımlarına) mutlaka bak.

**Kısaca:** ölçütler anlaşmıyorsa veri yapısı belirsizdir; görselleştirme, iş bilgisi ve birden fazla ölçüt birlikte kullanılmalıdır. Büyük veride örneklemle ya da merkez tabanlı ölçütlerle çalış.

## Kendini sına

<details><summary>1. Bir noktanın kendi kümesine ortalama uzaklığı 2, en yakın diğer kümeye ortalama uzaklığı 5. Silhouette değeri nedir?</summary>

$s = (5 - 2) / \max(2, 5) = 3 / 5 = 0{,}6$. Nokta kendi kümesine iyi oturmuştur.
</details>

<details><summary>2. Bir kümelemede W = 30, B = 90, n = 50 ve K = 3. Calinski-Harabasz indeksi kaçtır? Toplam kareler toplamı nedir?</summary>

$\text{CH} = (90/2) / (30/47) = 45 / 0{,}638 = 70{,}5$. Toplam kareler toplamı $T = W + B = 120$'dir.
</details>

<details><summary>3. K arttıkça küme içi kareler toplamı neden hiçbir zaman artmaz?</summary>

$K + 1$ kümeli en iyi çözüm, en kötü ihtimalle $K$ kümeli en iyi çözümdeki bir kümeyi ikiye bölerek elde edilebilir. Bir kümeyi bölmek, iki parçanın kendi ortalamaları etrafındaki yayılımı ortak ortalama etrafındaki yayılımdan büyük olamayacağı için $W$'yu artırmaz. Bu yüzden en iyi $W_K$ eğrisi azalandır ve $K = n$'de sıfır olur.
</details>

<details><summary>4. Bir yöntem 1000 noktayı 300 kümeye ayırdı ve Rand indeksi 0,66 çıktı. Bu iyi bir sonuç mu?</summary>

Bu değer tek başına bir şey söylemez. Çok sayıda küme olduğunda nokta çiftlerinin büyük çoğunluğu iki bölünmede de "farklı grup" olarak sayılır ve Rand indeksi rastgele etiketlerde bile yüksek çıkar. ARI ya da AMI'ye bakmak gerekir; rastgele bir kümeleme için bu ölçütler sıfıra yakındır.
</details>

<details><summary>5. Hilal biçimindeki iki kümeyi doğru bulan bir DBSCAN sonucunun silhouette değeri, hilalleri kesen K-Means sonucundan düşük. Bu, DBSCAN'in kötü olduğu anlamına mı gelir?</summary>

Hayır. Silhouette, ortalama uzaklıklara dayandığı için yuvarlak ve sıkı kümeleri ödüllendirir; uzun bir hilalin iki ucu birbirinden uzak olduğu için $a(i)$ büyür. İç ölçütler farklı şekil varsayımlarına sahip yöntemleri karşılaştırmak için uygun değildir.
</details>

<details><summary>6. Gap istatistiği neden K = 1 sonucunu verebilirken silhouette veremez?</summary>

Silhouette'in tanımı en az iki küme gerektirir: $b(i)$ başka bir kümeye uzaklıktır ve tek kümede tanımsızdır. Gap istatistiği ise gerçek verideki $\log W_K$'yı küme yapısı olmayan bir referans veriyle karşılaştırır; $K = 1$'de de hesaplanabilir ve gerçek veri referanstan belirgin biçimde farklı değilse en küçük $K$ olarak 1'i seçer.
</details>

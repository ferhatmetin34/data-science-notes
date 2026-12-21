## Bu konu neden var?

Bir şehirde 30 hava kirliliği sensörü var, ama sen haritanın **her noktası** için bir değer istiyorsun: "Benim sokağımda hava ne durumda?", "Okulun bulunduğu mahallede PM2.5 sınırı aşılıyor mu?" Sensör olmayan yerde ölçüm yok. Elimizde sadece noktalar var, istediğimiz ise bir yüzey.

**Spatial interpolation** (mekânsal ara değer bulma) tam bu soruyu cevaplar: ölçtüğün birkaç noktadan, ölçmediğin yerlerdeki değeri tahmin etmek. Hava sıcaklığı haritaları, yağış haritaları, yer altı suyu seviyesi, toprak kirliliği, maden yatağındaki cevher oranı, bir bölgedeki ortalama ev fiyatı yüzeyi hep böyle üretilir.

Hepsinin arkasında aynı sağduyu var: **yakındaki ölçüm, uzaktakinden daha çok şey söyler** (önceki konudaki Tobler kanunu). Yöntemler bu sağduyuyu farklı incelikte uygular.

> **Gerçek hayatta:** bir belediye 25 hava kalitesi istasyonunun verisinden saatlik bir kirlilik haritası yayınlıyor. Vatandaş uygulamada kendi adresini görüyor. Arkada her ızgara hücresi için kriging tahmini ve bir belirsizlik değeri hesaplanıyor; belirsizliğin yüksek çıktığı ilçeler bir sonraki sensör yatırımı için aday oluyor.

**Kısaca:** elimizde ölçüm noktaları var, istediğimiz ise ölçülmeyen her yer için bir tahmin.

## Üç yöntem, tek benzetme: komşulara sormak

Yeni taşındığın bir mahallede kiranın makul olup olmadığını öğrenmek istiyorsun. Üç yol var:

1. **En yakın komşuya sor**, onun söylediğini kabul et. (Nearest neighbour)
2. **Herkese sor**, ama yakın oturanları daha çok dinle. (IDW)
3. Önce **"komşular arasında mesafe arttıkça cevaplar ne kadar farklılaşıyor?"** sorusunu öğren. Sonra herkesi buna göre dinle; aynı apartmanda oturan beş kişinin söylediğini beş ayrı görüş gibi değil, aşağı yukarı tek görüş gibi say. (Kriging)

Aşağıda üçünü de aynı küçük örneklerle elle hesaplıyoruz.

## 1. En yakın istasyon (Voronoi / Thiessen)

Her nokta, kendisine en yakın istasyonun değerini alır. Haritayı her istasyonun "bölgesi" olan çokgenlere ayırmak demektir; bu çokgenlere **Voronoi** (ya da Thiessen) hücreleri denir.

**Örnek.** $P$ noktasında PM2.5'i tahmin etmek istiyoruz. İstasyonlar:

| İstasyon | $P$'ye mesafe | Ölçüm (µg/m³) |
|---|---|---|
| A | 1 km | 20 |
| B | 2 km | 30 |
| C | 4 km | 40 |

$P$'ye en yakın istasyon 1 km uzaklıktaki A olduğu için tahminimiz doğrudan A'nın ölçümü, yani **20** oluyor. B ve C'nin ne ölçtüğü hiç hesaba girmiyor; 30 ve 40 gibi daha yüksek değerler görmüş olmaları sonucu bir nebze bile değiştirmiyor.

Bu yöntemin en büyük zayıflığı **sıçramalardır**. A'dan B'ye doğru yürüdüğünü düşün: iki istasyonun tam ortasındaki sınırı geçtiğin anda tahmin bir adımda 20'den 30'a atlar. Oysa gerçek hava kirliliği bir sokaktan ötekine böyle basamak basamak değişmez, yavaş yavaş artar ya da azalır. İkinci bir sorun da şudur: her bölge tek bir istasyona bağlı olduğu için, o istasyon arızalanıp yanlış ölçerse bütün bölgesi yanlış görünür ve bunu düzeltecek başka hiçbir bilgi devreye girmez.

**Kısaca:** en basit ve hızlı yöntem, ama harita yamalı bir bohça gibi çıkar.

## 2. IDW: ters mesafe ağırlıklandırma

**Inverse Distance Weighting** (ters mesafe ağırlıklandırma): tahmin, bütün istasyonların **ağırlıklı ortalaması**, ve ağırlık mesafe büyüdükçe küçülür.

$$\hat z(x_0) = \frac{\sum_{i=1}^{n} w_i\, z_i}{\sum_{i=1}^{n} w_i}, \qquad w_i = \frac{1}{d_i^{\,p}}$$

**Terimler:**
- $x_0$: tahmin yapmak istediğimiz nokta (örnekte $P$).
- $\hat z(x_0)$: o noktadaki tahmin. Şapka "tahmin" demektir.
- $n$: kullanılan istasyon sayısı (örnekte 3).
- $z_i$: $i$. istasyonun ölçümü (20, 30, 40).
- $d_i$: $i$. istasyonun $x_0$'a mesafesi (1, 2, 4 km). Koordinatlar metre/km cinsinden olmalı, derece olmamalı ([Koordinat sistemleri](#geo-temel)).
- $w_i$: $i$. istasyonun ağırlığı, "onu ne kadar dinliyoruz". Mesafe arttıkça küçülür.
- $p$: kuvvet (power). Mesafenin ne kadar sert cezalandırılacağını ayarlar. Pozitif bir sayı; en yaygın değer 2.
- Paydadaki $\sum w_i$: ağırlıkları toplamı 1 olacak şekilde ölçekler. Böylece sonuç gerçekten bir ortalama olur.

**Elle örnek.** Aynı üç istasyon, farklı $p$ değerleri:

| $p$ | A ağırlığı ($d=1$) | B ($d=2$) | C ($d=4$) | Normalize ağırlıklar | Tahmin |
|---|---|---|---|---|---|
| 0 | 1 | 1 | 1 | 0,333 / 0,333 / 0,333 | **30,0** (düz ortalama) |
| 1 | 1 | 0,5 | 0,25 | 0,571 / 0,286 / 0,143 | **25,7** |
| 2 | 1 | 0,25 | 0,0625 | 0,762 / 0,190 / 0,048 | **22,9** |
| çok büyük | 1 | ≈ 0 | ≈ 0 | ≈ 1 / 0 / 0 | **20,0** (en yakın istasyon) |

$p = 1$ satırını açalım: ağırlıklar $1/1 = 1$, $1/2 = 0{,}5$, $1/4 = 0{,}25$; toplam 1,75. Tahmin $(1 \cdot 20 + 0{,}5 \cdot 30 + 0{,}25 \cdot 40)/1{,}75 = 45/1{,}75 = 25{,}71$.

Tabloyu yukarıdan aşağı okuyunca $p$'nin ne yaptığı netleşiyor. $p = 0$ olduğunda mesafenin hiçbir önemi kalmıyor ve üç istasyonun düz ortalamasını, 30'u buluyoruz. $p$ büyüdükçe uzak istasyonların sesi kısılıyor, tahmin en yakın istasyonun değeri olan 20'ye doğru iniyor. Yani $p$, "herkesi eşit dinle" ile "sadece en yakını dinle" arasında duran bir ayar düğmesi gibi çalışıyor.

IDW'nin dört özelliğini bilmek, haritasını doğru okumak için önemlidir. Birincisi, IDW **asla ölçümlerin dışına çıkamaz**. Sonuç bir ağırlıklı ortalama olduğu için her zaman en küçük ve en büyük ölçümün arasında kalır; dolayısıyla iki istasyonun arasında gerçekten daha kirli bir nokta varsa IDW onu göremez ve haritada o tepe hiç belirmez. İkincisi, bir istasyonun tam üstünde o istasyonun ölçümünü aynen verir, çünkü mesafe sıfıra yaklaştıkça o istasyonun ağırlığı sonsuza gider. İstasyonların değerinden tam geçen yöntemlere **exact interpolator** denir. Üçüncüsü, özellikle $p$ küçükken her istasyonun çevresinde küçük, yuvarlak lekeler oluşur; bunlara görünüşleri yüzünden **"boğa gözü"** (bull's-eye) halkaları denir ve gerçek alanda öyle bir yapı olmadığı halde haritada görünürler. Dördüncüsü, IDW tahminin yanında **ne kadar emin olduğunu söylemez** ve istasyonların kümelenmesini fark etmez: aynı köşeye beş istasyon koyduysan IDW o köşeyi beş ayrı görüş gibi beş kez dinler.

Peki $p$'yi nasıl seçeceğiz? Burada **leave-one-out** denen basit ama çok dürüst bir sınav kullanılır. İstasyonlardan birini sanki hiç yokmuş gibi kenara koyarsın, kalan istasyonlarla onun bulunduğu yerin değerini tahmin edersin ve tahminin gerçek ölçümden ne kadar saptığını not alırsın. Bunu her istasyon için sırayla tekrarlarsın. Sonunda hataların karelerinin ortalamasını alıp karekökünü çekersin; bu sayıya **leave-one-out RMSE** denir ve yöntemin ölçmediği bir yerde ortalama ne kadar yanıldığını anlatır. Birkaç farklı $p$ dener, bu hatayı en küçük yapanı seçersin. Güzel yanı, gerçek kirlilik yüzeyini hiç bilmeden, yalnızca elindeki istasyonlarla yapılabilmesidir ([Cross-validation](#capraz-dogrulama)).

**Kısaca:** IDW yakın istasyonu daha çok dinleyen bir ağırlıklı ortalamadır; $p$ ne kadar "yakını" dinleyeceğini ayarlar.

## 3. Variogram: mesafe ne kadar bilgi taşıyor?

IDW'de ağırlıkları biz uydurduk: $1/d^2$. Ama kirlilik 200 metrede mi değişiyor, 5 kilometrede mi? Bunu **veriden öğrenmek** kriging'in ilk adımıdır.

Sezgi: aynı caddede 100 metre aralıklı iki sensör neredeyse aynı şeyi ölçer. 5 km aralıklı iki sensörün ölçümleri ise birbirinden habersizdir. Çiftlerin **mesafesine göre ne kadar farklı olduğunu** ölçen grafiğe **variogram** denir.

$$\gamma(h) = \frac{1}{2\,N(h)} \sum_{(i,j):\ d_{ij} \approx h} \left(z_i - z_j\right)^2$$

**Terimler:**
- $h$: mesafe (lag). "Birbirinden $h$ km uzak çiftlere bakıyoruz."
- $(i,j)$: bir istasyon çifti; $d_{ij}$ ikisi arasındaki mesafe.
- $z_i - z_j$: çiftin ölçümleri arasındaki fark. Kare alınınca işaret kaybolur, büyük farklar daha çok sayılır.
- $N(h)$: yaklaşık $h$ mesafede kaç çift var.
- $\frac{1}{2}$: "yarı" kelimesinin kaynağı (**semi**variance). Bu yarı sayesinde $\gamma$, uzak çiftlerde verinin varyansına denk gelir.
- $\gamma(h)$: semivariance, yani "$h$ uzaklıktaki iki nokta ortalama ne kadar farklı". Küçük: benzer, büyük: farklı.

**Elle örnek.** Bir cadde boyunca 1 km aralıklı 7 sensör (km 0'dan 6'ya), PM2.5: **8, 10, 14, 16, 13, 13, 16**.

| $h$ | Çiftlerin farkları | Kareler toplamı | Çift sayısı $N(h)$ | $\gamma(h)$ |
|---|---|---|---|---|
| 1 km | 2, 4, 2, −3, 0, 3 | 4+16+4+9+0+9 = 42 | 6 | 42 / 12 = **3,5** |
| 2 km | 6, 6, −1, −3, 3 | 36+36+1+9+9 = 91 | 5 | 91 / 10 = **9,1** |
| 3 km | 8, 3, −1, 0 | 64+9+1+0 = 74 | 4 | 74 / 8 = **9,25** |

Tablonun nasıl doldurulduğunu ilk satırda adım adım görelim. 1 km arayla yan yana duran altı çift var: (8, 10), (10, 14), (14, 16), (16, 13), (13, 13) ve (13, 16). Her çiftte farkı alıyoruz (2, 4, 2, −3, 0, 3), farkların karesini topluyoruz (42) ve çift sayısının iki katına bölüyoruz (12). Sonuç 3,5. İkinci satırda aynı işi 2 km arayla duran çiftlerle, yani birer sensör atlayarak yapıyoruz.

Şimdi sonuca bakalım. Yedi ölçümün varyansı 8,81. Yan yana duran sensörlerde $\gamma$ yalnızca 3,5, yani varyansın yarısından bile az: komşu sensörler birbirine oldukça benziyor. Aradaki mesafe 2 km'ye çıkınca $\gamma$ 9,1'e yükseliyor ve 3 km'de 9,25'te kalıyor; bu, verinin genel varyansıyla hemen hemen aynı. Demek ki 2 km'den uzak iki sensör, rastgele seçilmiş herhangi iki sensörden daha benzer değil. Bu caddede kirlilik "hafızasının" yaklaşık 2 km sürdüğünü söyleyebiliriz.

Bir variogram grafiği genellikle üç kelimeyle özetlenir. **Nugget** (külçe), mesafe sıfıra yaklaşırken eğrinin kaldığı yüksekliktir. Sıfırdan büyükse, birbirine çok yakın, hatta aynı noktada yapılmış iki ölçüm bile farklı çıkıyor demektir; bunun sebebi ya ölçüm cihazının gürültüsü ya da istasyonlar arası mesafeden daha küçük ölçekte olan değişimlerdir. Adı madencilikten gelir: bir numune tesadüfen altın külçesine denk gelirse, hemen yanındaki numuneden çok farklı çıkar. **Sill** (tavan), eğrinin yükselmeyi bırakıp düzleştiği seviyedir ve kabaca verinin varyansına eşittir; örneğimizde yaklaşık 9. **Range** (menzil) ise eğrinin bu tavana ulaştığı mesafedir. Menzilden daha uzak iki nokta birbiri hakkında artık bilgi taşımaz; örneğimizde menzil yaklaşık 2 ile 2,5 km arasında.

**Model oturtmak.** Elimizdeki variogram yalnızca birkaç mesafe için hesaplanmış noktalardan oluşuyor. Kriging ise her mesafe için bir değere ihtiyaç duyar; çünkü tahmin yapacağımız nokta istasyonlara 1,7 km ya da 2,3 km gibi tablomuzda olmayan mesafelerde olabilir. Ayrıca rastgele çizilmiş bir eğri, kriging denklemlerinde negatif varyans gibi anlamsız sonuçlar doğurabilir. Bu yüzden noktaların üzerine, bu sorunları çıkarmadığı bilinen hazır şekillerden biri oturtulur. Yaygın üç model şunlardır:

| Model | Şekil | Ne zaman |
|---|---|---|
| Spherical | Doğrusal gibi başlar, range'de tam sill'e oturur | Madencilik, toprak; en yaygın |
| Exponential | Hızlı yükselir, sill'e yavaşça yaklaşır | Daha "pürüzlü" alanlar |
| Gaussian | Başta yatık (S şeklinde), sonra hızla yükselir | Çok pürüzsüz alanlar: sıcaklık, arazi yüksekliği |

Örnekteki noktalara Gaussian model $\gamma(h) = 9\,(1 - e^{-(h/1{,}4)^2})$ iyi oturuyor: 1, 2, 3 km için 3,6 / 7,83 / 8,91 veriyor (gözlenen 3,5 / 9,1 / 9,25).

Bu formülü parça parça okuyalım. Baştaki 9 sill'dir, yani eğrinin varacağı tavan. Parantez içindeki $e^{-(h/1{,}4)^2}$ ifadesi bir "benzerlik" çarpanı gibi düşünülebilir: mesafe sıfırken değeri 1'dir ve mesafe büyüdükçe 0'a doğru azalır. 1,4 km ise bu azalmanın hızını belirleyen ölçek parametresidir; daha büyük olsaydı benzerlik daha uzun mesafeler boyunca sürerdi. $1 - $ benzerlik, "farklılık" demektir. Böylece $h = 0$'da $\gamma = 9 \cdot 0 = 0$ olur, mesafe arttıkça farklılık 1'e yaklaşır ve $\gamma$ 9'a çıkar.

**Kısaca:** variogram, "iki nokta arasındaki mesafe arttıkça ne kadar farklılaşıyorlar?" sorusunun grafiğidir; nugget, sill ve range bu grafiği özetler.

## 4. Ordinary kriging: en iyi ağırlıkları hesaplamak

Kriging de sonunda bir **ağırlıklı ortalamadır**: $\hat z(x_0) = \sum \lambda_i z_i$. Farkı, ağırlıkları elle uydurmaması. Ağırlıkları iki şartla, variogramdan hesaplar:

1. **Yansız olsun:** ağırlıkların toplamı 1 olsun. Böylece tahmin ortalamada ne yukarı ne aşağı kayar.
2. **Hata en küçük olsun:** bu şartla, tahmin hatasının beklenen karesini en küçük yapan ağırlıkları seç.

Bu iki şart şu denklem sistemini verir (her istasyon $i$ için bir denklem, artı toplam şartı):

$$\sum_{j=1}^{n} \lambda_j\, \gamma(d_{ij}) + \mu = \gamma(d_{i0}) \quad (i = 1,\dots,n), \qquad \sum_{j=1}^{n} \lambda_j = 1$$

**Terimler:**
- $\lambda_j$ (lambda): $j$. istasyonun kriging ağırlığı. IDW'deki $w_i$'nin karşılığı, ama veriden hesaplanıyor.
- $\gamma(d_{ij})$: $i$ ve $j$ istasyonları arasındaki mesafede variogram değeri, yani "bu iki istasyon ne kadar farklı olur". İstasyonların birbiriyle ilişkisini taşır. Bu terim sayesinde birbirine çok yakın (birbirini tekrar eden) istasyonlar ağırlığı paylaşır.
- $\gamma(d_{i0})$: $i$. istasyon ile tahmin noktası arasındaki variogram değeri. Hedefe yakın istasyon için küçüktür ve o istasyon daha çok ağırlık alır.
- $\mu$ (mü): Lagrange çarpanı. "Ağırlıkların toplamı 1 olsun" şartını sağlamak için eklenen yardımcı bilinmeyen; bu şartın hataya ödettiği bedel gibi düşünebilirsin ([Kısıtlı optimizasyon](#kisitli-opt)).
- $n + 1$ bilinmeyen ($n$ ağırlık ve $\mu$), $n + 1$ denklem: sistem tek çözümlüdür.

Hatanın büyüklüğü de çıkar (**kriging varyansı**):

$$\sigma^2_{K}(x_0) = \sum_{i=1}^{n} \lambda_i\, \gamma(d_{i0}) + \mu$$

$\sigma_K$ (karekökü) tahminin standart sapmasıdır. İstasyonun dibinde 0'a yakın, istasyonsuz boşluklarda büyüktür. IDW'nin veremediği şey budur: **tahminin yanında ne kadar emin olduğun.**

**Elle örnek: kümelenmiş istasyonlar.** Tahmin noktası $P = (0, 0)$, koordinatlar km. Variogram yukarıdaki Gaussian model, $\gamma(h) = 9\,(1 - e^{-(h/1{,}4)^2})$.

| İstasyon | Konum | Ölçüm | $P$'ye mesafe |
|---|---|---|---|
| A | (2; 0), doğuda tek başına | 30 | 2,000 km |
| B | (−2; 0,1), batıda | 10 | 2,002 km |
| C | (−2; −0,1), B'nin 200 m yanında | 12 | 2,002 km |

Gereken mesafeler: A–B ve A–C yaklaşık 4,0 km, B–C 0,2 km, hepsinin $P$'ye uzaklığı yaklaşık 2 km. Variogram değerleri: $\gamma(4{,}0) = 9{,}00$, $\gamma(0{,}2) = 0{,}18$, $\gamma(2{,}0) = 7{,}83$ ($P$'ye; B ve C için 7,84).

Denklem sistemi (satırlar A, B, C ve toplam şartı):

$$\begin{bmatrix} 0 & 9{,}00 & 9{,}00 & 1 \\ 9{,}00 & 0 & 0{,}18 & 1 \\ 9{,}00 & 0{,}18 & 0 & 1 \\ 1 & 1 & 1 & 0 \end{bmatrix} \begin{bmatrix} \lambda_A \\ \lambda_B \\ \lambda_C \\ \mu \end{bmatrix} = \begin{bmatrix} 7{,}83 \\ 7{,}84 \\ 7{,}84 \\ 1 \end{bmatrix}$$

Çözüm: $\lambda_A = 0{,}498$, $\lambda_B = 0{,}251$, $\lambda_C = 0{,}251$, $\mu = 3{,}31$. Kontrol, ilk satır: $9{,}00 \cdot 0{,}251 + 9{,}00 \cdot 0{,}251 + 3{,}31 = 7{,}83$. Doğru.

Üç yöntemin cevabı:

| Yöntem | Ağırlıklar (A / B / C) | Tahmin |
|---|---|---|
| En yakın istasyon | 1 / 0 / 0 (A 2 metre daha yakın) | **30,0** |
| IDW, $p = 2$ | 0,334 / 0,333 / 0,333 | **17,3** |
| Ordinary kriging | 0,498 / 0,251 / 0,251 | **20,5** |

Bu tablo kriging'in neden değerli olduğunu çok iyi gösteriyor. IDW yalnızca mesafeye baktığı ve üç istasyon da $P$'ye 2 km uzakta olduğu için üçüne de eşit ağırlık veriyor. Ama B ile C aslında aynı yerde, birbirinden yalnızca 200 metre uzakta duruyor ve neredeyse aynı şeyi ölçüyor. IDW bunu bilmediği için batı tarafının söylediğini iki kez saymış oluyor ve tahmini batıdaki düşük değerlere, 17,3'e doğru çekiyor.

Kriging ise variogram sayesinde B ile C'nin birbirini tekrar ettiğini biliyor: aralarındaki $\gamma(0{,}2) = 0{,}18$ değeri neredeyse sıfır, yani "bu ikisi pratikte aynı noktayı ölçüyor" diyor. Bu yüzden batıyı tek bir görüş gibi değerlendiriyor ve oraya düşen yaklaşık 0,5'lik ağırlığı B ile C arasında paylaştırıyor. Doğuda tek başına duran A ise diğer 0,5'i alıyor. Tahmin $0{,}498 \cdot 30 + 0{,}251 \cdot 10 + 0{,}251 \cdot 12 = 20{,}5$ çıkıyor. Kümelenmiş istasyonların fazladan söz hakkı almasını bu şekilde engellemeye **declustering** denir.

En yakın istasyon yöntemi ise 30 diyor, çünkü A, B'den yalnızca 2 metre daha yakın. B 2 metre daha yakın olsaydı aynı yöntem 10 diyecekti; böyle küçük bir farkın sonucu üç katına çıkarması bu yöntemin ne kadar kırılgan olduğunu gösteriyor.

Belirsizlik: $\sigma^2_K = 0{,}498 \cdot 7{,}83 + 0{,}251 \cdot 7{,}84 + 0{,}251 \cdot 7{,}84 + 3{,}31 = 11{,}15$, yani $\sigma_K = 3{,}34$. Hataların normal dağıldığını varsayarsak yaklaşık %95 aralık $20{,}5 \pm 1{,}96 \cdot 3{,}34$ = **[13,9; 27,0]**. Geniş bir aralık, çünkü $P$ en yakın istasyondan bile 2 km uzakta, bu da variogramın menziline yakın.

**Kriging'in çeşitleri.** Yukarıda yaptığımız ordinary kriging, alanın ortalamasını bilmediğimizi ama bölge boyunca sabit kaldığını varsayar ve en yaygın kullanılan türdür. Ortalama önceden biliniyorsa (pratikte nadiren olur) **simple kriging** kullanılır. Alanın belirli bir yönde düzenli olarak arttığı ya da azaldığı durumlarda, örneğin sahilden içeri gittikçe sıcaklığın düştüğü bir bölgede, **universal kriging** tercih edilir: önce bu genel eğilim (trend) bir regresyonla modellenir, kriging de trendden geriye kalan kısma uygulanır. Son olarak, tahmin etmek istediğin değişkenle ilişkili ikinci bir değişkeni de çok sayıda noktada biliyorsan, **co-kriging** ya da **regression kriging** onu da işin içine katar; yağış haritası çıkarırken arazi yüksekliğini kullanmak buna iyi bir örnektir.

**Bir bağlantı:** kriging ile ML'deki **Gaussian process regression** aynı fikirdir: variogramın yerini kernel (kovaryans fonksiyonu) alır, nugget'ın yerini gürültü terimi. Jeoistatistikçiler 1960'larda madenlerde, ML'ciler 2000'lerde aynı denklemlere ulaştı.

**Kısaca:** kriging de bir ağırlıklı ortalamadır, ama ağırlıkları variogramdan "en küçük hata" şartıyla hesaplar, birbirini tekrar eden istasyonları az sayar ve her tahminin yanına bir belirsizlik koyar.

## Hangi yöntem ne zaman?

| Yöntem | Güçlü yanı | Zayıf yanı | Ne zaman |
|---|---|---|---|
| En yakın istasyon | Çok hızlı, açıklaması kolay | Sıçramalar, tek istasyona bağımlı | Hızlı bir ilk bakış, kategorik değerler |
| IDW | Basit, parametre tek ($p$), her zaman makul aralıkta | Belirsizlik yok, kümelenmeye kör, tepeleri göremez | Çok istasyon, düzenli dağılım, hızlı sonuç |
| Kriging | En iyi yansız tahmin, belirsizlik, declustering | Variogram oturtmak emek ister, en az 30–50 nokta gerekir | Az ve düzensiz dağılmış ölçüm, belirsizliğin önemli olduğu kararlar |
| ML (random forest, boosting) + mekânsal feature'lar | Başka değişkenleri de kullanır (yol yoğunluğu, yeşil alan) | Mekânsal yapıyı kendisi anlamaz, feature'ı sen vermelisin | Çok sayıda açıklayıcı değişken varsa ([Spatial ML](#geo-ml)) |

Tabloyu bir karar sırası gibi de okuyabilirsin. Elinde yalnızca istasyon ölçümleri varsa ve hızlıca makul bir harita istiyorsan IDW iyi bir başlangıçtır; $p$'yi leave-one-out ile seçmeyi unutmaman yeter. İstasyonlar seyrekse, düzensiz dağılmışsa ya da bir yerde kümelenmişse, veya haritayı karar vermek için kullanacaksan (örneğin "bu okulun çevresinde sınır aşılıyor mu?" gibi), kriging'in hem daha iyi tahmini hem de belirsizlik bilgisi bu emeğe değer. Kirliliği açıklayan başka veriler de varsa (trafik yoğunluğu, sanayi alanına uzaklık, yeşil alan oranı), o zaman bunları feature olarak kullanan bir ML modeli kurmak ve gerekirse kalan hatalarına kriging uygulamak en güçlü seçenektir.

## Simulation

<!-- sim -->

Simulation'da gerçek kirlilik yüzeyini biz belirledik, bu sayede yöntemlerin gerçekte ne kadar yanıldığını da görebiliyoruz. Pratikte bu bilgiye hiç sahip olmazsın; elinde yalnızca istasyonlar ve onlardan hesaplanan leave-one-out RMSE olur. İki hatanın birbirine ne kadar paralel gittiğine dikkat et.

Önce yöntemi **en yakın istasyon** yaparak başla. Haritanın Voronoi hücrelerinden oluşan bir yama işine döndüğünü ve hücre sınırlarında renklerin aniden değiştiğini göreceksin. Sonra **IDW**'ye geçip $p$'yi 1'den 5'e doğru artır. $p = 1$ iken harita her yerde ortalamaya doğru yassılaşıyor ve kirli bölgelerin tepeleri eziliyor; $p$ büyüdükçe harita giderek en yakın istasyon haritasına benziyor. Arada bir yerde leave-one-out RMSE'nin en küçük olduğu $p$'yi bulmaya çalış.

Ardından **kriging**'e geç ve menzili 1 km'ye indir. Model artık "1 km'den uzak istasyonlar birbirinden habersiz" dediği için, istasyonlardan biraz uzaklaşınca tahmin hemen genel ortalamaya düşüyor. Sağdaki grafikte turuncu eğrinin mavi noktalardan çok daha önce tavana çıktığını göreceksin. Menzili, eğri noktaların üzerine oturana kadar büyüt ve RMSE'nin nasıl düştüğünü izle. Bu sırada haritayı **kriging standart sapması** görünümüne çevirirsen, istasyonların hemen yanında belirsizliğin küçük, istasyonsuz boşluklarda ise büyük olduğunu göreceksin.

En öğretici deney, yerleşimi **"çoğu tek bölgede kümelenmiş"** yapmak. İstasyonların çoğu kuzeybatıdaki kirli bölgede toplandığında IDW bu kümenin yüksek değerlerini bütün haritaya yayıyor ve gerçek alana göre hatası belirgin biçimde artıyor. Kriging ise declustering yaptığı için aynı istasyonlarla çok daha iyi bir harita çıkarıyor. Son olarak bir **nugget** ekle: harita artık istasyonların ölçtüğü değerlerden tam olarak geçmiyor, çünkü model bu ölçümlerin bir kısmının gürültü olduğunu kabul ediyor ve onları düzlüyor.

## Python

```python
import numpy as np

# IDW: bir nokta için
def idw(xy, z, x0, p=2):
    d = np.linalg.norm(xy - x0, axis=1)
    if np.any(d == 0):
        return z[d == 0][0]
    w = 1 / d**p
    return (w @ z) / w.sum()

xy = np.array([[1, 0], [2, 0], [4, 0]]); z = np.array([20, 30, 40])
print(idw(xy, z, np.array([0, 0]), p=1))   # 25.71

# Ordinary kriging: pykrige
from pykrige.ok import OrdinaryKriging
ok = OrdinaryKriging(x, y, pm25, variogram_model="spherical", nlags=12)
ok.display_variogram_model()                     # empirical + model eğrisi
z_hat, var = ok.execute("grid", gridx, gridy)    # tahmin ve kriging varyansı

# Aynı fikir, ML tarafından: Gaussian process regression
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, WhiteKernel
gp = GaussianProcessRegressor(RBF(length_scale=2.0) + WhiteKernel(1.0), normalize_y=True)
gp.fit(np.c_[x, y], pm25)
mean, sd = gp.predict(np.c_[gx.ravel(), gy.ravel()], return_std=True)
```

Koordinatlar enlem-boylamsa önce metre cinsinden bir projeksiyona çevir (örneğin UTM). Derece cinsinden mesafe, kuzey-güney ve doğu-batı yönünde farklı uzunluklara denk gelir.

## Sık yapılan hatalar

- **Enlem ve boylamla doğrudan mesafe hesaplamak.** İstanbul'un enleminde 1 derecelik boylam farkı yaklaşık 84 km'ye, 1 derecelik enlem farkı ise 111 km'ye karşılık gelir. Dereceleri doğrudan mesafe gibi kullanırsan, yöntemin "eşit uzaklık" saydığı noktalar daire yerine elips üzerinde durur ve ağırlıklar bozulur. Önce metre cinsinden bir projeksiyona geçmek gerekir ([Koordinat sistemleri](#geo-temel)).
- **Trendi görmezden gelmek.** Alan bir yönde sürekli artıyorsa (örneğin sanayi bölgesine yaklaştıkça kirlilik hep yükseliyorsa), variogram bir tavana ulaşmadan yükselmeye devam eder ve menzil anlamsız biçimde büyük çıkar. Böyle bir durumda önce trend modellenip çıkarılmalı, kriging geride kalan kısma uygulanmalıdır.
- **Çarpık veriye doğrudan kriging uygulamak.** Kirlilik, maden tenörü ya da gelir gibi verilerde birkaç çok büyük değer, farkların karesi alındığı için variogramı tek başına domine eder. Genellikle önce logaritma alınır, kriging bu ölçekte yapılır ve sonuç geri dönüştürülür.
- **İstasyonların kapsadığı alanın dışını tahmin etmek.** Hiçbir yöntem ölçüm olmayan uzak bir bölgeyi gerçekten bilemez; yaptığı şey uydurmaktır. Kriging en azından orada büyük bir standart sapma göstererek bunu itiraf eder; haritada bu bölgeleri soluk göstermek iyi bir alışkanlıktır.
- **Çok az noktayla variogram oturtmak.** Yaygın bir pratik kural, her mesafe aralığında en az 30 çift bulunmasını ve alanın en fazla yarısı kadar mesafeye kadar bakılmasını önerir. On istasyonla hesaplanan bir variogram çoğu zaman gürültüden ibarettir.
- **Doğrulamayı rastgele bölmeyle yapmak.** Rastgele seçilen bir test istasyonunun hemen yanında neredeyse her zaman bir eğitim istasyonu bulunur, bu yüzden hata olduğundan küçük görünür. Haritanın bütün bir bölgesini dışarıda bırakan mekânsal bloklarla doğrulamak gerekir ([Spatial CV](#geo-ml)).

## Kendini dene

<details><summary><b>1. İstasyonlar 1 km'de 50, 3 km'de 80. IDW, p = 1 ile tahmin kaç?</b></summary>

Ağırlıklar $1$ ve $1/3$, toplam $4/3$. Tahmin $(50 + 80/3)/(4/3) = (76{,}67)/(1{,}333) = $ **57,5**.
</details>

<details><summary><b>2. Aynı soruda p çok büyük olsaydı tahmin ne olurdu? Peki p = 0?</b></summary>

$p$ çok büyük: en yakın istasyon, **50**. $p = 0$: düz ortalama, **65**.
</details>

<details><summary><b>3. Ölçümler 1 km arayla 5, 7, 6, 10. γ(1) kaç?</b></summary>

Farklar 2, −1, 4; kareler toplamı $4 + 1 + 16 = 21$; $N = 3$. $\gamma(1) = 21/(2 \cdot 3) = $ **3,5**.
</details>

<details><summary><b>4. Bir variogramda nugget 4, sill 10. Bu ne anlatıyor?</b></summary>

Çok yakın iki nokta arasındaki farkın bile toplam değişkenliğin yaklaşık **%40'ı** kadar olduğunu: ölçüm gürültüsü ya da istasyon aralığından küçük ölçekte değişim büyük. Kriging bu durumda istasyon değerlerinden tam geçmez, onları düzler.
</details>

<details><summary><b>5. Kriging'de birbirine 10 metre uzaklıkta iki istasyon var. Ağırlıklarına ne olur?</b></summary>

Aralarındaki $\gamma$ neredeyse 0 olduğu için kriging onları **neredeyse tek bir istasyon** gibi görür ve ağırlığı paylaştırır (declustering). IDW ise ikisine de tam ağırlık verir ve o bölgeyi iki kez sayar.
</details>

<details><summary><b>6. Kriging standart sapması haritasında en koyu yerler neresi olur?</b></summary>

**İstasyonlardan en uzak boşluklar** ve haritanın istasyonsuz kenarları. Yeni sensör koymak için en mantıklı yerler de buralardır.
</details>

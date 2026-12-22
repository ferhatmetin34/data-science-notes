## Bu konu neden var?

Çocukken oynanan "yirmi soru" oyununu düşün. Biri aklından bir hayvan tutar, sen de yalnızca evet ya da hayır cevabı alacağın sorularla onu bulmaya çalışırsın. İyi oyuncular ilk soru olarak "Kedi mi?" diye sormaz; "Uçabiliyor mu?" ya da "Evde beslenir mi?" gibi, olasılıkları kabaca ikiye bölen sorular sorar. Çünkü her cevap, geriye kalan belirsizliği ne kadar çok azaltırsa hedefe o kadar az soruyla ulaşılır.

**Karar ağacı** (decision tree) bu oyunu veriye uygular. Elimizde geçmiş gözlemler ve her birinin bildiğimiz sonucu (sınıfı) vardır. Ağaç, "sözleşme aylık mı?", "yaş 30'dan küçük mü?" gibi tek bir özellik üzerine kurulmuş soruları art arda sorar; her soru veriyi iki gruba ayırır. Sorular, gruplar olabildiğince "saf" olana, yani içindeki gözlemlerin hemen hepsi aynı sınıfa ait olana kadar devam eder. Yeni bir gözlem geldiğinde onu yukarıdan aşağıya bu sorulardan geçiririz; ulaştığı son kutudaki çoğunluk sınıfı tahminimiz olur.

Karar ağacının en büyük çekiciliği, öğrendiği şeyin insan tarafından okunabilmesidir: sonuç bir formül değil, bir akış şemasıdır ve bir yöneticiye "aylık sözleşmeli ve 30 yaşın altındaki müşteriler en riskli grup" diye doğrudan anlatılabilir. Ayrıca özellikleri ölçeklemeye gerek duymaz, sayısal ve kategorik değişkenleri birlikte kullanabilir ve değişkenler arasındaki etkileşimleri kendiliğinden yakalar. Bugün en güçlü tablo modellerinden olan [random forest](#bagging) ve [gradient boosting](#boosting) de yüzlerce karar ağacının birleşiminden oluşur; bu yüzden tek bir ağacı iyi anlamak, o yöntemlerin kapısını da açar.

> **Gerçek hayatta:** bir hastanenin acil servisinde triyaj hemşiresi, hastayı birkaç soruyla sınıflandırır: "Bilinci açık mı? Nefes alıyor mu? Göğüs ağrısı var mı?" Her cevap hastayı farklı bir dala gönderir ve en sonunda bir öncelik rengine ulaşılır. Bu, elle tasarlanmış bir karar ağacıdır. Makine öğrenmesindeki karar ağacı ise aynı türden bir şemayı geçmiş vakalardan kendisi öğrenir.

**Kısaca:** karar ağacı, veriyi evet/hayır sorularıyla adım adım saf gruplara bölen ve sonucu okunabilir bir akış şeması olarak veren bir modeldir.

## Bir ağaç nasıl okunur?

Ağacın en üstteki ilk soruya **kök** (root) denir. Her soru bir **düğüm** (node) oluşturur ve iki **dal**a (branch) ayrılır: soru doğruysa sola, yanlışsa sağa gidilir. Artık soru sorulmayan uç kutulara **yaprak** (leaf) denir. Kökten bir yaprağa kadar inen her yol, birkaç koşulun "ve" ile bağlandığı bir kural demektir. Ağacın **derinliği** (depth) ise kökten en uzak yaprağa kadar sorulan soru sayısıdır; tek soruluk, iki yapraklı ağaca **decision stump** (karar kütüğü) denir.

Bir örnekle somutlaştıralım. Bir abonelik şirketi, hangi müşterilerin aboneliğini bırakacağını (churn) tahmin etmek istiyor. Elinde 10 müşterilik küçük bir geçmiş var:

| Müşteri | Sözleşme | Yaş grubu | Churn |
|---|---|---|---|
| 1 | aylık | < 30 | Evet |
| 2 | aylık | < 30 | Evet |
| 3 | aylık | < 30 | Evet |
| 4 | aylık | ≥ 30 | Evet |
| 5 | aylık | ≥ 30 | Hayır |
| 6 | aylık | ≥ 30 | Hayır |
| 7 | yıllık | < 30 | Hayır |
| 8 | yıllık | < 30 | Hayır |
| 9 | yıllık | ≥ 30 | Hayır |
| 10 | yıllık | ≥ 30 | Hayır |

Aşağıda göreceğimiz hesaplar sonucunda ağaç şu şekli alır: kökte "sözleşme aylık mı?" diye sorar. Yıllık sözleşmeli 4 müşterinin hiçbiri ayrılmamıştır, bu yüzden sağ dal hemen bir yaprak olur ve "Hayır" tahmin eder. Aylık sözleşmeli 6 müşteride ise 4 ayrılan, 2 kalan vardır; ağaç burada bir soru daha sorar: "yaş 30'dan küçük mü?". Genç ve aylık olan 3 müşterinin hepsi ayrılmıştır, 30 yaş ve üstü olan 3 aylık müşteriden ise yalnızca biri ayrılmıştır.

```mermaid
graph TD
  A["Sözleşme aylık mı?<br/>10 müşteri: 4 Evet, 6 Hayır"] -->|evet| B["Yaş < 30 mu?<br/>6 müşteri: 4 Evet, 2 Hayır"]
  A -->|hayır| C["Yaprak: Hayır<br/>4 müşteri: 0 Evet"]
  B -->|evet| D["Yaprak: Evet<br/>3 müşteri: 3 Evet"]
  B -->|hayır| E["Yaprak: Hayır<br/>3 müşteri: 1 Evet, 2 Hayır"]
```

Yeni bir müşteri, örneğin 25 yaşında ve aylık sözleşmeli biri gelirse, kökte "evet" dalına, ikinci soruda da yine "evet" dalına gider ve "Evet, ayrılacak" yaprağına ulaşır. Ağaç aslında yalnızca bir sınıf değil, bir **olasılık** da verir: o yapraktaki eğitim örneklerinin hangi oranda hangi sınıfta olduğuna bakar. Bunu dersin gösterimiyle yazalım:

$$\hat p_{m,k} = \frac{n_{m,k}}{n_m}, \qquad \text{tahmin} = \arg\max_k \hat p_{m,k}$$

**Terimler:**
- $m$: ağaçtaki bir düğüm ya da yaprak; burada bir kutu numarası gibi düşünülebilir.
- $n_m$: eğitim sırasında $m$ kutusuna düşen gözlem sayısı. Örnekte 30 yaş ve üstü aylık müşterilerin yaprağı için $n_m = 3$.
- $n_{m,k}$: o kutudaki gözlemlerden $k$ sınıfına ait olanların sayısı. Aynı yaprakta "Evet" sınıfı için $n_{m,\text{Evet}} = 1$.
- $\hat p_{m,k}$: kutudaki $k$ sınıfının oranı, 0 ile 1 arasında bir sayı. Şapka ($\hat{\ }$) işareti bunun gerçek olasılık değil, veriden yapılan bir tahmin olduğunu hatırlatır. Örnekte $\hat p_{m,\text{Evet}} = 1/3 \approx 0{,}33$.
- $\arg\max_k$: "hangi $k$ için en büyük" demektir; yani yaprağın tahmini, en kalabalık sınıftır. Örnekteki yaprakta "Hayır" (2/3) kazanır.

Bu olasılıklar yaprak küçüldükçe güvenilmez hale gelir. Tek bir müşterinin bulunduğu bir yaprak, o müşteri ayrılmışsa %100 churn olasılığı verir; oysa bu tek bir gözleme dayanan, aşırı kendinden emin bir tahmindir. Bu noktaya aşağıda durdurma kuralları konusunda geri döneceğiz.

**Kısaca:** ağaç kökten yaprağa sorularla ilerler; her yaprak, içine düşen eğitim örneklerinin sınıf oranlarını olasılık olarak, en kalabalık sınıfı da tahmin olarak verir.

## Saflığı ölçmek: entropy ve Gini

Ağacın her adımda "en iyi soruyu" seçebilmesi için önce bir grubun ne kadar karışık olduğunu bir sayıyla ifade etmemiz gerekir. Gündelik bir benzetme yapalım: bir çekmecede yalnızca siyah çoraplar varsa, elini attığında ne çekeceğini kesin bilirsin; çekmece "saftır". Yarısı siyah yarısı beyazsa çektiğin çorabın rengi tamamen belirsizdir; çekmece en karışık halindedir. **Impurity** (safsızlık) ölçüleri tam olarak bu belirsizliği sayıya çevirir: saf bir grup için 0 verirler, en karışık grup için en büyük değerlerini alırlar. En yaygın iki ölçü entropy ve Gini'dir.

$$H(m) = -\sum_k \hat p_{m,k}\,\log_2 \hat p_{m,k} \qquad G(m) = 1-\sum_k \hat p_{m,k}^{\,2}$$

**Terimler:**
- $H(m)$: $m$ düğümünün **entropy**'si. Bilgi kuramından gelir ve "bu gruptan rastgele seçilen bir örneğin sınıfını öğrenmek için ortalama kaç evet/hayır sorusu gerekir?" sorusunun cevabı gibi düşünülebilir. İki sınıflı bir problemde 0 ile 1 arasında, $k$ sınıflı bir problemde 0 ile $\log_2 k$ arasında değer alır.
- $\log_2$: 2 tabanında logaritma; $\log_2 \hat p$ değeri, $\hat p$ 1'den küçük olduğu için negatiftir, baştaki eksi işareti sonucu pozitif yapar. Bazı kaynaklarda ve kütüphanelerde doğal logaritma ($\ln$) da kullanılır; bu, bütün değerleri aynı sabitle çarpar ve hangi sorunun seçileceğini değiştirmez.
- $G(m)$: $m$ düğümünün **Gini impurity**'si. Anlamı şudur: gruptan rastgele bir örnek çekip, ona yine gruptaki oranlara göre rastgele bir etiket yapıştırsaydık, yanlış etiketleme olasılığımız ne olurdu? İki sınıfta 0 ile 0,5 arasında değer alır.
- $\hat p_{m,k}$: önceki bölümdeki gibi, $m$ düğümündeki $k$ sınıfının oranı.

Birkaç sayıyla hissedelim. 10 müşterinin 5'i ayrılmış, 5'i kalmış olsun: $\hat p = (0{,}5;\ 0{,}5)$. Entropy $-(0{,}5\log_2 0{,}5 + 0{,}5\log_2 0{,}5) = 1$, Gini $1 - (0{,}25 + 0{,}25) = 0{,}5$; ikisi de en büyük değerinde, yani grup en karışık halinde. Şimdi 10 müşterinin 9'u kalmış, 1'i ayrılmış olsun: entropy $0{,}469$'a, Gini $0{,}18$'e düşer. Hepsi kalmışsa ikisi de 0 olur. Bizim churn örneğimizin tamamında 4 ayrılan ve 6 kalan vardı; bu kök düğüm için entropy $0{,}971$, Gini $0{,}48$ çıkar, yani başlangıçta veri oldukça karışıktır.

![Entropi ve Gini](gorseller/11_entropi_gini.png)

Grafikte görüldüğü gibi iki eğri aynı şekli taşır: sınıflardan birinin oranı 0 ya da 1 olduğunda (herkes aynı sınıfta) ikisi de 0'dır, oran 0,5 olduğunda (sınıflar eşit dağılmış) ikisi de tepe noktasına ulaşır. Uygulamada ikisi neredeyse her zaman aynı soruyu seçer. Gini'nin hesaplanması logaritma gerektirmediği için biraz daha hızlıdır; bu yüzden scikit-learn varsayılan olarak Gini kullanır.

**Kısaca:** entropy ve Gini, bir grubun ne kadar karışık olduğunu ölçer; saf grupta 0, sınıfların eşit dağıldığı grupta en büyük değerini alır.

## En iyi soruyu seçmek: information gain

Artık bir grubun karışıklığını ölçebildiğimize göre, bir sorunun ne kadar iyi olduğunu da ölçebiliriz. Fikir basit: soru sorulmadan önceki karışıklık ile soru sorulduktan sonra oluşan iki grubun ortalama karışıklığını karşılaştırırız. Aradaki fark, sorunun "kazandırdığı" saflıktır. Ortalamayı alırken her grubu büyüklüğüyle ağırlıklandırırız, çünkü 2 kişilik saf bir grup oluşturmak, 8 kişilik saf bir grup oluşturmak kadar değerli değildir.

$$\Delta I = I(m) - \left(\frac{n_L}{n_m}\,I(L) + \frac{n_R}{n_m}\,I(R)\right)$$

**Terimler:**
- $I$: seçilen safsızlık ölçüsü; entropy kullanılıyorsa $H$, Gini kullanılıyorsa $G$.
- $I(m)$: bölmeden önceki ana (parent) düğümün safsızlığı.
- $L$ ve $R$: sorudan sonra oluşan sol (koşul doğru) ve sağ (koşul yanlış) çocuk düğümler.
- $n_L / n_m$ ve $n_R / n_m$: çocukların ana düğümdeki örneklerin ne kadarını aldığı; ikisinin toplamı 1'dir.
- $\Delta I$: safsızlıktaki azalma. Entropy ile hesaplandığında buna **information gain** (bilgi kazancı) denir. Ne kadar büyükse soru o kadar iyidir; ağaç her düğümde olası bütün sorular arasından $\Delta I$'yı en büyük yapanı seçer.

Genel gösterim de aynı şeyi söyler: $Gain = H(D) - \sum_i \frac{|D_i|}{|D|} H(D_i)$; burada $D$ ana veri, $D_i$ ise sorudan sonra oluşan parçalardır ve bu yazım ikiden fazla parçaya bölen sorulara da izin verir.

**Churn örneğinde kökü seçelim.** Ağacın önünde iki aday soru var. Önce "sözleşme aylık mı?" sorusunu deneyelim. Aylık grupta 6 müşteri var ve 4'ü ayrılmış; bu grubun entropy'si $0{,}918$. Yıllık grupta 4 müşteri var ve hiçbiri ayrılmamış; bu grup saf olduğu için entropy'si 0. Ağırlıklı ortalama $\frac{6}{10}\cdot 0{,}918 + \frac{4}{10}\cdot 0 = 0{,}551$ olur. Başlangıçtaki entropy 0,971 olduğundan bu sorunun kazancı $0{,}971 - 0{,}551 = 0{,}420$'dir.

Şimdi "yaş 30'dan küçük mü?" sorusunu deneyelim. Genç grupta 5 müşteriden 3'ü, yaşlı grupta 5 müşteriden 1'i ayrılmış. Genç grubun entropy'si $0{,}971$, yaşlı grubunki $0{,}722$; ikisi de eşit büyüklükte olduğundan ağırlıklı ortalama $0{,}846$ çıkar ve kazanç yalnızca $0{,}971 - 0{,}846 = 0{,}125$ olur. Yaş sorusu grupları biraz ayrıştırmıştır, ama hiçbir grubu saflaştırmamıştır. Sözleşme sorusu ise bir grubu tamamen saf hale getirdiği için çok daha değerlidir; ağaç kökte sözleşmeyi seçer.

Aynı karşılaştırmayı Gini ile yapsaydık sonuç değişmezdi. Sözleşme sorusu Gini'yi 0,48'den $\frac{6}{10}\cdot 0{,}444 = 0{,}267$'ye indirir ($\Delta G = 0{,}213$), yaş sorusu ise yalnızca $\frac{0{,}48 + 0{,}32}{2} = 0{,}40$'a indirir ($\Delta G = 0{,}08$).

**İkinci seviye.** Ağaç yıllık dalı bırakır, çünkü orası zaten saftır. Aylık daldaki 6 müşteri için aynı işlemi tekrarlar ve bu kez yalnızca bu 6 kişiye bakarak yaş sorusunu dener. Genç ve aylık 3 müşterinin hepsi ayrılmıştır (Gini 0), yaşlı ve aylık 3 müşteriden biri ayrılmıştır (Gini 0,444). Ağırlıklı Gini $\frac{3}{6}\cdot 0 + \frac{3}{6}\cdot 0{,}444 = 0{,}222$'ye düşer; azalma 0,222'dir. Kökte zayıf görünen yaş sorusu, sözleşme bilindikten sonra çok işe yarar hale gelmiştir. Ağaçların değişkenler arasındaki **etkileşimi** (bir değişkenin etkisinin diğerine bağlı olması) kendiliğinden yakalaması bu sayede olur.

Bu sürece **açgözlü** (greedy) ve **özyinelemeli** (recursive) bölme denir. Açgözlüdür, çünkü her adımda yalnızca o anki en iyi soruyu seçer ve ileride daha iyi bir ağaca yol açacak başka bir soruyu hesaba katmaz. Özyinelemelidir, çünkü her çocuk düğümde aynı işlem baştan tekrarlanır. Bütün olası ağaçlar arasından en iyisini bulmak hesaplama açısından imkânsız derecede pahalı olduğu için bu kısayol kullanılır ve pratikte çoğunlukla iyi çalışır.

**Kısaca:** ağaç her düğümde, bölmeden önceki safsızlık ile çocukların ağırlıklı safsızlığı arasındaki farkı en büyük yapan soruyu seçer ve aynı işlemi her çocukta tekrar eder.

## Sayısal değişkenlerde eşik seçimi

Sözleşme türü gibi kategorik bir değişkende sorulacak sorular sınırlıdır. Peki aylık ücret gibi sayısal bir değişkende ağaç "ücret 175'ten küçük mü?" sorusundaki 175'i nereden bulur? Cevap şaşırtıcı derecede mekanik: değerleri sıralar, ardışık her iki değerin tam ortasını aday eşik olarak dener ve en iyisini seçer.

Altı müşterinin aylık ücretleri 100, 150, 200, 250, 300 ve 350 TL olsun; churn etiketleri de aynı sırayla 0, 0, 1, 0, 1, 1 (1 ayrıldı demek). Kökteki Gini 0,5'tir, çünkü üç ayrılan ve üç kalan var. Aday eşikler 125, 175, 225, 275 ve 325'tir. 125'te bölersek sol grup tek bir kalan müşteriden oluşur (saf), sağdaki 5 müşteride 3 ayrılan vardır; ağırlıklı Gini 0,40 olur. 175'te bölersek solda iki kalan müşteri (saf), sağda dört müşteriden üçü ayrılmış; ağırlıklı Gini 0,25'e düşer. 225'te 0,444, 275'te yine 0,25, 325'te 0,40 çıkar. En iyi iki eşik 175 ve 275 berabere kalmıştır; kütüphaneler böyle bir eşitlikte bulunan ilkini seçer. Bu örnek, sayısal bir değişkenin her bölmede yalnızca iki parçaya ayrıldığını ama aynı değişkenin ağacın daha aşağısında farklı bir eşikle yeniden kullanılabileceğini de gösterir.

Bu sorular her zaman tek bir değişken üzerine kurulduğundan ($x_j \le c$ biçiminde), iki boyutlu bir haritada her bölme ya dikey ya da yatay bir çizgidir. Ağaçlar bu yüzden özellik uzayını eksenlere paralel dikdörtgenlere ayırır (axis-aligned). Gerçek sınır çapraz bir çizgiyse ağaç onu ancak küçük basamaklardan oluşan bir merdivenle taklit edebilir; aşağıdaki simülasyonda bunu açıkça göreceksin.

$$x_j \le c$$

**Terimler:**
- $x_j$: $j$. özellik (örnekte aylık ücret).
- $c$: eşik değeri; sıralanmış değerlerin ardışık ikilisinin ortası olarak denenir (örnekte 175).
- Soru doğruysa gözlem sol çocuğa, yanlışsa sağ çocuğa gider.

**Kısaca:** sayısal bir değişkende ağaç, sıralı değerlerin aradaki orta noktalarını tek tek dener ve safsızlığı en çok azaltan eşiği seçer; bu yüzden sınırları hep eksenlere paralel çizgilerden oluşur.

## Çok seviyeli değişken tuzağı: gain ratio

Information gain'in sinsi bir zaafı var. Churn tablosuna "müşteri numarası" sütununu da eklediğimizi düşünelim. Bu sütuna göre bölersek her müşteri kendi yaprağına düşer; her yaprak tek kişilik olduğu için safsızlık sıfırdır ve kazanç, başlangıçtaki entropy'nin tamamı olan 0,971'e ulaşır. Sözleşme sorusunun 0,420'lik kazancını açık ara geçer. Oysa müşteri numarası yeni bir müşteri için hiçbir şey söylemez; bu bölme tamamen ezberdir. Sorun, çok sayıda farklı değeri olan değişkenlerin veriyi küçük parçalara bölerek "saflığı" kolayca satın almasıdır.

C4.5 algoritması bunu, kazancı bir de **split info** (ayırma bilgisi) değerine bölerek düzeltir. Split info, sorunun veriyi kaç parçaya ve ne kadar eşit böldüğünü ölçer; formül entropy'nin aynısıdır ama sınıf oranları yerine parça büyüklüklerinin oranlarıyla hesaplanır.

$$\text{GainRatio} = \frac{Gain}{\text{SplitInfo}}, \qquad \text{SplitInfo} = -\sum_i \frac{|D_i|}{|D|}\log_2\frac{|D_i|}{|D|}$$

**Terimler:**
- $Gain$: yukarıdaki information gain.
- $|D_i| / |D|$: $i$. parçanın verinin ne kadarını aldığı.
- $\text{SplitInfo}$: bölmenin kendi "dağınıklığı"; çok sayıda küçük parçaya bölen sorularda büyür. 10 kişiyi 10 tek kişilik parçaya bölmek için $\log_2 10 = 3{,}32$'dir.
- $\text{GainRatio}$: parça sayısı için cezalandırılmış kazanç.

Müşteri numarası için gain ratio $0{,}971 / 3{,}32 = 0{,}29$'a düşer. Sözleşme sorusu veriyi 6'ya 4 böldüğünden split info'su $0{,}971$, gain ratio'su $0{,}420 / 0{,}971 = 0{,}43$ olur. Böylece sözleşme yeniden öne geçer. CART ise bu soruna farklı bir yoldan çözüm getirir: her soruyu yalnızca ikiye böler, böylece çok seviyeli bir değişken tek seferde veriyi parçalayamaz.

**Çözümlü örnek: beden tahmini.** Klasik bir örnekte 15 kişinin bedeni (8 orta, 4 küçük, 3 büyük) cinsiyet, kilo grubu ve boy grubu ile tahmin ediliyor. Bu örnekte logaritma 10 tabanında alınmıştır; yukarıda söylediğimiz gibi taban değiştiğinde bütün değerler aynı oranda değişir ve sıralama bozulmaz.

$$H(D) = \tfrac{4}{15}\log\tfrac{15}{4}+\tfrac{8}{15}\log\tfrac{15}{8}+\tfrac{3}{15}\log\tfrac{15}{3} = 0{,}4385$$

Formüldeki her terim bir sınıfa karşılık gelir: örneğin $\frac{4}{15}\log\frac{15}{4}$, 15 kişiden 4'ünün küçük beden olmasının entropy'ye katkısıdır. ($-p\log p$ ile $p\log\frac{1}{p}$ aynı şeydir.)

| Değişken | Gain (ID3) | Ayırma bilgisi | Gain ratio (C4.5) | Bölünmüş Gini |
|---|---|---|---|---|
| Cinsiyet | 0,0264 | 0,3001 | 0,088 | 0,5595 |
| Kilo | 0,1252 | 0,6470 | 0,194 | 0,4822 |
| **Boy** | **0,2648** | 0,6490 | **0,408** | **0,2667** |

Üç ölçüt de kökte **boy**'u seçer: boy, gain ve gain ratio'da en büyük, bölündükten sonraki Gini'de ise en küçük değeri verir. (Bölünmüş Gini, çocukların ağırlıklı Gini'sidir; küçük olması iyidir.) Burada üç ölçüt aynı kararı verdi, ama müşteri numarası örneğinde olduğu gibi ölçütler her zaman anlaşmaz.

Tarihsel olarak birkaç ağaç algoritması geliştirilmiştir ve temel farkları hangi ölçütü kullandıkları ile nasıl ölçeklendikleridir:

| Algoritma | Ölçüt | Özellik |
|---|---|---|
| ID3 | Information gain | Çok seviyeli değişkenleri kayırır |
| C4.5 / C5.0 | Gain ratio | Eksik veriyi yönetir, budama yapar |
| CART | Gini / varyans | Hep ikili bölme, regresyon da yapar |
| SLIQ | Gini | Önceden sıralama, genişlik öncelikli |
| SPRINT | Gini | Her değişken için ayrı liste, büyük veri |

CART'ın önerdiği bir başka ölçüt de iki çocuğun sınıf dağılımlarının ne kadar farklı olduğuna bakar:

$$\Psi(s \mid t) = 2P_LP_R\sum_j\left|P(C_j \mid t_L)-P(C_j \mid t_R)\right|$$

**Terimler:**
- $s$: denenen bölme (soru); $t$: bölünen düğüm; $t_L$, $t_R$: sol ve sağ çocuklar.
- $P_L$, $P_R$: örneklerin sola ve sağa giden oranları. $2P_LP_R$ çarpımı, iki çocuk eşit büyüklükteyken en büyük (0,5) olur; yani dengeli bölmeleri ödüllendirir.
- $P(C_j \mid t_L)$: sol çocukta $j$ sınıfının oranı. Toplam, her sınıf için iki çocuk arasındaki oran farklarını toplar; çocuklar birbirinden ne kadar farklıysa soru o kadar ayırt edicidir.

Beden verisinde bu ölçütün en yüksek değeri "boy ≥ 4" bölmesinde ortaya çıkar (0,587); yine boy kazanır.

**Kısaca:** çok sayıda farklı değeri olan değişkenler information gain'i yapay olarak şişirir; gain ratio kazancı parça sayısına göre cezalandırır, CART ise her zaman ikiye bölerek bu tuzaktan kaçınır.

## Simülasyon: ağacı büyüt, ezberlemeyi izle

<!-- sim -->

Simülasyonda iki özellikli bir veride (x₁ ve x₂) kırmızı ve mavi noktalar var ve etiketlerin %10'u bilerek bozuk, yani veride gürültü var. Önce "çapraz sınır" verisinde derinliği 1'den başlayıp yavaş yavaş artır. Derinlik 3 civarında test doğruluğu yaklaşık %83'e çıkar; derinliği 10'a getirdiğinde eğitim doğruluğu %98'i aşarken test doğruluğu %77'ye geriler. Ağaç artık gürültülü noktalar için tek kişilik küçük dikdörtgenler çizmeye, yani ezberlemeye başlamıştır. Ardından "yaprakta en az örnek" değerini 20 yap: ağaç ne kadar derin olursa olsun küçük yapraklar oluşturamaz ve eğitim ile test doğrulukları birbirine yaklaşır.

"Dört bölge (XOR)" verisi ise açgözlü bölmenin zaafını gösterir. Bu desende tek bir soru hiçbir şey kazandırmaz, çünkü x₁'e ya da x₂'ye göre nereden bölersen böl iki tarafta da kırmızı ve mavi yarı yarıya kalır. Kâğıt üzerinde iki doğru soruyla çözülebilecek bu problemi ağaç, ileriyi göremediği için ancak derinlik 4 ya da 5'te çözebiliyor.

## Regresyon ağaçları: yapraklarda sayı

Ağaçlar yalnızca sınıf değil, ev fiyatı ya da talep miktarı gibi sayısal bir hedef de tahmin edebilir. Yapı tamamen aynıdır; iki şey değişir. Birincisi, yaprakta artık sınıf oranları değil, o yaprağa düşen eğitim örneklerinin hedef değerlerinin **ortalaması** tutulur ve tahmin bu ortalamadır. İkincisi, safsızlık yerine **hata kareleri toplamı** (ya da varyans) kullanılır: iyi bir soru, hedef değerleri birbirine yakın olan grupları ayıran sorudur.

$$\hat y_m = \frac{1}{n_m}\sum_{i \in m} y_i, \qquad \text{SSE}(m) = \sum_{i \in m}\left(y_i - \hat y_m\right)^2$$

**Terimler:**
- $y_i$: $i$. eğitim örneğinin gerçek hedef değeri (örneğin milyon TL cinsinden fiyat).
- $\hat y_m$: $m$ yaprağına düşen örneklerin ortalaması; o yaprağa düşen her yeni gözlem için tahmin budur.
- $\text{SSE}(m)$: yapraktaki değerlerin ortalamadan sapmalarının kareleri toplamı; değerler ne kadar dağınıksa o kadar büyüktür. Bunu $n_m$'ye bölersek yapraktaki varyansı elde ederiz.
- Bölme kriteri: ağaç, $\text{SSE}(L) + \text{SSE}(R)$ toplamını en küçük yapan, yani ana düğüme göre hatayı en çok azaltan soruyu seçer.

**Örnek.** Altı dairenin büyüklüğü 60, 75, 90, 110, 130 ve 150 m², fiyatları sırasıyla 2,0; 2,4; 2,6; 4,0; 4,4 ve 5,0 milyon TL olsun. Hiç bölme yapmasak bütün dairelere ortalama olan 3,4 milyonu tahmin ederdik; fiyatların varyansı 1,253'tür. "Büyüklük 100 m²'den küçük mü?" diye sorarsak küçük dairelerin ortalaması 2,33, büyüklerin ortalaması 4,47 milyon olur. İki grubun varyansları 0,062 ve 0,169'a düşer; ağırlıklı ortalama 0,116'dır. Tek bir soru, fiyattaki dağınıklığın %91'ini açıklamıştır.

Ortaya çıkan model bir **basamak fonksiyonudur**: 100 m²'nin altındaki her daire için 2,33, üstündeki her daire için 4,47 milyon tahmin edilir. Bunun önemli bir sonucu var: ağaç, eğitimde gördüğü değerlerin dışına çıkamaz. 300 m²'lik bir daire için de en fazla 4,47 milyon (ya da daha derin bir ağaçta en büyük yaprağın ortalamasını) tahmin eder. Doğrusal bir regresyon ise eğilimi uzatarak çok daha yüksek bir fiyat tahmin ederdi. Bu nedenle ağaçlar **ekstrapolasyon** (gözlenen aralığın dışına tahmin) yapamaz; zaman içinde artan bir trendi tahmin ederken buna dikkat etmek gerekir.

**Kısaca:** regresyon ağacı her yaprakta hedefin ortalamasını tahmin eder, bölmeleri hata kareleri toplamını en çok azaltacak şekilde seçer ve sonuçta eğitim aralığının dışına çıkamayan bir basamak fonksiyonu üretir.

## Ağaç ne zaman durmalı?

Hiç durdurulmayan bir ağaç, her yaprak saf olana kadar bölmeye devam eder. Gürültülü bir veride bu, tek tek hatalı etiketler için ayrı yapraklar oluşturmak, yani veriyi ezberlemek demektir. Eğitim doğruluğu %100'e yaklaşır ama yeni verideki başarı düşer; bu, [bias-variance](#bias-varyans) dengesinde varyansın patlamasının tipik bir örneğidir. Tek bir derin ağaç ayrıca çok **kararsızdır**: eğitim verisinden birkaç gözlemi değiştirmek bile kökteki soruyu ve dolayısıyla bütün ağacın şeklini değiştirebilir.

Ağacı erken durdurmak için birkaç hiperparametre kullanılır. Hepsi aynı fikre dayanır: istatistiksel olarak anlamsız kadar küçük gruplar oluşturmayı engellemek.

- **max_depth**: ağacın en fazla kaç soru derinliğe inebileceği. En doğrudan sınırdır; 3 ile 10 arası değerler sık kullanılır.
- **min_samples_split**: bir düğümün bölünebilmesi için içinde en az kaç örnek olması gerektiği.
- **min_samples_leaf**: bölme sonrasında her yaprakta en az kaç örnek kalması gerektiği. Varsayılan değeri 1'dir ve bu, tek kişilik yaprakların %0 ya da %100 gibi aşırı kendinden emin olasılıklar vermesine yol açar. 20 ya da 50 gibi bir değer hem ezberlemeyi azaltır hem de yaprak olasılıklarını daha güvenilir kılar.
- **max_leaf_nodes**: toplam yaprak sayısına bir üst sınır.
- **min_impurity_decrease**: bir bölmenin yapılabilmesi için safsızlığı en az ne kadar azaltması gerektiği.

Bu ayarlar birbirinin yerine kullanılabilir ve en iyi değerler [cross-validation](#capraz-dogrulama) ile seçilir.

**Kısaca:** sınırsız büyüyen bir ağaç gürültüyü ezberler; derinlik ve yaprak büyüklüğü sınırları onu daha genel ve daha güvenilir kılar.

## Budama: önce büyüt, sonra kes

Erken durdurmanın bir sakıncası var: bazen tek başına işe yaramaz görünen bir soru, ancak arkasından gelecek soruyla birlikte değer kazanır (XOR örneğini hatırla). Erken durdurma böyle bir soruyu hiç sormadan durur. **Budama** (pruning) ise tersini yapar: önce ağacı sonuna kadar büyütür, sonra yaprakları aşağıdan yukarıya doğru inceler ve bir alt ağacı tek bir yaprağa dönüştürmek hatayı kayda değer biçimde artırmıyorsa o alt ağacı keser. Bir bahçıvanın bitkiyi önce serbestçe büyütüp sonra fazla dalları budamasına benzer.

CART'ın kullandığı **cost-complexity pruning** (maliyet-karmaşıklık budaması), "hata" ile "karmaşıklık" arasındaki dengeyi tek bir formülle kurar:

$$R_\alpha(T) = R(T) + \alpha\,|T|$$

**Terimler:**
- $T$: değerlendirilen ağaç (ya da budanmış bir versiyonu).
- $R(T)$: ağacın eğitim verisindeki hatası, örneğin yanlış sınıflandırma oranı.
- $|T|$: ağacın yaprak sayısı; karmaşıklığın ölçüsüdür.
- $\alpha$: her ek yaprak için ödenen ceza. scikit-learn'deki adı `ccp_alpha`'dır. $\alpha = 0$ iken ceza yoktur ve en büyük ağaç seçilir; $\alpha$ büyüdükçe daha küçük ağaçlar tercih edilir.
- $R_\alpha(T)$: cezalı toplam maliyet; en küçük olan ağaç seçilir.

**Örnek.** Tam büyütülmüş ağacın 8 yaprağı ve %10 eğitim hatası, budanmış versiyonunun ise 3 yaprağı ve %14 eğitim hatası olsun. $\alpha = 0{,}01$ iken tam ağacın maliyeti $0{,}10 + 0{,}01 \cdot 8 = 0{,}18$, budanmış ağacınki $0{,}14 + 0{,}01 \cdot 3 = 0{,}17$ olur; budanmış ağaç kazanır. $\alpha = 0{,}005$ iken maliyetler $0{,}14$ ve $0{,}155$ olur ve bu kez tam ağaç kazanır. Yani $\alpha$, "fazladan bir yaprak, eğitim hatasında en az ne kadar düşüş getirmeli?" sorusunun cevabıdır. Doğru $\alpha$ değeri de cross-validation ile seçilir.

**Kısaca:** budama, ağacı önce sonuna kadar büyütüp sonra hatayı fazla artırmayan alt ağaçları keser; cost-complexity yönteminde her yaprak için $\alpha$ kadar ceza ödenir.

### C4.5'in budaması ve eksik veri

C4.5 ağacı önce tam büyütür, sonra iki işlemle budar:

- **Subtree replacement (alt ağacı yaprakla değiştirmek):** bir alt ağaç tek bir yaprakla değiştirilir ve yaprak çoğunluk sınıfını tahmin eder. Örnek: "Gelir" düğümünün altındaki üç yapraklı alt ağaç, kendisine düşen 40 örnekten 6'sını yanlış biliyor. Yerine tek bir "onay" yaprağı koyulursa yanlış sayısı 5 olacak. Daha basit ve daha az hatalı olduğu için alt ağaç kesilir.
- **Subtree raising (alt ağacı yukarı taşımak):** bir düğümün en kalabalık dalı, düğümün kendi yerine taşınır. Örnek: "Yaş" düğümüne gelen 100 örneğin 90'ı "Yaş < 40" dalına gidiyor. Bu dalın alt ağacı bir üst seviyeye çıkarılır, diğer daldaki 10 örnek de yeni alt ağaca yeniden dağıtılır. Böylece az kullanılan bir dal ortadan kalkar.

C4.5 bu kararları ayrı bir validation seti yerine eğitim verisinden hesapladığı karamsar (pessimistic) bir hata tahminiyle verir. Ayrı bir validation seti varsa aynı kararlar onunla da verilebilir.

**C4.5 eksik veriyi nasıl işler?** İki yerde:

- **Soru seçerken:** information gain yalnızca o değişkeni bilinen satırlarla hesaplanır, sonra bilinen satırların payıyla çarpılır. Değişkenin satırlarının %20'si eksikse ve bilinen satırlarda gain 0,30 ise, kullanılan değer $0{,}30 \times 0{,}8 = 0{,}24$ olur. Çok eksik olan bir değişken böylece cezalandırılır.
- **Satırı dala gönderirken:** değeri eksik olan bir satır **parçalanır**. Dalların %70'i sola, %30'u sağa gidiyorsa, bu satır 0,7 ağırlıkla sola, 0,3 ağırlıkla sağa gider. Tahminde de iki yaprağın sınıf olasılıkları bu ağırlıklarla birleştirilir.

## Güçlü ve zayıf yanlar

Karar ağaçlarının güçlü yanları onları hem öğretimde hem de iş dünyasında popüler kılar. Kurallar doğrudan okunabilir ve iş birimleriyle paylaşılabilir. Özelliklerin [ölçeklenmesine](#olcekleme) gerek yoktur, çünkü bir eşik sorusu ölçekten etkilenmez: ücret TL ya da dolar cinsinden olsa da aynı müşteriler aynı tarafa düşer. Aykırı değerler bölme noktalarını pek etkilemez. Değişkenler arasındaki etkileşimler ve doğrusal olmayan ilişkiler ayrıca tanımlanmadan yakalanır. Hangi değişkenin toplamda ne kadar safsızlık azalttığı toplanarak bir değişken önem sıralaması da elde edilebilir (bu sıralamanın sınırlarını [permutation importance](#feature-importance) sayfasında ele alıyoruz).

Zayıf yanlar da en az o kadar belirgindir. Tek bir ağaç genellikle iyi bir lojistik regresyon ya da ensemble modelin doğruluğuna ulaşamaz. Eğitim verisindeki küçük değişikliklere karşı çok kararsızdır. Çapraz sınırları ancak merdivenle taklit edebilir. Regresyonda eğitim aralığının dışına çıkamaz. Açgözlü bölme, XOR gibi desenlerde ilk adımı yanlış atabilir. Bu zaafların çoğu, çok sayıda ağacı birleştiren yöntemlerle giderilir: [bagging ve random forest](#bagging) birçok ağacın ortalamasını alarak kararsızlığı azaltır, [boosting](#boosting) ise ağaçları sırayla bir önceki ağacın hatalarını düzeltecek şekilde kurar. Bu yüzden tek ağaç, bugün daha çok yorumlanabilirliğin öncelikli olduğu durumlarda ve ensemble yöntemlerin yapı taşı olarak kullanılır.

**Kısaca:** ağaçlar okunabilir, ölçeklemeye ihtiyaç duymayan ve etkileşimleri yakalayan modellerdir; ama tek başlarına kararsız ve sınırlı doğrulukta oldukları için genellikle ensemble yöntemlerin parçası olarak kullanılırlar.

## Python ile

Aşağıdaki kod churn tablosunu kurar, bir ağaç eğitir ve öğrendiği kuralları metin olarak yazdırır. Ardından gerçekçi bir veri setinde cost-complexity budaması için en iyi `ccp_alpha` değerini cross-validation ile arar.

```python
import numpy as np
import pandas as pd
from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.model_selection import cross_val_score
from sklearn.datasets import load_breast_cancer

# 1) Sayfadaki 10 müşterilik churn örneği
df = pd.DataFrame({
    "aylik":  [1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
    "genc":   [1, 1, 1, 0, 0, 0, 1, 1, 0, 0],
    "churn":  [1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
})
agac = DecisionTreeClassifier(criterion="entropy", random_state=0)
agac.fit(df[["aylik", "genc"]], df["churn"])
print(export_text(agac, feature_names=["aylik", "genc"]))
# Yeni müşteri: aylık ve genç -> yaprak olasılıkları
yeni = pd.DataFrame({"aylik": [1, 1], "genc": [1, 0]})
print(pd.DataFrame(agac.predict_proba(yeni),
                   columns=["kalır", "ayrılır"], index=["aylık-genç", "aylık-yaşlı"]))

# 2) Budama: ccp_alpha'yı cross-validation ile seç
X, y = load_breast_cancer(return_X_y=True)
yol = DecisionTreeClassifier(random_state=0).cost_complexity_pruning_path(X, y)
sonuc = []
for a in yol.ccp_alphas[::3]:
    m = DecisionTreeClassifier(random_state=0, ccp_alpha=a)
    skor = cross_val_score(m, X, y, cv=5).mean()
    yaprak = m.fit(X, y).get_n_leaves()
    sonuc.append({"ccp_alpha": round(a, 4), "yaprak": yaprak, "cv_dogruluk": round(skor, 3)})
print(pd.DataFrame(sonuc))
```

İlk çıktıda ağacın kökte `aylik` değişkenini seçtiğini, ikinci tabloda ise aylık ve 30 yaş üstü müşteri için ayrılma olasılığının yaklaşık 0,33 olduğunu göreceksin. Budama tablosunda ise $\alpha$ arttıkça yaprak sayısının hızla düştüğünü, cross-validation doğruluğunun ise önce artıp sonra azaldığını gözlemleyebilirsin.

## Kendini sına

<details><summary>1. Bir düğümde 8 müşteri var ve hepsi aboneliğini sürdürmüş. Bu düğümün entropy'si ve Gini değeri nedir, ağaç bu düğümü bölmeye devam eder mi?</summary>

İkisi de 0'dır, çünkü grup tamamen saftır: rastgele seçilen bir müşterinin sınıfı hakkında hiçbir belirsizlik yoktur. Saf bir düğümü bölmek safsızlığı daha fazla azaltamayacağı için ağaç burayı yaprak olarak bırakır.
</details>

<details><summary>2. Churn örneğinde yaş sorusu kökte yalnızca 0,125 kazanç sağlıyordu, ama aylık dalda Gini'yi 0,444'ten 0,222'ye indirdi. Bu neyi gösterir?</summary>

Yaşın etkisi sözleşme türüne bağlıdır: yıllık müşterilerde yaş hiçbir fark yaratmaz, aylık müşterilerde ise gençlerin hepsi ayrılmıştır. Bu bir etkileşimdir ve ağaç onu, yaş sorusunu yalnızca aylık dalda sorarak kendiliğinden yakalar.
</details>

<details><summary>3. Bir veri setine her satır için farklı olan "işlem numarası" sütunu eklendi ve ID3 algoritması kökte bu sütunu seçti. Neden ve nasıl düzeltilir?</summary>

Her değeri farklı olan bir sütun veriyi tek kişilik saf yapraklara böler; information gain bu yüzden en büyük değerini alır ama bu tamamen ezberdir. Gain ratio, kazancı split info'ya (burada $\log_2 n$ kadar büyük) bölerek bu sütunu cezalandırır; en doğru çözüm ise böyle kimlik sütunlarını modele hiç vermemektir.
</details>

<details><summary>4. Bir regresyon ağacı 2020 ile 2024 arasındaki aylık satışlarla eğitildi. 2026 için tahmin yaparken nasıl bir sorun çıkar?</summary>

Ağacın tahminleri yapraklardaki ortalamalardır ve eğitimde görülen en büyük değeri aşamaz. Satışlar artan bir trend izliyorsa 2026 için yapılan tahmin, 2024 civarındaki seviyede sabit kalır. Trendi ayrıca modellemek (örneğin farkı ya da büyüme oranını hedef yapmak) ya da trendi uzatabilen bir model kullanmak gerekir.
</details>

<details><summary>5. min_samples_leaf = 1 ile eğitilen bir ağacın predict_proba çıktısında neden sık sık tam olarak 0 ve 1 değerleri görülür?</summary>

Yapraklar tek bir eğitim örneğine kadar küçülebildiği için pek çok yaprak saftır ve $\hat p_{m,k}$ ya 0 ya 1 çıkar. Bu olasılıklar tek bir gözleme dayandığı için aşırı kendinden emindir. min_samples_leaf'i büyütmek ya da ağacı budamak olasılıkları daha gerçekçi hale getirir; gerekirse ayrıca [kalibrasyon](#kalibrasyon) uygulanır.
</details>

<details><summary>6. Cost-complexity budamasında α = 0,02 iken 8 yapraklı ve %10 hatalı ağaç mı, 3 yapraklı ve %14 hatalı ağaç mı seçilir?</summary>

Tam ağacın maliyeti $0{,}10 + 0{,}02 \cdot 8 = 0{,}26$, budanmış ağacınki $0{,}14 + 0{,}02 \cdot 3 = 0{,}20$'dir. Budanmış ağaç daha düşük maliyetlidir ve seçilir. $\alpha$ büyüdükçe küçük ağaçların avantajı artar.
</details>
